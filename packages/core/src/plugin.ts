/**
 * The game module API (`SaveGame`) and data pack types.
 *
 * @module
 */
// Интерфейс модуля игры. Сейв уникален для игры, поэтому модуль = игра: описание для интерфейса + распознавание + разбор.
// Общий код нескольких игр (один формат у Skyrim LE и SE) живёт в пакете игры-владельца и берётся по подпути.
import type { Messages } from './i18n';
import type { BlobFile, SaveDocument, SaveInput } from './model';
import type { WorldMap } from './map';
import type { GameCatalog } from './catalog';

/** Готовность поддержки (значок в интерфейсе). */
export type SupportStatus = 'stable' | 'beta' | 'untested';

export interface GameTexts { title?: string; hint?: string; group?: string; savesPath?: string }

export interface SaveGame {
  /** id = имя пакета без scope ('skyrimse'); хранится в настройках интерфейса. */
  id: string;
  title: string;
  /** Короткое пояснение: издание, расширение файлов. */
  hint: string;
  /** Серия игр — только для группировки на стартовом экране. */
  group: string;
  icon?: string;
  status?: SupportStatus;
  /** Расширения файлов сейвов без точки. */
  extensions: string[];
  /** Где обычно лежат сейвы. */
  savesPath?: string;
  /** Где лежат файлы игры для названий объектов. */
  dataPath?: string;
  /**
   * Уверенность 0..1 по первым 256 байтам. 0 — точно не сейв этой игры.
   * Если по началу файла игры не различить (Fallout 3 и New Vegas), верните одинаковую оценку — решит open().
   */
  sniff(head: Uint8Array, name: string): number;
  /** Разобрать сейв. Если файл от другой игры того же формата — бросить ошибку (реестр попробует следующую). */
  open(input: SaveInput): Promise<SaveDocument>;
  /** Карта мира, которую модуль строит из файлов игры. */
  map?: GameMap;
  /** Каталог объектов (названия, цены, вес) из файлов игры. */
  catalog?: GameCatalogSource;
  /** Встроенный набор данных игры (карта, каталог, названия): работает без папки игры. */
  pack?: GameDataPack;
  /** Оформление в интерфейсе ('desert' и т. п.); интерфейс сам решает, как его показать. */
  theme?: string;
  i18n?: { en?: GameTexts; messages?: Messages };
}

export interface GameMap {
  /** Какие файлы игры нужны (имена без пути), например ['FalloutNV.esm']. */
  files: string[];
  /** Ключ версии данных карты: при его смене кэш интерфейса сбрасывается. */
  version: string;
  load(files: readonly BlobFile[], onProgress?: (msg: string, frac: number) => void): Promise<WorldMap>;
}

export interface GameCatalogSource {
  /** Ключ версии каталога (для кэша). */
  version: string;
  /** Прочитать каталог из выбранных файлов игры (плагины, какие найдутся). */
  load(files: readonly BlobFile[], onProgress?: (msg: string, frac: number) => void): Promise<GameCatalog>;
}

/** Названия объектов: «плагин в нижнем регистре:локальный id» → тип, EDID, название. */
export type NameTable = Map<string, { type: string; edid?: string; full?: string }>;

export interface GameDataPackContent { map?: WorldMap; catalog?: GameCatalog; names?: NameTable; /** Переходы между стадиями заданий. */ questFlow?: import('./catalog').QuestTransition[]; /** Из каких файлов игры собран набор. */ sources: { file: string; size: number }[] }

export interface GameDataPack {
  /** Ключ версии набора. */
  version: string;
  /** Прочитать набор. bytes — содержимое файла набора; без него модуль сам загрузит свой файл (fetch). */
  load(bytes?: Uint8Array): Promise<GameDataPackContent>;
}
