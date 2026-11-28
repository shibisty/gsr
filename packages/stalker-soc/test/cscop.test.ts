// «Чистое небо» и «Зов Припяти» на настоящих сейвах: GSV_CS_SAVES, GSV_COP_SAVES — папки savedgames.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createRegistry, type SaveGame } from '@gsrjs/core';
import { decodeSocData, openSav, parsePlayerLtx, parseSav, savSniff, serializePlayerLtx, STALKER_MESSAGES, useSocData, xrayGameOf, type SocAddable, type SocTaskEdit, type SocTreasureEdit, type SocView } from '../src';

const games = [
  { id: 'stalker-cs', xg: 'cs', dir: process.env.GSV_CS_SAVES ?? '' },
  { id: 'stalker-cop', xg: 'cop', dir: process.env.GSV_COP_SAVES ?? '' },
] as const;
const def = (id: 'stalker-cs' | 'stalker-cop'): SaveGame => ({ id, title: id, hint: '', group: 'S.T.A.L.K.E.R.', extensions: ['sav', 'scop'], sniff: savSniff, open: (i) => openSav(i, id), i18n: { messages: STALKER_MESSAGES } });
const reg = createRegistry([def('stalker-cs'), def('stalker-cop')]);

for (const g of games) {
  const saves = g.dir && existsSync(g.dir) ? readdirSync(g.dir).filter((f) => /\.(sav|scop)$/.test(f)) : [];
  describe.skipIf(!saves.length)(`настоящие сейвы ${g.xg}`, () => {
    useSocData(decodeSocData(new Uint8Array(readFileSync(new URL(`../data/${g.xg}.gsvpack`, import.meta.url)))), g.xg);
    it('игра узнаётся, все объекты (кроме секций без класса) и реестры читаются до байта', async () => {
      for (const f of saves) {
        const bytes = new Uint8Array(readFileSync(join(g.dir, f)));
        expect(xrayGameOf(parseSav(bytes)), f).toBe(g.xg);
        const companions = readdirSync(g.dir).filter((x) => x === f.replace(/\.\w+$/, '.player.ltx')).map((x) => ({ name: x, bytes: new Uint8Array(readFileSync(join(g.dir, x))) }));
        const v = ((await reg.open({ name: f, bytes, companions }, g.id)).extra as { soc: SocView }).soc;
        expect(v.parse.ok + v.parse.unknown, f).toBe(v.parse.total);
        expect(v.registry?.end, f).toBe(v.registry?.size);
        expect(v.actor?.name, f).toBeTruthy();
        expect(v.actor?.level, f).toBeTruthy();
        if (companions.length) expect(v.inventory.length, f).toBeGreaterThan(0);
      }
    });
    it('правка: деньги и новые предметы — после сборки всё читается', async () => {
      for (const f of saves) {
        const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(g.dir, f))) }, g.id);
        const ex = d.extra as { soc: SocView; socAddable: SocAddable[] };
        const m = d.edit!;
        if (!m.fields().some((x) => x.key === 'money')) continue; // игрок в .player.ltx
        m.set('money', 12345);
        const pick = ['medkit', 'af_medusa'].map((s) => ex.socAddable.find((x) => x.section === s)!).filter(Boolean);
        for (const p of pick) m.additions!.add('actor', p.id, 2);
        const w = ((await reg.open({ name: f, bytes: await m.build() }, g.id)).extra as { soc: SocView }).soc;
        expect(w.actor?.money, f).toBe(12345);
        expect(w.parse.ok + w.parse.unknown, f).toBe(w.parse.total);
        expect(w.registry?.end, f).toBe(w.registry?.size);
        for (const p of pick) expect(w.inventory.find((x) => x.section === p.section)?.count ?? 0, `${f} ${p.section}`).toBe((ex.soc.inventory.find((x) => x.section === p.section)?.count ?? 0) + 2);
      }
    });
  });
}

