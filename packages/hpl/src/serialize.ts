// Сохранения движка HPL (Penumbra, Amnesia): cSerializeClass пишет объект игры деревом XML (TinyXML).
//   <class type="T" name="поле"> / <class_ptr …> — вложенный объект (тип — верхний класс объекта);
//   <var type="N" name="поле" val="…"/> — значение; <array type size [class_type]> и <container type name [class_type]> —
//   наборы из <var val>, <class> или <class_ptr>. Имена полей — имена членов C++ (mfHealth, msName…).
// HPL2 умеет и сжатый вид (SaveToFile(…, abCompressAndCrc=true)): u32 CRC, затем zlib текста XML с завершающим нулём.
// Amnesia пишет сейвы без сжатия, но открываем оба вида.
// Текст читается побайтно (latin1), поэтому смещения в тексте — смещения в файле: правка заменяет только значение val,
// остальной файл остаётся байт в байт.
import { zlibInflate } from '@gsrjs/codecs';

/** Коды eSerializeType (одинаковы в HPL1 и HPL2). */
export const HplType = {
  Bool: 1, Int32: 2, Float32: 3, String: 4,
  Vector2l: 5, Vector2f: 6, Vector3l: 7, Vector3f: 8,
  Matrixf: 9, Color: 10, Rect2l: 11, Rect2f: 12, Planef: 13, WString: 14,
  Class: 100, ClassPointer: 101,
} as const;

export type HplTag = 'class' | 'class_ptr' | 'var' | 'array' | 'container';

/** Узел дерева сериализации. */
export class HplNode {
  readonly children: HplNode[] = [];
  parent: HplNode | null = null;
  /** Место элемента в тексте: от «<» открывающего тега до конца закрывающего (или «/>»). */
  range: [number, number] = [0, 0];
  /** Элемент записан одним тегом «<… />» (у пустого набора нет закрывающего тега). */
  selfClosing = false;
  constructor(
    readonly tag: HplTag | string,
    readonly attrs: Record<string, string>,
    /** Где в тексте лежит сырое значение атрибута (между кавычками). */
    readonly spans: Record<string, [number, number]>,
  ) {}
  /** Тип: код eSerializeType у var/array/container, имя класса у class/class_ptr. */
  get type(): string { return this.attrs.type ?? ''; }
  get name(): string { return this.attrs.name ?? ''; }
  get classType(): string { return this.attrs.class_type ?? ''; }
  /** Сырое значение val (сущности XML уже раскрыты, байты — как в файле). */
  get raw(): string { return this.attrs.val ?? ''; }
  /** Код типа значения: свой у var, у var внутри набора — тип набора. */
  get vtype(): number { return Number(this.attrs.type ?? (this.tag === 'var' ? this.parent?.attrs.type : undefined) ?? 0); }
  get isClass(): boolean { return this.tag === 'class' || this.tag === 'class_ptr'; }

  /** Прямой потомок с данным именем поля. */
  child(name: string): HplNode | undefined { return this.children.find((c) => c.attrs.name === name); }
  /** Элементы набора (container/array) с данным именем. */
  items(name: string): HplNode[] { return this.child(name)?.children ?? []; }
  /** Значения набора простых переменных. */
  values(name: string): string[] { return this.items(name).map((c) => c.raw); }

  num(name: string, dflt = 0): number { const c = this.child(name); return c ? parseNum(c.raw, dflt) : dflt; }
  int(name: string, dflt = 0): number { return Math.trunc(this.num(name, dflt)); }
  bool(name: string, dflt = false): boolean { const c = this.child(name); return c ? c.raw === 'true' || c.raw === '1' : dflt; }
  /** Строка (байты std::string: UTF-8, иначе Windows-1252). */
  str(name: string, dflt = ''): string { const c = this.child(name); return c ? bytesText(c.raw) : dflt; }
  /** Широкая строка: коды символов через пробел. */
  wstr(name: string, dflt = ''): string { const c = this.child(name); return c ? decodeWString(c.raw) : dflt; }
  vec(name: string): number[] { const c = this.child(name); return c ? parseNums(c.raw) : []; }
  /** Значение поля по его типу: число, булево, строка или массив чисел. */
  value(): number | boolean | string | number[] { return decodeValue(this.vtype, this.raw); }

