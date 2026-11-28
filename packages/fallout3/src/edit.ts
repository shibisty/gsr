// Правка сейва New Vegas «на месте»: меняются только числа фиксированного размера (u8, i32, u32, f32),
// поэтому длины записей и все смещения файла остаются прежними — структура сейва не перестраивается.
// Что можно менять: S.P.E.C.I.A.L., карму, опыт, вложенные очки навыков, количество предметов (в т. ч. крышки),
// славу и бесславие у фракций, счётчики Misc Stats. Добавлять новые предметы так нельзя — это следующий шаг.
import { encodeStr, getLocale, tr, type EditAdditions, type EditFieldDef, type EditMapMarkers, type EditModelDef, type EditQuestOp, type EditQuests, type GameCatalog } from '@gsrjs/core';
import type { ChangeForm, ChangeFormRow } from '@gsrjs/esp';
import type { FosSave } from './fos';
import { parseFos, readFosMiscStats } from './fos';
import { appendInventory, AV, AV_COUNT, findSkillPoints, findSpecial, readActorValues, readInventory, SKILLS, type InventoryRaw } from './player';
import { readQuest, readReputation } from './quests';
import { rebuildFos } from './write';
import { parseQuestRec, simulateQuests, writeQuestRec, type QuestRec, type SimEnv } from './questsim';
import { resolveRef } from '@gsrjs/esp';
import { STAT_INFO } from './stats';


type Kind = 'u8' | 'i32' | 'u32' | 'f32';
interface Slot { at: number; kind: Kind }

const SPECIAL = ['strength', 'perception', 'endurance', 'charisma', 'intelligence', 'agility', 'luck'] as const;

