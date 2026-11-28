/**
 * The edit model: fields with validation and file rebuild.
 *
 * @module
 */
// Общая модель правки: поля с исходными значениями, проверка по типу и границам, сборка файла модулем игры.
import { tr, registerMessages } from './i18n';
import type { EditAdditions, EditField, EditKind, EditMapMarkers, EditModel, EditQuests, EditPending } from './model';

export type EditFieldDef = Omit<EditField, 'value' | 'original'> & { value: string | number };

export interface EditModelDef {
  fields: EditFieldDef[];
  fileName: string;
  /** Собрать файл: values — все поля (изменённые и нет), changed — ключи изменённых. Без изменений не вызывается. */
  build(values: Record<string, string | number>, changed: Set<string>): Promise<Uint8Array>;
  /** Исходный файл (возвращается, если ничего не менялось). */
  original: Uint8Array;
  additions?: EditAdditions;
  markers?: EditMapMarkers;
  quests?: EditQuests;
  /** Прочие отложенные правки модуля игры (например, задания и инфопоршни): число и сброс. */
  pending?: EditPending;
  /** Файлы, которые надо сохранить рядом с собранным (после последней сборки). */
  outputs?(): { name: string; bytes: Uint8Array }[];
}

registerMessages({
  'edit.notNumber': { ru: '«{label}»: нужно число', en: '"{label}": a number is required' },
  'edit.notInt': { ru: '«{label}»: нужно целое число', en: '"{label}": an integer is required' },
  'edit.min': { ru: '«{label}»: не меньше {v}', en: '"{label}": at least {v}' },
  'edit.max': { ru: '«{label}»: не больше {v}', en: '"{label}": at most {v}' },
  'edit.long': { ru: '«{label}»: не длиннее {v} символов', en: '"{label}": at most {v} characters' },
  'edit.unknown': { ru: 'Нет поля {key}', en: 'No field {key}' },
});

const LIMITS: Record<EditKind, [number, number] | null> = { int: [-2147483648, 2147483647], uint: [0, 4294967295], float: [-3.4e38, 3.4e38], string: null, bool: [0, 1] };

/** Проверить и привести значение к типу поля. */
export function coerceEditValue(f: Pick<EditField, 'label' | 'kind' | 'min' | 'max' | 'maxLength'>, v: string | number): string | number {
  if (f.kind === 'string') {
    const s = String(v);
    if (f.maxLength !== undefined && s.length > f.maxLength) throw new Error(tr('edit.long', { label: f.label, v: f.maxLength }));
    return s;
  }
  if (f.kind === 'bool') return v === 1 || v === '1' || v === 'true' ? 1 : 0;
  const n = typeof v === 'number' ? v : Number(String(v).trim().replace(',', '.'));
  if (!Number.isFinite(n) || (typeof v === 'string' && !v.trim())) throw new Error(tr('edit.notNumber', { label: f.label }));
  if (f.kind !== 'float' && !Number.isInteger(n)) throw new Error(tr('edit.notInt', { label: f.label }));
  const [lo, hi] = LIMITS[f.kind]!;
  const min = Math.max(f.min ?? lo, lo), max = Math.min(f.max ?? hi, hi);
  if (n < min) throw new Error(tr('edit.min', { label: f.label, v: min }));
  if (n > max) throw new Error(tr('edit.max', { label: f.label, v: max }));
  return n;
}

export function createEditModel(def: EditModelDef): EditModel {
  const fields: EditField[] = def.fields.map((f) => ({ ...f, original: f.value }));
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const get = (key: string) => { const f = byKey.get(key); if (!f) throw new Error(tr('edit.unknown', { key })); return f; };
  const same = (f: EditField) => (f.kind === 'float' ? Math.fround(Number(f.value)) === Math.fround(Number(f.original)) : f.value === f.original);
  const dirty = () => fields.filter((f) => !same(f));
  let built = false;
  return {
    fields: () => fields.map((f) => ({ ...f })),
    set(key, value) { const f = get(key); f.value = coerceEditValue(f, value); },
    reset(key) {
      for (const f of key ? [get(key)] : fields) f.value = f.original;
      if (!key) { const a = def.additions; if (a) for (let i = a.list().length - 1; i >= 0; i--) a.remove(i); def.markers?.reset(); def.quests?.clear(); def.pending?.reset(); }
    },
    dirty: () => dirty().map((f) => ({ ...f })),
    async build() {
      const d = dirty();
      if (!d.length && !def.additions?.list().length && !def.markers?.changed().size && !def.quests?.list().length && !def.pending?.count()) { built = false; return def.original; }
      built = true;
      return def.build(Object.fromEntries(fields.map((f) => [f.key, f.value])), new Set(d.map((f) => f.key)));
    },
    fileName: () => def.fileName,
    additions: def.additions,
    markers: def.markers,
    quests: def.quests,
    pending: def.pending,
    outputs: () => (built && def.outputs ? def.outputs() : []),
  };
}
