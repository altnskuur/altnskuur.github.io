---

How a processor is sold decides how much of the computer around it is standard. That, in turn, decides how an operating system learns what hardware it is running on. So before boot chains, firmware or Device Trees, it pays to look at the two business models behind today's chips.

The x86 world sells a complete, standardized platform: CPU, chipset and the rules that tie them together, the same on every PC.

The Arm world sells designs, not chips. Dozens of vendors buy those designs and combine them with their own parts into SoCs that are each unique.

## x86: One Integrated Platform

Intel and AMD sell processors, but what really ships with them is a whole platform. The CPU, the chipset beside it and the rules for how they talk are designed together. A motherboard maker builds on that reference design instead of inventing its own.

This goes back to the IBM PC of 1981. IBM published the machine's architecture, Compaq and others cloned its BIOS, and "PC compatible" became a de facto standard. Every x86 machine since has inherited the same basic shape: the same boot entry point and the same ways of finding memory and devices.

The platform has changed with the hardware, but stayed uniform. The memory controller moved from the northbridge into the CPU itself (AMD in 2003, Intel in 2008). What remains beside the CPU is Intel's Platform Controller Hub (PCH) or AMD's chipset, carrying USB, SATA and extra PCIe lanes. The rules are written down as open industry specifications: PCI Express from PCI-SIG, and ACPI and UEFI, both now maintained by the UEFI Forum.

Firmware is a separate layer with its own supply chain. Independent BIOS vendors such as AMI, Phoenix and Insyde write the base UEFI firmware. The board maker (Asus, MSI, Dell, Lenovo) customizes it for its board. It lives in a SPI flash chip on the motherboard, not inside the CPU. One of its jobs is to describe the board to the operating system in the standard ACPI format.

The result is an unusual mix. The instruction set is closed: only Intel and AMD build mainstream x86 chips, under a cross-license. But the platform around it is open and uniform, which is why one installer image boots on almost any PC.

## ARM: Selling IP, Not Chips

Arm designs processors but has never manufactured them. It sells the right to use its designs: an upfront license fee, then a royalty on every chip shipped. The companies that buy those licenses build and sell the actual silicon.

There are two main kinds of license:

| License | What the buyer gets | What the buyer does with it | Examples |
|---|---|---|---|
| Core (processor) license | A finished CPU design, e.g. Cortex-A53, Cortex-A72, Cortex-M4 | Places it in its own chip unchanged | STMicroelectronics, NXP, Allwinner, Broadcom (Raspberry Pi) |
| Architecture license | The right to implement the Arm instruction set (Armv8-A, Armv9-A) | Designs its own CPU core from scratch | Apple (M-series), Qualcomm (Oryon) |

Either way, Arm fixes only the CPU side of the chip. The instruction set, exception levels, MMU and generic timer are part of the architecture. Arm also offers standard building blocks, such as the GIC interrupt controller and the AMBA on-chip buses, which most vendors use. They are not mandatory: Apple, for example, uses its own interrupt controller

Everything outside the CPU cluster is the chip vendor's decision. That covers the memory controller, the peripherals, how they are wired and where each one sits in the address map.

