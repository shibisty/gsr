// Названия объектов из файлов игры: плагины порядка загрузки сейва → карта «плагин:id» → EDID / FULL.
import type { BlobFile, NameLoadResult } from '@gsrjs/core';
import { readBsaStrings } from './bsa';
import { parsePlugin, parseStrings, type ParsedPlugin, type PluginOptions, type StringsTable } from './plugins';

export interface NameEntry { type: string; edid?: string; full?: string }

export class NameDB {
  readonly map: Map<string, NameEntry> = new Map<string, NameEntry>();
  private readonly lightSet: Set<string>;
  constructor(readonly plugins: readonly string[], readonly light: readonly string[] = []) {
    this.lightSet = new Set(light.map((s) => s.toLowerCase()));
  }
  addPlugin(p: ParsedPlugin): void {
    const me = p.name.toLowerCase(), ms = p.masters.map((m) => m.toLowerCase());
    for (const r of p.records) {
      const mi = r.id >>> 24, owner = mi < ms.length ? ms[mi]! : me;
      const obj = this.lightSet.has(owner) ? r.id & 0xfff : r.id & 0xffffff;
      const k = owner + ':' + obj, e = this.map.get(k) ?? { type: r.type };
      e.type = r.type;
      if (r.edid) e.edid = r.edid;
      if (r.full) e.full = r.full;
      this.map.set(k, e);
    }
  }
  /** Плагин-владелец и локальный id по FormID сейва. */
  owner(id: number): [string, number] | null {
    const top = id >>> 24;
    if (top === 0xff) return null;
    if (top === 0xfe) { const o = this.light[(id >>> 12) & 0xfff]; return o ? [o, id & 0xfff] : null; }
    const o = this.plugins[top];
    return o ? [o, id & 0xffffff] : null;
  }
  lookup(id: number): NameEntry | null { const o = this.owner(id); return o ? this.map.get(o[0].toLowerCase() + ':' + o[1]) ?? null : null; }
  label(id: number): string { const e = this.lookup(id); return e ? e.full || e.edid || '' : ''; }
}

export interface LoadNamesOptions extends PluginOptions { /** Не читать .strings из BSA (Fallout 3/NV их не используют). */ noBsa?: boolean }

/** Прочитать плагины порядка загрузки из выбранной папки Data (или корня игры) и заполнить db. */
export async function loadNames(db: NameDB, files: readonly BlobFile[], lang: string, progress: (m: string) => void = () => {}, opts: LoadNamesOptions = {}): Promise<NameLoadResult> {
  const byName = new Map<string, { f: BlobFile; depth: number }>(), loose = new Map<string, BlobFile>(), bsas: BlobFile[] = [];
  for (const f of files) {
    const rel = (f.webkitRelativePath || f.name).toLowerCase(), parts = rel.split('/'), base = parts.at(-1)!;
    if (/\.(esm|esp|esl)$/.test(base)) { const o = byName.get(base); if (!o || parts.length < o.depth) byName.set(base, { f, depth: parts.length }); }
    else if (base.endsWith('.bsa')) bsas.push(f);
    else if (parts.at(-2) === 'strings' && base.endsWith(`_${lang}.strings`)) loose.set('strings/' + base, f);
  }
  const all = [...db.plugins, ...db.light];
  const bases = all.map((n) => n.toLowerCase().replace(/\.[^.]+$/, ''));
  const strings = new Map<string, Uint8Array>();
  for (const [k, f] of loose) strings.set(k, new Uint8Array(await f.arrayBuffer()));
  for (const b of opts.noBsa ? [] : bsas) {
    const n = b.name.toLowerCase();
    if (!bases.some((x) => n.startsWith(x))) continue;
    progress(`BSA: ${b.name}`);
    try { for (const [k, v] of await readBsaStrings(b, lang)) if (!strings.has(k)) strings.set(k, v); } catch (e) { console.warn(b.name, e); }
  }
  const cache = new Map<string, StringsTable | null>();
  const getStrings = (name: string) => {
    const key = 'strings/' + name.toLowerCase().replace(/\.[^.]+$/, '') + `_${lang}.strings`;
    if (!cache.has(key)) { const s = strings.get(key); cache.set(key, s ? parseStrings(s, lang) : null); }
    return cache.get(key)!;
  };
  const missing: string[] = [];
  for (const name of all) {
    const e = byName.get(name.toLowerCase());
    if (!e) { missing.push(name); continue; }
    progress(name);
    await new Promise((r) => setTimeout(r, 0));
    try { db.addPlugin(parsePlugin(new Uint8Array(await e.f.arrayBuffer()), name, getStrings, opts)); }
    catch (err) { console.error(name, err); missing.push(`${name} (${(err as Error).message})`); }
  }
  return { names: db.map.size, missing, stringFiles: strings.size };
}

export const NAME_LANGUAGES = ['english', 'russian', 'french', 'german', 'spanish', 'italian', 'polish', 'czech', 'japanese'];
