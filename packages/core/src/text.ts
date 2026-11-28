/**
 * Text decoding with code page detection.
 *
 * @module
 */
// Кодировки строк сейвов: UTF-8 или однобайтовые Windows-кодировки (кириллица в старых сейвах — windows-1251).

export type StringEncoding = 'auto' | 'utf-8' | 'windows-1251' | 'windows-1252' | 'windows-1250';
export const STRING_ENCODINGS: readonly StringEncoding[] = ['auto', 'utf-8', 'windows-1251', 'windows-1252', 'windows-1250'];

let encoding: StringEncoding = 'auto';
/** Кодировка строк при чтении (глобальная настройка, как переключатель в интерфейсе). */
export const setStringEncoding = (e: StringEncoding): void => { encoding = e; };
export const getStringEncoding = (): StringEncoding => encoding;

/** Угадать кодировку строки: корректный UTF-8 → utf-8; нет латиницы, но есть байты 0xC0–0xFF → windows-1251; иначе windows-1252. */
export function guessEncoding(b: Uint8Array): Exclude<StringEncoding, 'auto'> {
  try { new TextDecoder('utf-8', { fatal: true }).decode(b); return 'utf-8'; } catch { /* не UTF-8 */ }
  let ascii = 0, high = 0;
  for (const x of b) { if ((x >= 65 && x <= 90) || (x >= 97 && x <= 122)) ascii++; else if (x >= 0xc0) high++; }
  return !ascii && high >= 2 ? 'windows-1251' : 'windows-1252';
}

export function decodeStr(b: Uint8Array, enc: StringEncoding = encoding): string {
  return new TextDecoder(enc === 'auto' ? guessEncoding(b) : enc).decode(b);
}

const tables = new Map<string, Map<number, number>>();
/** Кодировать строку: UTF-8 через TextEncoder, однобайтовые кодировки — обратной таблицей TextDecoder. */
export function encodeStr(s: string, enc: Exclude<StringEncoding, 'auto'>): Uint8Array {
  if (enc === 'utf-8') return new TextEncoder().encode(s);
  let t = tables.get(enc);
  if (!t) {
    t = new Map();
    const all = new Uint8Array(256).map((_, i) => i);
    const chars = new TextDecoder(enc).decode(all);
    for (let i = 0; i < 256; i++) { const c = chars.charCodeAt(i); if (!t.has(c)) t.set(c, i); }
    tables.set(enc, t);
  }
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    const v = t.get(s.charCodeAt(i));
    if (v === undefined) throw new Error(`Символ «${s[i]}» нельзя записать в ${enc}`);
    out[i] = v;
  }
  return out;
}
