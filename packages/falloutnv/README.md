# @gsrjs/falloutnv

Fallout: New Vegas saves (`.fos`) with a built-in game data pack: world map with relief, location plans, item/perk/quest catalog, quest flow.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/falloutnv
deno add jsr:@gsrjs/falloutnv
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { falloutnv } from '@gsrjs/falloutnv';

const registry = createRegistry([falloutnv]);
const doc = await registry.open({ name: 'Save 1.fos', bytes });
console.log(doc.title, doc.summary);
```

## License

MIT
