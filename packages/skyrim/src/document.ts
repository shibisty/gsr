// Сейв Skyrim (.ess) → SaveDocument с правкой заголовка и статистики. Общий для Skyrim LE и SE: игра различается по версии.
import {
  createEditModel, firstDiff, hex8, imageFromPixels, sha256, tr,
  type EditFieldDef, type RoundTripReport, type SaveDocument, type SaveInput, type SnapshotEntity,
} from '@gsrjs/core';
import {
  changeFormEntities, changeFormTable, decodeChangeForm, globalList, loadNames, NameDB, NAME_LANGUAGES, pluginLists, resolveRef,
  type ChangeFormRow,
} from '@gsrjs/esp';
import {
  cfTypeName, essSavedAt, GLOBAL_TYPES, isEss, parseEss, readMiscStats, readPlayerLocation, serializeBody, serializeEss, writeMiscStats,
  type EssSave, type GlobalBlock, type MiscStat,
} from './ess';
import { progressOf } from './progress';


const safe = <T>(fn: () => T): T | null => { try { return fn(); } catch { return null; } };
const COMPRESSION = ['none', 'zlib', 'lz4'];

function innerCompression(s: EssSave): string {
  const c = s.changeForms.find((x) => x.len2 > 0);
  if (!c) return tr('ess.inner.none');
  const how = decodeChangeForm(c).how;
  return how === 'lz4' || how === 'zlib' ? how : tr('ess.inner.unknown');
}

const findGlobal = (s: EssSave, type: number): GlobalBlock | undefined => [...s.global1, ...s.global2, ...s.global3].find((g) => g.type === type);

/** Применить значения полей к копии сейва. */
function applyEdits(s: EssSave, v: Record<string, string | number>, stats: readonly MiscStat[], changed: Set<string>): EssSave {
  const h = { ...s.header };
  for (const k of ['playerName', 'location', 'gameDate', 'race'] as const) if (changed.has(k)) h[k] = String(v[k]);
  for (const k of ['saveNumber', 'playerLevel', 'sex', 'exp', 'expToLevel'] as const) if (changed.has(k)) h[k] = Number(v[k]);
  const out: EssSave = { ...s, header: h };
  if ([...changed].some((k) => k.startsWith('stat:'))) {
    const data = writeMiscStats(stats.map((m, i) => ({ ...m, value: Number(v[`stat:${i}`]) })));
    const swap = (arr: GlobalBlock[]) => arr.map((g) => (g.type === 0 ? { type: 0, data } : g));
    out.global1 = swap(s.global1); out.global2 = swap(s.global2); out.global3 = swap(s.global3);
  }
  return out;
}

/** Версия сейва из первых байт: сигнатура (13) + размер заголовка (4) + версия. */
export const essVersion = (head: Uint8Array): number | null =>
  head.length >= 21 && isEss(head) ? new DataView(head.buffer, head.byteOffset, head.byteLength).getUint32(17, true) : null;

