/**
 * The universal save document model (`SaveDocument`) and related types.
 *
 * @module
 */
// Универсальная модель открытого сохранения (первая версия): то, что модуль игры отдаёт интерфейсу и инструментам.
// Модуль разбирает формат сам, а наружу выдаёт сводку, статистику, таблицы сущностей, диагностику, правку и снимок
// для сравнения версий. Интерфейс не знает ни одного формата.
import type { SaveImage } from './images';
import type { SaveSnapshot } from './snapshot';

export type Scalar = string | number | boolean | null;

/** Файл, выбранный пользователем (File из браузера или его подобие в Node). */
export interface BlobFile extends Blob {
  readonly name: string;
  readonly webkitRelativePath?: string;
}

/** Что передаётся модулю: главный файл и файлы-спутники (скриншот .dds рядом с .sav и т. п.). */
export interface SaveInput {
  name: string;
  bytes: Uint8Array;
  companions?: readonly { name: string; bytes: Uint8Array }[];
}

export interface InfoRow { key: string; label: string; value: string }
/** bars — показывать группу на обзоре полосами. */
export interface StatGroup { id: string; title: string; items: StatItem[]; bars?: boolean }
export interface StatItem { name: string; value: number; key?: string; hint?: string }

export interface ProgressRow { label: string; value: number; cap: number; frac: number }
export interface Progress { score: number; stage: string; rows: ProgressRow[]; note?: string }

/** Небольшой список целиком: плагины, глобальные блоки, инвентарь. */
export interface ListBlock { id: string; title: string; columns: string[]; rows: Scalar[][]; note?: string; ordered?: boolean }

export interface Column { key: string; title: string; mono?: boolean; num?: boolean }
export interface FilterOption { value: string; label: string; count?: number }
export interface FilterDef { key: string; title: string; options: FilterOption[]; kind?: 'select' | 'toggle' }
export interface TableQuery { text: string; filters: Record<string, string> }

/** Большая таблица сущностей с поиском, фильтрами и подробностями строки (changeForms, ALife-объекты). */
export interface EntityTable {
  id: string;
  title: string;
  columns: Column[];
  filters: FilterDef[];
  readonly size: number;
  /** Индексы строк, подходящих под запрос. */
  query(q: TableQuery): number[];
  row(i: number): Record<string, Scalar>;
  /** Подробности: заголовок и hex-дамп / разобранные поля. */
  detail(i: number): string;
  note?: string;
}

export interface Diagnostic { label: string; value: string; ok: boolean | null }

/** bool — флажок (значение 0 или 1). */
export type EditKind = 'int' | 'uint' | 'float' | 'string' | 'bool';
export interface EditField {
  key: string;
  group: string;
  label: string;
  kind: EditKind;
  value: string | number;
  original: string | number;
  min?: number;
  max?: number;
  maxLength?: number;
  hint?: string;
  /** Поле относится к объекту игры (FormID): интерфейс может подписать его названием из каталога. */
  ref?: number;
  /** Уточнение к названию объекта (например, «Слава» у фракции). */
  labelSuffix?: string;
  /** Показать ползунок (поле с границами min/max). */
  slider?: boolean;
  /** Шаг ползунка. */
  step?: number;
  /** Выбор из вариантов (значение — число). */
  options?: { value: number; label: string }[];
}

/** Добавление предметов (в инвентарь игрока или напарника). */
export interface EditAdditions {
  /** Чьи инвентари можно пополнять: ключ, подпись, FormID (для названия из каталога). */
  targets: { key: string; label: string; ref?: number }[];
  /** Можно ли добавить объект с этим FormID (его плагин загружен в сейве). */
  canAdd(id: number): boolean;
  add(target: string, id: number, count: number): void;
  remove(index: number): void;
  list(): { target: string; id: number; count: number }[];
}

/** Места на карте: 0 — неизвестно, 1 — известно (видно на карте), 2 — открыто. */
export interface EditMapMarkers {
  state(id: number): 0 | 1 | 2;
  /** Состояние в исходном сейве. */
  original(id: number): 0 | 1 | 2;
  set(id: number, state: 0 | 1 | 2): void;
  /** Изменённые места: id → новое состояние. */
  changed(): Map<number, 0 | 1 | 2>;
  reset(): void;
}

/** Задание, проведённое по стадиям: стадии ставятся по порядку, их результат-скрипты выполняются на данных сейва. */
export interface EditQuestOp { quest: number; stages: number[]; reset?: boolean }
/** Что изменит прохождение заданий (предпросмотр). FormID — в нумерации сейва. */
export interface QuestSimReport {
  stages: { quest: number; stage: number }[];
  quests: { quest: number; running: boolean; completed: boolean; objectives: { index: number; displayed: boolean; completed: boolean }[] }[];
  vars: number;
  xp: number;
  karma: number;
  reputation: { id: number; fame: number; infamy: number }[];
  items: { id: number; count: number }[];
  /** Команды, которые не переносятся в сейв (Enable, MoveTo, …): имя → сколько раз. */
  skipped: { name: string; count: number }[];
  /** Условия, которые нельзя проверить по сейву (считались ложными). */
  unknown: string[];
}
export interface EditQuests {
  /** Нужен каталог игры со стадиями и скриптами заданий. */
  attach(catalog: import('./catalog').GameCatalog): void;
  /** Поставить стадии задания (как SetStage в игре — по возрастанию, со скриптами). Заменяет прежнюю операцию над этим заданием. */
  setStages(quest: number, stages: number[]): void;
  /** Вернуть задание в «не начато»: снять стадии, цели и флаги (последствия скриптов в мире не откатываются). */
  reset(quest: number): void;
  list(): EditQuestOp[];
  remove(index: number): void;
  clear(): void;
  preview(): QuestSimReport;
}

