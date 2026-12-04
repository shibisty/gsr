// Сейв Doom (.dsg) по linuxdoom-1.10 (g_game.c G_DoSaveGame, p_saveg.c):
//   описание [24], «version 109» [16], skill, episode, map, playeringame[4], leveltime (3 байта, старший первым);
//   для каждого игрока в игре — выравнивание на 4 и player_t (280 байт, как в памяти; указатели бессмысленны);
//   мир (P_ArchiveWorld: short на сектор и линию, длина зависит от карты в WAD и в сейве не записана);
//   мыслители: tc_mobj(1) + выравнивание + mobj_t … tc_end(0); спецэффекты: класс + выравнивание + структура … tc_endspecials(7);
//   байт 0x1d в конце.
// Структуры DOS-версии упакованы (как их читает Chocolate Doom): mobj_t 154 байта, floormove_t 42.
// Длину мира находим перебором: со сдвига, где мыслители и спецэффекты разбираются без ошибок и
// заканчиваются ровно на 0x1d в конце файла.
import { MOBJ_TYPES, NUM_SPRITES, NUM_STATES } from './tables';

export const PLAYER_SIZE = 280;

/** Смещения в player_t. */
export const P = {
  playerstate: 4, viewz: 16, viewheight: 20, health: 32, armorpoints: 36, armortype: 40,
  powers: 44, cards: 68, backpack: 92, frags: 96, readyweapon: 112, pendingweapon: 116,
  weaponowned: 120, ammo: 156, maxammo: 172, cheats: 196, killcount: 204, itemcount: 208, secretcount: 212,
  extralight: 232, didsecret: 276,
} as const;

/** Смещения в mobj_t (от начала структуры). */
export const M = {
  x: 12, y: 16, z: 20, angle: 32, sprite: 36, frame: 40, floorz: 56, ceilingz: 60, radius: 64, height: 68,
  momx: 72, momy: 76, momz: 80, type: 88, tics: 96, state: 100, flags: 104, health: 108, movedir: 112,
  movecount: 116, reactiontime: 124, threshold: 128, player: 132, lastlook: 136, spawnpoint: 140,
} as const;

export interface DoomLayout { name: string; mobj: number; specials: number[] }
/** Размеры спецэффектов: ceiling, door, floor, plat, flash, strobe, glow. */
export const LAYOUTS: DoomLayout[] = [
  { name: 'packed', mobj: 154, specials: [48, 40, 42, 56, 36, 36, 28] },
  { name: 'aligned', mobj: 156, specials: [48, 40, 44, 56, 36, 36, 28] },
];
export const SPECIAL_NAMES = ['ceiling', 'door', 'floor', 'plat', 'flash', 'strobe', 'glow'] as const;

export interface DoomMobj { at: number; type: number; x: number; y: number; z: number; angle: number; health: number; flags: number; player: number; state: number; spawn: { x: number; y: number; angle: number; type: number; options: number } }
export interface DoomSpecial { at: number; kind: number; sector: number }
export interface DoomPlayer { index: number; at: number }

export interface DoomSave {
  bytes: Uint8Array;
  dv: DataView;
  description: string;
  version: string;
  skill: number;
  episode: number;
  map: number;
  inGame: boolean[];
  leveltime: number;
  players: DoomPlayer[];
  worldAt: number;
  worldSize: number;
  layout: DoomLayout;
  mobjs: DoomMobj[];
  specials: DoomSpecial[];
}

const cstr = (b: Uint8Array, at: number, n: number) => {
  let s = '';
  for (let i = at; i < at + n && b[i]; i++) s += String.fromCharCode(b[i]!);
  return s;
};
const pad4 = (p: number) => p + ((4 - (p & 3)) & 3);

/** Похоже ли на .dsg: на 24 байте строка «version 1xx». */
export function doomSniff(head: Uint8Array): boolean {
  return head.length >= 48 && /^version 1\d\d$/.test(cstr(head, 24, 16));
}

