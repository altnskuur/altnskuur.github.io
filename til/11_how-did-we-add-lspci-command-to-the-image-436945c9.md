---
technical: true
personal: false
date: 2026-12-14
edited: 2026-12-14T08:40:00.000Z
notion: 436945c9dc4380479bf3ea72ef099585
source: "Bug"
people: ["Uğur Altınışık", "Claude"]
---
# How Did We Add ‘lspci’ Command to the Image

**TL;DR:** The prebuilt `debian_base` rootfs that `flex-installer -i auto` writes has no `pciutils`, so `lspci` was missing. We installed `pciutils` (plus `nvme-cli`, `mdadm`, `smartmontools`) straight into the SD card's rootfs from the flexbuild Docker container with `chroot`. This works on an x86 PC through qemu-user emulation, so the board does not need network. Later the full board rootfs built with flexbuild also shipped `lspci`.

**Environment:** NXP LS1046ARDB / Debian 13 (trixie), LSDK 2606 / Linux 6.12.49, U-Boot 2025.04, TF-A v2.12 (lf-6.12.49-2.2.0). Host: flexbuild Docker container (`fbdebian`) on Windows + WSL2 (Ubuntu 22.04).

## Symptoms

- `lspci: command not found` on the board.
- The SD card was prepared with `flex-installer -i auto -d /dev/sde -m ls1046ardb`, which downloaded and wrote `rootfs_lsdk2606_debian_base_arm64.tar.zst`.
- Results looked inconsistent: on some boots `lspci` existed, on others it did not. Those boots were from the on-board eMMC (older image), not from the SD card.

## Root Cause

- `debian_base` is a minimal rootfs. `pciutils` is not in its package list.
- Contributing factor: the SD slot and the eMMC share the same SDHC controller. With `RCW_SRC = 0010_0000_0` (SDHC/eMMC), the board boots from the SD card only if one is inserted; otherwise it boots from the eMMC. U-Boot prints `boot from SD` in both cases, so we were sometimes checking a different system than the one we had just flashed.

## Solutions

**1. Install the packages into the SD card's rootfs with chroot (what we did)**

**Where to run:** inside the flexbuild Docker container (prompt `[root@fbdebian ...]$`), with the SD card in the PC's card reader. We chose the container for two reasons: `flex-installer` already ran there and the SD card shows up there (as `/dev/sde` in our case), and flexbuild has already set up qemu-aarch64 emulation there, which lets the x86 PC run the ARM64 programs on the SD card. Plain WSL works too, but only if `qemu-user-static` and binfmt support are installed there.

```bash
lsblk                                   # confirm the SD card device (here: sde, 58.6G)
mkdir -p /mnt/rfs
mount /dev/sde2 /mnt/rfs                # sde2 = rootfs, sde1 = boot

cp -L /etc/resolv.conf /mnt/rfs/etc/resolv.conf
for m in proc sys dev dev/pts; do mount --bind /$m /mnt/rfs/$m; done

chroot /mnt/rfs /bin/bash -c "apt update && apt install -y pciutils nvme-cli mdadm smartmontools"

for m in dev/pts dev sys proc; do umount /mnt/rfs/$m; done
umount /mnt/rfs
sync
```

- The container can run the ARM64 binaries because flexbuild registers qemu-aarch64 binfmt emulation.
- If `mount` fails with a permission error, the container is not running in `--privileged` mode.

### What each command does

**Core idea: chroot.** Every Linux system has a root directory (`/`). Programs look for everything from there (`/usr/bin/apt`, `/etc/apt/sources.list`, `/var/lib/dpkg`). `chroot /mnt/rfs` tells a program "your root is now `/mnt/rfs`". Since the SD card's rootfs (`sde2`) is mounted at `/mnt/rfs`, `apt` started this way is the SD card's own `apt`, and it installs packages into the SD card's system. The PC's own system is not touched. chroot only changes the file system, though. Things a running program also needs (internet settings, kernel information, device files) are missing or empty in the SD card's copy. The first two commands fill these gaps.

