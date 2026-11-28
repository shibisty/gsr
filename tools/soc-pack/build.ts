// Сборка встроенного набора данных S.T.A.L.K.E.R. из распакованной gamedata.
// npx vite-node --config vite.config.ts tools/soc-pack/build.ts -- <путь к gamedata> <папка с level.ai> [soc|cs|cop]
// «Тень Чернобыля»: config/, game.graph; «Чистое небо» и «Зов Припяти»: configs/, граф игры — чанк 4 all.spawn.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { encodePack } from '@gsrjs/codecs';
import { Ltx, parseLtx, serverClassOf, SOC_DATA_VERSION, type SocData, type SocItemKind, type SocSection, type XrayGame } from '@gsrjs/stalker-soc';

const args = process.argv.slice(2).filter((a) => a !== '--');
const root = args[0] ?? '/home/claude/soc/gamedata';
const game = (args[2] ?? 'soc') as XrayGame;
const CFG = game === 'soc' ? 'config' : 'configs';
// индекс файлов без учёта регистра
const index = new Map<string, string>();
const walk = (dir: string, rel: string) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) { if (!/^(levels|meshes|textures|sounds|anims|shaders|spawns)$/i.test(e.name) || rel) walk(join(dir, e.name), r); }
    else index.set(r.toLowerCase(), join(dir, e.name));
  }
};
walk(root, '');
const sources: { file: string; size: number }[] = [];
const read = (p: string): Buffer | null => {
  const f = index.get(p.replace(/\\/g, '/').toLowerCase());
  if (!f) return null;
  const b = readFileSync(f);
  sources.push({ file: p, size: b.length });
  return b;
};
const cp = new TextDecoder('windows-1251');
const readText = (p: string): string | null => { const b = read(p); return b ? cp.decode(b) : null; };
const xmlText = (b: Buffer): string => {
  const head = b.subarray(0, 120).toString('latin1');
  return /encoding\s*=\s*["']utf-8/i.test(head) ? new TextDecoder('utf-8').decode(b) : cp.decode(b);
};
const unxml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim();
const tag = (s: string, t: string) => { const m = s.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return m ? unxml(m[1]!) : undefined; };
const filesIn = (dir: string) => [...index.keys()].filter((k) => k.startsWith(dir + '/') && !k.slice(dir.length + 1).includes('/'));

// ---------- строки (русские) ----------
const strings: Record<string, string> = {};
for (const f of filesIn(`${CFG}/text/rus`)) {
  if (/stable_dialogs|dialogs_|game_credits|mp_st_|ui_st_mm_mp|ui_mp_|ui_st_mp/.test(f)) continue;
  const b = read(f); if (!b) continue;
  for (const m of xmlText(b).matchAll(/<string\s+id\s*=\s*"([^"]+)"\s*>([\s\S]*?)<\/string>/g)) {
    const t = tag(m[2]!, 'text');
    if (t !== undefined) strings[m[1]!] = t;
  }
}
const used = new Set<string>();
const S = (id: string | undefined) => { if (!id) return undefined; used.add(id); return strings[id] !== undefined ? id : undefined; };

