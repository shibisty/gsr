// Penumbra: объекты карт (mlstWorlds → cSavedWorld.mlstEntities) для вкладки «Карта» и правки, предметы в инвентарь.
// Объекты — iGameEntity_SaveData и наследники (GameEntity.h): m_mtxTransform (матрица по строкам, перенос в m[3], m[7], m[11]);
// у врагов (iGameEnemy_SaveData) — mvCharBodyPosition / mvCharBodyRotation. cGameItem_SaveData — предмет, cGameSwingDoor_SaveData —
// дверь (mbLocked), cGameLink_SaveData — переход на другую карту (msMapFile). Игрок — mPlayer.mvPosition, mfYaw.
// Предмет инвентаря — cInventoryItem_GlobalSave (Inventory.cpp, SaveToGlobal), как его заводит InitFromFile по .ent:
// MAIN Subtype, GAME ItemType, ImageFile, CanBeDropped, HasCount, Count, HudModelFile/Name, NameCat/NameEntry; виден он,
// только если лежит в ячейке: первая пустая ячейка mlstSlots получает msItemName. Одинаковые предметы со счётчиком
// (тот же тип и подтип) складываются.
import { tr } from '@gsrjs/core';
import { HplType, hplMtxPos, hplMtxYaw, type HplEditor, type HplEdits, type HplItemDef, type HplMapObject, type HplNode, type HplObjectKind, type HplSpec } from '@gsrjs/hpl';

