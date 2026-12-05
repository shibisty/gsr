// Карты Doom из WAD: набор doom-maps.gsvpack (версия doom-maps-1), собирается tools/doom-maps/maps.py из DOOM.WAD,
// DOOM2.WAD, TNT.WAD, PLUTONIA.WAD, NERVE.WAD и WAD Master Levels. На карту — вершины, линии (с секторами сторон),
// секторы и вещи (THINGS): по ним вкладка «Карта» рисует план как автокарта игры, а разбор сейва узнаёт мир
// (P_ArchiveWorld пишет секторы и линии по порядку карты) и место вещей, на которые ссылаются объекты Doom Legacy.
import { decodePack } from '@gsrjs/codecs';

export interface DoomMapMeta {
  /** Имя карты в WAD: E1M1, MAP01. */
  map: string;
  /** Размер мира в сейве Doom 1.9 (секторы × 14 + линии × 6 + стороны × 10) — по нему узнаётся карта. */
  world: number;
  nv: number; nl: number; ns: number; nt: number;
  v: number; l: number; s: number; t: number;
}
export interface DoomMapsPack { version: string; maps: Record<string, DoomMapMeta>; blobs: Uint8Array[] }

export const DOOM_MAPS_VERSION = 'doom-maps-1';

export function decodeDoomMaps(bytes: Uint8Array): DoomMapsPack {
  const { json, blobs } = decodePack<Omit<DoomMapsPack, 'blobs'>>(bytes);
  if (json.version !== DOOM_MAPS_VERSION) throw new Error(`карты Doom: версия ${json.version}, нужна ${DOOM_MAPS_VERSION}`);
  return { ...json, blobs };
}

/** Карта для плана и разбора сейва. Координаты — единицы карты Doom (Y — на север). */
export interface DoomMapData {
  key: string;
  map: string;
  /** Набор: doom, doom2, tnt, plutonia, nerve, master. */
  kit: string;
  world: number;
  vertices: Int16Array;
  /** По 7 на линию: v1, v2, flags, special, tag, сектор спереди, сектор сзади (−1 — нет). */
  lines: Int16Array;
  /** По 5 на сектор: пол, потолок, свет, special, tag. */
  sectors: Int16Array;
  /** По 5 на вещь: x, y, угол, тип (doomednum), флаги появления. */
  things: Int16Array;
}

const i16 = (b: Uint8Array) => new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.byteLength & ~1)));
export function doomMapData(p: DoomMapsPack, key: string): DoomMapData | null {
  const m = p.maps[key];
  if (!m) return null;
  return { key, map: m.map, kit: key.split('/')[0]!, world: m.world, vertices: i16(p.blobs[m.v]!), lines: i16(p.blobs[m.l]!), sectors: i16(p.blobs[m.s]!), things: i16(p.blobs[m.t]!) };
}

/** Ключи карт с этим именем (E1M1 — doom; MAP01 — doom2, tnt, plutonia, nerve и Master Levels). */
export function doomMapKeys(p: DoomMapsPack, map: string): string[] {
  return Object.keys(p.maps).filter((k) => p.maps[k]!.map === map);
}

export interface DoomMapsSource { get(): Promise<DoomMapsPack | null>; use(m: DoomMapsPack | null): void }
export function doomMapsSource(url: URL): DoomMapsSource {
  let loaded: Promise<DoomMapsPack | null> | undefined;
  return {
    get: () => (loaded ??= (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        return decodeDoomMaps(new Uint8Array(await res.arrayBuffer()));
      } catch { return null; }
    })()),
    use(m) { loaded = Promise.resolve(m); },
  };
}
/** Встроенный набор (общий для doom и doom2). */
export const doomMaps: DoomMapsSource = doomMapsSource(new URL('../data/doom-maps.gsvpack', import.meta.url));

/** Названия наборов для списка карт. */
export const DOOM_KITS: Record<string, string> = {
  doom: 'The Ultimate Doom', doom2: 'Doom II', tnt: 'TNT: Evilution', plutonia: 'The Plutonia Experiment', nerve: 'No Rest for the Living', master: 'Master Levels',
};