  /** Путь от корня: mPlayer/mfHealth, mlstWorlds/2/msName. */
  path(): string {
    const parts: string[] = [];
    for (let n: HplNode | null = this; n && n.parent; n = n.parent) {
      const p = n.parent;
      parts.push(n.name || String(p.children.indexOf(n)));
    }
    return parts.reverse().join('/');
  }
  /** Обход в глубину. */
  *walk(): Generator<HplNode> { yield this; for (const c of this.children) yield* c.walk(); }
}

export interface HplSave {
  /** Имя корневого элемента документа: SaveGame. */
  root: string;
  /** Единственный <class> под корнем: объект сохранения. */
  top: HplNode;
  /** Текст XML побайтно (latin1). */
  text: string;
  /** Файл был в сжатом виде HPL2 (CRC + zlib). */
  compressed: boolean;
  /** Для сжатого вида: совпал ли CRC. */
  crcOk?: boolean;
  /** Байты XML (для сжатого вида — после распаковки, без завершающего нуля). */
  xml: Uint8Array;
}

const parseNum = (s: string, d: number): number => { const n = Number(s.trim()); return Number.isFinite(n) ? n : d; };
const parseNums = (s: string): number[] => s.trim() ? s.trim().split(/\s+/).map(Number) : [];

export function decodeWString(raw: string): string {
  const codes = parseNums(raw).filter((n) => Number.isInteger(n) && n > 0 && n < 0x110000);
  let s = '';
  for (let i = 0; i < codes.length; i += 4096) s += String.fromCodePoint(...codes.slice(i, i + 4096));
  return s;
}
export function encodeWString(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) out += `${s.charCodeAt(i)} `;
  return out;
}

const utf8 = new TextDecoder('utf-8', { fatal: true });
const cp1252 = new TextDecoder('windows-1252');
/** Байтовая строка (символ = байт) → текст. */
export function bytesText(raw: string): string {
  if (!/[\x80-\xff]/.test(raw)) return raw;
  const b = latin1Bytes(raw);
  try { return utf8.decode(b); } catch { return cp1252.decode(b); }
}
/** Текст → байтовая строка (UTF-8). */
export function textBytes(s: string): string {
  if (!/[^\x00-\x7f]/.test(s)) return s;
  return latin1Text(new TextEncoder().encode(s));
}

export function latin1Text(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
}
export function latin1Bytes(s: string): Uint8Array {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff;
  return b;
}

/** Значение по коду типа. */
export function decodeValue(type: number, raw: string): number | boolean | string | number[] {
  switch (type) {
    case HplType.Bool: return raw === 'true' || raw === '1';
    case HplType.Int32: case HplType.Float32: return parseNum(raw, 0);
    case HplType.String: return bytesText(raw);
    case HplType.WString: return decodeWString(raw);
    default: return type >= 5 && type <= 13 ? parseNums(raw) : raw;
  }
}

const f6 = (n: number) => (Object.is(n, -0) ? 0 : n).toFixed(6);
/** Значение → текст val, как его пишет ValueToString (%d, %f, true/false, коды wstring). */
export function encodeValue(type: number, v: number | boolean | string | number[]): string {
  switch (type) {
    case HplType.Bool: return v === true || v === 1 || v === 'true' || v === '1' ? 'true' : 'false';
    case HplType.Int32: return String(Math.trunc(Number(v)) | 0);
    case HplType.Float32: return f6(Math.fround(Number(v)));
    case HplType.String: return textBytes(String(v));
    case HplType.WString: return encodeWString(String(v));
    case HplType.Vector2l: case HplType.Vector3l: case HplType.Rect2l:
      return (v as number[]).map((x) => String(Math.trunc(x))).join(' ');
    default: return Array.isArray(v) ? v.map((x) => f6(Math.fround(x))).join(' ') : String(v);
  }
}

// ---- XML ----

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
function unescape(s: string): string {
  if (!s.includes('&')) return s;
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e: string) => {
    if (e[0] === '#') { const c = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return c < 256 ? String.fromCharCode(c) : m; }
    return ENT[e.toLowerCase()] ?? m;
  });
}
/** Экранирование атрибута, как в TinyXML: & < > " ' и управляющие символы. */
export function escapeAttr(s: string): string {
  return s.replace(/[&<>"'\x00-\x1f]/g, (c) => {
    switch (c) {
      case '&': return '&amp;'; case '<': return '&lt;'; case '>': return '&gt;';
      case '"': return '&quot;'; case "'": return '&apos;';
      default: return `&#x${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')};`;
    }
  });
}

