// Проверка на настоящих файлах New Vegas. Положите сейвы в samples/falloutnv/ и (необязательно) FalloutNV.esm туда же
// или укажите GSV_FNV_DATA=<папка Data>. Без файлов тесты пропускаются.
import { existsSync, openAsBlob, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createRegistry } from '@gsrjs/core';
import { falloutnv, mojaveMap } from '../src';

const dir = resolve(__dirname, '../../../samples/falloutnv');
const saves = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.fos')) : [];
const esm = [process.env.GSV_FNV_DATA && join(process.env.GSV_FNV_DATA, 'FalloutNV.esm'), join(dir, 'FalloutNV.esm')].find((p) => p && existsSync(p));
const reg = createRegistry([falloutnv]);

describe.skipIf(!saves.length)('настоящие сейвы New Vegas', () => {
  it.each(saves)('%s: все проверки структуры, положение, метрики', async (f) => {
    const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(dir, f))) });
    expect(d.game).toBe('falloutnv');
    expect(d.diagnostics.filter((x) => x.ok === false)).toEqual([]);
    expect(d.position?.world).toBe(0xda726);
    expect(d.metrics!.hours).toBeGreaterThan(0);
    expect(d.metrics!.values['Total Things Killed']).toBeGreaterThanOrEqual(0);
  });
});

describe.skipIf(!esm)('карта из настоящего FalloutNV.esm', () => {
  it('мир, рельеф, маркеры, выходы', async () => {
    const blob = Object.assign(await openAsBlob(esm!), { name: 'FalloutNV.esm' });
    const m = await mojaveMap.load([blob]);
    expect(m.title).toBe('Mojave Wasteland');
    expect(m.cells).toEqual({ x0: -35, x1: 25, y0: -25, y1: 35 });
    expect(m.markers.length).toBeGreaterThan(150);
    expect(m.markers.find((x) => x.name === 'Goodsprings')?.group).toBe('settle');
    expect(m.exits.get(0x106185)).toEqual({ x: -67518, y: 4898 }); // Prospector Saloon → Goodsprings
  }, 120000);
});
