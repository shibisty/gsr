// Сейв S.T.A.L.K.E.R. (.sav) → SaveDocument; правка инвентаря игрока и скорости времени (запись без сжатия).
// Контейнер общий для трёх игр; игра различается по версии spawn (118 — Тень Чернобыля).
import {
  createEditModel, decodeDdsDxt1, hex8, hexdump, sha256, simpleTable, tr,
  type EditFieldDef, type ListBlock, type SnapshotEntity, type SaveDocument, type SaveImage, type SaveInput,
} from '@gsrjs/core';
import { clientStrings, itemInfo, objectBase, parseSav, writeSav, type XrayObject } from './sav';
import { socText, xrayData } from './data';
import { buildSocView, type SocView } from './view';
import { readEntityState, type XrayGame } from './entities';
import { socAddable, socEditModel } from './edit';
import { parsePlayerLtx } from './player';

const STAT_TITLES = new Set(['stalkerkills', 'monsterkills', 'artefacts', 'reward', 'foo', 'quests']);
const safe = <T>(fn: () => T): T | null => { try { return fn(); } catch { return null; } };
const NO_PARENT = 0xffff;

export type StalkerGame = 'stalker-soc' | 'stalker-cs' | 'stalker-cop';
/** Версии spawn: 118 — оригинальная «Тень Чернобыля», 124 — оригинальное «Чистое небо», 128 — OpenXRay и «Зов Припяти»,
 * 129 — сборка OpenXRay пользователя для «Зова Припяти». */
export const SOC_SPAWN_VERSION = 118;
export const CS_SPAWN_VERSION = 124;
export const OXR_SPAWN_VERSION = 128;
const COP_LEVELS = /^(zaton|jupiter|jupiter_underground|pripyat|labx8)$/i;
/** Какая игра: по версии spawn, а у OpenXRay (128+) — по уровням, на которые ведут переходы. */
export function xrayGameOf(s: ReturnType<typeof parseSav>): XrayGame {
  if (s.spawnVersion === SOC_SPAWN_VERSION) return 'soc';
  if (s.spawnVersion === CS_SPAWN_VERSION) return 'cs';
  for (const o of s.objects) {
    if (o.section !== 'level_changer') continue;
    let to: string | undefined;
    try { to = readEntityState(o.state, o.version, 'CSE_ALifeLevelChanger').levelTo; } catch { /* следующий */ }
    if (!to) continue;
    if (/^l\d\d/i.test(to)) return 'soc';
    if (COP_LEVELS.test(to)) return 'cop';
    return 'cs';
  }
  return (s.spawnVersion ?? 0) > OXR_SPAWN_VERSION ? 'cop' : 'cs';
}
const GAME_ID: Record<XrayGame, StalkerGame> = { soc: 'stalker-soc', cs: 'stalker-cs', cop: 'stalker-cop' };

/** У сейва X-Ray нет сигнатуры: проверяем расширение и правдоподобный размер распакованных данных. */
export function savSniff(head: Uint8Array, name: string): number {
  if (head.length < 16) return 0;
  const dv = new DataView(head.buffer, head.byteOffset, head.byteLength);
  const ext = /\.(sav|scop)$/i.test(name);
  const versioned = dv.getUint32(0, true) === 0xffffffff;
  const size = dv.getUint32(versioned ? 8 : 0, true);
  if (size < 64 || size > 1.5e9) return 0;
  return ext ? (versioned ? 0.8 : 0.6) : 0.05;
}

