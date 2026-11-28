// Встроенный набор данных New Vegas (data/falloutnv.gsvpack): карта, каталог и названия читаются без файлов игры.
// Если рядом есть настоящие сейвы (samples/falloutnv или GSV_FNV_SAVES) — проверяется, что набор их покрывает.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogGet, createRegistry } from '@gsrjs/core';
import { decodeHeights, encodeHeights } from '@gsrjs/esp';
import { falloutnv, fnvPack } from '../src';
import { parseFos, parseQuestRec, rebuildFos, writeQuestRec } from '@gsrjs/fallout3';

const bytes = new Uint8Array(readFileSync(resolve(__dirname, '../data/falloutnv.gsvpack')));
const savesDir = [process.env.GSV_FNV_SAVES, resolve(__dirname, '../../../samples/falloutnv')].find((p) => p && existsSync(p));
const saves = savesDir ? readdirSync(savesDir).filter((f) => f.endsWith('.fos')) : [];

describe('встроенный набор данных', () => {
  it('рельеф: кодирование без потерь при кратных шагу высотах', () => {
    const h = new Float32Array([0, 8, 16, -24, 800, 1600, 8000, -3080, 20672]);
    expect([...decodeHeights(encodeHeights(h, 3, 3, 8), 3, 3, 8)]).toEqual([...h]);
  });

  it('карта, каталог, названия', async () => {
    expect(bytes.length).toBeLessThan(3.5 * 1024 * 1024); // с планами мест
    const p = await fnvPack.load(bytes);
    const m = p.map!;
    expect(m.title).toBe('Mojave Wasteland');
    expect(m.cells).toEqual({ x0: -35, x1: 25, y0: -25, y1: 35 });
    expect(m.relief.cols).toBe(61 * 16);
    expect(m.markers.length).toBe(189);
    expect(m.markers.find((x) => x.name === 'The Strip North Gate')?.area).toBe('Freeside');
    expect(m.markers.find((x) => x.name === 'Goodsprings')).toBeTruthy();
    expect(m.exits.size).toBeGreaterThan(250);
    const lo = ['FalloutNV.esm', 'DeadMoney.esm', 'OldWorldBlues.esm'];
    const all = [...p.catalog!.byPlugin.get('falloutnv.esm')!.values()];
    expect(all.find((e) => e.name === 'Laser Rifle')).toMatchObject({ type: 'WEAP', value: 800 });
    expect(all.filter((e) => e.type === 'PERK' && e.trait).map((e) => e.name)).toContain('Built to Destroy');
    expect([...p.catalog!.byPlugin.get('oldworldblues.esm')!.values()].find((e) => e.name === 'Skilled')?.trait).toBe(true);
    expect(catalogGet(p.catalog!, lo, 0x02012b86)?.type).toBe('PERK'); // Old World Blues — третий в этом порядке загрузки
    expect(p.names!.size).toBeGreaterThan(20000);
    expect(m.points!.size).toBeGreaterThan(600);
    const q = all.find((e) => e.name === 'Back in the Saddle')!;
    expect(q.objectives!.find((o) => o.index === 10)?.text).toBe('Shoot 3 sarsaparilla bottles outside the Prospector Saloon.');
    expect(p.names!.get('falloutnv.esm:' + 0xda726)?.full).toBe('Mojave Wasteland');
  });

  it('карты мест: интерьеры, миры DLC, постройки основной карты', async () => {
    const m = (await fnvPack.load(bytes)).map!;
    expect(m.plan!.items.length / 6).toBeGreaterThan(5000);
    const locs = m.locations!;
    expect(locs.length).toBeGreaterThan(400);
    const zion = locs.find((l) => l.title === 'Zion Canyon')!;
    expect(zion.kind).toBe('world');
    expect(zion.relief?.cols).toBeGreaterThan(100);
    const hall = locs.find((l) => l.title === 'Town Hall Assembly Floor')!;
    expect(hall.kind).toBe('interior');
    expect(hall.plan.items.length / 6).toBeGreaterThan(100);
    expect(hall.plan.doors.some((d) => d.to && locs.some((l) => l.key === d.to))).toBe(true);
    expect(locs.find((l) => l.title === 'The Strip')?.plan.doors.length).toBeGreaterThan(10);
  });
});

