import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { doom3Save } from '@gsrjs/test-utils';
import { BFG_BLOCK, doom3, parseBfgSave, parseD3Save } from '@gsrjs/doom3';
import { doom3Bfg } from '@gsrjs/doom3-bfg';
import { quake4 } from '@gsrjs/quake4';

setLocale('en');
const reg = createRegistry([doom3, doom3Bfg, quake4]);

function bfgFolder() {
  const b: number[] = [0, 0, 0, 0];
  const i32 = (v: number, a = b) => a.push(v & 255, (v >> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255);
  const ls = (s: string) => { i32(s.length); for (const c of s) b.push(c.charCodeAt(0)); };
  const zs = (s: string) => { for (const c of s) b.push(c.charCodeAt(0)); b.push(0); };
  ls('DOOM 3: BFG Edition'); ls('game/mars_city1'); b.push(0);
  i32(2); zs('si_map'); zs('game/mars_city1'); zs('si_gameType'); zs('singleplayer');
  // строки: таблица gamedata.strings
  const strs: number[] = [0, 0, 0, 0]; const offs: number[] = []; let off = 0;
  for (const s of ['idWorldspawn', 'idPlayer', 'idAI']) { offs.push(off); i32(s.length, strs); for (const c of s) strs.push(c.charCodeAt(0)); off += s.length + 4; }
  const state: number[] = []; i32(1400, state); i32(4, state); [0, 1, 2, 2].forEach((k) => i32(offs[k]!, state));
  for (let i = 0; i < 300_000; i++) state.push((i * 31) & 255);
  const z = deflateRawSync(Uint8Array.from(state), { level: 1 });
  // блоки по 128 КБ: 128 КБ − 4 сжатых байт + 4 байта суммы
  for (let p = 0; p < z.length; p += BFG_BLOCK - 4) { const part = z.subarray(p, p + BFG_BLOCK - 4); b.push(...part, 1, 2, 3, 4); }
  const details = 'difficulty=2\nexpansion=0\nmapLocation="Mars City Underground"\nmapName="game/mars_city1"\nplayTime=754000\nsaveVersion=1400\n';
  return { save: Uint8Array.from(b), strings: Uint8Array.from(strs), details: new TextEncoder().encode(details) };
}

describe('id Tech 4', () => {
  it('Doom 3 .save header, player data and objects', async () => {
    const s = parseD3Save(doom3Save());
    expect(s.objects.length).toBe(7);
    const doc = await reg.open({ name: 'quick.save', bytes: doom3Save(), companions: [{ name: 'quick.txt', bytes: new TextEncoder().encode('"quick"\n"Alpha Labs - Sector 1"\n"guis/assets/x"\n') }] });
    expect(doc.game).toBe('doom3');
    expect(doc.title).toBe('Alpha Labs - Sector 1 · quick');
    expect(doc.lists.find((l) => l.id === 'weapons')!.rows.map((r) => r[0])).toEqual(['Fists', 'Pistol', 'Shotgun', 'Machine gun', 'Flashlight']);
    expect(doc.lists.find((l) => l.id === 'pdas')!.rows.length).toBe(3);
    expect(doc.tables.find((t) => t.id === 'objects')!.row(0)).toEqual({ cls: 'idAI', n: 2 });
  });
  it('Quake 4 with another client count', async () => {
    const doc = await reg.open({ name: 'q.save', bytes: doom3Save({ game: 'Quake4', clients: 16 }) });
    expect(doc.game).toBe('quake4');
  });
  it('BFG Edition folder', async () => {
    const f = bfgFolder();
    const s = parseBfgSave(f.save, f.strings);
    expect(s.objects).toEqual(['idWorldspawn', 'idPlayer', 'idAI', 'idAI']);
    const doc = await reg.open({ name: 'gamedata.save', bytes: f.save, companions: [{ name: 'gamedata.strings', bytes: f.strings }, { name: 'game.details', bytes: f.details }] });
    expect(doc.game).toBe('doom3-bfg');
    expect(doc.title).toBe('Mars City Underground · veteran');
    expect(doc.summary.find((r) => r.key === 'playtime')!.value).toBe('0:12:34');
  });
});
