// Сохранение VTMB (.sav) → SaveDocument: персонаж, задания, опыт, инвентарь, переменные G; правка характеристик,
// количества предметов и переменных G (меняется только .HL1 текущей карты, остальные файлы копируются как есть).
import {
  createEditModel, hex8, hexdump, sha256, simpleTable, tr,
  type EditFieldDef, type ListBlock, type SaveDocument, type SaveInput, type Scalar, type SnapshotEntity, type StatGroup,
} from '@gsrjs/core';
import { entityBlocks, f32, fieldInt, fieldStr, Hl1Editor, i32, parseHl1, parseSav, writeSav, type Entity, type Field, type Hl1 } from './format';
import { readPyDict, writePyDict, type PyDict, type PyValue } from './pickle';
import { txt, vtmbData, type VtmbData } from './data';
import { ABILITIES, ATTRIBUTES, DISCIPLINES, mapObjects, readPlayer, type VtmbObject, statField, VALUES, type StatKind, type VtmbPlayer } from './player';

const latin1 = new TextDecoder('latin1');
/** Внутренние имена характеристик в stats.txt, где они отличаются от имён в сейве. */
const STAT_ALIAS: Record<string, string> = { intimidate: 'intimidation', computers: 'computer' };
const STAT_EN: Record<string, string> = { blood_healing: 'Blood Healing', corpus_vampirus: 'Blood Buff', bloodpool_max: 'Blood Pool Max', max_health: 'Max Health', armor_rating: 'Armor Rating', academics: 'Academics' };

/** Данные для вкладок интерфейса (doc.extra.vtmb). */
export interface VtmbExtra { player: { name: string; clan: number; female: boolean } | null; map: string; maps: string[]; objects(map: string): VtmbObject[]; itemName(cls: string): string; itemDesc(cls: string): string }

const pyText = (v: PyValue) => (v === null ? 'None' : typeof v === 'object' ? String(v.float) : String(v));

