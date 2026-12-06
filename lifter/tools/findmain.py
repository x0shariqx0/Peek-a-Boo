#!/usr/bin/env python3
"""Find the user `main` of an MSVC x64 PE (PROBLEMS_LOG.md PROB-089).

usage: findmain.py <binary.exe> [...]

MSVC startup: the entry point (mainCRTStartup) is
    sub rsp,28h; call __security_init_cookie; add rsp,28h; jmp __scrt_common_main_seh
and common_main calls main as
    call main; mov ebx/edi/esi/ebp/r12d..r15d, eax; call ...
An image linked with /INCREMENTAL reaches every function through an incremental
link table (ILT): a run of `jmp rel32` slots.  The entry point itself and the
call to main then land on an ILT slot, so every target is resolved through its
`jmp` chain before it is used.
"""
import re
import struct
import subprocess
import sys

MAX_JMP_CHAIN = 4
ENTRY_WINDOW = 12      # instructions of mainCRTStartup scanned for its tail jmp
COMMON_MAIN_WINDOW = 200


def disassemble(exe, start, count_bytes):
    out = subprocess.run(
        ['llvm-objdump-21', '-d', '--no-show-raw-insn',
         '--start-address=%#x' % start, '--stop-address=%#x' % (start + count_bytes), exe],
        capture_output=True, text=True).stdout
    insns = []
    for line in out.splitlines():
        m = re.match(r'\s*([0-9a-f]+):\s+(.*)', line)
        if m:
            insns.append((int(m.group(1), 16), m.group(2).strip()))
    return insns


def direct_target(text, mnemonic):
    m = re.match(mnemonic + r'q?\s+0x([0-9a-f]+)', text)
    return int(m.group(1), 16) if m else None


def follow_jmp_chain(exe, va):
    """An ILT slot is a lone `jmp rel32`: follow it to the function body."""
    for _ in range(MAX_JMP_CHAIN):
        first = disassemble(exe, va, 8)
        target = direct_target(first[0][1], 'jmp') if first else None
        if target is None:
            return va
        va = target
    return va


def find_common_main(exe, entry):
    for _, text in disassemble(exe, entry, 0x40)[:ENTRY_WINDOW]:
        target = direct_target(text, 'jmp')
        if target is not None:
            return follow_jmp_chain(exe, target)
    return None


def find_main(exe, common_main, image_base):
    insns = disassemble(exe, common_main, 0x800)[:COMMON_MAIN_WINDOW]
    for i in range(len(insns) - 2):
        target = direct_target(insns[i][1], 'call')
        if target is None or target < image_base + 0x1000:
            continue
        if re.match(r'movl\s+%eax,\s*%(ebx|edi|esi|ebp|r1[2-5]d)', insns[i + 1][1]) \
                and 'call' in insns[i + 2][1]:
            return target, follow_jmp_chain(exe, target)
    return None


def main():
    for exe in sys.argv[1:]:
        data = open(exe, 'rb').read()
        if data[:2] != b'MZ':
            print(exe, 'NOT_PE')
            continue
        pe = struct.unpack_from('<I', data, 0x3c)[0]
        if struct.unpack_from('<H', data, pe + 4)[0] != 0x8664:
            print(exe, 'NOT_AMD64')
            continue
        image_base = struct.unpack_from('<Q', data, pe + 24 + 24)[0]
        entry = struct.unpack_from('<I', data, pe + 40)[0] + image_base
        real_entry = follow_jmp_chain(exe, entry)
        common_main = find_common_main(exe, real_entry)
        found = find_main(exe, common_main, image_base) if common_main else None
        call_target, body = found if found else (None, None)
        print(exe, 'entry=%x' % entry, 'real_entry=%x' % real_entry,
              'common_main=%s' % (hex(common_main) if common_main else None),
              'main_call=%s' % (hex(call_target) if call_target else None),
              'main=%s' % (hex(body) if body else None))


if __name__ == '__main__':
    main()
