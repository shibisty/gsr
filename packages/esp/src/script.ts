// Байт-код скриптов Gamebryo/Creation (Fallout 3 / New Vegas, SCDA). Разобран по результат-скриптам стадий
// заданий New Vegas (сверка с исходником SCTX).
//
// Оператор: код u16 | длина u16 | данные. Особые коды:
//   0x15 set:     длина | цель (r idx, затем s/f idx — переменная другого скрипта; или s/f idx — своя) | u16 длина выражения | выражение
//   0x16 if, 0x18 elseif: длина | u16 переход | u16 длина выражения | выражение;  0x17 else; 0x19 endif; 0x1E return
//   0x1C ref:     u16 номер ссылки — вызов следующей функции на этой ссылке («Ref.Enable»), без длины
//   ≥ 0x1000 функция: длина | [u16 число параметров | параметры: r u16 ссылка, n i32, z f64, s/f u16 переменная, …]
// Выражение — обратная польская запись, лексемы через пробел: числа текстом, операторы, X функция (как выше),
// r u16 ссылка (дальше s/f переменная или X функция), s/f u16 своя переменная, G u16 глобальная.

export type ScriptArg =
  | { t: 'ref'; ref: number }
  | { t: 'int'; v: number }
  | { t: 'float'; v: number }
  | { t: 'var'; ref?: number; index: number }
  | { t: 'global'; ref: number }
  | { t: 'raw'; bytes: Uint8Array };

export interface ScriptCall { op: number; ref?: number; args: ScriptArg[] }

export type ScriptToken =
  | { t: 'num'; v: number }
  | { t: 'op'; v: string }
  | { t: 'call'; call: ScriptCall }
  | { t: 'var'; ref?: number; index: number }
  | { t: 'global'; ref: number }
  | { t: 'ref'; ref: number };

export type ScriptStmt =
  | { k: 'set'; ref?: number; index: number; expr: ScriptToken[] }
  | { k: 'setGlobal'; ref: number; expr: ScriptToken[] }
  | { k: 'if' | 'elseif'; expr: ScriptToken[] }
  | { k: 'else' | 'endif' | 'return' }
  | { k: 'call'; call: ScriptCall }
  | { k: 'other'; op: number };

class R {
  p = 0;
  readonly dv: DataView;
  constructor(readonly b: Uint8Array, start = 0, readonly end = b.length) { this.p = start; this.dv = new DataView(b.buffer, b.byteOffset, b.byteLength); }
  u8(): number { if (this.p >= this.end) throw new Error('eof'); return this.b[this.p++]!; }
  u16(): number { if (this.p + 2 > this.end) throw new Error('eof'); const v = this.dv.getUint16(this.p, true); this.p += 2; return v; }
  i32(): number { if (this.p + 4 > this.end) throw new Error('eof'); const v = this.dv.getInt32(this.p, true); this.p += 4; return v; }
  f64(): number { if (this.p + 8 > this.end) throw new Error('eof'); const v = this.dv.getFloat64(this.p, true); this.p += 8; return v; }
  get left(): number { return this.end - this.p; }
}

function readArgs(r: R, n: number): ScriptArg[] {
  const out: ScriptArg[] = [];
  for (let i = 0; i < n && r.left > 0; i++) {
    const c = r.b[r.p]!;
    if (c === 0x72) { r.p++; out.push({ t: 'ref', ref: r.u16() }); }
    else if (c === 0x6e) { r.p++; out.push({ t: 'int', v: r.i32() }); }
    else if (c === 0x7a) { r.p++; out.push({ t: 'float', v: r.f64() }); }
    else if (c === 0x73 || c === 0x66) { r.p++; out.push({ t: 'var', index: r.u16() }); }
    else if (c === 0x47) { r.p++; out.push({ t: 'global', ref: r.u16() }); }
    else { out.push({ t: 'raw', bytes: r.b.slice(r.p, r.end) }); r.p = r.end; break; }
  }
  return out;
}

