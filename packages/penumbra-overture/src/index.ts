/**
 * Penumbra: Overture saves (`.sav`, the HPL1 cSerializeClass XML): player (health, flashlight power, light, position), inventory, notebook (notes, to do list), global and per-map script variables, every visited map with its objects; editing of values. Penumbra: Black Plague and Requiem use this code.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { penumbraOverture } from '@gsrjs/penumbra-overture';
 *
 * const registry = createRegistry([penumbraOverture]);
 * const doc = await registry.open({ name: 'save.sav', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/penumbra-overture — Penumbra: Overture. Разбор сейва — здесь же; Black Plague и Requiem берут его отсюда.
import type { SaveGame } from '@gsrjs/core';
import { hplDataSource, hplMapsSource, type HplDataSource, type HplMapsSource } from '@gsrjs/hpl';
import { openPenumbra, penumbraSniff } from './document';
import { MESSAGES } from './messages';

/** Встроенный набор данных Overture (тексты записок, названия карт и предметов из English.lang). */
export const penumbraOvertureData: HplDataSource = hplDataSource(() => new URL('../data/penumbra-overture.gsvpack', import.meta.url));
/** Встроенные планы уровней (tools/hpl-pack/maps.py). */
export const penumbraOvertureMaps: HplMapsSource = hplMapsSource(new URL('../data/penumbra-overture-maps.gsvpack', import.meta.url));

export const penumbraOverture: SaveGame = {
  id: 'penumbra-overture',
  title: 'Penumbra: Overture',
  hint: 'Penumbra: Overture (.sav)',
  group: 'Penumbra',
  icon: '🔦',
  status: 'beta',
  extensions: ['sav'],
  savesPath: 'Документы\\Penumbra Overture\\Episode1\\save\\ (папки auto, spot, favorite)',
  sniff: (head, name) => penumbraSniff(head, name, 60),
  open: async (input) => openPenumbra(input, 'penumbra-overture', await penumbraOvertureData.get(), () => penumbraOvertureMaps.get()),
  i18n: { messages: MESSAGES, en: { savesPath: 'Documents\\Penumbra Overture\\Episode1\\save\\ (auto, spot, favorite folders)' } },
};

export { openPenumbra, penumbraEpisodeOf, penumbraSniff, type PenumbraEpisode } from './document';
export { MESSAGES as PENUMBRA_MESSAGES, ITEM_TYPES_OVERTURE } from './messages';
export default penumbraOverture;
