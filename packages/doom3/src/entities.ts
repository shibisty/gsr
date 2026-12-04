// Сущности уровня в состоянии игры id Tech 4 (game/Entity.cpp idEntity::Save). Объекты записаны подряд без размеров,
// поэтому запись сущности ищется по её словарю spawnArgs: ключ «classname» внутри словаря, начало словаря — назад по
// строкам, проверка — следом идёт строка name, равная значению «name» словаря. Дальше всё по порядку idEntity::Save:
//   int entityNumber, int entityDefNumber, [Doom 3: int snapshotSequence, int snapshotBits], idDict spawnArgs,
//   string name, scriptObject (string тип; если не пусто — int размер + данные), int thinkFlags, int dormantStart,
//   bool cinematic, int cameraTarget, int health, int targets + int × n, entityFlags_s (2 байта: 12/14 битовых bool),
//   [BFG и Resurrection of Evil (_D3XP): int timeGroup, bool noGrab, renderEntity xrayEntity, int xrayEntityHandle, string xraySkin], renderEntity_t:
//   string модель, int entityNum, int bodyId, bounds (6 float), 4 int, vec3 origin, mat3 axis…
// Doom 3: числа little-endian, строка — int длина + байты.
// BFG: числа и float — big-endian (idFile::WriteBig), строка — int смещение в gamedata.strings (−1 — пустая).
export interface D3Entity {
  /** Номер сущности (0 — игрок). */
  num: number;
  cls: string;
  name: string;
  health: number;
  /** fl.hidden — скрыта (монстры до появления, убранные предметы). */
  hidden: boolean;
  model: string;
  pos: [number, number, number];
  /** Поворот вокруг вертикали, радианы (по оси axis[0]). */
  yaw: number;
  /** Нужные ключи словаря: location (info_location), nextMap, inv_name, def_dropItem… */
  args: Record<string, string>;
}

const KEEP = new Set(['location', 'nextmap', 'inv_name', 'def_dropitem', 'model', 'origin', 'team', 'npc_name', 'snd_name', 'gui']);

interface Src {
  len: number;
  i32(p: number): number;
  f32(p: number): number;
  /** Строка по месту p: [текст, конец] или null. */
  str(p: number): [string, number] | null;
}

function plainSrc(b: Uint8Array): Src {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return {
    len: b.length,
    i32: (p) => dv.getInt32(p, true),
    f32: (p) => dv.getFloat32(p, true),
    str(p) {
      if (p + 4 > b.length) return null;
      const n = dv.getInt32(p, true);
      if (n < 0 || n > 4096 || p + 4 + n > b.length) return null;
      let s = '';
      for (let i = 0; i < n; i++) { const c = b[p + 4 + i]!; if (c < 9) return null; s += String.fromCharCode(c); }
      return [s, p + 4 + n];
    },
  };
}

function bfgSrc(b: Uint8Array, strings: Uint8Array): Src {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), sv = new DataView(strings.buffer, strings.byteOffset, strings.byteLength);
  const cache = new Map<number, string | null>();
  const at = (off: number): string | null => {
    if (off === -1) return '';
    let s = cache.get(off);
    if (s !== undefined) return s;
    s = null;
    const q = 4 + off;
    if (off >= 0 && q + 4 <= strings.length) {
      const n = sv.getInt32(q, true);
      if (n >= 0 && n <= 4096 && q + 4 + n <= strings.length) { s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(strings[q + 4 + i]!); }
    }
    cache.set(off, s);
    return s;
  };
  return {
    len: b.length,
    i32: (p) => dv.getInt32(p, false),
    f32: (p) => dv.getFloat32(p, false),
    str(p) { if (p + 4 > b.length) return null; const s = at(dv.getInt32(p, false)); return s === null ? null : [s, p + 4]; },
  };
}

/** Найти все записи сущностей. anchors — места, где начинается строка-ключ «classname». */
function scan(src: Src, anchors: number[], bfg: boolean, xp = bfg): D3Entity[] {
  const out: D3Entity[] = [], seen = new Set<number>();
  const pre = bfg ? 8 : 16; // entityNumber … до числа пар словаря
  for (const h of anchors) {
    // начало словаря: число пар n, n пар строк, среди ключей — h, следом name = d.name
    let start = -1, dict: Map<string, string> | null = null, after = 0;
    for (let s = h - 4; s >= Math.max(pre, h - 16384); s--) {
      const n = src.i32(s);
      if (n < 1 || n > 2000) continue;
      let q = s + 4, hit = false, ok = true;
      const d = new Map<string, string>();
      for (let i = 0; i < n; i++) {
        if (q === h) hit = true; else if (q > h && !hit) { ok = false; break; }
        const k = src.str(q); if (!k) { ok = false; break; }
        const v = src.str(k[1]); if (!v) { ok = false; break; }
        d.set(k[0], v[0]); q = v[1];
      }
      if (!ok || !hit) continue;
      const nm = d.get('name'), next = src.str(q);
      if (nm === undefined || !next || next[0] !== nm) continue;
      start = s; dict = d; after = next[1];
      break;
    }
    if (start < 0 || !dict || seen.has(start)) continue;
    seen.add(start);
    const num = src.i32(start - pre);
    try {
      let q = after;
      const st = src.str(q); if (!st) continue;
      q = st[1];
      if (st[0]) q += 4 + src.i32(q);
      q += 8 + 1 + 4; // thinkFlags, dormantStart, cinematic, cameraTarget
      const health = src.i32(q); q += 4;
      const nt = src.i32(q); q += 4;
      if (nt < 0 || nt > 4096) continue;
      q += nt * 4;
      const flags = q; q += 2;
      if (xp) {
        q += 4 + 1; // timeGroup, noGrab
        q = skipRenderEntity(src, q, true);
        if (q < 0) continue;
        q += 4; // xrayEntityHandle
        const sk = src.str(q); if (!sk) continue;
        q = sk[1];
      }
      const model = src.str(q); if (!model) continue;
      q = model[1];
      if (src.i32(q) !== num) continue; // renderEntity.entityNum
      q += 8 + 24 + 16;
      const pos: [number, number, number] = [src.f32(q), src.f32(q + 4), src.f32(q + 8)];
      if (!pos.every((v) => Number.isFinite(v) && Math.abs(v) < 1e6)) continue;
      const yaw = Math.atan2(src.f32(q + 16), src.f32(q + 12));
      const flagByte = src.i32(flags) & 255; // младший байт числа (порядок байт в BFG обратный)
      const hb = bfg ? (src.i32(flags) >>> 24) & 255 : flagByte;
      const args: Record<string, string> = {};
      for (const [k, v] of dict) if (KEEP.has(k.toLowerCase())) args[k.toLowerCase()] = v;
      out.push({ num, cls: dict.get('classname') ?? '', name: dict.get('name') ?? '', health, hidden: !!(hb & 8), model: model[0], pos, yaw: Number.isFinite(yaw) ? yaw : 0, args });
    } catch { /* запись оборвалась */ }
  }
  return out;
}

