// @gsrjs/vtmb — Vampire: The Masquerade – Bloodlines: сохранения .sav (оригинал и Unofficial Patch).
import type { SaveGame } from '@gsrjs/core';
import { openVtmb } from './document';
import { savSniff } from './format';
import { MESSAGES } from './messages';

export const vtmb: SaveGame = {
  id: 'vtmb',
  title: 'Vampire: The Masquerade – Bloodlines',
  hint: 'Bloodlines (.sav): оригинал и Unofficial Patch',
  group: 'Vampire: The Masquerade',
  icon: '🦇',
  status: 'beta',
  extensions: ['sav'],
  savesPath: 'Vampire\\SAVE или Unofficial_Patch\\save в папке игры',
  sniff: (head) => savSniff(head),
  open: openVtmb,
  theme: 'blood',
  i18n: { messages: MESSAGES, en: { title: 'Vampire: The Masquerade – Bloodlines', hint: 'Bloodlines (.sav): original and Unofficial Patch', savesPath: 'Vampire\\SAVE or Unofficial_Patch\\save in the game folder' } },
};

export * from './format';
export * from './pickle';
export * from './data';
export * from './player';
export * from './maps';
export { openVtmb, type VtmbExtra } from './document';
export { MESSAGES as VTMB_MESSAGES } from './messages';
export default vtmb;
