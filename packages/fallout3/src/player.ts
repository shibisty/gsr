// Данные игрока в сейве Fallout 3 / New Vegas — разобрано по 38 настоящим сейвам New Vegas.
//
// Базовая запись игрока (NPC_ 0x7): …| S P E C I A L (7 байт) | длина имени u16 | имя |…
// Запись игрока в мире (ACHR 0x14):
//   • значения актора: 1 + 3 × 77 чисел f32, каждое с «|» — служебное число, затем три массива по 77 значений
//     (по наблюдениям: временные модификаторы, постоянные значения вроде опыта и кармы, урон и потребности хардкора);
//   • инвентарь: vsval N | N × (предмет RefID | количество i32 | vsval списков | {vsval M | M × (тип u8 | данные)});
//   • списки «RefID | ранг u8» — среди них перки и черты (какой из списков — решает каталог игры).
// vsval — число Bethesda: младшие 2 бита — размер (1, 2 или 4 байта), значение — остальные биты.
import { resolveRef } from '@gsrjs/esp';
import { encodeStr } from '@gsrjs/core';

const SEP = 0x7c;
export const AV_COUNT = 77;

/** Номера значений актора New Vegas (0…76). */
export const AV = {
  strength: 5, perception: 6, endurance: 7, charisma: 8, intelligence: 9, agility: 10, luck: 11,
  actionPoints: 12, carryWeight: 13, critChance: 14, health: 16, damageResist: 18, radResist: 20,
  karma: 23, xp: 24,
  head: 25, torso: 26, leftArm: 27, rightArm: 28, leftLeg: 29, rightLeg: 30, brain: 31,
  rads: 54, dehydration: 73, hunger: 74, sleep: 75, damageThreshold: 76,
} as const;

export interface ActorValues {
  /** Три массива по 77 значений. */
  temp: number[];
  perm: number[];
  damage: number[];
  /** Смещение блока в данных записи. */
  offset: number;
}

/** Найти блок значений актора: первый подряд идущий ряд из 1 + 3×77 чисел f32 с «|». */
export function readActorValues(data: Uint8Array): ActorValues | null {
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const need = 1 + 3 * AV_COUNT;
  for (let i = 0; i + need * 5 <= data.length && i < 4096; i++) {
    let ok = true;
    for (let k = 0; k < need && ok; k++) {
      const p = i + k * 5;
      if (data[p + 4] !== SEP) { ok = false; break; }
      const v = dv.getFloat32(p, true);
      if (!Number.isFinite(v) || Math.abs(v) > 1e7) ok = false;
    }
    if (!ok) continue;
    const vals = Array.from({ length: need }, (_, k) => dv.getFloat32(i + k * 5, true));
    return { temp: vals.slice(1, 1 + AV_COUNT), perm: vals.slice(1 + AV_COUNT, 1 + 2 * AV_COUNT), damage: vals.slice(1 + 2 * AV_COUNT), offset: i };
  }
  return null;
}

/** S.P.E.C.I.A.L. из базовой записи игрока: 7 байт (1…10) | длина имени | имя. */
export function readSpecial(npcData: Uint8Array, playerName: string): number[] | null {
  const at = findSpecial(npcData, playerName);
  return at === null ? null : [...npcData.subarray(at, at + 7)];
}

/** Смещение 7 байт S.P.E.C.I.A.L. в базовой записи игрока. */
export function findSpecial(npcData: Uint8Array, playerName: string): number | null {
  // имя в записи — в однобайтовой кодировке игры (или UTF-8): пробуем варианты
  for (const enc of ['utf-8', 'windows-1251', 'windows-1252'] as const) {
    let name: Uint8Array;
    try { name = encodeStr(playerName, enc); } catch { continue; }
    const at = findSpecialBytes(npcData, name);
    if (at !== null) return at;
  }
  return null;
}

function findSpecialBytes(npcData: Uint8Array, name: Uint8Array): number | null {
  if (!name.length) return null;
  outer: for (let i = 11; i + name.length <= npcData.length; i++) {
    for (let k = 0; k < name.length; k++) if (npcData[i + k] !== name[k]) continue outer;
    // …| S P E C I A L | len u16 | имя
    if (npcData[i - 1] !== SEP || npcData[i - 4] !== SEP || npcData[i - 12] !== SEP) continue;
    if ((npcData[i - 3]! | (npcData[i - 2]! << 8)) !== name.length) continue;
    const sp = [...npcData.subarray(i - 11, i - 4)];
    if (sp.every((v) => v >= 1 && v <= 10)) return i - 11;
  }
  return null;
}

