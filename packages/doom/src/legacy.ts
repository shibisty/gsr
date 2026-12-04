// Сейв Doom Legacy 1.2x–1.3x («version 132» на 24-м байте): формат выведен по сейвам Legacy 1.32 (E3M7, E3M8, MAP15)
// и коду, который от него пошёл (SRB2 p_saveg.c). Всё, что совпадает с картой, Legacy не пишет — запись хранит отличия:
//   описание [24], «version 1xx» [16]; сетевые переменные: (u16 id, строка с нулём)…;
//   skill, episode, map (байты), u32 игроки в игре (биты), u32 leveltime, u8 индекс P_Random;
//   на каждого игрока: 6 байт, i32 (?), u16 броня, u16 тип брони, u8 оружие в руках, u8 ожидаемое оружие, …,
//     любимое оружие [9 цифр], 4 × (u16 боеприпасы, u16 предел), 9 байт, 2 psprite (u16 state, i32 tics, i32 sx, i32 sy),
//     u16 оружие (биты 0–8) и рюкзак (бит 9);
//   секторы: (u16 номер, u8 diff, [u8 diff2], поля…)… 0xFFFF; линии: (u16 номер, u8 diff, [u8 diff2], поля…)… 0xFFFF;
//   мыслители: u8 класс — 0 объект, 5–8 свет (как в памяти: thinker 12 байт, сектор номером, остальное),
//     13 — конец; дальше хвост до 0x1D.
//   Объект: u32 diff, u32 адрес (опознаватель для ссылок), [u16 вещь карты], поля по битам diff
//     (TYPE до POS; Z — после них; остальные по возрастанию бита).
// Положение и тип объекта без POS/TYPE — из вещи карты (spawnpoint), здоровье без HEALTH — из mobjinfo.

export const LEGACY = {
  /** Биты diff объекта. */
  SPAWN: 0, POS: 1, TYPE: 2, Z: 3, MOM: 4, RADIUS: 5, HEIGHT: 6, FLAGS: 7, HEALTH: 8, RTIME: 9, STATE: 10, TICS: 11, SPRITE: 12, FRAME: 13,
  EFLAGS: 14, PLAYER: 15, MOVEDIR: 16, MOVECOUNT: 17, THRESHOLD: 18, LASTLOOK: 19, TARGET: 20, TRACER: 21,
} as const;
/** Размер поля по биту diff. */
const FIELD: Record<number, number> = { 1: 12, 2: 4, 3: 4, 4: 12, 5: 4, 6: 4, 7: 4, 8: 4, 9: 4, 10: 2, 11: 4, 12: 2, 13: 4, 14: 4, 15: 1, 16: 4, 17: 4, 18: 4, 19: 4, 20: 4, 21: 4, 22: 4, 23: 4, 24: 4, 25: 4, 26: 4 };
/** Порядок полей в записи. */
const ORDER = [2, 1, 3, ...Array.from({ length: 23 }, (_, i) => i + 4)];
/** Размеры спецэффектов по классу мыслителя (свет). */
const SPECIAL_SIZE: Record<number, number> = { 5: 36, 6: 36, 7: 28, 8: 28 };
export const LEGACY_END = 13;
const SD = { FLOORHT: 1, CEILHT: 2, FLOORPIC: 4, CEILPIC: 8, LIGHT: 16, SPECIAL: 32, DIFF2: 64 } as const;
const LD = { FLAG: 1, SPECIAL: 2, DIFF2: 0x80 } as const;
/** Поля линии после flags и special (стороны), как они лежат в записи. */
const lineTail = (r: LegacyLine) => r.rest.subarray(1 + (r.diff & LD.DIFF2 ? 1 : 0) + (r.diff & LD.FLAG ? 2 : 0) + (r.diff & LD.SPECIAL ? 2 : 0));

