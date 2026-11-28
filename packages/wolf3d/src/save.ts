// Сейв Wolfenstein 3D (SAVEGAM?.WL6, .WL1, .SOD) по исходникам WOLFSRC (WL_MAIN.C SaveTheGame, WL_MENU.C):
//   имя [32]; gamestate (gametype, 66 байт); LevelRatios (LRstruct по 10 байт: 8 в Wolf3D, 20 в Spear);
//   tilemap [64×64]; actorat [64×64 ближних указателя]; areaconnect [37×37]; areabyplayer [37 boolean];
//   объекты objtype по 58 байт до объекта с active = −1; laststatobj; statobjlist [400 × 8];
//   doorposition [64]; doorobjlist [64 × 9]; pwallstate, pwallx, pwally, pwalldir, pwallpos; контрольная сумма (long).
// 16-битный Borland C: int и enum — 2 байта, указатели ближние (2), структуры без выравнивания.
// Контрольная сумма: по каждому записанному куску отдельно Σ b[i] ^ b[i+1] (без areaconnect, areabyplayer, объектов).

export const NAME = 32, GAMESTATE = 66, LR = 10, MAP = 64 * 64, OBJ = 58, AREAS = 37;
export const TAIL = 2 + 400 * 8 + 64 * 2 + 64 * 9 + 5 * 2 + 4;

/** Смещения в gametype. */
export const G = {
  difficulty: 0, mapon: 2, oldscore: 4, score: 8, nextextra: 12, lives: 16, health: 18, ammo: 20, keys: 22,
  bestweapon: 24, weapon: 26, chosenweapon: 28, faceframe: 30, episode: 38, secretcount: 40, treasurecount: 42,
  killcount: 44, secrettotal: 46, treasuretotal: 48, killtotal: 50, TimeCount: 52, killx: 56, killy: 60, victoryflag: 64,
} as const;

export interface WolfObj { at: number; active: number; obclass: number; flags: number; dir: number; x: number; y: number; tilex: number; tiley: number; angle: number; hitpoints: number; areanumber: number }
export interface WolfStatic { tilex: number; tiley: number; shapenum: number; flags: number; item: number }
export interface WolfDoor { tilex: number; tiley: number; vertical: boolean; lock: number; action: number; position: number }

export interface WolfSave {
  bytes: Uint8Array;
  dv: DataView;
  name: string;
  spear: boolean;
  gs: number;
  ratios: { kill: number; secret: number; treasure: number; time: number }[];
  tilemap: Uint8Array;
  objs: WolfObj[];
  statics: WolfStatic[];
  doors: WolfDoor[];
  /** Куски, по которым считается контрольная сумма. */
  chunks: [number, number][];
  checksumAt: number;
  checksumOk: boolean;
}

export function wolfChecksum(b: Uint8Array, chunks: [number, number][]): number {
  let c = 0;
  for (const [at, size] of chunks) for (let i = 0; i < size - 1; i++) c = (c + (b[at + i]! ^ b[at + i + 1]!)) | 0;
  return c;
}

const layout = (size: number, spear: boolean) => {
  const head = NAME + GAMESTATE + LR * (spear ? 20 : 8) + MAP + MAP * 2 + AREAS * AREAS + AREAS * 2;
  const objBytes = size - head - TAIL;
  return objBytes >= OBJ && objBytes % OBJ === 0 ? { head, objects: objBytes / OBJ } : null;
};

/** Первые байты похожи на сейв: имя — текст, gamestate в разумных пределах (размер проверит разбор). */
export function wolfSniff(head: Uint8Array): boolean {
  if (head.length < NAME + GAMESTATE) return false;
  for (let i = 0; i < NAME && head[i]; i++) if (head[i]! < 32 || head[i]! > 126) return false;
  const dv = new DataView(head.buffer, head.byteOffset, head.byteLength);
  const g = NAME;
  const diff = dv.getInt16(g + G.difficulty, true), mapon = dv.getInt16(g + G.mapon, true), health = dv.getInt16(g + G.health, true);
  return diff >= 0 && diff <= 3 && mapon >= 0 && mapon < 64 && health >= 0 && health <= 1000;
}

