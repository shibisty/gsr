// Сборка встроенного набора данных VTMB.
// npx vite-node --config vite.config.ts tools/vtmb-pack/build.ts -- <папка игры>
// Английские тексты — vdata из Vampire/pack1xx.vpk (Troika VPK), русские — из Unofficial_Patch/vdata (если есть).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { encodePack } from '@gsrjs/codecs';
import { VTMB_DATA_VERSION, type VtmbData } from '@gsrjs/vtmb';

const args = process.argv.slice(2).filter((a) => a !== '--');
const root = args[0] ?? '/home/claude/vtmb/game';
const sources: VtmbData['sources'] = [];

// ---- Troika VPK: данные, затем каталог; хвост 9 байт: u32 число файлов, u32 смещение каталога, u8 версия
const vpk = new Map<string, () => Buffer>();
const vdir = join(root, 'Vampire');
for (const f of readdirSync(vdir).filter((n) => /^pack\d+\.vpk$/i.test(n)).sort()) {
  const b = readFileSync(join(vdir, f));
  if (b.length < 9) continue;
  const n = b.readUInt32LE(b.length - 9), off = b.readUInt32LE(b.length - 5);
  let p = off;
  for (let i = 0; i < n && p < b.length; i++) {
    const l = b.readUInt32LE(p), name = b.subarray(p + 4, p + 4 + l).toString('latin1').replace(/\0+$/, '').toLowerCase().replace(/\\/g, '/');
    const o = b.readUInt32LE(p + 4 + l), s = b.readUInt32LE(p + 8 + l);
    p += 12 + l;
    vpk.set(name, () => b.subarray(o, o + s));
  }
}
const loose = join(root, 'Unofficial_Patch');
const cp1252 = new TextDecoder('windows-1252'), cp1251 = new TextDecoder('windows-1251');
const readEn = (p: string): string | null => { const f = vpk.get(p); if (!f) return null; const b = f(); sources.push({ file: `Vampire/${p}`, size: b.length }); return cp1252.decode(b); };
const readRu = (p: string): string | null => { const f = join(loose, p); if (!existsSync(f)) return null; const b = readFileSync(f); sources.push({ file: `Unofficial_Patch/${p}`, size: b.length }); return cp1251.decode(b); };