| Command | What it does | Why |
|---|---|---|
| `cp -L /etc/resolv.conf /mnt/rfs/etc/resolv.conf` | Copies the container's DNS settings into the SD card's system | Without it, `apt update` cannot resolve `deb.debian.org`. `-L` copies the real file instead of the symlink, which would point to a path that doesn't exist inside the chroot |
| `for m in proc sys dev dev/pts; do mount --bind /$m /mnt/rfs/$m; done` | Makes four special directories of the container visible inside the SD card's system | `mount --bind` opens a second door to the same content, nothing is copied. Order matters: `dev/pts` lives inside `dev`, so `dev` is mounted first |
| `chroot /mnt/rfs /bin/bash -c "apt update && apt install -y ..."` | Runs the SD card's `bash` with the SD card as root, updates the package lists and installs the packages | `-c` runs one command and exits. `&&` runs the install only if `apt update` succeeded. `-y` answers "yes" automatically |
| `for m in dev/pts dev sys proc; do umount /mnt/rfs/$m; done` | Closes the four bind mounts | Reverse order: the inner mount (`dev/pts`) must be closed before the outer one (`dev`), otherwise `umount` says "target is busy" |
| `umount /mnt/rfs`  • `sync` | Detaches the rootfs partition and flushes every pending write to the card | Pulling the card with mounts still open, or before `sync`, can corrupt the file system |

**The four special directories.** None of them are normal files on disk. The kernel creates them at run time, and in the SD card's copy they are empty.

| Directory | Contents | Without it |
|---|---|---|
| `/proc` | Running processes, memory, kernel information | `apt` and package scripts cannot read system information, some installs fail |
| `/sys` | Hardware and kernel settings | Hardware tools such as `mdadm` and `smartmontools` warn or fail during install |
| `/dev` | Device files (`/dev/null`, `/dev/urandom`, disks) | Many programs write to `/dev/null` and fail |
| `/dev/pts` | Pseudo-terminal devices | `apt`/`dpkg` warn when they try to talk to the terminal |

**How an x86 PC runs ARM64 programs.** The SD card's `bash` and `apt` are built for ARM64. The Linux kernel's binfmt_misc feature lets you register a rule like "this is an ARM64 binary, run it with qemu". flexbuild registers this rule because it needs it to build ARM64 root file systems. Every ARM command in the chroot is emulated by `qemu-aarch64` in the background, so it runs slower than on the board.

**If a step is skipped**

| Skipped | Result |
|---|---|
| `resolv.conf` not copied | `apt update` fails with "Temporary failure resolving '[deb.debian.org](http://deb.debian.org/)'" |
| `/proc`, `/sys`, `/dev` not bind-mounted | Errors in package scripts, some packages end up half-installed |
| Bind mounts not closed | The SD card cannot be unmounted; pulling it anyway can corrupt the file system |
| No `sync` | The last writes can be lost when the card is removed |

### Reusing this method for other packages

Only the `apt install` line changes. Everything else (mount, `resolv.conf`, bind mounts, umount, `sync`) stays the same. Example for `ethtool`:

```bash
chroot /mnt/rfs /bin/bash -c "apt update && apt install -y ethtool"
```

Several packages at once: `apt install -y ethtool tcpdump iperf3`.

**Things to watch**

- **Check the device name every time.** Next time the card may show up as `sdf` instead of `sde`. Fix the `mount /dev/sdX2 ...` line using `lsblk`.
- **The package must be in the Debian repository.** Standard tools like `ethtool`, `tcpdump`, `iperf3` install fine. NXP-specific tools (such as `fmc`) are not in Debian; flexbuild builds them.
- **Do not install kernel modules or drivers this way** (`*-dkms` packages, `linux-headers`). Inside the chroot the "running kernel" is the PC's kernel, so they get built for the wrong kernel.
- **Packages that start services may print warnings.** For example `ssh` or `nginx` try to start their service, and systemd is not running inside the chroot, so you see "System has not been booted with systemd". The package still installs and the service runs normally when the board boots. These warnings are usually harmless.
- **If the board has network, chroot is not needed.** Running `apt install ethtool` in the board's own terminal is much shorter.
- **Rewriting the rootfs with**  `flex-installer -r`  **wipes these packages.** Repeat the install after every reflash, or add the packages to the flexbuild package list.

