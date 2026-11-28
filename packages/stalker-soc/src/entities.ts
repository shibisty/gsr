// Состояние ALife-объектов (STATE_Read серверных классов X-Ray) по версии объекта: 118 — оригинальная
// «Тень Чернобыля», 128 — OpenXRay. Порт из xrServerEntities (OpenXRay, xr_3da/xrGame) с условиями по версиям;
// после части движка идут данные скриптовых классов SoC (se_stalker, se_monster, se_zones, …).
// Класс объекта — по полю `class` секции конфига (CLSID), см. CLSID_SERVER.

/** CLSID из конфига → серверный класс (+ скриптовая добавка SoC после «+»). */
export const CLSID_SERVER: Record<string, string> = {
  // сгенерировано из OpenXRay object_factory_register.cpp + clsid_game.h и class_registrator.script SoC
  "AF_BAST": 'CSE_ALifeItemArtefact', "AF_BDROP": 'CSE_ALifeItemArtefact', "AF_BGRAV": 'CSE_ALifeItemArtefact', "AF_CTA": 'CSE_ALifeItemArtefact',
  "AF_DUMMY": 'CSE_ALifeItemArtefact', "AF_EBALL": 'CSE_ALifeItemArtefact', "AF_FBALL": 'CSE_ALifeItemArtefact', "AF_GALAN": 'CSE_ALifeItemArtefact',
  "AF_GRAVI": 'CSE_ALifeItemArtefact', "AF_MBALL": 'CSE_ALifeItemArtefact', "AF_NEEDL": 'CSE_ALifeItemArtefact', "AF_RHAIR": 'CSE_ALifeItemArtefact',
  "AF_THORN": 'CSE_ALifeItemArtefact', "AF_ZUDA": 'CSE_ALifeItemArtefact', "AI_BLOOD": 'CSE_ALifeMonsterBase', "AI_BOAR": 'CSE_ALifeMonsterBase',
  "AI_BURER": 'CSE_ALifeMonsterBase', "AI_CAT": 'CSE_ALifeMonsterBase', "AI_CONTR": 'CSE_ALifeMonsterBase', "AI_CROW": 'CSE_ALifeCreatureCrow',
  "AI_DOG_B": 'CSE_ALifeMonsterBase', "AI_DOG_F": 'CSE_ALifePsyDogPhantom', "AI_DOG_P": 'CSE_ALifeMonsterBase', "AI_DOG_R": 'CSE_ALifeMonsterBase',
  "AI_FLESH": 'CSE_ALifeMonsterBase', "AI_FRACT": 'CSE_ALifeMonsterBase', "AI_GIANT": 'CSE_ALifeMonsterBase', "AI_GRAPH": 'CSE_ALifeGraphPoint',
  "AI_HIMER": 'CSE_ALifeMonsterBase', "AI_PHANT": 'CSE_ALifeCreaturePhantom', "AI_POLTR": 'CSE_ALifeMonsterBase', "AI_RAT": 'CSE_ALifeMonsterRat',
  "AI_SNORK": 'CSE_ALifeMonsterBase', "AI_STL": 'CSE_ALifeHumanStalker', "AI_STL_S": 'CSE_ALifeHumanStalker+stalker', "AI_TRADE": 'CSE_ALifeTrader',
  "AI_TRD_S": 'CSE_ALifeTrader', "AI_TUSH": 'CSE_ALifeMonsterBase', "AI_ZOM": 'CSE_ALifeMonsterBase', "AMMO": 'CSE_ALifeItemAmmo',
  "ARTEFACT": 'CSE_ALifeItemArtefact', "A_M209": 'CSE_ALifeItemAmmo', "A_OG7B": 'CSE_ALifeItemAmmo', "A_VOG25": 'CSE_ALifeItemAmmo',
  "C_HLCPTR": 'CSE_ALifeHelicopter', "C_HLCP_S": 'CSE_ALifeHelicopter', "C_NIVA": 'CSE_ALifeCar', "D_ADVANC": 'CSE_ALifeItemDetector',
  "D_ELITE": 'CSE_ALifeItemDetector', "D_FLARE": 'CSE_ALifeItem', "D_PDA": 'CSE_ALifeItemPDA', "D_SCIENT": 'CSE_ALifeItemDetector',
  "D_SIMDET": 'CSE_ALifeItemDetector', "D_TORCH": 'CSE_ALifeItemTorch', "EQU_EXO": 'CSE_ALifeItemCustomOutfit',
  "EQU_MLTR": 'CSE_ALifeItemCustomOutfit', "EQU_SCIE": 'CSE_ALifeItemCustomOutfit', "EQU_STLK": 'CSE_ALifeItemCustomOutfit',
  "EQ_BAKPK": 'CSE_ALifeItem', "EQ_HLMET": 'CSE_ALifeItem', "E_STLK": 'CSE_ALifeItemCustomOutfit', "G_F1": 'CSE_ALifeItemGrenade',
  "G_FAKE": 'CSE_Temporary', "G_RGD5": 'CSE_ALifeItemGrenade', "G_RPG7": 'CSE_Temporary', "II_ANTIR": 'CSE_ALifeItem', "II_ATTCH": 'CSE_ALifeItem',
  "II_BANDG": 'CSE_ALifeItem', "II_BOLT": 'CSE_ALifeItemBolt', "II_BOTTL": 'CSE_ALifeItem', "II_DOC": 'CSE_ALifeItemDocument',
  "II_EXPLO": 'CSE_ALifeItemExplosive', "II_FOOD": 'CSE_ALifeItem', "II_MEDKI": 'CSE_ALifeItem', "LVLCHNGR": 'CSE_ALifeLevelChanger',
  "LVL_CHNG": 'CSE_ALifeLevelChanger', "MP_PLBAG": 'CSE_ALifeItem', "ON_OFF_G": 'CSE_ALifeOnlineOfflineGroup', "O_ACTOR": 'CSE_ALifeCreatureActor',
  "O_BRKBL": 'CSE_ALifeObjectBreakable', "O_CLMBL": 'CSE_ALifeObjectClimable', "O_HLAMP": 'CSE_ALifeObjectHangingLamp',
  "O_HLDR_E": 'CSE_ALifeDynamicObjectVisual', "O_INVBOX": 'CSE_ALifeInventoryBox', "O_PHYSIC": 'CSE_ALifeObjectPhysic',
  "O_PHYS_S": 'CSE_ALifeObjectPhysic', "O_SEARCH": 'CSE_ALifeObjectProjector', "O_SWITCH": 'CSE_AbstractVisual+switcher', "O_TRIGER": 'CSE_Trigger',
  "P_DSTRBL": 'CSE_ALifeObjectPhysic', "P_SKELET": 'CSE_ALifePHSkeletonObject', "RE_SPAWN": 'CSE_ALifeSmartZone+respawn',
  "SCRIPTZN": 'CSE_ALifeSpaceRestrictor', "SCRPTART": 'CSE_ALifeItemArtefact', "SCRPTCAR": 'CSE_ALifeCar', "SCRPTOBJ": 'CSE_ALifeDynamicObjectVisual',
  "SMRTTRRN": 'CSE_ALifeSmartZone+smart', "SMRTZONE": 'CSE_ALifeSmartZone', "SM_BLOOD": 'CSE_ALifeMonsterBase+monster',
  "SM_BOARW": 'CSE_ALifeMonsterBase+monster', "SM_BURER": 'CSE_ALifeMonsterBase+monster', "SM_CAT_S": 'CSE_ALifeMonsterBase+monster',
  "SM_CHIMS": 'CSE_ALifeMonsterBase+monster', "SM_CONTR": 'CSE_ALifeMonsterBase+monster', "SM_DOG_F": 'CSE_ALifeMonsterBase+monster',
  "SM_DOG_P": 'CSE_ALifeMonsterBase+monster', "SM_DOG_S": 'CSE_ALifeMonsterBase+monster', "SM_FLESH": 'CSE_ALifeMonsterBase+monster',
  "SM_GIANT": 'CSE_ALifeMonsterBase+monster', "SM_IZLOM": 'CSE_ALifeMonsterBase+monster', "SM_POLTR": 'CSE_ALifeMonsterBase+monster',
  "SM_P_DOG": 'CSE_ALifeMonsterBase+monster', "SM_SNORK": 'CSE_ALifeMonsterBase+monster', "SM_TUSHK": 'CSE_ALifeMonsterBase+monster',
  "SM_ZOMBI": 'CSE_ALifeMonsterBase+monster', "SPACE_RS": 'CSE_ALifeSpaceRestrictor', "SPC_RS_S": 'CSE_ALifeSpaceRestrictor', "SPECT": 'CSE_Spectator',
  "TORCH_S": 'CSE_ALifeItemTorch', "WP_AK74": 'CSE_ALifeItemWeaponMagazinedWGL', "WP_BINOC": 'CSE_ALifeItemWeaponMagazined',
  "WP_BM16": 'CSE_ALifeItemWeaponShotGun', "WP_GROZA": 'CSE_ALifeItemWeaponMagazinedWGL', "WP_HPSA": 'CSE_ALifeItemWeaponMagazined',
  "WP_KNIFE": 'CSE_ALifeItemWeapon', "WP_LR300": 'CSE_ALifeItemWeaponMagazined', "WP_MAGAZ": 'CSE_ALifeItemWeaponMagazined',
  "WP_PM": 'CSE_ALifeItemWeaponMagazined', "WP_RG6": 'CSE_ALifeItemWeaponShotGun', "WP_RPG7": 'CSE_ALifeItemWeaponMagazined',
  "WP_SCOPE": 'CSE_ALifeItem', "WP_SHOTG": 'CSE_ALifeItemWeaponShotGun', "WP_SVD": 'CSE_ALifeItemWeaponMagazined',
  "WP_SVU": 'CSE_ALifeItemWeaponMagazined', "WP_USP45": 'CSE_ALifeItemWeaponMagazined', "WP_VAL": 'CSE_ALifeItemWeaponMagazined',
  "WP_VINT": 'CSE_ALifeItemWeaponMagazined', "WP_WALTH": 'CSE_ALifeItemWeaponMagazined', "W_AK74": 'CSE_ALifeItemWeaponMagazinedWGL',
  "W_BINOC": 'CSE_ALifeItemWeaponMagazined', "W_BM16": 'CSE_ALifeItemWeaponShotGun', "W_FN2000": 'CSE_ALifeItemWeaponMagazinedWGL',
  "W_FORT": 'CSE_ALifeItemWeaponMagazined', "W_GLAUNC": 'CSE_ALifeItem', "W_GROZA": 'CSE_ALifeItemWeaponMagazinedWGL',
  "W_HPSA": 'CSE_ALifeItemWeaponMagazined', "W_KNIFE": 'CSE_ALifeItemWeapon', "W_LR300": 'CSE_ALifeItemWeaponMagazined',
  "W_PM": 'CSE_ALifeItemWeaponMagazined', "W_RG6": 'CSE_ALifeItemWeaponShotGun', "W_RPG7": 'CSE_ALifeItemWeaponMagazined', "W_SCOPE": 'CSE_ALifeItem',
  "W_SHOTGN": 'CSE_ALifeItemWeaponShotGun', "W_SILENC": 'CSE_ALifeItem', "W_STMGUN": 'CSE_ALifeStationaryMgun',
  "W_SVD": 'CSE_ALifeItemWeaponMagazined', "W_SVU": 'CSE_ALifeItemWeaponMagazined', "W_USP45": 'CSE_ALifeItemWeaponMagazined',
  "W_VAL": 'CSE_ALifeItemWeaponMagazined', "W_VINT": 'CSE_ALifeItemWeaponMagazined', "W_WALTHR": 'CSE_ALifeItemWeaponMagazined',
  "W_WMAGAZ": 'CSE_ALifeItemWeaponMagazined', "W_WMAGGL": 'CSE_ALifeItemWeaponMagazinedWGL', "ZS_BFUZZ": 'CSE_ALifeZoneVisual+zone',
  "ZS_GALAN": 'CSE_ALifeAnomalousZone+zone', "ZS_MBALD": 'CSE_ALifeAnomalousZone+zone', "ZS_MINCE": 'CSE_ALifeAnomalousZone+zone',
  "Z_ACIDF": 'CSE_ALifeAnomalousZone', "Z_AMEBA": 'CSE_ALifeZoneVisual', "Z_BFUZZ": 'CSE_ALifeZoneVisual', "Z_CFIRE": 'CSE_ALifeAnomalousZone',
  "Z_DEAD": 'CSE_ALifeAnomalousZone', "Z_GALANT": 'CSE_ALifeAnomalousZone', "Z_MBALD": 'CSE_ALifeAnomalousZone', "Z_MINCER": 'CSE_ALifeAnomalousZone',
  "Z_NOGRAV": 'CSE_ALifeAnomalousZone', "Z_RADIO": 'CSE_ALifeAnomalousZone', "Z_RUSTYH": 'CSE_ALifeZoneVisual', "Z_TEAMBS": 'CSE_ALifeTeamBaseZone',
  "Z_TORRID": 'CSE_ALifeTorridZone', "Z_ZONE": 'CSE_ALifeCustomZone',
};

