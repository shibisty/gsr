/**
 * Amnesia: The Dark Descent saves (`.sav`, the HPL2 cSerializeClass XML, also the optional CRC + zlib form): player (health, sanity, lamp oil, tinderboxes, position), inventory, journal (notes, diaries, quests), global and per-map script variables, every visited map with its objects, hard mode; editing of values. Amnesia: A Machine for Pigs uses this code.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { amnesiaTdd } from '@gsrjs/amnesia-tdd';
 *
 * const registry = createRegistry([amnesiaTdd]);
 * const doc = await registry.open({ name: 'save.sav', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/amnesia-tdd — Amnesia: The Dark Descent. Разбор сейва — здесь же; A Machine for Pigs берёт его отсюда.
import type { SaveGame } from '@gsrjs/core';
import { hplDataSource, hplMapsSource, type HplDataSource, type HplMapsSource } from '@gsrjs/hpl';
import { amnesiaSniff, openAmnesia } from './document';
import { MESSAGES } from './messages';

/** Встроенный набор данных The Dark Descent (предметы, дневник, карты из english.lang и russian.lang). */
export const amnesiaTddData: HplDataSource = hplDataSource(() => new URL('../data/amnesia-tdd.gsvpack', import.meta.url));
/** Встроенные планы уровней (tools/hpl-pack/maps.py). */
export const amnesiaTddMaps: HplMapsSource = hplMapsSource(new URL('../data/amnesia-tdd-maps.gsvpack', import.meta.url));

export const amnesiaTdd: SaveGame = {
  id: 'amnesia-tdd',
  title: 'Amnesia: The Dark Descent',
  hint: 'Amnesia: The Dark Descent (.sav)',
  group: 'Amnesia',
  icon: '🏮',
  status: 'beta',
  extensions: ['sav'],
  savesPath: 'Документы\\Amnesia\\Main\\<профиль>\\save\\ (рядом с .sav лежит .jpg-снимок)',
  sniff: (head) => amnesiaSniff(head, 'amnesia-tdd'),
  open: async (input) => openAmnesia(input, 'amnesia-tdd', await amnesiaTddData.get(), () => amnesiaTddMaps.get()),
  i18n: { messages: MESSAGES, en: { savesPath: 'Documents\\Amnesia\\Main\\<profile>\\save\\ (a .jpg snapshot lies next to the .sav)' } },
};

export { amnesiaGameOf, amnesiaSniff, openAmnesia, type AmnesiaGame } from './document';
export { MESSAGES as AMNESIA_MESSAGES, ENTITY_TYPES, ITEM_TYPES } from './messages';
export default amnesiaTdd;