**Helper script**

So you only pass the device and the package names:

```bash
#!/bin/bash
# Usage: ./rfs-install.sh /dev/sde2 ethtool [package2 ...]
set -e
DEV=$1; shift
RFS=/mnt/rfs

mkdir -p $RFS
mount $DEV $RFS
cleanup() {
  for m in dev/pts dev sys proc; do umount $RFS/$m 2>/dev/null || true; done
  umount $RFS; sync
}
trap cleanup EXIT                       # closes the mounts even if apt fails

cp -L /etc/resolv.conf $RFS/etc/resolv.conf
for m in proc sys dev dev/pts; do mount --bind /$m $RFS/$m; done

chroot $RFS /bin/bash -c "apt update && apt install -y $*"
```

```bash
lsblk                                   # confirm the device first
chmod +x rfs-install.sh
./rfs-install.sh /dev/sde2 ethtool
```

The `trap cleanup EXIT` line closes all mounts even if `apt` fails halfway, so the SD card can always be removed safely.

**2. Verify on the board (boot from the SD card)**

```bash
cat /sys/block/mmcblk0/device/type    # SD = SD card, MMC = eMMC
uname -r                              # SD: 6.12.49, eMMC: 6.12.20
lsblk                                 # SD: mmcblk0 58.6G, p1+p2
lspci
```

**3. Permanent: build the full board rootfs with flexbuild**

- Build on the WSL ext4 disk (`~/flexbuild`), not under `/mnt/c`. On the Windows disk mmdebstrap fails with `fchmod ... Operation not permitted`.
- `bld host-dep -m ls1046ardb`, then `bld -m ls1046ardb` produces `build_lsdk2606/images/rootfs_lsdk2606_debian_ls1046ardb.tar.zst` (~1.2 GB), which includes `lspci`.
- Write it with `flex-installer -f firmware_ls1046ardb_sdboot.img -b boot_LS_arm64_lts_6.12.49.tar.zst -r rootfs_lsdk2606_debian_ls1046ardb.tar.zst -d /dev/sdX -m ls1046ardb`.

> ⚠️ Rewriting the rootfs with `flex-installer -r ...` wipes anything installed with chroot. After we flashed the flexbuild image, `lspci` came from the flexbuild rootfs, not from the earlier chroot install.

## How to Prevent Next Time?

- Add debug tools (`pciutils`, `nvme-cli`, `mdadm`, `smartmontools`) to the flexbuild Debian package list under `configs/debian/` before building. Check where a package is listed with `grep -rn "pciutils" ~/flexbuild/configs/`.
- Check the rootfs tarball before flashing: `tar -I zstd -tf rootfs_*.tar.zst | grep -E "bin/lspci$|sbin/mdadm$|sbin/nvme$"`.
- After every boot, confirm the boot medium first (`cat /sys/block/mmcblk0/device/type`, `uname -r`) before drawing conclusions from a log.
- Keep flexbuild on a Linux filesystem (WSL ext4), never under `/mnt/c`.
- Run `lsblk` right before `mount` or `flex-installer`; device letters (`sde`, `sdf`) change between insertions.

## References

- [NXP UG10155 – Debian Linux SDK User Guide (LDLSDK 25.12)](https://www.nxp.com/docs/en/user-guide/UG10155-LDLSDK_25.12.pdf)
- [Variscite – Adding Packages to the Debian Build (flexbuild)](https://dev.variscite.com/var-som-mx7/mx7-debian-bookworm-6.6.y_24.12-v1.0/adding-debian-packages/)
- [NXP Community – apt install into a flexbuild rootfs with chroot](https://community.nxp.com/t5/Layerscape/apt-install-from-custom-apt-repository-in-lsdk2108/td-p/1847083)
- LS1046ARDB Reference Manual – Table 17, DIP switch settings (RCW source, SD vs eMMC note)
