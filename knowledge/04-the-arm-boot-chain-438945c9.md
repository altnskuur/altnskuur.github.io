---

Armv8-A CPUs run code at four privilege levels, called exception levels. A higher number means more privilege:

- **EL0:** applications
- **EL1:** the OS kernel
- **EL2:** the hypervisor
- **EL3:** the secure monitor, the most privileged firmware

On top of this, TrustZone splits the chip into two worlds. The secure world can hide memory and devices from the normal world, so even the Linux kernel cannot read them. EL3 sits at the boundary and switches between the two.

![](knowledge/assets/438945c9dc438039abf0ec23d90231e3/01.png)

The boot chain walks down this ladder. It starts at EL3 in the secure world and ends with Linux at EL2 or EL1 in the normal world, leaving a small piece of firmware behind at EL3.

32-bit Armv7-A chips, such as the STM32MP1 with its Cortex-A7 cores, have TrustZone too. They use processor modes, including a secure Monitor mode, instead of EL numbers.

## BL1 - BootROM: On-Chip Code That Can’t Be Changed

The first code to run is burned into the SoC itself, in mask ROM, when the chip is made. Nobody can change it, which makes it the root of trust for everything after it. In TF-A terms it plays the role of BL1.

1. **Power and reset.** The PMIC brings up the voltage rails and the crystal oscillator starts. The reset line is released only once the voltages are stable.
2. **Reset vector.** The CPU's program counter starts at a fixed, hard-wired address where the BootROM lives. On many 32-bit ARMv7 chips this is `0xFFFF0000`; on ARMv8 it is chip-specific (the i.MX8M BootROM sits at `0x0`).
3. **Pick the boot source.** The BootROM reads the boot configuration: SD card, eMMC, QSPI flash, NAND or USB. On development boards this comes from boot pins or DIP switches. Production devices usually take it from eFuses instead, so nobody can change it by touching pins.
4. **Check the security state.** The BootROM reads the security eFuses to decide whether it must verify signatures.
5. **Load the next stage.** Using tiny built-in drivers for SD, eMMC or SPI, it copies the first-stage bootloader (BL2 or SPL) into on-chip SRAM. DRAM is not usable yet.
6. **Verify, if required.** In a secured device, it checks the image's signature before running it.
7. **Jump or fall back.** If all is well, the program counter jumps to the start of BL2. If not, the BootROM tries the next boot source or waits for an image over USB or UART.

### Boot Configuration: Settings Before Any Code Runs

Before the BootROM can load anything, the chip must already know a few things: which device to boot from, how fast its clocks should run, and what some pins are for. No code has run yet, so these answers must come from somewhere fixed. Chips use four places:

| Where the settings come from | How it works | Typical use |
|---|---|---|
| Boot pins | Resistors or DIP switches hold dedicated pins high or low; the chip samples them at reset (e.g. the BOOT0–BOOT2 pins on STM32MP1) | Development boards |
| eFuses | The same settings, burned into one-time bits | Production devices, so nobody can change the boot source by touching pins |
| A configuration block in the boot image | Data that the BootROM or a hardware block applies before any code runs | NXP Layerscape (RCW and PBI), older i.MX chips (DCD) |
| The first-stage code itself | The chip starts with safe defaults; BL2 then sets clocks, pins and DDR in code | Most modern ARM SoCs |

The key idea: BL1's code is fixed in silicon, and you cannot change it. But much of what BL1 reads is yours. The pin settings on your board, the fuses you burn and the configuration blocks in the image you build all come from you.

**How real chips do it:**

| Chip family | Boot source chosen by | Clocks and DDR set up by |
|---|---|---|
| NXP Layerscape | Pins that point to the RCW | RCW and PBI in the boot image, applied by a hardware block (PBL) before the CPU starts; BL2 then trains DDR |
| NXP i.MX6 / i.MX7 | Boot pins or eFuses | A DCD table in the image header; the BootROM applies it and can bring up DDR itself |
| NXP i.MX8M | Boot mode pins and eFuses | SPL code, with a DDR training firmware |
| Allwinner | A fixed order built into the BootROM (SD card first) | SPL code |
| Rockchip | A fixed order built into the BootROM | A small DDR init program run from SRAM, then SPL |
| STM32MP1 | BOOT0–BOOT2 pins, or OTP | TF-A BL2 code, with DDR settings from its Device Tree |

### **Where The First Stage Lives On The Boot Device**

The BootROM does not understand filesystems. It reads the first stage from a fixed place on the boot device, chosen by the chip vendor. There are two common styles:

- **A raw offset:** the image sits at a fixed sector, outside any partition, near the start of the device.
- **A named partition:** the image sits in a GPT partition whose name the BootROM looks for.

