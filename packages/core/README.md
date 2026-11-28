# @gsrjs/core

The core: the game module API (`SaveGame`), the universal save document model (`SaveDocument`: summary, stats, lists, entity tables, diagnostics, edit model, snapshot), the registry with format detection, binary reader/writer, world map and relief helpers, i18n.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/core
deno add jsr:@gsrjs/core
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { vtmb } from '@gsrjs/vtmb';

const doc = await createRegistry([vtmb]).open({ name: 'autosave.sav', bytes });
doc.edit?.set('attribute:strength', 5);
const edited = await doc.edit?.build();
```

## License

MIT
