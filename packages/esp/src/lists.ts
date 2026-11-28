// Списки, общие для сейвов Bethesda: порядок загрузки плагинов и глобальные блоки.
import { tr, type ListBlock } from '@gsrjs/core';
import { pluginLabel } from './refid';

export function pluginLists(plugins: readonly string[], light: readonly string[] = []): ListBlock[] {
  const out: ListBlock[] = [{ id: 'plugins', title: tr('bgs.plugins', { n: plugins.length }), columns: [tr('bgs.col.index'), tr('bgs.col.plugin')], rows: plugins.map((p, i) => [pluginLabel(i, false), p]) }];
  if (light.length) out.push({ id: 'lightPlugins', title: tr('bgs.lightPlugins', { n: light.length }), columns: [tr('bgs.col.index'), tr('bgs.col.plugin')], rows: light.map((p, i) => [pluginLabel(i, true), p]) });
  return out;
}

export function globalList(groups: readonly { table: string; blocks: readonly { type: number; data: Uint8Array }[] }[], names: Record<number, string> = {}): ListBlock {
  const rows = groups.flatMap((g) => g.blocks.map((b) => [g.table, b.type, names[b.type] ?? '?', b.data.length]));
  return { id: 'globals', title: tr('bgs.globals', { n: rows.length }), columns: [tr('bgs.col.table'), tr('bgs.col.type'), tr('bgs.col.name'), tr('bgs.col.size')], rows };
}
