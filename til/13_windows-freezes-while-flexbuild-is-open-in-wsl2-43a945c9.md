---
technical: true
personal: false
date: 2026-12-18
edited: 2026-12-18T15:13:00.000Z
notion: 43a945c9dc43810389d7dbd237ab75c2
source: "Bug"
people: ["Uğur Altınışık", "Claude"]
---
# Windows Freezes While Flexbuild Is Open in WSL2

**TL;DR:** The Windows PC froze while flexbuild was only open in WSL2, with no build running. We capped the memory, processors and swap that WSL2 can take in `.wslconfig`. The same file is now also the precaution for the current Yocto build, with higher memory and swap limits.

**Environment:** Windows PC with 16 GB RAM / WSL2, Ubuntu 22.04 / flexbuild (LSDK 2606), later Yocto 5.2.4 (walnascar)

## Symptoms

- The whole PC slowed down and froze while flexbuild was open in WSL2.
- No build was running at that moment.

## Root Cause

- **Likely, not measured:** WSL2 runs as a virtual machine and had no explicit limits. By default it may use up to 50% of the Windows RAM (8 GB here) and all logical processors, so Windows can run short of resources.
- To confirm it next time, check the `VmmemWSL` process in Task Manager during the freeze.

## Solutions

**1. Limit WSL2 (Windows side)**

Open the file in PowerShell:

```powershell
notepad "$env:USERPROFILE\.wslconfig"
```

Settings used for flexbuild:

```
[wsl2]
memory=4GB
processors=4
swap=4GB

[experimental]
autoMemoryReclaim=dropCache
```

Apply them. This closes every open WSL window and stops anything running in it:

```powershell
wsl --shutdown
```

**2. Precaution for the current Yocto build (18 Dec 2026)**

4 GB is too little for a Yocto build, so memory and swap go up while Windows keeps about 6 GB:

```
[wsl2]
memory=10GB
processors=4
swap=12GB

[experimental]
autoMemoryReclaim=dropCache
```

If the PC freezes again, go down to `memory=8GB` and `processors=2`.

### What each setting means

| Setting | Meaning | Default |
|---|---|---|
| `[wsl2]` | Section for the main WSL2 virtual machine settings | - |
| `memory` | Most RAM WSL2 can use | 50% of Windows RAM |
| `processors` | Logical processors WSL2 can use | All of them |
| `swap` | Disk space used when RAM is full. Slow, but helps keep builds from being killed. `0` turns it off | 25% of Windows RAM |
| `[experimental]` | Section for settings Microsoft introduced as experimental | - |
| `autoMemoryReclaim` | Gives cached memory back to Windows. `dropCache` does it at once | `dropCache` in current WSL |

### Other settings that may be needed

| Scenario | Setting | Note |
|---|---|---|
| The PC still freezes | `memory=8GB`, `processors=2` | Builds get slower |
| Builds are slow right after a break because the file cache was dropped | `autoMemoryReclaim=gradual` | Cache is released slowly instead of at once |
| C: is running out of space because of swap | `swapFile=D:\\wsl\\swap.vhdx` under `[wsl2]` | The folder must exist. Write backslashes doubled |
| The board must reach a TFTP, NFS or SSH server running in WSL | `networkingMode=mirrored` under `[wsl2]` | Default is `NAT`. The Windows firewall may also need a rule |
| Build files were deleted but the WSL disk file stays large | `sparseVhd=true` under `[experimental]` | Only affects newly created WSL disks |

## How to Prevent Next Time?

- Set the `.wslconfig` limits before starting heavy work on a new PC.
- After each change, run `wsl --shutdown` and confirm the new limits in Ubuntu with `free -h` and `nproc`.
- Leave at least 4-6 GB of RAM for Windows.
- Run `wsl --shutdown` when flexbuild is not in use.

## References

- [Microsoft Learn – Advanced settings configuration in WSL](https://learn.microsoft.com/windows/wsl/wsl-config)