export interface EntityState {
  kind: string;
  graphId?: number; distance?: number; node?: number; objFlags?: number; custom?: string; storyId?: number; spawnStoryId?: number;
  visual?: string;
  /** Смещения в state: строка custom data [начало, конец с нулём), story_id, строка visual. */
  customAt?: [number, number]; storyAt?: number; spawnStoryAt?: number; visualAt?: [number, number];
  /** Предметы. */
  condition?: number; conditionAt?: number; upgrades?: string[];
  ammoCurrent?: number; ammoElapsed?: number; ammoElapsedAt?: number; wpnState?: number; addons?: number; addonsAt?: number; ammoType?: number;
  boxElapsed?: number; boxElapsedAt?: number;
  /** Существа. */
  team?: number; squad?: number; group?: number; health?: number; healthAt?: number; killerId?: number; deathTime?: bigint;
  money?: number; moneyAt?: number; specificCharacter?: string; characterProfile?: string; community?: number; rank?: number; rankAt?: number;
  reputation?: number; reputationAt?: number; characterName?: string; smartTerrain?: number;
  /** Скриптовая часть SoC. */
  jobOnline?: number; wasInSmart?: boolean; deathDropped?: boolean;
  /** ЧН, ЗП: отряд, активная схема логики, переход (включён, подсказка). */
  squadId?: string; activeSection?: string; lcEnabled?: boolean; lcHint?: string;
  /** Скриптовые данные с маркером длины (не разбираются): размер, сошёлся ли маркер. */
  scriptBytes?: number; scriptMarker?: boolean;
  /** Документ / КПК. */
  infoPortion?: string;
  /** Зоны и переходы. */
  levelTo?: string; levelPointTo?: string;
  /** Байт до конца state не разобрано (0 — разобрано полностью). */
  rest: number;
}

