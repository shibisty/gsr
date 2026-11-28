// Задания «Тени Чернобыля» правкой сейва. Как в игре: задание выдаётся инфопоршнем (в описании инфопоршня — <task>),
// цель выполняется, когда игрок получает её инфопоршень (infoportion_complete), проваливается — по infoportion_fail;
// цель 0 — само задание: оно выполнено, когда выполнены все остальные цели. Инфопоршень может отменять другие (<disable>).
// Операции применяются по порядку к копии состояния из сейва; запись — writeRegistry (чанк 9).
import { socText, type SocData } from './data';
import type { NewTask, TaskPatch, XrayRegistry } from './registry';

export type SocTaskOp =
  | { kind: 'give'; task: string }
  | { kind: 'complete'; task: string }
  | { kind: 'fail'; task: string }
  | { kind: 'reset'; task: string }
  | { kind: 'objective'; task: string; index: number; state: 0 | 1 | 2 }
  | { kind: 'info'; info: string; add: boolean };

interface SimTask { id: string; states: number[]; isNew: boolean; finished: boolean; touched: boolean; title: string; time: bigint }
export interface SocTaskSim {
  tasks: Map<string, SimTask>;
  infos: { id: string; time: bigint }[];
  removedTasks: Set<string>;
  infosAdded: string[];
  infosRemoved: string[];
}

export interface SocTaskReport {
  tasks: { id: string; title: string; state: number; objectives: number[]; isNew: boolean; removed?: boolean }[];
  infosAdded: string[];
  infosRemoved: string[];
  /** Задания, для которых нет описания в данных игры (выдать нельзя). */
  unknown: string[];
  /** ЗП: функции on_init выданных заданий, которые игра при выдаче выполнила бы сама (здесь — не выполняются). */
  notRun?: string[];
}

/** Применить операции к состоянию из сейва. now — игровое время сейва (мс). */
export function simulateSocTasks(reg: XrayRegistry, actor: number, d: SocData | null, now: bigint, ops: readonly SocTaskOp[]): SocTaskSim & { unknown: string[] } {
  const tasks = new Map<string, SimTask>();
  for (const t of reg.tasks.get(actor) ?? []) tasks.set(t.id, { id: t.id, states: t.objectives.map((o) => o.state), isNew: false, finished: t.finishTime > 0n, touched: false, title: t.title, time: t.receiveTime });
  const infos = [...(reg.info.get(actor) ?? [])];
  const has = (i: string) => infos.some((x) => x.id === i);
  const removedTasks = new Set<string>(), infosAdded: string[] = [], infosRemoved: string[] = [], unknown: string[] = [];
  const def = (id: string) => d?.tasks[id];
  let depth = 0;

  const addInfo = (i: string) => {
    if (has(i) || depth > 40) return;
    depth++;
    infos.push({ id: i, time: now }); infosAdded.push(i);
    const e = d?.infos[i];
    for (const x of e?.disable ?? []) removeInfo(x);
    for (const t of e?.tasks ?? []) give(t, false);
    // цели, которые выполняет / проваливает этот инфопоршень
    for (const t of tasks.values()) {
      if (t.finished) continue;
      const objs = def(t.id)?.objectives ?? [];
      objs.forEach((o, k) => {
        if (k === 0 || (t.states[k] ?? 1) !== 1) return;
        if (o.complete?.includes(i)) setObjective(t, k, 2);
        else if (o.fail?.includes(i)) setObjective(t, k, 0);
      });
      const root = objs[0];
      if (root?.fail?.includes(i) && t.states[0] === 1) fail(t);
      else if (root?.complete?.includes(i) && t.states[0] === 1) complete(t);
    }
    depth--;
  };
  const removeInfo = (i: string) => {
    const k = infos.findIndex((x) => x.id === i);
    if (k < 0) return;
    infos.splice(k, 1); infosRemoved.push(i);
  };
  const give = (id: string, withInfo: boolean) => {
    if (tasks.has(id) && !removedTasks.has(id)) return;
    const t = def(id);
    if (!t) { unknown.push(id); return; }
    removedTasks.delete(id);
    tasks.set(id, { id, states: t.objectives.map(() => 1), isNew: true, finished: false, touched: true, title: t.title, time: now });
    if (withInfo) { const start = Object.entries(d?.infos ?? {}).find(([, e]) => e.tasks?.includes(id))?.[0]; if (start) addInfo(start); }
  };
  const setObjective = (t: SimTask, k: number, st: number) => {
    t.states[k] = st; t.touched = true;
    const o = def(t.id)?.objectives[k];
    if (st === 2) for (const i of o?.complete ?? []) addInfo(i);
    if (st === 0) for (const i of o?.fail ?? []) addInfo(i);
    if (k > 0 && t.states[0] === 1) {
      if (st === 0) fail(t);
      else if (t.states.slice(1).every((x) => x === 2)) complete(t);
    }
  };
  const complete = (t: SimTask) => {
    if (t.states[0] === 2) return;
    t.states[0] = 2; t.finished = true; t.touched = true;
    for (let k = 1; k < t.states.length; k++) if (t.states[k] === 1) setObjective(t, k, 2);
    for (const i of def(t.id)?.objectives[0]?.complete ?? []) addInfo(i);
  };
  const fail = (t: SimTask) => {
    if (t.states[0] === 0) return;
    t.states[0] = 0; t.finished = true; t.touched = true;
    for (const i of def(t.id)?.objectives[0]?.fail ?? []) addInfo(i);
  };

  for (const op of ops) {
    if (op.kind === 'info') { if (op.add) addInfo(op.info); else removeInfo(op.info); continue; }
    if (op.kind === 'give') { give(op.task, true); continue; }
    const t = tasks.get(op.task);
    if (op.kind === 'reset') {
      if (!t) continue;
      tasks.delete(op.task); removedTasks.add(op.task);
      const dd = def(op.task);
      for (const o of dd?.objectives ?? []) for (const i of [...(o.complete ?? []), ...(o.fail ?? [])]) removeInfo(i);
      for (const [i, e] of Object.entries(d?.infos ?? {})) if (e.tasks?.includes(op.task)) removeInfo(i);
      continue;
    }
    if (!t) { if (op.kind === 'complete' || op.kind === 'objective') { give(op.task, true); } }
    const tt = tasks.get(op.task);
    if (!tt) continue;
    if (op.kind === 'complete') complete(tt);
    else if (op.kind === 'fail') fail(tt);
    else if (op.kind === 'objective') { if (op.index === 0) { if (op.state === 2) complete(tt); else if (op.state === 0) fail(tt); else { tt.states[0] = 1; tt.finished = false; tt.touched = true; } } else setObjective(tt, op.index, op.state); }
  }
  return { tasks, infos, removedTasks, infosAdded, infosRemoved, unknown };
}

