// PE header probe shared by the browser (first 4 KB of the chosen file) and
// the server (the whole upload). Reads headers and the section table only.
// Relative imports only: node --test loads this file directly.

export const MACHINE_AMD64 = 0x8664;
export const MACHINE_I386 = 0x14c;
const MACHINE_NAMES = { 0x8664: "AMD64 (x64)", 0x14c: "i386 (x86)", 0xaa64: "ARM64", 0x1c4: "ARMNT" };
const IMAGE_FILE_DLL = 0x2000;
const SCN_CNT_CODE = 0x20;
const SCN_MEM_EXECUTE = 0x20000000;

function hex(n) {
  return `0x${n.toString(16)}`;
}

/**
 * @param {ArrayBuffer|Uint8Array|Buffer} input
 * @returns {{isPe: boolean, error?: string, machine?: number, machineName?: string,
 *   isPe32Plus?: boolean, isDll?: boolean, imageBase?: string, entryRva?: string,
 *   entryVa?: string, sections?: {name: string, va: string, size: number, executable: boolean}[],
 *   liftable?: boolean, liftError?: string|null, truncated?: boolean}}
 */
export function probePe(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 0x40 || bytes[0] !== 0x4d || bytes[1] !== 0x5a) {
    return { isPe: false, error: "Not a PE file (no MZ signature)." };
  }
  const peOff = view.getUint32(0x3c, true);
  if (peOff + 24 > bytes.length || view.getUint32(peOff, true) !== 0x00004550) {
    return { isPe: false, error: "Not a PE file (no PE signature in the first bytes)." };
  }
  const machine = view.getUint16(peOff + 4, true);
  const numSections = view.getUint16(peOff + 6, true);
  const optSize = view.getUint16(peOff + 20, true);
  const characteristics = view.getUint16(peOff + 22, true);
  const opt = peOff + 24;
  const result = {
    isPe: true,
    machine,
    machineName: MACHINE_NAMES[machine] || `0x${machine.toString(16).padStart(4, "0")}`,
    isDll: Boolean(characteristics & IMAGE_FILE_DLL),
    sections: [],
    truncated: false,
  };
  if (opt + 2 > bytes.length) {
    return { ...result, truncated: true, ...liftability(result) };
  }
  const magic = view.getUint16(opt, true);
  result.isPe32Plus = magic === 0x20b;
  const entryRva = opt + 16 + 4 <= bytes.length ? view.getUint32(opt + 16, true) : 0;
  let imageBase = 0n;
  if (result.isPe32Plus && opt + 32 <= bytes.length) {
    imageBase = view.getBigUint64(opt + 24, true);
  } else if (!result.isPe32Plus && opt + 32 <= bytes.length) {
    imageBase = BigInt(view.getUint32(opt + 28, true));
  }
  result.imageBase = hex(imageBase);
  result.entryRva = hex(entryRva);
  result.entryVa = hex(imageBase + BigInt(entryRva));

  const secTable = opt + optSize;
  for (let i = 0; i < Math.min(numSections, 96); i += 1) {
    const s = secTable + i * 40;
    if (s + 40 > bytes.length) {
      result.truncated = true;
      break;
    }
    let name = "";
    for (let j = 0; j < 8 && bytes[s + j]; j += 1) name += String.fromCharCode(bytes[s + j]);
    const vsize = view.getUint32(s + 8, true);
    const va = view.getUint32(s + 12, true);
    const rawSize = view.getUint32(s + 16, true);
    const ch = view.getUint32(s + 36, true);
    result.sections.push({
      name,
      va: hex(imageBase + BigInt(va)),
      size: Math.max(vsize, rawSize),
      executable: Boolean(ch & (SCN_CNT_CODE | SCN_MEM_EXECUTE)),
    });
  }
  return { ...result, ...liftability(result) };
}

function liftability(info) {
  if (info.machine !== MACHINE_AMD64) {
    return {
      liftable: false,
      liftError: `Lifting supports x64 (AMD64) PE files only; this file is ${info.machineName}. Triage still runs.`,
    };
  }
  if (info.isPe32Plus === false) {
    return { liftable: false, liftError: "Lifting needs a PE32+ image." };
  }
  return { liftable: true, liftError: null };
}

/** True when `va` (a 0x… string) lies in an executable section of the probe. */
export function vaInExecutableSection(probe, va) {
  if (!probe?.sections?.length || !/^0x[0-9a-fA-F]{1,16}$/.test(va || "")) return false;
  const v = BigInt(va);
  return probe.sections.some((s) => {
    if (!s.executable) return false;
    const start = BigInt(s.va);
    return v >= start && v < start + BigInt(s.size);
  });
}
