// Документ сейва Doom: игрок (player_t), объекты уровня (mobj_t), механизмы секторов, правка игрока.
import { createEditModel, getLocale, registerMessages, simpleTable, tr, type EditFieldDef, type InfoRow, type ListBlock, type SaveDocument, type SaveInput, type SnapshotEntity } from '@gsrjs/core';
import { DoomEditor, doomWorldOffsets, M, P, parseDoomSave, rebuildDoomThinkers, SPECIAL_NAMES, type DoomMobj, type DoomSave } from './save';
import type { DoomMapsPack } from './maps';
import { doomKind, doomLineObjects, doomMapByWorld, doomTypeName, KEY_DOORS, kitTitle, ML_MAPPED, type DoomMapExtra, type DoomMapObject } from './world';
import { legacySniff } from './legacy';
import { openLegacyDoom } from './legacydoc';
import { DOOM1_MAPS, DOOM2_MAPS, MOBJ_TYPES, PLUTONIA_MAPS, TNT_MAPS } from './tables';
import { MESSAGES } from './messages';

registerMessages(MESSAGES);

export type DoomGame = 'doom' | 'doom2';
type T = { ru: string; en: string };
const loc = (t: T | undefined, d = '') => (t ? (getLocale() === 'en' ? t.en : t.ru) : d);

export const WEAPONS: T[] = [
  { ru: 'Кулак', en: 'Fist' }, { ru: 'Пистолет', en: 'Pistol' }, { ru: 'Дробовик', en: 'Shotgun' }, { ru: 'Пулемёт', en: 'Chaingun' },
  { ru: 'Ракетница', en: 'Rocket Launcher' }, { ru: 'Плазмаган', en: 'Plasma Rifle' }, { ru: 'BFG 9000', en: 'BFG 9000' },
  { ru: 'Бензопила', en: 'Chainsaw' }, { ru: 'Двустволка', en: 'Super Shotgun' },
];
export const AMMO: T[] = [{ ru: 'Пули', en: 'Bullets' }, { ru: 'Патроны', en: 'Shells' }, { ru: 'Энергия', en: 'Cells' }, { ru: 'Ракеты', en: 'Rockets' }];
export const CARDS: T[] = [
  { ru: 'Синяя карта', en: 'Blue keycard' }, { ru: 'Жёлтая карта', en: 'Yellow keycard' }, { ru: 'Красная карта', en: 'Red keycard' },
  { ru: 'Синий череп', en: 'Blue skull key' }, { ru: 'Жёлтый череп', en: 'Yellow skull key' }, { ru: 'Красный череп', en: 'Red skull key' },
];
export const POWERS: T[] = [
  { ru: 'Неуязвимость', en: 'Invulnerability' }, { ru: 'Берсерк', en: 'Berserk' }, { ru: 'Невидимость', en: 'Partial invisibility' },
  { ru: 'Защитный костюм', en: 'Radiation suit' }, { ru: 'Карта уровня', en: 'Computer area map' }, { ru: 'Прибор ночного видения', en: 'Light amplification visor' },
];
/** Названия монстров по mobjtype_t. */
const MONSTERS: Record<string, T> = {
  POSSESSED: { ru: 'Зомби', en: 'Zombieman' }, SHOTGUY: { ru: 'Сержант', en: 'Shotgun guy' }, VILE: { ru: 'Арчвайл', en: 'Arch-vile' },
  UNDEAD: { ru: 'Ревенант', en: 'Revenant' }, FATSO: { ru: 'Манкубус', en: 'Mancubus' }, CHAINGUY: { ru: 'Пулемётчик', en: 'Heavy weapon dude' },
  TROOP: { ru: 'Имп', en: 'Imp' }, SERGEANT: { ru: 'Демон', en: 'Demon' }, SHADOWS: { ru: 'Призрак', en: 'Spectre' },
  HEAD: { ru: 'Какодемон', en: 'Cacodemon' }, BRUISER: { ru: 'Барон ада', en: 'Baron of Hell' }, KNIGHT: { ru: 'Рыцарь ада', en: 'Hell knight' },
  SKULL: { ru: 'Потерянная душа', en: 'Lost soul' }, SPIDER: { ru: 'Паук-предводитель', en: 'Spider Mastermind' }, BABY: { ru: 'Арахнотрон', en: 'Arachnotron' },
  CYBORG: { ru: 'Кибердемон', en: 'Cyberdemon' }, PAIN: { ru: 'Элементаль боли', en: 'Pain elemental' }, WOLFSS: { ru: 'Эсэсовец', en: 'Wolfenstein SS' },
  KEEN: { ru: 'Командир Кин', en: 'Commander Keen' }, BOSSBRAIN: { ru: 'Икона греха', en: 'Icon of Sin' },
};
const DOOM2_ONLY = new Set(['VILE', 'UNDEAD', 'FATSO', 'CHAINGUY', 'KNIGHT', 'BABY', 'PAIN', 'WOLFSS', 'KEEN', 'BOSSBRAIN', 'BOSSSPIT', 'BOSSTARGET', 'SUPERSHOTGUN', 'MEGA']);
const MF_COUNTKILL = 0x400000, MF_COUNTITEM = 0x800000;
const CF_NOCLIP = 1, CF_GODMODE = 2;