export interface LegacyMobj {
  kind: 'mobj';
  diff: number;
  ptr: number;
  spawn: number | null;
  /** Поля по битам (байты, как в файле). */
  fields: Map<number, Uint8Array>;
}
export interface LegacyRaw { kind: 'raw'; bytes: Uint8Array }
export type LegacyThinker = LegacyMobj | LegacyRaw;
export interface LegacySector { i: number; diff: number; diff2: number; floor?: number; ceiling?: number; floorpic?: string; ceilpic?: string; light?: number; special?: number; rest: Uint8Array }
export interface LegacyLine { i: number; diff: number; diff2: number; flags?: number; special?: number; rest: Uint8Array }
export interface LegacyPlayer { at: number; armor: number; armortype: number; readyweapon: number; pendingweapon: number; fav: number; ammoAt: number; weaponsAt: number; ammo: number[]; maxammo: number[]; weapons: number }

export interface LegacySave {
  bytes: Uint8Array;
  description: string;
  version: string;
  netvars: { id: number; value: string }[];
  skill: number; episode: number; map: number;
  inGame: number; leveltime: number;
  miscAt: number;
  players: LegacyPlayer[];
  worldAt: number;
  sectors: LegacySector[];
  lines: LegacyLine[];
  thinkersAt: number;
  thinkers: LegacyThinker[];
  /** От класса «конец» до конца файла. */
  tail: Uint8Array;
}

const cstr = (b: Uint8Array, at: number, n: number) => { let s = ''; for (let i = at; i < at + n && b[i]; i++) s += String.fromCharCode(b[i]!); return s; };

export function legacySniff(head: Uint8Array): boolean {
  const v = cstr(head, 24, 16).match(/^version (\d+)$/);
  return !!v && Number(v[1]) >= 120 && Number(v[1]) < 200;
}

