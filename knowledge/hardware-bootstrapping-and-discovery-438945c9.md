What happens between the moment a board gets power and the moment its kernel knows every piece of hardware? This series follows that path from the chip's first instruction to a Linux kernel with a driver bound to every device. It starts with why x86 and ARM machines solve the problem so differently, then walks the boot chain one stage at a time.

> 🧭 **Scope:** from power-on until every device has a driver. What the kernel does after that, and how kernels are built and maintained, is the subject of [OS Architecture and Kernel Ecosystem](https://app.notion.com/p/436945c9dc4380e2b4e7eb5fc5490b97).

## The big picture

```
Power
  ↓
BL1  BootROM          fixed in the chip; picks the boot source, loads BL2 into SRAM
  ↓
BL2  Platform init    brings up DRAM, loads the next stages
  ↓
BL31 Secure monitor   sets up the two worlds, stays resident at EL3
  ⇅
BL32 OP-TEE           secure OS (optional)
  ↓
BL33 U-Boot           loads the kernel and the Device Tree
  ↓
Linux                 x0 = DTB address → reads the Device Tree → binds drivers
```

## Reading map

| # | Page | In one sentence | State |
|---|---|---|---|
| 01 | [Untitled](https://app.notion.com/p/438945c9dc4380238927f5d97437fc7d) | Why x86 is one standard platform and every Arm SoC is unique | Written |
| 02 | [Untitled](https://app.notion.com/p/438945c9dc43805aacd7c7a0b7fb1b08) | Which hardware identifies itself and which must be described | Written |
| 03 | [Untitled](https://app.notion.com/p/438945c9dc4380178ddde28712cc686f) | How a PC boots through UEFI and describes itself with ACPI | Planned |
| 04 | [Untitled](https://app.notion.com/p/438945c9dc438039abf0ec23d90231e3) | BL1 to U-Boot, stage by stage, with a real boot log | Written |

## Coming next

- **The BSP:** what a Board Support Package contains, and how a real one is built
- **The Device Tree:** syntax, key properties, layering, bindings and overlays
- **From description to driver:** how the kernel reads the Device Tree and binds drivers
- **ARM meets x86:** SystemReady, UEFI and ACPI on ARM
- **Hands-on lab:** commands to see all of this on a real board

## Key takeaways

1. The real divide is not x86 versus ARM, but hardware that can identify itself versus hardware that must be described.
2. BL1's code is fixed in silicon, but much of what it reads is yours: boot pins, fuses and the configuration in the boot image.
3. BL2 exists because DRAM does not work at power-on; its main job is to make it work.
4. BL31 never leaves. Linux calls it with `smc` for power control and to reach the secure world; everything else, Linux does with its own drivers.
5. The whole handoff is one register: `x0` holds the address of the Device Tree, and everything the kernel learns about the board sits behind it.

## Glossary

| Term | Meaning |
|---|---|
| BL1–BL33 | Boot stages, named by Trusted Firmware-A: BootROM, first stage, secure monitor, secure OS, normal-world bootloader |
| EL0–EL3 | Exception levels: privilege levels of an Armv8 CPU, from applications (EL0) to the secure monitor (EL3) |
| S-EL1 | Exception level 1 in the secure world, where a secure OS such as OP-TEE runs |
| TrustZone | Arm's split of the chip into a normal world and a secure world |
| TF-A | Trusted Firmware-A, Arm's reference firmware that provides BL2 and BL31 |
| PSCI | Power State Coordination Interface: how Linux asks BL31 to start, stop or reset CPU cores |
| SMC | Secure Monitor Call: the instruction that takes the CPU to EL3 |
| TEE | Trusted Execution Environment: a small secure OS, such as OP-TEE |
| SPL | Secondary Program Loader: a cut-down U-Boot that can fill the BL2 role |
| FIP | Firmware Image Package (`fip.bin`): TF-A's bundle of BL31, BL32 and BL33 |
| DTB | Device Tree Blob: the compiled hardware description handed to the kernel |
| ACPI | The hardware description format x86 firmware gives to the OS |
| RCW | Reset Configuration Word: the configuration block NXP Layerscape chips apply before any code runs |
