# @gsrjs/stalker-cs

S.T.A.L.K.E.R.: Clear Sky saves (`.sav`, original and OpenXRay). The format code lives in `@gsrjs/stalker-soc`.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/stalker-cs
deno add jsr:@gsrjs/stalker-cs
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { stalkerCs } from '@gsrjs/stalker-cs';

const registry = createRegistry([stalkerCs]);
const doc = await registry.open({ name: 'quicksave.sav', bytes });
console.log(doc.title, doc.summary);
```

## License

MIT