/** Разбор XML: элементы, атрибуты с положением значений; текст, комментарии и объявления пропускаются. */
export function parseXml(text: string): HplNode {
  const doc = new HplNode('#document', {}, {});
  let cur = doc, i = 0;
  const n = text.length;
  while (i < n) {
    const lt = text.indexOf('<', i);
    if (lt < 0) break;
    if (text.startsWith('<!--', lt)) { const e = text.indexOf('-->', lt + 4); i = e < 0 ? n : e + 3; continue; }
    if (text[lt + 1] === '?' || text[lt + 1] === '!') { const e = text.indexOf('>', lt); i = e < 0 ? n : e + 1; continue; }
    if (text[lt + 1] === '/') {
      const e = text.indexOf('>', lt);
      const tag = text.slice(lt + 2, e).trim();
      if (cur.tag !== tag) throw new Error(`XML: </${tag}> закрывает <${cur.tag}> (смещение ${lt})`);
      cur.range[1] = e + 1;
      cur = cur.parent ?? doc;
      i = e + 1;
      continue;
    }
    let p = lt + 1;
    while (p < n && !/[\s/>]/.test(text[p]!)) p++;
    const tag = text.slice(lt + 1, p);
    const attrs: Record<string, string> = {}, spans: Record<string, [number, number]> = {};
    for (;;) {
      while (p < n && /\s/.test(text[p]!)) p++;
      if (p >= n) throw new Error(`XML: обрыв в <${tag}>`);
      if (text[p] === '>' || (text[p] === '/' && text[p + 1] === '>')) break;
      const eq = text.indexOf('=', p);
      if (eq < 0) throw new Error(`XML: атрибут без значения в <${tag}> (смещение ${p})`);
      const an = text.slice(p, eq).trim();
      let q = eq + 1;
      while (/\s/.test(text[q] ?? '')) q++;
      const quote = text[q];
      if (quote !== '"' && quote !== "'") throw new Error(`XML: значение атрибута ${an} без кавычек (смещение ${q})`);
      const end = text.indexOf(quote, q + 1);
      if (end < 0) throw new Error(`XML: незакрытое значение атрибута ${an}`);
      attrs[an] = unescape(text.slice(q + 1, end));
      spans[an] = [q + 1, end];
      p = end + 1;
    }
    const node = new HplNode(tag, attrs, spans);
    node.parent = cur;
    node.range = [lt, 0];
    cur.children.push(node);
    if (text[p] === '/') { i = p + 2; node.range[1] = i; node.selfClosing = true; }
    else { cur = node; i = p + 1; }
  }
  if (cur !== doc) throw new Error(`XML: не закрыт <${cur.tag}>`);
  return doc;
}

// ---- CRC и сжатый вид HPL2 ----

/** Ключ CRC сохранений HPL2 (kSavedDataCRCKey). */
export const HPL_SAVE_CRC_KEY = 0x12ad11a1;
const crcTables = new Map<number, Uint32Array>();
/** CRC движка HPL2 (cCRC: таблица от ключа, регистр с нуля, сдвиг влево). */
export function hplCrc(data: Uint8Array, key = HPL_SAVE_CRC_KEY): number {
  let t = crcTables.get(key);
  if (!t) {
    t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let reg = (i << 24) >>> 0;
      for (let j = 0; j < 8; j++) { const top = reg & 0x80000000; reg = (reg << 1) >>> 0; if (top) reg = (reg ^ key) >>> 0; }
      t[i] = reg;
    }
    crcTables.set(key, t);
  }
  let r = 0;
  for (let i = 0; i < data.length; i++) r = ((r << 8) ^ t[(r >>> 24) ^ data[i]!]!) >>> 0;
  return r;
}

const isXmlStart = (b: Uint8Array) => {
  let i = b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? 3 : 0;
  while (i < b.length && (b[i] === 0x20 || b[i] === 0x09 || b[i] === 0x0d || b[i] === 0x0a)) i++;
  return b[i] === 0x3c;
};

