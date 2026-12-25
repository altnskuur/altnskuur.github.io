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

**Hot/cold data in WL:**

- Hot data is rewritten often. Cold data stays unchanged for a long time.
- Without care, blocks holding cold data are almost never erased, while blocks with hot data wear out fast.
- Static wear leveling moves long-lived cold data from low-P/E blocks onto heavily worn blocks. This frees the young blocks to take new hot writes, so wear evens out.
- Cost: extra copies, so more write amplification.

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
![](core/assets/42f945c9dc438171bc6bd5d3a03bec1b/02.png)

  - In C, this is an array: `uint32_t l2p[1 << 28];`. `sizeof(l2p)` is 1 GiB. The FTL reads `l2p[LPA]` to find where page LPA lives in flash, and writes `l2p[LPA] = new_PPA` after every write.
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

The Host Request Queue is the part of the SSD's DRAM where commands wait after the HIL receives them and before the FTL handles them. It is a **work queue**, not a cache. It holds commands such as "read 8 sectors from LBA 1000" or "write 16 sectors to LBA 2000". It does not hold the user data itself.

The HIL fetches these commands from the host (in NVMe, from submission queues in host memory) and puts them here.

What One Entry Holds

- Direction: read, write or trim
- Start logical address (LBA) and size
- Where the data sits or must go in host memory (for the DMA transfer)
- Bookkeeping: command ID, which host queue it came from, status

Why the Queue Exists

- **Commands arrive faster than flash can serve them.** A read takes ~50 µs and a program a few hundred µs, while the host can send thousands of commands in that time. The queue absorbs the burst.
- **It enables parallelism.** With many pending commands in view, the controller can spread them across idle channels and dies. A deeper queue means more chips busy at once.
- **It enables reordering.** The controller does not have to serve commands in arrival order. For example, it can put reads ahead of writes, because a host usually waits on reads.

This is like a command FIFO in front of a slow peripheral in embedded work, except the consumer can pick entries out of order.

### Write Buffer

The write buffer is the part of the SSD's DRAM that holds user data from write requests until it is programmed into flash.

Why It Exists

- **Latency hiding:** a NAND page program takes hundreds of µs to a few ms, while a DRAM write takes ns. The SSD can report the write as done as soon as the data is in the buffer, so the host does not wait for flash.
- **Size mismatch:** the host often writes 4 KiB, but a flash page is 16 KiB, and multi-plane programs are even bigger. The buffer collects small writes until a full page or stripe is ready, then programs them together.
- **Parallelism:** with enough buffered data, the controller can program many dies and channels at once.
- **Overwrite absorption:** if the same LBA is written again while it is still in the buffer, only the newest version reaches flash. This means fewer flash writes and less wear.
- **Read hits:** a read for data that is still in the buffer is served from DRAM.

The Risk: Power Loss

Data in the buffer is volatile. A sudden power cut would lose writes that the SSD has already reported as done.

- **Enterprise SSDs:** use power-loss protection (PLP). Capacitors give the drive enough energy to flush the buffer to flash.
- **Client SSDs:** usually keep the buffer small and rely on the host to send a Flush command or use FUA (Force Unit Access).

This works like a UART TX ring buffer in front of a slow peripheral, or page-aligned write batching in front of a slow flash driver.

Buffer flushes feed into how the FTL allocates pages, how GC behaves and how evenly blocks wear. These come back in later lectures.

Link to Scheduling

- The Write Buffer is the reason the scheduler has freedom. Once data is acknowledged from the buffer, the exact time and order of the flash writes no longer matters to the host.
- The FTL can therefore delay, reorder and group buffered pages. It picks groups that fill planes, dies and channels together, and it can postpone flushes while reads or GC need the same chips.
- Reordering in the Host Request Queue decides which request is served next. The Write Buffer decides when its data reaches flash. These are two separate scheduling points.

Flush Mechanism

- There is no interrupt or "I am full" signal from the buffer. The Write Buffer is a data structure in DRAM, and the FTL firmware manages it.
- The FTL updates the buffer fill level every time it inserts data, so it always knows how full the buffer is.
- A flush starts when one of these happens: the fill level passes a threshold, a timer expires, or a flush/FUA command arrives.
- The FTL picks page-sized groups from the buffer, assigns free physical pages (updates L2P, invalidates old pages) and sends program commands to the Flash Controller. Each command carries the buffer address and the target physical address, and the controller moves the data by DMA.
- Direction of signals: the FTL decides and commands. The only signal back is from the controller, which reports "program done" when the write finishes. Then the FTL frees the buffer slots.
- Note: this is the general design. Not checked against MQSim yet.

### Logical-to-Physical Mappings

The L2P mapping is the table in the SSD's DRAM that answers one question: "For this host LBA, where is the data physically in flash?" An entry gives the physical location: channel, die, plane, block and page.

