// Синтетические сейвы игр id Software по исходникам движков.

const f = (n: number) => n.toFixed(6);

/** Quake .sav v5 (Host_Savegame_f): заголовок, глобальные переменные, edict. */
export function quakeSaveText(o: { health?: number; items?: number; skill?: number; world?: boolean } = {}): string {
  const comment = 'the Slipgate Complex'.padEnd(22, ' ') + 'kills:  3/ 15';
  const out = ['5', comment.padEnd(39, ' ').replace(/ /g, '_')];
  const parms = [4096 + 1 + 256, 100, 0, 25, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const p of parms) out.push(f(p));
  out.push(String(o.skill ?? 1), 'e1m1', f(123.4));
  for (let i = 0; i < 64; i++) out.push(i === 1 ? 'mmnmmommommnonmmonqnmmo' : 'm');
  const block = (pairs: [string, string][]) => ['{', ...pairs.map(([k, v]) => `"${k}" "${v}"`), '}'];
  out.push(...block([['self', '0'], ['total_secrets', f(6)], ['found_secrets', f(1)], ['total_monsters', f(15)], ['killed_monsters', f(3)], ['serverflags', f(2)], ['mapname', 'e1m1']]));
  out.push(...block([['modelindex', f(1)], ['model', 'maps/e1m1.bsp'], ['classname', 'worldspawn'], ['message', 'the Slipgate Complex']]));
  out.push(...block([
    ['modelindex', f(2)], ['origin', '480.000000 -352.000000 88.000000'], ['angles', '0.000000 90.000000 0.000000'], ['classname', 'player'],
    ['health', f(o.health ?? 87)], ['frags', f(0)], ['weapon', f(1)], ['weaponmodel', 'progs/v_shot.mdl'], ['ammo_shells', f(22)], ['ammo_nails', f(30)],
    ['items', f(o.items ?? 4096 + 1 + 4 + 256 + 512 + 131072)], ['takedamage', f(2)], ['armorvalue', f(45)], ['armortype', f(0.3)], ['netname', 'player'], ['think', 'player_run'],
  ]));
  out.push('{', '}');
  out.push(...block([['origin', '544.000000 -96.000000 64.000000'], ['classname', 'monster_army'], ['health', f(30)], ['model', 'progs/soldier.mdl'], ['think', 'army_stand1'], ['enemy', '0']]));
  out.push(...block([['origin', '0.000000 0.000000 0.000000'], ['classname', 'func_door'], ['targetname', 't1'], ['model', '*3']]));
  if (o.world) {
    // 5: ключ, 6–7: запертая дверь из двух створок (owner 6), 8: переход
    out.push(...block([['origin', '100.000000 200.000000 24.031250'], ['absmin', '83.000000 183.000000 -0.968750'], ['absmax', '117.000000 217.000000 56.031250'], ['classname', 'item_key2'], ['mins', '-16.000000 -16.000000 -24.000000'], ['items', f(262144)], ['target', 't9']]));
    out.push(...block([['absmin', '-1.000000 -1.000000 -1.000000'], ['absmax', '65.000000 9.000000 113.000000'], ['classname', 'door'], ['model', '*4'], ['items', f(262144)], ['owner', '6']]));
    out.push(...block([['absmin', '63.000000 -1.000000 -1.000000'], ['absmax', '129.000000 9.000000 113.000000'], ['classname', 'door'], ['model', '*5'], ['items', f(262144)], ['owner', '6']]));
    out.push(...block([['absmin', '-1.000000 -1.000000 -1.000000'], ['absmax', '33.000000 33.000000 65.000000'], ['classname', 'trigger_changelevel'], ['map', 'e1m2']]));
  }
  return out.join('\n') + '\n';
}
export const quakeSave = (o?: Parameters<typeof quakeSaveText>[0]): Uint8Array => new TextEncoder().encode(quakeSaveText(o));

