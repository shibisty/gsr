// LZO1X: распаковка (сейвы S.T.A.L.K.E.R.) и «упаковка без сжатия» — валидный поток из одних литералов, который
// распаковывает любой декодер LZO1X (нужен для записи сейва без настоящего компрессора).

/** Распаковать LZO1X-поток с позиции start ровно в outSize байт. */
export function lzo1x(src: Uint8Array, start: number, outSize: number): Uint8Array {
  const out = new Uint8Array(outSize);
  let ip = start, op = 0, t = 0;
  const rb = (): number => { if (ip >= src.length) throw new Error('LZO: неожиданный конец данных'); return src[ip++]!; };
  const lit = (n: number) => {
    if (ip + n > src.length || op + n > outSize) throw new Error('LZO: литерал выходит за границы');
    out.set(src.subarray(ip, ip + n), op); ip += n; op += n;
  };
  const copy = (dist: number, n: number) => {
    if (dist <= 0 || dist > op || op + n > outSize) throw new Error(`LZO: неверная ссылка (dist ${dist}, выход ${op})`);
    let s = op - dist;
    while (n--) out[op++] = out[s++]!;
  };
  const ext = (base: number) => { let v = 0; while (src[ip] === 0) { v += 255; ip++; } return v + base + rb(); };
  // 0 — цикл, 1 — после первого литерала, 2 — совпадение, 3 — конец совпадения, 4 — следующий литерал
  let state = 0;
  if (src[ip]! > 17) { t = src[ip++]! - 17; if (t < 4) state = 4; else { lit(t); state = 1; } }
  for (;;) {
    if (state === 0) {
      t = rb();
      if (t >= 16) state = 2;
      else { if (t === 0) t = ext(15); lit(t + 3); state = 1; }
    } else if (state === 1) {
      t = rb();
      if (t >= 16) state = 2;
      else { copy(1 + 0x0800 + (t >> 2) + (rb() << 2), 3); state = 3; }
    } else if (state === 2) {
      if (t >= 64) { copy(1 + ((t >> 2) & 7) + (rb() << 3), (t >> 5) + 1); state = 3; }
      else if (t >= 32) {
        t &= 31;
        if (t === 0) t = ext(31);
        const a = rb(), b = rb();
        copy(1 + (a >> 2) + (b << 6), t + 2); state = 3;
      } else if (t >= 16) {
        const base = (t & 8) << 11;
        t &= 7;
        if (t === 0) t = ext(7);
        const a = rb(), b = rb(), d = (a >> 2) + (b << 6);
        if (base + d === 0) { if (op !== outSize) throw new Error(`LZO: конец потока на ${op}, ожидалось ${outSize}`); return out; }
        copy(base + d + 0x4000, t + 2); state = 3;
      } else { copy(1 + (t >> 2) + (rb() << 2), 2); state = 3; }
    } else if (state === 3) {
      t = src[ip - 2]! & 3; state = t === 0 ? 0 : 4;
    } else { lit(t); t = rb(); state = 2; }
  }
}

/** Поток LZO1X из одного литерала и маркера конца. Размер данных — от 4 байт (меньше — дополните сами). */
export function lzo1xStore(data: Uint8Array): Uint8Array {
  const n = data.length;
  if (n < 4) throw new Error('LZO: для записи без сжатия нужно не меньше 4 байт');
  const head: number[] = [];
  if (n <= 238) head.push(17 + n);                // короткий первый литерал: байт > 17
  else {                                           // длинный: 0, нули по 255, остаток (не ноль), всего n - 3 - 15
    head.push(0);
    let rem = n - 18;
    while (rem > 255) { head.push(0); rem -= 255; }
    if (rem === 0) { head.pop(); rem = 255; }
    head.push(rem);
  }
  const out = new Uint8Array(head.length + n + 3);
  out.set(head, 0); out.set(data, head.length);
  out.set([0x11, 0, 0], head.length + n);          // M4 с нулевым смещением — конец потока
  return out;
}
