// Положение игрока (global data, тип 1) в сейве Fallout 3 / New Vegas. Поля разделены «|»:
// nextObjectId u32 | мир (RefID) | ячейка X i32 | ячейка Y i32 | ячейка (RefID) | x y z f32. Для экстерьера ячейка = миру.
import { resolveRef } from '@gsrjs/esp';
import { FosReader } from './fos';

export interface FosLocation { nextObjectId: number; world: number; cellX: number; cellY: number; cell: number; x: number; y: number; z: number; interior: boolean }

export function readFosLocation(data: Uint8Array, formIDs: readonly number[]): FosLocation {
  const r = new FosReader(data);
  const nextObjectId = r.u32(); r.d();
  const world = resolveRef(r.bytes(3), formIDs); r.d();
  const cellX = r.i32(); r.d();
  const cellY = r.i32(); r.d();
  const cell = resolveRef(r.bytes(3), formIDs); r.d();
  const x = r.f32(), y = r.f32(), z = r.f32();
  return { nextObjectId, world, cellX, cellY, cell, x, y, z, interior: cell !== world };
}

/** Время в игре из заголовка: «009.44.06» → часы. */
export function playtimeHours(s: string): number {
  const [h = 0, m = 0, sec = 0] = s.split(/[.:]/).map(Number);
  return h + m / 60 + sec / 3600;
}
