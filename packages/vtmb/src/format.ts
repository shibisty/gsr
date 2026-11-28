// Формат сохранения Vampire: The Masquerade – Bloodlines (движок Source, сборка Troika).
// .sav — контейнер 'JSAV': таблица символов, заголовок (GameHeader: карта, комментарий), затем файлы карт
// <карта>.HL1/.HL2/.HL3, каждый сжат zlib кусками по 512 КБ. .HL1 — сохранённое состояние карты ('VALV'):
// таблица символов (хеш-таблица на 16383 слота), разделы Entities / EventQueue / Physics / AI / Python.
// Поле записи: u16 размер | u16 номер символа | значение. Блок datamap — поле «имя класса» со значением «число полей».
// Поля со значением по умолчанию (0) не пишутся вовсе.
import { zlibInflate, zlibCompress } from '@gsrjs/codecs';

const CHUNK = 0x80000;
const latin1: TextDecoder = new TextDecoder('latin1');
const cp1251 = new TextDecoder('windows-1251');
const enc = (s: string): Uint8Array => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
const cstr = (u8: Uint8Array, d: TextDecoder = latin1): string => { const z = u8.indexOf(0); return d.decode(z < 0 ? u8 : u8.subarray(0, z)); };
const dvOf = (u8: Uint8Array): DataView => new DataView(u8.buffer, u8.byteOffset, u8.byteLength);

/** Хеш символа Source (CSaveRestoreBuffer::HashString): циклический сдвиг вправо на 4 и xor байта. */
export function tokenHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (((h >>> 4) | (h << 28)) ^ (s.charCodeAt(i) & 255)) >>> 0;
  return h;
}

/** Таблица символов: слоты хеш-таблицы, поиск и добавление (линейное пробирование, как в игре). */
export class SymbolTable {
  readonly slots: string[];
  private index = new Map<string, number>();
  constructor(slots: string[]) {
    this.slots = slots;
    slots.forEach((s, i) => { if (s && !this.index.has(s)) this.index.set(s, i); });
  }
  static read(u8: Uint8Array, count: number): SymbolTable {
    const slots: string[] = new Array(count).fill('');
    let p = 0;
    for (let i = 0; i < count && p <= u8.length; i++) { let e = p; while (e < u8.length && u8[e] !== 0) e++; slots[i] = latin1.decode(u8.subarray(p, e)); p = e + 1; }
    return new SymbolTable(slots);
  }
  name(i: number): string { return this.slots[i] ?? `#${i}`; }
  find(s: string): number | undefined { return this.index.get(s); }
  /** Номер символа; если его нет — добавить в свободный слот. */
  intern(s: string): number {
    const have = this.index.get(s);
    if (have !== undefined) return have;
    const n = this.slots.length, h = tokenHash(s) % n;
    for (let i = 0; i < n; i++) {
      const k = (h + i) % n;
      if (!this.slots[k]) { this.slots[k] = s; this.index.set(s, k); return k; }
    }
    throw new Error('VTMB: таблица символов заполнена');
  }
  bytes(): Uint8Array {
    const parts = this.slots.map((s) => enc(s));
    const out = new Uint8Array(parts.reduce((a, b) => a + b.length + 1, 0));
    let p = 0;
    for (const b of parts) { out.set(b, p); p += b.length + 1; }
    return out;
  }
}

/** Поле записи: имя, где лежит значение (смещение в буфере), размер. */
export interface Field { name: string; sym: number; at: number; size: number }
export function readField(u8: Uint8Array, p: number, syms: SymbolTable): Field {
  const dv = dvOf(u8), size = dv.getUint16(p, true), sym = dv.getUint16(p + 2, true);
  if (p + 4 + size > u8.length) throw new Error(`VTMB: поле за концом данных (@${p})`);
  return { name: syms.name(sym), sym, at: p + 4, size };
}
export const i32 = (u8: Uint8Array, at: number): number => dvOf(u8).getInt32(at, true);
export const f32 = (u8: Uint8Array, at: number): number => dvOf(u8).getFloat32(at, true);