Raw offsets clash easily with partition tables. MBR uses only sector 0, so a raw image a few kilobytes in is safe. A standard GPT uses sectors 1 to 33 for its header and partition list, so a raw image inside that range overwrites it. The usual fixes: use MBR, move the GPT partition list further out, or place the raw image beyond it.

| Chip family | Where the BootROM reads the first stage on an SD card |
|---|---|
| NXP Layerscape | Sector 8 (4 KB) |
| NXP i.MX8M | Around 32–33 KB, depending on the variant |
| Allwinner | 8 KB (sector 16) |
| Rockchip | Sector 64 (32 KB) |
| STM32MP1 | GPT partitions named `fsbl1` and `fsbl2` |

The image is also not a bare program. Every vendor wraps it in its own format, built with its own packing tool: a header the BootROM checks, the code itself and, on secured devices, the signature. Some formats also carry hardware settings applied before any code runs. NXP's Layerscape chips go furthest: a hardware block reads a Reset Configuration Word (clock ratios, high-speed lane protocols, pin functions) and a list of register writes from the image, all while the CPU is still held in reset.

<details>
<summary>Secure Boot: eFuses and Signatures</summary>

An **eFuse** is a one-time programmable (OTP) bit inside the SoC. Writing it means "blowing" a tiny physical fuse with a high current. It can never be undone, which is exactly why it can anchor security.

Secure boot uses a key pair:

- **Private key:** stays with you, never leaves your build machine. It signs the bootloader image when you build it.
- **Public key:** travels inside the signed image, so the BootROM can verify the signature. On NXP chips it sits in the image's CSF (Command Sequence File), next to the signature.
- **eFuses hold only the public key's hash.** A full RSA key is hundreds of bytes, and fuse space is scarce. A hash is enough to tell "this is our key" from "someone else's key".

The BootROM then makes two checks:

1. **Is this our key?** It hashes the public key found in the image and compares it with the hash in the eFuses.
2. **Is this image unchanged and signed by us?** It hashes the image (for example with SHA-256), then checks the signature with that public key. With RSA, the signature is "opened" with the public key and the result must equal the image's hash. With ECDSA, the signature and the hash must satisfy a verification equation.

If both checks pass, the image is genuine. Which of them actually matter depends on the device's fuse state:

| eFuse state | What the BootROM does | Used for |
|---|---|---|
| Empty: no key hash | No signature check; runs any image | Development, evaluation kits |
| Key hash written, device still open | Checks the signature and logs failures, but boots anyway | Testing your signing before locking |
| Key hash written, device closed | Runs only correctly signed images | Production |

Closing is a separate fuse from the key hash. This two-step design lets you prove your signed images work before taking the irreversible last step.

A failed check does not always halt the chip. Most BootROMs try the next boot source or fall back to serial download mode. In a closed device, images arriving that way must be signed too, so security still holds.

Names differ by vendor: NXP calls its system HAB (High Assurance Boot) and uses CSF files; ST and others use their own image headers. The idea is the same.

**Is fusing required?**

No. Development boards ship with empty fuses and boot perfectly well. Many products never fuse at all. What you give up by skipping it:

- **Anyone with physical access can run their own code.** Swap the SD card or reflash the eMMC, and the board boots a different bootloader and kernel without complaint.
- **Later checks lose their anchor.** U-Boot can verify a signed kernel, and Linux can verify its root filesystem. But if an attacker can replace U-Boot itself, those checks can simply be removed. Every link in the chain trusts the one before it; without fuses, the first link is not protected.
- **Secrets in the secure world are weaker.** OP-TEE can protect keys from Linux, but not if someone can replace OP-TEE or BL31 with their own version.
- **Some markets require it.** Industrial security standards and regulations such as the EU Cyber Resilience Act push connected products toward a verified boot chain.

Skipping it is reasonable for prototypes, lab equipment and devices nobody can physically tamper with. If you do fuse, treat it as irreversible: a wrong key hash in a closed device bricks it. Always test in the open state first.

</details>

## BL2 - Platform Init: **First Stage and DRAM Init**

When BL1 finishes, the CPU wakes up running BL2 from on-chip SRAM, typically a few hundred kilobytes. Clocks and pins may already be partly set by boot configuration (section 4.1.2), but DDR is not usable yet. BL2's main job is to change that, then fetch the rest of the chain.

