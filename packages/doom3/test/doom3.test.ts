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
  const be = (v: number, a: number[]) => a.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
  const state: number[] = []; be(4, state); [0, 1, 2, 2].forEach((k) => be(offs[k]!, state));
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

// ---------- сущности уровня и планы ----------
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { bfgEntities, d3Entities, d3Kind, d3Layer, d3LevelOf, d3MapKey, decodeD3Maps } from '@gsrjs/doom3';

/** Запись idEntity::Save. bfg: числа big-endian, строки — смещения в таблице. */
function entityRecord(o: { num: number; dict: [string, string][]; health: number; pos: [number, number, number]; hidden?: boolean; bfg?: boolean }) {
  const b: number[] = [], strs: number[] = [0, 0, 0, 0], offs = new Map<string, number>();
  const i32 = (v: number) => (o.bfg ? b.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255) : b.push(v & 255, (v >> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255));
  const f32 = (v: number) => { const d = new DataView(new ArrayBuffer(4)); d.setFloat32(0, v, !o.bfg); b.push(...new Uint8Array(d.buffer)); };
  const str = (s: string) => {
    if (!o.bfg) { i32(s.length); for (const c of s) b.push(c.charCodeAt(0)); return; }
    if (!s) { i32(-1); return; }
    if (!offs.has(s)) { offs.set(s, strs.length - 4); const n = s.length; strs.push(n & 255, 0, 0, 0); for (const c of s) strs.push(c.charCodeAt(0)); }
    i32(offs.get(s)!);
  };
  const renderEntity = (model: string, num: number, pos: number[]) => {
    str(model); i32(num); i32(0); for (let i = 0; i < 6; i++) f32(0); for (let i = 0; i < 4; i++) i32(0);
    pos.forEach(f32); [0, 1, 0, -1, 0, 0, 0, 0, 1].forEach(f32); // axis: вперёд +Y
    str(''); str(''); str(''); i32(0); for (let i = 0; i < 12; i++) f32(0); str(''); str(''); str(''); f32(0); b.push(0, 0, 0, 0); i32(0);
    if (o.bfg) { i32(0); i32(0); }
  };
  for (let i = 0; i < 40; i++) b.push(0xcc);
  i32(o.num); i32(-1); if (!o.bfg) { i32(0); i32(0); }
  i32(o.dict.length); for (const [k, v] of o.dict) { str(k); str(v); }
  str(o.dict.find(([k]) => k === 'name')![1]);
  str(''); i32(0); i32(0); b.push(0); i32(0); i32(o.health); i32(1); i32(77);
  b.push(o.hidden ? 8 : 0, 0);
  if (o.bfg) { i32(0); b.push(0); renderEntity('', 0, [0, 0, 0]); i32(-1); str(''); }
  renderEntity('models/x.md5mesh', o.num, o.pos);
  for (let i = 0; i < 40; i++) b.push(0xcc);
  return { bytes: Uint8Array.from(b), strings: Uint8Array.from(strs) };
}

describe('id Tech 4 entities and plans', () => {
  const dict: [string, string][] = [['spawn_entnum', '5'], ['name', 'monster_imp_3'], ['classname', 'monster_demon_imp'], ['origin', '1 2 3']];
  it('finds an entity record in a Doom 3 stream (dict not starting with classname)', () => {
    const r = entityRecord({ num: 5, dict, health: 0, pos: [100, -200, 64], hidden: true });
    const [e] = d3Entities(r.bytes);
    expect(e).toMatchObject({ num: 5, cls: 'monster_demon_imp', name: 'monster_imp_3', health: 0, hidden: true, model: 'models/x.md5mesh', pos: [100, -200, 64] });
    expect(e!.yaw).toBeCloseTo(Math.PI / 2);
    expect(d3Kind(e!)).toBe('monster');
  });
  it('finds an entity record in a BFG stream (big-endian, string table, xray entity)', () => {
    const r = entityRecord({ num: 7, dict: [['classname', 'item_medkit'], ['name', 'item_medkit_1'], ['inv_name', '#str_00001']], health: 0, pos: [8, 16, 24], bfg: true });
    const [e] = bfgEntities(r.bytes, r.strings);
    expect(e).toMatchObject({ num: 7, cls: 'item_medkit', pos: [8, 16, 24], args: { inv_name: '#str_00001' } });
    expect(d3Kind(e!)).toBe('item');
  });
  it('built-in plans: all Doom 3, RoE and Lost Mission maps', () => {
    const m = decodeD3Maps(new Uint8Array(readFileSync(new URL('../data/doom3-maps.gsvpack', import.meta.url))));
    for (const k of ['mars_city1', 'mc_underground', 'hell1', 'erebus1', 'le_exis1']) expect(m.maps[k], k).toBeTruthy();
    const info = m.maps[d3MapKey('game/mars_city1')]!;
    const L = d3Layer(m, info, d3LevelOf(info, 192))!;
    expect(L.floor.some((v) => v > 0) && L.wall.some((v) => v > 0)).toBe(true);
    expect(info.marks.some((x) => x.kind === 'location' && m.strings[x.name!.toLowerCase()] === 'Mars City Hangar')).toBe(true);
  });
  const dir = process.env.GSV_D3_SAVES;
  it.skipIf(!dir || !existsSync(dir))('real Doom 3 saves: player and monsters on the plan', () => {
    for (const f of readdirSync(dir!).filter((n) => n.endsWith('.save'))) {
      const b = new Uint8Array(readFileSync(`${dir}/${f}`));
      const s = parseD3Save(b, 32), e = d3Entities(b, s.end);
      expect(e.filter((x) => d3Kind(x) === 'player'), f).toHaveLength(1);
      expect(e.length, f).toBeGreaterThan(500);
    }
  });
  const bfg = process.env.GSV_BFG_SAVE;
  it.skipIf(!bfg || !existsSync(bfg))('real DOOM 3 BFG save (GAME-… folder): objects and entities', () => {
    const strings = new Uint8Array(readFileSync(`${bfg}/gamedata.strings`));
    const s = parseBfgSave(new Uint8Array(readFileSync(`${bfg}/gamedata.save`)), strings);
    expect(s.objects[0]).toBe('idPlayer');
    const e = bfgEntities(s.state!, strings);
    expect(e.filter((x) => d3Kind(x) === 'player')).toHaveLength(1);
    expect(e.length).toBeGreaterThan(500);
  });
});
