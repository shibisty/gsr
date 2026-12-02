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
    expect(doc.tables.find((t) => t.id === 'entities')!.size).toBe(5);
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

  it('map objects, unlocking, picking up and adding items', async () => {
    setLocale('en');
    const base = pack('amnesia-tdd');
    amnesiaTddData.use({ ...base, items: [
      { ent: 'entities/item/key_study/key_study.ent', type: 0, sub: 'KeyStudy', image: 'key_study', amount: 0, names: ['key_study_1'], maps: ['02_old_archives'] },
      { ent: 'entities/item/potion_oil/potion_oil.ent', type: 7, sub: 'OilPotion', image: 'potion_oil.tga', amount: 25, names: ['potion_oil_1'], maps: [] },
      { ent: 'entities/item/tinderbox/tinderbox.ent', type: 8, sub: 'Tinderbox', image: 'tinderbox.tga', amount: 0, names: [], maps: [] },
    ] });
    const bytes = hplBytes(amnesiaSave());
    const doc = await reg.open({ name: 'save.sav', bytes });
    const x = (doc.extra as { hplMap: import('@gsrjs/hpl').HplMapExtra }).hplMap;
    expect(x.map).toBe('02_old_archives');
    const by = (k: string) => x.objects.filter((o) => o.kind === k);
    expect(by('player')[0]!.pos).toEqual([4, 1.25, -7.5]);
    expect(by('door')[0]).toMatchObject({ name: 'door_study', locked: true, pos: [2, 0, -6] });
    expect(by('enemy')[0]).toMatchObject({ name: 'servant_grunt_1', pos: [8, 1, -2] });
    const key = by('key')[0]!;
    expect(key.label).toBe('Machine Room Key');
    const m = doc.edit!;
    m.set(by('door')[0]!.edits![0]!.key, 0); // отпереть
    m.set(key.edits!.find((e) => e.key.startsWith('pick:'))!.key, 1);
    m.additions!.add('player', 1, 2); // масло ×2 → к имеющимся 2
    m.additions!.add('player', 2, 3); // огниво → mlTinderboxes 9 + 3
    const s = parseHplSave(await m.build());
    const ents = s.top.child('mMap')!.items('mlstEntities');
    expect(ents.find((e) => e.str('msName') === 'door_study')!.bool('mbLocked')).toBe(false);
    expect(ents.find((e) => e.str('msName') === 'key_study_1')!.bool('mbActive')).toBe(false);
    const items = s.top.child('mInventory')!.items('mvItems');
    expect(items.find((i) => i.str('msSubType') === 'OilPotion')!.int('mlCount')).toBe(4);
    expect(items.filter((i) => i.str('msSubType') === 'KeyStudy').map((i) => [i.str('msName'), i.int('mlType'), i.str('msImageFile'), i.str('msGameNameEntry')]))
      .toEqual([['key_study_1', 0, 'graphics/item/key_study', 'ItemName_KeyStudy']]);
    expect(s.top.child('mPlayer')!.int('mlTinderboxes')).toBe(12);
    // перечитывается модулем без ошибок
    await reg.open({ name: 'save_edited.sav', bytes: await m.build() });
    amnesiaTddData.use(base);
  });
});