describe.skipIf(!saves.length)('набор покрывает настоящие сейвы', () => {
  it('инвентарь и перки находятся в каталоге', async () => {
    const p = await fnvPack.load(bytes), reg = createRegistry([falloutnv]);
    for (const f of saves) {
      const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(savesDir!, f))) });
      const inv = d.inventory ?? [];
      const known = inv.filter((i) => catalogGet(p.catalog!, d.loadOrder, i.id));
      expect(known.length, f).toBe(inv.length);
      // открытые места и выполненные задания совпадают со счётчиками самой игры
      const stat = (n: string) => d.stats.flatMap((g) => g.items).find((i) => i.key === n)?.value;
      const ids = new Set(p.map!.markers.map((m) => m.id));
      expect(d.visited!.filter((id) => ids.has(id)).length, f).toBe(stat('Locations Discovered'));
      expect(d.quests!.filter((q) => q.completed && catalogGet(p.catalog!, d.loadOrder, q.id)?.name && q.objectives.some((o) => o.displayed)).length, f).toBe(stat('Quests Completed'));
      // вложенные очки навыков: (уровень − 1) × (10 + ⌊INT/2⌋)
      const lvl = d.character!.values.find((v) => v.key === 'level')!.value, int = d.character!.attributes[4]!.value;
      expect(d.character!.skills!.reduce((a, x) => a + x.invested, 0), f).toBe((lvl - 1) * (10 + Math.floor(int / 2)));
      // все задания разбираются до последнего байта (readQuest возвращает null, если формат не сошёлся)
      expect(d.quests!.length, f).toBeGreaterThan(400);
      expect(d.reputations!.every((r) => catalogGet(p.catalog!, d.loadOrder, r.id)?.type === 'REPU'), f).toBe(true);
      expect(d.challenges!.every((c) => catalogGet(p.catalog!, d.loadOrder, c.id)?.type === 'CHAL'), f).toBe(true);
      expect(d.character?.rankLists.some((l) => l.every((x) => catalogGet(p.catalog!, d.loadOrder, x.id)?.type === 'PERK')), f).toBe(true);
    }
  });
});

describe.skipIf(!saves.length)('правка настоящих сейвов на месте', () => {
  it('крышки, S.P.E.C.I.A.L., навык, карма, репутация, счётчик — меняются только они', async () => {
    const reg = createRegistry([falloutnv]);
    for (const f of saves) {
      const bytes = new Uint8Array(readFileSync(join(savesDir!, f)));
      const d = await reg.open({ name: f, bytes }), m = d.edit!;
      const has = (k: string) => m.fields().some((x) => x.key === k);
      const rep = m.fields().find((x) => x.key.startsWith('rep.') && x.key.endsWith('.fame'));
      if (has('item.f')) m.set('item.f', 12345);
      m.set('special.strength', 10);
      if (has('skill.lockpick')) m.set('skill.lockpick', 77);
      m.set('karma', -500);
      m.set('stat.Locks Picked', 999);
      if (rep) m.set(rep.key, 42);
      const out = await m.build();
      expect(out.length, f).toBe(bytes.length);
      let diff = 0; for (let i = 0; i < out.length; i++) if (out[i] !== bytes[i]) diff++;
      expect(diff, f).toBeLessThanOrEqual(4 * 6 + 1);
      const e = await reg.open({ name: f, bytes: out });
      expect(e.character!.attributes[0]!.value, f).toBe(10);
      expect(e.character!.values.find((v) => v.key === 'karma')!.value, f).toBe(-500);
      if (has('item.f')) expect(e.inventory!.find((i) => i.id === 0xf)!.count, f).toBe(12345);
      if (has('skill.lockpick')) expect(e.character!.skills!.find((x) => x.key === 'lockpick')!.invested, f).toBe(77);
      expect(e.stats.flatMap((g) => g.items).find((i) => i.key === 'Locks Picked')!.value, f).toBe(999);
      if (rep) expect(e.reputations!.find((r) => rep.key === `rep.${r.id.toString(16)}.fame`)!.fame, f).toBe(42);
      expect(e.diagnostics.every((x) => x.ok !== false), f).toBe(true);
      expect(e.quests!.length, f).toBe(d.quests!.length);
    }
  });
});

