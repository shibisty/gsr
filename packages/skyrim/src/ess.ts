/**
 * The `.ess` container: parsing, writing, LZ4 / zlib bodies.
 *
 * @module
 */
// Skyrim LE (версия 9) и SE/AE (версия 12): .ess, сигнатура TESV_SAVEGAME. Чтение, запись без потерь, правка заголовка
// и статистики. Тело SE сжато LZ4 или zlib; неизвестные части (хвост заголовка, unused, хвост тела) сохраняются как есть.
import { lz4Block, lz4Compress, zlibCompress, zlibDecompress } from '@gsrjs/codecs';
import { Reader, Writer, concat, decodeStr, encodeStr, getStringEncoding, guessEncoding, type StringEncoding } from '@gsrjs/core';
import type { ChangeForm } from '@gsrjs/esp';

export const SIGNATURE = 'TESV_SAVEGAME';

export const GLOBAL_TYPES: Record<number, string> = {
  0: 'Misc Stats', 1: 'Player Location', 2: 'TES', 3: 'Global Variables', 4: 'Created Objects', 5: 'Effects',
  6: 'Weather', 7: 'Audio', 8: 'SkyCells', 100: 'Process Lists', 101: 'Combat', 102: 'Interface',
  103: 'Actor Causes', 104: 'Unknown 104', 105: 'Detection Manager', 106: 'Location MetaData',
  107: 'Quest Static Data', 108: 'StoryTeller', 109: 'Magic Favorites', 110: 'PlayerControls',
  111: 'Story Event Manager', 112: 'Ingredient Shared', 113: 'MenuControls', 114: 'MenuTopicManager',
  1000: 'Temp Effects', 1001: 'Papyrus', 1002: 'Anim Objects', 1003: 'Timer', 1004: 'Synchronized Animations', 1005: 'Main',
};
export const CF_TYPES = ['REFR', 'ACHR', 'PMIS', 'PGRE', 'PBEA', 'PFLA', 'CELL', 'INFO', 'QUST', 'NPC_', 'ACTI', 'TACT', 'ARMO', 'BOOK',
  'CONT', 'DOOR', 'INGR', 'LIGH', 'MISC', 'APPA', 'STAT', 'MSTT', 'FURN', 'WEAP', 'AMMO', 'KEYM', 'ALCH', 'IDLM', 'NOTE', 'ECZN', 'CLAS',
  'FACT', 'PACK', 'NAVM', 'WOOP', 'MGEF', 'SMQN', 'SCEN', 'LCTN', 'RELA', 'PHZD', 'PBAR', 'PCON', 'FLST', 'LVLN', 'LVLI', 'LVSP', 'PARW', 'ENCH'];
export const STAT_CATEGORIES = ['General', 'Quest', 'Combat', 'Magic', 'Crafting', 'Crafting2', 'Misc'];
export const cfTypeName = (t: number): string => CF_TYPES[t] ?? `type ${t}`;

/** Поля заголовка в порядке записи. raw — исходные байты строк (чтобы неизменённая строка записалась точно так же). */
export interface EssHeader {
  version: number;
  saveNumber: number;
  playerName: string;
  playerLevel: number;
  location: string;
  gameDate: string;
  race: string;
  sex: number;
  exp: number;
  expToLevel: number;
  fileTime: bigint;
  shotW: number;
  shotH: number;
  /** Тип сжатия тела (только SE): 0 — нет, 1 — zlib, 2 — LZ4. */
  compression: number;
  /** Байты заголовка после известных полей (сохраняются без изменений). */
  tail: Uint8Array;
  raw: Record<'playerName' | 'location' | 'gameDate' | 'race', Uint8Array>;
}

export interface GlobalBlock { type: number; data: Uint8Array }