class P {
  p = 0;
  readonly dv: DataView;
  constructor(readonly b: Uint8Array) { this.dv = new DataView(b.buffer, b.byteOffset, b.byteLength); }
  need(n: number) { if (this.p + n > this.b.length) throw new Error(`state: конец данных (+${n} @${this.p}/${this.b.length})`); }
  u8() { this.need(1); return this.b[this.p++]!; }
  u16() { this.need(2); const v = this.dv.getUint16(this.p, true); this.p += 2; return v; }
  u32() { this.need(4); const v = this.dv.getUint32(this.p, true); this.p += 4; return v; }
  i32() { this.need(4); const v = this.dv.getInt32(this.p, true); this.p += 4; return v; }
  f32() { this.need(4); const v = this.dv.getFloat32(this.p, true); this.p += 4; return v; }
  u64() { this.need(8); const v = this.dv.getBigUint64(this.p, true); this.p += 8; return v; }
  skip(n: number) { this.need(n); this.p += n; }
  z() {
    let e = this.p;
    while (e < this.b.length && this.b[e] !== 0) e++;
    if (e >= this.b.length) throw new Error('state: строка без нуля');
    const s = cp1251.decode(this.b.subarray(this.p, e));
    this.p = e + 1;
    return s;
  }
  vecU16() { const n = this.u32(); this.skip(2 * n); }
  vecStr() { const n = this.u32(), out: string[] = []; for (let i = 0; i < n; i++) out.push(this.z()); return out; }
}
/** Игра: от неё зависят скриптовые классы (class_registrator.script) и данные, которые скрипты дописывают в state. */
export type XrayGame = 'soc' | 'cs' | 'cop';

