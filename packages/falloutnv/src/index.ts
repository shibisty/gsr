/**
 * Fallout: New Vegas saves (`.fos`) with a built-in game data pack: world map with relief, location plans, item/perk/quest catalog, quest flow.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { falloutnv } from '@gsrjs/falloutnv';
 *
 * const registry = createRegistry([falloutnv]);
 * const doc = await registry.open({ name: 'Save 1.fos', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/falloutnv — Fallout: New Vegas (.fos, FO3SAVEGAME с языком в заголовке). Разбор — из '@gsrjs/fallout3'.
import type { SaveGame } from '@gsrjs/core';
import { ESP_MESSAGES } from '@gsrjs/esp';
import { FALLOUT3_MESSAGES, fosGuess, openFos, RECORD_MESSAGES } from '@gsrjs/fallout3';
import { mojaveMap } from './map';
import { fnvCatalog } from './catalog';
import { fnvPack } from './pack';

export const falloutnv: SaveGame = {
  id: 'falloutnv',
  title: 'Fallout: New Vegas',
  hint: 'Fallout: New Vegas (.fos)',
  group: 'Fallout',
  icon: '🎰',
  status: 'beta',
  extensions: ['fos'],
  savesPath: 'Документы\\My Games\\FalloutNV\\Saves',
  dataPath: 'Steam\\steamapps\\common\\Fallout New Vegas\\Data',
  sniff: (head) => { const g = fosGuess(head); return g === 'falloutnv' ? 0.9 : g ? 0.3 : 0; },
  open: (input) => openFos(input, 'falloutnv'),
  map: mojaveMap,
  catalog: fnvCatalog,
  pack: fnvPack,
  theme: 'desert',
  i18n: {
    messages: {
      ...ESP_MESSAGES, ...FALLOUT3_MESSAGES, ...RECORD_MESSAGES,
      'fnv.map.settle': { ru: 'Города и поселения', en: 'Towns and settlements' },
      'fnv.map.nature': { ru: 'Природа и пещеры', en: 'Landmarks and caves' },
      'fnv.map.works': { ru: 'Заводы, военные, офисы', en: 'Factories, military, offices' },
      'fnv.map.ruins': { ru: 'Руины и метро', en: 'Ruins and metro' },
      'fnv.map.vault': { ru: 'Убежища', en: 'Vaults' },
      'fnv.map.other': { ru: 'Памятники и прочее', en: 'Monuments and other' },
    },
    en: { savesPath: 'Documents\\My Games\\FalloutNV\\Saves' },
  },
};

export { mojaveMap, MOJAVE, MAP_GROUPS } from './map';
export { fnvCatalog } from './catalog';
export { buildPlans, decodePlans } from './plans';
export { buildFnvPack, decodeFnvPack, fnvPack, FNV_PACK_VERSION, FNV_PLUGINS } from './pack';
export default falloutnv;
