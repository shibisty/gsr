// Каталог объектов плагина: названия, цены, вес, прочность, перки и черты (синтетический .esm).
import { describe, expect, it } from 'vitest';
import { buildEsm, esmSub } from '@gsrjs/test-utils';
import { catalogGet } from '@gsrjs/core';
import { readCatalogFromFile } from '../src';

const { z, f32s, i32s } = esmSub;
const cat = (...b: Uint8Array[]) => { const n = b.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let p = 0; for (const x of b) { o.set(x, p); p += x.length; } return o; };
const file = (u8: Uint8Array, name = 'Test.esm') => Object.assign(new Blob([u8 as BlobPart]), { name });

const esm = buildEsm({
  masters: ['FalloutNV.esm'],
  records: {
    WEAP: [[0x1001, [['EDID', z('WeapLaserRifle')], ['FULL', z('Laser Rifle')], ['DATA', cat(i32s(800, 250), f32s(8), new Uint8Array(3))]]]],
    ARMO: [[0x1002, [['FULL', z('Leather Armor')], ['DATA', cat(i32s(160, 300), f32s(15))]]]],
    AMMO: [[0x1003, [['FULL', z('Energy Cell')], ['DATA', cat(new Uint8Array(8), i32s(2))], ['DAT2', cat(new Uint8Array(8), f32s(0.08))]]]],
    ALCH: [[0x1004, [['FULL', z('Stimpak')], ['DATA', f32s(0)], ['ENIT', i32s(75)]]]],
    BOOK: [[0x1005, [['FULL', z('Guns and Bullets')], ['DATA', cat(new Uint8Array(2), i32s(150), f32s(1))]]]],
    MISC: [[0x1006, [['FULL', z('Sensor Module')], ['DATA', cat(i32s(25), f32s(1))]]]],
    QUST: [[0x3001, [['EDID', z('VCG02')], ['FULL', z('Back in the Saddle')], ['DATA', new Uint8Array([0x00, 0x4b, 0, 0, 0, 0, 0, 0])],
      ['QOBJ', i32s(10)], ['NNAM', z('Shoot 3 bottles.')], ['QOBJ', i32s(20)], ['NNAM', z('Follow Sunny.')], ['QSTA', cat(i32s(0x00104e85), new Uint8Array([0, 0, 0, 0]))], ['QSTA', cat(i32s(0x01000777), new Uint8Array(4))]]]],
    REPU: [[0x3002, [['FULL', z('Goodsprings')], ['DATA', f32s(15)]]]],
    CHAL: [[0x3003, [['FULL', z('Beam (Weapon) Me Up')], ['DESC', z('Inflict damage.')], ['DATA', cat(i32s(8, 25000, 0, 6000), new Uint8Array(8))]]]],
    PERK: [
      [0x2001, [['FULL', z('Hunter')], ['DESC', z('More critical damage.')], ['DATA', new Uint8Array([0, 2, 1, 1, 0])], ['DATA', new Uint8Array([1, 0, 0])]]],
      [0x2002, [['FULL', z('Skilled')], ['DESC', z('+5 to skills.')], ['DATA', new Uint8Array([1, 1, 1, 1, 0])]]],
    ],
  },
});

describe('каталог плагина', () => {
  it('предметы: цена, вес, прочность', async () => {
    const { masters, entries } = await readCatalogFromFile(file(esm));
    expect(masters).toEqual(['FalloutNV.esm']);
    expect(entries.get(0x1001)).toMatchObject({ type: 'WEAP', name: 'Laser Rifle', edid: 'WeapLaserRifle', value: 800, health: 250, weight: 8 });
    expect(entries.get(0x1002)).toMatchObject({ type: 'ARMO', name: 'Leather Armor', value: 160, health: 300, weight: 15 });
    expect(entries.get(0x1003)).toMatchObject({ value: 2 });
    expect(entries.get(0x1003)!.weight).toBeCloseTo(0.08);
    expect(entries.get(0x1004)).toMatchObject({ name: 'Stimpak', value: 75, weight: 0 });
    expect(entries.get(0x1005)).toMatchObject({ value: 150, weight: 1 });
    expect(entries.get(0x1006)).toMatchObject({ value: 25, weight: 1 });
  });

  it('задания с целями (точки — ключами «плагин:id»), репутации, испытания', async () => {
    const { entries } = await readCatalogFromFile(file(esm));
    expect(entries.get(0x3001)).toMatchObject({ type: 'QUST', name: 'Back in the Saddle', objectives: [
      { index: 10, text: 'Shoot 3 bottles.' },
      { index: 20, text: 'Follow Sunny.', targets: [`falloutnv.esm:${0x104e85}`, `test.esm:${0x777}`] },
    ] });
    expect(entries.get(0x3002)).toMatchObject({ type: 'REPU', name: 'Goodsprings', max: 15 });
    expect(entries.get(0x3003)).toMatchObject({ type: 'CHAL', threshold: 25000, interval: 6000, flags: 0, desc: 'Inflict damage.' });
  });

  it('перки и черты: черта определяется первой DATA, а не DATA эффектов', async () => {
    const { entries } = await readCatalogFromFile(file(esm));
    expect(entries.get(0x2001)).toMatchObject({ type: 'PERK', name: 'Hunter', desc: 'More critical damage.', trait: false });
    expect(entries.get(0x2002)).toMatchObject({ trait: true });
  });

  it('только запрошенные типы; поиск по порядку загрузки', async () => {
    const { entries } = await readCatalogFromFile(file(esm), ['PERK']);
    expect([...entries.keys()].sort()).toEqual([0x2001, 0x2002]);
    const byPlugin = new Map([['falloutnv.esm', new Map([[0x1001, { type: 'WEAP', name: 'A' }]])], ['dlc.esm', new Map([[0x1001, { type: 'MISC', name: 'B' }]])]]);
    const c = { game: 'x', byPlugin, sources: [] };
    expect(catalogGet(c, ['FalloutNV.esm', 'DLC.esm'], 0x00001001)?.name).toBe('A');
    expect(catalogGet(c, ['FalloutNV.esm', 'DLC.esm'], 0x01001001)?.name).toBe('B');
    expect(catalogGet(c, ['FalloutNV.esm'], 0x05001001)).toBeUndefined();
  });
});