function tryTail(b: Uint8Array, dv: DataView, start: number, lay: DoomLayout, needPlayer: boolean): { mobjs: DoomMobj[]; specials: DoomSpecial[] } | null {
  const end = b.length - 1;
  let p = start;
  const mobjs: DoomMobj[] = [];
  for (;;) {
    if (p >= end) return null;
    const c = b[p++];
    if (c === 0) break;
    if (c !== 1) return null;
    p = pad4(p);
    if (p + lay.mobj > end) return null;
    const i32 = (o: number) => dv.getInt32(p + o, true);
    const type = i32(M.type), sprite = i32(M.sprite), state = i32(M.state), player = i32(M.player), movedir = i32(M.movedir);
    if (type < 0 || type >= MOBJ_TYPES.length || sprite < 0 || sprite >= NUM_SPRITES || state < 0 || state >= NUM_STATES) return null;
    if (player < 0 || player > 4 || movedir < 0 || movedir > 8) return null;
    const i16 = (o: number) => dv.getInt16(p + M.spawnpoint + o, true);
    mobjs.push({
      at: p, type, x: i32(M.x) / 65536, y: i32(M.y) / 65536, z: i32(M.z) / 65536, angle: (dv.getUint32(p + M.angle, true) / 4294967296) * 360,
      health: i32(M.health), flags: dv.getUint32(p + M.flags, true), player, state,
      spawn: { x: i16(0), y: i16(2), angle: i16(4), type: i16(6), options: i16(8) },
    });
    p += lay.mobj;
  }
  const specials: DoomSpecial[] = [];
  for (;;) {
    if (p >= end) return null;
    const c = b[p++]!;
    if (c === 7) break;
    if (c > 6) return null;
    p = pad4(p);
    const size = lay.specials[c]!;
    if (p + size > end) return null;
    // Указатель на сектор заменён номером: у плиты/пола он не на 16-м байте, ищем по смещению структуры.
    const secAt = c === 2 ? 20 : c === 3 || c >= 4 ? 12 : 16;
    const sector = dv.getInt32(p + secAt, true);
    if (sector < 0 || sector > 65535) return null;
    specials.push({ at: p, kind: c, sector });
    p += size;
  }
  if (needPlayer && !mobjs.some((m) => m.player > 0)) return null;
  return p === end && b[end] === 0x1d ? { mobjs, specials } : null;
}

export function parseDoomSave(bytes: Uint8Array): DoomSave {
  if (!doomSniff(bytes)) throw new Error('Doom: нет строки версии «version 1xx» на смещении 24');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const description = cstr(bytes, 0, 24), version = cstr(bytes, 24, 16);
  let p = 40;
  const skill = bytes[p++]!, episode = bytes[p++]!, map = bytes[p++]!;
  const inGame = [0, 1, 2, 3].map(() => bytes[p++] !== 0);
  const leveltime = (bytes[p]! << 16) | (bytes[p + 1]! << 8) | bytes[p + 2]!;
  p += 3;
  const players: DoomPlayer[] = [];
  inGame.forEach((g, index) => { if (g) { p = pad4(p); players.push({ index, at: p }); p += PLAYER_SIZE; } });
  if (p > bytes.length) throw new Error('Doom: файл короче данных игроков');
  const worldAt = p;
  for (const layout of LAYOUTS) {
    for (let w = worldAt; w < bytes.length - 2; w += 2) {
      if (bytes[w] !== 0 && bytes[w] !== 1) continue;
      const r = tryTail(bytes, dv, w, layout, players.length > 0);
      if (r) return { bytes, dv, description, version, skill, episode, map, inGame, leveltime, players, worldAt, worldSize: w - worldAt, layout, ...r };
    }
  }
  throw new Error('Doom: не удалось найти список объектов (мыслителей) после данных мира');
}

/** Запись: копия файла с заменами int32. */
export class DoomEditor {
  readonly out: Uint8Array;
  private readonly dv: DataView;
  constructor(save: DoomSave) { this.out = save.bytes.slice(); this.dv = new DataView(this.out.buffer); }
  i32(at: number, v: number): void { this.dv.setInt32(at, Math.trunc(v) | 0, true); }
  u8(at: number, v: number): void { this.out[at] = v & 0xff; }
}

/**
 * Собрать файл заново с другим списком объектов: всё до мыслителей — из buf (с правками), затем объекты
 * (tc_mobj + выравнивание по смещению в файле + mobj_t), tc_end, спецэффекты как были, tc_endspecials, 0x1D.
 * keep — какие объекты оставить (по индексу в save.mobjs).
 */
export function rebuildDoomThinkers(save: DoomSave, buf: Uint8Array, keep: (i: number) => boolean): Uint8Array {
  const start = save.worldAt + save.worldSize, size = save.layout.mobj;
  const out: number[] = [];
  const push = (b: Uint8Array) => { for (const x of b) out.push(x); };
  const pad = () => { while ((start + out.length) & 3) out.push(0); };
  save.mobjs.forEach((m, i) => { if (!keep(i)) return; out.push(1); pad(); push(buf.subarray(m.at, m.at + size)); });
  out.push(0);
  for (const sp of save.specials) { out.push(sp.kind); pad(); push(buf.subarray(sp.at, sp.at + save.layout.specials[sp.kind]!)); }
  out.push(7, 0x1d);
  const res = new Uint8Array(start + out.length);
  res.set(buf.subarray(0, start));
  res.set(out, start);
  return res;
}

/** Смещения в мире 1.9 по карте: сектор i — 7 short, линия — 3 short и по 5 short на каждую сторону. */
export function doomWorldOffsets(save: DoomSave, sectors: number, lines: Int16Array): { sector: (i: number) => number; line: (i: number) => number } {
  const nl = lines.length / 7, lineAt = new Int32Array(nl);
  let p = save.worldAt + sectors * 14;
  for (let i = 0; i < nl; i++) { lineAt[i] = p; p += 6 + 10 * (1 + (lines[i * 7 + 6]! >= 0 ? 1 : 0)); }
  return { sector: (i) => save.worldAt + i * 14, line: (i) => lineAt[i]! };
}