export function parseLegacySave(bytes: Uint8Array): LegacySave {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (p: number) => dv.getUint16(p, true), i32 = (p: number) => dv.getInt32(p, true), u32 = (p: number) => dv.getUint32(p, true);
  if (!legacySniff(bytes)) throw new Error('Doom Legacy: нет строки «version 1xx»');
  let p = 40;
  // сетевые переменные: id + печатная строка; конец — когда строка не печатная (дальше skill, episode, map)
  const netvars: LegacySave['netvars'] = [];
  for (;;) {
    let e = p + 2;
    while (e < bytes.length && bytes[e]! >= 32 && bytes[e]! < 127 && e - p < 40) e++;
    if (e === p + 2 || bytes[e] !== 0) break;
    netvars.push({ id: u16(p), value: cstr(bytes, p + 2, e - p - 2) });
    p = e + 1;
  }
  const miscAt = p;
  const skill = bytes[p]!, episode = bytes[p + 1]!, map = bytes[p + 2]!;
  const inGame = u32(p + 3), leveltime = u32(p + 7);
  p += 12;
  if (skill > 5 || episode > 9 || map < 1 || map > 99) throw new Error('Doom Legacy: не найдены skill / episode / map');
  const players: LegacyPlayer[] = [];
  for (let i = 0; i < 32; i++) {
    if (!(inGame & (1 << i))) continue;
    const at = p;
    // любимое оружие — 9 цифр-перестановка «0…8»: от неё отсчитываются остальные поля
    let fav = -1;
    for (let q = at + 16; q < Math.min(bytes.length - 9, at + 400); q++) {
      const s = cstr(bytes, q, 9);
      if (s.length === 9 && /^[0-8]{9}$/.test(s) && new Set(s).size === 9) { fav = q; break; }
    }
    if (fav < 0) throw new Error('Doom Legacy: не найдено любимое оружие игрока');
    const ammoAt = fav + 9;
    const ammo = [0, 1, 2, 3].map((k) => u16(ammoAt + k * 4)), maxammo = [0, 1, 2, 3].map((k) => u16(ammoAt + k * 4 + 2));
    const weaponsAt = ammoAt + 16 + 9 + 28;
    players.push({ at, armor: u16(at + 10), armortype: u16(at + 12), readyweapon: bytes[at + 14]!, pendingweapon: bytes[at + 15]!, fav, ammoAt, weaponsAt, ammo, maxammo, weapons: u16(weaponsAt) });
    p = weaponsAt + 2;
  }
  const worldAt = p;
  const sectors: LegacySector[] = [];
  for (;;) {
    const i = u16(p); p += 2;
    if (i === 0xffff) break;
    const s0 = p, diff = bytes[p++]!;
    const diff2 = diff & SD.DIFF2 ? bytes[p++]! : 0;
    const r: LegacySector = { i, diff, diff2, rest: new Uint8Array() };
    if (diff & SD.FLOORHT) { r.floor = i32(p) / 65536; p += 4; }
    if (diff & SD.CEILHT) { r.ceiling = i32(p) / 65536; p += 4; }
    if (diff & SD.FLOORPIC) { r.floorpic = cstr(bytes, p, 8); p += 8; }
    if (diff & SD.CEILPIC) { r.ceilpic = cstr(bytes, p, 8); p += 8; }
    if (diff & SD.LIGHT) { r.light = dv.getInt16(p, true); p += 2; }
    if (diff & SD.SPECIAL) { r.special = dv.getInt16(p, true); p += 2; }
    if (diff2) throw new Error(`Doom Legacy: сектор ${i}: неизвестные поля diff2 0x${diff2.toString(16)}`);
    r.rest = bytes.slice(s0, p);
    sectors.push(r);
    if (p > bytes.length) throw new Error('Doom Legacy: секторы выходят за файл');
  }
  const lines: LegacyLine[] = [];
  for (;;) {
    const i = u16(p); p += 2;
    if (i === 0xffff) break;
    const s0 = p, diff = bytes[p++]!;
    const diff2 = diff & LD.DIFF2 ? bytes[p++]! : 0;
    const r: LegacyLine = { i, diff, diff2, rest: new Uint8Array() };
    if (diff & LD.FLAG) { r.flags = u16(p); p += 2; }
    if (diff & LD.SPECIAL) { r.special = dv.getInt16(p, true); p += 2; }
    // стороны: смещение текстуры (fixed), верхняя, нижняя, средняя текстура (short) — первая сторона в diff, вторая в diff2
    if (diff & 0x08) p += 4;
    for (const m of [0x10, 0x20, 0x40]) if (diff & m) p += 2;
    if (diff2 & 0x01) p += 4;
    for (const m of [0x02, 0x04, 0x08]) if (diff2 & m) p += 2;
    if ((diff & 0x04) || (diff2 & 0xf0)) throw new Error(`Doom Legacy: линия ${i}: неизвестные поля 0x${diff.toString(16)}/0x${diff2.toString(16)}`);
    r.rest = bytes.slice(s0, p);
    lines.push(r);
    if (p > bytes.length) throw new Error('Doom Legacy: линии выходят за файл');
  }
  const thinkersAt = p;
  const thinkers: LegacyThinker[] = [];
  for (;;) {
    if (p >= bytes.length) throw new Error('Doom Legacy: нет конца списка мыслителей');
    const tc = bytes[p]!;
    if (tc === LEGACY_END) break;
    if (tc === 0) {
      const s0 = p;
      p++;
      const diff = u32(p), ptr = u32(p + 4);
      p += 8;
      let spawn: number | null = null;
      if (diff & 1) { spawn = u16(p); p += 2; }
      const fields = new Map<number, Uint8Array>();
      for (const bit of ORDER) {
        if (!(diff & (2 ** bit))) continue;
        const n = FIELD[bit];
        if (!n) throw new Error(`Doom Legacy: объект на ${s0}: неизвестное поле (бит ${bit})`);
        fields.set(bit, bytes.slice(p, p + n));
        p += n;
      }
      if (diff >>> 27) throw new Error(`Doom Legacy: объект на ${s0}: неизвестные биты 0x${diff.toString(16)}`);
      thinkers.push({ kind: 'mobj', diff, ptr, spawn, fields });
      continue;
    }
    const size = SPECIAL_SIZE[tc];
    if (!size) throw new Error(`Doom Legacy: мыслитель класса ${tc} на ${p} (двери, лифты и полы в движении не разбираются)`);
    thinkers.push({ kind: 'raw', bytes: bytes.slice(p, p + 1 + size) });
    p += 1 + size;
  }
  const tail = bytes.slice(p);
  if (tail[tail.length - 1] !== 0x1d) throw new Error('Doom Legacy: нет байта 0x1D в конце');
  return {
    bytes, description: cstr(bytes, 0, 24), version: cstr(bytes, 24, 16), netvars, skill, episode, map, inGame, leveltime, miscAt,
    players, worldAt, sectors, lines, thinkersAt, thinkers, tail,
  };
}

