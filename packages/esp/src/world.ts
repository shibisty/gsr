// Мир (worldspace) из плагина Bethesda: рельеф по LAND/VHGT, маркеры карты (REFR с XMRK) и выходы из интерьеров
// (двери XTEL → наружная дверь в этом мире). Читается по кускам: только верхние группы WRLD и CELL, остальной
// плагин (сотни мегабайт) в память не попадает. Нужен для карты: всё строится у пользователя из его копии игры.
import { zlibInflate } from '@gsrjs/codecs';
import type { BlobFile } from '@gsrjs/core';

export interface WorldMarker { id: number; name: string; /** TNAM: тип значка (у FNV 1 — город … 14 — убежище). */ type: number | null; x: number; y: number; /** Маркер из дочернего мира (Стрип, Фрисайд): его название; точка — у входа в этот мир. */ area?: string }

export interface WorldData {
  id: number;
  edid: string;
  title: string;
  /** Область игровой карты в ячейках (MNAM): левая и правая колонки, верхний и нижний ряд. */
  cells: { x0: number; x1: number; y0: number; y1: number };
  /** Высоты: cols×rows точек, `perCell` точек на ячейку, строки сверху вниз; значение — высота в игровых единицах. NaN нет: дыры = min. */
  relief: { cols: number; rows: number; perCell: number; heights: Float32Array; min: number; max: number };
  markers: WorldMarker[];
  /** Интерьерная ячейка или другой мир (по цепочке дверей) → точка выхода в этом мире. */
  exits: Map<number, { x: number; y: number }>;
  /** Точки запрошенных объектов (WorldOptions.refs) в этом мире; объекты в помещениях и других мирах — у выхода. */
  refs: Map<number, { x: number; y: number }>;
  /** Все найденные refs с тем, где они стоят (мир или ячейка) — чтобы разрешить их по выходам другого плагина. */
  refNodes: Map<number, { node: number; x: number; y: number }>;
  /** Названия интерьерных ячеек, у которых нашёлся выход. */
  cellNames: Map<number, string>;
}

export interface WorldOptions {
  /** FormID мира (WastelandNV — 0x000DA726). */
  world: number;
  /** Область в ячейках, если у мира нет MNAM (города, дочерние миры): x0, x1, y0, y1. */
  cells?: { x0: number; x1: number; y0: number; y1: number };
  /** Точек рельефа на ячейку (по умолчанию 16; в ячейке 33×33 вершины). */
  perCell?: number;
  /** FormID базового объекта маркера карты (MapMarker — 0x10). */
  markerBase?: number;
  /** FormID объектов (REFR/ACHR/ACRE), чьи точки нужны (цели заданий). */
  refs?: ReadonlySet<number>;
  /** Только точки refs (плагин-дополнение без своего мира и рельефа): записи мира может не быть, рельеф не строится. */
  refsOnly?: boolean;
  hdr?: number;
  onProgress?: (msg: string, frac: number) => void;
}

const t4 = (b: Uint8Array, o: number) => String.fromCharCode(b[o]!, b[o + 1]!, b[o + 2]!, b[o + 3]!);

/** Подзаписи записи (с учётом XXXX для длинных). */
export function* subrecords(b: Uint8Array): Generator<[string, Uint8Array]> {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let p = 0, big = 0;
  while (p + 6 <= b.length) {
    const type = t4(b, p), size = dv.getUint16(p + 4, true);
    if (type === 'XXXX') { big = dv.getUint32(p + 6, true); p += 6 + size; continue; }
    const len = big || size;
    big = 0;
    yield [type, b.subarray(p + 6, p + 6 + len)];
    p += 6 + len;
  }
}

/** Данные записи; сжатые (флаг 0x40000) распаковываются без проверки adler32 (в файлах Bethesda она бывает неверной). */
export function recordData(u8: Uint8Array, p: number, hdr = 24): Uint8Array {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const size = dv.getUint32(p + 4, true), flags = dv.getUint32(p + 8, true);
  const d = u8.subarray(p + hdr, p + hdr + size);
  return flags & 0x40000 ? zlibInflate(d.subarray(4), new DataView(d.buffer, d.byteOffset).getUint32(0, true)) : d;
}

