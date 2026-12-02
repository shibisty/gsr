// tools/hpl-pack/build.ts
import { existsSync, readFileSync as readFileSync2, statSync, writeFileSync } from "node:fs";
import { join as join2 } from "node:path";
import { deflateSync } from "node:zlib";

// packages/codecs/dist/pack.js
var MAGIC = "GSVPACK1";
function encodePack(json, blobs, deflate) {
  const parts = [new TextEncoder().encode(JSON.stringify(json)), ...blobs].map((raw) => ({ raw: raw.length, z: deflate(raw) }));
  const size = 12 + parts.reduce((s, p2) => s + 8 + p2.z.length, 0);
  const out2 = new Uint8Array(size), dv = new DataView(out2.buffer);
  out2.set(new TextEncoder().encode(MAGIC), 0);
  dv.setUint32(8, parts.length, true);
  let p = 12;
  for (const x of parts) {
    dv.setUint32(p, x.raw, true);
    dv.setUint32(p + 4, x.z.length, true);
    out2.set(x.z, p + 8);
    p += 8 + x.z.length;
  }
  return out2;
}

// packages/hpl/dist/lang.js
var XML_ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
function langText(s) {
  return s.replace(/\[u(\d+)\]/g, (_, n) => String.fromCodePoint(Number(n))).replace(/\[br\]/gi, "\n").replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : XML_ENT[e.toLowerCase()] ?? m);
}
function parseLang(text, only) {
  const out2 = {};
  const keep = only ? new Set(only) : null;
  const catRe = /<CATEGORY\s+Name\s*=\s*"([^"]*)"\s*>([\s\S]*?)<\/CATEGORY>/g;
  for (let m; m = catRe.exec(text); ) {
    const cat = m[1];
    if (keep && !keep.has(cat)) continue;
    const entries = out2[cat] ??= {};
    const entRe = /<Entry\s+Name\s*=\s*"([^"]*)"\s*(?:\/>|>([\s\S]*?)<\/Entry>)/g;
    for (let e; e = entRe.exec(m[2]); ) entries[e[1]] = langText(e[2] ?? "");
  }
  return out2;
}
function mergeLang(...langs) {
  const out2 = {};
  for (const l of langs) for (const [c, e] of Object.entries(l)) Object.assign(out2[c] ??= {}, e);
  return out2;
}

// packages/hpl/dist/data.js
var HPL_DATA_VERSION = "hpl-data-1";