This is why the model scales so well. A vendor pays for a proven CPU and spends its own effort on what sets its product apart: a motor-control timer, a camera pipeline, special low-power modes. The price is that no two chips look alike to software. For embedded chips there is no Arm equivalent of the "PC compatible" platform (Arm's attempt to create one, SystemReady, is in section 8).

## From Silicon to Product

A chip on its own is not a computer. Between bare silicon and a working product there are a few standard levels, each adding parts around the one before it: SoC → SiP → SoM → carrier board, or simply SoC → SBC.

### SoC - System on Chip

A System on Chip (SoC) puts what used to be a whole motherboard onto one piece of silicon. A typical application SoC, such as NXP's i.MX8M (Arm), Intel's Atom x6000E (x86) or StarFive's JH7110 (RISC-V), holds:

- One or more CPU clusters (Arm Cortex-A53, Intel Atom, SiFive U74 on RISC-V), often with a small microcontroller core for real-time work
- An interrupt controller (Arm's GIC on Arm chips, the APIC on x86, the PLIC on RISC-V) and timers
- A DDR memory controller and some on-chip SRAM
- A BootROM holding the first code that runs (section 4)
- Clock and reset controllers (RCC on ST chips, CCM on NXP chips)
- Peripherals: UART, I2C, SPI, GPIO, USB, Ethernet MAC, SD/eMMC
- Accelerators: GPU, video codec, crypto engine

All of this is wired together by on-chip buses: Arm's AMBA family (AXI, AHB, APB) on most Arm and many RISC-V chips, Intel's and AMD's own fabrics on x86.

The peripherals come from many sources. Some the vendor designs itself; many are licensed from IP companies such as Synopsys (DesignWare) or Cadence. So the same USB or Ethernet block can turn up in chips from several vendors.

Each block gets a window in the chip's physical address space. The SoC designer chooses it and publishes it in the chip's reference manual. To the CPU, a peripheral is just a range of addresses: write to its registers and it acts. Nothing in that range says what the block is, and the on-chip buses have no way to list what is attached. That is the root of section 2.

The first I2C controller shows how much this varies. Each chip puts it at a different address, and each uses a different design that needs its own Linux driver (addresses from the upstream Linux `.dtsi` files):

| SoC | Vendor | First I2C controller at | Linux driver |
|---|---|---|---|
| STM32MP15 | STMicroelectronics | `0x40012000` | `i2c-stm32f7` |
| i.MX8M Mini | NXP | `0x30A20000` | `i2c-imx` |
| A20 | Allwinner | `0x01C2AC00` | `i2c-mv64xxx` |

The Allwinner row is a typical case of reused IP. Its I2C block is compatible with a Marvell design, so Linux drives it with the Marvell driver.

Linux can drive none of these until something tells it "an STM32 I2C controller sits at `0x40012000`, on this interrupt line". On embedded ARM, that something is the Device Tree (section 6).

SoCs exist on every architecture; Arm simply has the most of them. What makes a SoC easy or hard to boot is not its CPU but whether it follows a platform standard. Intel and AMD SoCs keep the PC rules: built-in devices appear as PCI devices on an internal bus (they show up in `lspci`), and the rest, such as I2C or UART, are described in ACPI tables. So a generic Ubuntu image boots on an Atom SoC. Most Arm and RISC-V SoCs follow no such standard, and that is the problem the rest of this post deals with.

### SiP - System in Package

Several dies sealed inside one chip package, typically the SoC plus its DDR memory, sometimes a power-management chip (PMIC) and flash too. From the outside it looks like one chip. The hardest part of the board design, routing the high-speed DDR lines, is already done inside the package. Example: the Octavo OSD32MP1, which packs an STM32MP15 with DDR3 memory and a PMIC.

What your board still has to provide:

- **Power input:** a single supply (e.g. 5 V) going into the built-in PMIC
- **Boot storage:** SD card slot, eMMC or QSPI flash. Usually not inside the SiP; check the datasheet of the one you pick.
- **Connectors:** USB, Ethernet jack (often plus a PHY chip), display, GPIO headers, debug UART
- **Boot mode pins and a reset button**
- **Some decoupling capacitors** near the package

### SoM - System on Module

A small circuit board carrying the SoC (or SiP) and everything it needs to run: DDR RAM, eMMC flash, PMIC, crystals, sometimes an Ethernet PHY or Wi-Fi chip. It does nothing alone; it plugs into a carrier board through a connector or solder pads. Also called a CoM (Computer on Module). Examples: the Raspberry Pi Compute Module, and [i.MX](http://i.mx/) modules from Toradex or Variscite. With a SoM, the BSP usually comes from the module vendor, not straight from the chip maker.

### SBC - Single Board Computer

A complete computer on one board, ready to use out of the box: SoC, RAM, storage slot and connectors on the same board. Examples: Raspberry Pi 5, BeagleBone. SBCs are ideal for learning and prototypes; finished products more often use a SoM on a custom carrier board.

---

| Option | What you buy | Board you design | Board difficulty |
|---|---|---|---|
| SoC | A bare chip | Everything, including DDR routing and power sequencing | Hardest (often 6–10 layers) |
| SiP | A chip with DDR and PMIC inside | A main board, with the SiP soldered on | Medium (often possible on 4 layers) |
| SoM | A small finished computer board | A carrier board the SoM plugs into | Easiest |
| SBC | A complete board | None | No design needed |

---

The two business models leave software with two very different jobs.

On x86, the platform is the same everywhere, so one operating system image can serve millions of different machines. Hardware makers compete inside the standard, not around it. The board's firmware describes the board to the OS, and devices on PCIe and USB identify themselves. Microsoft or Canonical can ship one installer and expect it to boot.

On embedded Arm, every SoC is different, and so is every board built around it. The OS cannot find the hardware by itself, so someone has to describe it, and often supply a boot chain for that specific chip too. That someone is the chip or board vendor, through a BSP. This is why Arm Linux distributions such as Armbian ship a separate image for each board.

Neither side is simply better. Arm's freedom gives cheap, low-power chips shaped exactly for their product. The price is portability: software has to be told what x86 software can discover. Early Arm Linux paid this price in C code, with one hand-written "board file" per board inside the kernel. The Device Tree (section 6) and Arm's SystemReady program (section 8) are the two main answers to that problem.
