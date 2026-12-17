---

A Device Tree is a data file that describes the hardware a kernel cannot discover by itself: which devices exist, where their registers are, which interrupts, clocks and pins they use, and which driver should handle them. It is data, not code. The kernel reads it at boot and uses it to create devices and bind drivers.

**Why it exist?**

On embedded ARM, most devices are memory-mapped and cannot identify themselves (chapter 2). Early ARM Linux described each board in C code inside the kernel, the “board files” selected by a machine number. Every new board meant new kernel code, and the ARM part of the kernel grew into a mess; around 2011 Linus Torvalds publicly complained about it.

The fix was borrowed from PowerPC and Open Firmware: move the hardware description out of the kernel into a separate data file. One kernel image can then run on many boards, each with its own Device Tree.

## Device Tree Files

| File | What it is |
|---|---|
| `.dts` | Device Tree Source for one board (text) |
| `.dtsi` | An include file shared by many boards, usually one per SoC |
| `.dtb` | Device Tree Blob: the compiled binary the kernel reads |
| `.dtbo` | Overlay: a compiled fragment applied on top of a DTB |
| `dtc` | The Device Tree Compiler: `.dts` to `.dtb`, and back |

The usual layering is SoC `.dtsi` → (SoM `.dtsi`) → board `.dts`. The `.dtsi` describes everything on the chip, mostly with `status = "disabled"`; the board `.dts` includes it, enables what the board uses and adds the board’s own devices. Only the `.dts` is compiled into its own `.dtb`.

## Basic Syntax

```
/ {                                       /* root node */
    compatible = "vendor,my-board", "vendor,my-soc";
    #address-cells = <2>;
    #size-cells = <2>;

    soc {
        uart0: serial@2000000 {           /* label: node-name@unit-address */
            compatible = "ns16550a";
            reg = <0x0 0x2000000 0x0 0x100>;   /* base address, size */
            interrupts = <GIC_SPI 54 IRQ_TYPE_LEVEL_HIGH>;
            clocks = <&sysclk>;                /* phandle: a reference to another node */
            status = "okay";
        };
    };
};
```

- **Node:** a device or a bus, such as `serial@2000000`. The part after `@` is its address.
- **Property:** a name and a value, such as `reg` or `compatible`.
- **Label:** a nickname, such as `uart0:`, so other files can refer to the node as `&uart0`.
- **Phandle:** a reference to another node, such as `<&sysclk>`. This is how a device points to its clock, interrupt controller, regulator or GPIO controller.

| Property | Meaning |
|---|---|
| `compatible` | Which driver handles this node, listed from most specific to most generic |
| `reg` | Register address and size; for I2C and SPI devices, the bus address or chip select |
| `#address-cells`, `#size-cells` | How many 32-bit numbers make up an address and a size in the children’s `reg` |
| `interrupts`, `interrupt-parent` | Which interrupt line, on which interrupt controller |
| `clocks`, `clock-names` | Which clocks feed the device |
| `pinctrl-0`, `pinctrl-names` | Which pin configuration the device needs |
| `*-supply` | Which regulator powers it, such as `vdd-supply = <&reg_3v3>;` |
| `*-gpios` | GPIO lines it uses: reset, enable, interrupt |
| `status` | `"okay"` means use it; `"disabled"` means ignore it |

## Special Nodes

| Node | Purpose |
|---|---|
| `/cpus` | The CPU cores and how to start them, such as `enable-method = "psci"` |
| `/memory` | Where RAM is and how big; often fixed up by U-Boot |
| `/chosen` | Boot arguments (`bootargs`), the console (`stdout-path`), the initramfs location |
| `/aliases` | Stable names, such as `serial0 = &uart0;` |
| `/reserved-memory` | RAM Linux must not use: secure firmware, shared buffers |
| `/psci` | How Linux calls the secure monitor (`method = "smc"`) |

## From DTB to Driver

1. The build compiles each `.dts` into a `.dtb` (`make dtbs`).
2. U-Boot loads the DTB, applies its fixups (RAM size, MAC addresses, `bootargs`, reserved memory) and passes its address in `x0`.
3. The kernel unflattens the DTB into a tree in memory.
4. It creates a platform device for each node with a `compatible`, and child devices on I2C and SPI buses.
5. It matches each `compatible` against the drivers’ `of_match_table` entries and calls the driver’s `probe()`.
6. Inside `probe()`, the driver reads its resources from the node with helper functions such as `platform_get_irq()`, `devm_clk_get()` or `of_property_read_u32()`.

