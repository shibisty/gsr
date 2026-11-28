/**
 * Vampire: The Masquerade – Bloodlines saves (`.sav`, original and Unofficial Patch): the JSAV container, `.HL1` map state (symbol table, entities, Python section), the character (attributes, abilities, disciplines), quests, experience, inventory, e-mail, `G` story variables; built-in game data and plans of all 108 levels; editing stats, item counts and `G` variables.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { vtmb } from '@gsrjs/vtmb';
 *
 * const registry = createRegistry([vtmb]);
 * const doc = await registry.open({ name: 'autosave.sav', bytes });
 * console.log(doc.title, doc.summary);
 * ```
 *
 * @module
 */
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
