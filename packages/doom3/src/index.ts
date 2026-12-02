/**
 * Doom 3 and Resurrection of Evil saves (`.save`, id Tech 4): game, save version, map, build, the player data carried between maps (armor, ammo, weapons, items, PDAs, videos, e-mails), the object list by class; the `.txt` description next to the save. Read-only. DOOM 3: BFG Edition and Quake 4 use this code.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { doom3 } from '@gsrjs/doom3';
 *
 * const doc = await createRegistry([doom3]).open({ name: 'quick.save', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/doom3 — Doom 3 (id Tech 4), заголовок .save по framework/Session.cpp и game/gamesys/SaveGame.cpp.
import type { SaveGame } from '@gsrjs/core';
import { openDoom3 } from './document';
import { MESSAGES } from './messages';
import { d3Sniff } from './save';

export const doom3: SaveGame = {
  id: 'doom3',
  title: 'Doom 3',
  hint: 'Doom 3, Resurrection of Evil (.save)',
  group: 'id Software',
  icon: '🔦',
  status: 'beta',
  extensions: ['save'],
  savesPath: 'папка игры\\base\\savegames\\*.save (RoE — d3xp\\savegames)',
  sniff: (head) => (/^DOOM 3/i.test(d3Sniff(head) ?? '') ? 75 : 0),
  open: async (input) => openDoom3(input, 'doom3'),
  i18n: { messages: MESSAGES, en: { savesPath: 'game folder\\base\\savegames\\*.save (RoE — d3xp\\savegames)' } },
};

export { openDoom3, openDoom3Bfg, type D3Game, type Idtech4Extra } from './document';
export * from './entities';
export * from './maps';
export * from './save';
export * from './bfg';
export { D3_WEAPONS, MESSAGES as DOOM3_MESSAGES, Q4_WEAPONS } from './messages';
export default doom3;
