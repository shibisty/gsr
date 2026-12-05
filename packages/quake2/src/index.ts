/**
 * Quake II saves (3.20, the save slot folder: `game.ssv`, `server.ssv`, `<map>.sav`): the player (health, inventory, ammo limits, weapon), help computer messages, skill and server settings, map counters (kills, secrets, goals) and every map entity; a map (built-in plans of baseq2, xatrix and rogue) with the player, monsters, items, keys, doors and exits of every map in the slot; editing of the inventory, health, skill and position, removing monsters and items, picking items up.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { quake2 } from '@gsrjs/quake2';
 *
 * const doc = await createRegistry([quake2]).open({ name: 'game.ssv', bytes, companions: [{ name: 'server.ssv', bytes: server }, { name: 'base1.sav', bytes: level }] });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/quake2 — Quake II 3.20 (gamex86.dll), сейв по game/g_save.c и server/sv_ccmds.c.
import type { SaveGame } from '@gsrjs/core';
import { openQuake2 } from './document';
import { MESSAGES } from './messages';
import { q2Kind } from './save';
import { quakeMapsSource, type QuakeMapsSource } from '@gsrjs/quake';

/** Встроенный набор планов карт Quake II (baseq2, xatrix, rogue). */
export const quake2Maps: QuakeMapsSource = quakeMapsSource(new URL('../data/quake2-maps.gsvpack', import.meta.url));

export const quake2: SaveGame = {
  id: 'quake2',
  title: 'Quake II',
  hint: 'Quake II (game.ssv, server.ssv, <карта>.sav)',
  group: 'id Software',
  icon: '🛰️',
  status: 'beta',
  extensions: ['ssv', 'sav'],
  savesPath: 'папка игры\\baseq2\\save\\save0 … save15 (файлы слота: game.ssv, server.ssv, <карта>.sav)',
  sniff: (head, name) => { const k = q2Kind(name, head); return k === 'game' ? 75 : k === 'server' ? 70 : k === 'level' ? 72 : 0; },
  open: async (input) => openQuake2(input, 'quake2', quake2Maps.get),
  i18n: { messages: MESSAGES, en: { hint: 'Quake II (game.ssv, server.ssv, <map>.sav)', savesPath: 'game folder\\baseq2\\save\\save0 … save15 (slot files: game.ssv, server.ssv, <map>.sav)' } },
};

export { openQuake2 } from './document';
export { Q2_ITEMS, type Q2Item } from './items';
export * from './save';
export { q2Objects, q2Kind as q2ObjectKind, q2Name, q2MapOf, applyQ2World, Q2E } from './world';
export { MESSAGES as QUAKE2_MESSAGES } from './messages';
export default quake2;