// ---------- секции ----------
const ltx = new Ltx(parseLtx(`${CFG}/system.ltx`, readText));
const kindOf = (clsid: string, server: string, sec: Map<string, string>, name: string): SocSection['kind'] => {
  // ЗП: аптечки, бинты и препараты — тоже S_FOOD (бустеры)
  if (/^(II|S)_FOOD/.test(clsid) && /^(medkit|bandage|antirad|drug_)/.test(name)) return 'medicine';
  if (server.startsWith('CSE_ALifeItemWeapon')) return 'weapon';
  if (server === 'CSE_ALifeItemAmmo') return 'ammo';
  if (server === 'CSE_ALifeItemGrenade') return 'grenade';
  if (server === 'CSE_ALifeItemCustomOutfit' || server === 'CSE_ALifeItemHelmet') return 'outfit';
  if (server === 'CSE_ALifeItemArtefact') return 'artefact';
  if (/^(II|S)_(MEDKI|BANDG|ANTIR)/.test(clsid)) return 'medicine';
  if (/^(II|S)_(FOOD|BOTTL)/.test(clsid)) return 'food';
  if (server === 'CSE_ALifeItemDetector' || server === 'CSE_ALifeItemTorch' || server === 'CSE_ALifeItemPDA' || clsid === 'D_FLARE') return 'device';
  if (/^W_(SCOPE|SILENC|GLAUNC)|^WP_(SCOPE|SILEN|GLAUN)/.test(clsid)) return 'addon';
  if (server === 'CSE_ALifeItemDocument' || sec.get('quest_item') === 'true') return 'quest';
  if (server.startsWith('CSE_ALifeItem') || server === 'CSE_ALifeItem') return 'misc';
  if (server.startsWith('CSE_ALifeHumanStalker') || server === 'CSE_ALifeTrader') return 'stalker';
  if (server.startsWith('CSE_ALifeMonster') || server === 'CSE_ALifeCreatureCrow' || server === 'CSE_ALifePsyDogPhantom') return 'monster';
  if (server === 'CSE_ALifeCreatureActor') return 'actor';
  return 'other';
};
const sections: Record<string, SocSection> = {};
const classes: Record<string, string> = {};
const num = (s: string | undefined) => { const v = s === undefined ? NaN : parseFloat(s); return Number.isFinite(v) ? v : undefined; };
for (const name of ltx.sections.keys()) {
  const sec = ltx.section(name)!, clsid = sec.get('class')?.trim().toUpperCase();
  if (!clsid) continue;
  const server = serverClassOf(clsid, game);
  if (!server) continue;
  classes[name] = clsid;
  const kind = kindOf(clsid, server, sec, name);
  if (kind === 'other') continue;
  const e: SocSection = { cls: clsid, kind };
  // нет перевода — берём как есть («Detector», «PDA»): лучше, чем id секции
  const n = S(sec.get('inv_name')) ?? S(sec.get('inv_name_short')) ?? (sec.get('inv_name') || undefined);
  if (n) e.name = n;
  const d = S(sec.get('description'));
  if (d && kind !== 'stalker' && kind !== 'monster') e.desc = d;
  const c = num(sec.get('cost')); if (c !== undefined && kind !== 'stalker' && kind !== 'monster') e.cost = c;
  const w = num(sec.get('inv_weight')); if (w !== undefined) e.weight = w;
  if (kind === 'weapon') { const a = sec.get('ammo_class'); if (a) e.ammo = a.split(',').map((x) => x.trim()).filter(Boolean); }
  if (kind === 'ammo') { const b = num(sec.get('box_size')); if (b) e.box = b; }
  if (kind !== 'stalker' && kind !== 'monster' && kind !== 'actor') { const vis = sec.get('visual'); if (vis) e.visual = vis.replace(/\.ogf$/i, ''); }
  if (kind === 'food' || kind === 'medicine') { const p = num(sec.get('eat_portions_num')); if (p !== undefined && p !== 1) e.portions = p; }
  { const bp = sec.get('blueprint')?.trim(); if (bp) e.bp = bp; }
  sections[name] = e;
}

// ---------- персонажи ----------
const characters: SocData['characters'] = {};
for (const f of filesIn(`${CFG}/gameplay`).filter((x) => /character_desc_|npc_profile/.test(x))) {
  const t = xmlText(read(f)!);
  for (const m of t.matchAll(/<specific_character\s+id\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/specific_character>/g)) {
    const body = m[2]!, name = S(tag(body, 'name')) ?? tag(body, 'name') ?? '';
    const ch: SocData['characters'][string] = { name, community: tag(body, 'community') ?? '' };
    const rank = num(tag(body, 'rank')); if (rank !== undefined) ch.rank = rank;
    const bio = S(tag(body, 'bio')); if (bio) ch.bio = bio;
    characters[m[1]!] = ch;
  }
}

// ---------- группировки, ранги ----------
const rel = ltx.section('game_relations')!;
const pairs = (v: string | undefined): string[] => (v ?? '').split(',').map((x) => x.trim()).filter(Boolean);
const communities: SocData['communities'] = [];
// индекс группировки в сейве — порядковый номер в списке (числа в конфиге — идентификаторы команд)
{ const p = pairs(rel.get('communities')); for (let i = 0; i + 1 < p.length; i += 2) communities.push({ id: p[i]!, index: i / 2 }); }
const grades = (v: string | undefined): [string, number | null][] => { const p = pairs(v), out: [string, number | null][] = []; for (let i = 0; i < p.length; i += 2) out.push([p[i]!, p[i + 1] !== undefined ? Number(p[i + 1]) : null]); return out; };
const ranks = grades(rel.get('rating_names') ?? rel.get('rating'));
const reputation = grades(rel.get('reputation_names') ?? rel.get('reputation'));
for (const c of communities) S(c.id);
for (const [r] of [...ranks, ...reputation]) { S(`st_rank_${r}`); S(r); }

