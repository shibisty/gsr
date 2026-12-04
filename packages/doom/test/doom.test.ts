import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { doomSave, legacyDoomSave } from '@gsrjs/test-utils';
import { decodeDoomMaps, doom, doomMapData, doomMaps, DOOMEDNUM, KEY_DOORS, M, MOBJ_TYPES, P, parseDoomSave, parseLegacySave, thingSpawns, type DoomMapData, type DoomMapExtra } from '@gsrjs/doom';
import { doom2 } from '@gsrjs/doom2';

setLocale('en');
const reg = createRegistry([doom, doom2]);

describe('Doom', () => {
  it('finds the thinker list after the world and reads the player', async () => {
    const s = parseDoomSave(doomSave());
    expect(s.worldSize).toBe(800);
    expect(s.mobjs.length).toBe(5);
    expect(s.specials.map((x) => [x.kind, x.sector])).toEqual([[1, 12], [6, 4]]);
    const doc = await reg.open({ name: 'DOOMSAV0.DSG', bytes: doomSave({ episode: 2, map: 3 }) });
    expect(doc.game).toBe('doom');
    expect(doc.title).toBe('E2M3: Refinery · hangar run');
    const v = Object.fromEntries(doc.summary.map((r) => [r.key, r.value]));
    expect(v).toMatchObject({ health: '87', armor: '50 (green)', weapon: 'Shotgun', kills: '5 / 3', time: '0:02:05', skill: 'Hurt me plenty' });
    expect(doc.lists.find((l) => l.id === 'monsters')!.rows).toEqual([['Zombieman', 1, 0], ['Imp', 1, 1]]);
  });
  it('tells Doom II apart and edits', async () => {
    const d2 = await reg.open({ name: 'a.dsg', bytes: doomSave({ map: 15 }) });
    expect(d2.game).toBe('doom2');
    expect(d2.title.startsWith('MAP15: industrial zone')).toBe(true);
    const amb = await reg.open({ name: 'a.dsg', bytes: doomSave() });
    expect(amb.game).toBe('doom');
    expect((await reg.open({ name: 'a.dsg', bytes: doomSave({ ssg: true }) })).game).toBe('doom2');
    const ed = amb.edit!;
    ed.set('health', 200); ed.set('ammo:3', 50); ed.set('weapon:6', 1); ed.set('god', 1); ed.set('skill', 4);
    const out = parseDoomSave(await ed.build());
    const at = out.players[0]!.at;
    expect(out.dv.getInt32(at + P.health, true)).toBe(200);
    expect(out.dv.getInt32(at + P.ammo + 12, true)).toBe(50);
    expect(out.dv.getInt32(at + P.weaponowned + 24, true)).toBe(1);
    expect(out.dv.getInt32(at + P.cheats, true)).toBe(2);
    expect(out.mobjs[0]!.health).toBe(200);
    expect(out.skill).toBe(4);
  });

  const pack = decodeDoomMaps(readFileSync(new URL('../data/doom-maps.gsvpack', import.meta.url)));
  const mt = (n: string) => MOBJ_TYPES.indexOf(n);
  /** Мир Doom 1.9 по карте: секторы как в WAD, линии (первые seen — ML_MAPPED), стороны нулями. */
  const worldOf = (m: DoomMapData, seen: number) => {
    const out: number[] = [];
    const s16 = (v: number) => out.push(v & 255, (v >> 8) & 255);
    for (let i = 0; i < m.sectors.length / 5; i++) { s16(m.sectors[i * 5]!); s16(m.sectors[i * 5 + 1]!); s16(0); s16(0); s16(m.sectors[i * 5 + 2]!); s16(m.sectors[i * 5 + 3]!); s16(m.sectors[i * 5 + 4]!); }
    for (let i = 0; i < m.lines.length / 7; i++) {
      s16(m.lines[i * 7 + 2]! | (i < seen ? 0x100 : 0)); s16(m.lines[i * 7 + 3]!); s16(m.lines[i * 7 + 4]!);
      for (let k = 0; k < (m.lines[i * 7 + 6]! >= 0 ? 2 : 1); k++) for (let j = 0; j < 5; j++) s16(0);
    }
    return Uint8Array.from(out);
  };
  it('ships the WAD maps and finds a 1.9 map by its world size', async () => {
    expect(Object.keys(pack.maps)).toEqual(expect.arrayContaining(['doom/E1M1', 'doom2/MAP01', 'tnt/MAP01', 'plutonia/MAP32', 'nerve/MAP09']));
    expect(Object.keys(pack.maps).filter((k) => k.startsWith('master/')).length).toBeGreaterThanOrEqual(20);
    // первая карта Doom с дверью на ключ
    const key = Object.keys(pack.maps).find((k) => k.startsWith('doom/') && (() => { const m = doomMapData(pack, k)!; for (let i = 0; i < m.lines.length / 7; i++) if (KEY_DOORS[m.lines[i * 7 + 3]!]) return true; return false; })())!;
    const m = doomMapData(pack, key)!;
    const door = Array.from({ length: m.lines.length / 7 }, (_, i) => i).find((i) => KEY_DOORS[m.lines[i * 7 + 3]!])!;
    const [, ep, mp] = m.map.match(/E(\d)M(\d)/)!.map(Number);
    const bytes = doomSave({
      episode: ep, map: mp, world: worldOf(m, 10), mobjs: [
        { type: 0, health: 87, flags: 0x2 | 0x4 | 0x400, player: 1, x: 100, y: 200 },
        { type: mt('TROOP'), health: 60, flags: 0x400000 | 0x4 | 0x2, x: 300, y: 200 },
        { type: mt('MISC10'), health: 1000, flags: 0x1, x: 500, y: 600 },
      ],
    });
    doomMaps.use(pack);
    const doc = await reg.open({ name: 'DOOMSAV1.DSG', bytes });
    const x = (doc.extra as { doomMap: DoomMapExtra }).doomMap;
    expect(x.map?.key).toBe(key);
    expect(x.seen.size).toBe(10);
    expect(x.objects.find((o) => o.kind === 'enemy')).toMatchObject({ label: 'Imp', active: true });
    expect(x.objects.find((o) => o.kind === 'supply')).toMatchObject({ label: 'Stimpack', stand: [500, 600] });
    expect(x.objects.find((o) => o.id === `l${door}`)).toMatchObject({ kind: 'door', locked: true });
    const e = doc.edit!;
    expect(await e.build()).toEqual(bytes);
    e.set('rm:1', 1); e.set('pull:2', 1); e.set(`unlock:${door}`, 1); e.set('pos:0', 500); e.set('pos:1', 600);
    const out = parseDoomSave(await e.build());
    expect(out.mobjs.map((q) => q.type)).toEqual([0, mt('MISC10')]);
    expect([out.mobjs[0]!.x, out.mobjs[0]!.y]).toEqual([500, 600]);
    expect([out.mobjs[1]!.x, out.mobjs[1]!.y]).toEqual([500, 600]);
    expect(out.dv.getInt32(out.players[0]!.at + P.killcount, true)).toBe(6);
    expect(out.worldSize).toBe(m.world);
    const again = await reg.open({ name: 'b.dsg', bytes: await e.build() });
    expect((again.extra as { doomMap: DoomMapExtra }).doomMap.objects.find((o) => o.id === `l${door}`)).toMatchObject({ locked: false });
    expect(M.x).toBe(12);
  });
  it('reads and edits Doom Legacy saves on the map things', async () => {
    doomMaps.use(pack);
    const m = doomMapData(pack, 'doom/E1M1')!;
    const nt = m.things.length / 5;
    const find = (dn: number) => Array.from({ length: nt }, (_, i) => i).find((i) => m.things[i * 5 + 3] === dn && thingSpawns(m.things[i * 5 + 4]!, 2))!;
    const imp = find(3001), clip = find(2007);
    const bytes = legacyDoomSave({ episode: 1, map: 1, player: { x: 1056, y: -3616, health: 120 }, spawns: [imp, clip], seen: [0, 1, 2] });
    const s = parseLegacySave(bytes);
    expect(s.thinkers.length).toBe(3);
    const doc = await reg.open({ name: 'DOOMSAV0.DSG', bytes });
    expect(doc.format).toBe('Doom Legacy .dsg (132)');
    const v = Object.fromEntries(doc.summary.map((r) => [r.key, r.value]));
    expect(v).toMatchObject({ map: 'E1M1: Hangar', health: '120', armor: '50 (green)', weapon: 'Shotgun', position: '1056, -3616', seen: `3 / ${m.lines.length / 7}` });
    const x = (doc.extra as { doomMap: DoomMapExtra }).doomMap;
    expect(x.map?.key).toBe('doom/E1M1');
    const impObj = x.objects.find((o) => o.kind === 'enemy')!, clipObj = x.objects.find((o) => o.kind === 'supply')!;
    expect([impObj.label, impObj.x, impObj.y]).toEqual(['Imp', m.things[imp * 5], m.things[imp * 5 + 1]]);
    expect(await doc.edit!.build()).toEqual(bytes);
    const e = doc.edit!;
    e.set('rm:0', 1); e.set('pull:1', 1); e.set('health', 200); e.set('ammo:1', 40); e.set('weapon:4', 1);
    const out = await e.build();
    const d2 = await reg.open({ name: 'b.dsg', bytes: out });
    const x2 = (d2.extra as { doomMap: DoomMapExtra }).doomMap;
    expect(x2.objects.filter((o) => o.kind === 'enemy')).toHaveLength(0);
    expect(x2.objects.find((o) => o.kind === 'supply')).toMatchObject({ x: 1056, y: -3616 });
    expect(Object.fromEntries(d2.summary.map((r) => [r.key, r.value])).health).toBe('200');
    expect(d2.lists.find((l) => l.id === 'ammo')!.rows[1]).toEqual(['Shells', 40, 50]);
    expect(d2.lists.find((l) => l.id === 'weapons')!.rows[4]).toEqual(['Rocket Launcher', 'yes']);
    void clipObj; void DOOMEDNUM;
  });
  const dir = process.env.GSV_DOOM_SAVES;
  it.skipIf(!dir || !existsSync(dir))('reads real Doom Legacy saves (GSV_DOOM_SAVES)', async () => {
    doomMaps.use(pack);
    const files = readdirSync(dir!, { recursive: true }).map(String).filter((f) => /\.dsg$/i.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const bytes = new Uint8Array(readFileSync(`${dir}/${f}`));
      const doc = await reg.open({ name: f, bytes });
      expect(await doc.edit!.build()).toEqual(bytes);
      expect((doc.extra as { doomMap: DoomMapExtra }).doomMap.map).not.toBeNull();
    }
  });
});