const copDir = process.env.GSV_COP_SAVES ?? '';
const players = copDir && existsSync(copDir) ? readdirSync(copDir).filter((f) => f.endsWith('.player.ltx')) : [];
describe.skipIf(!players.length)('ЗП: .player.ltx и тайники', () => {
  it('.player.ltx читается и пишется байт в байт', () => {
    for (const f of players) {
      const t = new TextDecoder('windows-1251').decode(readFileSync(join(copDir, f)));
      expect(serializePlayerLtx(parsePlayerLtx(t).raw), f).toBe(t);
    }
  });
  it('правка через .player.ltx: деньги, количество, новые предметы; сам сейв не меняется', async () => {
    for (const f of players) {
      const name = f.replace('.player.ltx', '.scop'), bytes = new Uint8Array(readFileSync(join(copDir, name)));
      const d = await reg.open({ name, bytes, companions: [{ name: f, bytes: new Uint8Array(readFileSync(join(copDir, f))) }] }, 'stalker-cop');
      const ex = d.extra as { soc: SocView; socAddable: SocAddable[] }, m = d.edit!;
      m.set('pl:money', 54321);
      const ammo = ex.soc.inventory.find((g) => g.kind === 'ammo')!;
      m.set(`cnt:${ammo.section}`, ammo.count + 2);
      const art = ex.socAddable.find((x) => x.section === 'af_medusa')!;
      m.additions!.add('actor', art.id, 3);
      const out = await m.build(), extra = m.outputs!();
      expect(out, f).toBe(bytes);
      expect(extra[0]?.name, f).toMatch(/_edited\.player\.ltx$/);
      const w = ((await reg.open({ name: m.fileName(), bytes: out, companions: extra }, 'stalker-cop')).extra as { soc: SocView }).soc;
      expect(w.actor?.money, f).toBe(54321);
      expect(w.inventory.find((g) => g.section === ammo.section)?.count, f).toBe(ammo.count + 2);
      expect(w.inventory.find((g) => g.section === 'af_medusa')?.count ?? 0, f).toBe((ex.soc.inventory.find((g) => g.section === 'af_medusa')?.count ?? 0) + 3);
      expect(w.player?.raw.get('player')?.get('item_count'), f).toBe(String(w.player?.items.length));
    }
  });
  it('тайники: 141 из secrets.ltx; выданный — флаг в менеджере и метка на карте', async () => {
    for (const f of readdirSync(copDir).filter((x) => x.endsWith('.scop') && x !== 'all.scop')) {
      const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(copDir, f))) }, 'stalker-cop');
      const ex = d.extra as { soc: SocView; socTreasures?: SocTreasureEdit };
      expect(ex.soc.treasures.length, f).toBe(141);
      const pick = ex.soc.treasures.filter((t) => t.state === 0 && t.inside.length).slice(0, 2);
      for (const t of pick) ex.socTreasures!.give(t.id);
      const w = ((await reg.open({ name: f, bytes: await d.edit!.build() }, 'stalker-cop')).extra as { soc: SocView }).soc;
      expect(w.registry?.end, f).toBe(w.registry?.size);
      for (const t of pick) { const x = w.treasures.find((y) => y.id === t.id)!; expect(x.state, `${f} ${t.id}`).toBe(1); expect(x.spot, `${f} ${t.id}`).toBe(true); }
    }
  });
});

describe('задания ЧН и ЗП: выполнить через инфопоршни task_manager.ltx', () => {
  for (const g of games) {
    const saves = g.dir && existsSync(g.dir) ? readdirSync(g.dir).filter((f) => /\.(sav|scop)$/.test(f)) : [];
    it.skipIf(!saves.length)(g.xg, async () => {
      let checked = 0;
      for (const f of saves) {
        const pl = f.replace(/\.\w+$/, '.player.ltx');
        const companions = readdirSync(g.dir).includes(pl) ? [{ name: pl, bytes: new Uint8Array(readFileSync(join(g.dir, pl))) }] : [];
        const bytes = new Uint8Array(readFileSync(join(g.dir, f)));
        const d = await reg.open({ name: f, bytes, companions }, g.id);
        const ex = d.extra as { soc: SocView; socTasks?: SocTaskEdit };
        const t = ex.soc.tasks.find((x) => x.state === 1 && x.cfg && ex.soc.data?.tasks[x.cfg]?.completeAlts?.some((a) => a.every((c) => /^[+-]/.test(c))));
        if (!t) continue;
        ex.socTasks!.add({ kind: 'complete', task: t.id });
        const r = ex.socTasks!.preview();
        expect(r.unknown, f).toEqual([]);
        expect(r.tasks.find((x) => x.id === t.id)?.state, f).toBe(2);
        const out = await d.edit!.build(), outs = d.edit!.outputs?.() ?? [];
        const w = ((await reg.open({ name: f, bytes: out, companions: outs.length ? outs : companions }, g.id)).extra as { soc: SocView }).soc;
        const infos = companions.length ? parsePlayerLtx(new TextDecoder('windows-1251').decode(outs[0]!.bytes)).infos : w.infos.map((x) => x.id);
        for (const i of r.infosAdded) expect(infos, `${f} ${i}`).toContain(i);
        expect(w.registry?.end, f).toBe(w.registry?.size);
        // игрок в .player.ltx — инфопоршни там, сам сейв не меняется
        if (companions.length) expect(out, f).toBe(bytes);
        checked++;
      }
      expect(checked).toBeGreaterThan(3);
    });
  }
});

