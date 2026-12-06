# Test binaries

x64 Windows executables used to test the full pipeline: upload, triage, lift, IR viewer, report and harness kit. Upload one on *New Analysis* with the default options (entry `auto`).

| File | Size (bytes) | Root (entry `auto`) | Functions | SHA-256 |
|---|---|---|---|---|
| `zasm_benchmarks64.exe` | 14924288 | `0x140a46ba0` | 3896 | `812bc52bca7905f3eca3efe62ba5ff05d4c8b8f6afe3ada73de0df9d0c8fd6f3` |
| `coremark64.exe` | 28672 | `0x140001da0` | 55 | `46cdcd2f9a49897b252695bcc49a31e89ff16bd3f4cfecdf2ae39b38bf152b27` |
| `stack_args.exe` | 11264 | `0x140001010` | 7 | `0336f5ca634ac6401d0370e4295c6e414e9e29260fbf0b82af9a7d5980e0a505` |
| `SynapseStudio.exe` | 111104 | `0x140014a40` | 212 | `76e1be9978295fea495755d7e22e80b1f3f9aa37a1b2d8deb2f410433cac2de9` |

These are test inputs. Do not run them outside an isolated machine.
