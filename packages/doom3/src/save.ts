// Сейвы движка id Tech 4.
// Doom 3 и Resurrection of Evil (.save, idSessionLocal::SaveGame, framework/Session.cpp):
//   имя игры (int длина + текст, «DOOM 3»), версия сейва (int, 17), карта (строка),
//   persistentPlayerInfo для MAX_ASYNC_CLIENTS = 32 клиентов (idDict: int число пар, ключ и значение — строки до нуля),
//   затем состояние игры (idGameLocal::SaveGame): номер сборки, список объектов (int число, имена классов строками),
//   дальше программа скриптов и все объекты подряд без размеров — их без кода каждого класса не пропустить.
// Рядом лежат <имя>.txt (описание и название карты в кавычках) и <имя>.tga (снимок).
// DOOM 3: BFG Edition (папка GAME-…: gamedata.save, gamedata.strings, game.details) — см. bfg.ts.

export interface D3Dict { pairs: [string, string][] }
export interface D3Save {
  game: string;
  version: number;
  map: string;
  players: D3Dict[];
  build: number;
  objects: string[];
  /** Где кончился разобранный заголовок (дальше — программа скриптов и объекты). */
  end: number;
}

export const dget = (d: D3Dict | undefined, k: string): string | undefined => d?.pairs.find((p) => p[0] === k)?.[1];

export class Reader {
  p = 0;
  readonly dv: DataView;
  constructor(readonly b: Uint8Array) { this.dv = new DataView(b.buffer, b.byteOffset, b.byteLength); }
  need(n: number): void { if (this.p + n > this.b.length) throw new Error('id Tech 4: файл оборвался'); }
  i32(): number { this.need(4); const v = this.dv.getInt32(this.p, true); this.p += 4; return v; }
  u8(): number { this.need(1); return this.b[this.p++]!; }
  /** int длина + байты (idFile::WriteString). */
  lstr(max = 4096): string {
    const n = this.i32();
    if (n < 0 || n > max) throw new Error(`id Tech 4: длина строки ${n}`);
    this.need(n);
    let s = '';
    for (let i = 0; i < n; i++) s += String.fromCharCode(this.b[this.p + i]!);
    this.p += n;
    return s;
  }
  /** Строка до нуля (static WriteString в idDict). */
  zstr(max = 4096): string {
    let s = '';
    for (let i = 0; ; i++) {
      this.need(1);
      const c = this.b[this.p++]!;
      if (!c) return s;
      if (i >= max) throw new Error('id Tech 4: слишком длинная строка');
      s += String.fromCharCode(c);
    }
  }
  /** idDict::WriteToFileHandle. */
  dict(): D3Dict {
    const n = this.i32();
    if (n < 0 || n > 100000) throw new Error(`id Tech 4: в словаре ${n} пар`);
    const pairs: [string, string][] = [];
    for (let i = 0; i < n; i++) pairs.push([this.zstr(), this.zstr()]);
    return { pairs };
  }
}

const CLASS = /^[A-Za-z_][\w:]*$/;

/** Похоже ли на .save id Tech 4: строка имени игры печатными символами, затем номер версии. */
export function d3Sniff(head: Uint8Array): string | null {
  if (head.length < 12) return null;
  const dv = new DataView(head.buffer, head.byteOffset, head.byteLength);
  const n = dv.getInt32(0, true);
  if (n < 2 || n > 64 || 4 + n + 4 > head.length) return null;
  let s = '';
  for (let i = 0; i < n; i++) { const c = head[4 + i]!; if (c < 32 || c > 126) return null; s += String.fromCharCode(c); }
  return s;
}

/** Разобрать заголовок. clients — число словарей persistentPlayerInfo; если не задано, подбирается
 *  (у Quake 4 оно может отличаться): берётся то, после которого идёт правдоподобный список объектов. */
export function parseD3Save(bytes: Uint8Array, clients?: number): D3Save {
  const r = new Reader(bytes);
  const game = r.lstr(64);
  const version = r.i32();
  const map = r.lstr(256);
  const start = r.p;
  const tryN = clients ? [clients] : [32, 16, 8, 4, 2, 1, 64];
  for (const n of tryN) {
    r.p = start;
    try {
      const players: D3Dict[] = [];
      for (let i = 0; i < n; i++) players.push(r.dict());
      const build = r.i32();
      const count = r.i32();
      if (count < 1 || count > 100000) continue;
      const objects: string[] = [];
      for (let i = 0; i < count; i++) {
        const s = r.lstr(128);
        if (!CLASS.test(s)) throw new Error('класс');
        objects.push(s);
      }
      return { game, version, map, players, build, objects, end: r.p };
    } catch { /* следующее число клиентов */ }
  }
  throw new Error('id Tech 4: не удалось разобрать сведения об игроках и список объектов');
}

/** <имя>.txt рядом с .save: строки в кавычках — описание, карта. */
export function parseD3Description(text: string): string[] {
  return [...text.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]!.replace(/\\(.)/g, '$1'));
}