// ---------------------------------------------------------------- контейнер .sav

export interface SavFile { name: string; /** начало записи (имя) */ at: number; end: number; size: number; data: Uint8Array }
export interface Sav {
  bytes: Uint8Array;
  version: number;
  syms: SymbolTable;
  mapName: string;
  comment: string;
  userName: string;
  mapCount: number;
  /** Где начинаются файлы. */
  filesAt: number;
  files: SavFile[];
}

export function savSniff(head: Uint8Array): number {
  return head.length >= 20 && latin1.decode(head.subarray(0, 4)) === 'JSAV' ? 0.95 : 0;
}

export function parseSav(bytes: Uint8Array): Sav {
  if (latin1.decode(bytes.subarray(0, 4)) !== 'JSAV') throw new Error('VTMB: нет сигнатуры JSAV');
  const dv = dvOf(bytes), version = dv.getUint32(4, true), tokenCount = dv.getUint32(12, true), tokenSize = dv.getUint32(16, true);
  const syms = SymbolTable.read(bytes.subarray(20, 20 + tokenSize), tokenCount);
  let p = 20 + tokenSize, mapName = '', comment = '', userName = '', mapCount = 0;
  // GameHeader (блок) и его поля, затем GLOBAL (блок) и его поля
  for (let blk = 0; blk < 2; blk++) {
    const h = readField(bytes, p, syms), n = h.size === 4 ? i32(bytes, h.at) : 0;
    p = h.at + h.size;
    for (let i = 0; i < n; i++) {
      const f = readField(bytes, p, syms), v = bytes.subarray(f.at, f.at + f.size);
      if (f.name === 'mapName') mapName = cstr(v);
      else if (f.name === 'comment') comment = cstr(v).trim();
      else if (f.name === 'userName') userName = cstr(v, cp1251);
      else if (f.name === 'mapCount' && f.size === 4) mapCount = i32(bytes, f.at);
      p = f.at + f.size;
    }
  }
  const filesAt = p, files: SavFile[] = [];
  while (p + 268 <= bytes.length) {
    const at = p, name = cstr(bytes.subarray(p, p + 260)), size = dv.getUint32(p + 260, true);
    let csz = dv.getUint32(p + 264, true), q = p + 268;
    const data = new Uint8Array(size);
    let got = 0;
    for (;;) {
      if (q + csz > bytes.length) throw new Error(`VTMB: файл ${name} обрезан`);
      const part = zlibInflate(bytes.subarray(q, q + csz), Math.min(CHUNK, size - got));
      data.set(part.subarray(0, Math.min(part.length, size - got)), got);
      got += part.length; q += csz;
      if (got >= size) break;
      csz = dv.getUint32(q, true); q += 4;
    }
    if (got !== size) throw new Error(`VTMB: ${name}: распаковано ${got} из ${size}`);
    files.push({ name, at, end: q, size, data });
    p = q;
  }
  if (p !== bytes.length) throw new Error(`VTMB: лишние ${bytes.length - p} байт в конце`);
  return { bytes, version, syms, mapName, comment, userName, mapCount, filesAt, files };
}

/** Запись файла контейнера: имя[260] | размер | (u32 сжатый размер | zlib) по кускам 512 КБ. */
async function packFile(name: string, data: Uint8Array): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  for (let p = 0; p < Math.max(1, data.length); p += CHUNK) parts.push(await zlibCompress(data.subarray(p, Math.min(data.length, p + CHUNK))));
  const out = new Uint8Array(264 + parts.reduce((a, b) => a + 4 + b.length, 0)), dv = dvOf(out);
  out.set(enc(name).subarray(0, 259), 0);
  dv.setUint32(260, data.length, true);
  let p = 264;
  for (const z of parts) { dv.setUint32(p, z.length, true); out.set(z, p + 4); p += 4 + z.length; }
  return out;
}

