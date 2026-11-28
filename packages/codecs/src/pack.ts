// Файл набора данных игры: 'GSVPACK1' | u32 число частей | части (u32 исходный размер | u32 сжатый размер | zlib).
// Первая часть — JSON с описанием, остальные — двоичные массивы.
import { zlibInflate } from './inflate';

const MAGIC = 'GSVPACK1';

export function encodePack(json: unknown, blobs: Uint8Array[], deflate: (b: Uint8Array) => Uint8Array): Uint8Array {
  const parts = [new TextEncoder().encode(JSON.stringify(json)), ...blobs].map((raw) => ({ raw: raw.length, z: deflate(raw) }));
  const size = 12 + parts.reduce((s, p) => s + 8 + p.z.length, 0);
  const out = new Uint8Array(size), dv = new DataView(out.buffer);
  out.set(new TextEncoder().encode(MAGIC), 0);
  dv.setUint32(8, parts.length, true);
  let p = 12;
  for (const x of parts) { dv.setUint32(p, x.raw, true); dv.setUint32(p + 4, x.z.length, true); out.set(x.z, p + 8); p += 8 + x.z.length; }
  return out;
}

export function decodePack<T>(bytes: Uint8Array): { json: T; blobs: Uint8Array[] } {
  if (new TextDecoder().decode(bytes.subarray(0, 8)) !== MAGIC) throw new Error('not a gsv data pack');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = dv.getUint32(8, true), parts: Uint8Array[] = [];
  let p = 12;
  for (let i = 0; i < n; i++) {
    const raw = dv.getUint32(p, true), z = dv.getUint32(p + 4, true);
    parts.push(zlibInflate(bytes.subarray(p + 8, p + 8 + z), raw).subarray(0, raw));
    p += 8 + z;
  }
  return { json: JSON.parse(new TextDecoder().decode(parts[0])) as T, blobs: parts.slice(1) };
}
