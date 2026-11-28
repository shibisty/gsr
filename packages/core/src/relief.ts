/**
 * Relief shading and vector contours for map heights.
 *
 * @module
 */
// Отмывка рельефа: высоты → RGBA с цветом по высоте и тенью от света с северо-запада. Без внешних картинок — карту
// можно нарисовать из данных игры у пользователя.

export interface ReliefStyle {
  /** Цвета по высоте (0 — низ, 1 — верх). */
  ramp: readonly { at: number; rgb: readonly [number, number, number] }[];
  /** Цвет воды для самых низких точек (доля по высоте), null — без воды. */
  water?: { below: number; rgb: readonly [number, number, number] } | null;
  /** Размер шага сетки в игровых единицах (для крутизны склонов). */
  step: number;
  /** Усиление крутизны. */
  exaggeration?: number;
}

/** Зона (S.T.A.L.K.E.R.): болотно-серые низины, серые возвышенности; шаг — свой у каждого уровня. */
export const ZONE_RELIEF: ReliefStyle = {
  ramp: [{ at: 0, rgb: [50, 60, 48] }, { at: 0.35, rgb: [78, 88, 68] }, { at: 0.7, rgb: [112, 116, 98] }, { at: 1, rgb: [150, 150, 136] }],
  water: null,
  step: 1,
  exaggeration: 1.6,
};

export const DESERT_RELIEF: ReliefStyle = {
  ramp: [{ at: 0, rgb: [30, 34, 40] }, { at: 0.3, rgb: [58, 53, 45] }, { at: 0.6, rgb: [104, 88, 66] }, { at: 1, rgb: [160, 140, 108] }],
  water: { below: 0.012, rgb: [28, 52, 70] },
  step: 256,
  exaggeration: 1.4,
};

/** Сгладить ящиком 3×3 (убирает ступеньки от целочисленных разностей высот). */
function smooth(h: Float32Array, w: number, n: number): Float32Array {
  const out = new Float32Array(h.length);
  for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) {
    let s = 0, c = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= n) continue;
      s += h[yy * w + xx]!; c++;
    }
    out[y * w + x] = s / c;
  }
  return out;
}

/** Процентиль по выборке (для устойчивых границ шкалы). */
function percentile(a: Float32Array, p: number): number {
  const step = Math.max(1, Math.floor(a.length / 20000)), s: number[] = [];
  for (let i = 0; i < a.length; i += step) s.push(a[i]!);
  s.sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
}

export function shadeRelief(heights: Float32Array, cols: number, rows: number, style: ReliefStyle = DESERT_RELIEF): Uint8ClampedArray<ArrayBuffer> {
  const z = smooth(smooth(heights, cols, rows), cols, rows);
  const lo = percentile(z, 0.02), hi = percentile(z, 0.995), span = hi - lo || 1;
  const out = new Uint8ClampedArray(cols * rows * 4);
  const az = (315 * Math.PI) / 180, alt = (42 * Math.PI) / 180, ex = style.exaggeration ?? 1;
  const ramp = style.ramp, wl = style.water ? lo + style.water.below * span * 50 : -Infinity;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    const zl = z[y * cols + Math.max(0, x - 1)]!, zr = z[y * cols + Math.min(cols - 1, x + 1)]!;
    const zu = z[Math.max(0, y - 1) * cols + x]!, zd = z[Math.min(rows - 1, y + 1) * cols + x]!;
    const gx = (zr - zl) / (2 * style.step), gy = (zd - zu) / (2 * style.step);
    const slope = Math.atan(ex * Math.hypot(gx, gy)), aspect = Math.atan2(-gx, gy);
    const hs = Math.max(0, Math.sin(alt) * Math.cos(slope) + Math.cos(alt) * Math.sin(slope) * Math.cos(az - aspect));
    const t = Math.min(1, Math.max(0, (z[i]! - lo) / span));
    let k = 0;
    while (k < ramp.length - 2 && t > ramp[k + 1]!.at) k++;
    const a = ramp[k]!, b = ramp[k + 1] ?? a, f = b.at === a.at ? 0 : (t - a.at) / (b.at - a.at);
    const shade = 0.6 + 0.7 * hs;
    for (let c = 0; c < 3; c++) {
      let v = (a.rgb[c]! * (1 - f) + b.rgb[c]! * f) * shade;
      if (style.water && z[i]! < wl) v = v * 0.5 + style.water.rgb[c]! * 0.5;
      out[i * 4 + c] = v;
    }
    out[i * 4 + 3] = 255;
  }
  return out;
}