class Cursor {
  constructor(readonly d: Uint8Array, public p: number) {}
  sep(): void { if (this.d[this.p++] !== SEP) throw new Error('sep'); }
  u8(): number { if (this.p >= this.d.length) throw new Error('eof'); return this.d[this.p++]!; }
  u16(): number { const v = this.d[this.p]! | (this.d[this.p + 1]! << 8); this.p += 2; return v; }
  i32(): number { if (this.p + 4 > this.d.length) throw new Error('eof'); const v = new DataView(this.d.buffer, this.d.byteOffset + this.p, 4).getInt32(0, true); this.p += 4; return v; }
  f32(): number { if (this.p + 4 > this.d.length) throw new Error('eof'); const v = new DataView(this.d.buffer, this.d.byteOffset + this.p, 4).getFloat32(0, true); this.p += 4; return v; }
  ref(): Uint8Array { if (this.p + 3 > this.d.length) throw new Error('eof'); const r = this.d.subarray(this.p, this.p + 3); this.p += 3; return r; }
  vsval(): number {
    const b = this.u8(), size = b & 3;
    if (size === 0) return b >> 2;
    if (size === 1) { const v = b | (this.u8() << 8); return v >> 2; }
    if (size === 2) { const v = (b | (this.u8() << 8) | (this.u8() << 16) | (this.u8() << 24)) >>> 0; return v >>> 2; }
    throw new Error('vsval');
  }
}

export interface InventoryRaw { id: number; count: number; equipped: boolean; health?: number; owner?: number; /** Смещение количества (i32) в данных записи. */ countAt: number }
export interface InventoryParse { items: InventoryRaw[]; offset: number; unknownExtras: number[]; /** Конец списка в данных записи. */ end: number }

/** Дополнительные данные предмета: код → чтение (известные по настоящим сейвам). */
function readExtra(c: Cursor, type: number, item: InventoryRaw, formIDs: readonly number[]): boolean {
  switch (type) {
    case 0x16: case 0x17: item.equipped = true; return true;                  // надето (правая/левая рука)
    case 0x25: item.health = c.f32(); c.sep(); return true;                    // прочность
    case 0x21: item.owner = resolveRef(c.ref(), formIDs); c.sep(); return true; // владелец
    case 0x24: c.u16(); c.sep(); return true;                                 // количество в стопке
    case 0x0d: c.ref(); c.sep(); for (let k = 0; k < 3; k++) { c.u8(); c.sep(); } return true;
    default: return false;
  }
}

function tryInventory(d: Uint8Array, p: number, formIDs: readonly number[]): InventoryParse | null {
  const c = new Cursor(d, p);
  try {
    const n = c.vsval(); c.sep();
    if (n < 1 || n > 5000) return null;
    const items: InventoryRaw[] = [];
    for (let i = 0; i < n; i++) {
      const raw = c.ref(); c.sep();
      if (raw[0]! >= 0xc0) return null;
      const id = resolveRef(raw, formIDs);
      if (!id) return null;
      const countAt = c.p, count = c.i32(); c.sep();
      if (count < -100000 || count > 1000000) return null;
      const item: InventoryRaw = { id, count, equipped: false, countAt };
      const lists = c.vsval(); c.sep();
      if (lists > 64) return null;
      for (let l = 0; l < lists; l++) {
        const m = c.vsval(); c.sep();
        if (m > 64) return null;
        for (let e = 0; e < m; e++) {
          const type = c.u8(); c.sep();
          if (!readExtra(c, type, item, formIDs)) return { items, offset: p, unknownExtras: [type], end: c.p };
        }
      }
      items.push(item);
    }
    return { items, offset: p, unknownExtras: [], end: c.p };
  } catch { return null; }
}

/** Инвентарь игрока: среди возможных начал списка выбирается самый длинный корректно разобранный. */
export function readInventory(achrData: Uint8Array, formIDs: readonly number[], from = 0): InventoryParse | null {
  let best: InventoryParse | null = null;
  const end = Math.min(achrData.length, from + 16384);
  for (let p = from; p < end; p++) {
    if (achrData[p - 1] !== SEP) continue;
    const r = tryInventory(achrData, p, formIDs);
    if (r && (!best || r.items.length > best.items.length)) best = r;
  }
  return best && best.items.length >= 1 ? best : null;
}