describe.skipIf(!saves.length)('правка с перестройкой файла', () => {
  it('без изменений пересборка совпадает с исходным файлом байт в байт', () => {
    for (const f of saves) {
      const u = new Uint8Array(readFileSync(join(savesDir!, f)));
      const out = rebuildFos(u, parseFos(u), {});
      expect(out.length, f).toBe(u.length);
      expect(out.every((b, i) => b === u[i]), f).toBe(true);
    }
  });

  it('новые предметы (в т. ч. из DLC), открытие мест, отметка задания, инвентарь напарника', async () => {
    const p = await fnvPack.load(bytes), reg = createRegistry([falloutnv]);
    const find = (plugin: string, name: string) => [...p.catalog!.byPlugin.get(plugin)!].find(([, e]) => e.name === name)![0];
    const hoover = p.map!.markers.find((x) => x.name === 'Hoover Dam')!.id, helios = p.map!.markers.find((x) => x.name === 'HELIOS One')!.id;
    for (const f of saves) {
      const u = new Uint8Array(readFileSync(join(savesDir!, f)));
      const d = await reg.open({ name: f, bytes: u }), m = d.edit!;
      const lo = d.loadOrder!.map((x) => x.toLowerCase());
      const laser = find('falloutnv.esm', 'Laser Rifle'), holo = ((lo.indexOf('deadmoney.esm') << 24) | find('deadmoney.esm', 'Holorifle')) >>> 0;
      m.additions!.add('player', laser, 2); m.additions!.add('player', 0xf, 100); m.additions!.add('player', holo, 1);
      const comp = m.additions!.targets.find((t) => t.key !== 'player');
      if (comp) m.additions!.add(comp.key, 0xf, 7);
      m.markers!.set(hoover, 2); m.markers!.set(helios, 2);
      const qf = m.fields().find((x) => x.kind === 'bool' && x.value === 0);
      if (qf) m.set(qf.key, 1);
      const e = await reg.open({ name: f, bytes: await m.build() });
      const cnt = (x: typeof d, id: number) => (x.inventory ?? []).filter((i) => i.id === id).reduce((a, i) => a + i.count, 0);
      const st = (x: typeof d, n: string) => x.stats.flatMap((g) => g.items).find((i) => i.key === n)!.value;
      expect(e.diagnostics.every((x) => x.ok !== false), f).toBe(true);
      expect(cnt(e, laser), f).toBe(cnt(d, laser) + 2);
      expect(cnt(e, 0xf), f).toBe(cnt(d, 0xf) + 100);
      expect(cnt(e, holo), f).toBe(1);
      expect(e.visited, f).toContain(hoover);
      expect(e.visited, f).toContain(helios);
      expect(st(e, 'Locations Discovered'), f).toBe(st(d, 'Locations Discovered') + Number(!d.visited!.includes(hoover)) + Number(!d.visited!.includes(helios)));
      if (qf) expect(st(e, 'Quests Completed'), f).toBe(st(d, 'Quests Completed') + 1);
      if (comp) expect(e.edit!.fields().find((x) => x.key === `citem.${comp.key.slice(3)}.f`)?.value, f).toBe(7);
      expect(e.quests!.length, f).toBe(d.quests!.length);
    }
  });
});

describe.skipIf(!saves.length)('имя и пол игрока', () => {
  it('имя (кириллица) в заголовке и в базовой записи, пол — флаг ACBS (вставка, если записи нет)', async () => {
    const reg = createRegistry([falloutnv]);
    for (const f of saves) {
      const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(savesDir!, f))) }), m = d.edit!;
      m.set('name', 'Курьер Шесть'); m.set('sex', 1);
      const out = await m.build(), e = await reg.open({ name: f, bytes: out });
      expect(parseFos(out).header.playerName, f).toBe('Курьер Шесть');
      expect(e.edit!.fields().find((x) => x.key === 'sex')!.value, f).toBe(1);
      expect(e.character!.attributes.map((a) => a.value), f).toEqual(d.character!.attributes.map((a) => a.value));
      expect(e.diagnostics.every((x) => x.ok !== false), f).toBe(true);
    }
  });
});

describe.skipIf(!saves.length)('задания по стадиям', () => {
  it('запись задания разбирается и собирается байт в байт', () => {
    for (const f of saves) {
      const s = parseFos(new Uint8Array(readFileSync(join(savesDir!, f))));
      for (const c of s.changeForms.filter((x) => x.type === 9)) {
        const q = parseQuestRec(c.flags, c.data)!;
        expect(q, f).not.toBeNull();
        const w = writeQuestRec(q);
        expect(w.cfFlags).toBe(c.flags);
        expect([...w.data]).toEqual([...c.data]);
      }
    }
  });

  it('стадии ставятся со скриптами: цели, опыт, флаги, счётчик выполненных', async () => {
    const p = await fnvPack.load(bytes), reg = createRegistry([falloutnv]);
    const f = saves.includes('autosave.fos') ? 'autosave.fos' : saves[saves.length - 1]!;
    const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(savesDir!, f))) }), m = d.edit!;
    const lo = d.loadOrder!, fnv = lo.findIndex((x) => x.toLowerCase() === 'falloutnv.esm');
    const [local, e] = [...p.catalog!.byPlugin.get('falloutnv.esm')!].find(([, x]) => x.edid === 'VMQ01')!;
    const id = ((fnv << 24) | local) >>> 0;
    const before = d.quests!.find((q) => q.id === id);
    m.quests!.attach(p.catalog!);
    m.quests!.setStages(id, e.stages!.map((s) => s.index));
    const r = m.quests!.preview();
    expect(r.quests.find((q) => q.quest === id)?.completed).toBe(true);
    const out = await m.build(), e2 = await reg.open({ name: f, bytes: out });
    const after = e2.quests!.find((q) => q.id === id)!;
    expect(after.completed).toBe(true);
    expect(after.stages.filter((s) => s.done).length).toBe(e.stages!.length);
    expect(e2.diagnostics.every((x) => x.ok !== false)).toBe(true);
    if (!before?.completed) {
      const stat = (x: typeof d) => x.edit!.fields().find((k) => k.key === 'stat.Quests Completed')!.value as number;
      expect(stat(e2)).toBe(stat(d) + 1);
    }
    // сброс возвращает «не начато»
    m.quests!.clear(); m.quests!.reset(id);
    const e3 = await reg.open({ name: f, bytes: await m.build() });
    const q3 = e3.quests!.find((q) => q.id === id)!;
    expect(q3.completed).toBe(false);
    expect(q3.stages.some((s) => s.done)).toBe(false);
  });
});