1. **Set itself up.** A stack in SRAM and exception vectors: just enough of an environment to run C code.
2. **Open the console.** BL2 initializes the UART so it can print logs. These are the first lines you see on the serial console, such as `NOTICE: BL2: v2.x`. If boot stops, they show where. Example serial console lines:
```
NOTICE:  UDIMM 18ADF2G72AZ-3G2R1

NOTICE:  16 GB DDR4, 64-bit, CL=15, ECC on, CS0+CS1
NOTICE:  BL2: v2.12.0(release):lf-6.12.49-2.2.0
NOTICE:  BL2: Built : 18:12:32, Dec  8 2026
```

3. **Finish clock and pin setup.** Whatever boot configuration did not cover. On chips with a rich configuration block, little is left; on others, BL2 does all of it.
4. **Set voltages, if needed,** through the PMIC.
5. **Bring up DRAM**.
6. **Load the next stages** from the boot device into DRAM.
7. **Verify them,** on a secured device.
8. **Hand over to BL31** and step aside.

In one sentence: BL1 prepares the hardware and places BL2 in SRAM; BL2 brings up DRAM, loads the rest of the chain into it, and hands over.

<details>
<summary>Why SRAM, not DRAM</summary>

At power-on there are two kinds of memory, and only one of them works.

|  | SRAM (on-chip) | DRAM (DDR) |
|---|---|---|
| Memory cell | 6 transistors forming a flip-flop | 1 transistor + 1 capacitor |
| Keeps its data | As long as power is on | Capacitors leak; every row must be refreshed (typically every 64 ms) |
| Ready at power-on | Yes | No: needs controller setup and training |
| Latency | A few nanoseconds | Roughly 50–100 ns |
| Typical size | 128 KB to 1 MB, inside the SoC | Gigabytes, separate chips on the board |
| Cost per bit | High (6 transistors) | Low (1 transistor) |

SRAM is fast and works immediately, but it takes so much silicon per bit that only a few hundred kilobytes fit on the chip. That is why the first stage must be small.

DRAM needs a memory controller to send refresh commands, handle row and column addressing, and keep its strict timing rules. It also needs training. Training is not about the memory cells: it tunes, for this exact board, when to sample each data line, because every trace on the PCB has a slightly different length and delay. Reading a DRAM cell does drain its capacitor, but the DRAM chip's own sense amplifiers write the value back automatically.

</details>

### Bringing Up DRAM

Bringing up DRAM takes four things, in this order.

**1. The right voltages.** At power-on, the PMIC switches on the SoC's power rails by itself, using default values stored inside it. Those defaults are enough to run the BootROM and SRAM at low speed, which is why BL1 never needs to talk to the PMIC. They are often not right for DDR or for full CPU speed. So BL2 may set the DDR rail (for example 1.1 V for LPDDR4) and raise the SoC and CPU voltages. Boards with fixed regulators skip this step, since their voltages are correct from the start.

**2. A path to the PMIC: I2C.** Most PMICs are controlled over I2C. To use it, BL2 turns on the I2C controller's clock, switches the right pins to their I2C function, and talks through a tiny polling driver with no interrupts. On the i.MX8M Mini, for example, U-Boot SPL sets the PCA9450 PMIC this way; on the STM32MP1, TF-A BL2 talks to the STPMIC1.

**3. The memory's parameters.** BL2 needs the memory's type, size and timings. For a plug-in module (a DIMM), it reads them over I2C from the small SPD EEPROM on the module. For memory soldered to the board, they are built into BL2.

**4. Controller setup and training.** BL2 programs the DDR controller with those parameters, then trains the interface (section 4.2.1). On i.MX8M chips this step even loads a firmware blob into the DDR PHY. When training succeeds, gigabytes of RAM are ready.

I2C is brought up more than once during boot. BL2 uses a minimal driver only to reach the PMIC or the SPD EEPROM. U-Boot later starts its own full driver, and Linux starts again from scratch, using the I2C node in the Device Tree. No stage relies on the setup the previous one left behind.

### Loading and Verifying The Next Stages

Once DRAM works, BL2 loads the remaining stages from the boot device into it, using its own small storage driver: BL31, the optional BL32 and BL33 (usually U-Boot). They usually travel together in one package file, whose format depends on which program fills the BL2 role.

On a secured device, BL2 checks each image's signature before using it. BL1 checked BL2; now BL2 checks the next links. This is the chain of trust: each stage trusts the next one only after checking it.

Finally, BL2 tells BL31 where it placed each image and jumps to it. BL2's work is done. Unlike BL31, it does not stay resident: the SRAM it used can be reused later.

**Who fills the BL2 role**

BL2 is a role, not a specific program. Several projects can fill it:

