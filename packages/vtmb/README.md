# @gsrjs/vtmb

Vampire: The Masquerade – Bloodlines saves (`.sav`, original and Unofficial Patch): the JSAV container, `.HL1` map state (symbol table, entities, Python section), the character (attributes, abilities, disciplines), quests, experience, inventory, e-mail, `G` story variables; built-in game data and plans of all 108 levels; editing stats, item counts and `G` variables.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/vtmb
deno add jsr:@gsrjs/vtmb
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { vtmb } from '@gsrjs/vtmb';

const registry = createRegistry([vtmb]);
const doc = await registry.open({ name: 'autosave.sav', bytes });
console.log(doc.title, doc.summary);
```

## License

MIT
