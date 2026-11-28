// Встроенный набор данных New Vegas: карта Мохаве (рельеф 16 точек на ячейку, маркеры, выходы из интерьеров),
// каталог предметов, перков, заданий (с целями), репутаций и испытаний, названия объектов. Собирается один раз из файлов игры (tools/fnv-pack) и
// поставляется вместе с модулем, чтобы карта и названия работали без папки игры.
// В наборе только служебные данные: названия, числа, короткие описания перков; ни картинок, ни звуков, ни моделей.
import type { BlobFile, CatalogEntry, GameCatalog, GameDataPack, GameDataPackContent, NameTable, WorldMap } from '@gsrjs/core';
import { decodeHeights, decodePack, encodeHeights, encodePack, loadNames, NameDB, readQuestFlow, WANT_FO } from '@gsrjs/esp';
import { fnvCatalog } from './catalog';
import { MAP_GROUPS, mojaveMap, MOJAVE } from './map';
import { buildPlans, decodePlans, type PlansPackJson } from './plans';

export const FNV_PACK_VERSION = 'fnv-pack-7';
/** Плагины официального издания в порядке загрузки. */
export const FNV_PLUGINS = ['FalloutNV.esm', 'DeadMoney.esm', 'HonestHearts.esm', 'OldWorldBlues.esm', 'LonesomeRoad.esm', 'GunRunnersArsenal.esm', 'ClassicPack.esm', 'MercenaryPack.esm', 'TribalPack.esm', 'CaravanPack.esm'];
const PER_CELL = 16, Q = 8;

interface PackJson {
  version: string;
  sources: { file: string; size: number }[];
  map: { world: number; title: string; cells: WorldMap['cells']; relief: { cols: number; rows: number; perCell: number; min: number; max: number; q: number }; markers: WorldMap['markers']; exits: [number, number, number][]; points: [string, number, number][] };
  catalog: [string, [number, CatalogEntry][]][];
  /** [ключ, тип, EDID, название] */
  names: [string, string, string, string][];
  /** Переходы стадий: [задание, откуда, задание-цель, куда, способ, вид] */
  flow?: [string, number | null, string, number | null, string, string][];
  /** Планы мест и постройки на карте (blobs после рельефа). */
  plans?: PlansPackJson;
}

/** Собрать набор из папки Data (для tools/fnv-pack). deflate — zlib-сжатие (в Node — zlib.deflateSync). */
export async function buildFnvPack(files: readonly BlobFile[], deflate: (b: Uint8Array) => Uint8Array, log: (m: string) => void = () => {}): Promise<Uint8Array> {
  log('map');
  const map = await mojaveMap.load(files);
  const step = map.relief.perCell / PER_CELL, C = map.relief.cols;
  const cols = Math.floor((map.relief.cols - 1) / step) + 1, rows = Math.floor((map.relief.rows - 1) / step) + 1;
  const h = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) h[y * cols + x] = map.relief.heights[y * step * C + x * step]!;
  const plans = await buildPlans(files, FNV_PLUGINS, map, log);
  log('catalog');
  const cat = await fnvCatalog.load(files);
  log('quest flow');
  const flow = await readQuestFlow(FNV_PLUGINS.map((n) => files.find((f) => f.name.toLowerCase() === n.toLowerCase())).filter((f): f is BlobFile => !!f));
  log('names');
  const db = new NameDB(FNV_PLUGINS);
  const nr = await loadNames(db, files, 'english', log, { hdr: 24, want: WANT_FO, noBsa: true });
  if (nr.missing.length) throw new Error('нет плагинов: ' + nr.missing.join(', '));
  // безымянные внешние ячейки (их десятки тысяч) не нужны
  const names = [...db.map].filter(([, e]) => e.full || e.type !== 'CELL').map(([k, e]) => [k, e.type, e.edid ?? '', e.full ?? ''] as [string, string, string, string]);
  const json: PackJson = {
    version: FNV_PACK_VERSION,
    sources: FNV_PLUGINS.map((n) => ({ file: n, size: files.find((f) => f.name.toLowerCase() === n.toLowerCase())?.size ?? 0 })),
    map: {
      world: map.world, title: map.title, cells: map.cells,
      relief: { cols, rows, perCell: PER_CELL, min: map.relief.min, max: map.relief.max, q: Q },
      markers: map.markers, exits: [...map.exits].map(([c, p]) => [c, Math.round(p.x), Math.round(p.y)]),
      points: [...(map.points ?? [])].map(([k, p]) => [k, Math.round(p.x), Math.round(p.y)]),
    },
    catalog: [...cat.byPlugin].map(([p, m]) => [p, [...m]]),
    names,
    flow: flow.map((x) => [x.quest, x.from, x.target, x.to, x.via, x.kind ?? '']),
    plans: plans.json,
  };
  return encodePack(json, [encodeHeights(h, cols, rows, Q), ...plans.blobs], deflate);
}

export function decodeFnvPack(bytes: Uint8Array): GameDataPackContent {
  const { json: j, blobs } = decodePack<PackJson>(bytes);
  if (j.version !== FNV_PACK_VERSION) throw new Error(`набор данных ${j.version}, ожидался ${FNV_PACK_VERSION}`);
  const r = j.map.relief;
  const map: WorldMap = {
    game: 'falloutnv', world: j.map.world ?? MOJAVE, title: j.map.title, cells: j.map.cells,
    relief: { cols: r.cols, rows: r.rows, perCell: r.perCell, min: r.min, max: r.max, heights: decodeHeights(blobs[0]!, r.cols, r.rows, r.q) },
    markers: j.map.markers, groups: MAP_GROUPS,
    exits: new Map(j.map.exits.map(([c, x, y]) => [c, { x, y }])),
    points: new Map(j.map.points.map(([k, x, y]) => [k, { x, y }])),
    source: { file: 'builtin', size: 0, lastModified: 0 },
  };
  if (j.plans) {
    const pl = decodePlans(j.plans, blobs, 1);
    map.plan = pl.main; map.planBases = pl.bases; map.locations = pl.locations;
  }
  const catalog: GameCatalog = { game: 'falloutnv', byPlugin: new Map(j.catalog.map(([p, l]) => [p, new Map(l)])), sources: j.sources };
  const names: NameTable = new Map(j.names.map(([k, type, edid, full]) => [k, { type, ...(edid ? { edid } : {}), ...(full ? { full } : {}) }]));
  const questFlow = (j.flow ?? []).map(([quest, from, target, to, via, kind]) => ({ quest, from, target, to, via: via as 'stage' | 'dialog' | 'script', ...(kind ? { kind: kind as 'start' | 'complete' } : {}) }));
  return { map, catalog, names, questFlow, sources: j.sources };
}

export const fnvPack: GameDataPack = {
  version: FNV_PACK_VERSION,
  async load(bytes) {
    if (!bytes) {
      const res = await fetch(new URL('../data/falloutnv.gsvpack', import.meta.url));
      if (!res.ok) throw new Error(`набор данных: HTTP ${res.status}`);
      bytes = new Uint8Array(await res.arrayBuffer());
    }
    return decodeFnvPack(bytes);
  },
};
