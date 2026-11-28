// Разведка: подзаписи записей заданного типа из ESM (первые N).
import { readFileSync } from 'node:fs';
import { recordData, subrecords, topGroups, walkRecords } from '@gsrjs/esp';
const [type, n = '5', filter = '', file = 'FalloutNV.esm'] = process.argv.slice(2);
const f = Object.assign(new Blob([readFileSync(`/mnt/user-data/uploads/Fallout New Vegas enplczru/Data/${file}`)]), { name: file });
const g = (await topGroups(f, 24)).get(type!)!;
const buf = new Uint8Array(await f.slice(g.offset, g.offset + g.size).arrayBuffer());
let k = 0;
walkRecords(buf, 0, buf.length, (rt, id, p) => {
  if (rt !== type || k >= Number(n)) return;
  const subs = [...subrecords(recordData(buf, p, 24))];
  const edid = new TextDecoder().decode(subs.find(([t]) => t === 'EDID')?.[1] ?? new Uint8Array()).replace(/\0.*/, '');
  if (filter && !edid.includes(filter)) return;
  k++;
  console.log(`--- ${id.toString(16)} ${edid}`);
  for (const [t, b] of subs) {
    const txt = /^[\x20-\x7e\r\n]+\0?$/.test(new TextDecoder('latin1').decode(b)) && b.length > 2;
    console.log('  ', t, b.length, txt ? JSON.stringify(new TextDecoder().decode(b).replace(/\0$/, '')).slice(0, 100) : [...b.subarray(0, 40)].map((x) => x.toString(16).padStart(2, '0')).join(' '));
  }
}, 24);
