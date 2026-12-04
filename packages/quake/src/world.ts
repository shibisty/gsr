// Объекты уровня Quake для карты и их правка: монстры, предметы, ключи, двери, переходы, телепорты.
// Правки сделаны так, чтобы дальше всё сделала сама игра:
//  • «убрать» — блок edict становится пустым «{ }»: при загрузке ED_ParseEdict помечает такой edict свободным
//    (живой монстр засчитывается в killed_monsters);
//  • «подобрать» — предмет переносится в игрока (origin выравнивается по углу bbox игрока): на первом же кадре
//    срабатывает его touch — с пределами боезапаса, сообщением, звуком и целями (target), как при обычном подборе;
//  • «отпереть» — у двери и связанных с ней (тот же owner) обнуляется items (нужный ключ);
//  • перенос игрока — origin и oldorigin игрока.
import { getLocale, tr } from '@gsrjs/core';
import { QUAKE_NAMES, quakeYaw, type QuakeMapObject, type QuakeObjectKind } from './maps';
import { f6, qget, qnum, qvec, type QBlock, type QuakeEditor, type QuakeSave } from './save';

const loc = (t: { ru: string; en: string }) => (getLocale() === 'en' ? t.en : t.ru);
export const quakeName = (cls: string): string => (QUAKE_NAMES[cls] ? loc(QUAKE_NAMES[cls]!) : cls);

const SUPPLY = /^item_(health|armor|shells|spikes|rockets|cells|lava_spikes|multi_rockets|plasma)/i;
export function quakeKind(cls: string): QuakeObjectKind | null {
  if (cls === 'player') return 'player';
  if (cls.startsWith('monster_')) return 'enemy';
  if (/^item_key|^item_sigil$/.test(cls)) return 'key';
  if (SUPPLY.test(cls)) return 'supply';
  if (cls.startsWith('weapon_') || cls.startsWith('item_')) return 'item';
  if (cls === 'door' || cls.startsWith('func_door')) return 'door';
  if (cls === 'trigger_changelevel') return 'exit';
  if (cls === 'trigger_teleport' || cls === 'info_teleport_destination' || cls === 'trigger_secret' || cls === 'func_button') return 'other';
  return null;
}

/** Точка объекта: origin, а у брашевых (дверь, триггер) — центр absmin/absmax. */
function center(e: QBlock): [number, number, number] {
  const a = qvec(e, 'absmin'), b = qvec(e, 'absmax'), o = qvec(e, 'origin');
  if (a.length === 3 && b.length === 3 && (qget(e, 'model') ?? '').startsWith('*') || (!o.length && a.length === 3 && b.length === 3)) return [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2, (a[2]! + b[2]!) / 2];
  return [o[0] ?? 0, o[1] ?? 0, o[2] ?? 0];
}
/** Пол под объектом (низ bbox) — куда ставить игрока (origin игрока на 24 выше пола). */
function standAt(e: QBlock): [number, number, number] {
  const c = center(e), a = qvec(e, 'absmin');
  const floor = a.length === 3 ? a[2]! + 1 : c[2];
  return [Math.round(c[0]), Math.round(c[1]), Math.round(floor + 25)];
}

