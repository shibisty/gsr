/**
 * Skyrim Special Edition / Anniversary Edition saves (`.ess` v12, LZ4 / zlib).
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { skyrimse } from '@gsrjs/skyrimse';
 *
 * const registry = createRegistry([skyrimse]);
 * const doc = await registry.open({ name: 'quicksave.ess', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/skyrimse — Skyrim Special Edition / Anniversary Edition (.ess v12, тело сжато LZ4 или zlib).
// Формат общий со Skyrim LE: разбор и запись — из '@gsrjs/skyrim', здесь только описание игры.
import type { SaveGame } from '@gsrjs/core';
import { essVersion, openEss, SKYRIM_MESSAGES } from '@gsrjs/skyrim';
import { ESP_MESSAGES } from '@gsrjs/esp';

export const skyrimse: SaveGame = {
  id: 'skyrimse',
  title: 'Skyrim Special Edition',
  hint: 'SE / Anniversary Edition (64-bit, .ess v12)',
  group: 'The Elder Scrolls',
  icon: '❄️',
  status: 'stable',
  extensions: ['ess'],
  savesPath: 'Документы\\My Games\\Skyrim Special Edition\\Saves (GOG: …\\Skyrim Special Edition GOG\\Saves)',
  dataPath: 'Steam\\steamapps\\common\\Skyrim Special Edition\\Data',
  sniff: (head) => { const v = essVersion(head); return v !== null && v >= 12 ? 1 : 0; },
  open: (input) => openEss(input, 'skyrimse'),
  i18n: {
    messages: { ...ESP_MESSAGES, ...SKYRIM_MESSAGES },
    en: { savesPath: 'Documents\\My Games\\Skyrim Special Edition\\Saves (GOG: …\\Skyrim Special Edition GOG\\Saves)' },
  },
};

export default skyrimse;
