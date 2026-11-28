// Сейв Fallout 3 / New Vegas (.fos) → SaveDocument (только чтение). Общий для обеих игр: New Vegas отличается языком в заголовке.
import { createEditModel, getLocale, hex, hex8, imageFromPixels, sha256, tr, type ChallengeState, type QuestState, type ReputationState, type SaveDocument, type SaveInput, type SnapshotEntity } from '@gsrjs/core';
import {
  changeFormEntities, changeFormTable, globalList, loadNames, NameDB, NAME_LANGUAGES, pluginLists, resolveRef, WANT_FO, type ChangeFormRow,
} from '@gsrjs/esp';
import { isFos, parseFos, readFosMiscStats } from './fos';
import { playtimeHours, readFosLocation } from './location';
import { STAT_GROUPS, STAT_INFO } from './stats';
import { AV, readActorValues, readInventory, readRankLists, readSkillPoints, SKILLS, readSpecial, xpForLevel } from './player';
import { cfTypeNameFnv } from './cftypes';
import { readChallenge, readQuest, readReputation } from './quests';
import { fosEditModel } from './edit';


/** Блоки global data Fallout 3 / New Vegas (9–11 есть только у New Vegas, назначение пока не разобрано). */
const GLOBAL_TYPES: Record<number, string> = { 0: 'Misc Stats', 1: 'Player Location', 2: 'TES', 3: 'Global Variables', 4: 'Created Objects', 5: 'Effects', 6: 'Weather', 7: 'Audio', 8: 'SkyCells', 1000: 'Interface?' };

/** Ступени кармы New Vegas. */
const karmaTier = (k: number) => (k <= -750 ? 'pl.karma.vevil' : k <= -250 ? 'pl.karma.evil' : k < 250 ? 'pl.karma.neutral' : k < 750 ? 'pl.karma.good' : 'pl.karma.vgood');

const safe = <T>(fn: () => T): T | null => { try { return fn(); } catch { return null; } };

/**
 * Fallout 3 или New Vegas по первым байтам: после версии (смещение 19) у FO3 сразу ширина скриншота и «|»,
 * у New Vegas — 64 байта языка. Только подсказка: точно решает разбор заголовка.
 */
export function fosGuess(head: Uint8Array): 'fallout3' | 'falloutnv' | null {
  if (head.length < 25 || !isFos(head)) return null;
  return head[19] === 0x7c && head[24] === 0x7c ? 'fallout3' : 'falloutnv';
}

