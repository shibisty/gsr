// Настоящие сейвы «Тени Чернобыля» (оригинал и OpenXRay): GSV_SOC_SAVES=<папка savedgames>.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createRegistry } from '@gsrjs/core';
import { buildSocView, decodeSocData, parseSav, readRegistry, useSocData, type SocTaskEdit, type SocTreasureEdit, type SocView } from '../src';
import { stalkerSoc } from '../src';

const dir = process.env.GSV_SOC_SAVES ?? '';
const saves = dir && existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.sav')) : [];
const data = decodeSocData(new Uint8Array(readFileSync(new URL('../data/soc.gsvpack', import.meta.url))));
useSocData(data);

describe.skipIf(!saves.length)('настоящие сейвы SoC', () => {
  it('каждый объект и реестры разбираются до последнего байта', () => {
    for (const f of saves) {
      const s = parseSav(new Uint8Array(readFileSync(join(dir, f))));
      expect(s.diag.objErr, f).toBeNull();
      const v = buildSocView(s, data);
      expect(v.parse.ok, f).toBe(v.parse.total);
      const c9 = s.chunks.find((c) => c.id === 9)!;
      const r = readRegistry(s.body.subarray(c9.off, c9.off + c9.size), s.header.aLifeVersion ?? 3);
      expect(r.end, f).toBe(r.size);
    }
  });
  it('документ: имя, локация, группировка, задания с текстами, инвентарь с названиями', async () => {
    const reg = createRegistry([stalkerSoc]);
    for (const f of saves) {
      const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(dir, f))) }, 'stalker-soc');
      const v = (d.extra as { soc: ReturnType<typeof buildSocView> }).soc;
      expect(v.actor?.level?.title, f).toBeTruthy();
      expect(v.actor?.communityName, f).toBe('Одиночка');
      expect(v.inventory.length, f).toBeGreaterThan(0);
      for (const t of v.tasks) expect(t.title, `${f}: ${t.id}`).not.toMatch(/^[a-z_0-9]+$/);
      expect(d.diagnostics.every((x) => x.ok !== false), f).toBe(true);
    }
  });
});

describe.skipIf(!saves.length)('правка настоящих сейвов SoC', () => {
  it('деньги, ранг, репутация, здоровье, количество и новые предметы — после сборки всё читается и совпадает', async () => {
    const reg = createRegistry([stalkerSoc]);
    for (const f of saves) {
      const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(dir, f))) }, 'stalker-soc');
      const v = (d.extra as { soc: ReturnType<typeof buildSocView> }).soc, m = d.edit!;
      const add = (d.extra as { socAddable: { id: number; section: string }[] }).socAddable;
      m.set('money', 54321); m.set('rank', 650); m.set('reputation', -120); m.set('health', 0.5);
      const bandage = v.inventory.find((g) => g.section === 'bandage');
      if (bandage && bandage.count > 1) m.set('cnt:bandage', 1);
      const ak = add.find((x) => x.section === 'wpn_ak74')!, ammo = add.find((x) => x.section === 'ammo_5.45x39_fmj')!, art = add.find((x) => x.section === 'af_medusa')!;
      m.additions!.add('actor', ak.id, 1); m.additions!.add('actor', ammo.id, 3); m.additions!.add('actor', art.id, 2);
      const out = await m.build();
      const e = await reg.open({ name: f, bytes: out }, 'stalker-soc');
      const w = (e.extra as { soc: ReturnType<typeof buildSocView> }).soc;
      expect(w.actor, f).toMatchObject({ money: 54321, rank: 650, reputation: -120 });
      expect(w.actor!.health, f).toBeCloseTo(0.5, 5);
      expect(w.parse.ok, f).toBe(w.parse.total);
      expect(w.objects.length, f).toBe(v.objects.length + 6 - (bandage && bandage.count > 1 ? bandage.count - 1 : 0));
      const cnt = (x: typeof w, sec: string) => x.inventory.find((g) => g.section === sec)?.count ?? 0;
      expect(cnt(w, 'wpn_ak74'), f).toBe(cnt(v, 'wpn_ak74') + 1);
      expect(cnt(w, 'ammo_5.45x39_fmj'), f).toBe(cnt(v, 'ammo_5.45x39_fmj') + 3);
      expect(cnt(w, 'af_medusa'), f).toBe(cnt(v, 'af_medusa') + 2);
      if (bandage && bandage.count > 1) expect(cnt(w, 'bandage'), f).toBe(1);
      expect(w.inventory.find((g) => g.section === 'ammo_5.45x39_fmj')!.rounds, f).toBeGreaterThanOrEqual(90);
      expect(w.registry!.end, f).toBe(w.registry!.size);
      expect(w.tasks.length, f).toBe(v.tasks.length);
    }
  });
});

