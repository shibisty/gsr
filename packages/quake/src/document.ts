// Документ сейва Quake: игрок (edict 1), глобальные переменные QuakeC, все объекты уровня, правка.
import { createEditModel, getLocale, registerMessages, simpleTable, tr, type EditFieldDef, type InfoRow, type ListBlock, type SaveDocument, type SaveInput } from '@gsrjs/core';
import { commentKills, commentLevel, f6, parseQuakeSave, qget, qnum, qvec, QuakeEditor, type QBlock } from './save';
import { MESSAGES } from './messages';
import { quakeMapsFor, type QuakeMapExtra, type QuakeMaps } from './maps';
import { applyQuakeWorld, quakeObjects } from './world';

registerMessages(MESSAGES);

type T = { ru: string; en: string };
/** Флаги items из defs.qc (IT_*). */
export const QUAKE_ITEMS: { bit: number; id: string; name: T; kind: 'weapon' | 'ammo' | 'armor' | 'key' | 'power' }[] = [
  { bit: 4096, id: 'axe', name: { ru: 'Топор', en: 'Axe' }, kind: 'weapon' },
  { bit: 1, id: 'shotgun', name: { ru: 'Дробовик', en: 'Shotgun' }, kind: 'weapon' },
  { bit: 2, id: 'super_shotgun', name: { ru: 'Двустволка', en: 'Double-Barrelled Shotgun' }, kind: 'weapon' },
  { bit: 4, id: 'nailgun', name: { ru: 'Гвоздемёт', en: 'Nailgun' }, kind: 'weapon' },
  { bit: 8, id: 'super_nailgun', name: { ru: 'Супергвоздемёт', en: 'Super Nailgun' }, kind: 'weapon' },
  { bit: 16, id: 'grenade_launcher', name: { ru: 'Гранатомёт', en: 'Grenade Launcher' }, kind: 'weapon' },
  { bit: 32, id: 'rocket_launcher', name: { ru: 'Ракетомёт', en: 'Rocket Launcher' }, kind: 'weapon' },
  { bit: 64, id: 'lightning', name: { ru: 'Громобой', en: 'Thunderbolt' }, kind: 'weapon' },
  { bit: 128, id: 'extra_weapon', name: { ru: 'Доп. оружие', en: 'Extra weapon' }, kind: 'weapon' },
  { bit: 8192, id: 'armor1', name: { ru: 'Зелёная броня', en: 'Green Armor' }, kind: 'armor' },
  { bit: 16384, id: 'armor2', name: { ru: 'Жёлтая броня', en: 'Yellow Armor' }, kind: 'armor' },
  { bit: 32768, id: 'armor3', name: { ru: 'Красная броня', en: 'Red Armor' }, kind: 'armor' },
  { bit: 65536, id: 'superhealth', name: { ru: 'Мегааптечка', en: 'Megahealth' }, kind: 'power' },
  { bit: 131072, id: 'key1', name: { ru: 'Серебряный ключ', en: 'Silver key' }, kind: 'key' },
  { bit: 262144, id: 'key2', name: { ru: 'Золотой ключ', en: 'Gold key' }, kind: 'key' },
  { bit: 524288, id: 'invisibility', name: { ru: 'Кольцо теней', en: 'Ring of Shadows' }, kind: 'power' },
  { bit: 1048576, id: 'invulnerability', name: { ru: 'Пентаграмма защиты', en: 'Pentagram of Protection' }, kind: 'power' },
  { bit: 2097152, id: 'suit', name: { ru: 'Биокостюм', en: 'Biosuit' }, kind: 'power' },
  { bit: 4194304, id: 'quad', name: { ru: 'Четырёхкратный урон', en: 'Quad Damage' }, kind: 'power' },
];
const AMMO = ['ammo_shells', 'ammo_nails', 'ammo_rockets', 'ammo_cells'] as const;
/** Руны эпизодов — биты serverflags. */
const RUNES = 4;

