Fixtures for tests/test_harness_kit.py.

Images copied read-only from /home/kali/project/tests (bintests/msvc/edge_stack_args_v143_O2MD.exe,
bintests/msvc/edge_noreturn_v100_O2MD.exe, dll_test/edge_dll_exports.dll). The .ll, .report.json and .def
files are their lifts with PKB-lifter/bin/pkb-lift (wip36, sha256 8aef1c0a...), standard profile:
  --va=0x140001010 / --va=0x140001130 / --dll --emit-def
Expected Windows results (checked on the VM): six(...) = 1000000000107, twelve lane0 = 400.

Added 2026-12-01 (LIFTER_INTEGRATION_SPEC.md section 14):
  edge_variadic_mingw.exe   copied read-only from /home/kali/project/tests/bintests/edge/ (main VA 0x140007bb0,
                            tests/edge_manifest.txt). A mingw image (msvcrt.dll imports, including _onexit): the
                            test of the msvcrt_legacy.def fix in the fallback generator.
  stack_args.emit_build/    the kit pkb-lift writes with --emit-build, untouched: bundle 4ea3150 (sha256
                            c039c9a1...), run as the worker runs it, from a job layout <job>/input.bin:
                              pkb-lift <job>/input.bin --va=0x140001010 -o <job>/out/clean.ll
                                --report <job>/out/report.json --emit-build=<job>/out/build
                                --emit-build-object-in-kit
                            The engine tests fill its engine-owned fields and zip it.
