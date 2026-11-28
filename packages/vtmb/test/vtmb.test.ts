// VTMB на настоящих сейвах: GSV_VTMB_SAVES — папка (или несколько через «;») с .sav.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createRegistry } from '@gsrjs/core';
import { decodeVtmbData, entityBlocks, Hl1Editor, parseHl1, parseSav, readPlayer, readPyDict, SymbolTable, tokenHash, useVtmbData, vtmb, writePyDict, writeSav } from '../src';

const dirs = (process.env.GSV_VTMB_SAVES ?? '').split(';').filter((d) => d && existsSync(d));
const saves = dirs.flatMap((d) => readdirSync(d).filter((f) => /\.sav$/i.test(f)).map((f) => join(d, f))).filter((f) => readFileSync(f).length > 0);
const reg = createRegistry([vtmb]);
useVtmbData(decodeVtmbData(new Uint8Array(readFileSync(new URL('../data/vtmb.gsvpack', import.meta.url)))));

describe('VTMB: формат без сейвов', () => {
  it('хеш символа и добавление в таблицу', () => {
    const t = new SymbolTable(new Array(17).fill(''));
    const i = t.intern('m_iHealth');
    expect(i).toBe(tokenHash('m_iHealth') % 17);
    expect(t.intern('m_iHealth')).toBe(i);
    expect(t.bytes().length).toBe(17 + 'm_iHealth'.length);
  });
  it('pickle: словарь протокола 0 туда и обратно', () => {
    const b = Uint8Array.from("(dp1\nS'Mercurio_Quest'\np2\nI1\nsS'Prostitute_Name'\np3\nS'prostitute_3'\np4\ns.", (c) => c.charCodeAt(0));
    const d = readPyDict(b)!;
    expect(d).toEqual([['Mercurio_Quest', 1], ['Prostitute_Name', 'prostitute_3']]);
    expect([...writePyDict(d)]).toEqual([...b]);
  });
});

describe.skipIf(!saves.length)('VTMB: настоящие сейвы', () => {
  it('контейнер разбирается до конца, игрок и переменные G читаются', async () => {
    for (const f of saves) {
      const bytes = new Uint8Array(readFileSync(f)), s = parseSav(bytes);
      expect(s.files.some((x) => x.name === `${s.mapName}.HL1`), f).toBe(true);
      const doc = await reg.open({ name: f, bytes }, 'vtmb');
      expect(doc.game).toBe('vtmb');
      expect(doc.stats.find((g) => g.id === 'attribute')?.items.length, f).toBe(9);
      expect(doc.lists.find((l) => l.id === 'globals')?.rows.length, f).toBeGreaterThan(0);
      expect(doc.lists.find((l) => l.id === 'inventory')?.rows.length, f).toBeGreaterThan(0);
      const h = parseHl1(s.files.find((x) => x.name === `${s.mapName}.HL1`)!.data);
      for (const c of h.python) { const d = readPyDict(h.rest.subarray(c.at, c.at + c.size)); expect(d, f).not.toBeNull(); expect([...writePyDict(d!)]).toEqual([...h.rest.subarray(c.at, c.at + c.size)]); }
    }
  });
  it('правка: атрибут, добавленное умение, переменная G — сейв перечитывается, все сущности целы', async () => {
    for (const f of saves) {
      const bytes = new Uint8Array(readFileSync(f)), doc = await reg.open({ name: f, bytes }, 'vtmb'), ed = doc.edit!;
      const gField = ed.fields().find((x) => x.key.startsWith('g:') && x.kind === 'int')!;
      ed.set('attribute:strength', 5);
      ed.set('ability:finance', 4);
      ed.set('value:experience', 77);
      ed.set(gField.key, 3);
      const out = await ed.build(), s2 = parseSav(out), cur = s2.files.find((x) => x.name === `${s2.mapName}.HL1`)!;
      const h = parseHl1(cur.data), p = readPlayer(h)!;
      expect(p.stat('attribute', 'strength'), f).toEqual({ base: 5, cur: 5 });
      expect(p.stat('ability', 'finance'), f).toEqual({ base: 4, cur: 4 });
      expect(p.stat('attribute', 'experience').cur, f).toBe(77);
      const g = readPyDict(h.rest.subarray(h.python[0]!.at, h.python[0]!.at + h.python[0]!.size))!;
      expect(g.find(([k]) => k === gField.label)?.[1], f).toBe(3);
      // таблица сущностей согласована: блоки каждой сущности читаются, разделы Python доходят до конца
      const s1 = parseSav(bytes), h0 = parseHl1(s1.files.find((x) => x.name === `${s1.mapName}.HL1`)!.data);
      expect(h.entities.length).toBe(h0.entities.length);
      for (const e of h.entities) if (e.size) expect(entityBlocks(h, e).map((b) => b.cls), `${f} ${e.classname}`).toEqual(entityBlocks(h0, h0.entities[e.id]!).map((b) => b.cls));
      const last = h.python.at(-1)!;
      expect(last.at + last.size).toBe(h.rest.length);
      // остальные карты не тронуты
      for (const x of s1.files) if (x.name !== cur.name) expect(Buffer.compare(Buffer.from(s2.files.find((y) => y.name === x.name)!.data), Buffer.from(x.data))).toBe(0);
    }
  });
  it('сборка без правок даёт тот же файл; пересборка контейнера сохраняет данные', async () => {
    const bytes = new Uint8Array(readFileSync(saves[0]!)), s = parseSav(bytes);
    const doc = await reg.open({ name: saves[0]!, bytes }, 'vtmb');
    expect(await doc.edit!.build()).toBe(bytes);
    const cur = s.files.find((x) => x.name === `${s.mapName}.HL1`)!;
    const out = await writeSav(s, new Map([[cur.name, new Hl1Editor(parseHl1(cur.data), cur.data).build()]]));
    expect(Buffer.compare(Buffer.from(parseSav(out).files.find((x) => x.name === cur.name)!.data), Buffer.from(cur.data))).toBe(0);
  });
});

describe('VTMB: встроенные карты', () => {
  it('все карты с этажами и переходами; слой распаковывается', async () => {
    const { decodeVtmbMaps, vtmbLayer, levelOf } = await import('../src');
    const m = decodeVtmbMaps(new Uint8Array(readFileSync(new URL('../data/vtmb-maps.gsvpack', import.meta.url))));
    expect(Object.keys(m.maps).length).toBeGreaterThan(100);
    const hub = m.maps['sm_hub_1']!;
    expect(hub.changes.find((c) => c.map === 'sm_diner_1')?.pos).toEqual([-1411, 642, -33]);
    const ly = vtmbLayer(m, hub, levelOf(hub, -33))!;
    expect(ly.floor.length).toBe(hub.cols * hub.rows);
    expect(ly.floor.filter((v) => v > 0).length).toBeGreaterThan(10000);
    expect(ly.wall.some((v) => v === 1)).toBe(true);
  });
});