// ---------- граф игры и уровни ----------
const graph = (() => {
  if (game === 'soc') return read('game.graph')!;
  // all.spawn: чанки [id u32, размер u32]; граф игры — чанк 4
  const sp = readFileSync(join(root, 'spawns', 'all.spawn'));
  for (let p = 0; p + 8 <= sp.length;) { const id = sp.readUInt32LE(p), sz = sp.readUInt32LE(p + 4); if (id === 4) return sp.subarray(p + 8, p + 8 + sz); p += 8 + sz; }
  throw new Error('all.spawn: нет графа');
})();
const gdv = new DataView(graph.buffer, graph.byteOffset, graph.byteLength);
const vertexCount = gdv.getUint16(1, true);
let gp = 1 + 2 + 4 + 4 + 16;
const levelCount = graph[gp++]!;
const levels: SocData['levels'] = [];
const maps = new Ltx(parseLtx(`${CFG}/game_maps_single.ltx`, readText));
const zs = () => { let e = gp; while (graph[e]) e++; const s = graph.subarray(gp, e).toString('latin1'); gp = e + 1; return s; };
for (let i = 0; i < levelCount; i++) {
  const name = zs(); gp += 12; const id = graph[gp++]!; zs(); gp += 16;
  if (game === 'soc' ? !/^l\d/.test(name) : /^mp_|^test|_test/.test(name)) continue;
  const lv: SocData['levels'][number] = { id, name, title: S(name) ?? name };
  const ms = maps.section(name);
  const rect = (v: string | undefined) => { const p = pairs(v).map(Number); return p.length === 4 && p.every(Number.isFinite) ? p as [number, number, number, number] : undefined; };
  const b = rect(ms?.get('bound_rect')); if (b) lv.bound = b;
  const g = rect(ms?.get('global_rect')); if (g) lv.global = g;
  levels.push(lv);
}
const graphLevels = new Uint8Array(vertexCount);
for (let i = 0; i < vertexCount; i++) graphLevels[i] = graph[gp + i * 42 + 24]!;
const gm = maps.section('global_map');
const globalMap = gm ? (pairs(gm.get('bound_rect')).map(Number) as [number, number, number, number]) : undefined;

// ---------- задания ----------
const tasks: SocData['tasks'] = {};
for (const f of filesIn(`${CFG}/gameplay`).filter((x) => /tasks_|game_tasks/.test(x))) {
  for (const m of xmlText(read(f)!).matchAll(/<game_task\s+id\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/game_task>/g)) {
    const body = m[2]!;
    const objectives = [...body.matchAll(/<objective>([\s\S]*?)<\/objective>/g)].map((o) => {
      const b = o[1]!, text = tag(b, 'text') ?? '', article = tag(b, 'article');
      S(text);
      const all = (t: string) => [...b.matchAll(new RegExp(`<${t}>\\s*([^<\\s]+)\\s*</${t}>`, 'g'))].map((m) => m[1]!);
      const ob: SocData['tasks'][string]['objectives'][number] = { text };
      if (article) ob.article = article;
      const c = all('infoportion_complete'), f = all('infoportion_fail');
      if (c.length) ob.complete = c;
      if (f.length) ob.fail = f;
      const ml = b.match(/<map_location_type(?:\s+hint="([^"]*)")?\s*>\s*([^<\s]+)/);
      if (ml) ob.map = { type: ml[2]!, ...(ml[1] ? { hint: ml[1] } : {}), ...(tag(b, 'object_story_id') ? { story: tag(b, 'object_story_id')! } : {}) };
      const icon = tag(b, 'icon');
      if (icon) ob.icon = icon;
      return ob;
    });
    const title = tag(body, 'title') ?? m[1]!;
    S(title);
    tasks[m[1]!] = { title, objectives };
  }
}

