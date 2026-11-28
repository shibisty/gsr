# @gsrjs/skyrimse

Skyrim Special Edition / Anniversary Edition saves (`.ess` v12, LZ4 / zlib).

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/skyrimse
deno add jsr:@gsrjs/skyrimse
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { skyrimse } from '@gsrjs/skyrimse';

const registry = createRegistry([skyrimse]);
const doc = await registry.open({ name: 'quicksave.ess', bytes });
console.log(doc.title, doc.summary);
```

## License

MIT
