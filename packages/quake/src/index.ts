/**
 * Quake saves (`.sav`, the text format of Host_Savegame_f, version 5): level and skill, kills and secrets, the player (health, armor, weapons, ammo, keys, power-ups), runes, QuakeC globals, every level entity with its fields; editing of the player, items, skill and runes.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { quake } from '@gsrjs/quake';
 *
 * const doc = await createRegistry([quake]).open({ name: 's0.sav', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/quake — Quake (1996), текстовый сейв по WinQuake host_cmd.c / pr_edict.c.
import type { SaveGame } from '@gsrjs/core';
import { openQuake } from './document';
import { MESSAGES } from './messages';
import { quakeSniff } from './save';

export const quake: SaveGame = {
  id: 'quake',
  title: 'Quake',
  hint: 'Quake (.sav, текст v5)',
  group: 'id Software',
  icon: '🔨',
  status: 'beta',
  extensions: ['sav'],
  savesPath: 'папка игры\\id1\\s0.sav … s11.sav (дополнения — hipnotic, rogue)',
  sniff: (head) => (quakeSniff(head) ? 70 : 0),
  open: async (input) => openQuake(input),
  i18n: { messages: MESSAGES, en: { hint: 'Quake (.sav, text v5)', savesPath: 'game folder\\id1\\s0.sav … s11.sav (mission packs — hipnotic, rogue)' } },
};

export { openQuake, QUAKE_ITEMS } from './document';
export * from './save';
export { MESSAGES as QUAKE_MESSAGES } from './messages';
export default quake;
