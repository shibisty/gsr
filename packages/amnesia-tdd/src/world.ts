// Amnesia: объекты текущей карты (для вкладки «Карта» и правки) и добавление предметов в инвентарь.
// Объекты — mMap.mlstEntities (LuxSavedMap): класс сохранения задаёт вид (cLuxProp_Item_SaveData, cLuxProp_SwingDoor_SaveData,
// cLuxProp_LevelDoor_SaveData, cLuxEnemy_*_SaveData…). Текущее место:
// у предметов — первое тело mvBodies[0].m_mtxTransform (матрица по строкам, перенос в m[3], m[7], m[11]; mMeshEntity в
// настоящих сейвах единичная), у врагов — mCharBody.mvPosition и mfYaw; запасное — m_mtxOnLoadTransform.
// Игрок — mPlayer.mCharBody (mvPosition, mfYaw).
// Предмет в инвентаре — cLuxInventory_Item_SaveData (LuxSavedGameTypes.cpp), как его создаёт cLuxInventory::AddItem:
// имя размещения, тип, подтип, msImageFile = graphics/item/<ImageFile>, msGameNameEntry = ItemName_<подтип>,
// msGameDescEntry = ItemDesc_<подтип>, mlCount = 1. Лечение, рассудок, масло (HasCount) складываются в одну строку по подтипу;
// огниво идёт в mPlayer.mlTinderboxes, монеты — в mlCoins (BeforeAddItem), записки и дневники — в журнал (здесь не добавляются).
import { tr } from '@gsrjs/core';
import { HplType, hplMtxPos, hplMtxYaw, type HplEditor, type HplEdits, type HplItemDef, type HplMapObject, type HplNode, type HplObjectKind, type HplSpec } from '@gsrjs/hpl';

/** eLuxItemType. */
export const AM_ITEM = { Puzzle: 0, Coins: 1, Note: 2, Diary: 3, Lantern: 4, Health: 5, Sanity: 6, LampOil: 7, Tinderbox: 8, HandObject: 9 } as const;
/** У A Machine for Pigs нет LampOil: Tinderbox — 7, HandObject — 8. */
export const amItemType = (pigs: boolean, t: number): number => (pigs && t >= AM_ITEM.LampOil ? t + 1 : t);
const stackable = (t: number) => t === AM_ITEM.Health || t === AM_ITEM.Sanity || t === AM_ITEM.LampOil || t === AM_ITEM.Tinderbox;

