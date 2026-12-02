/**
 * Shared code of the HPL engine (Frictional Games: Penumbra, Amnesia): the cSerializeClass XML save tree with byte-exact value editing, the optional HPL2 CRC + zlib container, `.lang` language files.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { parseHplSave, HplEditor } from '@gsrjs/hpl';
 *
 * const save = parseHplSave(bytes);
 * const health = save.top.child('mPlayer')?.child('mfHealth');
 * const ed = new HplEditor(save);
 * if (health) ed.set(health, 100);
 * const edited = await ed.build();
 * ```
 *
 * @module
 */
// @gsrjs/hpl — общий код движка HPL: дерево сериализации сейвов, сжатый вид HPL2, языковые файлы.
export * from './serialize';
export * from './lang';
export * from './view';
export * from './data';
export * from './maps';
