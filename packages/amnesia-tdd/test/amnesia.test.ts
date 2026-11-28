import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { decodeHplData, parseHplSave } from '@gsrjs/hpl';
import { amnesiaSave, hplBytes } from '@gsrjs/test-utils';
import { amnesiaTdd, amnesiaTddData } from '@gsrjs/amnesia-tdd';
import { amnesiaAmfp, amnesiaAmfpData } from '@gsrjs/amnesia-amfp';
import { readFileSync } from 'node:fs';

const pack = (g: string) => decodeHplData(new Uint8Array(readFileSync(new URL(`../../${g}/data/${g}.gsvpack`, import.meta.url))));
amnesiaTddData.use(pack('amnesia-tdd'));
amnesiaAmfpData.use(pack('amnesia-amfp'));
const reg = createRegistry([amnesiaTdd, amnesiaAmfp]);

describe('Amnesia', () => {
  it('opens a Dark Descent save', async () => {
    setLocale('en');
    const doc = await reg.open({ name: 'save.sav', bytes: hplBytes(amnesiaSave({ hard: true })) });
    expect(doc.game).toBe('amnesia-tdd');
    const v = Object.fromEntries(doc.summary.map((r) => [r.key, r.value]));
    expect(v).toMatchObject({ health: '64', sanity: '81.5', oil: '37.5', tinderboxes: '9', hard: 'yes', completion: '38% (15/40)' });
    const inv = doc.lists.find((l) => l.id === 'inventory')!;
    expect(inv.rows.map((r) => r[0])).toEqual(['Lantern', 'Oil', 'Machine Room Key', 'Tinderbox']);
    expect(inv.rows[1]![3]).toBe(0.25);
    const q = doc.lists.find((l) => l.id === 'quests')!;
    expect(q.rows.length).toBe(2);
    expect(String(q.rows[0]![0])).not.toBe('00Trail');
    const notes = doc.lists.find((l) => l.id === 'notes')!;
    expect(String(notes.rows[0]![0])).not.toContain('Note_');
    expect(doc.tables.find((t) => t.id === 'entities')!.size).toBe(3);
    expect(doc.lists.find((l) => l.id === 'maps')!.rows.length).toBe(2);
    setLocale('ru');
    const ru = await reg.open({ name: 'save.sav', bytes: hplBytes(amnesiaSave()) });
    expect(/[а-я]/i.test(String(ru.lists.find((l) => l.id === 'inventory')!.rows[0]![0]))).toBe(true);
    setLocale('en');
  });
  it('edits sanity, oil and string variables', async () => {
    const doc = await reg.open({ name: 'save.sav', bytes: hplBytes(amnesiaSave()) });
    const ed = doc.edit!;
    ed.set('mPlayer/mfSanity', 100);
    ed.set('mPlayer/mfLampOil', 100);
    const gv = ed.fields().find((f) => f.label === 'Ending')!;
    ed.set(gv.key, 'good & true');
    const out = parseHplSave(await ed.build());
    expect(out.top.child('mPlayer')!.num('mfSanity')).toBe(100);
    expect(out.top.child('mGlobalDataHandler')!.items('mlstVars')[1]!.str('msVal')).toBe('good & true');
  });
  it('opens A Machine for Pigs', async () => {
    const doc = await reg.open({ name: 'save.sav', bytes: hplBytes(amnesiaSave({ pigs: true })) });
    expect(doc.game).toBe('amnesia-amfp');
    expect(doc.summary.find((r) => r.key === 'infection')!.value).toBe('12');
    await expect(reg.open({ name: 'save.sav', bytes: hplBytes(amnesiaSave({ pigs: true })) }, 'amnesia-tdd')).rejects.toThrow();
  });
});
