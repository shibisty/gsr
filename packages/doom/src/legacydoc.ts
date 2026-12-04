// Документ сейва Doom Legacy 1.2x–1.3x: игрок, боеприпасы и оружие, объекты уровня с местом из WAD карты, карта, правка.
import { createEditModel, getLocale, simpleTable, tr, type EditFieldDef, type InfoRow, type ListBlock, type SaveDocument, type SaveInput, type SnapshotEntity } from '@gsrjs/core';
import { DOOMEDNUM, MF, MOBJ_INFO } from './info';
import { LEGACY, legacyField, legacyLineWithSpecial, parseLegacySave, setLegacyField, writeLegacySave, type LegacyMobj, type LegacySave, type LegacyThinker } from './legacy';
import { doomMapData, type DoomMapData, type DoomMapsPack } from './maps';
import { DOOM1_MAPS, DOOM2_MAPS, MOBJ_TYPES, PLUTONIA_MAPS, TNT_MAPS } from './tables';
import { doomKind, doomLineObjects, doomMapCandidates, doomTypeName, KEY_DOORS, kitTitle, ML_MAPPED, thingSpawns, type DoomMapExtra, type DoomMapObject } from './world';
import type { DoomGame } from './document';

type T = { ru: string; en: string };
const loc = (t: T | undefined, d = '') => (t ? (getLocale() === 'en' ? t.en : t.ru) : d);
const WEAPONS: T[] = [
  { ru: 'Кулак', en: 'Fist' }, { ru: 'Пистолет', en: 'Pistol' }, { ru: 'Дробовик', en: 'Shotgun' }, { ru: 'Пулемёт', en: 'Chaingun' },
  { ru: 'Ракетница', en: 'Rocket Launcher' }, { ru: 'Плазмаган', en: 'Plasma Rifle' }, { ru: 'BFG 9000', en: 'BFG 9000' },
  { ru: 'Бензопила', en: 'Chainsaw' }, { ru: 'Двустволка', en: 'Super Shotgun' },
];
const AMMO: T[] = [{ ru: 'Пули', en: 'Bullets' }, { ru: 'Патроны', en: 'Shells' }, { ru: 'Энергия', en: 'Cells' }, { ru: 'Ракеты', en: 'Rockets' }];
const fmtTime = (tics: number) => { const s = Math.floor(tics / 35), m = Math.floor(s / 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const ANG = 2 ** 32;

/** Карта сейва Legacy: по имени (E?M? или MAP??) из кандидатов — та, где все ссылки сейва есть и вещи подходят по сложности. */
export function legacyMap(p: DoomMapsPack | null, s: LegacySave, game: DoomGame): DoomMapData | null {
  if (!p) return null;
  const names = game === 'doom' ? [`E${s.episode}M${s.map}`] : [`MAP${String(s.map).padStart(2, '0')}`];
  let best: { m: DoomMapData; score: number } | null = null;
  for (const n of names) for (const k of doomMapCandidates(p, n)) {
    const m = doomMapData(p, k)!;
    const nt = m.things.length / 5, nl = m.lines.length / 7, ns = m.sectors.length / 5;
    if (s.lines.some((l) => l.i >= nl) || s.sectors.some((x) => x.i >= ns)) continue;
    let score = 0, bad = false;
    for (const t of s.thinkers) {
      if (t.kind !== 'mobj' || t.spawn === null) continue;
      if (t.spawn >= nt) { bad = true; break; }
      const opts = m.things[t.spawn * 5 + 4]!, dn = m.things[t.spawn * 5 + 3]!;
      if (thingSpawns(opts, s.skill) && (DOOMEDNUM.has(dn) || dn <= 4)) score++;
    }
    if (bad) continue;
    if (!best || score > best.score) best = { m, score };
  }
  return best?.m ?? null;
}

interface LObj { t: LegacyMobj; i: number; type: number; x: number; y: number; angle: number; health: number; flags: number }

export function openLegacyDoom(input: SaveInput, game: DoomGame, maps: DoomMapsPack | null): SaveDocument {
  const s = parseLegacySave(input.bytes);
  const found: DoomGame | null = s.episode > 1 ? 'doom' : s.map > 9 ? 'doom2' : null;
  if (found && found !== game) throw new Error(tr('dm.wrongGame', { game: found === 'doom' ? 'The Ultimate Doom' : 'Doom II' }));
  const mapData = legacyMap(maps, s, game);
  const ver = s.version.replace(/^version /, '');
  const pl = s.players[0];
  const mobjs = s.thinkers.map((t, i) => [t, i] as const).filter((x): x is readonly [LegacyMobj, number] => x[0].kind === 'mobj');
  const things = mapData?.things;
  const objOf = ([t, i]: readonly [LegacyMobj, number]): LObj | null => {
    const sp = t.spawn !== null && things && t.spawn * 5 < things.length ? t.spawn * 5 : -1;
    let type = legacyField(t, LEGACY.TYPE);
    if (type === undefined && sp >= 0) type = DOOMEDNUM.get(things![sp + 3]!) ?? (things![sp + 3]! <= 4 ? 0 : undefined);
    if (type === undefined) return null;
    const pos = t.fields.has(LEGACY.POS) ? [legacyField(t, LEGACY.POS, 0)! / 65536, legacyField(t, LEGACY.POS, 1)! / 65536, ((legacyField(t, LEGACY.POS, 2)! >>> 0) / ANG) * 360] : sp >= 0 ? [things![sp]!, things![sp + 1]!, things![sp + 2]!] : null;
    if (!pos) return null;
    const health = legacyField(t, LEGACY.HEALTH) ?? MOBJ_INFO[type]?.[1] ?? 0, flags = legacyField(t, LEGACY.FLAGS) ?? MOBJ_INFO[type]?.[2] ?? 0;
    return { t, i, type, x: pos[0]!, y: pos[1]!, angle: pos[2]!, health, flags };
  };
  const objs = mobjs.map(objOf).filter((o): o is LObj => !!o);
  const player = objs.find((o) => o.t.fields.has(LEGACY.PLAYER));
  const health = player?.health ?? 0;
  const mapId = game === 'doom' ? `E${s.episode}M${s.map}` : `MAP${String(s.map).padStart(2, '0')}`;
  const names = mapData?.kit === 'tnt' ? TNT_MAPS : mapData?.kit === 'plutonia' ? PLUTONIA_MAPS : DOOM2_MAPS;
  const mapName = game === 'doom' ? DOOM1_MAPS[mapId] : mapData && mapData.kit !== 'doom2' && mapData.kit !== 'tnt' && mapData.kit !== 'plutonia' ? '' : names[s.map - 1];
  const title = mapId + (mapName ? `: ${mapName}` : '');
  const weapons = pl?.weapons ?? 0;
  const enemies = objs.filter((o) => doomKind(o.type) === 'enemy');
  const alive = enemies.filter((o) => o.health > 0 && !(o.flags & MF.CORPSE));

  // ---- объекты для карты и правки
  const seen = new Set(s.lines.filter((l) => (l.flags ?? 0) & ML_MAPPED).map((l) => l.i));
  const objects: DoomMapObject[] = [];
  for (const o of objs) {
    const kind = o.t.fields.has(LEGACY.PLAYER) ? 'player' : doomKind(o.type, o.flags);
    if (!kind) continue;
    const d: DoomMapObject = { id: `m${o.i}`, kind, type: o.type, label: doomTypeName(o.type), x: o.x, y: o.y, angle: o.angle, active: true, edits: [] };
    if (kind === 'enemy') { d.health = o.health; d.active = o.health > 0 && !(o.flags & MF.CORPSE); if (d.active) d.edits!.push({ key: `rm:${o.i}`, label: tr('dm.map.remove') }); }
    if (kind === 'item' || kind === 'supply' || kind === 'key') {
      // у предмета с отдельной высотой (бит Z) порядок полей при добавлении POS не проверен — подбор только убиранием
      if (!o.t.fields.has(LEGACY.Z)) d.edits!.push({ key: `pull:${o.i}`, label: tr('dm.map.pull') });
      d.edits!.push({ key: `rm:${o.i}`, label: tr('dm.map.remove') });
      d.stand = [Math.round(o.x), Math.round(o.y)];
    }
    if (MOBJ_TYPES[o.type] === 'TELEPORTMAN') d.stand = [Math.round(o.x), Math.round(o.y)];
    if (!d.edits!.length) delete d.edits;
    objects.push(d);
  }
  const lineSpecial = (i: number) => s.lines.find((l) => l.i === i)?.special ?? mapData!.lines[i * 7 + 3]!;
  if (mapData) objects.push(...doomLineObjects(mapData, lineSpecial));

  // ---- списки и таблицы
  const lists: ListBlock[] = [];
  if (pl) {
    lists.push({ id: 'weapons', title: tr('dm.weapons'), columns: [tr('dm.col.item'), tr('dm.col.has')], rows: WEAPONS.map((w, i) => [loc(w), tr(weapons & (1 << i) ? 'dm.yes' : 'dm.no')]).filter((_, i) => game === 'doom2' || i < 8) });
    lists.push({ id: 'ammo', title: tr('dm.ammo'), columns: [tr('dm.col.item'), tr('dm.col.count'), tr('dm.ammo.col.max')], rows: AMMO.map((a, i) => [loc(a), pl.ammo[i]!, pl.maxammo[i]!]) });
  }
  const monsterTypes = [...new Set(enemies.map((o) => o.type))].sort((a, b) => a - b);
  lists.push({
    id: 'monsters', title: tr('dm.monsters', { alive: alive.length, n: enemies.length }),
    columns: [tr('dm.monsters.col.name'), tr('dm.monsters.col.alive'), tr('dm.monsters.col.dead')],
    rows: monsterTypes.map((t) => [doomTypeName(t), alive.filter((o) => o.type === t).length, enemies.filter((o) => o.type === t && !alive.includes(o)).length]),
  });
  lists.push({ id: 'netvars', title: tr('dm.legacy.netvars', { n: s.netvars.length }), columns: ['id', tr('dm.col.item')], rows: s.netvars.map((v) => [`0x${v.id.toString(16)}`, v.value]) });
  const kindLabel = (o: LObj) => tr(`dm.kind.${o.t.fields.has(LEGACY.PLAYER) ? 'player' : doomKind(o.type) === 'enemy' ? 'monster' : doomKind(o.type) ? 'item' : 'other'}`);
  const tables = [simpleTable({
    id: 'things', title: tr('dm.things', { n: objs.length }),
    columns: [
      { key: 'n', title: '#', num: true }, { key: 'type', title: tr('dm.things.col.type') }, { key: 'kind', title: tr('dm.filter.kind') },
      { key: 'health', title: tr('dm.things.col.health'), num: true }, { key: 'pos', title: tr('dm.things.col.pos'), mono: true },
      { key: 'angle', title: tr('dm.things.col.angle'), num: true }, { key: 'spawn', title: tr('dm.things.col.spawn'), num: true },
    ],
    items: objs,
    row: (o) => ({ n: o.i, type: doomTypeName(o.type), kind: kindLabel(o), health: o.health, pos: `${Math.round(o.x)} ${Math.round(o.y)}`, angle: Math.round(o.angle), spawn: o.t.spawn ?? '' }),
    detail: (o) => [`MT_${MOBJ_TYPES[o.type] ?? o.type}`, `diff 0x${o.t.diff.toString(16)}`, `flags 0x${(o.flags >>> 0).toString(16)}`, o.t.spawn !== null ? `spawnpoint ${o.t.spawn}` : ''].filter(Boolean).join('\n'),
  })];

  // ---- правка
  const fields: EditFieldDef[] = [];
  if (pl) {
    const G = tr('dm.edit.player');
    if (player) fields.push({ key: 'health', group: G, label: tr('dm.health'), kind: 'int', value: health, min: 1, max: 999 });
    fields.push({ key: 'armor', group: G, label: tr('dm.armor'), kind: 'int', value: pl.armor, min: 0, max: 999 });
    fields.push({ key: 'armortype', group: G, label: tr('dm.armortype'), kind: 'int', value: pl.armortype, options: [0, 1, 2].map((v) => ({ value: v, label: tr(`dm.armortype.${v}`) })) });
    fields.push({ key: 'backpack', group: G, label: tr('dm.backpack'), kind: 'bool', value: weapons & 0x200 ? 1 : 0 });
    WEAPONS.forEach((w, i) => { if (game === 'doom2' || i < 8) fields.push({ key: `weapon:${i}`, group: tr('dm.weapons'), label: loc(w), kind: 'bool', value: weapons & (1 << i) ? 1 : 0 }); });
    AMMO.forEach((a, i) => fields.push({ key: `ammo:${i}`, group: tr('dm.ammo'), label: loc(a), kind: 'int', value: pl.ammo[i]!, min: 0, max: 9999 }));
    AMMO.forEach((a, i) => fields.push({ key: `maxammo:${i}`, group: tr('dm.ammo'), label: `${loc(a)}: ${tr('dm.ammo.col.max')}`, kind: 'int', value: pl.maxammo[i]!, min: 0, max: 9999 }));
  }
  if (player) ['X', 'Y'].forEach((a, i) => fields.push({ key: `pos:${i}`, group: tr('dm.edit.pos'), label: a, kind: 'int', value: Math.round(i ? player.y : player.x), min: -32768, max: 32767 }));
  if (objects.some((o) => o.kind === 'enemy' && o.active)) fields.push({ key: 'rmall:monsters', group: tr('dm.edit.world'), label: tr('dm.map.rmall'), kind: 'bool', value: 0 });
  for (const o of objects) for (const e of o.edits ?? []) fields.push({ key: e.key, group: tr(`dm.edit.kind.${o.kind}`), label: `${o.label} #${o.id.slice(1)} — ${e.label}`, kind: 'bool', value: 0 });
  fields.push({ key: 'skill', group: tr('dm.edit.game'), label: tr('dm.skill'), kind: 'int', value: s.skill, options: [0, 1, 2, 3, 4].map((v) => ({ value: v, label: tr(`dm.skill.${v}`) })) });

  const edit = createEditModel({
    fields, original: input.bytes, fileName: input.name.replace(/(\.\w+)?$/, (m) => `_edited${m || '.dsg'}`),
    build: async (values, changed) => {
      const head = input.bytes.slice(), dv = new DataView(head.buffer);
      const on = (k: string) => changed.has(k) && Number(values[k]) === 1;
      let w = weapons;
      // копии объектов: правки не трогают разобранный сейв
      const thinkers: LegacyThinker[] = s.thinkers.map((t) => (t.kind === 'mobj' ? { ...t, fields: new Map(t.fields) } : t));
      const tm = (i: number) => thinkers[i] as LegacyMobj;
      for (const k of changed) {
        const v = Number(values[k]);
        const [name, idx] = k.split(':') as [string, string | undefined];
        const i = Number(idx ?? 0);
        if (!pl) break;
        if (name === 'armor') dv.setUint16(pl.at + 10, v, true);
        else if (name === 'armortype') dv.setUint16(pl.at + 12, v, true);
        else if (name === 'ammo') dv.setUint16(pl.ammoAt + i * 4, v, true);
        else if (name === 'maxammo') dv.setUint16(pl.ammoAt + i * 4 + 2, v, true);
        else if (name === 'weapon') w = v ? w | (1 << i) : w & ~(1 << i);
        else if (name === 'backpack') w = v ? w | 0x200 : w & ~0x200;
      }
      if (pl && w !== weapons) dv.setUint16(pl.weaponsAt, w, true);
      if (changed.has('skill')) head[s.miscAt] = Number(values.skill);
      if (player && changed.has('health')) setLegacyField(tm(player.i), LEGACY.HEALTH, [Number(values.health)]);
      // перенос игрока
      let px = player?.x ?? 0, py = player?.y ?? 0;
      if (player && ['pos:0', 'pos:1'].some((k) => changed.has(k))) {
        px = Number(values['pos:0']); py = Number(values['pos:1']);
        setLegacyField(tm(player.i), LEGACY.POS, [px * 65536, py * 65536, legacyField(tm(player.i), LEGACY.POS, 2) ?? Math.round((player.angle / 360) * ANG) | 0]);
      }
      const remove = new Set<number>();
      if (on('rmall:monsters')) objects.forEach((o) => { if (o.kind === 'enemy' && o.active) remove.add(Number(o.id.slice(1))); });
      let lines = s.lines;
      for (const k of changed) {
        if (!on(k)) continue;
        const [op, n] = k.split(':') as [string, string];
        const i = Number(n);
        if (op === 'rm') remove.add(i);
        else if (op === 'pull' && player) {
          const o = objs.find((x) => x.i === i);
          if (!o || remove.has(i)) continue;
          const t = tm(i);
          // тип нужно записать, если его давала вещь карты — запись с POS перестаёт быть «на месте появления»
          setLegacyField(t, LEGACY.POS, [px * 65536, py * 65536, Math.round((o.angle / 360) * ANG) | 0]);
        } else if (op === 'unlock' && mapData) {
          const to = KEY_DOORS[lineSpecial(i)]?.[1];
          if (to !== undefined) lines = legacyLineWithSpecial(lines, i, to);
        }
      }
      return writeLegacySave(s, head, s.sectors, lines, thinkers.filter((_, i) => !remove.has(i)));
    },
  });

  const summary: InfoRow[] = [
    { key: 'map', label: tr('dm.map'), value: title },
    ...(mapData ? [{ key: 'kit', label: tr('dm.mapKit'), value: kitTitle(mapData) }] : []),
    { key: 'desc', label: tr('dm.desc'), value: s.description || '—' },
    { key: 'skill', label: tr('dm.skill'), value: tr(`dm.skill.${s.skill}`) },
    { key: 'time', label: tr('dm.time'), value: fmtTime(s.leveltime) },
    ...(pl ? [
      { key: 'health', label: tr('dm.health'), value: String(health) },
      { key: 'armor', label: tr('dm.armor'), value: `${pl.armor} (${tr(`dm.armortype.${pl.armortype}`)})` },
      { key: 'weapon', label: tr('dm.weapon'), value: loc(WEAPONS[pl.readyweapon], String(pl.readyweapon)) },
    ] : []),
    { key: 'monsters', label: tr('dm.kills'), value: `${enemies.length - alive.length} / ${enemies.length}` },
    ...(player ? [{ key: 'position', label: tr('dm.position'), value: `${Math.round(player.x)}, ${Math.round(player.y)}` }] : []),
    { key: 'seen', label: tr('dm.seen'), value: mapData ? `${seen.size} / ${mapData.lines.length / 7}` : String(seen.size) },
  ];
  return {
    game, format: tr('dm.legacy.format', { v: ver }), fileName: input.name, fileSize: input.bytes.length,
    title: [title, s.description].filter(Boolean).join(' · '),
    summary, screenshot: null, notes: [tr(mapData ? 'dm.legacy' : 'dm.legacy.noMap', { v: ver }), tr('dm.pickupNote')], lists, tables,
    stats: pl ? [{ id: 'player', title: tr('dm.values'), bars: true, items: [{ name: tr('dm.health'), value: health, key: 'health' }, { name: tr('dm.armor'), value: pl.armor, key: 'armor' }, ...AMMO.map((a, i) => ({ name: loc(a), value: pl.ammo[i]!, key: `ammo${i}` }))] }] : [],
    highlights: [
      { label: tr('dm.health'), value: String(health), accent: 'primary' },
      { label: tr('dm.armor'), value: String(pl?.armor ?? 0) },
      { label: tr('dm.kills'), value: `${enemies.length - alive.length} / ${enemies.length}` },
      { label: tr('dm.time'), value: fmtTime(s.leveltime) },
    ],
    metrics: { hours: s.leveltime / 35 / 3600, values: { health, armor: pl?.armor ?? 0, monsters: enemies.length, alive: alive.length } },
    character: { attributes: [], values: [{ key: 'health', label: tr('dm.health'), value: health, min: 0, max: 200, group: tr('dm.values') }], rankLists: [] },
    diagnostics: [
      { label: tr('dm.diag.layout'), value: tr('dm.legacy.diag', { s: s.sectors.length, l: s.lines.length, m: mobjs.length, r: s.thinkers.length - mobjs.length }), ok: true },
      { label: tr('dm.diag.game'), value: mapData ? `${kitTitle(mapData)} (${mapData.key})` : '—', ok: mapData ? true : null },
    ],
    edit,
    extra: {
      doom: { game, episode: s.episode, map: s.map, legacy: ver },
      doomMap: { game, map: mapData, title, kit: kitTitle(mapData), seen, objects, teleport: player ? ['pos:0', 'pos:1'] : undefined, note: mapData ? undefined : tr(maps ? 'dm.map.unknown' : 'dm.map.noPack') } satisfies DoomMapExtra,
    },
    async snapshot() {
      return {
        game,
        entities: [
          { id: 'header', type: 'header', props: { map: mapId, skill: s.skill, leveltime: s.leveltime } },
          ...(pl ? [{ id: 'player', type: 'player', props: { health, armor: pl.armor, ammo: pl.ammo.join(' '), weapons } }] : []),
          ...objs.map((o) => ({ id: `thing:${o.t.spawn ?? `p${o.t.ptr}`}:${o.i}`, type: `MT_${MOBJ_TYPES[o.type] ?? o.type}`, props: { health: o.health, x: Math.round(o.x), y: Math.round(o.y) } })),
        ] as SnapshotEntity[],
      };
    },
  };
}