// ---------- задания ЧН и ЗП: task_manager.ltx и tm_*.ltx ----------
// condlist: «{+a -b =f} результат %+c%, {…} …» — результат complete / fail / reversed; title/descr бывают условными — берём последний вариант.
const condGroups = (v: string): { cond: string[]; result: string }[] => {
  const out: { cond: string[]; result: string }[] = [];
  for (const part of v.split(/,(?![^{]*\})(?![^%]*%)/)) {
    const m = part.match(/^\s*(?:\{([^}]*)\})?\s*([^%{,\s]*)/);
    if (!m) continue;
    out.push({ cond: (m[1] ?? '').split(/\s+/).filter(Boolean), result: m[2]!.trim() });
  }
  return out;
};
const lastValue = (v: string | undefined): string | undefined => {
  if (!v) return undefined;
  const g = condGroups(v).map((x) => x.result).filter((x) => x && x !== 'nil');
  return g[g.length - 1];
};
if (game !== 'soc') {
  // места иконок в атласах интерфейса: ui/textures_descr/*.xml, <texture id x y width height>
  const iconRects = new Map<string, [number, number, number, number]>();
  for (const f of [...index.keys()].filter((k) => k.startsWith(`${CFG}/ui/textures_descr/`) && k.endsWith('.xml'))) {
    const b = read(f);
    if (!b) continue;
    for (const m of xmlText(b).matchAll(/<texture\s+id="([^"]+)"\s+x="([\d.]+)"\s+y="([\d.]+)"\s+width="([\d.]+)"\s+height="([\d.]+)"/g)) iconRects.set(m[1]!, [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])]);
  }
  const tm = new Ltx(parseLtx(`${CFG}/misc/task_manager.ltx`, readText));
  for (const [id] of tm.sections) {
    const t = tm.section(id)!;
    const title = lastValue(game === 'cs' ? t.get('name') : t.get('title')), descr = lastValue(game === 'cs' ? t.get('text') : t.get('descr'));
    if (!title) continue;
    const completeAlts: string[][] = [], failAlts: string[][] = [];
    for (const [k, v] of t) {
      if (!/^condlist_\d+$/.test(k)) continue;
      for (const g of condGroups(v)) {
        if (/^(complete|comlete)$/.test(g.result)) completeAlts.push(g.cond);
        else if (/^(fail|reversed)$/.test(g.result)) failAlts.push(g.cond);
      }
    }
    S(title); if (descr) S(descr);
    tasks[id] = {
      title, objectives: [{ text: descr ?? '', ...(completeAlts[0]?.length ? { complete: completeAlts[0].filter((c) => c.startsWith('+')).map((c) => c.slice(1)) } : {}) }],
      ...(t.get('storyline') === 'true' || t.get('type') === 'storyline' ? { storyline: true } : {}),
      ...(completeAlts.length ? { completeAlts } : {}), ...(failAlts.length ? { failAlts } : {}),
      ...(game === 'cs' ? { name: title } : {}),
      ...(game === 'cop' ? { give: (() => {
        const icon = t.get('icon') ?? 'ui_pda2_mtask_overlay', rect = iconRects.get(icon), onInit = t.get('on_init');
        return { icon, ...(rect ? { rect } : {}), prior: Number(t.get('prior') ?? 0), storyline: t.get('storyline') !== 'false', ...(onInit ? { onInit } : {}) };
      })() } : {}),
    };
  }
  // кто выдаёт: %=give_task(id)% (ЗП), =give_inited_task(тип:id:группировка) (ЧН) — в логике (ltx) и скриптах
  const giveRe = /give_(?:inited_)?task\(([^)]*)\)/g;
  for (const f of [...index.keys()].filter((k) => k.endsWith('.ltx') && k.startsWith(`${CFG}/`) && !/misc\/(task_manager|tm_)/.test(k))) {
    const text = readText(f) ?? '';
    if (!text.includes('give_')) continue;
    for (const line of text.split(/\r?\n/)) {
      if (!line.includes('give_')) continue;
      for (const part of line.replace(/;.*$/, '').replace(/^[^=]*=/, '').split(/,(?![^{]*\})(?![^%]*%)/)) {
        const cond = (part.match(/\{([^}]*)\}/)?.[1] ?? '').split(/\s+/).filter((c) => c.startsWith('+')).map((c) => c.slice(1));
        for (const m of part.matchAll(giveRe)) {
          const args = m[1]!.split(':'), id = (game === 'cs' && args.length > 1 ? args[1] : args[0])!.trim();
          const tk = tasks[id]; if (!tk) continue;
          const src = `l:${f.split('/').pop()!.replace(/\.ltx$/, '')}`;
          tk.given ??= [];
          if (!tk.given.some((x) => x.src === src && x.needs.join() === cond.join())) tk.given.push({ src, needs: cond });
        }
      }
    }
  }
  for (const f of filesIn('scripts')) {
    const text = readText(f) ?? '';
    for (const m of text.matchAll(/give_(?:inited_)?task\s*\(\s*"([^"]+)"/g)) {
      const tk = tasks[m[1]!]; if (!tk) continue;
      const src = `s:${f.split('/').pop()!.replace(/\.script$/, '')}`;
      tk.given ??= []; if (!tk.given.some((x) => x.src === src)) tk.given.push({ src, needs: [] });
    }
  }
}

