// Планы мест New Vegas: интерьеры (Убежище 21, казино, бункеры), города и миры DLC (Стрип, Фрисайд, Зайон, Биг-Эм-Ти,
// Разлом) — следы объектов по OBND, двери-переходы, у миров — рельеф и маркеры. И крупные постройки на основной карте.
// Собирается в tools/fnv-pack из файлов игры и кладётся в набор данных (packages/falloutnv/data).
import type { BlobFile, MapLocation, MapMarker, MapPlan, WorldMap } from '@gsrjs/core';
import { decodeHeights, encodeHeights, readPlansFromFiles, readWorldFromFile, type PlansData } from '@gsrjs/esp';
import { MOJAVE } from './map';

const MOJAVE_KEY = `falloutnv.esm:${MOJAVE}`;
/** Мелочь (меньше 24×24) на плане не видна, огромное (больше 16384) — небо, задники. */
const MIN_AREA = 24 * 24, MAX_SIDE = 16384;
/** На основной карте — только крупные постройки. */
const MAIN_MIN_AREA = 200 * 200;
/** Места с меньшим числом объектов — служебные (тестовые ячейки, пустые миры). */
const MIN_ITEMS = 25;

export interface PlansPackJson {
  bases: number;
  main: { n: number; step: number; origin: [number, number] };
  locations: {
    key: string; kind: 'interior' | 'world'; title: string; edid: string; bounds: [number, number, number, number]; z: [number, number];
    n: number; step: number; doors: [number, number, number, string | null, number, number][];
    exit?: [number, number]; parent?: string;
    world?: { cells: WorldMap['cells']; relief: { cols: number; rows: number; perCell: number; min: number; max: number; q: number }; markers: MapMarker[] };
  }[];
}

const GROUP_OF: Record<number, string> = { 1: 'settle', 2: 'settle', 3: 'settle', 4: 'nature', 5: 'nature', 6: 'works', 8: 'works', 9: 'works', 10: 'ruins', 11: 'ruins', 12: 'ruins', 13: 'ruins', 14: 'vault', 7: 'other' };

