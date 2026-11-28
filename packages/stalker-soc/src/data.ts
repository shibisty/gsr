// Встроенные данные «Тени Чернобыля» (собираются из gamedata, tools/soc-pack): названия и описания предметов,
// персонажи, группировки, ранги, уровни и граф игры (вершина → уровень), задания, статьи энциклопедии, тайники.
// Только тексты и числа из конфигов — без моделей, текстур и звуков.
import { decodePack } from '@gsrjs/codecs';

import type { XrayGame } from './entities';
export type SocItemKind = 'weapon' | 'ammo' | 'grenade' | 'outfit' | 'artefact' | 'medicine' | 'food' | 'device' | 'addon' | 'quest' | 'misc';
export interface SocSection {
  cls: string;
  name?: string;
  desc?: string;
  cost?: number;
  weight?: number;
  kind?: SocItemKind | 'stalker' | 'monster' | 'actor' | 'other';
  /** Оружие: патроны. Монстры: вид (класс). */
  ammo?: string[];
  /** Пачка патронов. */
  box?: number;
  /** Модель (для новых предметов по образцу другого предмета того же класса). */
  visual?: string;
  /** Еда и медицина: число порций (eat_portions_num). */
  portions?: number;
  /** Чертёж (blueprint) — пишется в .player.ltx у ЗП. */
  bp?: string;
}
export interface SocCharacter { name: string; community: string; rank?: number; bio?: string }
export interface SocLevel {
  id: number;
  /** Имя уровня в графе (l01_escape). */
  name: string;
  title: string;
  /** Карта уровня: прямоугольник в координатах уровня [x1, z1, x2, z2] и место на глобальной карте. */
  bound?: [number, number, number, number];
  global?: [number, number, number, number];
  /** Рельеф из сетки ИИ: blob — номер части набора; точка (c, r) = (x0 + c·step, z1 − r·step); 0 — нет пути, 1…255 — высота y0…y1. */
  relief?: { blob: number; cols: number; rows: number; x0: number; z1: number; step: number; y0: number; y1: number };
  /**
   * Этажи (лаборатории, бункеры, Саркофаг): свой рельеф на каждый — та же сетка и та же шкала высот, что у relief.
   * lo…hi — диапазон высот этажа (узлы лестниц между этажами отнесены к ближайшему). Снизу вверх.
   */
  floors?: { blob: number; lo: number; hi: number; /** Узлов сетки на этаже — самый большой этаж открывается первым. */ nodes?: number }[];
}
export interface SocTaskObjective {
  text: string; article?: string;
  /** Инфопоршни, по которым цель выполняется / проваливается. */
  complete?: string[]; fail?: string[];
  /** Метка на карте: тип, подсказка, сюжетный объект (story id по имени из game_story_ids). */
  map?: { type: string; hint?: string; story?: string };
  icon?: string;
}
/** Цель 0 — само задание (заголовок, иконка, условия всего задания), дальше — шаги. */
export interface SocTask {
  title: string; objectives: SocTaskObjective[];
  /** ЧН, ЗП (task_manager.ltx): сюжетное ли, варианты выполнения и провала (наборы условий-инфопоршней, «-» — инфопоршня нет;
   * «=функция» — скриптовое условие), кто выдаёт задание (файл логики / скрипт и инфопоршни в условии этой строки). */
  storyline?: boolean;
  completeAlts?: string[][]; failAlts?: string[][];
  given?: { src: string; needs: string[] }[];
  /** ЧН: имя задания в реестре (у ЧН id задания в сейве — номер, а заголовок — name). */
  name?: string;
  /** ЗП: всё, что нужно, чтобы выдать задание (CGeneralTask:give_task): иконка и её место в атласе (x, y, ширина, высота),
   * приоритет, тип (сюжетное по умолчанию), on_init — эффекты при выдаче (инфопоршни ±, функции =…). */
  give?: { icon: string; rect?: [number, number, number, number]; prior: number; storyline: boolean; onInit?: string };
}
export interface SocInfo { tasks?: string[]; disable?: string[]; articles?: string[] }
export interface SocData {
  version: string;
  strings: Record<string, string>;
  sections: Record<string, SocSection>;
  /** CLSID всех секций с классом (для разбора состояния любого объекта). */
  classes: Record<string, string>;
  characters: Record<string, SocCharacter>;
  /** Группировки по индексу (game_relations.ltx). */
  communities: { id: string; index: number }[];
  /** Пороги рангов: [имя, верхняя граница) … последнее без границы. */
  ranks: [string, number | null][];
  reputation: [string, number | null][];
  levels: SocLevel[];
  globalMap?: [number, number, number, number];
  tasks: Record<string, SocTask>;
  articles: Record<string, { name: string; group: string }>;
  /** target — story_id ящика (ТЧ); в «Чистом небе» ящик задан именем объекта — targetName, target = −1. */
  treasures: Record<string, { name: string; descr: string; target: number; targetName?: string; items?: [string, number][]; community?: string[] }>;
  /** ЗП: тайники (секции secrets.ltx — имена их ограничителей). */
  secrets?: string[];
  /** Сюжетные объекты: story_id → имя. */
  stories: Record<number, string>;
  /** Инфопоршни: какие задания запускают, какие отменяют. */
  infos: Record<string, SocInfo>;
  /** Кто выдаёт инфопоршень: d:<диалог>, s:<скрипт>, l:<конфиг логики>. */
  infoSources: Record<string, string[]>;
  /** Диалоги, выдающие инфопоршни: у кого есть (профили персонажей) и что нужно знать заранее. */
  dialogs: Record<string, { npcs: string[]; needs?: string[] }>;
  /** Уровень каждой вершины графа (по game id объекта). */
  graphLevels: Uint8Array;
  /** Части набора (рельефы уровней). */
  blobs: Uint8Array[];
}