// ---------- векторный рельеф (SVG): не размывается при увеличении ----------
// Высоты → изолинии (marching squares, петли замкнуты благодаря рамке ниже минимума) → слои «выше уровня L»,
// закрашенные цветом высоты и наложенные снизу вверх (evenodd — дыры там, где ниже); тени и света — такие же
// слои по освещённости склонов; линии — каждый уровень тонко, каждый 4-й — толще. Координаты — в точках сетки.

export interface VectorRelief {
  cols: number; rows: number;
  /** Нижний цвет (вся карта) и слои по высоте снизу вверх. */
  base: string;
  bands: { fill: string; d: string }[];
  /** Тени (fill чёрный) и света (fill белый) с прозрачностью. */
  shade: { fill: string; opacity: number; d: string }[];
  /** Горизонтали: каждый уровень; major — каждый 4-й. */
  lines: { d: string; major: boolean }[];
  /** Уровни (игровые единицы) — для подписи. */
  levels: number[];
}

/** Петли изолинии z = L на сетке w×n (вне сетки — ниже L): массив замкнутых ломаных [x0,y0,x1,y1,…]. */
export function contourLoops(z: Float32Array, w: number, n: number, L: number): number[][] {
  // сетка с рамкой: (w+2)×(n+2), рамка = -Infinity
  const W = w + 2, N = n + 2;
  const v = (x: number, y: number) => (x <= 0 || y <= 0 || x > w || y > n ? -Infinity : z[(y - 1) * w + (x - 1)]!);
  const above = new Uint8Array(W * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < W; x++) above[y * W + x] = v(x, y) >= L ? 1 : 0;
  // точка пересечения на ребре: id ребра = горизонтальные (x,y)-(x+1,y): y*W+x; вертикальные (x,y)-(x,y+1): W*N + y*W+x
  const pt = new Map<number, [number, number]>();
  const cross = (id: number): [number, number] => {
    let p = pt.get(id);
    if (p) return p;
    const vert = id >= W * N, k = vert ? id - W * N : id, x = k % W, y = (k - x) / W;
    const a = v(x, y), b = vert ? v(x, y + 1) : v(x + 1, y);
    const f = a === -Infinity ? (b === -Infinity ? 0.5 : 0.999) : b === -Infinity ? 0.001 : Math.min(1, Math.max(0, (L - a) / (b - a)));
    // в координатах сетки карты: точка (x,y) рамочной сетки = центр точки (x-1, y-1) → x - 0.5
    p = vert ? [x - 0.5, y - 0.5 + f] : [x - 0.5 + f, y - 0.5];
    pt.set(id, p);
    return p;
  };
  // сегменты: от ребра к ребру; направление — выше уровня слева (для обхода)
  const next = new Map<number, number[]>();
  const link = (e1: number, e2: number) => { const a = next.get(e1); if (a) a.push(e2); else next.set(e1, [e2]); const b = next.get(e2); if (b) b.push(e1); else next.set(e2, [e1]); };
  const H = (x: number, y: number) => y * W + x, V = (x: number, y: number) => W * N + y * W + x;
  for (let y = 0; y < N - 1; y++) for (let x = 0; x < W - 1; x++) {
    const tl = above[y * W + x]!, tr = above[y * W + x + 1]!, br = above[(y + 1) * W + x + 1]!, bl = above[(y + 1) * W + x]!;
    const c = tl * 8 + tr * 4 + br * 2 + bl;
    if (c === 0 || c === 15) continue;
    const top = H(x, y), bottom = H(x, y + 1), left = V(x, y), right = V(x + 1, y);
    switch (c) {
      case 1: case 14: link(left, bottom); break;
      case 2: case 13: link(bottom, right); break;
      case 3: case 12: link(left, right); break;
      case 4: case 11: link(top, right); break;
      case 6: case 9: link(top, bottom); break;
      case 7: case 8: link(left, top); break;
      case 5: case 10: {
        // седло: по среднему в центре
        const m = (v(x, y) + v(x + 1, y) + v(x + 1, y + 1) + v(x, y + 1)) / 4;
        const hi = Number.isFinite(m) && m >= L;
        if ((c === 5) === hi) { link(left, top); link(bottom, right); } else { link(left, bottom); link(top, right); }
        break;
      }
    }
  }
  const loops: number[][] = [];
  const used = new Set<number>();
  for (const start of next.keys()) {
    if (used.has(start)) continue;
    const loop: number[] = [];
    let prev = -1, cur = start;
    for (let guard = 0; guard < 1e7; guard++) {
      used.add(cur);
      const p = cross(cur); loop.push(p[0], p[1]);
      const nb = next.get(cur)!;
      const nx = nb[0] !== prev && !(nb.length > 1 && used.has(nb[0]!) && nb[0] !== start) ? nb[0]! : nb[1] ?? nb[0]!;
      prev = cur; cur = nx;
      if (cur === start || used.has(cur)) break;
    }
    if (loop.length >= 6) loops.push(loop);
  }
  return loops;
}

