// «Зов Припяти»: менеджер заданий скриптов (task_manager.script, CRandomTask:save) в client data актёра и выдача заданий.
// В actor_binder:save он идёт после менеджера тайников и db.script_ids (u8 n × (u16 id, stringZ имя)):
//   u16 n, n × (stringZ id задания, CGeneralTask:save: u8 статус (0 normal, 1 selected, 2 completed, 3 fail, 4 reversed),
//   CTime (u8 0xFF — нет, 0 — нулевое, иначе 8 байт), stringZ заголовок, stringZ описание, stringZ цель (id объекта или "nil"),
//   u16 маркер = длина записи от статуса), u16 маркер = длина блока. Последние 2 байта client data — маркер всего actor_binder.
// Порядок записей не важен: при загрузке id читается из записи. Заголовок, описание и цель игра пересчитывает сама
// (CGeneralTask:check_task) — у выданного здесь они пустые и "nil", а игровое задание (CGameTask) лежит в реестре (чанк 9).
import type { SocData } from './data';
import { gameTimeParts } from './sav';
import type { SocObject } from './view';

export interface CopTaskEntry { id: string; status: number; title: string; descr: string; target: string }
export interface CopTaskManager {
  /** Смещение u16 n в client data. */
  at: number;
  /** Смещение сразу за внешним маркером. */
  end: number;
  tasks: CopTaskEntry[];
}

const cp = new TextDecoder('windows-1251');

/** Найти блок менеджера тайников ЗП (как readCopSecrets) и вернуть смещение сразу за его маркером. */
function copSecretsEnd(c: Uint8Array, names: number, restr: number): number {
  const dv = new DataView(c.buffer, c.byteOffset, c.byteLength);
  for (let i = 0; i + 5 < c.length; i++) {
    if (c[i]! > 1) continue;
    const n = dv.getUint16(i + 1, true), p = i + 3 + n * 4;
    if (p + 2 > c.length) continue;
    const m = dv.getUint16(p, true);
    if (m !== restr && m !== names) continue;
    const end = p + 2 + m * 5;
    if (end + 2 <= c.length && dv.getUint16(end, true) === end - i) return end + 2;
  }
  return -1;
}

/** Прочитать менеджер заданий из client data актёра ЗП. objects — чтобы найти блок тайников (по именам ограничителей). */
export function readCopTaskManager(c: Uint8Array, d: SocData, objects: readonly SocObject[]): CopTaskManager | null {
  const names = new Set(d.secrets ?? []);
  if (!names.size) return null;
  const restr = objects.filter((x) => names.has(x.o.name)).length;
  let p = copSecretsEnd(c, names.size, restr);
  if (p < 0) return null;
  const dv = new DataView(c.buffer, c.byteOffset, c.byteLength);
  const z = () => { const e = c.indexOf(0, p); if (e < 0) throw new Error('eof'); const s = cp.decode(c.subarray(p, e)); p = e + 1; return s; };
  try {
    const ids = c[p++]!; // db.script_ids
    for (let k = 0; k < ids; k++) { p += 2; z(); }
    const at = p, n = dv.getUint16(p, true);
    p += 2;
    const tasks: CopTaskEntry[] = [];
    for (let k = 0; k < n; k++) {
      const id = z(), st = p, status = c[p++]!;
      p += c[p] === 0xff || c[p] === 0 ? 1 : 8;
      const title = z(), descr = z(), target = z();
      if (dv.getUint16(p, true) !== p - st) return null;
      p += 2;
      tasks.push({ id, status, title, descr, target });
    }
    if (dv.getUint16(p, true) !== p - at) return null;
    return { at, end: p + 2, tasks };
  } catch { return null; }
}

/** CTime скриптов (utils.w_CTime): u8 год − 2000, месяц, день, час, минута, секунда, u16 мс — из игрового времени сейва. */
export function encodeCTime(gameTimeMs: number): Uint8Array {
  const { date, time } = gameTimeParts(gameTimeMs);
  const [D, M, Y] = date.split('.').map(Number) as [number, number, number], [h, m, sec] = time.split(':').map(Number) as [number, number, number];
  const ms = Math.round(gameTimeMs % 1000);
  return Uint8Array.from([Y - 2000, M, D, h, m, sec, ms & 0xff, ms >> 8]);
}

/**
 * Добавить записи в менеджер заданий: каждая — stringZ id, статус 1 (выдано), время выдачи, пустые заголовок и описание,
 * цель "nil", маркер записи. Обновляются n, маркер блока и маркер actor_binder в конце client data.
 */
export function insertCopTasks(c: Uint8Array, tm: CopTaskManager, ids: readonly string[], gameTimeMs: number): Uint8Array {
  const enc = (s: string) => Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 0xff);
  const time = encodeCTime(gameTimeMs);
  const parts: number[] = [];
  for (const id of ids) {
    const rec = [1, ...time, 0, 0, ...enc('nil'), 0];
    parts.push(...enc(id), 0, ...rec, rec.length & 0xff, rec.length >> 8);
  }
  const add = Uint8Array.from(parts), at = tm.end - 2; // перед внешним маркером
  const out = new Uint8Array(c.length + add.length);
  out.set(c.subarray(0, at), 0);
  out.set(add, at);
  out.set(c.subarray(at), at + add.length);
  const dv = new DataView(out.buffer);
  dv.setUint16(tm.at, dv.getUint16(tm.at, true) + ids.length, true);
  dv.setUint16(at + add.length, dv.getUint16(at + add.length, true) + add.length, true);
  dv.setUint16(out.length - 2, dv.getUint16(out.length - 2, true) + add.length, true);
  return out;
}

/** Игровое задание (CGameTask, формат OpenXRay) для реестра — как его создаёт CGeneralTask:give_task. */
export function encodeCopGameTask(id: string, title: string, descr: string, g: NonNullable<SocData['tasks'][string]['give']>, gameTimeMs: bigint): Uint8Array {
  const out: number[] = [];
  const u8 = (v: number) => out.push(v & 0xff);
  const u16 = (v: number) => { u8(v); u8(v >> 8); };
  const u32 = (v: number) => { u16(v & 0xffff); u16(v >>> 16); };
  const u64 = (v: bigint) => { u32(Number(v & 0xffffffffn)); u32(Number(v >> 32n)); };
  const z = (s: string) => { for (const ch of s) u8(ch.charCodeAt(0)); u8(0); };
  const vz = (l: string[]) => { u32(l.length); for (const s of l) z(s); };
  const f32 = (v: number) => { const b = new Uint8Array(new Float32Array([v]).buffer); out.push(...b); };
  z(id); u32(g.prior);
  // корневая цель: состояние 1 (в процессе), тип 0 — сюжетное / 1 — дополнительное, время получения, без завершения
  u32(1); u32(g.storyline ? 0 : 1); u64(gameTimeMs); u64(0n); u64(gameTimeMs); u64(gameTimeMs);
  u16(0); z(title); z(descr); z(''); z('');
  vz(['task_manager.task_complete']); vz(['task_manager.task_fail']); vz([]); vz([]);
  const r = g.rect ?? [0, 0, 0, 0];
  f32(r[0]); f32(r[1]); f32(r[2]); f32(r[3]);
  z(g.icon); u8(0); z(''); z(''); u16(0xffff);
  u32(0); // других целей нет
  return Uint8Array.from(out);
}