const W_MAG = 'CSE_ALifeItemWeaponMagazined', W_GL = 'CSE_ALifeItemWeaponMagazinedWGL', W_SG = 'CSE_ALifeItemWeaponShotGun';
const MONSTERS = ['SM_BLOOD', 'SM_BOARW', 'SM_DOG_S', 'SM_FLESH', 'SM_P_DOG', 'SM_BURER', 'SM_CAT_S', 'SM_CHIMS', 'SM_CONTR', 'SM_IZLOM', 'SM_POLTR', 'SM_GIANT', 'SM_ZOMBI', 'SM_SNORK', 'SM_TUSHK', 'SM_DOG_P', 'SM_DOG_F'];
const WEAPONS: Record<string, string> = {
  WP_AK74: W_GL, WP_LR300: W_MAG, WP_BINOC: W_MAG, WP_BM16: W_SG, WP_GROZA: W_GL, WP_SVD: W_MAG, WP_HPSA: W_MAG, WP_KNIFE: 'CSE_ALifeItemWeapon',
  WP_PM: W_MAG, WP_RG6: W_SG, WP_RPG7: W_MAG, WP_SHOTG: W_SG, WP_SVU: W_MAG, WP_USP45: W_MAG, WP_VAL: W_MAG, WP_VINT: W_MAG, WP_WALTH: W_MAG,
};
/** «Чистое небо»: скриптовые CLSID (class_registrator.script) → класс движка + скриптовая добавка. */
const CLSID_CS: Record<string, string> = {
  ...WEAPONS, ...Object.fromEntries(MONSTERS.map((k) => [k, 'CSE_ALifeMonsterBase+monster_cs'])),
  SFACTION: 'CSE_ALifeSmartZone+marker', SMRTTRRN: 'CSE_ALifeSmartZone+marker', RE_SPAWN: 'CSE_ALifeSmartZone+respawn',
  O_SWITCH: 'CSE_AbstractVisual+switcher', S_ACTOR: 'CSE_ALifeCreatureActor+marker', AI_STL_S: 'CSE_ALifeHumanStalker+stalker_cs',
  AI_TRD_S: 'CSE_ALifeTrader', C_HLCP_S: 'CSE_ALifeHelicopter', SPC_RS_S: 'CSE_ALifeSpaceRestrictor', O_PHYS_S: 'CSE_ALifeObjectPhysic',
  SMRT_C_S: 'CSE_SmartCover', SCRPTART: 'CSE_ALifeItemArtefact', SCRPTCAR: 'CSE_ALifeCar', TORCH_S: 'CSE_ALifeItemTorch',
  E_STLK: 'CSE_ALifeItemCustomOutfit', WP_SCOPE: 'CSE_ALifeItem', LVL_CHNG: 'CSE_ALifeLevelChanger+lc',
  ZS_BFUZZ: 'CSE_ALifeZoneVisual+zone', ZS_MBALD: 'CSE_ALifeAnomalousZone+zone', ZS_GALAN: 'CSE_ALifeAnomalousZone+zone', ZS_MINCE: 'CSE_ALifeAnomalousZone+zone',
};
/** «Зов Припяти». */
const CLSID_COP: Record<string, string> = {
  ...WEAPONS, ...Object.fromEntries(MONSTERS.map((k) => [k, 'CSE_ALifeMonsterBase+monster_cop'])),
  WP_BM16: W_SG, WP_SVD: W_MAG, WP_ASHTG: 'CSE_ALifeItemWeaponAutoShotGun',
  SMRTTRRN: 'CSE_ALifeSmartZone+marker', LVL_CHNG: 'CSE_ALifeLevelChanger+lc', S_ACTOR: 'CSE_ALifeCreatureActor+marker',
  AI_STL_S: 'CSE_ALifeHumanStalker+stalker_cop', C_HLCP_S: 'CSE_ALifeHelicopter', SPC_RS_S: 'CSE_ALifeSpaceRestrictor',
  O_PHYS_S: 'CSE_ALifeObjectPhysic', O_DSTR_S: 'CSE_ALifeObjectPhysic', SO_HLAMP: 'CSE_ALifeObjectHangingLamp', SMRT_C_S: 'CSE_SmartCover+smartcover',
  SCRPTART: 'CSE_ALifeItemArtefact', TORCH_S: 'CSE_ALifeItemTorch',
  DET_SCIE: 'CSE_ALifeItemDetector', DET_ELIT: 'CSE_ALifeItemDetector', DET_ADVA: 'CSE_ALifeItemDetector', DET_SIMP: 'CSE_ALifeItemDetector',
  WP_SCOPE: 'CSE_ALifeItem', WP_SILEN: 'CSE_ALifeItem', WP_GLAUN: 'CSE_ALifeItem', E_STLK: 'CSE_ALifeItemCustomOutfit', E_HLMET: 'CSE_ALifeItemHelmet',
  ZS_BFUZZ: 'CSE_ALifeZoneVisual+zone', ZS_MBALD: 'CSE_ALifeAnomalousZone+zone', ZS_GALAN: 'CSE_ALifeAnomalousZone+zone', ZS_MINCE: 'CSE_ALifeAnomalousZone+zone',
  ZS_RADIO: 'CSE_ALifeAnomalousZone+zone', ZS_TORRD: 'CSE_ALifeTorridZone+zone',
  AMMO_S: 'CSE_ALifeItemAmmo', S_VOG25: 'CSE_ALifeItemAmmo', S_OG7B: 'CSE_ALifeItemAmmo', S_M209: 'CSE_ALifeItemAmmo',
  G_F1_S: 'CSE_ALifeItemGrenade', G_RGD5_S: 'CSE_ALifeItemGrenade',
  S_MEDKI: 'CSE_ALifeItem', S_BANDG: 'CSE_ALifeItem', S_ANTIR: 'CSE_ALifeItem', S_FOOD: 'CSE_ALifeItem', S_BOTTL: 'CSE_ALifeItem',
  S_INVBOX: 'CSE_ALifeInventoryBox', S_EXPLO: 'CSE_ALifeItemExplosive', S_PDA: 'CSE_ALifeItemPDA', ON_OFF_S: 'CSE_ALifeOnlineOfflineGroup+marker',
};

