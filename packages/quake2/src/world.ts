// Объекты карты Quake II (<карта>.sav) для вкладки «Карта» и их правка — как у Quake:
//  • «убрать» — edict_t.inuse = 0: ReadLevel читает запись, но gi.linkentity и G_RunFrame такой edict пропускают
//    (размер файла и ссылки других edict на него не меняются); у живого монстра +1 к level.killed_monsters;
//  • «подобрать» — предмет переносится в игрока (s.origin по углу bbox игрока): Touch_Item сработает на первом
//    кадре (G_TouchTriggers), игра сама положит предмет в инвентарь;
//  • перенос игрока — s.origin и s.old_origin игрока в <карта>.sav и ps.pmove.origin клиента в game.ssv
//    (по нему ходит Pmove; без game.ssv перенос недоступен).
import { getLocale, tr } from '@gsrjs/core';
import { QUAKE_NAMES, quakeYaw, type QuakeMapObject, type QuakeObjectKind } from '@gsrjs/quake';
import { Q2_ITEMS } from './items';
import { cstr, EDICT, LEVEL, type Q2Level } from './save';

export const Q2E = { ...EDICT, old_origin: 28, mins: 188, maxs: 200, absmin: 212, absmax: 224 } as const;
const SVF_NOCLIENT = 1;

const loc = (t: { ru: string; en: string }) => (getLocale() === 'en' ? t.en : t.ru);
export function q2Name(cls: string): string {
  const it = Q2_ITEMS.find((i) => i.cls === cls);
  if (it?.name) { const k = `q2.item.${it.name}`, s = tr(k); return s === k ? it.name : s; }
  return QUAKE_NAMES[cls] ? loc(QUAKE_NAMES[cls]!) : cls;
}
export function q2Kind(cls: string): QuakeObjectKind | null {
  if (cls === 'player') return 'player';
  if (cls.startsWith('monster_')) return 'enemy';
  if (cls.startsWith('key_')) return 'key';
  if (/^(item_health|item_armor|ammo_|item_ancient_head|item_adrenaline)/.test(cls)) return 'supply';
  if (cls.startsWith('weapon_') || cls.startsWith('item_')) return 'item';
  if (cls.startsWith('func_door')) return 'door';
  if (cls === 'target_changelevel') return 'exit';
  if (cls === 'misc_teleporter' || cls === 'misc_teleporter_dest' || cls === 'func_button' || cls === 'target_secret' || cls === 'info_player_start') return 'other';
  return null;
}
/** Имя карты из mapcmd / map: «*mine3$mine2c» → mine3, «eou4_.cin+*fact1» → fact1. */
export const q2MapOf = (s: string): string => (s.split('+').pop() ?? '').replace(/^\*/, '').replace(/\$.*$/, '').replace(/\.(cin|pcx|dm2)$/i, '').trim().toLowerCase();

export interface Q2Bytes { b: Uint8Array; dv: DataView }
const vec = (x: Q2Bytes, at: number): [number, number, number] => [x.dv.getFloat32(at, true), x.dv.getFloat32(at + 4, true), x.dv.getFloat32(at + 8, true)];

