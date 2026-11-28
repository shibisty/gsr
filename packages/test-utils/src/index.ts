// @gsrjs/test-utils — построители синтетических сохранений и эталонные данные для тестов (не публикуется).
export * from './ess';
export * from './fos';
export * from './xray';
export * from './lzo-vectors';
export * from './esm';

export const b64 = (s: string): Uint8Array => Uint8Array.from(Buffer.from(s, 'base64'));
export * from './hpl';
export * from './idtech';
