import { lz4Frame, zlibInflate } from '@gsrjs/codecs';
import type { BlobFile } from '@gsrjs/core';

// Чтение из BSA (v104 — Skyrim LE, Fallout 3/NV; v105 — Skyrim SE) только Strings/*_<lang>.strings. Архив целиком не загружается.

export async function readBsaStrings(file: BlobFile, lang: string): Promise<Map<string, Uint8Array>> {
  const out = new Map<string, Uint8Array>();
  const rd = async (a: number, b: number) => new Uint8Array(await file.slice(a, b).arrayBuffer());
  const hd = await rd(0, 36), dv = new DataView(hd.buffer);
  if (dv.getUint32(0, true) !== 0x00415342) return out; // 'BSA\0'
  const version = dv.getUint32(4, true);
  if (version !== 104 && version !== 105) return out;
  const flags = dv.getUint32(12, true), folderCount = dv.getUint32(16, true), fileCount = dv.getUint32(20, true);
  const totFolderNames = dv.getUint32(24, true), totFileNames = dv.getUint32(28, true);
  const fr = version === 104 ? 16 : 24;
  const dirSize = folderCount * fr + totFolderNames + folderCount + fileCount * 16 + totFileNames;
  const dir = await rd(36, 36 + dirSize), d = new DataView(dir.buffer);
  const folders: { name: string; files: { size: number; offset: number; name?: string }[] }[] = [];
  let p = folderCount * fr;
  for (let i = 0; i < folderCount; i++) {
    const cnt = d.getUint32(i * fr + 8, true);
    const nl = dir[p++]!; const name = new TextDecoder().decode(dir.subarray(p, p + nl - 1)).toLowerCase(); p += nl;
    const files: { size: number; offset: number; name?: string }[] = [];
    for (let j = 0; j < cnt; j++) { files.push({ size: d.getUint32(p + 8, true), offset: d.getUint32(p + 12, true) }); p += 16; }
    folders.push({ name, files });
  }
  const suffix = `_${lang}.strings`;
  for (const f of folders) for (const fi of f.files) {
    let e = p;
    while (dir[e]) e++;
    fi.name = new TextDecoder().decode(dir.subarray(p, e)).toLowerCase(); p = e + 1;
    if (f.name !== 'strings' || !fi.name!.endsWith(suffix)) continue;
    const comp = !!(flags & 4) !== !!(fi.size & 0x40000000);
    const size = fi.size & 0x3FFFFFFF;
    let data: Uint8Array = await rd(fi.offset, fi.offset + size);
    if (flags & 0x100) data = data.subarray(1 + data[0]!);
    if (comp) {
      const orig = new DataView(data.buffer, data.byteOffset).getUint32(0, true);
      data = version === 104 ? zlibInflate(data.subarray(4), orig) : lz4Frame(data.subarray(4));
    }
    out.set('strings/' + fi.name, data);
  }
  return out;
}
