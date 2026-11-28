/**
 * Game object catalog types (items, perks, quests) and lookup helpers.
 *
 * @module
 */
// Каталог объектов игры (из её плагинов): по FormID сейва — название, тип, цена, вес, прочность, описание.
// Хранится по плагинам-владельцам: FormID в сейве зависит от порядка загрузки, а локальный id в плагине — нет.

export interface CatalogEntry {
  type: string;
  name: string;
  edid?: string;
  value?: number;
  weight?: number;
  /** Максимальная прочность (оружие, броня). */
  health?: number;
  desc?: string;
  /** Перк — черта (trait). */
  trait?: boolean;
  /** Задание: цели (номер, текст, на что указывает — ключи «плагин:локальный id»). */
  objectives?: { index: number; text: string; targets?: string[] }[];
  /** Репутация: максимум славы и бесславия. */
  max?: number;
  /** Задание: скрипт задания (ключ SCPT) и стадии с результат-скриптами (байт-код, исходный текст, объекты по номерам). */
  script?: string;
  stages?: { index: number; entries: { flags: number; log?: boolean; code?: string; src?: string; refs?: string[] }[] }[];
  /** Скрипт задания (SCPT): переменные (номер, имя, целое ли). */
  vars?: { index: number; name: string; int?: boolean }[];
  /** Испытание: порог, шаг повторения, флаги (1 — повторяемое). */
  threshold?: number;
  interval?: number;
  flags?: number;
}

/** Ключ объекта плагина: «плагин в нижнем регистре:локальный id». */
export const objectKey = (plugin: string, local: number): string => `${plugin.toLowerCase()}:${local}`;

/** Ключ объекта по FormID сейва и порядку загрузки. */
export function keyOf(loadOrder: readonly string[] | undefined, id: number): string | null {
  const plugin = loadOrder?.[id >>> 24];
  return plugin ? objectKey(plugin, id & 0xffffff) : null;
}

export interface GameCatalog {
  game: string;
  /** Плагин (в нижнем регистре) → локальный FormID (24 бита) → запись. */
  byPlugin: Map<string, Map<number, CatalogEntry>>;
  /** Какие файлы прочитаны: имя и размер. */
  sources: { file: string; size: number }[];
  /** Плагины, которые не удалось прочитать (остальные всё равно в каталоге). */
  failed?: { file: string; error: string }[];
}

/** Сколько всего записей в каталоге. */
export const catalogSize = (cat: GameCatalog): number => [...cat.byPlugin.values()].reduce((s, m) => s + m.size, 0);

/** Запись по FormID из сейва: старший байт — индекс плагина в порядке загрузки сейва. */
export function catalogGet(cat: GameCatalog | null, loadOrder: readonly string[] | undefined, id: number): CatalogEntry | undefined {
  if (!cat || !loadOrder) return undefined;
  const plugin = loadOrder[id >>> 24];
  return plugin ? cat.byPlugin.get(plugin.toLowerCase())?.get(id & 0xffffff) : undefined;
}

/** Переход между стадиями заданий (дерево заданий). */
export interface QuestTransition {
  /** Задание, в котором стоит команда (ключ «плагин:id»), и стадия-источник, если известна. */
  quest: string;
  from: number | null;
  /** Задание, стадию которого ставят, и стадия (null — StartQuest). */
  target: string;
  to: number | null;
  via: 'stage' | 'dialog' | 'script';
  /** CompleteQuest / StartQuest вместо SetStage. */
  kind?: 'start' | 'complete';
}