const cp1251 = new TextDecoder('windows-1251');

type R = (r: P, v: number, e: EntityState) => void;
let withCustom129 = false;

const alifeObject: R = (r, v, e) => {
  if (v >= 1) {
    if (v > 24) { if (v < 83) r.f32(); } else r.u8();
    if (v < 83) r.u32();
    if (v < 4) r.u16();
    e.graphId = r.u16(); e.distance = r.f32();
  }
  if (v >= 4) r.u32();
  if (v >= 8) e.node = r.u32();
  if (v > 22 && v <= 79) r.u16();
  if (v > 23 && v < 84) r.z();
  if (v > 49) e.objFlags = r.u32();
  // 129 (сборка OpenXRay пользователя для «Зова Припяти»): custom data в state обычно нет (берётся из спавна),
  // но в части сейвов той же версии она есть — readEntityState пробует оба варианта
  if (v > 57 && (v < 129 || withCustom129)) { const a = r.p; e.custom = r.z(); e.customAt = [a, r.p]; }
  if (v > 61) { e.storyAt = r.p; e.storyId = r.u32(); }
  if (v > 111) { e.spawnStoryAt = r.p; e.spawnStoryId = r.u32(); }
};
const visualRead = (r: P, v: number, e: EntityState) => { const a = r.p; e.visual = r.z(); e.visualAt ??= [a, r.p]; if (v > 103) r.u8(); };
const dynVisual: R = (r, v, e) => { alifeObject(r, v, e); if (v > 31) visualRead(r, v, e); };
const phSkeleton: R = (r) => {
  r.z(); const fl = r.u8(); r.u16();
  if (fl & 4) { r.skip(8 + 2 + 24); const n = r.u16(); r.skip(n * 8); }
};
const cform = (r: P) => { const n = r.u8(); for (let i = 0; i < n; i++) { const t = r.u8(); r.skip(t === 0 ? 16 : 48); } };
// 129 — сборка OpenXRay из «Зова Припяти» пользователя: не пишет в state то, что берётся из конфига и спавна
// (custom data, тип ограничителя, сила и время аномалии, масса физобъекта, назначение перехода, материал лестницы).
// Ранний вариант той же версии (сейвы до ~12.11) ещё пишет custom data, тип ограничителя и назначение перехода.
const X = 129;
const spaceRestrictor: R = (r, v, e) => { alifeObject(r, v, e); cform(r); if (v > 74 && (v < X || withCustom129)) r.u8(); };
const customZone: R = (r, v, e) => {
  spaceRestrictor(r, v, e); if (v < X) r.f32();
  if (v < 113) { r.f32(); r.u32(); }
  if (v > 66 && v < 118) r.u32();
  if (v > 102) r.u32();
  if (v > 105 && v < X) { r.u32(); r.u32(); }
  if (v > 106 && v < X) r.u32();
};
const anomalousZone: R = (r, v, e) => {
  customZone(r, v, e);
  if (v > 21) { if (v < X) r.f32(); if (v < 113) { r.f32(); for (let i = 0, n = r.u16(); i < n; i++) { r.z(); if (v > 26) r.f32(); else r.u32(); } } }
  if (v > 25) { r.u16(); if (v < X) r.u32(); }
  if (v < 67 && v > 27) r.u32();
  if (v > 38 && v < 113) r.f32();
  if (v > 78 && v < 113) { r.f32(); r.f32(); r.f32(); }
  if (v === 102) r.u32();
};
const inventoryItem: R = (r, v, e) => {
  if (v > 52) { e.conditionAt = r.p; e.condition = r.f32(); }
  if (v > 123) e.upgrades = r.vecStr();
};
const item: R = (r, v, e) => { dynVisual(r, v, e); inventoryItem(r, v, e); };
const weapon: R = (r, v, e) => {
  item(r, v, e);
  e.ammoCurrent = r.u16(); e.ammoElapsedAt = r.p; e.ammoElapsed = r.u16(); e.wpnState = r.u8();
  if (v > 40) { e.addonsAt = r.p; e.addons = r.u8(); }
  if (v > 46) e.ammoType = r.u8();
  if (v > 122) r.u8();
};
const creature: R = (r, v, e) => {
  dynVisual(r, v, e);
  e.team = r.u8(); e.squad = r.u8(); e.group = r.u8();
  if (v > 18) { e.healthAt = r.p; e.health = r.f32(); }
  if (v < 115 && e.health !== undefined) e.health /= 100;
  if (v < 32) visualRead(r, v, e);
  if (v > 87) { r.vecU16(); r.vecU16(); }
  if (v > 94) e.killerId = r.u16();
  if (v > 115) e.deathTime = r.u64();
};
const monsterAbstract: R = (r, v, e) => {
  creature(r, v, e);
  if (v > 72) { r.z(); if (v > 73) r.z(); }
  if (v > 111) e.smartTerrain = r.u16();
  if (v > 113) r.u8();
};
const traderAbstract: R = (r, v, e) => {
  if (v > 19) {
    if (v < 108) r.u32();
    if (v < 36) r.vecU16();
    if (v > 62) { e.moneyAt = r.p; e.money = r.u32(); }
    if (v > 75 && v < 98) r.i32(); else if (v >= 98) e.specificCharacter = r.z();
    if (v > 77) r.u32();
    if (v > 81 && v < 96) r.i32(); else if (v > 95) e.characterProfile = r.z();
    if (v > 85) e.community = r.i32();
    if (v > 86) { e.rankAt = r.p; e.rank = r.i32(); e.reputationAt = r.p; e.reputation = r.i32(); }
    if (v > 104) e.characterName = r.z();
  }
  if (v > 124) { r.u8(); r.u8(); }
};
const ctime = (r: P) => { if (r.u8() !== 0) r.skip(7); };

