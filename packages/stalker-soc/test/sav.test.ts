// S.T.A.L.K.E.R. (.sav): контейнер, чанки, ALife-объекты, инвентарь, скриншот .dds, правка с записью без сжатия.
// Контейнер общий для трёх игр, поэтому здесь же проверяются @gsrjs/stalker-cs и @gsrjs/stalker-cop.
import { readFileSync } from 'node:fs';
import { decodeSocData, socRelief, useSocData } from '../src/data';
import { describe, expect, it } from 'vitest';
import { buildXraySave, dxt1Dds } from '@gsrjs/test-utils';
import { createRegistry, diffSnapshots, formatOp, GameMismatchError } from '@gsrjs/core';
import { stalkerCop } from '@gsrjs/stalker-cop';
import { stalkerCs } from '@gsrjs/stalker-cs';
import { gameTimeParts, itemInfo, parseSav, stalkerSoc } from '../src';

const reg = createRegistry([stalkerSoc, stalkerCs, stalkerCop]);

useSocData(decodeSocData(new Uint8Array(readFileSync(new URL('../data/soc.gsvpack', import.meta.url)))));

describe('разбор', () => {
  it.each([false, true])('контейнер (с версией: %s), чанки, объекты', (versioned) => {
    const s = parseSav(buildXraySave({ versioned }));
    expect(s.layout).toBe(versioned ? 'versioned' : 'plain');
    expect(s.diag.chunksTile).toBe(true);
    expect(s.chunks.map((c) => c.id)).toEqual([0, 1, 2, 5, 9]);
    expect(s.header).toMatchObject({ aLifeVersion: 6, spawnName: 'all', timeFactor: 10 });
    expect(s.objects).toHaveLength(7);
    expect(s.diag).toMatchObject({ objectsEnd: true, objErr: null });
    expect(s.actor?.section).toBe('actor');
    expect([s.spawnVersion, s.scriptVersion]).toEqual([118, 5]);
  });
  it('предметы: состояние, патроны, магазин', () => {
    const s = parseSav(buildXraySave());
    const by = (id: number) => itemInfo(s.objects.find((o) => o.id === id)!);
    expect(by(5)).toMatchObject({ cond: 0.75, mag: 30, ammoType: 0 });
    expect(by(6)).toMatchObject({ cond: 1, rounds: 60 });
  });
  it('игровое время', () => {
    expect(gameTimeParts(86400000 * 365 + 3723000)).toEqual({ date: '01.01.2', time: '01:02:03' });
  });
  it('мусор — ошибка', () => {
    expect(() => parseSav(new Uint8Array(100).fill(0xff))).toThrow(/LZO/);
  });
});

describe('игры', () => {
  it('spawn 118 — Тень Чернобыля, при выбранном Зове Припяти — GameMismatchError', async () => {
    expect((await reg.open({ name: 'a.sav', bytes: buildXraySave() })).game).toBe('stalker-soc');
    const e = await reg.open({ name: 'a.sav', bytes: buildXraySave() }, 'stalker-cop').catch((x) => x);
    expect(e).toBeInstanceOf(GameMismatchError);
    expect(e.detected.id).toBe('stalker-soc');
  });
  it('spawn 124 — Чистое небо: открывается только им, в других играх — ошибка с названием игры', async () => {
    const bytes = buildXraySave({ spawnVersion: 124 });
    const d = await reg.open({ name: 'a.sav', bytes }, 'stalker-cs');
    expect(d.game).toBe('stalker-cs');
    await expect(reg.open({ name: 'a.sav', bytes }, 'stalker-cop')).rejects.toThrow(/Чистое небо/);
    await expect(stalkerSoc.open({ name: 'a.sav', bytes })).rejects.toThrow(/Чистое небо/);
  });
});

