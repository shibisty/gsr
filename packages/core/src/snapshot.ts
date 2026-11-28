/**
 * Save snapshots and semantic diffs between them.
 *
 * @module
 */
// Снимок сохранения для сравнения и будущей истории версий (docs/VERSIONING.md, Semantic Layer):
// плоский набор сущностей с устойчивыми id, типизированными свойствами и хешем непрозрачных данных.
// Позиция в массиве не используется как id: вставка одной сущности не «меняет» остальные.
import type { Scalar } from './model';

export interface SnapshotEntity {
  /** Устойчивый id внутри сохранения: 'header', 'stat:Quests Completed', 'cf:0x00000014'. */
  id: string;
  type: string;
  props: Record<string, Scalar>;
  /** Хеш непрозрачных данных (SHA-256, hex), если у сущности есть сырой блок. */
  payload?: string;
  payloadSize?: number;
}

export interface SaveSnapshot { game: string; entities: SnapshotEntity[] }

export type DiffOp =
  | { op: 'add'; id: string; type: string }
  | { op: 'remove'; id: string; type: string }
  | { op: 'set'; id: string; type: string; prop: string; from: Scalar; to: Scalar }
  | { op: 'payload'; id: string; type: string; fromSize: number; toSize: number };

/** SHA-256 в hex (WebCrypto есть и в браузере, и в Node ≥ 18). */
export async function sha256(data: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', data as BufferSource));
  return [...h].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Семантическая разница двух снимков: добавленные и удалённые сущности, изменённые свойства и сырые блоки. */
export function diffSnapshots(a: SaveSnapshot, b: SaveSnapshot): DiffOp[] {
  const ops: DiffOp[] = [];
  const ea = uniqueIds(a.entities), eb = uniqueIds(b.entities);
  const am = new Map(ea.map((e) => [e.id, e])), bm = new Map(eb.map((e) => [e.id, e]));
  for (const e of ea) if (!bm.has(e.id)) ops.push({ op: 'remove', id: e.id, type: e.type });
  for (const e of eb) {
    const o = am.get(e.id);
    if (!o) { ops.push({ op: 'add', id: e.id, type: e.type }); continue; }
    for (const k of new Set([...Object.keys(o.props), ...Object.keys(e.props)])) {
      const x = o.props[k] ?? null, y = e.props[k] ?? null;
      if (x !== y) ops.push({ op: 'set', id: e.id, type: e.type, prop: k, from: x, to: y });
    }
    if (o.payload !== e.payload) ops.push({ op: 'payload', id: e.id, type: e.type, fromSize: o.payloadSize ?? 0, toSize: e.payloadSize ?? 0 });
  }
  return ops;
}

/** Повторяющиеся id (например, две записи с одним FormID в повреждённом сейве) различаются номером вхождения: id#2, id#3. */
export function uniqueIds(list: readonly SnapshotEntity[]): SnapshotEntity[] {
  const seen = new Map<string, number>();
  return list.map((e) => {
    const n = (seen.get(e.id) ?? 0) + 1;
    seen.set(e.id, n);
    return n === 1 ? e : { ...e, id: `${e.id}#${n}` };
  });
}

/** Текстовая запись операции: «SET header.level: 10 -> 11». */
export function formatOp(o: DiffOp): string {
  switch (o.op) {
    case 'add': return `ADD ${o.id} (${o.type})`;
    case 'remove': return `REMOVE ${o.id} (${o.type})`;
    case 'set': return `SET ${o.id}.${o.prop}: ${String(o.from)} -> ${String(o.to)}`;
    case 'payload': return `DATA ${o.id}: ${o.fromSize} -> ${o.toSize} B`;
  }
}
