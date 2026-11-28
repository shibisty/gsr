// Данные игрока FNV: значения актора, S.P.E.C.I.A.L., инвентарь (с доп. данными), списки рангов (перки), опыт.
import { describe, expect, it } from 'vitest';
import { AV, AV_COUNT, readActorValues, readInventory, readRankLists, readSkillPoints, readSpecial, SKILLS, xpForLevel } from '../src';

const SEP = 0x7c;
class B {
  a: number[] = [];
  u8(...v: number[]) { this.a.push(...v); return this; }
  sep() { return this.u8(SEP); }
  i32(v: number) { const d = new DataView(new ArrayBuffer(4)); d.setInt32(0, v, true); return this.u8(...new Uint8Array(d.buffer)); }
  f32(v: number) { const d = new DataView(new ArrayBuffer(4)); d.setFloat32(0, v, true); return this.u8(...new Uint8Array(d.buffer)); }
  u16(v: number) { return this.u8(v & 255, v >> 8); }
  /** vsval: младшие 2 бита — размер. */
  vs(v: number) { return v < 64 ? this.u8(v << 2) : v < 16384 ? this.u16((v << 2) | 1) : this.u8(...new Uint8Array(new Uint32Array([(v << 2) | 2]).buffer)); }
  /** RefID: тип 1 — FormID из основного мастера, тип 0 — индекс в таблице FormID (с 1). */
  ref(id: number, idx = 0) { const v = idx ? idx : (0x400000 | id); return this.u8((v >> 16) & 255, (v >> 8) & 255, v & 255); }
  done() { return new Uint8Array(this.a); }
}

describe('данные игрока', () => {
  it('блок значений актора: 1 + 3×77 f32 с «|»', () => {
    const b = new B().u8(1, 2, 3, SEP);
    b.f32(0).sep();
    for (let k = 0; k < 3 * AV_COUNT; k++) b.f32(k < AV_COUNT ? 0 : k < 2 * AV_COUNT ? (k - AV_COUNT === AV.xp ? 5920 : k - AV_COUNT === AV.karma ? 665 : 0) : (k - 2 * AV_COUNT === AV.rads ? 15 : 0)).sep();
    const av = readActorValues(b.done())!;
    expect(av.offset).toBe(4);
    expect(av.perm[AV.xp]).toBe(5920);
    expect(av.perm[AV.karma]).toBe(665);
    expect(av.damage[AV.rads]).toBe(15);
    expect(readActorValues(new Uint8Array(100))).toBeNull();
  });

  it('S.P.E.C.I.A.L. перед именем игрока', () => {
    const name = 'Courier';
    const b = new B().u8(9, 9, 9, 9).sep().u8(6, 6, 5, 4, 6, 7, 6).sep().u16(name.length).sep().u8(...new TextEncoder().encode(name)).sep();
    expect(readSpecial(b.done(), name)).toEqual([6, 6, 5, 4, 6, 7, 6]);
    expect(readSpecial(b.done(), 'Other')).toBeNull();
    expect(readSpecial(b.done(), '')).toBeNull();
  });

  it('инвентарь: количество, надето, прочность, владелец, ссылки через таблицу FormID', () => {
    const formIDs = [0x01002345];
    const b = new B().u8(0xaa, 0xbb).sep()
      .vs(3).sep()
      // 1: оружие из мастера, надето, прочность 25
      .ref(0x1001).sep().i32(1).sep().vs(1).sep().vs(2).sep().u8(0x16).sep().u8(0x25).sep().f32(25).sep()
      // 2: патроны ×72 без доп. данных
      .ref(0x1003).sep().i32(72).sep().vs(0).sep()
      // 3: предмет DLC через таблицу FormID, со стопкой и владельцем
      .ref(0, 1).sep().i32(2).sep().vs(1).sep().vs(2).sep().u8(0x24).sep().u16(2).sep().u8(0x21).sep().ref(0x7).sep();
    const inv = readInventory(b.done(), formIDs)!;
    expect(inv.unknownExtras).toEqual([]);
    expect(inv.offset).toBe(3);
    expect(inv.items.map(({ countAt, ...x }) => x)).toEqual([
      { id: 0x1001, count: 1, equipped: true, health: 25 },
      { id: 0x1003, count: 72, equipped: false },
      { id: 0x01002345, count: 2, equipped: false, owner: 0x7 },
    ]);
    // место количества: по нему правится сейв
    const d = b.done();
    expect(new DataView(d.buffer).getInt32(inv.items[1]!.countAt, true)).toBe(72);
  });

  it('инвентарь: неизвестный тип доп. данных отмечается, а не ломает разбор', () => {
    const b = new B().sep().vs(1).sep().ref(0x1001).sep().i32(1).sep().vs(1).sep().vs(1).sep().u8(0x99).sep();
    const inv = readInventory(b.done(), []);
    expect(inv?.unknownExtras ?? [0x99]).toEqual([0x99]);
  });

  it('списки «RefID | ранг»', () => {
    const b = new B().u8(0).sep().vs(2).sep().ref(0x2001).sep().u8(1).sep().ref(0x2002).sep().u8(3).sep().u8(0, 0).sep().vs(1).sep().ref(0x3001).sep().u8(1).sep();
    const lists = readRankLists(b.done(), []);
    expect(lists).toContainEqual([{ id: 0x2001, rank: 1 }, { id: 0x2002, rank: 3 }]);
    expect(lists).toContainEqual([{ id: 0x3001, rank: 1 }]);
  });

  it('вложенные очки навыков: 13 записей в любом порядке; нет блока или два блока — null', () => {
    const block = (vals: Record<number, number>) => { const b = new B().vs(13).sep(); for (const [id] of [...SKILLS].reverse()) b.u8(id).sep().f32(vals[id] ?? 0).sep(); return b.a; };
    const d = new Uint8Array([1, 2, 3, SEP, ...block({ 36: 41, 43: 32, 32: 22 }), 9, 9]);
    const m = readSkillPoints(d)!;
    expect(m.size).toBe(13);
    expect(m.get(36)).toBe(41);
    expect([...m.values()].reduce((a, b) => a + b, 0)).toBe(95);
    expect(readSkillPoints(new Uint8Array(200))).toBeNull();
    expect(readSkillPoints(new Uint8Array([...block({}), ...block({})]))).toBeNull();
  });

  it('опыт по уровням New Vegas', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(200);
    expect(xpForLevel(9)).toBe(5800);
    expect(xpForLevel(10)).toBe(7200);
  });
});
