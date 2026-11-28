/**
 * S.T.A.L.K.E.R.: Shadow of Chernobyl saves (`.sav`, original and OpenXRay): every ALife object class, registries (tasks, info portions, statistics), built-in game data (names, levels, relief), editing. Clear Sky and Call of Pripyat use this code.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { stalkerSoc } from '@gsrjs/stalker-soc';
 *
 * const registry = createRegistry([stalkerSoc]);
 * const doc = await registry.open({ name: 'quicksave.sav', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/stalker-soc — S.T.A.L.K.E.R.: Тень Чернобыля. Разбор и запись .sav — здесь же; Чистое небо и Зов Припяти берут их отсюда.
import type { SaveGame } from '@gsrjs/core';
import { openSav, savSniff } from './document';
import { MESSAGES } from './messages';

export const stalkerSoc: SaveGame = {
  id: 'stalker-soc',
  title: 'S.T.A.L.K.E.R.: Тень Чернобыля',
  hint: 'Shadow of Chernobyl (.sav)',
  group: 'S.T.A.L.K.E.R.',
  icon: '☣️',
  status: 'beta',
  extensions: ['sav'],
  savesPath: 'папка savedgames (в _appdata_ рядом с игрой или в Документах / ProgramData); рядом с .sav лежит .dds-скриншот',
  sniff: savSniff,
  open: (input) => openSav(input, 'stalker-soc'),
  i18n: { messages: MESSAGES, en: { title: 'S.T.A.L.K.E.R.: Shadow of Chernobyl', hint: 'Shadow of Chernobyl (.sav)', savesPath: 'savedgames folder (in _appdata_ next to the game or in Documents / ProgramData); a .dds screenshot lies next to the .sav' } },
};

export * from './sav';
export * from './ltx';
export * from './entities';
export * from './registry';
export * from './data';
export * from './view';
export * from './edit';
export * from './tasks';
export { CS_SPAWN_VERSION, openSav, OXR_SPAWN_VERSION, savSniff, SOC_SPAWN_VERSION, xrayGameOf, type StalkerGame } from './document';
export { MESSAGES as STALKER_MESSAGES } from './messages';
export default stalkerSoc;
export * from './treasures';
export * from './player';
export * from './pstor';
export * from './coptasks';