/** Doom .dsg v1.9 (G_DoSaveGame, p_saveg.c): упакованные структуры DOS-версии. */
export function doomSave(o: { episode?: number; map?: number; health?: number; mobjs?: { type: number; health: number; flags: number; player?: number; x?: number; y?: number }[]; ssg?: boolean; world?: Uint8Array } = {}): Uint8Array {
  const b: number[] = [];
  const str = (s: string, n: number) => { for (let i = 0; i < n; i++) b.push(i < s.length ? s.charCodeAt(i) : 0); };
  const pad = () => { while (b.length & 3) b.push(0); };
  const i32 = (v: number) => { b.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255); };
  const i16 = (v: number) => { b.push(v & 255, (v >> 8) & 255); };
  str('hangar run', 24); str('version 109', 16);
  b.push(2, o.episode ?? 1, o.map ?? 1, 1, 0, 0, 0);
  const lt = 35 * 125; b.push((lt >> 16) & 255, (lt >> 8) & 255, lt & 255);
  pad();
  const pl = new Array(70).fill(0) as number[];
  pl[8] = o.health ?? 87; pl[9] = 50; pl[10] = 1; // health, armorpoints, armortype
  pl[30 + 0] = 1; pl[30 + 1] = 1; pl[30 + 2] = 1; pl[30 + 8] = o.ssg ? 1 : 0; // weaponowned
  pl[39] = 60; pl[40] = 12; pl[41] = 0; pl[42] = 3; // ammo
  pl[43] = 200; pl[44] = 50; pl[45] = 300; pl[46] = 50; // maxammo
  pl[17] = 1; // cards[0]
  pl[28] = 2; // readyweapon
  pl[51] = 5; pl[52] = 7; pl[53] = 1; // kills items secrets
  pl[11 + 1] = 1; // berserk
  for (const v of pl) i32(v);
  // мир: сектора и линии (короткие числа, много нулей и единиц)
  if (o.world) for (const x of o.world) b.push(x);
  else for (let i = 0; i < 400; i++) i16([0, 1, 128, -64, 160, 0, 7, 1, 0, 3][i % 10]!);
  const mobjs = o.mobjs ?? [
    { type: 0, health: o.health ?? 87, flags: 0x2 | 0x4 | 0x400, player: 1, x: 1056 },
    { type: 11, health: 60, flags: 0x400000 | 0x4 | 0x2, x: 1200 },
    { type: 11, health: -5, flags: 0x400000 | 0x100000, x: 1300 },
    { type: 1, health: 20, flags: 0x400000 | 0x4, x: 900 },
    { type: 63, health: 1000, flags: 0x1 | 0x800000, x: 700 },
  ];
  for (const m of mobjs) {
    b.push(1); pad();
    const s = b.length;
    for (let i = 0; i < 154; i++) b.push(0);
    const put = (off: number, v: number) => { b[s + off] = v & 255; b[s + off + 1] = (v >> 8) & 255; b[s + off + 2] = (v >> 16) & 255; b[s + off + 3] = (v >>> 24) & 255; };
    put(12, (m.x ?? 0) * 65536); put(16, (m.y ?? -3200) * 65536); put(20, 0); put(32, 0x40000000);
    put(36, 3); put(88, m.type); put(100, 149); put(104, m.flags); put(108, m.health); put(132, m.player ?? 0);
    b[s + 146] = m.type === 0 ? 1 : 9;
  }
  b.push(0);
  b.push(1); pad(); { const s = b.length; for (let i = 0; i < 40; i++) b.push(0); b[s + 16] = 12; } // door, sector 12
  b.push(6); pad(); { const s = b.length; for (let i = 0; i < 28; i++) b.push(0); b[s + 12] = 4; } // glow, sector 4
  b.push(7, 0x1d);
  return Uint8Array.from(b);
}

