import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { quake2Slot } from '@gsrjs/test-utils';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { decodeQuakeMaps, type QuakeMapExtra } from '@gsrjs/quake';
import { CLIENT, EDICT, LEVEL, parseQ2Game, parseQ2Level, PERS, q2MapOf, quake2 } from '@gsrjs/quake2';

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
  it('maps the level objects and edits them across the slot files', async () => {
    const doc = await reg.open({ name: 'game.ssv', bytes: slot.game, companions: [{ name: 'server.ssv', bytes: slot.server }, { name: 'base1.sav', bytes: slot.level }] });
    const x = (doc.extra as { quakeMap: QuakeMapExtra }).quakeMap;
    expect(x.map).toBe('base1');
    expect(x.visited).toEqual({ base1: 'Outer Base' });
    expect(x.teleport).toEqual(['pos:0', 'pos:1', 'pos:2']);
    expect(x.objects.map((o) => `${o.kind}:${o.cls}`)).toEqual(['player:player', 'enemy:monster_soldier_light', 'supply:item_health']);
    const m = doc.edit!;
    m.set('rm:5', 1);
    m.set('pull:9', 1);
    m.set('pos:2', 64);
    m.set('inv:19', 60);
    const game = await m.build();
    const outs = m.outputs!();
    expect(outs.map((o) => o.name)).toEqual(['base1.sav']);
    const lb = outs[0]!.bytes, lv = parseQ2Level(lb), dv = new DataView(lb.buffer, lb.byteOffset);
    const e = (n: number) => lv.edicts.find((q) => q.index === n)!;
    expect(dv.getInt32(e(5).at + EDICT.inuse, true)).toBe(0);
    expect(dv.getInt32(lv.at + LEVEL.killed_monsters, true)).toBe(7);
    expect(dv.getFloat32(e(1).at + EDICT.origin + 8, true)).toBe(64);
    // предмет — в углу bbox игрока: origin игрока + mins игрока − mins предмета
    expect(dv.getFloat32(e(9).at + EDICT.origin + 8, true)).toBe(64 - 24 + 15);
    const g = parseQ2Game(game), gdv = new DataView(game.buffer);
    expect(gdv.getInt16(g.clients[0]!.at + CLIENT.ps_origin + 4, true)).toBe(64 * 8);
    expect(gdv.getInt32(g.clients[0]!.pers + PERS.inventory + 19 * 4, true)).toBe(60);
    const again = await reg.open({ name: 'base1.sav', bytes: lb, companions: [{ name: 'game.ssv', bytes: game }] });
    expect((again.extra as { quakeMap: QuakeMapExtra }).quakeMap.objects.some((o) => o.cls === 'monster_soldier_light')).toBe(false);
  });
  it('parses map commands and ships plans', () => {
    expect(q2MapOf('*mine3$mine2c')).toBe('mine3');
    expect(q2MapOf('eou4_.cin+*fact1')).toBe('fact1');
    const maps = decodeQuakeMaps(readFileSync(new URL('../data/quake2-maps.gsvpack', import.meta.url)));
    expect(Object.keys(maps.maps)).toEqual(expect.arrayContaining(['base1', 'mine3', 'boss2', 'xship', 'rmine1']));
    expect(Object.keys(maps.maps).some((k) => /dm\d/.test(k))).toBe(false);
  });
  const real = process.env.GSV_Q2_SLOT;
  it.skipIf(!real || !existsSync(real))('reads a real slot (GSV_Q2_SLOT)', async () => {
    const files = readdirSync(real!).filter((n) => /\.(ssv|sav)$/i.test(n)).map((n) => ({ name: n, bytes: new Uint8Array(readFileSync(`${real}/${n}`)) }));
    const game = files.find((f) => f.name === 'game.ssv')!;
    const doc = await reg.open({ ...game, companions: files.filter((f) => f !== game) });
    const x = (doc.extra as { quakeMap: QuakeMapExtra }).quakeMap;
    expect(x.objects.some((o) => o.kind === 'player')).toBe(true);
    expect(Object.keys(x.visited).length).toBe(files.filter((f) => f.name.endsWith('.sav')).length);
  });
});
