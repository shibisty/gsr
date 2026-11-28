// Переменные скриптов актёра (pstor) и погода — из client data актёра, вывод actor_binder:save всех трёх игр:
// u8 сложность (ТЧ: +128, если есть менеджер тайников), bool «ввод отключён» (+ CTime 8 байт),
// xr_logic.pstor_save_all: u32 n, n × (stringZ имя, u8 тип: 0 — число f32, 1 — строка stringZ, 2 — bool), затем погода:
//   ТЧ — stringZ уровень, u32 время обновления;
//   ЧН — stringZ состояние («dynamic_default=clear,clear»), u32, u16 маркер = длина блока (у OpenXRay маркеров нет);
//   ЗП — то же + stringZ эффект погоды (+ f32 время эффекта, если не "nil"), u16 маркер.
// Перед этим идёт часть движка переменной длины (имя персонажа и т. п.), поэтому блок ищется по образцу и проверяется погодой.
import type { XrayGame } from './entities';

export interface XrayScriptVar {
  name: string;
  type: 'number' | 'string' | 'bool';
  value: number | string | boolean;
  /** Смещение значения в client data (число — f32, bool — u8). */
  at: number;
}

export interface XrayActorScript {
  /** Смещение блока (байт сложности) в client data. */
  at: number;
  difficulty: number;
  vars: XrayScriptVar[];
  /** Погода: ТЧ — уровень, для которого выбрана; ЧН / ЗП — состояние погодного менеджера. */
  weather: string;
  weatherFx?: string;
}

const cp = new TextDecoder('windows-1251');
const ID = /^[A-Za-z0-9_\-.]{2,80}$/;

function tryAt(c: Uint8Array, i: number, game: XrayGame): XrayActorScript | null {
  const dv = new DataView(c.buffer, c.byteOffset, c.byteLength);
  if ((c[i]! & 0x7f) > 3 || c[i + 1]! > 1) return null;
  let p = i + 2 + (c[i + 1] ? 8 : 0);
  if (p + 4 > c.length) return null;
  const n = dv.getUint32(p, true);
  p += 4;
  if (n > 2000) return null;
  const z = (q: number) => { const e = c.indexOf(0, q); return e < 0 ? null : { s: cp.decode(c.subarray(q, e)), end: e + 1 }; };
  const vars: XrayScriptVar[] = [];
  for (let k = 0; k < n; k++) {
    const name = z(p);
    if (!name || !ID.test(name.s)) return null;
    p = name.end;
    const t = c[p++];
    if (t === 0) { if (p + 4 > c.length) return null; vars.push({ name: name.s, type: 'number', value: dv.getFloat32(p, true), at: p }); p += 4; }
    else if (t === 1) { const v = z(p); if (!v) return null; vars.push({ name: name.s, type: 'string', value: v.s, at: p }); p = v.end; }
    else if (t === 2) { if (c[p]! > 1) return null; vars.push({ name: name.s, type: 'bool', value: c[p] === 1, at: p }); p++; }
    else return null;
  }
  const w = z(p);
  if (!w || w.end + 4 > c.length) return null;
  const base = { at: i, difficulty: c[i]! & 0x7f, vars, weather: w.s };
  if (game === 'soc') return /^[a-z0-9_]{3,40}$/.test(w.s) ? base : null;
  const marker = (q: number) => q + 2 <= c.length && dv.getUint16(q, true) === q - p;
  const stateLike = /^([a-z0-9_]+=[a-z0-9_,]*)?$/i.test(w.s);
  if (game === 'cs') return stateLike && (marker(w.end + 4) || w.s.includes('=')) ? base : null;
  const fx = z(w.end + 4);
  if (!fx || !/^(nil|[a-z0-9_]+)$/.test(fx.s)) return null;
  const q = fx.end + (fx.s === 'nil' ? 0 : 4);
  return stateLike && (marker(q) || w.s.includes('=')) ? { ...base, ...(fx.s !== 'nil' ? { weatherFx: fx.s } : {}) } : null;
}

