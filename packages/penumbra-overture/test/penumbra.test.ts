import { describe, expect, it } from 'vitest';
import { createRegistry, setLocale } from '@gsrjs/core';
import { decodeHplData, parseHplSave } from '@gsrjs/hpl';
import { hplBytes, penumbraSave } from '@gsrjs/test-utils';
import { penumbraOverture, penumbraOvertureData } from '@gsrjs/penumbra-overture';
import { penumbraBlackPlague, penumbraBlackPlagueData } from '@gsrjs/penumbra-black-plague';
import { penumbraRequiem, penumbraRequiemData } from '@gsrjs/penumbra-requiem';
import { readFileSync } from 'node:fs';

const pack = (g: string) => decodeHplData(new Uint8Array(readFileSync(new URL(`../../${g}/data/${g}.gsvpack`, import.meta.url))));
penumbraOvertureData.use(pack('penumbra-overture'));
penumbraBlackPlagueData.use(pack('penumbra-black-plague'));
penumbraRequiemData.use(pack('penumbra-requiem'));
setLocale('en');
const reg = createRegistry([penumbraOverture, penumbraBlackPlague, penumbraRequiem]);

describe('Penumbra', () => {
  it('opens an Overture save', async () => {
    const doc = await reg.open({ name: 'save.sav', bytes: hplBytes(penumbraSave()) });
    expect(doc.game).toBe('penumbra-overture');
    expect(doc.title).toBe('Underground entrance · 1:02:05 · normal');
    expect(doc.summary.find((r) => r.key === 'health')!.value).toBe('75.5');
    const inv = doc.lists.find((l) => l.id === 'inventory')!;
    expect(inv.rows.map((r) => r[0])).toEqual(['Flashlight', 'Battery', 'Glowstick']);
    expect(inv.rows[1]![1]).toBe(3);
    const notes = doc.lists.find((l) => l.id === 'notes')!;
    expect(notes.rows[0]![0]).toBe('Letter from Dad');
    const ents = doc.tables.find((t) => t.id === 'entities')!;
    expect(ents.size).toBe(3);
    expect(ents.row(1)).toMatchObject({ cls: 'SwingDoor', name: 'door_1', pos: '5 1 -3' });
    expect(ents.query({ text: '', filters: { active: 'no' } })).toEqual([0]);
    const vars = doc.tables.find((t) => t.id === 'vars')!;
    expect(vars.size).toBe(4);
    const snap = await doc.snapshot();
    expect(snap.entities.find((e) => e.id === 'mPlayer')!.props.mfHealth).toBe(75.5);
    expect(snap.entities.some((e) => e.id.startsWith('cSavedWorld:level01_01_outside.dae/cGameItem_SaveData:battery_1'))).toBe(true);
  });
  it('edits health, item counts and variables', async () => {
    const doc = await reg.open({ name: 'save.sav', bytes: hplBytes(penumbraSave()) });
    const ed = doc.edit!;
    const keys = ed.fields().map((f) => f.key);
    expect(keys).toContain('mPlayer/mfHealth');
    ed.set('mPlayer/mfHealth', 100);
    const cnt = ed.fields().find((f) => f.label === 'Battery')!;
    ed.set(cnt.key, 9);
    const gv = ed.fields().find((f) => f.label === 'GotFlashlight')!;
    ed.set(gv.key, 0);
    const out = parseHplSave(await ed.build());
    expect(out.top.child('mPlayer')!.num('mfHealth')).toBe(100);
    expect(out.top.child('mInventory')!.items('mlstItems')[1]!.int('mlCount')).toBe(9);
    expect(out.top.items('mlstScriptVars')[0]!.int('mlVal')).toBe(0);
  });
  it('tells the episodes apart by map names', async () => {
    const bp = await reg.open({ name: 'a.sav', bytes: hplBytes(penumbraSave({ map: 'level01_cells.dae' })) });
    expect(bp.game).toBe('penumbra-black-plague');
    expect(bp.title.startsWith('Cells')).toBe(true);
    const rq = await reg.open({ name: 'a.sav', bytes: hplBytes(penumbraSave({ map: 'level03.dae' })) });
    expect(rq.game).toBe('penumbra-requiem');
  });
});
