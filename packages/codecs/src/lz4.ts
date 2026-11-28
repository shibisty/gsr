// LZ4: блок без заголовка кадра (сейвы Skyrim SE), кадр (архивы BSA v105) и простой жадный компрессор блока.

/** Распаковать LZ4-блок. exact — требовать ровно outSize байт на выходе. */
export function lz4Block(src: Uint8Array, outSize: number, exact = true): Uint8Array {
  const dst = new Uint8Array(outSize);
  let s = 0, d = 0;
  while (s < src.length) {
    const token = src[s++]!;
    let lit = token >> 4;
    if (lit === 15) { let b; do { b = src[s++]!; lit += b; } while (b === 255); }
    if (d + lit > outSize || s + lit > src.length) throw new Error('LZ4: литерал выходит за границы');
    dst.set(src.subarray(s, s + lit), d); s += lit; d += lit;
    if (s >= src.length) break;
    const off = src[s]! | (src[s + 1]! << 8); s += 2;
    if (off === 0) throw new Error('LZ4: нулевое смещение');
    let ml = token & 15;
    if (ml === 15) { let b; do { b = src[s++]!; ml += b; } while (b === 255); }
    ml += 4;
    let m = d - off;
    if (m < 0) throw new Error('LZ4: смещение за границей');
    if (d + ml > outSize) throw new Error('LZ4: совпадение выходит за границы');
    for (let i = 0; i < ml; i++) dst[d++] = dst[m++]!;
  }
  if (exact && d !== outSize) throw new Error(`LZ4: ожидалось ${outSize} байт, получено ${d}`);
  return exact ? dst : dst.slice(0, d);
}

/** Распаковать LZ4-кадр (сигнатура 0x184D2204). */
export function lz4Frame(src: Uint8Array): Uint8Array {
  const dv = new DataView(src.buffer, src.byteOffset, src.byteLength);
  if (dv.getUint32(0, true) !== 0x184d2204) throw new Error('LZ4 frame: неверная сигнатура');
  const flg = src[4]!, bd = src[5]!;
  let p = 6 + (flg & 8 ? 8 : 0) + (flg & 1 ? 4 : 0) + 1;
  const maxBlock = ({ 4: 65536, 5: 262144, 6: 1048576, 7: 4194304 } as Record<number, number>)[(bd >> 4) & 7] ?? 4194304;
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const bs = dv.getUint32(p, true); p += 4;
    if (bs === 0) break;
    const raw = (bs & 0x80000000) !== 0, len = bs & 0x7fffffff;
    const blk = raw ? src.slice(p, p + len) : lz4Block(src.subarray(p, p + len), maxBlock, false);
    chunks.push(blk); total += blk.length; p += len + (flg & 16 ? 4 : 0);
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

/** Жадный LZ4-компрессор блока (валиден по спецификации: последние 5 байт — литералы, последнее совпадение не ближе 12 байт к концу). */
export function lz4Compress(src: Uint8Array): Uint8Array {
  const n = src.length;
  const dst = new Uint8Array(n + Math.ceil(n / 255) + 64);
  const table = new Int32Array(1 << 16).fill(-1);
  const hash = (i: number) => Math.imul(src[i]! | (src[i + 1]! << 8) | (src[i + 2]! << 16) | (src[i + 3]! << 24), 2654435761) >>> 16;
  let op = 0, ip = 0, anchor = 0;
  const lenExt = (x: number) => { let r = x - 15; while (r >= 255) { dst[op++] = 255; r -= 255; } dst[op++] = r; };
  const mflimit = n - 12, matchlimit = n - 5;
  while (ip < mflimit) {
    const h = hash(ip), ref = table[h]!;
    table[h] = ip;
    if (ref >= 0 && ip - ref <= 65535 && src[ref] === src[ip] && src[ref + 1] === src[ip + 1] && src[ref + 2] === src[ip + 2] && src[ref + 3] === src[ip + 3]) {
      let ml = 4;
      while (ip + ml < matchlimit && src[ref + ml] === src[ip + ml]) ml++;
      const lit = ip - anchor;
      dst[op++] = (Math.min(lit, 15) << 4) | Math.min(ml - 4, 15);
      if (lit >= 15) lenExt(lit);
      dst.set(src.subarray(anchor, ip), op); op += lit;
      const off = ip - ref;
      dst[op++] = off & 255; dst[op++] = off >> 8;
      if (ml - 4 >= 15) lenExt(ml - 4);
      ip += ml; anchor = ip;
    } else ip++;
  }
  const lit = n - anchor;
  dst[op++] = Math.min(lit, 15) << 4;
  if (lit >= 15) lenExt(lit);
  dst.set(src.subarray(anchor), op); op += lit;
  return dst.slice(0, op);
}