export interface EssBody {
  formVersion: number;
  pluginInfoRaw: Uint8Array;
  plugins: string[];
  lightPlugins: string[];
  tblStored: Record<string, number>;
  unusedRaw: Uint8Array;
  global1: GlobalBlock[];
  global2: GlobalBlock[];
  global3: GlobalBlock[];
  changeForms: ChangeForm[];
  formIDs: number[];
  visited: number[];
  tailRaw: Uint8Array;
  /** Разница «смещение в таблице − фактическая позиция в теле» (у LE и SE обычно своя константа). */
  delta: number;
  deltas: Record<string, number>;
  deltaOk: boolean;
}

export interface EssSave extends EssBody {
  isSE: boolean;
  header: EssHeader;
  shotRaw: Uint8Array;
  body: Uint8Array;
}

const fileTimeToDate = (ft: bigint): Date => new Date(Number(ft / 10000n) - 11644473600000);
export const essSavedAt = (h: EssHeader): Date => fileTimeToDate(h.fileTime);
export const isEss = (head: Uint8Array): boolean => new TextDecoder('latin1').decode(head.subarray(0, 13)) === SIGNATURE;

function readHeader(raw: Uint8Array): EssHeader {
  const r = new Reader(raw);
  const ws = () => r.bytes(r.u16()).slice();
  const version = r.u32(), saveNumber = r.u32();
  const nameRaw = ws(), playerLevel = r.u32(), locRaw = ws(), dateRaw = ws(), raceRaw = ws();
  const sex = r.u16(), exp = r.f32(), expToLevel = r.f32(), fileTime = r.u64(), shotW = r.u32(), shotH = r.u32();
  const compression = version >= 12 ? r.u16() : 0;
  return {
    version, saveNumber, playerName: decodeStr(nameRaw), playerLevel, location: decodeStr(locRaw), gameDate: decodeStr(dateRaw), race: decodeStr(raceRaw),
    sex, exp, expToLevel, fileTime, shotW, shotH, compression, tail: raw.slice(r.p),
    raw: { playerName: nameRaw, location: locRaw, gameDate: dateRaw, race: raceRaw },
  };
}

/** Кодировка для записи изменённой строки: настройка интерфейса, иначе windows-1252, если хватает, иначе UTF-8 (SE) / windows-1251 (LE). */
export function stringEncodingFor(s: string, isSE: boolean, pref: StringEncoding = getStringEncoding()): Exclude<StringEncoding, 'auto'> {
  if (pref !== 'auto') return pref;
  try { encodeStr(s, 'windows-1252'); return 'windows-1252'; } catch { return isSE ? 'utf-8' : 'windows-1251'; }
}

export function writeHeader(h: EssHeader): Uint8Array {
  const w = new Writer();
  const ws = (k: keyof EssHeader['raw']) => {
    const orig = h.raw[k];
    const b = decodeStr(orig) === h[k] ? orig : encodeStr(h[k], stringEncodingFor(h[k], h.version >= 12));
    if (b.length > 0xffff) throw new Error('Строка слишком длинная');
    w.u16(b.length).push(b);
  };
  w.u32(h.version).u32(h.saveNumber);
  ws('playerName'); w.u32(h.playerLevel); ws('location'); ws('gameDate'); ws('race');
  w.u16(h.sex).f32(h.exp).f32(h.expToLevel).u64(h.fileTime).u32(h.shotW).u32(h.shotH);
  if (h.version >= 12) w.u16(h.compression);
  w.push(h.tail);
  return w.done();
}

export async function parseEss(bytes: Uint8Array): Promise<EssSave> {
  const r = new Reader(bytes);
  if (!isEss(bytes)) throw new Error('Это не сейв Skyrim (нет сигнатуры TESV_SAVEGAME)');
  r.p = 13;
  const headerSize = r.u32();
  const header = readHeader(r.bytes(headerSize));
  const isSE = header.version >= 12;
  const shotRaw = r.bytes(header.shotW * header.shotH * (isSE ? 4 : 3)).slice();
  let body: Uint8Array;
  if (isSE) {
    const rawLen = r.u32(), compLen = r.u32(), comp = r.bytes(compLen);
    if (header.compression === 2) body = lz4Block(comp, rawLen);
    else if (header.compression === 1) body = await zlibDecompress(comp);
    else if (header.compression === 0) body = comp.slice();
    else throw new Error('Неизвестный тип сжатия: ' + header.compression);
  } else body = bytes.slice(r.p);
  return { isSE, header, shotRaw, body, ...parseBody(body) };
}

