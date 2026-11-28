// Задания, репутация, испытания New Vegas: синтетические changeForms по разобранному формату.
import { describe, expect, it } from 'vitest';
import { readChallenge, readQuest, readReputation, reputationTitle } from '../src';

const SEP = 0x7c;
class B {
  a: number[] = [];
  u8(...v: number[]) { this.a.push(...v); return this; }
  sep() { return this.u8(SEP); }
  u32(v: number) { return this.u8(...new Uint8Array(new Uint32Array([v]).buffer)); }
  f32(v: number) { return this.u8(...new Uint8Array(new Float32Array([v]).buffer)); }
  f64(v: number) { return this.u8(...new Uint8Array(new Float64Array([v]).buffer)); }
  vs(v: number) { return this.u8(v << 2); }
  done() { return new Uint8Array(this.a); }
}

describe('задания', () => {
  it('флаги, задержка, стадии, переменные (числа и ссылки), цели', () => {
    const d = new B()
      .u8(0x22).sep()                                   // 0x2: выполнено
      .f32(9).sep()                                     // 0x4: задержка скрипта
      .vs(2).sep()                                      // 0x80000000: две стадии
      .u8(10).sep().u8(1).sep().vs(1).sep().u8(0).sep().u8(1).sep().u32(0x08e90125).sep()
      .u8(100).sep().u8(0).sep().vs(1).sep().u8(1).sep().u8(0).sep()
      .vs(2).sep().u32(1).sep().f64(-1).sep().u32(0x80000002).sep().u8(0x40, 0, 7).sep().vs(0).sep().vs(0).sep() // 0x40000000
      .vs(3).sep().u32(10).sep().u32(3).sep().u32(20).sep().u32(1).sep().u32(30).sep().u32(2).sep() // 0x20000000
      .done();
    const q = readQuest(0x10a214, 0xe0000006, d)!;
    expect(q.completed).toBe(true);
    expect(q.stages).toEqual([{ index: 10, done: true }, { index: 100, done: false }]);
    expect(q.objectives).toEqual([
      { index: 10, displayed: true, completed: true },
      { index: 20, displayed: true, completed: false },
      { index: 30, displayed: false, completed: true },
    ]);
  });

  it('пустая запись (только переменные) и несошедшийся формат', () => {
    expect(readQuest(1, 0x40000000, new Uint8Array([0, SEP, 0, SEP, 0, SEP]))).toMatchObject({ completed: false, stages: [], objectives: [] });
    expect(readQuest(1, 0x40000000, new Uint8Array([0, SEP, 0, SEP, 0, SEP, 0]))).toBeNull();
    expect(readQuest(1, 0x2, new Uint8Array([0x21]))).toBeNull();
  });
});

describe('репутация и испытания', () => {
  it('слава и бесславие; звание по 15 % / 50 % / 100 %', () => {
    const r = readReputation(0xf43dd, new B().f32(0).sep().f32(100).sep().done())!;
    expect(r).toEqual({ id: 0xf43dd, fame: 0, infamy: 100 });
    expect(reputationTitle(r.fame, r.infamy, 100)).toBe('vilified');
    expect(reputationTitle(12, 0, 15)).toBe('liked');
    expect(reputationTitle(4, 12, 30)).toBe('shunned');
    expect(reputationTitle(4, 0, 80)).toBe('neutral');
    expect(reputationTitle(80, 80, 80)).toBe('wildChild');
    expect(reputationTitle(40, 10, 80)).toBe('liked');
    expect(reputationTitle(40, 12, 80)).toBe('smilingTroublemaker');
  });
  it('счётчик испытания', () => {
    expect(readChallenge(5, new B().u32(1624).sep().u32(0).sep().done())).toEqual({ id: 5, progress: 1624, state: 0 });
    expect(readChallenge(5, new Uint8Array(3))).toBeNull();
  });
});