/** Записать следы: x, y (u16 от начала области с шагом step), z (i16 / 4), поворот (u8), масштаб (u8 × 32), база (u16). */
function encodeItems(items: { x: number; y: number; z: number; rz: number; scale: number; b: number }[], ox: number, oy: number, step: number): Uint8Array {
  const out = new Uint8Array(items.length * 10), dv = new DataView(out.buffer);
  items.forEach((it, i) => {
    const o = i * 10;
    dv.setUint16(o, Math.max(0, Math.min(65535, Math.round((it.x - ox) / step))), true);
    dv.setUint16(o + 2, Math.max(0, Math.min(65535, Math.round((it.y - oy) / step))), true);
    dv.setInt16(o + 4, Math.max(-32768, Math.min(32767, Math.round(it.z / 4))), true);
    out[o + 6] = Math.round((((it.rz % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * 256) & 255;
    out[o + 7] = Math.max(1, Math.min(255, Math.round(it.scale * 32)));
    dv.setUint16(o + 8, it.b, true);
  });
  return out;
}
function decodeItems(b: Uint8Array, n: number, ox: number, oy: number, step: number): Float32Array {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const o = i * 10;
    out[i * 6] = ox + dv.getUint16(o, true) * step;
    out[i * 6 + 1] = oy + dv.getUint16(o + 2, true) * step;
    out[i * 6 + 2] = dv.getInt16(o + 4, true) * 4;
    out[i * 6 + 3] = (b[o + 6]! / 256) * 2 * Math.PI;
    out[i * 6 + 4] = b[o + 7]! / 32;
    out[i * 6 + 5] = dv.getUint16(o + 8, true);
  }
  return out;
}

/** Собрать планы: blobs — [базы, следы основной карты, следы мест…, рельефы миров…]. */
export async function buildPlans(files: readonly BlobFile[], plugins: readonly string[], map: WorldMap, log: (m: string) => void = () => {}): Promise<{ json: PlansPackJson; blobs: Uint8Array[] }> {
  const list = plugins.map((n) => files.find((f) => f.name.toLowerCase() === n.toLowerCase())).filter((f): f is BlobFile => !!f);
  log('plans: objects');
  const P: PlansData = await readPlansFromFiles(list);
  // базы
  const baseIdx = new Map<string, number>(), baseRows: number[] = [];
  const baseOf = (k: string) => {
    let i = baseIdx.get(k);
    if (i !== undefined) return i;
    const b = P.bases.get(k)!;
    i = baseRows.length / 5; baseIdx.set(k, i);
    baseRows.push(b.kind, b.minX, b.minY, b.maxX, b.maxY);
    return i;
  };
  // на картах миров — только постройки: скалы, растения, земля и невидимые объёмы (активаторы-триггеры) — это рельеф, не план
  const NATURE = /rock|cliff|landscape|mountain|boulder|terrain|tree|plant|shrub|bush|grass|sand|dirt|debris|rubble|lod|mesa|canyon|ridge|butte/;
  const keep = (base: string, scale: number, minArea: number, world = false) => {
    const b = P.bases.get(base);
    if (!b) return false;
    if (world && (b.kind === 4 || NATURE.test(b.model))) return false;
    const w = (b.maxX - b.minX) * scale, h = (b.maxY - b.minY) * scale;
    return w * h >= minArea && w <= MAX_SIDE && h <= MAX_SIDE;
  };
  // выход на основную карту: по цепочке дверей от места до Мохаве
  const exitOf = (start: string): { x: number; y: number } | null => {
    const seen = new Set([start]);
    let frontier = [start];
    for (let depth = 0; depth < 8 && frontier.length; depth++) {
      const next: string[] = [];
      for (const k of frontier) for (const d of P.nodes.get(k)?.doors ?? []) {
        const t = P.doorAt.get(d.dest);
        if (!t) continue;
        if (t.node === MOJAVE_KEY) return { x: t.x, y: t.y };
        if (!seen.has(t.node)) { seen.add(t.node); next.push(t.node); }
      }
      frontier = next;
    }
    return null;
  };
  const blobs: Uint8Array[] = [];
  // основная карта: крупные постройки
  const mojave = P.nodes.get(MOJAVE_KEY);
  const mainItems = (mojave?.items ?? []).filter((it) => keep(it.base, it.scale, MAIN_MIN_AREA, true)).map((it) => ({ ...it, b: baseOf(it.base) }));
  const mx0 = map.cells.x0 * 4096, my0 = map.cells.y0 * 4096, mstep = Math.ceil(((map.cells.x1 - map.cells.x0 + 1) * 4096) / 65535);
  const placeholder = blobs.length; blobs.push(new Uint8Array(0)); // базы — в конце, когда известны все
  blobs.push(encodeItems(mainItems, mx0, my0, mstep));
  const json: PlansPackJson = { bases: 0, main: { n: mainItems.length, step: mstep, origin: [mx0, my0] }, locations: [] };
  const reliefJobs: { loc: PlansPackJson['locations'][number]; key: string }[] = [];
  for (const n of P.nodes.values()) {
    if (n.key === MOJAVE_KEY) continue;
    const items = n.items.filter((it) => keep(it.base, it.scale, n.kind === 'world' ? 96 * 96 : MIN_AREA, n.kind === 'world')).map((it) => ({ ...it, b: baseOf(it.base) }));
    if (items.length < MIN_ITEMS) continue;
    // тестовые и служебные места
    if (/test|holding|mini$|^cg0|dummy/i.test(n.edid) || !(n.title || n.edid)) continue;
    // область: по объектам (у мира — с запасом), квадратная
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const it of items) { x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x); y0 = Math.min(y0, it.y); y1 = Math.max(y1, it.y); z0 = Math.min(z0, it.z); z1 = Math.max(z1, it.z); }
    const pad = n.kind === 'world' ? 2048 : 512, side = Math.max(x1 - x0, y1 - y0) + pad * 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const bounds: [number, number, number, number] = [Math.floor(cx - side / 2), Math.floor(cy - side / 2), Math.ceil(cx + side / 2), Math.ceil(cy + side / 2)];
    const step = Math.max(1, Math.ceil((bounds[2] - bounds[0]) / 65535));
    const doors = n.doors.filter((d) => P.bases.has(d.base)).map((d): [number, number, number, string | null, number, number] => {
      const t = P.doorAt.get(d.dest);
      return [Math.round(d.x), Math.round(d.y), Math.round(d.z), t ? (t.node === MOJAVE_KEY ? null : t.node) : null, Math.round(t?.x ?? 0), Math.round(t?.y ?? 0)];
    });
    const exit = exitOf(n.key);
    const loc: PlansPackJson['locations'][number] = {
      key: n.key, kind: n.kind, title: n.title || n.edid, edid: n.edid, bounds, z: [Math.round(z0), Math.round(z1)], n: items.length, step, doors,
      ...(exit ? { exit: [Math.round(exit.x), Math.round(exit.y)] as [number, number] } : {}), ...(n.parent ? { parent: n.parent } : {}),
    };
    json.locations.push(loc);
    blobs.push(encodeItems(items, bounds[0], bounds[1], step));
    if (n.kind === 'world') reliefJobs.push({ loc, key: n.key });
  }
  // рельеф и маркеры миров
  for (const { loc, key } of reliefJobs) {
    const [plugin, local] = key.split(':') as [string, string];
    const file = list.find((f) => f.name.toLowerCase() === plugin);
    if (!file) continue;
    const idx = plugins.findIndex((p) => p.toLowerCase() === plugin);
    // id мира в его файле: свой плагин — индекс после мастеров (у DLC мастер один — FalloutNV.esm)
    const raw = ((idx === 0 ? 0 : 1) << 24 | Number(local)) >>> 0;
    const cells = { x0: Math.floor(loc.bounds[0] / 4096), x1: Math.floor(loc.bounds[2] / 4096), y0: Math.floor(loc.bounds[1] / 4096), y1: Math.floor(loc.bounds[3] / 4096) };
    log(`plans: ${loc.title}`);
    const w = await readWorldFromFile(file, { world: raw, perCell: 16, cells }).catch(() => null);
    if (!w) continue;
    loc.world = {
      cells, relief: { cols: w.relief.cols, rows: w.relief.rows, perCell: 16, min: w.relief.min, max: w.relief.max, q: 8 },
      markers: w.markers.filter((m) => m.name).map((m) => ({ id: m.id, name: m.name, group: GROUP_OF[m.type ?? -1] ?? 'other', x: m.x, y: m.y })),
    };
    blobs.push(encodeHeights(w.relief.heights, w.relief.cols, w.relief.rows, 8));
  }
  json.bases = baseRows.length / 5;
  blobs[placeholder] = new Uint8Array(new Int16Array(baseRows).buffer);
  log(`plans: ${json.locations.length} мест, ${json.bases} баз, на основной карте ${mainItems.length}`);
  return { json, blobs };
}

