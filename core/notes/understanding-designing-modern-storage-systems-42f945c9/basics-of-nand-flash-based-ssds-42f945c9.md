---

# SSD Organization

Modern SSD architectures consist of these elements:

- Multiple Cores
- HW Controllers
- DRAM
- Nand Flash Memory Packages

![](core/assets/42f945c9dc438171bc6bd5d3a03bec1b/01.png)

## SSD Controller

The SSD controller is a single IC / a system-on-chip (SoC). It sits between the host PC and the NAND flash chips, and contains both embedded processor cores (often several ARM Cortex-R class cores) that run firmware, and dedicated hardware blocks for tasks that are too fast or too repetitive software. We will divide its work into three layers: HIL, FTL and Flash Controller. They all live on the same chip, but each is implemented differently.

### Host Interface Layer - HIL

The HIL is the SSD’s front door. This part talks to host computer. The computer does not know anything about what SSD has inside. It only speaks a standard language (SATA or NVMe) such as “read 8 sectors starting at logical address 500” or “write this data to logical address 2000”. 

What it does:

1. Receives commands from the host over the interface. 
2. Parses them: Is this a read, a write or a trim? Which logical address, and how much data?
3. Queues them: Incoming requests are put into the Host Request Queue (in DRAM). NVMe can keep many requests in flight at once. 
4. Moves the data: PC ↔ RAM ↔ SSD
5. Reports back: When a command is finished, reports like “write done” or here is the data you asked for.

Host I/O request includes:

- Direction: write/read
- Offset: Start sector address
- Size: Number of the sector
- A request is 4 KiB-aligned when its starting address is an exact multiple of 4096 bytes. 4 KiB is the number of a page size. 

### Flash Translation Layer - FTL

The FTL is the brain of the SSD. Firmware running on the controller’s processors cores. 

NAND flash has awkward rules: no overwriting in place, erase only in big blocks, limited lifetime per block, and data that slowly degrades. The host, on the other hand, expects a simple disk where any address can be read or written any time, forever. The FTL sits in the middle and hides all of flash’s awkwardness, so the host sees a plain, well-behaved disk.

All four rules that mentioned as awkward come from how a flash cell physically stores a bit. A cell is a transistor with an extra layer, a floating gate or charge trap, surrounded by thin insulating oxide. This topic and why four awkward rules happen will be mentioned deeply in the topic named as “A-Flash Cell”.

Data Cache Management

Data Cache Management in the FTL manages a write buffer (in DRAM). 

- When a write arrives, the data first goes into the DRAM write buffer, and the SSD can report “done” right away. Later the FTL writes it to flash in larger, efficient chunks. This is write-back caching, the same policy you learned for CPU caches.
- When the buffer fills, the FTL must choose what to flush to flash first. This is a replacement policy, often LRU-like, just like your “data pop” methods.
- If the same data is overwritten while still in the buffer, only the latest version needs to reach flash. This saves flash writes and wear.
- It can also keep recently read data for fast re-reads.

**One catch:** DRAM is volatile, so buffered data would be lost if power is cut. Enterprise SSDs add capacitors that keep the drive powered just long enough to flush the buffer. The many small components lined up on the right of board photo look like exactly that.

Address Translation

This is the mapping table. Writes always go to fresh pages (out-of-place updates), so the FTL keeps a table that maps each logical address the host uses to the physical page where the data currently lives. It works with the “Logical-to-Physical Mappings” in the DRAM. Every read and write looks it up, and every write updates it.

GC / WL / Refresh / … 

**GC:** Garbage Collection. Out-of-place writes leave old, invalid pages scattered across blocks. Since erase only works on whole blocks, GC picks a block that is mostly invalid, copies its few still-valid pages elsewhere, then erases the whole block so it can be reused. Those extra copies are why the SSD writes more to flash than the host asked for. This is called write amplification.

**WL:** Wear Leveling. Each block survives only a limited number of program/erase cycles. WL spreads writes evenly so no block wears out early. To do this, the FTL tracks P/E counts per block, which is the “Metadata (e.g., P/E Cycles)” box in DRAM.

