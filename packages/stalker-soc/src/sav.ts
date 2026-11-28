/**
 * The X-Ray `.sav` container: LZO body, chunks, ALife objects, writing.
 *
 * @module
 */
// S.T.A.L.K.E.R. (X-Ray 1.x): .sav = [u32 размер распакованного][LZO1X] или [-1][версия][размер][LZO1X];
// внутри — чанки [u32 id][u32 размер][данные]. Разобрано по реальному сейву Shadow of Chernobyl (spawn 118, script 5).
import { lzo1x, lzo1xStore } from '@gsrjs/codecs';
import { Reader, Writer, concat } from '@gsrjs/core';

const cp1251 = new TextDecoder('windows-1251');
const zEnd = (u: Uint8Array, i: number): number => { let j = i; while (j < u.length && u[j]) j++; if (j >= u.length) throw new Error('строка без нуля'); return j; };

export interface XrayChunk { id: number; size: number; off: number }
export interface XrayObject {
  /** Порядковый номер в чанке 2. */
  n: number;
  /** Секция конфига (тип объекта): 'actor', 'wpn_ak74'. */
  section: string;
  name: string;
  id: number;
  parent: number;
  pos: [number, number, number];
  flags: number;
  version: number;
  scriptVersion: number;
  client: Uint8Array;
  /** Смещение client data в теле (для правки на месте). */
  clientOff: number;
  spawnId: number;
  state: Uint8Array;
  update: Uint8Array;
  /** Смещение state внутри распакованного тела (для правки на месте). */
  stateOff: number;
  /** Запись объекта в чанке 2 (u16 размер spawn | spawn | u16 размер update | update): [начало, конец) в теле. */
  rec: [number, number];
  /** Точка респауна (RP) и тип игры (OpenXRay) из заголовка spawn — для новых объектов по образцу. */
  rp: number; gameType?: number;
}
export interface XrayHeader {
  aLifeVersion?: number;
  gameTimeMs?: number;
  timeFactor?: number;
  normalTimeFactor?: number;
  date?: string;
  time?: string;
  spawnName?: string;
}
export interface XraySave {
  layout: 'plain' | 'versioned';
  /** Для layout 'versioned': версия из заголовка контейнера. */
  containerVersion: number | null;
  header: XrayHeader;
  chunks: XrayChunk[];
  objects: XrayObject[];
  actor: XrayObject | null;
  spawnVersion: number | null;
  scriptVersion: number | null;
  body: Uint8Array;
  diag: { layout: string; chunksTile: boolean; fileSize: number; bodySize: number; objectsEnd?: boolean; objectCount?: number; objErr: string | null };
}

