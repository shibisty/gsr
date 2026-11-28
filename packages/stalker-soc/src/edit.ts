// Правка сейва «Тени Чернобыля»: деньги, ранг, репутация, здоровье — на месте (state актёра);
// количество предметов у игрока (уменьшение удаляет объекты, увеличение — добавляет) и новые предметы из встроенного набора.
// Новый предмет — копия образца того же типа из этого же сейва (или другого предмета того же класса с подменой модели):
// свой id, родитель — актёр, вершина графа и узел актёра, без custom data и story_id, состояние 100 %, пачка патронов полная.
import { tr, type EditAdditions, type EditFieldDef, type EditModelDef } from '@gsrjs/core';
import { cloneItemState, readEntityState, serverClassOf, type EntityState } from './entities';
import { objectWithClient, rebuildObjects, writeSav, type NewXrayObject, type XrayObject, type XraySave } from './sav';
import { socText, type SocData } from './data';
import type { SocView } from './view';
import { writeRegistry } from './registry';
import { treasureHint, treasureSpawns } from './treasures';
import { editPlayerLtx, encodePlayerLtx } from './player';
import { encodeCopGameTask, insertCopTasks, readCopTaskManager } from './coptasks';
import { simulateXrTasks, simulateSocTasks, socTaskChange, socTaskReport, type SocTaskOp, type SocTaskReport } from './tasks';

/** Правка заданий и инфопоршней (интерфейс — через doc.extra.socTasks). */
export interface SocTaskEdit {
  add(op: SocTaskOp): void;
  list(): SocTaskOp[];
  remove(i: number): void;
  clear(): void;
  preview(): SocTaskReport;
}

/** Выдача тайников (интерфейс — через doc.extra.socTreasures): как give_treasure — вещи в ящик, метка на карте, отметка в менеджере. */
export interface SocTreasureEdit {
  give(id: string): void;
  ungive(id: string): void;
  list(): string[];
  clear(): void;
}

const NO_PARENT = 0xffff;
const ADDABLE = new Set(['weapon', 'ammo', 'grenade', 'outfit', 'artefact', 'medicine', 'food', 'device', 'addon', 'misc']);

export interface SocAddable { id: number; section: string; name: string; kind: string; cost?: number; weight?: number }