// ---------- инфопоршни, кто их выдаёт, диалоги ----------
const infos: SocData['infos'] = {};
for (const f of filesIn(`${CFG}/gameplay`).filter((x) => /info_/.test(x))) {
  for (const m of xmlText(read(f)!).matchAll(/<info_portion\s+id\s*=\s*"([^"]+)"\s*(?:\/>|>([\s\S]*?)<\/info_portion>)/g)) {
    const b = m[2] ?? '', all = (t: string) => [...b.matchAll(new RegExp(`<${t}>\\s*([^<\\s]+)\\s*</${t}>`, 'g'))].map((x) => x[1]!);
    const e: SocData['infos'][string] = {};
    const tk = all('task'), ds = all('disable'), ar = all('article');
    if (tk.length) e.tasks = tk;
    if (ds.length) e.disable = ds;
    if (ar.length) e.articles = ar;
    infos[m[1]!] = e;
  }
}
const infoSrc: Record<string, Set<string>> = {};
const addSrc = (info: string, src: string) => { (infoSrc[info] ??= new Set()).add(src); };
const dialogs: SocData['dialogs'] = {};
for (const f of filesIn(`${CFG}/gameplay`).filter((x) => /dialogs[^/]*\.xml$/.test(x) && !/old|test/.test(x))) {
  for (const m of xmlText(read(f)!).matchAll(/<dialog\s+id\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/dialog>/g)) {
    const gives = [...m[2]!.matchAll(/<give_info>\s*([^<\s]+)\s*<\/give_info>/g)].map((x) => x[1]!);
    if (!gives.length) continue;
    const needs = [...new Set([...m[2]!.matchAll(/<has_info>\s*([^<\s]+)\s*<\/has_info>/g)].map((x) => x[1]!))];
    dialogs[m[1]!] = { npcs: [], ...(needs.length ? { needs } : {}) };
    for (const g of gives) addSrc(g, `d:${m[1]}`);
  }
}
for (const f of filesIn(`${CFG}/gameplay`).filter((x) => /character_desc_|npc_profile/.test(x))) {
  for (const m of xmlText(read(f)!).matchAll(/<specific_character\s+id\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/specific_character>/g)) {
    for (const d of m[2]!.matchAll(/<(?:actor_dialog|start_dialog)>\s*([^<\s]+)\s*</g)) dialogs[d[1]!]?.npcs.push(m[1]!);
  }
}
for (const f of filesIn('scripts')) {
  const t = readText(f) ?? '';
  for (const m of t.matchAll(/give_info_portion\s*\(\s*"([^"]+)"/g)) addSrc(m[1]!, `s:${f.split('/').pop()!.replace(/\.script$/, '')}`);
}
for (const f of [...index.keys()].filter((k) => k.startsWith(`${CFG}/`) && k.endsWith('.ltx'))) {
  const t = readText(f) ?? '';
  for (const m of t.matchAll(/%[^%\n]*%/g)) for (const g of m[0].matchAll(/\+([a-z0-9_]+)/gi)) addSrc(g[1]!, `l:${f.split('/').pop()!.replace(/\.ltx$/, '')}`);
}
const infoSources: SocData['infoSources'] = {};
for (const [k, v] of Object.entries(infoSrc)) infoSources[k] = [...v].sort();

// ---------- энциклопедия ----------
const articles: SocData['articles'] = {};
for (const f of filesIn(`${CFG}/gameplay`).filter((x) => /encyclopedia_/.test(x))) {
  for (const m of xmlText(read(f)!).matchAll(/<article\s+id\s*=\s*"([^"]+)"([^>]*)>/g)) {
    const name = m[2]!.match(/name\s*=\s*"([^"]*)"/)?.[1] ?? m[1]!, group = m[2]!.match(/group\s*=\s*"([^"]*)"/)?.[1] ?? '';
    S(name);
    articles[m[1]!] = { name, group };
  }
}

