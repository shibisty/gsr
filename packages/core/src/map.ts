/**
 * World map, markers and location plan types.
 *
 * @module
 */
// Карта мира, построенная из файлов игры: рельеф, маркеры по группам, выходы из интерьеров. Структура простая
// (массивы, Map, Float32Array) — её можно положить в IndexedDB как есть.

export interface MapMarker { id: number; name: string; group: string; x: number; y: number; /** Маркер из другого мира (Стрип, Фрисайд): его название; стоит у входа в него. */ area?: string }
/** titleKey — ключ текста для tr() (карта кэшируется, а язык интерфейса может смениться). */
export interface MapGroup { id: string; titleKey: string; /** Форма значка: circle, triangle, square, diamond, ring, cross. */ shape: string }

export interface WorldMap {
  game: string;
  /** FormID мира: положение игрока в другом мире (DLC) на эту карту не ставится. */
  world: number;
  title: string;
  /** Область карты в ячейках по 4096 единиц. */
  cells: { x0: number; x1: number; y0: number; y1: number };
  relief: { cols: number; rows: number; perCell: number; heights: Float32Array; min: number; max: number };
  markers: MapMarker[];
  groups: MapGroup[];
  /** Интерьерная ячейка или другой мир (Стрип, Фрисайд) → точка выхода на эту карту. */
  exits: Map<number, { x: number; y: number }>;
  /** Точки объектов, на которые указывают цели заданий: ключ «плагин:локальный id» → координаты на этой карте. */
  points?: Map<string, { x: number; y: number }>;
  /** Источник: имя файла и его размер (для кэша). */
  source: { file: string; size: number; lastModified: number };
  /** Следы построек на этой карте (крупные объекты). */
  plan?: MapPlan;
  /** Общая таблица баз следов: на базу 5 чисел — вид (0 постройка, 1 дверь, 2 мебель, 3 контейнер, 4 активатор), minX, minY, maxX, maxY. */
  planBases?: Int16Array;
  /** Планы мест: интерьеры и другие миры (города, DLC). */
  locations?: MapLocation[];
  /** Это карта места (план или мир DLC), а не основная. */
  location?: MapLocation;
}

/** Следы объектов: на объект 6 чисел — x, y, z, поворот (рад), масштаб, индекс базы в planBases. */
export interface MapPlan {
  items: Float32Array;
  /** Двери-переходы: куда ведут (ключ места или null — на основную карту) и точка выхода там. */
  doors: { x: number; y: number; z: number; to: string | null; tx: number; ty: number }[];
}

/** Место: интерьер (план) или мир (город, DLC) со своим рельефом и маркерами. Ключ — «плагин:локальный id». */
export interface MapLocation {
  key: string;
  kind: 'interior' | 'world';
  title: string;
  edid: string;
  /** Область в игровых единицах: x0, y0, x1, y1. */
  bounds: [number, number, number, number];
  /** Диапазон высот объектов (этажи). */
  z: [number, number];
  plan: MapPlan;
  /** Точка входа на основной карте. */
  exit?: { x: number; y: number };
  /** Мир: рельеф и маркеры (у интерьера нет). */
  relief?: WorldMap['relief'];
  cells?: WorldMap['cells'];
  markers?: MapMarker[];
  /** Мир-родитель (Стрип → Мохаве) — ключ. */
  parent?: string;
}

/** Углы следа объекта (4 точки x, y) по базе и ссылке. Поворот — по часовой стрелке при взгляде сверху. */
export function footprint(bases: Int16Array, items: Float32Array, i: number): number[] {
  const x = items[i * 6]!, y = items[i * 6 + 1]!, rz = items[i * 6 + 3]!, sc = items[i * 6 + 4]!, b = items[i * 6 + 5]! * 5;
  const c = Math.cos(rz), s = Math.sin(rz), out: number[] = [];
  for (const [lx, ly] of [[bases[b + 1]!, bases[b + 2]!], [bases[b + 3]!, bases[b + 2]!], [bases[b + 3]!, bases[b + 4]!], [bases[b + 1]!, bases[b + 4]!]] as const) {
    const X = lx * sc, Y = ly * sc;
    out.push(x + X * c + Y * s, y - X * s + Y * c);
  }
  return out;
}

/** Мировые координаты → доля [0..1] от ширины и высоты карты. */
export function mapFraction(m: Pick<WorldMap, 'cells'>, x: number, y: number): [number, number] {
  const { x0, x1, y0, y1 } = m.cells;
  return [(x / 4096 - x0) / (x1 - x0 + 1), (y1 + 1 - y / 4096) / (y1 - y0 + 1)];
}
