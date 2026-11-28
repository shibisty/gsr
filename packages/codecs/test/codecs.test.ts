// Кодеки: LZ4 (сжатие ↔ распаковка, кадр), inflate против zlib из Node, LZO1X на потоках настоящего liblzo2.
import { deflateRawSync, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { b64, LZO_1, LZO_999, LZO_PLAIN } from '@gsrjs/test-utils';
import { inflateRaw, lz4Block, lz4Compress, lz4Frame, lzo1x, lzo1xStore, zlibCompress, zlibDecompress, zlibInflate } from '../src';

const sample = (n: number, seed = 1) => {
  const out = new Uint8Array(n);
  let x = seed;
  for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) >>> 0; out[i] = i % 97 < 60 ? (i % 17) + 65 : x >>> 24; }
  return out;
};

describe('LZ4', () => {
  it.each([0, 1, 5, 12, 13, 100, 4096, 70000])('сжатие и распаковка %i байт', (n) => {
    const src = sample(n), c = lz4Compress(src);
    expect(lz4Block(c, n)).toEqual(src);
  });
  it('повторяющиеся данные сжимаются', () => {
    const src = new Uint8Array(10000).fill(7);
    expect(lz4Compress(src).length).toBeLessThan(200);
  });
  it('неверный размер — ошибка', () => {
    const c = lz4Compress(sample(100));
    expect(() => lz4Block(c, 99)).toThrow();
    expect(() => lz4Block(c, 101)).toThrow(/ожидалось 101/);
  });
  it('кадр LZ4 из блоков (сжатого и несжатого)', () => {
    const a = sample(3000), b = sample(50, 9), ca = lz4Compress(a);
    const parts = [0x04, 0x22, 0x4d, 0x18, 0x60, 0x40, 0x82];
    const u32 = (v: number) => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
    const frame = new Uint8Array([...parts, ...u32(ca.length), ...ca, ...u32((b.length | 0x80000000) >>> 0), ...b, 0, 0, 0, 0]);
    expect(lz4Frame(frame)).toEqual(new Uint8Array([...a, ...b]));
  });
});

describe('deflate', () => {
  it('inflateRaw = deflateRawSync⁻¹ (фиксированные и динамические коды)', () => {
    for (const src of [new Uint8Array(0), new TextEncoder().encode('abc'), sample(50000)]) {
      expect(inflateRaw(deflateRawSync(src))).toEqual(src);
      expect(zlibInflate(deflateSync(src, { level: 1 }), src.length)).toEqual(src);
    }
  });
  it('несжатые блоки (level 0)', () => {
    const src = sample(70000);
    expect(inflateRaw(deflateRawSync(src, { level: 0 }))).toEqual(src);
  });
  it('асинхронная упаковка совместима с синхронной распаковкой', async () => {
    const src = sample(20000);
    const c = await zlibCompress(src);
    expect(zlibInflate(c, src.length)).toEqual(src);
    expect(await zlibDecompress(c)).toEqual(src);
  });
});

describe('LZO1X', () => {
  const plain = b64(LZO_PLAIN);
  it('распаковывает поток lzo1x_1 из liblzo2', () => {
    expect(lzo1x(b64(LZO_1), 0, plain.length)).toEqual(plain);
  });
  it('распаковывает поток lzo1x_999 из liblzo2', () => {
    expect(lzo1x(b64(LZO_999), 0, plain.length)).toEqual(plain);
  });
  it('ручной вектор: литерал + M2-совпадение', () => {
    const s = new Uint8Array([21, 97, 98, 99, 100, 108, 0, 0x11, 0, 0]);
    expect(new TextDecoder().decode(lzo1x(s, 0, 8))).toBe('abcdabcd');
  });
  it('неверный размер и обрезанный поток — ошибки', () => {
    expect(() => lzo1x(b64(LZO_1), 0, plain.length + 1)).toThrow();
    expect(() => lzo1x(b64(LZO_1).subarray(0, 100), 0, plain.length)).toThrow();
  });
  it.each([4, 17, 18, 19, 238, 239, 240, 273, 274, 528, 529, 100000])('запись без сжатия: %i байт читается обратно', (n) => {
    const src = sample(n, n);
    expect(lzo1x(lzo1xStore(src), 0, n)).toEqual(src);
  });
  it('запись без сжатия: слишком мало данных', () => {
    expect(() => lzo1xStore(new Uint8Array(3))).toThrow();
  });
});