export function parseSav(bytes: Uint8Array): XraySave {
  const u = bytes, dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  if (u.length < 64) throw new Error('файл слишком мал для сейва STALKER');
  let body: Uint8Array | null = null, layout: XraySave['layout'] = 'plain', containerVersion: number | null = null, err: unknown;
  const attempts: [number, number, XraySave['layout']][] = [];
  if (dv.getUint32(0, true) === 0xffffffff) attempts.push([12, 8, 'versioned']);
  attempts.push([4, 0, 'plain']);
  for (const [st, so, name] of attempts) {
    try {
      const size = dv.getUint32(so, true);
      if (size < 64 || size > 1.5e9) throw new Error('странный размер распакованных данных');
      body = lzo1x(u, st, size); layout = name;
      if (name === 'versioned') containerVersion = dv.getUint32(4, true);
      break;
    } catch (e) { err = e; }
  }
  if (!body) throw new Error('не похоже на сейв STALKER (LZO): ' + (err as Error)?.message);

  const bd = new DataView(body.buffer, body.byteOffset, body.byteLength);
  const chunks: XrayChunk[] = [];
  let p = 0;
  while (p + 8 <= body.length) {
    const id = bd.getUint32(p, true), sz = bd.getUint32(p + 4, true);
    if (p + 8 + sz > body.length) break;
    chunks.push({ id, size: sz, off: p + 8 });
    p += 8 + sz;
  }
  const diag: XraySave['diag'] = { layout: layout === 'versioned' ? '-1, версия, размер, LZO' : 'размер, LZO', chunksTile: p === body.length, fileSize: u.length, bodySize: body.length, objErr: null };
  const ch = (id: number) => chunks.find((c) => c.id === id);

  const header: XrayHeader = {};
  const c0 = ch(0);
  if (c0 && c0.size >= 4) header.aLifeVersion = bd.getUint32(c0.off, true);
  const c5 = ch(5);
  if (c5 && c5.size >= 16) {
    const gt = Number(bd.getBigUint64(c5.off, true));
    header.gameTimeMs = gt; header.timeFactor = bd.getFloat32(c5.off + 8, true); header.normalTimeFactor = bd.getFloat32(c5.off + 12, true);
    Object.assign(header, gameTimeParts(gt));
  }
  const c1 = ch(1);
  if (c1 && c1.size >= 28) { // вложенные чанки: 0 = [имя спавна + GUID]
    const nid = bd.getUint32(c1.off, true), nsz = bd.getUint32(c1.off + 4, true);
    if (nid === 0 && nsz >= 5) header.spawnName = cp1251.decode(body.subarray(c1.off + 8, zEnd(body, c1.off + 8)));
  }

  const objects: XrayObject[] = [];
  let versions: { ver: number; sver: number } | null = null;
  const c2 = ch(2);
  if (c2) {
    try {
      const cnt = bd.getUint32(c2.off, true);
      let q = c2.off + 4;
      for (let n = 0; n < cnt; n++) {
        const recStart = q, sz = bd.getUint16(q, true), spOff = q + 2, sp = body.subarray(spOff, spOff + sz);
        q += 2 + sz;
        const usz = bd.getUint16(q, true), upd = body.subarray(q + 2, q + 2 + usz);
        q += 2 + usz;
        const r = new Reader(sp);
        r.u16();                                                   // тип сообщения (M_SPAWN = 1)
        const section = r.zstring('windows-1251'), name = r.zstring('windows-1251');
        r.p += 1; const rp = r.bytes(1)[0]!;                       // game id, RP
        const pos: [number, number, number] = [r.f32(), r.f32(), r.f32()];
        r.p += 12;                                                 // углы
        r.u16();                                                   // respawn
        const id = r.u16(), parent = r.u16(); r.u16();             // id, parent, phantom
        const flags = r.u16(), version = flags & 0x20 ? r.u16() : 0;
        const gameType = version > 120 ? r.u16() : undefined;          // OpenXRay (версия 128): тип игры
        const scriptVersion = version > 69 ? r.u16() : 0;
        const clientLen = version > 70 ? (version > 93 ? r.u16() : r.bytes(1)[0]!) : 0, clientOff = spOff + r.p;
        const client = r.bytes(clientLen);
        const spawnId = version > 79 ? r.u16() : 0;
        if (version < 112) throw new Error(`объект ${n}: версия ${version} не поддерживается`);
        const size = r.u16();
        const stateOff = spOff + r.p, state = sp.subarray(r.p);
        if (state.length !== size - 2) throw new Error(`объект ${n}: размер состояния ${state.length} ≠ ${size - 2}`);
        objects.push({ n, section, name, id, parent, pos, flags, version, scriptVersion, client, clientOff, spawnId, state, update: upd, stateOff, rec: [recStart, q], rp, ...(gameType !== undefined ? { gameType } : {}) });
        versions ??= { ver: version, sver: scriptVersion };
      }
      diag.objectsEnd = q === c2.off + c2.size;
      diag.objectCount = cnt;
    } catch (e) { diag.objErr = (e as Error).message; }
  }
  const actor = objects.find((o) => o.section === 'actor') ?? null;
  return { layout, containerVersion, header, chunks, objects, actor, spawnVersion: versions?.ver ?? null, scriptVersion: versions?.sver ?? null, body, diag };
}

/** Игровое время X-Ray: миллисекунды от 1 января 1 года → дата и время. */
export function gameTimeParts(gt: number): { date: string; time: string } {
  const days = Math.floor(gt / 86400000), ms = gt - days * 86400000;
  const d = new Date(0);
  d.setUTCFullYear(1, 0, 1); d.setUTCHours(0, 0, 0, 0);
  d.setTime(d.getTime() + days * 86400000);
  const p2 = (v: number) => String(v).padStart(2, '0');
  return {
    date: `${p2(d.getUTCDate())}.${p2(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`,
    time: `${p2(Math.floor(ms / 3600000))}:${p2(Math.floor(ms / 60000) % 60)}:${p2(Math.floor(ms / 1000) % 60)}`,
  };
}

/** Общая часть состояния ALife-объекта: gid u16, dist f32, online u32, node u32, flags u32, custom_data, story_id×2, [visual, флаги]. */
export function objectBase(o: XrayObject): { graphId: number; node: number; custom: string; visual: string; rest: number } {
  const st = o.state, dv = new DataView(st.buffer, st.byteOffset, st.byteLength);
  let i = 18;
  const ce = zEnd(st, i), custom = cp1251.decode(st.subarray(i, ce));
  i = ce + 1 + 8;
  const ve = zEnd(st, i), visual = cp1251.decode(st.subarray(i, ve));
  i = ve + 2;
  return { graphId: dv.getUint16(0, true), node: dv.getUint32(10, true), custom, visual, rest: i };
}