// ---------- тайники, сюжетные объекты ----------
const treasures: SocData['treasures'] = {};
const tm = new Ltx(parseLtx(`${CFG}/misc/treasure_manager.ltx`, readText));
for (const id of tm.section('list')?.keys() ?? []) { // с родителями: у ЧН [list]:list_treasure_<уровень>, …
  const t = tm.section(id);
  if (!t?.get('target')) continue;
  // items: секция[, число]… (как parse_spawns: число после секции — количество, у патронов — число патронов)
  const parts = (t.get('items') ?? '').match(/[\w\-.\\]+/g) ?? [], items: [string, number][] = [];
  for (let k = 0; k < parts.length;) { const n = Number(parts[k + 1]); if (parts[k + 1] !== undefined && Number.isFinite(n)) { items.push([parts[k]!, n]); k += 2; } else { items.push([parts[k]!, 1]); k += 1; } }
  const community = (t.get('community') ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const tg = t.get('target')!, num = /^\d+$/.test(tg);
  treasures[id] = { name: S(t.get('name')) ?? t.get('name') ?? id, descr: S(t.get('description')) ?? '', target: num ? Number(tg) : -1, ...(num ? {} : { targetName: tg }), items, ...(community.length ? { community } : {}) };
}
// ЗП: тайники — misc/secrets.ltx, [list] (с наследованием списков по уровням)
const secretsLtx = new Ltx(parseLtx(`${CFG}/misc/secrets.ltx`, readText));
const secrets = [...(secretsLtx.section('list')?.keys() ?? [])].filter((k) => secretsLtx.has(k));
const stories: SocData['stories'] = {};
for (const [k, v] of (ltx.sections.get('story_ids') ?? new Ltx(parseLtx(`${CFG}/game_story_ids.ltx`, readText)).sections.get('story_ids'))?.keys ?? []) { const n = Number(k); if (Number.isFinite(n) && n !== 65535) stories[n] = v; }

// ---------- статистика актёра и прочие строки интерфейса ----------
for (const k of Object.keys(strings)) if (/^(st_|ui_st_|pda_|stat_|level_|l\d\d)/.test(k)) used.add(k);
for (const k of ['stalkerkills', 'monsterkills', 'foo', 'arts', 'reward', 'bonus', 'quests']) S(k);

// ---------- рельеф уровней из сетки ИИ (level.ai): где можно пройти и высота ----------
// Узел SoC (версия 8) — 21 байт: связи 12 | укрытие 2 | плоскость 2 | xz 3 (x * row + z) | y 2. Растр: ≤ 640 точек по большей стороне,
// значение 1…255 — высота, 0 — нет пути. Строки сверху вниз (север сверху), разность с левым соседом — для сжатия.
const aiDir = process.argv.slice(2).filter((a) => a !== '--')[1] ?? '/home/claude/soc/ai';
const reliefBlobs: Uint8Array[] = [];
for (const lv of levels) {
  let ai: Buffer;
  try { ai = readFileSync(join(aiDir, lv.name, 'level.ai')); } catch { continue; }
  const dv = new DataView(ai.buffer, ai.byteOffset, ai.byteLength);
  const aiVer = dv.getUint32(0, true);
  if (aiVer !== 8 && aiVer !== 10) continue;
  // узел: v8 — 21 байт (укрытие 2), v10 (ЧН, ЗП) — 23 байта (укрытие 4); xz 3 + y 2 — в конце узла
  const NODE = aiVer === 8 ? 21 : 23;
  const count = dv.getUint32(4, true), size = dv.getFloat32(8, true);
  const [minX, minY, minZ, maxX, maxY, maxZ] = [16, 20, 24, 28, 32, 36].map((o) => dv.getFloat32(o, true)) as [number, number, number, number, number, number];
  const row = Math.floor((maxZ - minZ) / size + 1e-7 + 1.5);
  const RMAX = Number(process.env.GSV_RELIEF_MAX ?? 1280); // точек по большей стороне (вектор строится по ним — чем больше, тем точнее здания)
  const step = Math.max(size, Math.max(maxX - minX, maxZ - minZ) / RMAX);
  const cols = Math.ceil((maxX - minX) / step) + 1, rows = Math.ceil((maxZ - minZ) / step) + 1;
  const cellOf = new Int32Array(count), hOf = new Float32Array(count);
  for (let i = 0, p = 56; i < count; i++, p += NODE) {
    const xz = ai[p + NODE - 5]! | (ai[p + NODE - 4]! << 8) | (ai[p + NODE - 3]! << 16), y = dv.getUint16(p + NODE - 2, true);
    const x = minX + Math.floor(xz / row) * size, z = minZ + (xz % row) * size;
    hOf[i] = minY + (y / 65535) * (maxY - minY);
    cellOf[i] = Math.round((maxZ - z) / step) * cols + Math.round((x - minX) / step);
  }
  // растр: в ячейке — самый высокий узел (из выбранных); 1…255 — высота в шкале всего уровня
  const raster = (pick: (i: number) => boolean) => {
    const hs = new Float32Array(cols * rows).fill(-Infinity);
    for (let i = 0; i < count; i++) if (pick(i) && hOf[i]! > hs[cellOf[i]!]!) hs[cellOf[i]!] = hOf[i]!;
    const out = new Uint8Array(cols * rows);
    for (let k = 0; k < out.length; k++) out[k] = hs[k] === -Infinity ? 0 : 1 + Math.round(((hs[k]! - minY) / (maxY - minY || 1)) * 254);
    const enc = new Uint8Array(out.length);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = r * cols + c; enc[k] = (out[k]! - (c ? out[k - 1]! : 0)) & 255; }
    reliefBlobs.push(enc);
    return reliefBlobs.length; // номер части (0 — граф)
  };
  lv.relief = { blob: raster(() => true), cols, rows, x0: minX, z1: maxZ, step, y0: minY, y1: maxY };
  // связи узла: 4 × 23 бита в первых 12 байтах (0x7FFFFF — нет связи)
  const links = (i: number, k: number) => (dv.getUint32(56 + i * NODE + [0, 2, 5, 8][k]!, true) >>> [0, 7, 6, 5][k]!) & 0x7fffff;
  const { floors, of: fl } = splitFloors(hOf, cellOf, count, links);
  if (floors.length > 1) {
    lv.floors = floors.map((f, j) => ({ blob: raster((i) => fl[i] === j), lo: +f.lo.toFixed(1), hi: +f.hi.toFixed(1), nodes: fl.reduce((n, x) => n + (x === j ? 1 : 0), 0) }));
    console.log(`  ${lv.name}: этажи ${floors.map((f) => `${f.lo.toFixed(0)}…${f.hi.toFixed(0)}`).join(', ')}`);
  }
}

