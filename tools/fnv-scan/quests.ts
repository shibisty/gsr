// Разведка: changeForms QUST (9), REPU (43), CHAL (50) по всем сейвам.
import { readFileSync, readdirSync } from 'node:fs';
import { parseFos } from '@gsrjs/fallout3';
import { resolveRef } from '@gsrjs/esp';
import { fnvPack } from '@gsrjs/falloutnv';
const D = '/mnt/user-data/uploads/FalloutNV/Saves';
const pack = await fnvPack.load(new Uint8Array(readFileSync('packages/falloutnv/data/falloutnv.gsvpack')));
const files = readdirSync(D).filter((f) => f.endsWith('.fos')).sort((a, b) => (parseInt(a.split(' ')[1]!) || 99) - (parseInt(b.split(' ')[1]!) || 99));
const want = Number(process.argv[2] ?? 9), only = process.argv[3];
const hex = (u: Uint8Array) => [...u].map((b) => b.toString(16).padStart(2, '0')).join(' ');
for (const f of files.filter((f) => !only || f.includes(only))) {
  const s = parseFos(new Uint8Array(readFileSync(`${D}/${f}`)));
  const cfs = s.changeForms.filter((c) => c.type === want);
  console.log(`== ${f}: ${cfs.length}`);
  for (const c of cfs.slice(0, Number(process.argv[4] ?? 8))) {
    const id = resolveRef(c.refRaw, s.formIDs), pl = s.plugins[id >>> 24]?.toLowerCase();
    const n = pack.names!.get(`${pl}:${id & 0xffffff}`);
    console.log(id.toString(16).padStart(8, '0'), n?.edid, '|', n?.full, 'flags', c.flags.toString(16), 'len', c.data.length, c.len2, '\n  ', hex(c.data.subarray(0, 120)));
  }
}