export function parseWolfSave(bytes: Uint8Array): WolfSave {
  const spear = !layout(bytes.length, false) && !!layout(bytes.length, true);
  const lay = layout(bytes.length, spear);
  if (!lay) throw new Error('Wolfenstein 3D: размер файла не подходит сейву');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let name = '';
  for (let i = 0; i < NAME && bytes[i]; i++) name += String.fromCharCode(bytes[i]!);
  const gs = NAME;
  const chunks: [number, number][] = [[gs, GAMESTATE]];
  let p = gs + GAMESTATE;
  const nlr = spear ? 20 : 8;
  chunks.push([p, LR * nlr]);
  const ratios = Array.from({ length: nlr }, (_, i) => ({ kill: dv.getInt16(p + i * LR, true), secret: dv.getInt16(p + i * LR + 2, true), treasure: dv.getInt16(p + i * LR + 4, true), time: dv.getInt32(p + i * LR + 6, true) }));
  p += LR * nlr;
  const tilemap = bytes.subarray(p, p + MAP);
  chunks.push([p, MAP]); p += MAP;
  chunks.push([p, MAP * 2]); p += MAP * 2;
  p += AREAS * AREAS + AREAS * 2;
  const objs: WolfObj[] = [];
  for (let i = 0; i < lay.objects; i++, p += OBJ) {
    const active = dv.getInt16(p, true);
    if (active === -1) { if (i !== lay.objects - 1) throw new Error('Wolfenstein 3D: конец списка объектов не в конце'); break; }
    objs.push({
      at: p, active, obclass: dv.getInt16(p + 4, true), flags: bytes[p + 8]!, dir: dv.getInt16(p + 13, true),
      x: dv.getInt32(p + 15, true) / 65536, y: dv.getInt32(p + 19, true) / 65536, tilex: dv.getUint16(p + 23, true), tiley: dv.getUint16(p + 25, true),
      areanumber: bytes[p + 27]!, angle: dv.getInt16(p + 40, true), hitpoints: dv.getInt16(p + 42, true),
    });
  }
  if (p !== lay.head + lay.objects * OBJ) p = lay.head + lay.objects * OBJ;
  chunks.push([p, 2]); p += 2;
  const statics: WolfStatic[] = [];
  chunks.push([p, 400 * 8]);
  const last = dv.getUint16(p - 2, true);
  for (let i = 0; i < 400; i++) {
    const s = p + i * 8;
    statics.push({ tilex: bytes[s]!, tiley: bytes[s + 1]!, shapenum: dv.getInt16(s + 4, true), flags: bytes[s + 6]!, item: bytes[s + 7]! });
  }
  void last;
  p += 400 * 8;
  chunks.push([p, 128]);
  const positions = Array.from({ length: 64 }, (_, i) => dv.getUint16(p + i * 2, true));
  p += 128;
  chunks.push([p, 64 * 9]);
  const doors: WolfDoor[] = [];
  for (let i = 0; i < 64; i++) {
    const d = p + i * 9;
    doors.push({ tilex: bytes[d]!, tiley: bytes[d + 1]!, vertical: dv.getInt16(d + 2, true) !== 0, lock: bytes[d + 4]!, action: dv.getInt16(d + 5, true), position: positions[i]! });
  }
  p += 64 * 9;
  for (let i = 0; i < 5; i++) { chunks.push([p, 2]); p += 2; }
  const checksumAt = p;
  const checksumOk = dv.getInt32(checksumAt, true) === wolfChecksum(bytes, chunks);
  return { bytes, dv, name, spear, gs, ratios, tilemap, objs, statics, doors, chunks, checksumAt, checksumOk };
}

/** Копия с правками; контрольная сумма пересчитывается в build. */
export class WolfEditor {
  readonly out: Uint8Array;
  private readonly dv: DataView;
  constructor(private readonly save: WolfSave) { this.out = save.bytes.slice(); this.dv = new DataView(this.out.buffer); }
  i16(at: number, v: number): void { this.dv.setInt16(at, v, true); }
  i32(at: number, v: number): void { this.dv.setInt32(at, v, true); }
  build(): Uint8Array {
    this.dv.setInt32(this.save.checksumAt, wolfChecksum(this.out, this.save.chunks), true);
    return this.out;
  }
}
