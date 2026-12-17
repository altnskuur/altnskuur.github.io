---

A Board Support Package (BSP) is everything you need, beyond the chip itself, to run an operating system on a specific board. The vendor gives you the silicon; the BSP is the software that makes that silicon, on that board, boot and work.
A useful picture: the Device Tree is the map, the bootloaders are the road builders, the kernel and its drivers are the vehicles, and the BSP is the whole logistics package that brings them together, tested as a set.

## What is Inside

| Part | What it does | Typical example |
|---|---|---|
| Boot configuration | Chip settings applied before any code runs | Boot pins, fuses or a configuration block in the boot image (section 4.1.2) |
| First-stage firmware | Brings up DRAM, loads the next stages | TF-A BL2 or U-Boot SPL |
| Secure firmware | Secure monitor and power control | TF-A BL31, optionally OP-TEE as BL32 |
| Bootloader | Loads the kernel and DTB, offers a shell | U-Boot (BL33) |
| Kernel | The vendor’s kernel tree, with SoC support and patches | A vendor kernel based on an LTS release |
| Device Trees | Hardware description for each supported board | A SoC `.dtsi` plus one `.dts` per board |
| Drivers | Support for the SoC’s peripherals, some not yet in mainline | Network, crypto, PCIe, SD/eMMC controllers |
| Firmware blobs | Binary code for on-chip engines | Network engine microcode, DDR training firmware, GPU or video firmware |
| Kernel configuration | Which drivers and features are built | A `defconfig` plus vendor fragments |
| Root filesystem | User space: libraries, tools, init | A Debian/Ubuntu-based or Yocto-built rootfs |
| Build system | Fetches, builds and packs all of the above | A vendor build tool or Yocto layers |
| Image layout and flashing tools | Where each image goes on SD, eMMC or flash | The vendor’s layout definition and flashing tools |
| Documentation | Release notes, user guide, known issues | The vendor’s BSP user guide |

So a BSP is not one file. It is a set of matched versions of many components that the vendor has tested together.

## Who Provides It

There are usually three layers:

1. **The SoC vendor’s BSP** supports the chip and the vendor’s own reference or evaluation boards.
2. **A SoM or board vendor’s BSP** takes the SoC BSP and adapts it to that vendor’s module or board.
3. **Your product BSP:** when you design your own board, you adapt one of the above to your hardware. This is called porting the BSP, or board bring-up.

## Porting a BSP to a Custom Board

When a custom board is built around the same chip as a reference board, this is what typically changes, stage by stage:

| Stage | What you adapt | Why |
|---|---|---|
| Boot configuration | High-speed lane protocols, clocks, pin functions, I/O voltages | Your board wires the lanes and pins differently |
| First stage (BL2/SPL) | DDR settings, board-specific init | Different memory parts and PCB traces |
| U-Boot | A new board directory, `defconfig`, U-Boot’s DT, environment, boot script | Different console, storage, Ethernet PHYs, EEPROM |
| Kernel Device Tree | A new `.dts` for your board | Your sensors, PHYs, regulators, LEDs, GPIOs |
| Kernel drivers | Enable drivers for your parts; sometimes write new ones | Chips the reference board does not have |
| Root filesystem | Your applications and services | Your product |
| Image layout | Same idea, maybe different boot media | For example booting from eMMC or flash instead of SD |

The usual approach is to start from the closest reference board, copy its boot configuration, U-Boot board files and `.dts`, then change only what differs. Verify each stage on the boot log before moving to the next.

## Vendor Kernel vs Mainline

The mainline Linux kernel supports many chips, but often not every feature of a new SoC on day one. So vendors maintain their own kernel fork: mainline plus their patches, plus drivers not yet accepted upstream. These forks are usually based on an LTS (long-term support) release and updated with each BSP release.

|  | Vendor kernel | Mainline kernel |
|---|---|---|
| Hardware support | Most complete for that SoC | May lack some features |
| Tested by the vendor | Yes | Not with your exact board |
| Security fixes and new features | Only when the vendor releases | Continuous |
| Long-term maintenance | Depends on the vendor’s schedule | Community-maintained |

Moving vendor patches into mainline is called upstreaming. The more of a BSP is upstream, the easier it is to update later. Blog 2 picks up this story.

## How a BSP is Built

Vendors usually offer two ways to build the same BSP:

- **A vendor build tool:** a set of scripts with one step per component, typically boot configuration, TF-A (BL2 and the FIP with BL31/BL32/BL33), U-Boot, the kernel with its DTBs and modules, firmware collection into a bootable image with the right layout, and the root filesystem. Quick to start with; common for evaluation and development.
- **Yocto:** the same job done with layers (the vendor’s BSP layers), a recipe for each component and a machine configuration for each board. More work to learn, but reproducible and widely used in production.
