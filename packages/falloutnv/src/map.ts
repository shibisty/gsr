// Карта Мохаве из FalloutNV.esm: мир WastelandNV (0x000DA726), рельеф, 212 маркеров по типам, выходы из интерьеров.
import type { BlobFile, GameMap, MapGroup, WorldMap } from '@gsrjs/core';
import { readCatalogFromFile, readWorldFromFile } from '@gsrjs/esp';

export const MOJAVE = 0x000da726;

/** Тип маркера New Vegas (TNAM) → группа легенды. */
const GROUP_OF: Record<number, string> = { 1: 'settle', 2: 'settle', 3: 'settle', 4: 'nature', 5: 'nature', 6: 'works', 8: 'works', 9: 'works', 10: 'ruins', 11: 'ruins', 12: 'ruins', 13: 'ruins', 14: 'vault', 7: 'other' };
export const MAP_GROUPS: MapGroup[] = [
  { id: 'settle', titleKey: 'fnv.map.settle', shape: 'circle' },
  { id: 'nature', titleKey: 'fnv.map.nature', shape: 'triangle' },
  { id: 'works', titleKey: 'fnv.map.works', shape: 'square' },
  { id: 'ruins', titleKey: 'fnv.map.ruins', shape: 'diamond' },
  { id: 'vault', titleKey: 'fnv.map.vault', shape: 'ring' },
  { id: 'other', titleKey: 'fnv.map.other', shape: 'cross' },
];

const findFile = (files: readonly BlobFile[], name: string) => files.find((f) => f.name.toLowerCase() === name.toLowerCase());

export const mojaveMap: GameMap = {
  files: ['FalloutNV.esm'],
  version: 'fnv-mojave-4',
  async load(files, onProgress) {
    const esm = findFile(files, 'FalloutNV.esm');
    if (!esm) throw new Error('FalloutNV.esm');
    // цели заданий: на какие объекты указывают задания игры и DLC (точки нужны для карты)
    const plugins = files.filter((f) => /\.es[mp]$/i.test(f.name));
    const targets = new Map<string, Set<number>>();
    for (const f of plugins) {
      const { entries } = await readCatalogFromFile(f, ['QUST']);
      for (const e of entries.values()) for (const o of e.objectives ?? []) for (const k of o.targets ?? []) {
        const [pl, id] = k.split(':') as [string, string];
        let set = targets.get(pl);
        if (!set) targets.set(pl, (set = new Set()));
        set.add(Number(id));
      }
    }
    const w = await readWorldFromFile(esm, { world: MOJAVE, perCell: 32, refs: targets.get('falloutnv.esm'), onProgress });
    const points = new Map<string, { x: number; y: number }>([...w.refs].map(([id, p]) => [`falloutnv.esm:${id}`, p]));
    // DLC ставят свои объекты прямо в Мохаве (радио, вход в DLC): их FormID в файле — с индексом самого плагина
    for (const f of plugins) {
      const me = f.name.toLowerCase(), want = targets.get(me);
      if (me === 'falloutnv.esm' || !want?.size) continue;
      const masters = (await readCatalogFromFile(f, [])).masters.length;
      const raw = new Set([...want].map((id) => ((masters << 24) | id) >>> 0));
      const d = await readWorldFromFile(f, { world: MOJAVE, refs: raw, refsOnly: true }).catch(() => null);
      for (const [id, r] of d?.refNodes ?? []) {
        const p = r.node === MOJAVE ? { x: r.x, y: r.y } : w.exits.get(r.node) ?? d!.exits.get(r.node);
        if (p) points.set(`${me}:${id & 0xffffff}`, p);
      }
    }
    const map: WorldMap = {
      game: 'falloutnv',
      world: MOJAVE,
      title: w.title || 'Mojave Wasteland',
      cells: w.cells,
      relief: w.relief,
      markers: w.markers.filter((m) => m.name).map((m) => ({ id: m.id, name: m.name, group: GROUP_OF[m.type ?? -1] ?? 'other', x: m.x, y: m.y, ...(m.area ? { area: m.area } : {}) })),
      groups: MAP_GROUPS,
      exits: w.exits,
      points,
      source: { file: esm.name, size: esm.size, lastModified: (esm as File).lastModified ?? 0 },
    };
    return map;
  },
};