export function socTaskReport(sim: ReturnType<typeof simulateSocTasks>, reg: XrayRegistry, actor: number, d: SocData | null): SocTaskReport {
  const orig = new Map((reg.tasks.get(actor) ?? []).map((t) => [t.id, t.objectives.map((o) => o.state).join()]));
  const title = (id: string, t?: string) => socText(d, t || d?.tasks[id]?.title || id);
  const tasks: SocTaskReport['tasks'] = [];
  for (const t of sim.tasks.values()) if (t.isNew || orig.get(t.id) !== t.states.join()) tasks.push({ id: t.id, title: title(t.id, t.title), state: t.states[0] ?? 1, objectives: t.states.slice(1), isNew: t.isNew });
  for (const id of sim.removedTasks) if (orig.has(id)) tasks.push({ id, title: title(id), state: 1, objectives: [], isNew: false, removed: true });
  const net = (a: string[], b: string[]) => [...new Set(a.filter((x) => !b.includes(x)))];
  return { tasks, infosAdded: net(sim.infosAdded, sim.infosRemoved), infosRemoved: net(sim.infosRemoved, sim.infosAdded), unknown: [...new Set(sim.unknown)] };
}

/** Что писать в реестр. */
export function socTaskChange(sim: ReturnType<typeof simulateSocTasks>, reg: XrayRegistry, actor: number, d: SocData | null, now: bigint): { infos: { id: string; time: bigint }[]; keep: Map<string, TaskPatch>; add: NewTask[] } {
  const keep = new Map<string, TaskPatch>(), add: NewTask[] = [];
  for (const t of reg.tasks.get(actor) ?? []) {
    const s = sim.tasks.get(t.id);
    if (!s || sim.removedTasks.has(t.id)) continue;
    const p: TaskPatch = { states: s.states.slice(0, t.objectives.length) };
    if (s.finished && t.finishTime === 0n) p.finishTime = now;
    keep.set(t.id, p);
  }
  for (const s of sim.tasks.values()) {
    if (!s.isNew) continue;
    const def = d?.tasks[s.id];
    if (!def) continue;
    add.push({
      id: s.id, title: def.title, time: now, finished: s.finished,
      objectives: def.objectives.map((o, k) => ({ text: k === 0 ? def.title : o.text, ...(o.article ? { article: o.article } : {}), ...(o.complete ? { complete: o.complete } : {}), ...(o.fail ? { fail: o.fail } : {}), state: s.states[k] ?? 1 })),
    });
  }
  return { infos: sim.infos, keep, add };
}

