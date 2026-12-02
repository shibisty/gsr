// Документы сейвов id Tech 4: Doom 3 / Quake 4 (.save) и DOOM 3: BFG Edition (gamedata.save, game.details).
import { registerMessages, simpleTable, tr, type EntityTable, type InfoRow, type ListBlock, type SaveDocument, type SaveInput, type SnapshotEntity } from '@gsrjs/core';
import { parseBfgSave, parseIni, type BfgSave } from './bfg';
import { dget, parseD3Description, parseD3Save, type D3Dict } from './save';
import { bfgEntities, d3Entities, type D3Entity } from './entities';
import { D3_WEAPONS, MESSAGES, Q4_WEAPONS } from './messages';

registerMessages(MESSAGES);

const fmtSec = (sec: number) => {
  const s = Math.max(0, Math.floor(sec)), m = Math.floor(s / 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const lat = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; };
const base = (n: string) => n.replace(/^.*[\\/]/, '');

function objectsTable(objects: (string | number)[]): EntityTable {
  const counts = new Map<string, number>();
  for (const o of objects) counts.set(String(o), (counts.get(String(o)) ?? 0) + 1);
  const rows = [...counts].sort((a, b) => b[1] - a[1]);
  return simpleTable({
    id: 'objects', title: tr('d3.objects', { n: objects.length }),
    columns: [{ key: 'cls', title: tr('d3.col.class'), mono: true }, { key: 'n', title: tr('d3.col.count'), num: true }],
    items: rows, row: ([c, n]) => ({ cls: c, n }), detail: ([c, n]) => `${c}: ${n}`,
  });
}
const dictTable = (id: string, title: string, d: [string, string][]): EntityTable => simpleTable({
  id, title, columns: [{ key: 'k', title: tr('d3.col.name'), mono: true }, { key: 'v', title: tr('d3.col.value'), mono: true }],
  items: d, row: ([k, v]) => ({ k, v }), detail: ([k, v]) => `${k} = ${v}`,
});

/** Игрок из persistentPlayerInfo: броня, боеприпасы, оружие (биты), предметы, КПК. */
function playerParts(p: D3Dict | undefined, weapons: readonly string[]): { summary: InfoRow[]; lists: ListBlock[]; armor: number } {
  if (!p || !p.pairs.length) return { summary: [], lists: [], armor: 0 };
  const num = (k: string) => Number(dget(p, k) ?? 0);
  const bits = num('weapon_bits');
  const ammo = p.pairs.filter(([k]) => k.startsWith('ammo_'));
  const itemCount = num('items');
  const items = Array.from({ length: itemCount }, (_, i) => dget(p, `item_${i} name`) ?? dget(p, `item_${i} inv_name`) ?? dget(p, `item_${i} classname`) ?? `#${i}`);
  const pdas = (['pda', 'video', 'email'] as const).flatMap((k) => Array.from({ length: num(`${k}s`) }, (_, i) => [tr(`d3.kind.${k}`), dget(p, `${k}_${i}`) ?? ''] as [string, string]));
  const lists: ListBlock[] = [
    { id: 'weapons', title: tr('d3.weapons'), columns: [tr('d3.col.name'), tr('d3.col.has')], rows: weapons.map((w, i) => [w, bits & (1 << i) ? tr('d3.yes') : '']).filter((r) => r[1]) },
    { id: 'ammo', title: tr('d3.ammo'), columns: [tr('d3.col.name'), tr('d3.col.count')], rows: ammo.map(([k, v]) => [k.slice(5), Number(v)]) },
    { id: 'items', title: tr('d3.items', { n: items.length }), columns: [tr('d3.col.name')], rows: items.map((x) => [x]) },
    { id: 'pdas', title: tr('d3.pdas'), columns: [tr('d3.col.kind'), tr('d3.col.name')], rows: pdas },
  ];
  return { summary: [{ key: 'armor', label: tr('d3.armor'), value: String(num('armor')) }], lists, armor: num('armor') };
}

export type D3Game = 'doom3' | 'quake4';

/** doc.extra.idtech4: игра, карта, набор планов (doom3 — встроенный; у Quake 4 нет) и сущности уровня (лениво). */
export interface Idtech4Extra {
  game: string;
  map: string;
  plans: 'doom3' | null;
  entities(): D3Entity[];
}
function idtech4Extra(game: string, map: string, plans: 'doom3' | null, scan: () => D3Entity[]): Idtech4Extra {
  let cache: D3Entity[] | undefined;
  return { game, map, plans, entities: () => (cache ??= (() => { try { return scan(); } catch { return []; } })()) };
}

export function openDoom3(input: SaveInput, game: D3Game): SaveDocument {
  const s = parseD3Save(input.bytes, game === 'doom3' ? 32 : undefined);
  const isQ4 = /quake ?4/i.test(s.game);
  if (game === 'doom3' && isQ4) throw new Error(tr('d3.wrongGame', { game: s.game }));
  if (game === 'quake4' && /doom/i.test(s.game)) throw new Error(tr('d3.wrongGame', { game: s.game }));
  const descFile = (input.companions ?? []).find((c) => /\.txt$/i.test(c.name));
  const desc = descFile ? parseD3Description(lat(descFile.bytes)) : [];
  const pl = playerParts(s.players[0], game === 'quake4' ? Q4_WEAPONS : D3_WEAPONS);
  const summary: InfoRow[] = [
    { key: 'game', label: tr('d3.game'), value: s.game },
    ...(desc[0] ? [{ key: 'desc', label: tr('d3.desc'), value: desc[0] }] : []),
    { key: 'map', label: tr('d3.map'), value: s.map },
    ...(desc[1] ? [{ key: 'name', label: tr('d3.name'), value: desc[1] }] : []),
    { key: 'version', label: tr('d3.version'), value: String(s.version) },
    { key: 'build', label: tr('d3.build'), value: String(s.build) },
    ...pl.summary,
  ];
  const tables = [objectsTable(s.objects), ...(s.players[0]?.pairs.length ? [dictTable('persistent', tr('d3.persistent', { n: s.players[0].pairs.length }), s.players[0].pairs)] : [])];
  return {
    game, format: `${s.game} .save v${s.version}`, fileName: input.name, fileSize: input.bytes.length,
    title: [desc[1] || s.map, desc[0]].filter(Boolean).join(' · '),
    summary, screenshot: null, notes: [tr('d3.note.blob')], lists: pl.lists, tables, stats: [],
    highlights: [{ label: tr('d3.armor'), value: String(pl.armor), accent: 'primary' }, { label: tr('d3.objects', { n: s.objects.length }), value: String(s.objects.length) }],
    metrics: { hours: 0, values: { armor: pl.armor, objects: s.objects.length } },
    diagnostics: [{ label: tr('d3.build'), value: `${s.build}, ${s.players.length} × idDict`, ok: true }],
    extra: { idtech4: idtech4Extra(s.game, s.map, game === 'doom3' ? 'doom3' : null, () => d3Entities(input.bytes, s.end)) },
    async snapshot() {
      const entities: SnapshotEntity[] = [{ id: 'header', type: 'header', props: { game: s.game, version: s.version, map: s.map, build: s.build, objects: s.objects.length } }];
      if (s.players[0]) entities.push({ id: 'player', type: 'persistentPlayerInfo', props: Object.fromEntries(s.players[0].pairs) });
      return { game, entities };
    },
  };
}

export function openDoom3Bfg(input: SaveInput, game = 'doom3-bfg'): SaveDocument {
  const all = [{ name: input.name, bytes: input.bytes }, ...(input.companions ?? [])];
  const find = (re: RegExp) => all.find((f) => re.test(base(f.name)));
  const saveF = find(/^gamedata\.save$/i), stringsF = find(/^gamedata\.strings$/i), detailsF = find(/^game\.details$/i);
  if (!saveF && !detailsF) throw new Error('DOOM 3 BFG: нужен gamedata.save или game.details');
  const s: BfgSave | null = saveF ? parseBfgSave(saveF.bytes, stringsF?.bytes) : null;
  const d = detailsF ? parseIni(lat(detailsF.bytes)) : {};
  const skill = d.difficulty !== undefined ? Number(d.difficulty) : -1;
  const exp = d.expansion !== undefined ? Number(d.expansion) : -1;
  const summary: InfoRow[] = [
    ...(s ? [{ key: 'game', label: tr('d3.game'), value: s.game }] : []),
    ...(exp >= 0 ? [{ key: 'expansion', label: tr('d3.expansion'), value: tr(`d3.expansion.${exp}`) }] : []),
    { key: 'map', label: tr('d3.map'), value: d.mapName ?? s?.map ?? '—' },
    ...(d.mapLocation ? [{ key: 'location', label: tr('d3.location'), value: d.mapLocation }] : []),
    ...(skill >= 0 ? [{ key: 'skill', label: tr('d3.skill'), value: tr(`d3.skill.${skill}`) }] : []),
    ...(d.playTime ? [{ key: 'playtime', label: tr('d3.playtime'), value: fmtSec(Number(d.playTime) / 1000) }] : []),
    ...(d.saveVersion ? [{ key: 'version', label: tr('d3.version'), value: d.saveVersion }] : []),
    ...(s?.build ? [{ key: 'build', label: tr('d3.build'), value: String(s.build) }] : []),
  ];
  const tables: EntityTable[] = [];
  if (s) {
    if (s.objects.length) tables.push(objectsTable(s.objects));
    tables.push(dictTable('serverinfo', tr('d3.serverinfo', { n: s.serverInfo.pairs.length }), s.serverInfo.pairs));
  }
  const dp = Object.entries(d);
  if (dp.length) tables.push(dictTable('details', tr('d3.details', { n: dp.length }), dp));
  const notes = [tr('d3.note.blob')];
  if (s && s.objects.some((o) => typeof o === 'number')) notes.push(tr('d3.note.strings'));
  if (!s) notes.push(tr('d3.note.save'));
  return {
    game, format: 'DOOM 3: BFG Edition', fileName: input.name, fileSize: input.bytes.length,
    title: [d.mapLocation || d.mapName || s?.map || input.name, skill >= 0 ? tr(`d3.skill.${skill}`) : ''].filter(Boolean).join(' · '),
    summary, screenshot: null, notes, lists: [], tables, stats: [],
    highlights: [
      ...(d.playTime ? [{ label: tr('d3.playtime'), value: fmtSec(Number(d.playTime) / 1000), accent: 'primary' as const }] : []),
      ...(s ? [{ label: tr('d3.objects', { n: s.objects.length }), value: String(s.objects.length) }] : []),
    ],
    metrics: { hours: d.playTime ? Number(d.playTime) / 3600000 : 0, values: { objects: s?.objects.length ?? 0 } },
    diagnostics: s ? [{ label: tr('d3.build'), value: `${s.build}, ${s.state ? `${s.state.length} B` : '—'}`, ok: !!s.state }] : [],
    extra: { idtech4: idtech4Extra(s?.game ?? 'DOOM 3: BFG Edition', d.mapName ?? s?.map ?? '', 'doom3', () => (s?.state && stringsF ? bfgEntities(s.state, stringsF.bytes) : [])) },
    async snapshot() {
      return { game, entities: [{ id: 'details', type: 'game.details', props: d }, ...(s ? [{ id: 'header', type: 'header', props: { map: s.map, build: s.build, objects: s.objects.length } }] : [])] };
    },
  };
}