/** Разобрать сейв. game — какая игра открывает: версия spawn 118 — только Тень Чернобыля, иная — только Чистое небо / Зов Припяти. */
export async function openSav(input: SaveInput, game: StalkerGame): Promise<SaveDocument> {
  const s = parseSav(input.bytes), h = s.header, a = s.actor;
  const xg = xrayGameOf(s);
  if (GAME_ID[xg] !== game) throw new Error(tr('xr.err.game', { g: tr(`xr.game.${xg}`), v: s.spawnVersion ?? '?' }));
  const data = await xrayData(xg);
  const pl = input.companions?.find((c) => /\.player\.ltx$/i.test(c.name));
  const player = pl ? parsePlayerLtx(new TextDecoder('windows-1251').decode(pl.bytes)) : null;
  const v: SocView | null = buildSocView(s, data, null, xg, player);
  const dds = input.companions?.find((c) => /\.dds$/i.test(c.name));
  let shot: SaveImage | null = null, shotNote: string | undefined;
  if (dds) { try { shot = decodeDdsDxt1(dds.bytes); } catch (e) { shotNote = tr('xr.shot.err', { e: (e as Error).message }); } }
  else shotNote = tr('xr.shot.hint');

  const inv = a ? s.objects.filter((o) => o.parent === a.id && o.id !== a.id) : [];
  const groups = new Map<string, { n: number; rounds: number; det: string[] }>();
  for (const o of inv) {
    const i = itemInfo(o), g = groups.get(o.section) ?? { n: 0, rounds: 0, det: [] };
    g.n++;
    if (i?.rounds) g.rounds += i.rounds;
    if (o.section.startsWith('wpn_') && i) g.det.push(tr('xr.inv.weapon', { c: (i.cond * 100).toFixed(0) }) + (i.mag !== undefined ? tr('xr.inv.mag', { m: i.mag, t: i.ammoType ?? '?' }) : ''));
    groups.set(o.section, g);
  }
  const hist = new Map<string, number>();
  for (const o of s.objects) hist.set(o.section, (hist.get(o.section) ?? 0) + 1);
  const records = a ? clientStrings(a.client) : [];
  const gid = a ? safe(() => objectBase(a).graphId) : null;

  const notes: string[] = [];
  if ((s.spawnVersion ?? 0) > OXR_SPAWN_VERSION) notes.push(tr('xr.note.v129', { s: s.spawnVersion ?? '?' }));
  if (v?.format === 'openxray') notes.push(tr('xr.note.oxr'));
  if (!data) notes.push(tr('xr.note.noData'));
  const actorEmpty = !!a && !s.objects.some((o) => o.parent === a.id && o.id !== a.id);
  if (player) notes.push(tr('xr.note.player', { n: pl!.name, i: player.items.length }));
  else if (actorEmpty && (s.spawnVersion ?? 0) > OXR_SPAWN_VERSION) notes.push(tr('xr.note.noPlayer'))
  const T = (id: string | undefined) => socText(data, id);

  const lists: ListBlock[] = [
    v ? { id: 'inventory', title: tr('xr.inv', { k: v.inventory.length, n: inv.length }), columns: [tr('xr.inv.name'), tr('xr.inv.count'), tr('xr.inv.weight'), tr('xr.inv.cost'), tr('xr.inv.details')],
      rows: v.inventory.map((g) => [g.name, g.count, Math.round(g.weight * 100) / 100, g.cost, [g.rounds ? tr('xr.inv.rounds', { n: g.rounds }) : '', g.condition !== undefined && g.condition < 0.999 ? tr('xr.inv.cond', { c: Math.round(g.condition * 100) }) : ''].filter(Boolean).join('; ')]) }
    : { id: 'inventory', title: tr('xr.inv', { k: groups.size, n: inv.length }), columns: [tr('xr.inv.section'), tr('xr.inv.count'), tr('xr.inv.details')],
      rows: [...groups].map(([k, g]) => [k, g.n, [g.rounds ? tr('xr.inv.rounds', { n: g.rounds }) : '', ...g.det].filter(Boolean).join('; ')]), note: tr('xr.inv.note') },
    { id: 'records', title: tr('xr.records', { n: records.length }), columns: [tr('xr.records.col')], rows: records.map((r) => [r]) },
    { id: 'top', title: tr('xr.top'), columns: [tr('xr.inv.section'), tr('xr.top.count')], rows: [...hist].sort((x, y) => y[1] - x[1]).slice(0, 40) },
  ];

  const objTable = simpleTable<XrayObject>({
    id: 'objects', title: tr('xr.table'),
    columns: [
      { key: 'id', title: tr('xr.col.id'), num: true }, { key: 'section', title: tr('xr.col.section') }, { key: 'name', title: tr('xr.col.name') },
      { key: 'parent', title: tr('xr.col.parent'), num: true }, { key: 'pos', title: tr('xr.col.pos'), mono: true }, { key: 'state', title: tr('xr.col.state'), num: true },
    ],
    items: s.objects,
    search: ['id', 'section', 'name'],
    row: (o) => ({ id: o.id, section: o.section, name: o.name, parent: o.parent === NO_PARENT ? '—' : o.parent, pos: o.pos.map((v) => v.toFixed(1)).join(', '), state: o.state.length }),
    detail: (o) => `${o.section} «${o.name}» id=${o.id} parent=${o.parent === NO_PARENT ? '—' : o.parent} flags=${hex8(o.flags)} spawn_id=${o.spawnId}\n\n[state ${o.state.length} B]\n${hexdump(o.state, 512)}\n\n[client ${o.client.length} B]\n${hexdump(o.client, 256)}\n\n[update ${o.update.length} B]\n${hexdump(o.update, 256)}`,
    filters: a ? [{ key: 'owner', title: tr('xr.filter.owner'), kind: 'select', options: [{ value: 'mine', label: tr('xr.filter.mine'), count: inv.length + 1 }, { value: 'world', label: tr('xr.filter.world') }], value: (o) => (o.parent === a.id || o.id === a.id ? 'mine' : 'world') }] : [],
  });

  // ---------- правка ----------
  const grpInv = tr('xr.edit.inv'), hint = tr('xr.edit.hint');
  const fields: EditFieldDef[] = [];
  const patches = new Map<string, { at: number; kind: 'f32' | 'u16' }>();
  const c5 = s.chunks.find((c) => c.id === 5);
  if (c5 && h.timeFactor !== undefined) {
    fields.push({ key: 'timeFactor', group: tr('xr.edit.timeFactor'), label: tr('xr.edit.timeFactor'), kind: 'float', value: h.timeFactor, min: 0, max: 1000, hint });
    patches.set('timeFactor', { at: c5.off + 8, kind: 'f32' });
  }
  for (const o of inv) {
    const i = itemInfo(o);
    if (!i) continue;
    const base = o.stateOff;
    if (v) {
      // SoC с данными: состояние и магазин — только у оружия и брони, с названием; количество — отдельными полями
      const sec = data?.sections[o.section];
      if (sec?.kind !== 'weapon' && sec?.kind !== 'outfit') continue;
      const nm = `${socText(data, sec.name) || o.section} #${o.id}`;
      fields.push({ key: `cond:${o.id}`, group: tr('xr.edit.condGroup'), label: nm, kind: 'float', value: Math.round(i.cond * 100) / 100, min: 0, max: 1, slider: true, step: 0.01 });
      patches.set(`cond:${o.id}`, { at: base + i.condAt, kind: 'f32' });
      if (i.magAt !== undefined && !/^(W_KNIFE|WP_KNIFE|W_BINOC|WP_BINOC)$/.test(sec.cls)) { fields.push({ key: `mag:${o.id}`, group: tr('xr.edit.condGroup'), label: `${nm} — ${tr('xr.edit.magShort')}`, kind: 'uint', value: i.mag!, max: 200 }); patches.set(`mag:${o.id}`, { at: base + i.magAt, kind: 'u16' }); }
      continue;
    }
    fields.push({ key: `cond:${o.id}`, group: grpInv, label: tr('xr.edit.cond', { s: o.section, id: o.id }), kind: 'float', value: i.cond, min: 0, max: 1, hint });
    patches.set(`cond:${o.id}`, { at: base + i.condAt, kind: 'f32' });
    if (i.roundsAt !== undefined) { fields.push({ key: `rounds:${o.id}`, group: grpInv, label: tr('xr.edit.rounds', { s: o.section, id: o.id }), kind: 'uint', value: i.rounds!, max: 65535 }); patches.set(`rounds:${o.id}`, { at: base + i.roundsAt, kind: 'u16' }); }
    if (i.magAt !== undefined) { fields.push({ key: `mag:${o.id}`, group: grpInv, label: tr('xr.edit.mag', { s: o.section, id: o.id }), kind: 'uint', value: i.mag!, max: 65535 }); patches.set(`mag:${o.id}`, { at: base + i.magAt, kind: 'u16' }); }
  }

  // ---------- сводка «Тени Чернобыля» ----------
  const act = v?.actor ?? null;
  const tasksDone = v?.tasks.filter((x) => x.state === 2).length ?? 0, tasksActive = v?.tasks.filter((x) => x.state === 1).length ?? 0, tasksFailed = v?.tasks.filter((x) => x.state === 0).length ?? 0;
  const statKills = (sec: string) => (v?.stats ?? []).filter((x) => x.section === sec).reduce((a2, x) => a2 + x.count, 0);
  const stats: SaveDocument['stats'] = [];
  if (v) {
    if (v.stats.length) {
      const by = new Map<string, { name: string; value: number; key: string }[]>();
      // ключи статистики: строка игры, секция (монстр «dog_weak»), «группировка_ранг» (ЧН: «bandit_novice»)
      const statName = (k: string) => {
        const s1 = T(k); if (s1 !== k) return s1;
        const sec = data?.sections[k]?.name; if (sec) return `${T(sec)} (${k})`;
        const mon = k.match(/^(?:m_)?(bloodsucker|boar|burer|cat|chimera|controller|dog|flesh|fracture|gigant|pseudo_gigant|poltergeist|pseudodog|psy_dog|rat|snork|tushkano|zombie)(?:_([a-z]+))?/);
        if (mon) { const sp = tr(`xr.mon.${mon[1]}`), lv = mon[2] && /^(weak|normal|strong)$/.test(mon[2]) ? tr(`xr.mon.${mon[2]}`) : ''; return lv ? `${sp}, ${lv}` : sp; }
        const m = k.match(/^(.+)_(novice|experienced|veteran|master)$/);
        if (m) { const c = ({ neutral: 'stalker', military: 'army' } as Record<string, string>)[m[1]!] ?? m[1]!; return `${T(c)} · ${T(`st_rank_${m[2]}`) !== `st_rank_${m[2]}` ? T(`st_rank_${m[2]}`) : T(m[2])}`; }
        return k;
      };
      for (const x of v.stats) { const l = by.get(x.section) ?? []; l.push({ name: statName(x.key), value: x.count, key: x.key }); by.set(x.section, l); }
      for (const [sec, items] of by) stats.push({ id: `stat:${sec}`, title: STAT_TITLES.has(sec) ? tr(`xr.stat.${sec}`) : T(sec), items, bars: true });
    }
    if (v.people.length) stats.push({ id: 'people', title: tr('xr.people'), items: v.people.map((p) => ({ name: p.label, value: p.alive, hint: tr('xr.people.dead', { n: p.dead }) })), bars: true });
    if (v.killedByActor.stalkers.length) stats.push({ id: 'killsWorld', title: tr('xr.killsWorld'), items: v.killedByActor.stalkers.map((k) => ({ name: k.label, value: k.count })), bars: true });
  }

  let socTasks: import('./edit').SocTaskEdit | undefined, socTreasures: import('./edit').SocTreasureEdit | undefined;
  const doc: SaveDocument = {
    game,
    format: `SAV spawn ${s.spawnVersion ?? '?'}, ${s.layout === 'versioned' ? 'LZO+v' : 'LZO'}`,
    fileName: input.name,
    fileSize: input.bytes.length,
    title: act ? [act.name, act.level?.title, `${h.date ?? '?'} ${h.time ?? ''}`.trim()].filter(Boolean).join(' · ') : `${h.date ?? '?'} ${h.time ?? ''}`.trim() + (h.spawnName ? ` — ${h.spawnName}` : ''),
    summary: [
      ...(act ? [
        { key: 'name', label: tr('xr.name'), value: act.name },
        { key: 'level', label: tr('xr.level'), value: act.level?.title ?? '?' },
        { key: 'community', label: tr('xr.community'), value: act.communityName },
        { key: 'rank', label: tr('xr.rank'), value: `${act.rankName} (${act.rank})` },
        { key: 'reputation', label: tr('xr.reputation'), value: `${act.reputationName} (${act.reputation})` },
        { key: 'money', label: tr('xr.money'), value: String(act.money) },
      ] : []),
      { key: 'gameDate', label: tr('xr.gameDate'), value: `${h.date ?? '?'} ${h.time ?? ''} (×${h.timeFactor ?? '?'})` },
      { key: 'objects', label: tr('xr.objects'), value: String(s.objects.length) },
      { key: 'format', label: tr('xr.format'), value: tr('xr.format.v', { s: s.spawnVersion ?? '?', sc: s.scriptVersion ?? '?', a: h.aLifeVersion ?? '?', spawn: h.spawnName ? tr('xr.spawn', { n: h.spawnName }) : '' }) },
      { key: 'player', label: tr('xr.player'), value: a ? tr('xr.player.v', { id: a.id, pos: a.pos.map((v) => v.toFixed(1)).join(', '), gid: gid !== null ? tr('xr.player.gid', { g: gid }) : '' }) : tr('xr.player.no') },
      { key: 'items', label: tr('xr.items'), value: String(inv.length) },
      { key: 'sizes', label: tr('xr.sizes'), value: tr('xr.sizes.v', { a: (s.diag.fileSize / 1024).toFixed(0), b: (s.diag.bodySize / 1024).toFixed(0) }) },
    ],
    screenshot: shot,
    screenshotNote: shotNote,
    notes,
    stats,
    lists,
    ...(act ? {
      highlights: [
        { label: tr('xr.money'), value: act.money.toLocaleString('ru-RU'), sub: tr('xr.hl.money'), accent: 'primary' as const },
        { label: tr('xr.rank'), value: act.rankName, sub: tr('xr.hl.rank', { n: act.rank }) },
        { label: tr('xr.reputation'), value: act.reputationName, sub: tr('xr.hl.rank', { n: act.reputation }) },
        { label: tr('xr.tasks'), value: String(tasksDone), sub: tr('xr.hl.tasks', { a: tasksActive, f: tasksFailed }), accent: 'secondary' as const },
        { label: tr('xr.kills'), value: String(statKills('stalkerkills') + statKills('monsterkills')), sub: tr('xr.hl.kills', { s: statKills('stalkerkills'), m: statKills('monsterkills') }) },
        { label: tr('xr.weight'), value: `${(Math.round((v?.weight ?? 0) * 10) / 10).toLocaleString('ru-RU')}`, sub: tr('xr.hl.items', { n: inv.length }) },
      ],
      metrics: { hours: (h.gameTimeMs ?? 0) / 3600000, values: { money: act.money, rank: act.rank, reputation: act.reputation, tasksDone, kills: statKills('stalkerkills') + statKills('monsterkills') } },
    } : {}),
    ...(v ? (() => {
      const addable = socAddable(data), idx = new Map(addable.map((x) => [x.section, x.id]));
      // inventory — в нумерации списка добавляемых предметов (для проверки правки после сборки)
      const inventory = v.inventory.filter((g) => idx.has(g.section)).map((g) => ({ id: idx.get(g.section)!, count: g.count, equipped: false }));
      return { extra: { soc: v, socAddable: addable, get socTasks() { return socTasks; }, get socTreasures() { return socTreasures; } }, inventory };
    })() : {}),
    tables: [objTable],
    diagnostics: [
      { label: tr('xr.diag.container'), value: tr('xr.diag.container.v', { l: s.diag.layout }), ok: true },
      { label: tr('xr.diag.chunks'), value: s.chunks.map((c) => `${c.id}: ${c.size} B`).join(', '), ok: s.diag.chunksTile },
      ...(v ? [{ label: tr('xr.diag.state'), value: tr('xr.diag.state.v', { ok: v.parse.ok, n: v.parse.total }) + (v.parse.errors.size ? ` (${[...v.parse.errors].map(([k, n]) => `${k}: ${n}`).join(', ')})` : ''), ok: v.parse.ok === v.parse.total },
        { label: tr('xr.diag.registry'), value: v.registry ? tr('xr.diag.registry.v', { a: v.registry.end, b: v.registry.size, f: v.registry.format }) : '—', ok: !!v.registry && v.registry.end === v.registry.size }] : []),
      { label: tr('xr.diag.objects'), value: s.diag.objErr ? tr('xr.diag.objects.err', { e: s.diag.objErr }) : tr('xr.diag.objects.v', { n: s.diag.objectCount ?? 0, ok: tr(s.diag.objectsEnd ? 'xr.diag.objects.ok' : 'xr.diag.objects.bad') }), ok: !s.diag.objErr && !!s.diag.objectsEnd },
    ],
    edit: v ? (() => { const def = socEditModel(s, v, data, input.name.replace(/(\.\w+)$/, '_edited$1'), { fields, patches, original: input.bytes }); socTasks = def?.tasks; socTreasures = def?.treasures; return def ? createEditModel({ ...def, original: input.bytes }) : undefined; })()
    : fields.length ? createEditModel({
      fields,
      original: input.bytes,
      fileName: input.name.replace(/(\.\w+)$/, '_edited$1'),
      async build(values, changed) {
        const body = s.body.slice(), dv = new DataView(body.buffer);
        for (const k of changed) {
          const p = patches.get(k)!;
          if (p.kind === 'f32') dv.setFloat32(p.at, Number(values[k]), true); else dv.setUint16(p.at, Number(values[k]), true);
        }
        return writeSav(s, body);
      },
    }) : undefined,
    async snapshot() {
      const entities: SnapshotEntity[] = [{ id: 'header', type: 'header', props: { gameTimeMs: h.gameTimeMs ?? null, timeFactor: h.timeFactor ?? null, spawnName: h.spawnName ?? null, objects: s.objects.length } }];
      for (const o of s.objects) {
        entities.push({ id: `obj:${o.id}`, type: o.section, props: { name: o.name, parent: o.parent, pos: o.pos.map((v) => v.toFixed(2)).join(',') }, payload: await sha256(o.state), payloadSize: o.state.length });
      }
      return { game, entities };
    },
  };
  return doc;
}