describe.skipIf(!saves.length)('задания в настоящих сейвах SoC', () => {
  it('выдать, выполнить, провалить, инфопоршень — реестр после сборки читается и состояния совпадают', async () => {
    const reg = createRegistry([stalkerSoc]);
    for (const f of saves) {
      const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(dir, f))) }, 'stalker-soc');
      const ex = d.extra as { soc: SocView; socTasks?: SocTaskEdit };
      if (!ex.socTasks) continue;
      const v = ex.soc, T = ex.socTasks;
      const active = v.tasks.find((x) => x.state === 1);
      const fresh = Object.keys(v.data!.tasks).find((id) => !v.tasks.some((x) => x.id === id) && v.data!.tasks[id]!.objectives.length > 1)!;
      if (active) T.add({ kind: 'complete', task: active.id });
      T.add({ kind: 'give', task: fresh });
      T.add({ kind: 'info', info: 'gsv_test_info', add: true });
      expect(d.edit!.pending!.count()).toBe(active ? 3 : 2);
      const r = T.preview();
      const out = await d.edit!.build();
      const w = (await reg.open({ name: f, bytes: out }, 'stalker-soc')).extra as { soc: SocView };
      expect(w.soc.parse.ok, f).toBe(w.soc.parse.total);
      expect(w.soc.registry!.end, f).toBe(w.soc.registry!.size);
      for (const x of r.tasks.filter((y) => !y.removed)) {
        const got = w.soc.tasks.find((y) => y.id === x.id);
        expect(got?.state, `${f} ${x.id}`).toBe(x.state);
        expect(got?.objectives.slice(1).map((o) => o.state), `${f} ${x.id}`).toEqual(x.objectives);
      }
      expect(w.soc.infos.some((x) => x.id === 'gsv_test_info'), f).toBe(true);
      if (active) expect(w.soc.tasks.find((x) => x.id === active.id)?.state, f).toBe(2);
    }
  });
});

describe.skipIf(!saves.length)('тайники в настоящих сейвах SoC', () => {
  it('состояние читается; выданный тайник — вещи в ящике, метка на карте, отметка в менеджере', async () => {
    const reg = createRegistry([stalkerSoc]);
    for (const f of saves) {
      const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(dir, f))) }, 'stalker-soc');
      const ex = d.extra as { soc: SocView; socTreasures?: SocTreasureEdit };
      if (!ex.soc.treasures.length) continue;
      expect(ex.soc.treasures.length, f).toBe(Object.keys(data.treasures).length);
      for (const t of ex.soc.treasures.filter((x) => x.state === 1)) expect(t.spot, `${f} ${t.id}`).toBe(true);
      const pick = ex.soc.treasures.filter((t) => t.state === 0 && t.box).slice(0, 3);
      for (const t of pick) ex.socTreasures!.give(t.id);
      const out = await d.edit!.build();
      const w = ((await reg.open({ name: f, bytes: out }, 'stalker-soc')).extra as { soc: SocView }).soc;
      expect(w.parse.ok, f).toBe(w.parse.total);
      expect(w.registry!.end, f).toBe(w.registry!.size);
      expect(w.mapSpots.length, f).toBe(ex.soc.mapSpots.length + pick.length);
      for (const t of pick) {
        const x = w.treasures.find((y) => y.id === t.id)!;
        expect(x.state, `${f} ${t.id}`).toBe(1);
        expect(x.spot, `${f} ${t.id}`).toBe(true);
        const want = t.items.reduce((n, [s, c]) => n + (data.sections[s]?.kind === 'ammo' ? Math.ceil(c / (data.sections[s]!.box ?? c)) : c), 0);
        expect(x.inside.length, `${f} ${t.id}`).toBe(want);
      }
    }
  });
});