LBA vs LPA

- **LBA (Logical Block Address):** the host-visible address, in sector units (e.g. 512 B).
- **LPA (Logical Page Address):** the FTL's logical page address. It is the mapping unit of the L2P table.
- Conversion: LPA = LBA / (mapping unit / sector size). With 4 KiB mapping and 512 B sectors, 8 LBAs make one LPA.
- The L2P table maps LPA to PPA (Physical Page Address).

Why It Is Needed

Flash cannot overwrite a page in place. It must be erased first, and erase works only on whole blocks. So when the host rewrites an LBA, the SSD:

1. Writes the new data to a fresh page.
2. Updates the table to point to that page.
3. Marks the old page as invalid.

The data keeps moving, but the host always sees the same LBA. This indirection is the core job of the FTL.

How It Is Used

- **Read:** look up the LBA in the table, then read that physical page.
- **Write:** pick a free page, program it, update the entry and invalidate the old page.
- **GC and wear leveling:** they also move data, and each move is just another table update.

Granularity and Size

- Most SSDs use **page-level mapping**, with one entry per 4 KiB. It is the most flexible option.
- Each entry is about 4 bytes, so the table needs about 1 MB of DRAM per 1 GB of flash (see the "Why 1 GB per 1 TB?" calculation above). This is why L2P is usually the largest part of the DRAM.
- Block-level or hybrid mapping uses far less memory but performs worse on random writes. This comes later in the address translation lecture.

When DRAM Is Too Small

- **Partial caching (e.g. DFTL):** the full table lives in flash, and only the hot entries are kept in DRAM.
- **DRAM-less SSDs:** borrow host memory through NVMe HMB (Host Memory Buffer).

Durability

The table is in volatile DRAM, so the SSD writes it back to flash periodically and rebuilds it after power loss. This ties into the next part, metadata.

This works like an MMU page table. The host's LBA is the virtual address, the flash page is the physical address, and the FTL remaps freely without the host noticing.

### Metadata (e.g. P/E Cycles)

Metadata is the SSD's bookkeeping data. It is what the FTL needs to know *about* the flash, not the user data itself. P/E cycles is one example.

P/E Cycles

A P/E (program/erase) cycle count is a per-block counter. It tells how many times that block has been erased and rewritten.

- Each erase wears the cell oxide a little.
- A block survives only a limited number of erases before its errors are too high for ECC to fix. Roughly: SLC ~100K, TLC ~3K, QLC 1K or less.
- So the FTL keeps one counter for every block.

What the FTL Uses It For

- **Wear leveling:** new writes go to blocks with low counts, so no block wears out early.
- **GC victim choice:** the cleaner can avoid blocks that are already worn.
- **Reliability tuning:** a worn block may get stronger ECC, more read retries or more frequent refresh.
- **SMART / lifetime:** the drive reports its remaining life from these counters.

Other Typical FTL Metadata

| Metadata | Purpose |
|---|---|
| L2P mapping table | Logical page to physical page (address translation) |
| Valid page bitmap / count per block | Picks GC victims (fewest valid pages) |
| P/E count per block | Wear leveling, lifetime |
| Bad block table | Skips factory and grown bad blocks |
| Free block pool | Supplies blocks for new writes |
| Retention timestamps / read counts | Refresh and read-disturb handling |

Durability

The metadata lives in controller DRAM for fast access. It is saved to flash periodically, so it survives power loss, just like the L2P table.

This works like the wear counters in an EEPROM emulation layer or a littlefs/JFFS2 block header, just per block and at SSD scale.

## Request Handling

### Write: from the Host to NAND

1. **The command arrives**
  - The host writes the command into an NVMe submission queue and the HW controller picks it up.
  - The HIL fetches and parses it (direction, offset, size).
  - The parsed command, not the data, is written into the Host Request Queue in SSD DRAM. The data is still in host memory.

![](core/assets/42f945c9dc438171bc6bd5d3a03bec1b/03.jpg)

2. **The data comes in and the host gets its answer**
  - The FTL takes the next command from the queue. Only command information moves here.
  - The FTL asks the HIL for the data. If the Write Buffer has free space, the HIL copies the data from host memory into the Write Buffer by DMA. If not, the request waits until old data is flushed.
  - As soon as the data is in the Write Buffer, the HIL sends the write-completed message to the host. Nothing is on NAND yet. This is why writes feel fast. Power-loss protection keeps this promise, and FUA or flush waits for NAND.
  - The data waits in the buffer until it can fill a full page, or enough pages to use planes, dies and channels in parallel. A rewrite of the same LBA replaces the buffered data and saves a flash write.

![](core/assets/42f945c9dc438171bc6bd5d3a03bec1b/04.jpg)