/** Распаковать сжатый вид: [u32 CRC][(u32 размер)?][zlib]. */
function unpack(bytes: Uint8Array): { xml: Uint8Array; crcOk: boolean } {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const crc = dv.getUint32(0, true);
  const crcOk = hplCrc(bytes.subarray(4)) === crc;
  const at = bytes[4] === 0x78 ? 4 : bytes[8] === 0x78 ? 8 : -1;
  if (at < 0) throw new Error('HPL: не XML и не сжатый вид (нет потока zlib)');
  let xml = zlibInflate(bytes.subarray(at));
  let end = xml.length;
  while (end > 0 && xml[end - 1] === 0) end--;
  xml = xml.subarray(0, end);
  return { xml, crcOk };
}

/** Похоже ли на сейв HPL: XML с <SaveGame>, или сжатый вид (тогда проверяется CRC). */
export function hplSniff(head: Uint8Array): 'xml' | 'packed' | null {
  if (isXmlStart(head)) return /<SaveGame\b/.test(latin1Text(head.subarray(0, 512))) ? 'xml' : null;
  const z = (at: number) => head.length > at + 1 && head[at] === 0x78 && (head[at]! * 256 + head[at + 1]!) % 31 === 0;
  return z(4) || z(8) ? 'packed' : null;
}

/** Прочитать сейв HPL. */
export function parseHplSave(bytes: Uint8Array): HplSave {
  let xml = bytes, compressed = false, crcOk: boolean | undefined;
  if (!isXmlStart(bytes)) {
    const u = unpack(bytes);
    xml = u.xml; crcOk = u.crcOk; compressed = true;
  }
  const text = latin1Text(xml);
  const doc = parseXml(text);
  const rootEl = doc.children.find((c) => c.tag !== '#text');
  if (!rootEl) throw new Error('HPL: пустой XML');
  const top = rootEl.children.find((c) => c.tag === 'class');
  if (!top) throw new Error(`HPL: в <${rootEl.tag}> нет <class>`);
  top.parent = null;
  return { root: rootEl.tag, top, text, compressed, crcOk, xml };
}

/** Классы, которые встречаются в дереве, с числом экземпляров. */
export function hplClasses(top: HplNode): Map<string, number> {
  const m = new Map<string, number>();
  for (const n of top.walk()) if (n.isClass) m.set(n.type, (m.get(n.type) ?? 0) + 1);
  return m;
}

/** Описание нового узла для вставки (как его печатает TinyXML). */
export type HplSpec =
  | { var: string; type: number; val: number | boolean | string | number[] }
  | { item: number | boolean | string | number[]; type: number }
  | { class: string; name?: string; ptr?: boolean; kids: HplSpec[] }
  | { container: string; type: number; classType?: string; kids: HplSpec[] };

/** Текст узла: отступ — 4 пробела на уровень, как у TinyXML. */
export function hplSpecXml(n: HplSpec, depth: number): string {
  const pad = '    '.repeat(depth);
  if ('var' in n) return `${pad}<var type="${n.type}" name="${escapeAttr(n.var)}" val="${escapeAttr(encodeValue(n.type, n.val))}" />`;
  if ('item' in n) return `${pad}<var val="${escapeAttr(encodeValue(n.type, n.item))}" />`;
  const head = 'class' in n
    ? `<${n.ptr ? 'class_ptr' : 'class'} type="${escapeAttr(n.class)}" name="${escapeAttr(n.name ?? '')}"`
    : `<container type="${n.type}" name="${escapeAttr(n.container)}"${n.classType ? ` class_type="${escapeAttr(n.classType)}"` : ''}`;
  const tag = 'class' in n ? (n.ptr ? 'class_ptr' : 'class') : 'container';
  if (!n.kids.length) return `${pad}${head} />`;
  return [`${pad}${head}>`, ...n.kids.map((k) => hplSpecXml(k, depth + 1)), `${pad}</${tag}>`].join('\n');
}

/** Глубина узла в документе (корень SaveGame — 0, верхний класс — 1). */
function depthOf(n: HplNode): number { let d = 1; for (let p = n.parent; p; p = p.parent) d++; return d; }
/** Строка, на которой стоит элемент: начало строки и её отступ. */
function lineStart(t: string, at: number): number { let i = at; while (i > 0 && t[i - 1] !== '\n') i--; return i; }

