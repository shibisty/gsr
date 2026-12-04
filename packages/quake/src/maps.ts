// Планы уровней Quake и Quake II: набор <игра>-maps.gsvpack (версия quake-maps-1), собирается tools/quake-pack/maps.py
// из BSP в .pak игры. Слои — как у VTMB, Doom 3 и HPL: «верхний пол не выше среза» (высоты 1…254, 0 — пусто,
// по строке разностями) и стены у среза. Координаты плана — мировые координаты Quake (Z вверх, scale 1).
// Объекты карты и вкладка «Карта» — общие с HPL (doc.extra.quakeMap той же формы, что HplMapExtra, с zUp).
import { decodePack } from '@gsrjs/codecs';

export interface QuakeMapLevel { z: number; floor: number; wall: number; area: number }
export interface QuakeMapInfo {
  /** Папка дополнения и файл BSP: id1/maps/e1m1.bsp. */
  file: string;
  /** message у worldspawn (название уровня). */
  title: string;
  cell: number;
  x0: number;
  y1: number;
  cols: number;
  rows: number;
  z0: number;
  z1: number;
  levels: QuakeMapLevel[];
}
export interface QuakeMaps { version: string; scale: number; maps: Record<string, QuakeMapInfo>; blobs: Uint8Array[] }

export const QUAKE_MAPS_VERSION = 'quake-maps-1';

export function decodeQuakeMaps(bytes: Uint8Array): QuakeMaps {
  const { json, blobs } = decodePack<Omit<QuakeMaps, 'blobs'>>(bytes);
  if (json.version !== QUAKE_MAPS_VERSION) throw new Error(`карты Quake: версия ${json.version}, нужна ${QUAKE_MAPS_VERSION}`);
  return { ...json, blobs };
}

/** Загрузчик набора с кэшем (один на игру). */
export interface QuakeMapsSource { get(): Promise<QuakeMaps | null>; use(m: QuakeMaps | null): void }
export function quakeMapsSource(url: URL): QuakeMapsSource {
  let loaded: Promise<QuakeMaps | null> | undefined;
  return {
    get: () => (loaded ??= (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        return decodeQuakeMaps(new Uint8Array(await res.arrayBuffer()));
      } catch { return null; }
    })()),
    use(m) { loaded = Promise.resolve(m); },
  };
}

/**
 * Набор, в котором под ключом map — нужный вариант одноимённой карты: start из id1, hipnotic, rogue, dopa
 * хранятся как «start», «start@hipnotic»…; выбирается тот, чьё название (message у worldspawn) совпало.
 */
export function quakeMapsFor(m: QuakeMaps | null, map: string, title: string): QuakeMaps | null {
  if (!m) return m;
  const key = map.toLowerCase(), t = title.trim().toLowerCase();
  const variants = Object.keys(m.maps).filter((k) => k === key || k.startsWith(`${key}@`));
  if (variants.length < 2) return m;
  const hit = variants.find((k) => m.maps[k]!.title.trim().toLowerCase() === t);
  if (!hit || hit === key) return m;
  return { ...m, maps: { ...m.maps, [key]: m.maps[hit]! } };
}

export type QuakeObjectKind = 'player' | 'enemy' | 'item' | 'supply' | 'note' | 'key' | 'door' | 'exit' | 'other';
/** Объект уровня на карте (та же форма, что HplMapObject). */
export interface QuakeMapObject {
  id: string;
  kind: QuakeObjectKind;
  /** Имя на уровне (targetname) или класс. */
  name: string;
  label: string;
  cls: string;
  /** Модель. */
  file: string;
  /** Мировые координаты Quake (Z вверх). */
  pos: [number, number, number];
  /** Направление взгляда в радианах по правилам вкладки карты (0 — север, по часовой). */
  yaw?: number;
  active: boolean;
  locked?: boolean;
  health?: number;
  /** Переход: имя карты. */
  target?: string;
  edits?: { key: string; label: string }[];
  /** Куда поставить игрока, чтобы перенести его к объекту. */
  stand?: [number, number, number];
}
/** doc.extra.quakeMap: что нужно вкладке «Карта». */
export interface QuakeMapExtra {
  game: string;
  map: string;
  /** Координаты с Z вверх (HPL — Y вверх). */
  zUp: true;
  plans(): Promise<QuakeMaps | null>;
  objects: QuakeMapObject[];
  others?: Record<string, QuakeMapObject[]>;
  visited: Record<string, string>;
  /** Поля правки положения игрока (x, y, z): перенос к объекту. */
  teleport?: [string, string, string];
}

/** Угол yaw Quake (градусы, против часовой от +X) → поворот значка на карте. */
export const quakeYaw = (deg: number): number => (deg * Math.PI) / 180 - Math.PI / 2;

