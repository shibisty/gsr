/**
 * Quake 4 saves (`.save`, Raven's id Tech 4), read with the `@gsrjs/doom3` code: game, save version, map, build, the player data carried between maps (armor, ammo, weapons), the object list by class. Read-only.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { quake4 } from '@gsrjs/quake4';
 *
 * const doc = await createRegistry([quake4]).open({ name: 'quick.save', bytes });
 * console.log(doc.title);
 * ```
 *
 * @module
 */
// @gsrjs/quake4 — Quake 4 на коде @gsrjs/doom3.
import type { SaveGame } from '@gsrjs/core';
import { d3Sniff, DOOM3_MESSAGES, openDoom3 } from '@gsrjs/doom3';

export const quake4: SaveGame = {
  id: 'quake4',
  title: 'Quake 4',
  hint: 'Quake 4 (.save)',
  group: 'id Software',
  icon: '🤖',
  status: 'beta',
  extensions: ['save'],
  savesPath: 'папка игры\\q4base\\savegames\\*.save',
  sniff: (head) => { const g = d3Sniff(head) ?? ''; return /quake ?4/i.test(g) ? 75 : g && !/doom/i.test(g) ? 20 : 0; },
  open: async (input) => openDoom3(input, 'quake4'),
  i18n: { messages: DOOM3_MESSAGES, en: { savesPath: 'game folder\\q4base\\savegames\\*.save' } },
};

export default quake4;