export async function openVtmb(input: SaveInput): Promise<SaveDocument> {
  const s = parseSav(input.bytes);
  const data: VtmbData | null = await vtmbData();
  const cur = s.files.find((f) => f.name.toLowerCase() === `${s.mapName.toLowerCase()}.hl1`) ?? s.files.find((f) => /\.hl1$/i.test(f.name));
  if (!cur) throw new Error('VTMB: в сохранении нет состояния карты (.HL1)');
  const h = parseHl1(cur.data);
  const p = readPlayer(h);
  const objCache = new Map<string, VtmbObject[]>();
  const pyDicts: (PyDict | null)[] = h.python.map((c) => readPyDict(h.rest.subarray(c.at, c.at + c.size)));
  const G = pyDicts[0] ?? null;

  const statName = (key: string) => {
    const st = data?.stats[STAT_ALIAS[key] ?? key];
    const t = tr(`vt.stat.${key}`);
    if (t !== `vt.stat.${key}`) return t;
    return txt(st, STAT_EN[key] ?? key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()));
  };
  const mapName = (m: string) => txt(data?.maps[m.toLowerCase()], m);
  const itemName = (cls: string) => txt(data?.items[cls]?.name, cls);
  const clan = p?.stat('attribute', 'clan').cur ?? 0;
  const clanData = data?.clans[clan];
  const clanName = clanData && clan > 1 && txt(clanData.name) ? txt(clanData.name) : tr(`vt.clan.${clan}`) !== `vt.clan.${clan}` ? tr(`vt.clan.${clan}`) : tr('vt.clan.n', { n: clan });
  /** Эффект «history (…)» / «clan (…)» → название и описание. */
  const effectInfo = (e: string): { name: string; desc: string } => {
    const k = e.toLowerCase().trim(), hi = data?.histories[k];
    if (hi) return { name: txt(hi.name, e), desc: txt(hi.desc) };
    const cm = k.match(/^clan \((.+)\)$/), cd = cm ? data?.clans.find((c) => c.id.toLowerCase() === cm[1]) : undefined;
    if (cd) return { name: `${tr('vt.clan')}: ${txt(cd.name, cm![1]!)}`, desc: txt(cd.desc) };
    return { name: e, desc: '' };
  };
  const history = p?.effects.find((e) => /^history /i.test(e));
  const played = s.comment.match(/(\d+:\d\d)\s*$/)?.[1] ?? '';
  const V = (k: string) => p?.stat('attribute', k).cur ?? 0;

  // ---------- характеристики
  const stats: StatGroup[] = [];
  const groups: [StatKind, readonly string[], string][] = [['attribute', ATTRIBUTES, 'vt.attributes'], ['ability', ABILITIES, 'vt.abilities'], ['discipline', DISCIPLINES, 'vt.disciplines']];
  if (p) {
    for (const [kind, keys, title] of groups) {
      const items = keys
        .filter((k) => kind !== 'ability' || k !== 'security' || p.fields.has(statField(kind, k, false)) || p.fields.has(statField(kind, k, true)))
        .map((k) => { const v = p.stat(kind, k); return { name: statName(k), value: Math.max(0, v.cur), key: `${kind}:${k}`, hint: v.cur < 0 ? tr('vt.disc.none') : v.base !== v.cur ? tr('vt.baseHint', { b: v.base }) : undefined }; });
      stats.push({ id: kind, title: tr(title), items, bars: true });
    }
    stats.push({ id: 'values', title: tr('vt.values'), items: VALUES.map((k) => ({ name: statName(k), value: V(k), key: `value:${k}` })) });
  }

  // ---------- списки
  const quests = p?.quests ?? [];
  // idxState — номер стадии по порядку в quests_*.txt (не её ID)
  const questState = (q: { title: string; state: number }) => {
    const e = Object.entries(data?.quests[q.title]?.states ?? {}).sort((a, b) => Number(a[0]) - Number(b[0]))[q.state];
    return e ? { id: e[0], ...e[1] } : null;
  };
  const questRow = (q: { title: string; state: number }) => {
    const d = data?.quests[q.title], st = questState(q);
    const status = st ? tr(`vt.status.${st.type}`) !== `vt.status.${st.type}` ? tr(`vt.status.${st.type}`) : st.type : '';
    return [txt(d?.name, q.title), st?.id ?? q.state, status, txt(st?.text)] as Scalar[];
  };
  const doneQuests = quests.filter((q) => questState(q)?.type === 'success').length;
  const lists: ListBlock[] = [];
  if (p) {
    lists.push({ id: 'quests', title: tr('vt.quests', { n: quests.length }), columns: [tr('vt.quests.col.name'), tr('vt.quests.col.state'), tr('vt.quests.col.status'), tr('vt.quests.col.text')], rows: quests.map(questRow), ordered: true });
    const inv = p.items.filter((i) => i.classname !== 'weapon_physcannon' && i.classname !== 'item_w_unarmed');
    lists.push({ id: 'inventory', title: tr('vt.inv', { n: inv.length }), columns: [tr('vt.inv.name'), tr('vt.inv.count'), tr('vt.inv.type'), tr('vt.inv.worth'), tr('vt.inv.ammo'), tr('vt.inv.desc')],
      rows: inv.map((i) => [itemName(i.classname), i.count, data?.items[i.classname]?.type ?? '', data?.items[i.classname]?.worth ?? null, i.ammo, txt(data?.items[i.classname]?.desc)]) });
    lists.push({ id: 'exp', title: tr('vt.exp', { n: p.exp.length }), columns: [tr('vt.exp.col'), tr('vt.exp.amount')],
      rows: p.exp.map((x) => { const e = data?.xp[x]; return [txt(e?.text, x), e ? Math.floor(e.amount / 100) : null]; }) });
    if (p.effects.length) lists.push({ id: 'effects', title: tr('vt.effects', { n: p.effects.length }), columns: [tr('vt.effect'), tr('vt.effect.desc')], rows: p.effects.map((x) => { const i = effectInfo(x); return [i.name, i.desc]; }) });
    // почта: письма терминалов с флагами из сейва (порядок — как в файле терминала Unofficial Patch, иначе оригинала)
    const mailRows: Scalar[][] = [];
    for (const m of p.emails) {
      const term = data?.terminals[m.terminal.toLowerCase()], list = term?.up ?? term?.orig ?? [];
      list.forEach((e, i) => { if (m.flags[i]) mailRows.push([m.terminal, e.sender, e.subject, e.body]); });
      if (!list.length) mailRows.push([m.terminal, '', tr('vt.mail.unknown', { n: m.flags.filter(Boolean).length }), '']);
    }
    if (p.emails.length) lists.push({ id: 'mail', title: tr('vt.mail', { n: mailRows.length }), columns: [tr('vt.mail.terminal'), tr('vt.mail.from'), tr('vt.mail.subject'), tr('vt.mail.body')], rows: mailRows, note: tr('vt.mail.note') });
  }
  pyDicts.forEach((d, i) => { if (d) lists.push({ id: i ? `python${i}` : 'globals', title: i ? tr('vt.globals2', { i, n: d.length }) : tr('vt.globals', { n: d.length }), columns: [tr('vt.var'), tr('vt.value')], rows: [...d].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => [k, pyText(v)]) }); });
  lists.push({ id: 'maps', title: tr('vt.mapsList', { n: s.files.length }), columns: [tr('vt.mapsList.file'), tr('vt.map'), tr('vt.mapsList.size')],
    rows: s.files.map((f) => [f.name, mapName(f.name.replace(/\.hl\d$/i, '')), Math.round(f.size / 102.4) / 10]) });

  // ---------- таблица сущностей
  const pid = p?.entity.id ?? -2;
  const entInfo = (e: Entity) => {
    const ff = new Map<string, Field>();
    for (const b of entityBlocks(h, e)) for (const f of b.fields) if (!ff.has(f.name)) ff.set(f.name, f);
    return ff;
  };
  const info = new Map<number, { name: string; pos: string; owner: number }>();
  const infoOf = (e: Entity) => {
    let r = info.get(e.id);
    if (!r) {
      const ff = e.size ? entInfo(e) : new Map<string, Field>(), o = ff.get('m_vecAbsOrigin') ?? ff.get('m_vecOrigin');
      r = { name: fieldStr(h, ff.get('m_iName')), pos: o && o.size === 12 ? [0, 4, 8].map((k) => f32(h.rest, o.at + k).toFixed(0)).join(', ') : '', owner: fieldInt(h, ff.get('m_hOwner') ?? ff.get('m_hOwnerEntity'), -1) };
      info.set(e.id, r);
    }
    return r;
  };
  const kindOf = (e: Entity) => (infoOf(e).owner === pid && pid >= 0 ? 'mine' : /^npc_/i.test(e.classname) ? 'npc' : /^(item_|weapon_)/.test(e.classname) ? 'item' : 'other');
  const describe = (f: Field): string => {
    const v = h.rest.subarray(f.at, f.at + f.size);
    if (f.size === 4) { const n = i32(h.rest, f.at), x = f32(h.rest, f.at); return `${n}${Math.abs(x) > 1e-4 && Math.abs(x) < 1e7 && !Number.isInteger(n / 65536) ? ` (${+x.toFixed(4)})` : ''}`; }
    if (f.size === 1) return String(v[0]);
    if (f.size === 12) return [0, 4, 8].map((k) => +f32(h.rest, f.at + k).toFixed(3)).join(', ');
    const str = latin1.decode(v).replace(/\0+$/, '');
    if (/^[\x20-\x7e]+$/.test(str)) return `"${str}"`;
    return `[${f.size} B] ${[...v.subarray(0, 24)].map((b) => b.toString(16).padStart(2, '0')).join(' ')}${f.size > 24 ? ' …' : ''}`;
  };
  const table = simpleTable<Entity>({
    id: 'entities', title: tr('vt.table'),
    columns: [{ key: 'id', title: tr('vt.col.id'), num: true }, { key: 'cls', title: tr('vt.col.class') }, { key: 'name', title: tr('vt.col.name') }, { key: 'pos', title: tr('vt.col.pos'), mono: true }, { key: 'owner', title: tr('vt.col.owner'), num: true }, { key: 'size', title: tr('vt.col.size'), num: true }],
    items: h.entities.filter((e) => e.size),
    search: ['id', 'cls', 'name'],
    row: (e) => { const i = infoOf(e); return { id: e.id, cls: e.classname, name: i.name, pos: i.pos, owner: i.owner >= 0 ? i.owner : '—', size: e.size }; },
    detail: (e) => {
      const lines = [`${e.classname} #${e.id} @${hex8(h.base + e.location)} (${e.size} B)`];
      for (const b of entityBlocks(h, e)) { lines.push(`\n[${b.cls}]`); for (const f of b.fields) lines.push(`  ${f.name} = ${describe(f)}`); }
      return lines.join('\n') + `\n\n${hexdump(h.rest.subarray(h.base + e.location, h.base + e.location + e.size), 256)}`;
    },
    filters: [{ key: 'kind', title: tr('vt.filter.kind'), kind: 'select', options: (['mine', 'npc', 'item', 'other'] as const).map((k) => ({ value: k, label: tr(`vt.kind.${k}`) })), value: (e) => kindOf(e) }],
  });

  // ---------- правка
  const fields: EditFieldDef[] = [];
  if (p) {
    const hint = tr('vt.edit.statHint');
    for (const [kind, keys, title] of groups) for (const k of keys) {
      if (kind === 'ability' && k === 'security' && !p.fields.has(statField(kind, k, false))) continue;
      const v = p.stat(kind, k);
      fields.push({ key: `${kind}:${k}`, group: tr(`vt.edit.${title.slice(3)}`), label: statName(k), kind: 'int', value: v.cur, min: kind === 'discipline' ? -1 : 0, max: 10, slider: true, step: 1, hint: kind === 'discipline' ? `${hint} ${tr('vt.edit.discHint')}` : hint });
    }
    const lim: Record<string, [number, number]> = { experience: [0, 99999], humanity: [0, 10], bloodpool: [0, 99], bloodpool_max: [0, 99], generation: [4, 15], max_health: [1, 9999] };
    for (const k of Object.keys(lim)) fields.push({ key: `value:${k}`, group: tr('vt.edit.values'), label: statName(k), kind: 'int', value: V(k), min: lim[k]![0], max: lim[k]![1], hint: tr('vt.edit.statHint') });
    for (const it of p.items) if (it.countField && it.countField.size === 4) fields.push({ key: `item:${it.entity.id}`, group: tr('vt.edit.items'), label: `${itemName(it.classname)} #${it.entity.id}`, kind: 'int', value: it.count, min: 1, max: 9999 });
  }
  if (G) for (const [k, v] of G) {
    if (typeof v === 'number') fields.push({ key: `g:${k}`, group: tr('vt.edit.globals'), label: k, kind: 'int', value: v, hint: tr('vt.edit.gHint') });
    else if (typeof v === 'string') fields.push({ key: `g:${k}`, group: tr('vt.edit.globals'), label: k, kind: 'string', value: v, maxLength: 200, hint: tr('vt.edit.gHint') });
  }

  const build = async (values: Record<string, string | number>, changed: Set<string>): Promise<Uint8Array> => {
    const h2 = parseHl1(cur.data), p2 = readPlayer(h2), ed = new Hl1Editor(h2, cur.data);
    const setStat = (pl: VtmbPlayer, kind: StatKind, key: string, v: number) => {
      for (const c of [false, true]) {
        const name = statField(kind, key, c), r = pl.fields.get(name);
        if (r) ed.setInt(r.field, v);
        else if (v !== 0 && pl.statBlock) ed.addInt(pl.entity, pl.statBlock, name, v);
      }
    };
    let gChanged = false;
    const g2: PyDict | null = G ? G.map(([k, v]) => [k, v]) : null;
    for (const key of changed) {
      const [kind, k] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)], v = values[key]!;
      if (kind === 'g' && g2) { const e = g2.find((x) => x[0] === k); if (e) { e[1] = typeof e[1] === 'number' ? Number(v) : String(v); gChanged = true; } continue; }
      if (!p2) throw new Error(tr('vt.edit.noPlayer'));
      if (kind === 'attribute' || kind === 'ability' || kind === 'discipline') setStat(p2, kind, k, Number(v));
      else if (kind === 'value') setStat(p2, 'attribute', k, Number(v));
      else if (kind === 'item') { const it = p2.items.find((x) => x.entity.id === Number(k)); if (it?.countField) ed.setInt(it.countField, Number(v)); }
    }
    if (gChanged && g2) ed.setPython(0, writePyDict(g2));
    return writeSav(s, new Map([[cur.name, ed.build()]]));
  };

  const notes: string[] = [];
  if (!data) notes.push(tr('vt.noData'));
  if (!p) notes.push(tr('vt.noPlayer'));
  else if (p.money === null) notes.push(tr('vt.note.money'));

  const xp = V('experience'), hum = V('humanity'), blood = V('bloodpool'), bmax = V('bloodpool_max');
  const inv = p?.items.filter((i) => i.classname !== 'weapon_physcannon' && i.classname !== 'item_w_unarmed') ?? [];
  const doc: SaveDocument = {
    game: 'vtmb',
    format: `JSAV v${s.version}`,
    fileName: input.name,
    fileSize: input.bytes.length,
    title: [p?.name, p ? clanName : '', mapName(s.mapName), played].filter(Boolean).join(' · '),
    summary: [
      ...(p ? [
        { key: 'name', label: tr('vt.name'), value: p.name },
        { key: 'clan', label: tr('vt.clan'), value: clanName },
        ...(history ? [{ key: 'history', label: tr('vt.history'), value: effectInfo(history).name }] : []),
        { key: 'gender', label: tr('vt.gender'), value: tr(p.female ? 'vt.female' : 'vt.male') },
        { key: 'health', label: tr('vt.health'), value: `${p.health} / ${p.maxHealth}` },
        ...(p.money !== null ? [{ key: 'money', label: tr('vt.money'), value: String(p.money) }] : []),
      ] : []),
      { key: 'map', label: tr('vt.map'), value: `${mapName(s.mapName)} (${s.mapName})` },
      { key: 'played', label: tr('vt.played'), value: played || '—' },
      { key: 'saveName', label: tr('vt.saveName'), value: s.userName || '—' },
      { key: 'maps', label: tr('vt.maps'), value: String(s.files.filter((f) => /\.hl1$/i.test(f.name)).length) },
      { key: 'entities', label: tr('vt.entities'), value: String(h.entities.filter((e) => e.size).length) },
      { key: 'format', label: tr('vt.format'), value: tr('vt.format.v', { v: s.version, n: s.files.length }) },
    ],
    screenshot: null,
    notes,
    stats,
    lists,
    tables: [table],
    ...(p ? {
      highlights: [
        { label: tr('vt.hl.level'), value: String(xp), sub: tr('vt.hl.xp'), accent: 'primary' as const },
        { label: tr('vt.hl.humanity'), value: String(hum), sub: '/ 10' },
        { label: tr('vt.hl.blood'), value: `${blood}`, sub: `/ ${bmax}` },
        { label: tr('vt.hl.quests'), value: String(quests.length), sub: tr('vt.hl.questsSub', { d: doneQuests, n: quests.length }), accent: 'secondary' as const },
        { label: tr('vt.hl.items'), value: String(inv.length) },
      ],
      metrics: { hours: played ? Number(played.split(':')[0]) + Number(played.split(':')[1]) / 60 : 0, values: { experience: xp, humanity: hum, quests: quests.length, questsDone: doneQuests } },
      character: {
        attributes: ATTRIBUTES.map((k) => ({ key: k, label: statName(k), value: p.stat('attribute', k).cur })),
        values: [
          { key: 'experience', label: statName('experience'), value: xp, group: tr('vt.values') },
          { key: 'humanity', label: statName('humanity'), value: hum, min: 0, max: 10, group: tr('vt.values') },
          { key: 'bloodpool', label: statName('bloodpool'), value: blood, min: 0, max: bmax || undefined, group: tr('vt.values') },
          { key: 'health', label: tr('vt.health'), value: p.health, min: 0, max: p.maxHealth || undefined, group: tr('vt.values') },
          { key: 'generation', label: statName('generation'), value: V('generation'), group: tr('vt.values') },
        ],
        rankLists: [],
      },
    } : {}),
    diagnostics: [
      { label: tr('vt.diag.container'), value: tr('vt.diag.container.v', { n: s.files.length }), ok: true },
      { label: tr('vt.diag.hl1'), value: tr('vt.diag.hl1.v', { e: h.entities.length, s: h.sections.map((x) => x.name).join('/'), p: h.python.length }), ok: !!p },
      { label: tr('vt.diag.python'), value: G ? tr('vt.diag.python.v', { n: G.length }) : tr('vt.diag.python.bad'), ok: !!G },
    ],
    edit: fields.length ? createEditModel({ fields, original: input.bytes, fileName: input.name.replace(/(\.\w+)$/, '_edited$1'), build }) : undefined,
    extra: { vtmb: {
      player: p ? { name: p.name, clan, female: p.female } : null,
      map: s.mapName.toLowerCase(),
      /** Карты, состояние которых есть в сейве. */
      maps: s.files.filter((f) => /\.hl1$/i.test(f.name)).map((f) => f.name.replace(/\.hl1$/i, '').toLowerCase()),
      objects: (map: string): VtmbObject[] => {
        let r = objCache.get(map);
        if (!r) {
          const f = s.files.find((x) => x.name.toLowerCase() === `${map}.hl1`);
          r = f ? mapObjects(f === cur ? h : parseHl1(f.data)) : [];
          objCache.set(map, r);
        }
        return r;
      },
      itemName,
      itemDesc: (cls: string) => txt(data?.items[cls]?.desc),
    } satisfies VtmbExtra },
    async snapshot() {
      const entities: SnapshotEntity[] = [{ id: 'header', type: 'header', props: { map: s.mapName, comment: s.comment, files: s.files.length } }];
      if (p) {
        const props: Record<string, Scalar> = {};
        for (const [kind, keys] of groups) for (const k of keys) props[`${kind}.${k}`] = p.stat(kind, k).cur;
        for (const k of VALUES) props[k] = V(k);
        entities.push({ id: 'player', type: 'player', props: { name: p.name, health: p.health, ...props } });
        for (const q of quests) entities.push({ id: `quest:${q.title}`, type: 'quest', props: { state: q.state } });
        for (const it of p.items) entities.push({ id: `item:${it.classname}#${it.entity.id}`, type: 'item', props: { count: it.count } });
      }
      if (G) for (const [k, v] of G) entities.push({ id: `g:${k}`, type: 'global', props: { value: pyText(v) } });
      for (const f of s.files) entities.push({ id: `file:${f.name}`, type: 'file', props: { size: f.size }, payload: await sha256(f.data), payloadSize: f.size });
      return { game: 'vtmb', entities };
    },
  };
  return doc;
}
export type { Hl1 };