1. **Flush: choosing a new home**
  - When the buffer passes its threshold, a timer expires or a flush arrives, the FTL decides to flush a group of full pages. The decision goes to the FTL. The data does not.
  - The FTL picks free physical pages and updates the L2P table in DRAM. The entry of each LPA now points to the new PPA, and the old PPA becomes invalid. GC will clean it up later.
  - The FTL sends only a command to the flash controller (program, buffer address, target PPA).
  - The data itself moves from the Write Buffer to the flash controller by DMA.

![](core/assets/42f945c9dc438171bc6bd5d3a03bec1b/05.jpg)

2. **To the NAND, and how the FTL knows when to flush**  
  - The flash controller randomizes the data, adds ECC parity and programs the page on the NAND package.
  - When programming is done, the controller reports "program done" to the FTL. The FTL then frees the buffer slots.
  - The Write Buffer sends no "I am full" signal. It is a data structure in DRAM that the FTL manages. The FTL updates the fill level on every insert, so it always knows when to flush.

### Read

1. **The command arrives**  
  - The host writes the read command into a submission queue. The HIL fetches and parses it (direction, offset, size) and puts it into the Host Request Queue in DRAM.
  - Nothing is sent to the host yet. For a read, the data travels the other way.

![](core/assets/42f945c9dc438171bc6bd5d3a03bec1b/06.png)

2. **Is the data already in DRAM?**
  - The FTL takes the command and first checks the Write Buffer (and a read cache, if the SSD has one).
  - **Hit:** the newest data for that LBA may still sit in the Write Buffer and was never flushed. It must be served from there, because flash holds an older copy. The HIL then DMAs the data to host memory and sends completion. Flash is not touched, so this is the fastest read.
  - **Miss:** the FTL continues with the address lookup.

![](core/assets/42f945c9dc438171bc6bd5d3a03bec1b/07.png)

3. **Address translation and flash read**
  - The FTL looks up the LPA in the L2P table in DRAM and gets the PPA (channel, die, plane, block, page).
  - If the L2P table does not fit in DRAM and only part is cached, a missing entry means an extra flash read first. This is the cost of a mapping cache miss.
  - The FTL sends only a command (read, target PPA) to the flash controller.

![](core/assets/42f945c9dc438171bc6bd5d3a03bec1b/08.png)

4. **Back from NAND to the host**
  - The flash controller reads the page from the NAND package, then ECC decodes it and fixes bit errors, and the randomizer is undone. These are the reverse of the write steps.
  - The corrected data goes into DRAM, and the HIL DMAs it to host memory. Then the HIL sends the completion.
  - If ECC cannot correct the errors, the controller retries the read with other settings, and the failure is reported to the host as a last resort.

![](core/assets/42f945c9dc438171bc6bd5d3a03bec1b/09.png)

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

# Questions

<details>
<summary>How does a host command reach the HIL (directly, or through the Host Request Queue in SSD DRAM), and how many commands can the HIL handle at once, at most?</summary>

1. Path of a host command

The host talks only to the HIL. It never writes into the SSD's DRAM directly.

1. **Host → HIL:** In NVMe, the host writes the command into a submission queue in its own RAM and rings a doorbell register on the SSD. In SATA, the host's controller sends the command over the link.
2. **HIL fetches and parses:** The HIL DMAs the command (and write data) across the bus into the SSD.
3. **HIL → Host Request Queue:** The HIL puts the parsed command into the Host Request Queue in SSD DRAM.
4. **FTL pulls from the queue:** Data cache management and address translation take requests from there and continue the write/read path.

```javascript
Host RAM (NVMe SQ) --doorbell--> [HIL] --> Host Request Queue (SSD DRAM) --> FTL
```

2. How many commands at once

The protocol sets the ceiling:

| Interface | Queues | Commands per queue | Max in flight (spec) |
|---|---|---|---|
| SATA / AHCI (NCQ) | 1 | 32 | 32 |
| NVMe | up to 64K | up to 64K | 64K × 64K ≈ 4 billion |
| Real NVMe SSDs | typically 8 to 128 | often 32 to 1024 | a few hundred to a few thousand |

3. Real maximum of the HIL

The 64K × 64K NVMe figure is only the spec limit. Real drives are limited by:

- **Controller memory:** each fetched command needs SRAM/DRAM for its state. This caps in-flight commands at a few hundred to a few thousand.
- **Firmware speed:** the HIL must fetch, parse and dispatch fast enough. High-end drives reach about 1 to 2 million IOPS, so the HIL handles that many commands per second.
- **Flash parallelism:** more in-flight commands than channels × chips × dies × planes can use does not help; the extra ones just wait in the queue.

**Why NVMe allows so many:** a deep queue of independent requests is what keeps all channels and dies busy. SATA's 32 cannot do that, which is the main reason NVMe is faster.

**Exam answer:** the interface sets the limit (32 for SATA, 64K × 64K for NVMe). **Practical answer:** the controller's memory and speed set it.

</details>
