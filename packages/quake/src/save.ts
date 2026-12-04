// Сейв Quake (.sav) — текст, как его пишет Host_Savegame_f (WinQuake host_cmd.c):
//   версия (5), комментарий (39 символов: название уровня, «kills:  n/  m», пробелы заменены на «_»),
//   16 spawn_parms (%f), сложность, имя карты, время сервера (%f), 64 строки световых стилей,
//   затем блок глобальных переменных QuakeC { "имя" "значение" … } и блоки всех edict по номерам
//   (0 — worldspawn, 1 — игрок; свободный edict — пустой блок). Поля с нулевым значением не пишутся.
// Значения — PR_UglyValueString: float %f, вектор «%f %f %f», entity — номер edict, функция и поле — имена.
// Текст читается побайтно (latin1): смещения в тексте — смещения в файле, правка меняет только значения.

export interface QPair { key: string; value: string; /** Положение значения (без кавычек). */ at: [number, number] }
export interface QBlock { index: number; pairs: QPair[]; /** Положение открывающей «{». */ open: number; /** Положение закрывающей «}». */ close: number; free: boolean }
export interface QLine { text: string; at: [number, number] }

export interface QuakeSave {
  text: string;
  version: number;
  comment: QLine;
  parms: QLine[];
  skill: QLine;
  map: QLine;
  time: QLine;
  lightstyles: QLine[];
  globals: QBlock;
  edicts: QBlock[];
}

export const latin1 = (b: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
};
export const latin1Bytes = (s: string): Uint8Array => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff);

/** Похоже ли на сейв Quake: первая строка — номер версии, затем комментарий. */
export function quakeSniff(head: Uint8Array): boolean {
  const t = latin1(head.subarray(0, 256));
  return /^\s*5\r?\n[^\n]{1,64}\r?\n\s*-?\d+(\.\d+)?\r?\n/.test(t);
}

export function parseQuakeSave(bytes: Uint8Array): QuakeSave {
  const text = latin1(bytes);
  let pos = 0;
  const line = (): QLine => {
    if (pos >= text.length) throw new Error('Quake: файл оборвался в заголовке');
    let e = text.indexOf('\n', pos);
    if (e < 0) e = text.length;
    const end = text[e - 1] === '\r' ? e - 1 : e;
    const l = { text: text.slice(pos, end), at: [pos, end] as [number, number] };
    pos = e + 1;
    return l;
  };
  const version = Number(line().text.trim());
  if (version !== 5) throw new Error(`Quake: версия сейва ${version}, ожидается 5`);
  const comment = line();
  const parms = Array.from({ length: 16 }, line);
  const skill = line(), map = line(), time = line();
  const lightstyles = Array.from({ length: 64 }, line);

  // COM_Parse: пробелы, комментарии //, строки в кавычках, одиночные { } ( ) ' :
  const token = (): { s: string; at: [number, number] } | null => {
    for (;;) {
      while (pos < text.length && text.charCodeAt(pos) <= 32) pos++;
      if (pos >= text.length) return null;
      if (text[pos] === '/' && text[pos + 1] === '/') { const e = text.indexOf('\n', pos); pos = e < 0 ? text.length : e; continue; }
      break;
    }
    if (text[pos] === '"') {
      const s = pos + 1, e = text.indexOf('"', s);
      const end = e < 0 ? text.length : e;
      pos = end + 1;
      return { s: text.slice(s, end), at: [s, end] };
    }
    if ('{}()\':'.includes(text[pos]!)) { const at: [number, number] = [pos, pos + 1]; return { s: text[pos++]!, at }; }
    const s = pos;
    while (pos < text.length && text.charCodeAt(pos) > 32 && !'{}()\':'.includes(text[pos]!)) pos++;
    return { s: text.slice(s, pos), at: [s, pos] };
  };
  const block = (index: number): QBlock | null => {
    const open = token();
    if (!open) return null;
    if (open.s !== '{') throw new Error(`Quake: ожидалась «{» (смещение ${open.at[0]})`);
    const pairs: QPair[] = [];
    for (;;) {
      const k = token();
      if (!k) throw new Error('Quake: блок не закрыт');
      if (k.s === '}') return { index, pairs, open: open.at[0], close: k.at[0], free: pairs.length === 0 };
      const v = token();
      if (!v || v.s === '}') throw new Error(`Quake: у поля ${k.s} нет значения`);
      pairs.push({ key: k.s, value: v.s, at: v.at });
    }
  };
  const globals = block(-1);
  if (!globals) throw new Error('Quake: нет блока глобальных переменных');
  const edicts: QBlock[] = [];
  for (let b: QBlock | null; (b = block(edicts.length));) edicts.push(b);
  return { text, version, comment, parms, skill, map, time, lightstyles, globals, edicts };
}

export const qget = (b: QBlock | undefined, key: string): string | undefined => b?.pairs.find((p) => p.key === key)?.value;
export const qnum = (b: QBlock | undefined, key: string, d = 0): number => { const v = qget(b, key); const n = v === undefined ? NaN : Number(v); return Number.isFinite(n) ? n : d; };
export const qvec = (b: QBlock | undefined, key: string): number[] => (qget(b, key) ?? '').trim().split(/\s+/).filter(Boolean).map(Number);

/** Название уровня из комментария (до «kills:»), «_» → пробел. */
export const commentLevel = (c: string): string => c.replace(/_/g, ' ').replace(/kills:.*$/, '').trim();
export const commentKills = (c: string): string => (c.replace(/_/g, ' ').match(/kills:\s*(\d+)\s*\/\s*(\d+)/)?.slice(1, 3).join(' / ')) ?? '';

/** Правка: замена значений и строк, добавление полей в блок перед «}». */
export class QuakeEditor {
  private readonly subs: { at: [number, number]; s: string }[] = [];
  constructor(private readonly save: QuakeSave) {}
  setLine(l: QLine, s: string): void { this.subs.push({ at: l.at, s }); }
  /** Значение поля блока; нет поля — дописать «"key" "value"» перед закрывающей скобкой. */
  setField(b: QBlock, key: string, value: string): void {
    const p = b.pairs.find((x) => x.key === key);
    if (p) this.subs.push({ at: p.at, s: value.replace(/"/g, "'") });
    else this.subs.push({ at: [b.close, b.close], s: `"${key}" "${value.replace(/"/g, "'")}"\n` });
  }
  /** Освободить edict: пустой блок «{\n}» (ED_ParseEdict помечает его свободным); прочие правки блока отбрасываются. */
  clearBlock(b: QBlock): void { this.clears.push([b.open + 1, b.close]); }
  private readonly clears: [number, number][] = [];
  build(): Uint8Array {
    const t = this.save.text;
    const inside = (at: [number, number]) => this.clears.some(([a, b]) => at[0] >= a && at[1] <= b);
    const list = [...this.subs.filter((x) => !inside(x.at)), ...this.clears.map((at) => ({ at, s: '\n' }))].sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1]);
    let out = '', pos = 0;
    for (const { at, s } of list) { out += t.slice(pos, at[0]) + s; pos = Math.max(pos, at[1]); }
    return latin1Bytes(out + t.slice(pos));
  }
}

/** %f как в C. */
export const f6 = (n: number): string => (Object.is(n, -0) ? 0 : n).toFixed(6);
