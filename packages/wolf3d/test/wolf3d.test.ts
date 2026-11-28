import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { wolfSave } from '@gsrjs/test-utils';
import { G, parseWolfSave, wolf3d } from '@gsrjs/wolf3d';

setLocale('en');
const reg = createRegistry([wolf3d]);

describe('Wolfenstein 3D', () => {
  it('reads the gamestate, actors and items', async () => {
    const s = parseWolfSave(wolfSave());
    expect(s.checksumOk).toBe(true);
    expect(s.spear).toBe(false);
    expect(s.objs.length).toBe(4);
    const doc = await reg.open({ name: 'SAVEGAM0.WL6', bytes: wolfSave() });
    expect(doc.game).toBe('wolf3d');
    expect(doc.title).toBe('E1 cellblock · E1F3');
    const v = Object.fromEntries(doc.summary.map((r) => [r.key, r.value]));
    expect(v).toMatchObject({ health: '64', lives: '3', ammo: '42', score: '12300', keys: 'gold', weapon: 'Machine gun', kills: '12 / 30', time: '1:35', position: '29, 57', difficulty: "Bring 'em on!" });
    expect(doc.lists.find((l) => l.id === 'left')!.rows).toEqual([['cross', 1], ['crown', 1], ['clip', 1]]);
    expect(parseWolfSave(wolfSave({ spear: true })).spear).toBe(true);
    expect(parseWolfSave(wolfSave({ checksum: false })).checksumOk).toBe(false);
  });
  it('edits and recomputes the checksum', async () => {
    const doc = await reg.open({ name: 'SAVEGAM0.WL6', bytes: wolfSave() });
    doc.edit!.set('health', 100); doc.edit!.set('key:2', 1); doc.edit!.set('score', 99999); doc.edit!.set('bestweapon', 3);
    const s = parseWolfSave(await doc.edit!.build());
    expect(s.checksumOk).toBe(true);
    const g = (o: number) => s.dv.getInt16(s.gs + o, true);
    expect([g(G.health), g(G.keys), g(G.weapon), s.dv.getInt32(s.gs + G.score, true)]).toEqual([100, 3, 3, 99999]);
  });
});