const csDir = process.env.GSV_CS_SAVES ?? '';
describe.skipIf(!(csDir && existsSync(join(csDir, 'desctop_autosave.sav'))))('ЧН: тайники (только просмотр)', () => {
  it('301 тайник из treasure_manager.ltx; выданные — по меткам на ящиках; правки нет', async () => {
    for (const [f, given] of [['desctop_autosave.sav', 32], ['alexander_autosave.sav', 0]] as const) {
      const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(csDir, f))) }, 'stalker-cs');
      const ex = d.extra as { soc: SocView; socTreasures?: SocTreasureEdit };
      expect(ex.soc.treasures.length, f).toBe(301);
      expect(ex.soc.treasures.every((t) => t.mode === 'cs' && t.box), f).toBe(true);
      // два тайника делят ящик — поэтому меток 32, а «выданных» по меткам 33
      expect(ex.soc.treasures.filter((t) => t.state === 1).length, f).toBe(given ? given + 1 : 0);
      expect(ex.socTreasures, f).toBeUndefined();
    }
  });
});

describe.skipIf(!(copDir && existsSync(copDir)) || !(csDir && existsSync(csDir)))('переменные скриптов актёра (pstor) и погода', () => {
  it('читаются на всех сейвах ЧН и ЗП; счётчик и флаг правятся на месте', async () => {
    for (const [dir, game] of [[csDir, 'stalker-cs'], [copDir, 'stalker-cop']] as const) {
      for (const f of readdirSync(dir).filter((x) => /\.(sav|scop)$/.test(x) && x !== 'all.scop')) {
        const pl = f.replace(/\.\w+$/, '.player.ltx'), companions = readdirSync(dir).includes(pl) ? [{ name: pl, bytes: new Uint8Array(readFileSync(join(dir, pl))) }] : [];
        const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(dir, f))), companions } as never, game);
        const sc = (d.extra as { soc: SocView }).soc.script;
        expect(sc, `${f}`).not.toBeNull();
        expect(sc!.difficulty, f).toBeLessThanOrEqual(3);
      }
    }
    const f = 'desctop_autosave.sav', d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(csDir, f))) }, 'stalker-cs');
    const sc = (d.extra as { soc: SocView }).soc.script!;
    expect(sc.vars.length).toBe(14);
    expect(sc.weather).toBe('dynamic_default=clear,clear');
    const num = sc.vars.find((x) => x.type === 'number')!, flag = sc.vars.find((x) => x.type === 'bool');
    const m = d.edit!;
    m.set(`pstor:${num.name}`, 7);
    if (flag) m.set(`pstor:${flag.name}`, flag.value ? 0 : 1);
    const w = await reg.open({ name: f, bytes: await m.build() }, 'stalker-cs');
    const sc2 = (w.extra as { soc: SocView }).soc.script!;
    expect(sc2.vars.find((x) => x.name === num.name)!.value).toBe(7);
    if (flag) expect(sc2.vars.find((x) => x.name === flag.name)!.value).toBe(!flag.value);
    expect(sc2.vars.filter((x) => x.name !== num.name && x.name !== flag?.name)).toEqual(sc.vars.filter((x) => x.name !== num.name && x.name !== flag?.name));
  });
});

