---

Before an operating system can use a device, it needs to know three things: that the device exists, where its registers are, and which interrupt it raises. It also needs to know what kind of device it is, so it can pick the right driver.

Hardware splits into two groups here. Some devices can be asked, and they answer with their own identity. Others cannot be asked at all, so the OS must be told about them in advance. This single distinction explains most of the rest of this post.

## Busses That Enumerate Themselves

**PCI and PCIe** were designed to be discovered. Every device has a standard configuration space, a small block of registers in the same layout on every device. At fixed offsets it holds a Vendor ID, a Device ID and a class code. Intel's vendor ID, for example, is `0x8086`.

At boot, firmware and the OS scan every possible bus, device and function number and read the Vendor ID. A value of `0xFFFF` means nothing is there. Anything else is a real device, and it has just named itself.

The device also says how much address space it needs, through its Base Address Registers (BARs). The firmware or OS then assigns it an address window. Interrupts are configured the same way, through MSI or MSI-X. So the OS learns what the device is, where it is and how it signals, all from the device itself. A driver claims it by matching the vendor and device ID pair, which `lspci -nn` shows in brackets.

**USB** works on the same idea. When a device is plugged in, the host controller resets the port, gives the device an address and reads its device descriptor. That descriptor carries a vendor ID, a product ID and a class. A driver can match one exact product, or a whole class: any USB mass-storage device works with one generic driver.

One catch: discovery always starts somewhere. The PCIe root or the USB host controller must itself be found first. On a PC the USB controller is a PCIe device. On a SoC it is usually a memory-mapped block, which brings us to the second group.

## Memory-Mapped Peripherals with No ID

Inside a SoC, most peripherals simply sit at fixed addresses on the on-chip bus. There is no configuration space and no standard ID register. Some blocks have a version register, but at an offset specific to that block, so you must already know what it is to read it.

You cannot even probe safely. Reading an address where nothing exists may return garbage, return zero, or trigger a bus fault that crashes the CPU. And the rest of a peripheral's wiring is fixed when the chip is designed: which interrupt line it uses, which clock feeds it, which reset line controls it, which pins it can reach. All of this lives only in the chip's reference manual.

The devices on the board are no better. **I2C and SPI** have no enumeration: a temperature sensor at I2C address `0x48` never announces itself. Tools like `i2cdetect` can poke each address, but that can upset some chips, and an answer tells you only that *something* is there, not what. A button, an LED or a reset line wired to a **GPIO** pin has no bus at all.

For all of these, the OS must be handed a description from outside: the address and size of the registers, the interrupt, the clocks, and a name that identifies which driver to use.

It is tempting to say "x86 discovers its hardware, Arm doesn't". The more accurate line runs between buses, not architectures.

On a typical PC, almost everything that matters sits on PCIe: the GPU, the NVMe drive, the network card, the USB controllers, even many chipset functions. So most of the machine describes itself. On a typical embedded SoC, almost everything is memory-mapped on internal buses, plus I2C and SPI chips on the board. So most of the machine has to be described.

The line crosses architectures freely. An i.MX8 with a PCIe slot enumerates a PCIe card exactly like a PC does. A USB stick works on a Raspberry Pi with no entry in any Device Tree. The right question is per device: can it be asked, or must the OS be told?

| Bus | Discoverable? | How the OS learns about the device | Typical devices |
|---|---|---|---|
| PCI / PCIe | Yes | Reads IDs from configuration space | GPU, NVMe SSD, network card |
| USB | Yes | Reads descriptors after plug-in | Keyboard, USB storage, webcam |
| On-chip bus (memory-mapped) | No | Must be described (Device Tree or ACPI) | UART, I2C controller, timers |
| I2C / SPI | No | Must be described | Sensors, PMIC, EEPROM |
| GPIO lines | No | Must be described | Buttons, LEDs, reset lines |

## **What x86 still has to describe**

Even a PC has parts that cannot be enumerated. Some examples:

- **Interrupt controllers:** the local APIC and I/O APIC, and their addresses
- **PCIe itself:** where the PCIe configuration space lives in memory (the ECAM base address)
- **The memory map:** which ranges of physical memory are usable RAM
- **Timers:** such as the HPET
- **Legacy devices:** the serial port, the real-time clock, the PS/2 keyboard controller
- **Laptop devices on I2C:** touchpads, sensors, the battery and embedded controller
- **Power control:** how to switch each device on and off, and how to enter sleep states

So x86 needs a hardware description too. The difference is who writes it and in what form. The board's firmware provides it in a standard format, ACPI, and the OS reads it the same way on every PC. No per-board file ships with the OS.

ACPI also names each device it describes, with an ID such as `PNP0C50` for an I2C touchpad. That plays the same role as the Device Tree's `compatible` string on Arm. Section 3 shows how this description reaches the kernel.