| Option | What it is | Package it loads | Typical users |
|---|---|---|---|
| U-Boot SPL (and TPL) | A cut-down build of U-Boot itself, sharing U-Boot's drivers. TPL is an even smaller stage for chips with very little SRAM. | FIT image | NXP i.MX8M, Allwinner, Rockchip, many others |
| TF-A BL2 | Part of Arm's Trusted Firmware-A, the same project as BL31, designed with secure boot in mind | FIP (`fip.bin`) | STM32MP1, NXP Layerscape, Arm reference platforms |
| Vendor's own loader | A closed-source first stage shipped by the chip maker | Vendor-specific | Rockchip (rkbin DDR init), Qualcomm (XBL), Allwinner (boot0 in vendor BSPs) |
| Other open projects | UEFI firmware (EDK2), coreboot, barebox | Their own formats | Arm servers, some Chromebooks, some industrial boards |

How they differ in practice:

- **Code base:** SPL shares its drivers with U-Boot; TF-A BL2 shares its code with BL31.
- **Security:** TF-A has a complete secure boot design built in (Trusted Board Boot). SPL supports signed FIT images but leans more on the vendor's tools.
- **Chip coverage:** SPL supports many more chips, including 32-bit ones with no secure world.
- **Openness:** vendor loaders are often closed. DDR init is the part vendors most often keep secret.

**Can you choose?** Sometimes, but the chip decides more than you do. Three things limit the choice:

1. **The BootROM's format.** Whatever you use must be packed in the header format and location the BootROM expects.
2. **Support for your chip, above all DDR init.** Switching works only if the other project has working DDR code for your chip and memory. This is the hardest part to port.
3. **The vendor's support.** The vendor tests and supports one path. Another may exist upstream, but without the vendor behind it.

In practice you use the vendor's default unless you have a strong reason, such as removing closed blobs or needing a specific secure boot feature. Some chips do offer both paths: STM32MP1 (TF-A BL2 is ST's default; U-Boot SPL also exists upstream), Allwinner (open U-Boot SPL or the vendor's boot0) and Rockchip (open U-Boot TPL/SPL on some chips, or the vendor's rkbin blobs).

## BL31 - Runtime Firmware: Secure Monitor

BL31 is the one stage that never leaves. It runs at EL3, the most privileged level, from a protected region of DRAM, and stays resident for as long as the system is on. Once Linux is running, BL1 and BL2 are long gone, so BL31 is the lowest software layer: below it there is only hardware.

It has two lives: a short setup at boot, and a long life as a service that runs only when called.

### **At boot: setting up the two worlds**

- **Its own environment:** a stack and exception vectors at EL3.
- **Memory:** it tells the TrustZone memory controller which DRAM regions belong to the secure world. Linux cannot even see those regions.
- **Interrupts:** it configures the GIC so secure interrupts go to the secure world and all others go straight to Linux.
- **Peripherals:** it can mark some of them, such as a crypto engine, as secure-only.
- **BL32:** if there is one, BL31 starts it. OP-TEE sets itself up and returns to BL31.
- **BL33:** finally, BL31 switches to the normal world and starts U-Boot at EL2.

```
BL2 → BL31 → BL32   (OP-TEE sets itself up)
            ← BL32   (returns: "ready")
      BL31 → BL33   (U-Boot, normal world)
```

The return from BL32 is not a new stage: BL31 never left.

### **At runtime: the** `smc` **call**

After boot, BL31 does nothing on its own. It runs only when the normal world calls it, with the `smc` (Secure Monitor Call) instruction:

```
x0      = which service (function ID)
x1–x3   = arguments
smc #0  → the CPU jumps to EL3, into BL31
        → BL31 does the work and puts the result in x0
        → the CPU returns to where Linux left off
```

To Linux this looks like an ordinary function call. Behind it, the CPU briefly climbs to the most privileged level and comes back down.

### **PSCI: power control for Linux**

BL31's main service is PSCI, the Power State Coordination Interface. Linux does not switch CPU cores or the board on and off by itself; it asks BL31.

| Request | What it does | When Linux uses it |
|---|---|---|
| `CPU_ON` | Starts a sleeping core | At boot, to bring up the other cores |
| `CPU_OFF` | Switches a core off | CPU hotplug |
| `CPU_SUSPEND` | Puts a core to sleep | Idle states |
| `SYSTEM_RESET` | Reboots the board | `reboot` |
| `SYSTEM_OFF` | Powers the board off | `poweroff` |

Example: starting the second core at boot.

1. Only core 0 is running; the others are asleep.
2. Linux sets `x0 = CPU_ON`, `x1 = core 1`, `x2 = the address to start from`, then executes `smc`.
3. BL31 wakes core 1 in hardware and points it at that address.
4. Core 1 starts running inside Linux. The same repeats for each remaining core.

<details>
<summary>Why do these jobs live in BL31 and not in Linux?</summary>