export const SOC_DATA_VERSION = 'soc-data-6';

export function decodeSocData(bytes: Uint8Array): SocData {
  const { json, blobs } = decodePack<Omit<SocData, 'graphLevels' | 'blobs'>>(bytes);
  if (json.version !== SOC_DATA_VERSION) throw new Error(`набор данных SoC: версия ${json.version}, нужна ${SOC_DATA_VERSION}`);
  return { ...json, graphLevels: blobs[0] ?? new Uint8Array(0), blobs };
}

// пути — литералами, чтобы сборщик положил файлы рядом
const PACK_URL: Record<XrayGame, () => URL> = {
  soc: () => new URL('../data/soc.gsvpack', import.meta.url),
  cs: () => new URL('../data/cs.gsvpack', import.meta.url),
  cop: () => new URL('../data/cop.gsvpack', import.meta.url),
};
const loaded: Partial<Record<XrayGame, Promise<SocData | null>>> = {};
/** Встроенный набор игры (загружается один раз; null — недоступен). */
export function xrayData(game: XrayGame): Promise<SocData | null> {
  return (loaded[game] ??= (async () => {
    try {
      const res = await fetch(PACK_URL[game]());
      if (!res.ok) return null;
      return decodeSocData(new Uint8Array(await res.arrayBuffer()));
    } catch { return null; }
  })());
}
export const socData = (): Promise<SocData | null> => xrayData('soc');
/** Подставить набор вручную (тесты, Node). */
export function useSocData(d: SocData | null, game: XrayGame = 'soc'): void { loaded[game] = Promise.resolve(d); }

/** Перевод строки игры: id → текст (если нет — сам id). Цветовые коды %c[...] убираются. */
export function socText(d: SocData | null, id: string | undefined): string {
  if (!id) return '';
  const s = d?.strings[id] ?? d?.strings[id.toLowerCase()] ?? id;
  return s.replace(/%c\[[^\]]*\]/g, '').replace(/\\n/g, '\n').trim();
}

/** Ранг / репутация по порогам. */
export function socGrade(table: [string, number | null][], v: number): string {
  for (const [name, upTo] of table) if (upTo === null || v < upTo) return name;
  return table[table.length - 1]?.[0] ?? '';
}

/** Рельеф уровня (или одного этажа): высоты 0…255 (0 — нет пути). */
export function socRelief(d: SocData, lv: SocLevel, floor?: number): Uint8Array | null {
  const r = lv.relief, f = floor === undefined ? undefined : lv.floors?.[floor], enc = r ? d.blobs[f ? f.blob : r.blob] : undefined;
  if (!r || !enc) return null;
  const out = new Uint8Array(enc.length);
  for (let y = 0; y < r.rows; y++) for (let x = 0; x < r.cols; x++) { const k = y * r.cols + x; out[k] = (enc[k]! + (x ? out[k - 1]! : 0)) & 255; }
  return out;
}
