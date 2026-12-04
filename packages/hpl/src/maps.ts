// Планы уровней игр HPL (Penumbra, Amnesia): набор <игра>-maps.gsvpack (версия hpl-maps-1), собирается
// tools/hpl-pack/maps.py из растров gmv/tools/hpl-plan.ts. Слои — как у VTMB и Doom 3: «верхний пол не выше среза»
// (высоты 1…254, 0 — пусто, по строке разностями) и стены у среза.
// Координаты плана: X = x·scale, Y = −z·scale (север вверху), Z = y·scale; x, y, z — мировые координаты HPL (Y вверх).
import { decodePack } from '@gsrjs/codecs';

export interface HplMapLevel { z: number; floor: number; wall: number; area: number }
export interface HplMapInfo {
  /** Файл уровня в папке игры (maps/…/x.map, maps/x.dae). */
  file: string;
  cell: number;
  x0: number;
  y1: number;
  cols: number;
  rows: number;
  z0: number;
  z1: number;
  levels: HplMapLevel[];
}
export interface HplMaps { version: string; scale: number; maps: Record<string, HplMapInfo>; blobs: Uint8Array[] }

export const HPL_MAPS_VERSION = 'hpl-maps-1';

export function decodeHplMaps(bytes: Uint8Array): HplMaps {
  const { json, blobs } = decodePack<Omit<HplMaps, 'blobs'>>(bytes);
  if (json.version !== HPL_MAPS_VERSION) throw new Error(`карты HPL: версия ${json.version}, нужна ${HPL_MAPS_VERSION}`);
  return { ...json, blobs };
}

/** Загрузчик набора с кэшем (один на игру). */
export interface HplMapsSource { get(): Promise<HplMaps | null>; use(m: HplMaps | null): void }
export function hplMapsSource(url: URL): HplMapsSource {
  let loaded: Promise<HplMaps | null> | undefined;
  return {
    get: () => (loaded ??= (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        return decodeHplMaps(new Uint8Array(await res.arrayBuffer()));
      } catch { return null; }
    })()),
    use(m) { loaded = Promise.resolve(m); },
  };
}

/** Ключ карты по имени файла из сейва: «maps/main/ch01/02_entrance_hall.map», «level01_02_mine_entrance.dae» → имя без папки и расширения. */
export const hplMapKey = (file: string): string => file.toLowerCase().replace(/\\/g, '/').replace(/^.*\//, '').replace(/\.(map|dae)$/, '');

/** Точка мира HPL → план (zUp — мир с Z вверх, как у Quake). */
export const hplToPlan = (m: { scale: number }, p: readonly number[], zUp = false): [number, number, number] => (zUp ? [p[0]! * m.scale, p[1]! * m.scale, p[2]! * m.scale] : [p[0]! * m.scale, -p[2]! * m.scale, p[1]! * m.scale]);

/** Слой: высоты пола (0 — пусто, иначе 1…254) и стены (0/1) по клеткам, строка за строкой с севера. */
export function hplLayer(m: HplMaps, info: HplMapInfo, level: number): { floor: Uint8Array; wall: Uint8Array } | null {
  const L = info.levels[level];
  if (!L) return null;
  const d = m.blobs[L.floor], w = m.blobs[L.wall];
  if (!d || !w) return null;
  const n = info.cols * info.rows, floor = new Uint8Array(n), wall = new Uint8Array(n);
  for (let y = 0; y < info.rows; y++) for (let x = 0; x < info.cols; x++) { const k = y * info.cols + x; floor[k] = (d[k]! + (x ? floor[k - 1]! : 0)) & 255; }
  for (let k = 0; k < n; k++) wall[k] = (w[k >> 3]! >> (7 - (k & 7))) & 1;
  return { floor, wall };
}
export const hplLayerZ = (info: HplMapInfo, v: number): number => info.z0 + ((v - 1) / 253) * (info.z1 - info.z0);
/** Срез, к которому относится точка плана с высотой z. */
export function hplLevelOf(info: HplMapInfo, z: number): number {
  let best = 0;
  info.levels.forEach((l, i) => { if (l.z <= z + 40) best = i; });
  return best;
}

/** Объект уровня для карты: игрок, враг, предмет, записка, ключ, дверь, переход, прочее. */
export type HplObjectKind = 'player' | 'enemy' | 'item' | 'supply' | 'note' | 'key' | 'door' | 'exit' | 'other';
export interface HplMapObject {
  /** Ключ поля правки или пути в дереве (уникален в сейве). */
  id: string;
  kind: HplObjectKind;
  /** Имя объекта на уровне (msName). */
  name: string;
  /** Подпись для людей (название предмета, тип врага…). */
  label: string;
  /** Класс сохранения (cLuxProp_Item_SaveData…). */
  cls: string;
  /** Файл сущности (.ent). */
  file: string;
  /** Мировые координаты HPL (Y вверх). */
  pos: [number, number, number];
  /** Поворот вокруг вертикали, радианы (у игрока и врагов). */
  yaw?: number;
  active: boolean;
  locked?: boolean;
  health?: number;
  /** Переход: файл карты. */
  target?: string;
  /** Ключи полей правки, связанных с объектом (запереть, выключить, подобрать). */
  edits?: { key: string; label: string }[];
  /** Куда поставить игрока, чтобы перенести его к объекту (мировые координаты; см. HplMapExtra.teleport). */
  stand?: [number, number, number];
}
/** doc.extra.hplMap: что нужно вкладке «Карта». */
export interface HplMapExtra {
  game: string;
  /** Ключ карты (hplMapKey) текущего уровня. */
  map: string;
  /** Набор планов этой игры. */
  plans(): Promise<HplMaps | null>;
  objects: HplMapObject[];
  /** Объекты других посещённых карт (Penumbra хранит их все): ключ карты → объекты. */
  others?: Record<string, HplMapObject[]>;
  /** Посещённые карты: ключ → подпись. */
  visited: Record<string, string>;
  /** Мировые координаты с Z вверх (Quake): план = (x, y, z)·scale. По умолчанию — Y вверх, как в HPL. */
  zUp?: boolean;
  /** Поля правки положения игрока (x, y, z): кнопка «перенести игрока сюда» у объектов со stand. */
  teleport?: [string, string, string];
}

/** Перенос из матрицы 4×4 по строкам (m[3], m[7], m[11]). */
export const hplMtxPos = (m: number[]): [number, number, number] | null => (m.length === 16 ? [m[3]!, m[7]!, m[11]!] : null);
/** Поворот вокруг Y из матрицы по строкам (направление оси Z объекта). */
export const hplMtxYaw = (m: number[]): number => (m.length === 16 ? Math.atan2(m[2]!, m[10]!) : 0);
