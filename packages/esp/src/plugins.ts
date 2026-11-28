// Плагины .esm/.esp/.esl: из записей берутся только EDID и FULL нужных типов — для подписей объектов в сейве.
import { zlibInflate } from '@gsrjs/codecs';

export interface PluginRecord { type: string; id: number; edid?: string; full?: string }
export interface ParsedPlugin { name: string; masters: string[]; records: PluginRecord[]; localized: boolean; esm: boolean; esl: boolean }
export interface StringsTable { get(id: number): string | undefined }
export interface PluginOptions { /** Размер заголовка записи/группы: 24 у Fallout 3/NV и Skyrim (20 — только у Oblivion). */ hdr?: number; want?: ReadonlySet<string> }
/** Типы записей, из которых нужны имена (остальное пропускаем — так быстрее и меньше памяти). */
export const WANT_TES5: Set<string> = new Set(['ARMO','WEAP','BOOK','ALCH','INGR','MISC','AMMO','KEYM','SCRL','SLGM','APPA','NPC_','QUST','CELL','WRLD',
  'LCTN','ACTI','CONT','DOOR','FURN','MGEF','SPEL','ENCH','PERK','FACT','RACE','GLOB','LIGH','SHOU','WOOP','FLST','TREE','FLOR','MSTT','TACT','LVLI','LVLN']);

export const WANT_FO: Set<string> = new Set([...WANT_TES5, 'CREA', 'NOTE', 'IMOD', 'CHIP', 'CCRD', 'CDCK', 'CMNY', 'RCPE', 'TERM', 'AVIF', 'BPTD', 'REPU', 'CHAL', 'COBJ']);
export function parsePlugin(u8: Uint8Array, name: string, getStrings: (plugin: string) => StringsTable | null, opts: PluginOptions = {}): ParsedPlugin {
  const H = opts.hdr ?? 24, want = opts.want ?? WANT_TES5;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const t4 = (b: Uint8Array, o: number) => String.fromCharCode(b[o]!, b[o + 1]!, b[o + 2]!, b[o + 3]!);
  if (t4(u8, 0) !== 'TES4') throw new Error(name + ': это не плагин Bethesda (нет TES4)');
  const zs = (b: Uint8Array, o: number, n: number) => { let e = o; while (e < o + n && b[e]) e++; return new TextDecoder('windows-1252').decode(b.subarray(o, e)); };
  const subs = (b: Uint8Array, start: number, end: number, cb: (type: string, o: number, n: number, d: DataView) => void) => {
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let p = start, big = 0;
    while (p + 6 <= end) {
      const type = t4(b, p), size = d.getUint16(p + 4, true);
      if (type === 'XXXX') { big = d.getUint32(p + 6, true); p += 6 + size; continue; }
      const len = big || size; big = 0;
      cb(type, p + 6, len, d); p += 6 + len;
    }
  };
  const hSize = dv.getUint32(4, true), hFlags = dv.getUint32(8, true);
  const masters: string[] = [];
  subs(u8, H, H + hSize, (type, o, n) => { if (type === 'MAST') masters.push(zs(u8, o, n)); });
  const localized = !!(hFlags & 0x80);
  const strings = localized ? getStrings(name) : null;
  const records: PluginRecord[] = [];

  const walk = (p: number, end: number): void => {
    while (p + H <= end) {
      const type = t4(u8, p), size = dv.getUint32(p + 4, true);
      if (type === 'GRUP') {
        const gt = dv.getUint32(p + 12, true);
        if (gt < 6 || gt > 10) walk(p + H, p + size); // дети ячеек (REFR/ACHR…) пропускаем
        p += size; continue;
      }
      if (want.has(type)) {
        const flags = dv.getUint32(p + 8, true), id = dv.getUint32(p + 12, true);
        let buf = u8, s = p + H, e = p + H + size;
        if (flags & 0x40000) { buf = zlibInflate(u8.subarray(s + 4, e), dv.getUint32(s, true)); s = 0; e = buf.length; }
        const rec: PluginRecord = { type, id };
        subs(buf, s, e, (st, o, n, d) => {
          if (st === 'EDID') rec.edid = zs(buf, o, n);
          else if (st === 'FULL') {
            if (localized) { if (n === 4) { const v = strings?.get(d.getUint32(o, true)); if (v) rec.full = v; } }
            else rec.full = zs(buf, o, n);
          }
        });
        records.push(rec);
      }
      p += H + size;
    }
  };
  walk(H + hSize, u8.length);
  return { name, masters, records, localized, esm: !!(hFlags & 1), esl: !!(hFlags & 0x200) };
}

const ENC: Record<string, string> = { russian: 'windows-1251', polish: 'windows-1250', czech: 'windows-1250', japanese: 'shift_jis' };
/** Таблица строк .strings (локализованные плагины Skyrim). */
export function parseStrings(u8: Uint8Array, lang = 'english'): StringsTable {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const count = dv.getUint32(0, true), base = 8 + count * 8, idx = new Map<number, number>();
  for (let i = 0; i < count; i++) idx.set(dv.getUint32(8 + i * 8, true), dv.getUint32(12 + i * 8, true));
  const dec = new TextDecoder(ENC[lang] ?? 'windows-1252');
  return { get(id: number) {
    const o = idx.get(id); if (o === undefined) return undefined;
    let e = base + o;
    while (e < u8.length && u8[e]) e++;
    return dec.decode(u8.subarray(base + o, e));
  } };
}
