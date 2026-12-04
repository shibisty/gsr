import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { quakeSave } from '@gsrjs/test-utils';
import { existsSync, readFileSync } from 'node:fs';
import { decodeQuakeMaps, parseQuakeSave, qget, qnum, quake, quakeMaps, quakeMapsFor, qvec, type QuakeMapExtra } from '@gsrjs/quake';

setLocale('en');
const reg = createRegistry([quake]);

describe('Quake', () => {
  it('reads the text save', async () => {
    const doc = await reg.open({ name: 's0.sav', bytes: quakeSave() });
    expect(doc.game).toBe('quake');
    expect(doc.title).toBe('the Slipgate Complex · normal');
    const v = Object.fromEntries(doc.summary.map((r) => [r.key, r.value]));
    expect(v).toMatchObject({ map: 'e1m1', health: '87', armor: '45 (×0.3)', weapon: 'Shotgun', kills: '3 / 15', secrets: '1 / 6', runes: '2' });
    const inv = doc.lists.find((l) => l.id === 'inventory')!;
    expect(inv.rows.find((r) => r[0] === 'Silver key')![2]).toBe('yes');
    expect(inv.rows.find((r) => r[0] === 'Rocket Launcher')![2]).toBe('no');
    const ents = doc.tables.find((t) => t.id === 'entities')!;
    expect(ents.size).toBe(4);
    expect(ents.row(2)).toMatchObject({ n: 3, cls: 'monster_army', health: 30 });
  });
  it('edits values, adds missing fields and item flags', async () => {
    const bytes = quakeSave();
    const doc = await reg.open({ name: 's0.sav', bytes });
    expect(await doc.edit!.build()).toEqual(bytes);
    doc.edit!.set('pl:health', 200);
    doc.edit!.set('pl:ammo_rockets', 50);
    doc.edit!.set('it:32', 1);
    doc.edit!.set('rune:0', 1);
    doc.edit!.set('skill', 3);
    const out = parseQuakeSave(await doc.edit!.build());
    const pl = out.edicts[1]!;
    expect(qnum(pl, 'health')).toBe(200);
    expect(qnum(pl, 'ammo_rockets')).toBe(50);
    expect(qnum(pl, 'items') & 32).toBe(32);
    expect(qnum(out.globals, 'serverflags')).toBe(3);
    expect(out.skill.text).toBe('3');
    expect(out.edicts.length).toBe(5);
  });
  it('shows level objects on the map and edits them', async () => {
    const bytes = quakeSave({ world: true });
    const doc = await reg.open({ name: 's1.sav', bytes });
    const x = (doc.extra as { quakeMap: QuakeMapExtra }).quakeMap;
    expect(x.map).toBe('e1m1');
    expect(x.zUp).toBe(true);
    const by = (cls: string) => x.objects.find((o) => o.cls === cls)!;
    expect(by('player')).toMatchObject({ kind: 'player', pos: [480, -352, 88] });
    expect(by('monster_army')).toMatchObject({ kind: 'enemy', label: 'Grunt', health: 30, active: true });
    expect(by('item_key2')).toMatchObject({ kind: 'key', label: 'Gold key', stand: [100, 200, 25] });
    expect(x.objects.filter((o) => o.kind === 'door' && o.locked)).toHaveLength(2);
    expect(by('trigger_changelevel')).toMatchObject({ kind: 'exit', target: 'e1m2', pos: [16, 16, 32] });
    expect(await doc.edit!.build()).toEqual(bytes);
    const m = doc.edit!;
    m.set('rm:3', 1);
    m.set('pull:5', 1);
    m.set('unlock:6', 1);
    m.set('pos:0', 10); m.set('pos:1', 20); m.set('pos:2', 30);
    const out = parseQuakeSave(await m.build());
    expect(out.edicts[3]!.free).toBe(true);
    expect(qnum(out.globals, 'killed_monsters')).toBe(4);
    expect(qvec(out.edicts[1], 'origin')).toEqual([10, 20, 30]);
    expect(qvec(out.edicts[5], 'origin')).toEqual([10, 20, 30]);
    expect(qget(out.edicts[6], 'items')).toBe('0.000000');
    expect(qget(out.edicts[7], 'items')).toBe('0.000000');
    expect(out.edicts.length).toBe(9);
  });
  it('removes every living monster at once', async () => {
    const doc = await reg.open({ name: 's1.sav', bytes: quakeSave({ world: true }) });
    doc.edit!.set('rmall:monsters', 1);
    const out = parseQuakeSave(await doc.edit!.build());
    expect(out.edicts.filter((e) => !e.free && (qget(e, 'classname') ?? '').startsWith('monster_'))).toHaveLength(0);
  });
  it('ships level plans and picks the right «start»', async () => {
    const maps = decodeQuakeMaps(readFileSync(new URL('../data/quake-maps.gsvpack', import.meta.url)));
    expect(Object.keys(maps.maps)).toEqual(expect.arrayContaining(['e1m1', 'e4m4', 'hip1m1', 'r1m1', 'e5m1', 'start', 'start@hipnotic']));
    expect(maps.maps.e1m1!.title.toLowerCase()).toBe('the slipgate complex');
    expect(quakeMapsFor(maps, 'start', 'Command HQ')!.maps.start!.file).toBe('hipnotic/maps/start.bsp');
    expect(quakeMapsFor(maps, 'start', 'Introduction')!.maps.start!.file).toBe('id1/maps/start.bsp');
    quakeMaps.use(maps);
    const doc = await reg.open({ name: 's1.sav', bytes: quakeSave() });
    const plans = await (doc.extra as { quakeMap: QuakeMapExtra }).quakeMap.plans();
    expect(plans!.maps.e1m1!.levels.length).toBeGreaterThan(1);
  });
  const real = process.env.GSV_Q1_SAVE;
  it.skipIf(!real || !existsSync(real))('reads a real save (GSV_Q1_SAVE)', async () => {
    const bytes = new Uint8Array(readFileSync(real!));
    const doc = await reg.open({ name: 's.sav', bytes });
    expect(await doc.edit!.build()).toEqual(bytes);
    const x = (doc.extra as { quakeMap: QuakeMapExtra }).quakeMap;
    expect(x.objects.filter((o) => o.kind === 'enemy').length).toBeGreaterThan(0);
  });
});
