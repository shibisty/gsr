// Планы уровней DOOM 3 (doom3-maps.gsvpack, собирается tools/doom3-pack/maps.py из .bproc DOOM 3: BFG Edition):
// основная игра, Resurrection of Evil, The Lost Mission. На карту — слои «верхний пол не выше среза» (высоты 1…254,
// 0 — пусто, по строке разностями) и стены у среза; переходы (target_endlevel), старт, места (info_location).
// Устроено как карты VTMB (@gsrjs/vtmb maps.ts).
import { decodePack } from '@gsrjs/codecs';

export interface D3MapLevel { z: number; floor: number; wall: number; area: number }
export interface D3MapInfo {
  cell: number;
  /** Левый (x) и верхний (y) край сетки в координатах игры. */
  x0: number;
  y1: number;
  cols: number;
  rows: number;
  /** Диапазон высот пола: значение 1 → z0, 254 → z1. */
  z0: number;
  z1: number;
  levels: D3MapLevel[];
  changes: { map: string; landmark: string; pos: [number, number, number] }[];
  marks: { kind: 'start' | 'location'; pos: [number, number, number]; name?: string }[];
}
export interface D3Maps { version: string; maps: Record<string, D3MapInfo>; strings: Record<string, string>; blobs: Uint8Array[] }

export const D3_MAPS_VERSION = 'doom3-maps-1';

export function decodeD3Maps(bytes: Uint8Array): D3Maps {
  const { json, blobs } = decodePack<Omit<D3Maps, 'blobs'>>(bytes);
  if (json.version !== D3_MAPS_VERSION) throw new Error(`карты DOOM 3: версия ${json.version}, нужна ${D3_MAPS_VERSION}`);
  return { ...json, strings: json.strings ?? {}, blobs };
}

let loaded: Promise<D3Maps | null> | undefined;
/** Встроенные планы (загружаются один раз, при первом открытии вкладки «Карта»). */
export function d3Maps(): Promise<D3Maps | null> {
  return (loaded ??= (async () => {
    try {
      const res = await fetch(new URL('../data/doom3-maps.gsvpack', import.meta.url));
      if (!res.ok) return null;
      return decodeD3Maps(new Uint8Array(await res.arrayBuffer()));
    } catch { return null; }
  })());
}
export function useD3Maps(d: D3Maps | null): void { loaded = Promise.resolve(d); }

/** Ключ карты набора по имени из сейва: «game/mars_city1», «maps/game/mars_city1.map» → «mars_city1». */
export const d3MapKey = (map: string): string => map.toLowerCase().replace(/\\/g, '/').replace(/^.*\//, '').replace(/\.(map|proc|bproc)$/, '');

/** Слой: высоты пола (0 — пусто, иначе 1…254) и стены (0/1) по клеткам, строка за строкой с севера. */
export function d3Layer(m: D3Maps, info: D3MapInfo, level: number): { floor: Uint8Array; wall: Uint8Array } | null {
  const L = info.levels[level];
  if (!L) return null;
  const d = m.blobs[L.floor], w = m.blobs[L.wall];
  if (!d || !w) return null;
  const n = info.cols * info.rows, floor = new Uint8Array(n), wall = new Uint8Array(n);
  for (let y = 0; y < info.rows; y++) for (let x = 0; x < info.cols; x++) { const k = y * info.cols + x; floor[k] = (d[k]! + (x ? floor[k - 1]! : 0)) & 255; }
  for (let k = 0; k < n; k++) wall[k] = (w[k >> 3]! >> (7 - (k & 7))) & 1;
  return { floor, wall };
}
/** Высота пола из значения слоя. */
export const d3LayerZ = (info: D3MapInfo, v: number): number => info.z0 + ((v - 1) / 253) * (info.z1 - info.z0);
/** Слой, к которому относится точка с высотой z (ноги игрока — на полу; ближайший срез не выше z + 40). */
export function d3LevelOf(info: D3MapInfo, z: number): number {
  let best = 0;
  info.levels.forEach((l, i) => { if (l.z <= z + 40) best = i; });
  return best;
}
/** Строка «#str_…» по таблице набора. */
export const d3Text = (m: D3Maps | null, s: string): string => (s.toLowerCase().startsWith('#str_') ? m?.strings[s.toLowerCase()] ?? s : s);
