// Все игры вместе: реестр, автоопределение игры по файлу, у каждой игры свой пакет, английские тексты.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { amnesiaSave, buildEss, buildFos, buildXraySave, hplBytes, penumbraSave } from '@gsrjs/test-utils';
import { createRegistry, gameText, setLocale } from '@gsrjs/core';
import { allGames } from '../src';

const reg = createRegistry(allGames);

describe('все игры', () => {
  it('список', () => {
    expect(reg.games.map((g) => g.id)).toEqual(['skyrim', 'skyrimse', 'fallout3', 'falloutnv', 'stalker-soc', 'stalker-cs', 'stalker-cop', 'vtmb', 'penumbra-overture', 'penumbra-black-plague', 'penumbra-requiem', 'amnesia-tdd', 'amnesia-amfp']);
  });
  it('игра определяется по содержимому без выбора', async () => {
    expect((await reg.open({ name: 'x.ess', bytes: await buildEss() })).game).toBe('skyrim');
    expect((await reg.open({ name: 'x.ess', bytes: await buildEss({ se: true }) })).game).toBe('skyrimse');
    expect((await reg.open({ name: 'x.fos', bytes: buildFos() })).game).toBe('fallout3');
    expect((await reg.open({ name: 'x.fos', bytes: buildFos({ fnv: true }) })).game).toBe('falloutnv');
    expect((await reg.open({ name: 'x.sav', bytes: buildXraySave() })).game).toBe('stalker-soc');
    expect((await reg.open({ name: 'x.sav', bytes: hplBytes(penumbraSave()) })).game).toBe('penumbra-overture');
    expect((await reg.open({ name: 'x.sav', bytes: hplBytes(penumbraSave({ map: 'level05_sewers.dae' })) })).game).toBe('penumbra-black-plague');
    expect((await reg.open({ name: 'x.sav', bytes: hplBytes(penumbraSave({ map: 'level05.dae' })) })).game).toBe('penumbra-requiem');
    expect((await reg.open({ name: 'x.sav', bytes: hplBytes(amnesiaSave()) })).game).toBe('amnesia-tdd');
    expect((await reg.open({ name: 'x.sav', bytes: hplBytes(amnesiaSave({ hard: true })) })).game).toBe('amnesia-tdd');
    expect((await reg.open({ name: 'x.sav', bytes: hplBytes(amnesiaSave({ pigs: true })) })).game).toBe('amnesia-amfp');
  });
  it('id игры = имя её пакета', () => {
    for (const g of reg.games) {
      const pkg = JSON.parse(readFileSync(resolve(__dirname, `../../${g.id}/package.json`), 'utf8'));
      expect(pkg.name).toBe(`@gsrjs/${g.id}`);
    }
  });
  it('по-английски названия, подсказки и пути без кириллицы', () => {
    setLocale('en');
    try { for (const g of reg.games) { const x = gameText(g); expect(`${x.title} ${x.hint} ${x.group} ${x.savesPath}`, g.id).not.toMatch(/[А-Яа-яЁё]/); } }
    finally { setLocale('ru'); }
  });
});
