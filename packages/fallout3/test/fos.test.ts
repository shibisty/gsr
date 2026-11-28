// Fallout 3 / New Vegas (.fos): разбор синтетических сейвов, различение игр, статистика, диагностика.
// Формат общий, поэтому здесь же проверяется и пакет @gsrjs/falloutnv.
import { describe, expect, it } from 'vitest';
import { buildFos } from '@gsrjs/test-utils';
import { createRegistry, GameMismatchError } from '@gsrjs/core';
import { falloutnv } from '@gsrjs/falloutnv';
import { fallout3, fosGuess, parseFos, playtimeHours, readFosLocation, readFosMiscStats } from '../src';

const reg = createRegistry([fallout3, falloutnv]);

describe('FOS', () => {
  it.each([[false, 'fo3'], [true, 'fnv']] as const)('разбор (FNV %s → %s)', (fnv, id) => {
    const s = parseFos(buildFos({ fnv }));
    expect(s.gameId).toBe(id);
    expect(s.header).toMatchObject({ playerName: 'Courier', level: 12, location: 'Goodsprings', width: 3, height: 2 });
    if (fnv) expect(s.header.language).toBe('ENGLISH');
    expect(s.changeForms).toHaveLength(5);
    expect(s.formIDs).toEqual([0x0001a2b3, 0x0102c3d4]);
    expect(s.diag).toMatchObject({ pluginEndOk: true, g1EndOk: true, cfOk: true, cfTwoLens: false, formIdEndOk: true, fltShift: 0 });
    expect(readFosMiscStats(s.global1[0]!.data, fnv).slice(0, 2)).toMatchObject([{ name: 'Quests Completed', value: 5 }, { name: 'Locations Discovered', value: 40 }]);
  });
  it('порядок статистики New Vegas отличается от Fallout 3 с 17-го счётчика', () => {
    const stats = Array.from({ length: 43 }, (_, i) => i);
    const fnv = readFosMiscStats(parseFos(buildFos({ fnv: true, stats })).global1[0]!.data, true);
    expect(fnv[16]).toMatchObject({ name: 'Health From Stimpaks', value: 16 });
    expect(fnv[35]).toMatchObject({ name: 'Total Things Killed', value: 35 });
    const fo3 = readFosMiscStats(parseFos(buildFos({ stats: stats.slice(0, 26) })).global1[0]!.data, false);
    expect(fo3[16]!.name).toBe('Bobbleheads Found');
  });
  it('changeForms с двумя полями длины', () => {
    expect(parseFos(buildFos({ twoLens: true })).diag).toMatchObject({ cfOk: true, cfTwoLens: true });
  });
  it('не FOS', () => {
    expect(() => parseFos(new Uint8Array(64))).toThrow(/FO3SAVEGAME/);
  });
});

describe('игры', () => {
  it('догадка по началу файла и точное решение при разборе', async () => {
    expect(fosGuess(buildFos())).toBe('fallout3');
    expect(fosGuess(buildFos({ fnv: true }))).toBe('falloutnv');
    expect((await reg.open({ name: 'a.fos', bytes: buildFos() })).game).toBe('fallout3');
    expect((await reg.open({ name: 'a.fos', bytes: buildFos({ fnv: true }) })).game).toBe('falloutnv');
    await expect(fallout3.open({ name: 'a.fos', bytes: buildFos({ fnv: true }) })).rejects.toThrow(/New Vegas/);
  });
  it('сейв Fallout 3 при выбранной New Vegas', async () => {
    await expect(reg.open({ name: 'a.fos', bytes: buildFos() }, 'falloutnv')).rejects.toBeInstanceOf(GameMismatchError);
  });
  it('документ: сводка, статистика, плагины, таблица', async () => {
    const d = await reg.open({ name: 'Save 1.fos', bytes: buildFos({ fnv: true }) }, 'falloutnv');
    expect(d.game).toBe('falloutnv');
    expect(d.summary.find((r) => r.key === 'character')?.value).toBe('Courier — Wanderer');
    expect(d.stats.flatMap((g) => g.items)).toHaveLength(6);
    expect(d.lists[0]!.rows).toEqual([['[00]', 'FalloutNV.esm'], ['[01]', 'DeadMoney.esm']]);
    expect(d.tables[0]!.row(0)).toMatchObject({ formId: '0x00000014' });
    expect(d.diagnostics.every((x) => x.ok !== false)).toBe(true);
    // правка на месте: счётчик меняется, длина файла и остальное — нет
    const m = d.edit!;
    m.set('stat.Quests Completed', 77);
    const out = await m.build();
    expect(out.length).toBe(buildFos({ fnv: true }).length);
    const e = await reg.open({ name: 'Save 1.fos', bytes: out }, 'falloutnv');
    expect(e.stats.flatMap((g) => g.items).find((i) => i.key === 'Quests Completed')?.value).toBe(77);
    expect(e.diagnostics.every((x) => x.ok !== false)).toBe(true);
    expect((await d.snapshot()).entities.some((e) => e.id === 'stat:Quests Completed')).toBe(true);
  });
});

describe('положение, метрики, обзор', () => {
  it('положение игрока: экстерьер и интерьер', () => {
    const s = parseFos(buildFos());
    expect(readFosLocation(s.global1[1]!.data, s.formIDs)).toMatchObject({ world: 0xda726, cell: 0xda726, cellX: -18, cellY: 0, interior: false, x: -72946, y: 1453 });
    const i = parseFos(buildFos({ position: { world: 0xda726, cell: 0x106185, cellX: 0, cellY: -1, x: 133, y: -822, z: 3456 } }));
    expect(readFosLocation(i.global1[1]!.data, i.formIDs)).toMatchObject({ cell: 0x106185, interior: true });
  });
  it('время в игре', () => {
    expect(playtimeHours('009.44.06')).toBeCloseTo(9.735, 3);
  });
  it('документ: позиция, посещённые места, метрики, крупные цифры, группы статистики', async () => {
    const stats = Array.from({ length: 43 }, (_, i) => i);
    const d = await reg.open({ name: 'a.fos', bytes: buildFos({ fnv: true, stats, playtime: '009.44.06' }) });
    expect(d.position).toMatchObject({ world: 0xda726, interior: false, place: 'Goodsprings' });
    expect(d.visited).toContain(0x900);  // флаг 0x80000000 есть и у других форм; интерфейс пересекает с маркерами карты
    expect(d.visited).not.toContain(0x901); // маркер с флагом 1 (только виден) — известен, но не открыт
    expect(d.known).toEqual([0x901]);
    expect(d.metrics!.hours).toBeCloseTo(9.735, 3);
    expect(d.metrics!.values['Total Things Killed']).toBe(35);
    expect(d.highlights!.map((h) => h.value)).toEqual(['1', '35', '12', '9 ч 44 мин']);
    expect(d.stats.map((g) => g.id)).toEqual(['combat', 'survival', 'explore', 'social', 'games']);
    expect(d.stats[0]!.items.find((i) => i.key === 'Dismembered Limbs')).toMatchObject({ name: 'Оторвано конечностей', value: 36 });
  });
});
