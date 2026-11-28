// Синтетический плагин Bethesda (заголовок записи 24 байта): мир с ячейками LAND, маркерами карты и интерьер с дверями.
import { Writer } from '@gsrjs/core';
import { deflateSync } from 'node:zlib';

const te = new TextEncoder();
const sub = (t: string, d: Uint8Array) => new Writer().push(te.encode(t)).u16(d.length).push(d).done();
const z = (s: string) => te.encode(s + '\0');
function rec(type: string, id: number, data: Uint8Array, compress = false): Uint8Array {
  const body = compress ? new Writer().u32(data.length).push(new Uint8Array(deflateSync(data))).done() : data;
  return new Writer().push(te.encode(type)).u32(body.length).u32(compress ? 0x40000 : 0).u32(id).u32(0).u32(15).push(body).done();
}
function grup(label: Uint8Array | number, type: number, children: Uint8Array[]): Uint8Array {
  const inner = new Writer(); children.forEach((c) => inner.push(c));
  const body = inner.done();
  const w = new Writer().push(te.encode('GRUP')).u32(24 + body.length);
  if (typeof label === 'number') w.u32(label); else w.push(label);
  return w.i32(type).u32(0).u32(0).push(body).done();
}
const f32s = (...v: number[]) => { const w = new Writer(); v.forEach((x) => w.f32(x)); return w.done(); };

export interface EsmMarker { id: number; name: string; type: number; x: number; y: number }
export interface EsmSpec {
  world?: number;
  /** Ячейки мира: координаты и высота (плоская ячейка с наклоном slope по x). */
  cells?: { x: number; y: number; height: number; slope?: number }[];
  markers?: EsmMarker[];
  /** Плагины-мастера (MAST в TES4). */
  masters?: string[];
  /** Записи каталога: тип → [FormID, подзаписи]. */
  records?: Record<string, [number, [string, Uint8Array][]][]>;
}

export const esmSub = { z, f32s, i32s: (...v: number[]) => { const w = new Writer(); v.forEach((x) => w.i32(x)); return w.done(); } };

/** Мир 0xDA726 «Test World», MNAM: ячейки −1…1 × −1…1; интерьер 0x500 → 0x501 → дверь наружу у (4096, 4096). */
export function buildEsm(spec: EsmSpec = {}): Uint8Array {
  const W = spec.world ?? 0xda726;
  const cells = spec.cells ?? [{ x: -1, y: 1, height: 0 }, { x: 0, y: 1, height: 800 }, { x: 1, y: 1, height: 1600, slope: 2 }, { x: 0, y: 0, height: 400 }, { x: 0, y: -1, height: -200 }];
  const markers = spec.markers ?? [{ id: 0x900, name: 'Goodsprings', type: 3, x: 100, y: 4200 }, { id: 0x901, name: 'Vault 22', type: 14, x: 100, y: -3000 }];
  const mnam = new Writer().i32(1024).i32(1024).push(new Uint8Array(new Int16Array([-1, 1, 1, -1]).buffer)).done();
  const wrld = rec('WRLD', W, new Writer().push(sub('EDID', z('TestWorld'))).push(sub('FULL', z('Test World'))).push(sub('MNAM', mnam)).done());
  const cellRecs: Uint8Array[] = [];
  let cid = 0x100;
  for (const c of cells) {
    const id = cid++;
    const cell = rec('CELL', id, new Writer().push(sub('XCLC', new Writer().i32(c.x).i32(c.y).u32(0).done())).done());
    const vh = new Uint8Array(4 + 33 * 33 + 3);
    new DataView(vh.buffer).setFloat32(0, c.height / 8, true);
    for (let y = 0; y < 33; y++) for (let x = 1; x < 33; x++) vh[4 + y * 33 + x] = (c.slope ?? 0) & 255;
    const land = rec('LAND', 0x2000 + id, sub('VHGT', vh), true);
    const refs: Uint8Array[] = [land];
    for (const m of markers) if (Math.floor(m.x / 4096) === c.x && Math.floor(m.y / 4096) === c.y)
      refs.push(rec('REFR', m.id, new Writer().push(sub('NAME', new Writer().u32(0x10).done())).push(sub('XMRK', new Uint8Array(0))).push(sub('FULL', z(m.name))).push(sub('TNAM', new Uint8Array([m.type, 0]))).push(sub('DATA', f32s(m.x, m.y, 0, 0, 0, 0))).done(), true));
    if (c.x === 1 && c.y === 1) refs.push(rec('REFR', 0x700, new Writer().push(sub('NAME', new Writer().u32(0x20).done())).push(sub('DATA', f32s(4096 + 10, 4096 + 20, 0, 0, 0, 0))).push(sub('XTEL', new Writer().u32(0x701).done())).done()));
    cellRecs.push(cell, grup(id, 6, [grup(id, 9, refs)]));
  }
  const wgrp = grup(te.encode('WRLD'), 0, [wrld, grup(W, 1, [grup(0, 4, [grup(0, 5, cellRecs)])])]);
  // интерьеры: 0x500 (дверь в 0x501), 0x501 (дверь наружу, парная двери 0x700)
  const icell = (id: number, name: string, doors: [number, number][]) => [
    rec('CELL', id, new Writer().push(sub('FULL', z(name))).done()),
    grup(id, 6, [grup(id, 8, doors.map(([rid, dest]) => rec('REFR', rid, new Writer().push(sub('NAME', new Writer().u32(0x20).done())).push(sub('DATA', f32s(1, 2, 3, 0, 0, 0))).push(sub('XTEL', new Writer().u32(dest).done())).done())))]),
  ];
  const cgrp = grup(te.encode('CELL'), 0, [grup(0, 2, [grup(0, 3, [...icell(0x500, 'Pest Control', [[0x600, 0x602]]), ...icell(0x501, 'Common Areas', [[0x602, 0x600], [0x701, 0x700]])])])]);
  const th = new Writer().push(sub('HEDR', f32s(1.34)));
  for (const m of spec.masters ?? []) th.push(sub('MAST', z(m))).push(sub('DATA', new Uint8Array(8)));
  const out = new Writer().push(rec('TES4', 0, th.done())).push(grup(te.encode('GMST'), 0, []));
  for (const [type, list] of Object.entries(spec.records ?? {})) {
    out.push(grup(te.encode(type), 0, list.map(([id, subs], k) => {
      const w = new Writer(); subs.forEach(([t, d]) => w.push(sub(t, d)));
      return rec(type, id, w.done(), k % 2 === 1); // каждая вторая запись — сжатая
    })));
  }
  return out.push(cgrp).push(wgrp).done();
}