/**
 * Этажи подземелий. Ядра этажей — плотные слои гистограммы высот только тех узлов, над или под которыми есть другой узел
 * (пандусы и лестницы друг над другом почти не лежат, поэтому этажи видны чётко даже там, где высоты идут сплошь, как в госпитале ЧН):
 * шаг 1 м, ≥ 5 % таких узлов, слои ближе 2,5 м сливаются. Узлы в ядрах — семена; остальные (пандусы, лестницы) получают этаж
 * обходом в ширину по связям сетки — того этажа, с которым соединены ближе. Затем сливаются соседние этажи, почти не перекрывающиеся
 * в плане (< 5 % ячеек меньшего), и совсем маленькие (< 3 % узлов). Большие открытые уровни (> 30 000 узлов) не делятся.
 */
function splitFloors(h: Float32Array, cell: Int32Array, n: number, links: (i: number, k: number) => number): { floors: { lo: number; hi: number }[]; of: Uint8Array } {
  const none = { floors: [], of: new Uint8Array(0) };
  if (n > 30000) return none;
  const per = new Map<number, number>();
  for (let i = 0; i < n; i++) per.set(cell[i]!, (per.get(cell[i]!) ?? 0) + 1);
  let y0 = Infinity, stacked = 0;
  for (let i = 0; i < n; i++) if (per.get(cell[i]!)! > 1) { stacked++; y0 = Math.min(y0, h[i]!); }
  if (stacked < n * 0.02) return none;
  const hist = new Map<number, number>();
  for (let i = 0; i < n; i++) if (per.get(cell[i]!)! > 1) { const b = Math.floor(h[i]! - y0); hist.set(b, (hist.get(b) ?? 0) + 1); }
  const dense = Math.max(20, stacked * 0.05);
  let floors: { lo: number; hi: number }[] = [];
  for (const [b, c] of [...hist].sort((a, b) => a[0] - b[0])) {
    if (c < dense) continue;
    const lo = y0 + b, last = floors[floors.length - 1];
    if (last && lo - last.hi < 2.5) last.hi = lo + 1; else floors.push({ lo, hi: lo + 1 });
  }
  if (floors.length < 2) return none;
  // семена и обход по связям
  const of = new Uint8Array(n).fill(255), q = new Int32Array(n);
  let head = 0, tail = 0;
  for (let i = 0; i < n; i++) { const f = floors.findIndex((g) => h[i]! >= g.lo - 0.5 && h[i]! < g.hi + 0.5); if (f >= 0) { of[i] = f; q[tail++] = i; } }
  while (head < tail) {
    const i = q[head++]!;
    for (let k = 0; k < 4; k++) { const j = links(i, k); if (j < n && of[j] === 255) { of[j] = of[i]!; q[tail++] = j; } }
  }
  const nearest = (y: number) => { let best = 0, bd = Infinity; floors.forEach((g, j) => { const d = y < g.lo ? g.lo - y : y > g.hi ? y - g.hi : 0; if (d < bd) { bd = d; best = j; } }); return best; };
  for (let i = 0; i < n; i++) if (of[i] === 255) of[i] = nearest(h[i]!);
  // слияние: соседние без перекрытия в плане и совсем маленькие
  for (;;) {
    if (floors.length < 2) return none;
    const cells = floors.map(() => new Set<number>()), cnt = floors.map(() => 0);
    for (let i = 0; i < n; i++) { cells[of[i]!]!.add(cell[i]!); cnt[of[i]!]!++; }
    let bi = -1, bo = Infinity;
    for (let j = 0; j + 1 < floors.length; j++) {
      let o = 0; for (const c of cells[j]!) if (cells[j + 1]!.has(c)) o++;
      const share = o / Math.max(1, Math.min(cells[j]!.size, cells[j + 1]!.size));
      const small = Math.min(cnt[j]!, cnt[j + 1]!) < n * 0.03;
      const score = small ? -1 : share;
      if ((small || share < 0.05) && score < bo) { bo = score; bi = j; }
    }
    if (bi < 0) return { floors, of };
    floors = [...floors.slice(0, bi), { lo: floors[bi]!.lo, hi: floors[bi + 1]!.hi }, ...floors.slice(bi + 2)];
    for (let i = 0; i < n; i++) if (of[i]! > bi) of[i]!--;
  }
}

