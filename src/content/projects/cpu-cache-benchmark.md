---
title: CPU Cache Benchmark
oneLiner: A C benchmark suite with a Python visualizer measuring cache behaviour, with automatic L1/L2/L3 detection.
category: systems
stack: [C, Python]
date: 2026-01
links:
  repo: https://github.com/Siddigz/CPU-Cache-Benchmark
featured: 6
result: Four benchmarks whose plots show access time rising at each cache boundary on a real CPU.
cover: ../../assets/projects/cpu-cache-benchmark/cover.png
coverAlt: Line charts of access time against array size on an Apple M6 and a Ryzen 7 6800HS. Sequential access stays flat on both, while random access climbs after each laptop’s marked cache limits.
coverFit: contain
gallery:
  - src: ../../assets/projects/cpu-cache-benchmark/pointer-chasing.png
    alt: Line chart of pointer-chasing time against data size on both laptops, rising in steps after each marked cache limit, from under 1.5 ns to about 90 to 115 ns at 128 MB.
  - src: ../../assets/projects/cpu-cache-benchmark/stride.png
    alt: Line chart of access time against stride on a 64 MB array for both laptops, rising as the stride grows and fewer reads share a cache line.
  - src: ../../assets/projects/cpu-cache-benchmark/aos-soa.png
    alt: Charts comparing array-of-structs and struct-of-arrays layouts on both laptops. On the Ryzen, array-of-structs slows to about twice the time from 16 MB up; on the M6 the two stay close.
---

## Problem

"Cache-friendly code is faster" is easy to repeat and hard to picture. I wanted to measure it on real hardware.

## What I built

A benchmark suite in C with four tests: sequential versus random access, stride access, array-of-structs versus struct-of-arrays, and pointer chasing. A Python visualizer detects the CPU and its L1, L2 and L3 sizes and marks those boundaries on the plots. It runs on Linux, macOS and Windows.

## Result

Plots that show random access slowing down as the data outgrows each cache level, while sequential access stays flat.
