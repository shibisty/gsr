# @gsrjs/fallout3

Fallout 3 saves (`.fos`): reading, the player, quests, editing and rebuilding the file, quest stage simulation. Fallout: New Vegas uses this code.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/fallout3
deno add jsr:@gsrjs/fallout3
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { fallout3 } from '@gsrjs/fallout3';

const registry = createRegistry([fallout3]);
const doc = await registry.open({ name: 'Save 1.fos', bytes });
console.log(doc.title, doc.summary);
```

## License

MIT
