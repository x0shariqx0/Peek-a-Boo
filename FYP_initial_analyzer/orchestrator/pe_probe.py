"""
pe_probe.py — header facts the lift stage needs (LIFTER_INTEGRATION_SPEC.md 3.4, 5.4).

Only headers and the section table are read; the sample is never executed.
"""

from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional

import pefile

MAX_INPUT_BYTES = 20 * 1024 * 1024

IMAGE_FILE_MACHINE_AMD64 = 0x8664
IMAGE_FILE_DLL = 0x2000
PE32_PLUS_MAGIC = 0x20B
IMAGE_SCN_MEM_EXECUTE = 0x20000000
IMAGE_SCN_CNT_CODE = 0x00000020


class PEProbeError(ValueError):
    """The input cannot be lifted. The message is safe to show to the user."""


@dataclass
class Section:
    name: str
    va_start: int
    va_end: int
    executable: bool


@dataclass
class PEInfo:
    image_base: int
    image_size: int
    entry_va: int
    is_dll: bool
    sections: List[Section] = field(default_factory=list)

    def section(self, name: str) -> Optional[Section]:
        for s in self.sections:
            if s.name == name:
                return s
        return None

    def in_executable_section(self, va: int) -> bool:
        return any(s.executable and s.va_start <= va < s.va_end for s in self.sections)

    def in_image(self, va: int) -> bool:
        return self.image_base <= va < self.image_base + self.image_size

    def to_dict(self) -> dict:
        return {
            "machine": "AMD64",
            "is_dll": self.is_dll,
            "image_base": hex(self.image_base),
            "entry_va": hex(self.entry_va),
            "sections": [
                {
                    "name": s.name,
                    "va": hex(s.va_start),
                    "size": s.va_end - s.va_start,
                    "executable": s.executable,
                }
                for s in self.sections
            ],
        }


def probe_bytes(data: bytes) -> PEInfo:
    """Check that `data` is an x64 PE (PE32+, AMD64) and return its header facts."""
    if len(data) > MAX_INPUT_BYTES:
        raise PEProbeError("input is larger than 20 MB")
    if len(data) < 0x40 or data[:2] != b"MZ":
        raise PEProbeError("input is not a PE file (no MZ signature)")
    e_lfanew = int.from_bytes(data[0x3C:0x40], "little")
    if e_lfanew + 0x18 > len(data) or data[e_lfanew:e_lfanew + 4] != b"PE\0\0":
        raise PEProbeError("input is not a PE file (no PE signature)")
    machine = int.from_bytes(data[e_lfanew + 4:e_lfanew + 6], "little")
    if machine != IMAGE_FILE_MACHINE_AMD64:
        raise PEProbeError(
            "lifting supports x64 (AMD64) PE files only; this file has machine 0x%04x" % machine
        )

    try:
        pe = pefile.PE(data=data, fast_load=True)
    except pefile.PEFormatError as exc:
        raise PEProbeError("malformed PE headers") from exc
    try:
        if pe.OPTIONAL_HEADER.Magic != PE32_PLUS_MAGIC:
            raise PEProbeError("lifting needs a PE32+ image")
        image_base = pe.OPTIONAL_HEADER.ImageBase
        sections = []
        for s in pe.sections:
            name = s.Name.rstrip(b"\0").decode("latin-1")
            start = image_base + s.VirtualAddress
            size = max(s.Misc_VirtualSize, s.SizeOfRawData)
            executable = bool(s.Characteristics & (IMAGE_SCN_MEM_EXECUTE | IMAGE_SCN_CNT_CODE))
            sections.append(Section(name, start, start + size, executable))
        return PEInfo(
            image_base=image_base,
            image_size=pe.OPTIONAL_HEADER.SizeOfImage,
            entry_va=image_base + pe.OPTIONAL_HEADER.AddressOfEntryPoint,
            is_dll=bool(pe.FILE_HEADER.Characteristics & IMAGE_FILE_DLL),
            sections=sections,
        )
    finally:
        pe.close()


def probe_file(path: Path) -> PEInfo:
    size = path.stat().st_size
    if size > MAX_INPUT_BYTES:
        raise PEProbeError("input is larger than 20 MB")
    return probe_bytes(path.read_bytes())
