/**
 * The Ultimate Doom saves (`.dsg`, DOS / linuxdoom v1.9 format): map, skill, level time, the player (health, armor, weapons, ammo, keys, power-ups, kills, items, secrets), every thing on the level (monsters alive and dead, items), active sector specials; editing of the player and skill. Doom II and Final Doom use this code.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { doom } from '@gsrjs/doom';
 *
 * const doc = await createRegistry([doom]).open({ name: 'DOOMSAV0.DSG', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/doom — The Ultimate Doom; разбор .dsg по linuxdoom-1.10. Doom II берёт код отсюда.
import type { SaveGame } from '@gsrjs/core';
import { openDoom } from './document';
import { MESSAGES } from './messages';
import { doomSniff } from './save';

export const doom: SaveGame = {
  id: 'doom',
  title: 'The Ultimate Doom',
  hint: 'Doom (.dsg, DOS v1.9)',
  group: 'id Software',
  icon: '👹',
  status: 'beta',
  extensions: ['dsg'],
  savesPath: 'папка игры (Steam: Ultimate Doom\\base), файлы DOOMSAV0.DSG … DOOMSAV5.DSG',
  sniff: (head) => (doomSniff(head) ? 60 : 0),
  open: async (input) => openDoom(input, 'doom'),
  i18n: { messages: MESSAGES, en: { savesPath: 'game folder (Steam: Ultimate Doom\\base), DOOMSAV0.DSG … DOOMSAV5.DSG' } },
};

export { AMMO, CARDS, doomGameOf, openDoom, POWERS, WEAPONS, type DoomGame } from './document';
export * from './save';
export * from './tables';
export { MESSAGES as DOOM_MESSAGES } from './messages';
export default doom;