/** Собрать .sav, заменив содержимое некоторых файлов (остальные копируются как есть). */
export async function writeSav(s: Sav, replace: Map<string, Uint8Array>): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [s.bytes.subarray(0, s.filesAt)];
  for (const f of s.files) {
    const r = replace.get(f.name);
    chunks.push(r ? await packFile(f.name, r) : s.bytes.subarray(f.at, f.end));
  }
  const out = new Uint8Array(chunks.reduce((a, b) => a + b.length, 0));
  let p = 0;
  for (const c of chunks) { out.set(c, p); p += c.length; }
  return out;
}

// ---------------------------------------------------------------- состояние карты .HL1

export interface Block { cls: string; /** поле-заголовок блока */ head: Field; fields: Field[] }
export interface Entity {
  /** Номер в таблице сущностей (= значение EHANDLE в сохранении). */
  id: number;
  classname: string;
  location: number;
  size: number;
  /** Где в rest лежат значения location и size записи таблицы. */
  locAt: number;
  sizeAt: number | null;
  edict: number;
}
export interface Section { name: string; locHeader: number; locBody: number | null; bodyAt: number | null }

export interface Hl1 {
  version: number;
  syms: SymbolTable;
  /** Данные после таблицы символов; все смещения ниже — внутри rest. */
  rest: Uint8Array;
  /** Начало тел сущностей (rest[0]). */
  base: number;
  entities: Entity[];
  sections: Section[];
  /** Куски раздела Python: (u8 1 | u32 длина | pickle). */
  python: { at: number; size: number }[];
}

export function parseHl1(data: Uint8Array): Hl1 {
  if (latin1.decode(data.subarray(0, 4)) !== 'VALV') throw new Error('VTMB: HL1 без сигнатуры VALV');
  const dv = dvOf(data), version = dv.getUint32(4, true), symBytes = dv.getUint32(8, true), tokcnt = dv.getUint32(12, true);
  const syms = SymbolTable.read(data.subarray(24, 24 + symBytes), tokcnt);
  const rest = data.subarray(24 + symBytes), rv = dvOf(rest);
  const base = rv.getUint32(0, true), nsec = rv.getUint32(8, true);
  // таблица разделов: пары uv / elems; в elems — блок SaveRestoreBlockHeader_t (szName, locHeader, locBody)
  const sections: Section[] = [];
  let p = 12;
  for (let i = 0; i < nsec; i++) {
    for (let k = 0; k < 2; k++) {
      const f = readField(rest, p, syms);
      if (f.name === 'elems') {
        const sec: Section = { name: '', locHeader: 0, locBody: null, bodyAt: null };
        let q = f.at + 8;
        while (q < f.at + f.size) {
          const g = readField(rest, q, syms);
          if (g.name === 'szName') sec.name = cstr(rest.subarray(g.at, g.at + g.size));
          else if (g.name === 'locHeader') sec.locHeader = i32(rest, g.at);
          else if (g.name === 'locBody') { sec.locBody = i32(rest, g.at); sec.bodyAt = g.at; }
          q = g.at + g.size;
        }
        sections.push(sec);
      }
      p = f.at + f.size;
    }
  }
  const ents = sections.find((s) => s.name === 'Entities');
  if (!ents) throw new Error('VTMB: нет раздела Entities');
  p = ents.locHeader;
  const n = rv.getInt32(p, true), entities: Entity[] = [];
  p += 4;
  for (let i = 0; i < n; i++) {
    const h = readField(rest, p, syms);
    if (h.name !== 'ETABLE') throw new Error(`VTMB: таблица сущностей: ${h.name} вместо ETABLE (#${i})`);
    const cnt = i32(rest, h.at);
    p = h.at + h.size;
    const e: Entity = { id: i, classname: '', location: 0, size: 0, locAt: -1, sizeAt: null, edict: -1 };
    for (let k = 0; k < cnt; k++) {
      const f = readField(rest, p, syms);
      if (f.name === 'classname') e.classname = cstr(rest.subarray(f.at, f.at + f.size));
      else if (f.name === 'location') { e.location = i32(rest, f.at); e.locAt = f.at; }
      else if (f.name === 'size') { e.size = i32(rest, f.at); e.sizeAt = f.at; }
      else if (f.name === 'edictindex') e.edict = i32(rest, f.at);
      p = f.at + f.size;
    }
    entities.push(e);
  }
  // тела разделов считаются от начала первой сущности
  const body0 = base + (entities[0]?.location ?? 0);
  const py = sections.find((s) => s.name === 'Python'), python: Hl1['python'] = [];
  if (py?.locBody != null) {
    let q = body0 + py.locBody;
    while (q + 5 <= rest.length && rest[q] === 1) { const size = rv.getUint32(q + 1, true); python.push({ at: q + 5, size }); q += 5 + size; }
  }
  return { version, syms, rest, base, entities, sections, python };
}

