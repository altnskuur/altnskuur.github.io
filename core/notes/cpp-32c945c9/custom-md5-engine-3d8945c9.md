# Folder Structure

```
cpp-hashlib/
├── .github/workflows/ci.yml                      P1 (after the first test passes)
├── cmake/
│   ├── CompilerWarnings.cmake                    P7
│   └── Sanitizers.cmake                          P7
├── include/hashlib/                              ── LIBRARY ──
│   ├── hashlib.hpp                               P7
│   ├── detail/
│   │   ├── endian.hpp                            P1
│   │   └── bitops.hpp                            P1
│   ├── construction/                             P6 (winner moves here)
│   │   ├── merkle_damgard.hpp                    P6
│   │   └── hash_policy.hpp                       P6 (only if Option C wins)
│   ├── md5/
│   │   ├── compress.hpp                          P1
│   │   └── md5.hpp                               P6 (final MD5 for users)
│   └── md4/
│       └── compress.hpp                          P5
├── src/
│   ├── md5/compress.cpp                          P1
│   └── md4/compress.cpp                          P5
├── tests/                                        ── LIBRARY TESTS ──
│   ├── CMakeLists.txt                            P1
│   ├── vectors/
│   │   ├── md5_vectors.hpp                       P1
│   │   └── md4_vectors.hpp                       P5
│   ├── test_endian.cpp                           P1
│   ├── test_md5_compress.cpp                     P1
│   ├── test_md5.cpp                              P6
│   └── test_md5_streaming.cpp                    P6
├── experiments/architecture-study/               ── THE STUDY ──
│   ├── CMakeLists.txt                            P1
│   ├── README.md                                 P4
│   ├── include/archstudy/
│   │   ├── inheritance/                          Option A
│   │   │   ├── merkle_damgard.hpp                P1
│   │   │   ├── md5.hpp                           P1
│   │   │   └── md4.hpp                           P5
│   │   ├── crtp/                                 Option B
│   │   │   ├── merkle_damgard.hpp                P2
│   │   │   ├── md5.hpp                           P2
│   │   │   └── md4.hpp                           P5
│   │   └── policy/                               Option C
│   │       ├── merkle_damgard.hpp                P3
│   │       ├── md5.hpp                           P3
│   │       └── md4.hpp                           P5
│   ├── tests/
│   │   └── test_variants.cpp                     P1 (grows each phase)
│   ├── benchmarks/
│   │   ├── bench_throughput.cpp                  P4
│   │   ├── bench_small.cpp                       P4
│   │   └── bench_openssl.cpp                     P4 (optional)
│   ├── scripts/
│   │   ├── run_benchmarks.sh                     P4
│   │   └── plot_results.py                       P4
│   └── results/                                  P4
├── examples/
│   ├── hash_string.cpp                           P7
│   └── hash_file.cpp                             P7
├── docs/
│   ├── architecture.md                           P7
│   └── decisions/
│       └── 0001-merkle-damgard-architecture.md   P6 (the ADR)
├── CMakeLists.txt                                P1
├── CMakePresets.json                             P7
├── .clang-format                                 P7
├── .gitignore                                    P1
├── LICENSE                                       P1
└── README.md                                     P1
```

# MD5 Architecture

I decide to implement 3 different architecture, and to compare all of these.
