import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { rtcwSave } from '@gsrjs/test-utils';
import { CL, ENT, parseRtcwSave, rleDecode, rleEncode, rtcw } from '@gsrjs/rtcw';
import { realrtcw } from '@gsrjs/realrtcw';

setLocale('en');
const reg = createRegistry([rtcw, realrtcw]);

describe('RTCW', () => {
  it('RLE round trip', () => {
    const raw = Uint8Array.from([0, 0, 0, 5, 6, ...new Array(300).fill(0), 7, ...new Array(200).fill(9)]);
    expect(rleDecode(rleEncode(raw), raw.length)).toEqual(raw);
  });
  it('reads the original save', async () => {
    const doc = await reg.open({ name: 'save1.svg', bytes: rtcwSave() });
    expect(doc.game).toBe('rtcw');
    expect(doc.title).toBe("ESCAPE1 · Bring 'em On");
    const v = Object.fromEntries(doc.summary.map((r) => [r.key, r.value]));
    expect(v).toMatchObject({ health: '87 / 100', armor: '25', weapon: 'Luger', playtime: '0:20:34', saved: '2026-11-28 14:30', position: '512, -128, 24' });
    expect(doc.lists[0]!.rows).toEqual([['Knife', 'yes', 0, 0], ['Luger', 'yes', 64, 8], ['MP40', 'yes', 32, 32]]);
    const ents = doc.tables.find((t) => t.id === 'entities')!;
    expect(ents.size).toBe(3);
    expect(ents.row(1)).toMatchObject({ n: 12, cls: 'ai_soldier', name: 'guard1', ai: 'guard1', health: 40 });
  });
  it('edits health and ammo, re-encoding blocks', async () => {
    const doc = await reg.open({ name: 'save1.svg', bytes: rtcwSave() });
    doc.edit!.set('health', 150); doc.edit!.set('ammo:3', 200);
    const s = parseRtcwSave(await doc.edit!.build());
    const c = new DataView(s.clients[0]!.data.buffer);
    expect(c.getInt32(CL.stats, true)).toBe(150);
    expect(c.getInt32(CL.ammo + 12, true)).toBe(200);
    expect(new DataView(s.entities[0]!.data.buffer).getInt32(ENT.health, true)).toBe(150);
    expect(s.info.endsWith('Health: 150')).toBe(true);
    expect(s.entities[1]!.strings.aiName).toBe('guard1');
  });
  it('reads another build as RealRTCW', async () => {
    const doc = await reg.open({ name: 'save1.svg', bytes: rtcwSave({ real: true }) });
    expect(doc.game).toBe('realrtcw');
    expect(doc.summary.find((r) => r.key === 'health')!.value).toBe('87 / 100');
    expect(doc.edit).toBeUndefined();
  });
});
