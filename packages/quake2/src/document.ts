// Документ сейва Quake II: файл, который открыли (game.ssv, server.ssv или <карта>.sav), и соседние файлы слота.
import { createEditModel, registerMessages, simpleTable, tr, type EditFieldDef, type EntityTable, type InfoRow, type ListBlock, type SaveDocument, type SaveInput, type Scalar, type SnapshotEntity } from '@gsrjs/core';
import { Q2_ITEMS } from './items';
import { CLIENT, cstr, EDICT, GAME, LEVEL, parseQ2Game, parseQ2Level, parseQ2Server, PERS, q2Kind, type Q2Game, type Q2Kind, type Q2Level, type Q2Server } from './save';
import { MESSAGES } from './messages';
import { quakeMapsFor, type QuakeMapExtra, type QuakeMapObject, type QuakeMaps } from '@gsrjs/quake';
import { applyQ2World, q2LevelMap, q2LevelTitle, q2MapOf, q2Objects, type Q2Bytes } from './world';

registerMessages(MESSAGES);

const r2 = (n: number) => +n.toFixed(2);
const fmtTime = (sec: number) => {
  const s = Math.max(0, Math.floor(sec)), m = Math.floor(s / 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const MAX_AMMO = [['max_bullets', 'Bullets'], ['max_shells', 'Shells'], ['max_rockets', 'Rockets'], ['max_grenades', 'Grenades'], ['max_cells', 'Cells'], ['max_slugs', 'Slugs']] as const;
const SKILL = ['easy', 'medium', 'hard', 'hard+'];

export function openQuake2(input: SaveInput, game = 'quake2', plans?: () => Promise<QuakeMaps | null>): SaveDocument {
  const kind = q2Kind(input.name, input.bytes);
  if (!kind) throw new Error(tr('q2.notQ2'));
  const files: { kind: Q2Kind; name: string; bytes: Uint8Array }[] = [{ kind, name: input.name, bytes: input.bytes }];
  // все файлы слота: game.ssv, server.ssv и все <карта>.sav (посещённые карты юнита)
  const levelFiles: { name: string; bytes: Uint8Array }[] = kind === 'level' ? [{ name: input.name, bytes: input.bytes }] : [];
  for (const c of input.companions ?? []) {
    const k = q2Kind(c.name, c.bytes);
    if (k === 'level') { if (!levelFiles.some((f) => f.name.toLowerCase() === c.name.toLowerCase())) levelFiles.push(c); }
    else if (k && !files.some((f) => f.kind === k)) files.push({ kind: k, name: c.name, bytes: c.bytes });
  }
  const get = (k: Q2Kind) => files.find((f) => f.kind === k);
  const sf = get('server'), gf = get('game');
  const server: Q2Server | null = sf ? parseQ2Server(sf.bytes) : null;
  // текущая карта: открытый .sav, иначе та, что в mapcmd у server.ssv
  const curMap = server ? q2MapOf(server.mapcmd) : '';
  const parsedLevels = levelFiles.map((f) => { try { const x: Q2Bytes = { b: f.bytes, dv: new DataView(f.bytes.buffer, f.bytes.byteOffset, f.bytes.byteLength) }; const lv = parseQ2Level(f.bytes); return { ...f, x, lv, map: q2LevelMap(x, lv) }; } catch { return null; } }).filter((v) => !!v);
  const cur = kind === 'level' ? parsedLevels[0] : parsedLevels.find((l) => l.map === curMap) ?? parsedLevels[0];
  const lf = cur ? { kind: 'level' as const, name: cur.name, bytes: cur.bytes } : undefined;
  if (lf && kind !== 'level') files.push(lf);
  const gameData: Q2Game | null = gf ? parseQ2Game(gf.bytes) : null;
  const level: Q2Level | null = cur?.lv ?? null;
  const gdv = gf ? new DataView(gf.bytes.buffer, gf.bytes.byteOffset, gf.bytes.byteLength) : null;
  const ldv = lf ? new DataView(lf.bytes.buffer, lf.bytes.byteOffset, lf.bytes.byteLength) : null;
  const gi = (at: number) => gdv!.getInt32(at, true);
  const li = (at: number) => ldv!.getInt32(at, true), lfl = (at: number) => ldv!.getFloat32(at, true);
  const yes = (b: boolean) => tr(b ? 'q2.yes' : 'q2.no');

  const cl = gameData?.clients[0];
  const pers = cl?.pers ?? 0;
  const levelName = level ? cstr(lf!.bytes, level.at + LEVEL.level_name, 64) : '';
  const mapName = level ? cstr(lf!.bytes, level.at + LEVEL.mapname, 64) : server?.mapcmd ?? '';
  const skillVar = server?.cvars.find((c) => c.name === 'skill');
  const skill = skillVar ? Math.trunc(Number(skillVar.value)) : -1;
  const playerEdict = level?.edicts.find((e) => e.index === 1);
  const health = playerEdict ? li(playerEdict.at + EDICT.health) : cl ? gi(pers + PERS.health) : 0;
  const maxHealth = playerEdict ? li(playerEdict.at + EDICT.max_health) : cl ? gi(pers + PERS.max_health) : 0;
  const weaponIdx = cl ? gi(pers + PERS.weapon) : -1;
  const inv = cl ? Q2_ITEMS.map((it, i) => ({ it, i, n: gi(pers + PERS.inventory + i * 4) })).filter((x) => x.i > 0 && x.n > 0) : [];
  const loc = (en: string) => tr(`q2.item.${en}`) === `q2.item.${en}` ? en : tr(`q2.item.${en}`);

  const lists: ListBlock[] = [];
  if (cl) {
    lists.push({ id: 'inventory', title: tr('q2.inv', { n: inv.length }), columns: [tr('q2.col.item'), tr('q2.col.kind'), tr('q2.col.count')], rows: inv.map(({ it, n }) => [loc(it.name), tr(`q2.kind.${it.kind}`), n]) });
    lists.push({ id: 'maxammo', title: tr('q2.maxammo'), columns: [tr('q2.col.item'), tr('q2.col.count')], rows: MAX_AMMO.map(([k, n]) => [loc(n), gi(pers + PERS[k])]) });
  }
  if (gameData) {
    const h1 = cstr(gf!.bytes, gameData.at + GAME.helpmessage1, 512), h2 = cstr(gf!.bytes, gameData.at + GAME.helpmessage2, 512);
    if (h1 || h2) lists.push({ id: 'help', title: tr('q2.help'), columns: [tr('q2.help.col')], rows: [h1, h2].filter(Boolean).map((t) => [t]) });
  }
  if (server) lists.push({ id: 'cvars', title: tr('q2.cvars', { n: server.cvars.length }), columns: [tr('q2.col.name'), tr('q2.col.value')], rows: server.cvars.map((c) => [c.name, c.value]) });

  const tables: EntityTable[] = [];
  if (level) {
    const live = level.edicts;
    const classes = [...new Set(live.map((e) => e.strings.classname ?? ''))].filter(Boolean).sort();
    tables.push(simpleTable({
      id: 'entities', title: tr('q2.ents', { n: live.length }),
      columns: [
        { key: 'n', title: '#', num: true }, { key: 'cls', title: tr('q2.ents.col.class'), mono: true }, { key: 'name', title: tr('q2.ents.col.name'), mono: true },
        { key: 'health', title: tr('q2.ents.col.health'), num: true }, { key: 'dead', title: tr('q2.ents.col.dead') }, { key: 'pos', title: tr('q2.ents.col.pos'), mono: true },
      ],
      items: live,
      row: (e) => ({
        n: e.index, cls: e.strings.classname ?? '', name: e.strings.targetname ?? '', health: li(e.at + EDICT.health), dead: li(e.at + EDICT.deadflag) ? tr('q2.yes') : '',
        pos: [0, 1, 2].map((i) => r2(lfl(e.at + EDICT.origin + i * 4))).join(' '),
      }),
      detail: (e) => [`edict ${e.index}`, ...Object.entries(e.strings).map(([k, v]) => `${k} = ${v}`), `health ${li(e.at + EDICT.health)} / ${li(e.at + EDICT.max_health)}`, `spawnflags 0x${li(e.at + EDICT.spawnflags).toString(16)}, flags 0x${li(e.at + EDICT.flags).toString(16)}`].join('\n'),
      filters: [{ key: 'cls', title: tr('q2.ents.col.class'), options: classes.map((c) => ({ value: c, label: c, count: live.filter((e) => e.strings.classname === c).length })), value: (e) => e.strings.classname ?? '' }],
    }));
  }

  // Правка: инвентарь и пределы — game.ssv, здоровье, объекты и положение на карте — <карта>.sav (+ pmove в game.ssv),
  // сложность — server.ssv. Собирается открытый файл; изменённые соседние отдаются через outputs() с теми же именами.
  const fields: EditFieldDef[] = [];
  if (gf && cl) {
    const P = tr('q2.edit.player');
    fields.push({ key: 'g:health', group: P, label: tr('q2.health.pers'), kind: 'int', value: gi(pers + PERS.health), min: 1, max: 999 });
    fields.push({ key: 'g:max_health', group: P, label: tr('q2.maxhealth'), kind: 'int', value: gi(pers + PERS.max_health), min: 1, max: 999 });
    Q2_ITEMS.forEach((it, i) => { if (i > 0 && it.name && it.kind !== 'health') fields.push({ key: `inv:${i}`, group: tr(`q2.kind.${it.kind}`), label: loc(it.name), kind: 'int', value: gi(pers + PERS.inventory + i * 4), min: 0, max: 999 }); });
    for (const [k, n] of MAX_AMMO) fields.push({ key: `g:${k}`, group: tr('q2.maxammo'), label: loc(n), kind: 'int', value: gi(pers + PERS[k]), min: 0, max: 999 });
  }
  const objects: QuakeMapObject[] = cur ? q2Objects(cur.x, cur.lv) : [];
  if (lf && playerEdict) {
    const P = tr('q2.edit.player');
    fields.push({ key: 'l:health', group: P, label: tr('q2.health'), kind: 'int', value: li(playerEdict.at + EDICT.health), min: 1, max: 999 });
    fields.push({ key: 'l:max_health', group: P, label: tr('q2.maxhealth'), kind: 'int', value: li(playerEdict.at + EDICT.max_health), min: 1, max: 999 });
    if (gf && cl) ['X', 'Y', 'Z'].forEach((a, i) => fields.push({ key: `pos:${i}`, group: tr('q2.edit.pos'), label: a, kind: 'float', value: r2(lfl(playerEdict.at + EDICT.origin + i * 4)), min: -8192, max: 8192 }));
  }
  if (lf) {
    if (objects.some((o) => o.kind === 'enemy' && o.active)) fields.push({ key: 'rmall:monsters', group: tr('q2.edit.world'), label: tr('q2.map.rmall'), kind: 'bool', value: 0 });
    for (const o of objects) for (const e of o.edits ?? []) fields.push({ key: e.key, group: tr(`q2.edit.kind.${o.kind}`), label: `${o.label} #${o.id.slice(1)} — ${e.label}`, kind: 'bool', value: 0 });
  }
  if (skillVar) fields.push({ key: 's:skill', group: tr('q2.edit.game'), label: tr('q2.skill'), kind: 'int', value: skill, options: [0, 1, 2, 3].map((v) => ({ value: v, label: tr(`q2.skill.${v}`) })) });
  let extraOut: { name: string; bytes: Uint8Array }[] = [];
  const edit = fields.length ? createEditModel({
    fields, original: input.bytes, fileName: input.name,
    outputs: () => extraOut,
    build: async (values, changed) => {
      const out = new Map<Q2Kind, Uint8Array>();
      const buf = (k: Q2Kind) => { let b = out.get(k); if (!b) { b = get(k)!.bytes.slice(); out.set(k, b); } return { b, dv: new DataView(b.buffer) }; };
      const pos = ['pos:0', 'pos:1', 'pos:2'].some((k) => changed.has(k)) && playerEdict
        ? [0, 1, 2].map((i) => Number(values[`pos:${i}`] ?? lfl(playerEdict.at + EDICT.origin + i * 4))) as [number, number, number] : null;
      for (const k of changed) {
        const v = Number(values[k]);
        if (k.startsWith('inv:')) buf('game').dv.setInt32(pers + PERS.inventory + Number(k.slice(4)) * 4, v, true);
        else if (k.startsWith('g:')) buf('game').dv.setInt32(pers + PERS[k.slice(2) as keyof typeof PERS], v, true);
        else if (k.startsWith('l:')) buf('level').dv.setInt32(playerEdict!.at + EDICT[k.slice(2) as 'health' | 'max_health'], v, true);
        else if (k === 's:skill') { const b = buf('server').b, at = skillVar!.at; b.fill(0, at, at + 128); const s = String(v); for (let i = 0; i < s.length; i++) b[at + i] = s.charCodeAt(i); }
      }
      if (lf && level && [...changed].some((k) => /^(rm|pull|rmall|pos):/.test(k))) {
        const lb = buf('level');
        applyQ2World(lb, level, values, changed, pos);
      }
      if (pos && cl) {
        // ps.pmove.origin (short, ×8) и скорость — по ним клиент ходит после загрузки
        const g = buf('game');
        for (let i = 0; i < 3; i++) { g.dv.setInt16(cl.at + CLIENT.ps_origin + i * 2, Math.round(pos[i]! * 8), true); g.dv.setInt16(cl.at + CLIENT.ps_origin + 6 + i * 2, 0, true); }
      }
      extraOut = [...out].filter(([k]) => k !== kind).map(([k, b]) => ({ name: get(k)!.name, bytes: b }));
      return out.get(kind) ?? input.bytes.slice();
    },
  }) : undefined;

  const summary: InfoRow[] = [
    ...(server ? [{ key: 'comment', label: tr('q2.comment'), value: server.comment }] : []),
    ...(levelName || mapName ? [{ key: 'map', label: tr('q2.map'), value: [levelName, mapName && `(${mapName})`].filter(Boolean).join(' ') }] : []),
    ...(skill >= 0 ? [{ key: 'skill', label: tr('q2.skill'), value: tr(`q2.skill.${skill}`) }] : []),
    ...(level ? [
      { key: 'time', label: tr('q2.time'), value: fmtTime(lfl(level.at + LEVEL.time)) },
      { key: 'kills', label: tr('q2.kills'), value: `${li(level.at + LEVEL.killed_monsters)} / ${li(level.at + LEVEL.total_monsters)}` },
      { key: 'secrets', label: tr('q2.secrets'), value: `${li(level.at + LEVEL.found_secrets)} / ${li(level.at + LEVEL.total_secrets)}` },
      { key: 'goals', label: tr('q2.goals'), value: `${li(level.at + LEVEL.found_goals)} / ${li(level.at + LEVEL.total_goals)}` },
    ] : []),
    ...(health || cl ? [{ key: 'health', label: tr('q2.health'), value: `${health} / ${maxHealth}` }] : []),
    ...(cl ? [
      { key: 'weapon', label: tr('q2.weapon'), value: weaponIdx > 0 ? loc(Q2_ITEMS[weaponIdx]?.name ?? String(weaponIdx)) : '—' },
      { key: 'netname', label: tr('q2.netname'), value: cstr(gf!.bytes, pers + PERS.netname, 16) },
    ] : []),
    { key: 'files', label: tr('q2.files'), value: files.map((f) => f.name.replace(/^.*[\\/]/, '')).join(', ') },
  ];
  const notes: string[] = [];
  if (!gf) notes.push(tr('q2.need.game'));
  if (!lf) notes.push(tr('q2.need.level'));
  if (fields.length > 1 && (gf ? 1 : 0) + (lf ? 1 : 0) + (sf ? 1 : 0) > 1) notes.push(tr('q2.edit.note'));
  if (lf && !gf) notes.push(tr('q2.need.move'));
  return {
    game, format: `Quake II ${kind === 'game' ? 'game.ssv' : kind === 'server' ? 'server.ssv' : 'level .sav'}${gameData ? ` (gamex86 ${gameData.date})` : ''}`,
    fileName: input.name, fileSize: input.bytes.length,
    title: [levelName || server?.comment || mapName || input.name, skill >= 0 ? tr(`q2.skill.${skill}`) : ''].filter(Boolean).join(' · '),
    summary, screenshot: null, notes, lists, tables,
    stats: [{ id: 'player', title: tr('q2.values'), bars: true, items: [{ name: tr('q2.health'), value: health, key: 'health' }, ...inv.filter((x) => x.it.kind === 'ammo').map((x) => ({ name: loc(x.it.name), value: x.n, key: x.it.cls }))] }],
    highlights: [
      { label: tr('q2.health'), value: String(health), sub: `/ ${maxHealth}`, accent: 'primary' },
      ...(level ? [{ label: tr('q2.kills'), value: `${li(level.at + LEVEL.killed_monsters)} / ${li(level.at + LEVEL.total_monsters)}` }, { label: tr('q2.secrets'), value: `${li(level.at + LEVEL.found_secrets)} / ${li(level.at + LEVEL.total_secrets)}`, accent: 'secondary' as const }] : []),
      ...(cl ? [{ label: tr('q2.hl.items'), value: String(inv.length) }] : []),
    ],
    metrics: { hours: level ? lfl(level.at + LEVEL.time) / 3600 : 0, values: { health, items: inv.length, edicts: level?.edicts.length ?? 0 } },
    character: { attributes: [], values: [{ key: 'health', label: tr('q2.health'), value: health, min: 0, max: Math.max(100, maxHealth), group: tr('q2.values') }], rankLists: [] },
    diagnostics: [
      ...(gameData ? [{ label: 'game.ssv', value: tr('q2.diag.game', { date: gameData.date, n: gameData.maxclients }), ok: true }] : []),
      ...(level ? [{ label: tr('q2.diag.level'), value: tr('q2.diag.level.v', { n: level.edicts.length }), ok: true }] : []),
      ...(server ? [{ label: 'server.ssv', value: server.mapcmd, ok: true }] : []),
    ],
    edit,
    extra: {
      quake2: { map: mapName, files: files.map((f) => f.kind) },
      ...(level ? {
        quakeMap: {
          game, map: cur!.map, zUp: true, objects,
          others: Object.fromEntries(parsedLevels.filter((l) => l !== cur).map((l) => [l.map, q2Objects(l.x, l.lv)])),
          visited: Object.fromEntries(parsedLevels.map((l) => [l.map, q2LevelTitle(l.x, l.lv) || l.map])),
          plans: async () => quakeMapsFor(plans ? await plans() : null, cur!.map, levelName),
          teleport: gf && cl && playerEdict ? ['pos:0', 'pos:1', 'pos:2'] : undefined,
        } satisfies QuakeMapExtra,
      } : {}),
    },
    async snapshot() {
      const entities: SnapshotEntity[] = [];
      if (server) entities.push({ id: 'server', type: 'server', props: Object.fromEntries([['comment', server.comment], ['mapcmd', server.mapcmd], ...server.cvars.map((c) => [c.name, c.value])]) as Record<string, Scalar> });
      if (cl) entities.push({ id: 'pers', type: 'client_persistant_t', props: { health: gi(pers + PERS.health), max_health: gi(pers + PERS.max_health), weapon: weaponIdx, ...Object.fromEntries(inv.map((x) => [x.it.cls || x.it.name, x.n])) } });
      if (level) for (const e of level.edicts) entities.push({ id: `${e.index}:${e.strings.classname ?? ''}`, type: e.strings.classname ?? 'edict', props: { health: li(e.at + EDICT.health), deadflag: li(e.at + EDICT.deadflag), targetname: e.strings.targetname ?? '' } });
      return { game, entities };
    },
  };
}
