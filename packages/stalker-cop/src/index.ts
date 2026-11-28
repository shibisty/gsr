/**
 * S.T.A.L.K.E.R.: Call of Pripyat saves (`.sav` / `.scop`, OpenXRay), the player from `.player.ltx`. The format code lives in `@gsrjs/stalker-soc`.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { stalkerCop } from '@gsrjs/stalker-cop';
 *
 * const registry = createRegistry([stalkerCop]);
 * const doc = await registry.open({ name: 'quicksave.scop', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/stalker-cop — S.T.A.L.K.E.R.: Зов Припяти. Разбор .sav / .scop и данные игры — из '@gsrjs/stalker-soc' (общий движок X-Ray).
import type { SaveGame } from '@gsrjs/core';
import { openSav, savSniff, STALKER_MESSAGES } from '@gsrjs/stalker-soc';

export const stalkerCop: SaveGame = {
  id: 'stalker-cop',
  title: 'S.T.A.L.K.E.R.: Зов Припяти',
  hint: 'Call of Pripyat (.sav / .scop); рядом — .dds и .player.ltx',
  group: 'S.T.A.L.K.E.R.',
  icon: '🏚️',
  status: 'beta',
  extensions: ['sav', 'scop'],
  savesPath: 'папка savedgames игры',
  sniff: savSniff,
  open: (input) => openSav(input, 'stalker-cop'),
  i18n: { messages: STALKER_MESSAGES, en: { title: 'S.T.A.L.K.E.R.: Call of Pripyat', hint: 'Call of Pripyat (.sav / .scop); with .dds and .player.ltx', savesPath: 'the game’s savedgames folder' } },
};

export default stalkerCop;
