// Skyrim LE / SE (.ess): разбор синтетических сейвов, пересборка без потерь, правка заголовка и статистики, снимки.
// Формат общий, поэтому здесь же проверяется и пакет @gsrjs/skyrimse.
import { describe, expect, it } from 'vitest';
import { buildEss, DEFAULT_STATS } from '@gsrjs/test-utils';
import { createRegistry, diffSnapshots, firstDiff, formatOp, GameMismatchError, setLocale } from '@gsrjs/core';
import { skyrimse } from '@gsrjs/skyrimse';
import { parseEss, serializeBody, serializeEss, skyrim } from '../src';

const reg = createRegistry([skyrim, skyrimse]);
const open = (bytes: Uint8Array, game?: string) => reg.open({ name: 'quicksave.ess', bytes }, game);

describe('разбор', () => {
  it('LE: заголовок, плагины, глобальные блоки, changeForms, formID', async () => {
    const s = await parseEss(await buildEss());
    expect(s.isSE).toBe(false);
    expect(s.header).toMatchObject({ version: 9, saveNumber: 42, playerName: 'Lydia', playerLevel: 17, location: 'Whiterun', race: 'NordRace', sex: 1, shotW: 4, shotH: 2 });
    expect(s.plugins).toEqual(['Skyrim.esm', 'Update.esm', 'Dawnguard.esm']);
    expect(s.lightPlugins).toEqual([]);
    expect(s.global1.map((g) => g.type)).toEqual([0, 1, 3]);
    expect(s.global3.map((g) => g.type)).toEqual([1001, 1002]);
    expect(s.changeForms).toHaveLength(4);
    expect(s.formIDs).toEqual([0x14, 0x1a26f, 0x3c4b3, 0x2001234]);
    expect(s.deltaOk).toBe(true);
  });
  it.each([[0, 'none'], [1, 'zlib'], [2, 'lz4']] as const)('SE со сжатием %i (%s): light-плагины, тело распаковано', async (c, _name) => {
    const s = await parseEss(await buildEss({ se: true, compression: c }));
    expect(s.isSE).toBe(true);
    expect(s.header.compression).toBe(c);
    expect(s.lightPlugins).toEqual(['ccBGSSSE001-Fish.esl']);
    expect(s.shotRaw).toHaveLength(4 * 2 * 4);
  });
  it('не сейв Skyrim', async () => {
    await expect(parseEss(new Uint8Array(100))).rejects.toThrow(/TESV_SAVEGAME/);
  });
});

describe('игры', () => {
  it('LE и SE различаются по версии в начале файла', async () => {
    expect(reg.detect((await buildEss()).subarray(0, 256), 'a.ess').map((c) => c.game.id)).toEqual(['skyrim']);
    expect(reg.detect((await buildEss({ se: true })).subarray(0, 256), 'a.ess').map((c) => c.game.id)).toEqual(['skyrimse']);
    expect((await open(await buildEss())).game).toBe('skyrim');
  });
  it('выбрана другая игра — GameMismatchError', async () => {
    const e = await open(await buildEss(), 'skyrimse').catch((x) => x);
    expect(e).toBeInstanceOf(GameMismatchError);
    expect(e.detected.id).toBe('skyrim');
  });
  it('модуль игры не открывает сейв другого издания', async () => {
    await expect(skyrimse.open({ name: 'a.ess', bytes: await buildEss() })).rejects.toThrow(/другое издание/);
  });
});

