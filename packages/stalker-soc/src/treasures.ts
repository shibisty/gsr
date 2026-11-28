// Тайники «Тени Чернобыля» (treasure_manager.script). Состояние хранится в client data актёра — это то, что пишет
// actor_binder:save: сложность (+128, если есть менеджер тайников), pstor, погода, пси-антенна, затем
// treasure_manager.save: u16 n, n × (u16 story_id ящика, bool active, bool done), дальше task_manager и детектор.
// done — тайник выдан (игрок узнал о нём и вещи появились в ящике), active — выдан и ещё не опустошён.
// Блок ищется по образцу: u16 = число тайников набора, затем n записей с story_id ящиков из treasure_manager.ltx.
import { tr } from '@gsrjs/core';
import { socText, type SocData, type SocLevel } from './data';
import type { XraySave } from './sav';
import type { SocObject } from './view';

/** 0 — не выдан, 1 — выдан, вещи в ящике (метка на карте), 2 — выдан и опустошён. */
export type SocTreasureState = 0 | 1 | 2;

export interface SocTreasure {
  id: string;
  name: string;
  descr: string;
  target: number;
  state: SocTreasureState;
  /** Смещения байтов-флагов в теле сейва, которые при выдаче ставятся в 1 (ТЧ: active и done; ЗП: given). */
  at: number[];
  /** ТЧ — вещи создаются при выдаче; ЗП — вещи уже лежат в мире, выдача только открывает метку; ЧН — только просмотр. */
  mode: 'soc' | 'cop' | 'cs';
  box: { id: number; level: SocLevel | undefined; pos: [number, number, number]; graphId: number; node: number } | null;
  /** Что сейчас лежит в ящике (секции). */
  inside: string[];
  /** Что даёт тайник при выдаче: секция, количество (у патронов — число патронов). */
  items: [string, number][];
  community: string[];
  spot: boolean;
}

export function readSocTreasures(s: XraySave, d: SocData | null, objects: SocObject[], spotIds: Set<number>): SocTreasure[] {
  if (!d) return [];
  if (d.secrets?.length) return readCopSecrets(s, d, objects, spotIds);
  if (Object.values(d.treasures).some((t) => t.targetName)) return readCsTreasures(d, objects, spotIds);
  const actor = s.objects.find((o) => o.section === 'actor');
  const defs = Object.entries(d.treasures), n = defs.length;
  if (!actor || !n) return [];
  const c = actor.client, dv = new DataView(c.buffer, c.byteOffset, c.byteLength);
  const byTarget = new Map(defs.map(([id, t]) => [t.target, id]));
  let at = -1;
  for (let i = 0; i + 2 + n * 4 <= c.length && at < 0; i++) {
    if (dv.getUint16(i, true) !== n) continue;
    let ok = true;
    for (let k = 0; k < n && ok; k++) { const p = i + 2 + k * 4; ok = byTarget.has(dv.getUint16(p, true)) && c[p + 2]! <= 1 && c[p + 3]! <= 1; }
    if (ok) at = i;
  }
  if (at < 0) return [];
  const byStory = new Map<number, SocObject>();
  for (const x of objects) if (x.e?.storyId !== undefined && x.e.storyId !== 0xffffffff) byStory.set(x.e.storyId, x);
  const children = new Map<number, string[]>();
  for (const x of objects) if (x.o.parent !== 0xffff) { const l = children.get(x.o.parent) ?? []; l.push(x.o.section); children.set(x.o.parent, l); }
  const out: SocTreasure[] = [];
  for (let k = 0; k < n; k++) {
    const p = at + 2 + k * 4, target = dv.getUint16(p, true), id = byTarget.get(target)!, t = d.treasures[id]!;
    const active = c[p + 2] === 1, done = c[p + 3] === 1;
    const b = byStory.get(target);
    out.push({
      id, name: socText(d, t.name), descr: socText(d, t.descr), target,
      state: !done ? 0 : active ? 1 : 2,
      at: [actor.clientOff + p + 2, actor.clientOff + p + 3], mode: 'soc',
      box: b ? { id: b.o.id, level: b.level, pos: b.o.pos, graphId: b.e?.graphId ?? 0, node: b.e?.node ?? 0 } : null,
      inside: b ? children.get(b.o.id) ?? [] : [],
      items: t.items ?? [], community: t.community ?? [], spot: b ? spotIds.has(b.o.id) : false,
    });
  }
  return out.sort((a, b) => a.target - b.target);
}

/**
 * «Чистое небо»: treasure_manager.save пишет по два bool (active, «куплен») на тайник в порядке обхода pairs() таблицы
 * с ключами-именами секций — без самих имён. Порядок Lua 5.1 воспроизводится точно (luatable.ts, сверено с настоящей Lua 5.1),
 * но список тайников в сейвах игры отличается от конфигов (300 против 302, у сейвов другой версии — сильнее), так что флаги
 * к тайникам надёжно не привязать. Поэтому состояние — по меткам: выданный тайник всегда имеет метку «treasure» на ящике
 * (32 выданных = 32 метки на сейвах пользователя); опустошённый от невыданного не отличить. Правки нет.
 */
