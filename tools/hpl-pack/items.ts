// Каталог предметов для набора данных HPL (HplData.items): что можно положить в инвентарь из редактора.
// Amnesia: .ent с <UserDefinedVariables EntityType="Item" EntitySubType="LampOil"> и переменными SubItemTypeName, ImageFile,
// HealAmount / OilAmount / CoinAmount; размещения — Entities > Entity в .map (Name, FileIndex → FileIndex_Entities,
// UserVariables CustomSubItemTypeName). Penumbra: .ent <MAIN Type="Item" Subtype> <GAME ItemType ImageFile CanBeDropped HasCount
// Count HudModelFile HudModelName NameCat NameEntry DescCat DescEntry>; размещения — узлы _ref_<файл>_<имя> в уровнях .dae.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { HplItemDef, HplLang } from '@gsrjs/hpl';

function walk(dir: string, acc: string[], test: (p: string) => boolean): void {
  let list;
  try { list = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of list) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, acc, test); else if (test(e.name)) acc.push(p);
  }
}
const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];
const varOf = (xml: string, name: string) => new RegExp(`<Var\\s+Name="${name}"\\s+Value="([^"]*)"`).exec(xml)?.[1];

/** eLuxItemType по EntitySubType (TDD; у AMFP нет LampOil, номера переводит модуль игры). */
const AM_TYPES = ['Puzzle', 'Coins', 'Note', 'Diary', 'Lantern', 'Health', 'Sanity', 'LampOil', 'Tinderbox', 'HandObject'];
/** eGameItemType (Penumbra) по ItemType. */
const PN_TYPES = ['normal', 'notebook', 'note', 'battery', 'flashlight', 'food', 'map', 'glowstick', 'flare', 'painkillers', 'weaponmelee', 'throw'];

