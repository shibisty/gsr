// Игрок VTMB из .HL1 текущей карты: характеристики (Base/Current), задания, опыт, инвентарь.
import { entityBlocks, fieldInt, fieldStr, i32, readField, utlStructs, type Block, type Entity, type Field, type Hl1 } from './format';

export const ATTRIBUTES = ['strength', 'dexterity', 'stamina', 'charisma', 'manipulation', 'appearance', 'perception', 'intelligence', 'wits'] as const;
export const ABILITIES = ['brawl', 'dodge', 'intimidate', 'subterfuge', 'firearms', 'melee', 'security', 'stealth', 'computers', 'finance', 'investigation', 'academics'] as const;
export const DISCIPLINES = ['animalism', 'auspex', 'blood_healing', 'celerity', 'corpus_vampirus', 'dementation', 'dominate', 'fortitude', 'obfuscate', 'potence', 'presence', 'protean', 'thaumaturgy'] as const;
export const VALUES = ['experience', 'humanity', 'bloodpool', 'bloodpool_max', 'generation', 'level', 'max_health', 'health', 'armor_rating'] as const;

export type StatKind = 'attribute' | 'ability' | 'discipline';
/** Имя поля массива характеристик в сохранении. */
export function statField(kind: StatKind, key: string, cur: boolean): string {
  const arr = kind === 'attribute' ? 'Attributes' : kind === 'ability' ? 'Abilities' : 'Disciplines';
  return `m_iV${arr}${cur ? 'Current' : 'Base'}[ v_${kind}_${key} ]`;
}

export interface FieldRef { block: Block; field: Field }
export interface VtmbItemState { entity: Entity; classname: string; count: number; invPos: number; ammo: number | null; countField?: Field }
export interface VtmbQuestState { title: string; state: number; order: number }
export interface VtmbPlayer {
  entity: Entity;
  blocks: Block[];
  fields: Map<string, FieldRef>;
  name: string;
  model: string;
  female: boolean;
  health: number;
  maxHealth: number;
  /** Значение характеристики: base и current (0 — поля нет в сейве). */
  stat(kind: StatKind, key: string): { base: number; cur: number };
  quests: VtmbQuestState[];
  exp: string[];
  effects: string[];
  /** Почта: терминал и флаги писем (1 — прочитано). */
  emails: { terminal: string; flags: number[] }[];
  items: VtmbItemState[];
  /** Блок, куда дописывать отсутствующие поля характеристик. */
  statBlock: Block | null;
  money: number | null;
}

export function readPlayer(h: Hl1): VtmbPlayer | null {
  const e = h.entities.find((x) => x.classname === 'player' && x.size);
  if (!e) return null;
  const blocks = entityBlocks(h, e), fields = new Map<string, FieldRef>();
  for (const b of blocks) for (const f of b.fields) if (!fields.has(f.name)) fields.set(f.name, { block: b, field: f });
  const F = (n: string) => fields.get(n)?.field;
  const I = (n: string, d = 0) => fieldInt(h, F(n), d);
  const stat = (kind: StatKind, key: string) => ({ base: I(statField(kind, key, false)), cur: I(statField(kind, key, true)) });

  const quests: VtmbQuestState[] = [];
  const ql = F('m_QuestList');
  if (ql) for (const s of utlStructs(h, ql)) {
    const g = (n: string) => s.fields.find((f) => f.name === n);
    quests.push({ title: fieldStr(h, g('szTitle')), state: fieldInt(h, g('idxState')), order: fieldInt(h, g('iOrder')) });
  }
  const exp: string[] = [];
  const el = F('m_ExpList');
  if (el) for (const s of utlStructs(h, el)) exp.push(fieldStr(h, s.fields.find((f) => f.name === 'szTitle')));
  const em = F('m_GlobalEmailFlags');
  const emails = em ? utlStructs(h, em).map((st) => {
    const fl = st.fields.find((f) => f.name === 'EmailFlags');
    const flags: number[] = [];
    if (fl) for (let k = 0; k + 4 <= fl.size; k += 4) flags.push(i32(h.rest, fl.at + k));
    return { terminal: fieldStr(h, st.fields.find((f) => f.name === 'szEntityName')), flags };
  }) : [];
  // m_tEffectList: строки эффектов («clan (ventrue)», «history (…)»)
  const effects: string[] = [];
  const ef = F('m_tEffectList');
  if (ef) {
    const raw = new TextDecoder('latin1').decode(h.rest.subarray(ef.at, ef.at + ef.size));
    for (const m of raw.matchAll(/[\x20-\x7e]{4,}/g)) effects.push(m[0]);
  }

  // предметы: сущности, у которых владелец — игрок (EHANDLE = номер в таблице сущностей)
  const items: VtmbItemState[] = [];
  for (const x of h.entities) {
    if (x === e || !x.size || !/^(item_|weapon_)/.test(x.classname)) continue;
    const bl = entityBlocks(h, x), ff = new Map<string, Field>();
    for (const b of bl) for (const f of b.fields) if (!ff.has(f.name)) ff.set(f.name, f);
    const owner = fieldInt(h, ff.get('m_hOwner') ?? ff.get('m_hOwnerEntity'), -1);
    if (owner !== e.id) continue;
    const cf = ff.get('m_iItemCount'), mag = ff.get('m_iMagazineCurAmts');
    const ammo = mag && mag.size >= 4 ? i32(h.rest, mag.at) : null;
    items.push({ entity: x, classname: x.classname, count: fieldInt(h, cf, 1), invPos: fieldInt(h, ff.get('m_iInvenPos'), -1), ammo: ammo !== null && ammo >= 0 ? ammo : null, countField: cf });
  }
  items.sort((a, b) => a.invPos - b.invPos);

  const statBlock = fields.get(statField('attribute', 'strength', false))?.block ?? blocks.find((b) => b.cls === 'CBaseCombatCharacter') ?? null;
  let money: number | null = null;
  for (const [n, r] of fields) if (/money|cash/i.test(n) && r.field.size === 4) { money = i32(h.rest, r.field.at); break; }
  const model = fieldStr(h, F('m_ModelName'));
  return {
    entity: e, blocks, fields,
    name: netname(h, F('pl')) || printable(fieldStr(h, F('m_sPlayerName'), new TextDecoder('windows-1251'))),
    model, female: /\/female\//i.test(model),
    health: I('m_iHealth'), maxHealth: I('m_iMaxHealth'),
    stat, quests, exp, effects, emails, items, statBlock, money,
  };
}

