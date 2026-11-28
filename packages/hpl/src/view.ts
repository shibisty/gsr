// Общие части документа сейва HPL: таблица всех полей дерева, поля правки по узлам дерева, снимок.
import { createEditModel, registerMessages, simpleTable, tr } from '@gsrjs/core';
import type { EditFieldDef, EditModel, EntityTable, EditKind, Scalar, SnapshotEntity } from '@gsrjs/core';
import { HplEditor, HplType, type HplNode, type HplSave } from './serialize';

registerMessages({
  'hpl.fields': { ru: 'Все поля ({n})', en: 'All fields ({n})' },
  'hpl.col.path': { ru: 'Поле', en: 'Field' },
  'hpl.col.class': { ru: 'Класс', en: 'Class' },
  'hpl.col.type': { ru: 'Тип', en: 'Type' },
  'hpl.col.value': { ru: 'Значение', en: 'Value' },
  'hpl.fields.note': { ru: 'Дерево cSerializeClass целиком: имена полей — имена членов классов игры.', en: 'The whole cSerializeClass tree: field names are the game class member names.' },
  'hpl.filter.type': { ru: 'Тип', en: 'Type' },
});

const TYPE_NAMES: Record<number, string> = {
  1: 'bool', 2: 'int', 3: 'float', 4: 'string', 5: 'vec2l', 6: 'vec2f', 7: 'vec3l', 8: 'vec3f',
  9: 'matrix', 10: 'color', 11: 'rect2l', 12: 'rect2f', 13: 'plane', 14: 'wstring', 100: 'class', 101: 'class*',
};
export const hplTypeName = (t: string | number): string => TYPE_NAMES[Number(t)] ?? String(t);

/** Значение узла для показа: строки как есть, числа без хвостовых нулей. */
export function hplShow(n: HplNode, max = 160): string {
  const v = n.value();
  const s = Array.isArray(v) ? v.map((x) => +x.toFixed(4)).join(' ') : typeof v === 'number' ? String(+v.toFixed(4)) : String(v);
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

/** Ближайший объемлющий класс узла. */
export const ownerClass = (n: HplNode): string => { for (let p = n.parent; p; p = p.parent) if (p.isClass) return p.type; return ''; };

/** Таблица всех значений дерева: путь, класс-владелец, тип, значение. */
export function hplFieldTable(top: HplNode, id = 'hpl-fields'): EntityTable {
  const vars = [...top.walk()].filter((n) => n.tag === 'var');
  const types = [...new Set(vars.map((v) => hplTypeName(v.vtype)))].sort();
  return simpleTable({
    id, title: tr('hpl.fields', { n: vars.length }), note: tr('hpl.fields.note'),
    columns: [
      { key: 'path', title: tr('hpl.col.path'), mono: true },
      { key: 'cls', title: tr('hpl.col.class'), mono: true },
      { key: 'type', title: tr('hpl.col.type') },
      { key: 'value', title: tr('hpl.col.value') },
    ],
    items: vars,
    row: (n) => ({ path: n.path(), cls: ownerClass(n), type: hplTypeName(n.vtype), value: hplShow(n) }),
    detail: (n) => `${n.path()}\n${ownerClass(n)}\n${hplTypeName(n.vtype)}\n\n${hplShow(n, 100000)}`,
    filters: [{ key: 'type', title: tr('hpl.filter.type'), options: types.map((t) => ({ value: t, label: t })), value: (_n, r) => String(r.type) }],
  });
}

const KIND: Record<number, EditKind> = { [HplType.Bool]: 'bool', [HplType.Int32]: 'int', [HplType.Float32]: 'float', [HplType.String]: 'string', [HplType.WString]: 'string' };

/** Сборщик правки: поле → узел дерева. */
export class HplEdits {
  readonly fields: EditFieldDef[] = [];
  private readonly nodes = new Map<string, HplNode>();
  constructor(private readonly save: HplSave) {}
  /** Добавить поле по узлу var (типы bool/int/float/string/wstring). */
  add(node: HplNode | undefined, group: string, label: string, extra: Partial<EditFieldDef> = {}): void {
    if (!node || node.tag !== 'var' || !node.spans.val) return;
    const t = node.vtype;
    const kind = KIND[t];
    if (!kind) return;
    const key = node.path() || `n${this.nodes.size}`;
    if (this.nodes.has(key)) return;
    const v = node.value();
    this.nodes.set(key, node);
    this.fields.push({ key, group, label, kind, value: kind === 'bool' ? (v ? 1 : 0) : (v as string | number), ...extra });
  }
  model(fileName: string, original: Uint8Array): EditModel | undefined {
    if (!this.fields.length) return undefined;
    return createEditModel({
      fields: this.fields, original, fileName: fileName.replace(/(\.\w+)?$/, (m) => `_edited${m || '.sav'}`),
      build: async (values, changed) => {
        const ed = new HplEditor(this.save);
        for (const k of changed) {
          const n = this.nodes.get(k)!;
          const t = n.vtype;
          const v = values[k]!;
          ed.set(n, t === HplType.Bool ? v === 1 || v === '1' : v);
        }
        return ed.build();
      },
    });
  }
}

/** Снимок: каждое значение дерева — свойство сущности своего ближайшего класса. */
/** Устойчивый id класса: по msName (с id ближайшего предка, у которого тоже есть msName), иначе путь в дереве. */
export function hplStableId(cls: HplNode): string {
  const name = cls.child('msName');
  if (!name) return cls.path() || 'top';
  let up: HplNode | null = cls.parent;
  while (up && !(up.isClass && up.child('msName'))) up = up.parent;
  return `${up ? `${hplStableId(up)}/` : ''}${cls.type}:${name.vtype === HplType.WString ? cls.wstr('msName') : cls.str('msName')}`;
}

export function hplSnapshotEntities(top: HplNode, idOf: (cls: HplNode) => string | null = hplStableId): SnapshotEntity[] {
  const byId = new Map<string, SnapshotEntity>();
  for (const n of top.walk()) {
    if (n.tag !== 'var' || !n.name) continue;
    let cls: HplNode | null = n.parent;
    while (cls && !cls.isClass) cls = cls.parent;
    if (!cls) continue;
    const id = idOf(cls);
    if (!id) continue;
    let e = byId.get(id);
    if (!e) byId.set(id, (e = { id, type: cls.type, props: {} }));
    const v = n.value();
    e.props[n.name] = (Array.isArray(v) ? v.map((x) => +x.toFixed(3)).join(' ') : typeof v === 'number' ? +v.toFixed(4) : v) as Scalar;
  }
  return [...byId.values()];
}
