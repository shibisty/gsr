/**
 * RealRTCW saves (`.svg`, the 64-bit iortcw-based build), read with the `@gsrjs/rtcw` code: map, episode, skill, play time, the player (health, armor, weapons, ammo) from playerState_t; map entities are skipped because the build's structures differ.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { realrtcw } from '@gsrjs/realrtcw';
 *
 * const doc = await createRegistry([realrtcw]).open({ name: 'save1.svg', bytes });
 * console.log(doc.title);
 * ```
 *
 * @module
 */
// @gsrjs/realrtcw — RealRTCW на коде @gsrjs/rtcw.
import type { SaveGame } from '@gsrjs/core';
import { openRtcw, RTCW_MESSAGES, rtcwSniff } from '@gsrjs/rtcw';

export const realrtcw: SaveGame = {
  id: 'realrtcw',
  title: 'RealRTCW',
  hint: 'RealRTCW (.svg)',
  group: 'id Software',
  icon: '🪖',
  status: 'beta',
  extensions: ['svg'],
  savesPath: 'папка игры\\Main\\save\\*.svg (или Документы\\RealRTCW\\Main\\save)',
  sniff: (head) => (rtcwSniff(head) ? 59 : 0),
  open: async (input) => openRtcw(input, 'realrtcw'),
  i18n: { messages: RTCW_MESSAGES, en: { savesPath: 'game folder\\Main\\save\\*.svg (or Documents\\RealRTCW\\Main\\save)' } },
};

export default realrtcw;