const READ: Record<string, R> = {
  CSE_Temporary: (r) => { r.u32(); },
  CSE_Spectator: () => {},
  CSE_ALifeGraphPoint: (r, v) => { r.z(); if (v < 33) r.u32(); else r.z(); r.skip(4); },
  CSE_AbstractVisual: (r, v, e) => { visualRead(r, v, e); r.z(); },
  CSE_ALifeDynamicObjectVisual: dynVisual,
  CSE_ALifePHSkeletonObject: (r, v, e) => { dynVisual(r, v, e); if (v >= 64) phSkeleton(r, v, e); },
  CSE_ALifeSpaceRestrictor: spaceRestrictor,
  CSE_ALifeSmartZone: spaceRestrictor,
  CSE_ALifeTeamBaseZone: (r, v, e) => { spaceRestrictor(r, v, e); r.u8(); },
  CSE_ALifeLevelChanger: (r, v, e) => {
    spaceRestrictor(r, v, e);
    if (v >= X && !withCustom129) return;
    if (v < 34) { r.u32(); r.u32(); } else { r.u16(); r.u32(); r.skip(12); if (v <= 53) r.f32(); else r.skip(12); }
    e.levelTo = r.z(); e.levelPointTo = r.z();
    if (v > 116) r.u8();
  },
  CSE_ALifeCustomZone: customZone,
  CSE_ALifeAnomalousZone: anomalousZone,
  CSE_ALifeZoneVisual: (r, v, e) => { anomalousZone(r, v, e); visualRead(r, v, e); if (v < X) { r.z(); r.z(); } },
  CSE_ALifeTorridZone: (r, v, e) => { customZone(r, v, e); r.z(); },
  CSE_ALifeObjectPhysic: (r, v, e) => {
    if (v >= 16) { dynVisual(r, v, e); if (v < 32) visualRead(r, v, e); } else if (v >= 14) { alifeObject(r, v, e); visualRead(r, v, e); }
    if (v >= 64) phSkeleton(r, v, e);
    if (v >= X) return;
    r.u32(); r.f32();
    if (v > 9) r.z();
    if (v < 65 && v > 28) r.z();
    if (v < 64) { if (v > 39) r.u8(); if (v > 56) r.u16(); }
  },
  CSE_ALifeObjectHangingLamp: (r, v, e) => {
    if (v > 20) dynVisual(r, v, e);
    if (v >= 69) phSkeleton(r, v, e);
    if (v < 32) visualRead(r, v, e);
    if (v >= X) { r.f32(); return; }
    if (v < 49) throw new Error('лампа: слишком старая версия');
    r.u32(); r.f32(); r.z(); r.f32(); r.u16(); r.z(); r.z(); r.f32();
    if (v > 55) { r.f32(); r.f32(); r.f32(); r.z(); r.z(); r.z(); r.f32(); r.z(); r.f32(); }
    if (v > 96) r.z();
    if (v > 118) { r.f32(); r.f32(); r.f32(); }
  },
  CSE_ALifeObjectProjector: dynVisual,
  CSE_ALifeStationaryMgun: dynVisual,
  CSE_ALifeMountedWeapon: dynVisual,
  CSE_ALifeHelicopter: (r, v, e) => { dynVisual(r, v, e); r.z(); if (v >= 69) phSkeleton(r, v, e); if (v < X) { r.z(); r.z(); } },
  CSE_ALifeCar: (r, v, e) => { dynVisual(r, v, e); if (v > 65) phSkeleton(r, v, e); if (v > 52 && v < 55) r.f32(); if (v > 92) { r.skip(Math.max(0, r.b.length - r.p - 4)); e.healthAt = r.p; e.health = r.f32(); } }, // ЗП: перед здоровьем — состояние дверей и колёс
  CSE_ALifeObjectBreakable: (r, v, e) => { dynVisual(r, v, e); r.f32(); },
  CSE_ALifeObjectClimable: (r, v, e) => { if (v === 99) alifeObject(r, v, e); if (v > 99) alifeObject(r, v, e); cform(r); if (v > 126 && v < X) r.z(); },
  CSE_ALifeInventoryBox: (r, v, e) => { dynVisual(r, v, e); if (v > 124) { r.u8(); r.u8(); r.z(); } },
  CSE_ALifeItem: item, CSE_ALifeItemTorch: item, CSE_ALifeItemDetector: item, CSE_ALifeItemArtefact: item, CSE_ALifeItemGrenade: item, CSE_ALifeItemExplosive: item,
  CSE_ALifeItemBolt: item, CSE_ALifeItemCustomOutfit: item, CSE_ALifeItemHelmet: item,
  CSE_ALifeItemAmmo: (r, v, e) => { item(r, v, e); e.boxElapsedAt = r.p; e.boxElapsed = r.u16(); },
  CSE_ALifeItemPDA: (r, v, e) => { item(r, v, e); if (v > 58) r.u16(); if (v > 89) { if (v < 98) { r.i32(); r.i32(); } else { r.z(); e.infoPortion = r.z(); } } },
  CSE_ALifeItemDocument: (r, v, e) => { item(r, v, e); if (v < 98) r.u16(); else e.infoPortion = r.z(); },
  CSE_ALifeItemWeapon: weapon, CSE_ALifeItemWeaponAutoShotGun: weapon, CSE_ALifeItemWeaponMagazined: weapon, CSE_ALifeItemWeaponMagazinedWGL: weapon, CSE_ALifeItemWeaponShotGun: weapon,
  CSE_SmartCover: (r, v, e) => {
    alifeObject(r, v, e); cform(r);
    if (v >= X && !withCustom129) { r.u8(); r.u8(); return; }
    r.z(); r.f32();
    if (v >= 120) { r.f32(); r.f32(); }
    if (v >= 122) r.u8();
    if (v >= 128) r.u8();
  },
  CSE_ALifeOnlineOfflineGroup: (r, v, e) => { alifeObject(r, v, e); r.skip(2 * r.u32()); },
  CSE_ALifeCreatureActor: (r, v, e) => {
    creature(r, v, e); traderAbstract(r, v, e);
    if (v < 32) visualRead(r, v, e);
    if (v > 91) phSkeleton(r, v, e);
    if (v > 88) r.u16();
  },
  CSE_ALifeCreatureCrow: (r, v, e) => { if (v > 20) { creature(r, v, e); if (v < 32) visualRead(r, v, e); } },
  CSE_ALifeCreaturePhantom: creature,
  CSE_ALifeMonsterBase: (r, v, e) => { monsterAbstract(r, v, e); if (v >= 68) phSkeleton(r, v, e); if (v >= 109) r.u16(); },
  CSE_ALifePsyDogPhantom: (r, v, e) => { monsterAbstract(r, v, e); if (v >= 68) phSkeleton(r, v, e); if (v >= 109) r.u16(); },
  CSE_ALifeHumanStalker: (r, v, e) => {
    traderAbstract(r, v, e); monsterAbstract(r, v, e);
    if (v > 19 && v < 110) throw new Error('сталкер: слишком старая версия');
    // мозг: предпочтения снаряжения и оружия (svector<u8>)
    r.skip(r.u32()); r.skip(r.u32());
    if (v >= 110 && v < 112) r.u16();
    if (v > 67) phSkeleton(r, v, e);
    if (v > 90 && v < 111) r.u8();
  },
  CSE_ALifeTrader: (r, v, e) => {
    dynVisual(r, v, e); traderAbstract(r, v, e);
    if (v > 35 && v < 118) r.u32();
    if (v > 29 && v < 118) for (let i = 0, n = r.u32(); i < n; i++) { r.z(); r.u32(); for (let k = 0, m = r.u32(); k < m; k++) { r.z(); r.u32(); r.u32(); } }
    if (v > 30 && v < 118) for (let i = 0, n = r.u32(); i < n; i++) { r.z(); r.u32(); r.f32(); r.f32(); }
  },
};

