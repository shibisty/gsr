// Общее для Bethesda: RefID, плагины .esp/.esm (обычные и сжатые записи), .strings, NameDB.
import { describe, expect, it } from 'vitest';
import { Writer } from '@gsrjs/core';
import { NameDB, parsePlugin, parseStrings, pluginLabel, resolveRef } from '../src';

describe('RefID', () => {
  it('индекс в массиве, обычный id, созданный в игре', () => {
    const ids = [0x14, 0x2a];
    expect(resolveRef(new Uint8Array([0, 0, 2]), ids)).toBe(0x2a);
    expect(resolveRef(new Uint8Array([0, 0, 0]), ids)).toBe(0);
    expect(resolveRef(new Uint8Array([0x40, 0, 0x14]), ids)).toBe(0x14);
    expect(resolveRef(new Uint8Array([0x80, 0, 5]), ids)).toBe(0xff000005);
    expect([pluginLabel(10, false), pluginLabel(3, true)]).toEqual(['[0A]', '[FE:003]']);
  });
});

// Минимальный плагин: TES4 с мастером и группа с записью WEAP (EDID + FULL).
function plugin(hdr: 24 | 20, localized = false): Uint8Array {
  const sub = (t: string, d: Uint8Array) => new Writer().push(new TextEncoder().encode(t)).u16(d.length).push(d).done();
  const z = (s: string) => new TextEncoder().encode(s + '\0');
  const rec = (t: string, flags: number, id: number, data: Uint8Array) => { const w = new Writer().push(new TextEncoder().encode(t)).u32(data.length).u32(flags).u32(id); w.push(new Uint8Array(hdr - 16)); return w.push(data).done(); };
  const tes4 = rec('TES4', localized ? 0x80 : 0, 0, sub('MAST', z('Skyrim.esm')));
  const weap = rec('WEAP', 0, 0x00012eb7, new Writer().push(sub('EDID', z('IronSword'))).push(localized ? sub('FULL', new Writer().u32(7).done()) : sub('FULL', z('Iron Sword'))).done());
  const grp = new Writer().push(new TextEncoder().encode('GRUP')).u32(hdr + weap.length).push(new TextEncoder().encode('WEAP')).u32(0).push(new Uint8Array(hdr - 16)).push(weap).done();
  return new Writer().push(tes4).push(grp).done();
}

describe('плагины и имена', () => {
  it.each([24, 20] as const)('записи EDID/FULL, заголовок %i байт', (hdr) => {
    const p = parsePlugin(plugin(hdr), 'Mod.esp', () => null, { hdr });
    expect(p.masters).toEqual(['Skyrim.esm']);
    expect(p.records).toEqual([{ type: 'WEAP', id: 0x00012eb7, edid: 'IronSword', full: 'Iron Sword' }]);
  });
  it('локализованный FULL из .strings', () => {
    const head = new Writer().u32(1).u32(5).u32(7).u32(0).done();
    const strings = parseStrings(new Uint8Array([...head, ...new TextEncoder().encode('Sword\0')]), 'english');
    expect(parsePlugin(plugin(24, true), 'Mod.esp', () => strings).records[0]!.full).toBe('Sword');
  });
  it('NameDB: владелец по индексу мастера и порядку загрузки сейва', () => {
    const db = new NameDB(['Skyrim.esm', 'Mod.esp'], ['Light.esl']);
    db.addPlugin(parsePlugin(plugin(24), 'Mod.esp', () => null));
    expect(db.label(0x00012eb7)).toBe('Iron Sword');
    expect(db.label(0x01012eb7)).toBe('');
    expect(db.owner(0xfe000abc)).toEqual(['Light.esl', 0xabc]);
    expect(db.owner(0xfe001abc)).toBeNull();
    expect(db.owner(0xff000001)).toBeNull();
  });
});