export function quakeObjects(save: QuakeSave): QuakeMapObject[] {
  const out: QuakeMapObject[] = [];
  for (const e of save.edicts) {
    if (e.free) continue;
    const cls = qget(e, 'classname') ?? '';
    const kind = quakeKind(cls);
    if (!kind) continue;
    const pos = center(e), health = qnum(e, 'health');
    const o: QuakeMapObject = { id: `e${e.index}`, kind, name: qget(e, 'targetname') ?? cls, label: quakeName(cls), cls, file: qget(e, 'model') ?? '', pos, active: true, edits: [] };
    if (kind === 'player' || kind === 'enemy') o.yaw = quakeYaw(qvec(e, 'angles')[1] ?? 0);
    if (kind === 'enemy') { o.health = health; o.active = health > 0; if (o.active) o.edits!.push({ key: `rm:${e.index}`, label: tr('qk.map.remove') }); }
    if (kind === 'item' || kind === 'supply' || kind === 'key') {
      o.edits!.push({ key: `pull:${e.index}`, label: tr('qk.map.pull') }, { key: `rm:${e.index}`, label: tr('qk.map.remove') });
      o.stand = standAt(e);
      const n = qget(e, 'netname');
      if (n && !QUAKE_NAMES[cls]) o.label = n;
    }
    if (kind === 'door') {
      const items = qnum(e, 'items');
      o.locked = items !== 0;
      if (o.locked) { o.label += ` (${tr(items & 262144 ? 'qk.map.goldKey' : 'qk.map.silverKey')})`; o.edits!.push({ key: `unlock:${e.index}`, label: tr('qk.map.unlock') }); }
    }
    if (kind === 'exit') o.target = qget(e, 'map') ?? '';
    if (cls === 'info_teleport_destination') o.stand = [Math.round(pos[0]), Math.round(pos[1]), Math.round(pos[2] + 1)];
    if (!o.edits!.length) delete o.edits;
    out.push(o);
  }
  const start = save.edicts.find((e) => !e.free && qget(e, 'classname') === 'info_player_start');
  if (start) { const p = center(start); out.push({ id: `e${start.index}`, kind: 'other', name: 'info_player_start', label: quakeName('info_player_start'), cls: 'info_player_start', file: '', pos: p, active: true, stand: [Math.round(p[0]), Math.round(p[1]), Math.round(p[2] + 1)] }); }
  return out;
}

/** Применить правки объектов (ключи rm:, pull:, unlock:, rmall:monsters) и перенос игрока. */
export function applyQuakeWorld(save: QuakeSave, ed: QuakeEditor, values: Record<string, string | number>, changed: Set<string>, player: QBlock | undefined): void {
  const on = (k: string) => changed.has(k) && Number(values[k]) === 1;
  const byIndex = new Map(save.edicts.map((e) => [e.index, e]));
  const removed = new Set<number>();
  // игрок: новое положение
  let pOrg = qvec(player, 'origin');
  if (player && ['pos:0', 'pos:1', 'pos:2'].some((k) => changed.has(k))) {
    pOrg = [0, 1, 2].map((i) => Number(values[`pos:${i}`] ?? pOrg[i] ?? 0));
    const s = pOrg.map(f6).join(' ');
    ed.setField(player, 'origin', s);
    ed.setField(player, 'oldorigin', s);
    ed.setField(player, 'velocity', '0.000000 0.000000 0.000000');
  }
  if (on('rmall:monsters')) for (const e of save.edicts) if (!e.free && (qget(e, 'classname') ?? '').startsWith('monster_') && qnum(e, 'health') > 0) removed.add(e.index);
  for (const k of changed) {
    if (!on(k)) continue;
    const [op, n] = k.split(':') as [string, string];
    const e = byIndex.get(Number(n));
    if (!e || e.free) continue;
    if (op === 'rm') removed.add(e.index);
    else if (op === 'unlock') {
      const owner = qget(e, 'owner');
      for (const d of save.edicts) if (!d.free && (d === e || (owner && qget(d, 'owner') === owner && qget(d, 'classname') === qget(e, 'classname')))) if (qnum(d, 'items')) ed.setField(d, 'items', f6(0));
    } else if (op === 'pull' && player && pOrg.length === 3 && !(changed.has(`rm:${n}`) && on(`rm:${n}`))) {
      const pm = qvec(player, 'mins'), im = qvec(e, 'mins');
      const p = [0, 1, 2].map((i) => pOrg[i]! + (pm[i] ?? [-16, -16, -24][i]!) - (im[i] ?? 0));
      ed.setField(e, 'origin', p.map(f6).join(' '));
      ed.setField(e, 'velocity', '0.000000 0.000000 0.000000');
      ed.setField(e, 'flags', f6(qnum(e, 'flags') & ~512)); // FL_ONGROUND — пусть упадёт и коснётся
    }
  }
  let killed = 0;
  for (const i of removed) {
    const e = byIndex.get(i)!;
    if ((qget(e, 'classname') ?? '').startsWith('monster_') && qnum(e, 'health') > 0) killed++;
    ed.clearBlock(e);
  }
  // убранные живые монстры засчитываются убитыми — счётчик уровня сойдётся
  if (killed) ed.setField(save.globals, 'killed_monsters', f6(qnum(save.globals, 'killed_monsters') + killed));
}
