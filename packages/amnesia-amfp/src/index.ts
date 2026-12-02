/**
 * Amnesia: A Machine for Pigs saves (`.sav`, the HPL2 cSerializeClass XML), read with the Amnesia: The Dark Descent code: player (health, infection, position), inventory, journal, script variables, visited maps and their objects, editing.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { amnesiaAmfp } from '@gsrjs/amnesia-amfp';
 *
 * const doc = await createRegistry([amnesiaAmfp]).open({ name: 'save.sav', bytes });
 * console.log(doc.title);
 * ```
 *
 * @module
 */
// @gsrjs/amnesia-amfp — Amnesia: A Machine for Pigs на коде The Dark Descent.
import type { SaveGame } from '@gsrjs/core';
import { hplDataSource, hplMapsSource, type HplDataSource, type HplMapsSource } from '@gsrjs/hpl';
import { AMNESIA_MESSAGES, amnesiaSniff, openAmnesia } from '@gsrjs/amnesia-tdd';

/** Встроенный набор данных A Machine for Pigs (языковые файлы игры). */
export const amnesiaAmfpData: HplDataSource = hplDataSource(() => new URL('../data/amnesia-amfp.gsvpack', import.meta.url));
/** Встроенные планы уровней (tools/hpl-pack/maps.py). */
export const amnesiaAmfpMaps: HplMapsSource = hplMapsSource(new URL('../data/amnesia-amfp-maps.gsvpack', import.meta.url));

export const amnesiaAmfp: SaveGame = {
  id: 'amnesia-amfp',
  title: 'Amnesia: A Machine for Pigs',
  hint: 'Amnesia: A Machine for Pigs (.sav)',
  group: 'Amnesia',
  icon: '🐖',
  status: 'beta',
  extensions: ['sav'],
  savesPath: 'Документы\\Amnesia\\Pig\\<профиль>\\save\\',
  sniff: (head) => amnesiaSniff(head, 'amnesia-amfp'),
  open: async (input) => openAmnesia(input, 'amnesia-amfp', await amnesiaAmfpData.get(), () => amnesiaAmfpMaps.get()),
  i18n: { messages: AMNESIA_MESSAGES, en: { savesPath: 'Documents\\Amnesia\\Pig\\<profile>\\save\\' } },
};

export default amnesiaAmfp;
