// Задания, репутация и испытания New Vegas из changeForms. Формат разобран по 38 настоящим сейвам
// (17 797 записей QUST разбираются до последнего байта).
//
// QUST (тип 9), части по флагам changeForm:
//   0x2        флаги задания u8 | (0x01 — запущено, 0x02 — выполнено)
//   0x4        задержка скрипта f32 |
//   0x80000000 стадии: vsval N | N × (номер u8 | пройдена u8 | vsval M | M × (запись u8 | есть u8 | [дата u32 |, если есть]))
//   0x40000000 переменные скрипта: vsval N | N × (номер u32 | f64 |, или ссылка RefID |, если старший бит номера) | vsval | vsval |
//   0x20000000 цели: vsval N | N × (номер u32 | состояние u32 |) — бит 1: показана, бит 2: выполнена
// REPU (43): слава f32 | бесславие f32 |
// CHAL (50): счётчик u32 | второе число u32 | (смысл не установлен)
import type { ChallengeState, QuestState, ReputationState } from '@gsrjs/core';

const SEP = 0x7c;

class Cur {
  p = 0;
  constructor(readonly d: Uint8Array) {}
  private dv = (n: number) => { if (this.p + n > this.d.length) throw new Error('eof'); const v = new DataView(this.d.buffer, this.d.byteOffset + this.p, n); this.p += n; return v; };
  sep(): void { if (this.d[this.p++] !== SEP) throw new Error('sep'); }
  u8(): number { return this.dv(1).getUint8(0); }
  u32(): number { return this.dv(4).getUint32(0, true); }
  f32(): number { return this.dv(4).getFloat32(0, true); }
  f64(): number { return this.dv(8).getFloat64(0, true); }
  skip(n: number): void { this.dv(n); }
  vs(): number {
    const b = this.u8(), s = b & 3;
    if (s === 0) return b >> 2;
    if (s === 1) return (b | (this.u8() << 8)) >> 2;
    return (b | (this.u8() << 8) | (this.u8() << 16) | (this.u8() << 24)) >>> 2;
  }
}

/** Разобрать changeForm задания; null — если формат не сошёлся. */
/** Смещение байта флагов задания в данных записи (есть, если у changeForm флаг 0x2). */
export const questFlagsAt = (cfFlags: number): number | null => (cfFlags & 0x2 ? 0 : null);

export function readQuest(id: number, flags: number, data: Uint8Array): QuestState | null {
  const r = new Cur(data);
  const q: QuestState = { id, flags: 0, completed: false, stages: [], objectives: [] };
  try {
    if (flags & 0x2) { q.flags = r.u8(); r.sep(); }
    if (flags & 0x4) { r.f32(); r.sep(); }
    if (flags & 0x80000000) {
      const n = r.vs(); r.sep();
      for (let i = 0; i < n; i++) {
        const index = r.u8(); r.sep(); const done = r.u8(); r.sep();
        const m = r.vs(); r.sep();
        for (let k = 0; k < m; k++) { r.u8(); r.sep(); const has = r.u8(); r.sep(); if (has) { r.u32(); r.sep(); } }
        q.stages.push({ index, done: done !== 0 });
      }
    }
    if (flags & 0x40000000) {
      const n = r.vs(); r.sep();
      for (let i = 0; i < n; i++) { const v = r.u32(); r.sep(); if (v & 0x80000000) r.skip(3); else r.f64(); r.sep(); }
      r.vs(); r.sep(); r.vs(); r.sep();
    }
    if (flags & 0x20000000) {
      const n = r.vs(); r.sep();
      for (let i = 0; i < n; i++) { const index = r.u32(); r.sep(); const st = r.u32(); r.sep(); q.objectives.push({ index, displayed: (st & 1) !== 0, completed: (st & 2) !== 0 }); }
    }
    if (r.p !== data.length) return null;
  } catch { return null; }
  q.completed = (q.flags & 0x2) !== 0;
  return q;
}

export function readReputation(id: number, data: Uint8Array): ReputationState | null {
  if (data.length < 10 || data[4] !== SEP || data[9] !== SEP) return null;
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return { id, fame: dv.getFloat32(0, true), infamy: dv.getFloat32(5, true) };
}

export function readChallenge(id: number, data: Uint8Array): ChallengeState | null {
  if (data.length < 10 || data[4] !== SEP || data[9] !== SEP) return null;
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return { id, progress: dv.getUint32(0, true), state: dv.getUint32(5, true) };
}

/** Звание репутации New Vegas: уровни славы и бесславия (15 %, 50 %, 100 % от максимума) → одна из 16 клеток. */
export const REPUTATION_TITLES = [
  ['neutral', 'accepted', 'liked', 'idolized'],
  ['shunned', 'mixed', 'smilingTroublemaker', 'goodNaturedRascal'],
  ['hated', 'sneeringPunk', 'unpredictable', 'darkHero'],
  ['vilified', 'mercifulThug', 'softHeartedDevil', 'wildChild'],
] as const;
export const reputationLevel = (v: number, max: number): number => (max <= 0 ? 0 : v >= max ? 3 : v >= max * 0.5 ? 2 : v >= max * 0.15 ? 1 : 0);
export function reputationTitle(fame: number, infamy: number, max: number): string {
  return REPUTATION_TITLES[reputationLevel(infamy, max)]![reputationLevel(fame, max)]!;
}
