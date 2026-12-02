// Сейв Penumbra (Overture, Black Plague, Requiem): cSavedGame по SaveHandler.cpp исходников Overture.
//   mPlayer (cPlayer_GlobalSave) — здоровье, заряд фонаря, свет, позиция; mMapHandler — время игры, текущая и посещённые карты;
//   mInventory — предметы (название и описание уже переведены и лежат в сейве wstring), слоты; mNotebook — записки и список дел;
//   mlstScriptVars — глобальные переменные скриптов; mlstWorlds (cSavedWorld) — состояние каждой посещённой карты:
//   переменные, объекты (iGameEntity_SaveData и наследники), свет, звуки.
// Black Plague и Requiem — тот же код движка и те же классы (видно по строкам их exe); различаются карты.
import { registerMessages, tr, type InfoRow, type ListBlock, type SaveDocument, type SaveInput, type Scalar, type StatGroup } from '@gsrjs/core';
import { simpleTable } from '@gsrjs/core';
import { hplClasses, hplFieldTable, HplEdits, hplMapKey, hplSnapshotEntities, hplText, parseHplSave, type HplData, type HplMapExtra, type HplMaps, type HplMapObject, type HplNode } from '@gsrjs/hpl';
import { pnAddItem, pnObjects } from './world';
import { getLocale } from '@gsrjs/core';
import { ITEM_TYPES_OVERTURE, MESSAGES } from './messages';

registerMessages(MESSAGES);

export type PenumbraEpisode = 'penumbra-overture' | 'penumbra-black-plague' | 'penumbra-requiem';
const EP_KEY: Record<PenumbraEpisode, string> = { 'penumbra-overture': 'overture', 'penumbra-black-plague': 'black-plague', 'penumbra-requiem': 'requiem' };

const base = (f: string) => f.replace(/^.*[\\/]/, '').replace(/\.dae$/i, '');

/** Часть игры по именам карт: level01_02_mine_entrance — Overture, level01_cells — Black Plague, level01 — Requiem. */
export function penumbraEpisodeOf(top: HplNode): PenumbraEpisode | null {
  const maps = [top.child('mMapHandler')?.str('msCurrentMap') ?? '', ...top.items('mlstWorlds').map((w) => w.str('msName'))].map(base).filter(Boolean);
  const score: Record<PenumbraEpisode, number> = { 'penumbra-overture': 0, 'penumbra-black-plague': 0, 'penumbra-requiem': 0 };
  for (const m of maps) {
    if (/^level\d\d$/i.test(m)) score['penumbra-requiem']++;
    else if (/^level\d\d_\d\d/i.test(m)) score['penumbra-overture']++;
    else if (/^level\d\d_[a-z]/i.test(m)) score['penumbra-black-plague']++;
  }
  const best = (Object.entries(score) as [PenumbraEpisode, number][]).sort((a, b) => b[1] - a[1])[0]!;
  return best[1] ? best[0] : null;
}

/** Первые байты: XML с <SaveGame> и классом cSavedGame. */
export function penumbraSniff(head: Uint8Array, name: string, score: number): number {
  const t = new TextDecoder('latin1').decode(head);
  if (!/<SaveGame\b/.test(t)) return 0;
  if (/type="cSavedGame"/.test(t)) return score;
  return /\.sav$/i.test(name) && !/type="c\w+"/.test(t) ? 5 : 0;
}