describe('документ', () => {
  it('сводка, статистика, прогресс, списки, таблица changeForms', async () => {
    const d = await open(await buildEss({ se: true }));
    expect(d.game).toBe('skyrimse');
    expect(d.format).toBe('ESS v12, lz4');
    expect(d.title).toContain('Lydia');
    expect(d.summary.find((r) => r.key === 'position')?.value).toBe('1024.5, -2048.3, 64.0');
    expect(d.stats.flatMap((g) => g.items)).toHaveLength(DEFAULT_STATS.length);
    expect(d.progress!.rows[0]).toMatchObject({ value: 17, cap: 81 });
    expect(d.screenshot).toMatchObject({ width: 4, height: 2 });
    expect(d.lists.map((l) => l.id)).toEqual(['plugins', 'lightPlugins', 'globals']);
    expect(d.diagnostics.every((x) => x.ok !== false)).toBe(true);
    const t = d.tables[0]!;
    expect(t.size).toBe(4);
    expect(t.row(0)).toMatchObject({ type: 'ACHR', formId: '0x00000014' });
    expect(t.row(1)).toMatchObject({ type: 'REFR', formId: '0x0001A26F', size: '600 *' });
    expect(t.row(3).formId).toBe('0xFF000005');
    expect(t.query({ text: '0x00000014', filters: {} })).toEqual([0]);
    expect(t.query({ text: '', filters: { type: '8' } })).toEqual([2]);
    expect(t.detail(1)).toMatch(/\(lz4\)/);
  });
  it('английские тексты', async () => {
    setLocale('en');
    try {
      const d = await open(await buildEss());
      expect(d.summary.map((r) => r.label).join(' ')).not.toMatch(/[А-Яа-яЁё]/);
      expect(d.diagnostics.map((r) => r.label + r.value).join(' ')).not.toMatch(/[А-Яа-яЁё]/);
    } finally { setLocale('ru'); }
  });
});

describe('запись', () => {
  it.each([[false, 0], [true, 0], [true, 1], [true, 2]] as const)('round-trip без изменений (SE %s, сжатие %i)', async (se, c) => {
    const bytes = await buildEss({ se, compression: c, headerTail: new Uint8Array([1, 2, 3]) });
    const s = await parseEss(bytes);
    expect(firstDiff(serializeBody(s), s.body)).toBeNull();
    const again = await parseEss(await serializeEss(s));
    expect(firstDiff(again.body, s.body)).toBeNull();
    expect(again.header.tail).toEqual(new Uint8Array([1, 2, 3]));
    if (!se || c === 0) expect(firstDiff(await serializeEss(s), bytes)).toBeNull();
    const rt = await (await open(bytes)).roundTrip!();
    expect(rt.identical).toBe(true);
  });
  it('без изменений правка возвращает исходный файл', async () => {
    const bytes = await buildEss({ se: true });
    expect(await (await open(bytes)).edit!.build()).toBe(bytes);
  });
  it('правка заголовка и статистики, смещения пересчитаны', async () => {
    const bytes = await buildEss({ se: true });
    const d = await open(bytes), e = d.edit!;
    const qi = e.fields().find((f) => f.label === 'Quests Completed')!;
    e.set('playerName', 'Довакин');
    e.set('playerLevel', 50);
    e.set('exp', 12.25);
    e.set(qi.key, 999);
    const out = await e.build();
    const s = await parseEss(out);
    expect(s.header).toMatchObject({ playerName: 'Довакин', playerLevel: 50, exp: 12.25, location: 'Whiterun' });
    expect(s.deltaOk).toBe(true);
    const d2 = await open(out);
    expect(d2.stats.flatMap((g) => g.items).find((i) => i.name === 'Quests Completed')?.value).toBe(999);
    expect(d2.diagnostics.every((x) => x.ok !== false)).toBe(true);
    const ops = diffSnapshots(await d.snapshot(), await d2.snapshot()).map(formatOp);
    expect(ops).toEqual(['SET header.playerName: Lydia -> Довакин', 'SET header.playerLevel: 17 -> 50', 'SET header.exp: 150.5 -> 12.25', 'SET stat:Quests Completed.value: 23 -> 999']);
  });
  it('LE: кириллица в имени пишется в windows-1251 и читается обратно', async () => {
    const d = await open(await buildEss());
    d.edit!.set('playerName', 'Лидия');
    const s = await parseEss(await d.edit!.build());
    expect(s.header.raw.playerName).toHaveLength(5);
    expect(s.header.playerName).toBe('Лидия');
  });
  it('неверные значения отклоняются', async () => {
    const e = (await open(await buildEss())).edit!;
    expect(() => e.set('playerLevel', 0)).toThrow();
    expect(() => e.set('sex', 2)).toThrow();
    expect(() => e.set('stat:0', 1.5)).toThrow();
  });
});

describe('снимок', () => {
  it('устойчивые id: changeForms по FormID, плагины по имени', async () => {
    const snap = await (await open(await buildEss({ se: true }))).snapshot();
    const ids = snap.entities.map((e) => e.id);
    expect(ids).toContain('cf:0x00000014');
    expect(ids).toContain('plugin:dawnguard.esm');
    expect(ids).toContain('global:1001');
    expect(new Set(ids).size).toBe(ids.length);
  });
});