function readCall(r: R, op: number, ref?: number): ScriptCall {
  const len = r.u16(), end = r.p + len;
  const sub = new R(r.b, r.p, end);
  const args = len >= 2 ? readArgs(sub, sub.u16()) : [];
  r.p = end;
  return ref === undefined ? { op, args } : { op, ref, args };
}

const isNumChar = (c: number) => (c >= 0x30 && c <= 0x39) || c === 0x2e;

export function readExpr(b: Uint8Array, start: number, end: number): ScriptToken[] {
  const r = new R(b, start, end), out: ScriptToken[] = [];
  while (r.p < end) {
    const c = b[r.p]!;
    if (c === 0x20) { r.p++; continue; }
    if (isNumChar(c) || (c === 0x2d && r.p + 1 < end && isNumChar(b[r.p + 1]!))) {
      let s = '';
      while (r.p < end && b[r.p] !== 0x20) s += String.fromCharCode(b[r.p++]!);
      out.push({ t: 'num', v: Number(s) });
    } else if (c === 0x58) { r.p++; const op = r.u16(); out.push({ t: 'call', call: readCall(r, op) }); }
    else if (c === 0x72) {
      r.p++; const ref = r.u16(), nx = b[r.p];
      if (nx === 0x73 || nx === 0x66) { r.p++; out.push({ t: 'var', ref, index: r.u16() }); }
      else if (nx === 0x58) { r.p++; const op = r.u16(); out.push({ t: 'call', call: readCall(r, op, ref) }); }
      else out.push({ t: 'ref', ref });
    } else if (c === 0x73 || c === 0x66) { r.p++; out.push({ t: 'var', index: r.u16() }); }
    else if (c === 0x47) { r.p++; out.push({ t: 'global', ref: r.u16() }); }
    else {
      let s = '';
      while (r.p < end && b[r.p] !== 0x20) s += String.fromCharCode(b[r.p++]!);
      out.push({ t: 'op', v: s });
    }
  }
  return out;
}

/** Разобрать байт-код; бросает ошибку, если формат не сошёлся. */
export function readScript(b: Uint8Array): ScriptStmt[] {
  const r = new R(b), out: ScriptStmt[] = [];
  let ref: number | undefined;
  while (r.left > 0) {
    const op = r.u16();
    if (op === 0x1c) { ref = r.u16(); continue; }
    if (op >= 0x1000) { out.push({ k: 'call', call: readCall(r, op, ref) }); ref = undefined; continue; }
    const len = r.u16(), end = r.p + len;
    if (op === 0x15) {
      const s = new R(b, r.p, end);
      let tref: number | undefined;
      if (b[s.p] === 0x47) { s.p++; const g = s.u16(), el = s.u16(); out.push({ k: 'setGlobal', ref: g, expr: readExpr(b, s.p, s.p + el) }); r.p = end; ref = undefined; continue; }
      if (b[s.p] === 0x72) { s.p++; tref = s.u16(); }
      const vt = s.u8();
      if (vt !== 0x73 && vt !== 0x66) throw new Error('set target');
      const index = s.u16(), el = s.u16();
      out.push({ k: 'set', ...(tref !== undefined ? { ref: tref } : {}), index, expr: readExpr(b, s.p, s.p + el) });
    } else if (op === 0x16 || op === 0x18) {
      const s = new R(b, r.p, end); s.u16(); const el = s.u16();
      out.push({ k: op === 0x16 ? 'if' : 'elseif', expr: readExpr(b, s.p, s.p + el) });
    } else if (op === 0x17) out.push({ k: 'else' });
    else if (op === 0x19) out.push({ k: 'endif' });
    else if (op === 0x1e) out.push({ k: 'return' });
    else out.push({ k: 'other', op });
    r.p = end; ref = undefined;
  }
  return out;
}
