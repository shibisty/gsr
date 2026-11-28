// Сборка OpenXRay пользователя для «Зова Припяти» (объекты версии 129) хранит игрока рядом с сейвом:
// <сейв>.player.ltx — [player] (деньги, здоровье, ранг, репутация, слоты), [info] (инфопоршни), [item_NNN] (инвентарь).
// В самом .scop у актёра тогда нет предметов. Файл пишет CInifile движка: секции и ключи по алфавиту,
// «        ключ (до 33 знаков)= значение», после секции — строка из пробела, переводы строк CRLF.
import { parseLtx } from './ltx';
import type { SocData } from './data';

export interface XrayPlayerItem { section: string; condition: number; box?: number; slot: number; place: number; uses?: number }
export interface XrayPlayer {
  money?: number; health?: number; rank?: number; reputation?: number; community?: number;
  radiation?: number; satiety?: number; psyHealth?: number; power?: number;
  infos: string[];
  items: XrayPlayerItem[];
  quickSlots: string[];
  /** Секции файла как есть: имя → пары ключ/значение (для записи). */
  raw: Map<string, Map<string, string>>;
}

const num = (v: string | undefined) => { const n = v === undefined || v === '' ? NaN : Number(v); return Number.isFinite(n) ? n : undefined; };
const ITEM = /^item_\d+$/;

export function parsePlayerLtx(text: string): XrayPlayer {
  const secs = parseLtx('player.ltx', () => text);
  const raw = new Map<string, Map<string, string>>([...secs].map(([k, s]) => [k, new Map(s.keys)]));
  const p = raw.get('player') ?? new Map<string, string>();
  const info = raw.get('info');
  const infos = info ? [...info].sort((a, b) => Number(a[0]) - Number(b[0])).map(([, v]) => v).filter(Boolean) : [];
  const items: XrayPlayerItem[] = [];
  for (const [name, k] of [...raw].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!ITEM.test(name)) continue;
    const section = k.get('section');
    if (!section) continue;
    const it: XrayPlayerItem = { section, condition: num(k.get('condition')) ?? 1, slot: num(k.get('slot')) ?? 0, place: num(k.get('place')) ?? 0 };
    const box = num(k.get('box_curr')); if (box !== undefined) it.box = box;
    const uses = num(k.get('uses')); if (uses !== undefined) it.uses = uses;
    items.push(it);
  }
  const out: XrayPlayer = { infos, items, quickSlots: [0, 1, 2, 3].map((i) => p.get(`quick_slot_${i}`) ?? '').filter(Boolean), raw };
  const set = (key: keyof XrayPlayer, k: string) => { const v = num(p.get(k)); if (v !== undefined) (out as unknown as Record<string, number>)[key] = v; };
  set('money', 'money'); set('health', 'health'); set('rank', 'rank'); set('reputation', 'reputation'); set('community', 'community');
  set('radiation', 'radiation'); set('satiety', 'satiety'); set('psyHealth', 'psy_health'); set('power', 'power');
  return out;
}

/** Записать секции так, как пишет движок (CInifile::save_as). */
export function serializePlayerLtx(raw: Map<string, Map<string, string>>): string {
  const lines: string[] = [];
  for (const name of [...raw.keys()].sort()) {
    lines.push(`[${name}]`);
    for (const k of [...raw.get(name)!.keys()].sort()) lines.push(`        ${k.padEnd(33)}= ${raw.get(name)!.get(k)}`.trimEnd());
    lines.push(' ');
  }
  return lines.join('\r\n') + '\r\n';
}

export interface PlayerEdit {
  player?: Partial<Record<'money' | 'health' | 'rank' | 'reputation', number>>;
  /** Новое количество предметов секции (меньше — последние удаляются, больше — добавляются копии). */
  counts?: Map<string, number>;
  /** Новые предметы: секция → количество. */
  add?: Map<string, number>;
  /** Новый список инфопоршней ([info] 0…n-1, info_count). */
  infos?: string[];
}

/**
 * Правка .player.ltx: поля [player], количество предметов, новые предметы (в рюкзак: place 3, slot 0, состояние 100 %,
 * пачка полная, магазин пуст). Новый предмет — копия ключей такого же предмета из файла, иначе предмета того же вида.
 */
export function editPlayerLtx(pl: XrayPlayer, e: PlayerEdit, d: SocData | null): string {
  const raw = new Map([...pl.raw].map(([k, v]) => [k, new Map(v)]));
  const p = raw.get('player') ?? new Map<string, string>();
  raw.set('player', p);
  for (const [k, v] of Object.entries(e.player ?? {})) if (v !== undefined) p.set(k, k === 'health' ? v.toFixed(4) : String(Math.round(v)));
  let items = [...raw].filter(([k]) => ITEM.test(k)).sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => v);
  for (const [k] of [...raw]) if (ITEM.test(k)) raw.delete(k);
  const want = new Map<string, number>();
  for (const [section, n] of e.counts ?? []) {
    const have = items.filter((x) => x.get('section') === section);
    if (n < have.length) { const drop = new Set(have.slice(n)); items = items.filter((x) => !drop.has(x)); }
    else if (n > have.length) want.set(section, (want.get(section) ?? 0) + n - have.length);
  }
  for (const [section, n] of e.add ?? []) want.set(section, (want.get(section) ?? 0) + n);
  for (const [section, n] of want) {
    const sec = d?.sections[section];
    const same = items.find((x) => x.get('section') === section);
    const kin = same ?? items.find((x) => d?.sections[x.get('section') ?? '']?.kind === sec?.kind);
    for (let i = 0; i < n; i++) {
      const it = new Map<string, string>();
      if (kin) for (const k of kin.keys()) it.set(k, '0');
      it.set('blueprint', sec?.bp ?? ''); it.set('condition', '1.0000'); it.set('place', '3'); it.set('section', section); it.set('slot', '0');
      if (sec?.kind === 'ammo' || sec?.box) it.set('box_curr', String(sec?.box ?? 1));
      else it.delete('box_curr');
      if (sec?.kind === 'food' || sec?.kind === 'medicine') it.set('uses', same?.get('uses') ?? String(sec?.portions ?? 1));
      else it.delete('uses');
      if (sec?.kind === 'weapon') { for (const k of ['addons', 'ammo_elapsed', 'ammo_type']) it.set(k, '0'); }
      else for (const k of ['addons', 'ammo_elapsed', 'ammo_type', 'ammo2_elapsed', 'ammo2_type']) it.delete(k);
      items.push(it);
    }
  }
  if (e.infos) {
    raw.set('info', new Map(e.infos.map((x, i) => [String(i), x])));
    p.set('info_count', String(e.infos.length));
  }
  items.forEach((it, i) => raw.set(`item_${String(i).padStart(3, '0')}`, it));
  p.set('item_count', String(items.length));
  return serializePlayerLtx(raw);
}

/** Текст → windows-1251 (как пишет движок). */
export function encodePlayerLtx(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    out[i] = c < 128 ? c : c >= 0x410 && c <= 0x44f ? c - 0x350 : c === 0x401 ? 0xa8 : c === 0x451 ? 0xb8 : 0x3f;
  }
  return out;
}
