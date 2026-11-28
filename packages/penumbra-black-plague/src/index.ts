/**
 * Penumbra: Black Plague saves (`.sav`, the HPL1 cSerializeClass XML), read with the Penumbra: Overture code (the same engine classes): player, inventory, notebook, script variables, visited maps and their objects, editing.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { penumbraBlackPlague } from '@gsrjs/penumbra-black-plague';
 *
 * const doc = await createRegistry([penumbraBlackPlague]).open({ name: 'save.sav', bytes });
 * console.log(doc.title);
 * ```
 *
 * @module
 */
// @gsrjs/penumbra-black-plague — Penumbra: Black Plague на коде Penumbra: Overture.
import type { SaveGame } from '@gsrjs/core';
import { hplDataSource, type HplDataSource } from '@gsrjs/hpl';
import { openPenumbra, penumbraSniff, PENUMBRA_MESSAGES } from '@gsrjs/penumbra-overture';

/** Встроенный набор данных Black Plague (языковые файлы игры). */
export const penumbraBlackPlagueData: HplDataSource = hplDataSource(() => new URL('../data/penumbra-black-plague.gsvpack', import.meta.url));

export const penumbraBlackPlague: SaveGame = {
  id: 'penumbra-black-plague',
  title: 'Penumbra: Black Plague',
  hint: 'Penumbra: Black Plague (.sav)',
  group: 'Penumbra',
  icon: '🧪',
  status: 'beta',
  extensions: ['sav'],
  savesPath: 'Документы\\Penumbra\\Black Plague\\save\\ (папки auto, spot, favorite)',
  sniff: (head, name) => penumbraSniff(head, name, 59),
  open: async (input) => openPenumbra(input, 'penumbra-black-plague', await penumbraBlackPlagueData.get()),
  i18n: { messages: PENUMBRA_MESSAGES, en: { savesPath: 'Documents\\Penumbra\\Black Plague\\save\\ (auto, spot, favorite folders)' } },
};

export default penumbraBlackPlague;