export interface ItemInfo {
  /** Состояние 0..1 и его смещение в state. */
  cond: number; condAt: number;
  rounds?: number; roundsAt?: number;
  mag?: number; magAt?: number;
  ammoType?: number; addons?: number;
}
/** Предмет инвентаря: состояние, патроны в пачке; оружие — патроны в магазине и тип патронов. */
export function itemInfo(o: XrayObject): ItemInfo | null {
  try {
    const b = objectBase(o), st = o.state, dv = new DataView(st.buffer, st.byteOffset, st.byteLength);
    if (b.rest + 4 > st.length) return null;
    const info: ItemInfo = { cond: dv.getFloat32(b.rest, true), condAt: b.rest };
    const i = b.rest + 4;
    if (o.section.startsWith('ammo_') && st.length - i >= 2) { info.rounds = dv.getUint16(i, true); info.roundsAt = i; }
    else if (o.section.startsWith('wpn_') && st.length - i === 7) { info.mag = dv.getUint16(i + 2, true); info.magAt = i + 2; info.ammoType = st[i + 6]; info.addons = st[i + 5]; }
    return info;
  } catch { return null; }
}

export function clientStrings(u8: Uint8Array): string[] {
  const out: string[] = [];
  let s = '';
  const flush = () => { if (s.length >= 5) out.push(s); s = ''; };
  for (const b of u8) { if (b >= 0x20 && b < 0x7f) s += String.fromCharCode(b); else flush(); }
  flush();
  return out;
}

/** Собрать файл из (изменённого) тела: тот же контейнер, данные — LZO-поток без сжатия. */
export function writeSav(s: Pick<XraySave, 'layout' | 'containerVersion'>, body: Uint8Array): Uint8Array {
  const stream = lzo1xStore(body);
  const head = s.layout === 'versioned' ? new Writer().u32(0xffffffff).u32(s.containerVersion ?? 0).u32(body.length).done() : new Writer().u32(body.length).done();
  return concat([head, stream]);
}

/** Новый объект ALife: заголовок spawn по образцу, своё состояние и update. */
export interface NewXrayObject { section: string; name: string; id: number; parent: number; pos: [number, number, number]; template: XrayObject; state: Uint8Array; update: Uint8Array }

const cp1251enc = (s: string): Uint8Array => {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); out[i] = c < 128 ? c : c >= 0x410 && c <= 0x44f ? c - 0x350 : c === 0x401 ? 0xa8 : c === 0x451 ? 0xb8 : 0x3f; }
  return out;
};

/** Запись объекта для чанка 2. */
export function encodeObject(o: NewXrayObject): Uint8Array {
  const t = o.template, w = new Writer().u16(1);
  w.push(cp1251enc(o.section)).u8(0).push(cp1251enc(o.name)).u8(0).u8(0).u8(t.rp);
  w.f32(o.pos[0]).f32(o.pos[1]).f32(o.pos[2]).f32(0).f32(0).f32(0);
  w.u16(0).u16(o.id).u16(o.parent).u16(0xffff).u16(t.flags);
  if (t.flags & 0x20) w.u16(t.version);
  if (t.version > 120) w.u16(t.gameType ?? 1);
  w.u16(t.scriptVersion).u16(0).u16(0xffff).u16(o.state.length + 2).push(o.state);
  const sp = w.done();
  return new Writer().u16(sp.length).push(sp).u16(o.update.length).push(o.update).done();
}

/** Пересобрать тело: убрать объекты (по id) и добавить новые в конец чанка 2. Остальные чанки — как есть. */
/** Запись объекта с новым client data: поправить u16 длины client data и u16 размера spawn-пакета (начало записи). */
export function objectWithClient(o: XrayObject, body: Uint8Array, client: Uint8Array): Uint8Array {
  const [r0, r1] = o.rec, cs = o.clientOff - r0, ce = cs + o.client.length, rec = body.subarray(r0, r1);
  const out = new Uint8Array(rec.length - o.client.length + client.length);
  out.set(rec.subarray(0, cs), 0);
  out.set(client, cs);
  out.set(rec.subarray(ce), cs + client.length);
  const dv = new DataView(out.buffer), delta = client.length - o.client.length;
  dv.setUint16(0, dv.getUint16(0, true) + delta, true);
  dv.setUint16(cs - 2, client.length, true);
  return out;
}

export function rebuildObjects(s: XraySave, body: Uint8Array, remove: ReadonlySet<number>, add: readonly NewXrayObject[], replace: ReadonlyMap<number, Uint8Array> = new Map(), records: ReadonlyMap<number, Uint8Array> = new Map()): Uint8Array {
  const c2 = s.chunks.find((c) => c.id === 2);
  if (!c2) throw new Error('нет чанка объектов');
  const keep = s.objects.filter((o) => !remove.has(o.id));
  const parts: Uint8Array[] = [new Writer().u32(keep.length + add.length).done()];
  for (const o of keep) parts.push(records.get(o.id) ?? body.subarray(o.rec[0], o.rec[1]));
  for (const n of add) parts.push(encodeObject(n));
  const data = concat(parts);
  const out: Uint8Array[] = [];
  for (const c of s.chunks) {
    if (c.id === 2) out.push(new Writer().u32(2).u32(data.length).done(), data);
    else if (replace.has(c.id)) { const d = replace.get(c.id)!; out.push(new Writer().u32(c.id).u32(d.length).done(), d); }
    else out.push(body.subarray(c.off - 8, c.off + c.size));
  }
  return concat(out);
}