/** Упростить замкнутую ломаную (Дуглас — Пекер) с допуском eps (в точках сетки). */
function simplify(p: number[], eps: number): number[] {
  const n = p.length / 2;
  if (n < 4) return p;
  const keep = new Uint8Array(n); keep[0] = 1; keep[n - 1] = 1;
  const stack: [number, number][] = [[0, n - 1]];
  // петля: делим пополам, чтобы у отрезка были разные концы
  const mid = Math.floor(n / 2); keep[mid] = 1; stack.length = 0; stack.push([0, mid], [mid, n - 1]);
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const ax = p[a * 2]!, ay = p[a * 2 + 1]!, bx = p[b * 2]!, by = p[b * 2 + 1]!, dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let best = -1, bd = eps;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((p[i * 2]! - ax) * dy - (p[i * 2 + 1]! - ay) * dx) / len;
      if (d > bd) { bd = d; best = i; }
    }
    if (best >= 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(p[i * 2]!, p[i * 2 + 1]!);
  return out;
}
const area = (p: number[]) => { let s = 0; for (let i = 0, n = p.length; i < n; i += 2) { const j = (i + 2) % n; s += p[i]! * p[j + 1]! - p[j]! * p[i + 1]!; } return Math.abs(s / 2); };
/** Сгладить замкнутую ломаную (Чайкин, один проход): углы ступенек сетки → плавные изгибы. */
function chaikin(p: number[]): number[] {
  const n = p.length / 2, out: number[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2]!, ay = p[i * 2 + 1]!, bx = p[j * 2]!, by = p[j * 2 + 1]!;
    out.push(ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25, ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75);
  }
  return out;
}
function pathOf(loops: number[][], eps: number, minArea: number, round = true): string {
  let d = '';
  for (const l of loops) {
    let s = simplify(l, eps);
    if (round && s.length >= 8) s = chaikin(s);
    if (s.length < 6 || area(s) < minArea) continue;
    d += 'M' + s[0]!.toFixed(1) + ' ' + s[1]!.toFixed(1);
    for (let i = 2; i < s.length; i += 2) d += 'L' + s[i]!.toFixed(1) + ' ' + s[i + 1]!.toFixed(1);
    d += 'Z';
  }
  return d;
}
const hex = (rgb: readonly number[]) => '#' + rgb.map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('');