/** renderEntity_t с полями _D3XP (RoE, BFG; idSaveGame::WriteRenderEntity): возвращает конец записи или −1. */
function skipRenderEntity(src: Src, q: number, bfg: boolean): number {
  const m = src.str(q); if (!m) return -1;
  q = m[1] + 8 + 24 + 16 + 12 + 36;
  for (let i = 0; i < 3; i++) { const s = src.str(q); if (!s) return -1; q = s[1]; } // customShader, referenceShader, customSkin
  q += 4 + 12 * 4; // referenceSound, shaderParms
  for (let i = 0; i < 3; i++) { const g = src.str(q); if (!g) return -1; q = g[1] + (g[0] ? 1 : 0); }
  q += 4 + 4 + 4 + (bfg ? 8 : 0); // modelDepthHack, 4 bool, forceUpdate, [timeGroup, xrayIndex]
  return q;
}

function findAll(b: Uint8Array, pat: number[], from = 0): number[] {
  const out: number[] = [];
  const f = pat[0]!;
  for (let i = b.indexOf(f, from); i >= 0 && i + pat.length <= b.length; i = b.indexOf(f, i + 1)) {
    let k = 1;
    while (k < pat.length && b[i + k] === pat[k]) k++;
    if (k === pat.length) out.push(i);
  }
  return out;
}

/** Doom 3 / RoE / Quake 4 .save: сущности после заголовка (from — конец списка классов). */
export function d3Entities(bytes: Uint8Array, from = 0): D3Entity[] {
  const key = [9, 0, 0, 0, ...[...'classname'].map((c) => c.charCodeAt(0))];
  const src = plainSrc(bytes), anchors = findAll(bytes, key, from);
  // Doom 3 и Quake 4 — без полей _D3XP; Resurrection of Evil (d3xp) пишет их, как BFG, но в обычном виде
  const plain = scan(src, anchors, false);
  if (plain.length >= anchors.length / 2) return plain;
  const xp = scan(src, anchors, false, true);
  return xp.length > plain.length ? xp : plain;
}

/** DOOM 3 BFG: распакованное состояние игры и gamedata.strings. */
export function bfgEntities(state: Uint8Array, strings: Uint8Array): D3Entity[] {
  // смещение строки «classname» в таблице: таблица — 4 байта суммы, затем int длина + текст подряд
  const sv = new DataView(strings.buffer, strings.byteOffset, strings.byteLength);
  const offs: number[] = [];
  for (let q = 4; q + 4 <= strings.length;) {
    const n = sv.getInt32(q, true);
    if (n < 0 || q + 4 + n > strings.length) break;
    if (n === 9 && String.fromCharCode(...strings.subarray(q + 4, q + 13)) === 'classname') offs.push(q - 4);
    q += 4 + n;
  }
  const anchors: number[] = [];
  for (const o of offs) anchors.push(...findAll(state, [(o >>> 24) & 255, (o >>> 16) & 255, (o >>> 8) & 255, o & 255]));
  anchors.sort((a, b) => a - b);
  return scan(bfgSrc(state, strings), anchors, true);
}

export type D3Kind = 'player' | 'monster' | 'npc' | 'item' | 'door' | 'location' | 'exit' | 'other';

/** Вид сущности по классу (entityDef). */
export function d3Kind(e: D3Entity): D3Kind {
  const c = e.cls.toLowerCase();
  if (e.num === 0 || c === 'player_doommarine' || c === 'player_doommarine_mp') return 'player';
  if (c.startsWith('monster_')) return 'monster';
  if (c.startsWith('char_') || c.startsWith('npc_')) return 'npc';
  if (/^(item_|ammo_|weapon_|powerup_)/.test(c) || c === 'moveable_item_medkit' || c.startsWith('moveable_item')) return 'item';
  if (c === 'func_door' || c === 'func_door_nocheck') return 'door';
  if (c === 'info_location') return 'location';
  if (c === 'target_endlevel' || e.args.nextmap) return 'exit';
  return 'other';
}