/** Блоки datamap сущности (CBaseEntity → … → класс сущности). */
export function entityBlocks(h: Hl1, e: Entity): Block[] {
  if (!e.size) return [];
  const start = h.base + e.location, end = start + e.size, out: Block[] = [];
  let p = start;
  while (p + 8 <= end) {
    const head = readField(h.rest, p, h.syms);
    if (head.size !== 4) break;
    const cnt = i32(h.rest, head.at), fields: Field[] = [];
    p = head.at + 4;
    for (let i = 0; i < cnt && p < end; i++) { const f = readField(h.rest, p, h.syms); fields.push(f); p = f.at + f.size; }
    out.push({ cls: head.name, head, fields });
  }
  return out;
}

/** Вложенный CUtlVector структур: u32 n, затем n раз поля 'uv' и 'elems' (в elems — блок структуры). */
export function utlStructs(h: Hl1, f: Field): Block[] {
  const r = h.rest, out: Block[] = [], end = f.at + f.size;
  if (f.size < 4) return out;
  const n = i32(r, f.at);
  let p = f.at + 4;
  for (let i = 0; i < n && p < end; i++) {
    let g = readField(r, p, h.syms);
    if (g.name === 'uv') { p = g.at + g.size; g = readField(r, p, h.syms); }
    if (g.name !== 'elems') break;
    const head = readField(r, g.at, h.syms), cnt = i32(r, head.at), fields: Field[] = [];
    let q = head.at + 4;
    for (let k = 0; k < cnt && q < g.at + g.size; k++) { const x = readField(r, q, h.syms); fields.push(x); q = x.at + x.size; }
    out.push({ cls: head.name, head, fields });
    p = g.at + g.size;
  }
  return out;
}

export const fieldStr = (h: Hl1, f: Field | undefined, dec: TextDecoder = latin1): string => (f ? cstr(h.rest.subarray(f.at, f.at + f.size), dec) : '');
export const fieldInt = (h: Hl1, f: Field | undefined, dflt = 0): number => (f && f.size === 4 ? i32(h.rest, f.at) : f && f.size === 1 ? h.rest[f.at]! : dflt);

// ---------------------------------------------------------------- правка .HL1

interface Splice { at: number; del: number; ins: Uint8Array; /** сущность, в теле которой правка (меняет её размер) */ owner?: number }

/** Правка состояния карты: замена значений, добавление полей в блок, замена кусков Python; пересчёт смещений. */
export class Hl1Editor {
  private splices: Splice[] = [];
  private blockAdds = new Map<number, number>(); // head.at → +полей
  constructor(readonly h: Hl1, private readonly original: Uint8Array) {}

