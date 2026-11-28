/**
 * DOOM 3: BFG Edition saves (slot folder `GAME-…`: `gamedata.save`, `gamedata.strings`, `game.details`), read with the `@gsrjs/doom3` code: episode (DOOM 3, Resurrection of Evil, The Lost Mission), map and location, difficulty, play time, server info, the object list from the deflated game state. Read-only.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { doom3Bfg } from '@gsrjs/doom3-bfg';
 *
 * const doc = await createRegistry([doom3Bfg]).open({ name: 'gamedata.save', bytes, companions: [{ name: 'gamedata.strings', bytes: strings }, { name: 'game.details', bytes: details }] });
 * console.log(doc.title);
 * ```
 *
 * @module
 */
// @gsrjs/doom3-bfg — DOOM 3: BFG Edition на коде @gsrjs/doom3.
import type { SaveGame } from '@gsrjs/core';
import { DOOM3_MESSAGES, openDoom3Bfg } from '@gsrjs/doom3';

export const doom3Bfg: SaveGame = {
  id: 'doom3-bfg',
  title: 'DOOM 3: BFG Edition',
  hint: 'DOOM 3 BFG (gamedata.save, game.details)',
  group: 'id Software',
  icon: '🧯',
  status: 'beta',
  extensions: ['save', 'details'],
  savesPath: 'Документы\\Saved Games\\id Software\\DOOM 3 BFG\\base\\savegame\\GAME-…',
  sniff: (_head, name) => (/(^|[\\/])(gamedata\.save|game\.details)$/i.test(name) ? 80 : 0),
  open: async (input) => openDoom3Bfg(input),
  i18n: { messages: DOOM3_MESSAGES, en: { savesPath: 'Saved Games\\id Software\\DOOM 3 BFG\\base\\savegame\\GAME-…' } },
};

export default doom3Bfg;
