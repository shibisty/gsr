// Карта и объекты уровня Doom для вкладки «Карта» и правки — общее для сейвов Doom 1.9 (.dsg, DOS) и Doom Legacy 1.3x.
// Карта узнаётся по встроенному набору WAD (maps.ts): для 1.9 — по размеру мира в сейве, для Legacy — по тому,
// что все ссылки сейва (вещи карты, линии, секторы) в карте есть и вещи подходят по сложности.
// Правки сделаны так, чтобы дальше всё сделала игра:
//  • убрать объект — запись объекта выбрасывается (убранный живой монстр в 1.9 засчитывается в убитые);
//  • подобрать — предмет ставится в точку игрока: игра подберёт его, как только игрок сдвинется (P_TryMove → touch);
//  • отпереть дверь — у линии меняется special на такую же дверь без ключа (26 → 1, 32 → 31, 99 → 114, 133 → 112…);
//  • перенести игрока — к предмету или к месту телепорта (в 1.9 с высотой пола предмета, в Legacy высоту считает игра).
import { getLocale, tr } from '@gsrjs/core';
import { DOOMEDNUM, MF, MOBJ_INFO } from './info';
import { doomMapData, doomMapKeys, DOOM_KITS, type DoomMapData, type DoomMapsPack } from './maps';
import { MOBJ_TYPES } from './tables';

export type DoomObjKind = 'player' | 'enemy' | 'item' | 'supply' | 'key' | 'door' | 'exit' | 'other';
export interface DoomMapObject {
  id: string;
  kind: DoomObjKind;
  label: string;
  /** mobjtype_t (−1 у линий). */
  type: number;
  x: number;
  y: number;
  /** Угол в градусах (0 — восток, против часовой). */
  angle?: number;
  health?: number;
  /** Живой монстр / не взятый предмет / запертая дверь. */
  active: boolean;
  locked?: boolean;
  /** Цвет ключа: blue, yellow, red. */
  key?: 'blue' | 'yellow' | 'red';
  edits?: { key: string; label: string }[];
  /** Куда поставить игрока (x, y). */
  stand?: [number, number];
}
/** doc.extra.doomMap: что нужно вкладке «Карта». */
export interface DoomMapExtra {
  game: string;
  /** Карта из встроенного набора (null — карта не узнана). */
  map: DoomMapData | null;
  title: string;
  /** Набор карты: «Doom II», «TNT: Evilution»… */
  kit: string;
  /** Линии, которые игрок видел (ML_MAPPED), — номера линий. */
  seen: Set<number>;
  objects: DoomMapObject[];
  /** Поля правки положения игрока (x, y). */
  teleport?: [string, string];
  /** Почему карты нет. */
  note?: string;
}

type T = { ru: string; en: string };
const loc = (t: T) => (getLocale() === 'en' ? t.en : t.ru);
export const ML_MAPPED = 0x100, ML_SECRET = 0x20;
/** Двери с ключом: special → [цвет, special той же двери без ключа]. */
export const KEY_DOORS: Record<number, ['blue' | 'yellow' | 'red', number]> = {
  26: ['blue', 1], 27: ['yellow', 1], 28: ['red', 1], 32: ['blue', 31], 33: ['red', 31], 34: ['yellow', 31],
  99: ['blue', 114], 134: ['red', 114], 136: ['yellow', 114], 133: ['blue', 112], 135: ['red', 112], 137: ['yellow', 112],
};
export const EXITS: ReadonlySet<number> = new Set([11, 51, 52, 124]);
export const DOORS: ReadonlySet<number> = new Set([1, 2, 3, 4, 16, 29, 31, 42, 46, 50, 61, 63, 75, 76, 86, 90, 103, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, ...Object.keys(KEY_DOORS).map(Number)]);