  setInt(f: Field, v: number): void {
    const b = new Uint8Array(f.size);
    if (f.size === 4) dvOf(b).setInt32(0, v, true); else if (f.size === 1) b[0] = v & 255; else throw new Error(`VTMB: поле ${f.name} размера ${f.size}`);
    this.splices.push({ at: f.at, del: f.size, ins: b });
  }
  /** Добавить поле int в конец блока сущности (поле со значением по умолчанию в сейве не пишется). */
  addInt(e: Entity, b: Block, name: string, v: number): void {
    const sym = this.h.syms.intern(name), x = new Uint8Array(8), dv = dvOf(x);
    dv.setUint16(0, 4, true); dv.setUint16(2, sym, true); dv.setInt32(4, v, true);
    const last = b.fields[b.fields.length - 1], at = last ? last.at + last.size : b.head.at + 4;
    this.splices.push({ at, del: 0, ins: x, owner: e.id });
    this.blockAdds.set(b.head.at, (this.blockAdds.get(b.head.at) ?? 0) + 1);
  }
  /** Заменить кусок раздела Python (pickle). */
  setPython(i: number, bytes: Uint8Array): void {
    const c = this.h.python[i]!, len = new Uint8Array(4);
    dvOf(len).setUint32(0, bytes.length, true);
    this.splices.push({ at: c.at - 4, del: 4, ins: len }, { at: c.at, del: c.size, ins: bytes });
  }
  get dirty(): boolean { return this.splices.length > 0; }

  build(): Uint8Array {
    const h = this.h, r = h.rest;
    const sp = [...this.splices].sort((a, b) => a.at - b.at || a.del - b.del);
    for (let i = 1; i < sp.length; i++) if (sp[i]!.at < sp[i - 1]!.at + sp[i - 1]!.del) throw new Error('VTMB: правки перекрываются');
    const delta = (s: Splice) => s.ins.length - s.del;
    const total = sp.reduce((a, s) => a + delta(s), 0);
    const out = new Uint8Array(r.length + total);
    let src = 0, dst = 0;
    for (const s of sp) { out.set(r.subarray(src, s.at), dst); dst += s.at - src; out.set(s.ins, dst); dst += s.ins.length; src = s.at + s.del; }
    out.set(r.subarray(src), dst);
    const ov = dvOf(out);
    // старое смещение → новое (вставка на месте pos сдвигает его)
    const at = (pos: number) => { let d = 0; for (const s of sp) if (s.at < pos || (s.at === pos && s.del === 0)) d += delta(s); return pos + d; };
    for (const [head, n] of this.blockAdds) ov.setInt32(at(head), i32(r, head) + n, true);
    // таблица сущностей: размер изменённых и положение всех, что лежат после них
    const dEnt = new Map<number, number>();
    for (const s of sp) if (s.owner !== undefined) dEnt.set(s.owner, (dEnt.get(s.owner) ?? 0) + delta(s));
    let entTotal = 0;
    for (const d of dEnt.values()) entTotal += d;
    for (const e of h.entities) {
      let d = 0;
      for (const [id, dd] of dEnt) if (h.entities[id]!.location < e.location) d += dd;
      if (d && e.locAt >= 0) ov.setInt32(at(e.locAt), e.location + d, true);
      const ds = dEnt.get(e.id);
      if (ds && e.sizeAt !== null) ov.setInt32(at(e.sizeAt), e.size + ds, true);
    }
    // тела остальных разделов лежат после всех сущностей
    if (entTotal) for (const s of h.sections) if (s.name !== 'Entities' && s.bodyAt !== null && s.locBody !== null && s.locBody >= 0) ov.setInt32(at(s.bodyAt), s.locBody + entTotal, true);
    ov.setUint32(4, ov.getUint32(4, true) + total, true);
    // заголовок: размер таблицы символов и общий размер тел
    const symb = h.syms.bytes(), od = dvOf(this.original);
    const res = new Uint8Array(24 + symb.length + out.length), rv = dvOf(res);
    res.set(this.original.subarray(0, 24));
    rv.setUint32(8, symb.length, true);
    rv.setUint32(20, od.getUint32(20, true) + total, true);
    res.set(symb, 24); res.set(out, 24 + symb.length);
    return res;
  }
}