// tools/hpl-pack/items.ts
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
function walk(dir2, acc, test) {
  let list;
  try {
    list = readdirSync(dir2, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of list) {
    const p = join(dir2, e.name);
    if (e.isDirectory()) walk(p, acc, test);
    else if (test(e.name)) acc.push(p);
  }
}
var attr = (tag, name) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];
var varOf = (xml, name) => new RegExp(`<Var\\s+Name="${name}"\\s+Value="([^"]*)"`).exec(xml)?.[1];
var AM_TYPES = ["Puzzle", "Coins", "Note", "Diary", "Lantern", "Health", "Sanity", "LampOil", "Tinderbox", "HandObject"];
var PN_TYPES = ["normal", "notebook", "note", "battery", "flashlight", "food", "map", "glowstick", "flare", "painkillers", "weaponmelee", "throw"];
function amnesiaNotes(root) {
  const ents = [];
  walk(join(root, "entities"), ents, (n) => n.toLowerCase().endsWith(".ent"));
  const img = /* @__PURE__ */ new Map();
  for (const p of ents) {
    const xml = readFileSync(p, "latin1");
    const u = /<UserDefinedVariables\b[^>]*>/.exec(xml)?.[0] ?? "";
    if (attr(u, "EntityType") === "Item" && attr(u, "EntitySubType") === "Note") img.set(relative(root, p).replace(/\\/g, "/").toLowerCase(), varOf(xml, "ImageFile") ?? "");
  }
  const maps = [];
  walk(join(root, "maps"), maps, (n) => n.toLowerCase().endsWith(".map"));
  const out2 = /* @__PURE__ */ new Map();
  for (const m of maps) {
    const xml = readFileSync(m, "latin1");
    const files = /* @__PURE__ */ new Map();
    const fi = /<FileIndex_Entities\b[\s\S]*?<\/FileIndex_Entities>/.exec(xml)?.[0] ?? "";
    for (const f of fi.matchAll(/<File\s+Id="(\d+)"\s+Path="([^"]*)"/g)) files.set(f[1], f[2].toLowerCase());
    const mapKey = m.replace(/\\/g, "/").replace(/^.*\//, "").replace(/\.map$/i, "");
    for (const e of xml.matchAll(/<Entity\b([^>]*?)(\/>|>([\s\S]*?)<\/Entity>)/g)) {
      const path = files.get(attr(e[1], "FileIndex") ?? "");
      if (!path || !img.has(path)) continue;
      const entry = varOf(e[3] ?? "", "NoteText");
      if (!entry) continue;
      let x = out2.get(entry);
      if (!x) out2.set(entry, x = { entry, image: img.get(path), maps: [] });
      if (!x.maps.includes(mapKey)) x.maps.push(mapKey);
    }
  }
  return [...out2.values()];
}
function amnesiaItems(root) {
  const ents = [];
  walk(join(root, "entities"), ents, (n) => n.toLowerCase().endsWith(".ent"));
  const defs = /* @__PURE__ */ new Map();
  for (const p of ents) {
    const xml = readFileSync(p, "latin1");
    const u = /<UserDefinedVariables\b[^>]*>/.exec(xml)?.[0] ?? "";
    if (attr(u, "EntityType") !== "Item") continue;
    const type = AM_TYPES.indexOf(attr(u, "EntitySubType") ?? "");
    if (type < 0 || type === 2 || type === 3) continue;
    const sub = varOf(xml, "SubItemTypeName") ?? "";
    const amount = Number(varOf(xml, "HealAmount") ?? varOf(xml, "OilAmount") ?? varOf(xml, "CoinAmount") ?? 0) || 0;
    const rel = relative(root, p).replace(/\\/g, "/");
    defs.set(rel.toLowerCase(), { ent: rel, type, sub, image: varOf(xml, "ImageFile") ?? "", amount, names: [], maps: [] });
  }
  const maps = [];
  walk(join(root, "maps"), maps, (n) => n.toLowerCase().endsWith(".map"));
  const extra = [];
  for (const m of maps) {
    const xml = readFileSync(m, "latin1");
    const files = /* @__PURE__ */ new Map();
    const fi = /<FileIndex_Entities\b[\s\S]*?<\/FileIndex_Entities>/.exec(xml)?.[0] ?? "";
    for (const f of fi.matchAll(/<File\s+Id="(\d+)"\s+Path="([^"]*)"/g)) files.set(f[1], f[2].toLowerCase());
    const mapKey = m.replace(/\\/g, "/").replace(/^.*\//, "").replace(/\.map$/i, "");
    for (const e of xml.matchAll(/<Entity\b([^>]*?)(\/>|>([\s\S]*?)<\/Entity>)/g)) {
      const head = e[1], body = e[3] ?? "";
      const path = files.get(attr(head, "FileIndex") ?? "");
      const d = path ? defs.get(path) : void 0;
      if (!d) continue;
      const name = attr(head, "Name") ?? "";
      const custom = varOf(body, "CustomSubItemTypeName");
      if (custom && custom !== d.sub) {
        let x = extra.find((q) => q.ent === d.ent && q.sub === custom);
        if (!x) extra.push(x = { ...d, sub: custom, names: [], maps: [] });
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
function penumbraItems(root, lang) {
  const ents = [];
  walk(root, ents, (n) => n.toLowerCase().endsWith(".ent"));
  const defs = /* @__PURE__ */ new Map();
  for (const p of ents) {
    const xml = readFileSync(p, "latin1");
    const main = /<MAIN\b[^>]*>/.exec(xml)?.[0] ?? "", game2 = /<GAME\b[^>]*>/.exec(xml)?.[0] ?? "";
    if ((attr(main, "Type") ?? "").toLowerCase() !== "item") continue;
    const type = Math.max(0, PN_TYPES.indexOf((attr(game2, "ItemType") ?? "normal").toLowerCase()));
    const rel = relative(root, p).replace(/\\/g, "/");
    const nm = (cat, e) => cat && e ? lang[cat]?.[e] : void 0;
    const base = rel.replace(/^.*\//, "").replace(/\.ent$/i, "").toLowerCase();
    defs.set(base, {
      ent: rel,
      type,
      sub: attr(main, "Subtype") ?? "",
      image: attr(game2, "ImageFile") ?? "",
      amount: Number(attr(game2, "Count") ?? 1) || 1,
      names: [],
      maps: [],
      hud: { model: attr(game2, "HudModelFile") ?? "", name: attr(game2, "HudModelName") ?? "" },
      canDrop: (attr(game2, "CanBeDropped") ?? "true").toLowerCase() !== "false",
      hasCount: (attr(game2, "HasCount") ?? "false").toLowerCase() === "true",
      title: nm(attr(game2, "NameCat"), attr(game2, "NameEntry")),
      desc: nm(attr(game2, "DescCat"), attr(game2, "DescEntry"))
    });
  }
  const levels = [];
  walk(join(root, "maps"), levels, (n) => n.toLowerCase().endsWith(".dae"));
  for (const m of levels) {
    const xml = readFileSync(m, "latin1");
    const mapKey = m.replace(/\\/g, "/").replace(/^.*\//, "").replace(/\.dae$/i, "").toLowerCase();
    for (const r of xml.matchAll(/<node\b[^>]*\bname="_ref_([^"]+)"/g)) {
      const parts = r[1].split("_");
      for (let k = parts.length - 1; k > 0; k--) {
        const d = defs.get(parts.slice(0, k).join("_").toLowerCase());
        if (!d) continue;
        const name = parts.slice(k).join("_");
        if (!d.names.includes(name)) d.names.push(name);
        if (!d.maps.includes(mapKey)) d.maps.push(mapKey);
        break;
      }
    }
  }
  return [...defs.values()].filter((d) => d.maps.length || d.title).sort((a, b) => a.type - b.type || (a.title ?? a.sub).localeCompare(b.title ?? b.sub));
}

// tools/hpl-pack/build.ts
var PENUMBRA_CATS = ["Items", "Notes", "PersonalNotes", "SaveNames", "SaveNames_exp", "Notebook"];
var AMNESIA_CATS = ["Inventory", "Journal", "Levels"];
var GAMES = {
  "penumbra-overture": { cats: PENUMBRA_CATS, en: ["redist/config/English.lang"] },
  "penumbra-black-plague": { cats: PENUMBRA_CATS, en: ["redist/config/English.lang"] },
  "penumbra-requiem": { cats: PENUMBRA_CATS, en: ["redist/expansion01/config/English_exp.lang"] },
  "amnesia-tdd": { cats: AMNESIA_CATS, en: ["config/base_english.lang", "config/lang_main/english.lang"], ru: ["config/base_russian.lang", "config/lang_main/russian.lang"] },
  "amnesia-amfp": { cats: AMNESIA_CATS, en: ["config/base_english.lang", "config/lang_main/english.lang"], ru: ["config/base_russian.lang", "config/lang_main/russian.lang"] }
};
var args = process.argv.slice(2).filter((a) => a !== "--");
var [game, dir] = args;
var g = game ? GAMES[game] : void 0;
if (!g || !dir) {
  console.error(`usage: build.ts <${Object.keys(GAMES).join("|")}> <game folder>`);
  process.exit(1);
}
var sources = [];
var load = (files) => mergeLang(...files.map((f) => {
  const p = join2(dir, f);
  sources.push({ file: f, size: statSync(p).size });
  return parseLang(readFileSync2(p, "utf8"), g.cats);
}));
var data = { version: HPL_DATA_VERSION, game, langs: { en: load(g.en), ...g.ru ? { ru: load(g.ru) } : {} }, sources };
if (existsSync(join2(dir, "entities")) || existsSync(join2(dir, "redist", "models"))) {
  const items = game.startsWith("amnesia") ? amnesiaItems(dir) : penumbraItems(join2(dir, "redist"), mergeLang(...g.en.map((f) => parseLang(readFileSync2(join2(dir, f), "utf8"), ["Items", "Notes"]))));
  if (items.length) data.items = items;
  const notes = game.startsWith("amnesia") ? amnesiaNotes(dir) : [];
  if (notes.length) data.notes = notes;
  console.log(`items: ${items.length}, notes: ${notes.length}`);
}
var out = `packages/${game}/data/${game}.gsvpack`;
var pack = encodePack(data, [], (b) => deflateSync(b, { level: 9 }));
writeFileSync(out, pack);
var count = (l) => l ? Object.values(l).reduce((n, c) => n + Object.keys(c).length, 0) : 0;
console.log(`${out}: ${pack.length} bytes, en ${count(data.langs.en)}, ru ${count(data.langs.ru)} entries`);