/** Скриптовые добавки SoC после части движка. Для умного места (gulag) остаток не разбирается. */
const SCRIPT: Record<string, (r: P, e: EntityState) => void> = {
  stalker: (r, e) => { const j = r.u8(); e.jobOnline = j; if (j === 3) r.z(); e.wasInSmart = r.u8() !== 0; e.deathDropped = r.u8() !== 0; },
  monster: (r, e) => { const j = r.u8(); e.jobOnline = j; if (j === 3) r.z(); e.wasInSmart = r.u8() !== 0; },
  zone: (r) => { if (r.p < r.b.length) ctime(r); },
  respawn: (r) => { const n = r.u8(); r.skip(2 * n); },
  switcher: (r) => { r.u32(); },
  smart: (r) => { ctime(r); ctime(r); r.p = r.b.length; },
  // Чистое небо / Зов Припяти
  stalker_cs: (r, e) => { const j = r.u8(); e.jobOnline = j; if (j === 3) r.z(); e.deathDropped = r.u8() !== 0; e.squadId = r.z(); r.u8(); },
  monster_cs: (r, e) => { const j = r.u8(); e.jobOnline = j; if (j === 3) r.z(); e.squadId = r.z(); r.u8(); },
  stalker_cop: (r, e) => { r.z(); e.activeSection = r.z(); e.deathDropped = r.u8() !== 0; },
  monster_cop: (r, e) => { r.z(); e.activeSection = r.z(); },
  lc: (r, e) => { if (r.p >= r.b.length) return; e.lcEnabled = r.u8() !== 0; e.lcHint = r.z(); r.u16(); },
  smartcover: (r) => { r.z(); for (let i = 0, n = r.u8(); i < n; i++) { r.z(); r.u8(); } },
  // set_save_marker: в конце — u16 длина данных скрипта; содержимое не разбираем, проверяем длину
  // (у сейвов OpenXRay «Чистого неба» маркера нет — остаток принимается как есть)
  marker: (r, e) => { const n = r.b.length - r.p; e.scriptBytes = n; e.scriptMarker = n >= 2 && r.dv.getUint16(r.b.length - 2, true) === n - 2; r.p = r.b.length; },
};