const TBL_KEYS = ['formIDArrayCountOffset', 'unknownTable3Offset', 'globalData1Offset', 'globalData2Offset',
  'changeFormsOffset', 'globalData3Offset', 'globalData1Count', 'globalData2Count', 'globalData3Count', 'changeFormCount'] as const;

export function parseBody(body: Uint8Array): EssBody {
  const b = new Reader(body);
  const formVersion = b.u8_();
  const pluginInfoRaw = b.bytes(b.u32()).slice();
  const pr = new Reader(pluginInfoRaw);
  const plugins: string[] = [], lightPlugins: string[] = [];
  for (let i = pr.u8_(); i > 0; i--) plugins.push(pr.wstring());
  if (formVersion >= 78 && pr.left >= 2) for (let i = pr.u16(); i > 0; i--) lightPlugins.push(pr.wstring());

  const tbl: Record<string, number> = {};
  for (const k of TBL_KEYS) tbl[k] = b.u32();
  const unusedRaw = b.bytes(60).slice();

  const pos: Record<string, number> = {};
  const readGlobal = (n: number) => { const a: GlobalBlock[] = []; for (let i = 0; i < n; i++) { const type = b.u32(), len = b.u32(); a.push({ type, data: b.bytes(len).slice() }); } return a; };
  pos.globalData1Offset = b.p; const global1 = readGlobal(tbl.globalData1Count!);
  pos.globalData2Offset = b.p; const global2 = readGlobal(tbl.globalData2Count!);

  pos.changeFormsOffset = b.p;
  const changeForms: ChangeForm[] = [];
  for (let i = 0; i < tbl.changeFormCount!; i++) {
    const refRaw = b.bytes(3).slice(), flags = b.u32(), typeByte = b.u8_(), version = b.u8_();
    const sz = typeByte >> 6;
    const rd = sz === 0 ? () => b.u8_() : sz === 1 ? () => b.u16() : () => b.u32();
    const len1 = rd(), len2 = rd();
    changeForms.push({ refRaw, flags, type: typeByte & 63, version, len2, data: b.bytes(len1).slice() });
  }
  // в таблице счётчик global data 3 на единицу меньше реального числа записей
  pos.globalData3Offset = b.p; const global3 = readGlobal(tbl.globalData3Count! + 1);

  pos.formIDArrayCountOffset = b.p;
  const formIDs: number[] = []; for (let i = b.u32(); i > 0; i--) formIDs.push(b.u32());
  const visited: number[] = []; for (let i = b.u32(); i > 0; i--) visited.push(b.u32());
  pos.unknownTable3Offset = b.p;
  const tailRaw = body.slice(b.p);

  const deltas: Record<string, number> = {};
  for (const k of Object.keys(pos)) deltas[k] = tbl[k]! - pos[k]!;
  const delta = deltas.globalData1Offset!;
  return {
    formVersion, pluginInfoRaw, plugins, lightPlugins, tblStored: tbl, unusedRaw, global1, global2, global3, changeForms, formIDs, visited, tailRaw,
    delta, deltas, deltaOk: Object.values(deltas).every((d) => d === delta),
  };
}

function writeGlobals(w: Writer, arr: readonly GlobalBlock[]): void { for (const g of arr) { w.u32(g.type).u32(g.data.length).push(g.data); } }
function writeChangeForms(w: Writer, cfs: readonly ChangeForm[]): void {
  for (const c of cfs) {
    const m = Math.max(c.data.length, c.len2);
    const sz = m > 0xffff ? 2 : m > 0xff ? 1 : 0;
    w.push(c.refRaw).u32(c.flags).u8((sz << 6) | c.type).u8(c.version);
    const wr = sz === 0 ? (v: number) => w.u8(v) : sz === 1 ? (v: number) => w.u16(v) : (v: number) => w.u32(v);
    wr(c.data.length); wr(c.len2); w.push(c.data);
  }
}

