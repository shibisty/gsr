// Прохождение заданий New Vegas правкой сейва: стадии ставятся так же, как это делает SetStage в игре, —
// с выполнением результат-скриптов стадий (байт-код SCDA) на данных сейва. Переносится то, что хранится
// в записях заданий и игрока: стадии, цели, переменные скриптов заданий, флаги «идёт / выполнено», опыт, карма,
// репутация, предметы. Команды, меняющие мир (Enable, MoveTo, Kill, …), не переносятся — они перечисляются в отчёте;
// игра после загрузки сама продолжает обычные скрипты заданий.
//
// Запись QUST (тип 9) — формат в quests.ts. Сверено по 38 сейвам:
//   - список стадий в сейве всегда полный — все стадии задания из плагина по порядку, записи журнала стадий
//     пронумерованы подряд через всё задание (728 из 728 совпали с каталогом);
//   - переменные скрипта хранятся выборочно — только тронутые; оба хвостовых vsval всегда 0.
import { catalogGet, type CatalogEntry, type GameCatalog, type QuestSimReport } from '@gsrjs/core';
import { readScript, type ScriptArg, type ScriptCall, type ScriptStmt, type ScriptToken } from '@gsrjs/esp';
import { encodeVsval } from './player';

const SEP = 0x7c;

export interface QuestRecStage { index: number; done: boolean; entries: { i: number; has: boolean; date: number }[] }
export interface QuestRec {
  /** Флаги changeForm вне частей задания (сохраняются как есть). */
  otherCf: number;
  flags: number | null;
  delay: Uint8Array | null;
  stages: QuestRecStage[] | null;
  /** Переменные: номер → значение (f64) или сырая ссылка (3 байта). */
  vars: { index: number; num?: number; ref?: Uint8Array }[] | null;
  objectives: { index: number; state: number }[] | null;
}

class Cur {
  p = 0;
  constructor(readonly d: Uint8Array) {}
  private dv = (n: number) => { if (this.p + n > this.d.length) throw new Error('eof'); const v = new DataView(this.d.buffer, this.d.byteOffset + this.p, n); this.p += n; return v; };
  sep(): void { if (this.d[this.p++] !== SEP) throw new Error('sep'); }
  u8(): number { return this.dv(1).getUint8(0); }
  u32(): number { return this.dv(4).getUint32(0, true); }
  f64(): number { return this.dv(8).getFloat64(0, true); }
  bytes(n: number): Uint8Array { this.dv(n); return this.d.slice(this.p - n, this.p); }
  vs(): number {
    const b = this.u8(), s = b & 3;
    if (s === 0) return b >> 2;
    if (s === 1) return (b | (this.u8() << 8)) >> 2;
    return (b | (this.u8() << 8) | (this.u8() << 16) | (this.u8() << 24)) >>> 2;
  }
}

const PARTS = 0x2 | 0x4 | 0x80000000 | 0x40000000 | 0x20000000;

/** Разобрать запись задания целиком (для перезаписи). null — формат не сошёлся. */
export function parseQuestRec(cfFlags: number, data: Uint8Array): QuestRec | null {
  const r = new Cur(data);
  const q: QuestRec = { otherCf: (cfFlags & ~PARTS) >>> 0, flags: null, delay: null, stages: null, vars: null, objectives: null };
  try {
    if (cfFlags & 0x2) { q.flags = r.u8(); r.sep(); }
    if (cfFlags & 0x4) { q.delay = r.bytes(4); r.sep(); }
    if (cfFlags & 0x80000000) {
      q.stages = [];
      const n = r.vs(); r.sep();
      for (let i = 0; i < n; i++) {
        const index = r.u8(); r.sep(); const done = r.u8(); r.sep();
        const m = r.vs(); r.sep();
        const entries: QuestRecStage['entries'] = [];
        for (let k = 0; k < m; k++) { const ei = r.u8(); r.sep(); const has = r.u8(); r.sep(); let date = 0; if (has) { date = r.u32(); r.sep(); } entries.push({ i: ei, has: has !== 0, date }); }
        q.stages.push({ index, done: done !== 0, entries });
      }
    }
    if (cfFlags & 0x40000000) {
      q.vars = [];
      const n = r.vs(); r.sep();
      for (let i = 0; i < n; i++) {
        const v = r.u32(); r.sep();
        if (v & 0x80000000) { q.vars.push({ index: v & 0x7fffffff, ref: r.bytes(3) }); r.sep(); }
        else { q.vars.push({ index: v, num: r.f64() }); r.sep(); }
      }
      if (r.vs() !== 0) return null; r.sep();
      if (r.vs() !== 0) return null; r.sep();
    }
    if (cfFlags & 0x20000000) {
      q.objectives = [];
      const n = r.vs(); r.sep();
      for (let i = 0; i < n; i++) { const index = r.u32(); r.sep(); const state = r.u32(); r.sep(); q.objectives.push({ index, state }); }
    }
    if (r.p !== data.length) return null;
  } catch { return null; }
  return q;
}

