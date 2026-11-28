// Документ сейва RTCW / RealRTCW: заголовок, игрок (playerState_t), объекты карты, правка с пересборкой RLE-блоков.
import { createEditModel, registerMessages, simpleTable, tr, type EditFieldDef, type EntityTable, type InfoRow, type ListBlock, type SaveDocument, type SaveInput, type SnapshotEntity } from '@gsrjs/core';
import { CL, ENT, parseRtcwSave, rebuildRtcw, RTCW_SIZES, type RtcwBlock } from './save';
import { MESSAGES, RTCW_WEAPONS } from './messages';

registerMessages(MESSAGES);

const r2 = (n: number) => +n.toFixed(2);
const fmtMs = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export type RtcwGame = 'rtcw' | 'realrtcw';

export function openRtcw(input: SaveInput, game: RtcwGame): SaveDocument {
  const s = parseRtcwSave(input.bytes);
  const original = s.layoutKnown && s.clientSize === RTCW_SIZES.gclient;
  if (game === 'rtcw' && !original) throw new Error(tr('rt.realrtcw'));
  if (game === 'realrtcw' && original) throw new Error(tr('rt.original'));
  const cl = s.clients[0];
  const cdv = cl ? new DataView(cl.data.buffer) : null;
  const ci = (o: number) => (cdv ? cdv.getInt32(o, true) : 0);
  const cf = (o: number) => (cdv ? cdv.getFloat32(o, true) : 0);
  const ent0 = s.entities.find((e) => e.index === 0);
  const health = ci(CL.stats);
  const held = (w: number) => !!(ci(CL.weapons + (w >> 5) * 4) & (1 << (w & 31)));
  const nW = Math.min(RTCW_WEAPONS.length, 64);
  const weapons = Array.from({ length: nW }, (_, w) => ({ w, name: RTCW_WEAPONS[w] || `#${w}`, held: held(w), ammo: ci(CL.ammo + w * 4), clip: ci(CL.ammoclip + w * 4) })).filter((x) => x.w > 0 && (x.held || x.ammo || x.clip));
  const lines = s.info.split('\n');

  const lists: ListBlock[] = cl ? [{
    id: 'weapons', title: tr('rt.weapons', { n: weapons.filter((w) => w.held).length }),
    columns: [tr('rt.col.weapon'), tr('rt.col.held'), tr('rt.col.ammo'), tr('rt.col.clip')],
    rows: weapons.map((w) => [w.name, w.held ? tr('rt.yes') : '', w.ammo, w.clip]),
  }] : [];
  const tables: EntityTable[] = [];
  if (s.entities.length) {
    const classes = [...new Set(s.entities.map((e) => e.strings.classname ?? ''))].filter(Boolean).sort();
    const ei = (e: RtcwBlock, o: number) => new DataView(e.data.buffer).getInt32(o, true);
    const ef = (e: RtcwBlock, o: number) => new DataView(e.data.buffer).getFloat32(o, true);
    tables.push(simpleTable({
      id: 'entities', title: tr('rt.ents', { n: s.entities.length }),
      columns: [
        { key: 'n', title: '#', num: true }, { key: 'cls', title: tr('rt.ents.col.class'), mono: true }, { key: 'name', title: tr('rt.ents.col.name'), mono: true },
        { key: 'ai', title: tr('rt.ents.col.ai'), mono: true }, { key: 'health', title: tr('rt.ents.col.health'), num: true }, { key: 'pos', title: tr('rt.ents.col.pos'), mono: true },
      ],
      items: s.entities,
      row: (e) => ({ n: e.index, cls: e.strings.classname ?? '', name: e.strings.targetname ?? e.strings.scriptName ?? '', ai: e.strings.aiName ?? '', health: ei(e, ENT.health), pos: [0, 1, 2].map((k) => r2(ef(e, ENT.origin + k * 4))).join(' ') }),
      detail: (e) => [`entity ${e.index}`, ...Object.entries(e.strings).map(([k, v]) => `${k} = ${v}`), `health ${ei(e, ENT.health)}, spawnflags 0x${ei(e, ENT.spawnflags).toString(16)}`].join('\n'),
      filters: [{ key: 'cls', title: tr('rt.ents.col.class'), options: classes.map((c) => ({ value: c, label: c, count: s.entities.filter((e) => e.strings.classname === c).length })), value: (e) => e.strings.classname ?? '' }],
    }));
  }

  const fields: EditFieldDef[] = [];
  if (cl && original) {
    const P = tr('rt.edit.player');
    fields.push({ key: 'health', group: P, label: tr('rt.health'), kind: 'int', value: health, min: 1, max: 999 });
    fields.push({ key: 'armor', group: P, label: tr('rt.armor'), kind: 'int', value: ci(CL.stats + 2 * 4), min: 0, max: 999 });
    for (const w of weapons) {
      fields.push({ key: `ammo:${w.w}`, group: tr('rt.edit.ammo'), label: w.name, kind: 'int', value: w.ammo, min: 0, max: 9999 });
      fields.push({ key: `clip:${w.w}`, group: tr('rt.edit.clip'), label: w.name, kind: 'int', value: w.clip, min: 0, max: 999 });
    }
  }
  const edit = fields.length ? createEditModel({
    fields, original: input.bytes, fileName: input.name.replace(/(\.\w+)?$/, (m) => `_edited${m || '.svg'}`),
    build: async (values, changed) => {
      const craw = cl!.data.slice(), cw = new DataView(craw.buffer);
      const blocks = new Map<RtcwBlock, Uint8Array>([[cl!, craw]]);
      let info: string | undefined;
      for (const k of changed) {
        const v = Number(values[k]);
        if (k === 'health') {
          cw.setInt32(CL.stats, v, true);
          if (ent0) { const er = ent0.data.slice(); new DataView(er.buffer).setInt32(ENT.health, v, true); blocks.set(ent0, er); }
          info = s.info.replace(/(\d+)\s*$/, String(v));
        } else if (k === 'armor') cw.setInt32(CL.stats + 8, v, true);
        else if (k.startsWith('ammo:')) cw.setInt32(CL.ammo + Number(k.slice(5)) * 4, v, true);
        else if (k.startsWith('clip:')) cw.setInt32(CL.ammoclip + Number(k.slice(5)) * 4, v, true);
      }
      return rebuildRtcw(s, blocks, info);
    },
  }) : undefined;

  const saved = s.time ? `${s.time[5]! + 1900}-${String(s.time[4]! + 1).padStart(2, '0')}-${String(s.time[3]).padStart(2, '0')} ${String(s.time[2]).padStart(2, '0')}:${String(s.time[1]).padStart(2, '0')}` : '';
  const summary: InfoRow[] = [
    { key: 'map', label: tr('rt.map'), value: s.map },
    ...(s.version >= 13 ? [{ key: 'episode', label: tr('rt.episode'), value: String(s.episode + 1) }] : []),
    ...(s.skill >= 0 ? [{ key: 'skill', label: tr('rt.skill'), value: tr(`rt.skill.${s.skill}`) === `rt.skill.${s.skill}` ? String(s.skill) : tr(`rt.skill.${s.skill}`) }] : []),
    { key: 'playtime', label: tr('rt.playtime'), value: fmtMs(s.playTime) },
    { key: 'leveltime', label: tr('rt.leveltime'), value: fmtMs(s.levelTime) },
    ...(saved ? [{ key: 'saved', label: tr('rt.saved'), value: saved }] : []),
    ...(cl ? [
      { key: 'health', label: tr('rt.health'), value: `${health} / ${ci(CL.stats + 6 * 4)}` },
      { key: 'armor', label: tr('rt.armor'), value: String(ci(CL.stats + 2 * 4)) },
      { key: 'weapon', label: tr('rt.weapon'), value: RTCW_WEAPONS[ci(CL.weapon)] || String(ci(CL.weapon)) },
      { key: 'position', label: tr('rt.position'), value: [0, 1, 2].map((k) => r2(cf(CL.origin + k * 4))).join(', ') },
    ] : []),
    ...(s.music ? [{ key: 'music', label: tr('rt.music'), value: s.music }] : []),
    { key: 'info', label: tr('rt.info'), value: lines.join(' · ') },
  ];
  return {
    game, format: `RTCW .svg v${s.version}`, fileName: input.name, fileSize: input.bytes.length,
    title: [s.map.toUpperCase(), s.skill >= 0 && tr(`rt.skill.${s.skill}`) !== `rt.skill.${s.skill}` ? tr(`rt.skill.${s.skill}`) : ''].filter(Boolean).join(' · '),
    summary, screenshot: null, notes: s.layoutKnown ? [] : [tr('rt.unknownLayout', { e: s.entitySize })], lists, tables,
    stats: [{ id: 'player', title: tr('rt.values'), bars: true, items: [{ name: tr('rt.health'), value: health, key: 'health' }, { name: tr('rt.armor'), value: ci(CL.stats + 8), key: 'armor' }] }],
    highlights: [
      { label: tr('rt.health'), value: String(health), sub: `/ ${ci(CL.stats + 24)}`, accent: 'primary' },
      { label: tr('rt.armor'), value: String(ci(CL.stats + 8)) },
      { label: tr('rt.weapons', { n: weapons.filter((w) => w.held).length }), value: String(weapons.filter((w) => w.held).length) },
      { label: tr('rt.playtime'), value: fmtMs(s.playTime), accent: 'secondary' },
    ],
    metrics: { hours: s.playTime / 3600000, values: { health, armor: ci(CL.stats + 8), entities: s.entities.length } },
    character: { attributes: [], values: [{ key: 'health', label: tr('rt.health'), value: health, min: 0, max: Math.max(100, ci(CL.stats + 24)), group: tr('rt.values') }], rankLists: [] },
    diagnostics: [{ label: tr('rt.diag.layout'), value: tr('rt.diag.layout.v', { v: s.version, e: s.entitySize, c: s.clientSize }), ok: s.layoutKnown ? true : null }],
    edit,
    extra: { rtcw: { map: s.map, episode: s.episode, original } },
    async snapshot() {
      const entities: SnapshotEntity[] = [{ id: 'header', type: 'header', props: { map: s.map, skill: s.skill, playTime: s.playTime, levelTime: s.levelTime, version: s.version } }];
      if (cl) entities.push({ id: 'player', type: 'playerState_t', props: { health, armor: ci(CL.stats + 8), weapon: ci(CL.weapon), ...Object.fromEntries(weapons.map((w) => [w.name, `${w.held ? 1 : 0}/${w.ammo}/${w.clip}`])) } });
      for (const e of s.entities) entities.push({ id: `${e.index}:${e.strings.classname ?? ''}`, type: e.strings.classname ?? 'gentity', props: { health: new DataView(e.data.buffer).getInt32(ENT.health, true), name: e.strings.targetname ?? '', ai: e.strings.aiName ?? '' } });
      return { game, entities };
    },
  };
}
