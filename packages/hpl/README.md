# @gsrjs/hpl

Shared code of the HPL engine (Frictional Games: Penumbra, Amnesia): the `cSerializeClass` XML save tree (`<class>`, `<var>`, `<container>`, type codes, wide strings), byte-exact editing of values (only the `val` text changes), the optional HPL2 form (CRC with key `0x12AD11A1` + zlib), `.lang` language files, the built-in data pack loader and shared document parts (table of all fields, edit fields, snapshot).

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/hpl
deno add jsr:@gsrjs/hpl
```

## Usage

```ts
import { parseHplSave, HplEditor } from '@gsrjs/hpl';

const save = parseHplSave(bytes);
const health = save.top.child('mPlayer')?.child('mfHealth');
const ed = new HplEditor(save);
if (health) ed.set(health, 100);
const edited = await ed.build();
```

Structural edits keep the rest of the file byte for byte too: `ed.append(list, { class: 'cLuxInventory_Item_SaveData', kids: [...] })` adds a node to a container (an empty `<container … />` is opened), `ed.remove(node)` deletes one. Level plans of a game (`hplMapsSource`, `hplLayer`, `hplLevelOf`, `hplToPlan`) and map objects (`HplMapObject`, `doc.extra.hplMap`) are shared by the Penumbra and Amnesia packages.

## About gsr

gsr (Game Save Reader) is a TypeScript library for reading, editing and writing game save files: a small core and one package per game. It runs in browsers, Web Workers, Deno, Node ≥ 20 and Bun; everything works locally, on bytes you pass in. The Game Save Viewer browser extension is built on it.

## All gsr packages

| Package | Contents |
|---|---|
| [`@gsrjs/core`](https://www.npmjs.com/package/@gsrjs/core) | The core: game module API, universal save document model, registry, binary reader/writer, edit model, i18n |
| [`@gsrjs/codecs`](https://www.npmjs.com/package/@gsrjs/codecs) | Decompressors and compressors: LZ4 (block, frame), deflate/zlib, LZO1X, data pack format |
| [`@gsrjs/esp`](https://www.npmjs.com/package/@gsrjs/esp) | Shared Bethesda code: RefID, .esm/.esp/.esl plugins, .strings, BSA, object names, changeForm table |
| [`@gsrjs/hpl`](https://www.npmjs.com/package/@gsrjs/hpl) | Shared HPL engine code (Frictional Games: Penumbra, Amnesia): cSerializeClass XML save tree, byte-exact value editing, HPL2 CRC + zlib container, .lang files |
| [`@gsrjs/all`](https://www.npmjs.com/package/@gsrjs/all) | All supported games in one list (createRegistry(allGames)) |
| [`@gsrjs/skyrim`](https://www.npmjs.com/package/@gsrjs/skyrim) | The Elder Scrolls V: Skyrim (LE) saves (.ess): reading, editing, writing |
| [`@gsrjs/skyrimse`](https://www.npmjs.com/package/@gsrjs/skyrimse) | Skyrim Special Edition / Anniversary Edition saves (.ess v12, LZ4/zlib) |
| [`@gsrjs/fallout3`](https://www.npmjs.com/package/@gsrjs/fallout3) | Fallout 3 saves (.fos): reading, editing, quest stage simulation |
| [`@gsrjs/falloutnv`](https://www.npmjs.com/package/@gsrjs/falloutnv) | Fallout: New Vegas saves (.fos) with built-in game data: world map, location plans, catalog, quest flow |
| [`@gsrjs/stalker-soc`](https://www.npmjs.com/package/@gsrjs/stalker-soc) | S.T.A.L.K.E.R. saves (.sav/.scop, original and OpenXRay): ALife objects, registries, built-in game data, editing |
| [`@gsrjs/stalker-cs`](https://www.npmjs.com/package/@gsrjs/stalker-cs) | S.T.A.L.K.E.R.: Clear Sky saves (.sav, original and OpenXRay) |
| [`@gsrjs/stalker-cop`](https://www.npmjs.com/package/@gsrjs/stalker-cop) | S.T.A.L.K.E.R.: Call of Pripyat saves (.sav/.scop, OpenXRay), player from .player.ltx |
| [`@gsrjs/vtmb`](https://www.npmjs.com/package/@gsrjs/vtmb) | Vampire: The Masquerade – Bloodlines saves (.sav, original and Unofficial Patch): character, quests, inventory, Python globals, level maps, editing |
| [`@gsrjs/penumbra-overture`](https://www.npmjs.com/package/@gsrjs/penumbra-overture) | Penumbra: Overture saves (.sav): player, inventory, notebook, script variables, visited maps and their objects, editing |
| [`@gsrjs/penumbra-black-plague`](https://www.npmjs.com/package/@gsrjs/penumbra-black-plague) | Penumbra: Black Plague saves (.sav), on the Penumbra: Overture code |
| [`@gsrjs/penumbra-requiem`](https://www.npmjs.com/package/@gsrjs/penumbra-requiem) | Penumbra: Requiem saves (.sav), on the Penumbra: Overture code |
| [`@gsrjs/amnesia-tdd`](https://www.npmjs.com/package/@gsrjs/amnesia-tdd) | Amnesia: The Dark Descent saves (.sav): player, inventory, journal, global and map variables, visited maps and their objects, editing |
| [`@gsrjs/amnesia-amfp`](https://www.npmjs.com/package/@gsrjs/amnesia-amfp) | Amnesia: A Machine for Pigs saves (.sav), on the Amnesia: The Dark Descent code |
| [`@gsrjs/wolf3d`](https://www.npmjs.com/package/@gsrjs/wolf3d) | Wolfenstein 3D saves (SAVEGAM?.WL6, DOS): floor, score, lives, health, ammo, keys, kill/secret/treasure counts, actors, items, doors, editing with checksum |
| [`@gsrjs/doom`](https://www.npmjs.com/package/@gsrjs/doom) | The Ultimate Doom saves (.dsg, DOS v1.9 and Doom Legacy): map, skill, player, weapons, ammo, keys, things, level map from the WADs, editing |
| [`@gsrjs/doom2`](https://www.npmjs.com/package/@gsrjs/doom2) | Doom II, Final Doom, NRFTL and Master Levels saves (.dsg, DOS v1.9 and Doom Legacy), on the The Ultimate Doom code |
| [`@gsrjs/quake`](https://www.npmjs.com/package/@gsrjs/quake) | Quake saves (.sav, text v5): level, skill, kills, secrets, player, items, ammo, runes, QuakeC globals, level entities, level maps with objects, editing |
| [`@gsrjs/quake2`](https://www.npmjs.com/package/@gsrjs/quake2) | Quake II saves (3.20 save slot: game.ssv, server.ssv, <map>.sav): player, inventory, help computer, skill, map counters, entities, level maps with objects, editing |
| [`@gsrjs/rtcw`](https://www.npmjs.com/package/@gsrjs/rtcw) | Return to Castle Wolfenstein saves (.svg, single player): map, skill, play time, player, weapons, ammo, map entities, editing |
| [`@gsrjs/realrtcw`](https://www.npmjs.com/package/@gsrjs/realrtcw) | RealRTCW saves (.svg, 64-bit build), on the Return to Castle Wolfenstein code |
| [`@gsrjs/doom3`](https://www.npmjs.com/package/@gsrjs/doom3) | Doom 3 and Resurrection of Evil saves (.save): map, version, player data carried between maps, object list (read-only) |
| [`@gsrjs/doom3-bfg`](https://www.npmjs.com/package/@gsrjs/doom3-bfg) | DOOM 3: BFG Edition saves (gamedata.save, game.details): episode, map, difficulty, play time, object list (read-only), on the Doom 3 code |
| [`@gsrjs/quake4`](https://www.npmjs.com/package/@gsrjs/quake4) | Quake 4 saves (.save): map, version, player data, object list (read-only), on the Doom 3 code |

## License

MIT
