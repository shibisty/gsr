import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { doomSave } from '@gsrjs/test-utils';
import { doom, parseDoomSave, P } from '@gsrjs/doom';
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
});
