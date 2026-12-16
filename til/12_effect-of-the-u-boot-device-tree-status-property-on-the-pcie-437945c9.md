---
technical: true
personal: false
date: 2026-12-15
edited: 2026-12-15T17:06:00.000Z
notion: 437945c9dc4380828232e78c30d7ccc6
source: "Bug"
people: ["Uğur Altınışık"]
---
# Effect of the U-Boot Device Tree "status" Property on the PCIe Controllers

**TL;DR:** The `status` property of a PCIe node in the U-Boot device tree decides whether U-Boot initializes that controller, and through U-Boot's device tree fixup it also decides whether Linux sees it. Adding `status = "okay"` changes nothing, because the PCIe nodes are already enabled by default. Link training (LTSSM) keeps running even on disabled controllers: the hardware starts it, not the software.

**Environment:** NXP LS1046ARDB, SD boot / Debian 13, LSDK 26.06 (Flexbuild) / U-Boot 2025.04, Linux 6.12.49. SerDes2 protocol `0x5559` (PCIe1, PCIe2, PCIe3 x1). No slot had an active PCIe link during the experiment; link status is not the subject of this experiment.

## Symptoms

**Goal:** see how enabling (`okay`) and disabling (`disabled`) a PCIe controller in the U-Boot device tree affects (1) U-Boot's initialization of the controllers, (2) the controllers Linux sees, and (3) link training (LTSSM) in hardware.

**Hypotheses**

| # | Hypothesis |
|---|---|
| H1 | Adding `status = "okay"` changes nothing, because the nodes are already enabled |
| H2 | Controllers set to `disabled` are not initialized by U-Boot |
| H3 | Linux uses its own device tree, so it is not affected by the U-Boot change (uncertain: U-Boot's fixup could change this) |
| H4 | Unknown whether the LTSSM keeps running on disabled controllers |

**Observations**

| Check | Before the change | After the change |
|---|---|---|
| U-Boot `PCIeX:` lines | PCIe1, PCIe2, PCIe3 | PCIe3 only |
| U-Boot `Core:` line | 61 devices | 57 devices |
| Linux `lspci` | 3 bridges (`0000:`, `0001:`, `0002:`) | 1 bridge (`00:00.0`) |
| LTSSM, PCIe1 (`disabled`) | Detect loop | Detect loop continues (4 of 20 reads Detect.Active) |
| LTSSM, PCIe2 (`disabled`) | Detect loop | Detect loop continues (3 of 20 reads Detect.Active) |
| LTSSM, PCIe3 (`okay`) | Detect loop | Detect loop (2 of 20 reads Detect.Active) |

## Root Cause

**Background**

- **U-Boot uses its own device tree.** The U-Boot log line `devicetree: separate` shows this. The file comes from `CONFIG_DEFAULT_DEVICE_TREE="fsl-ls1046a-rdb"` in `configs/ls1046ardb_tfa_defconfig`, i.e. `bsp/uboot/arch/arm/dts/fsl-ls1046a-rdb.dts`.
- **Linux has a separate device tree.** U-Boot loads it from the boot partition and passes it to the kernel (`fsl-ls1046a-rdb-sdk.dtb`).
- **Default state:** in U-Boot's SoC file (`fsl-ls1046a.dtsi`) the PCIe nodes have no `status` property. A node without `status` is treated as enabled.
- **Fixup:** before starting Linux, U-Boot patches the Linux device tree in memory. The Linux DT line `iommu-map ... /* update by bootloader */` is one example.

**Hypotheses vs. results**

| # | Result | Explanation |
|---|---|---|
| H1 | ✅ Confirmed | Explicitly adding `okay` to PCIe3 did not change its behavior |
| H2 | ✅ Confirmed | Disabled controllers were not initialized in U-Boot; their lines disappeared and the device count dropped |
| H3 | ❌ Wrong | The disabled controllers **also disappeared from Linux**. During the fixup, U-Boot disables in the Linux DT the controllers it did not initialize itself. `lspci` printing `00:00.0` means only one PCIe domain is left in Linux |
| H4 | Clarified | The LTSSM runs even on controllers that software never touched. **Link training is started by the hardware, not by the software** |

## Solutions

**How to enable or disable a PCIe controller in U-Boot**

Add to the end of `bsp/uboot/arch/arm/dts/fsl-ls1046a-rdb.dts` (the `pcie1/2/3` labels are defined in `fsl-ls1046a.dtsi`):

```javascript
&pcie1 { status = "disabled"; };
&pcie2 { status = "disabled"; };
&pcie3 { status = "okay"; };
```

**How we observed the LTSSM**

`PF_DBG` (`ctrl + 0x7FC`) is the register the U-Boot Layerscape PCIe driver reads the LTSSM state from. It is big-endian, so in `md.l` output the value sits in the top byte: `00000000` = Detect.Quiet, `01000000` = Detect.Active.

```javascript
=> for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do md.l 0x034c07fc 1; done    # PCIe1
=> for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do md.l 0x035c07fc 1; done    # PCIe2
=> for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do md.l 0x036c07fc 1; done    # PCIe3
```

## References

- U-Boot board DT: `components_lsdk2606/bsp/uboot/arch/arm/dts/fsl-ls1046a-rdb.dts`
- U-Boot SoC DT (PCIe nodes): `components_lsdk2606/bsp/uboot/arch/arm/dts/fsl-ls1046a.dtsi`
- U-Boot defconfig: `components_lsdk2606/bsp/uboot/configs/ls1046ardb_tfa_defconfig` (`CONFIG_DEFAULT_DEVICE_TREE`)
- U-Boot PCIe driver (LTSSM via `PCIE_PF_DBG`, `0x7FC`): `components_lsdk2606/bsp/uboot/drivers/pci/pcie_layerscape.c` and `pcie_layerscape.h`
- U-Boot PCIe fixup: `components_lsdk2606/bsp/uboot/drivers/pci/pcie_layerscape_fixup.c`
- Linux board DT: `components_lsdk2606/linux/linux/arch/arm64/boot/dts/freescale/fsl-ls1046a-rdb-sdk.dts`
- [NXP Flexbuild usage (lsdk2512-release)](https://github.com/NXP/flexbuild/blob/lsdk2512-release/docs/flexbuild_usage.md)
