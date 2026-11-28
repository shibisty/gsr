// Чанк 9 сейва — реестры ALife (alife_registry_container): по порядку
// инфопоршни, отношения, контакты, энциклопедия, новости, занятые профили персонажей, метки карты, задания, статистика.
// Два формата: оригинальная «Тень Чернобыля» (ALife 3) и OpenXRay (ALife 7). Сверено по 6 сейвам: разбор до последнего байта.

const cp1251 = new TextDecoder('windows-1251');

export interface InfoPortion { id: string; time: bigint }
export interface Article { id: string; time: bigint; read: boolean; type: number }
export interface NewsItem { type: number; caption: string; text: string; time: bigint; texture: string }
export interface MapSpot { objectId: number; spot: string; hint: string; flags: number; task: string; b: number; refs: number }
export interface TaskObjective {
  index: number;
  /** 0 провалено, 1 выполняется, 2 выполнено. */
  state: number;
  title: string; description: string; article: string;
  mapLocation: string; objectId: number; mapHint: string;
  completeInfos: string[]; failInfos: string[];
}
export interface GameTask {
  id: string; title: string;
  /** Запись задания в чанке [начало, конец), смещения состояний целей (в оригинале у цели два поля состояния) и времени завершения. */
  raw: [number, number]; stateAt: number[][]; finishAt: number[];
  /** Состояние задания (OpenXRay) или корневой цели (оригинал — по цели 0). */
  state: number; type: number;
  receiveTime: bigint; finishTime: bigint;
  objectives: TaskObjective[];
}
export interface StatDetail { key: string; count: number; points: number; text: string }
export interface StatSection { key: string; data: StatDetail[] }
export interface Relation { personal: Map<number, number>; communities: Map<number, number> }

export interface XrayRegistry {
  /** soc — оригинал «Тени Чернобыля» (ALife 3), cs — оригинал «Чистого неба» (ALife 5), openxray — ALife 7 (все три игры). */
  format: 'soc' | 'cs' | 'openxray';
  /** Инфопоршни по объектам (0 — актёр). */
  info: Map<number, InfoPortion[]>;
  relations: Map<number, Relation>;
  contacts: Map<number, { id: number; time: bigint }[]>;
  articles: Map<number, Article[]>;
  news: Map<number, NewsItem[]>;
  /** Задействованные профили персонажей: id → счётчик. */
  characters: Map<string, number>;
  mapSpots: Map<number, MapSpot[]>;
  tasks: Map<number, GameTask[]>;
  activeTask: string;
  stats: Map<number, StatSection[]>;
  /** Части чанка: инфопоршни и задания [начало, конец) — для перезаписи. */
  sections: { info: [number, number]; spots: [number, number]; tasks: [number, number] };
  /** Записи меток по ключам реестра (без счётчика): [начало, конец]. */
  spotsRaw: Map<number, [number, number]>;
  /** Разобрано байт / всего. */
  end: number; size: number;
}

class R {
  p = 0;
  readonly dv: DataView;
  constructor(readonly b: Uint8Array) { this.dv = new DataView(b.buffer, b.byteOffset, b.byteLength); }
  need(n: number) { if (this.p + n > this.b.length) throw new Error(`реестр: конец данных @${this.p}`); }
  u8() { this.need(1); return this.b[this.p++]!; }
  u16() { this.need(2); const v = this.dv.getUint16(this.p, true); this.p += 2; return v; }
  u32() { this.need(4); const v = this.dv.getUint32(this.p, true); this.p += 4; return v; }
  i32() { this.need(4); const v = this.dv.getInt32(this.p, true); this.p += 4; return v; }
  u64() { this.need(8); const v = this.dv.getBigUint64(this.p, true); this.p += 8; return v; }
  skip(n: number) { this.need(n); this.p += n; }
  z() {
    let e = this.p;
    while (e < this.b.length && this.b[e] !== 0) e++;
    if (e >= this.b.length) throw new Error('реестр: строка без нуля');
    const s = cp1251.decode(this.b.subarray(this.p, e));
    this.p = e + 1;
    return s;
  }
  vec<T>(f: () => T): T[] { const n = this.u32(), out: T[] = []; for (let i = 0; i < n; i++) out.push(f()); return out; }
  map<T>(f: () => T): Map<number, T> { const n = this.u32(), out = new Map<number, T>(); for (let i = 0; i < n; i++) { const k = this.u16(); out.set(k, f()); } return out; }
}