/** Записки Amnesia: размещения предметов с EntitySubType="Note" и переменной NoteText. */
export function amnesiaNotes(root: string): { entry: string; image: string; maps: string[] }[] {
  const ents: string[] = [];
  walk(join(root, 'entities'), ents, (n) => n.toLowerCase().endsWith('.ent'));
  const img = new Map<string, string>();
  for (const p of ents) {
    const xml = readFileSync(p, 'latin1');
    const u = /<UserDefinedVariables\b[^>]*>/.exec(xml)?.[0] ?? '';
    if (attr(u, 'EntityType') === 'Item' && attr(u, 'EntitySubType') === 'Note') img.set(relative(root, p).replace(/\\/g, '/').toLowerCase(), varOf(xml, 'ImageFile') ?? '');
  }
  const maps: string[] = [];
  walk(join(root, 'maps'), maps, (n) => n.toLowerCase().endsWith('.map'));
  const out = new Map<string, { entry: string; image: string; maps: string[] }>();
  for (const m of maps) {
    const xml = readFileSync(m, 'latin1');
    const files = new Map<string, string>();
    const fi = /<FileIndex_Entities\b[\s\S]*?<\/FileIndex_Entities>/.exec(xml)?.[0] ?? '';
    for (const f of fi.matchAll(/<File\s+Id="(\d+)"\s+Path="([^"]*)"/g)) files.set(f[1]!, f[2]!.toLowerCase());
    const mapKey = m.replace(/\\/g, '/').replace(/^.*\//, '').replace(/\.map$/i, '');
    for (const e of xml.matchAll(/<Entity\b([^>]*?)(\/>|>([\s\S]*?)<\/Entity>)/g)) {
      const path = files.get(attr(e[1]!, 'FileIndex') ?? '');
      if (!path || !img.has(path)) continue;
      const entry = varOf(e[3] ?? '', 'NoteText');
      if (!entry) continue;
      let x = out.get(entry);
      if (!x) out.set(entry, (x = { entry, image: img.get(path)!, maps: [] }));
      if (!x.maps.includes(mapKey)) x.maps.push(mapKey);
    }
  }
  return [...out.values()];
}

export function amnesiaItems(root: string): HplItemDef[] {
  const ents: string[] = [];
  walk(join(root, 'entities'), ents, (n) => n.toLowerCase().endsWith('.ent'));
  const defs = new Map<string, HplItemDef>();
  for (const p of ents) {
    const xml = readFileSync(p, 'latin1');
    const u = /<UserDefinedVariables\b[^>]*>/.exec(xml)?.[0] ?? '';
    if (attr(u, 'EntityType') !== 'Item') continue;
    const type = AM_TYPES.indexOf(attr(u, 'EntitySubType') ?? '');
    if (type < 0 || type === 2 || type === 3) continue; // записки и дневники — в журнал, не в инвентарь
    const sub = varOf(xml, 'SubItemTypeName') ?? '';
    const amount = Number(varOf(xml, 'HealAmount') ?? varOf(xml, 'OilAmount') ?? varOf(xml, 'CoinAmount') ?? 0) || 0;
    const rel = relative(root, p).replace(/\\/g, '/');
    defs.set(rel.toLowerCase(), { ent: rel, type, sub, image: varOf(xml, 'ImageFile') ?? '', amount, names: [], maps: [] });
  }
  // размещения на картах: имена (скрипты проверяют предмет по имени) и свой подтип
  const maps: string[] = [];
  walk(join(root, 'maps'), maps, (n) => n.toLowerCase().endsWith('.map'));
  const extra: HplItemDef[] = [];
  for (const m of maps) {
    const xml = readFileSync(m, 'latin1');
    const files = new Map<string, string>();
    const fi = /<FileIndex_Entities\b[\s\S]*?<\/FileIndex_Entities>/.exec(xml)?.[0] ?? '';
    for (const f of fi.matchAll(/<File\s+Id="(\d+)"\s+Path="([^"]*)"/g)) files.set(f[1]!, f[2]!.toLowerCase());
    const mapKey = m.replace(/\\/g, '/').replace(/^.*\//, '').replace(/\.map$/i, '');
    for (const e of xml.matchAll(/<Entity\b([^>]*?)(\/>|>([\s\S]*?)<\/Entity>)/g)) {
      const head = e[1]!, body = e[3] ?? '';
      const path = files.get(attr(head, 'FileIndex') ?? '');
      const d = path ? defs.get(path) : undefined;
      if (!d) continue;
      const name = attr(head, 'Name') ?? '';
      const custom = varOf(body, 'CustomSubItemTypeName');
      if (custom && custom !== d.sub) {
        let x = extra.find((q) => q.ent === d.ent && q.sub === custom);
        if (!x) extra.push((x = { ...d, sub: custom, names: [], maps: [] }));
        if (!x.names.includes(name)) x.names.push(name);
        if (!x.maps.includes(mapKey)) x.maps.push(mapKey);
        continue;
      }
      if (name && !d.names.includes(name)) d.names.push(name);
      if (!d.maps.includes(mapKey)) d.maps.push(mapKey);
    }
  }
  return [...defs.values(), ...extra].filter((d) => d.sub).sort((a, b) => a.type - b.type || a.sub.localeCompare(b.sub));
}

export function penumbraItems(root: string, lang: HplLang): HplItemDef[] {
  const ents: string[] = [];
  walk(root, ents, (n) => n.toLowerCase().endsWith('.ent'));
  const defs = new Map<string, HplItemDef>();
  for (const p of ents) {
    const xml = readFileSync(p, 'latin1');
    const main = /<MAIN\b[^>]*>/.exec(xml)?.[0] ?? '', game = /<GAME\b[^>]*>/.exec(xml)?.[0] ?? '';
    if ((attr(main, 'Type') ?? '').toLowerCase() !== 'item') continue;
    const type = Math.max(0, PN_TYPES.indexOf((attr(game, 'ItemType') ?? 'normal').toLowerCase()));
    const rel = relative(root, p).replace(/\\/g, '/');
    const nm = (cat?: string, e?: string) => (cat && e ? lang[cat]?.[e] : undefined);
    const base = rel.replace(/^.*\//, '').replace(/\.ent$/i, '').toLowerCase();
    defs.set(base, {
      ent: rel, type, sub: attr(main, 'Subtype') ?? '', image: attr(game, 'ImageFile') ?? '', amount: Number(attr(game, 'Count') ?? 1) || 1, names: [], maps: [],
      hud: { model: attr(game, 'HudModelFile') ?? '', name: attr(game, 'HudModelName') ?? '' },
      canDrop: (attr(game, 'CanBeDropped') ?? 'true').toLowerCase() !== 'false', hasCount: (attr(game, 'HasCount') ?? 'false').toLowerCase() === 'true',
      title: nm(attr(game, 'NameCat'), attr(game, 'NameEntry')), desc: nm(attr(game, 'DescCat'), attr(game, 'DescEntry')),
    });
  }
  const levels: string[] = [];
  walk(join(root, 'maps'), levels, (n) => n.toLowerCase().endsWith('.dae'));
  for (const m of levels) {
    const xml = readFileSync(m, 'latin1');
    const mapKey = m.replace(/\\/g, '/').replace(/^.*\//, '').replace(/\.dae$/i, '').toLowerCase();
    for (const r of xml.matchAll(/<node\b[^>]*\bname="_ref_([^"]+)"/g)) {
      const parts = r[1]!.split('_');
      for (let k = parts.length - 1; k > 0; k--) {
        const d = defs.get(parts.slice(0, k).join('_').toLowerCase());
        if (!d) continue;
        const name = parts.slice(k).join('_');
        if (!d.names.includes(name)) d.names.push(name);
        if (!d.maps.includes(mapKey)) d.maps.push(mapKey);
        break;
      }
    }
  }
  return [...defs.values()].filter((d) => d.maps.length || d.title).sort((a, b) => a.type - b.type || (a.title ?? a.sub).localeCompare(b.title ?? b.sub));
}