/** Wolfenstein 3D SAVEGAM?.WL6 (SaveTheGame): 16-битные структуры, контрольная сумма. */
export function wolfSave(o: { health?: number; spear?: boolean; checksum?: boolean } = {}): Uint8Array {
  const nlr = o.spear ? 20 : 8;
  const objs = 4;
  const size = 32 + 66 + 10 * nlr + 4096 + 8192 + 37 * 37 + 74 + 58 * (objs + 1) + 2 + 3200 + 128 + 576 + 10 + 4;
  const b = new Uint8Array(size), dv = new DataView(b.buffer);
  'E1 cellblock'.split('').forEach((c, i) => (b[i] = c.charCodeAt(0)));
  const g = 32;
  dv.setInt16(g, 2, true); dv.setInt16(g + 2, 2, true); dv.setInt32(g + 8, 12300, true); dv.setInt32(g + 12, 40000, true);
  dv.setInt16(g + 16, 3, true); dv.setInt16(g + 18, o.health ?? 64, true); dv.setInt16(g + 20, 42, true); dv.setInt16(g + 22, 1, true);
  dv.setInt16(g + 24, 2, true); dv.setInt16(g + 26, 2, true); dv.setInt16(g + 28, 2, true);
  dv.setInt16(g + 38, 0, true); dv.setInt16(g + 40, 1, true); dv.setInt16(g + 42, 5, true); dv.setInt16(g + 44, 12, true);
  dv.setInt16(g + 46, 4, true); dv.setInt16(g + 48, 20, true); dv.setInt16(g + 50, 30, true); dv.setInt32(g + 52, 70 * 95, true);
  let p = g + 66;
  dv.setInt16(p, 100, true); dv.setInt16(p + 2, 50, true); dv.setInt16(p + 4, 80, true); dv.setInt32(p + 6, 125, true);
  p += 10 * nlr;
  for (let i = 0; i < 4096; i++) b[p + i] = i % 64 === 0 || i < 64 ? 1 : 107;
  p += 4096 + 8192 + 37 * 37 + 74;
  const obj = (cls: number, hp: number, tx: number, ty: number, flags: number, active = 1) => {
    dv.setInt16(p, active, true); dv.setInt16(p + 4, cls, true); b[p + 8] = flags;
    dv.setInt32(p + 15, tx * 65536 + 32768, true); dv.setInt32(p + 19, ty * 65536 + 32768, true);
    dv.setUint16(p + 23, tx, true); dv.setUint16(p + 25, ty, true); dv.setInt16(p + 42, hp, true);
    p += 58;
  };
  obj(1, 0, 29, 57, 0); obj(3, 25, 30, 40, 1); obj(3, 0, 31, 41, 0); obj(6, 1, 20, 20, 1); obj(0, 0, 0, 0, 0, -1);
  p += 2;
  const stat = (i: number, tx: number, ty: number, shape: number, item: number) => { const s = p + i * 8; b[s] = tx; b[s + 1] = ty; dv.setInt16(s + 4, shape, true); b[s + 7] = item; };
  for (let i = 0; i < 400; i++) dv.setInt16(p + i * 8 + 4, -1, true);
  stat(0, 10, 10, 30, 9); stat(1, 11, 10, 31, 12); stat(2, 12, 12, 20, 13); stat(3, 5, 5, 3, 0);
  p += 3200 + 128;
  b[p] = 30; b[p + 1] = 45; b[p + 4] = 0; dv.setInt16(p + 5, 1, true);
  p += 576 + 10;
  if (o.checksum !== false) {
    const chunks: [number, number][] = [[32, 66], [98, 10 * nlr], [98 + 10 * nlr, 4096], [98 + 10 * nlr + 4096, 8192]];
    let q = 98 + 10 * nlr + 4096 + 8192 + 37 * 37 + 74 + 58 * (objs + 1);
    chunks.push([q, 2]); q += 2; chunks.push([q, 3200]); q += 3200; chunks.push([q, 128]); q += 128; chunks.push([q, 576]); q += 576;
    for (let i = 0; i < 5; i++) { chunks.push([q, 2]); q += 2; }
    let c = 0;
    for (const [at, n] of chunks) for (let i = 0; i < n - 1; i++) c = (c + (b[at + i]! ^ b[at + i + 1]!)) | 0;
    dv.setInt32(p, c, true);
  }
  return b;
}

const putStr = (b: Uint8Array, at: number, s: string) => { for (let i = 0; i < s.length; i++) b[at + i] = s.charCodeAt(i); };

