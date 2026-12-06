PEEK-A-BOO harness kit for input
===============================

WARNING: lifted.obj is code lifted from an uploaded, possibly hostile sample.
Build anywhere, but run the executables only inside an isolated Windows x64 VM.

Facts
  CRT profile    ucrt  (evidence: VCRUNTIME140.dll, api-ms-win-crt-stdio-l1-1-0.dll, api-ms-win-crt-runtime-l1-1-0.dll, api-ms-win-crt-math-l1-1-0.dll, api-ms-win-crt-locale-l1-1-0.dll, api-ms-win-crt-heap-l1-1-0.dll)
  entry          main  sub_140001010_native  (user VA (assumed to be main))
  subsystem      console   image base 0x140000000   relocations yes
  functions      7 callable public functions

Files
  README.txt
  build.json
  build.ps1
  build.sh
  harness_funcs.c
  harness_main.c
  lifted.obj

Windows (PowerShell, LLVM + VS 2022 Build Tools + Windows SDK installed)
  powershell -NoProfile -ExecutionPolicy Bypass -File build.ps1 -Harness main
  powershell -NoProfile -ExecutionPolicy Bypass -File build.ps1 -Harness all

Linux cross-build (clang-21, lld-link-21; Windows import libraries copied to $PKB_WINSDK)
  PKB_WINSDK=~/winsdk ./build.sh all
  $PKB_WINSDK/msvc/lib/x64   VC\Tools\MSVC\<ver>\lib\x64 (VS 2022 Build Tools)
  $PKB_WINSDK/sdk/ucrt/x64   Windows Kits\10\Lib\<ver>\ucrt\x64
  $PKB_WINSDK/sdk/um/x64     Windows Kits\10\Lib\<ver>\um\x64
  $PKB_WINSDK/vc10/amd64     VS 2010 VC\lib\amd64 (profile v100 only)
  $PKB_WINSDK/sdk71/x64      Microsoft SDKs\Windows\v7.1\Lib\x64 (profile v100 only)
  $PKB_WINSDK/pkb_libs       msvcr100.lib and similar project libraries (profile v100 only)

Steps (Windows tool names)
  [compile_ir] LLVM IR to a COFF object (the Tier 2 line). Needs clang 21 or newer. (optional)
    clang.exe -Wno-override-module -target x86_64-pc-windows-msvc -O3 -fno-stack-protector -mno-stack-arg-probe -mllvm -trap-unreachable -c ../clean.ll -o lifted.obj
  [compile_main] The default harness: a main that calls the lifted main.
    clang.exe -target x86_64-pc-windows-msvc -O0 -c harness_main.c -o harness_main.obj
  [link_main] Link the harness with the lifted object.
    lld-link.exe /nologo /OUT:lifted_main.exe /MAP:lifted_main.exe.map /SUBSYSTEM:CONSOLE /MACHINE:X64 /NODEFAULTLIB:libcmt.lib /LIBPATH:${MSVC_LIB} /LIBPATH:${UCRT_LIB} /LIBPATH:${UM_LIB} harness_main.obj lifted.obj ucrt.lib vcruntime.lib msvcrt.lib legacy_stdio_definitions.lib msvcprt.lib oldnames.lib kernel32.lib user32.lib gdi32.lib comctl32.lib advapi32.lib bcrypt.lib crypt32.lib ws2_32.lib shlwapi.lib shell32.lib ole32.lib
  [compile_funcs] The function harness: every lifted public function, callable by name or VA.
    clang.exe -target x86_64-pc-windows-msvc -O0 -c harness_funcs.c -o harness_funcs.obj
  [link_funcs] Link the function harness with the lifted object.
    lld-link.exe /nologo /OUT:harness_funcs.exe /MAP:harness_funcs.exe.map /SUBSYSTEM:CONSOLE /MACHINE:X64 /NODEFAULTLIB:libcmt.lib /LIBPATH:${MSVC_LIB} /LIBPATH:${UCRT_LIB} /LIBPATH:${UM_LIB} harness_funcs.obj lifted.obj ucrt.lib vcruntime.lib msvcrt.lib legacy_stdio_definitions.lib msvcprt.lib oldnames.lib kernel32.lib user32.lib gdi32.lib comctl32.lib advapi32.lib bcrypt.lib crypt32.lib ws2_32.lib shlwapi.lib shell32.lib ole32.lib

Running
  lifted_main.exe <program arguments>       the lifted program, from its main
  harness_funcs.exe --list                  every callable lifted function
  harness_funcs.exe <symbol|0xVA> <tokens>  call one function
  harness_dll.exe lifted.dll <export> <tokens>
  harness_dll.exe --diff original.dll lifted.dll <export> <tokens>

Argument tokens (one per parameter, no quoting needed in cmd, PowerShell or sh)
  i8: i16: i32: i64:   signed decimal or 0x hex, sign-extended to 64 bits
  u8: u16: u32: u64:   unsigned, zero-extended
  f32:<d> f64:<d>      float/double bits (a float in a stack slot goes in the low half)
  bits:0x<hex>         the raw 64-bit slot      v128:0x<32 hex>  a 128-bit vector slot
  null                 0                        buf:<n>[:<fill>]  a zeroed heap buffer, dumped after the call
  strhex:<hex>         bytes + NUL              wstrhex:<hex>    UTF-16LE bytes + 16-bit NUL

Output lines start with PKB_HARNESS: fn=, ret.i64= / ret.f64= / ret.laneN=, bufN=, status=ok
or status=fault code=0x... (exit code 3). A wrong argument count exits with code 2.

Warnings
  - the root was chosen by VA; the main harness assumes it is main(argc, argv, envp). Use the function harness if it is not
  - pointer arguments cannot point into the original image's data: the lifted object has its own copy of the image at another address
