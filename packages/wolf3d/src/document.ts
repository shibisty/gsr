// Документ сейва Wolfenstein 3D: gamestate, итоги этажей, противники, предметы, двери, правка с пересчётом контрольной суммы.
import { createEditModel, getLocale, registerMessages, simpleTable, tr, type EditFieldDef, type InfoRow, type ListBlock, type SaveDocument, type SaveInput } from '@gsrjs/core';
import { G, parseWolfSave, WolfEditor } from './save';
import { MESSAGES } from './messages';

registerMessages(MESSAGES);

type T = { ru: string; en: string };
const loc = (t: T | undefined, d = '') => (t ? (getLocale() === 'en' ? t.en : t.ru) : d);

export const EPISODES = ['Escape from Wolfenstein', 'Operation: Eisenfaust', 'Die, Führer, Die!', 'A Dark Secret', 'Trail of the Madman', 'Confrontation'];
export const WEAPONS: T[] = [{ ru: 'Нож', en: 'Knife' }, { ru: 'Пистолет', en: 'Pistol' }, { ru: 'Автомат', en: 'Machine gun' }, { ru: 'Пулемёт', en: 'Chain gun' }];
/** classtype. */
export const CLASSES: T[] = [
  { ru: 'пусто', en: 'nothing' }, { ru: 'игрок', en: 'player' }, { ru: 'неподвижный', en: 'inert' }, { ru: 'охранник', en: 'Guard' },
  { ru: 'офицер', en: 'Officer' }, { ru: 'эсэсовец', en: 'SS' }, { ru: 'собака', en: 'Dog' }, { ru: 'Ганс Гроссе', en: 'Hans Grosse' },
  { ru: 'доктор Шаббс', en: 'Dr. Schabbs' }, { ru: 'фальшивый Гитлер', en: 'Fake Hitler' }, { ru: 'Меха-Гитлер', en: 'Mecha Hitler' },
  { ru: 'мутант', en: 'Mutant' }, { ru: 'шприц', en: 'Needle' }, { ru: 'огонь', en: 'Fire' }, { ru: 'Би-Джей', en: 'B.J.' },
  { ru: 'призрак', en: 'Ghost' }, { ru: 'Гитлер', en: 'Hitler' }, { ru: 'Гретель Гроссе', en: 'Gretel Grosse' },
  { ru: 'Отто Гифтмахер', en: 'Otto Giftmacher' }, { ru: 'генерал Фетгезихт', en: 'General Fettgesicht' }, { ru: 'ракета', en: 'Rocket' },
  { ru: 'спектр', en: 'Spectre' }, { ru: 'Ангел смерти', en: 'Angel of Death' }, { ru: 'Транс Гроссе', en: 'Trans Grosse' },
  { ru: 'Убермутант', en: 'Ubermutant' }, { ru: 'Барнакл Вильгельм', en: 'Barnacle Wilhelm' }, { ru: 'Рыцарь смерти', en: 'Death Knight' },
  { ru: 'ракета', en: 'Rocket' }, { ru: 'искра', en: 'Spark' },
];
/** stat_t: бонусы и декорации. */
export const ITEMS: T[] = [
  { ru: 'декорация', en: 'dressing' }, { ru: 'препятствие', en: 'block' }, { ru: 'останки', en: 'gibs' }, { ru: 'корм', en: 'dog food' },
  { ru: 'аптечка', en: 'first aid' }, { ru: 'золотой ключ', en: 'gold key' }, { ru: 'серебряный ключ', en: 'silver key' }, { ru: 'ключ 3', en: 'key 3' },
  { ru: 'ключ 4', en: 'key 4' }, { ru: 'крест', en: 'cross' }, { ru: 'чаша', en: 'chalice' }, { ru: 'шкатулка', en: 'chest' },
  { ru: 'корона', en: 'crown' }, { ru: 'обойма', en: 'clip' }, { ru: 'обойма', en: 'clip' }, { ru: 'автомат', en: 'machine gun' },
  { ru: 'пулемёт', en: 'chain gun' }, { ru: 'еда', en: 'food' }, { ru: 'дополнительная жизнь', en: 'extra life' }, { ru: '25 патронов', en: '25 clip' },
  { ru: 'Копьё судьбы', en: 'Spear of Destiny' },
];
const TREASURE = new Set([9, 10, 11, 12]);