export interface WalkContext { world: number | null; cell: number | null }
/**
 * Обойти записи внутри [start, end). onRecord получает тип, FormID и позицию записи; контекст — текущий мир (группа
 * типа 1) и ячейка (группы 6, 8, 9, 10). skip(type, gtype) — пропустить группу целиком.
 */
export function walkRecords(u8: Uint8Array, start: number, end: number, onRecord: (type: string, id: number, p: number, ctx: WalkContext) => void,
  hdr = 24, ctx: WalkContext = { world: null, cell: null }): void {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let p = start;
  while (p + hdr <= end) {
    const type = t4(u8, p), size = dv.getUint32(p + 4, true);
    if (type === 'GRUP') {
      const label = dv.getUint32(p + 8, true), gt = dv.getInt32(p + 12, true);
      const next: WalkContext = { ...ctx };
      if (gt === 1) next.world = label;
      if (gt === 6 || gt === 8 || gt === 9 || gt === 10) next.cell = label;
      if (size < hdr) throw new Error(`повреждённая группа на ${p}`);
      walkRecords(u8, p + hdr, p + size, onRecord, hdr, next);
      p += size;
    } else {
      onRecord(type, dv.getUint32(p + 12, true), p, ctx);
      p += hdr + size;
    }
  }
}

/** Верхние группы плагина: метка (тип записей) → смещение и размер. Читает только заголовки. */
export async function topGroups(file: BlobFile, hdr = 24): Promise<Map<string, { offset: number; size: number }>> {
  const head = new Uint8Array(await file.slice(0, hdr).arrayBuffer());
  if (t4(head, 0) !== 'TES4') throw new Error(`${file.name}: это не плагин Bethesda`);
  let p = hdr + new DataView(head.buffer).getUint32(4, true);
  const out = new Map<string, { offset: number; size: number }>();
  while (p + hdr <= file.size) {
    const h = new Uint8Array(await file.slice(p, p + hdr).arrayBuffer());
    if (t4(h, 0) !== 'GRUP') throw new Error(`${file.name}: ожидалась группа на ${p}`);
    const size = new DataView(h.buffer).getUint32(4, true);
    out.set(t4(h, 8), { offset: p, size });
    p += size;
  }
  return out;
}

/** node — где стоит дверь: FormID мира или интерьерной ячейки. */
interface Door { node: number; x: number; y: number; dest: number }

/** Прочитать мир из файла плагина. */
export async function readWorldFromFile(file: BlobFile, opts: WorldOptions): Promise<WorldData> {
  const hdr = opts.hdr ?? 24, progress = opts.onProgress ?? (() => {});
  progress(file.name, 0);
  const groups = await topGroups(file, hdr);
  const wrld = groups.get('WRLD'), cell = groups.get('CELL');
  if (!wrld) throw new Error(`${file.name}: нет миров (группы WRLD)`);
  progress('WRLD', 0.1);
  const wbuf = new Uint8Array(await file.slice(wrld.offset, wrld.offset + wrld.size).arrayBuffer());
  progress('CELL', 0.5);
  const cbuf = cell ? new Uint8Array(await file.slice(cell.offset, cell.offset + cell.size).arrayBuffer()) : new Uint8Array(0);
  return readWorld([wbuf, cbuf], opts);
}

