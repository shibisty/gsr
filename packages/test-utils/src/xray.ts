// Синтетический сейв S.T.A.L.K.E.R. (.sav): тело из чанков, ALife-объекты в формате spawn 118 / script 5.
import { lzo1xStore } from '@gsrjs/codecs';
import { Writer } from '@gsrjs/core';

const z = (w: Writer, s: string) => w.push(new TextEncoder().encode(s)).u8(0);

export interface XrayObjSpec { section: string; name?: string; id: number; parent?: number; pos?: [number, number, number]; client?: Uint8Array; extra?: Uint8Array }
export interface XraySpec { versioned?: boolean; spawnVersion?: number; objects?: XrayObjSpec[]; gameTimeMs?: bigint; timeFactor?: number }

/** Состояние ALife-объекта: общая часть (objectBase) + данные предмета. */
export function itemState(extra: Uint8Array = new Uint8Array(0)): Uint8Array {
  const w = new Writer().u16(3).f32(10).u32(1).u32(777).u32(0);
  z(w, 'custom=1'); w.u32(0xffffffff).u32(0xffffffff); z(w, 'dynamics\\weapons\\wpn_ak74'); w.u8(0);
  return w.push(extra).done();
}
export const weaponExtra = (cond: number, mag: number, ammoType: number) => new Writer().f32(cond).u8(0).u8(0).u16(mag).u8(1).u8(0).u8(ammoType).done();
export const ammoExtra = (cond: number, rounds: number) => new Writer().f32(cond).u16(rounds).done();

export const DEFAULT_OBJECTS: XrayObjSpec[] = [
  { section: 'actor', name: 'single_player', id: 0, pos: [10, 0.5, -20], client: new TextEncoder().encode('\x01\x00storyline_task_esc\x00\x05garbage_meetstalker_done\x00ab') },
  { section: 'wpn_ak74', id: 5, parent: 0, extra: weaponExtra(0.75, 30, 0) },
  { section: 'ammo_5.45x39_fmj', id: 6, parent: 0, extra: ammoExtra(1, 60) },
  { section: 'ammo_5.45x39_fmj', id: 7, parent: 0, extra: ammoExtra(1, 15) },
  { section: 'medkit', id: 8, parent: 0, extra: new Writer().f32(1).done() },
  { section: 'stalker', name: 'esc_wolf', id: 100, pos: [1, 2, 3] },
  { section: 'wpn_pm', id: 101, parent: 100, extra: weaponExtra(0.5, 8, 0) },
];

export function xrayBody(spec: XraySpec = {}): Uint8Array {
  const objs = spec.objects ?? DEFAULT_OBJECTS, sv = spec.spawnVersion ?? 118;
  const ow = new Writer().u32(objs.length);
  for (const o of objs) {
    const state = o.section === 'actor' || !o.extra ? itemState(new Uint8Array(6)) : itemState(o.extra);
    const sp = new Writer().u16(1);
    z(sp, o.section); z(sp, o.name ?? o.section + o.id);
    sp.u8(0).u8(0);
    const p = o.pos ?? [0, 0, 0];
    sp.f32(p[0]).f32(p[1]).f32(p[2]).f32(0).f32(0).f32(0).u16(0xffff).u16(o.id).u16(o.parent ?? 0xffff).u16(0xffff).u16(0x21).u16(sv);
    if (sv > 120) sp.u16(1); // OpenXRay: тип игры
    sp.u16(5);
    const client = o.client ?? new Uint8Array(0);
    sp.u16(client.length).push(client).u16(o.id).u16(state.length + 2).push(state);
    const spb = sp.done();
    ow.u16(spb.length).push(spb).u16(4).push(new Uint8Array([1, 2, 3, 4]));
  }
  const chunk = (w: Writer, id: number, data: Uint8Array) => w.u32(id).u32(data.length).push(data);
  const spawnName = new Writer();
  z(spawnName, 'all'); spawnName.push(new Uint8Array(16).fill(0xab));
  const sn = spawnName.done();
  const body = new Writer();
  chunk(body, 0, new Writer().u32(6).done());
  chunk(body, 1, new Writer().u32(0).u32(sn.length).push(sn).done());
  chunk(body, 2, ow.done());
  chunk(body, 5, new Writer().u64(spec.gameTimeMs ?? 63_525_000_000_000n).f32(spec.timeFactor ?? 10).f32(10).done());
  chunk(body, 9, new Uint8Array(32));
  return body.done();
}

export function buildXraySave(spec: XraySpec = {}): Uint8Array {
  const body = xrayBody(spec), stream = lzo1xStore(body);
  const head = spec.versioned ? new Writer().u32(0xffffffff).u32(6).u32(body.length).done() : new Writer().u32(body.length).done();
  return new Writer().push(head).push(stream).done();
}

/** DDS DXT1 4×4: левая половина красная, правая синяя (палитра a > b, индексы 0 и 1). */
export function dxt1Dds(): Uint8Array {
  const w = new Writer().u32(0x20534444).u32(124).u32(0x1007).u32(4).u32(4).u32(8).u32(0).u32(1);
  w.push(new Uint8Array(44)).u32(32).u32(4).push(new TextEncoder().encode('DXT1')).push(new Uint8Array(40));
  // цвет 0 — красный 0xF800, цвет 1 — синий 0x001F; строка индексов 0,0,1,1 = 0b01010000
  w.u16(0xf800).u16(0x001f).push(new Uint8Array([0x50, 0x50, 0x50, 0x50]));
  return w.done();
}
