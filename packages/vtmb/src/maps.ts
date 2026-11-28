// Карты уровней VTMB (vtmb-maps.gsvpack, собирается tools/vtmb-pack/maps.py из BSP): для каждой карты — слои
// «верхний пол не выше среза» (высоты 1…254, 0 — пусто), стены у среза, следы моделей (статические пропы и prop_physics /
// prop_dynamic: bbox модели, повёрнутый по yaw); переходы на другие карты. Неровная земля — по displacement-сеткам.
import { decodePack } from '@gsrjs/codecs';

export interface VtmbMapLevel { z: number; floor: number; wall: number; /** Следы моделей (мебель, машины, ящики) на этом этаже. */ prop?: number; area: number }
export interface VtmbMapInfo {
  cell: number;
  /** Левый (x) и верхний (y) край сетки в координатах игры. */
  x0: number;
  y1: number;
  cols: number;
  rows: number;
  /** Диапазон высот пола: значение 1 → z0, 254 → z1. */
  z0: number;
  z1: number;
  levels: VtmbMapLevel[];
  changes: { map: string; landmark: string; pos: [number, number, number] }[];
  marks: { kind: string; pos: [number, number, number] }[];
}
export interface VtmbMaps { version: string; maps: Record<string, VtmbMapInfo>; blobs: Uint8Array[] }

export const VTMB_MAPS_VERSION = 'vtmb-maps-2';

export function decodeVtmbMaps(bytes: Uint8Array): VtmbMaps {
  const { json, blobs } = decodePack<Omit<VtmbMaps, 'blobs'>>(bytes);
  if (json.version !== VTMB_MAPS_VERSION) throw new Error(`карты VTMB: версия ${json.version}, нужна ${VTMB_MAPS_VERSION}`);
  return { ...json, blobs };
}

let loaded: Promise<VtmbMaps | null> | undefined;
/** Встроенные карты (загружаются один раз, при первом открытии вкладки «Карта»). */
export function vtmbMaps(): Promise<VtmbMaps | null> {
  return (loaded ??= (async () => {
    try {
      const res = await fetch(new URL('../data/vtmb-maps.gsvpack', import.meta.url));
      if (!res.ok) return null;
      return decodeVtmbMaps(new Uint8Array(await res.arrayBuffer()));
    } catch { return null; }
  })());
}
export function useVtmbMaps(d: VtmbMaps | null): void { loaded = Promise.resolve(d); }

/** Слой карты: высоты пола (0 — пусто, иначе 1…254) и стены (0/1) по клеткам, строка за строкой с севера. */
export function vtmbLayer(m: VtmbMaps, info: VtmbMapInfo, level: number): { floor: Uint8Array; wall: Uint8Array; prop: Uint8Array } | null {
  const L = info.levels[level];
  if (!L) return null;
  const d = m.blobs[L.floor], w = m.blobs[L.wall];
  if (!d || !w) return null;
  const n = info.cols * info.rows, floor = new Uint8Array(n), wall = new Uint8Array(n);
  for (let y = 0; y < info.rows; y++) for (let x = 0; x < info.cols; x++) { const k = y * info.cols + x; floor[k] = (d[k]! + (x ? floor[k - 1]! : 0)) & 255; }
  const pr = L.prop !== undefined ? m.blobs[L.prop] : undefined, prop = new Uint8Array(n);
  for (let k = 0; k < n; k++) { wall[k] = (w[k >> 3]! >> (7 - (k & 7))) & 1; if (pr) prop[k] = (pr[k >> 3]! >> (7 - (k & 7))) & 1; }
  return { floor, wall, prop };
}
/** Высота пола из значения слоя. */
export const layerZ = (info: VtmbMapInfo, v: number) => info.z0 + ((v - 1) / 253) * (info.z1 - info.z0);
/** Слой, к которому относится точка с высотой z (ближайший срез не выше z + 72). */
export function levelOf(info: VtmbMapInfo, z: number): number {
  let best = 0;
  info.levels.forEach((l, i) => { if (l.z <= z + 40) best = i; });
  return best;
}
