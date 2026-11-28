import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { quake2Slot } from '@gsrjs/test-utils';
import { EDICT, parseQ2Level, PERS, quake2 } from '@gsrjs/quake2';

setLocale('en');
const reg = createRegistry([quake2]);
const slot = quake2Slot();

describe('Quake II', () => {
  it('reads the slot from game.ssv with companions', async () => {
    const doc = await reg.open({ name: 'game.ssv', bytes: slot.game, companions: [{ name: 'server.ssv', bytes: slot.server }, { name: 'base1.sav', bytes: slot.level }] });
    expect(doc.game).toBe('quake2');
    expect(doc.title).toBe('Outer Base · hard');
    const v = Object.fromEntries(doc.summary.map((r) => [r.key, r.value]));
    expect(v).toMatchObject({ health: '73 / 100', weapon: 'Shotgun', kills: '6 / 14', secrets: '1 / 3', goals: '0 / 2', netname: 'Strogg Slayer', time: '0:05:12' });
    const inv = doc.lists.find((l) => l.id === 'inventory')!;
    expect(inv.rows.length).toBe(5);
    expect(doc.lists.find((l) => l.id === 'help')!.rows).toEqual([['Locate the exit.']]);
    const ents = doc.tables.find((t) => t.id === 'entities')!;
    expect(ents.size).toBe(4);
    expect(ents.row(2)).toMatchObject({ n: 5, cls: 'monster_soldier_light', name: 't7', health: 20 });
  });
  it('edits the inventory in game.ssv and the health in the map file', async () => {
    const g = await reg.open({ name: 'game.ssv', bytes: slot.game });
    const f = g.edit!.fields().find((x) => x.label === 'Rockets')!;
    g.edit!.set(f.key, 99);
    const out = await g.edit!.build();
    expect(new DataView(out.buffer).getInt32(16 + 1564 + 188 + PERS.inventory + Number(f.key.slice(4)) * 4, true)).toBe(99);
    const l = await reg.open({ name: 'base1.sav', bytes: slot.level });
    l.edit!.set('l:health', 250);
    const lv = parseQ2Level(await l.edit!.build());
    expect(lv.edicts.length).toBe(4);
    const pl = lv.edicts[1]!;
    expect(new DataView((await l.edit!.build()).buffer).getInt32(pl.at + EDICT.health, true)).toBe(250);
    const s = await reg.open({ name: 'server.ssv', bytes: slot.server });
    s.edit!.set('s:skill', 3);
    expect(new TextDecoder().decode((await s.edit!.build()).subarray(160 + 128, 161 + 128))).toBe('3');
  });
});