/** Разобрать чанк 9. `aLifeVersion` — из чанка 0 (3 — оригинал, 7 — OpenXRay). */
export function readRegistry(data: Uint8Array, aLifeVersion: number): XrayRegistry {
  const cs = aLifeVersion === 5 || aLifeVersion === 6, old = aLifeVersion < 7, soc = old && !cs, r = new R(data);
  const info = r.map(() => r.vec(() => ({ id: r.z(), time: r.u64() })));
  const infoEnd = r.p;
  const relations = r.map((): Relation => {
    const personal = new Map<number, number>(), communities = new Map<number, number>();
    for (let i = 0, n = r.u32(); i < n; i++) personal.set(r.u16(), r.i32());
    for (let i = 0, n = r.u32(); i < n; i++) communities.set(r.i32(), r.i32());
    return { personal, communities };
  });
  const contacts = r.map(() => r.vec(() => ({ id: r.u16(), time: r.u64() })));
  const articles = r.map(() => r.vec((): Article => ({ time: r.u64(), id: r.z(), read: r.u8() !== 0, type: r.u32() })));
  const news = r.map(() => r.vec((): NewsItem => {
    if (soc) { const type = r.u32(), text = r.z(), time = r.u64(), texture = r.z(); r.skip(16); return { type, caption: '', text, time, texture }; }
    const type = r.u32(), caption = r.z(), text = r.z(), time = r.u64(), texture = r.z();
    if (r.p + 15 <= data.length && cp1251.decode(data.subarray(r.p, r.p + 14)) === '$TEXTURE_RECT$' && data[r.p + 14] === 0) { r.skip(15 + 16); }
    return { type, caption, text, time, texture };
  }));
  const characters = new Map<string, number>();
  for (let i = 0, n = r.u32(); i < n; i++) { const k = r.z(); characters.set(k, r.i32()); }
  const spotsStart = r.p;
  const spot = (): MapSpot => {
    const objectId = r.u16(), spot = r.z(), b = r.u8();
    if (old) { const refs = r.u16(), hint = r.z(), flags = r.u32(); return { objectId, spot, hint, flags, task: '', b, refs }; }
    const hint = r.z(), flags = r.u32(), task = r.z();
    return { objectId, spot, hint, flags, task, b, refs: 1 };
  };
  const mapSpots = new Map<number, MapSpot[]>(), spotsRaw = new Map<number, [number, number]>();
  for (let i = 0, n = r.u32(); i < n; i++) {
    const k = r.u16(), list: MapSpot[] = [];
    const c = r.u32(), from = r.p;
    for (let j = 0; j < c; j++) list.push(spot());
    mapSpots.set(k, list); spotsRaw.set(k, [from, r.p]);
  }
  const spotsEnd = r.p;
  const strs = () => r.vec(() => r.z());
  const tasksStart = r.p;
  const tasks = r.map(() => r.vec((): GameTask => {
    const start = r.p, stateAt: number[][] = [], finishAt: number[] = [];
    if (cs) {
      // CGameTask «Чистого неба»: без целей, с типом, временами и строками описания
      const id = r.z(); stateAt.push([r.p]);
      const state = r.u32(), type = r.u32(), receiveTime = r.u64(); finishAt.push(r.p); const finishTime = r.u64(); r.u64(); r.u64();
      const title = r.z(), description = r.z(); strs(); strs(); strs(); strs();
      r.z(); const mapHint = r.z(), mapLocation = r.z(), objectId = r.u16(); r.u32();
      const root: TaskObjective = { index: 0, state, title, description, article: '', mapLocation, objectId, mapHint, completeInfos: [], failInfos: [] };
      return { id, title, state, type, receiveTime, finishTime, objectives: [root], raw: [start, r.p], stateAt, finishAt };
    }
    if (old) {
      const id = r.z(), receiveTime = r.u64(); finishAt.push(r.p); const finishTime = r.u64(); r.u64();
      const title = r.z();
      const objectives = r.vec((): TaskObjective => {
        const index = r.i32(), sa = r.p, state = r.u32(), description = r.z(), mapLocation = r.z(), objectId = r.u16(); stateAt.push([sa, r.p]); r.u32(); r.u8();
        const mapHint = r.z(); r.z(); r.skip(16); const article = r.z();
        const completeInfos = strs(), failInfos = strs(); strs(); strs();
        if (r.u8()) { strs(); strs(); strs(); strs(); }
        return { index, state, title: '', description, article, mapLocation, objectId, mapHint, completeInfos, failInfos };
      });
      return { id, title, state: objectives[0]?.state ?? 1, type: 0, receiveTime, finishTime, objectives, raw: [start, r.p], stateAt, finishAt };
    }
    const objective = (): TaskObjective & { type: number; receiveTime: bigint; finishTime: bigint } => {
      stateAt.push([r.p]);
      const state = r.u32(), type = r.u32(), receiveTime = r.u64(); finishAt.push(r.p); const finishTime = r.u64(); r.u64(); r.u64();
      const index = r.u16(), title = r.z(), description = r.z(), article = r.z(); r.z();
      strs(); strs(); strs(); strs();
      r.skip(16); r.z(); r.u8();
      const mapHint = r.z(), mapLocation = r.z(), objectId = r.u16();
      return { index, state, type, receiveTime, finishTime, title, description, article, mapLocation, objectId, mapHint, completeInfos: [], failInfos: [] };
    };
    const id = r.z(); r.u32();
    const root = objective(), objectives = r.vec(objective);
    return { id, title: root.title, state: root.state, type: root.type, receiveTime: root.receiveTime, finishTime: root.finishTime, objectives: [root, ...objectives], raw: [start, r.p], stateAt, finishAt };
  }));
  const tasksEnd = r.p;
  let activeTask = '';
  if (soc) { activeTask = r.z(); r.u16(); } else { activeTask = r.z(); r.z(); r.z(); }
  const stats = r.map(() => r.vec((): StatSection => { const data = r.vec((): StatDetail => ({ key: r.z(), count: r.i32(), points: r.i32(), text: r.z() })); return { key: r.z(), data }; }));
  return { format: cs ? 'cs' : old ? 'soc' : 'openxray', info, relations, contacts, articles, news, characters, mapSpots, tasks, activeTask, stats, sections: { info: [0, infoEnd], spots: [spotsStart, spotsEnd], tasks: [tasksStart, tasksEnd] }, spotsRaw, end: r.p, size: data.length };
}

