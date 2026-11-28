/**
 * Binary reader / writer and byte helpers.
 *
 * @module
 */
// Последовательное чтение и запись little-endian данных, сравнение массивов, hex-дамп.
import { decodeStr } from './text';

export class Reader {
  readonly dv: DataView;
  p = 0;
  constructor(readonly u8: Uint8Array, start = 0) {
    this.dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    this.p = start;
  }
  get left(): number { return this.u8.length - this.p; }
  private need(n: number): void {
    if (this.p + n > this.u8.length) throw new Error(`Выход за границы данных (поз. ${this.p}, нужно ${n}, всего ${this.u8.length})`);
  }
  u8_(): number { this.need(1); return this.u8[this.p++]!; }
  u16(): number { this.need(2); const v = this.dv.getUint16(this.p, true); this.p += 2; return v; }
  u32(): number { this.need(4); const v = this.dv.getUint32(this.p, true); this.p += 4; return v; }
  i32(): number { this.need(4); const v = this.dv.getInt32(this.p, true); this.p += 4; return v; }
  f32(): number { this.need(4); const v = this.dv.getFloat32(this.p, true); this.p += 4; return v; }
  u64(): bigint { this.need(8); const v = this.dv.getBigUint64(this.p, true); this.p += 8; return v; }
  bytes(n: number): Uint8Array { this.need(n); const v = this.u8.subarray(this.p, this.p + n); this.p += n; return v; }
  /** Строка с длиной u16 (wstring Bethesda). */
  wstring(): string { return decodeStr(this.bytes(this.u16())); }
  /** Строка до нулевого байта в заданной кодировке. */
  zstring(enc = 'windows-1252'): string {
    let e = this.p;
    while (e < this.u8.length && this.u8[e]) e++;
    if (e >= this.u8.length) throw new Error('Строка без завершающего нуля');
    const s = new TextDecoder(enc).decode(this.u8.subarray(this.p, e));
    this.p = e + 1;
    return s;
  }
}

export class Writer {
  private parts: Uint8Array[] = [];
  length = 0;
  push(u8: Uint8Array): this { this.parts.push(u8); this.length += u8.length; return this; }
  private num(n: number, fn: (dv: DataView) => void): this { const o = new Uint8Array(n); fn(new DataView(o.buffer)); return this.push(o); }
  u8(v: number): this { return this.push(new Uint8Array([v & 255])); }
  u16(v: number): this { return this.num(2, (d) => d.setUint16(0, v, true)); }
  u32(v: number): this { return this.num(4, (d) => d.setUint32(0, v >>> 0, true)); }
  i32(v: number): this { return this.num(4, (d) => d.setInt32(0, v, true)); }
  f32(v: number): this { return this.num(4, (d) => d.setFloat32(0, v, true)); }
  u64(v: bigint): this { return this.num(8, (d) => d.setBigUint64(0, v, true)); }
  done(): Uint8Array { return concat(this.parts, this.length); }
}

export function concat(parts: readonly Uint8Array[], total: number = parts.reduce((s, p) => s + p.length, 0)): Uint8Array {
  const o = new Uint8Array(total);
  let p = 0;
  for (const x of parts) { o.set(x, p); p += x.length; }
  return o;
}

/** Первое различие двух массивов: null — равны. */
export function firstDiff(a: Uint8Array, b: Uint8Array): { at: number; lenA: number; lenB: number } | null {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return { at: i, lenA: a.length, lenB: b.length };
  return a.length === b.length ? null : { at: n, lenA: a.length, lenB: b.length };
}

export const hex8 = (v: number): string => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(8, '0');
export const hex = (v: number): string => '0x' + (v >>> 0).toString(16).toUpperCase();

export function hexdump(u8: Uint8Array, max = 768): string {
  const n = Math.min(u8.length, max), lines: string[] = [];
  for (let i = 0; i < n; i += 16) {
    const row = u8.subarray(i, Math.min(i + 16, n));
    const h = [...row].map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47);
    const a = [...row].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    lines.push(i.toString(16).padStart(6, '0') + '  ' + h + '  ' + a);
  }
  return lines.join('\n') + (u8.length > n ? `\n… +${u8.length - n} B` : '');
}
