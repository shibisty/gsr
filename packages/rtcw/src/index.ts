/**
 * Return to Castle Wolfenstein saves (`.svg`, single player, save version 13–18): map, episode, skill, play and level time, the player (health, armor, weapons, ammo and clips, position), every map entity with its AI and script names; editing of health, armor, ammo and clips (RLE blocks are re-encoded). RealRTCW saves use this code.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { rtcw } from '@gsrjs/rtcw';
 *
 * const doc = await createRegistry([rtcw]).open({ name: 'save1.svg', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
// @gsrjs/rtcw — Return to Castle Wolfenstein (SP), сейв по src/game/g_save.c. RealRTCW берёт код отсюда.
import type { SaveGame } from '@gsrjs/core';
import { openRtcw } from './document';
import { MESSAGES } from './messages';
import { rtcwSniff } from './save';

export const rtcw: SaveGame = {
  id: 'rtcw',
  title: 'Return to Castle Wolfenstein',
  hint: 'RTCW (.svg, одиночная игра)',
  group: 'id Software',
  icon: '🏰',
  status: 'beta',
  extensions: ['svg'],
  savesPath: 'папка игры\\Main\\save\\*.svg',
  sniff: (head) => (rtcwSniff(head) ? 60 : 0),
  open: async (input) => openRtcw(input, 'rtcw'),
  i18n: { messages: MESSAGES, en: { hint: 'RTCW (.svg, single player)', savesPath: 'game folder\\Main\\save\\*.svg' } },
};

export { openRtcw, type RtcwGame } from './document';
export * from './save';
export { MESSAGES as RTCW_MESSAGES, RTCW_WEAPONS } from './messages';
export default rtcw;