/** Поля правки и сборка файла. null — сейв не New Vegas или запись игрока не найдена. */
export function fosEditModel(bytes: Uint8Array, s: FosSave, rows: readonly ChangeFormRow[], fileName: string): EditModelDef | null {
  if (s.gameId !== 'fnv') return null;
  const player = rows.find((r) => r.id === 0x14), npc = rows.find((r) => r.id === 0x7);
  if (!player || player.c.offset === undefined) return null;
  const fields: EditFieldDef[] = [], slots = new Map<string, Slot>();
  const add = (f: EditFieldDef, slot: Slot) => { fields.push(f); slots.set(f.key, slot); };
  const P = player.c.offset, pd = player.c.data;

  // S.P.E.C.I.A.L. — базовая запись игрока
  const gSpecial = tr('fos.edit.special');
  const sa = npc?.c.offset !== undefined ? findSpecial(npc.c.data, s.header.playerName) : null;
  if (sa !== null && npc) SPECIAL.forEach((k, i) => add(
    { key: `special.${k}`, group: gSpecial, label: tr(`pl.${k}`), kind: 'uint', value: npc.c.data[sa + i]!, min: 1, max: 10, slider: true, hint: tr('fos.edit.specialHint') },
    { at: npc.c.offset! + sa + i, kind: 'u8' }));

  const gChar = tr('fos.edit.character');
  // имя и пол (имя — в заголовке и в базовой записи игрока; пол — флаг 1 в ACBS базовой записи)
  const hasAcbs = !!npc && (npc.c.flags & 0x2) !== 0;
  const female = hasAcbs ? (npc!.c.data[0]! & 1) : 0;
  if (sa !== null) {
    fields.push({ key: 'name', group: gChar, label: tr('fos.edit.name'), kind: 'string', value: s.header.playerName, maxLength: 32, hint: tr('fos.edit.charHint') });
    fields.push({ key: 'sex', group: gChar, label: tr('fos.edit.sex'), kind: 'uint', value: female, min: 0, max: 1, options: [{ value: 0, label: tr('fos.edit.male') }, { value: 1, label: tr('fos.edit.female') }] });
  }

  // значения актора: карма и опыт (постоянные значения)
  const av = readActorValues(pd);
  if (av) {
    const permAt = (i: number) => P + av.offset + (1 + AV_COUNT + i) * 5;
    add({ key: 'karma', group: gChar, label: tr('pl.karma'), kind: 'float', value: av.perm[AV.karma]!, min: -1000, max: 1000, slider: true, step: 5, hint: tr('fos.edit.charHint') }, { at: permAt(AV.karma), kind: 'f32' });
    add({ key: 'xp', group: gChar, label: tr('pl.xp'), kind: 'float', value: av.perm[AV.xp]!, min: 0, max: 1e7 }, { at: permAt(AV.xp), kind: 'f32' });
  }

  // вложенные очки навыков
  const sp = findSkillPoints(pd), gSkills = tr('fos.edit.skills');
  if (sp) for (const [id, key] of SKILLS) { const x = sp.get(id); if (x) add({ key: `skill.${key}`, group: gSkills, label: tr(`pl.skill.${key}`), kind: 'uint', value: x.value, min: 0, max: 100, slider: true, hint: tr('fos.edit.skillsHint') }, { at: P + x.at, kind: 'f32' }); }

  // инвентарь: количество каждого предмета (крышки — первыми)
  const inv = readInventory(pd, s.formIDs, av ? av.offset + 1160 : 0), gInv = tr('fos.edit.inventory');
  if (inv && !inv.unknownExtras.length) {
    const seen = new Set<number>();
    const items = [...inv.items].sort((a, b) => Number(b.id === 0xf) - Number(a.id === 0xf));
    for (const it of items as InventoryRaw[]) {
      if (seen.has(it.id)) continue; // один и тот же предмет несколькими записями — правим только первую
      seen.add(it.id);
      add({ key: `item.${it.id.toString(16)}`, group: gInv, label: it.id === 0xf ? tr('fos.hl.caps') : `0x${it.id.toString(16).toUpperCase().padStart(8, '0')}`, ref: it.id, kind: 'int', value: it.count, min: 0, max: 999999, hint: tr('fos.edit.inventoryHint') }, { at: P + it.countAt, kind: 'i32' });
    }
  }

  // напарники: если в сейве есть их инвентарь (запись изменена игрой), правим количество и добавляем предметы
  const companions: { id: number; name: string }[] = [];
  for (const [cid, name] of COMPANIONS) {
    const r = rows.find((x) => x.id === cid);
    if (!r || r.c.offset === undefined) continue;
    const ci = readInventory(r.c.data, s.formIDs);
    if (!ci || ci.unknownExtras.length) continue;
    companions.push({ id: cid, name });
    const g = tr('fos.edit.companionInv', { name }), seen = new Set<number>();
    for (const it of ci.items) {
      if (seen.has(it.id)) continue;
      seen.add(it.id);
      add({ key: `citem.${cid.toString(16)}.${it.id.toString(16)}`, group: g, label: `0x${it.id.toString(16).toUpperCase().padStart(8, '0')}`, ref: it.id, kind: 'int', value: it.count, min: 0, max: 999999, hint: tr('fos.edit.companionHint') }, { at: r.c.offset + it.countAt, kind: 'i32' });
    }
  }

  // репутация: слава и бесславие
  const gRep = tr('fos.edit.reputation');
  for (const r of rows) {
    if (r.c.type !== 43 || r.c.offset === undefined) continue;
    const rep = readReputation(r.id, r.c.data);
    if (!rep) continue;
    const id = `0x${r.id.toString(16).toUpperCase().padStart(8, '0')}`;
    add({ key: `rep.${r.id.toString(16)}.fame`, group: gRep, label: id, labelSuffix: tr('fos.edit.fame'), ref: r.id, kind: 'float', value: rep.fame, min: 0, max: 10000, slider: true, step: 1, hint: tr('fos.edit.repHint') }, { at: r.c.offset, kind: 'f32' });
    add({ key: `rep.${r.id.toString(16)}.infamy`, group: gRep, label: id, labelSuffix: tr('fos.edit.infamy'), ref: r.id, kind: 'float', value: rep.infamy, min: 0, max: 10000, slider: true, step: 1 }, { at: r.c.offset + 5, kind: 'f32' });
  }

  // счётчики Misc Stats (global data 0)
  const g0 = s.global1.find((g) => g.type === 0), gStats = tr('fos.edit.stats'), lang = getLocale();
  if (g0) for (const m of readFosMiscStats(g0.data, true)) add({ key: `stat.${m.name}`, group: gStats, label: STAT_INFO[m.name]?.[lang] ?? m.name, kind: 'uint', value: m.value, hint: tr('fos.edit.statsHint') }, { at: g0.offset + m.at, kind: 'u32' });

  // задания: выполнено / нет (байт флагов задания: 0x02 — выполнено, 0x01 — идёт)
  const gQuest = tr('fos.edit.quests'), questByKey = new Map<string, { at: number; flags: number }>();
  for (const r of rows) {
    if (r.c.type !== 9 || !(r.c.flags & 0x2) || r.c.offset === undefined) continue;
    const q = readQuest(r.id, r.c.flags, r.c.data);
    if (!q || !q.objectives.some((o) => o.displayed)) continue;
    const key = `quest.${r.id.toString(16)}`;
    fields.push({ key, group: gQuest, label: `0x${r.id.toString(16).toUpperCase().padStart(8, '0')}`, ref: r.id, kind: 'bool', value: q.completed ? 1 : 0, hint: tr('fos.edit.questsHint') });
    questByKey.set(key, { at: r.c.offset, flags: q.flags });
  }

  // места на карте: доп. данные маркера «… | 2c | флаги |» в конце changeForm REFR
  const markerAt = new Map<number, { at: number; state: 0 | 1 | 2 }>();
  for (const r of rows) {
    const d = r.c.data, n = d.length;
    if (r.c.type !== 0 || !(r.c.flags & 0x80000000) || r.c.offset === undefined || n < 4 || d[n - 4] !== 0x2c || d[n - 3] !== 0x7c || d[n - 1] !== 0x7c) continue;
    const f = d[n - 2]!;
    markerAt.set(r.id, { at: r.c.offset + n - 2, state: f & 2 ? 2 : f & 1 ? 1 : 0 });
  }
  const markerChanges = new Map<number, 0 | 1 | 2>();
  const markers: EditMapMarkers = {
    state: (id) => markerChanges.get(id) ?? markerAt.get(id)?.state ?? 0,
    original: (id) => markerAt.get(id)?.state ?? 0,
    set(id, st) { if ((markerAt.get(id)?.state ?? 0) === st) markerChanges.delete(id); else markerChanges.set(id, st); },
    changed: () => new Map(markerChanges),
    reset: () => markerChanges.clear(),
  };
  const refVersion = mostCommon(rows.filter((r) => r.c.type === 0).map((r) => r.c.version)) ?? 0;

  // добавление предметов игроку
  const pending: { target: string; id: number; count: number }[] = [];
  const additions: EditAdditions | undefined = inv && !inv.unknownExtras.length ? {
    targets: [{ key: 'player', label: tr('fos.edit.player') }, ...companions.map((c) => ({ key: `cf.${c.id.toString(16)}`, label: c.name }))],
    canAdd: (id) => (id >>> 24) < s.plugins.length && (id & 0xffffff) !== 0,
    add(target, id, count) {
      if (!this.canAdd(id)) throw new Error(tr('fos.edit.cantAdd'));
      const ex = pending.find((p) => p.target === target && p.id === id);
      if (ex) ex.count += count; else pending.push({ target, id, count });
    },
    remove(i) { pending.splice(i, 1); },
    list: () => pending.map((p) => ({ ...p })),
  } : undefined;

  const statSlot = (name: string) => slots.get(`stat.${name}`);

  // прохождение заданий по стадиям (эмуляция результат-скриптов)
  const questRecs = new Map<number, { rec: QuestRec; row: ChangeFormRow }>();
  let date = 0;
  for (const r of rows) {
    if (r.c.type !== 9) continue;
    const q = parseQuestRec(r.c.flags, r.c.data);
    if (!q) continue;
    questRecs.set(r.id, { rec: q, row: r });
    for (const st of q.stages ?? []) for (const e of st.entries) if (e.has && e.date > date) date = e.date;
  }
  const questVersion = mostCommon(rows.filter((r) => r.c.type === 9).map((r) => r.c.version)) ?? 27;
  const repRows = rows.filter((r) => r.c.type === 43);
  const invCount = new Map<number, number>();
  for (const it of inv?.items ?? []) invCount.set(it.id, (invCount.get(it.id) ?? 0) + it.count);
  let questCatalog: GameCatalog | null = null;
  const questOps: EditQuestOp[] = [];
  const simulate = () => {
    if (!questCatalog) throw new Error(tr('fos.edit.noCatalog'));
    const env: SimEnv = { catalog: questCatalog, loadOrder: s.plugins, quest: (id) => questRecs.get(id)?.rec ?? null, itemCount: (id) => invCount.get(id) ?? 0, date };
    return simulateQuests(env, questOps);
  };
  const quests: EditQuests = {
    attach(c) { questCatalog = c; },
    setStages(quest, stages) {
      const i = questOps.findIndex((o) => o.quest === quest);
      const op = { quest, stages: [...new Set(stages)].sort((a, b) => a - b) };
      if (i >= 0) questOps[i] = op; else questOps.push(op);
    },
    reset(quest) {
      const i = questOps.findIndex((o) => o.quest === quest);
      const op = { quest, stages: [], reset: true };
      if (i >= 0) questOps[i] = op; else questOps.push(op);
    },
    list: () => questOps.map((o) => ({ ...o, stages: [...o.stages] })),
    remove(i) { questOps.splice(i, 1); },
    clear() { questOps.length = 0; },
    preview: () => simulate().report,
  };

  return {
    fields, fileName, original: bytes, additions, markers, quests,
    async build(values, changed) {
      const out = bytes.slice(), dv = new DataView(out.buffer, out.byteOffset, out.byteLength);
      const write = (sl: Slot, v: number) => {
        if (sl.kind === 'u8') out[sl.at] = v;
        else if (sl.kind === 'i32') dv.setInt32(sl.at, v, true);
        else if (sl.kind === 'u32') dv.setUint32(sl.at, v, true);
        else dv.setFloat32(sl.at, v, true);
      };
      let dQuests = 0, dPlaces = 0;
      for (const key of changed) {
        if (key === 'name' || key === 'sex') continue; // ниже, при перестройке
        const q = questByKey.get(key);
        if (q) {
          const done = Number(values[key]) === 1;
          out[q.at] = done ? (q.flags | 0x2) & ~0x1 : (q.flags & ~0x2) | 0x1;
          dQuests += done ? 1 : -1;
          continue;
        }
        write(slots.get(key)!, Number(values[key]));
      }
      // места: где запись есть — правим флаги на месте; новые — отдельными записями ниже
      const fresh: number[] = [];
      for (const [id, st] of markerChanges) {
        const was = markerAt.get(id)?.state ?? 0;
        dPlaces += Number(st === 2) - Number(was === 2);
        const m = markerAt.get(id);
        if (m) out[m.at] = st === 2 ? 3 : st;
        else if (st) fresh.push(id);
      }
      // счётчики игры идут вместе с правкой, если пользователь не задал их сам
      for (const [name, dlt] of [['Quests Completed', dQuests], ['Locations Discovered', dPlaces]] as const) {
        const sl = statSlot(name);
        if (sl && dlt && !changed.has(`stat.${name}`)) dv.setUint32(sl.at, Math.max(0, dv.getUint32(sl.at, true) + dlt), true);
      }
      // задания по стадиям: опыт, карма, репутация и списание предметов — на месте; записи заданий и новые предметы — при перестройке
      const sim = questOps.length ? simulate() : null;
      const adds = pending.filter((p) => p.count > 0);
      const repAppend: { id: number; fame: number; infamy: number }[] = [];
      if (sim) {
        for (const [key, dlt, lo, hi] of [['xp', sim.report.xp, 0, 1e7], ['karma', sim.report.karma, -1000, 1000]] as const) {
          const sl = slots.get(key);
          if (!sl || !dlt) continue;
          const base = changed.has(key) ? Number(values[key]) : dv.getFloat32(sl.at, true);
          dv.setFloat32(sl.at, Math.max(lo, Math.min(hi, base + dlt)), true);
        }
        for (const [id, r] of sim.rep) {
          const row = repRows.find((x) => x.id === id), cur = row ? readReputation(id, row.c.data) : null;
          const fame = Math.max(0, r.setFame ?? (cur?.fame ?? 0) + r.fame), infamy = Math.max(0, r.setInfamy ?? (cur?.infamy ?? 0) + r.infamy);
          if (row && cur && row.c.offset !== undefined) { dv.setFloat32(row.c.offset, fame, true); dv.setFloat32(row.c.offset + 5, infamy, true); }
          else repAppend.push({ id, fame, infamy });
        }
        for (const [id, n] of sim.items) {
          if (n > 0) { const ex = adds.find((a) => a.target === 'player' && a.id === id); if (ex) ex.count += n; else adds.push({ target: 'player', id, count: n }); }
          else if (n < 0) { const sl = slots.get(`item.${id.toString(16)}`); if (sl) dv.setInt32(sl.at, Math.max(0, dv.getInt32(sl.at, true) + n), true); }
        }
        let dq = 0;
        for (const [id, q] of sim.quests) dq += Number(!!((q.flags ?? 0) & 2)) - Number(!!((questRecs.get(id)?.rec.flags ?? 0) & 2));
        const sl = statSlot('Quests Completed');
        if (sl && dq && !changed.has('stat.Quests Completed')) dv.setUint32(sl.at, Math.max(0, dv.getUint32(sl.at, true) + dq), true);
      }
      const newName = changed.has('name') ? String(values.name).trim() : null, newSex = changed.has('sex') ? Number(values.sex) : null;
      if (newName !== null && !newName) throw new Error(tr('fos.edit.nameEmpty'));
      // пол при уже записанном ACBS — правка одного бита на месте
      if (newSex !== null && hasAcbs) out[npc!.c.offset!] = (out[npc!.c.offset!]! & ~1) | newSex;
      const needSexInsert = newSex !== null && !hasAcbs && newSex === 1;
      if (!fresh.length && !adds.length && newName === null && !needSexInsert && !sim) return out;

      // перестройка: длины записей меняются
      const s2 = parseFos(out), formIDs = [...s2.formIDs], extraIDs: number[] = [];
      const refOf = (id: number): Uint8Array => {
        if ((id >>> 24) === 0 && id < 0x400000) return new Uint8Array([0x40 | (id >> 16), (id >> 8) & 255, id & 255]);
        let i = formIDs.indexOf(id);
        if (i < 0) { formIDs.push(id); extraIDs.push(id); i = formIDs.length - 1; }
        const v = i + 1;
        return new Uint8Array([(v >> 16) & 0x3f, (v >> 8) & 255, v & 255]);
      };
      const data = new Map<number, Uint8Array>();
      for (const target of new Set(adds.map((a) => a.target))) {
        const who = target === 'player' ? 0x14 : parseInt(target.slice(3), 16);
        const pi = s2.changeForms.findIndex((c) => resolveRef(c.refRaw, s2.formIDs) === who);
        const pd2 = s2.changeForms[pi]!.data, av2 = who === 0x14 ? readActorValues(pd2) : null;
        const inv2 = readInventory(pd2, s2.formIDs, av2 ? av2.offset + 1160 : 0)!;
        // уже есть такой предмет — прибавляем к количеству на месте; нет — новая запись
        const have = new Map(inv2.items.map((it) => [it.id, it]));
        const patched = pd2.slice(), pdv = new DataView(patched.buffer);
        const fresh2: { ref: Uint8Array; count: number }[] = [];
        for (const a of adds.filter((x) => x.target === target)) {
          const h = have.get(a.id);
          if (h) pdv.setInt32(h.countAt, Math.min(999999, pdv.getInt32(h.countAt, true) + a.count), true);
          else fresh2.push({ ref: refOf(a.id), count: a.count });
        }
        data.set(pi, appendInventory(patched, inv2, fresh2));
      }
      // имя и вставка ACBS в базовую запись игрока
      let header: { at: number; remove: number; insert: Uint8Array } | undefined;
      const flagsMap = new Map<number, number>();
      if (newName !== null || needSexInsert) {
        const ni = s2.changeForms.findIndex((c) => resolveRef(c.refRaw, s2.formIDs) === 0x7);
        let nd = s2.changeForms[ni]!.data;
        if (newName !== null) {
          const nb = encodeStr(newName, /[\u0400-\u04ff]/.test(newName) ? 'windows-1251' : 'windows-1252');
          const at = findSpecial(nd, s2.header.playerName)! + 8, oldLen = nd[at]! | (nd[at + 1]! << 8);
          nd = concatBytes(nd.subarray(0, at), pstr(nb), nd.subarray(at + 2 + 1 + oldLen + 1));
          // в заголовке длина имени — в байтах исходной кодировки: берём её из файла
          const hl = out[s2.header.nameAt]! | (out[s2.header.nameAt + 1]! << 8);
          header = { at: s2.header.nameAt, remove: 2 + 1 + hl + 1, insert: pstr(nb) };
        }
        if (needSexInsert) {
          // ACBS: флаги u32 (1 — женский) | усталость u16 200 | бартер u16 | уровень i16 | мин u16 1 | макс u16 | скорость u16 100 | карма f32 | расположение i16 35 | шаблон u16, затем «|»
          const acbs = new Uint8Array(25), adv = new DataView(acbs.buffer);
          adv.setUint32(0, 1, true); adv.setUint16(4, 200, true); adv.setInt16(8, s2.header.level, true); adv.setUint16(10, 1, true); adv.setUint16(14, 100, true); adv.setInt16(20, 35, true); acbs[24] = 0x7c;
          nd = concatBytes(acbs, nd);
          flagsMap.set(ni, s2.changeForms[ni]!.flags | 0x2);
        }
        data.set(ni, nd);
      }
      // записи заданий: перезапись найденных, новые — в конец
      const append: ChangeForm[] = [];
      for (const [id, q] of sim?.quests ?? []) {
        const w = writeQuestRec(q);
        const qi = s2.changeForms.findIndex((c) => c.type === 9 && resolveRef(c.refRaw, s2.formIDs) === id);
        if (qi >= 0) { data.set(qi, w.data); flagsMap.set(qi, w.cfFlags); }
        else append.push({ refRaw: refOf(id), flags: w.cfFlags, type: 9, version: questVersion, len2: 0, data: w.data, sizeClass: 0 });
      }
      const repFlags = mostCommon(repRows.map((r) => r.c.flags)) ?? 0x2, repVersion = mostCommon(repRows.map((r) => r.c.version)) ?? questVersion;
      for (const r of repAppend) {
        const d = new Uint8Array(10), rdv = new DataView(d.buffer);
        rdv.setFloat32(0, r.fame, true); d[4] = 0x7c; rdv.setFloat32(5, r.infamy, true); d[9] = 0x7c;
        append.push({ refRaw: refOf(r.id), flags: repFlags, type: 43, version: repVersion, len2: 0, data: d, sizeClass: 0 });
      }
      append.push(...fresh.map((id) => ({
        refRaw: refOf(id), flags: 0x80000000, type: 0, version: refVersion, len2: 0,
        data: new Uint8Array([0x04, 0x7c, 0x2c, 0x7c, markerChanges.get(id) === 2 ? 3 : 1, 0x7c]), sizeClass: 0,
      })));
      return rebuildFos(out, s2, { data, append, formIDs: extraIDs, header, flags: flagsMap });
    },
  };
}

function mostCommon(a: number[]): number | undefined {
  const m = new Map<number, number>();
  for (const x of a) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].sort((x, y) => y[1] - x[1])[0]?.[0];
}

/** Напарники New Vegas: ссылка ACHR/ACRE в мире → имя (FalloutNV.esm). */
const COMPANIONS: [number, string][] = [
  [0x96bce, 'Craig Boone'], [0x10d8eb, 'Arcade Gannon'], [0x135f19, 'Rose of Sharon Cassidy'], [0xe32a9, 'Veronica'],
  [0xe6105, 'Raul'], [0x13d830, 'Lily'], [0x15f9c0, 'Lily'], [0x1732d1, 'ED-E'], [0x1732d0, 'ED-E'], [0x1732cf, 'ED-E'], [0x10d8df, 'Rex'],
];

const pstr = (b: Uint8Array) => concatBytes(new Uint8Array([b.length & 255, b.length >> 8, 0x7c]), b, new Uint8Array([0x7c]));
function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let p = 0;
  for (const x of parts) { out.set(x, p); p += x.length; }
  return out;
}