/** Quake II 3.20: слот сохранения (server.ssv, game.ssv, <карта>.sav) по g_save.c и sv_ccmds.c. */
export function quake2Slot(): { server: Uint8Array; game: Uint8Array; level: Uint8Array } {
  const server = new Uint8Array(32 + 128 + 3 * 256);
  putStr(server, 0, '13:05 11/28  Outer Base'); putStr(server, 32, 'base1');
  [['skill', '2'], ['coop', '0'], ['maxclients', '1']].forEach(([n, v], i) => { putStr(server, 160 + i * 256, n!); putStr(server, 160 + i * 256 + 128, v!); });
  const game = new Uint8Array(16 + 1564 + 3804), gdv = new DataView(game.buffer);
  putStr(game, 0, 'Nov 30 1997');
  putStr(game, 16, 'Locate the exit.'); gdv.setInt32(16 + 1544, 1, true); gdv.setInt32(16 + 1548, 1024, true); gdv.setInt32(16 + 1556, 42, true);
  const pers = 16 + 1564 + 188;
  putStr(game, pers + 512, 'Strogg Slayer');
  gdv.setInt32(pers + 536, 80, true); gdv.setInt32(pers + 540, 100, true);
  const inv = (i: number, n: number) => gdv.setInt32(pers + 552 + i * 4, n, true);
  inv(7, 1); inv(8, 1); inv(18, 25); inv(19, 50); inv(3, 1);
  [200, 100, 50, 50, 200, 50].forEach((v, i) => gdv.setInt32(pers + 1576 + i * 4, v, true));
  gdv.setInt32(pers + 1600, 8, true);
  const strs = (e: Record<string, string>) => e;
  const ents: { index: number; health: number; strings: Record<string, string> }[] = [
    { index: 0, health: 0, strings: strs({ classname: 'worldspawn', message: 'Outer Base' }) },
    { index: 1, health: 73, strings: strs({ classname: 'player' }) },
    { index: 5, health: 20, strings: strs({ classname: 'monster_soldier_light', targetname: 't7' }) },
    { index: 9, health: 0, strings: strs({ classname: 'item_health' }) },
  ];
  const order = [['classname', 280], ['model', 268], ['target', 296], ['targetname', 300], ['pathtarget', 312], ['deathtarget', 316], ['killtarget', 304], ['combattarget', 320], ['message', 276], ['team', 308], ['map', 504]] as const;
  const chunks: Uint8Array[] = [];
  const head = new Uint8Array(8 + 304), hdv = new DataView(head.buffer);
  hdv.setInt32(0, 892, true); hdv.setInt32(4, 0x10001000, true);
  hdv.setFloat32(8 + 4, 312.5, true); putStr(head, 8 + 8, 'Outer Base'); putStr(head, 8 + 72, 'base1');
  hdv.setInt32(8 + 268, 3, true); hdv.setInt32(8 + 272, 1, true); hdv.setInt32(8 + 276, 2, true); hdv.setInt32(8 + 284, 14, true); hdv.setInt32(8 + 288, 6, true);
  chunks.push(head);
  for (const e of ents) {
    const idx = new Uint8Array(4); new DataView(idx.buffer).setInt32(0, e.index, true); chunks.push(idx);
    const ed = new Uint8Array(892), edv = new DataView(ed.buffer);
    edv.setFloat32(4, 100 + e.index, true); edv.setInt32(88, 1, true); edv.setInt32(480, e.health, true); edv.setInt32(484, 100, true);
    const mins = e.strings.classname === 'player' || e.strings.classname?.startsWith('monster_') ? [-16, -16, -24] : e.strings.classname === 'item_health' ? [-15, -15, -15] : [0, 0, 0];
    mins.forEach((v, i) => { edv.setFloat32(188 + i * 4, v, true); edv.setFloat32(212 + i * 4, (i ? 0 : 100 + e.index) + v - 1, true); });
    const tail: number[] = [];
    for (const [name, off] of order) { const s = e.strings[name]; if (s) { edv.setInt32(off, s.length + 1, true); for (const c of s) tail.push(c.charCodeAt(0)); tail.push(0); } }
    chunks.push(ed, Uint8Array.from(tail));
  }
  chunks.push(Uint8Array.from([255, 255, 255, 255]));
  const level = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let p = 0; for (const c of chunks) { level.set(c, p); p += c.length; }
  return { server, game, level };
}

