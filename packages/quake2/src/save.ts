// Сейв Quake II 3.20 — папка save/<слот>/ из нескольких файлов (game/g_save.c, server/sv_ccmds.c):
//   server.ssv — комментарий [32], mapcmd [128], пары CVAR_LATCH (имя [128], значение [128]): skill, coop, deathmatch…;
//   game.ssv — дата сборки gamex86 [16], game_locals_t (1564 байта), gclient_t (3804) на каждого клиента:
//     постоянные данные игрока client_persistant_t — здоровье, инвентарь [256], пределы боеприпасов, оружие;
//   <карта>.sav — sizeof(edict_t) (892), адрес InitGame, level_locals_t (304) + строка changemap,
//     затем для каждого занятого edict: номер, edict_t, строки его полей F_LSTRING; −1 в конце;
//   <карта>.sv2 — configstrings и порталы движка (не разбирается).
// Структуры — как их кладёт в память 32-битная gamex86.dll (MSVC): смещения посчитаны clang -target i686-pc-windows-msvc
// по g_local.h. Указатели на edict/клиент/предмет заменены номерами, на строки — длинами (строка идёт после структуры).

export const SZ = { game: 1564, level: 304, client: 3804, edict: 892, pers: 1628 } as const;
export const GAME = { helpmessage1: 0, helpmessage2: 512, helpchanged: 1024, spawnpoint: 1032, maxclients: 1544, maxentities: 1548, serverflags: 1552, num_items: 1556, autosaved: 1560 } as const;
export const LEVEL = { framenum: 0, time: 4, level_name: 8, mapname: 72, nextmap: 136, changemap: 204, total_secrets: 268, found_secrets: 272, total_goals: 276, found_goals: 280, total_monsters: 284, killed_monsters: 288, power_cubes: 300 } as const;
export const CLIENT = { ps_origin: 4, ps_viewangles: 28, ps_stats: 120, pers: 188, resp_score: 3448, quad: 3708, invincible: 3712, breather: 3716, enviro: 3720 } as const;
export const PERS = {
  userinfo: 0, netname: 512, hand: 528, connected: 532, health: 536, max_health: 540, savedFlags: 544, selected_item: 548, inventory: 552,
  max_bullets: 1576, max_shells: 1580, max_rockets: 1584, max_grenades: 1588, max_cells: 1592, max_slugs: 1596, weapon: 1600, lastweapon: 1604, power_cubes: 1608, score: 1612, helpchanged: 1620,
} as const;
export const EDICT = {
  origin: 4, angles: 16, client: 84, inuse: 88, svflags: 184, solid: 248, movetype: 260, flags: 264, spawnflags: 284,
  health: 480, max_health: 484, deadflag: 492, takedamage: 512, count: 532, enemy: 540, style: 644, item: 648, nextthink: 428, velocity: 376, mass: 400,
} as const;
/** Поля F_LSTRING edict_t в порядке fields[] (их строки идут после структуры). */
export const EDICT_STRINGS = [['classname', 280], ['model', 268], ['target', 296], ['targetname', 300], ['pathtarget', 312], ['deathtarget', 316], ['killtarget', 304], ['combattarget', 320], ['message', 276], ['team', 308], ['map', 504]] as const;

export const cstr = (b: Uint8Array, at: number, n: number): string => {
  let s = '';
  for (let i = at; i < at + n && i < b.length && b[i]; i++) s += String.fromCharCode(b[i]!);
  return s;
};

export interface Q2Server { comment: string; mapcmd: string; cvars: { name: string; value: string; at: number }[] }
export interface Q2Client { at: number; pers: number }
export interface Q2Game { date: string; at: number; clients: Q2Client[]; maxclients: number }
export interface Q2Edict { index: number; at: number; strings: Record<string, string> }
export interface Q2Level { at: number; changemap: string; edicts: Q2Edict[] }

export type Q2Kind = 'server' | 'game' | 'level';

/** Вид файла по имени и началу. */
export function q2Kind(name: string, head: Uint8Array): Q2Kind | null {
  const n = name.replace(/^.*[\\/]/, '').toLowerCase();
  const dv = new DataView(head.buffer, head.byteOffset, head.byteLength);
  if (n === 'server.ssv') return 'server';
  if (n === 'game.ssv' && head.length >= 16 && /^[A-Z][a-z]{2} [ \d]\d \d{4}$/.test(cstr(head, 0, 16))) return 'game';
  if (/\.sav$/.test(n) && head.length >= 8 && dv.getInt32(0, true) === SZ.edict) return 'level';
  return null;
}

export function parseQ2Server(b: Uint8Array): Q2Server {
  const cvars: Q2Server['cvars'] = [];
  for (let p = 160; p + 256 <= b.length; p += 256) cvars.push({ name: cstr(b, p, 128), value: cstr(b, p + 128, 128), at: p + 128 });
  return { comment: cstr(b, 0, 32), mapcmd: cstr(b, 32, 128), cvars };
}

export function parseQ2Game(b: Uint8Array): Q2Game {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const at = 16;
  if (b.length < at + SZ.game) throw new Error('Quake II: game.ssv короче game_locals_t');
  const maxclients = dv.getInt32(at + GAME.maxclients, true);
  if (maxclients < 1 || maxclients > 256) throw new Error(`Quake II: maxclients = ${maxclients}`);
  const clients: Q2Client[] = [];
  for (let i = 0, p = at + SZ.game; i < maxclients && p + SZ.client <= b.length; i++, p += SZ.client) clients.push({ at: p, pers: p + CLIENT.pers });
  if (b.length !== at + SZ.game + maxclients * SZ.client) throw new Error(`Quake II: размер game.ssv ${b.length}, ожидается ${at + SZ.game + maxclients * SZ.client} (другая сборка gamex86?)`);
  return { date: cstr(b, 0, 16), at, clients, maxclients };
}

export function parseQ2Level(b: Uint8Array): Q2Level {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (dv.getInt32(0, true) !== SZ.edict) throw new Error(`Quake II: sizeof(edict_t) в файле ${dv.getInt32(0, true)}, ожидается ${SZ.edict}`);
  const at = 8;
  let p = at + SZ.level;
  const clen = dv.getInt32(at + LEVEL.changemap, true);
  const changemap = clen > 0 ? cstr(b, p, clen) : '';
  p += Math.max(0, clen);
  const edicts: Q2Edict[] = [];
  for (;;) {
    if (p + 4 > b.length) throw new Error('Quake II: нет конца списка edict');
    const index = dv.getInt32(p, true);
    p += 4;
    if (index === -1) break;
    if (index < 0 || index > 8192 || p + SZ.edict > b.length) throw new Error(`Quake II: плохой номер edict ${index}`);
    const e = p;
    p += SZ.edict;
    const strings: Record<string, string> = {};
    for (const [name, off] of EDICT_STRINGS) {
      const len = dv.getInt32(e + off, true);
      if (len < 0 || p + len > b.length) throw new Error(`Quake II: строка ${name} edict ${index} выходит за файл`);
      if (len) { strings[name] = cstr(b, p, len); p += len; }
    }
    edicts.push({ index, at: e, strings });
  }
  return { at, changemap, edicts };
}
