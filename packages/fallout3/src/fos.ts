/**
 * The `.fos` container: parsing the header, globals and changeForms.
 *
 * @module
 */
// Fallout 3 / Fallout: New Vegas (.fos, сигнатура FO3SAVEGAME). Формат по fallout.wiki «FOS file format»
// и fnv-save-explorer. Чтение «как есть»; запись пока не поддерживается.
import { Reader, decodeStr, tr } from '@gsrjs/core';
import type { ChangeForm } from '@gsrjs/esp';

export const MISC_FO3 = ['Quests Completed', 'Locations Discovered', 'People Killed', 'Creatures Killed', 'Locks Picked', 'Computers Hacked',
  'Stimpaks Taken', 'Rad-X Taken', 'RadAway Taken', 'Chems Taken', 'Times Addicted', 'Mines Disarmed', 'Speech Successes', 'Pockets Picked',
  'Pants Exploded', 'Books Read', 'Bobbleheads Found', 'Weapons Created', 'People Mezzed', 'Captives Rescued', 'Sandman Kills',
  'Paralyzing Punches', 'Robots Disabled', 'Contracts Completed', 'Corpses Eaten', 'Mysterious Stranger Visits'];
/** Порядок Misc Stats в New Vegas (43 счётчика) — свой, не продолжение списка Fallout 3. Сверено с настоящими сейвами. */
export const MISC_FNV = ['Quests Completed', 'Locations Discovered', 'People Killed', 'Creatures Killed', 'Locks Picked', 'Computers Hacked',
  'Stimpaks Taken', 'Rad-X Taken', 'RadAway Taken', 'Chems Taken', 'Times Addicted', 'Mines Disarmed', 'Speech Successes', 'Pockets Picked',
  'Pants Exploded', 'Books Read', 'Health From Stimpaks', 'Weapons Created', 'Health From Food', 'Water Consumed', 'Sandman Kills',
  'Paralyzing Punches', 'Robots Disabled', 'Times Slept', 'Corpses Eaten', 'Mysterious Stranger Visits', 'Doctor Bags Used',
  'Challenges Completed', 'Miss Fortunate Occurrences', 'Disintegrations', 'Have Limbs Crippled', 'Speech Failures', 'Items Crafted',
  'Weapon Modifications', 'Items Repaired', 'Total Things Killed', 'Dismembered Limbs', 'Caravan Games Won', 'Caravan Games Lost',
  'Barter Amount Traded', 'Roulette Games Played', 'Blackjack Games Played', 'Slots Games Played'];

/** Чтение с необязательными разделителями «|» (0x7C) между полями. */
export class FosReader extends Reader {
  d(): void { if (this.u8[this.p] === 0x7c) this.p++; }
  need7C(): void { if (this.u8_() !== 0x7c) throw new Error('нет разделителя | на позиции ' + (this.p - 1)); }
  pstr(): string { const n = this.u16(); this.need7C(); const b = this.bytes(n); this.need7C(); return decodeStr(b); }
}

export interface FosHeader {
  version: number; language?: string; width: number; height: number; saveNumber: number;
  playerName: string; playerTitle: string; level: number; location: string; playtime: string;
  /** Смещение имени игрока в файле (u16 длина | «|» | байты | «|»). */
  nameAt: number;
}
export interface FosTable { delim: boolean; start: number; tableEnd: number; fid: number; unk: number; g1: number; cf: number; g3: number; g1c: number; g3c: number; cfc: number; pad: number }
export interface GlobalBlock { type: number; data: Uint8Array; /** Смещение данных в файле. */ offset: number }
export interface FosSave {
  gameId: 'fo3' | 'fnv';
  header: FosHeader;
  shot: { w: number; h: number; data: Uint8Array };
  plugins: string[];
  flt: FosTable;
  global1: GlobalBlock[];
  global3: GlobalBlock[];
  changeForms: ChangeForm[];
  formIDs: number[];
  diag: { trailer: number; pluginStructSize: number; pluginEndOk: boolean; seqEnd: number; expEnd: number; fltShift: number; g1EndOk: boolean; cfTwoLens: boolean; cfOk: boolean; cfEnd: number; formIdEndOk: boolean };
}