const rle = (raw: Uint8Array): number[] => {
  const out: number[] = [];
  let r = 0;
  while (r < raw.length) {
    const zero = raw[r] === 0; let n = 0; const s = r;
    while (r < raw.length && (raw[r] === 0) === zero && n < 127) { r++; n++; }
    if (zero) out.push(n | 0x80); else { out.push(n); for (let k = s; k < r; k++) out.push(raw[k]!); }
  }
  return out;
};

/** RTCW .svg v18 (G_SaveGame); real — как будто другая сборка (RealRTCW): иные размеры gentity_t и gclient_t. */
export function rtcwSave(o: { real?: boolean; health?: number } = {}): Uint8Array {
  const b: number[] = [];
  const i32 = (v: number) => b.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
  const str = (s: string, n: number) => { for (let i = 0; i < n; i++) b.push(i < s.length ? s.charCodeAt(i) : 0); };
  const health = o.health ?? 87;
  i32(18); str('escape1', 64); i32(65000); i32(1_234_000); i32(0);
  const info = `ESCAPE1\nPlaytime:  0h20m34s\nHealth: ${health}`; i32(info.length); str(info, info.length);
  [5, 30, 14, 28, 10, 126, 6, 331, 0].forEach(i32); str('sound/music/m_escape', 64);
  const fog = '0'; i32(fog.length); str(fog, fog.length); i32(2);
  const esize = o.real ? 1800 : 1416, csize = o.real ? 2400 : 2096;
  i32(esize);
  const ent = (idx: number, hp: number, strings: [number, string][]) => {
    const raw = new Uint8Array(esize), dv = new DataView(raw.buffer);
    dv.setInt32(0, idx, true); dv.setInt32(684, 1, true); dv.setInt32(984, hp, true); dv.setFloat32(648, 100 + idx, true);
    for (const [off, s] of strings) dv.setInt32(off, s.length + 1, true);
    i32(idx); const enc = rle(raw); i32(enc.length); b.push(...enc);
    for (const [off, s] of [...strings].sort((a, c) => ORDER.indexOf(a[0]) - ORDER.indexOf(c[0]))) { void off; for (const c of s) b.push(c.charCodeAt(0)); b.push(0); }
  };
  const ORDER = [688, 704, 708, 848, 860, 868, 872, 944, 948, 952, 956, 960, 964, 968, 1100, 1104, 1112, 1124, 1128, 1144, 1148, 1224, 1260, 1264, 1296, 1364, 864];
  ent(0, health, [[688, 'player'], [944, 'ClientThink']]);
  ent(12, 40, [[688, 'ai_soldier'], [1104, 'guard1'], [868, 'guard1'], [944, 'AICast_Think']]);
  ent(13, 0, [[688, 'func_door'], [868, 'door_cell']]);
  i32(-1);
  i32(csize);
  const cl = new Uint8Array(csize), cdv = new DataView(cl.buffer);
  cdv.setFloat32(20, 512, true); cdv.setFloat32(24, -128, true); cdv.setFloat32(28, 24, true);
  cdv.setInt32(164, 2, true); cdv.setInt32(208, health, true); cdv.setInt32(208 + 8, 25, true); cdv.setInt32(208 + 24, 100, true);
  cdv.setInt32(400 + 2 * 4, 64, true); cdv.setInt32(656 + 2 * 4, 8, true); cdv.setInt32(400 + 3 * 4, 32, true); cdv.setInt32(656 + 3 * 4, 32, true);
  cdv.setInt32(980, (1 << 1) | (1 << 2) | (1 << 3), true);
  i32(0); const enc = rle(cl); i32(enc.length); b.push(...enc);
  i32(-1);
  i32(3000); i32(0); const cs = rle(new Uint8Array(3000).fill(1, 0, 10)); i32(cs.length); b.push(...cs); i32(-1);
  return Uint8Array.from(b);
}