const loc = (t: T) => (getLocale() === 'en' ? t.en : t.ru);
const r2 = (n: number) => +n.toFixed(2);
const fmtTime = (sec: number) => {
  const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export function openQuake(input: SaveInput, game = 'quake', plans?: () => Promise<QuakeMaps | null>): SaveDocument {
  const save = parseQuakeSave(input.bytes);
  const g = save.globals, world = save.edicts[0], pl = save.edicts.find((e) => e.index === 1 && !e.free) ?? save.edicts.find((e) => qget(e, 'classname') === 'player');
  const level = commentLevel(save.comment.text) || qget(world, 'message') || save.map.text;
  const skill = Math.trunc(Number(save.skill.text));
  const items = qnum(pl, 'items'), weapon = qnum(pl, 'weapon');
  const health = qnum(pl, 'health'), armor = qnum(pl, 'armorvalue'), armorType = qnum(pl, 'armortype');
  const time = Number(save.time.text) || 0;
  const kills = g ? `${qnum(g, 'killed_monsters')} / ${qnum(g, 'total_monsters')}` : commentKills(save.comment.text);
  const secrets = `${qnum(g, 'found_secrets')} / ${qnum(g, 'total_secrets')}`;
  const sflags = qnum(g, 'serverflags');
  const has = (bit: number) => (items & bit) !== 0;
  const weaponName = QUAKE_ITEMS.find((i) => i.kind === 'weapon' && i.bit === weapon);
  const yes = (b: boolean) => tr(b ? 'qk.yes' : 'qk.no');

  const live = save.edicts.filter((e) => !e.free);
  const classes = [...new Set(live.map((e) => qget(e, 'classname') ?? ''))].filter(Boolean).sort();
  const lists: ListBlock[] = [
    {
      id: 'inventory', title: tr('qk.inv'),
      columns: [tr('qk.inv.col.item'), tr('qk.inv.col.kind'), tr('qk.inv.col.has')],
      rows: QUAKE_ITEMS.filter((i) => i.bit !== 128 || has(128)).map((i) => [loc(i.name), tr(`qk.kind.${i.kind}`), yes(has(i.bit))]),
    },
    {
      id: 'ammo', title: tr('qk.ammo'), columns: [tr('qk.inv.col.item'), tr('qk.inv.col.count')],
      rows: AMMO.map((a) => [tr(`qk.${a}`), qnum(pl, a)]),
    },
    {
      id: 'parms', title: tr('qk.parms'), columns: ['#', tr('qk.parms.col.mean'), tr('qk.col.value')], ordered: true,
      rows: save.parms.map((p, i) => [i + 1, tr(`qk.parm.${i + 1}`) === `qk.parm.${i + 1}` ? '' : tr(`qk.parm.${i + 1}`), r2(Number(p.text))]),
    },
  ];
  const tables = [
    simpleTable({
      id: 'entities', title: tr('qk.ents', { n: live.length }),
      columns: [
        { key: 'n', title: '#', num: true }, { key: 'cls', title: tr('qk.ents.col.class'), mono: true }, { key: 'name', title: tr('qk.ents.col.name'), mono: true },
        { key: 'health', title: tr('qk.ents.col.health'), num: true }, { key: 'origin', title: tr('qk.ents.col.origin'), mono: true }, { key: 'model', title: tr('qk.ents.col.model'), mono: true },
      ],
      items: live,
      row: (e) => ({ n: e.index, cls: qget(e, 'classname') ?? '', name: qget(e, 'targetname') ?? qget(e, 'netname') ?? '', health: qget(e, 'health') ? r2(qnum(e, 'health')) : '', origin: qvec(e, 'origin').map(r2).join(' '), model: qget(e, 'model') ?? '' }),
      detail: (e) => [`edict ${e.index}`, ...e.pairs.map((p) => `${p.key} = ${p.value}`)].join('\n'),
      filters: [{ key: 'cls', title: tr('qk.ents.col.class'), options: classes.map((c) => ({ value: c, label: c, count: live.filter((e) => qget(e, 'classname') === c).length })), value: (e) => qget(e, 'classname') ?? '' }],
    }),
    simpleTable({
      id: 'globals', title: tr('qk.globals', { n: g.pairs.length }),
      columns: [{ key: 'key', title: tr('qk.col.name'), mono: true }, { key: 'value', title: tr('qk.col.value'), mono: true }],
      items: g.pairs, row: (p) => ({ key: p.key, value: p.value }), detail: (p) => `${p.key} = ${p.value}`,
    }),
  ];

  // Правка: числа игрока (нет поля — допишется в блок), флаги предметов, сложность, руны.
  const fields: EditFieldDef[] = [];
  if (pl) {
    const P = tr('qk.edit.player');
    fields.push({ key: 'pl:health', group: P, label: tr('qk.health'), kind: 'int', value: Math.round(health), min: 1, max: 999 });
    fields.push({ key: 'pl:armorvalue', group: P, label: tr('qk.armor'), kind: 'int', value: Math.round(armor), min: 0, max: 999 });
    fields.push({ key: 'pl:armortype', group: P, label: tr('qk.armortype'), kind: 'float', value: r2(armorType), min: 0, max: 1, hint: '0.3 / 0.6 / 0.8' });
    for (const a of AMMO) fields.push({ key: `pl:${a}`, group: tr('qk.edit.ammo'), label: tr(`qk.${a}`), kind: 'int', value: qnum(pl, a), min: 0, max: 255 });
    for (const i of QUAKE_ITEMS) fields.push({ key: `it:${i.bit}`, group: tr(`qk.kind.${i.kind}`), label: loc(i.name), kind: 'bool', value: has(i.bit) ? 1 : 0 });
  }
  if (pl) {
    const o = qvec(pl, 'origin');
    ['X', 'Y', 'Z'].forEach((a, i) => fields.push({ key: `pos:${i}`, group: tr('qk.edit.pos'), label: a, kind: 'float', value: r2(o[i] ?? 0), min: -16384, max: 16384 }));
  }
  const objects = quakeObjects(save);
  const W = tr('qk.edit.world');
  if (objects.some((o) => o.kind === 'enemy' && o.active)) fields.push({ key: 'rmall:monsters', group: W, label: tr('qk.map.rmall'), kind: 'bool', value: 0 });
  for (const o of objects) for (const e of o.edits ?? []) fields.push({ key: e.key, group: tr(`qk.edit.kind.${o.kind}`), label: `${o.label} #${o.id.slice(1)} — ${e.label}`, kind: 'bool', value: 0 });
  fields.push({ key: 'skill', group: tr('qk.edit.game'), label: tr('qk.skill'), kind: 'int', value: skill, options: [0, 1, 2, 3].map((v) => ({ value: v, label: tr(`qk.skill.${v}`) })) });
  for (let r = 0; r < RUNES; r++) fields.push({ key: `rune:${r}`, group: tr('qk.edit.game'), label: tr('qk.rune', { n: r + 1 }), kind: 'bool', value: sflags & (1 << r) ? 1 : 0 });

  const edit = createEditModel({
    fields, original: input.bytes, fileName: input.name.replace(/(\.\w+)?$/, (m) => `_edited${m || '.sav'}`),
    build: async (values, changed) => {
      const ed = new QuakeEditor(save);
      applyQuakeWorld(save, ed, values, changed, pl);
      let it = items, itemsChanged = false, sf = sflags, sfChanged = false;
      for (const k of changed) {
        const v = Number(values[k]);
        if (k.startsWith('pl:')) ed.setField(pl as QBlock, k.slice(3), f6(v));
        else if (k.startsWith('it:')) { const bit = Number(k.slice(3)); it = v ? it | bit : it & ~bit; itemsChanged = true; }
        else if (k.startsWith('rune:')) { const bit = 1 << Number(k.slice(5)); sf = v ? sf | bit : sf & ~bit; sfChanged = true; }
        else if (k === 'skill') ed.setLine(save.skill, String(v));
      }
      if (itemsChanged && pl) ed.setField(pl, 'items', f6(it));
      if (sfChanged) ed.setField(g, 'serverflags', f6(sf));
      return ed.build();
    },
  });

  const summary: InfoRow[] = [
    { key: 'level', label: tr('qk.level'), value: level },
    { key: 'map', label: tr('qk.map'), value: save.map.text },
    { key: 'skill', label: tr('qk.skill'), value: tr(`qk.skill.${skill}`) },
    { key: 'time', label: tr('qk.time'), value: fmtTime(time) },
    { key: 'kills', label: tr('qk.kills'), value: kills },
    { key: 'secrets', label: tr('qk.secrets'), value: secrets },
    ...(pl ? [
      { key: 'health', label: tr('qk.health'), value: String(r2(health)) },
      { key: 'armor', label: tr('qk.armor'), value: `${r2(armor)}${armorType ? ` (×${r2(armorType)})` : ''}` },
      { key: 'weapon', label: tr('qk.weapon'), value: weaponName ? loc(weaponName.name) : String(weapon) },
      { key: 'origin', label: tr('qk.ents.col.origin'), value: qvec(pl, 'origin').map(r2).join(', ') },
    ] : []),
    { key: 'runes', label: tr('qk.runes'), value: Array.from({ length: RUNES }, (_, r) => (sflags & (1 << r) ? String(r + 1) : '')).filter(Boolean).join(', ') || '—' },
  ];
  return {
    game, format: 'Quake .sav v5 (text)', fileName: input.name, fileSize: input.bytes.length,
    title: [level, tr(`qk.skill.${skill}`)].join(' · '),
    summary, screenshot: null, notes: [], lists, tables,
    stats: [{ id: 'player', title: tr('qk.values'), bars: true, items: [{ name: tr('qk.health'), value: r2(health), key: 'health' }, { name: tr('qk.armor'), value: r2(armor), key: 'armor' }, ...AMMO.map((a) => ({ name: tr(`qk.${a}`), value: qnum(pl, a), key: a }))] }],
    highlights: [
      { label: tr('qk.health'), value: String(Math.round(health)), accent: 'primary' },
      { label: tr('qk.armor'), value: String(Math.round(armor)) },
      { label: tr('qk.kills'), value: kills },
      { label: tr('qk.secrets'), value: secrets, accent: 'secondary' },
      { label: tr('qk.time'), value: fmtTime(time) },
    ],
    metrics: { hours: time / 3600, values: { health, armor, skill, edicts: live.length } },
    character: { attributes: [], values: [{ key: 'health', label: tr('qk.health'), value: r2(health), min: 0, max: 250, group: tr('qk.values') }, { key: 'armor', label: tr('qk.armor'), value: r2(armor), min: 0, max: 200, group: tr('qk.values') }], rankLists: [] },
    diagnostics: [{ label: tr('qk.diag.blocks'), value: tr('qk.diag.blocks.v', { g: g.pairs.length, e: save.edicts.length, live: live.length }), ok: !!pl }],
    edit,
    extra: {
      quake: { map: save.map.text, level },
      quakeMap: {
        game, map: save.map.text.toLowerCase(), zUp: true, objects,
        plans: async () => quakeMapsFor(plans ? await plans() : null, save.map.text, qget(world, 'message') ?? ''),
        visited: { [save.map.text.toLowerCase()]: level }, teleport: pl ? ['pos:0', 'pos:1', 'pos:2'] : undefined,
      } satisfies QuakeMapExtra,
    },
    async snapshot() {
      return {
        game,
        entities: [
          { id: 'header', type: 'header', props: { map: save.map.text, skill, time: r2(time) } },
          { id: 'globals', type: 'globals', props: Object.fromEntries(g.pairs.map((p) => [p.key, p.value])) },
          ...live.map((e) => ({ id: `${e.index}:${qget(e, 'classname') ?? ''}`, type: qget(e, 'classname') ?? 'edict', props: Object.fromEntries(e.pairs.map((p) => [p.key, p.value])) })),
        ],
      };
    },
  };
}
