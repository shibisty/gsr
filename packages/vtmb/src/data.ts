// Встроенный набор данных VTMB: названия заданий и их стадий, предметов, опыта, карт и характеристик
// (английский — из pack101.vpk игры, русский — из vdata русификации/Unofficial Patch).
import { decodePack } from '@gsrjs/codecs';
import { getLocale } from '@gsrjs/core';

export type Text = { en?: string; ru?: string };
export interface VtmbQuest { name: Text; area: string; states: Record<string, { text: Text; type: string; xp?: string }> }
export interface VtmbItem { name: Text; desc?: Text; type?: string; worth?: number; weight?: number }
export interface VtmbEmail { subject: string; sender: string; body: string; dependency?: string }
export interface VtmbData {
  version: string;
  quests: Record<string, VtmbQuest>;
  items: Record<string, VtmbItem>;
  xp: Record<string, { text: Text; amount: number }>;
  maps: Record<string, Text>;
  stats: Record<string, Text>;
  /** Кланы по номеру атрибута clan. */
  clans: { id: string; name: Text; desc: Text }[];
  /** Предыстории: эффект в нижнем регистре («history (well educated)») → название и описание. */
  histories: Record<string, { name: Text; desc: Text }>;
  /** Почта терминалов: имя сущности (haven_pc) → письма по порядку: оригинала (английский) и Unofficial Patch (русификация). */
  terminals: Record<string, { orig?: VtmbEmail[]; up?: VtmbEmail[] }>;
  sources: { file: string; size: number }[];
}

export const VTMB_DATA_VERSION = 'vtmb-data-2';

export function decodeVtmbData(bytes: Uint8Array): VtmbData {
  const { json } = decodePack<VtmbData>(bytes);
  if (json.version !== VTMB_DATA_VERSION) throw new Error(`набор данных VTMB: версия ${json.version}, нужна ${VTMB_DATA_VERSION}`);
  return json;
}

let loaded: Promise<VtmbData | null> | undefined;
/** Встроенный набор (загружается один раз; null — недоступен). */
export function vtmbData(): Promise<VtmbData | null> {
  return (loaded ??= (async () => {
    try {
      const res = await fetch(new URL('../data/vtmb.gsvpack', import.meta.url));
      if (!res.ok) return null;
      return decodeVtmbData(new Uint8Array(await res.arrayBuffer()));
    } catch { return null; }
  })());
}
/** Подставить набор вручную (тесты, Node). */
export function useVtmbData(d: VtmbData | null): void { loaded = Promise.resolve(d); }

/** Текст на текущем языке (с запасным вариантом). */
export function txt(t: Text | undefined, dflt = ''): string {
  if (!t) return dflt;
  return (getLocale() === 'en' ? t.en ?? t.ru : t.ru ?? t.en) ?? dflt;
}
