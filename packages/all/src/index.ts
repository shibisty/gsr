/**
 * All supported games in one list: `createRegistry(allGames)`.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { allGames } from '@gsrjs/all';
 *
 * const doc = await createRegistry(allGames).open({ name: file.name, bytes });
 * console.log(doc.game, doc.title);
 * ```
 *
 * @module
 */
// @gsrjs/all — все поддерживаемые игры одним списком: createRegistry(allGames).
import type { SaveGame } from '@gsrjs/core';
import { fallout3 } from '@gsrjs/fallout3';
import { falloutnv } from '@gsrjs/falloutnv';
import { skyrim } from '@gsrjs/skyrim';
import { skyrimse } from '@gsrjs/skyrimse';
import { stalkerCop } from '@gsrjs/stalker-cop';
import { stalkerCs } from '@gsrjs/stalker-cs';
import { stalkerSoc } from '@gsrjs/stalker-soc';
import { vtmb } from '@gsrjs/vtmb';
import { penumbraOverture } from '@gsrjs/penumbra-overture';
import { penumbraBlackPlague } from '@gsrjs/penumbra-black-plague';
import { penumbraRequiem } from '@gsrjs/penumbra-requiem';
import { amnesiaTdd } from '@gsrjs/amnesia-tdd';
import { amnesiaAmfp } from '@gsrjs/amnesia-amfp';

export const allGames: SaveGame[] = [skyrim, skyrimse, fallout3, falloutnv, stalkerSoc, stalkerCs, stalkerCop, vtmb, penumbraOverture, penumbraBlackPlague, penumbraRequiem, amnesiaTdd, amnesiaAmfp];
export { fallout3, falloutnv, skyrim, skyrimse, stalkerCop, stalkerCs, stalkerSoc, vtmb, penumbraOverture, penumbraBlackPlague, penumbraRequiem, amnesiaTdd, amnesiaAmfp };
export default allGames;