const NAMES: Record<string, T> = {
  PLAYER: { ru: 'Игрок', en: 'Player' }, POSSESSED: { ru: 'Зомби', en: 'Zombieman' }, SHOTGUY: { ru: 'Сержант', en: 'Shotgun guy' }, VILE: { ru: 'Арчвайл', en: 'Arch-vile' },
  UNDEAD: { ru: 'Ревенант', en: 'Revenant' }, FATSO: { ru: 'Манкубус', en: 'Mancubus' }, CHAINGUY: { ru: 'Пулемётчик', en: 'Heavy weapon dude' },
  TROOP: { ru: 'Имп', en: 'Imp' }, SERGEANT: { ru: 'Демон', en: 'Demon' }, SHADOWS: { ru: 'Призрак', en: 'Spectre' }, HEAD: { ru: 'Какодемон', en: 'Cacodemon' },
  BRUISER: { ru: 'Барон ада', en: 'Baron of Hell' }, KNIGHT: { ru: 'Рыцарь ада', en: 'Hell knight' }, SKULL: { ru: 'Потерянная душа', en: 'Lost soul' },
  SPIDER: { ru: 'Паук-предводитель', en: 'Spider Mastermind' }, BABY: { ru: 'Арахнотрон', en: 'Arachnotron' }, CYBORG: { ru: 'Кибердемон', en: 'Cyberdemon' },
  PAIN: { ru: 'Элементаль боли', en: 'Pain elemental' }, WOLFSS: { ru: 'Эсэсовец', en: 'Wolfenstein SS' }, KEEN: { ru: 'Командир Кин', en: 'Commander Keen' },
  BOSSBRAIN: { ru: 'Икона греха', en: 'Icon of Sin' }, BARREL: { ru: 'Бочка', en: 'Barrel' }, TELEPORTMAN: { ru: 'Выход телепорта', en: 'Teleport destination' },
  MISC0: { ru: 'Зелёная броня', en: 'Green armor' }, MISC1: { ru: 'Синяя броня', en: 'Blue armor' }, MISC2: { ru: 'Бонус здоровья', en: 'Health bonus' },
  MISC3: { ru: 'Бонус брони', en: 'Armor bonus' }, MISC4: { ru: 'Синяя карта', en: 'Blue keycard' }, MISC5: { ru: 'Красная карта', en: 'Red keycard' },
  MISC6: { ru: 'Жёлтая карта', en: 'Yellow keycard' }, MISC7: { ru: 'Жёлтый череп', en: 'Yellow skull key' }, MISC8: { ru: 'Красный череп', en: 'Red skull key' },
  MISC9: { ru: 'Синий череп', en: 'Blue skull key' }, MISC10: { ru: 'Аптечка', en: 'Stimpack' }, MISC11: { ru: 'Большая аптечка', en: 'Medikit' },
  MISC12: { ru: 'Сфера души', en: 'Soulsphere' }, INV: { ru: 'Неуязвимость', en: 'Invulnerability' }, MISC13: { ru: 'Берсерк', en: 'Berserk' },
  INS: { ru: 'Невидимость', en: 'Partial invisibility' }, MISC14: { ru: 'Защитный костюм', en: 'Radiation suit' }, MISC15: { ru: 'Карта уровня', en: 'Computer area map' },
  MISC16: { ru: 'Прибор ночного видения', en: 'Light amplification visor' }, MEGA: { ru: 'Мегасфера', en: 'Megasphere' }, CLIP: { ru: 'Обойма', en: 'Clip' },
  MISC17: { ru: 'Коробка патронов', en: 'Box of bullets' }, MISC18: { ru: 'Ракета', en: 'Rocket' }, MISC19: { ru: 'Ящик ракет', en: 'Box of rockets' },
  MISC20: { ru: 'Батарея', en: 'Energy cell' }, MISC21: { ru: 'Блок батарей', en: 'Energy cell pack' }, MISC22: { ru: 'Патроны для дробовика', en: 'Shotgun shells' },
  MISC23: { ru: 'Коробка патронов для дробовика', en: 'Box of shells' }, MISC24: { ru: 'Рюкзак', en: 'Backpack' }, MISC25: { ru: 'BFG 9000', en: 'BFG 9000' },
  CHAINGUN: { ru: 'Пулемёт', en: 'Chaingun' }, MISC26: { ru: 'Бензопила', en: 'Chainsaw' }, MISC27: { ru: 'Ракетница', en: 'Rocket launcher' },
  MISC28: { ru: 'Плазмаган', en: 'Plasma rifle' }, SHOTGUN: { ru: 'Дробовик', en: 'Shotgun' }, SUPERSHOTGUN: { ru: 'Двустволка', en: 'Super shotgun' },
};
const KEYS: Record<string, 'blue' | 'yellow' | 'red'> = { MISC4: 'blue', MISC5: 'red', MISC6: 'yellow', MISC7: 'yellow', MISC8: 'red', MISC9: 'blue' };
const SUPPLY = new Set(['MISC0', 'MISC1', 'MISC2', 'MISC3', 'MISC10', 'MISC11', 'CLIP', 'MISC17', 'MISC18', 'MISC19', 'MISC20', 'MISC21', 'MISC22', 'MISC23', 'MISC24']);
const ITEM = new Set(['MISC12', 'INV', 'MISC13', 'INS', 'MISC14', 'MISC15', 'MISC16', 'MEGA', 'MISC25', 'CHAINGUN', 'MISC26', 'MISC27', 'MISC28', 'SHOTGUN', 'SUPERSHOTGUN']);

