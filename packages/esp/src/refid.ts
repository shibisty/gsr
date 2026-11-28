// RefID сейвов Bethesda: 3 байта, два старших бита — тип (индекс в массиве formID, обычный id, созданный в игре).

export interface ChangeForm {
  refRaw: Uint8Array;
  flags: number;
  type: number;
  version: number;
  /** Размер распакованных данных (0 — данные не сжаты). */
  len2: number;
  data: Uint8Array;
  /** Смещение данных записи в файле сейва (для правки на месте). */
  offset?: number;
  /** Размер полей длины в файле: 0 — u8, 1 — u16, 2 — u32. */
  sizeClass?: number;
}

/** FormID по RefID: formIDs — массив из конца сейва. */
export function resolveRef(raw: Uint8Array, formIDs: readonly number[]): number {
  const val = ((raw[0]! << 16) | (raw[1]! << 8) | raw[2]!) & 0x3fffff;
  switch (raw[0]! >> 6) {
    case 0: return val === 0 ? 0 : (formIDs[val - 1] ?? 0);
    case 1: return val;
    case 2: return (0xff000000 | val) >>> 0;
    default: return 0;
  }
}

/** Метка плагина в порядке загрузки: [0A] или [FE:003] для light-плагинов. */
export const pluginLabel = (i: number, light: boolean): string =>
  light ? `[FE:${i.toString(16).toUpperCase().padStart(3, '0')}]` : `[${i.toString(16).toUpperCase().padStart(2, '0')}]`;
