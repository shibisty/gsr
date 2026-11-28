// Асинхронные zlib-упаковка и распаковка через CompressionStream (браузер, Node ≥ 18).

async function pipe(u8: Uint8Array, stream: TransformStream<Uint8Array, Uint8Array>): Promise<Uint8Array> {
  const s = new Blob([u8 as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(s).arrayBuffer());
}
/** Распаковать zlib-поток ('deflate' в терминах CompressionStream). */
export const zlibDecompress = (u8: Uint8Array): Promise<Uint8Array> => pipe(u8, new DecompressionStream('deflate') as TransformStream<Uint8Array, Uint8Array>);
/** Упаковать в zlib-поток. */
export const zlibCompress = (u8: Uint8Array): Promise<Uint8Array> => pipe(u8, new CompressionStream('deflate') as TransformStream<Uint8Array, Uint8Array>);