/** Предметы, которые можно добавить (id — номер в этом списке). */
export function socAddable(d: SocData | null): SocAddable[] {
  if (!d) return [];
  const out = Object.entries(d.sections)
    .filter(([sec, x]) => x.kind && ADDABLE.has(x.kind) && x.visual && x.name && !sec.startsWith('mp_') && !sec.endsWith('_arena'))
    .map(([section, x]) => ({ section, name: socText(d, x.name), kind: x.kind!, ...(x.cost !== undefined ? { cost: x.cost } : {}), ...(x.weight !== undefined ? { weight: x.weight } : {}) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru') || a.section.localeCompare(b.section));
  return out.map((x, id) => ({ id, ...x }));
}

export function socEditModel(s: XraySave, v: SocView, d: SocData | null, fileName: string, extra: { fields: EditFieldDef[]; patches: Map<string, { at: number; kind: 'f32' | 'u16' }>; original?: Uint8Array }): (EditModelDef & { tasks?: SocTaskEdit; treasures?: SocTreasureEdit }) | null {
  const a = v.actor, ao = a ? v.objects.find((x) => x.o.id === a.id) : undefined;
  const fields: EditFieldDef[] = [], patches = new Map<string, { at: number; kind: 'f32' | 'u16' | 'u32' | 'i32' | 'u8' }>(extra.patches);
  // игрок в .player.ltx (ЗП, сборка с объектами 129): персонаж и инвентарь в сейве не действуют — не правим
  const playerFile = !!v.player || (!!a && (s.spawnVersion ?? 0) > 128 && !s.objects.some((o) => o.parent === a.id && o.id !== a.id));
  if (a && ao?.e && !playerFile) {
    const e = ao.e, base = ao.o.stateOff, grp = tr('xr.edit.actor');
    if (e.moneyAt !== undefined) { fields.push({ key: 'money', group: grp, label: tr('xr.money'), kind: 'uint', value: a.money, max: 100000000 }); patches.set('money', { at: base + e.moneyAt, kind: 'u32' }); }
    if (e.healthAt !== undefined) { fields.push({ key: 'health', group: grp, label: tr('xr.edit.health'), kind: 'float', value: Math.round(a.health * 100) / 100, min: 0, max: 1, slider: true, step: 0.01 }); patches.set('health', { at: base + e.healthAt, kind: 'f32' }); }
    if (e.rankAt !== undefined) { fields.push({ key: 'rank', group: grp, label: tr('xr.rank'), kind: 'int', value: a.rank, min: 0, max: 2000, slider: true, step: 10, hint: tr('xr.edit.rankHint') }); patches.set('rank', { at: base + e.rankAt, kind: 'i32' }); }
    if (e.reputationAt !== undefined) { fields.push({ key: 'reputation', group: grp, label: tr('xr.reputation'), kind: 'int', value: a.reputation, min: -2000, max: 2000, slider: true, step: 10, hint: tr('xr.edit.repHint') }); patches.set('reputation', { at: base + e.reputationAt, kind: 'i32' }); }
  }
  // переменные скриптов актёра (pstor): числа и флаги — на месте; строки не правятся (меняется длина)
  if (v.script) for (const x of v.script.vars) {
    if (x.type === 'string') continue;
    const key = `pstor:${x.name}`, grpV = tr('xr.edit.scriptVars');
    if (x.type === 'number') { fields.push({ key, group: grpV, label: x.name, kind: 'float', value: x.value as number, step: 1 }); patches.set(key, { at: v.script.bodyOff + x.at, kind: 'f32' }); }
    else { fields.push({ key, group: grpV, label: x.name, kind: 'bool', value: x.value ? 1 : 0 }); patches.set(key, { at: v.script.bodyOff + x.at, kind: 'u8' }); }
  }
  // игрок в .player.ltx: персонаж — из [player], инвентарь — секции [item_NNN]; правка пишет новый .player.ltx рядом
  const pl = v.player;
  if (pl && a) {
    const grp = tr('xr.edit.actorPlayer');
    if (pl.money !== undefined) fields.push({ key: 'pl:money', group: grp, label: tr('xr.money'), kind: 'uint', value: pl.money, max: 100000000 });
    if (pl.health !== undefined) fields.push({ key: 'pl:health', group: grp, label: tr('xr.edit.health'), kind: 'float', value: Math.round(pl.health * 100) / 100, min: 0, max: 1, slider: true, step: 0.01 });
    if (pl.rank !== undefined) fields.push({ key: 'pl:rank', group: grp, label: tr('xr.rank'), kind: 'int', value: pl.rank, min: 0, max: 2000, slider: true, step: 10, hint: tr('xr.edit.rankHint') });
    if (pl.reputation !== undefined) fields.push({ key: 'pl:reputation', group: grp, label: tr('xr.reputation'), kind: 'int', value: pl.reputation, min: -2000, max: 2000, slider: true, step: 10, hint: tr('xr.edit.repHint') });
  }
  // количество предметов у игрока
  const invGrp = tr('xr.edit.invCount');
  if (!playerFile || pl) for (const g of v.inventory) if (g.kind !== 'quest') fields.push({ key: `cnt:${g.section}`, group: invGrp, label: g.name, kind: 'uint', value: g.count, max: 999, hint: tr('xr.edit.countHint') });
  fields.push(...extra.fields);

  // ---------- добавление предметов ----------
  const addable = socAddable(d);
  const pending: { target: string; id: number; count: number }[] = [];
  const additions: EditAdditions | undefined = a && d && (!playerFile || pl) ? {
    targets: [{ key: 'actor', label: a.name }],
    canAdd: (id) => id >= 0 && id < addable.length,
    add(target, id, count) { const ex = pending.find((p) => p.id === id); if (ex) ex.count += count; else pending.push({ target, id, count }); },
    remove(i) { pending.splice(i, 1); },
    list: () => pending.map((p) => ({ ...p })),
  } : undefined;

  // образцы: тот же раздел (лучше без story_id и с короткой записью update без физики), иначе тот же класс с подменой модели
  const parsed = new Map<number, EntityState>(v.objects.filter((x) => x.e && x.e.rest === 0).map((x) => [x.o.id, x.e!]));
  const okTemplate = (o: XrayObject) => parsed.has(o.id) && o.update.length >= 3 && o.update[2] === 0;
  const templateFor = (section: string): { o: XrayObject; e: EntityState; visual?: string } | null => {
    const same = s.objects.filter((o) => o.section === section && okTemplate(o));
    const pick = same.find((o) => o.parent !== NO_PARENT && (parsed.get(o.id)!.storyId ?? 0xffffffff) === 0xffffffff) ?? same[0];
    if (pick) return { o: pick, e: parsed.get(pick.id)! };
    const cls = d?.classes[section], server = serverClassOf(cls, v.game);
    if (!server || !d?.sections[section]?.visual) return null;
    const other = s.objects.find((o) => okTemplate(o) && serverClassOf(d.classes[o.section], v.game) === server && o.version === s.objects[0]?.version);
    return other ? { o: other, e: parsed.get(other.id)!, visual: d.sections[section]!.visual! } : null;
  };

  // ---------- задания и инфопоршни ----------
  const reg = v.registry, aid = a?.id ?? 0, now = BigInt(s.header.gameTimeMs ?? 0);
  const ops: SocTaskOp[] = [];
  // задания и инфопоршни — пока только «Тень Чернобыля» (у ЧН и ЗП задания выдают скрипты)
  // ЧН и ЗП: только инфопоршни (выполнить / провалить — через условия task_manager), записываются в реестр или в .player.ltx
  const xrBase = (): string[] => (v.player ? [...v.player.infos] : (reg?.info.get(aid) ?? []).map((x) => x.id));
  const xrSim = () => simulateXrTasks(xrBase(), v.tasks.map((t) => ({ id: t.id, title: t.title, state: t.state, ...(t.cfg ? { cfg: t.cfg } : {}) })), d, ops);
  const tasks: SocTaskEdit | undefined = reg || v.player ? {
    add(op) { ops.push(op); },
    list: () => ops.map((o) => ({ ...o })),
    remove(i) { ops.splice(i, 1); },
    clear() { ops.length = 0; },
    preview: () => (v.game === 'soc' && reg ? socTaskReport(simulateSocTasks(reg, aid, d, now, ops), reg, aid, d) : xrSim().report),
  } : undefined;

  // ---------- тайники ----------
  const gives: string[] = [];
  const treasures: SocTreasureEdit | undefined = d && v.treasures.length && v.treasures[0]!.mode !== 'cs' ? {
    give(id) { const t = v.treasures.find((x) => x.id === id); if (t && t.state === 0 && t.box && (t.mode === 'soc' || t.inside.length) && !gives.includes(id)) gives.push(id); },
    ungive(id) { const i = gives.indexOf(id); if (i >= 0) gives.splice(i, 1); },
    list: () => [...gives],
    clear() { gives.length = 0; },
  } : undefined;

  let playerOut: { name: string; bytes: Uint8Array }[] = [];
  if (!fields.length && !additions && !tasks && !treasures) return null;
  return {
    fields, fileName, original: new Uint8Array(0), additions, tasks, treasures,
    pending: {
      count: () => ops.length + gives.length,
      reset: () => { ops.length = 0; gives.length = 0; },
      describe: () => [
        ...ops.map((o) => (o.kind === 'info' ? `${o.add ? '+' : '−'} info ${o.info}` : o.kind === 'objective' ? `${o.task} #${o.index} → ${o.state}` : `${o.kind} ${o.task}`)),
        ...gives.map((id) => `treasure ${id}: ${v.treasures.find((x) => x.id === id)?.name ?? ''}`),
      ],
    },
    outputs: () => playerOut,
    async build(values, changed) {
      const body = s.body.slice(), dv = new DataView(body.buffer);
      playerOut = [];
      // ЗП: задания, выданные здесь, — запись в менеджер заданий (client data актёра) и игровое задание в реестре
      const copGiven = v.game === 'cop' && ops.some((o) => o.kind === 'give') ? xrSim().given : [];
      if (pl) {
        // .player.ltx: персонаж, количество, новые предметы; в самом сейве инвентаря нет
        const plEdit = { player: {} as Record<string, number>, counts: new Map<string, number>(), add: new Map<string, number>() };
        for (const k of changed) if (k.startsWith('pl:')) plEdit.player[k.slice(3)] = Number(values[k]);
        for (const g of v.inventory) if (changed.has(`cnt:${g.section}`)) plEdit.counts.set(g.section, Number(values[`cnt:${g.section}`]));
        for (const p of pending) { const it = addable[p.id]; if (it) plEdit.add.set(it.section, (plEdit.add.get(it.section) ?? 0) + p.count); }
        const infos = ops.length && v.game !== 'soc' ? xrSim().infos : undefined;
        playerOut = [{ name: fileName.replace(/\.\w+$/, '.player.ltx'), bytes: encodePlayerLtx(editPlayerLtx(pl, { ...plEdit, ...(infos ? { infos } : {}) }, d)) }];
        for (const k of [...changed]) if (k.startsWith('pl:') || k.startsWith('cnt:')) changed.delete(k);
        // сам сейв не менялся — отдаём исходный файл как есть
        if (!changed.size && (!ops.length || v.game !== 'soc') && !gives.length && !copGiven.length && extra.original) return extra.original;
      }
      for (const k of changed) {
        const p = patches.get(k);
        if (!p) continue;
        const val = Number(values[k]);
        if (p.kind === 'f32') dv.setFloat32(p.at, val, true);
        else if (p.kind === 'u16') dv.setUint16(p.at, val, true);
        else if (p.kind === 'u32') dv.setUint32(p.at, val, true);
        else if (p.kind === 'u8') dv.setUint8(p.at, val ? 1 : 0);
        else dv.setInt32(p.at, val, true);
      }
      // структура: удаление и добавление объектов
      const remove = new Set<number>(), want = new Map<string, number>();
      for (const g of v.inventory) {
        const k = `cnt:${g.section}`;
        if (!changed.has(k)) continue;
        const n = Number(values[k]);
        if (n < g.count) for (const id of g.ids.slice(n)) remove.add(id);
        else if (n > g.count) want.set(g.section, (want.get(g.section) ?? 0) + n - g.count);
      }
      if (!pl) for (const p of pending) { const it = addable[p.id]; if (it) want.set(it.section, (want.get(it.section) ?? 0) + p.count); }
      // тайники: отметка в менеджере (client data актёра, на месте), вещи в ящик, метка на карте
      type Spawn = { section: string; count: number; parent: number; pos: [number, number, number]; graphId: number; node: number; box?: number };
      const spawns: Spawn[] = [], spots: { objectId: number; spot: string; hint: string }[] = [];
      for (const id of gives) {
        const t = v.treasures.find((x) => x.id === id);
        if (!t?.box || !d) continue;
        for (const at of t.at) body[at] = 1;
        if (t.mode === 'soc') for (const it of treasureSpawns(d, t.items)) spawns.push({ section: it.section, count: 1, parent: t.box.id, pos: [...t.box.pos], graphId: t.box.graphId, node: t.box.node, ...(it.box ? { box: it.box } : {}) });
        if (!t.spot) spots.push({ objectId: t.box.id, spot: 'treasure', hint: t.mode === 'cop' ? '' : treasureHint(t) });
      }
      const replace = new Map<number, Uint8Array>();
      const regOps = ops.length > 0 && !(pl && v.game !== 'soc');
      const records = new Map<number, Uint8Array>();
      let copTasks: Record<string, unknown> = {};
      if (copGiven.length && d && reg) {
        const actorObj = s.objects.find((o) => o.section === 'actor');
        if (!actorObj) throw new Error(tr('xr.edit.noActor'));
        const client = body.subarray(actorObj.clientOff, actorObj.clientOff + actorObj.client.length);
        const tm = readCopTaskManager(client, d, v.objects);
        if (!tm) throw new Error(tr('xr.edit.noTaskManager'));
        records.set(actorObj.id, objectWithClient(actorObj, body, insertCopTasks(client, tm, copGiven, Number(now))));
        const actorTasks = reg.tasks.get(aid) ?? [];
        copTasks = {
          keep: new Map(actorTasks.map((t) => [t.id, null])),
          add: copGiven.map((id) => { const t = d.tasks[id]!; return encodeCopGameTask(id, t.title, t.objectives[0]?.text ?? '', t.give!, now); }),
        };
      }
      if ((regOps || spots.length || copGiven.length) && reg) {
        const c9 = s.chunks.find((c) => c.id === 9)!;
        const old = new Map((reg.info.get(aid) ?? []).map((x) => [x.id, x.time]));
        const change = !regOps ? { ...copTasks } : v.game === 'soc' ? socTaskChange(simulateSocTasks(reg, aid, d, now, ops), reg, aid, d, now)
          : { infos: xrSim().infos.map((id) => ({ id, time: old.get(id) ?? now })), ...copTasks };
        replace.set(9, writeRegistry(s.body.subarray(c9.off, c9.off + c9.size), reg, aid, { ...change, spots }));
      }
      if (want.size) {
        if (!a || !ao?.e) throw new Error(tr('xr.edit.noActor'));
        for (const [section, count] of want) spawns.push({ section, count, parent: a.id, pos: [...a.pos] as [number, number, number], graphId: ao.e.graphId ?? 0, node: ao.e.node ?? 0 });
      }
      if (!remove.size && !spawns.length && !replace.size && !records.size) return writeSav(s, body);
      let next = Math.max(...s.objects.map((o) => o.id)) + 1;
      const add: NewXrayObject[] = [];
      for (const sp of spawns) {
        const { section } = sp, t = templateFor(section);
        if (!t) throw new Error(tr('xr.edit.noTemplate', { s: section }));
        const box = sp.box ?? d?.sections[section]?.box;
        const state = cloneItemState(t.o.state, t.e, { graphId: sp.graphId, node: sp.node, ...(t.visual ? { visual: t.visual } : {}), condition: 1, ...(box ? { box } : {}) });
        // update: M_UPDATE, 0 элементов физики, хвост класса как у образца; у оружия — состояние 100 % (q8)
        const update = t.o.update.slice();
        if (serverClassOf(d?.classes[section], v.game)?.startsWith('CSE_ALifeItemWeapon') && update.length > 3) update[3] = 255;
        for (let i = 0; i < sp.count; i++) {
          if (next >= NO_PARENT) throw new Error(tr('xr.edit.noIds'));
          const id = next++;
          add.push({ section, name: `${section}${String(id).padStart(4, '0')}`, id, parent: sp.parent, pos: [...sp.pos] as [number, number, number], template: t.o, state, update });
        }
      }
      return writeSav(s, rebuildObjects(s, body, remove, add, replace, records));
    },
  };
}

/** Проверка собранного файла: состояние нового объекта читается до последнего байта. */
export function checkState(o: XrayObject, server: string): boolean {
  try { return readEntityState(o.state, o.version, server).rest === 0; } catch { return false; }
}
