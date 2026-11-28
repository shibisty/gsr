# @gsrjs/all

All supported games in one list: `createRegistry(allGames)`.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/all
deno add jsr:@gsrjs/all
```

## Usage

```ts
import { createRegistry } from '@gsrjs/core';
import { allGames } from '@gsrjs/all';

const doc = await createRegistry(allGames).open({ name: file.name, bytes });
console.log(doc.game, doc.title);
```

## License

MIT
