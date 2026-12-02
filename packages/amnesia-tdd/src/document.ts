// Сейв Amnesia (The Dark Descent, A Machine for Pigs): cLuxSaveGame_SaveData по LuxSavedGameTypes.cpp исходников.
//   mbHardmode (TDD 1.4+), msMapFolder; mMap (cLuxSavedMap) — текущая карта целиком: объекты, переменные, таймеры;
//   mInventory — предметы (ключи названий в категории Inventory языкового файла); mJournal — записки, дневники, задания;
//   mPlayer — здоровье, рассудок и масло (TDD) или заражение (AMFP), огниво, монеты, позиция (mCharBody);
//   mGlobalDataHandler — глобальные переменные; mpSavedMaps — состояние остальных посещённых карт.
// Переменные скриптов хранятся строками (msVal), как их держит игра.
import { getLocale, registerMessages, simpleTable, tr, type InfoRow, type ListBlock, type SaveDocument, type SaveInput, type Scalar } from '@gsrjs/core';
import { hplClasses, hplFieldTable, HplEdits, hplMapKey, hplSnapshotEntities, hplText, parseHplSave, type HplData, type HplMapExtra, type HplMaps, type HplNode } from '@gsrjs/hpl';
import { amAddItem, amObjects } from './world';
import { ENTITY_TYPES, ITEM_TYPES, MESSAGES } from './messages';
import { amItemType as amItemTypeOf } from './world';

registerMessages(MESSAGES);

export type AmnesiaGame = 'amnesia-tdd' | 'amnesia-amfp';

/** Какая игра по полям: заражение и mSoundManager — A Machine for Pigs, рассудок и масло — The Dark Descent. */
export function amnesiaGameOf(top: HplNode): AmnesiaGame | null {
  const p = top.child('mPlayer');
  if (p?.child('mfInfection') || top.child('mSoundManager')) return 'amnesia-amfp';
  if (p?.child('mfSanity') || p?.child('mfLampOil') || top.child('mbHardmode') || top.child('mInsanityHandler')) return 'amnesia-tdd';
  return null;
}

/** Первые байты: XML с <SaveGame> и классом cLuxSaveGame_SaveData. Поле mbHardmode есть только в TDD 1.4+. */
export function amnesiaSniff(head: Uint8Array, game: AmnesiaGame): number {
  const t = new TextDecoder('latin1').decode(head);
  if (!/<SaveGame\b/.test(t) || !/type="cLuxSaveGame_SaveData"/.test(t)) return 0;
  const hard = /name="mbHardmode"/.test(t);
  return game === 'amnesia-tdd' ? (hard ? 70 : 50) : hard ? 0 : 49;
}

const r2 = (n: number) => +n.toFixed(2);
const mtxPos = (m: number[]) => (m.length === 16 ? [m[3]!, m[7]!, m[11]!] : []);
const base = (f: string) => f.replace(/^.*[\\/]/, '').replace(/\.map$/i, '');
const loc = (t: { ru: string; en: string } | undefined, d: string) => (t ? (getLocale() === 'en' ? t.en : t.ru) : d);

