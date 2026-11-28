// Каталог New Vegas: предметы и перки из всех плагинов, что нашлись в папке Data (FalloutNV.esm, DLC, наборы).
import type { GameCatalog, GameCatalogSource } from '@gsrjs/core';
import { readCatalogFromFile } from '@gsrjs/esp';

export const fnvCatalog: GameCatalogSource = {
  version: 'fnv-catalog-4',
  async load(files, onProgress) {
    const plugins = files.filter((f) => /\.(esm|esp)$/i.test(f.name));
    if (!plugins.some((f) => f.name.toLowerCase() === 'falloutnv.esm')) throw new Error('FalloutNV.esm');
    const cat: GameCatalog = { game: 'falloutnv', byPlugin: new Map(), sources: [], failed: [] };
    for (let i = 0; i < plugins.length; i++) {
      const f = plugins[i]!, me = f.name.toLowerCase();
      onProgress?.(f.name, i / plugins.length);
      let read;
      try { read = await readCatalogFromFile(f); } catch (e) {
        // сломанный или нестандартный мод не должен лишать каталога всё остальное
        if (me === 'falloutnv.esm') throw e;
        cat.failed!.push({ file: f.name, error: (e as Error).message });
        continue;
      }
      const { masters, entries } = read;
      const ms = masters.map((m) => m.toLowerCase());
      for (const [id, e] of entries) {
        const top = id >>> 24, owner = top < ms.length ? ms[top]! : me;
        let m = cat.byPlugin.get(owner);
        if (!m) cat.byPlugin.set(owner, (m = new Map()));
        const local = id & 0xffffff, prev = m.get(local);
        m.set(local, prev && owner !== me ? { ...prev, ...Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined && v !== '')) } as typeof e : e);
      }
      cat.sources.push({ file: f.name, size: f.size });
    }
    onProgress?.('done', 1);
    return cat;
  },
};