/** id Tech 4 .save (Doom 3 / Quake 4): заголовок, словари persistentPlayerInfo, номер сборки, список объектов. */
export function doom3Save(o: { game?: string; clients?: number; player?: [string, string][] } = {}): Uint8Array {
  const b: number[] = [];
  const i32 = (v: number) => b.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
  const ls = (s: string) => { i32(s.length); for (const c of s) b.push(c.charCodeAt(0)); };
  const zs = (s: string) => { for (const c of s) b.push(c.charCodeAt(0)); b.push(0); };
  ls(o.game ?? 'DOOM 3'); i32(17); ls('game/alphalabs1');
  const player = o.player ?? [['armor', '75'], ['ammo_shells', '24'], ['ammo_clip', '60'], ['ammo_bullets', '120'], ['items', '1'], ['item_0 name', 'Security Pass'], ['pdas', '2'], ['pda_0', 'pda_marine'], ['pda_1', 'pda_alpha1'], ['videos', '1'], ['video_0', 'video_welcome'], ['emails', '0'], ['weapon_bits', String(1 | 2 | 4 | 8 | 2048)]];
  for (let i = 0; i < (o.clients ?? 32); i++) {
    const d = i === 0 ? player : [];
    i32(d.length); for (const [k, v] of d) { zs(k); zs(v); }
  }
  i32(1304);
  const objs = ['idWorldspawn', 'idPlayer', 'idAI', 'idAI', 'idDoor', 'idLight', 'idThread'];
  i32(objs.length); for (const s of objs) ls(s);
  for (let i = 0; i < 64; i++) b.push(i * 7 & 255);
  return Uint8Array.from(b);
}

/**
 * Doom Legacy 1.32 (.dsg «version 132»): заголовок, сетевые переменные, игрок, мир-отличия, объекты-отличия.
 * things — объекты со ссылкой на вещь карты (spawn) и, если нужно, своими полями; первым идёт игрок.
 */
export function legacyDoomSave(o: { episode: number; map: number; skill?: number; player: { x: number; y: number; health: number }; spawns: number[]; seen?: number[] }): Uint8Array {
  const b: number[] = [];
  const str = (s: string, n: number) => { for (let i = 0; i < n; i++) b.push(i < s.length ? s.charCodeAt(i) : 0); };
  const u16 = (v: number) => b.push(v & 255, (v >> 8) & 255);
  const i32 = (v: number) => b.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
  str('LEGACY TEST', 24); str('version 132', 16);
  for (const [id, v] of [[0x3266, '32'], [0x34c3, 'Coop'], [0x2b96, 'Yes']] as const) { u16(id); for (const c of v) b.push(c.charCodeAt(0)); b.push(0); }
  b.push(o.skill ?? 2, o.episode, o.map); i32(1); i32(35 * 60); b.push(9);
  // игрок: 6 байт, i32, броня 50, тип 1, оружие 2, ожидаемое 10, 67 нулей
  for (let i = 0; i < 6; i++) b.push(0);
  i32(0x00290000); u16(50); u16(1); b.push(2, 10);
  for (let i = 0; i < 67; i++) b.push(0);
  str('014576328', 9);
  for (const [a, m] of [[50, 200], [8, 50], [0, 300], [2, 50]]) { u16(a!); u16(m!); }
  for (let i = 0; i < 9; i++) b.push(0);
  for (const st of [19, 0]) { u16(st); i32(st ? 1 : 0); i32(0x10000); i32(0x200000); }
  u16(0x7 | 0x800); // кулак, пистолет, дробовик
  u16(0xffff); // секторы без изменений
  for (const l of o.seen ?? []) { u16(l); b.push(1); u16(0x101); }
  u16(0xffff);
  let ptr = 0x01a5c000;
  for (const sp of o.spawns) { b.push(0); i32(0x4001); i32(ptr += 252); u16(sp); i32(1); }
  // игрок: TYPE, POS, HEALTH, EFLAGS, PLAYER
  b.push(0); i32(0xc106); i32(ptr += 252); i32(0); i32(o.player.x * 65536); i32(o.player.y * 65536); i32(0x40000000); i32(o.player.health); i32(1); b.push(0);
  b.push(13); i32(-1); for (let i = 0; i < 26; i++) b.push(0); b.push(0x1d);
  return Uint8Array.from(b);
}