const fmtTime = (sec: number) => {
  const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const r2 = (n: number) => +n.toFixed(2);
const yesNo = (b: boolean) => tr(b ? 'pn.yes' : 'pn.no');
/** Перенос матрицы cMatrixf (по строкам): m[0][3], m[1][3], m[2][3]. */
const mtxPos = (m: number[]) => (m.length === 16 ? [m[3]!, m[7]!, m[11]!] : []);

export async function openPenumbra(input: SaveInput, episode: PenumbraEpisode, data: HplData | null, plans: () => Promise<HplMaps | null> = async () => null): Promise<SaveDocument> {
  const save = parseHplSave(input.bytes);
  const top = save.top;
  if (top.type !== 'cSavedGame') throw new Error(tr('pn.notPenumbra', { top: top.type }));
  const found = penumbraEpisodeOf(top);
  if (found && found !== episode) throw new Error(tr('pn.wrongEpisode', { ep: tr(`pn.ep.${EP_KEY[found]}`) }));

  const L = (cat: string, e: string) => hplText(data, cat, e);
  const player = top.child('mPlayer'), mh = top.child('mMapHandler'), inv = top.child('mInventory'), nb = top.child('mNotebook');
  const worlds = top.items('mlstWorlds');
  const worldOf = (file: string) => worlds.find((w) => base(w.str('msName')).toLowerCase() === base(file).toLowerCase());
  const mapName = (file: string) => {
    const b = base(file);
    return L('SaveNames', b) ?? L('SaveNames_exp', b) ?? (worldOf(file)?.wstr('msGameName') || b);
  };

  const cur = mh?.str('msCurrentMap') ?? '';
  // mfGameTime в сейвах часто мусор (поле не обнуляется движком: 5e16, −0.000003) — показываем только правдоподобное
  const rawTime = mh?.num('mfGameTime') ?? 0;
  const timeOk = Number.isFinite(rawTime) && rawTime >= 1 && rawTime < 1e6;
  const time = timeOk ? rawTime : 0;
  const diff = top.int('mDifficulty', -1);
  const health = player?.num('mfHealth') ?? 0, power = player?.num('mfPower') ?? 0;
  const pos = player?.vec('mvPosition') ?? [];
  const light = player?.bool('mbFlareActive') ? 'flare' : player?.bool('mbGlowstickActive') ? 'glowstick' : player?.bool('mbFlashlightActive') ? 'flashlight' : 'none';

  const items = inv?.items('mlstItems') ?? [];
  const typeName = (t: number) => {
    const x = episode === 'penumbra-overture' ? ITEM_TYPES_OVERTURE[t] : undefined;
    return x ? (getLocale() === 'en' ? x.en : x.ru) : String(t);
  };
  const itemName = (it: HplNode) => it.wstr('msGameName') || L('Items', it.str('msName')) || it.str('msName');
  const notes = nb?.items('mlstNotes') ?? [], tasks = nb?.items('mlstTasks') ?? [];
  const gvars = top.items('mlstScriptVars');
  const loaded = mh?.items('mvLoadedMaps') ?? [];

  const lists: ListBlock[] = [
    {
      id: 'inventory', title: tr('pn.inv', { n: items.length }),
      columns: [tr('pn.inv.col.name'), tr('pn.inv.col.count'), tr('pn.inv.col.type'), tr('pn.inv.col.desc'), tr('pn.inv.col.id')],
      rows: items.map((it) => [itemName(it), it.bool('mbHasCount') ? it.int('mlCount') : '', typeName(it.int('mItemType')), it.wstr('msDescription') || L('Items', `${it.str('msName')}Desc`) || '', it.str('msName')]),
    },
    {
      id: 'slots', title: tr('pn.slots'), columns: ['#', tr('pn.inv.col.name')], ordered: true,
      rows: [...(inv?.items('mlstSlots') ?? []), ...(inv?.items('mvEquipSlots') ?? [])].map((s, i) => {
        const n = s.str('msItemName'), it = items.find((x) => x.str('msName') === n);
        return [i + 1, n ? (it ? itemName(it) : n) : '—'];
      }),
    },
    {
      id: 'notes', title: tr('pn.notes', { n: notes.length }),
      columns: [tr('pn.notes.col.name'), tr('pn.notes.col.read'), tr('pn.notes.col.text')],
      rows: notes.map((n) => [n.wstr('msName'), yesNo(n.bool('mbRead')), L(n.str('msTextCat'), n.str('msTextEntry')) ?? `${n.str('msTextCat')}/${n.str('msTextEntry')}`]),
    },
    {
      id: 'tasks', title: tr('pn.tasks', { n: tasks.length }), columns: [tr('pn.tasks.col.text'), tr('pn.inv.col.id')],
      rows: tasks.map((t) => [t.wstr('msText') || L('PersonalNotes', t.str('msName')) || t.str('msName'), t.str('msName')]),
    },
    {
      id: 'maps', title: tr('pn.maps', { n: worlds.length || loaded.length }),
      columns: [tr('pn.maps.col.name'), tr('pn.maps.col.file'), tr('pn.maps.col.time'), tr('pn.maps.col.vars'), tr('pn.maps.col.ents')],
      rows: (worlds.length ? worlds.map((w) => w.str('msName')) : loaded.map((m) => m.str('msName'))).map((f) => {
        const w = worldOf(f), l = loaded.find((m) => base(m.str('msName')) === base(f));
        return [mapName(f), f, l && l.num('mfTime') >= 0 && l.num('mfTime') < 1e6 ? fmtTime(l.num('mfTime')) : '', w?.items('mlstVars').length ?? '', w?.items('mlstEntities').length ?? ''];
      }),
    },
  ];

  type VarRow = { scope: string; node: HplNode };
  const vars: VarRow[] = [
    ...gvars.map((node) => ({ scope: tr('pn.vars.global'), node })),
    ...worlds.flatMap((w) => w.items('mlstVars').map((node) => ({ scope: mapName(w.str('msName')), node }))),
  ];
  type EntRow = { map: string; node: HplNode };
  const ents: EntRow[] = worlds.flatMap((w) => w.items('mlstEntities').map((node) => ({ map: mapName(w.str('msName')), node })));
  const entClass = (n: HplNode) => n.type.replace(/^c(Game)?/, '').replace(/_SaveData$/, '');
  const uniq = (a: string[]) => [...new Set(a)].sort().map((v) => ({ value: v, label: v, count: a.filter((x) => x === v).length }));

  const tables = [
    simpleTable({
      id: 'vars', title: tr('pn.vars', { n: vars.length }),
      columns: [{ key: 'scope', title: tr('pn.vars.col.scope') }, { key: 'name', title: tr('pn.vars.col.name'), mono: true }, { key: 'val', title: tr('pn.vars.col.val'), num: true }],
      items: vars,
      row: (v) => ({ scope: v.scope, name: v.node.str('msName'), val: v.node.int('mlVal') }),
      detail: (v) => `${v.scope}\n${v.node.str('msName')} = ${v.node.int('mlVal')}`,
      filters: [{ key: 'scope', title: tr('pn.filter.map'), options: uniq(vars.map((v) => v.scope)), value: (v) => v.scope }],
    }),
    simpleTable({
      id: 'entities', title: tr('pn.ents', { n: ents.length }),
      columns: [
        { key: 'map', title: tr('pn.ents.col.map') }, { key: 'cls', title: tr('pn.ents.col.class') }, { key: 'name', title: tr('pn.ents.col.name'), mono: true },
        { key: 'title', title: tr('pn.ents.col.title') }, { key: 'file', title: tr('pn.ents.col.file'), mono: true },
        { key: 'active', title: tr('pn.ents.col.active') }, { key: 'health', title: tr('pn.ents.col.health'), num: true }, { key: 'pos', title: tr('pn.ents.col.pos'), mono: true },
      ],
      items: ents,
      row: ({ map, node: n }) => ({
        map, cls: entClass(n), name: n.str('msName'), title: n.wstr('msGameName'), file: n.str('msFileName'),
        active: yesNo(n.bool('mbActive', true)), health: r2(n.num('mfHealth')), pos: mtxPos(n.vec('m_mtxTransform')).map(r2).join(' '),
      }),
      detail: ({ map, node: n }) => [`${map} · ${n.type}`, ...n.children.filter((c) => c.tag === 'var').map((c) => `${c.name} = ${String(c.value()).slice(0, 200)}`),
        ...n.children.filter((c) => c.tag === 'container' && c.children.length).map((c) => `${c.name}: ${c.children.length}`)].join('\n'),
      filters: [
        { key: 'map', title: tr('pn.filter.map'), options: uniq(ents.map((e) => e.map)), value: (e) => e.map },
        { key: 'cls', title: tr('pn.filter.class'), options: uniq(ents.map((e) => entClass(e.node))), value: (e) => entClass(e.node) },
        { key: 'active', title: tr('pn.filter.active'), options: [{ value: tr('pn.yes'), label: tr('pn.yes') }, { value: tr('pn.no'), label: tr('pn.no') }], value: (_e, r) => String(r.active) },
      ],
    }),
    hplFieldTable(top),
  ];

  const ed = new HplEdits(save);
  if (player) {
    ed.add(player.child('mfHealth'), tr('pn.edit.player'), tr('pn.health'), { min: 0, max: 100, slider: true });
    ed.add(player.child('mfPower'), tr('pn.edit.player'), tr('pn.power'), { min: 0, max: 100, slider: true });
  }
  ed.add(top.child('mDifficulty'), tr('pn.edit.game'), tr('pn.difficulty'), { options: [0, 1, 2].map((v) => ({ value: v, label: tr(`pn.diff.${v}`) })) });
  if (timeOk) ed.add(mh?.child('mfGameTime'), tr('pn.edit.game'), tr('pn.time'), { min: 0, hint: 'sec' });
  for (const it of items) if (it.bool('mbHasCount')) ed.add(it.child('mlCount'), tr('pn.edit.items'), itemName(it), { min: 0 });
  const catalog = data?.items ?? [];
  // объекты: текущая карта (с игроком и правкой) и остальные посещённые
  const curWorld = worldOf(cur);
  const objects: Record<string, HplMapObject[]> = {};
  for (const w of worlds) objects[hplMapKey(w.str('msName'))] = pnObjects(top, w, w === curWorld, { items: catalog }, w === curWorld ? ed : undefined);
  if (!curWorld && cur) objects[hplMapKey(cur)] = pnObjects(top, undefined, true, { items: catalog });
  if (catalog.length && inv?.child('mlstItems')) {
    ed.additions([{ key: 'player', label: tr('pn.add.inventory') }], () => true, (e, list) => {
      for (const a of list) { const d = catalog[a.id]; if (d) pnAddItem(top, e, d, d.names[0] ?? d.sub, a.count); }
    });
  }
  for (const v of gvars) ed.add(v.child('mlVal'), tr('pn.edit.gvars'), v.str('msName'));
  for (const w of worlds) for (const v of w.items('mlstVars')) ed.add(v.child('mlVal'), tr('pn.edit.mvars'), `${mapName(w.str('msName'))}: ${v.str('msName')}`);

  const stats: StatGroup[] = [{
    id: 'player', title: tr('pn.values'), bars: true,
    items: [{ name: tr('pn.health'), value: r2(health), key: 'health' }, { name: tr('pn.power'), value: r2(power), key: 'power' }],
  }];
  const summary: InfoRow[] = [
    { key: 'map', label: tr('pn.map'), value: cur ? `${mapName(cur)} (${base(cur)})` : '—' },
    ...(timeOk ? [{ key: 'time', label: tr('pn.time'), value: fmtTime(time) }] : []),
    ...(diff >= 0 ? [{ key: 'difficulty', label: tr('pn.difficulty'), value: tr(`pn.diff.${diff}`) }] : []),
    ...(player ? [
      { key: 'health', label: tr('pn.health'), value: String(r2(health)) },
      { key: 'power', label: tr('pn.power'), value: String(r2(power)) },
      { key: 'light', label: tr('pn.light'), value: tr(`pn.light.${light}`) },
      { key: 'saves', label: tr('pn.saves'), value: String(player.int('mlStat_NumOfSaves')) },
      ...(pos.length === 3 ? [{ key: 'position', label: tr('pn.position'), value: pos.map(r2).join(', ') }] : []),
    ] : []),
  ];
  const notesDoc: string[] = [];
  if (!data) notesDoc.push(tr('pn.noData'));
  const classes = hplClasses(top);

  const doc: SaveDocument = {
    game: episode,
    format: save.compressed ? 'HPL XML (CRC + zlib)' : 'HPL XML',
    fileName: input.name,
    fileSize: input.bytes.length,
    title: [cur ? mapName(cur) : '', timeOk ? fmtTime(time) : '', diff >= 0 ? tr(`pn.diff.${diff}`) : ''].filter(Boolean).join(' · '),
    summary,
    screenshot: null,
    notes: notesDoc,
    stats,
    lists,
    tables,
    highlights: [
      { label: tr('pn.health'), value: String(Math.round(health)), sub: '/ 100', accent: 'primary' },
      { label: tr('pn.power'), value: String(Math.round(power)), sub: '/ 100' },
      { label: tr('pn.hl.items'), value: String(items.length) },
      { label: tr('pn.hl.notes'), value: String(notes.length), sub: tr('pn.tasks', { n: tasks.length }), accent: 'secondary' },
      { label: tr('pn.hl.maps'), value: String(worlds.length || loaded.length) },
    ],
    metrics: { hours: time / 3600, values: { health, power, items: items.length, notes: notes.length, maps: worlds.length } },
    character: {
      attributes: [],
      values: [
        { key: 'health', label: tr('pn.health'), value: r2(health), min: 0, max: 100, group: tr('pn.values') },
        { key: 'power', label: tr('pn.power'), value: r2(power), min: 0, max: 100, group: tr('pn.values') },
      ],
      rankLists: [],
    },
    diagnostics: [
      { label: tr('pn.diag.xml'), value: tr('pn.diag.xml.v', { root: save.root, top: top.type, n: classes.size }), ok: save.crcOk ?? true },
      { label: tr('pn.diag.episode'), value: tr(`pn.ep.${found ? EP_KEY[found] : 'unknown'}`), ok: found ? true : null },
    ],
    edit: ed.model(input.name, input.bytes),
    extra: {
      penumbra: { episode, map: base(cur), maps: worlds.map((w) => base(w.str('msName'))) },
      hplMap: {
        game: episode, map: hplMapKey(cur), plans, objects: objects[hplMapKey(cur)] ?? [], others: objects,
        visited: Object.fromEntries((worlds.length ? worlds.map((w) => w.str('msName')) : [cur]).filter(Boolean).map((f) => [hplMapKey(f), mapName(f)])),
      } satisfies HplMapExtra,
      addable: catalog.map((d, id) => ({ id, name: d.title ?? d.sub, kind: typeName(d.type), section: d.names[0] ?? d.sub })),
    },
    async snapshot() {
      const entities = hplSnapshotEntities(top);
      entities.unshift({ id: 'header', type: 'header', props: { map: cur, time: r2(time), difficulty: diff } as Record<string, Scalar> });
      return { game: episode, entities };
    },
  };
  return doc;
}
