# @gsrjs/stalker-soc

S.T.A.L.K.E.R.: Shadow of Chernobyl saves (`.sav`, original and OpenXRay): every ALife object class, registries (tasks, info portions, statistics), built-in game data (names, levels, relief), editing. Clear Sky and Call of Pripyat use this code.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/stalker-soc
deno add jsr:@gsrjs/stalker-soc
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { stalkerSoc } from '@gsrjs/stalker-soc';

const registry = createRegistry([stalkerSoc]);
const doc = await registry.open({ name: 'quicksave.sav', bytes });
console.log(doc.title, doc.summary);
```

## License

MIT
