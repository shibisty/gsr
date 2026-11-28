/**
 * The Elder Scrolls V: Skyrim (LE) saves (`.ess` v9): reading, header and Misc Stats editing, writing.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { skyrim } from '@gsrjs/skyrim';
 *
 * const registry = createRegistry([skyrim]);
 * const doc = await registry.open({ name: 'quicksave.ess', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/skyrim — The Elder Scrolls V: Skyrim (Legendary Edition, .ess v9). Разбор, запись и правка .ess — здесь же,
// Skyrim Special Edition берёт их отсюда.
import type { SaveGame } from '@gsrjs/core';
import { ESP_MESSAGES } from '@gsrjs/esp';
import { essVersion, openEss } from './document';
import { MESSAGES } from './messages';

export const skyrim: SaveGame = {
  id: 'skyrim',
  title: 'Skyrim',
  hint: 'Legendary Edition (оригинал, 32-bit, .ess v9)',
  group: 'The Elder Scrolls',
  icon: '🐉',
  status: 'stable',
  extensions: ['ess'],
  savesPath: 'Документы\\My Games\\Skyrim\\Saves',
  dataPath: 'Steam\\steamapps\\common\\Skyrim\\Data',
  sniff: (head) => { const v = essVersion(head); return v !== null && v < 12 ? 1 : 0; },
  open: (input) => openEss(input, 'skyrim'),
  i18n: {
    messages: { ...ESP_MESSAGES, ...MESSAGES },
    en: { hint: 'Legendary Edition (original, 32-bit, .ess v9)', savesPath: 'Documents\\My Games\\Skyrim\\Saves' },
  },
};

export * from './ess';
export { essVersion, openEss } from './document';
export { progressOf, PROGRESS } from './progress';
export { MESSAGES as SKYRIM_MESSAGES } from './messages';
export default skyrim;