/** Правка сохранения: поля, проверка значения, сборка нового файла. */
export interface EditModel {
  fields(): EditField[];
  /** Установить значение; бросает ошибку, если значение недопустимо. */
  set(key: string, value: string | number): void;
  reset(key?: string): void;
  dirty(): EditField[];
  /** Собрать файл с изменениями (без изменений — тот же файл, что дал бы round-trip). */
  build(): Promise<Uint8Array>;
  /** Имя файла для сохранения результата. */
  fileName(): string;
  /** Добавление предметов (если модуль игры умеет). */
  additions?: EditAdditions;
  /** Открытие мест на карте (если модуль игры умеет). */
  markers?: EditMapMarkers;
  /** Прохождение заданий по стадиям (если модуль игры умеет). */
  quests?: EditQuests;
  /** Прочие отложенные правки модуля игры. */
  pending?: EditPending;
  /** Дополнительные файлы последней сборки (сохраняются рядом с основным; например, .player.ltx). */
  outputs?(): { name: string; bytes: Uint8Array }[];
}
/** Отложенные правки, которые модуль ведёт сам (интерфейс — через doc.extra). */
export interface EditPending { count(): number; reset(): void; describe?(): string[] }

export interface RoundTripReport { identical: boolean; byteForByte: boolean; lines: string[] }

export interface NameLoadResult { names: number; missing: string[]; stringFiles: number }
/** Подключение названий объектов из файлов игры (папка Data и т. п.). */
export interface NameSource {
  languages: string[];
  defaultLanguage: string;
  load(files: readonly BlobFile[], lang: string, onProgress?: (msg: string) => void): Promise<NameLoadResult>;
  /** Взять готовую таблицу названий (встроенный набор данных игры). */
  use?(names: import('./plugin').NameTable): void;
}

/** Положение игрока в мире. Для интерьера x/y — координаты внутри помещения; точку на карте даёт выход (WorldMap.exits). */
export interface SavePosition { world: number; cell: number; interior: boolean; x: number; y: number; z: number; /** Название места из заголовка сейва. */ place: string }

/** Числа сейва для хроники: время в игре (часы) и счётчики по ключам статистики. */
export interface SaveMetrics { hours: number; level?: number; values: Record<string, number> }

/** Персонаж: основные характеристики, значения (опыт, карма, потребности, конечности), кандидаты в списки перков. */
export interface CharacterData {
  attributes: { key: string; label: string; value: number; mod?: number }[];
  /** min/max — шкала (для опыта — границы текущего уровня); text — словесная оценка (карма). */
  values: { key: string; label: string; value: number; min?: number; max?: number; group: string; text?: string }[];
  /** Списки «FormID | ранг»; какие из них перки, решает каталог (все id — PERK). */
  rankLists: { id: number; rank: number }[][];
  /** Навыки: база от S.P.E.C.I.A.L., вложенные при повышениях очки, бонусы эффектов (черты, перки, вещи). */
  skills?: { key: string; label: string; base: number; invested: number; bonus: number }[];
}

/** Предмет инвентаря (изменения относительно базового контейнера, как в сейве). */
/** Задание в сейве: флаги (2 — выполнено), пройденные стадии, цели (показана / выполнена). */
export interface QuestState {
  id: number;
  flags: number;
  completed: boolean;
  stages: { index: number; done: boolean }[];
  objectives: { index: number; displayed: boolean; completed: boolean }[];
}
/** Репутация у фракции: слава и бесславие. */
export interface ReputationState { id: number; fame: number; infamy: number }
/** Испытание: текущий счётчик. */
export interface ChallengeState { id: number; progress: number; /** Второе число записи: значение пока не разгадано (0, 1, 2, 4). */ state: number }

export interface InventoryEntry { id: number; count: number; equipped: boolean; /** Текущая прочность (если есть). */ health?: number }

/** Крупная цифра на обзоре. */
export interface Highlight { label: string; value: string; sub?: string; accent?: 'primary' | 'secondary' }

export interface SaveDocument {
  /** id игры, которая открыла файл (= имя её пакета). */
  game: string;
  /** Формат файла для подписи: 'ESS v12, LZ4'. */
  format: string;
  fileName: string;
  fileSize: number;
  /** Короткая подпись: имя персонажа, уровень, локация. */
  title: string;
  summary: InfoRow[];
  screenshot: SaveImage | null;
  screenshotNote?: string;
  notes: string[];
  progress?: Progress;
  stats: StatGroup[];
  lists: ListBlock[];
  tables: EntityTable[];
  diagnostics: Diagnostic[];
  edit?: EditModel;
  roundTrip?(): Promise<RoundTripReport>;
  names?: NameSource;
  /** Крупные цифры для обзора. */
  highlights?: Highlight[];
  /** Где стоит игрок (если формат это хранит). */
  position?: SavePosition;
  /** FormID объектов с отметкой «посещено» (открытые маркеры карты и т. п.); интерфейс пересекает их с маркерами карты. */
  visited?: number[];
  /** Места, о которых игрок знает (видны на карте), но где ещё не был. */
  known?: number[];
  metrics?: SaveMetrics;
  /** Порядок загрузки плагинов из сейва (для каталога: FormID → плагин). */
  loadOrder?: string[];
  character?: CharacterData;
  inventory?: InventoryEntry[];
  quests?: QuestState[];
  reputations?: ReputationState[];
  challenges?: ChallengeState[];
  /** Данные модуля игры для собственных вкладок интерфейса (тип знает модуль). */
  extra?: Record<string, unknown>;
  /** Снимок для сравнения версий и истории (Semantic Layer). */
  snapshot(): Promise<SaveSnapshot>;
}
