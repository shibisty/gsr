// Эвристика прогресса прохождения по Misc Stats. cap — грубая оценка «потолка» ванильной игры.
import { tr, type Progress } from '@gsrjs/core';

export const PROGRESS = [
  { stat: 'Main Quests Completed', key: 'prog.main', cap: 20, w: 2 },
  { stat: 'Quests Completed', key: 'prog.quests', cap: 100, w: 1 },
  { stat: 'Locations Discovered', key: 'prog.locations', cap: 300, w: 1 },
  { stat: 'Dungeons Cleared', key: 'prog.dungeons', cap: 100, w: 1 },
  { stat: 'Dragons Killed', key: 'prog.dragons', cap: 20, w: 1 },
  { stat: 'Skill Increases', key: 'prog.skills', cap: 1000, w: 1 },
];

export function progressOf(stats: readonly { name: string; value: number }[], level: number): Progress {
  const m = new Map(stats.map((s) => [s.name, s.value]));
  const rows = [{ label: tr('prog.level'), value: level, cap: 81, w: 1, frac: 0 }];
  for (const p of PROGRESS) { const v = m.get(p.stat); if (v !== undefined) rows.push({ label: tr(p.key), value: v, cap: p.cap, w: p.w, frac: 0 }); }
  let num = 0, den = 0;
  for (const r of rows) { r.frac = Math.max(0, Math.min(r.value / r.cap, 1)); num += r.frac * r.w; den += r.w; }
  const score = den ? num / den : 0;
  const stage = tr(score < 0.1 ? 'prog.s0' : score < 0.3 ? 'prog.s1' : score < 0.6 ? 'prog.s2' : score < 0.85 ? 'prog.s3' : 'prog.s4');
  return { score, stage, rows: rows.map(({ w: _w, ...r }) => r), note: tr('prog.note') };
}