// ---------- «Чистое небо», «Зов Припяти» ----------
// Задания выдают и закрывают скрипты (task_manager): состояние задания — по условиям condlist_N из task_manager.ltx,
// которые игра проверяет каждый кадр. Правка — только инфопоршни: «выполнить» добавляет инфопоршни первого варианта
// выполнения (и убирает те, которых в нём быть не должно), «провалить» — варианта провала; задание закроет сама игра
// при загрузке (с наградой). Условия-функции («=функция») сюда не переносятся — такой вариант пропускается.

export interface XrTaskRef { id: string; cfg?: string; title: string; state: number }

/** Вариант условий, который можно выполнить одними инфопоршнями: { add, remove } или null. */
export function xrAltInfos(alt: readonly string[]): { add: string[]; remove: string[] } | null {
  if (alt.some((c) => !/^[+-]/.test(c))) return null;
  return { add: alt.filter((c) => c.startsWith('+')).map((c) => c.slice(1)), remove: alt.filter((c) => c.startsWith('-')).map((c) => c.slice(1)) };
}
const altHolds = (alt: readonly string[], has: (i: string) => boolean) => alt.every((c) => (c.startsWith('+') ? has(c.slice(1)) : c.startsWith('-') ? !has(c.slice(1)) : false));

/** Применить операции к списку инфопоршней игрока; отчёт — какие задания по условиям станут выполненными / проваленными. */
/** on_init задания ЗП («%=f(…) +a -b%»): инфопоршни ± и функции. */
export function xrEffects(s: string | undefined): { add: string[]; remove: string[]; fns: string[] } {
  const out = { add: [] as string[], remove: [] as string[], fns: [] as string[] };
  for (const m of (s ?? '').matchAll(/%([^%]*)%/g)) for (const tok of m[1]!.split(/\s+(?![^(]*\))/).filter(Boolean)) {
    if (tok.startsWith('+')) out.add.push(tok.slice(1)); else if (tok.startsWith('-')) out.remove.push(tok.slice(1)); else if (tok.startsWith('=')) out.fns.push(tok.slice(1));
  }
  return out;
}

export function simulateXrTasks(base: readonly string[], tasks: readonly XrTaskRef[], d: SocData | null, ops: readonly SocTaskOp[]): { infos: string[]; report: SocTaskReport; given: string[] } {
  const infos = [...base];
  const has = (i: string) => infos.includes(i);
  const added: string[] = [], removed: string[] = [], unknown: string[] = [];
  const addI = (i: string) => { if (has(i)) return; infos.push(i); const k = removed.indexOf(i); if (k >= 0) removed.splice(k, 1); else added.push(i); };
  const delI = (i: string) => { const k = infos.indexOf(i); if (k < 0) return; infos.splice(k, 1); const a = added.indexOf(i); if (a >= 0) added.splice(a, 1); else removed.push(i); };
  const given: string[] = [], notRun: string[] = [];
  for (const o of ops) {
    if (o.kind === 'info') { if (o.add) addI(o.info); else delI(o.info); continue; }
    // ЗП: выдать задание, которого нет в сейве, — запись в менеджер заданий и реестр, эффекты on_init (инфопоршни)
    if (o.kind === 'give') {
      const g = d?.tasks[o.task]?.give;
      if (!g || tasks.some((x) => x.id === o.task) || given.includes(o.task)) { if (!g) unknown.push(o.task); continue; }
      given.push(o.task);
      const e = xrEffects(g.onInit);
      for (const i of e.remove) delI(i);
      for (const i of e.add) addI(i);
      notRun.push(...e.fns);
      continue;
    }
    if (o.kind !== 'complete' && o.kind !== 'fail') continue;
    const t = tasks.find((x) => x.id === o.task), def = t?.cfg ? d?.tasks[t.cfg] : undefined;
    const alt = (o.kind === 'complete' ? def?.completeAlts : def?.failAlts)?.map(xrAltInfos).find((x) => !!x);
    if (!alt) { unknown.push(o.task); continue; }
    for (const i of alt.remove) delI(i);
    for (const i of alt.add) addI(i);
  }
  const report: SocTaskReport = { tasks: [], infosAdded: added, infosRemoved: removed, unknown, ...(notRun.length ? { notRun } : {}) };
  for (const id of given) report.tasks.push({ id, title: socText(d, d?.tasks[id]?.title ?? id), state: 1, objectives: [], isNew: true });
  for (const t of tasks) {
    const def = t.cfg ? d?.tasks[t.cfg] : undefined;
    if (!def || t.state !== 1) continue;
    const state = def.completeAlts?.some((a) => altHolds(a, has)) ? 2 : def.failAlts?.some((a) => altHolds(a, has)) ? 0 : 1;
    if (state !== 1) report.tasks.push({ id: t.id, title: socText(d, t.title || def.title), state, objectives: [], isNew: false });
  }
  return { infos, report, given };
}
