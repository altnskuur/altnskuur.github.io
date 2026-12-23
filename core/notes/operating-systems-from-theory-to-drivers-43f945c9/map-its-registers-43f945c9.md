**Planned time:** 1 hour

## Purpose

Hardware registers can look like memory.

## What I will do

Map BAR0 from user space with `mmap` and read the identification register.

## Done when

The value matches the QEMU document.

## Source

[QEMU edu device](https://qemu.googlesource.com/qemu/+/0ccebcdcf4a1ee394fae415a0ebbec8a438ca2b5/docs/specs/edu.rst)
