// Мир из плагина: рельеф по LAND/VHGT, маркеры карты, выходы из интерьеров по цепочке дверей, чтение по кускам из файла.
import { describe, expect, it } from 'vitest';
import { buildEsm } from '@gsrjs/test-utils';
import { readWorld, readWorldFromFile, topGroups, worldToRelief } from '../src';

const file = (u8: Uint8Array, name = 'Test.esm') => Object.assign(new Blob([u8 as BlobPart]), { name });

describe('мир', () => {
  it('границы карты, рельеф, маркеры', () => {
    const w = readWorld([buildEsm()], { world: 0xda726, perCell: 4 });
    expect([w.edid, w.title]).toEqual(['TestWorld', 'Test World']);
    expect(w.cells).toEqual({ x0: -1, x1: 1, y0: -1, y1: 1 });
    expect([w.relief.cols, w.relief.rows]).toEqual([12, 12]);
    const at = (cx: number, cy: number, px = 0, py = 0) => w.relief.heights[((1 - cy) * 4 + (3 - py)) * 12 + (cx + 1) * 4 + px];
    expect(at(0, 1)).toBe(800);
    expect(at(0, -1)).toBe(-200);
    expect(at(1, 1, 3)).toBe(1600 + 32 * 2 * 8);  // наклон: 32 шага по 2×8
    expect(at(-1, 0)).toBe(w.relief.min);           // дыра — минимум
    expect(w.markers.map((m) => [m.name, m.type])).toEqual([['Goodsprings', 3], ['Vault 22', 14]]);
  });
  it('выход из интерьера по цепочке дверей', () => {
    const w = readWorld([buildEsm()], { world: 0xda726 });
    expect(w.exits.get(0x501)).toEqual({ x: 4106, y: 4116 });
    expect(w.exits.get(0x500)).toEqual({ x: 4106, y: 4116 });
    expect(w.cellNames.get(0x500)).toBe('Pest Control');
  });
  it('из файла читаются только группы WRLD и CELL', async () => {
    const f = file(buildEsm());
    expect([...(await topGroups(f)).keys()]).toEqual(['GMST', 'CELL', 'WRLD']);
    const w = await readWorldFromFile(f, { world: 0xda726, perCell: 4 });
    expect(w.markers).toHaveLength(2);
    expect(w.exits.size).toBe(2);
  });
  it('координаты → точка рельефа', () => {
    const w = readWorld([buildEsm()], { world: 0xda726, perCell: 4 });
    expect(worldToRelief(w, -4096, 8192)).toEqual([0, 0]);
    expect(worldToRelief(w, 0, 0)).toEqual([4, 8]);
  });
  it('точки объектов: в мире — как есть, в помещении — у выхода', () => {
    const w = readWorld([buildEsm()], { world: 0xda726, refs: new Set([0x600, 0x900, 0x12345]) });
    expect(w.refs.get(0x900)).toEqual({ x: 100, y: 4200 });
    expect(w.refs.get(0x600)).toEqual({ x: 4106, y: 4116 });
    expect(w.refs.has(0x12345)).toBe(false);
    expect(w.refNodes.get(0x600)?.node).toBe(0x500);
    // плагин-дополнение без записи мира: только точки, без рельефа
    const d = readWorld([buildEsm()], { world: 0x123, refs: new Set([0x600]), refsOnly: true });
    expect(d.relief.cols).toBe(0);
    expect(d.refNodes.get(0x600)?.node).toBe(0x500);
  });
  it('нет мира — ошибка', () => {
    expect(() => readWorld([buildEsm()], { world: 0x123 })).toThrow(/не найден/);
  });
});