- **Security:** even if Linux is compromised, critical jobs like splitting memory and controlling the cores stay at the most privileged level.
- **A standard interface:** Linux makes the same PSCI calls on every ARM chip. BL31 knows the chip-specific power details, so Linux does not have to.

Linux learns that PSCI is available from the Device Tree, through a `psci` node with `method = "smc"`.

</details>

---

Linux never talks to OP-TEE directly. When it needs a secure service, such as "encrypt this with the hidden key", it sends the request to BL31 with `smc`. BL31 saves the normal world's registers, switches to the secure world and passes the request to OP-TEE. When the answer comes back, it restores everything and returns to Linux.

```
Normal world            Secure world
------------            ------------
Linux (EL1)             OP-TEE (S-EL1, optional)
     |                       ^
     +---- smc ---> BL31 (EL3) ---+
                     |
                  Hardware
```

Every request from the normal world to the secure world passes through BL31. There is no other door.

BL31 also offers a few smaller services: workarounds for CPU security flaws such as Spectre, and vendor-specific services (called SiP services) that chip makers add for their own chips.

### **What BL31 does not do**

BL31 is not a hardware abstraction layer. It covers a narrow set of jobs: power control, switching worlds and a few vendor services. Everything else, Linux does itself, with its own drivers, writing directly to the hardware's registers.

Take a UART. When an application writes to it, the path never leaves the normal world:

```
Application (EL0)   write("hello")
     | system call
Linux kernel (EL1)  tty layer -> 8250 UART driver
     | writes to a register at the UART's base address
Hardware            the UART sends the bits
```

Incoming data takes the same short path in reverse: the UART raises an interrupt, the GIC delivers it straight to Linux, and the driver reads the register.

| Operation | Goes through BL31? |
|---|---|
| UART, Ethernet, I2C, SD card, USB | No: Linux's own drivers |
| Reading and writing RAM | No |
| `reboot`, `poweroff` | Yes: PSCI |
| Starting the other cores | Yes: PSCI |
| Asking OP-TEE for a service | Yes: world switch |

Because Linux drives the hardware itself, it must know where every device is: its address, its interrupt and its type. On ARM, that is the Device Tree's job. The Device Tree even tells Linux which jobs to hand to BL31, through the `psci` node.

BL31 does use the same UART early on, with its own tiny driver, to print its `NOTICE: BL31: ...` lines. Once Linux is up, Linux owns the UART and BL31 normally stays silent.

### **Is BL31 required?**

Not strictly. Some boards start the other CPU cores with a simpler method called spin-table: the cores wait in a loop at a known memory address, and Linux wakes them by writing a jump address there. No firmware has to stay resident. The Raspberry Pi's 64-bit boot worked this way for a long time.

The price is power management. Without PSCI, Linux cannot properly switch cores off or suspend the system. That is why almost every modern Armv8 board keeps BL31.

Before TF-A became the standard, some vendors shipped their own EL3 monitor. NXP's Layerscape chips, for example, used a component called PPA; NXP has since moved them to TF-A.

## BL32 - OP-TEE

BL32 is a small operating system that runs in the secure world. In the vault-room picture, BL31 is the guard at the door; BL32 is the clerk working inside. The most common one is OP-TEE.

- **Where:** at S-EL1 (Secure world, EL1 authority), the secure world's kernel level, in the secure region of DRAM that Linux cannot see.
- **When:** BL31 starts it at boot. It sets itself up, hands control back to BL31, then sleeps until someone needs it.

BL32 handles work that must stay hidden even from Linux:

- **Key storage:** encryption keys live in secure memory. Linux can say "encrypt this", but never sees the key.
- **Secure storage:** encrypted data that only the secure world can open.
- **Cryptography:** signing and verifying.
- **DRM, payments, fingerprints:** mostly on phones.

The small programs that do this work are called Trusted Applications (TAs). They run on top of BL32, at S-EL0.

Linux never talks to BL32 directly. Every request goes through BL31's door:

```
Linux app -> Linux TEE driver -> smc -> BL31 -> OP-TEE -> Trusted App
                                   <- the answer returns the same way
```

The Linux side is already in mainline: the kernel has a TEE framework with an OP-TEE driver, and a user-space library sends requests through it.

### **Booting Without BL32**

BL32 is optional, and many boards boot without it. If TF-A is built without OP-TEE support and `fip.bin` carries no BL32, BL31 goes straight to BL33:

```
BL2 -> BL31 -> BL33 (U-Boot)
```

The secure world then holds only BL31. For most embedded Linux boards this is perfectly normal; you add BL32 only when you have a real security need.

On 32-bit chips such as the STM32MP1, OP-TEE can also take over BL31's job as the secure monitor.

### Why A Small OS and Not Linux