function readHeader(u: Uint8Array, shotStart: number, withLang: boolean): FosHeader {
  const r = new FosReader(u, 15);
  const version = r.u32(); r.d();
  let language: string | undefined;
  if (withLang) { const lb = r.bytes(64); let e = 0; while (e < 64 && lb[e]) e++; language = new TextDecoder().decode(lb.subarray(0, e)); r.d(); }
  const width = r.u32(); r.d();
  const height = r.u32(); r.d();
  const saveNumber = r.u32(); r.d();
  const nameAt = r.p, playerName = r.pstr(), playerTitle = r.pstr(), level = r.u32(); r.d();
  const location = r.pstr(), playtime = r.pstr();
  if (r.p !== shotStart || !width || !height || width > 8192 || height > 8192 || shotStart + width * height * 3 > u.length)
    throw new Error('заголовок не сошёлся с saveHeaderSize');
  return { version, language, width, height, saveNumber, playerName, playerTitle, level, location, playtime, nameAt };
}

function readFLT(u: Uint8Array, p: number): FosTable | null {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  for (const delim of [false, true]) {
    const step = delim ? 5 : 4, v: number[] = [];
    let ok = true;
    for (let i = 0; i < 8 && ok; i++) {
      const o = p + i * step;
      if (o < 0 || o + step > u.length || (delim && u[o + 4] !== 0x7c)) { ok = false; break; }
      v.push(dv.getUint32(o, true));
    }
    if (!ok) continue;
    const [fid, unk, g1, cf, g3, g1c, g3c, cfc] = v as [number, number, number, number, number, number, number, number], end = p + 8 * step;
    if (g1 >= end && g1 < cf && cf < g3 && g3 < fid && fid < unk && unk <= u.length && g1c <= 64 && g3c <= 64 && cfc > 0 && cfc < 5e6)
      return { delim, start: p, tableEnd: end, fid, unk, g1, cf, g3, g1c, g3c, cfc, pad: g1 - end };
  }
  return null;
}

function readGlobals(u: Uint8Array, p: number, n: number): { out: GlobalBlock[]; end: number } {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), out: GlobalBlock[] = [];
  let q = p;
  for (let i = 0; i < n; i++) {
    const type = dv.getUint32(q, true), len = dv.getUint32(q + 4, true);
    if (q + 8 + len > u.length) throw new Error('global data выходит за файл');
    out.push({ type, data: u.slice(q + 8, q + 8 + len), offset: q + 8 });
    q += 8 + len;
  }
  return { out, end: q };
}

function walkCF(u: Uint8Array, p: number, count: number, twoLens: boolean): { out: ChangeForm[]; end: number } {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), out: ChangeForm[] = [];
  let q = p;
  for (let i = 0; i < count; i++) {
    if (q + 9 > u.length) throw new Error('changeForm за границей файла');
    const refRaw = u.slice(q, q + 3), flags = dv.getUint32(q + 3, true), tb = u[q + 7]!, version = u[q + 8]!;
    q += 9;
    const sz = tb >> 6;
    const rd = () => { let v: number; if (sz === 0) { v = u[q]!; q += 1; } else if (sz === 1) { v = dv.getUint16(q, true); q += 2; } else { v = dv.getUint32(q, true); q += 4; } return v; };
    const len1 = rd(), len2 = twoLens ? rd() : 0;
    if (q + len1 > u.length) throw new Error('changeForm: длина выходит за файл');
    out.push({ refRaw, flags, type: tb & 63, version, len2, data: u.slice(q, q + len1), offset: q, sizeClass: sz });
    q += len1;
  }
  return { out, end: q };
}

