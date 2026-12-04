/**
 * Doom II and Final Doom (TNT: Evilution, The Plutonia Experiment) saves (`.dsg`, DOS v1.9 format), read and edited with the `@gsrjs/doom` code: map, skill, the player, things, sector specials, editing.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { doom2 } from '@gsrjs/doom2';
 *
 * const doc = await createRegistry([doom2]).open({ name: 'DOOMSAV0.DSG', bytes });
 * console.log(doc.title);
 * ```
 *
 * @module
 */
// @gsrjs/doom2 — Doom II и Final Doom на коде @gsrjs/doom.
import type { SaveGame } from '@gsrjs/core';
import { DOOM_MESSAGES, doomMaps, doomSniff, openDoom } from '@gsrjs/doom';

export const doom2: SaveGame = {
  id: 'doom2',
  title: 'Doom II / Final Doom',
  hint: 'Doom II, TNT, Plutonia (.dsg, DOS v1.9, Doom Legacy)',
  group: 'id Software',
  icon: '😈',
  status: 'beta',
  extensions: ['dsg'],
  savesPath: 'папка игры (Steam: Doom 2\\base, …\\finaldoombase), файлы DOOMSAV0.DSG … DOOMSAV5.DSG',
  sniff: (head) => (doomSniff(head) ? 59 : 0),
  open: async (input) => openDoom(input, 'doom2', await doomMaps.get()),
  i18n: { messages: DOOM_MESSAGES, en: { savesPath: 'game folder (Steam: Doom 2\\base, …\\finaldoombase), DOOMSAV0.DSG … DOOMSAV5.DSG' } },
};

export default doom2;
