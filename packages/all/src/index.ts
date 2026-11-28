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

export const allGames: SaveGame[] = [skyrim, skyrimse, fallout3, falloutnv, stalkerSoc, stalkerCs, stalkerCop, vtmb];
export { fallout3, falloutnv, skyrim, skyrimse, stalkerCop, stalkerCs, stalkerSoc, vtmb };
export default allGames;
