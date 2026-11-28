/**
 * The core: the game module API (`SaveGame`), the universal save document model (`SaveDocument`: summary, stats, lists, entity tables, diagnostics, edit model, snapshot), the registry with format detection, binary reader/writer, world map and relief helpers, i18n.
 *
 * Part of gsr — Game Save Reader: https://github.com/shibisty/gsr
 *
 * ```ts
 * import { createRegistry } from '@gsrjs/core';
 * import { vtmb } from '@gsrjs/vtmb';
 *
 * const doc = await createRegistry([vtmb]).open({ name: 'autosave.sav', bytes });
 * doc.edit?.set('attribute:strength', 5);
 * const edited = await doc.edit?.build();
 * ```
 *
 * @module
 */
// @gsrjs/core — ядро: интерфейс модулей игр, модель открытого сохранения, реестр, двоичные утилиты, тексты.
export * from './binary';
export * from './text';
export * from './images';
export * from './model';
export * from './snapshot';
export * from './i18n';
export * from './plugin';
export * from './registry';
export * from './table';
export * from './edit';
export * from './map';
export * from './catalog';
export * from './relief';