export async function openAmnesia(input: SaveInput, game: AmnesiaGame, data: HplData | null, plans: () => Promise<HplMaps | null> = async () => null): Promise<SaveDocument> {
  const save = parseHplSave(input.bytes);
  const top = save.top;
  if (top.type !== 'cLuxSaveGame_SaveData') throw new Error(tr('am.notAmnesia', { top: top.type }));
  const found = amnesiaGameOf(top);
  if (found && found !== game) throw new Error(tr('am.wrongGame', { game: tr(`am.game.${found}`) }));
  const yesNo = (b: boolean) => tr(b ? 'am.yes' : 'am.no');
  const L = (cat: string, e: string) => hplText(data, cat, e);

  const p = top.child('mPlayer'), inv = top.child('mInventory'), j = top.child('mJournal'), map = top.child('mMap');
  const saved = top.child('mpSavedMaps')?.items('mlstMaps') ?? [];
  const mapFile = (m: HplNode) => m.str('msFileName') || m.str('msName');
  const mapName = (m: HplNode) => L('Levels', m.str('msDisplayNameEntry')) ?? L('Levels', base(mapFile(m))) ?? (base(mapFile(m)) || '—');
  const allMaps = [...(map ? [map] : []), ...saved.filter((m) => !map || base(mapFile(m)) !== base(mapFile(map)))];
  const hard = top.child('mbHardmode') ? top.bool('mbHardmode') : null;

  const health = p?.num('mfHealth') ?? 0;
  const pigs = game === 'amnesia-amfp';
  const sanity = p?.num('mfSanity') ?? 0, oil = p?.num('mfLampOil') ?? 0, infection = p?.num('mfInfection') ?? 0;
  const tinder = p?.int('mlTinderboxes') ?? 0, coins = p?.int('mlCoins') ?? 0;
  const pos = p?.child('mCharBody')?.vec('mvPosition') ?? [];
  const completion = (m: HplNode) => {
    const t = m.int('mlTotalCompletionAmount'), c = m.int('mlCurrentCompletionAmount');
    return t ? `${Math.round((c / t) * 100)}% (${c}/${t})` : '';
  };

  const items = inv?.items('mvItems') ?? [];
  const itemName = (it: HplNode) => L('Inventory', it.str('msGameNameEntry')) ?? it.str('msName');
  const notes = j?.items('mvNotes') ?? [];
  const diaries = (j?.items('mvDiaryConts') ?? []).flatMap((c) => c.items('mvDiaries').map((d) => ({ set: c.str('msType'), d })));
  const quests = j?.items('mvQuestNotes') ?? [];
  const gvars = top.child('mGlobalDataHandler')?.items('mlstVars') ?? [];

  const lists: ListBlock[] = [
    {
      id: 'inventory', title: tr('am.inv', { n: items.length }),
      columns: [tr('am.inv.col.name'), tr('am.inv.col.count'), tr('am.inv.col.type'), tr('am.inv.col.amount'), tr('am.inv.col.desc'), tr('am.inv.col.id')],
      rows: items.map((it) => [itemName(it), it.int('mlCount'), loc(ITEM_TYPES[game][it.int('mlType')], String(it.int('mlType'))), it.num('mfAmount') ? r2(it.num('mfAmount')) : '', L('Inventory', it.str('msGameDescEntry')) ?? '', it.str('msName')]),
    },
    {
      id: 'quests', title: tr('am.quests', { n: quests.length }),
      columns: [tr('am.quests.col.name'), tr('am.quests.col.state'), tr('am.inv.col.id')],
      rows: quests.map((q) => [L('Journal', q.str('msTextEntry')) ?? L('Journal', q.str('msNameEntry')) ?? q.str('msName'), tr(q.bool('mbActive') ? 'am.quests.active' : 'am.quests.done'), q.str('msName')]),
    },
    {
      id: 'notes', title: tr('am.notes', { n: notes.length }),
      columns: [tr('am.notes.col.name'), tr('am.notes.col.text')],
      rows: notes.map((n) => [L('Journal', n.str('msNameEntry')) ?? n.str('msNameEntry'), L('Journal', n.str('msTextEntry')) ?? '']),
    },
    {
      id: 'diaries', title: tr('am.diaries', { n: diaries.length }),
      columns: [tr('am.diaries.col.set'), tr('am.notes.col.name'), tr('am.notes.col.text')],
      rows: diaries.map(({ set, d }) => [set, L('Journal', d.str('msNameEntry')) ?? d.str('msNameEntry'), L('Journal', d.str('msTextEntry')) ?? '']),
    },
    {
      id: 'maps', title: tr('am.maps', { n: allMaps.length }),
      columns: [tr('am.maps.col.name'), tr('am.maps.col.file'), tr('am.maps.col.completion'), tr('am.maps.col.vars'), tr('am.maps.col.ents')],
      rows: allMaps.map((m) => [`${mapName(m)}${m === map ? ` ${tr('am.maps.current')}` : ''}`, mapFile(m), completion(m), m.items('mlstVars').length, (m === map ? m.items('mlstEntities') : m.items('mlstFullEntities')).length]),
    },
  ];

  type VarRow = { scope: string; node: HplNode };
  const vars: VarRow[] = [
    ...gvars.map((node) => ({ scope: tr('am.vars.global'), node })),
    ...allMaps.flatMap((m) => m.items('mlstVars').map((node) => ({ scope: mapName(m), node }))),
  ];
  type EntRow = { map: string; node: HplNode };
  const ents: EntRow[] = allMaps.flatMap((m) => (m === map ? m.items('mlstEntities') : m.items('mlstFullEntities')).map((node) => ({ map: mapName(m), node })));
  const entClass = (n: HplNode) => n.type.replace(/^c(Lux)?/, '').replace(/_SaveData$/, '');
  const uniq = (a: string[]) => [...new Set(a)].sort().map((v) => ({ value: v, label: v, count: a.filter((x) => x === v).length }));

  const tables = [
    simpleTable({
      id: 'vars', title: tr('am.vars', { n: vars.length }),
      columns: [{ key: 'scope', title: tr('am.vars.col.scope') }, { key: 'name', title: tr('am.vars.col.name'), mono: true }, { key: 'val', title: tr('am.vars.col.val'), mono: true }],
      items: vars,
      row: (v) => ({ scope: v.scope, name: v.node.str('msName'), val: v.node.str('msVal') }),
      detail: (v) => `${v.scope}\n${v.node.str('msName')} = ${v.node.str('msVal')}`,
      filters: [{ key: 'scope', title: tr('am.filter.map'), options: uniq(vars.map((v) => v.scope)), value: (v) => v.scope }],
    }),
    simpleTable({
      id: 'entities', title: tr('am.ents', { n: ents.length }),
      columns: [
        { key: 'map', title: tr('am.ents.col.map') }, { key: 'cls', title: tr('am.ents.col.class') }, { key: 'kind', title: tr('am.ents.col.kind') },
        { key: 'id', title: tr('am.ents.col.id'), num: true }, { key: 'name', title: tr('am.ents.col.name'), mono: true }, { key: 'file', title: tr('am.ents.col.file'), mono: true },
        { key: 'active', title: tr('am.ents.col.active') }, { key: 'health', title: tr('am.ents.col.health'), num: true }, { key: 'pos', title: tr('am.ents.col.pos'), mono: true },
      ],
      items: ents,
      row: ({ map: m, node: n }) => ({
        map: m, cls: entClass(n), kind: loc(ENTITY_TYPES[n.int('mlEntityType')], String(n.int('mlEntityType'))), id: n.int('mlID'),
        name: n.str('msName'), file: n.str('msFileName'), active: yesNo(n.bool('mbActive', true)),
        health: n.child('mfHealth') ? r2(n.num('mfHealth')) : '', pos: mtxPos(n.vec('m_mtxOnLoadTransform')).map(r2).join(' '),
      }),
      detail: ({ map: m, node: n }) => [`${m} · ${n.type}`, ...n.children.filter((c) => c.tag === 'var').map((c) => `${c.name} = ${String(c.value()).slice(0, 200)}`),
        ...n.children.filter((c) => c.tag === 'container' && c.children.length).map((c) => `${c.name}: ${c.children.length}`)].join('\n'),
      filters: [
        { key: 'map', title: tr('am.filter.map'), options: uniq(ents.map((e) => e.map)), value: (e) => e.map },
        { key: 'cls', title: tr('am.filter.class'), options: uniq(ents.map((e) => entClass(e.node))), value: (e) => entClass(e.node) },
        { key: 'active', title: tr('am.filter.active'), options: [{ value: tr('am.yes'), label: tr('am.yes') }, { value: tr('am.no'), label: tr('am.no') }], value: (_e, r) => String(r.active) },
      ],
    }),
    hplFieldTable(top),
  ];

  const ed = new HplEdits(save);
  if (p) {
    const g = tr('am.edit.player');
    ed.add(p.child('mfHealth'), g, tr('am.health'), { min: 0, max: 100, slider: true });
    ed.add(p.child('mfSanity'), g, tr('am.sanity'), { min: 0, max: 100, slider: true });
    ed.add(p.child('mfLampOil'), g, tr('am.oil'), { min: 0, max: 100, slider: true });
    ed.add(p.child('mfInfection'), g, tr('am.infection'), { min: 0, max: 100, slider: true });
    ed.add(p.child('mlTinderboxes'), g, tr('am.tinderboxes'), { min: 0 });
    ed.add(p.child('mlCoins'), g, tr('am.coins'), { min: 0 });
  }
  ed.add(top.child('mbHardmode'), tr('am.edit.game'), tr('am.hard'));
  for (const it of items) {
    ed.add(it.child('mlCount'), tr('am.edit.items'), itemName(it), { min: 0 });
    if (it.num('mfAmount')) ed.add(it.child('mfAmount'), tr('am.edit.items'), `${itemName(it)}: ${tr('am.inv.col.amount')}`, { min: 0 });
  }
  for (const q of quests) ed.add(q.child('mbActive'), tr('am.edit.quests'), `${L('Journal', q.str('msTextEntry')) ?? L('Journal', q.str('msNameEntry')) ?? q.str('msName')}: ${tr('am.edit.questDone')}`, {}, true);
  const catalog = data?.items ?? [];
  // записки, которых нет в журнале: добавить, как их кладёт cLuxJournal::AddNote
  const haveNotes = new Set(notes.map((n) => n.str('msNameEntry')));
  const noteList = j?.child('mvNotes');
  if (noteList) for (const n of data?.notes ?? []) {
    const nameEntry = `Note_${n.entry}_Name`;
    if (haveNotes.has(nameEntry)) continue;
    const img = `graphics/item/${n.image}`.replace(/\.[a-z0-9]+$/i, '');
    const ext = /\.[a-z0-9]+$/i.exec(n.image)?.[0] ?? '';
    ed.action({ key: `note:${n.entry}`, group: tr('am.edit.notes'), label: L('Journal', nameEntry) ?? n.entry, kind: 'bool', value: 0, hint: n.maps.join(', ') }, (e, v) => {
      if (v !== 1 && v !== '1') return;
      e.append(noteList, { class: 'cLuxNote', kids: [
        { var: 'msNameEntry', type: 4, val: nameEntry }, { var: 'msTextEntry', type: 4, val: `Note_${n.entry}_Text` },
        { var: 'msIconFile', type: 4, val: `${img}_icon${ext}` }, { var: 'msImageFile', type: 4, val: `${img}_large${ext}` },
      ] });
    });
  }
  const objects = amObjects(top, { pigs, items: catalog, itemName: (sub) => L('Inventory', `ItemName_${sub}`) }, ed);
  if (catalog.length && inv?.child('mvItems')) {
    ed.additions([{ key: 'player', label: tr('am.add.inventory') }], () => true, (e, list) => {
      for (const a of list) { const d = catalog[a.id]; if (d) amAddItem(top, e, pigs, d, d.names[0] ?? d.sub, a.count); }
    });
  }
  for (const v of gvars) ed.add(v.child('msVal'), tr('am.edit.gvars'), v.str('msName'));
  for (const m of allMaps) for (const v of m.items('mlstVars')) ed.add(v.child('msVal'), tr('am.edit.mvars'), `${mapName(m)}: ${v.str('msName')}`);

  const values = [
    { key: 'health', label: tr('am.health'), value: r2(health), min: 0, max: 100, group: tr('am.values') },
    ...(pigs ? [{ key: 'infection', label: tr('am.infection'), value: r2(infection), min: 0, max: 100, group: tr('am.values') }]
      : [{ key: 'sanity', label: tr('am.sanity'), value: r2(sanity), min: 0, max: 100, group: tr('am.values') }, { key: 'oil', label: tr('am.oil'), value: r2(oil), min: 0, max: 100, group: tr('am.values') }]),
  ];
  const summary: InfoRow[] = [
    { key: 'map', label: tr('am.map'), value: map ? `${mapName(map)} (${base(mapFile(map))})` : '—' },
    ...(map && completion(map) ? [{ key: 'completion', label: tr('am.completion'), value: completion(map) }] : []),
    ...(hard !== null ? [{ key: 'hard', label: tr('am.hard'), value: yesNo(hard) }] : []),
    ...values.map((v) => ({ key: v.key, label: v.label, value: String(v.value) })),
    ...(p ? [
      ...(!pigs ? [{ key: 'tinderboxes', label: tr('am.tinderboxes'), value: String(tinder) }] : []),
      ...(coins ? [{ key: 'coins', label: tr('am.coins'), value: String(coins) }] : []),
      { key: 'lantern', label: tr('am.lantern'), value: tr(p.bool('mbLanternOn') ? 'am.lantern.on' : 'am.lantern.off') },
      ...(pos.length === 3 ? [{ key: 'position', label: tr('am.position'), value: pos.map(r2).join(', ') }] : []),
    ] : []),
    ...(map?.str('msCheckPointName') ? [{ key: 'checkpoint', label: tr('am.checkpoint'), value: map.str('msCheckPointName') }] : []),
  ];
  const classes = hplClasses(top);
  const doneQuests = quests.filter((q) => !q.bool('mbActive')).length;

  const doc: SaveDocument = {
    game,
    format: save.compressed ? 'HPL2 XML (CRC + zlib)' : 'HPL2 XML',
    fileName: input.name,
    fileSize: input.bytes.length,
    title: [map ? mapName(map) : '', hard ? tr('am.hard') : ''].filter(Boolean).join(' · ') || input.name,
    summary,
    screenshot: null,
    notes: data ? [] : [tr('am.noData')],
    stats: [{ id: 'player', title: tr('am.values'), bars: true, items: values.map((v) => ({ name: v.label, value: v.value, key: v.key })) }],
    lists,
    tables,
    highlights: [
      { label: tr('am.health'), value: String(Math.round(health)), sub: '/ 100', accent: 'primary' },
      ...(pigs ? [] : [{ label: tr('am.sanity'), value: String(Math.round(sanity)), sub: '/ 100' }, { label: tr('am.oil'), value: String(Math.round(oil)), sub: `/ 100 · ${tr('am.tinderboxes')} ${tinder}` }]),
      { label: tr('am.hl.items'), value: String(items.length) },
      { label: tr('am.hl.journal'), value: String(notes.length + diaries.length), sub: tr('am.hl.journalSub', { n: notes.length + diaries.length, q: quests.length }), accent: 'secondary' },
      { label: tr('am.hl.maps'), value: String(allMaps.length) },
    ],
    metrics: { hours: 0, values: { health, sanity, oil, infection, tinderboxes: tinder, items: items.length, quests: quests.length, questsDone: doneQuests, maps: allMaps.length } },
    character: { attributes: [], values, rankLists: [] },
    diagnostics: [
      { label: tr('am.diag.xml'), value: tr('am.diag.xml.v', { root: save.root, top: top.type, n: classes.size }), ok: true },
      ...(save.compressed ? [{ label: tr('am.diag.crc'), value: yesNo(!!save.crcOk), ok: !!save.crcOk }] : []),
      { label: tr('am.diag.variant'), value: found ? tr(`am.game.${found}`) : '—', ok: found ? true : null },
    ],
    edit: ed.model(input.name, input.bytes),
    extra: {
      amnesia: { game, map: map ? base(mapFile(map)) : '', maps: allMaps.map((m) => base(mapFile(m))) },
      hplMap: {
        game, map: map ? hplMapKey(mapFile(map)) : '', plans, objects,
        visited: Object.fromEntries(allMaps.map((m) => [hplMapKey(mapFile(m)), mapName(m)])),
      } satisfies HplMapExtra,
      addable: catalog.map((d, id) => ({ id, name: L('Inventory', `ItemName_${d.sub}`) ?? d.sub, kind: loc(ITEM_TYPES[game][amItemTypeOf(pigs, d.type)], String(d.type)), section: d.names[0] ?? d.sub })),
    },
    async snapshot() {
      const entities = hplSnapshotEntities(top);
      entities.unshift({ id: 'header', type: 'header', props: { map: map ? mapFile(map) : '', hard } as Record<string, Scalar> });
      return { game, entities };
    },
  };
  return doc;
}