// ---- KeyValues: "ключ" "значение" | ключ { … }; комментарии //
type KV = [string, string | KV][];
function parseKV(s: string): KV {
  let p = 0;
  const tok = (): string | null => {
    for (;;) {
      while (p < s.length && /\s/.test(s[p]!)) p++;
      if (s.startsWith('//', p)) { while (p < s.length && s[p] !== '\n') p++; continue; }
      break;
    }
    if (p >= s.length) return null;
    const c = s[p]!;
    if (c === '{' || c === '}') { p++; return c; }
    if (c === '"') {
      let o = ''; p++;
      while (p < s.length && s[p] !== '"') { if (s[p] === '\\' && (s[p + 1] === '"' || s[p + 1] === '\\')) { o += s[p + 1]; p += 2; } else o += s[p++]; }
      p++;
      return '\u0001' + o;
    }
    const st = p;
    while (p < s.length && !/[\s{}"]/.test(s[p]!)) p++;
    return '\u0001' + s.slice(st, p);
  };
  const block = (): KV => {
    const out: KV = [];
    for (;;) {
      const k = tok();
      if (k === null || k === '}') return out;
      if (k === '{') { out.push(['', block()]); continue; }
      const v = tok();
      if (v === null) return out;
      if (v === '{') out.push([k.slice(1), block()]);
      else if (v === '}') { out.push([k.slice(1), '']); return out; }
      else out.push([k.slice(1), v.slice(1)]);
    }
  };
  return block();
}
const get = (kv: KV, k: string) => { const x = kv.find(([a]) => a.toLowerCase() === k.toLowerCase()); return typeof x?.[1] === 'string' ? x[1] : undefined; };
const subs = (kv: KV, k: string) => kv.filter(([a, v]) => a.toLowerCase() === k.toLowerCase() && typeof v !== 'string').map(([, v]) => v as KV);
const clean = (s: string | undefined) => (s && !/^<.*>$/.test(s.trim()) ? s.replace(/\\n/g, '\n').replace(/\r/g, '').replace(/\n[ \t]+/g, '\n').replace(/\s+$/g, '').trim() || undefined : undefined);

const data: VtmbData = { version: VTMB_DATA_VERSION, quests: {}, items: {}, xp: {}, maps: {}, stats: {}, clans: [], histories: {}, terminals: {}, sources };

// ---- задания
for (const area of ['main', 'santamonica', 'downtown', 'hollywood', 'chinatown']) {
  const p = `vdata/system/quests_${area}.txt`;
  for (const [lang, txt] of [['en', readEn(p)], ['ru', readRu(p)]] as const) {
    if (!txt) continue;
    const top = parseKV(txt), table = subs(top, 'QuestTable')[0] ?? top;
    for (const q of subs(table, 'Quest')) {
      const title = get(q, 'Title');
      if (!title) continue;
      const e = (data.quests[title] ??= { name: {}, area, states: {} });
      e.name[lang] = clean(get(q, 'DisplayName'));
      for (const st of subs(q, 'CompletionState')) {
        const id = get(st, 'ID');
        if (id === undefined) continue;
        const s = (e.states[id] ??= { text: {}, type: get(st, 'Type') ?? 'incomplete' });
        s.text[lang] = clean(get(st, 'Description'));
        const xp = get(st, 'AwardXP');
        if (xp) s.xp = xp;
      }
    }
  }
}

// ---- опыт: «id | описание | значение», комментарии с '>'
for (const [lang, txt] of [['en', readEn('vdata/system/experience_table.txt')], ['ru', readRu('vdata/system/experience_table.txt')]] as const) {
  for (const l of (txt ?? '').split(/\r?\n/)) {
    if (!l.trim() || l.startsWith('>')) continue;
    const m = l.split('|').map((x) => x.trim());
    if (m.length < 3 || !m[0]) continue;
    const e = (data.xp[m[0]] ??= { text: {}, amount: Number(m[2]) || 0 });
    e.text[lang] = m[1];
  }
}

// ---- карты
for (const [lang, txt] of [['en', readEn('vdata/system/mapnames_localized.txt')], ['ru', readRu('vdata/system/mapnames_localized.txt')]] as const) {
  if (!txt) continue;
  const top = parseKV(txt), mn = subs(top, 'MapNames')[0] ?? [];
  for (const [k, v] of mn) if (typeof v === 'string') (data.maps[k.toLowerCase()] ??= {})[lang] = v;
}

// ---- характеристики: Stat { Name, InternalName }
for (const [lang, txt] of [['en', readEn('vdata/system/stats.txt')], ['ru', readRu('vdata/system/stats.txt')]] as const) {
  if (!txt) continue;
  for (const m of txt.matchAll(/"Name"\s+"([^"]*)"\s*\r?\n\s*"InternalName"\s+"([^"]*)"/g)) (data.stats[m[2]!.toLowerCase()] ??= {})[lang] = m[1]!;
}


// ---- кланы: ClanData по порядку (номер = значение атрибута clan), Text { Name, Description }, General { Clan }
for (const [lang, txt] of [['en', readEn('vdata/system/clandoc000.txt')], ['ru', readRu('vdata/system/clandoc000.txt')]] as const) {
  if (!txt) continue;
  const top = parseKV(txt), tables = subs(top, 'ClanDataTables')[0] ?? top;
  subs(tables, 'ClanData').forEach((cd, i) => {
    const t = subs(cd, 'Text')[0] ?? [], g = subs(cd, 'General')[0] ?? [];
    const c = (data.clans[i] ??= { id: get(g, 'Clan') ?? '', name: {}, desc: {} });
    c.name[lang] = clean(get(t, 'Name'));
    c.desc[lang] = clean(get(t, 'Description'));
  });
}

// ---- предыстории: HistoryData { Text { Name, Description, ShortDescription, ShortPenaltyDescription }, General { InternalName, Effect } }
for (const [lang, txt] of [['en', readEn('vdata/system/histories000.txt')], ['ru', readRu('vdata/system/histories000.txt')]] as const) {
  if (!txt) continue;
  const top = parseKV(txt), tables = subs(top, 'HistoryDataTables')[0] ?? top;
  for (const hd of subs(tables, 'HistoryData')) {
    const t = subs(hd, 'Text')[0] ?? [], g = subs(hd, 'General')[0] ?? [];
    const eff = (get(g, 'Effect') ?? '').toLowerCase().trim();
    if (!eff) continue;
    const e = (data.histories[eff] ??= { name: {}, desc: {} });
    e.name[lang] = clean(get(t, 'Name'));
    e.desc[lang] = [clean(get(t, 'Description')), clean(get(t, 'ShortDescription')), clean(get(t, 'ShortPenaltyDescription'))].filter(Boolean).join('\n');
  }
}

// ---- почта терминалов: vdata/hackterminals/<имя сущности>.txt, Email { subject, sender, body }
const terms = new Set<string>();
for (const k of vpk.keys()) { const m = k.match(/^vdata\/hackterminals\/([^/]+)\.txt$/); if (m) terms.add(m[1]!); }
if (existsSync(join(loose, 'vdata/hackterminals'))) for (const f of readdirSync(join(loose, 'vdata/hackterminals'))) { const m = f.toLowerCase().match(/^(.+)\.txt$/); if (m) terms.add(m[1]!); }
for (const name of [...terms].sort()) {
  const p = `vdata/hackterminals/${name}.txt`, e: VtmbData['terminals'][string] = {};
  // порядок писем у Unofficial Patch свой (флаги в сейве — по порядку в действующем файле), поэтому списки раздельно
  for (const [src, txt] of [['orig', readEn(p)], ['up', readRu(p)]] as const) {
    if (!txt) continue;
    const top = parseKV(txt), td = subs(top, 'TerminalDefinition')[0] ?? top;
    const mails = subs(td, 'Email').map((em) => ({ subject: clean(get(em, 'subject')) ?? '', sender: clean(get(em, 'sender')) ?? '', body: clean(get(em, 'body')) ?? '', ...(get(em, 'dependency') ? { dependency: get(em, 'dependency') } : {}) }));
    if (mails.length) e[src] = mails;
  }
  if (e.orig || e.up) data.terminals[name] = e;
}

// ---- предметы: vdata/items/<класс>.txt, printname / item_type / item_worth
const itemNames = new Set<string>();
for (const k of vpk.keys()) { const m = k.match(/^vdata\/items\/([a-z0-9_]+)\.txt$/); if (m) itemNames.add(m[1]!); }
if (existsSync(join(loose, 'vdata/items'))) for (const f of readdirSync(join(loose, 'vdata/items'))) { const m = f.toLowerCase().match(/^([a-z0-9_]+)\.txt$/); if (m) itemNames.add(m[1]!); }
for (const cls of [...itemNames].sort()) {
  const p = `vdata/items/${cls}.txt`, e: VtmbData['items'][string] = { name: {} };
  for (const [lang, txt] of [['en', readEn(p)], ['ru', readRu(p)]] as const) {
    if (!txt) continue;
    const kv = subs(parseKV(txt), 'WeaponData')[0];
    if (!kv) continue;
    e.name[lang] = clean(get(kv, 'printname'));
    const d = clean(get(kv, 'description'));
    if (d) (e.desc ??= {})[lang] = d;
    e.type ??= get(kv, 'item_type');
    const wt = Number(get(kv, 'weight'));
    if (Number.isFinite(wt) && wt > 0 && e.weight === undefined) e.weight = wt;
    const w = Number(get(kv, 'item_worth'));
    if (Number.isFinite(w) && e.worth === undefined) e.worth = w;
  }
  if (e.name.en || e.name.ru) data.items[cls] = e;
}

const out = join(import.meta.dirname ?? __dirname, '../../packages/vtmb/data/vtmb.gsvpack');
const pack = encodePack(data, [], (b) => deflateSync(b, { level: 9 }));
writeFileSync(out, pack);
console.log(`clans ${data.clans.length}, histories ${Object.keys(data.histories).length}, terminals ${Object.keys(data.terminals).length}, quests ${Object.keys(data.quests).length}, items ${Object.keys(data.items).length}, xp ${Object.keys(data.xp).length}, maps ${Object.keys(data.maps).length}, stats ${Object.keys(data.stats).length}; ${(pack.length / 1024).toFixed(0)} KB → ${out}`);