/** Собрать запись задания: флаги changeForm и данные. */
export function writeQuestRec(q: QuestRec): { cfFlags: number; data: Uint8Array } {
  const out: number[] = [];
  const push = (...b: number[]) => { for (const x of b) out.push(x); };
  const u32 = (v: number) => push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24);
  const vs = (n: number) => { push(...encodeVsval(n)); push(SEP); };
  let cf = q.otherCf;
  if (q.flags !== null) { cf |= 0x2; push(q.flags & 255, SEP); }
  if (q.delay) { cf |= 0x4; push(...q.delay, SEP); }
  if (q.stages) {
    cf |= 0x80000000; vs(q.stages.length);
    for (const s of q.stages) {
      push(s.index & 255, SEP, s.done ? 1 : 0, SEP); vs(s.entries.length);
      for (const e of s.entries) { push(e.i & 255, SEP, e.has ? 1 : 0, SEP); if (e.has) { u32(e.date); push(SEP); } }
    }
  }
  if (q.vars) {
    cf |= 0x40000000; vs(q.vars.length);
    for (const v of q.vars) {
      if (v.ref) { u32((v.index | 0x80000000) >>> 0); push(SEP, ...v.ref, SEP); }
      else { u32(v.index); push(SEP); const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, v.num ?? 0, true); push(...b, SEP); }
    }
    vs(0); vs(0);
  }
  if (q.objectives) {
    cf |= 0x20000000; vs(q.objectives.length);
    for (const o of q.objectives) { u32(o.index); push(SEP); u32(o.state); push(SEP); }
  }
  return { cfFlags: cf >>> 0, data: new Uint8Array(out) };
}

/** Пустая запись задания по каталогу (задание ещё не тронуто игрой): полный список стадий без отметок. */
export function newQuestRec(e: CatalogEntry): QuestRec {
  let li = 0;
  return {
    otherCf: 0, flags: (e.flags ?? 0) & ~0x3, delay: null,
    stages: (e.stages ?? []).map((s) => ({ index: s.index & 255, done: false, entries: s.entries.map(() => ({ i: li++, has: false, date: 0 })) })),
    vars: null, objectives: null,
  };
}

