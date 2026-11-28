// Разведка: changeForms маркеров карты (REFR с XMRK) в сейве — флаги и данные; сравнение со счётчиком «Locations Discovered».
import { readFileSync } from 'node:fs';
import { parseFos } from '@gsrjs/fallout3';
import { resolveRef } from '@gsrjs/esp';
import { fnvPack } from '@gsrjs/falloutnv';
const pack = await fnvPack.load(new Uint8Array(readFileSync('packages/falloutnv/data/falloutnv.gsvpack')));
const ids = new Map(pack.map!.markers.map((m) => [m.id, m]));
const f = process.argv[2] ?? 'autosave.fos';
const s = parseFos(new Uint8Array(readFileSync(`/mnt/user-data/uploads/FalloutNV/Saves/${f}`)));
const hex = (u: Uint8Array) => [...u].map((b) => b.toString(16).padStart(2, '0')).join(' ');
for (const c of s.changeForms) {
  const id = resolveRef(c.refRaw, s.formIDs);
  const m = ids.get(id);
  if (!m) {
    const t = hex(c.data);
    if (c.type === 0 && /(^| )2c 7c 0[1-7] 7c$/.test(t)) console.log('NOT IN MAP', id.toString(16), pack.names!.get(`${s.plugins[id >>> 24]!.toLowerCase()}:${id & 0xffffff}`), t);
    continue;
  }
  console.log(m.name.padEnd(32), 'type', c.type, 'flags', c.flags.toString(16).padStart(8, '0'), 'len', c.data.length, '|', hex(c.data.subarray(0, 40)));
}
