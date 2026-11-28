// Файл набора данных игры: 'GSVPACK1' | u32 число частей | части (u32 исходный размер | u32 сжатый размер | zlib).
// Первая часть — JSON с описанием, остальные — двоичные массивы (рельеф и т. п.).
export { encodePack, decodePack } from '@gsrjs/codecs';

/** Сетка высот → int16 остатки предсказателя «лево + верх − верх-лево» (сжимается в разы лучше), шаг квантования q. */
export function encodeHeights(h: Float32Array, cols: number, rows: number, q: number): Uint8Array {
  const v = new Int16Array(cols * rows), d = new Int16Array(cols * rows);
  for (let i = 0; i < v.length; i++) v[i] = Math.round(h[i]! / q);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, a = x ? v[i - 1]! : 0, b = y ? v[i - cols]! : 0, c = x && y ? v[i - cols - 1]! : 0;
    d[i] = v[i]! - (a + b - c);
  }
  return new Uint8Array(d.buffer);
}

export function decodeHeights(b: Uint8Array, cols: number, rows: number, q: number): Float32Array {
  const d = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + cols * rows * 2)), v = new Int32Array(cols * rows), h = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, a = x ? v[i - 1]! : 0, bb = y ? v[i - cols]! : 0, c = x && y ? v[i - cols - 1]! : 0;
    v[i] = d[i]! + a + bb - c; h[i] = v[i]! * q;
  }
  return h;
}
