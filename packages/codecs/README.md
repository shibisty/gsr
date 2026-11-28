# @gsrjs/codecs

Decompressors and compressors used by save formats: LZ4 (block and frame), deflate / zlib (sync inflate, async CompressionStream), LZO1X, and the `GSVPACK1` data pack format.

Part of [gsr — Game Save Reader](https://github.com/shibisty/gsr): see the [repository README](https://github.com/shibisty/gsr#readme) and [docs/ARCHITECTURE.md](https://github.com/shibisty/gsr/blob/main/docs/ARCHITECTURE.md).

```sh
npm i @gsrjs/codecs
deno add jsr:@gsrjs/codecs
```

## Usage

```ts
import { lz4Block, zlibInflate } from '@gsrjs/codecs';

const body = lz4Block(compressed, uncompressedSize);
```

## License

MIT