/** Разобрать планы из набора: blobs начиная с first (как в buildPlans). */
export function decodePlans(j: PlansPackJson, blobs: readonly Uint8Array[], first: number): { bases: Int16Array; main: MapPlan; locations: MapLocation[] } {
  const bb = blobs[first]!, bases = new Int16Array(bb.buffer.slice(bb.byteOffset, bb.byteOffset + j.bases * 10));
  const main: MapPlan = { items: decodeItems(blobs[first + 1]!, j.main.n, j.main.origin[0], j.main.origin[1], j.main.step), doors: [] };
  let k = first + 2;
  const locations: MapLocation[] = j.locations.map((l) => {
    const items = decodeItems(blobs[k++]!, l.n, l.bounds[0], l.bounds[1], l.step);
    return {
      key: l.key, kind: l.kind, title: l.title, edid: l.edid, bounds: l.bounds, z: l.z,
      plan: { items, doors: l.doors.map(([x, y, z, to, tx, ty]) => ({ x, y, z, to, tx, ty })) },
      ...(l.exit ? { exit: { x: l.exit[0], y: l.exit[1] } } : {}), ...(l.parent ? { parent: l.parent } : {}),
    };
  });
  // рельефы — в порядке мест-миров с world
  j.locations.forEach((l, i) => {
    if (!l.world) return;
    const r = l.world.relief;
    Object.assign(locations[i]!, { cells: l.world.cells, markers: l.world.markers, relief: { cols: r.cols, rows: r.rows, perCell: r.perCell, min: r.min, max: r.max, heights: decodeHeights(blobs[k++]!, r.cols, r.rows, r.q) } });
  });
  return { bases, main, locations };
}
