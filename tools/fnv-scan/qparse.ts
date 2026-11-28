// Разведка: гипотеза формата changeForm QUST, проверка «съели ровно до конца» по всем сейвам.
import { readFileSync, readdirSync } from 'node:fs';
import { parseFos } from '@gsrjs/fallout3';
import { resolveRef } from '@gsrjs/esp';
import { fnvPack } from '@gsrjs/falloutnv';
const D = '/mnt/user-data/uploads/FalloutNV/Saves';
const pack = await fnvPack.load(new Uint8Array(readFileSync('packages/falloutnv/data/falloutnv.gsvpack')));
const files = readdirSync(D).filter((f) => f.endsWith('.fos'));
class C { p = 0; constructor(public d: Uint8Array) {}
  sep() { if (this.d[this.p++] !== 0x7c) throw new Error('sep@' + (this.p - 1)); }
  u8() { if (this.p >= this.d.length) throw new Error('eof'); return this.d[this.p++]!; }
  u32() { const v = new DataView(this.d.buffer, this.d.byteOffset + this.p, 4).getUint32(0, true); this.p += 4; return v; }
  f64() { const v = new DataView(this.d.buffer, this.d.byteOffset + this.p, 8).getFloat64(0, true); this.p += 8; return v; }
  vs() { const b = this.u8(), s = b & 3; if (!s) return b >> 2; if (s === 1) return (b | (this.u8() << 8)) >> 2; return ((b | (this.u8() << 8) | (this.u8() << 16) | (this.u8() << 24)) >>> 2); }
}
const abn: string[] = [], objSt = new Map<number, number>(), qf = new Map<number, number>(), last: string[] = [];
let ok = 0, bad = 0; const flagsSeen = new Map<number, number>(); const examples: string[] = [];
for (const f of files) {
  const s = parseFos(new Uint8Array(readFileSync(`${D}/${f}`)));
  for (const c of s.changeForms.filter((c) => c.type === 9)) {
    flagsSeen.set(c.flags, (flagsSeen.get(c.flags) ?? 0) + 1);
    const r = new C(c.data); const out: any = {};
    try {
      if (c.flags & 2) { out.qflags = r.u8(); r.sep(); }
      if (c.flags & 4) { out.delay = new DataView(c.data.buffer, c.data.byteOffset + r.p, 4).getFloat32(0, true); r.p += 4; r.sep(); }
      if (c.flags & 0x80000000) {
        const n = r.vs(); r.sep(); out.stages = [];
        for (let i = 0; i < n; i++) {
          const idx = r.u8(); r.sep(); const done = r.u8(); r.sep(); const m = r.vs(); r.sep(); const logs = [];
          for (let k = 0; k < m; k++) { const li = r.u8(); r.sep(); const ld = r.u8(); r.sep(); let date; if (ld) { date = r.u32(); r.sep(); } logs.push([li, ld, date]); }
          out.stages.push([idx, done, logs]);
        }
      }
      if (c.flags & 0x40000000) {
        const n = r.vs(); r.sep(); out.vars = [];
        for (let i = 0; i < n; i++) { const vi = r.u32(); r.sep(); if (vi & 0x80000000) { r.p += 3; r.sep(); out.vars.push([vi & 0x7fffffff, 'ref']); } else { const v = r.f64(); r.sep(); out.vars.push([vi, v]); } }
        const a = r.vs(); r.sep(); out.a = a;
        const b = r.vs(); r.sep(); out.b = b;
      }
      if (c.flags & 0x20000000) {
        const n = r.vs(); r.sep(); out.obj = [];
        for (let i = 0; i < n; i++) { const oi = r.u32(); r.sep(); const st = r.u32(); r.sep(); out.obj.push([oi, st]); }
      }
      if (r.p !== c.data.length) throw new Error(`left ${c.data.length - r.p}`);
      ok++;
      if (out.a || out.b) abn.push(`a${out.a} b${out.b}`);
      if (out.obj) for (const [, st] of out.obj) objSt.set(st, (objSt.get(st) ?? 0) + 1);
      if (out.qflags !== undefined) qf.set(out.qflags, (qf.get(out.qflags) ?? 0) + 1);
      if (f === 'autosave.fos' && out.qflags !== undefined) { const id = resolveRef(c.refRaw, s.formIDs); const n = pack.names!.get(`${s.plugins[id >>> 24]!.toLowerCase()}:${id & 0xffffff}`); last.push(`${(out.qflags as number).toString(16).padStart(2, '0')} ${n?.edid} | ${n?.full ?? ''} | st ${(out.stages ?? []).map((x: any) => x[0] + (x[1] ? '✓' : '')).join(',')} | obj ${(out.obj ?? []).map((x: any) => x.join(':')).join(',')}`); }
    } catch (e) {
      bad++;
      if (examples.length < 6) { const id = resolveRef(c.refRaw, s.formIDs); examples.push(`${f} ${id.toString(16)} ${pack.names!.get(`${s.plugins[id >>> 24]!.toLowerCase()}:${id & 0xffffff}`)?.edid} flags ${c.flags.toString(16)} ${(e as Error).message} at ${r.p}/${c.data.length} ${JSON.stringify(out).slice(0, 200)}\n   ${[...c.data.subarray(Math.max(0, r.p - 20), r.p + 60)].map((x) => x.toString(16).padStart(2, '0')).join(' ')}`); }
    }
  }
}
console.log('ok', ok, 'bad', bad, [...flagsSeen].map(([k, v]) => k.toString(16) + ':' + v).join(' '));
console.log(examples.join('\n'));
console.log('ab', abn.slice(0, 5), abn.length, 'objStates', [...objSt], 'qflags', [...qf].map(([k, v]) => k.toString(16) + ':' + v).join(' '));
console.log(last.sort().join('\n'));