/** Векторный рельеф. levels — число уровней высоты (горизонталей); pause — отдать управление между слоями (интерфейс не замирает). */
export async function vectorRelief(heights: Float32Array, cols: number, rows: number, style: ReliefStyle = DESERT_RELIEF, levels = 18, pause: () => Promise<void> = async () => {}): Promise<VectorRelief> {
  const z = smooth(smooth(heights, cols, rows), cols, rows);
  const lo = percentile(z, 0.02), hi = percentile(z, 0.995), span = hi - lo || 1;
  const color = (t: number) => {
    const r = style.ramp; let k = 0;
    while (k < r.length - 2 && t > r[k + 1]!.at) k++;
    const a = r[k]!, b = r[k + 1] ?? a, f = b.at === a.at ? 0 : Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at)));
    return [0, 1, 2].map((c) => a.rgb[c]! * (1 - f) + b.rgb[c]! * f);
  };
  const eps = 0.35, minA = 0.8;
  const bands: VectorRelief['bands'] = [], lines: VectorRelief['lines'] = [], lv: number[] = [];
  for (let i = 1; i < levels; i++) {
    await pause();
    const L = lo + (span * i) / levels, d = pathOf(contourLoops(z, cols, rows, L), eps, minA);
    lv.push(L);
    if (!d) continue;
    bands.push({ fill: hex(color(i / levels)), d });
    lines.push({ d, major: i % 4 === 0 });
  }
  // освещённость склонов (как у растровой отмывки) → слои тени и света
  const hs = new Float32Array(cols * rows);
  const az = (315 * Math.PI) / 180, alt = (42 * Math.PI) / 180, ex = style.exaggeration ?? 1;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const zl = z[y * cols + Math.max(0, x - 1)]!, zr = z[y * cols + Math.min(cols - 1, x + 1)]!;
    const zu = z[Math.max(0, y - 1) * cols + x]!, zd = z[Math.min(rows - 1, y + 1) * cols + x]!;
    const gx = (zr - zl) / (2 * style.step), gy = (zd - zu) / (2 * style.step);
    const slope = Math.atan(ex * Math.hypot(gx, gy)), aspect = Math.atan2(-gx, gy);
    hs[y * cols + x] = Math.max(0, Math.sin(alt) * Math.cos(slope) + Math.cos(alt) * Math.sin(slope) * Math.cos(az - aspect));
  }
  const hz = smooth(hs, cols, rows), neg = hz.map((x) => -x);
  const flat = Math.sin(alt);
  const shade: VectorRelief['shade'] = [];
  // много тонких ступеней с малой прозрачностью — вместе дают плавную тень
  for (const t of [0.06, 0.12, 0.18, 0.25, 0.32, 0.4, 0.5]) {
    await pause();
    const d = pathOf(contourLoops(neg, cols, rows, -(flat - t)), 0.6, 3); if (d) shade.push({ fill: '#000', opacity: 0.085, d });
  }
  for (const [t, op] of [[flat + 0.08, 0.05], [flat + 0.15, 0.05], [flat + 0.22, 0.05]] as const) {
    await pause();
    const d = pathOf(contourLoops(hz, cols, rows, t), 0.6, 3); if (d) shade.push({ fill: '#fff', opacity: op, d });
  }
  return { cols, rows, base: hex(color(0)), bands, shade, lines, levels: lv };
}

/**
 * Контур области, где mask ≠ 0 (сетка ИИ: где можно пройти), в координатах сетки (центр точки (c, r) = c + 0,5).
 * Без сглаживания углов — здания остаются прямоугольными; лестница marching squares выпрямляется упрощением.
 */
export function maskPath(mask: ArrayLike<number>, cols: number, rows: number, eps = 0.6, minArea = 2): string {
  const z = new Float32Array(cols * rows);
  for (let i = 0; i < z.length; i++) z[i] = mask[i] ? 1 : 0;
  return pathOf(contourLoops(z, cols, rows, 0.5), eps, minArea, false);
}

/** Заполнить дыры (has(i) = false) высотой ближайшей точки с данными — чтобы изолинии не рвались у краёв области. */
export function fillHoles(h: ArrayLike<number>, has: (i: number) => boolean, cols: number, rows: number): Float32Array {
  const out = new Float32Array(cols * rows), seen = new Uint8Array(cols * rows), q = new Int32Array(cols * rows);
  let head = 0, tail = 0;
  for (let i = 0; i < out.length; i++) if (has(i)) { out[i] = h[i]!; seen[i] = 1; q[tail++] = i; }
  if (!tail) return out;
  while (head < tail) {
    const i = q[head++]!, x = i % cols, y = (i - x) / cols;
    for (const j of [x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1, y > 0 ? i - cols : -1, y < rows - 1 ? i + cols : -1]) {
      if (j < 0 || seen[j]) continue;
      seen[j] = 1; out[j] = out[i]!; q[tail++] = j;
    }
  }
  return out;
}
