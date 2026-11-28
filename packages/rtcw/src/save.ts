// Сейв Return to Castle Wolfenstein (.svg) по RTCW-SP src/game/g_save.c (G_SaveGame):
//   версия (int, 13–18), карта [64], level.time, общее время игры (мс), эпизод (v ≥ 13),
//   строка для меню загрузки (длина + текст: «КАРТА\nВремя: …\nЗдоровье: N»), дата и время (9 int, v ≥ 15),
//   музыка [64], туман (длина + текст), сложность (int);
//   sizeof(gentity_t), затем объекты: номер, длина, RLE-блок gentity_t, строки его полей F_STRING/F_FUNCTION; −1;
//   sizeof(gclient_t), клиенты: номер, длина, RLE-блок gclient_t; −1;
//   sizeof(cast_state_t), состояния ИИ: номер, длина, RLE-блок, имена функций; −1.
// RLE (G_Save_Encode): байт счётчика; старший бит — столько нулей, иначе столько байтов данных следом.
// Смещения полей — 32-битная qagamex86.dll (MSVC), посчитаны clang -target i686-pc-windows-msvc по g_local.h.

export const RTCW_SIZES = { gentity: 1416, gclient: 2096 } as const;
/** Смещения в gclient_t (playerState_t — в начале, без указателей). */
export const CL = { origin: 20, weapon: 164, clientNum: 160, viewangles: 176, stats: 208, persistant: 272, powerups: 336, ammo: 400, ammoclip: 656, holdable: 912, holding: 976, weapons: 980, netname: 1548, maxHealth: 1592 } as const;
/** Смещения в gentity_t. */
export const ENT = { number: 0, eType: 4, origin: 648, inuse: 684, spawnflags: 692, health: 984, takedamage: 988, aiCharacter: 1120 } as const;
/** Строковые поля gentity_t в порядке записи (gentityFields_17, затем gentityFields_18). */
export const ENT_STRINGS: readonly [string, number][] = [
  ['classname', 688], ['model', 704], ['model2', 708], ['message', 848], ['target', 860], ['targetname', 868], ['team', 872],
  ['think', 944], ['reached', 948], ['blocked', 952], ['touch', 956], ['use', 960], ['pain', 964], ['die', 968],
  ['aiAttributes', 1100], ['aiName', 1104], ['AIScript_AlertEntity', 1112], ['aiSkin', 1124], ['aihSkin', 1128],
  ['dl_stylestring', 1144], ['dl_shader', 1148], ['spawnitem', 1224], ['track', 1260], ['scriptName', 1264],
  ['scriptStatus.animatingParams', 1296], ['tagName', 1364], ['targetdeath', 864],
];

export const rleDecode = (inp: Uint8Array, size: number): Uint8Array => {
  const out = new Uint8Array(size);
  let i = 0, o = 0;
  while (i < inp.length) {
    const c = inp[i++]!;
    if (c & 0x80) { o += c & 0x7f; continue; }
    out.set(inp.subarray(i, i + c), o);
    o += c; i += c;
  }
  if (o !== size) throw new Error(`RTCW: блок раскрылся в ${o} байт вместо ${size}`);
  return out;
};
export const rleEncode = (raw: Uint8Array): Uint8Array => {
  const out: number[] = [];
  let r = 0;
  while (r < raw.length) {
    const zero = raw[r] === 0;
    let n = 0;
    const s = r;
    while (r < raw.length && (raw[r] === 0) === zero && n < 127) { r++; n++; }
    if (zero) out.push(n | 0x80);
    else { out.push(n); for (let k = s; k < r; k++) out.push(raw[k]!); }
  }
  return Uint8Array.from(out);
};

/** Размер, который даёт RLE-поток (или −1, если поток не сходится в границах). */
const rleSize = (b: Uint8Array, at: number, len: number): number => {
  let i = at, o = 0;
  const end = at + len;
  while (i < end) { const c = b[i++]!; if (c & 0x80) o += c & 0x7f; else { o += c; i += c; } }
  return i === end ? o : -1;
};

export const cstr = (b: Uint8Array, at: number, n: number): string => {
  let s = '';
  for (let i = at; i < at + n && i < b.length && b[i]; i++) s += String.fromCharCode(b[i]!);
  return s;
};

export interface RtcwBlock { index: number; /** Положение счётчика длины. */ lenAt: number; dataAt: number; length: number; data: Uint8Array; strings: Record<string, string>; end: number }
export interface RtcwSave {
  bytes: Uint8Array;
  version: number;
  map: string;
  levelTime: number;
  playTime: number;
  episode: number;
  info: string;
  infoAt: number;
  time?: number[];
  music: string;
  fog: string;
  skill: number;
  entitySize: number;
  entities: RtcwBlock[];
  clientSize: number;
  clients: RtcwBlock[];
  /** Блоки объектов разобраны (размер gentity_t совпал с оригинальным); иначе секция пропущена поиском. */
  layoutKnown: boolean;
}

/** Похоже ли на .svg RTCW: версия 10–40, затем имя карты печатными символами. */
export function rtcwSniff(head: Uint8Array): boolean {
  if (head.length < 72) return false;
  const v = new DataView(head.buffer, head.byteOffset, head.byteLength).getInt32(0, true);
  if (v < 10 || v > 40) return false;
  const m = cstr(head, 4, 64);
  return m.length > 0 && /^[\w\-/]+$/.test(m);
}