describe('документ', () => {
  it('сводка, инвентарь, записи игрока, таблица с фильтром «у игрока», скриншот', async () => {
    const d = await reg.open({ name: 'quick.sav', bytes: buildXraySave(), companions: [{ name: 'quick.dds', bytes: dxt1Dds() }] }, 'stalker-soc');
    expect(d.screenshot).toMatchObject({ width: 4, height: 4 });
    const inv = d.lists.find((l) => l.id === 'inventory')!;
    // названия — из встроенного набора («Патроны 5.45х39 мм»)
    expect(inv.rows.some((r) => r[1] === 2 && /5[.,]45/.test(String(r[0])))).toBe(true);
    expect(d.lists.find((l) => l.id === 'records')!.rows).toEqual([['storyline_task_esc'], ['garbage_meetstalker_done']]);
    const t = d.tables[0]!;
    expect(t.query({ text: '', filters: { owner: 'mine' } })).toHaveLength(5);
    expect(t.query({ text: 'wolf', filters: {} })).toHaveLength(1);
    // синтетические объекты — не настоящие состояния классов: их разбор не проверяем здесь
    expect(d.diagnostics.filter((x) => !/Состояние объектов|Реестры/.test(x.label)).every((x) => x.ok !== false)).toBe(true);
    expect(d.notes).toEqual([]);
  });
  it('без .dds — подсказка', async () => {
    const d = await reg.open({ name: 'a.sav', bytes: buildXraySave() });
    expect(d.screenshot).toBeNull();
    expect(d.screenshotNote).toMatch(/\.dds/);
  });
});

describe('правка', () => {
  // патроны в пачках при встроенных данных правятся количеством пачек (cnt:…), см. real.test.ts
  it.each([false, true])('состояние оружия, магазин, скорость времени (контейнер с версией: %s)', async (versioned) => {
    const d = await reg.open({ name: 'a.sav', bytes: buildXraySave({ versioned }) });
    const e = d.edit!;
    e.set('cond:5', 1);
    e.set('mag:5', 5);
    e.set('timeFactor', 1);
    const out = await e.build();
    expect(e.fileName()).toBe('a_edited.sav');
    const s = parseSav(out);
    expect(s.layout).toBe(versioned ? 'versioned' : 'plain');
    expect(itemInfo(s.objects.find((o) => o.id === 5)!)).toMatchObject({ cond: 1, mag: 5 });
    expect(s.header.timeFactor).toBe(1);
    const d2 = await reg.open({ name: 'a_edited.sav', bytes: out });
    const ops = diffSnapshots(await d.snapshot(), await d2.snapshot()).map(formatOp);
    expect(ops).toEqual(['SET header.timeFactor: 10 -> 1', 'DATA obj:5: 73 -> 73 B']);
    expect(() => e.set('cond:5', 2)).toThrow();
  });
});

describe('этажи подземелий', () => {
  const load = (g: string) => decodeSocData(new Uint8Array(readFileSync(new URL(`../data/${g}.gsvpack`, import.meta.url))));
  it('X-18, Саркофаг, X8, госпиталь ЧН делятся на этажи; открытые уровни — нет', () => {
    const soc = load('soc'), cop = load('cop'), cs = load('cs');
    expect(cs.levels.find((l) => l.name === 'hospital')!.floors!.length).toBe(2);
    const lv = (d: ReturnType<typeof load>, n: string) => d.levels.find((l) => l.name === n)!;
    const x18 = lv(soc, 'l04u_labx18');
    expect(x18.floors!.length).toBeGreaterThanOrEqual(2);
    expect(lv(soc, 'l12u_sarcofag').floors!.length).toBeGreaterThanOrEqual(3);
    expect(lv(cop, 'labx8').floors!.length).toBeGreaterThanOrEqual(3);
    for (const n of ['l01_escape', 'l11_pripyat', 'l06_rostok']) expect(lv(soc, n).floors).toBeUndefined();
    // этаж — подмножество всего уровня: где на этаже есть путь, там он есть и в общем рельефе
    const all = socRelief(soc, x18)!, f0 = socRelief(soc, x18, 0)!, f1 = socRelief(soc, x18, 1)!;
    let n0 = 0, n1 = 0;
    for (let i = 0; i < all.length; i++) { if (f0[i]) { n0++; expect(all[i]).toBeGreaterThan(0); } if (f1[i]) n1++; }
    expect(n0).toBeGreaterThan(1000);
    expect(n1).toBeGreaterThan(100);
    expect(x18.floors![0]!.hi).toBeLessThan(x18.floors![1]!.lo);
  });
});
