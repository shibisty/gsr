// Синтетический сейв Fallout 3 / New Vegas (.fos) по описанию «FOS file format».
import { Writer } from '@gsrjs/core';

export interface FosSpec {
  fnv?: boolean;
  playerName?: string;
  playerTitle?: string;
  level?: number;
  location?: string;
  playtime?: string;
  saveNumber?: number;
  plugins?: string[];
  stats?: number[];
  /** Два поля длины у changeForm (вариант, который пробует разборщик). */
  twoLens?: boolean;
  /** Положение игрока (global data, тип 1): мир и ячейка — FormID (пишутся как RefID «обычный id»). */
  position?: { world: number; cell: number; cellX: number; cellY: number; x: number; y: number; z: number };
}

const refId = (id: number) => new Uint8Array([0x40 | ((id >> 16) & 0x3f), (id >> 8) & 255, id & 255]);

const pstr = (w: Writer, s: string) => { const b = new TextEncoder().encode(s); w.u16(b.length).u8(0x7c).push(b).u8(0x7c); };

export function buildFos(spec: FosSpec = {}): Uint8Array {
  const W = 3, H = 2;
  const h = new Writer().u32(spec.fnv ? 0x30 : 0x2f).u8(0x7c);
  if (spec.fnv) { const lang = new Uint8Array(64); lang.set(new TextEncoder().encode('ENGLISH')); h.push(lang).u8(0x7c); }
  h.u32(W).u8(0x7c).u32(H).u8(0x7c).u32(spec.saveNumber ?? 7).u8(0x7c);
  pstr(h, spec.playerName ?? 'Courier'); pstr(h, spec.playerTitle ?? 'Wanderer'); h.u32(spec.level ?? 12).u8(0x7c);
  pstr(h, spec.location ?? 'Goodsprings'); pstr(h, spec.playtime ?? '012.34.56');
  const header = h.done();

  const pre = new Writer().push(new TextEncoder().encode('FO3SAVEGAME')).u32(header.length).push(header);
  pre.push(new Uint8Array(W * H * 3).map((_, i) => i * 11));
  const plugins = spec.plugins ?? (spec.fnv ? ['FalloutNV.esm', 'DeadMoney.esm'] : ['Fallout3.esm', 'Anchorage.esm']);
  const pl = new Writer();
  for (const p of plugins) pstr(pl, p);
  const pluginBytes = pl.done();
  pre.u8(0).u32(pluginBytes.length + 2).u8(plugins.length).u8(0x7c).push(pluginBytes);
  const tableAt = pre.length, tableEnd = tableAt + 32;

  const stats = spec.stats ?? [5, 40, 13, 87, 9, 2];
  const sw = new Writer().u32(stats.length).u8(0x7c);
  stats.forEach((v) => sw.u32(v).u8(0x7c));
  const glob = (blocks: [number, Uint8Array][]) => { const w = new Writer(); for (const [t, d] of blocks) w.u32(t).u32(d.length).push(d); return w.done(); };
  const L = spec.position ?? { world: 0xda726, cell: 0xda726, cellX: -18, cellY: 0, x: -72946, y: 1453, z: 8686 };
  const loc = new Writer().u32(0xff000123).u8(0x7c).push(refId(L.world)).u8(0x7c).i32(L.cellX).u8(0x7c).i32(L.cellY).u8(0x7c)
    .push(refId(L.cell)).u8(0x7c).f32(L.x).f32(L.y).f32(L.z).u8(0x7c).push(new Uint8Array([0, 0x19, 0x2c, 0x7c])).done();
  const g1 = glob([[0, sw.done()], [1, loc]]);
  const cw = new Writer();
  const cfs = [
    { ref: [0x40, 0, 0x14], flags: 0x80000001, type: 7, data: new Uint8Array([1, 2, 3, 4]) },
    { ref: [0, 0, 1], flags: 2, type: 0, data: new Uint8Array(400).fill(5) },
    { ref: [0, 0, 2], flags: 4, type: 1, data: new Uint8Array([9]) },
    { ref: [0x40, 0x09, 0x00], flags: 0x80000000, type: 0, data: new Uint8Array([4, 0x7c, 0x2c, 0x7c, 3, 0x7c]) }, // открытый маркер 0x900
    { ref: [0x40, 0x09, 0x01], flags: 0x80000000, type: 0, data: new Uint8Array([4, 0x7c, 0x2c, 0x7c, 1, 0x7c]) }, // известный, но не открытый 0x901
  ];
  for (const c of cfs) {
    const sz = c.data.length > 0xffff ? 2 : c.data.length > 0xff ? 1 : 0;
    cw.push(new Uint8Array(c.ref)).u32(c.flags).u8((sz << 6) | c.type).u8(1);
    const wr = (v: number) => (sz === 0 ? cw.u8(v) : sz === 1 ? cw.u16(v) : cw.u32(v));
    wr(c.data.length); if (spec.twoLens) wr(0);
    cw.push(c.data);
  }
  const cf = cw.done();
  const g3 = glob([[1000, new Uint8Array([4, 4])]]);
  const ids = new Writer().u32(2).u32(0x0001a2b3).u32(0x0102c3d4).done();
  const pad = 4;
  const g1o = tableEnd + pad, cfo = g1o + g1.length, g3o = cfo + cf.length, fid = g3o + g3.length, unk = fid + ids.length;
  pre.u32(fid).u32(unk).u32(g1o).u32(cfo).u32(g3o).u32(2).u32(1).u32(cfs.length);
  pre.push(new Uint8Array(pad)).push(g1).push(cf).push(g3).push(ids).push(new Uint8Array([0, 0, 0, 0, 1, 2]));
  return pre.done();
}
