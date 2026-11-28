// LTX — конфиги X-Ray: [секция]:родитель1,родитель2 / ключ = значение / ; комментарий / #include "файл".
// Наследование: сначала ключи родителей по порядку, затем свои (свои важнее).

export interface LtxSection { name: string; parents: string[]; keys: Map<string, string> }
export type LtxFiles = (path: string) => string | null;

const norm = (p: string) => p.replace(/\\/g, '/').replace(/\/+/g, '/').toLowerCase();
const dirOf = (p: string) => { const i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i + 1); };
const join = (base: string, rel: string) => {
  const parts = (dirOf(base) + norm(rel)).split('/'), out: string[] = [];
  for (const s of parts) { if (s === '..') out.pop(); else if (s !== '.' && s !== '') out.push(s); }
  return out.join('/');
};

/** Прочитать файл и все #include; секции с одинаковым именем дополняются. */
export function parseLtx(path: string, read: LtxFiles, into: Map<string, LtxSection> = new Map<string, LtxSection>(), seen: Set<string> = new Set<string>()): Map<string, LtxSection> {
  const p = norm(path);
  if (seen.has(p)) return into;
  seen.add(p);
  const text = read(p);
  if (text === null) return into;
  let cur: LtxSection | null = null;
  for (let line of text.split(/\r?\n/)) {
    const inc = line.match(/^\s*#include\s+"([^"]+)"/i);
    if (inc) { parseLtx(join(p, inc[1]!), read, into, seen); continue; }
    const sc = line.indexOf(';');
    if (sc >= 0) line = line.slice(0, sc);
    line = line.trim();
    if (!line) continue;
    const sec = line.match(/^\[([^\]]+)\]\s*(?::\s*(.*))?$/);
    if (sec) {
      const name = sec[1]!.trim().toLowerCase();
      cur = into.get(name) ?? { name, parents: [], keys: new Map() };
      if (sec[2]) cur.parents = sec[2].split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
      into.set(name, cur);
      continue;
    }
    if (!cur) continue;
    const eq = line.indexOf('=');
    const k = (eq < 0 ? line : line.slice(0, eq)).trim().toLowerCase();
    const v = eq < 0 ? '' : line.slice(eq + 1).trim().replace(/^"(.*)"$/, '$1');
    cur.keys.set(k, v);
  }
  return into;
}

/** Секции с учётом наследования. */
export class Ltx {
  private cache = new Map<string, Map<string, string>>();
  constructor(readonly sections: Map<string, LtxSection>) {}
  has(s: string): boolean { return this.sections.has(s.toLowerCase()); }
  section(s: string): Map<string, string> | null {
    const name = s.toLowerCase();
    const c = this.cache.get(name);
    if (c) return c;
    const sec = this.sections.get(name);
    if (!sec) return null;
    this.cache.set(name, new Map()); // защита от циклов
    const out = new Map<string, string>();
    for (const p of sec.parents) for (const [k, v] of this.section(p) ?? []) out.set(k, v);
    for (const [k, v] of sec.keys) out.set(k, v);
    this.cache.set(name, out);
    return out;
  }
  get(s: string, k: string): string | undefined { return this.section(s)?.get(k.toLowerCase()); }
}