/** Найти и прочитать блок: первое смещение (в первых 300 байтах), где pstor читается целиком и за ним идёт погода этой игры. */
export function readActorScript(client: Uint8Array, game: XrayGame): XrayActorScript | null {
  for (let i = 0; i < Math.min(300, client.length); i++) {
    const r = tryAt(client, i, game);
    if (r) return r;
  }
  return null;
}

/** Скриптовая часть NPC: логика (xr_logic.save_obj) и переменные скриптов. */
export interface XrayNpcScript {
  /** Файл логики (ltx) — custom data или файл гулага/смарта. */
  file: string;
  /** Секция логики: logic, logic@<работа>. */
  logic: string;
  /** Активная схема: walker@…, remark@…, camper@… — что NPC делает сейчас. */
  active: string;
  /** Гулаг (ТЧ) / смарт (ЗП), к которому приписан. */
  gulag: string;
  vars: XrayScriptVar[];
}

function readVars(c: Uint8Array, p: number): { vars: XrayScriptVar[]; end: number } | null {
  const dv = new DataView(c.buffer, c.byteOffset, c.byteLength);
  if (p + 4 > c.length) return null;
  const n = dv.getUint32(p, true);
  if (n > 500) return null;
  p += 4;
  const z = (q: number) => { const e = c.indexOf(0, q); return e < 0 ? null : { s: cp.decode(c.subarray(q, e)), end: e + 1 }; };
  const vars: XrayScriptVar[] = [];
  for (let k = 0; k < n; k++) {
    const name = z(p);
    if (!name || !ID.test(name.s)) return null;
    p = name.end;
    const t = c[p++];
    if (t === 0) { if (p + 4 > c.length) return null; vars.push({ name: name.s, type: 'number', value: dv.getFloat32(p, true), at: p }); p += 4; }
    else if (t === 1) { const v = z(p); if (!v) return null; vars.push({ name: name.s, type: 'string', value: v.s, at: p }); p = v.end; }
    else if (t === 2) { if (c[p]! > 1) return null; vars.push({ name: name.s, type: 'bool', value: c[p] === 1, at: p }); p++; }
    else return null;
  }
  return { vars, end: p };
}

/**
 * NPC (motivator_binder / stalker_binder:save → xr_logic.save_obj): stringZ файл логики, [ЗП: ещё stringZ], stringZ секция логики,
 * stringZ активная схема, stringZ гулаг/смарт, s32 время активации, CTime, данные активной схемы (если пишет), pstor, затем
 * dialog_manager и trade_manager (stringZ файл торговли *.ltx). Перед этим — часть движка переменной длины.
 * Ориентиры: строка секции логики «logic…» и строка *.ltx торговли сразу за pstor.
 */
export function readNpcScript(c: Uint8Array): XrayNpcScript | null {
  const z = (q: number) => { const e = c.indexOf(0, q); return e < 0 ? null : { s: cp.decode(c.subarray(q, e)), end: e + 1 }; };
  for (let i = 1; i < c.length - 6; i++) {
    if (c[i] !== 0x6c || c[i - 1] !== 0 || c[i + 1] !== 0x6f || c[i + 2] !== 0x67) continue; // "\0log"
    const logic = z(i);
    if (!logic || !/^logic(@[\w\-.@]*)?$/.test(logic.s)) continue;
    // файл логики — предыдущая строка
    let b = i - 1; while (b > 0 && c[b - 1] !== 0) b--;
    const file = cp.decode(c.subarray(b, i - 1));
    const active = z(logic.end), gulag = active ? z(active.end) : null;
    if (!active || !gulag) continue;
    // pstor — первое место после гулага, где переменные читаются целиком и за ними (≤ 40 байт) — строка *.ltx торговли
    let vars: XrayScriptVar[] = [];
    for (let p = gulag.end; p < Math.min(c.length, gulag.end + 400); p++) {
      const r = readVars(c, p);
      if (!r || !r.vars.length) continue;
      const tail = cp.decode(c.subarray(r.end, Math.min(c.length, r.end + 60)));
      if (/\.ltx\0/i.test(tail)) { vars = r.vars; break; }
    }
    return { file: /\.ltx$/i.test(file) ? file : '', logic: logic.s, active: active.s, gulag: gulag.s, vars };
  }
  return null;
}