/** Собрать тело: смещения таблицы пересчитываются по фактическим размерам секций. */
export function serializeBody(p: EssBody): Uint8Array {
  const sec = (fn: (w: Writer) => void) => { const w = new Writer(); fn(w); return w.done(); };
  const g1 = sec((w) => writeGlobals(w, p.global1)), g2 = sec((w) => writeGlobals(w, p.global2));
  const cf = sec((w) => writeChangeForms(w, p.changeForms)), g3 = sec((w) => writeGlobals(w, p.global3));
  const ids = sec((w) => { w.u32(p.formIDs.length); p.formIDs.forEach((v) => w.u32(v)); w.u32(p.visited.length); p.visited.forEach((v) => w.u32(v)); });
  const start = 1 + 4 + p.pluginInfoRaw.length + 40 + 60;
  const P: Record<string, number> = {};
  P.globalData1Offset = start; P.globalData2Offset = start + g1.length;
  P.changeFormsOffset = P.globalData2Offset + g2.length; P.globalData3Offset = P.changeFormsOffset + cf.length;
  P.formIDArrayCountOffset = P.globalData3Offset + g3.length; P.unknownTable3Offset = P.formIDArrayCountOffset + ids.length;
  const counts: Record<string, number> = { globalData1Count: p.global1.length, globalData2Count: p.global2.length, globalData3Count: Math.max(0, p.global3.length - 1), changeFormCount: p.changeForms.length };
  const w = new Writer();
  w.u8(p.formVersion).u32(p.pluginInfoRaw.length).push(p.pluginInfoRaw);
  for (const k of TBL_KEYS) w.u32(k.endsWith('Offset') ? P[k]! + p.delta : counts[k]!);
  w.push(p.unusedRaw).push(g1).push(g2).push(cf).push(g3).push(ids).push(p.tailRaw);
  return w.done();
}

export async function serializeEss(p: EssSave): Promise<Uint8Array> {
  const body = serializeBody(p), headerRaw = writeHeader(p.header);
  const parts: Uint8Array[] = [new TextEncoder().encode(SIGNATURE), new Writer().u32(headerRaw.length).done(), headerRaw, p.shotRaw];
  if (p.isSE) {
    const ct = p.header.compression;
    const comp = ct === 2 ? lz4Compress(body) : ct === 1 ? await zlibCompress(body) : body;
    parts.push(new Writer().u32(body.length).u32(comp.length).done(), comp);
  } else parts.push(body);
  return concat(parts);
}

// ---------- секции global data ----------
export interface MiscStat { name: string; category: string; value: number; nameRaw: Uint8Array; categoryId: number }

export function readMiscStats(data: Uint8Array): MiscStat[] {
  const r = new Reader(data), out: MiscStat[] = [];
  for (let i = r.u32(); i > 0; i--) {
    const nameRaw = r.bytes(r.u16()).slice(), categoryId = r.u8_(), value = r.i32();
    out.push({ name: decodeStr(nameRaw, 'auto'), category: STAT_CATEGORIES[categoryId] ?? '?', categoryId, value, nameRaw });
  }
  return out;
}
export function writeMiscStats(stats: readonly MiscStat[]): Uint8Array {
  const w = new Writer().u32(stats.length);
  for (const s of stats) w.u16(s.nameRaw.length).push(s.nameRaw).u8(s.categoryId).i32(s.value);
  return w.done();
}

export interface PlayerLocation { nextObjectId: number; worldspace: number; cell: [number, number]; worldspace2: number; pos: [number, number, number] }
export function readPlayerLocation(data: Uint8Array, resolve: (raw: Uint8Array) => number): PlayerLocation {
  const r = new Reader(data);
  const nextObjectId = r.u32(), ws1 = resolve(r.bytes(3)), cx = r.i32(), cy = r.i32(), ws2 = resolve(r.bytes(3));
  return { nextObjectId, worldspace: ws1, cell: [cx, cy], worldspace2: ws2, pos: [r.f32(), r.f32(), r.f32()] };
}

export { guessEncoding };
