// Проверка: задания, репутация, испытания из сейва + встроенный набор.
import { readFileSync } from 'node:fs';
import { catalogGet, createRegistry, keyOf } from '@gsrjs/core';
import { falloutnv, fnvPack } from '@gsrjs/falloutnv';
import { reputationTitle } from '@gsrjs/fallout3';
const pack = await fnvPack.load(new Uint8Array(readFileSync('packages/falloutnv/data/falloutnv.gsvpack')));
const f = process.argv[2] ?? 'autosave.fos';
const d = await createRegistry([falloutnv]).open({ name: f, bytes: new Uint8Array(readFileSync(`/mnt/user-data/uploads/FalloutNV/Saves/${f}`)) });
const cat = pack.catalog!, map = pack.map!;
console.log('quests', d.quests!.length, 'reps', d.reputations!.length, 'chal', d.challenges!.length, 'points', map.points!.size, 'exits', map.exits.size);
for (const q of d.quests!) {
  const e = catalogGet(cat, d.loadOrder, q.id);
  if (!e?.name || !q.objectives.some((o) => o.displayed)) continue;
  console.log(`${q.completed ? '✓' : '•'} ${e.name} [${q.flags.toString(16)}]`);
  for (const o of q.objectives.filter((o) => o.displayed).sort((a, b) => a.index - b.index)) {
    const oe = e.objectives?.find((x) => x.index === o.index);
    const pts = (oe?.targets ?? []).map((k) => map.points!.get(k)).filter(Boolean).length;
    console.log(`    ${o.completed ? '✓' : '→'} ${oe?.text ?? '?' + o.index}${pts ? ` (точек ${pts}/${oe!.targets!.length})` : oe?.targets ? ` (целей ${oe.targets.length}, точек 0)` : ''}`);
  }
}
for (const r of d.reputations!) { const e = catalogGet(cat, d.loadOrder, r.id); console.log('REP', e?.name, r.fame, r.infamy, '/', e?.max, reputationTitle(r.fame, r.infamy, e?.max ?? 0)); }
for (const c of d.challenges!.slice(0, 12)) { const e = catalogGet(cat, d.loadOrder, c.id); console.log('CHAL', e?.name, c.progress, '/', e?.threshold, 'st', c.state, 'int', e?.interval, 'fl', e?.flags, '|', e?.desc); }
