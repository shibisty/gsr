// Синхронный inflate (RFC 1951) и zlib-обёртка: сжатые записи ESP, файлы BSA, данные changeForm.
const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
const LE = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
const DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
const DE = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
const CLO = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];

function huff(lengths: Uint8Array): Huff {
  const count = new Uint16Array(16), symbols = new Uint16Array(lengths.length), offs = new Uint16Array(16);
  for (const l of lengths) count[l]++;
  count[0] = 0;
  for (let i = 1; i < 15; i++) offs[i + 1] = offs[i] + count[i];
  for (let s = 0; s < lengths.length; s++) if (lengths[s]) symbols[offs[lengths[s]]++] = s;
  return { count, symbols };
}
let FIXED_L: Huff | undefined, FIXED_D: Huff | undefined;
interface Huff { count: Uint16Array; symbols: Uint16Array }

/** Синхронный inflate (RFC 1951). sizeHint — ожидаемый размер (буфер растёт при нехватке). */
export function inflateRaw(src: Uint8Array, sizeHint = 0): Uint8Array {
  let out = new Uint8Array(sizeHint || src.length * 4 + 64), op = 0, ip = 0, bitbuf = 0, bitcnt = 0;
  const bits = (n: number): number => {
    while (bitcnt < n) { if (ip >= src.length) throw new Error('inflate: неожиданный конец'); bitbuf |= src[ip++] << bitcnt; bitcnt += 8; }
    const v = bitbuf & ((1 << n) - 1); bitbuf >>>= n; bitcnt -= n; return v;
  };
  const dec = (h: Huff): number => {
    let code = 0, first = 0, index = 0;
    for (let len = 1; len <= 15; len++) {
      code |= bits(1);
      const c = h.count[len];
      if (code - c < first) return h.symbols[index + (code - first)];
      index += c; first += c; first <<= 1; code <<= 1;
    }
    throw new Error('inflate: неверный код');
  };
  const put = (b: number): void => { if (op >= out.length) { const n = new Uint8Array(out.length * 2); n.set(out); out = n; } out[op++] = b; };
  for (let last = 0; !last;) {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      bitbuf = 0; bitcnt = 0;
      const len = src[ip] | (src[ip + 1] << 8); ip += 4;
      for (let i = 0; i < len; i++) put(src[ip++]);
      continue;
    }
    let L: Huff, D: Huff;
    if (type === 1) {
      if (!FIXED_L) {
        const l = new Uint8Array(288); l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288);
        FIXED_L = huff(l); FIXED_D = huff(new Uint8Array(30).fill(5));
      }
      L = FIXED_L; D = FIXED_D!;
    } else if (type === 2) {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4;
      const cl = new Uint8Array(19);
      for (let i = 0; i < nc; i++) cl[CLO[i]] = bits(3);
      const ch = huff(cl), lens = new Uint8Array(nl + nd);
      for (let i = 0; i < nl + nd;) {
        const s = dec(ch);
        if (s < 16) lens[i++] = s;
        else {
          let prev = 0, rep: number;
          if (s === 16) { prev = lens[i - 1]; rep = 3 + bits(2); } else if (s === 17) rep = 3 + bits(3); else rep = 11 + bits(7);
          while (rep--) lens[i++] = prev;
        }
      }
      L = huff(lens.subarray(0, nl)); D = huff(lens.subarray(nl));
    } else throw new Error('inflate: неверный тип блока');
    for (;;) {
      const s = dec(L);
      if (s < 256) put(s);
      else if (s === 256) break;
      else {
        const si = s - 257, len = LB[si] + bits(LE[si]);
        const di = dec(D), dist = DB[di] + bits(DE[di]);
        for (let i = 0; i < len; i++) put(out[op - dist]);
      }
    }
  }
  return out.slice(0, op);
}
/** zlib-обёртка (2 байта заголовка, adler32 в конце не проверяется). */
export const zlibInflate = (src: Uint8Array, sizeHint = 0): Uint8Array => inflateRaw(src.subarray(2), sizeHint);