// ---------- запись ----------
class W {
  parts: number[] = [];
  u8(v: number) { this.parts.push(v & 255); return this; }
  u16(v: number) { this.parts.push(v & 255, (v >> 8) & 255); return this; }
  u32(v: number) { for (let i = 0; i < 4; i++) this.parts.push((v >>> (8 * i)) & 255); return this; }
  i32(v: number) { return this.u32(v >>> 0); }
  u64(v: bigint) { for (let i = 0n; i < 8n; i++) this.parts.push(Number((v >> (8n * i)) & 255n)); return this; }
  f32(v: number) { const b = new Uint8Array(4); new DataView(b.buffer).setFloat32(0, v, true); this.parts.push(...b); return this; }
  z(s: string) { for (const ch of s) { const c = ch.charCodeAt(0); this.parts.push(c < 128 ? c : c >= 0x410 && c <= 0x44f ? c - 0x350 : c === 0x401 ? 0xa8 : c === 0x451 ? 0xb8 : 0x3f); } this.parts.push(0); return this; }
  bytes(b: Uint8Array) { for (const x of b) this.parts.push(x); return this; }
  vecZ(l: readonly string[]) { this.u32(l.length); for (const x of l) this.z(x); return this; }
  done() { return new Uint8Array(this.parts); }
}

/** Новое задание (по описанию из конфигов игры). Цель 0 — само задание. */
export interface NewTask {
  id: string; title: string; time: bigint;
  objectives: { text: string; article?: string; complete?: string[]; fail?: string[]; state: number }[];
  finished?: boolean;
}
/** Изменение существующего задания: новые состояния целей (по порядку записи), время завершения. */
export interface TaskPatch { states: number[]; finishTime?: bigint }

function encodeTask(t: NewTask, old: boolean): Uint8Array {
  const w = new W(), fin = t.finished ? t.time : 0n;
  if (old) {
    w.z(t.id).u64(t.time).u64(fin).u64(0n).z(t.title).u32(t.objectives.length);
    t.objectives.forEach((o, i) => {
      w.i32(i).u32(o.state).z(o.text).z('').u16(0xffff).u32(o.state).u8(1).z('').z('').f32(0).f32(0).f32(0).f32(0).z(o.article ?? '')
        .vecZ(o.complete ?? []).vecZ(o.fail ?? []).vecZ([]).vecZ([]).u8(0);
    });
    return w.done();
  }
  const obj = (o: NewTask['objectives'][number], i: number) => {
    w.u32(o.state).u32(0).u64(i ? 0n : t.time).u64(i ? 0n : fin).u64(i ? 0n : t.time).u64(i ? 0n : t.time)
      .u16(i).z(i ? '' : t.title).z(o.text).z(o.article ?? '').z('').vecZ([]).vecZ([]).vecZ([]).vecZ([])
      .f32(0).f32(0).f32(0).f32(0).z('').u8(1).z('').z('').u16(0xffff);
  };
  w.z(t.id).u32(0xffffffff);
  obj(t.objectives[0]!, 0);
  w.u32(t.objectives.length - 1);
  t.objectives.slice(1).forEach((o, i) => obj(o, i + 1));
  return w.done();
}

