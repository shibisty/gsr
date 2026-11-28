// Глобальные переменные Python (G.*) в разделе Python сохранения: словарь в pickle протокола 0
// ("(dp1\nS'ключ'\np2\nI1\ns…s."). Читаем и пишем только такие плоские словари (строки, целые, дробные, None).

export type PyValue = number | string | null | { float: number };
export type PyDict = [string, PyValue][];

const latin1 = new TextDecoder('latin1');

function unrepr(s: string): string {
  // строка Python в одинарных или двойных кавычках
  const q = s[0], body = s.slice(1, -1);
  if ((q !== "'" && q !== '"') || s[s.length - 1] !== q) throw new Error(`pickle: строка ${s}`);
  return body.replace(/\\(x[0-9a-fA-F]{2}|[\\'"nrt])/g, (_, e: string) => (e[0] === 'x' ? String.fromCharCode(parseInt(e.slice(1), 16)) : ({ n: '\n', r: '\r', t: '\t' } as Record<string, string>)[e] ?? e));
}
function repr(s: string): string {
  let o = "'";
  for (const c of s) {
    const k = c.charCodeAt(0);
    if (c === '\\') o += '\\\\'; else if (c === "'") o += "\\'"; else if (c === '\n') o += '\\n'; else if (c === '\r') o += '\\r'; else if (c === '\t') o += '\\t';
    else if (k < 32 || k > 126) o += '\\x' + k.toString(16).padStart(2, '0'); else o += c;
  }
  return o + "'";
}

/** Разобрать словарь; null — не плоский словарь протокола 0. */
export function readPyDict(u8: Uint8Array): PyDict | null {
  const s = latin1.decode(u8), out: PyDict = [];
  let p = 0;
  const line = () => { const e = s.indexOf('\n', p); if (e < 0) throw new Error('pickle: нет конца строки'); const v = s.slice(p, e); p = e + 1; return v; };
  try {
    if (s[p++] !== '(' || s[p++] !== 'd') return null;
    if (s[p] === 'p') { p++; line(); }
    const memo: PyValue[] = [];
    let key: string | null = null;
    for (;;) {
      const op = s[p++];
      let v: PyValue | undefined;
      if (op === 'S') v = unrepr(line());
      else if (op === 'I') { const t = line(); v = t === '00' ? 0 : t === '01' ? 1 : parseInt(t, 10); }
      else if (op === 'L') v = parseInt(line().replace(/L$/, ''), 10);
      else if (op === 'F') v = { float: parseFloat(line()) };
      else if (op === 'N') v = null;
      else if (op === 'p') { const t = line(); void t; continue; }
      else if (op === 'g') { v = memo[parseInt(line(), 10)] ?? null; }
      else if (op === 's') { continue; }
      else if (op === '.') break;
      else return null;
      if (key === null) { if (typeof v !== 'string') return null; key = v; }
      else { out.push([key, v]); key = null; }
      memo.push(v);
    }
    return p === s.length ? out : null;
  } catch { return null; }
}

/** Записать словарь так же, как Python 2 (cPickle, протокол 0): строки и ключи запоминаются (pN), числа — нет. */
export function writePyDict(d: PyDict): Uint8Array {
  let o = '(dp1\n', n = 2;
  const val = (v: PyValue) => {
    if (typeof v === 'string') { o += `S${repr(v)}\np${n++}\n`; }
    else if (typeof v === 'number') o += `I${v}\n`;
    else if (v === null) o += 'N';
    else o += `F${v.float}\n`;
  };
  for (const [k, v] of d) { val(k); val(v); o += 's'; }
  o += '.';
  return Uint8Array.from(o, (c) => c.charCodeAt(0) & 255);
}