export function q2Objects(x: Q2Bytes, level: Q2Level): QuakeMapObject[] {
  const out: QuakeMapObject[] = [];
  const byName = new Map<string, number[]>();
  for (const e of level.edicts) if (e.strings.target) byName.set(e.strings.target, [...(byName.get(e.strings.target) ?? []), e.index]);
  const ents = new Map(level.edicts.map((e) => [e.index, e]));
  for (const e of level.edicts) {
    const cls = e.strings.classname ?? '';
    const kind = q2Kind(cls);
    if (!kind) continue;
    const at = e.at, i32 = (o: number) => x.dv.getInt32(at + o, true);
    if (!i32(Q2E.inuse)) continue;
    const a = vec(x, at + Q2E.absmin), b = vec(x, at + Q2E.absmax), org = vec(x, at + Q2E.origin);
    const brush = (e.strings.model ?? '').startsWith('*');
    let pos: [number, number, number] = brush ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] : org;
    const hidden = (i32(Q2E.svflags) & SVF_NOCLIENT) !== 0;
    const o: QuakeMapObject = { id: `e${e.index}`, kind, name: e.strings.targetname ?? cls, label: q2Name(cls), cls, file: e.strings.model ?? '', pos, active: !hidden || kind === 'exit', edits: [] };
    if (kind === 'player' || kind === 'enemy') o.yaw = quakeYaw(x.dv.getFloat32(at + Q2E.angles + 4, true));
    if (kind === 'enemy') {
      const hp = i32(Q2E.health), dead = i32(Q2E.deadflag) !== 0 || hp <= 0;
      o.health = dead ? Math.min(0, hp) : hp;
      o.active = !dead && !hidden;
      if (!dead) o.edits!.push({ key: `rm:${e.index}`, label: tr('q2.map.remove') });
    }
    if (kind === 'item' || kind === 'supply' || kind === 'key') {
      if (!hidden) o.edits!.push({ key: `pull:${e.index}`, label: tr('q2.map.pull') });
      o.edits!.push({ key: `rm:${e.index}`, label: tr('q2.map.remove') });
      o.stand = [Math.round(pos[0]), Math.round(pos[1]), Math.round(a[2] + 1 + 25)];
    }
    if (kind === 'exit') {
      // target_changelevel — точка; где переход на самом деле, показывает триггер, который на неё нацелен
      o.target = q2MapOf(e.strings.map ?? '');
      const trg = (byName.get(e.strings.targetname ?? '') ?? []).map((n) => ents.get(n)!).find((t) => (t.strings.model ?? '').startsWith('*'));
      if (trg) { const ta = vec(x, trg.at + Q2E.absmin), tb = vec(x, trg.at + Q2E.absmax); pos = [(ta[0] + tb[0]) / 2, (ta[1] + tb[1]) / 2, (ta[2] + tb[2]) / 2]; o.pos = pos; }
    }
    if (cls === 'misc_teleporter_dest' || cls === 'info_player_start') o.stand = [Math.round(org[0]), Math.round(org[1]), Math.round(org[2] + 9)];
    if (!o.edits!.length) delete o.edits;
    out.push(o);
  }
  return out;
}

export const q2LevelTitle = (x: Q2Bytes, level: Q2Level): string => cstr(x.b, level.at + LEVEL.level_name, 64);
export const q2LevelMap = (x: Q2Bytes, level: Q2Level): string => cstr(x.b, level.at + LEVEL.mapname, 64).toLowerCase();

/** Правки объектов в копии <карта>.sav (ключи rm:, pull:, rmall:monsters); origin — новое положение игрока. */
export function applyQ2World(x: Q2Bytes, level: Q2Level, values: Record<string, string | number>, changed: Set<string>, origin: [number, number, number] | null): boolean {
  const on = (k: string) => changed.has(k) && Number(values[k]) === 1;
  const ents = new Map(level.edicts.map((e) => [e.index, e]));
  const pl = ents.get(1);
  const i32 = (at: number) => x.dv.getInt32(at, true);
  let touched = false, killed = 0;
  const remove = (n: number) => {
    const e = ents.get(n);
    if (!e || !i32(e.at + Q2E.inuse)) return;
    if ((e.strings.classname ?? '').startsWith('monster_') && !i32(e.at + Q2E.deadflag) && i32(e.at + Q2E.health) > 0) killed++;
    x.dv.setInt32(e.at + Q2E.inuse, 0, true);
    touched = true;
  };
  if (on('rmall:monsters')) for (const e of level.edicts) if ((e.strings.classname ?? '').startsWith('monster_') && !i32(e.at + Q2E.deadflag) && i32(e.at + Q2E.health) > 0) remove(e.index);
  const pOrg = origin ?? (pl ? vec(x, pl.at + Q2E.origin) : null);
  for (const k of changed) {
    if (!on(k)) continue;
    const [op, n] = k.split(':') as [string, string];
    if (op === 'rm') remove(Number(n));
    else if (op === 'pull' && pl && pOrg && !on(`rm:${n}`)) {
      const e = ents.get(Number(n));
      if (!e) continue;
      const pm = vec(x, pl.at + Q2E.mins), im = vec(x, e.at + Q2E.mins);
      for (let i = 0; i < 3; i++) { x.dv.setFloat32(e.at + Q2E.origin + i * 4, pOrg[i]! + pm[i]! - im[i]!, true); x.dv.setFloat32(e.at + Q2E.velocity + i * 4, 0, true); }
      touched = true;
    }
  }
  if (origin && pl) {
    for (let i = 0; i < 3; i++) { x.dv.setFloat32(pl.at + Q2E.origin + i * 4, origin[i]!, true); x.dv.setFloat32(pl.at + Q2E.old_origin + i * 4, origin[i]!, true); x.dv.setFloat32(pl.at + Q2E.velocity + i * 4, 0, true); }
    touched = true;
  }
  if (killed) { x.dv.setInt32(level.at + LEVEL.killed_monsters, i32(level.at + LEVEL.killed_monsters) + killed, true); touched = true; }
  return touched;
}