**Refresh:** Charge slowly leaks from flash cells, so data stored for a long time becomes harder to read correctly. Refresh reads such data and rewrites it before errors pile up too far for ECC to fix.

**“…”:** The others. These include bad-block management (retiring blocks that fail), read-disturb handling (moving data out of blocks that get read very often), and handling trim commands from the OS.

### Flash Controller

The Flash Controller is the part of the SSD controller chip that physically talks to the NAND flash chips The FTL gives the decision like “write this data to chip 2, block 81, page 14”. The Flash Controller is the hands that actually do it, by sending electrical signals to that chip. The SSD Controllers Chip has not only a Flash Controller. Each Flash Controller drives one channel. A set of wires (bus) connecting the controller chip to one or more NAND flash packages. 

Consumer SSDs usually have 4 or 8 channels; enterprise drives can have 16 or more. All channels work at the same time independently. That one of the reason why SSD’s are fast.

Speaking the NAND Language

NAND chips understand a low-level protocol defined by a standard (ONFI or Toggle). 

1. Select the right chip (chip enable signal)
2. Send a command byte (read, write or trim)
3. Send the address bytes (as a block and page)
4. Wait while the chip loads the page internally, watching its ready/busy signal
5. Clock the data out over the bus

Keeping All The Chips Busy

NAND operations are slow compared to the bus.

- Read Operations about 50 µs
- Write Operations a few hundred µs
- Erase a few ms

During that time, the chip is busy but the bus is free. The one of the reason SSDs are fast: many channels in parallel, and each channel juggling several dies at once.

Protecting The Data

Every piece of data passes through two blocks inside the Flash Controller.

- **Randomizer:** Scrambles the data before it’s written and unscrambles it after it’s read. This avoids long runs of identical patterns, which cause more interference between neighbouring cells.
  The Randomizer XORs the data with a pseudo-random bit sequence. This sequence is usually generated by an LFSR (Linear Feedback Shift Register), and its starting value (seed) is derived from the page’s address. So each page gets its own unique scrambling sequence.

  When reading, the same sequence is generated again and the data is XORed once more. Thanks to a property of XOR (A ⊕ B ⊕ B = A), the data returns to its original form.

  A small example:

|  | Bits |
|---|---|
| Original data | 0000 0000 |
| Random sequence | 1011 0110 |
| Written to flash (XOR) | 1011 0110 |
| XOR again when reading | 0000 0000 |

  Anyone looking from outside (the operating system, the FTL) notices nothing. The scrambling happens entirely inside the Flash Controller, in hardware, and takes up no extra space.

- **ECC (Error-Correcting-Code):** Adds check bits when writing and uses them to find and fix bit errors when reading. Since flash cells naturally drift and wear, this is what makes flash reliable at all. 

---

Short briefs about these 3-layered works:

| Layer | Role | Implemented as  | Why |
|---|---|---|---|
| HIL - Host Interface Layer | Talks to the host: receives NVMe/SATA commands, queues them, moves data to/from host RAM | **Mostly hardware** (PCIe link, NVMe queue handling, DMA engines), with firmware handling command processing | The physical link and data transfers run at GB/s with strict protocol timing, so they need hardware; deciding what to do with each command is flexible logic, better suited to firmware |
| FTL - Flash Translation Layer | **The brain**. Address translation, write caching, garbage collection, wear leveling, refresh | **Firmware** (C Code) running on the controller’s processor cores | These are complex, policy-heavy algorithms with many corner cases; software is easier to write, debug and update via firmware updates |
| Flash Controller | Talks to the NAND chips. Sends commands over each channel, schedules dies, runs ECC and the randomizer | **Hardware** (hardwired logic, one controller per channel), configured by firmware through registers | NAND bus timing is strict and every bit of every read and write must pass through ECC at full speed; only dedicated logic can keep up |

