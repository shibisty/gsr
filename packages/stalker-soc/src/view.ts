// Разобранный сейв «Тени Чернобыля» для вкладок: персонаж, инвентарь, задания, мир (кто жив, кого убил игрок),
// карта по уровням, статистика. Названия — из встроенного набора (data.ts); без него — id секций.
import { readEntityState, serverClassOf, type EntityState, type XrayGame } from './entities';
import { readRegistry, type XrayRegistry } from './registry';
import type { XraySave, XrayObject } from './sav';
import { socGrade, socText, type SocData, type SocLevel, type SocSection } from './data';
import { Ltx } from './ltx';
import { readSocTreasures, type SocTreasure } from './treasures';
import { readActorScript, type XrayActorScript } from './pstor';
import type { XrayPlayer } from './player';

export interface SocObject {
  o: XrayObject;
  e: EntityState | null;
  sec: SocSection | undefined;
  level: SocLevel | undefined;
}
export interface SocInvGroup { section: string; name: string; kind: string; count: number; weight: number; cost: number; ids: number[]; condition?: number; rounds?: number }
export interface SocTaskView {
  id: string; title: string;
  /** 0 провалено, 1 выполняется, 2 выполнено. */
  state: number;
  active: boolean;
  received: number; finished: number;
  objectives: { text: string; state: number }[];
  /** Описание задания (ЧН, ЗП). */
  description?: string;
  /** Id задания в данных игры (у ЧН отличается от id в сейве). */
  cfg?: string;
}
export interface SocKill { key: string; label: string; count: number }
export interface SocView {
  /** Игра: soc — Тень Чернобыля, cs — Чистое небо, cop — Зов Припяти. */
  game: XrayGame;
  data: SocData | null;
  format: 'soc' | 'cs' | 'openxray';
  actor: {
    id: number; name: string; community: string; communityName: string;
    rank: number; rankName: string; reputation: number; reputationName: string;
    money: number; health: number; level: SocLevel | undefined; pos: [number, number, number]; graphId: number;
  } | null;
  inventory: SocInvGroup[];
  weight: number;
  tasks: SocTaskView[];
  articles: { id: string; name: string; group: string; time: number }[];
  news: { caption: string; text: string; time: number }[];
  infos: { id: string; time: number }[];
  stats: { section: string; key: string; count: number; points: number }[];
  /** Мир: существа по уровням. */
  objects: SocObject[];
  killedByActor: { stalkers: SocKill[]; monsters: SocKill[] };
  people: { community: string; label: string; alive: number; dead: number }[];
  mapSpots: { objectId: number; spot: string; hint: string; level: SocLevel | undefined; pos: [number, number, number] | null }[];
  /** Чтение состояния объектов: разобрано / всего, ошибки по классам. */
  parse: { ok: number; total: number; unknown: number; errors: Map<string, number> };
  registry: XrayRegistry | null;
  /** Тайники (treasure_manager): пусто, если блок в client data актёра не найден. */
  treasures: SocTreasure[];
  /** Сложность, переменные скриптов актёра (pstor) и погода; смещения значений — в теле сейва. */
  script: (XrayActorScript & { bodyOff: number }) | null;
  /** Игрок из <сейв>.player.ltx (ЗП, объекты 129): инвентарь и инфопоршни берутся оттуда. */
  player: XrayPlayer | null;
}

/** Время X-Ray (мс от 1 г.) → число мс для дат JS не годится; храним как часы игры от начала сейва — отдаём мс. */
const ms = (t: bigint) => Number(t);