export function parseRtcwSave(bytes: Uint8Array): RtcwSave {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const i32 = (p: number) => dv.getInt32(p, true);
  let p = 0;
  const version = i32(p); p += 4;
  if (version < 11 || version > 40) throw new Error(`RTCW: версия сейва ${version}`);
  const map = cstr(bytes, p, 64); p += 64;
  const levelTime = i32(p); p += 4;
  const playTime = i32(p); p += 4;
  let episode = 0;
  if (version >= 13) { episode = i32(p); p += 4; }
  const ilen = i32(p); p += 4;
  const infoAt = p;
  const info = cstr(bytes, p, ilen); p += ilen;
  let time: number[] | undefined, music = '', fog = '', skill = -1;
  if (version >= 15) {
    time = Array.from({ length: 9 }, (_, k) => i32(p + k * 4)); p += 36;
    music = cstr(bytes, p, 64); p += 64;
    if (version >= 16) {
      const flen = i32(p); p += 4;
      fog = cstr(bytes, p, flen); p += flen;
      if (flen === 0 && cstr(bytes, p, 4) === 'none') p += 4;
    }
    skill = i32(p); p += 4;
  }
  const entitySize = i32(p); p += 4;
  const entities: RtcwBlock[] = [];
  const layoutKnown = entitySize === RTCW_SIZES.gentity;
  if (layoutKnown) {
    for (;;) {
      const index = i32(p); p += 4;
      if (index === -1) break;
      const length = i32(p);
      const lenAt = p; p += 4;
      if (index < 0 || index >= 1024 || length <= 0 || p + length > bytes.length) throw new Error(`RTCW: плохой блок объекта ${index}`);
      const data = rleDecode(bytes.subarray(p, p + length), entitySize);
      const dataAt = p; p += length;
      const ddv = new DataView(data.buffer);
      const strings: Record<string, string> = {};
      for (const [name, off] of ENT_STRINGS) {
        const n = ddv.getInt32(off, true);
        if (n < 0 || p + n > bytes.length) throw new Error(`RTCW: строка ${name} объекта ${index} выходит за файл`);
        if (n) { strings[name] = cstr(bytes, p, n); p += n; }
      }
      entities.push({ index, lenAt, dataAt, length, data, strings, end: p });
    }
  } else {
    // Неизвестная сборка (RealRTCW, 64 бита): ищем начало клиентов — −1, размер gclient_t, номер клиента и
    // RLE-блок, который раскрывается ровно в этот размер.
    let found = -1;
    for (let q = p; q + 16 <= bytes.length; q++) {
      if (i32(q) !== -1) continue;
      const size = i32(q + 4), idx = i32(q + 8), len = i32(q + 12);
      if (size < 512 || size > 65536 || idx < 0 || idx > 63 || len <= 0 || q + 16 + len > bytes.length) continue;
      if (rleSize(bytes, q + 16, len) === size) { found = q + 4; break; }
    }
    if (found < 0) throw new Error('RTCW: не найдена секция клиентов');
    p = found;
  }
  const clientSize = i32(p); p += 4;
  const clients: RtcwBlock[] = [];
  for (;;) {
    const index = i32(p); p += 4;
    if (index === -1) break;
    const length = i32(p);
    const lenAt = p; p += 4;
    if (index < 0 || index > 63 || length <= 0 || p + length > bytes.length) throw new Error(`RTCW: плохой блок клиента ${index}`);
    const data = rleDecode(bytes.subarray(p, p + length), clientSize);
    const dataAt = p; p += length;
    clients.push({ index, lenAt, dataAt, length, data, strings: {}, end: p });
  }
  return { bytes, version, map, levelTime, playTime, episode, info, infoAt, time, music, fog, skill, entitySize, entities, clientSize, clients, layoutKnown };
}

/** Пересобрать файл с изменёнными блоками (RLE заново, длины обновлены) и строкой меню. */
export function rebuildRtcw(save: RtcwSave, changed: Map<RtcwBlock, Uint8Array>, info?: string): Uint8Array {
  const parts: Uint8Array[] = [];
  const b = save.bytes;
  let pos = 0;
  const edits: { at: number; end: number; data: Uint8Array }[] = [];
  if (info !== undefined && info !== save.info) {
    const t = Uint8Array.from(info, (c) => c.charCodeAt(0) & 0xff);
    const l = new Uint8Array(4); new DataView(l.buffer).setInt32(0, t.length, true);
    edits.push({ at: save.infoAt - 4, end: save.infoAt + save.info.length, data: Uint8Array.from([...l, ...t]) });
  }
  for (const [blk, raw] of changed) {
    const enc = rleEncode(raw);
    const l = new Uint8Array(4); new DataView(l.buffer).setInt32(0, enc.length, true);
    edits.push({ at: blk.lenAt, end: blk.dataAt + blk.length, data: Uint8Array.from([...l, ...enc]) });
  }
  edits.sort((x, y) => x.at - y.at);
  for (const e of edits) { parts.push(b.subarray(pos, e.at), e.data); pos = e.end; }
  parts.push(b.subarray(pos));
  const out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let o = 0; for (const x of parts) { out.set(x, o); o += x.length; }
  return out;
}