/** Серверный класс по CLSID; undefined — неизвестный класс. */
export const serverClassOf = (clsid: string | undefined, game: XrayGame = 'soc'): string | undefined => {
  if (!clsid) return undefined;
  const k = clsid.trim().toUpperCase();
  return (game === 'cs' ? CLSID_CS[k] : game === 'cop' ? CLSID_COP[k] : undefined) ?? CLSID_SERVER[k];
};

/** Разобрать state объекта; бросает ошибку, если формат не сошёлся. */
function readOnce(state: Uint8Array, version: number, serverClass: string): EntityState {
  const [cls, script] = serverClass.split('+') as [string, string | undefined];
  const fn = READ[cls];
  if (!fn) throw new Error(`неизвестный серверный класс ${cls}`);
  const r = new P(state), e: EntityState = { kind: serverClass, rest: 0 };
  fn(r, version, e);
  if (script) SCRIPT[script]?.(r, e);
  e.rest = state.length - r.p;
  return e;
}

/** Разобрать state объекта; бросает ошибку, если формат не сошёлся. */
export function readEntityState(state: Uint8Array, version: number, serverClass: string): EntityState {
  if (version < X) return readOnce(state, version, serverClass);
  let first: EntityState | Error;
  try { withCustom129 = false; first = readOnce(state, version, serverClass); if (first.rest === 0) return first; } catch (e) { first = e as Error; }
  try { withCustom129 = true; const e = readOnce(state, version, serverClass); if (e.rest === 0 || first instanceof Error) return e; }
  catch (e) { if (first instanceof Error) throw first; }
  finally { withCustom129 = false; }
  if (first instanceof Error) throw first;
  return first;
}

const enc1251 = (s: string): number[] => [...s].map((ch) => { const c = ch.charCodeAt(0); return c < 128 ? c : c >= 0x410 && c <= 0x44f ? c - 0x350 : 0x3f; });

/** Состояние нового предмета по образцу: своя вершина графа и узел, без custom data и story_id, другой visual (если задан),
 *  новое состояние (0…1) и патроны в пачке. Образец должен быть разобран readEntityState. */
export function cloneItemState(state: Uint8Array, e: EntityState, o: { graphId: number; node: number; visual?: string; condition?: number; box?: number }): Uint8Array {
  const b = [...state];
  const set32 = (at: number, v: number, f = false) => { const x = new DataView(new ArrayBuffer(4)); if (f) x.setFloat32(0, v, true); else x.setUint32(0, v >>> 0, true); for (let i = 0; i < 4; i++) b[at + i] = x.getUint8(i); };
  const set16 = (at: number, v: number) => { b[at] = v & 255; b[at + 1] = (v >> 8) & 255; };
  // числа без сдвига
  set16(0, o.graphId); set32(10, o.node);
  if (e.storyAt !== undefined) set32(e.storyAt, 0xffffffff);
  if (e.spawnStoryAt !== undefined) set32(e.spawnStoryAt, 0xffffffff);
  if (o.condition !== undefined && e.conditionAt !== undefined) set32(e.conditionAt, o.condition, true);
  if (o.box !== undefined && e.boxElapsedAt !== undefined) set16(e.boxElapsedAt, o.box);
  // строки (меняют длину): с конца, чтобы смещения не поехали
  const edits: [number, number, number[]][] = [];
  if (e.customAt && e.customAt[1] - e.customAt[0] > 1) edits.push([e.customAt[0], e.customAt[1], [0]]);
  if (o.visual !== undefined && e.visualAt) edits.push([e.visualAt[0], e.visualAt[1], [...enc1251(o.visual), 0]]);
  for (const [a, z, rep] of edits.sort((x, y) => y[0] - x[0])) b.splice(a, z - a, ...rep);
  return new Uint8Array(b);
}