/** Разобрать сейв. game — какая игра открывает: сейв другой из двух игр — ошибка. */
export async function openFos(input: SaveInput, game: 'fallout3' | 'falloutnv'): Promise<SaveDocument> {
  const s = parseFos(input.bytes), h = s.header, f = s.flt, dg = s.diag;
  if ((s.gameId === 'fnv') !== (game === 'falloutnv')) throw new Error(tr(game === 'fallout3' ? 'fos.err.notFo3' : 'fos.err.notFnv'));
  const rows: ChangeFormRow[] = s.changeForms.map((c, i) => ({ i, c, id: resolveRef(c.refRaw, s.formIDs) }));
  const typeName = s.gameId === 'fnv' ? cfTypeNameFnv : (t: number) => String(t);
  let db: NameDB | null = null;
  const table = changeFormTable(rows, typeName, () => db);
  const g0 = s.global1.find((g) => g.type === 0);
  const stats = (g0 && safe(() => readFosMiscStats(g0.data, s.gameId === 'fnv'))) || [];
  const player = rows.find((r) => r.id === 0x14);
  const lang = getLocale();
  const stat = (k: string) => stats.find((m) => m.name === k)?.value ?? 0;
  const g1 = s.global1.find((g) => g.type === 1);
  const loc = g1 ? safe(() => readFosLocation(g1.data, s.formIDs)) : null;
  // Маркеры карты: changeForm REFR с флагом 0x80000000 и доп. данными «маркер» (0x2c) в конце: «… | 2c | флаги |».
  // Флаги маркера: 1 — виден на карте (о месте известно), 2 — открыт (можно быстро переместиться).
  // Сверено со счётчиком игры «Locations Discovered» на 38 сейвах.
  const visited: number[] = [], known: number[] = [];
  for (const r of rows) {
    if (!(r.c.flags & 0x80000000)) continue;
    const d = r.c.data, n = d.length, mf = n >= 4 && d[n - 4] === 0x2c && d[n - 3] === 0x7c && d[n - 1] === 0x7c ? d[n - 2]! : null;
    if (mf === null || mf & 2) visited.push(r.id);
    else if (mf & 1) known.push(r.id);
  }
  const npc = rows.find((r) => r.id === 0x7);
  const av = player ? safe(() => readActorValues(player.c.data)) : null;
  const special = npc ? safe(() => readSpecial(npc.c.data, h.playerName)) : null;
  const inv = player ? safe(() => readInventory(player.c.data, s.formIDs, av ? av.offset + 1160 : 0)) : null;
  const character = special || av ? {
    attributes: (['strength', 'perception', 'endurance', 'charisma', 'intelligence', 'agility', 'luck'] as const).map((k, i) => ({
      key: k, label: tr(`pl.${k}`), value: special?.[i] ?? 0,
      mod: av ? Math.round(av.temp[AV[k]]! + av.damage[AV[k]]!) || undefined : undefined,
    })),
    values: av ? [
      { key: 'level', label: tr('pl.level'), value: h.level, group: 'progress' },
      { key: 'xp', label: tr('pl.xp'), value: Math.round(av.perm[AV.xp]!), min: xpForLevel(h.level), max: xpForLevel(h.level + 1), group: 'progress', text: tr('pl.xpNext', { n: xpForLevel(h.level + 1) - Math.round(av.perm[AV.xp]!), l: h.level + 1 }) },
      { key: 'karma', label: tr('pl.karma'), value: Math.round(av.perm[AV.karma]!), min: -1000, max: 1000, group: 'progress', text: tr(karmaTier(av.perm[AV.karma]!)) },
      { key: 'rads', label: tr('pl.rads'), value: Math.round(av.damage[AV.rads]!), max: 1000, group: 'needs' },
      { key: 'dehydration', label: tr('pl.dehydration'), value: Math.round(av.damage[AV.dehydration]!), max: 1000, group: 'needs' },
      { key: 'hunger', label: tr('pl.hunger'), value: Math.round(av.damage[AV.hunger]!), max: 1000, group: 'needs' },
      { key: 'sleep', label: tr('pl.sleep'), value: Math.round(av.damage[AV.sleep]!), max: 1000, group: 'needs' },
      ...(['head', 'torso', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as const).map((k) => ({ key: k, label: tr(`pl.${k}`), value: Math.max(0, Math.round(100 + av.damage[AV[k]]!)), max: 100, group: 'limbs' })),
    ] : [],
    rankLists: player ? readRankLists(player.c.data, s.formIDs) : [],
    skills: special && av ? skillsOf(special, av, player ? safe(() => readSkillPoints(player.c.data)) : null) : undefined,
  } : undefined;
  const editDef = safe(() => fosEditModel(input.bytes, s, rows, input.name));
  const doc: SaveDocument = {
    game,
    edit: editDef ? createEditModel(editDef) : undefined,
    format: `FOS ${hex(h.version)}`,
    fileName: input.name,
    fileSize: input.bytes.length,
    title: `${h.playerName} — ${tr('sum.level')} ${h.level}, ${h.location}`,
    summary: [
      { key: 'character', label: tr('sum.character'), value: `${h.playerName} — ${h.playerTitle}` },
      { key: 'level', label: tr('sum.level'), value: String(h.level) },
      { key: 'location', label: tr('sum.location'), value: h.location },
      { key: 'playtime', label: tr('sum.playtime'), value: h.playtime },
      { key: 'saveNumber', label: tr('sum.saveNumber'), value: String(h.saveNumber) },
      { key: 'version', label: tr('sum.version'), value: hex(h.version) + (h.language ? ', ' + tr('sum.language', { l: h.language }) : '') },
      { key: 'screenshot', label: tr('sum.screenshot'), value: `${h.width}×${h.height}` },
    ],
    screenshot: imageFromPixels(s.shot.data, s.shot.w, s.shot.h, 3),
    notes: s.gameId === 'fnv' ? [] : [tr('fos.note')],
    stats: STAT_GROUPS.map((g) => ({
    id: g.id, title: g[lang], bars: g.id !== 'games' || stats.some((m) => STAT_INFO[m.name]?.group === 'games' && m.value > 0),
    items: stats.filter((m) => (STAT_INFO[m.name]?.group ?? 'social') === g.id).map((m) => ({ key: m.name, name: STAT_INFO[m.name]?.[lang] ?? m.name, value: m.value, hint: m.name })),
  })).filter((g) => g.items.length),
  highlights: [
    { label: tr('fos.hl.locations'), value: String(stat('Locations Discovered')), sub: tr('fos.hl.quests', { n: stat('Quests Completed') }), accent: 'secondary' },
    { label: tr('fos.hl.kills'), value: String(stat('Total Things Killed') || stat('People Killed') + stat('Creatures Killed')), sub: tr('fos.hl.killsSub', { p: stat('People Killed'), c: stat('Creatures Killed') }) },
    { label: tr('fos.hl.level'), value: String(h.level), sub: h.playerTitle },
    ...(inv?.items.some((i) => i.id === 0xf) ? [{ label: tr('fos.hl.caps'), value: String(inv.items.find((i) => i.id === 0xf)!.count), sub: tr('fos.hl.items', { n: inv.items.length }) }] : []),
    { label: tr('fos.hl.time'), value: tr('fos.hl.timeV', { h: Math.floor(playtimeHours(h.playtime)), m: String(Math.floor((playtimeHours(h.playtime) % 1) * 60)).padStart(2, '0') }), sub: tr('fos.hl.save', { n: h.saveNumber }) },
  ],
  position: loc ? { world: loc.world, cell: loc.cell, interior: loc.interior, x: loc.x, y: loc.y, z: loc.z, place: h.location } : undefined,
  visited,
  known,
  loadOrder: s.plugins,
  character,
  inventory: inv?.items.map((i) => ({ id: i.id, count: i.count, equipped: i.equipped, health: i.health })),
    ...progressOf(s.gameId, rows),
  metrics: { hours: playtimeHours(h.playtime), level: h.level, values: Object.fromEntries(stats.map((m) => [m.name, m.value])) },
    lists: [...pluginLists(s.plugins), globalList([{ table: '1', blocks: s.global1 }, { table: '3', blocks: s.global3 }], GLOBAL_TYPES)],
    tables: [table],
    diagnostics: [
      { label: tr('fos.flt'), value: tr('fos.flt.v', { delim: tr(f.delim ? 'fos.flt.delim' : 'fos.flt.nodelim'), shift: dg.fltShift, pad: f.pad }), ok: null },
      { label: tr('fos.offsets'), value: `global1 ${hex(f.g1)}, changeForms ${hex(f.cf)}, global3 ${hex(f.g3)}, formID ${hex(f.fid)}`, ok: null },
      { label: tr('fos.pluginBlock'), value: dg.pluginEndOk ? tr('fos.pluginBlock.ok') : tr('fos.pluginBlock.bad', { a: dg.seqEnd, b: dg.expEnd }), ok: dg.pluginEndOk },
      { label: tr('fos.g1'), value: tr('fos.g1.v', { n: s.global1.length, ok: tr(dg.g1EndOk ? 'fos.g1.ok' : 'fos.g1.bad') }), ok: dg.g1EndOk },
      { label: tr('fos.cf'), value: tr('fos.cf.v', { n: s.changeForms.length, lens: dg.cfTwoLens ? 2 : 1, ok: tr(dg.cfOk ? 'fos.cf.ok' : 'fos.cf.bad') }), ok: dg.cfOk },
      { label: tr('bgs.formIds'), value: String(s.formIDs.length) + (dg.formIdEndOk ? '' : tr('fos.formIds.bad')), ok: dg.formIdEndOk },
      { label: tr('bgs.player'), value: player ? tr('bgs.player.yes', { flags: hex8(player.c.flags), n: player.c.data.length }) : tr('bgs.player.no'), ok: !!player },
    ],
    names: {
      languages: NAME_LANGUAGES, defaultLanguage: 'english',
      async load(files, lang, progress) {
        const next = new NameDB(s.plugins);
        const r = await loadNames(next, files, lang, progress, { hdr: 24, want: WANT_FO, noBsa: true });
        db = next; table.invalidate();
        return r;
      },
      use(names) {
        const next = new NameDB(s.plugins);
        for (const [k, e] of names) next.map.set(k, { ...e });
        db = next; table.invalidate();
      },
    },
    async snapshot() {
      const header: SnapshotEntity = { id: 'header', type: 'header', props: { playerName: h.playerName, playerTitle: h.playerTitle, level: h.level, location: h.location, playtime: h.playtime, saveNumber: h.saveNumber }, payload: await sha256(s.shot.data), payloadSize: s.shot.data.length };
      return {
        game,
        entities: [header, ...stats.map((m) => ({ id: `stat:${m.name}`, type: 'stat', props: { value: m.value } })), ...(await changeFormEntities(rows, typeName))],
      };
    },
  };
  return doc;
}

/** Задания, репутация, испытания (типы changeForms New Vegas: QUST 9, REPU 43, CHAL 50). */
function progressOf(gameId: 'fo3' | 'fnv', rows: readonly ChangeFormRow[]): Pick<SaveDocument, 'quests' | 'reputations' | 'challenges'> {
  if (gameId !== 'fnv') return {};
  const quests: QuestState[] = [], reputations: ReputationState[] = [], challenges: ChallengeState[] = [];
  for (const { c, id } of rows) {
    if (c.type === 9) { const q = readQuest(id, c.flags, c.data); if (q) quests.push(q); }
    else if (c.type === 43) { const r = readReputation(id, c.data); if (r) reputations.push(r); }
    else if (c.type === 50) { const x = readChallenge(id, c.data); if (x) challenges.push(x); }
  }
  return { quests, reputations, challenges };
}

/** Атрибут, от которого зависит навык (индекс в S.P.E.C.I.A.L.). */
const SKILL_ATTR: Record<string, number> = { barter: 3, energyWeapons: 1, explosives: 1, lockpick: 1, medicine: 4, meleeWeapons: 0, repair: 4, science: 4, guns: 5, sneak: 5, speech: 3, survival: 2, unarmed: 2 };

/** База навыка New Vegas: 2 + 2 × атрибут + ⌈Удача / 2⌉. Отмеченные навыки (+15) в сейве пока не найдены и не учитываются. */
function skillsOf(special: number[], av: { temp: readonly number[]; perm: readonly number[] }, points: Map<number, number> | null) {
  const luck = Math.ceil((special[6] ?? 0) / 2);
  return SKILLS.map(([id, key]) => ({
    key, label: tr(`pl.skill.${key}`),
    base: 2 + 2 * (special[SKILL_ATTR[key]!] ?? 0) + luck,
    invested: points?.get(id) ?? 0,
    bonus: Math.round(av.perm[id]! + av.temp[id]!),
  }));
}
