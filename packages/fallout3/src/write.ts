// Пересборка сейва Fallout 3 / New Vegas, когда меняются длины записей: changeForms записываются заново,
// массив FormID может расти, таблица расположения (FLT) пересчитывается. Всё остальное копируется как было.
// Без изменений результат совпадает с исходным файлом байт в байт (проверено на 38 сейвах).
//
// Файл: заголовок | скриншот | плагины | FLT | global data 1 | changeForms | global data 3 | FormID[] | массив миров
import type { ChangeForm } from '@gsrjs/esp';
import type { FosSave } from './fos';

export interface FosRebuild {
  /** Новые данные changeForm по индексу (длина может отличаться). */
  data?: Map<number, Uint8Array>;
  /** Новые changeForm в конец списка. */
  append?: ChangeForm[];
  /** Новые FormID в конец массива (индексы для RefID типа 0 продолжают нумерацию). */
  formIDs?: number[];
  /** Новые флаги changeForm по индексу (когда в запись добавляется часть данных). */
  flags?: Map<number, number>;
  /** Замена куска заголовка (например, имени игрока): с позиции at убрать remove байт и вставить insert. */
  header?: { at: number; remove: number; insert: Uint8Array };
}

/** Размер поля длины по значению: 0 — u8, 1 — u16, 2 — u32. */
const sizeClass = (n: number, old: number) => Math.max(old, n < 0x100 ? 0 : n < 0x10000 ? 1 : 2);

export function rebuildFos(u: Uint8Array, s: FosSave, ch: FosRebuild): Uint8Array {
  const f = s.flt, two = s.diag.cfTwoLens;
  const forms = s.changeForms.map((c, i) => ({ c, data: ch.data?.get(i) ?? c.data, tb: (c.type & 63) | ((c.sizeClass ?? 0) << 6) }));
  for (const c of ch.append ?? []) forms.push({ c, data: c.data, tb: c.type & 63 });
  const flagsOf = new Map<ChangeForm, number>();
  for (const [i, v] of ch.flags ?? []) flagsOf.set(s.changeForms[i]!, v);
  // changeForms
  const parts: Uint8Array[] = [];
  for (const { c, data, tb } of forms) {
    const sc = sizeClass(Math.max(data.length, two ? c.len2 : 0), tb >> 6), w = sc === 0 ? 1 : sc === 1 ? 2 : 4;
    const head = new Uint8Array(9 + w * (two ? 2 : 1)), dv = new DataView(head.buffer);
    head.set(c.refRaw, 0); dv.setUint32(3, (flagsOf.get(c) ?? c.flags) >>> 0, true); head[7] = (tb & 63) | (sc << 6); head[8] = c.version;
    const put = (o: number, v: number) => (w === 1 ? (head[o] = v) : w === 2 ? dv.setUint16(o, v, true) : dv.setUint32(o, v, true));
    put(9, data.length);
    if (two) put(9 + w, c.len2);
    parts.push(head, data);
  }
  const cfBytes = concat(parts);
  // массив FormID
  const dv0 = new DataView(u.buffer, u.byteOffset, u.byteLength), n0 = dv0.getUint32(f.fid, true), add = ch.formIDs ?? [];
  const fidBytes = new Uint8Array(4 + (n0 + add.length) * 4), fdv = new DataView(fidBytes.buffer);
  fdv.setUint32(0, n0 + add.length, true);
  fidBytes.set(u.subarray(f.fid + 4, f.fid + 4 + n0 * 4), 4);
  add.forEach((id, i) => fdv.setUint32(4 + (n0 + i) * 4, id >>> 0, true));
  // заголовок: замена куска внутри него меняет его размер (u32 по смещению 11) и сдвигает всё дальше
  let head: Uint8Array = u.slice(0, f.cf), dh = 0;
  if (ch.header) {
    const { at, remove, insert } = ch.header;
    head = concat([u.subarray(0, at), insert, u.subarray(at + remove, f.cf)]);
    dh = insert.length - remove;
    const hdv = new DataView(head.buffer);
    hdv.setUint32(11, hdv.getUint32(11, true) + dh, true);
  }
  const g3 = u.subarray(f.g3, f.fid), tail = u.subarray(f.fid + 4 + n0 * 4);
  const out = concat([head, cfBytes, g3, fidBytes, tail]);
  // FLT: fid, unk, g1, cf, g3, g1c, g3c, cfc
  const dCf = cfBytes.length - (f.g3 - f.cf), dFid = fidBytes.length - (4 + n0 * 4);
  const step = f.delim ? 5 : 4, odv = new DataView(out.buffer);
  const set = (i: number, v: number) => odv.setUint32(f.start + dh + i * step, v >>> 0, true);
  set(0, f.fid + dh + dCf); set(1, f.unk + dh + dCf + dFid); set(2, f.g1 + dh); set(3, f.cf + dh); set(4, f.g3 + dh + dCf); set(7, forms.length);
  return out;
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let p = 0;
  for (const x of parts) { out.set(x, p); p += x.length; }
  return out;
}