- **Less code, fewer holes.** Every line of code in the secure world must be trusted. This trusted code is called the TCB (Trusted Computing Base). Linux is tens of millions of lines, with thousands of drivers and a steady stream of security fixes. A TEE is kept deliberately small, so it can be reviewed, tested and certified.
- **Small needs.** The secure world stores keys, encrypts and verifies signatures. It needs no file system, networking, display or thousands of drivers; Linux in the normal world already does those.
- **A different way of running.** A TEE does not run all the time. It wakes up when called, does its job and goes back to sleep. Linux is built to run continuously and manage everything.
- **Little memory.** The secure region is usually a small part of DRAM, tens of megabytes. Linux would not fit comfortably.

You do not build a whole office inside the vault room: just a safe, a desk and one trusted clerk. The office work happens outside, in the normal building.

### **OP-TEE and The Alternatives**

| TEE | Owner | Where it is used |
|---|---|---|
| OP-TEE | Open source (TrustedFirmware.org) | Embedded Linux: NXP, ST, TI, AMD/Xilinx, Rockchip and others |
| Trusty | Google, open source | Android devices, such as Pixel phones |
| QTEE | Qualcomm, closed | Qualcomm-based phones |
| Kinibi | Trustonic, commercial | Some MediaTek and Samsung devices |
| TEEgris | Samsung, closed | Samsung phones with Exynos chips |

Arm does not mandate OP-TEE: TF-A has world-switch code for several TEEs, not just OP-TEE. OP-TEE became the default in embedded Linux for practical reasons:

- **Open and free:** the most accessible TEE outside the phone world.
- **Already in Linux:** its driver is part of the mainline kernel.
- **Same family as TF-A:** both live under TrustedFirmware.org.
- **Standard interfaces:** it implements GlobalPlatform's TEE APIs, so trusted applications can move between TEEs.
- **Vendor ports:** chip makers such as NXP, ST and TI ship ready OP-TEE ports for their chips.

On phones the picture is different: chip and phone makers mostly use their own closed TEEs.

## BL33 - U-Boot

U-Boot is the bootloader most people actually see: it prints a banner on the serial console and offers a shell. It runs in the normal world, usually at EL2.

By now DRAM works, so U-Boot can be a full program with real drivers for SD/eMMC, USB, Ethernet and filesystems. Its job is to load three things into memory and start the kernel:

1. The kernel image (`Image` on arm64, `zImage` on 32-bit ARM)
2. The Device Tree blob (`.dtb`)
3. Optionally, an initramfs

It also writes the kernel command line into the Device Tree's `chosen` node. Before handing over, it patches the DT with facts only it knows, such as the real RAM size and the board's MAC address.

How U-Boot decides what to load:

- `boot.scr`**:** a small script of U-Boot commands
- `extlinux.conf`**:** a simple menu file, like a GRUB config (standard distro boot)
- **FIT image:** one file bundling the kernel, DTBs and initramfs, which can be signed
- **UEFI:** U-Boot can also act as UEFI firmware and start GRUB (section 8)

**Is U-Boot required?**

No. TF-A can use the Linux kernel itself as BL33 and start it directly. U-Boot's own SPL has a similar shortcut, called Falcon mode, that boots Linux straight from the first stage. Systems that must boot very fast use these paths.

The price is everything that makes U-Boot useful:

- no interactive shell for debugging;
- no choice of boot source (SD, eMMC, USB, network);
- no environment variables to change settings on the board;
- no Device Tree fixups at boot: RAM size, MAC addresses and boot arguments must be fixed in advance;
- no update or fallback logic, such as booting a backup kernel.

The opposite is not possible: U-Boot cannot replace Linux. It is a bootloader, not an operating system. It runs one task at a time, has no scheduler, no memory protection and no user space, and its drivers do just enough to load the kernel. It is built to run for a few seconds and step aside.

### A Real U-Boot Boot Log, Piece by Piece

Below is the console output of U-Boot on an NXP LS1046ARDB board booting from an SD card, cut into pieces. Almost every stage of this chapter leaves a trace in it.

**Identity**

```
U-Boot 2025.04 (Dec 15 2026 - 17:35:33 +0300)

SoC:  LS1046AE Rev1.0 (0x87070010)
```

U-Boot's version and build date, then the chip. The "E" in LS1046AE marks the variant with the security engine.

**BL1's settings: clocks and the configuration block**