/** Правка: замены значений val и вставка / удаление узлов в исходном тексте; остальное — байт в байт. */
export class HplEditor {
  private readonly subs = new Map<HplNode, string>();
  private readonly adds = new Map<HplNode, HplSpec[]>();
  private readonly dels = new Set<HplNode>();
  constructor(private readonly save: HplSave) {}
  /** Задать значение (по типу узла). */
  set(node: HplNode, v: number | boolean | string | number[]): void {
    if (!node.spans.val) throw new Error(`HPL: у ${node.path() || node.tag} нет значения val`);
    this.subs.set(node, encodeValue(node.vtype, v));
  }
  /** Задать сырой текст val. */
  setRaw(node: HplNode, raw: string): void {
    if (!node.spans.val) throw new Error(`HPL: у ${node.path() || node.tag} нет значения val`);
    this.subs.set(node, raw);
  }
  /** Добавить элементы в конец набора (container / array). */
  append(list: HplNode, ...items: HplSpec[]): void {
    if (list.tag !== 'container' && list.tag !== 'array') throw new Error(`HPL: ${list.path()} — не набор`);
    this.adds.set(list, [...(this.adds.get(list) ?? []), ...items]);
  }
  /** Удалить узел (элемент набора). */
  remove(node: HplNode): void { this.dels.add(node); }
  get size(): number { return this.subs.size + this.adds.size + this.dels.size; }
  /** Новый текст XML (байтовая строка). */
  text(): string {
    const t = this.save.text;
    const inDel = (n: HplNode) => { for (let p: HplNode | null = n; p; p = p.parent) if (this.dels.has(p)) return true; return false; };
    const reps: { at: [number, number]; s: string }[] = [];
    for (const [n, raw] of this.subs) if (!inDel(n)) reps.push({ at: n.spans.val!, s: escapeAttr(raw) });
    for (const n of this.dels) {
      if (n.parent && inDel(n.parent)) continue;
      // вместе с отступом и переводом строки перед элементом
      let a = lineStart(t, n.range[0]);
      if (t.slice(a, n.range[0]).trim()) a = n.range[0];
      else if (a > 0) { a--; if (a > 0 && t[a - 1] === '\r') a--; }
      reps.push({ at: [a, n.range[1]], s: '' });
    }
    for (const [list, items] of this.adds) {
      if (inDel(list)) continue;
      const d = depthOf(list);
      const body = items.map((k) => hplSpecXml(k, d + 1)).join('\n');
      const left = this.removedCount(list);
      const size = list.children.length - left + items.length;
      if (list.spans.size) reps.push({ at: list.spans.size, s: String(size) });
      if (list.selfClosing) {
        // <container … /> → <container …>…</container>
        let e = list.range[1] - 2;
        while (e > list.range[0] && /\s/.test(t[e - 1]!)) e--;
        reps.push({ at: [e, list.range[1]], s: `>\n${body}\n${'    '.repeat(d)}</${list.tag}>` });
      } else {
        const close = t.lastIndexOf('</', list.range[1] - 1);
        const ls = lineStart(t, close);
        const at = t.slice(ls, close).trim() ? close : ls;
        reps.push({ at: [at, at], s: at === ls ? `${body}\n` : `\n${body}\n${'    '.repeat(d)}` });
      }
    }
    for (const n of this.dels) {
      const list = n.parent;
      if (list && list.spans.size && !this.adds.has(list) && !inDel(list)) reps.push({ at: list.spans.size, s: String(list.children.length - this.removedCount(list)) });
    }
    const list = reps.sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1]);
    let out = '', pos = 0;
    for (const { at, s } of list) {
      if (at[0] < pos) continue; // перекрытие (значение внутри удалённого узла)
      out += t.slice(pos, at[0]) + s; pos = at[1];
    }
    return out + t.slice(pos);
  }
  private removedCount(list: HplNode): number { return list.children.filter((c) => this.dels.has(c)).length; }
  /** Байты файла: XML как есть или снова сжатый вид с CRC. */
  async build(): Promise<Uint8Array> {
    const xml = latin1Bytes(this.text());
    if (!this.save.compressed) return xml;
    const z = await deflate(concat(xml, new Uint8Array(1)));
    const out = new Uint8Array(4 + z.length);
    out.set(z, 4);
    new DataView(out.buffer).setUint32(0, hplCrc(out.subarray(4)), true);
    return out;
  }
}

const concat = (a: Uint8Array, b: Uint8Array) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
async function deflate(u8: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([u8 as BlobPart]).stream().pipeThrough(new CompressionStream('deflate') as TransformStream<Uint8Array, Uint8Array>);
  return new Uint8Array(await new Response(s).arrayBuffer());
}