export function pnKindOf(cls: string, file: string): HplObjectKind | null {
  const f = file.toLowerCase().replace(/^.*\//, '');
  if (/Enemy/.test(cls)) return 'enemy';
  if (cls === 'cGameLink_SaveData') return 'exit';
  if (cls === 'cGameSwingDoor_SaveData') return 'door';
  if (cls === 'cGameItem_SaveData') {
    if (/note|diary|letter|notebook/.test(f)) return 'note';
    if (/key/.test(f)) return 'key';
    if (/battery|glowstick|flare|painkiller|food|medkit/.test(f)) return 'supply';
    return 'item';
  }
  if (/Area_SaveData$/.test(cls) || cls === 'cGameLadder_SaveData') return null;
  return 'other';
}

export interface PnWorldCtx { items: HplItemDef[] }

/** Объекты карты world (cSavedWorld); игрок — только на текущей карте. */
export function pnObjects(top: HplNode, world: HplNode | undefined, isCurrent: boolean, ctx: PnWorldCtx, ed?: HplEdits): HplMapObject[] {
  const out: HplMapObject[] = [];
  const p = top.child('mPlayer');
  const pv = p?.vec('mvPosition') ?? [];
  if (isCurrent && pv.length === 3) out.push({ id: 'player', kind: 'player', name: 'player', label: tr('pn.map.player'), cls: 'cPlayer_GlobalSave', file: '', pos: [pv[0]!, pv[1]!, pv[2]!], yaw: p!.num('mfYaw'), active: true });
  if (!world) return out;
  const byEnt = new Map(ctx.items.map((d) => [d.ent.toLowerCase().replace(/^.*\//, ''), d]));
  for (const n of world.items('mlstEntities')) {
    const cls = n.type, file = n.str('msFileName');
    const kind = pnKindOf(cls, file);
    if (!kind) continue;
    const cb = n.vec('mvCharBodyPosition');
    const pos = (cb.length === 3 ? [cb[0]!, cb[1]!, cb[2]!] as [number, number, number] : null) ?? hplMtxPos(n.vec('m_mtxTransform'));
    if (!pos) continue;
    const name = n.str('msName');
    const label = n.wstr('msGameName') || (kind === 'enemy' ? cls.replace(/^c(Game)?Enemy_?/, '').replace(/_SaveData$/, '') : '') || name;
    const def = byEnt.get(file.toLowerCase().replace(/^.*\//, ''));
    const o: HplMapObject = {
      id: n.path(), kind, name, label, cls, file, pos, active: n.bool('mbActive', true), health: n.child('mfHealth') ? n.num('mfHealth') : undefined,
      yaw: kind === 'enemy' ? (n.vec('mvCharBodyRotation')[1] ?? 0) : hplMtxYaw(n.vec('m_mtxTransform')),
      ...(n.child('mbLocked') ? { locked: n.bool('mbLocked') } : {}),
      ...(kind === 'exit' ? { target: n.str('msMapFile') } : {}),
      edits: [],
    };
    if (ed) {
      const g = tr('pn.edit.world');
      const lbl = `${label}${label !== name ? ` (${name})` : ''}`;
      if (n.child('mbLocked')) { const k = ed.add(n.child('mbLocked'), g, `${lbl}: ${tr('pn.edit.locked')}`); if (k) o.edits!.push({ key: k, label: tr('pn.edit.locked') }); }
      if (kind === 'enemy') { const k = ed.add(n.child('mbActive'), g, `${lbl}: ${tr('pn.edit.enemyActive')}`); if (k) o.edits!.push({ key: k, label: tr('pn.edit.enemyActive') }); }
      if ((kind === 'item' || kind === 'key' || kind === 'supply' || kind === 'note') && o.active && def) {
        const key = `pick:${n.path()}`;
        ed.action({ key, group: g, label: `${lbl}: ${tr('pn.edit.pick')}`, kind: 'bool', value: 0 }, (e, v) => {
          if (v !== 1 && v !== '1') return;
          e.set(n.child('mbActive')!, false);
          pnAddItem(top, e, def, name, 1);
        });
        o.edits!.push({ key, label: tr('pn.edit.pick') });
      }
    }
    out.push(o);
  }
  return out;
}

const state = new WeakMap<HplEditor, { counts: Map<HplNode, number>; added: Map<string, HplSpec & { kids: HplSpec[] }>; slots: Set<HplNode> }>();

/** Положить предмет в инвентарь Penumbra (как cInventory::AddItem). */
export function pnAddItem(top: HplNode, ed: HplEditor, def: HplItemDef, name: string, count: number): void {
  const inv = top.child('mInventory');
  const list = inv?.child('mlstItems');
  if (!inv || !list) return;
  let st = state.get(ed);
  if (!st) state.set(ed, (st = { counts: new Map(), added: new Map(), slots: new Set() }));
  const key = `${def.type}|${def.sub}`;
  if (def.hasCount) {
    const have = list.children.find((it) => it.int('mItemType') === def.type && it.str('msSubType') === def.sub && it.bool('mbHasCount'));
    if (have) { const c = (st.counts.get(have) ?? have.int('mlCount')) + count * (def.amount || 1); st.counts.set(have, c); ed.set(have.child('mlCount')!, c); return; }
    const x = st.added.get(key);
    if (x) { const k = x.kids.find((q) => 'var' in q && q.var === 'mlCount') as { val: number }; k.val += count * (def.amount || 1); return; }
  }
  const taken = new Set(list.children.map((it) => it.str('msName')));
  for (let i = 0; i < (def.hasCount ? 1 : count); i++) {
    let nm = name, k = 2;
    while (taken.has(nm)) nm = `${name}_${k++}`;
    taken.add(nm);
    const spec = {
      class: 'cInventoryItem_GlobalSave', kids: [
        { var: 'msName', type: HplType.String, val: nm },
        { var: 'msGameName', type: HplType.WString, val: def.title ?? def.sub },
        { var: 'msDescription', type: HplType.WString, val: def.desc ?? '' },
        { var: 'mItemType', type: HplType.Int32, val: def.type },
        { var: 'msSubType', type: HplType.String, val: def.sub },
        { var: 'msEntityFile', type: HplType.String, val: def.ent.replace(/^.*\//, '') },
        { var: 'msGfxObjectFile', type: HplType.String, val: def.image },
        { var: 'msHudModelFile', type: HplType.String, val: def.hud?.model ?? '' },
        { var: 'msHudModelName', type: HplType.String, val: def.hud?.name ?? '' },
        { var: 'mbCanBeDropped', type: HplType.Bool, val: def.canDrop ?? true },
        { var: 'mbHasCount', type: HplType.Bool, val: !!def.hasCount },
        { var: 'mlCount', type: HplType.Int32, val: def.hasCount ? count * (def.amount || 1) : 1 },
      ] as HplSpec[],
    };
    ed.append(list, spec);
    if (def.hasCount) st.added.set(key, spec);
    // в первую свободную ячейку
    const slot = inv.items('mlstSlots').find((s) => !s.str('msItemName') && !st!.slots.has(s));
    if (slot?.child('msItemName')) { st.slots.add(slot); ed.set(slot.child('msItemName')!, nm); }
  }
}
