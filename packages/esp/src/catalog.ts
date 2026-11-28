// Каталог объектов из плагинов: название, тип, цена, вес, прочность (предметы), описание и признак черты (перки).
// Читаются только верхние группы нужных типов — без загрузки сотен мегабайт плагина. Раскладка DATA — Fallout 3 / New Vegas.
import type { BlobFile, CatalogEntry } from '@gsrjs/core';
import { recordData, subrecords, topGroups, walkRecords } from './world';

export const ITEM_TYPES = ['WEAP', 'ARMO', 'AMMO', 'ALCH', 'MISC', 'KEYM', 'BOOK', 'NOTE', 'IMOD', 'CMNY', 'CHIP', 'CCRD', 'CDCK', 'INGR'];
export const CATALOG_TYPES = [...ITEM_TYPES, 'PERK', 'QUST', 'REPU', 'CHAL', 'SCPT'];

const dec = new TextDecoder('windows-1252');
const zs = (b: Uint8Array) => { let e = 0; while (e < b.length && b[e]) e++; return dec.decode(b.subarray(0, e)); };

function b64(b: Uint8Array): string {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
}

/** keyOf: FormID внутри плагина (старший байт — индекс мастера) → ключ «плагин:локальный id». */
function entryOf(type: string, d: Uint8Array, keyOf: (id: number) => string): CatalogEntry {
  const e: CatalogEntry = { type, name: '' };
  let obj: NonNullable<CatalogEntry['objectives']>[number] | null = null;
  type Stage = NonNullable<CatalogEntry['stages']>[number];
  let stage: Stage | null = null, entry: Stage['entries'][number] | null = null, slsd: { index: number; int: boolean } | null = null;
  for (const [t, b] of subrecords(d)) {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), f = (o: number) => (b.length >= o + 4 ? dv.getFloat32(o, true) : undefined), i = (o: number) => (b.length >= o + 4 ? dv.getInt32(o, true) : undefined);
    if (t === 'EDID') e.edid = zs(b);
    else if (t === 'FULL') e.name = zs(b);
    else if (t === 'DESC' && (type === 'PERK' || type === 'CHAL')) e.desc = zs(b);
    else if (type === 'QUST' && t === 'SCRI' && b.length >= 4) e.script = keyOf(dv.getUint32(0, true));
    else if (type === 'QUST' && t === 'INDX') { stage = { index: dv.getInt16(0, true), entries: [] }; (e.stages ??= []).push(stage); entry = null; obj = null; }
    else if (type === 'QUST' && t === 'QSDT' && stage) { entry = { flags: b[0] ?? 0 }; stage.entries.push(entry); }
    else if (type === 'QUST' && t === 'CNAM' && entry && !obj) entry.log = true;
    else if (type === 'QUST' && t === 'SCDA' && entry && !obj) entry.code = b64(b);
    else if (type === 'QUST' && t === 'SCTX' && entry && !obj) entry.src = new TextDecoder('windows-1252').decode(b);
    else if (type === 'QUST' && t === 'SCRO' && entry && !obj && b.length >= 4) (entry.refs ??= []).push(keyOf(dv.getUint32(0, true)));
    else if (type === 'QUST' && t === 'SCRV' && entry && !obj && b.length >= 4) (entry.refs ??= []).push(`var:${dv.getUint32(0, true)}`);
    else if (type === 'SCPT' && t === 'SLSD') slsd = { index: dv.getUint32(0, true), int: (b[16] ?? 0) === 1 };
    else if (type === 'SCPT' && t === 'SCVR' && slsd) { (e.vars ??= []).push({ index: slsd.index, name: zs(b), ...(slsd.int ? { int: true } : {}) }); slsd = null; }
    else if (type === 'SCPT' && t === 'SCHR') e.flags = b.length >= 18 ? dv.getUint16(16, true) : 0;
    else if (type === 'QUST' && t === 'QOBJ') { obj = { index: i(0) ?? 0, text: '' }; (e.objectives ??= []).push(obj); }
    else if (type === 'QUST' && t === 'NNAM' && obj) obj.text = zs(b);
    else if (type === 'QUST' && t === 'QSTA' && obj && b.length >= 4) (obj.targets ??= []).push(keyOf(dv.getUint32(0, true)));
    else if (t === 'DATA') {
      if (type === 'WEAP' || type === 'ARMO') { e.value = i(0); e.health = i(4); e.weight = f(8); }
      else if (type === 'MISC' || type === 'KEYM' || type === 'IMOD' || type === 'CHIP') { e.value = i(0); e.weight = f(4); }
      else if (type === 'ALCH') e.weight = f(0);
      else if (type === 'BOOK') { e.value = i(2); e.weight = f(6); }
      else if (type === 'AMMO') e.value = i(8);
      else if (type === 'QUST') e.flags = b[0];
      else if (type === 'REPU') e.max = f(0);
      else if (type === 'CHAL') { e.threshold = i(4); e.flags = i(8); e.interval = i(12); }
      else if (type === 'PERK' && e.trait === undefined) e.trait = b[0] === 1; // первая DATA — заголовок перка; дальше идут DATA эффектов
    } else if (t === 'ENIT' && type === 'ALCH') e.value = i(0);
    else if (t === 'DAT2' && type === 'AMMO') e.weight = f(8);
  }
  return e;
}

/** Каталог одного плагина: локальный FormID → запись; masters — чтобы понять, чей это объект. */
export async function readCatalogFromFile(file: BlobFile, types: readonly string[] = CATALOG_TYPES, hdr = 24): Promise<{ masters: string[]; entries: Map<number, CatalogEntry> }> {
  const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  const masters: string[] = [];
  const hsz = new DataView(head.buffer).getUint32(4, true);
  const tes4 = hsz + hdr <= head.length ? head : new Uint8Array(await file.slice(0, hdr + hsz).arrayBuffer());
  for (const [t, b] of subrecords(tes4.subarray(hdr, hdr + hsz))) if (t === 'MAST') masters.push(zs(b));
  const groups = await topGroups(file, hdr), entries = new Map<number, CatalogEntry>();
  const me = file.name.toLowerCase(), ms = masters.map((m) => m.toLowerCase());
  const keyOf = (id: number) => `${(id >>> 24) < ms.length ? ms[id >>> 24] : me}:${id & 0xffffff}`;
  for (const type of types) {
    const g = groups.get(type);
    if (!g) continue;
    const buf = new Uint8Array(await file.slice(g.offset, g.offset + g.size).arrayBuffer());
    walkRecords(buf, 0, buf.length, (rt, id, p) => {
      if (rt !== type) return;
      const e = entryOf(type, recordData(buf, p, hdr), keyOf);
      if (type === 'SCPT' && e.flags !== 1) return; // из скриптов нужны только скрипты заданий
      entries.set(id, e);
    }, hdr);
  }
  return { masters, entries };
}