## Bindings

Every `compatible` string has a binding: a document saying which properties that device needs and what they mean. In the kernel they live in `Documentation/devicetree/bindings/`, written as YAML schemas. When you add a device, its binding tells you exactly what to write, and you can check your Device Tree against all bindings:

```bash
make dtbs_check
```

## Overlays

An overlay (`.dtbo`) adds or changes nodes on top of a base DTB without rebuilding it. It is useful for add-on boards and hardware variants: one base DTB, many optional pieces. U-Boot can apply it at boot with `fdt apply`.

```
/dts-v1/;
/plugin/;
&i2c1 {
    status = "okay";
    sensor@48 { compatible = "..."; reg = <0x48>; };
};
```

## From DTB Bytes to a Live Tree

The same hardware description exists in three different forms during its life. Mixing them up is the most common source of confusion.

|  | DTS | DTB (flat) | Live tree (unflattened) |
|---|---|---|---|
| **Form** | Text | A byte stream with tokens | C structs linked by pointers (`struct device_node`, `struct property`) |
| **Where it lives** | On the development machine; never on the board | As a file on the boot media, then copied byte-for-byte into DRAM | In kernel memory |
| **Parent-child expressed by** | Nesting of `{ }` | Order of `BEGIN_NODE` / `END_NODE` tokens | `parent`, `child`, `sibling` pointers |
| **Finding a node** | — | Scan from the start | Follow pointers |
| **Position-independent?** | — | Yes | No, valid only inside the running kernel |
| **Produced / used by** | Written by you | Produced by `dtc`; used by the bootloader and the kernel’s earliest code | Built by the kernel; used by drivers through `of_*` functions |

### **Inside the DTB: the FDT Format**

A DTB is the tree **flattened** into a single block of bytes with no pointers. This format is called FDT (Flattened Device Tree). It is flattened, not compressed. It has four parts:

| Part | Content |
|---|---|
| **Header** | Magic number `0xd00dfeed`, total size, offsets of the other parts, format version |
| **Memory reservation block** | A list of memory regions the OS must not touch |
| **Structure block** | The tree itself, written as a sequence of tokens: `FDT_BEGIN_NODE` (0x1), `FDT_PROP` (0x3), `FDT_END_NODE` (0x2), `FDT_NOP` (0x4), `FDT_END` (0x9) |
| **Strings block** | Property names (`compatible`, `reg`, ...) stored once; each property only holds an offset into this block |

Why flat? One contiguous block can be placed anywhere in memory and still be read correctly, it can be handed over with a single address, and small libraries such as `libfdt` in the bootloader and firmware can read and edit it without a memory allocator.

**The magic number.** The first four bytes of every DTB are `0xd00dfeed`. Because the reader only receives an address, it checks these bytes first to confirm it is really looking at a DTB. If they do not match, U-Boot reports `FDT_ERR_BADMAGIC` and the kernel stops very early in boot. The value has no deeper meaning; it is a hex joke (“d00d feed”). FIT images start with the same number because FIT is itself a package in DTB format. Other formats use the same idea: ELF files start with `\x7fELF`.

To see it:

- On the host: `xxd -l 4 board.dtb` prints `d00d feed`.
- In U-Boot: `md.l <addr> 1` prints `edfe0dd0`. It looks reversed because the CPU is little-endian while the DTB is stored big-endian.

The token list belongs to the DTB only. The live tree has no tokens, only structs and pointers.

### Who Builds the Tree, and When

The bootloader never builds a tree. It hands the kernel the **flat** DTB, and the kernel does the unflattening itself.

```
Bootloader: load .dtb into DRAM -> apply fixups -> relocate -> booti: x0 = DTB address   (flat DTB)
Kernel:     early boot: scan the flat DTB (memory, bootargs, reserved regions)
            -> unflatten_device_tree(): build the live tree
            -> create devices -> match drivers -> probe()
```

