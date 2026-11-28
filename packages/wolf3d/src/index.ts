/**
 * Wolfenstein 3D saves (`SAVEGAM?.WL6`, `.WL1`; Spear of Destiny `.SOD` layout too), the DOS format of WOLFSRC: floor, difficulty, score, lives, health, ammo, keys, weapons, kill/secret/treasure counts, finished floor ratios, actors, items left, doors; editing with the checksum recomputed.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { wolf3d } from '@gsrjs/wolf3d';
 *
 * const doc = await createRegistry([wolf3d]).open({ name: 'SAVEGAM0.WL6', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/wolf3d — Wolfenstein 3D (DOS), сейв по WOLFSRC.
import type { SaveGame } from '@gsrjs/core';
import { openWolf3d } from './document';
import { MESSAGES } from './messages';
import { wolfSniff } from './save';

export const wolf3d: SaveGame = {
  id: 'wolf3d',
  title: 'Wolfenstein 3D',
  hint: 'Wolfenstein 3D (SAVEGAM?.WL6)',
  group: 'id Software',
  icon: '🎖️',
  status: 'beta',
  extensions: ['wl6', 'wl1', 'wl3', 'sod', 'sdm'],
  savesPath: 'папка игры (Steam: Wolfenstein 3D\\base), файлы SAVEGAM0.WL6 … SAVEGAM9.WL6',
  sniff: (head, name) => (/\.(wl\d|sod|sdm)$/i.test(name) && wolfSniff(head) ? 70 : 0),
  open: async (input) => openWolf3d(input),
  i18n: { messages: MESSAGES, en: { savesPath: 'game folder (Steam: Wolfenstein 3D\\base), SAVEGAM0.WL6 … SAVEGAM9.WL6' } },
};

export { CLASSES, EPISODES, ITEMS, openWolf3d, WEAPONS } from './document';
export * from './save';
export { MESSAGES as WOLF3D_MESSAGES } from './messages';
export default wolf3d;