/** Списки «RefID | ранг» (vsval N | N × (ref | u8 |)): кандидаты в перки; перки отбирает каталог игры. */
export function readRankLists(data: Uint8Array, formIDs: readonly number[]): { id: number; rank: number }[][] {
  const out: { id: number; rank: number }[][] = [];
  for (let p = 1; p + 6 < data.length; p++) {
    if (data[p - 1] !== SEP) continue;
    const c = new Cursor(data, p);
    try {
      const n = c.vsval(); c.sep();
      if (n < 1 || n > 120) continue;
      const list: { id: number; rank: number }[] = [];
      for (let i = 0; i < n; i++) {
        const raw = c.ref(); c.sep();
        if (raw[0]! >= 0xc0) throw new Error('ref');
        const id = resolveRef(raw, formIDs);
        const rank = c.u8(); c.sep();
        if (!id || rank < 1 || rank > 20) throw new Error('rank');
        list.push({ id, rank });
      }
      out.push(list);
      p = c.p - 1;
    } catch { /* не список */ }
  }
  return out;
}

/** Опыт для уровня в New Vegas: 25 × (3L + 2) × (L − 1). */
export const xpForLevel = (level: number): number => 25 * (3 * level + 2) * (level - 1);

/** Навыки New Vegas: номер значения актора → ключ (Big Guns, 33, в New Vegas не используется). */
export const SKILLS: readonly [number, string][] = [
  [32, 'barter'], [34, 'energyWeapons'], [35, 'explosives'], [36, 'lockpick'], [37, 'medicine'], [38, 'meleeWeapons'],
  [39, 'repair'], [40, 'science'], [41, 'guns'], [42, 'sneak'], [43, 'speech'], [44, 'survival'], [45, 'unarmed'],
];

/**
 * Очки навыков, вложенные при повышениях уровня. Блок в changeForm игрока (ACHR 0x14) появляется после первого
 * повышения (флаг changeForm 0x400000): vsval 13 | 13 × (номер значения актора u8 | f32 |). Порядок записей произвольный.
 * Сверено на 38 сейвах: сумма = (уровень − 1) × (10 + ⌊INT/2⌋). null — блока нет (уровень 1).
 */
export function readSkillPoints(achr: Uint8Array): Map<number, number> | null {
  const m = findSkillPoints(achr);
  return m && new Map([...m].map(([av, x]) => [av, x.value]));
}

/** То же с местом каждого значения (f32) в данных записи. */
export function findSkillPoints(achr: Uint8Array): Map<number, { value: number; at: number }> | null {
  const d = achr, dv = new DataView(d.buffer, d.byteOffset, d.byteLength);
  let found: Map<number, { value: number; at: number }> | null = null;
  for (let p = 0; p + 2 + 13 * 7 <= d.length; p++) {
    if (d[p] !== 13 << 2 || d[p + 1] !== SEP) continue;
    const m = new Map<number, { value: number; at: number }>();
    let q = p + 2;
    for (let k = 0; k < 13; k++, q += 7) {
      const av = d[q]!;
      if (av < 32 || av > 45 || av === 33 || d[q + 1] !== SEP || d[q + 6] !== SEP || m.has(av)) break;
      const v = dv.getFloat32(q + 2, true);
      if (!Number.isInteger(v) || v < 0 || v > 100) break;
      m.set(av, { value: v, at: q + 2 });
    }
    if (m.size !== 13) continue;
    if (found) return null; // два совпадения — не уверены, ничего не показываем
    found = m;
  }
  return found;
}

/** vsval Bethesda: младшие 2 бита — размер. */
export function encodeVsval(n: number): Uint8Array {
  if (n < 0x40) return new Uint8Array([n << 2]);
  if (n < 0x4000) { const v = (n << 2) | 1; return new Uint8Array([v & 255, v >> 8]); }
  const v = ((n << 2) | 2) >>> 0;
  return new Uint8Array([v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]);
}

/**
 * Добавить предметы в конец списка инвентаря: «RefID | количество i32 | 0 списков доп. данных |».
 * Число записей в начале списка (vsval) пересчитывается — его размер может вырасти.
 */
export function appendInventory(data: Uint8Array, inv: InventoryParse, entries: { ref: Uint8Array; count: number }[]): Uint8Array {
  if (!entries.length) return data;
  const oldN = new Cursor(data, inv.offset);
  const n = oldN.vsval(); // позиция после vsval — oldN.p
  const head = encodeVsval(n + entries.length);
  const body = new Uint8Array(entries.length * 11);
  entries.forEach((e, i) => {
    const o = i * 11;
    body.set(e.ref, o); body[o + 3] = SEP;
    new DataView(body.buffer).setInt32(o + 4, e.count, true); body[o + 8] = SEP;
    body[o + 9] = 0; body[o + 10] = SEP;
  });
  const out = new Uint8Array(data.length - (oldN.p - inv.offset) + head.length + body.length);
  let p = 0;
  const put = (b: Uint8Array) => { out.set(b, p); p += b.length; };
  put(data.subarray(0, inv.offset)); put(head); put(data.subarray(oldN.p, inv.end)); put(body); put(data.subarray(inv.end));
  return out;
}