**Rule of thumb:** decisions are made in software (firmware on the cores); high-speed, repetitive data handling is done in hardware. The FTL decides *what* to do, while the HIL and Flash Controller hardware make it happen at full speed on each side of the chip.

## DRAM

The SSD has its own DRAM chip next to the controller, usually about 1 GB per 1 TB of flash. The controller uses it as fast working memory. Flash is too slow for data the FTL needs on every request, and SRAM inside the controller is too small. DRAM is volatile, so anything important in it must reach flash before power is lost.

**Why 1 GB per 1 TB?**

- **SSD size:**  $1\ \text{TiB} = 2^{40}\ \text{B}$
- **Page size (mapping unit):**  $4\ \text{KiB} = 4 \times 2^{10} = 2^{12}\ \text{B}$
- **Total page count:**  $\dfrac{2^{40}}{2^{12}} = 2^{28}$ pages (≈ 268 million). The table needs one entry per page.
- **Assumption, 32-bit addressing:** Each entry stores one physical page number as a 32-bit value. Memory is measured in bytes, so we convert bits to bytes: $\dfrac{32\ \text{bit}}{8\ \text{bit/B}} = 4\ \text{B}$. One entry takes 4 bytes of DRAM.
- **Table size:**
  - A 1 TiB SSD has $2^{28}$ pages in total.
  - The FTL must remember where each page lives, so the table needs one entry for every page: $2^{28}$ entries.
  - Each entry is a 32-bit address, so each one takes 4 bytes.
  - So we need $2^{28}$ separate 4-byte slots. Their total size is entry count × entry size: $2^{28} \times 4\ \text{B} = 2^{28} \times 2^{2} = 2^{30}\ \text{B} = 1\ \text{GiB}$
  - In C, this is an array: `uint32_t l2p[1 << 28];`. `sizeof(l2p)` is 1 GiB. The FTL reads `l2p[LPN]` to find where page LPN lives in flash, and writes `l2p[LPN] = new_PPN` after every write.
- **Ratio:**  $\dfrac{1\ \text{GiB}}{1\ \text{TiB}} = \dfrac{2^{30}}{2^{40}} = 2^{-10} = \dfrac{1}{1024} \approx 0.098\% \approx 0.1\%$
  - Shortcut: $\dfrac{4\ \text{B}}{4\ \text{KiB}} = \dfrac{1}{1024}$, so DRAM ≈ capacity / 1000.

| SSD capacity | Entries | L2P table size |
|---|---|---|
| 256 GB | 2^26 | 256 MB |
| 1 TB | 2^28 |  |
| 4 TB | 2^30 | 4 GB |

> 💡 **Note: How much flash can 32-bit addressing reach?**
> Two different questions use the same 32 bits:
> - **How much memory does one entry take?** 32 bit / 8 = 4 bytes. This is used for the table size above.
> - **How many different pages can one entry point to?** A 32-bit value can hold $2^{32}$ different numbers, so it can point to $2^{32}$ different pages.
> Each page is 4 KiB, so the largest flash a 32-bit page number can cover is $2^{32} \times 4\ \text{KiB} = 2^{32} \times 2^{12} = 2^{44}\ \text{B} = 16\ \text{TiB}$. A 1 TiB SSD needs only $2^{28}$ pages, so 32 bits is more than enough.
> The address unit matters here. With byte addressing, 32 bits reach only $2^{32} \times 1\ \text{B} = 4\ \text{GiB}$ (the 4 GiB limit of 32-bit CPUs). With 4 KiB page addressing, the same 32 bits reach 16 TiB. With 16 KiB pages, they would reach 64 TiB.

### Host Request Queue

### Write Buffer

### Logical-to-Physical Mappings

### Metadata (e.g. P/E Cycles)

## Request Handling

### Write 

### Read

# NAND Flash Organization

<details>
<summary>No Overwriting in Place</summary>

</details>

<details>
<summary>Erase Only in Big Blocks</summary>

</details>

<details>
<summary>Limited lifetime per Block</summary>

</details>

<details>
<summary>Data That Slowly Degrades</summary>

</details>

# NAND Flash Operation
