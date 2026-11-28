// Общая для сейвов Bethesda таблица changeForms: тип, FormID, название из плагинов, флаги, размер, hex-дамп данных.
import { lz4Block, zlibInflate } from '@gsrjs/codecs';
import { hex8, hexdump, simpleTable, sha256, tr, type EntityTable, type SnapshotEntity } from '@gsrjs/core';
import type { ChangeForm } from './refid';
import type { NameDB } from './names';

export interface ChangeFormRow { i: number; c: ChangeForm; id: number }

/** Данные changeForm в распакованном виде: len2 > 0 — внутри сжато (пробуем LZ4, затем zlib). */
export function decodeChangeForm(cf: ChangeForm): { data: Uint8Array; how: 'raw' | 'lz4' | 'zlib' | 'packed' } {
  if (!cf.len2) return { data: cf.data, how: 'raw' };
  try { return { data: lz4Block(cf.data, cf.len2), how: 'lz4' }; } catch { /* не LZ4 */ }
  try { const d = zlibInflate(cf.data, cf.len2); if (d.length === cf.len2) return { data: d, how: 'zlib' }; } catch { /* не zlib */ }
  return { data: cf.data, how: 'packed' };
}

export function changeFormTable(rows: readonly ChangeFormRow[], typeName: (t: number) => string, names: () => NameDB | null): EntityTable & { invalidate(): void } {
  const counts = new Map<number, number>();
  for (const r of rows) counts.set(r.c.type, (counts.get(r.c.type) ?? 0) + 1);
  return simpleTable({
    id: 'changeForms',
    title: tr('bgs.cf.title'),
    columns: [
      { key: 'i', title: '#', num: true }, { key: 'type', title: tr('bgs.cf.type') }, { key: 'formId', title: 'FormID', mono: true },
      { key: 'name', title: tr('bgs.cf.name') }, { key: 'flags', title: tr('bgs.cf.flags'), mono: true }, { key: 'size', title: tr('bgs.cf.size'), num: true },
    ],
    items: rows,
    search: ['formId', 'name', 'type'],
    row: (r) => {
      const e = names()?.lookup(r.id);
      return {
        i: r.i, type: typeName(r.c.type), formId: hex8(r.id),
        name: e ? (e.full ?? '') + (e.edid ? ` (${e.edid})` : '') : '',
        flags: hex8(r.c.flags), size: r.c.len2 ? `${r.c.len2} *` : r.c.data.length,
      };
    },
    detail: (r) => {
      const d = decodeChangeForm(r.c);
      return `#${r.i} ${typeName(r.c.type)} ${hex8(r.id)} flags=${hex8(r.c.flags)} version=${r.c.version} (${d.how})\n` + hexdump(d.data);
    },
    filters: [{
      key: 'type', title: tr('bgs.cf.type'),
      options: [...counts].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ value: String(t), label: typeName(t), count: n })),
      value: (r) => String(r.c.type),
    }],
    note: tr('bgs.cf.note'),
  });
}

/** Сущности снимка: одна на changeForm, id — FormID (устойчив между сейвами), данные — хеш. */
export async function changeFormEntities(rows: readonly ChangeFormRow[], typeName: (t: number) => string): Promise<SnapshotEntity[]> {
  const out: SnapshotEntity[] = [];
  for (const r of rows) {
    out.push({ id: `cf:${hex8(r.id)}`, type: typeName(r.c.type), props: { flags: hex8(r.c.flags), version: r.c.version }, payload: await sha256(r.c.data), payloadSize: r.c.len2 || r.c.data.length });
  }
  return out;
}
