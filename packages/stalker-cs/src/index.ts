// @gsrjs/stalker-cs — S.T.A.L.K.E.R.: Чистое небо. Разбор .sav и данные игры — из '@gsrjs/stalker-soc' (общий движок X-Ray).
import type { SaveGame } from '@gsrjs/core';
import { openSav, savSniff, STALKER_MESSAGES } from '@gsrjs/stalker-soc';

export const stalkerCs: SaveGame = {
  id: 'stalker-cs',
  title: 'S.T.A.L.K.E.R.: Чистое небо',
  hint: 'Clear Sky (.sav): оригинал и OpenXRay',
  group: 'S.T.A.L.K.E.R.',
  icon: '🌫️',
  status: 'beta',
  extensions: ['sav'],
  savesPath: 'папка savedgames игры',
  sniff: savSniff,
  open: (input) => openSav(input, 'stalker-cs'),
  i18n: { messages: STALKER_MESSAGES, en: { title: 'S.T.A.L.K.E.R.: Clear Sky', hint: 'Clear Sky (.sav): original and OpenXRay', savesPath: 'the game’s savedgames folder' } },
};

export default stalkerCs;