export function buildSocView(s: XraySave, d: SocData | null, ltx?: Ltx | null, game: XrayGame = 'soc', player: XrayPlayer | null = null): SocView {
  const levelById = new Map((d?.levels ?? []).map((l) => [l.id, { ...l, title: socText(d, l.title) }]));
  const levelOf = (gid: number | undefined) => (gid !== undefined && d && gid < d.graphLevels.length ? levelById.get(d.graphLevels[gid]!) : undefined);
  const clsOf = (section: string) => d?.classes[section] ?? ltx?.get(section, 'class')?.trim().toUpperCase();
  const parse = { ok: 0, total: s.objects.length, unknown: 0, errors: new Map<string, number>() };
  const objects: SocObject[] = s.objects.map((o) => {
    const server = serverClassOf(clsOf(o.section), game);
    let e: EntityState | null = null;
    if (!server) parse.unknown++;
    else {
      try { e = readEntityState(o.state, o.version, server); if (e.rest === 0) parse.ok++; else parse.errors.set(server, (parse.errors.get(server) ?? 0) + 1); }
      catch { parse.errors.set(server, (parse.errors.get(server) ?? 0) + 1); }
    }
    return { o, e, sec: d?.sections[o.section], level: levelOf(e?.graphId) };
  });
  const byId = new Map(objects.map((x) => [x.o.id, x]));
  const T = (id: string | undefined) => socText(d, id);
  // одинаковые названия (actor_dolg и dolg → «Долг») различаем по id
  const names = new Map<string, number>();
  for (const c of d?.communities ?? []) names.set(T(c.id), (names.get(T(c.id)) ?? 0) + 1);
  const commName = (i: number | undefined) => {
    const c = d?.communities.find((x) => x.index === i);
    if (!c) return { id: String(i ?? '?'), name: String(i ?? '?') };
    const n = T(c.id);
    return { id: c.id, name: (names.get(n) ?? 0) > 1 && c.id.startsWith('actor_') ? `${n} (${c.id})` : n };
  };

  // ---------- актёр ----------
  const a = objects.find((x) => x.o.section === 'actor');
  let actor: SocView['actor'] = null;
  if (a?.e) {
    const c = commName(a.e.community);
    actor = {
      id: a.o.id, name: a.e.characterName || T(d?.characters[a.e.specificCharacter ?? '']?.name) || T('actor_name') || (game === 'soc' ? 'Меченый' : game === 'cs' ? 'Шрам' : 'Дегтярёв'),
      community: c.id, communityName: c.name,
      rank: player?.rank ?? a.e.rank ?? 0, rankName: d ? T(socGrade(d.ranks, player?.rank ?? a.e.rank ?? 0)) : '',
      reputation: player?.reputation ?? a.e.reputation ?? 0, reputationName: d ? T(socGrade(d.reputation, player?.reputation ?? a.e.reputation ?? 0)) : '',
      money: player?.money ?? a.e.money ?? 0, health: player?.health ?? a.e.health ?? 0, level: a.level, pos: a.o.pos, graphId: a.e.graphId ?? 0,
    };
  }

  // ---------- инвентарь ----------
  const groups = new Map<string, SocInvGroup>();
  let weight = 0;
  if (a) for (const x of objects) {
    if (x.o.parent !== a.o.id || x.o.id === a.o.id) continue;
    const g = groups.get(x.o.section) ?? { section: x.o.section, name: T(x.sec?.name) || x.o.section, kind: x.sec?.kind ?? 'misc', count: 0, weight: 0, cost: 0, ids: [] };
    g.count++; g.ids.push(x.o.id);
    const w = x.sec?.weight ?? 0, c = x.sec?.cost ?? 0;
    g.weight += w; g.cost += c; weight += w;
    if (x.e?.condition !== undefined) g.condition = Math.min(g.condition ?? 1, x.e.condition);
    if (x.e?.boxElapsed !== undefined) g.rounds = (g.rounds ?? 0) + x.e.boxElapsed;
    groups.set(x.o.section, g);
  }
  // инвентарь в .player.ltx (в сейве у актёра предметов нет)
  if (player && !groups.size) for (const it of player.items) {
    const sec = d?.sections[it.section];
    const g = groups.get(it.section) ?? { section: it.section, name: T(sec?.name) || it.section, kind: sec?.kind ?? 'misc', count: 0, weight: 0, cost: 0, ids: [] };
    g.count++;
    g.weight += sec?.weight ?? 0; g.cost += sec?.cost ?? 0; weight += sec?.weight ?? 0;
    g.condition = Math.min(g.condition ?? 1, it.condition);
    if (it.box !== undefined) g.rounds = (g.rounds ?? 0) + it.box;
    groups.set(it.section, g);
  }
  const KIND_ORDER = ['weapon', 'ammo', 'grenade', 'outfit', 'artefact', 'medicine', 'food', 'device', 'addon', 'quest', 'misc'];
  const inventory = [...groups.values()].sort((x, y) => KIND_ORDER.indexOf(x.kind) - KIND_ORDER.indexOf(y.kind) || x.name.localeCompare(y.name));

  // ---------- реестры ----------
  const c9 = s.chunks.find((c) => c.id === 9);
  let registry: XrayRegistry | null = null;
  try { if (c9) registry = readRegistry(s.body.subarray(c9.off, c9.off + c9.size), s.header.aLifeVersion ?? 3); } catch { registry = null; }
  const aid = a?.o.id ?? 0;
  // ЧН: id задания в сейве — номер, описание из task_manager ищем по заголовку (name)
  const byName = new Map<string, string>();
  if (game === 'cs') for (const [k, x] of Object.entries(d?.tasks ?? {})) if (x.name) byName.set(x.name, k);
  const tasks: SocTaskView[] = (registry?.tasks.get(aid) ?? []).map((t) => {
    const cfg = d?.tasks[t.id] ? t.id : byName.get(t.title);
    const def = cfg ? d?.tasks[cfg] : undefined;
    const title = T(t.title || def?.title || t.id);
    const objs = registry!.format === 'soc' ? t.objectives : t.objectives;
    return {
      id: t.id, title, state: t.state, active: registry!.activeTask === t.id, received: ms(t.receiveTime), finished: ms(t.finishTime),
      objectives: objs.map((o, i) => ({ text: T(o.description || o.title || def?.objectives[i]?.text), state: o.state })),
      ...(game !== 'soc' && t.objectives[0]?.description ? { description: T(t.objectives[0].description) } : {}),
      ...(cfg ? { cfg } : {}),
    };
  });
  const articles = (registry?.articles.get(aid) ?? []).map((x) => ({ id: x.id, name: T(d?.articles[x.id]?.name ?? x.id), group: d?.articles[x.id]?.group ?? '', time: ms(x.time) }));
  const news = (registry?.news.get(aid) ?? []).map((x) => ({ caption: socText(d, x.caption), text: socText(d, x.text), time: ms(x.time) }));
  const infos = (registry?.info.get(aid) ?? []).map((x) => ({ id: x.id, time: ms(x.time) }));
  if (player && !infos.length) for (const id of player.infos) infos.push({ id, time: 0 });
  const stats = (registry?.stats.get(aid) ?? []).flatMap((sec) => sec.data.map((x) => ({ section: sec.key, key: x.key, count: x.count, points: x.points })));

  // ---------- мир: люди и монстры ----------
  const people = new Map<string, { community: string; label: string; alive: number; dead: number }>();
  const killS = new Map<string, SocKill>(), killM = new Map<string, SocKill>();
  for (const x of objects) {
    const k = x.sec?.kind;
    if ((k !== 'stalker' && k !== 'monster') || !x.e || x.o.id === aid) continue;
    const dead = (x.e.health ?? 1) <= 0;
    if (k === 'stalker') {
      const c = commName(x.e.community);
      const p = people.get(c.id) ?? { community: c.id, label: c.name, alive: 0, dead: 0 };
      if (dead) p.dead++; else p.alive++;
      people.set(c.id, p);
      if (dead && x.e.killerId === aid) { const q = killS.get(c.id) ?? { key: c.id, label: c.name, count: 0 }; q.count++; killS.set(c.id, q); }
    } else if (dead && x.e.killerId === aid) {
      const cls = x.sec?.cls ?? '?';
      const q = killM.get(cls) ?? { key: cls, label: cls, count: 0 }; q.count++; killM.set(cls, q);
    }
  }

  // ---------- метки карты ----------
  const mapSpots = [...(registry?.mapSpots.values() ?? [])].flat().map((m) => {
    const t = byId.get(m.objectId);
    return { objectId: m.objectId, spot: m.spot, hint: socText(d, m.hint), level: t?.level, pos: t ? t.o.pos : null };
  });
  const treasures = readSocTreasures(s, d, objects, new Set(mapSpots.filter((m) => m.spot === 'treasure').map((m) => m.objectId)));
  const actorObj = s.objects.find((o) => o.section === 'actor');
  const sc = actorObj?.client.length ? readActorScript(actorObj.client, game) : null;
  const script = sc && actorObj ? { ...sc, bodyOff: actorObj.clientOff } : null;

  return {
    game, data: d, format: registry?.format ?? ((s.header.aLifeVersion ?? 3) < 7 ? 'soc' : 'openxray'), actor, inventory, weight, tasks, articles, news, infos, stats, objects,
    killedByActor: { stalkers: [...killS.values()].sort((x, y) => y.count - x.count), monsters: [...killM.values()].sort((x, y) => y.count - x.count) },
    people: [...people.values()].sort((x, y) => y.alive + y.dead - x.alive - x.dead), mapSpots, parse, registry, treasures, player, script,
  };
}