// --- коды функций New Vegas (сверены по исходникам SCTX результат-скриптов) ---
export const FN: Record<number, string> = {
  0x1002: 'AddItem', 0x100e: 'GetActorValue', 0x1021: 'Enable', 0x1022: 'Disable', 0x102e: 'GetDead', 0x102f: 'GetItemCount',
  0x1034: 'SayTo', 0x1036: 'StartQuest', 0x1037: 'StopQuest', 0x1038: 'GetQuestRunning', 0x1039: 'SetStage', 0x103a: 'GetStage',
  0x103b: 'GetStageDone', 0x1047: 'GetInFaction', 0x1052: 'RemoveItem', 0x1055: 'ShowMap', 0x1059: 'ShowMessage', 0x105c: 'Look', 0x105d: 'StopLook',
  0x105e: 'EvaluatePackage', 0x1060: 'EnablePlayerControls', 0x1061: 'DisablePlayerControls', 0x1071: 'CompleteQuest', 0x1072: 'Lock', 0x1073: 'Unlock',
  0x1078: 'SetEnemy', 0x1079: 'SetAlly', 0x1089: 'SetFactionRank', 0x108b: 'Kill', 0x1097: 'AddScriptPackage', 0x1098: 'RemoveScriptPackage', 0x109e: 'MoveTo',
  0x10cc: 'SetDestroyed', 0x10f1: 'SetUnconscious', 0x10da: 'ShowRaceMenu', 0x10dd: 'SetOpenState', 0x110d: 'SetQuestObject', 0x1111: 'EnableFastTravel', 0x1114: 'PlayBink',
  0x1119: 'SetCellOwnership', 0x114a: 'AddAchievement', 0x1150: 'ResetHealth', 0x115e: 'AutoSave', 0x1176: 'AddPerk', 0x1177: 'RewardXP',
  0x117c: 'AddNote', 0x117d: 'RemoveNote', 0x117e: 'GetHasNote', 0x117f: 'AddToFaction', 0x1180: 'RemoveFromFaction', 0x1182: 'RestoreAV',
  0x1190: 'PlayIdle', 0x1191: 'ApplyImageSpaceModifier', 0x1192: 'RemoveImageSpaceModifier', 0x11a2: 'SetObjectiveCompleted', 0x11a3: 'SetObjectiveDisplayed',
  0x11a4: 'GetObjectiveCompleted', 0x11a5: 'GetObjectiveDisplayed', 0x11a8: 'RemovePerk', 0x11ad: 'CompleteAllObjectives', 0x11ba: 'EnterTrigger',
  0x11bb: 'MarkForDelete', 0x11bc: 'AddItemHealthPercent', 0x11dd: 'ForceActiveQuest', 0x11f8: 'ShowAllMapMarkers', 0x11fa: 'ResetAI', 0x1204: 'RewardKarma',
  0x1219: 'AddSPECIALPoints', 0x121a: 'SetTagSkills', 0x121b: 'AddTagSkills', 0x1222: 'GetQuestCompleted', 0x1238: 'SetReputation', 0x1239: 'AddReputation',
  0x123a: 'RemoveReputation', 0x123b: 'AddReputationExact', 0x123c: 'RemoveReputationExact', 0x1275: 'IncrementScriptedChallenge',
};
const fnName = (op: number) => FN[op] ?? `0x${op.toString(16)}`;

/** Очки репутации за AddReputation 1–5 (fReputationBump…). */
const REP_BUMP = [0, 1, 2, 4, 7, 12];
/** Не меняют сохраняемое состояние или безвредны — не показываются как «не перенесено». */
const QUIET = new Set(['ShowMessage', 'ForceActiveQuest', 'ShowMap', 'AutoSave', 'PlayBink', 'ApplyImageSpaceModifier', 'RemoveImageSpaceModifier', 'Look', 'StopLook', 'PlayIdle', 'SayTo', 'EnablePlayerControls', 'DisablePlayerControls', 'AddAchievement']);

export interface SimEnv {
  catalog: GameCatalog;
  loadOrder: readonly string[];
  /** Запись задания из сейва (null — задания в сейве нет). */
  quest(id: number): QuestRec | null;
  /** Количество предмета у игрока. */
  itemCount(id: number): number;
  /** «Дата» записи журнала для новых записей (берётся из сейва). */
  date: number;
}

export interface SimResult {
  report: QuestSimReport;
  /** Изменённые записи заданий: FormID → запись. */
  quests: Map<number, QuestRec>;
  /** Репутация: FormID → [слава Δ, бесславие Δ] или установка. */
  rep: Map<number, { fame: number; infamy: number; setFame?: number; setInfamy?: number }>;
  items: Map<number, number>;
}

const PLAYER = 0x14, PLAYER_BASE = 0x7;