```
Clock Configuration:
       CPU0(A72):1800 MHz  CPU1(A72):1800 MHz  CPU2(A72):1800 MHz
       CPU3(A72):1800 MHz
       Bus:      600  MHz  DDR:      2100 MT/s  FMAN:     700  MHz
Reset Configuration Word (RCW):
       00000000: 0c150012 0e000000 00000000 00000000
       00000010: 11335559 40005012 60040000 c1000000
       00000020: 00000000 00000000 00000000 00238800
       00000030: 20124000 00003101 00000096 00000001
...
Using SERDES1 Protocol: 4403 (0x1133)
Using SERDES2 Protocol: 21849 (0x5559)
```

This is the configuration block that the chip's hardware applied during BL1 (section 4.1.2), read back from the chip. The clock rates come from the PLL ratios in it. The word at offset `0x10`, `11335559`, holds the two high-speed lane (SerDes) protocols that U-Boot then decodes: `0x1133` and `0x5559`. The same numbers appear in the name of the vendor's configuration file for this board.

**Board and DRAM: BL2's work**

```
Model: LS1046A RDB Board
Board: LS1046ARDB, boot from SD
...
DRAM:  15.9 GiB (DDR4, 64-bit, CL=15, ECC on)
       DDR Chip-Select Interleaving Mode: CS0+CS1
```

"boot from SD" is the boot source the BootROM used. The DRAM line reports what BL2 achieved (section 4.2.3); U-Boot only prints the result. TF-A's own `NOTICE: BL2` and `NOTICE: BL31` lines appear before this output when its log level allows.

**PCIe: a discoverable bus at work**

```
PCIe1: pcie@3400000 Root Complex: no link
PCIe2: pcie@3500000 Root Complex: no link
PCIe3: pcie@3600000 Root Complex: no link
```

The lane settings from step 2 enabled three PCIe controllers. U-Boot probed each one and found no card: "no link". Plug a card in, and U-Boot finds it by its own IDs, with no description needed (section 2.1).

**U-Boot's own drivers and Device Tree**

```
Core:  61 devices, 20 uclasses, devicetree: separate
NAND:  512 MiB
MMC:   FSL_SDHC: 0
```

U-Boot found 61 devices of 20 kinds (U-Boot calls the kinds "uclasses": serial, I2C, MMC and so on) through its own Device Tree, appended to its binary: that is what "separate" means. Then the storage: 512 MiB of NAND flash and the SD card controller.

**Environment variables**

```
Loading Environment from MMC... Reading from MMC(0)... *** Warning - bad CRC, using default environment
```

There is no saved environment on the SD card yet, so U-Boot falls back to the defaults built into it. This is harmless: `saveenv` writes one. Before you do, make sure the environment area on the card does not overlap other images stored there.

**Console, board EEPROM and security engine**

```
EEPROM: NXID v1
In:    serial@21c0500
Out:   serial@21c0500
Err:   serial@21c0500
SEC0:  RNG instantiated
```

The console is the UART at `0x21c0500`, the same one discussed in section 4.3.5; U-Boot found it in its Device Tree. The EEPROM, read over I2C, holds board data such as the MAC addresses. SEC0 is the chip's security engine, whose random number generator is now running.

**Network: U-Boot loads a firmware**

```
MMC read: dev # 0, block # 18432, count 128 ...
Fman1: Uploading microcode version 106.4.18
eth0: fm1-mac3, eth1: fm1-mac4, eth2: fm1-mac5, eth3: fm1-mac6, eth4: fm1-mac9, eth5: fm1-mac10
```

Block 18432 × 512 bytes = 9 MiB: U-Boot reads the network engine's microcode from that offset on the SD card and uploads it. Only then do the six Ethernet ports exist. This microcode is one of the firmware files the BSP places on the card.

**Autoboot and the boot script**

```
Hit any key to stop autoboot:  0
scanning bus for devices...
SATA link 0 timeout.
...
switch to partitions #0, OK
mmc0 is current device
Scanning mmc 0:1...
Found U-Boot script /boot.scr
1407 bytes read in 1 ms (1.3 MiB/s)
## Executing script at 80000000
[boot] start boot.scr
31857 bytes read in 2 ms (15.2 MiB/s)
[boot] fdtfile loaded
45853184 bytes read in 1887 ms (23.2 MiB/s)
[boot] kernel loaded
```

A countdown of 0 means U-Boot does not wait at all; raise `bootdelay` to get a chance to stop in the shell. The standard boot scan looks at SATA first, finds no disk, then scans partition 1 of the SD card and finds `boot.scr` (section 4.5.2). The `[boot]` lines are messages printed by that script itself. It loads the Device Tree blob (31 KB) and then the kernel `Image` (about 45 MB) into DRAM.

**Device Tree fixups**

```
## Flattened Device Tree blob at 90000000
   Booting using the fdt blob at 0x90000000
Working FDT set to 90000000
   Loading Device Tree to 000000008ffe5000, end 000000008ffffc70 ... OK
Working FDT set to 8ffe5000
WARNING failed to get smmu node: FDT_ERR_NOTFOUND
```

