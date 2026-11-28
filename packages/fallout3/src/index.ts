/**
 * Fallout 3 saves (`.fos`): reading, the player, quests, editing and rebuilding the file, quest stage simulation. Fallout: New Vegas uses this code.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { fallout3 } from '@gsrjs/fallout3';
 *
 * const registry = createRegistry([fallout3]);
 * const doc = await registry.open({ name: 'Save 1.fos', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/fallout3 — Fallout 3 (.fos, FO3SAVEGAME). Разбор .fos — здесь же; Fallout: New Vegas берёт его отсюда.
import type { Messages, SaveGame } from '@gsrjs/core';
import { ESP_MESSAGES } from '@gsrjs/esp';
import { fosGuess, openFos } from './document';
import { MESSAGES } from './messages';
import { RECORD_TYPE_TEXTS } from './cftypes';

/** Пояснения к типам записей как сообщения 'rec.<TYPE>'. */
export const RECORD_MESSAGES: Messages = Object.fromEntries(Object.entries(RECORD_TYPE_TEXTS).map(([k, v]) => [`rec.${k}`, v]));

export const fallout3: SaveGame = {
  id: 'fallout3',
  title: 'Fallout 3',
  hint: 'Fallout 3 / GOTY (.fos)',
  group: 'Fallout',
  icon: '☢️',
  status: 'beta',
  extensions: ['fos'],
  savesPath: 'Документы\\My Games\\Fallout3\\Saves',
  dataPath: 'Steam\\steamapps\\common\\Fallout 3 goty\\Data',
  sniff: (head) => { const g = fosGuess(head); return g === 'fallout3' ? 0.9 : g ? 0.3 : 0; },
  open: (input) => openFos(input, 'fallout3'),
  i18n: { messages: { ...ESP_MESSAGES, ...MESSAGES, ...RECORD_MESSAGES }, en: { savesPath: 'Documents\\My Games\\Fallout3\\Saves' } },
};

export * from './fos';
export * from './location';
export { STAT_INFO, STAT_GROUPS } from './stats';
export * from './cftypes';
export * from './player';
export { fosGuess, openFos } from './document';
export { MESSAGES as FALLOUT3_MESSAGES } from './messages';
export default fallout3;
export * from './quests';
export { rebuildFos, type FosRebuild } from './write';
export * from './questsim';