const outStrings: Record<string, string> = {};
for (const k of Object.keys(strings)) outStrings[k] = strings[k]!; // все строки, кроме диалогов: id из сейва (задания менеджера, метки) заранее не известны
const json: Omit<SocData, 'graphLevels' | 'blobs'> = {
  version: SOC_DATA_VERSION, strings: outStrings, sections, classes, characters, communities, ranks, reputation, levels,
  ...(globalMap ? { globalMap } : {}), tasks, articles, treasures, ...(secrets.length ? { secrets } : {}), stories, infos, infoSources, dialogs,
};
const out = encodePack(json, [graphLevels, ...reliefBlobs], (b) => new Uint8Array(deflateSync(b, { level: 9 })));
const dest = new URL(`../../packages/stalker-soc/data/${game}.gsvpack`, import.meta.url);
writeFileSync(dest, out);
console.log(`relief ${reliefBlobs.length} levels, ${(reliefBlobs.reduce((a, b) => a + b.length, 0) / 1048576).toFixed(1)} MB raw`);
console.log(`infos ${Object.keys(infos).length}, info sources ${Object.keys(infoSources).length}, dialogs ${Object.keys(dialogs).length}`);
console.log(`strings ${Object.keys(outStrings).length}/${Object.keys(strings).length}, sections ${Object.keys(sections).length}, characters ${Object.keys(characters).length}, levels ${levels.length}, vertices ${vertexCount}, tasks ${Object.keys(tasks).length}, articles ${Object.keys(articles).length}, treasures ${Object.keys(treasures).length}, stories ${Object.keys(stories).length}`);
console.log(`→ ${dest.pathname} ${(out.length / 1024).toFixed(0)} KB, files read ${sources.length}, ${(sources.reduce((s, x) => s + x.size, 0) / 1048576).toFixed(1)} MB`);
void statSync;