export function simulateQuests(env: SimEnv, ops: readonly { quest: number; stages: number[]; reset?: boolean }[]): SimResult {
  const quests = new Map<number, QuestRec>();
  const rep: SimResult['rep'] = new Map(), items = new Map<number, number>();
  const skipped = new Map<string, number>(), unknown = new Set<string>(), ran: { quest: number; stage: number }[] = [];
  let xp = 0, karma = 0, varsSet = 0;
  const entryOf = (id: number) => catalogGet(env.catalog, env.loadOrder, id);
  const rec = (id: number): QuestRec | null => {
    let q = quests.get(id);
    if (q) return q;
    const from = env.quest(id);
    const e = entryOf(id);
    if (!from && (!e || e.type !== 'QUST')) return null;
    q = from ? structuredClone(from) : newQuestRec(e!);
    if (q.flags === null) q.flags = (e?.flags ?? 0) & ~0x3;
    if (!q.stages && e) q.stages = newQuestRec(e).stages;
    quests.set(id, q);
    return q;
  };
  const peek = (id: number) => quests.get(id) ?? env.quest(id);
  const idOfKey = (key: string): number | null => {
    const [pl, local] = key.split(':');
    const i = env.loadOrder.findIndex((x) => x.toLowerCase() === pl);
    return i < 0 ? null : ((i << 24) | Number(local)) >>> 0;
  };
  const curStage = (q: QuestRec | null) => Math.max(0, ...(q?.stages ?? []).filter((s) => s.done).map((s) => s.index));
  const skip = (name: string) => { if (!QUIET.has(name)) skipped.set(name, (skipped.get(name) ?? 0) + 1); };

  const setObjective = (id: number, index: number, bit: number, on: boolean) => {
    const q = rec(id); if (!q) return;
    q.objectives ??= [];
    let o = q.objectives.find((x) => x.index === index);
    if (!o) { if (!on) return; o = { index, state: 0 }; q.objectives.push(o); }
    o.state = on ? o.state | bit : o.state & ~bit;
  };
  const setVar = (id: number, index: number, v: number) => {
    const q = rec(id); if (!q) return;
    q.vars ??= [];
    const x = q.vars.find((y) => y.index === index);
    if (x) { delete x.ref; x.num = v; } else q.vars.push({ index, num: v });
    varsSet++;
  };
  const getVar = (id: number, index: number): number => {
    const x = peek(id)?.vars?.find((y) => y.index === index);
    return x?.num ?? 0;
  };
  const addRep = (id: number, axis: number, pts: number, set = false) => {
    const r = rep.get(id) ?? { fame: 0, infamy: 0 };
    if (set) { if (axis === 1) { r.setFame = pts; r.fame = 0; } else { r.setInfamy = pts; r.infamy = 0; } }
    else if (axis === 1) r.fame += pts; else r.infamy += pts;
    rep.set(id, r);
  };

  const visited = new Set<string>();
  const runStage = (id: number, stage: number, depth: number) => {
    const q = rec(id), e = entryOf(id);
    if (!q || !e) return;
    const key = `${id}:${stage}`;
    if (visited.has(key) || depth > 32) return;
    visited.add(key);
    const s = q.stages?.find((x) => x.index === (stage & 255));
    const st = e.stages?.find((x) => (x.index & 255) === (stage & 255));
    if (!s || !st) return;
    // уже пройденная стадия повторно не срабатывает (кроме заданий с флагом «повторяемые стадии» 0x08)
    if (s.done && env.quest(id)?.stages?.find((x) => x.index === s.index)?.done && !((q.flags ?? 0) & 0x8)) return;
    s.done = true;
    q.flags = (q.flags ?? 0) | 0x1;
    ran.push({ quest: id, stage });
    // запись журнала: в игре выбирается первая, чьи условия выполнены; условий в каталоге нет — берём первую
    const en = st.entries[0];
    if (s.entries[0] && !s.entries[0].has) { s.entries[0].has = true; s.entries[0].date = env.date; }
    if (!en) return;
    if (en.flags & 0x1) q.flags |= 0x2;
    if (en.code) {
      let code: ScriptStmt[];
      try { code = readScript(base64(en.code)); } catch { unknown.add(`script ${e.edid ?? id}:${stage}`); return; }
      exec(code, en.refs ?? [], id, depth);
    }
  };

  const refId = (refs: readonly string[], i: number): number | null => {
    const k = refs[i - 1];
    return k && !k.startsWith('var:') ? idOfKey(k) : null;
  };
  const argNum = (a: ScriptArg | undefined, refs: readonly string[], self: number): number => {
    if (!a) return 0;
    if (a.t === 'int' || a.t === 'float') return a.v;
    if (a.t === 'var') return getVar(a.ref !== undefined ? (refId(refs, a.ref) ?? 0) : self, a.index);
    return 0;
  };
  const argRef = (a: ScriptArg | undefined, refs: readonly string[]): number | null => (a?.t === 'ref' ? refId(refs, a.ref) : null);

  const evalCall = (c: ScriptCall, refs: readonly string[], self: number): number => {
    const name = fnName(c.op), q = argRef(c.args[0], refs);
    switch (name) {
      case 'GetStage': return q === null ? 0 : curStage(peek(q));
      case 'GetStageDone': return q === null ? 0 : Number(!!peek(q)?.stages?.find((s) => s.index === (argNum(c.args[1], refs, self) & 255) && s.done));
      case 'GetQuestRunning': return q === null ? 0 : ((peek(q)?.flags ?? 0) & 1);
      case 'GetQuestCompleted': return q === null ? 0 : ((peek(q)?.flags ?? 0) >> 1) & 1;
      case 'GetObjectiveDisplayed': return q === null ? 0 : Number(!!((peek(q)?.objectives?.find((o) => o.index === argNum(c.args[1], refs, self))?.state ?? 0) & 1));
      case 'GetObjectiveCompleted': return q === null ? 0 : Number(!!((peek(q)?.objectives?.find((o) => o.index === argNum(c.args[1], refs, self))?.state ?? 0) & 2));
      case 'GetItemCount': {
        const who = c.ref !== undefined ? refId(refs, c.ref) : null, it = argRef(c.args[0], refs);
        if ((who === PLAYER || who === PLAYER_BASE) && it !== null) return env.itemCount(it) + (items.get(it) ?? 0);
        unknown.add(name); return 0;
      }
      default: unknown.add(name); return 0;
    }
  };

  const evalExpr = (x: ScriptToken[], refs: readonly string[], self: number): number => {
    const st: number[] = [];
    for (const t of x) {
      if (t.t === 'num') st.push(t.v);
      else if (t.t === 'var') st.push(getVar(t.ref !== undefined ? (refId(refs, t.ref) ?? 0) : self, t.index));
      else if (t.t === 'global') { unknown.add('global'); st.push(0); }
      else if (t.t === 'ref') st.push(refId(refs, t.ref) ?? 0);
      else if (t.t === 'call') st.push(evalCall(t.call, refs, self));
      else {
        const b = st.pop() ?? 0, a = st.pop() ?? 0;
        switch (t.v) {
          case '==': st.push(Number(a === b)); break;
          case '!=': st.push(Number(a !== b)); break;
          case '<': st.push(Number(a < b)); break;
          case '>': st.push(Number(a > b)); break;
          case '<=': st.push(Number(a <= b)); break;
          case '>=': st.push(Number(a >= b)); break;
          case '&&': st.push(Number(!!a && !!b)); break;
          case '||': st.push(Number(!!a || !!b)); break;
          case '+': st.push(a + b); break;
          case '-': st.push(a - b); break;
          case '*': st.push(a * b); break;
          case '/': st.push(b ? a / b : 0); break;
          default: unknown.add(`op ${t.v}`); st.push(0);
        }
      }
    }
    return st.pop() ?? 0;
  };

  const doCall = (c: ScriptCall, refs: readonly string[], self: number, depth: number) => {
    const name = fnName(c.op), q = argRef(c.args[0], refs), n = (i: number) => argNum(c.args[i], refs, self);
    const on = c.ref !== undefined ? refId(refs, c.ref) : null;
    switch (name) {
      case 'SetStage': if (q !== null) runStage(q, n(1), depth + 1); return;
      case 'StartQuest': if (q !== null) { const r = rec(q); if (r) r.flags = (r.flags ?? 0) | 1; } return;
      case 'StopQuest': if (q !== null) { const r = rec(q); if (r) r.flags = (r.flags ?? 0) & ~1; } return;
      case 'CompleteQuest': if (q !== null) { const r = rec(q); if (r) r.flags = (r.flags ?? 0) | 2; } return;
      case 'SetObjectiveDisplayed': if (q !== null) setObjective(q, n(1), 1, n(2) !== 0); return;
      case 'SetObjectiveCompleted': if (q !== null) setObjective(q, n(1), 2, n(2) !== 0); return;
      case 'CompleteAllObjectives': if (q !== null) { const r = rec(q); for (const o of r?.objectives ?? []) if (o.state & 1) o.state |= 2; } return;
      case 'RewardXP': xp += n(0); return;
      case 'RewardKarma': karma += n(0); return;
      case 'AddReputation': if (q !== null) addRep(q, n(1), REP_BUMP[Math.max(0, Math.min(5, n(2)))]!); return;
      case 'RemoveReputation': if (q !== null) addRep(q, n(1), -REP_BUMP[Math.max(0, Math.min(5, n(2)))]!); return;
      case 'AddReputationExact': if (q !== null) addRep(q, n(1), n(2)); return;
      case 'RemoveReputationExact': if (q !== null) addRep(q, n(1), -n(2)); return;
      case 'SetReputation': if (q !== null) addRep(q, n(1), n(2), true); return;
      case 'AddItem': case 'AddItemHealthPercent': case 'RemoveItem': {
        if ((on === PLAYER || on === PLAYER_BASE) && q !== null) { const d = (name === 'RemoveItem' ? -1 : 1) * Math.max(0, n(1)); items.set(q, (items.get(q) ?? 0) + d); return; }
        skip(name); return;
      }
      default: skip(name);
    }
  };

  const exec = (code: ScriptStmt[], refs: readonly string[], self: number, depth: number) => {
    // стек if: [выполняем ли ветку, была ли уже взята ветка, выполнялся ли внешний блок]
    const stack: { run: boolean; taken: boolean; outer: boolean }[] = [];
    const active = () => stack.every((x) => x.run);
    for (const s of code) {
      if (s.k === 'if') { const outer = active(); const v = outer && !!evalExpr(s.expr, refs, self); stack.push({ run: v, taken: v, outer }); continue; }
      if (s.k === 'elseif') { const t = stack[stack.length - 1]; if (!t) continue; const v = t.outer && !t.taken && !!evalExpr(s.expr, refs, self); t.run = v; t.taken ||= v; continue; }
      if (s.k === 'else') { const t = stack[stack.length - 1]; if (!t) continue; t.run = t.outer && !t.taken; t.taken = true; continue; }
      if (s.k === 'endif') { stack.pop(); continue; }
      if (!active()) continue;
      if (s.k === 'return') return;
      if (s.k === 'set') { const target = s.ref !== undefined ? refId(refs, s.ref) : self; if (target !== null) setVar(target, s.index, evalExpr(s.expr, refs, self)); }
      else if (s.k === 'setGlobal') skip('set global');
      else if (s.k === 'call') doCall(s.call, refs, self, depth);
    }
  };

  for (const op of ops) {
    if (op.reset) {
      const q = rec(op.quest);
      if (!q) continue;
      q.flags = (q.flags ?? 0) & ~0x3;
      for (const s of q.stages ?? []) { s.done = false; for (const e of s.entries) { e.has = false; e.date = 0; } }
      q.objectives = q.objectives ? [] : null;
      continue;
    }
    for (const st of [...op.stages].sort((a, b) => a - b)) runStage(op.quest, st, 0);
  }

  const report: QuestSimReport = {
    stages: ran, vars: varsSet, xp, karma,
    quests: [...quests].map(([id, q]) => ({
      quest: id, running: !!((q.flags ?? 0) & 1), completed: !!((q.flags ?? 0) & 2),
      objectives: (q.objectives ?? []).map((o) => ({ index: o.index, displayed: !!(o.state & 1), completed: !!(o.state & 2) })),
    })),
    reputation: [...rep].map(([id, r]) => ({ id, fame: r.setFame ?? r.fame, infamy: r.setInfamy ?? r.infamy })),
    items: [...items].filter(([, c]) => c).map(([id, count]) => ({ id, count })),
    skipped: [...skipped].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    unknown: [...unknown],
  };
  return { report, quests, rep, items };
}

function base64(s: string): Uint8Array {
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