/** Перезаписать инфопоршни актёра и его задания; остальное в чанке 9 — как есть. */
/** Новая метка на карте (ключ реестра меток — 1, как у игры). */
export interface NewMapSpot { objectId: number; spot: string; hint: string; flags?: number }

/**
 * Переписать чанк 9: инфопоршни актёра, задания актёра, новые метки на карте. Что не передано — копируется как есть.
 * Остальные разделы реестра (отношения, контакты, энциклопедия, новости, статистика) — байт в байт.
 */
export function writeRegistry(data: Uint8Array, reg: XrayRegistry, actor: number,
  change: { infos?: { id: string; time: bigint }[]; keep?: Map<string, TaskPatch | null>; add?: (NewTask | Uint8Array)[]; spots?: NewMapSpot[] }): Uint8Array {
  const old = reg.format === 'soc';
  const section = (r: [number, number]) => data.subarray(r[0], r[1]);
  // инфопоршни: та же карта, у актёра — новый список
  let ni = section(reg.sections.info);
  if (change.infos) {
    const wi = new W(), keys = new Set([...reg.info.keys(), actor]);
    wi.u32(keys.size);
    for (const k of [...keys].sort((a, b) => a - b)) {
      const list = k === actor ? change.infos : reg.info.get(k)!;
      wi.u16(k).u32(list.length);
      for (const x of list) wi.z(x.id).u64(x.time);
    }
    ni = wi.done();
  }
  // метки: старые записи как есть, новые — в конец списка с ключом 1
  let ns = section(reg.sections.spots);
  if (change.spots?.length) {
    const ws = new W(), keys = new Set([...reg.mapSpots.keys(), 1]);
    ws.u32(keys.size);
    for (const k of [...keys].sort((a, b) => a - b)) {
      const raw = reg.spotsRaw.get(k), add = k === 1 ? change.spots : [];
      ws.u16(k).u32((reg.mapSpots.get(k)?.length ?? 0) + add.length);
      if (raw) ws.bytes(data.subarray(raw[0], raw[1]));
      for (const m of add) {
        ws.u16(m.objectId).z(m.spot).u8(0);
        if (old || reg.format === 'cs') ws.u16(1).z(m.hint).u32(m.flags ?? 33);
        else ws.z(m.hint).u32(m.flags ?? 33).z('');
      }
    }
    ns = ws.done();
  }
  // задания: у актёра — оставленные (с правкой состояний) и новые
  let nt = section(reg.sections.tasks);
  if (change.keep) {
    const added = change.add ?? [];
    const wt = new W(), tkeys = new Set([...reg.tasks.keys(), ...(added.length ? [actor] : [])]);
    wt.u32(tkeys.size);
    for (const k of [...tkeys].sort((a, b) => a - b)) {
      const list = reg.tasks.get(k) ?? [];
      const keep = k === actor ? list.filter((t) => change.keep!.has(t.id)) : list;
      const add = k === actor ? added : [];
      wt.u16(k).u32(keep.length + add.length);
      for (const t of keep) {
        const raw = data.slice(t.raw[0], t.raw[1]), dv = new DataView(raw.buffer);
        const p = k === actor ? change.keep.get(t.id) : undefined;
        if (p) {
          p.states.forEach((st, i) => { for (const at of t.stateAt[i] ?? []) dv.setUint32(at - t.raw[0], st, true); });
          if (p.finishTime !== undefined) for (const at of t.finishAt.slice(0, 1)) dv.setBigUint64(at - t.raw[0], p.finishTime, true);
        }
        wt.bytes(raw);
      }
      for (const t of add) wt.bytes(t instanceof Uint8Array ? t : encodeTask(t, old));
    }
    nt = wt.done();
  }
  const a = reg.sections.info, s = reg.sections.spots, b = reg.sections.tasks;
  return concatAll([ni, data.subarray(a[1], s[0]), ns, data.subarray(s[1], b[0]), nt, data.subarray(b[1])]);
}

function concatAll(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let p = 0;
  for (const x of parts) { out.set(x, p); p += x.length; }
  return out;
}