/** Вид объекта по классу сохранения и файлу сущности. */
export function amKindOf(cls: string, file: string): HplObjectKind | null {
  const f = file.toLowerCase().replace(/^.*\//, '');
  if (/Enemy/.test(cls)) return 'enemy';
  if (cls === 'cLuxProp_LevelDoor_SaveData') return 'exit';
  if (cls === 'cLuxProp_SwingDoor_SaveData') return 'door';
  if (cls === 'cLuxProp_Item_SaveData') {
    if (/^(note|diary)/.test(f)) return 'note';
    if (/^key/.test(f)) return 'key';
    if (/^(potion|tinderbox|coins|lantern)/.test(f)) return 'supply';
    return 'item';
  }
  if (/^cLuxArea/.test(cls)) return null;
  return 'other';
}

const posOf = (n: HplNode): [number, number, number] | null => {
  const body = n.child('mCharBody');
  const v = body?.vec('mvPosition');
  if (v && v.length === 3) return [v[0]!, v[1]!, v[2]!];
  // текущее место — первое физическое тело (mvBodies[0]); mMeshEntity.m_mtxTransform в сейвах единичная
  const body0 = hplMtxPos(n.items('mvBodies')[0]?.vec('m_mtxTransform') ?? []);
  if (body0) return body0;
  const mesh = hplMtxPos(n.child('mMeshEntity')?.vec('m_mtxTransform') ?? []);
  if (mesh && (mesh[0] || mesh[1] || mesh[2])) return mesh;
  return hplMtxPos(n.vec('m_mtxOnLoadTransform'));
};

export interface AmWorldCtx {
  pigs: boolean;
  /** Название предмета по подтипу (ItemName_<подтип>). */
  itemName(sub: string): string | undefined;
  /** Каталог предметов набора данных. */
  items: HplItemDef[];
}

/** Объекты текущей карты; при ed — поля правки (запереть/отпереть, включить/выключить врага, подобрать предмет). */
export function amObjects(top: HplNode, ctx: AmWorldCtx, ed?: HplEdits): HplMapObject[] {
  const out: HplMapObject[] = [];
  const p = top.child('mPlayer'), body = p?.child('mCharBody');
  const pv = body?.vec('mvPosition') ?? [];
  if (pv.length === 3) out.push({ id: 'player', kind: 'player', name: 'player', label: tr('am.map.player'), cls: 'cLuxPlayer_SaveData', file: '', pos: [pv[0]!, pv[1]!, pv[2]!], yaw: body!.num('mfYaw'), active: true });
  const ents = top.child('mMap')?.items('mlstEntities') ?? [];
  const byEnt = new Map(ctx.items.map((d) => [d.ent.toLowerCase(), d]));
  for (const n of ents) {
    const cls = n.type, file = n.str('msFileName');
    const kind = amKindOf(cls, file);
    if (!kind) continue;
    const pos = posOf(n);
    if (!pos) continue;
    const name = n.str('msName');
    const sub = n.str('msSubItemTypeName');
    const def = byEnt.get(file.toLowerCase());
    const label = kind === 'enemy' ? cls.replace(/^cLuxEnemy_?/, '').replace(/_SaveData$/, '') || name
      : (sub && ctx.itemName(sub)) || (def && ctx.itemName(def.sub)) || name;
    const o: HplMapObject = {
      id: n.path(), kind, name, label, cls, file, pos, active: n.bool('mbActive', true),
      ...(kind === 'enemy' ? { yaw: n.child('mCharBody')?.num('mfYaw') ?? hplMtxYaw(n.vec('m_mtxOnLoadTransform')), health: n.num('mfHealth') } : {}),
      ...(n.child('mbLocked') ? { locked: n.bool('mbLocked') } : {}),
      ...(kind === 'exit' ? { target: n.str('msMapFile') } : {}),
      edits: [],
    };
    if (ed) {
      const g = tr('am.edit.world');
      const lbl = `${label}${label !== name ? ` (${name})` : ''}`;
      if (n.child('mbLocked')) { const k = ed.add(n.child('mbLocked'), g, `${lbl}: ${tr('am.edit.locked')}`); if (k) o.edits!.push({ key: k, label: tr('am.edit.locked') }); }
      if (kind === 'enemy') {
        const k = ed.add(n.child('mbActive'), g, `${lbl}: ${tr('am.edit.enemyActive')}`);
        if (k) o.edits!.push({ key: k, label: tr('am.edit.enemyActive') });
      }
      if ((kind === 'item' || kind === 'key' || kind === 'supply') && o.active && def) {
        const key = `pick:${n.path()}`;
        ed.action({ key, group: g, label: `${lbl}: ${tr('am.edit.pick')}`, kind: 'bool', value: 0 }, (e, v) => {
          if (v !== 1 && v !== '1') return;
          e.set(n.child('mbActive')!, false);
          amAddItem(top, e, ctx.pigs, def, name, 1);
        });
        o.edits!.push({ key, label: tr('am.edit.pick') });
      }
    }
    out.push(o);
  }
  return out;
}

const pending = new WeakMap<HplEditor, Map<string, { node: HplNode | null; add: number; spec?: HplSpec }>>();

/** Положить предмет в инвентарь (как AddItem игры); вызовы в одной сборке складываются. */
export function amAddItem(top: HplNode, ed: HplEditor, pigs: boolean, def: HplItemDef, name: string, count: number): void {
  const p = top.child('mPlayer');
  const type = amItemType(pigs, def.type);
  const tinder = pigs ? 7 : AM_ITEM.Tinderbox;
  if (type === tinder && p?.child('mlTinderboxes')) { bump(ed, p.child('mlTinderboxes')!, count); return; }
  if (type === AM_ITEM.Coins && p?.child('mlCoins')) { bump(ed, p.child('mlCoins')!, Math.round(def.amount || 1) * count); return; }
  if (type === AM_ITEM.Note || type === AM_ITEM.Diary) return;
  const list = top.child('mInventory')?.child('mvItems');
  if (!list) return;
  const have = list.children.find((it) => stackable(def.type) && it.str('msSubType') === def.sub);
  if (have) { bump(ed, have.child('mlCount')!, count); return; }
  const add = (nm: string, c: number): HplSpec => ({
    class: 'cLuxInventory_Item_SaveData', kids: [
      { var: 'msName', type: HplType.String, val: nm },
      { var: 'mlType', type: HplType.Int32, val: type },
      { var: 'msSubType', type: HplType.String, val: def.sub },
      { var: 'msVal', type: HplType.String, val: '' },
      { var: 'msExtraVal', type: HplType.String, val: '' },
      { var: 'msImageFile', type: HplType.String, val: `graphics/item/${def.image}` },
      { var: 'mfAmount', type: HplType.Float32, val: def.amount },
      { var: 'mlCount', type: HplType.Int32, val: c },
      { var: 'msGameNameEntry', type: HplType.String, val: `ItemName_${def.sub}` },
      { var: 'msGameDescEntry', type: HplType.String, val: `ItemDesc_${def.sub}` },
    ],
  });
  if (stackable(def.type)) {
    // одна строка на подтип: повторные добавления в этой же сборке меняют её счётчик
    let m = pending.get(ed);
    if (!m) pending.set(ed, (m = new Map()));
    const x = m.get(def.sub);
    if (x) { x.add += count; (x.spec as { kids: HplSpec[] }).kids[7] = { var: 'mlCount', type: HplType.Int32, val: x.add }; return; }
    const spec = add(name, count);
    m.set(def.sub, { node: null, add: count, spec });
    ed.append(list, spec);
    return;
  }
  for (let i = 0; i < count; i++) ed.append(list, add(i ? `${name}_${i + 1}` : name, 1));
}

const bumps = new WeakMap<HplEditor, Map<HplNode, number>>();
function bump(ed: HplEditor, node: HplNode, by: number): void {
  let m = bumps.get(ed);
  if (!m) bumps.set(ed, (m = new Map()));
  const v = (m.get(node) ?? Math.trunc(Number(node.value()))) + by;
  m.set(node, v);
  ed.set(node, v);
}