const fmt = (tics: number, rate = 70) => {
  const s = Math.floor(tics / rate), m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
};

export function openWolf3d(input: SaveInput, game = 'wolf3d'): SaveDocument {
  const s = parseWolfSave(input.bytes);
  const g = (o: number) => s.dv.getInt16(s.gs + o, true);
  const gl = (o: number) => s.dv.getInt32(s.gs + o, true);
  const yes = (b: boolean) => tr(b ? 'w3.yes' : 'w3.no');
  const mapon = g(G.mapon), episode = g(G.episode), diff = g(G.difficulty);
  const floor = (mapon % 10) + 1;
  const floorText = s.spear ? `${mapon + 1}` : tr('w3.floor.v', { e: episode + 1, t: EPISODES[episode] ?? '?', f: floor === 10 ? `10 (${tr('w3.floor.secret')})` : floor === 9 ? `9 (${tr('w3.floor.boss')})` : floor });
  const keys = g(G.keys);
  const keyText = [keys & 1 ? tr('w3.key.gold') : '', keys & 2 ? tr('w3.key.silver') : ''].filter(Boolean).join(', ') || '—';
  const player = s.objs.find((o) => o.obclass === 1);
  const enemies = s.objs.filter((o) => o.obclass >= 3 && ![12, 13, 20, 27, 28].includes(o.obclass));
  const items = s.statics.filter((x) => x.shapenum !== -1 && x.item >= 2);

  const lists: ListBlock[] = [
    {
      id: 'ratios', title: tr('w3.ratios'), ordered: true,
      columns: [tr('w3.ratios.col.floor'), tr('w3.ratios.col.kill'), tr('w3.ratios.col.secret'), tr('w3.ratios.col.treasure'), tr('w3.ratios.col.time')],
      rows: s.ratios.map((r, i) => ({ r, i })).filter(({ r, i }) => i < (s.spear ? 20 : 8) && (r.time || r.kill || r.secret || r.treasure)).map(({ r, i }) => [i + 1, r.kill, r.secret, r.treasure, fmt(r.time, 1)]),
    },
    {
      id: 'left', title: tr('w3.left'), columns: [tr('w3.statics.col.item'), tr('w3.left.col.count')],
      rows: [...new Set(items.map((x) => x.item))].sort((a, b) => a - b).map((it) => [loc(ITEMS[it], String(it)), items.filter((x) => x.item === it).length]),
    },
  ];
  const classNames = [...new Set(s.objs.map((o) => loc(CLASSES[o.obclass], String(o.obclass))))].sort();
  const tables = [
    simpleTable({
      id: 'actors', title: tr('w3.actors', { n: s.objs.length }),
      columns: [{ key: 'cls', title: tr('w3.actors.col.class') }, { key: 'hp', title: tr('w3.actors.col.hp'), num: true }, { key: 'tile', title: tr('w3.actors.col.tile'), mono: true }, { key: 'state', title: tr('w3.actors.col.state') }],
      items: s.objs,
      row: (o) => ({ cls: loc(CLASSES[o.obclass], String(o.obclass)), hp: o.hitpoints, tile: `${o.tilex}, ${o.tiley}`, state: tr(o.flags & 1 || o.obclass === 1 ? 'w3.actors.alive' : 'w3.actors.dead') }),
      detail: (o) => `class ${o.obclass}, active ${o.active}, flags 0x${o.flags.toString(16)}, dir ${o.dir}, angle ${o.angle}, area ${o.areanumber}\nx ${o.x.toFixed(3)}, y ${o.y.toFixed(3)}`,
      filters: [{ key: 'cls', title: tr('w3.actors.col.class'), options: classNames.map((c) => ({ value: c, label: c })), value: (_o, r) => String(r.cls) }],
    }),
    simpleTable({
      id: 'statics', title: tr('w3.statics', { n: items.length }),
      columns: [{ key: 'item', title: tr('w3.statics.col.item') }, { key: 'tile', title: tr('w3.actors.col.tile'), mono: true }],
      items, row: (x) => ({ item: loc(ITEMS[x.item], String(x.item)), tile: `${x.tilex}, ${x.tiley}` }), detail: (x) => `item ${x.item}, shape ${x.shapenum}, flags 0x${x.flags.toString(16)}`,
    }),
    simpleTable({
      id: 'doors', title: tr('w3.doors', { n: s.doors.filter((d) => d.tilex || d.tiley).length }),
      columns: [{ key: 'tile', title: tr('w3.actors.col.tile'), mono: true }, { key: 'lock', title: tr('w3.doors.col.lock'), num: true }, { key: 'state', title: tr('w3.doors.col.state') }],
      items: s.doors.filter((d) => d.tilex || d.tiley), row: (d) => ({ tile: `${d.tilex}, ${d.tiley}`, lock: d.lock, state: tr(`w3.door.${d.action}`) }), detail: (d) => `vertical ${d.vertical}, position ${d.position}`,
    }),
  ];

  const P = tr('w3.edit.player');
  const fields: EditFieldDef[] = [
    { key: 'health', group: P, label: tr('w3.health'), kind: 'int', value: g(G.health), min: 1, max: 100, slider: true },
    { key: 'lives', group: P, label: tr('w3.lives'), kind: 'int', value: g(G.lives), min: 0, max: 9 },
    { key: 'ammo', group: P, label: tr('w3.ammo'), kind: 'int', value: g(G.ammo), min: 0, max: 99 },
    { key: 'score', group: P, label: tr('w3.score'), kind: 'int', value: gl(G.score), min: 0 },
    { key: 'key:1', group: P, label: `${tr('w3.keys')}: ${tr('w3.key.gold')}`, kind: 'bool', value: keys & 1 ? 1 : 0 },
    { key: 'key:2', group: P, label: `${tr('w3.keys')}: ${tr('w3.key.silver')}`, kind: 'bool', value: keys & 2 ? 1 : 0 },
    { key: 'bestweapon', group: P, label: tr('w3.bestweapon'), kind: 'int', value: g(G.bestweapon), options: WEAPONS.map((w, i) => ({ value: i, label: loc(w) })) },
    { key: 'difficulty', group: tr('w3.edit.game'), label: tr('w3.diff'), kind: 'int', value: diff, options: [0, 1, 2, 3].map((v) => ({ value: v, label: tr(`w3.diff.${v}`) })) },
  ];
  const edit = createEditModel({
    fields, original: input.bytes, fileName: input.name.replace(/(\.\w+)?$/, (m) => `_edited${m}`),
    build: async (values, changed) => {
      const ed = new WolfEditor(s);
      let k = keys;
      for (const key of changed) {
        const v = Number(values[key]);
        if (key === 'score') ed.i32(s.gs + G.score, v);
        else if (key.startsWith('key:')) { const bit = Number(key.slice(4)); k = v ? k | bit : k & ~bit; ed.i16(s.gs + G.keys, k); }
        else if (key === 'bestweapon') { ed.i16(s.gs + G.bestweapon, v); ed.i16(s.gs + G.weapon, v); ed.i16(s.gs + G.chosenweapon, v); }
        else ed.i16(s.gs + G[key as 'health' | 'lives' | 'ammo' | 'difficulty'], v);
      }
      return ed.build();
    },
  });

  const summary: InfoRow[] = [
    { key: 'name', label: tr('w3.name'), value: s.name || '—' },
    { key: 'floor', label: tr('w3.floor'), value: floorText },
    { key: 'difficulty', label: tr('w3.diff'), value: tr(`w3.diff.${diff}`) },
    { key: 'score', label: tr('w3.score'), value: String(gl(G.score)) },
    { key: 'lives', label: tr('w3.lives'), value: String(g(G.lives)) },
    { key: 'health', label: tr('w3.health'), value: String(g(G.health)) },
    { key: 'ammo', label: tr('w3.ammo'), value: String(g(G.ammo)) },
    { key: 'weapon', label: tr('w3.weapon'), value: loc(WEAPONS[g(G.weapon)], String(g(G.weapon))) },
    { key: 'keys', label: tr('w3.keys'), value: keyText },
    { key: 'kills', label: tr('w3.kills'), value: `${g(G.killcount)} / ${g(G.killtotal)}` },
    { key: 'secrets', label: tr('w3.secrets'), value: `${g(G.secretcount)} / ${g(G.secrettotal)}` },
    { key: 'treasure', label: tr('w3.treasure'), value: `${g(G.treasurecount)} / ${g(G.treasuretotal)}` },
    { key: 'time', label: tr('w3.time'), value: fmt(gl(G.TimeCount)) },
    ...(player ? [{ key: 'position', label: tr('w3.position'), value: `${player.tilex}, ${player.tiley}` }] : []),
  ];
  return {
    game, format: s.spear ? 'Spear of Destiny SAVEGAM' : 'Wolfenstein 3D SAVEGAM', fileName: input.name, fileSize: input.bytes.length,
    title: [s.name, s.spear ? `${tr('w3.floor')} ${mapon + 1}` : `E${episode + 1}F${floor}`].filter(Boolean).join(' · '),
    summary, screenshot: null, notes: [], lists, tables,
    stats: [{ id: 'player', title: tr('w3.values'), bars: true, items: [{ name: tr('w3.health'), value: g(G.health), key: 'health' }, { name: tr('w3.ammo'), value: g(G.ammo), key: 'ammo' }] }],
    highlights: [
      { label: tr('w3.health'), value: String(g(G.health)), sub: '/ 100', accent: 'primary' },
      { label: tr('w3.lives'), value: String(g(G.lives)) },
      { label: tr('w3.score'), value: String(gl(G.score)) },
      { label: tr('w3.kills'), value: `${g(G.killcount)} / ${g(G.killtotal)}`, accent: 'secondary' },
      { label: tr('w3.treasure'), value: `${g(G.treasurecount)} / ${g(G.treasuretotal)}` },
    ],
    metrics: { hours: gl(G.TimeCount) / 70 / 3600, values: { score: gl(G.score), lives: g(G.lives), health: g(G.health), enemies: enemies.length, treasureLeft: items.filter((x) => TREASURE.has(x.item)).length } },
    character: { attributes: [], values: [{ key: 'health', label: tr('w3.health'), value: g(G.health), min: 0, max: 100, group: tr('w3.values') }], rankLists: [] },
    diagnostics: [
      { label: tr('w3.diag.checksum'), value: yes(s.checksumOk), ok: s.checksumOk },
      { label: tr('w3.diag.layout'), value: tr('w3.diag.layout.v', { game: s.spear ? 'Spear of Destiny' : 'Wolfenstein 3D', n: s.objs.length }), ok: true },
    ],
    edit,
    extra: { wolf3d: { spear: s.spear, mapon, episode } },
    async snapshot() {
      return {
        game,
        entities: [
          { id: 'gamestate', type: 'gametype', props: Object.fromEntries(Object.entries(G).map(([k, o]) => [k, ['oldscore', 'score', 'nextextra', 'TimeCount', 'killx', 'killy'].includes(k) ? gl(o) : g(o)])) },
          ...s.objs.map((o, i) => ({ id: `obj:${i}`, type: loc(CLASSES[o.obclass], String(o.obclass)), props: { hp: o.hitpoints, tile: `${o.tilex},${o.tiley}`, flags: o.flags } })),
        ],
      };
    },
  };
}