describe.skipIf(!(copDir && existsSync(join(copDir, 'alexander - найдены военные.scop'))))('логика NPC', () => {
  it('Ковальский: файл логики, активная схема, смарт, переменные wounded_*', async () => {
    const { parseSav, readNpcScript } = await import('../src');
    const s = parseSav(new Uint8Array(readFileSync(join(copDir, 'alexander - найдены военные.scop'))));
    const o = s.objects.find((x) => x.name === 'pri_a17_military_colonel_kovalski8844')!;
    const sc = readNpcScript(o.client)!;
    expect(sc.file).toBe('scripts\\pripyat\\pri_a16_kovalski_start.ltx');
    expect(sc.logic).toBe('logic@pri_a16_kovalski_start');
    expect(sc.active).toBe('walker@stand_base');
    expect(sc.gulag).toBe('pri_a16');
    expect(sc.vars.map((v) => v.name).sort()).toEqual(['wounded_fight', 'wounded_sound', 'wounded_state', 'wounded_victim']);
  });
});

describe.skipIf(!(copDir && existsSync(copDir)))('ЗП: выдача задания', () => {
  it('задание из task_manager.ltx: игровое задание в реестре, запись в менеджере заданий, инфопоршни on_init', async () => {
    const { readCopTaskManager, readActorScript } = await import('../src');
    let checked = 0;
    for (const f of readdirSync(copDir).filter((x) => x.endsWith('.scop') && x !== 'all.scop')) {
      const pl = f.replace(/\.\w+$/, '.player.ltx'), companions = readdirSync(copDir).includes(pl) ? [{ name: pl, bytes: new Uint8Array(readFileSync(join(copDir, pl))) }] : [];
      const d = await reg.open({ name: f, bytes: new Uint8Array(readFileSync(join(copDir, f))), companions } as never, 'stalker-cop');
      const ex = d.extra as { soc: SocView; socTasks?: SocTaskEdit };
      const data = ex.soc.data!, have = new Set(ex.soc.tasks.map((t) => t.id));
      const id = ['pri_a17_task_find_gauss_rifle', 'zat_b14_learn_about_strange_occurrence', 'jup_b9_heli_1_crash'].find((x) => !have.has(x) && data.tasks[x]?.give);
      if (!id) continue;
      ex.socTasks!.add({ kind: 'give', task: id });
      const rep = ex.socTasks!.preview();
      expect(rep.tasks.find((t) => t.id === id)?.isNew, f).toBe(true);
      const bytes = await d.edit!.build();
      const outs = d.edit!.outputs?.() ?? [];
      const w = await reg.open({ name: f, bytes, companions: outs.length ? outs : companions } as never, 'stalker-cop');
      const v2 = (w.extra as { soc: SocView }).soc;
      expect(v2.parse.ok + v2.parse.unknown, f).toBe(v2.parse.total);
      expect(v2.registry?.end, f).toBe(v2.registry?.size);
      const t = v2.registry!.tasks.get(v2.actor!.id) ?? [...v2.registry!.tasks.values()][0]!;
      expect(t.some((x) => x.id === id && x.state === 1), `${f} ${id} в реестре`).toBe(true);
      expect(v2.tasks.some((x) => x.id === id), f).toBe(true);
      const actor = v2.objects.find((o) => o.o.section === 'actor')!, c = actor.o.client;
      const tm = readCopTaskManager(c, data, v2.objects)!;
      expect(tm.tasks.find((x) => x.id === id)?.status, f).toBe(1);
      const sc = readActorScript(c, 'cop')!;
      expect(new DataView(c.buffer, c.byteOffset, c.byteLength).getUint16(c.length - 2, true), f).toBe(c.length - 2 - sc.at);
      // инфопоршни on_init: добавлены (в реестр или в .player.ltx)
      const infos = new Set(v2.player ? v2.player.infos : (v2.registry!.info.get(v2.actor!.id) ?? []).map((x) => x.id));
      for (const i of rep.infosAdded) expect(infos.has(i), `${f} +${i}`).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(3);
  });
});