export const doomTypeName = (t: number): string => { const n = MOBJ_TYPES[t] ?? String(t); return NAMES[n] ? loc(NAMES[n]!) : n; };
/** Вид объекта по mobjtype_t и флагам. */
export function doomKind(t: number, flags?: number): DoomObjKind | null {
  const n = MOBJ_TYPES[t] ?? '';
  if (t === 0) return 'player';
  if (KEYS[n]) return 'key';
  if (SUPPLY.has(n)) return 'supply';
  if (ITEM.has(n)) return 'item';
  const f = flags ?? MOBJ_INFO[t]?.[2] ?? 0;
  if ((MOBJ_INFO[t]?.[2] ?? 0) & MF.COUNTKILL || n === 'SKULL') return 'enemy';
  if (n === 'TELEPORTMAN' || n === 'BARREL') return 'other';
  void f;
  return null;
}

/** Набор по игре и имени карты: ключи-кандидаты (doom2 раньше Final Doom). */
const KIT_ORDER = ['doom', 'doom2', 'tnt', 'plutonia', 'nerve', 'master'];
export function doomMapName(game: string, episode: number, map: number): string {
  return game === 'doom' ? `E${episode}M${map}` : `MAP${String(map).padStart(2, '0')}`;
}
export function doomMapCandidates(p: DoomMapsPack, name: string): string[] {
  return doomMapKeys(p, name).sort((a, b) => KIT_ORDER.indexOf(a.split('/')[0]!) - KIT_ORDER.indexOf(b.split('/')[0]!));
}
/** Doom 1.9: карта, у которой размер мира совпал с сейвом. */
export function doomMapByWorld(p: DoomMapsPack | null, name: string, world: number): DoomMapData | null {
  if (!p) return null;
  const k = doomMapCandidates(p, name).find((x) => p.maps[x]!.world === world);
  return k ? doomMapData(p, k) : null;
}

/** Флаг появления вещи на этой сложности в одиночной игре. */
export const skillBit = (skill: number): number => (skill <= 1 ? 1 : skill === 2 ? 2 : 4);
export const thingSpawns = (opts: number, skill: number): boolean => (opts & skillBit(skill)) !== 0 && (opts & 16) === 0;

/** Точки линий для дверей и выходов: середина линии. */
export function lineMid(m: DoomMapData, i: number): [number, number] {
  const v1 = m.lines[i * 7]!, v2 = m.lines[i * 7 + 1]!;
  return [(m.vertices[v1 * 2]! + m.vertices[v2 * 2]!) / 2, (m.vertices[v1 * 2 + 1]! + m.vertices[v2 * 2 + 1]!) / 2];
}

const KEYNAME: Record<string, T> = { blue: { ru: 'синий ключ', en: 'blue key' }, yellow: { ru: 'жёлтый ключ', en: 'yellow key' }, red: { ru: 'красный ключ', en: 'red key' } };
/** Двери с ключом и выходы карты (special — из сейва, если линия изменена). */
export function doomLineObjects(m: DoomMapData, special: (i: number) => number): DoomMapObject[] {
  const out: DoomMapObject[] = [];
  const nl = m.lines.length / 7;
  for (let i = 0; i < nl; i++) {
    const orig = m.lines[i * 7 + 3]!, sp = special(i);
    const kd = KEY_DOORS[orig] ?? KEY_DOORS[sp];
    if (kd) {
      const [x, y] = lineMid(m, i), locked = !!KEY_DOORS[sp];
      out.push({ id: `l${i}`, kind: 'door', type: -1, label: `${tr('dm.map.door')} (${loc(KEYNAME[kd[0]]!)})`, x, y, active: locked, locked, key: kd[0], edits: locked ? [{ key: `unlock:${i}`, label: tr('dm.map.unlock') }] : undefined });
    } else if (EXITS.has(sp)) {
      const [x, y] = lineMid(m, i);
      out.push({ id: `l${i}`, kind: 'exit', type: -1, label: tr(sp === 51 || sp === 124 ? 'dm.map.secretExit' : 'dm.map.exit'), x, y, active: true });
    }
  }
  return out;
}

export function kitTitle(m: DoomMapData | null): string { return m ? DOOM_KITS[m.kit] ?? m.kit : ''; }
export { DOOMEDNUM };
