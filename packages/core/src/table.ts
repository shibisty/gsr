/**
 * A simple searchable entity table for `SaveDocument.tables`.
 *
 * @module
 */
// Помощник для таблиц сущностей: строки считаются один раз, поиск по выбранным колонкам, фильтры по точному совпадению.
import type { Column, EntityTable, FilterDef, Scalar, TableQuery } from './model';

export interface SimpleTableDef<T> {
  id: string;
  title: string;
  columns: Column[];
  items: readonly T[];
  row(item: T, i: number): Record<string, Scalar>;
  detail(item: T, i: number): string;
  /** Ключи колонок для текстового поиска (по умолчанию все). */
  search?: string[];
  /** Фильтры: ключ фильтра → значение строки для сравнения. */
  filters?: (FilterDef & { value(item: T, row: Record<string, Scalar>): string })[];
  note?: string;
}

/** Таблица с ленивым пересчётом строк (имена объектов могут подгрузиться позже — invalidate()). */
export function simpleTable<T>(def: SimpleTableDef<T>): EntityTable & { invalidate(): void } {
  let cache: Record<string, Scalar>[] | null = null;
  const rows = () => (cache ??= def.items.map((it, i) => def.row(it, i)));
  const searchKeys = def.search ?? def.columns.map((c) => c.key);
  return {
    id: def.id, title: def.title, columns: def.columns, note: def.note,
    filters: (def.filters ?? []).map(({ value: _v, ...f }) => f),
    get size() { return def.items.length; },
    invalidate() { cache = null; },
    query(q: TableQuery) {
      const text = q.text.trim().toLowerCase(), all = rows(), out: number[] = [];
      for (let i = 0; i < all.length; i++) {
        const r = all[i]!;
        let ok = true;
        for (const f of def.filters ?? []) {
          const want = q.filters[f.key];
          if (want && f.value(def.items[i]!, r) !== want) { ok = false; break; }
        }
        if (ok && text) ok = searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(text));
        if (ok) out.push(i);
      }
      return out;
    },
    row: (i) => rows()[i]!,
    detail: (i) => def.detail(def.items[i]!, i),
  };
}