const le32 = (v: number) => { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, v | 0, true); return b; };
const le16 = (v: number) => { const b = new Uint8Array(2); new DataView(b.buffer).setInt16(0, v, true); return b; };

/** Поле объекта как число (i32; u16 для STATE и SPRITE; u8 для PLAYER). */
export function legacyField(m: LegacyMobj, bit: number, k = 0): number | undefined {
  const f = m.fields.get(bit);
  if (!f) return undefined;
  const dv = new DataView(f.buffer, f.byteOffset, f.byteLength);
  if (f.length === 1) return f[0];
  if (f.length === 2) return dv.getUint16(0, true);
  return dv.getInt32(k * 4, true);
}
export function setLegacyField(m: LegacyMobj, bit: number, values: number[]): void {
  const n = FIELD[bit]!;
  const b = new Uint8Array(n), dv = new DataView(b.buffer);
  if (n === 1) b[0] = values[0]!;
  else if (n === 2) dv.setUint16(0, values[0]!, true);
  else values.forEach((v, i) => dv.setInt32(i * 4, v | 0, true));
  m.fields.set(bit, b);
  m.diff = (m.diff | (2 ** bit)) >>> 0;
}

/** Собрать файл: всё до мира как есть (с правками байтов), мир и мыслители — заново из записей. */
export function writeLegacySave(s: LegacySave, head: Uint8Array, sectors = s.sectors, lines = s.lines, thinkers = s.thinkers): Uint8Array {
  const parts: Uint8Array[] = [head.subarray(0, s.worldAt)];
  for (const r of sectors) parts.push(le16(r.i), r.rest);
  parts.push(Uint8Array.of(0xff, 0xff));
  for (const r of lines) parts.push(le16(r.i), r.rest);
  parts.push(Uint8Array.of(0xff, 0xff));
  for (const t of thinkers) {
    if (t.kind === 'raw') { parts.push(t.bytes); continue; }
    parts.push(Uint8Array.of(0), le32(t.diff), le32(t.ptr));
    if (t.diff & 1) parts.push(le16(t.spawn ?? 0));
    for (const bit of ORDER) if (t.diff & (2 ** bit)) parts.push(t.fields.get(bit)!);
  }
  parts.push(s.tail);
  const out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let o = 0;
  for (const x of parts) { out.set(x, o); o += x.length; }
  return out;
}

/** Запись линии с новым special (остальные поля записи сохраняются; без записи — только special). */
export function legacyLineWithSpecial(lines: LegacyLine[], i: number, special: number): LegacyLine[] {
  const old = lines.find((l) => l.i === i);
  const diff = (old?.diff ?? 0) | LD.SPECIAL;
  const rest: Uint8Array[] = [Uint8Array.of(diff)];
  if (old && old.diff & LD.DIFF2) rest.push(Uint8Array.of(old.diff2));
  if (old?.flags !== undefined) rest.push(Uint8Array.of(old.flags & 255, old.flags >> 8));
  rest.push(le16(special));
  if (old) rest.push(lineTail(old));
  const r: LegacyLine = { i, diff, diff2: old?.diff2 ?? 0, flags: old?.flags, special, rest: new Uint8Array(rest.reduce((n, x) => n + x.length, 0)) };
  let o = 0;
  for (const x of rest) { r.rest.set(x, o); o += x.length; }
  return [...lines.filter((l) => l.i !== i), r].sort((a, b) => a.i - b.i);
}
