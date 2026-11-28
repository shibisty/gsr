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
import { wolf3d } from '@gsrjs/wolf3d';
import { doom } from '@gsrjs/doom';
import { doom2 } from '@gsrjs/doom2';
import { quake } from '@gsrjs/quake';
import { quake2 } from '@gsrjs/quake2';
import { rtcw } from '@gsrjs/rtcw';
import { realrtcw } from '@gsrjs/realrtcw';
import { doom3 } from '@gsrjs/doom3';
import { doom3Bfg } from '@gsrjs/doom3-bfg';
import { quake4 } from '@gsrjs/quake4';

export const allGames: SaveGame[] = [skyrim, skyrimse, fallout3, falloutnv, stalkerSoc, stalkerCs, stalkerCop, vtmb, penumbraOverture, penumbraBlackPlague, penumbraRequiem, amnesiaTdd, amnesiaAmfp, wolf3d, doom, doom2, quake, quake2, rtcw, realrtcw, doom3, doom3Bfg, quake4];
export { fallout3, falloutnv, skyrim, skyrimse, stalkerCop, stalkerCs, stalkerSoc, vtmb, penumbraOverture, penumbraBlackPlague, penumbraRequiem, amnesiaTdd, amnesiaAmfp, wolf3d, doom, doom2, quake, quake2, rtcw, realrtcw, doom3, doom3Bfg, quake4 };
export default allGames;
