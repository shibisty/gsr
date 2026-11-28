# @gsrjs/skyrim

The Elder Scrolls V: Skyrim (LE) saves (`.ess` v9): reading, header and Misc Stats editing, writing.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/skyrim
deno add jsr:@gsrjs/skyrim
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { skyrim } from '@gsrjs/skyrim';

const registry = createRegistry([skyrim]);
const doc = await registry.open({ name: 'quicksave.ess', bytes });
console.log(doc.title, doc.summary);
```

## License

MIT
