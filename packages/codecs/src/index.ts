/**
 * Decompressors and compressors used by save formats: LZ4 (block and frame), deflate / zlib (sync inflate, async CompressionStream), LZO1X, and the `GSVPACK1` data pack format.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { lz4Block, zlibInflate } from '@gsrjs/codecs';
 *
 * const body = lz4Block(compressed, uncompressedSize);
 * ```
 *
 * @module
 */
// @gsrjs/codecs — распаковщики и упаковщики, общие для нескольких движков.
export { lz4Block, lz4Frame, lz4Compress } from './lz4';
export { inflateRaw, zlibInflate } from './inflate';
export { zlibCompress, zlibDecompress } from './stream';
export { lzo1x, lzo1xStore } from './lzo';
export { encodePack, decodePack } from './pack';