export function readCsTreasures(d: SocData, objects: SocObject[], spotIds: Set<number>): SocTreasure[] {
  const byName = new Map<string, SocObject>();
  for (const x of objects) byName.set(x.o.name, x);
  const children = new Map<number, string[]>();
  for (const x of objects) if (x.o.parent !== 0xffff) { const l = children.get(x.o.parent) ?? []; l.push(x.o.section); children.set(x.o.parent, l); }
  const out: SocTreasure[] = [];
  for (const [id, t] of Object.entries(d.treasures)) {
    if (id === 'test_treasure' || !t.targetName) continue;
    const b = byName.get(t.targetName), spot = b ? spotIds.has(b.o.id) : false;
    out.push({
      id, name: socText(d, t.name), descr: socText(d, t.descr), target: b?.o.id ?? -1, state: spot ? 1 : 0, at: [], mode: 'cs',
      box: b ? { id: b.o.id, level: b.level, pos: b.o.pos, graphId: b.e?.graphId ?? 0, node: b.e?.node ?? 0 } : null,
      inside: b ? children.get(b.o.id) ?? [] : [],
      items: t.items ?? [], community: t.community ?? [], spot,
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'ru', { numeric: true }));
}

/** Текст метки тайника на карте — как в give_treasure. */
export function treasureHint(t: Pick<SocTreasure, 'name' | 'descr'>): string {
  return `%c[255,238,155,23]${t.name}\\n%c[default]${t.descr}`;
}

/** Разложить «секция, число» в предметы: у патронов число — это патроны, пачки по box_size (как se_respawn.create_ammo). */
export function treasureSpawns(d: SocData, items: [string, number][]): { section: string; box?: number }[] {
  const out: { section: string; box?: number }[] = [];
  for (const [section, n] of items) {
    const box = d.sections[section]?.box;
    if (box && d.sections[section]?.kind === 'ammo') {
      let left = n;
      while (left > box) { out.push({ section, box }); left -= box; }
      if (left > 0) out.push({ section, box: left });
    } else for (let i = 0; i < n; i++) out.push({ section });
  }
  return out;
}

/**
 * «Зов Припяти» (treasure_manager.script, CTreasureManager:save, с set_save_marker): bool items_spawned,
 * u16 n × (u16 id предмета, u16 id ограничителя тайника), u16 m × (u16 id ограничителя, bool given, bool checked, u8 to_find), u16 маркер.
 * Тайник — ограничитель с именем из secrets.ltx; вещи заранее лежат в мире, выдача (given) только ставит метку на карте.
 */
export function readCopSecrets(s: XraySave, d: SocData, objects: SocObject[], spotIds: Set<number>): SocTreasure[] {
  const actor = s.objects.find((o) => o.section === 'actor');
  if (!actor) return [];
  const names = new Set(d.secrets ?? []);
  const restr = new Map<number, SocObject>();
  for (const x of objects) if (names.has(x.o.name)) restr.set(x.o.id, x);
  const c = actor.client, dv = new DataView(c.buffer, c.byteOffset, c.byteLength);
  for (let i = 0; i + 5 < c.length; i++) {
    if (c[i]! > 1) continue;
    const n = dv.getUint16(i + 1, true);
    let p = i + 3 + n * 4;
    if (p + 2 > c.length) continue;
    const m = dv.getUint16(p, true);
    if (m !== restr.size && m !== names.size) continue;
    const end = p + 2 + m * 5;
    if (end + 2 > c.length || dv.getUint16(end, true) !== end - i) continue; // маркер: длина данных менеджера
    const items = new Map<number, number>();
    for (let k = 0; k < n; k++) items.set(dv.getUint16(i + 3 + k * 4, true), dv.getUint16(i + 5 + k * 4, true));
    const byRestr = new Map<number, string[]>();
    const byId = new Map(objects.map((x) => [x.o.id, x]));
    for (const [item, r] of items) { const o = byId.get(item); if (o && o.o.parent === 0xffff) { const l = byRestr.get(r) ?? []; l.push(o.o.section); byRestr.set(r, l); } }
    const out: SocTreasure[] = [];
    p += 2;
    for (let k = 0; k < m; k++, p += 5) {
      const rid = dv.getUint16(p, true), x = restr.get(rid);
      if (!x) continue;
      const given = c[p + 2] === 1, checked = c[p + 3] === 1, toFind = c[p + 4]!;
      const inside = byRestr.get(rid) ?? [];
      const counts = new Map<string, number>(); for (const sec of inside) counts.set(sec, (counts.get(sec) ?? 0) + 1);
      out.push({
        id: x.o.name, name: /_hiding_place_(\d+)$/.test(x.o.name) ? tr('xr.secret', { n: x.o.name.match(/(\d+)$/)![1]! }) : x.o.name, descr: '', target: rid,
        state: checked || (given && toFind === 0) ? 2 : given ? 1 : 0,
        at: [actor.clientOff + p + 2], mode: 'cop',
        box: { id: rid, level: x.level, pos: x.o.pos, graphId: x.e?.graphId ?? 0, node: x.e?.node ?? 0 },
        inside, items: [...counts], community: [], spot: spotIds.has(rid),
      });
    }
    return out.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  }
  return [];
}
