# gsr — Game Save Reader

[![Patreon](https://c5.patreon.com/external/logo/become_a_patron_button.png)](https://www.patreon.com/cw/shibisty)

A TypeScript library for reading, editing and writing game save files: a small core and one package per game. It runs in the browser, in a Web Worker and in Node ≥ 20. The Game Save Viewer browser extension (Chrome / Firefox), a separate `ext-gs` repository, is built on this library.

Packages are published under the `@gsrjs` scope on [npm](https://www.npmjs.com/org/gsrjs) and on [JSR](https://jsr.io/@gsrjs) (Deno, Bun, Node).

A save is unique to a game, so the package unit is the game, not the engine: one package = one `SaveGame`, and the game `id` equals the package name (`@gsrjs/vtmb` → `vtmb`). When several games share a format, the parsing code lives in the package of the first game of that format and the others take it from there (`@gsrjs/skyrimse` → `@gsrjs/skyrim`, `@gsrjs/falloutnv` → `@gsrjs/fallout3`, `@gsrjs/stalker-cs` / `-cop` → `@gsrjs/stalker-soc`, `@gsrjs/penumbra-black-plague` / `-requiem` → `@gsrjs/penumbra-overture`, `@gsrjs/amnesia-amfp` → `@gsrjs/amnesia-tdd`, `@gsrjs/doom2` → `@gsrjs/doom`, `@gsrjs/realrtcw` → `@gsrjs/rtcw`, `@gsrjs/doom3-bfg` / `@gsrjs/quake4` → `@gsrjs/doom3`); code shared by a whole engine has its own package (`@gsrjs/esp` for Bethesda, `@gsrjs/hpl` for Frictional Games).

```sh
npm i @gsrjs/core @gsrjs/vtmb             # npm
deno add jsr:@gsrjs/core jsr:@gsrjs/vtmb  # Deno / JSR
```

```ts
import { createRegistry } from '@gsrjs/core';
import { allGames } from '@gsrjs/all';

const registry = createRegistry(allGames);
const doc = await registry.open({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
console.log(doc.game, doc.title);          // 'vtmb', 'Alexa · Ventrue · Santa Monica (Hub) · 01:18'
for (const row of doc.summary) console.log(row.label, row.value);

// editing: fields with ranges, then a rebuilt file
doc.edit?.set('attribute:strength', 5);
const bytes = await doc.edit?.build();
```

## Packages

### Foundation

| Package | Contents |
|---|---|
| `@gsrjs/core` | game module API (`SaveGame`), save document model (`SaveDocument`), registry and detection, binary reader/writer, edit model, snapshots and diffs, world maps and relief, i18n |
| `@gsrjs/codecs` | LZ4, deflate / zlib, LZO1X, the `GSVPACK1` data pack format |
| `@gsrjs/esp` | shared Bethesda code: RefID, plugins, `.strings`, BSA, names, changeForms, world/plan reading, quest flow, script bytecode |
| `@gsrjs/hpl` | shared HPL engine code (Frictional Games): `cSerializeClass` XML save tree with byte-exact editing, HPL2 CRC + zlib form, `.lang` files |
| `@gsrjs/all` | every game: `allGames` |

### Games

| Package | Game | Format |
|---|---|---|
| `@gsrjs/skyrim` | The Elder Scrolls V: Skyrim (LE) | `.ess` v9 |
| `@gsrjs/skyrimse` | Skyrim Special / Anniversary Edition | `.ess` v12 (LZ4 / zlib) |
| `@gsrjs/fallout3` | Fallout 3 | `.fos` |
| `@gsrjs/falloutnv` | Fallout: New Vegas (built-in map, plans, catalog) | `.fos` |
| `@gsrjs/stalker-soc` | S.T.A.L.K.E.R.: Shadow of Chernobyl (built-in data) | `.sav` (original, OpenXRay) |
| `@gsrjs/stalker-cs` | S.T.A.L.K.E.R.: Clear Sky | `.sav` |
| `@gsrjs/stalker-cop` | S.T.A.L.K.E.R.: Call of Pripyat | `.sav` / `.scop` + `.player.ltx` |
| `@gsrjs/vtmb` | Vampire: The Masquerade – Bloodlines (built-in data and level maps) | `.sav` (original, Unofficial Patch) |
| `@gsrjs/penumbra-overture` | Penumbra: Overture (built-in texts) | `.sav` (HPL1 XML) |
| `@gsrjs/penumbra-black-plague` | Penumbra: Black Plague | `.sav` (HPL1 XML) |
| `@gsrjs/penumbra-requiem` | Penumbra: Requiem | `.sav` (HPL1 XML) |
| `@gsrjs/amnesia-tdd` | Amnesia: The Dark Descent (built-in texts, en/ru) | `.sav` (HPL2 XML, also CRC + zlib) |
| `@gsrjs/amnesia-amfp` | Amnesia: A Machine for Pigs | `.sav` (HPL2 XML) |
| `@gsrjs/wolf3d` | Wolfenstein 3D | `SAVEGAM?.WL6` (DOS) |
| `@gsrjs/doom` | The Ultimate Doom (map geometry of all WADs built in) | `.dsg` (DOS v1.9, Doom Legacy 1.3x) |
| `@gsrjs/doom2` | Doom II, Final Doom, No Rest for the Living, Master Levels | `.dsg` (DOS v1.9, Doom Legacy 1.3x) |
| `@gsrjs/quake` | Quake (level plans built in) | `.sav` (text v5) |
| `@gsrjs/quake2` | Quake II (level plans built in) | `game.ssv`, `server.ssv`, `<map>.sav` (3.20) |
| `@gsrjs/rtcw` | Return to Castle Wolfenstein | `.svg` (single player, v13–18) |
| `@gsrjs/realrtcw` | RealRTCW | `.svg` (header and player) |
| `@gsrjs/doom3` | Doom 3, Resurrection of Evil (level plans built in) | `.save` (read-only) |
| `@gsrjs/doom3-bfg` | DOOM 3: BFG Edition | `gamedata.save`, `game.details` (read-only) |
| `@gsrjs/quake4` | Quake 4 | `.save` (header, read-only) |

### What each game shows

What a save document holds for every game (`SaveDocument`: summary, stats, lists, tables, character, map data in `extra`) and what can be edited. ✅ — yes, ◐ — partly (see the note), — — no.

| Game | Save files | Player | Inventory | Quests, journal | World, map | Screenshot | Built-in data | Editing |
|---|---|---|---|---|---|---|---|---|
| Skyrim (LE) | `.ess` | ◐ name, race, sex, level and experience, location, game date, position, Misc Stats | — | — | ◐ plugins, global data | ✅ | — | ◐ header (name, level, race, sex, location, experience), Misc Stats |
| Skyrim SE / AE | `.ess` (LZ4 / zlib) | ◐ as Skyrim LE | — | — | ◐ plugins (with light plugins), global data | ✅ | — | ◐ header, Misc Stats |
| Fallout 3 | `.fos` | ✅ S.P.E.C.I.A.L., skills, limbs, karma, Misc Stats | ✅ | ✅ quest stages and objectives | ◐ changeForms, plugins | ✅ | — (names from the user's `Data` folder) | — |
| Fallout: New Vegas | `.fos` | ✅ as Fallout 3 + reputations, challenges | ✅ player and companions | ✅ stages, objectives, quest tree, playing quests through by stages | ✅ Mojave map with relief, 460 location plans, markers | ✅ | ✅ items, perks, quests, scripts, maps | ✅ stats, items (add), map markers, name, sex, quests by stages |
| S.T.A.L.K.E.R.: Shadow of Chernobyl | `.sav` (original, OpenXRay) | ✅ money, rank, reputation, health, faction, PDA stats | ✅ with condition and ammo | ✅ tasks, info portions, encyclopedia, task tree | ✅ level maps from the AI grid, floors, NPCs, stashes, NPC logic | ✅ | ✅ strings, items, profiles, tasks, stashes, relief | ✅ stats, items (add), tasks, info portions, stashes, script variables |
| S.T.A.L.K.E.R.: Clear Sky | `.sav` | ✅ as Shadow of Chernobyl | ✅ | ✅ tasks by info portions | ✅ level maps, stashes (view) | ✅ | ✅ | ✅ stats, items, task conditions, script variables |
| S.T.A.L.K.E.R.: Call of Pripyat | `.sav` / `.scop` + `.player.ltx` | ✅ as Shadow of Chernobyl | ✅ | ✅ tasks, giving tasks | ✅ level maps, stashes | ✅ | ✅ | ✅ stats, items, tasks, stashes, `.player.ltx` |
| Vampire: The Masquerade – Bloodlines | `.sav` (original, Unofficial Patch) | ✅ clan, background, attributes, abilities, disciplines, blood, humanity, experience, feats | ✅ with descriptions | ✅ quests with stage and journal entry, read e-mail | ✅ level maps with floors, entities of every visited map | — | ✅ texts, clans, items, 108 level maps | ✅ attributes, abilities, disciplines, experience, blood, items, story variables |
| Penumbra: Overture | `.sav` (HPL1 XML) | ✅ health, flashlight power, light, position | ✅ with descriptions, quick slots | ✅ notes with texts, to do list | ✅ level plans (25 levels, built-in) with the player, enemies, items, keys, notes, doors, exits; every visited map with its objects | — | ✅ English texts, item catalog | ✅ health, power, difficulty, time, item counts, script variables; unlock doors, disable enemies, pick up items from the map, add items from the catalog (into a free slot) |
| Penumbra: Black Plague | `.sav` (HPL1 XML) | ✅ as Overture | ✅ | ✅ | ◐ objects of every visited map (no level plans yet) | — | ✅ English texts | ✅ as Overture, without the item catalog |
| Penumbra: Requiem | `.sav` (HPL1 XML) | ✅ as Overture | ✅ | ✅ | ◐ objects of every visited map (no level plans yet) | — | ✅ English texts | ✅ as Overture, without the item catalog |
| Amnesia: The Dark Descent | `.sav` (HPL2 XML, also CRC + zlib) | ✅ health, sanity, lamp oil, tinderboxes, position, hard mode | ✅ | ✅ notes, diaries, quests | ✅ level plans (37 levels incl. Justine, built-in) with the player, enemies, items, keys, notes, doors, level doors; completion | — (the `.jpg` next to the save is not read) | ✅ English and Russian texts, item and note catalog | ✅ player values, hard mode, items, script variables; unlock doors, disable enemies, pick up items, add items (stacked like the game, tinderboxes and coins to the player), complete quests, add missing notes |
| Amnesia: A Machine for Pigs | `.sav` (HPL2 XML) | ✅ health, infection, position | ✅ | ✅ notes, diaries, quests | ✅ as The Dark Descent (16 levels) | — | ✅ English and Russian texts, item and note catalog | ✅ as The Dark Descent |
| Wolfenstein 3D | `SAVEGAM?.WL6` (DOS) | ✅ floor, score, lives, health, ammo, keys, weapons, kill / secret / treasure counts | ◐ weapons, keys | ◐ finished floor ratios | ◐ actors, items left, doors (tables) | — | — | ✅ with the checksum recomputed |
| The Ultimate Doom | `.dsg` (DOS v1.9; Doom Legacy 1.3x) | ✅ health, armor, kills, items, secrets, position | ✅ weapons, ammo and limits, keys, power-ups (Legacy: weapons, ammo) | — | ✅ level map from the WAD geometry, drawn like the automap (lines the player has seen are marked), with the player, monsters alive and dead, items, keys, key doors, exits; all things, sector specials | — | ✅ map names, geometry of every map (Doom, Doom II, TNT, Plutonia, NRFTL, Master Levels) | ✅ player, weapons, ammo, keys, cheats, skill, position (move to an item); remove monsters and items, pick items up, unlock key doors |
| Doom II, Final Doom | `.dsg` (DOS v1.9; Doom Legacy 1.3x) | ✅ as Doom | ✅ | — | ✅ as Doom (the map set is told by the world size or the things the save refers to) | — | ✅ as Doom | ✅ as Doom |
| Quake | `.sav` (text v5) | ✅ health, armor, weapon, kills, secrets, runes, position | ✅ weapons, ammo, keys, power-ups | — | ✅ level plans (79 maps: id1, Scourge of Armagon, Dissolution of Eternity, Dimension of the Past; built-in) with the player, monsters, items, keys, locked doors, exits, teleports; every edict with its fields, QuakeC globals | — | ✅ level plans | ✅ player, items, skill, runes, position (move to an object); remove monsters and items, pick items up (moved into the player — the game applies the pickup), unlock key doors |
| Quake II | `game.ssv`, `server.ssv`, `<map>.sav` | ✅ health, weapon, name | ✅ all items, ammo limits | ◐ help computer messages | ✅ level plans (72 maps: base game, The Reckoning, Ground Zero; built-in) with the player, monsters (alive, dead), items, keys, doors, exits of every map in the slot; kills, secrets, goals, map entities | — | ✅ level plans | ✅ inventory, health, skill, position; remove monsters and items, pick items up — each change in its own slot file, saved together |
| Return to Castle Wolfenstein | `.svg` (v13–18) | ✅ health, armor, weapon, position, play time | ✅ weapons with ammo and clips | — | ◐ map entities with AI and script names (table) | — | — | ✅ health, armor, ammo, clips |
| RealRTCW | `.svg` | ◐ health, armor, weapon, position | ✅ weapons with ammo and clips | — | — | — | — | — |
| Doom 3, Resurrection of Evil | `.save` + `.txt` | ◐ armor, data carried between maps, player position | ✅ weapons, ammo, items, PDAs, videos, e-mails | — | ✅ level plan (built-in, all maps) with the player, monsters (alive, killed, not spawned), people, items, doors, places, exit; object list by class (RoE entities carry the _D3XP fields) | — | ✅ level plans | — |
| DOOM 3: BFG Edition | `gamedata.save`, `gamedata.strings`, `game.details` | ◐ episode, difficulty, play time | — | — | ◐ map and location, level plan with objects (not yet checked on real saves), object list by class | — | ✅ level plans (incl. The Lost Mission) | — |
| Quake 4 | `.save` | ◐ armor, data carried between maps | ✅ weapons, ammo | — | ◐ object list by class | — | — | — |

Every game also has a snapshot (`doc.snapshot()`) for comparing two saves with `diffSnapshots`. Quake II and DOOM 3: BFG Edition keep one save in several files: open any of them and pass the others as `companions`.

Built-in game data (names, maps, catalogs) ships in each game package as `data/*.gsvpack` and is loaded lazily with `fetch(new URL('../data/…', import.meta.url))`; it is built from the game files by the scripts in `tools/`. The build keeps that expression as is (Vite library mode would inline the file as base64), so an application bundler (Vite, webpack 5, esbuild with a file loader) copies the data file into the app as an asset; without a bundler the URL points into the installed package.

## Repository layout

```
gsr/
  packages/
    core/  codecs/  esp/  hpl/  all/  test-utils/
    skyrim/  skyrimse/  fallout3/  falloutnv/  stalker-soc/  stalker-cs/  stalker-cop/  vtmb/
    penumbra-overture/  penumbra-black-plague/  penumbra-requiem/  amnesia-tdd/  amnesia-amfp/
    wolf3d/  doom/  doom2/  quake/  quake2/  rtcw/  realrtcw/  doom3/  doom3-bfg/  quake4/
  scripts/             build-package.mjs (one package), build-packages.mjs (all, by dependency),
                       publish-packages.mjs (npm), jsr-config.mjs (deno.json for JSR), jsr-publish.mjs (JSR in batches)
  deno.json            Deno workspace for JSR (generated, like packages/*/deno.json)
  tools/               builders of the built-in data packs: fnv-pack, soc-pack, vtmb-pack (+ maps.py, Python/numpy), hpl-pack, doom3-pack, quake-pack (Python/numpy, straight from the .pak files), doom-maps (map geometry from the WADs), fnv-scan
  docs/ARCHITECTURE.md design: layers, the game module API, the document model
  docs/VERSIONING.md   snapshots and save history
  tsconfig.base.json   shared TypeScript settings (customConditions: gsr-source)
  vite.config.ts       Vite/vite-node: packages from sources
  vitest.config.ts     tests of every package
```

Commands (Node.js ≥ 20.19):

```sh
npm install          # links the workspace packages: node_modules/@gsrjs/* -> packages/*
npm run typecheck
npm test             # Vitest across all packages
npm run build        # each package separately, in dependency order: packages/*/dist
npm run check        # everything together
```

Tests on real saves are skipped unless a folder is given: `GSV_FNV_SAVES`, `GSV_FNV_DATA`, `GSV_SOC_SAVES`, `GSV_CS_SAVES`, `GSV_COP_SAVES`, `GSV_VTMB_SAVES` (several folders separated by `;`).

### Development and build

- The first condition in every package's `exports` is `gsr-source` → `src/*.ts`. `tsconfig.base.json`, `vite.config.ts` and `vitest.config.ts` enable it, so during development and in tests packages are taken straight from sources, without a build. An application that uses the packages from a working copy (like `ext-gs`) enables the same condition in its Vite (`resolve.conditions: ['gsr-source', ...]`) and `tsconfig` (`customConditions`).
- `npm run build` builds every publishable package: per-file ES modules (Vite, `preserveModules`, other `@gsrjs/*` are external) and `.d.ts` (tsc against the neighbours' `dist`). A published package ships `dist`, `data` (if any), `README.md` and `LICENSE`.
- Package sources import other packages only by name.

## License

MIT — [LICENSE](LICENSE).

## Versions

All packages are released together under one version, starting with `0.1.0`.

Releasing (requires rights to the `gsrjs` npm organization):

```sh
npm login
npm run release:dry   # build and a dry-run publish: what goes into each package
npm run release       # types, tests, build and publishing of every package in dependency order
```

`scripts/publish-packages.mjs` skips versions already in the registry, so after a failure (for example an expired 2FA code) it can be run again. Arguments are passed to `npm publish`: `npm run release -- --otp=123456`. A new version: bump `version` in every `packages/*/package.json` and in the `^…` dependencies between them, then `npm run jsr:config`. While the version is `0.x`, a minor version may break the API.

### JSR (Deno)

JSR publishes the TypeScript sources (`src`, plus `data`), not `dist`: Deno, Bun and Node with `npx jsr` take them as they are, and JSR generates `.d.ts` and documentation itself. `packages/*/deno.json` and the root `deno.json` workspace are generated from `package.json` (name, version, description, `exports` with the `gsr-source` condition) — after changing them run `npm run jsr:config` and commit the result.

```sh
npm run jsr:config    # regenerate deno.json
npm run jsr:dry       # check: types, "slow types" (an explicit type on every export), the file list of each package
npm run jsr:publish   # types, tests and publishing (asks to sign in to jsr.io in the browser)
npm run jsr:meta      # package settings on jsr.io: description, readme source, runtimes (JSR_TOKEN=…; --github links the repository)
```

`deno publish` does not take the package description from `deno.json`: on JSR it is a package setting. `scripts/jsr-meta.mjs` sets it from `package.json` (without the `gsr:` prefix, ≤ 250 characters) through the management API, together with `readmeSource: readme` (the package page shows `README.md`), runtime compatibility (browser, Deno, Node, Bun) and, with `--github`, the linked `shibisty/gsr` repository. It needs a personal access token of a scope member (jsr.io → account → Tokens): `JSR_TOKEN=… npm run jsr:meta`; `-- --dry-run` prints the requests, `-- --only core,vtmb` limits the packages. Every package entry point also has a module doc (`@module` JSDoc) with an example, which JSR shows on the docs page.

`deno` comes as a devDependency (`npx deno …`). `scripts/jsr-publish.mjs` asks jsr.io what is already there, takes the unpublished packages in dependency order (JSR lets a scope create at most 20 new packages a week, `--max N`; gsr has 28), narrows the workspace to them for the run (already published packages come from JSR) and prints what is left. Arguments after `--` go to `deno publish`: `node scripts/jsr-publish.mjs -- --dry-run`. The public API must not use "slow types": exported functions need a return type, exported constants and class fields a type. Sources import without extensions; `deno publish` rewrites such imports to real paths (`unstable: ["sloppy-imports"]` in `deno.json`).

Before the first publication the scope must exist on jsr.io: create `@gsrjs` at [jsr.io/new](https://jsr.io/new); for every package that does not exist yet `deno publish` prints a link to create it and waits. Publishing from GitHub Actions without a token: link each package to the `shibisty/gsr` repository in its settings on jsr.io, then the `JSR` workflow (`.github/workflows/jsr.yml`, run manually or on a `v*` tag) publishes with provenance.

[![Patreon](https://c5.patreon.com/external/logo/become_a_patron_button.png)](https://www.patreon.com/cw/shibisty)

If this project helps you, consider supporting its development on Patreon ❤️