type T = { ru: string; en: string };
/** Названия классов Quake и Quake II для карты (то, чего нет в списках предметов). */
export const QUAKE_NAMES: Record<string, T> = {
  // Quake
  monster_army: { ru: 'Солдат', en: 'Grunt' }, monster_dog: { ru: 'Ротвейлер', en: 'Rottweiler' }, monster_ogre: { ru: 'Огр', en: 'Ogre' },
  monster_ogre_marksman: { ru: 'Огр-стрелок', en: 'Ogre Marksman' }, monster_knight: { ru: 'Рыцарь', en: 'Knight' }, monster_hell_knight: { ru: 'Рыцарь смерти', en: 'Death Knight' },
  monster_wizard: { ru: 'Скрэг', en: 'Scrag' }, monster_demon1: { ru: 'Изверг', en: 'Fiend' }, monster_shambler: { ru: 'Шамблер', en: 'Shambler' },
  monster_zombie: { ru: 'Зомби', en: 'Zombie' }, monster_shalrath: { ru: 'Вор', en: 'Vore' }, monster_enforcer: { ru: 'Энфорсер', en: 'Enforcer' },
  monster_tarbaby: { ru: 'Прыгун', en: 'Spawn' }, monster_fish: { ru: 'Ротфиш', en: 'Rotfish' }, monster_boss: { ru: 'Хтон', en: 'Chthon' }, monster_oldone: { ru: 'Шуб-Ниггурат', en: 'Shub-Niggurath' },
  monster_gremlin: { ru: 'Гремлин', en: 'Gremlin' }, monster_scourge: { ru: 'Центроид', en: 'Centroid' }, monster_armagon: { ru: 'Армагон', en: 'Armagon' },
  monster_eel: { ru: 'Электроугорь', en: 'Electric Eel' }, monster_wrath: { ru: 'Гнев', en: 'Wrath' }, monster_super_wrath: { ru: 'Обитель гнева', en: 'Overlord' },
  monster_mummy: { ru: 'Мумия', en: 'Mummy' }, monster_lava_man: { ru: 'Хэфест', en: 'Hephaestus' }, monster_morph: { ru: 'Морф', en: 'Guardian' }, monster_dragon: { ru: 'Дракон', en: 'Dragon' },
  monster_sword: { ru: 'Призрачный меч', en: 'Phantom Swordsman' }, monster_spike: { ru: 'Шипастая мина', en: 'Spike Mine' },
  item_health: { ru: 'Аптечка', en: 'Health' }, item_armor1: { ru: 'Зелёная броня', en: 'Green Armor' }, item_armor2: { ru: 'Жёлтая броня', en: 'Yellow Armor' },
  item_armorInv: { ru: 'Красная броня', en: 'Red Armor' }, item_shells: { ru: 'Патроны для дробовика', en: 'Shells' }, item_spikes: { ru: 'Гвозди', en: 'Nails' },
  item_rockets: { ru: 'Ракеты', en: 'Rockets' }, item_cells: { ru: 'Батареи', en: 'Cells' }, item_key1: { ru: 'Серебряный ключ', en: 'Silver key' }, item_key2: { ru: 'Золотой ключ', en: 'Gold key' },
  item_sigil: { ru: 'Руна', en: 'Rune' }, item_artifact_invulnerability: { ru: 'Пентаграмма защиты', en: 'Pentagram of Protection' },
  item_artifact_envirosuit: { ru: 'Биокостюм', en: 'Biosuit' }, item_artifact_invisibility: { ru: 'Кольцо теней', en: 'Ring of Shadows' }, item_artifact_super_damage: { ru: 'Четырёхкратный урон', en: 'Quad Damage' },
  weapon_supershotgun: { ru: 'Двустволка', en: 'Double-Barrelled Shotgun' }, weapon_nailgun: { ru: 'Гвоздемёт', en: 'Nailgun' }, weapon_supernailgun: { ru: 'Супергвоздемёт', en: 'Super Nailgun' },
  weapon_grenadelauncher: { ru: 'Гранатомёт', en: 'Grenade Launcher' }, weapon_rocketlauncher: { ru: 'Ракетомёт', en: 'Rocket Launcher' }, weapon_lightning: { ru: 'Громобой', en: 'Thunderbolt' },
  weapon_laser_gun: { ru: 'Лазерная пушка', en: 'Laser Cannon' }, weapon_mjolnir: { ru: 'Мьёльнир', en: 'Mjolnir' }, weapon_proximity_gun: { ru: 'Мины', en: 'Proximity Gun' },
  item_artifact_empathy_shields: { ru: 'Щиты эмпатии', en: 'Empathy Shields' }, item_artifact_wetsuit: { ru: 'Гидрокостюм', en: 'Wetsuit' }, item_hornofconjuring: { ru: 'Рог призыва', en: 'Horn of Conjuring' },
  item_lava_spikes: { ru: 'Лавовые гвозди', en: 'Lava Nails' }, item_multi_rockets: { ru: 'Мультиракеты', en: 'Multi Rockets' }, item_plasma: { ru: 'Плазма', en: 'Plasma' },
  item_powerup_shield: { ru: 'Силовой щит', en: 'Power Shield' }, item_powerup_belt: { ru: 'Пояс антиграва', en: 'Anti-Grav Belt' },
  door: { ru: 'Дверь', en: 'Door' }, func_door: { ru: 'Дверь', en: 'Door' }, func_door_secret: { ru: 'Потайная дверь', en: 'Secret door' }, func_door_rotating: { ru: 'Дверь', en: 'Door' },
  trigger_changelevel: { ru: 'Переход', en: 'Exit' }, target_changelevel: { ru: 'Переход', en: 'Exit' }, trigger_teleport: { ru: 'Телепорт', en: 'Teleporter' },
  info_teleport_destination: { ru: 'Выход телепорта', en: 'Teleport destination' }, trigger_secret: { ru: 'Тайник', en: 'Secret' }, func_button: { ru: 'Кнопка', en: 'Button' },
  info_player_start: { ru: 'Старт игрока', en: 'Player start' },
  // Quake II
  monster_soldier_light: { ru: 'Лёгкий солдат', en: 'Light Guard' }, monster_soldier: { ru: 'Солдат', en: 'Guard' }, monster_soldier_ss: { ru: 'Солдат с бластером', en: 'Machinegun Guard' },
  monster_infantry: { ru: 'Пехотинец', en: 'Enforcer' }, monster_gunner: { ru: 'Ганнер', en: 'Gunner' }, monster_berserk: { ru: 'Берсерк', en: 'Berserker' }, monster_gladiator: { ru: 'Гладиатор', en: 'Gladiator' },
  monster_parasite: { ru: 'Паразит', en: 'Parasite' }, monster_flyer: { ru: 'Флаер', en: 'Flyer' }, monster_hover: { ru: 'Икар', en: 'Icarus' }, monster_tank: { ru: 'Танк', en: 'Tank' },
  monster_tank_commander: { ru: 'Танк-командир', en: 'Tank Commander' }, monster_medic: { ru: 'Медик', en: 'Medic' }, monster_mutant: { ru: 'Мутант', en: 'Mutant' }, monster_chick: { ru: 'Железная дева', en: 'Iron Maiden' },
  monster_brain: { ru: 'Мозг', en: 'Brains' }, monster_floater: { ru: 'Технолог', en: 'Technician' }, monster_flipper: { ru: 'Барракуда', en: 'Barracuda Shark' }, monster_supertank: { ru: 'Супертанк', en: 'Super Tank' },
  monster_boss2: { ru: 'Хорнет', en: 'Hornet' }, monster_jorg: { ru: 'Йорг', en: 'Jorg' }, monster_makron: { ru: 'Макрон', en: 'Makron' }, monster_boss3_stand: { ru: 'Макрон', en: 'Makron' },
  monster_gekk: { ru: 'Гекк', en: 'Gekk' }, monster_chick_heat: { ru: 'Железная дева', en: 'Iron Maiden' }, monster_gladb: { ru: 'Гладиатор-фазер', en: 'Phalanx Gladiator' },
  monster_fixbot: { ru: 'Ремботик', en: 'Fixbot' }, monster_boss5: { ru: 'Супертанк', en: 'Super Tank' }, monster_soldier_hypergun: { ru: 'Солдат с гиперблестером', en: 'Hyperblaster Guard' },
  monster_soldier_lasergun: { ru: 'Солдат с лазером', en: 'Laser Guard' }, monster_soldier_ripper: { ru: 'Солдат с рипером', en: 'Ripper Guard' },
  monster_stalker: { ru: 'Сталкер', en: 'Stalker' }, monster_turret: { ru: 'Турель', en: 'Turret' }, monster_daedalus: { ru: 'Дедал', en: 'Daedalus' }, monster_carrier: { ru: 'Носитель', en: 'Carrier' },
  monster_widow: { ru: 'Вдова', en: 'Black Widow' }, monster_widow2: { ru: 'Вдова', en: 'Black Widow' }, monster_kamikaze: { ru: 'Камикадзе', en: 'Kamikaze' },
  misc_actor: { ru: 'Актёр', en: 'Actor' }, misc_insane: { ru: 'Пленник', en: 'Prisoner' }, func_explosive: { ru: 'Разрушаемое', en: 'Explosive' },
};
