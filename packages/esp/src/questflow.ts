// Переходы между стадиями заданий (для дерева заданий): откуда и куда ставится стадия.
// Источники: результат-скрипты стадий (QUST), реплики диалогов (INFO в DIAL: условие GetStage/GetStageDone
// по заданию — «откуда», SetStage в результат-скрипте — «куда»), скрипты заданий (SCPT, без «откуда»).
// Имена в скриптах — EDID; заданий в плагине и его мастерах — сопоставляются по EDID.
import type { BlobFile, QuestTransition } from '@gsrjs/core';
import { recordData, subrecords, topGroups, walkRecords } from './world';


const GET_STAGE = 58, GET_STAGE_DONE = 59;
const dec = new TextDecoder('windows-1252');
const zs = (b: Uint8Array) => { let e = 0; while (e < b.length && b[e]) e++; return dec.decode(b.subarray(0, e)); };

/** Команды переходов в тексте скрипта. */
export function scriptTransitions(src: string): { edid: string; stage: number | null; kind?: 'start' | 'complete' }[] {
  const out: { edid: string; stage: number | null; kind?: 'start' | 'complete' }[] = [];
  for (const raw of src.split(/\r?\n/)) {
    const l = raw.replace(/;.*/, '').trim();
    let m = l.match(/^setstage\s+(\w+)\s+(\d+)/i);
    if (m) { out.push({ edid: m[1]!.toLowerCase(), stage: Number(m[2]) }); continue; }
    m = l.match(/^(startquest|completequest)\s+(\w+)/i);
    if (m) out.push({ edid: m[2]!.toLowerCase(), stage: null, kind: m[1]!.toLowerCase() === 'startquest' ? 'start' : 'complete' });
  }
  return out;
}

/** Все переходы набора плагинов (официальная игра + DLC). keyOfFile: FormID в файле → ключ. */
export async function readQuestFlow(files: readonly BlobFile[], hdr = 24): Promise<QuestTransition[]> {
  // 1) задания: EDID → ключ, скрипт задания → задание
  const quests = new Map<string, string>(), scriptOwner = new Map<string, string>();
  const plugins: { f: BlobFile; me: string; ms: string[]; groups: Awaited<ReturnType<typeof topGroups>> }[] = [];
  for (const f of files) {
    const head = new Uint8Array(await f.slice(0, 4096).arrayBuffer());
    const hsz = new DataView(head.buffer).getUint32(4, true), ms: string[] = [];
    for (const [t, b] of subrecords(head.subarray(hdr, hdr + hsz))) if (t === 'MAST') ms.push(zs(b).toLowerCase());
    plugins.push({ f, me: f.name.toLowerCase(), ms, groups: await topGroups(f, hdr) });
  }
  const keyIn = (p: (typeof plugins)[number], id: number) => `${(id >>> 24) < p.ms.length ? p.ms[id >>> 24] : p.me}:${id & 0xffffff}`;
  const read = async (p: (typeof plugins)[number], type: string) => {
    const g = p.groups.get(type);
    return g ? new Uint8Array(await p.f.slice(g.offset, g.offset + g.size).arrayBuffer()) : null;
  };
  const stageSrc: { p: (typeof plugins)[number]; quest: string; stage: number; src: string }[] = [];
  for (const p of plugins) {
    const buf = await read(p, 'QUST');
    if (!buf) continue;
    walkRecords(buf, 0, buf.length, (rt, id, at) => {
      if (rt !== 'QUST') return;
      const key = keyIn(p, id);
      let stage: number | null = null, inObjectives = false;
      for (const [t, b] of subrecords(recordData(buf, at, hdr))) {
        if (t === 'EDID') quests.set(zs(b).toLowerCase(), key);
        else if (t === 'SCRI') scriptOwner.set(keyIn(p, new DataView(b.buffer, b.byteOffset).getUint32(0, true)), key);
        else if (t === 'INDX') { stage = new DataView(b.buffer, b.byteOffset).getInt16(0, true); }
        else if (t === 'QOBJ') inObjectives = true;
        else if (t === 'SCTX' && stage !== null && !inObjectives) stageSrc.push({ p, quest: key, stage, src: dec.decode(b) });
      }
    }, hdr);
  }
  const out: QuestTransition[] = [];
  /** from — стадия-источник: число или функция от задания-цели (условие реплики на стадию этого задания). */
  const push = (quest: string, from: number | null | ((target: string) => number | null), src: string, via: QuestTransition['via']) => {
    for (const x of scriptTransitions(src)) {
      const target = quests.get(x.edid);
      if (!target) continue;
      const f = typeof from === 'function' ? from(target) : target === quest ? from : null;
      out.push({ quest, from: f, target, to: x.stage, via, ...(x.kind ? { kind: x.kind } : {}) });
    }
  };
  for (const s of stageSrc) push(s.quest, s.stage, s.src, 'stage');
  // 2) реплики: задание реплики (QSTI), условие на стадию этого задания, результат-скрипт
  for (const p of plugins) {
    const buf = await read(p, 'DIAL');
    if (!buf) continue;
    walkRecords(buf, 0, buf.length, (rt, _id, at) => {
      if (rt !== 'INFO') return;
      let quest: string | null = null, src = '';
      const conds: { fn: number; q: string; v: number; param2: number; op: number }[] = [];
      for (const [t, b] of subrecords(recordData(buf, at, hdr))) {
        const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
        if (t === 'QSTI' && b.length >= 4) quest = keyIn(p, dv.getUint32(0, true));
        else if (t === 'SCTX') src += dec.decode(b) + '\n';
        else if (t === 'CTDA' && b.length >= 20) {
          const fn = dv.getUint32(8, true);
          if (fn === GET_STAGE || fn === GET_STAGE_DONE) conds.push({ fn, op: b[0]! >> 5, v: dv.getFloat32(4, true), q: keyIn(p, dv.getUint32(12, true)), param2: dv.getUint32(16, true) });
        }
      }
      if (!quest || !src || !/setstage|startquest|completequest/i.test(src)) return;
      // «откуда»: условие реплики на стадию того задания, чью стадию она ставит:
      // GetStage(Q) == n / >= n / > n или GetStageDone(Q, n) == 1
      const from = (target: string) => {
        const c = conds.find((x) => x.q === target && ((x.fn === GET_STAGE && (x.op === 0 || x.op === 2 || x.op === 3)) || (x.fn === GET_STAGE_DONE && x.v === 1 && x.op === 0)));
        return c ? (c.fn === GET_STAGE ? Math.round(c.v) : c.param2) : null;
      };
      push(quest, from, src, 'dialog');
    }, hdr);
  }
  // 3) скрипты заданий
  for (const p of plugins) {
    const buf = await read(p, 'SCPT');
    if (!buf) continue;
    walkRecords(buf, 0, buf.length, (rt, id, at) => {
      if (rt !== 'SCPT') return;
      const quest = scriptOwner.get(keyIn(p, id));
      if (!quest) return;
      for (const [t, b] of subrecords(recordData(buf, at, hdr))) if (t === 'SCTX') push(quest, null, dec.decode(b), 'script');
    }, hdr);
  }
  // одинаковые переходы — один раз
  const seen = new Set<string>();
  return out.filter((x) => { const k = `${x.quest}|${x.from}|${x.target}|${x.to}|${x.via}|${x.kind ?? ''}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