/** Прочитать мир из буферов с верхними группами WRLD и CELL (или из целого плагина — тогда передайте его с TES4). */
export function readWorld(buffers: readonly Uint8Array[], opts: WorldOptions): WorldData {
  const hdr = opts.hdr ?? 24, S = opts.perCell ?? 16, W = opts.world, markerBase = opts.markerBase ?? 0x10;
  const progress = opts.onProgress ?? (() => {});
  type Info = Omit<WorldData, 'relief' | 'markers' | 'exits' | 'cellNames' | 'refs' | 'refNodes'>;
  const wantRefs = opts.refs ?? new Set<number>(), refAt = new Map<number, { node: number; x: number; y: number }>();
  const found: { info: Info | null } = { info: null };
  const lands: { cx: number; cy: number; g: Float32Array }[] = [];
  const markers: WorldMarker[] = [];
  const kids = new Map<number, string>(), kidMarkers: { id: number; name: string; type: number | null; world: number }[] = [];
  const doors = new Map<number, Door>();
  const cellNames = new Map<number, string>();
  const cellXY = new Map<number, [number, number]>();
  const dec = new TextDecoder('windows-1252');
  const zs = (b: Uint8Array) => { let e = 0; while (e < b.length && b[e]) e++; return dec.decode(b.subarray(0, e)); };
  const f32 = (b: Uint8Array, o: number) => new DataView(b.buffer, b.byteOffset, b.byteLength).getFloat32(o, true);
  const i32 = (b: Uint8Array, o: number) => new DataView(b.buffer, b.byteOffset, b.byteLength).getInt32(o, true);
  const u32 = (b: Uint8Array, o: number) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(o, true);

  for (const u8 of buffers) {
    if (!u8.length) continue;
    const start = t4(u8, 0) === 'TES4' ? hdr + new DataView(u8.buffer, u8.byteOffset).getUint32(4, true) : 0;
    walkRecords(u8, start, u8.length, (type, id, p, ctx) => {
      if (type === 'WRLD' && id !== W) {
        // дочерний мир (WNAM = этот мир): его маркеры показываются на карте родителя, у входа в него
        let parent = 0, title = '';
        for (const [t, b] of subrecords(recordData(u8, p, hdr))) { if (t === 'WNAM') parent = u32(b, 0); else if (t === 'FULL') title = zs(b); }
        if (parent === W) kids.set(id, title);
        return;
      }
      if (type === 'WRLD' && id === W) {
        const d = recordData(u8, p, hdr);
        let edid = '', title = '', mnam: number[] | null = null;
        for (const [t, b] of subrecords(d)) {
          if (t === 'EDID') edid = zs(b);
          else if (t === 'FULL') title = zs(b);
          else if (t === 'MNAM' && b.length >= 16) {
            const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
            mnam = [dv.getInt16(8, true), dv.getInt16(10, true), dv.getInt16(12, true), dv.getInt16(14, true)];
          }
        }
        // MNAM: NW-ячейка (x, y), SE-ячейка (x, y)
        const [x0, y1, x1, y0] = mnam ?? [-32, 32, 32, -32];
        found.info = { id: W, edid, title, cells: opts.cells ?? { x0, x1, y0, y1 } };
        return;
      }
      if (type === 'CELL') {
        if (ctx.world !== W && ctx.world !== null) return;
        const d = recordData(u8, p, hdr);
        for (const [t, b] of subrecords(d)) {
          if (t === 'XCLC' && ctx.world === W) cellXY.set(id, [i32(b, 0), i32(b, 4)]);
          else if (t === 'FULL' && ctx.world === null) cellNames.set(id, zs(b));
        }
        return;
      }
      if (type === 'LAND' && ctx.world === W && ctx.cell !== null && !opts.refsOnly) {
        const xy = cellXY.get(ctx.cell);
        if (!xy) return;
        for (const [t, b] of subrecords(recordData(u8, p, hdr))) {
          if (t !== 'VHGT') continue;
          // смещение + 33×33 разности int8; первая точка строки — от начала предыдущей строки; единица — 8
          const g = new Float32Array(33 * 33);
          let off = f32(b, 0) * 8;
          for (let y = 0; y < 33; y++) {
            let row = 0;
            for (let x = 0; x < 33; x++) {
              const v = ((b[4 + y * 33 + x]! << 24) >> 24) * 8;
              if (x === 0) { off += v; row = off; } else row += v;
              g[y * 33 + x] = row;
            }
          }
          lands.push({ cx: xy[0], cy: xy[1], g });
        }
        return;
      }
      if (type === 'REFR' || ((type === 'ACHR' || type === 'ACRE') && wantRefs.has(id))) {
        const inWorld = ctx.world === W, node = ctx.world ?? ctx.cell;
        if (node === null) return;
        const d = recordData(u8, p, hdr);
        let base = 0, name = '', tnam: number | null = null, marker = false, x = 0, y = 0, dest = 0;
        for (const [t, b] of subrecords(d)) {
          if (t === 'NAME') base = u32(b, 0);
          else if (t === 'XMRK') marker = true;
          else if (t === 'FULL') name = zs(b);
          else if (t === 'TNAM') tnam = b[0] ?? null;
          else if (t === 'DATA' && b.length >= 8) { x = f32(b, 0); y = f32(b, 4); }
          else if (t === 'XTEL') dest = u32(b, 0);
        }
        if (inWorld && base === markerBase && (marker || name)) markers.push({ id, name, type: tnam, x, y });
        else if (ctx.world !== null && kids.has(ctx.world) && base === markerBase && marker && name) kidMarkers.push({ id, name, type: tnam, world: ctx.world });
        if (dest && type === 'REFR') doors.set(id, { node, x, y, dest });
        if (wantRefs.has(id)) refAt.set(id, { node, x, y });
      }
    }, hdr);
  }
  if (!found.info && opts.refsOnly) found.info = { id: W, edid: '', title: '', cells: { x0: 0, x1: -1, y0: 0, y1: -1 } };
  if (!found.info) throw new Error(`Мир ${W.toString(16)} не найден`);
  const w = found.info;
  progress('relief', 0.8);

  // ---------- рельеф ----------
  const { x0, x1, y0, y1 } = w.cells;
  const cols = Math.max(0, x1 - x0 + 1) * S, rows = Math.max(0, y1 - y0 + 1) * S, heights = new Float32Array(cols * rows).fill(NaN);
  let min = Infinity, max = -Infinity;
  for (const { cx, cy, g } of lands) {
    if (cx < x0 || cx > x1 || cy < y0 || cy > y1) continue;
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const gx = Math.round((px * 32) / (S - 1)), gy = Math.round((py * 32) / (S - 1));
      const v = g[gy * 33 + gx]!;
      heights[((y1 - cy) * S + (S - 1 - py)) * cols + (cx - x0) * S + px] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  if (!Number.isFinite(min)) { min = 0; max = 0; }
  for (let i = 0; i < heights.length; i++) if (Number.isNaN(heights[i]!)) heights[i] = min;

  // ---------- выходы: дверь помещения (или другого мира) → её парная дверь; если та в этом мире — точка; иначе дальше ----------
  const exits = new Map<number, { x: number; y: number }>();
  const byNode = new Map<number, Door[]>();
  for (const d of doors.values()) if (d.node !== W) { const a = byNode.get(d.node) ?? []; a.push(d); byNode.set(d.node, a); }
  const resolve = (start: number): { x: number; y: number } | null => {
    const seen = new Set<number>([start]);
    let frontier = [start];
    for (let depth = 0; depth < 8 && frontier.length; depth++) {
      const next: number[] = [];
      for (const c of frontier) for (const d of byNode.get(c) ?? []) {
        const t = doors.get(d.dest);
        if (!t) continue;
        if (t.node === W) return { x: t.x, y: t.y };
        if (!seen.has(t.node)) { seen.add(t.node); next.push(t.node); }
      }
      frontier = next;
    }
    return null;
  };
  for (const c of byNode.keys()) { const e = resolve(c); if (e) exits.set(c, e); }
  for (const id of [...cellNames.keys()]) if (!exits.has(id)) cellNames.delete(id);
  const w0title = found.info?.title ?? '';
  // маркеры дочерних миров — у входа в мир, разнесённые по небольшой окружности, чтобы не слипались
  const perWorld = new Map<number, number>();
  for (const m of kidMarkers) {
    const e = exits.get(m.world);
    if (!e) continue;
    const k = perWorld.get(m.world) ?? 0;
    perWorld.set(m.world, k + 1);
    const a = k * 2.4, r = k ? 900 + k * 120 : 600;
    markers.push({ id: m.id, name: m.name, type: m.type, x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r, area: kids.get(m.world) && kids.get(m.world) !== w0title ? kids.get(m.world) : undefined });
  }
  const refs = new Map<number, { x: number; y: number }>();
  for (const [id, r] of refAt) { const pt = r.node === W ? { x: r.x, y: r.y } : exits.get(r.node); if (pt) refs.set(id, pt); }
  progress('done', 1);
  return { ...w, relief: { cols, rows, perCell: S, heights, min, max }, markers, exits, cellNames, refs, refNodes: refAt };
}

/** Мировые координаты → точка рельефа (столбец, строка). */
export function worldToRelief(w: Pick<WorldData, 'cells' | 'relief'>, x: number, y: number): [number, number] {
  const S = w.relief.perCell;
  return [(x / 4096 - w.cells.x0) * S, (w.cells.y1 + 1 - y / 4096) * S];
}
