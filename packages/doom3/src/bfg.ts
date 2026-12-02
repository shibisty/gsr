// DOOM 3: BFG Edition (папка GAME-<слот>, idCommonLocal::SaveGame, framework/Common_load.cpp):
//   gamedata.save — 4 байта контрольной суммы (MD5_BlockChecksum, старший байт первым), затем
//     имя игры, карта (int длина + текст), consoleUsed (байт), serverInfo (idDict),
//     затем состояние игры, сжатое raw deflate блоками по 128 КБ; последние 4 байта каждого блока — его контрольная сумма;
//     числа состояния — big-endian (idSaveGame::WriteInt → idFile::WriteBig), строки — смещения в gamedata.strings;
//   gamedata.strings — 4 байта контрольной суммы, затем таблица строк (int длина + текст): строки состояния
//     записаны смещениями в эту таблицу;
//   game.details — текст INI (карта, место, сложность, время игры, версия).
import { inflateRaw } from '@gsrjs/codecs';
import { Reader, type D3Dict } from './save';

export const BFG_BLOCK = 128 * 1024;

export interface BfgSave {
  game: string;
  map: string;
  consoleUsed: boolean;
  serverInfo: D3Dict;
  /** Распакованное состояние игры (если поток распаковался). */
  state: Uint8Array | null;
  build: number;
  objects: (string | number)[];
}

/** game.details: key=value, секции [префикс] для ключей «префикс/ключ». */
export function parseIni(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  let prefix = '';
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (!l) continue;
    const sec = l.match(/^\[(.*)\]$/);
    if (sec) { prefix = sec[1]!; continue; }
    const eq = l.indexOf('=');
    if (eq < 0) continue;
    let v = l.slice(eq + 1).trim();
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1).replace(/\\(.)/g, (_, c: string) => (c === 'n' ? '\n' : c));
    out[(prefix ? `${prefix}/` : '') + l.slice(0, eq).trim()] = v;
  }
  return out;
}

/** Убрать контрольные суммы блоков из сжатого потока. */
export function unblock(z: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [];
  for (let p = 0; p < z.length; p += BFG_BLOCK) {
    const end = Math.min(z.length, p + BFG_BLOCK);
    parts.push(z.subarray(p, end - 4));
  }
  const out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let o = 0; for (const x of parts) { out.set(x, o); o += x.length; }
  return out;
}

export function bfgString(strings: Uint8Array | undefined, offset: number): string | number {
  if (!strings || offset < 0) return offset;
  const at = 4 + offset;
  if (at + 4 > strings.length) return offset;
  const n = new DataView(strings.buffer, strings.byteOffset, strings.byteLength).getInt32(at, true);
  if (n < 0 || at + 4 + n > strings.length) return offset;
  let s = '';
  for (let i = 0; i < n; i++) s += String.fromCharCode(strings[at + 4 + i]!);
  return s;
}

export function parseBfgSave(bytes: Uint8Array, strings?: Uint8Array): BfgSave {
  const r = new Reader(bytes.subarray(4));
  const game = r.lstr(64);
  const map = r.lstr(256);
  const consoleUsed = r.u8() !== 0;
  const serverInfo = r.dict();
  let state: Uint8Array | null = null, build = 0;
  const objects: (string | number)[] = [];
  try {
    state = inflateRaw(unblock(bytes.subarray(4 + r.p)));
    // состояние пишется idFile::WriteBig — числа big-endian
    const dv = new DataView(state.buffer, state.byteOffset, state.byteLength);
    // idGameLocal::SaveGame начинает с WriteObjectList: число объектов, затем смещения имён классов (номера сборки в потоке нет)
    const count = dv.getInt32(0, false);
    if (count > 0 && count < 100000 && 4 + count * 4 <= state.length) for (let i = 0; i < count; i++) objects.push(bfgString(strings, dv.getInt32(4 + i * 4, false)));
  } catch { /* поток не распаковался — остаётся заголовок */ }
  return { game, map, consoleUsed, serverInfo, state, build, objects };
}
