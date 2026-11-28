/**
 * Penumbra: Requiem saves (`.sav`, the HPL1 cSerializeClass XML), read with the Penumbra: Overture code (the same engine classes): player, inventory, notebook, script variables, visited maps and their objects, editing.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { penumbraRequiem } from '@gsrjs/penumbra-requiem';
 *
 * const doc = await createRegistry([penumbraRequiem]).open({ name: 'save.sav', bytes });
 * console.log(doc.title);
 * ```
 *
 * @module
 */
// @gsrjs/penumbra-requiem — Penumbra: Requiem на коде Penumbra: Overture.
import type { SaveGame } from '@gsrjs/core';
import { hplDataSource, type HplDataSource } from '@gsrjs/hpl';
import { openPenumbra, penumbraSniff, PENUMBRA_MESSAGES } from '@gsrjs/penumbra-overture';

/** Встроенный набор данных Requiem (языковые файлы игры). */
export const penumbraRequiemData: HplDataSource = hplDataSource(() => new URL('../data/penumbra-requiem.gsvpack', import.meta.url));

export const penumbraRequiem: SaveGame = {
  id: 'penumbra-requiem',
  title: 'Penumbra: Requiem',
  hint: 'Penumbra: Requiem (.sav)',
  group: 'Penumbra',
  icon: '🗝️',
  status: 'beta',
  extensions: ['sav'],
  savesPath: 'Документы\\Penumbra\\Requiem\\save\\ (папки auto, spot, favorite)',
  sniff: (head, name) => penumbraSniff(head, name, 58),
  open: async (input) => openPenumbra(input, 'penumbra-requiem', await penumbraRequiemData.get()),
  i18n: { messages: PENUMBRA_MESSAGES, en: { savesPath: 'Documents\\Penumbra\\Requiem\\save\\ (auto, spot, favorite folders)' } },
};

export default penumbraRequiem;
