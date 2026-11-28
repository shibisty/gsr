// Планы мест (интерьеры и миры) по объектам плагинов Bethesda: где стоит каждая постройка, стена, дверь, мебель —
// с размером из OBND базового объекта, поворотом и масштабом ссылки. Из этого рисуется план помещения или города
// (прямоугольники-«следы» объектов), без моделей и текстур. Двери с XTEL — переходы между планами.
import type { BlobFile } from '@gsrjs/core';
import { recordData, subrecords, walkRecords } from './world';

/** Вид базы: 0 — постройка / стена (STAT, SCOL, MSTT), 1 — дверь, 2 — мебель, 3 — контейнер, 4 — активатор / терминал. */
export type PlanKind = 0 | 1 | 2 | 3 | 4;
const KIND: Record<string, PlanKind> = { STAT: 0, SCOL: 0, MSTT: 0, DOOR: 1, FURN: 2, CONT: 3, ACTI: 4, TACT: 4, TERM: 4 };

export interface PlanBase { kind: PlanKind; minX: number; minY: number; maxX: number; maxY: number; minZ: number; maxZ: number; /** Путь модели (MODL) — чтобы отличить скалы и растения от построек. */ model: string }
export interface PlanItem { base: string; x: number; y: number; z: number; rz: number; scale: number }
export interface PlanDoor { x: number; y: number; z: number; rz: number; base: string; /** Ссылка на парную дверь (ключ). */ dest: string }
export interface PlanNode {
  key: string; kind: 'interior' | 'world'; edid: string; title: string;
  /** Родительский мир (Стрип → Мохаве). */
  parent?: string;
  items: PlanItem[];
  doors: (PlanDoor & { ref: string })[];
}
export interface PlansData { bases: Map<string, PlanBase>; nodes: Map<string, PlanNode>; /** Дверь → где стоит (узел) и точка. */ doorAt: Map<string, { node: string; x: number; y: number }> }

const t4 = (b: Uint8Array, o: number) => String.fromCharCode(b[o]!, b[o + 1]!, b[o + 2]!, b[o + 3]!);
const dec = new TextDecoder('windows-1252');
const zs = (b: Uint8Array) => { let e = 0; while (e < b.length && b[e]) e++; return dec.decode(b.subarray(0, e)); };

/** Прочитать планы из плагинов в порядке загрузки (целые файлы). Ключи — «плагин:локальный id» в нижнем регистре. */
export function readPlans(plugins: readonly { name: string; u8: Uint8Array }[], hdr = 24): PlansData {
  const bases = new Map<string, PlanBase>(), nodes = new Map<string, PlanNode>(), doorAt = new Map<string, { node: string; x: number; y: number }>();
  for (const { name, u8 } of plugins) {
    const me = name.toLowerCase(), dv0 = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (t4(u8, 0) !== 'TES4') throw new Error(`${name}: не плагин`);
    const tesSize = dv0.getUint32(4, true), masters: string[] = [];
    for (const [t, b] of subrecords(u8.subarray(hdr, hdr + tesSize))) if (t === 'MAST') masters.push(zs(b).toLowerCase());
    const keyOf = (id: number) => `${(id >>> 24) < masters.length ? masters[id >>> 24] : me}:${id & 0xffffff}`;
    const node = (id: number, kind: 'interior' | 'world') => {
      const k = keyOf(id);
      let n = nodes.get(k);
      if (!n) nodes.set(k, (n = { key: k, kind, edid: '', title: '', items: [], doors: [] }));
      return n;
    };
    walkRecords(u8, hdr + tesSize, u8.length, (type, id, p, ctx) => {
      const flags = dv0.getUint32(p + 8, true);
      if (KIND[type] !== undefined) {
        let ob: number[] | null = null, model = '';
        for (const [t, b] of subrecords(recordData(u8, p, hdr))) {
          if (t === 'OBND' && b.length >= 12) { const dv = new DataView(b.buffer, b.byteOffset, b.byteLength); ob = [0, 2, 4, 6, 8, 10].map((o) => dv.getInt16(o, true)); }
          else if (t === 'MODL') model = zs(b).toLowerCase();
        }
        if (ob) bases.set(keyOf(id), { kind: KIND[type]!, minX: ob[0]!, minY: ob[1]!, minZ: ob[2]!, maxX: ob[3]!, maxY: ob[4]!, maxZ: ob[5]!, model });
        return;
      }
      if (type === 'WRLD') {
        const n = node(id, 'world');
        for (const [t, b] of subrecords(recordData(u8, p, hdr))) {
          if (t === 'EDID') n.edid = zs(b); else if (t === 'FULL') n.title = zs(b);
          else if (t === 'WNAM') n.parent = keyOf(new DataView(b.buffer, b.byteOffset).getUint32(0, true));
        }
        return;
      }
      if (type === 'CELL' && ctx.world === null) {
        const n = node(id, 'interior');
        for (const [t, b] of subrecords(recordData(u8, p, hdr))) { if (t === 'EDID') n.edid = zs(b); else if (t === 'FULL') n.title = zs(b); }
        return;
      }
      if (type !== 'REFR') return;
      // удалённые и изначально выключенные (другие состояния мест по заданиям) не рисуем
      if (flags & 0x20) return;
      const host = ctx.world !== null ? node(ctx.world, 'world') : ctx.cell !== null ? node(ctx.cell, 'interior') : null;
      if (!host) return;
      let base = 0, x = 0, y = 0, z = 0, rz = 0, scale = 1, dest = 0;
      for (const [t, b] of subrecords(recordData(u8, p, hdr))) {
        const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
        if (t === 'NAME') base = dv.getUint32(0, true);
        else if (t === 'DATA' && b.length >= 24) { x = dv.getFloat32(0, true); y = dv.getFloat32(4, true); z = dv.getFloat32(8, true); rz = dv.getFloat32(20, true); }
        else if (t === 'XSCL') scale = dv.getFloat32(0, true);
        else if (t === 'XTEL') dest = dv.getUint32(0, true);
      }
      const bk = keyOf(base), ref = keyOf(id);
      if (dest) { host.doors.push({ ref, base: bk, x, y, z, rz, dest: keyOf(dest) }); doorAt.set(ref, { node: host.key, x, y }); return; }
      if (flags & 0x800) return;
      host.items.push({ base: bk, x, y, z, rz, scale });
    });
  }
  return { bases, nodes, doorAt };
}

/** То же из файлов (Blob) — читает файлы целиком. */
export async function readPlansFromFiles(files: readonly BlobFile[], hdr = 24): Promise<PlansData> {
  const list: { name: string; u8: Uint8Array }[] = [];
  for (const f of files) list.push({ name: f.name, u8: new Uint8Array(await f.arrayBuffer()) });
  return readPlans(list, hdr);
}
