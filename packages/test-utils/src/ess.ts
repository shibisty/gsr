// Синтетический сейв Skyrim (.ess): собирается независимо от разборщика, по описанию формата (UESP «Save File Format»).
import { lz4Compress, zlibCompress } from '@gsrjs/codecs';
import { Writer } from '@gsrjs/core';

export interface EssStat { name: string; category: number; value: number }
export interface EssChangeForm { ref: [number, number, number]; flags: number; type: number; version: number; data: Uint8Array; /** Сжать данные LZ4 (len2 = исходный размер). */ compress?: boolean }
export interface EssSpec {
  se?: boolean;
  /** SE: 0 — без сжатия, 1 — zlib, 2 — LZ4. */
  compression?: 0 | 1 | 2;
  saveNumber?: number;
  playerName?: string;
  playerLevel?: number;
  location?: string;
  gameDate?: string;
  race?: string;
  sex?: number;
  exp?: number;
  expToLevel?: number;
  shot?: { w: number; h: number };
  formVersion?: number;
  plugins?: string[];
  lightPlugins?: string[];
  stats?: EssStat[];
  changeForms?: EssChangeForm[];
  formIDs?: number[];
  visited?: number[];
  /** Произвольный неизвестный блок global data 2. */
  extraGlobal?: Uint8Array;
  tail?: Uint8Array;
  /** Байты в конце заголовка после известных полей. */
  headerTail?: Uint8Array;
  /** Разница «смещение в таблице − позиция в теле». */
  delta?: number;
}

const ws = (w: Writer, s: string | Uint8Array) => { const b = typeof s === 'string' ? new TextEncoder().encode(s) : s; w.u16(b.length).push(b); };

export const DEFAULT_STATS: EssStat[] = [
  { name: 'Locations Discovered', category: 0, value: 57 }, { name: 'Dungeons Cleared', category: 0, value: 12 },
  { name: 'Quests Completed', category: 1, value: 23 }, { name: 'Main Quests Completed', category: 1, value: 5 },
  { name: 'Dragons Killed', category: 2, value: 3 }, { name: 'Skill Increases', category: 0, value: 140 },
];

export function essMiscStats(stats: readonly EssStat[]): Uint8Array {
  const w = new Writer().u32(stats.length);
  for (const s of stats) { ws(w, s.name); w.u8(s.category).i32(s.value); }
  return w.done();
}

export function essBody(spec: EssSpec): Uint8Array {
  const fv = spec.formVersion ?? (spec.se ? 78 : 74);
  const plugins = spec.plugins ?? ['Skyrim.esm', 'Update.esm', 'Dawnguard.esm'];
  const light = spec.lightPlugins ?? (fv >= 78 ? ['ccBGSSSE001-Fish.esl'] : []);
  const pi = new Writer().u8(plugins.length);
  plugins.forEach((p) => ws(pi, p));
  if (fv >= 78) { pi.u16(light.length); light.forEach((p) => ws(pi, p)); }
  const pluginInfo = pi.done();

  const glob = (blocks: [number, Uint8Array][]) => { const w = new Writer(); for (const [t, d] of blocks) w.u32(t).u32(d.length).push(d); return w.done(); };
  const loc = new Writer().u32(0xff000123).push(new Uint8Array([0x40, 0x00, 0x3c])).i32(-3).i32(7).push(new Uint8Array([0, 0, 1])).f32(1024.5).f32(-2048.25).f32(64).done();
  const g1 = glob([[0, essMiscStats(spec.stats ?? DEFAULT_STATS)], [1, loc], [3, new Uint8Array([1, 2, 3, 4])]]);
  const g2 = glob([[100, spec.extraGlobal ?? new Uint8Array([9, 9, 9])], [101, new Uint8Array(0)]]);
  const g3blocks: [number, Uint8Array][] = [[1001, new Uint8Array([0xde, 0xad, 0xbe, 0xef])], [1002, new Uint8Array(10)]];
  const g3 = glob(g3blocks);

  const cfs = spec.changeForms ?? defaultChangeForms();
  const cw = new Writer();
  for (const c of cfs) {
    const data = c.compress ? lz4Compress(c.data) : c.data, len2 = c.compress ? c.data.length : 0;
    const m = Math.max(data.length, len2), sz = m > 0xffff ? 2 : m > 0xff ? 1 : 0;
    cw.push(new Uint8Array(c.ref)).u32(c.flags).u8((sz << 6) | c.type).u8(c.version);
    const wr = (v: number) => (sz === 0 ? cw.u8(v) : sz === 1 ? cw.u16(v) : cw.u32(v));
    wr(data.length); wr(len2); cw.push(data);
  }
  const cf = cw.done();
  const formIDs = spec.formIDs ?? [0x00000014, 0x0001a26f, 0x0003c4b3, 0x02001234];
  const visited = spec.visited ?? [0x0000003c, 0x0001691d];
  const ids = new Writer().u32(formIDs.length);
  formIDs.forEach((v) => ids.u32(v));
  ids.u32(visited.length); visited.forEach((v) => ids.u32(v));
  const idsB = ids.done();

  const delta = spec.delta ?? 0;
  const start = 1 + 4 + pluginInfo.length + 40 + 60;
  const off = { g1: start, g2: start + g1.length, cf: start + g1.length + g2.length };
  const g3o = off.cf + cf.length, fid = g3o + g3.length, unk = fid + idsB.length;
  const w = new Writer().u8(fv).u32(pluginInfo.length).push(pluginInfo);
  [fid, unk, off.g1, off.g2, off.cf, g3o].forEach((v) => w.u32(v + delta));
  w.u32(3).u32(2).u32(g3blocks.length - 1).u32(cfs.length);
  w.push(new Uint8Array(60).map((_, i) => (i * 7) & 255));
  w.push(g1).push(g2).push(cf).push(g3).push(idsB).push(spec.tail ?? new Uint8Array([0x55, 0x66, 0x77, 0x88, 0, 0, 0, 0]));
  return w.done();
}