export const isFos = (head: Uint8Array): boolean => new TextDecoder('latin1').decode(head.subarray(0, 11)) === 'FO3SAVEGAME';

export function parseFos(bytes: Uint8Array): FosSave {
  const u = bytes, dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  if (!isFos(u)) throw new Error(tr('fos.err.sig'));
  const headerSize = dv.getUint32(11, true), shotStart = 15 + headerSize;
  let header: FosHeader | null = null, withLang = false, lastErr: unknown;
  for (const wl of [false, true]) { try { header = readHeader(u, shotStart, wl); withLang = wl; break; } catch (e) { lastErr = e; } }
  if (!header) throw new Error('Не удалось разобрать заголовок FO3/FNV: ' + (lastErr as Error)?.message);

  const shotLen = header.width * header.height * 3;
  const shotRaw = u.slice(shotStart, shotStart + shotLen);
  const r = new FosReader(u, shotStart + shotLen);
  const trailer = r.u8_(), pluginStructSize = r.u32(), pluginCount = r.u8_(); r.d();
  const pStart = r.p, plugins: string[] = [];
  for (let i = 0; i < pluginCount; i++) plugins.push(r.pstr());
  const seqEnd = r.p, expEnd = pStart + pluginStructSize - 2;

  // File Location Table: сразу после плагинов, затем в небольшом окне вокруг
  let flt: FosTable | null = null;
  for (const base of [seqEnd, expEnd]) { flt = readFLT(u, base); if (flt) break; }
  for (let sh = -16; sh <= 96 && !flt; sh++) flt = readFLT(u, seqEnd + sh);
  if (!flt) throw new Error('Не найдена таблица расположения данных после списка плагинов. Первые байты: ' + [...u.subarray(seqEnd, seqEnd + 48)].map((b) => b.toString(16).padStart(2, '0')).join(' '));

  const g1 = readGlobals(u, flt.g1, flt.g1c);
  const g3 = readGlobals(u, flt.g3, flt.g3c);
  let cf: { out: ChangeForm[]; end: number; two: boolean; ok: boolean } | null = null;
  for (const two of [false, true]) {
    try {
      const w = walkCF(u, flt.cf, flt.cfc, two);
      if (w.end === flt.g3) { cf = { ...w, two, ok: true }; break; }
      cf ??= { ...w, two, ok: false };
    } catch { /* следующий вариант */ }
  }
  if (!cf) throw new Error('Не удалось пройти changeForms');

  const n = dv.getUint32(flt.fid, true);
  if (n > 1e7 || flt.fid + 4 + n * 4 > u.length) throw new Error('Массив formID за границей файла');
  const formIDs: number[] = [];
  for (let i = 0; i < n; i++) formIDs.push(dv.getUint32(flt.fid + 4 + i * 4, true));

  return {
    gameId: withLang ? 'fnv' : 'fo3', header, shot: { w: header.width, h: header.height, data: shotRaw }, plugins, flt,
    global1: g1.out, global3: g3.out, changeForms: cf.out, formIDs,
    diag: { trailer, pluginStructSize, pluginEndOk: seqEnd === expEnd, seqEnd, expEnd, fltShift: flt.start - seqEnd, g1EndOk: g1.end === flt.cf, cfTwoLens: cf.two, cfOk: cf.ok, cfEnd: cf.end, formIdEndOk: flt.fid + 4 + n * 4 <= flt.unk },
  };
}

export function readFosMiscStats(data: Uint8Array, fnv?: boolean): { name: string; value: number; at: number }[] {
  const r = new FosReader(data), n = r.u32();
  r.d();
  const names = (fnv ?? n > MISC_FO3.length) ? MISC_FNV : MISC_FO3, out: { name: string; value: number; at: number }[] = [];
  for (let i = 0; i < n; i++) { const at = r.p; out.push({ name: names[i] ?? `stat #${i}`, value: r.u32(), at }); r.d(); }
  return out;
}
