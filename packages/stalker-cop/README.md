# @gsrjs/stalker-cop

S.T.A.L.K.E.R.: Call of Pripyat saves (`.sav` / `.scop`, OpenXRay), the player from `.player.ltx`. The format code lives in `@gsrjs/stalker-soc`.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/stalker-cop
deno add jsr:@gsrjs/stalker-cop
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { stalkerCop } from '@gsrjs/stalker-cop';

const registry = createRegistry([stalkerCop]);
const doc = await registry.open({ name: 'quicksave.scop', bytes });
console.log(doc.title, doc.summary);
```

## License

MIT