export function defaultChangeForms(): EssChangeForm[] {
  const big = new Uint8Array(600).map((_, i) => (i % 13) * 3);
  return [
    { ref: [0x40, 0x00, 0x14], flags: 0x80000000, type: 1, version: 74, data: new Uint8Array([1, 2, 3, 4, 5, 6]) }, // игрок, ACHR
    { ref: [0x00, 0x00, 0x02], flags: 0x00000002, type: 0, version: 74, data: big, compress: true },                 // REFR, formIDs[1]
    { ref: [0x00, 0x00, 0x03], flags: 0x00000006, type: 8, version: 74, data: new Uint8Array([7, 7]) },           // QUST, formIDs[2]
    { ref: [0x80, 0x00, 0x05], flags: 0, type: 18, version: 74, data: new Uint8Array(300) },                      // MISC, созданный в игре
  ];
}

export async function buildEss(spec: EssSpec = {}): Promise<Uint8Array> {
  const se = !!spec.se, version = se ? 12 : 9, ct = se ? spec.compression ?? 2 : 0;
  const shot = spec.shot ?? { w: 4, h: 2 }, bpp = se ? 4 : 3;
  const h = new Writer().u32(version).u32(spec.saveNumber ?? 42);
  ws(h, spec.playerName ?? 'Lydia'); h.u32(spec.playerLevel ?? 17);
  ws(h, spec.location ?? 'Whiterun'); ws(h, spec.gameDate ?? '12.Last Seed.201'); ws(h, spec.race ?? 'NordRace');
  h.u16(spec.sex ?? 1).f32(spec.exp ?? 150.5).f32(spec.expToLevel ?? 900).u64(133000000000000000n).u32(shot.w).u32(shot.h);
  if (se) h.u16(ct);
  if (spec.headerTail) h.push(spec.headerTail);
  const header = h.done();
  const pixels = new Uint8Array(shot.w * shot.h * bpp).map((_, i) => (i * 37) & 255);
  const body = essBody({ ...spec, delta: spec.delta ?? (se ? 0 : 13 + 4 + header.length + pixels.length) });
  const w = new Writer().push(new TextEncoder().encode('TESV_SAVEGAME')).u32(header.length).push(header).push(pixels);
  if (se) {
    const comp = ct === 2 ? lz4Compress(body) : ct === 1 ? await zlibCompress(body) : body;
    w.u32(body.length).u32(comp.length).push(comp);
  } else w.push(body);
  return w.done();
}