/** Разобрать сейв Skyrim. game — какая игра открывает: при другой версии формата бросается ошибка. */
export async function openEss(input: SaveInput, game: 'skyrim' | 'skyrimse'): Promise<SaveDocument> {
  const s = await parseEss(input.bytes), h = s.header;
  if ((game === 'skyrimse') !== s.isSE) throw new Error(tr('ess.err.edition', { v: h.version }));
  const resolve = (raw: Uint8Array) => resolveRef(raw, s.formIDs);
  const rows: ChangeFormRow[] = s.changeForms.map((c, i) => ({ i, c, id: resolve(c.refRaw) }));
  let db: NameDB | null = null;
  const table = changeFormTable(rows, cfTypeName, () => db);
  const g0 = findGlobal(s, 0), g1 = findGlobal(s, 1);
  const stats = (g0 && safe(() => readMiscStats(g0.data))) || [];
  const loc = g1 ? safe(() => readPlayerLocation(g1.data, resolve)) : null;
  const player = rows.find((r) => r.id === 0x14);
  const nComp = s.changeForms.filter((c) => c.len2 > 0).length;
  const rebuilt = firstDiff(serializeBody(s), s.body);

  const groups = new Map<string, MiscStat[]>();
  for (const m of stats) { const a = groups.get(m.category) ?? []; a.push(m); groups.set(m.category, a); }

  const headerHint = tr('ess.edit.header.hint'), grpHeader = tr('ess.edit.header'), grpStats = tr('ess.edit.stats');
  const fields: EditFieldDef[] = [
    { key: 'playerName', group: grpHeader, label: tr('ess.character'), kind: 'string', value: h.playerName, maxLength: 255, hint: headerHint },
    { key: 'playerLevel', group: grpHeader, label: tr('ess.level'), kind: 'uint', value: h.playerLevel, min: 1, max: 65535 },
    { key: 'location', group: grpHeader, label: tr('ess.location'), kind: 'string', value: h.location, maxLength: 255 },
    { key: 'gameDate', group: grpHeader, label: tr('ess.gameDate'), kind: 'string', value: h.gameDate, maxLength: 255 },
    { key: 'race', group: grpHeader, label: tr('ess.edit.race'), kind: 'string', value: h.race, maxLength: 255 },
    { key: 'sex', group: grpHeader, label: tr('ess.edit.sex'), kind: 'uint', value: h.sex, max: 1 },
    { key: 'exp', group: grpHeader, label: tr('ess.edit.exp'), kind: 'float', value: h.exp, min: 0 },
    { key: 'expToLevel', group: grpHeader, label: tr('ess.edit.expToLevel'), kind: 'float', value: h.expToLevel, min: 0 },
    { key: 'saveNumber', group: grpHeader, label: tr('ess.saveNumber'), kind: 'uint', value: h.saveNumber },
    ...stats.map((m, i): EditFieldDef => ({ key: `stat:${i}`, group: `${grpStats} · ${m.category}`, label: m.name, kind: 'int', value: m.value })),
  ];

  const doc: SaveDocument = {
    game,
    format: `ESS v${h.version}${s.isSE ? ', ' + (COMPRESSION[h.compression] ?? '?') : ''}`,
    fileName: input.name,
    fileSize: input.bytes.length,
    title: `${h.playerName} — ${tr('ess.level')} ${h.playerLevel}, ${h.location}`,
    summary: [
      { key: 'character', label: tr('ess.character'), value: tr('ess.character.v', { name: h.playerName, race: h.race, sex: tr(h.sex === 1 ? 'ess.female' : 'ess.male') }) },
      { key: 'level', label: tr('ess.level'), value: tr('ess.level.v', { level: h.playerLevel, exp: h.exp.toFixed(1), next: h.expToLevel.toFixed(1) }) },
      { key: 'location', label: tr('ess.location'), value: h.location },
      { key: 'gameDate', label: tr('ess.gameDate'), value: h.gameDate },
      { key: 'savedAt', label: tr('ess.savedAt'), value: essSavedAt(h).toLocaleString() },
      { key: 'saveNumber', label: tr('ess.saveNumber'), value: String(h.saveNumber) },
      { key: 'version', label: tr('ess.version'), value: tr('ess.version.v', { v: h.version, ed: s.isSE ? 'SE/AE' : 'LE', fv: s.formVersion, c: COMPRESSION[h.compression] ?? '?' }) },
      ...(loc ? [
        { key: 'worldspace', label: tr('ess.worldspace'), value: tr('ess.worldspace.v', { id: hex8(loc.worldspace), name: '', x: loc.cell[0], y: loc.cell[1] }) },
        { key: 'position', label: tr('ess.position'), value: loc.pos.map((v) => v.toFixed(1)).join(', ') },
      ] : []),
    ],
    screenshot: h.shotW && h.shotH ? imageFromPixels(s.shotRaw, h.shotW, h.shotH, s.isSE ? 4 : 3) : null,
    notes: [],
    progress: progressOf(stats, h.playerLevel),
    stats: [...groups].map(([cat, items]) => ({ id: cat, title: cat, items: items.map((m) => ({ name: m.name, value: m.value })) })),
    lists: [...pluginLists(s.plugins, s.lightPlugins), globalList([{ table: '1', blocks: s.global1 }, { table: '2', blocks: s.global2 }, { table: '3', blocks: s.global3 }], GLOBAL_TYPES)],
    tables: [table],
    diagnostics: [
      { label: tr('ess.diag.offsets'), value: s.deltaOk ? tr('ess.diag.offsets.ok', { d: s.delta }) : tr('ess.diag.offsets.bad', { list: JSON.stringify(s.deltas) }), ok: s.deltaOk },
      { label: tr('ess.diag.cf'), value: tr('ess.diag.cf.v', { n: s.changeForms.length, c: nComp, how: innerCompression(s) }), ok: null },
      { label: tr('ess.diag.ids'), value: tr('ess.diag.ids.v', { n: s.formIDs.length, w: s.visited.length }), ok: null },
      { label: tr('bgs.player'), value: player ? tr('bgs.player.yes', { flags: hex8(player.c.flags), n: player.c.data.length }) : tr('bgs.player.no'), ok: !!player },
      { label: tr('ess.diag.rebuild'), value: rebuilt ? tr('ess.diag.rebuild.bad', { at: rebuilt.at, a: rebuilt.lenB, b: rebuilt.lenA }) : tr('ess.diag.rebuild.ok'), ok: !rebuilt },
    ],
    edit: createEditModel({
      fields,
      original: input.bytes,
      fileName: input.name.replace(/\.ess$/i, '') + '_edited.ess',
      build: (v, changed) => serializeEss(applyEdits(s, v, stats, changed)),
    }),
    async roundTrip(): Promise<RoundTripReport> {
      const show = (d: ReturnType<typeof firstDiff>) => (d ? tr('ess.rt.diff', { at: d.at, a: d.lenB, b: d.lenA }) : tr('ess.rt.same'));
      const d1 = firstDiff(serializeBody(s), s.body);
      const bin = await serializeEss(s), again = await parseEss(bin), d2 = firstDiff(again.body, s.body);
      const bb = !firstDiff(bin, input.bytes);
      return {
        identical: !d1 && !d2, byteForByte: bb,
        lines: [tr('ess.rt.body', { r: show(d1) }), tr('ess.rt.recompressed', { c: COMPRESSION[h.compression] ?? '?', r: show(d2) }), tr('ess.rt.file', { a: input.bytes.length, b: bin.length, bb: bb ? tr('ess.rt.bb') : '' })],
      };
    },
    names: {
      languages: NAME_LANGUAGES, defaultLanguage: 'english',
      async load(files, lang, progress) {
        const next = new NameDB(s.plugins, s.lightPlugins);
        const r = await loadNames(next, files, lang, progress);
        db = next; table.invalidate();
        return r;
      },
    },
    async snapshot() {
      const header: SnapshotEntity = {
        id: 'header', type: 'header',
        props: { playerName: h.playerName, playerLevel: h.playerLevel, location: h.location, gameDate: h.gameDate, race: h.race, sex: h.sex, exp: h.exp, expToLevel: h.expToLevel, saveNumber: h.saveNumber },
        payload: await sha256(s.shotRaw), payloadSize: s.shotRaw.length,
      };
      const globals: SnapshotEntity[] = [];
      for (const [t, arr] of [['1', s.global1], ['2', s.global2], ['3', s.global3]] as const) {
        for (const g of arr) if (g.type !== 0) globals.push({ id: `global:${g.type}`, type: GLOBAL_TYPES[g.type] ?? 'global', props: { table: t }, payload: await sha256(g.data), payloadSize: g.data.length });
      }
      return {
        game,
        entities: [
          header,
          ...[...s.plugins.map((p, i) => [p, i, false] as const), ...s.lightPlugins.map((p, i) => [p, i, true] as const)].map(([p, i, light]) => ({ id: `plugin:${p.toLowerCase()}`, type: 'plugin', props: { index: i, light } })),
          ...stats.map((m) => ({ id: `stat:${m.name}`, type: 'stat', props: { category: m.category, value: m.value } })),
          ...globals,
          ...(await changeFormEntities(rows, cfTypeName)),
        ],
      };
    },
  };
  return doc;
}