const printable = (x: string) => (/^[^\x00-\x1f]+$/.test(x) ? x : '');

function netname(h: Hl1, pl: Field | undefined): string {
  if (!pl || pl.size < 8) return '';
  try {
    const head = readField(h.rest, pl.at, h.syms);
    let p = head.at + head.size;
    while (p < pl.at + pl.size) { const f = readField(h.rest, p, h.syms); if (f.name === 'netname') return fieldStr(h, f, new TextDecoder('windows-1251')); p = f.at + f.size; }
  } catch { /* нет имени */ }
  return '';
}

/** Объект карты для вкладки «Карта». */
export interface VtmbObject { id: number; cls: string; name: string; model: string; dialog: string; template: string; pos: [number, number, number]; kind: 'player' | 'npc' | 'animal' | 'item' | 'door' | 'hack' | 'other'; owner: number; health: number | null }

/** Сущности карты с положением (из m_vecAbsOrigin). */
export function mapObjects(h: Hl1): VtmbObject[] {
  const out: VtmbObject[] = [];
  for (const e of h.entities) {
    if (!e.size) continue;
    const c = e.classname;
    const kind: VtmbObject['kind'] | null = c === 'player' ? 'player' : /^npc_v(rat|dog|cat|bird|pigeon|seagull)/i.test(c) ? 'animal' : /^npc_/i.test(c) && c !== 'npc_maker' ? 'npc'
      : /^item_/.test(c) ? 'item' : /^prop_door|^func_door|^prop_padlock/.test(c) ? 'door' : c === 'prop_hacking' ? 'hack' : null;
    if (!kind) continue;
    const ff = new Map<string, Field>();
    for (const b of entityBlocks(h, e)) for (const f of b.fields) if (!ff.has(f.name)) ff.set(f.name, f);
    const o = ff.get('m_vecAbsOrigin') ?? ff.get('m_vecOrigin');
    if (!o || o.size !== 12) continue;
    const dv = new DataView(h.rest.buffer, h.rest.byteOffset + o.at, 12);
    const owner = fieldInt(h, ff.get('m_hOwner') ?? ff.get('m_hOwnerEntity'), -1);
    const hp = ff.get('m_iHealth');
    out.push({ id: e.id, cls: c, name: fieldStr(h, ff.get('m_iName')), model: fieldStr(h, ff.get('m_ModelName')), dialog: fieldStr(h, ff.get('m_iDialog')), template: fieldStr(h, ff.get('m_statTemplate')), pos: [dv.getFloat32(0, true), dv.getFloat32(4, true), dv.getFloat32(8, true)], kind, owner, health: hp ? fieldInt(h, hp) : null });
  }
  return out;
}