- **The bootloader** loads the kernel’s DTB from the boot media, edits it in its flat form with `libfdt` (memory size, MAC addresses, `bootargs`, reserved memory), may move it to its final location, and puts that address into `x0` just before jumping to the kernel. A typical log line is `Loading Device Tree to <address>`.
- **Some firmware stages** (for example TF-A on certain SoCs) also read a DT, always in its flat form.
- **The kernel** first scans the flat DTB very early, before its memory allocator is ready, to find memory and the command line. Then `unflatten_device_tree()` in `drivers/of/fdt.c` walks the tokens and builds the live tree:

| Token in the DTB | Action in the live tree |
|---|---|
| `BEGIN_NODE "serial@..."` | Allocate a new `device_node`, link its `parent` to the current node |
| `PROP compatible "ns16550a"` | Allocate a new `property`, point its value at the bytes inside the DTB, add it to the node’s list |
| `END_NODE` | Return to the parent node |

The tokens are the recipe; the tree is the recipe cooked. One detail is easy to miss: property **values are not copied**. Each `value` pointer points back into the original DTB in memory, which is why the kernel keeps the DTB alive after unflattening.

### Parent, Child and Phandle

- **Nesting in the source defines parent and child.** A node written inside another node’s `{ }` becomes its child.
- That nesting follows the **access path** of the hardware. A temperature sensor is a child of an I2C controller because the CPU reaches the sensor through that controller.
- **The parent defines how its children’s addresses are read.** An I2C controller node with `#address-cells = <1>; #size-cells = <0>;` makes its child’s `reg = <0x4c>` mean “I2C address 0x4c”, not a memory address.
- **Phandles are not parent-child links.** References such as `clocks = <&sysclk>` are cross-links between branches. The branches show the access path; phandles show every other dependency (clocks, interrupts, regulators, pins).
- A board file’s `&i2c0 { ... }` adds to the node of the same label in an included `.dtsi`. This merge happens at **compile time**; the DTB only contains the result.

### How matching really works

- **Three players:** the device (`platform_device`, holding a pointer to its DT node), the driver (`platform_driver`, holding an `of_match_table` and a `probe()` function), and the bus’s `match()` function.
- **Matching runs in both directions.** When a new device appears, every registered driver is tried; when a new driver registers, every unbound device is tried. Order of arrival does not matter.
- **The platform bus tries, in order:** a manual `driver_override`, then **DT** `compatible`, then ACPI, then the driver’s `id_table`, and finally a plain name match.
- **DT matching is scored.** A string earlier in the node’s `compatible` list scores higher. That is why lists go from most specific to most generic (`"vendor,soc-uart", "ns16550a"`): a dedicated driver wins if present, otherwise the generic one binds.
- **After a match,** `probe()` **decides.** Returning 0 binds the driver; `-EPROBE_DEFER` means “a dependency is not ready, try again later”; any other error means the bind failed.
- **Drivers built as modules.**  `MODULE_DEVICE_TABLE(of, ...)` embeds the compatible list into the module. When a device is created, the kernel sends a uevent with its `modalias`, and udev loads the matching module.
- **Checking it on a running system:**  `/sys/bus/platform/devices/<dev>/driver` (which driver is bound), `/sys/bus/platform/devices/<dev>/modalias`, and `/sys/kernel/debug/devices_deferred` (who is still waiting and why).

### The live tree is not a file

The unflattened tree has no file name; it exists only in kernel memory. The kernel exposes it through virtual file systems:

- `/proc/device-tree/` (a link to `/sys/firmware/devicetree/base/`): every node is a directory, every property a file.
- `/sys/firmware/fdt`: the raw DTB the kernel actually received, including every fixup the bootloader applied.

To see exactly what the bootloader handed over:

```
dtc -I dtb -O dts /sys/firmware/fdt > received.dts
```

### **Two Device Trees, not one**

On a typical ARM board there are two separate Device Trees. 

|  | Bootloader’s DT (U-Boot) | Kernel’s DT |
|---|---|---|
| **Source** | U-Boot source tree (`arch/arm/dts/`) | Linux source tree (`arch/arm64/boot/dts/`) |
| **Where it lives** | Appended to the end of the U-Boot binary | A separate `.dtb` file on the boot media |
| **Used by** | Only U-Boot, for its own drivers | Linux |
| **Seen in the log as** | `devicetree: separate` (build option) | `Loading Device Tree to <address>` |

Their contents are usually very similar because they describe the same hardware. U-Boot uses its own DT to run its own drivers, then loads, fixes up and hands over the kernel’s DT.
