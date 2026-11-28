/**
 * Image helpers for save screenshots (DDS DXT1 and raw pixels).
 *
 * @module
 */
// Картинки сохранений: скриншот в заголовке (RGB/RGBA) и DDS DXT1 рядом с сейвом (S.T.A.L.K.E.R.).

export interface SaveImage { width: number; height: number; /** RGBA, 4 байта на пиксель. */ rgba: Uint8Array }

/** Пиксели RGB (bpp 3) или RGBA (bpp 4) → RGBA с непрозрачной альфой. */
export function imageFromPixels(data: Uint8Array, width: number, height: number, bpp: 3 | 4): SaveImage {
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0, n = width * height; i < n; i++) {
    rgba[i * 4] = data[i * bpp]!; rgba[i * 4 + 1] = data[i * bpp + 1]!; rgba[i * 4 + 2] = data[i * bpp + 2]!; rgba[i * 4 + 3] = 255;
  }
  return { width, height, rgba };
}

/** DDS с DXT1 (без мип-уровней — берётся только первый). */
export function decodeDdsDxt1(u8: Uint8Array): SaveImage {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.length < 128 || dv.getUint32(0, true) !== 0x20534444) throw new Error('не DDS');
  const h = dv.getUint32(12, true), w = dv.getUint32(16, true);
  const four = String.fromCharCode(u8[84]!, u8[85]!, u8[86]!, u8[87]!);
  if (four !== 'DXT1') throw new Error('поддерживается только DXT1, а тут ' + four);
  if (128 + Math.ceil(w / 4) * Math.ceil(h / 4) * 8 > u8.length) throw new Error('DDS обрезан');
  const rgba = new Uint8Array(w * h * 4);
  const c565 = (v: number) => [(((v >> 11) & 31) * 255) / 31 | 0, (((v >> 5) & 63) * 255) / 63 | 0, ((v & 31) * 255) / 31 | 0];
  let p = 128;
  for (let by = 0; by < h; by += 4) for (let bx = 0; bx < w; bx += 4) {
    const a = dv.getUint16(p, true), b = dv.getUint16(p + 2, true), bits = dv.getUint32(p + 4, true);
    p += 8;
    const A = c565(a), B = c565(b), pal = [A, B];
    if (a > b) pal.push(A.map((x, i) => ((2 * x + B[i]!) / 3) | 0), A.map((x, i) => ((x + 2 * B[i]!) / 3) | 0));
    else pal.push(A.map((x, i) => ((x + B[i]!) / 2) | 0), [0, 0, 0]);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      if (by + y >= h || bx + x >= w) continue;
      const c = pal[(bits >> (2 * (y * 4 + x))) & 3]!, o = ((by + y) * w + bx + x) * 4;
      rgba[o] = c[0]!; rgba[o + 1] = c[1]!; rgba[o + 2] = c[2]!; rgba[o + 3] = 255;
    }
  }
  return { width: w, height: h, rgba };
}
