import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { quakeSave } from '@gsrjs/test-utils';
import { parseQuakeSave, qnum, quake } from '@gsrjs/quake';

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
});