U-Boot copies the DTB to its final place and applies its fixups: the real RAM size, the MAC addresses from the EEPROM, the boot arguments (section 4.5.1). The warning means U-Boot wanted to write settings for the SMMU, the unit that controls memory access by DMA devices, but did not find an SMMU node under the name it expects in this DTB. It is usually harmless if Linux does not use the SMMU. If a DMA-capable device (a PCIe card, the network) misbehaves later, this is the first place to look.

**Handoff**

The log is cut here. Next comes `Starting kernel ...`: `booti` puts `0x8ffe5000`, the address of the fixed-up DTB, into `x0` and jumps to the kernel.

**Summary: which stage left which trace**

| Log lines | Left by |
|---|---|
| RCW dump, clock rates, SerDes protocols | BL1 (the chip's configuration hardware) |
| `DRAM: 15.9 GiB` | BL2 (TF-A) |
| PCIe "no link" | A discoverable bus being scanned |
| `devicetree: separate`, `serial@21c0500` | U-Boot's own Device Tree |
| Environment warning | BL33: environment variables |
| Network microcode | BL33 preparing hardware |
| `boot.scr`, kernel and DTB loading | BL33's main job |
| `Loading Device Tree ... OK` | BL33's Device Tree fixups |
| (next) `Starting kernel ...` | The handoff to Linux |

## **Handoff: Entering Linux**

### arm64

Linux defines exactly what state it expects when it starts (`Documentation/arch/arm64/booting.rst`). On arm64:

- Register `x0` holds the physical address of the DTB; `x1` to `x3` are zero
- The MMU and the data cache are off
- Interrupts are masked
- The CPU is at EL2 (preferred, so KVM can use virtualization) or at non-secure EL1
- Only the first core runs; the others wait to be started through PSCI

That one register is the whole handoff. Everything the kernel will ever learn about the board sits behind the address in `x0`.

### 32-Bit ARM

The idea is the same, but the details differ, partly because 32-bit ARM is older than the Device Tree. Back then, the kernel identified the board by a "machine type" number in `r1`, and each board had its own hand-written C file inside the kernel (the board files of section 1.4). Hardware details arrived in `r2` as a simple list called ATAGs. When the Device Tree came, `r2` began pointing to the DTB instead, and `r1` stayed for compatibility. arm64 was born in the Device Tree era, so it never had board files or machine numbers.

---

|  | 64-bit ARM (arm64) | 32-bit ARM (arm) |
|---|---|---|
| Kernel's rules | `Documentation/arch/arm64/booting.rst` | `Documentation/arch/arm/booting.rst` |
| Registers | `x0`–`x30` | `r0`–`r15` |
| DTB address in | `x0` | `r2` |
| Other registers | `x1`–`x3` = 0 | `r0` = 0, `r1` = machine type |
| Kernel image | `Image` | `zImage` (compressed) |
| U-Boot command | `booti` | `bootz` |
| Privilege model | EL0–EL3 | Processor modes |
| Example chips | NXP LS1046A, i.MX8M | STM32MP1, i.MX6 |

Both still matter: many embedded products run on 32-bit chips.

## Real Example: The i.MX8M Mini Chain

Here is the full chain on NXP's i.MX8M Mini, a 64-bit Armv8-A chip with Cortex-A53 cores:

| Stage | Runs from | Exception level | Job |
|---|---|---|---|
| BootROM | On-chip ROM | EL3 (secure) | Reads the boot pins, loads SPL into on-chip SRAM, optionally checks its signature (HAB) |
| U-Boot SPL | On-chip SRAM (OCRAM) | EL3 (secure) | Clocks, PMIC, DDR training with firmware blobs, loads the next images |
| TF-A BL31 | DRAM, secure region | EL3 (secure) | Sets up PSCI, stays resident, switches to the normal world |
| OP-TEE (BL32, optional) | DRAM, secure region | S-EL1 | Trusted OS for keys and secure services |
| U-Boot proper (BL33) | DRAM | EL2 (non-secure) | Loads `Image`, DTB and initramfs, runs `booti` |
| Linux kernel | DRAM | Enters at EL2, runs at EL1 | Reads the DTB from `x0`, starts binding drivers (section 7) |

On the i.MX8M, SPL, the DDR firmware, BL31, OP-TEE and U-Boot are packed into one file, `flash.bin`, written near the start of the SD card or eMMC.

For comparison, the 32-bit STM32MP1 runs ROM → TF-A BL2 → OP-TEE (as secure monitor) → U-Boot → Linux, with no BL31.