const mt = (t: number) => MOBJ_TYPES[t] ?? String(t);
const thingName = (t: number) => loc(MONSTERS[mt(t)], mt(t));
const r2 = (n: number) => +n.toFixed(2);
const fmtTime = (tics: number) => {
  const s = Math.floor(tics / 35), m = Math.floor(s / 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** Игра по сейву: эпизод 2–4 — Doom; карта больше 9, объекты или двустволка из Doom II — Doom II; иначе null. */
export function doomGameOf(s: DoomSave): DoomGame | null {
  if (s.episode > 1) return 'doom';
  if (s.map > 9) return 'doom2';
  if (s.mobjs.some((m) => DOOM2_ONLY.has(mt(m.type)))) return 'doom2';
  if (s.players.some((p) => s.dv.getInt32(p.at + P.weaponowned + 8 * 4, true))) return 'doom2';
  return null;
}

export function openDoom(input: SaveInput, game: DoomGame, maps: DoomMapsPack | null = null): SaveDocument {
  if (legacySniff(input.bytes)) return openLegacyDoom(input, game, maps);
  const s = parseDoomSave(input.bytes);
  const found = doomGameOf(s);
  if (found && found !== game) throw new Error(tr('dm.wrongGame', { game: found === 'doom' ? 'The Ultimate Doom' : 'Doom II' }));
  const i32 = (at: number) => s.dv.getInt32(at, true);
  const yes = (b: boolean) => tr(b ? 'dm.yes' : 'dm.no');
  const pl = s.players[0];
  const pv = (o: number, i = 0) => (pl ? i32(pl.at + o + i * 4) : 0);
  const mo = s.mobjs.find((m) => m.player === (pl ? pl.index + 1 : 1));

  const mapId = game === 'doom' ? `E${s.episode}M${s.map}` : `MAP${String(s.map).padStart(2, '0')}`;
  const mapName = game === 'doom' ? DOOM1_MAPS[mapId] : DOOM2_MAPS[s.map - 1];
  const finalNames = game === 'doom2' && s.map <= 32 ? `TNT: ${TNT_MAPS[s.map - 1]}; Plutonia: ${PLUTONIA_MAPS[s.map - 1]}` : '';
  const health = pv(P.health), armor = pv(P.armorpoints), armortype = pv(P.armortype), weapon = pv(P.readyweapon);
  const cheats = pv(P.cheats);
  const killable = s.mobjs.filter((m) => m.flags & MF_COUNTKILL);
  const alive = killable.filter((m) => m.health > 0);
  const kills = `${pv(P.killcount)} / ${killable.length}`;
  const kindOf = (m: DoomMobj) => (m.player ? 'player' : m.flags & MF_COUNTKILL ? 'monster' : m.flags & MF_COUNTITEM ? 'item' : 'other');

  const monsterTypes = [...new Set(killable.map((m) => m.type))].sort((a, b) => a - b);
  const lists: ListBlock[] = [
    { id: 'weapons', title: tr('dm.weapons'), columns: [tr('dm.col.item'), tr('dm.col.has')], rows: WEAPONS.map((w, i) => [loc(w), yes(!!pv(P.weaponowned, i))]).filter((_, i) => game === 'doom2' || i < 8) },
    { id: 'ammo', title: tr('dm.ammo'), columns: [tr('dm.col.item'), tr('dm.col.count'), tr('dm.ammo.col.max')], rows: AMMO.map((a, i) => [loc(a), pv(P.ammo, i), pv(P.maxammo, i)]) },
    { id: 'keys', title: tr('dm.keys'), columns: [tr('dm.col.item'), tr('dm.col.has')], rows: CARDS.map((c, i) => [loc(c), yes(!!pv(P.cards, i))]) },
    { id: 'powers', title: tr('dm.powers'), columns: [tr('dm.col.item'), tr('dm.powers.col.left')], rows: POWERS.map((c, i) => { const v = pv(P.powers, i); return [loc(c), i === 1 || i === 4 ? yes(!!v) : v ? `${(v / 35).toFixed(1)} s` : '—']; }) },
    {
      id: 'monsters', title: tr('dm.monsters', { alive: alive.length, n: killable.length }),
      columns: [tr('dm.monsters.col.name'), tr('dm.monsters.col.alive'), tr('dm.monsters.col.dead')],
      rows: monsterTypes.map((t) => [thingName(t), alive.filter((m) => m.type === t).length, killable.filter((m) => m.type === t && m.health <= 0).length]),
    },
  ];
  const types = [...new Set(s.mobjs.map((m) => thingName(m.type)))].sort();
  const tables = [
    simpleTable({
      id: 'things', title: tr('dm.things', { n: s.mobjs.length }),
      columns: [
        { key: 'n', title: '#', num: true }, { key: 'type', title: tr('dm.things.col.type') }, { key: 'kind', title: tr('dm.filter.kind') },
        { key: 'health', title: tr('dm.things.col.health'), num: true }, { key: 'pos', title: tr('dm.things.col.pos'), mono: true },
        { key: 'angle', title: tr('dm.things.col.angle'), num: true }, { key: 'spawn', title: tr('dm.things.col.spawn'), num: true },
      ],
      items: s.mobjs,
      row: (m) => ({ n: s.mobjs.indexOf(m), type: thingName(m.type), kind: tr(`dm.kind.${kindOf(m)}`), health: m.health, pos: [m.x, m.y, m.z].map(r2).join(' '), angle: Math.round(m.angle), spawn: m.spawn.type }),
      detail: (m) => [`MT_${mt(m.type)} (${m.type})`, `state ${m.state}, flags 0x${m.flags.toString(16)}`, `spawn ${m.spawn.x}, ${m.spawn.y}, angle ${m.spawn.angle}, options ${m.spawn.options}`].join('\n'),
      filters: [
        { key: 'type', title: tr('dm.filter.type'), options: types.map((t) => ({ value: t, label: t })), value: (_m, r) => String(r.type) },
        { key: 'kind', title: tr('dm.filter.kind'), options: ['player', 'monster', 'item', 'other'].map((k) => ({ value: tr(`dm.kind.${k}`), label: tr(`dm.kind.${k}`) })), value: (_m, r) => String(r.kind) },
      ],
    }),
    simpleTable({
      id: 'specials', title: tr('dm.specials', { n: s.specials.length }),
      columns: [{ key: 'kind', title: tr('dm.specials.col.kind') }, { key: 'sector', title: tr('dm.specials.col.sector'), num: true }],
      items: s.specials, row: (x) => ({ kind: tr(`dm.sp.${SPECIAL_NAMES[x.kind]}`), sector: x.sector }), detail: (x) => `${SPECIAL_NAMES[x.kind]} · sector ${x.sector}`,
    }),
  ];

  // ---- карта из набора WAD (по размеру мира), линии и объекты
  const mapData = doomMapByWorld(maps, mapId, s.worldSize);
  const world = mapData ? doomWorldOffsets(s, mapData.sectors.length / 5, mapData.lines) : null;
  const lineFlags = (i: number) => s.dv.getInt16(world!.line(i), true), lineSpecial = (i: number) => s.dv.getInt16(world!.line(i) + 2, true);
  const nLines = mapData ? mapData.lines.length / 7 : 0;
  const seen = new Set<number>();
  if (mapData) for (let i = 0; i < nLines; i++) if (lineFlags(i) & ML_MAPPED) seen.add(i);
  const objects: DoomMapObject[] = [];
  s.mobjs.forEach((m, i) => {
    const kind = m.player ? 'player' : doomKind(m.type, m.flags);
    if (!kind) return;
    const o: DoomMapObject = { id: `m${i}`, kind, type: m.type, label: doomTypeName(m.type), x: m.x, y: m.y, angle: m.angle, active: true, edits: [] };
    if (kind === 'enemy') { o.health = m.health; o.active = m.health > 0 && !(m.flags & 0x100000); if (o.active) o.edits!.push({ key: `rm:${i}`, label: tr('dm.map.remove') }); }
    if (kind === 'item' || kind === 'supply' || kind === 'key') { o.edits!.push({ key: `pull:${i}`, label: tr('dm.map.pull') }, { key: `rm:${i}`, label: tr('dm.map.remove') }); o.stand = [m.x, m.y]; }
    if (MOBJ_TYPES[m.type] === 'TELEPORTMAN') o.stand = [m.x, m.y];
    if (!o.edits!.length) delete o.edits;
    objects.push(o);
  });
  if (mapData) objects.push(...doomLineObjects(mapData, lineSpecial));

  const fields: EditFieldDef[] = [];
  if (pl) {
    const G = tr('dm.edit.player');
    fields.push({ key: 'health', group: G, label: tr('dm.health'), kind: 'int', value: health, min: 1, max: 999 });
    fields.push({ key: 'armor', group: G, label: tr('dm.armor'), kind: 'int', value: armor, min: 0, max: 999 });
    fields.push({ key: 'armortype', group: G, label: tr('dm.armortype'), kind: 'int', value: armortype, options: [0, 1, 2].map((v) => ({ value: v, label: tr(`dm.armortype.${v}`) })) });
    fields.push({ key: 'backpack', group: G, label: tr('dm.backpack'), kind: 'bool', value: pv(P.backpack) ? 1 : 0 });
    fields.push({ key: 'god', group: G, label: tr('dm.god'), kind: 'bool', value: cheats & CF_GODMODE ? 1 : 0 });
    fields.push({ key: 'noclip', group: G, label: tr('dm.noclip'), kind: 'bool', value: cheats & CF_NOCLIP ? 1 : 0 });
    WEAPONS.forEach((w, i) => { if (game === 'doom2' || i < 8) fields.push({ key: `weapon:${i}`, group: tr('dm.weapons'), label: loc(w), kind: 'bool', value: pv(P.weaponowned, i) ? 1 : 0 }); });
    AMMO.forEach((a, i) => fields.push({ key: `ammo:${i}`, group: tr('dm.ammo'), label: loc(a), kind: 'int', value: pv(P.ammo, i), min: 0, max: 9999 }));
    AMMO.forEach((a, i) => fields.push({ key: `maxammo:${i}`, group: tr('dm.ammo'), label: `${loc(a)}: ${tr('dm.ammo.col.max')}`, kind: 'int', value: pv(P.maxammo, i), min: 0, max: 9999 }));
    CARDS.forEach((c, i) => fields.push({ key: `card:${i}`, group: tr('dm.keys'), label: loc(c), kind: 'bool', value: pv(P.cards, i) ? 1 : 0 }));
  }
  if (mo) ['X', 'Y'].forEach((a, i) => fields.push({ key: `pos:${i}`, group: tr('dm.edit.pos'), label: a, kind: 'int', value: Math.round(i ? mo.y : mo.x), min: -32768, max: 32767 }));
  if (objects.some((o) => o.kind === 'enemy' && o.active)) fields.push({ key: 'rmall:monsters', group: tr('dm.edit.world'), label: tr('dm.map.rmall'), kind: 'bool', value: 0 });
  for (const o of objects) for (const e of o.edits ?? []) fields.push({ key: e.key, group: tr(`dm.edit.kind.${o.kind}`), label: `${o.label} #${o.id.slice(1)} — ${e.label}`, kind: 'bool', value: 0 });
  fields.push({ key: 'skill', group: tr('dm.edit.game'), label: tr('dm.skill'), kind: 'int', value: s.skill, options: [0, 1, 2, 3, 4].map((v) => ({ value: v, label: tr(`dm.skill.${v}`) })) });

  const edit = createEditModel({
    fields, original: input.bytes, fileName: input.name.replace(/(\.\w+)?$/, (m) => `_edited${m || '.dsg'}`),
    build: async (values, changed) => {
      const ed = new DoomEditor(s);
      const at = pl?.at ?? 0;
      let ch = cheats;
      for (const k of changed) {
        const v = Number(values[k]);
        const [name, idx] = k.split(':') as [string, string | undefined];
        const i = Number(idx ?? 0);
        switch (name) {
          case 'health': ed.i32(at + P.health, v); if (mo) ed.i32(mo.at + M.health, v); break;
          case 'armor': ed.i32(at + P.armorpoints, v); break;
          case 'armortype': ed.i32(at + P.armortype, v); break;
          case 'backpack': ed.i32(at + P.backpack, v ? 1 : 0); break;
          case 'god': ch = v ? ch | CF_GODMODE : ch & ~CF_GODMODE; ed.i32(at + P.cheats, ch); break;
          case 'noclip': ch = v ? ch | CF_NOCLIP : ch & ~CF_NOCLIP; ed.i32(at + P.cheats, ch); break;
          case 'weapon': ed.i32(at + P.weaponowned + i * 4, v ? 1 : 0); break;
          case 'ammo': ed.i32(at + P.ammo + i * 4, v); break;
          case 'maxammo': ed.i32(at + P.maxammo + i * 4, v); break;
          case 'card': ed.i32(at + P.cards + i * 4, v ? 1 : 0); break;
          case 'skill': ed.u8(40, v); break;
        }
      }
      // ---- объекты и линии
      const on = (k: string) => changed.has(k) && Number(values[k]) === 1;
      const remove = new Set<number>();
      if (on('rmall:monsters')) objects.forEach((o) => { if (o.kind === 'enemy' && o.active) remove.add(Number(o.id.slice(1))); });
      for (const k of changed) if (k.startsWith('rm:') && on(k)) remove.add(Number(k.slice(3)));
      // перенос игрока: к предмету (с его высотой и границами сектора) или в точку x, y
      if (mo && ['pos:0', 'pos:1'].some((k) => changed.has(k))) {
        const x = Number(values['pos:0']), y = Number(values['pos:1']);
        const near = s.mobjs.find((m) => !m.player && Math.round(m.x) === x && Math.round(m.y) === y);
        ed.i32(mo.at + M.x, x * 65536); ed.i32(mo.at + M.y, y * 65536);
        for (const f of [M.momx, M.momy, M.momz]) ed.i32(mo.at + f, 0);
        if (near) for (const f of [M.z, M.floorz, M.ceilingz]) ed.i32(mo.at + f, s.dv.getInt32(near.at + f, true));
      }
      for (const k of changed) {
        if (!on(k)) continue;
        const [op, n] = k.split(':') as [string, string];
        if (op === 'pull' && mo && !remove.has(Number(n))) {
          const m = s.mobjs[Number(n)]!;
          for (const f of [M.x, M.y, M.z, M.floorz, M.ceilingz]) ed.i32(m.at + f, new DataView(ed.out.buffer).getInt32(mo.at + f, true));
          for (const f of [M.momx, M.momy, M.momz]) ed.i32(m.at + f, 0);
        } else if (op === 'unlock' && world) {
          const sp = lineSpecial(Number(n)), to = KEY_DOORS[sp]?.[1];
          if (to !== undefined) new DataView(ed.out.buffer).setInt16(world.line(Number(n)) + 2, to, true);
        }
      }
      if (!remove.size) return ed.out;
      const killed = [...remove].filter((i) => { const m = s.mobjs[i]!; return m.flags & MF_COUNTKILL && m.health > 0; }).length;
      if (killed && pl) ed.i32(at + P.killcount, new DataView(ed.out.buffer).getInt32(at + P.killcount, true) + killed);
      return rebuildDoomThinkers(s, ed.out, (i) => !remove.has(i));
    },
  });

  const summary: InfoRow[] = [
    { key: 'map', label: tr('dm.map'), value: `${mapId}${mapName ? `: ${mapName}` : ''}` },
    ...(finalNames ? [{ key: 'final', label: 'Final Doom', value: finalNames }] : []),
    { key: 'desc', label: tr('dm.desc'), value: s.description || '—' },
    { key: 'skill', label: tr('dm.skill'), value: tr(`dm.skill.${s.skill}`) },
    { key: 'time', label: tr('dm.time'), value: fmtTime(s.leveltime) },
    ...(pl ? [
      { key: 'health', label: tr('dm.health'), value: String(health) },
      { key: 'armor', label: tr('dm.armor'), value: `${armor} (${tr(`dm.armortype.${armortype}`)})` },
      { key: 'weapon', label: tr('dm.weapon'), value: loc(WEAPONS[weapon], String(weapon)) },
      { key: 'kills', label: tr('dm.kills'), value: kills },
      { key: 'items', label: tr('dm.items'), value: String(pv(P.itemcount)) },
      { key: 'secrets', label: tr('dm.secrets'), value: String(pv(P.secretcount)) },
      ...(mo ? [{ key: 'position', label: tr('dm.position'), value: [mo.x, mo.y, mo.z].map(r2).join(', ') }] : []),
    ] : []),
    ...(s.players.length > 1 ? [{ key: 'players', label: tr('dm.players'), value: String(s.players.length) }] : []),
  ];
  return {
    game, format: `Doom .dsg (${s.version})`, fileName: input.name, fileSize: input.bytes.length,
    title: [mapId + (mapName ? `: ${mapName}` : ''), s.description].filter(Boolean).join(' · '),
    summary, screenshot: null, notes: found ? [] : [tr('dm.ambiguous')], lists, tables,
    stats: [{ id: 'player', title: tr('dm.values'), bars: true, items: [{ name: tr('dm.health'), value: health, key: 'health' }, { name: tr('dm.armor'), value: armor, key: 'armor' }, ...AMMO.map((a, i) => ({ name: loc(a), value: pv(P.ammo, i), key: `ammo${i}` }))] }],
    highlights: [
      { label: tr('dm.health'), value: String(health), accent: 'primary' },
      { label: tr('dm.armor'), value: String(armor) },
      { label: tr('dm.kills'), value: kills },
      { label: tr('dm.secrets'), value: String(pv(P.secretcount)), accent: 'secondary' },
      { label: tr('dm.time'), value: fmtTime(s.leveltime) },
    ],
    metrics: { hours: s.leveltime / 35 / 3600, values: { health, armor, kills: pv(P.killcount), monsters: killable.length, alive: alive.length } },
    character: { attributes: [], values: [{ key: 'health', label: tr('dm.health'), value: health, min: 0, max: 200, group: tr('dm.values') }, { key: 'armor', label: tr('dm.armor'), value: armor, min: 0, max: 200, group: tr('dm.values') }], rankLists: [] },
    diagnostics: [
      { label: tr('dm.diag.layout'), value: tr('dm.diag.layout.v', { w: s.worldSize, m: s.mobjs.length, s: s.specials.length, l: s.layout.name }), ok: true },
      { label: tr('dm.diag.game'), value: found ?? '—', ok: found ? true : null },
    ],
    edit,
    extra: {
      doom: { game, episode: s.episode, map: s.map },
      doomMap: {
        game, map: mapData, title: mapId + (mapName ? `: ${mapName}` : ''), kit: kitTitle(mapData), seen, objects,
        teleport: mo ? ['pos:0', 'pos:1'] : undefined, note: mapData ? undefined : tr(maps ? 'dm.map.unknown' : 'dm.map.noPack'),
      } satisfies DoomMapExtra,
    },
    async snapshot() {
      const entities: SnapshotEntity[] = [
          { id: 'header', type: 'header', props: { map: mapId, skill: s.skill, leveltime: s.leveltime } },
          ...(pl ? [{ id: 'player', type: 'player', props: { health, armor, armortype, weapon, kills: pv(P.killcount), items: pv(P.itemcount), secrets: pv(P.secretcount), ammo: AMMO.map((_, i) => pv(P.ammo, i)).join(' '), weapons: WEAPONS.map((_, i) => pv(P.weaponowned, i)).join(''), cards: CARDS.map((_, i) => pv(P.cards, i)).join('') } }] : []),
          ...s.mobjs.map((m, i) => ({ id: `thing:${m.spawn.x},${m.spawn.y},${m.spawn.type}:${i}`, type: `MT_${mt(m.type)}`, props: { health: m.health, x: r2(m.x), y: r2(m.y), z: r2(m.z) } })),
      ];
      return { game, entities };
    },
  };
}
