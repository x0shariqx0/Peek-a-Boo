"""
stage_01_initial/runner.py
─────────────────────────────────────────────
Stage 1 — Static triage using **capa**, **Detect It Easy (DIE)**,
and **pefile** for PE header / string extraction.

Produces a JSON report with:
    • capa capabilities & ATT&CK mapping
    • DIE packer / compiler / linker detection
    • PE header info (DOS, NT, Optional, sections, imports, exports)
    • Extracted ASCII & Unicode strings
"""

import hashlib
import json
import logging
import re
import struct
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

import pefile

from stages.base_stage import BaseStage

logger = logging.getLogger(__name__)

# ── String extraction config ───────────────────────────────
MIN_STRING_LEN = 4      # Ignore strings shorter than this
MAX_STRINGS = 2000       # Cap to avoid huge payloads


class StageRunner(BaseStage):
    """Run capa, DIE, and pefile against a PE binary and merge the results."""

    name = "initial_analysis"

    CAPA_BIN = "/app/tools/capa"
    DIE_BIN = "/app/tools/die_linux_portable/diec.sh"

    # ────────────────────────────────────────────────────────────
    # 1. capa
    # ────────────────────────────────────────────────────────────
    def _run_capa(self, binary_path: Path) -> Dict[str, Any]:
        """Invoke capa with verbose JSON output."""
        cmd = [self.CAPA_BIN, "-j", "-v", str(binary_path)]
        logger.info("Running capa: %s", " ".join(cmd))
        try:
            result = subprocess.run(
                cmd, capture_output=True, text=True, timeout=300,
            )
            if result.returncode != 0:
                logger.warning("capa stderr: %s", result.stderr.strip())
                return {
                    "status": "error",
                    "returncode": result.returncode,
                    "stderr": result.stderr.strip(),
                }
            return json.loads(result.stdout)
        except subprocess.TimeoutExpired:
            return {"status": "error", "message": "capa timed out (300 s)"}
        except json.JSONDecodeError as exc:
            return {"status": "error", "message": f"invalid JSON: {exc}"}
        except FileNotFoundError:
            return {"status": "error", "message": "capa binary not found"}

    # ────────────────────────────────────────────────────────────
    # 2. DIE
    # ────────────────────────────────────────────────────────────
    def _parse_concatenated_json(self, raw: str) -> list:
        """Parse multiple concatenated JSON values via raw_decode loop."""
        decoder = json.JSONDecoder()
        results, idx = [], 0
        raw = raw.strip()
        while idx < len(raw):
            while idx < len(raw) and raw[idx] in ' \t\n\r':
                idx += 1
            if idx >= len(raw):
                break
            obj, end_idx = decoder.raw_decode(raw, idx)
            results.append(obj)
            idx = end_idx
        return results

    def _run_die(self, binary_path: Path) -> Dict[str, Any]:
        """Invoke DIE CLI with deep-scan JSON output."""
        # -d = deep scan, -j = JSON output
        cmd = [self.DIE_BIN, "-d", "-j", str(binary_path)]
        logger.info("Running DIE: %s", " ".join(cmd))
        try:
            result = subprocess.run(
                cmd, capture_output=True, text=True, timeout=120,
            )
            if result.returncode != 0:
                logger.warning("DIE stderr: %s", result.stderr.strip())
                return {
                    "status": "error",
                    "returncode": result.returncode,
                    "stderr": result.stderr.strip(),
                }

            raw = result.stdout.strip()
            if not raw:
                return {"status": "error", "message": "DIE produced no output"}

            first_bracket = len(raw)
            for ch in ('[', '{'):
                pos = raw.find(ch)
                if pos != -1 and pos < first_bracket:
                    first_bracket = pos
            if first_bracket == len(raw):
                return {"status": "error", "message": "no JSON in DIE output"}
            raw = raw[first_bracket:]

            parsed = self._parse_concatenated_json(raw)
            flat = []
            for item in parsed:
                if isinstance(item, list):
                    flat.extend(item)
                else:
                    flat.append(item)
            return {"detections": flat}

        except subprocess.TimeoutExpired:
            return {"status": "error", "message": "DIE timed out (120 s)"}
        except json.JSONDecodeError as exc:
            return {"status": "error", "message": f"invalid JSON: {exc}"}
        except FileNotFoundError:
            return {"status": "error", "message": "DIE binary not found"}

    # ────────────────────────────────────────────────────────────
    # 3. PE Header parsing  (pefile)
    # ────────────────────────────────────────────────────────────
    def _parse_pe_headers(self, binary_path: Path) -> Dict[str, Any]:
        """
        Extract comprehensive PE header information using pefile.

        Returns DOS header, file header, optional header, sections,
        imports, exports, and resource info.
        """
        try:
            pe = pefile.PE(str(binary_path))
        except pefile.PEFormatError as exc:
            return {"status": "error", "message": f"not a valid PE: {exc}"}

        info: Dict[str, Any] = {}

        # ── File hashes ──
        raw = binary_path.read_bytes()
        info["hashes"] = {
            "md5": hashlib.md5(raw).hexdigest(),
            "sha1": hashlib.sha1(raw).hexdigest(),
            "sha256": hashlib.sha256(raw).hexdigest(),
            "imphash": pe.get_imphash() if hasattr(pe, 'get_imphash') else None,
        }

        # ── DOS Header ──
        dos = pe.DOS_HEADER
        info["dos_header"] = {
            "e_magic": hex(dos.e_magic),
            "e_lfanew": hex(dos.e_lfanew),
        }

        # ── File Header (COFF) ──
        fh = pe.FILE_HEADER
        timestamp = datetime.fromtimestamp(fh.TimeDateStamp, tz=timezone.utc).isoformat()
        info["file_header"] = {
            "machine": hex(fh.Machine),
            "machine_name": pefile.MACHINE_TYPE.get(fh.Machine, "UNKNOWN"),
            "number_of_sections": fh.NumberOfSections,
            "time_date_stamp": fh.TimeDateStamp,
            "time_date_stamp_utc": timestamp,
            "pointer_to_symbol_table": hex(fh.PointerToSymbolTable),
            "number_of_symbols": fh.NumberOfSymbols,
            "size_of_optional_header": fh.SizeOfOptionalHeader,
            "characteristics": hex(fh.Characteristics),
            "characteristics_flags": self._decode_characteristics(fh.Characteristics),
        }

        # ── Optional Header ──
        oh = pe.OPTIONAL_HEADER
        info["optional_header"] = {
            "magic": hex(oh.Magic),
            "magic_name": "PE32+" if oh.Magic == 0x20B else "PE32",
            "linker_version": f"{oh.MajorLinkerVersion}.{oh.MinorLinkerVersion}",
            "size_of_code": oh.SizeOfCode,
            "size_of_initialized_data": oh.SizeOfInitializedData,
            "size_of_uninitialized_data": oh.SizeOfUninitializedData,
            "address_of_entry_point": hex(oh.AddressOfEntryPoint),
            "base_of_code": hex(oh.BaseOfCode),
            "image_base": hex(oh.ImageBase),
            "section_alignment": oh.SectionAlignment,
            "file_alignment": oh.FileAlignment,
            "os_version": f"{oh.MajorOperatingSystemVersion}.{oh.MinorOperatingSystemVersion}",
            "image_version": f"{oh.MajorImageVersion}.{oh.MinorImageVersion}",
            "subsystem_version": f"{oh.MajorSubsystemVersion}.{oh.MinorSubsystemVersion}",
            "size_of_image": oh.SizeOfImage,
            "size_of_headers": oh.SizeOfHeaders,
            "checksum": hex(oh.CheckSum),
            "subsystem": oh.Subsystem,
            "subsystem_name": pefile.SUBSYSTEM_TYPE.get(oh.Subsystem, "UNKNOWN"),
            "dll_characteristics": hex(oh.DllCharacteristics),
            "dll_characteristics_flags": self._decode_dll_characteristics(oh.DllCharacteristics),
            "size_of_stack_reserve": oh.SizeOfStackReserve,
            "size_of_heap_reserve": oh.SizeOfHeapReserve,
            "number_of_rva_and_sizes": oh.NumberOfRvaAndSizes,
        }

        # ── Data Directories ──
        data_dirs = []
        for entry in pe.OPTIONAL_HEADER.DATA_DIRECTORY:
            data_dirs.append({
                "name": entry.name,
                "virtual_address": hex(entry.VirtualAddress),
                "size": entry.Size,
            })
        info["data_directories"] = data_dirs

        # ── Sections ──
        sections = []
        for sec in pe.sections:
            sec_name = sec.Name.rstrip(b'\x00').decode('utf-8', errors='replace')
            sections.append({
                "name": sec_name,
                "virtual_address": hex(sec.VirtualAddress),
                "virtual_size": sec.Misc_VirtualSize,
                "raw_size": sec.SizeOfRawData,
                "raw_offset": hex(sec.PointerToRawData),
                "characteristics": hex(sec.Characteristics),
                "entropy": round(sec.get_entropy(), 4),
                "md5": sec.get_hash_md5() if hasattr(sec, 'get_hash_md5') else None,
            })
        info["sections"] = sections

        # ── Imports ──
        imports = []
        if hasattr(pe, 'DIRECTORY_ENTRY_IMPORT'):
            for entry in pe.DIRECTORY_ENTRY_IMPORT:
                dll_name = entry.dll.decode('utf-8', errors='replace')
                functions = []
                for imp in entry.imports:
                    func_name = imp.name.decode('utf-8', errors='replace') if imp.name else None
                    functions.append({
                        "name": func_name,
                        "ordinal": imp.ordinal,
                        "address": hex(imp.address) if imp.address else None,
                    })
                imports.append({
                    "dll": dll_name,
                    "functions": functions,
                })
        info["imports"] = imports

        # ── Exports ──
        exports = []
        if hasattr(pe, 'DIRECTORY_ENTRY_EXPORT'):
            exp = pe.DIRECTORY_ENTRY_EXPORT
            info["export_dll_name"] = exp.name.decode('utf-8', errors='replace') if exp.name else None
            for sym in exp.symbols:
                exports.append({
                    "name": sym.name.decode('utf-8', errors='replace') if sym.name else None,
                    "ordinal": sym.ordinal,
                    "address": hex(sym.address) if sym.address else None,
                })
        info["exports"] = exports

        # ── Resources (top-level summary) ──
        resources = []
        if hasattr(pe, 'DIRECTORY_ENTRY_RESOURCE'):
            for res_type in pe.DIRECTORY_ENTRY_RESOURCE.entries:
                type_name = str(res_type.name) if res_type.name else \
                    pefile.RESOURCE_TYPE.get(res_type.struct.Id, f"UNKNOWN({res_type.struct.Id})")
                count = 0
                if hasattr(res_type, 'directory') and res_type.directory:
                    count = len(res_type.directory.entries)
                resources.append({
                    "type": type_name,
                    "id": res_type.struct.Id,
                    "count": count,
                })
        info["resources"] = resources

        # ── TLS callbacks ──
        tls_callbacks = []
        if hasattr(pe, 'DIRECTORY_ENTRY_TLS'):
            tls = pe.DIRECTORY_ENTRY_TLS.struct
            info["tls"] = {
                "start_address": hex(tls.StartAddressOfRawData),
                "end_address": hex(tls.EndAddressOfRawData),
                "index_address": hex(tls.AddressOfIndex),
                "callbacks_address": hex(tls.AddressOfCallBacks),
            }

        # ── Debug directory ──
        debug_info = []
        if hasattr(pe, 'DIRECTORY_ENTRY_DEBUG'):
            for dbg in pe.DIRECTORY_ENTRY_DEBUG:
                debug_info.append({
                    "type": dbg.struct.Type,
                    "timestamp": dbg.struct.TimeDateStamp,
                    "size": dbg.struct.SizeOfData,
                    "address": hex(dbg.struct.AddressOfRawData),
                })
        info["debug"] = debug_info

        # ── Security flags summary ──
        info["security"] = {
            "aslr": bool(oh.DllCharacteristics & 0x0040),
            "dep_nx": bool(oh.DllCharacteristics & 0x0100),
            "seh": not bool(oh.DllCharacteristics & 0x0400),
            "cfg": bool(oh.DllCharacteristics & 0x4000),
            "high_entropy_va": bool(oh.DllCharacteristics & 0x0020),
            "force_integrity": bool(oh.DllCharacteristics & 0x0080),
        }

        pe.close()
        return info

    def _decode_characteristics(self, flags: int) -> List[str]:
        """Decode COFF file header characteristics into human-readable flags."""
        mapping = {
            0x0001: "RELOCS_STRIPPED",
            0x0002: "EXECUTABLE_IMAGE",
            0x0004: "LINE_NUMS_STRIPPED",
            0x0008: "LOCAL_SYMS_STRIPPED",
            0x0020: "LARGE_ADDRESS_AWARE",
            0x0100: "32BIT_MACHINE",
            0x0200: "DEBUG_STRIPPED",
            0x0400: "REMOVABLE_RUN_FROM_SWAP",
            0x0800: "NET_RUN_FROM_SWAP",
            0x1000: "SYSTEM",
            0x2000: "DLL",
            0x4000: "UP_SYSTEM_ONLY",
        }
        return [name for bit, name in mapping.items() if flags & bit]

    def _decode_dll_characteristics(self, flags: int) -> List[str]:
        """Decode optional header DLL characteristics."""
        mapping = {
            0x0020: "HIGH_ENTROPY_VA",
            0x0040: "DYNAMIC_BASE (ASLR)",
            0x0080: "FORCE_INTEGRITY",
            0x0100: "NX_COMPAT (DEP)",
            0x0200: "NO_ISOLATION",
            0x0400: "NO_SEH",
            0x0800: "NO_BIND",
            0x1000: "APPCONTAINER",
            0x2000: "WDM_DRIVER",
            0x4000: "GUARD_CF",
            0x8000: "TERMINAL_SERVER_AWARE",
        }
        return [name for bit, name in mapping.items() if flags & bit]

    # ────────────────────────────────────────────────────────────
    # 4. String extraction
    # ────────────────────────────────────────────────────────────
    def _extract_strings(self, binary_path: Path) -> Dict[str, Any]:
        """
        Extract ASCII and wide (UTF-16 LE) strings from the binary.

        Returns categorised strings: urls, file_paths, registry_keys,
        ips, emails, and a general 'all' list.
        """
        raw = binary_path.read_bytes()

        # ASCII strings (printable chars, min length)
        ascii_pattern = re.compile(
            rb'[\x20-\x7E]{' + str(MIN_STRING_LEN).encode() + rb',}'
        )
        ascii_strings = [
            m.group().decode('ascii', errors='replace')
            for m in ascii_pattern.finditer(raw)
        ]

        # Wide / UTF-16 LE strings
        wide_pattern = re.compile(
            rb'(?:[\x20-\x7E]\x00){' + str(MIN_STRING_LEN).encode() + rb',}'
        )
        wide_strings = [
            m.group().decode('utf-16-le', errors='replace')
            for m in wide_pattern.finditer(raw)
        ]

        all_strings = list(dict.fromkeys(ascii_strings + wide_strings))  # dedup, order preserved

        # ── Categorise interesting strings ──
        urls = [s for s in all_strings if re.match(r'https?://', s, re.I)]
        file_paths = [s for s in all_strings if re.match(r'[A-Z]:\\', s) or '/' in s and len(s) > 5]
        registry_keys = [s for s in all_strings if re.match(r'H(KEY|KLM|KCU|KCC|KCR)', s, re.I)]
        ips = [s for s in all_strings if re.match(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', s)]
        emails = [s for s in all_strings if re.search(r'[\w.+-]+@[\w-]+\.[\w.]+', s)]

        return {
            "total_count": len(all_strings),
            "ascii_count": len(ascii_strings),
            "wide_count": len(wide_strings),
            "interesting": {
                "urls": urls,
                "file_paths": file_paths[:200],
                "registry_keys": registry_keys,
                "ip_addresses": ips,
                "emails": emails,
            },
            "all": all_strings[:MAX_STRINGS],
        }

    # ────────────────────────────────────────────────────────────
    # Stage entry point
    # ────────────────────────────────────────────────────────────
    def run(self, binary_path: Path, context: Dict[str, Any]) -> Dict[str, Any]:
        logger.info("Stage 1 — initial analysis of %s", binary_path.name)

        capa_result = self._run_capa(binary_path)
        die_result = self._run_die(binary_path)
        pe_headers = self._parse_pe_headers(binary_path)
        strings = self._extract_strings(binary_path)

        return {
            "capa": capa_result,
            "die": die_result,
            "pe_headers": pe_headers,
            "strings": strings,
        }
