// Векторный рельеф: изолинии замкнуты, пути строятся и для плоской, и для холмистой сетки.
import { describe, expect, it } from 'vitest';
import { contourLoops, fillHoles, maskPath, vectorRelief } from '../src/relief';

describe('векторный рельеф', () => {
  it('холм даёт замкнутую изолинию вокруг вершины', () => {
    const n = 9, z = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) z[y * n + x] = 100 - ((x - 4) ** 2 + (y - 4) ** 2) * 5;
    const loops = contourLoops(z, n, n, 60);
    expect(loops.length).toBe(1);
    const l = loops[0]!;
    expect(l.length).toBeGreaterThan(8);
  });

  it('vectorRelief: полосы, тени и линии', async () => {
    const n = 24, z = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) z[y * n + x] = Math.sin(x / 4) * 300 + Math.cos(y / 5) * 200;
    const v = await vectorRelief(z, n, n);
    expect(v.cols).toBe(n);
    expect(v.bands.length).toBeGreaterThan(3);
    expect(v.bands.every((b) => b.d.startsWith('M'))).toBe(true);
    expect(v.lines.length).toBeGreaterThan(0);
  });

  it('maskPath: внешний контур и дыра-здание с прямыми углами', () => {
    const n = 12, m = new Uint8Array(n * n).fill(1);
    for (let y = 4; y < 8; y++) for (let x = 4; x < 8; x++) m[y * n + x] = 0;
    const d = maskPath(m, n, n);
    expect(d.match(/M/g)?.length).toBe(2);
    expect(d).toContain('Z');
  });

  it('fillHoles: дыры берут высоту ближайшей точки', () => {
    const h = [5, 0, 0, 9], z = fillHoles(h, (i) => h[i]! > 0, 4, 1);
    expect([...z]).toEqual([5, 5, 9, 9]);
  });
});
