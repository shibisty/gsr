// Синтетические сейвы HPL (Penumbra, Amnesia): дерево cSerializeClass в виде, как его печатает TinyXML.
// Схемы — по исходникам игр (SaveHandler.cpp Penumbra: Overture, LuxSavedGameTypes.cpp Amnesia).

export type HNode =
  | { k: 'var'; type: number; name: string; val: string }
  | { k: 'class' | 'class_ptr'; type: string; name: string; kids: HNode[] }
  | { k: 'container'; type: number; name: string; classType?: string; kids: HNode[] };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = (n: number) => n.toFixed(6);
const ws = (s: string) => [...s].map((c) => `${c.charCodeAt(0)} `).join('');

export const hb = (name: string, v: boolean): HNode => ({ k: 'var', type: 1, name, val: v ? 'true' : 'false' });
export const hi = (name: string, v: number): HNode => ({ k: 'var', type: 2, name, val: String(v) });
export const hf = (name: string, v: number): HNode => ({ k: 'var', type: 3, name, val: f(v) });
export const hs = (name: string, v: string): HNode => ({ k: 'var', type: 4, name, val: v });
export const hv3 = (name: string, v: number[]): HNode => ({ k: 'var', type: 8, name, val: v.map(f).join(' ') });
export const hw = (name: string, v: string): HNode => ({ k: 'var', type: 14, name, val: ws(v) });
export const hm = (name: string): HNode => ({ k: 'var', type: 9, name, val: [1, 0, 0, 5, 0, 1, 0, 1, 0, 0, 1, -3, 0, 0, 0, 1].map(f).join(' ') });
export const hcls = (type: string, name: string, kids: HNode[], ptr = false): HNode => ({ k: ptr ? 'class_ptr' : 'class', type, name, kids });
export const hlist = (name: string, classType: string, kids: HNode[]): HNode => ({ k: 'container', type: 100, name, classType, kids: kids.map((c) => (c.k === 'class' ? { ...c, name: '' } : c)) });
export const hptrs = (name: string, kids: HNode[]): HNode => ({ k: 'container', type: 101, name, kids: kids.map((c) => (c.k === 'class' || c.k === 'class_ptr' ? { ...c, k: 'class_ptr' as const, name: '' } : c)) });
export const hints = (name: string, vals: number[]): HNode => ({ k: 'container', type: 2, name, kids: vals.map((v) => ({ k: 'var' as const, type: 2, name: '', val: String(v) })) });

function print(n: HNode, depth: number, out: string[]): void {
  const pad = '    '.repeat(depth);
  if (n.k === 'var') {
    out.push(n.name || depth === 0 ? `${pad}<var type="${n.type}" name="${esc(n.name)}" val="${esc(n.val)}" />` : `${pad}<var val="${esc(n.val)}" />`);
    return;
  }
  const head = n.k === 'container'
    ? `<container type="${n.type}" name="${esc(n.name)}"${n.classType ? ` class_type="${n.classType}"` : ''}`
    : `<${n.k} type="${n.type}" name="${esc(n.name)}"`;
  if (!n.kids.length) { out.push(`${pad}${head} />`); return; }
  out.push(`${pad}${head}>`);
  for (const c of n.kids) print(c, depth + 1, out);
  out.push(`${pad}</${n.k}>`);
}
// Переменная в наборе пишется без type/name: <var val="…" />.
const fixVars = (n: HNode, inList = false): HNode => {
  if (n.k === 'var') return inList ? { ...n, name: '' } : n;
  return { ...n, kids: n.kids.map((c) => fixVars(c, n.k === 'container')) } as HNode;
};

/** Текст XML сейва: <SaveGame> и единственный объект верхнего уровня. */
export function hplXml(top: HNode): string {
  const out = ['<?xml version="1.0" standalone="no" ?>', '<SaveGame>'];
  print(fixVars(top), 1, out);
  out.push('</SaveGame>', '');
  return out.join('\n');
}
export const hplBytes = (top: HNode): Uint8Array => new TextEncoder().encode(hplXml(top));

const scriptVar = (name: string, v: number) => hcls('cScriptVar', '', [hs('msName', name), hi('mlVal', v)]);

/** Penumbra: Overture (cSavedGame). map — текущая карта, episode меняет набор карт. */
export function penumbraSave(o: { map?: string; health?: number; extra?: HNode[] } = {}): HNode {
  const map = o.map ?? 'level01_02_mine_entrance.dae';
  const world = (name: string, game: string, ents: HNode[]) => hcls('cSavedWorld', '', [
    hs('msName', name), hw('msGameName', game), hb('mbFogActive', false), hs('msSkyboxFile', ''),
    hlist('mlstVars', 'cScriptVar', [scriptVar('DoorOpened', 1)]),
    hptrs('mlstEntities', ents),
  ], true);
  const ent = (cls: string, name: string, type: number, file: string, active = true) => hcls(cls, '', [
    hb('mbActive', active), hs('msFileName', file), hs('msName', name), hf('mfHealth', 100), hw('msGameName', ''), hi('mType', type), hm('m_mtxTransform'),
  ], true);
  return hcls('cSavedGame', '', [
    hi('mDifficulty', 1), hs('msOnRadioEndCallback', ''),
    hcls('cPlayer_GlobalSave', 'mPlayer', [
      hi('mlStat_NumOfSaves', 7), hb('mbActive', true), hi('mState', 0), hi('mMoveState', 0),
      hf('mfHealth', o.health ?? 75.5), hf('mfPower', 42.25), hf('mfMass', 50),
      hb('mbFlashlightActive', true), hb('mbFlashlightDisabled', false), hb('mbGlowstickActive', false), hb('mbFlareActive', false), hf('mfFlareTime', 0),
      hv3('mvPosition', [12.5, 1.75, -3]), hf('mfYaw', 1.5), hf('mfPitch', -0.1),
      ...(o.extra ?? []),
    ]),
    hcls('cMapHandler_GlobalSave', 'mMapHandler', [
      hf('mfGameTime', 3725.5), hs('msCurrentMap', map),
      hlist('mvLoadedMaps', 'cMapHandlerLoadedMap_GlobalSave', [
        hcls('cMapHandlerLoadedMap_GlobalSave', '', [hs('msName', 'level01_01_outside.dae'), hf('mfTime', 100)]),
        hcls('cMapHandlerLoadedMap_GlobalSave', '', [hs('msName', map), hf('mfTime', 3700)]),
      ]),
      hlist('mlstTimers', 'cMapHandlerTimer_GlobalSave', []),
    ]),
    hcls('cInventory_GlobalSave', 'mInventory', [
      hb('mbNoteBookActive', true),
      hlist('mlstSlots', 'cInventorySlot_GlobalSave', [hcls('cInventorySlot_GlobalSave', '', [hs('msItemName', 'flashlight')]), hcls('cInventorySlot_GlobalSave', '', [hs('msItemName', '')])]),
      hlist('mvEquipSlots', 'cInventorySlot_GlobalSave', [hcls('cInventorySlot_GlobalSave', '', [hs('msItemName', 'glowstick')])]),
      hlist('mlstItems', 'cInventoryItem_GlobalSave', [
        hcls('cInventoryItem_GlobalSave', '', [hs('msName', 'flashlight'), hw('msGameName', 'Flashlight'), hw('msDescription', 'A trusty flashlight.'), hi('mItemType', 4), hs('msSubType', ''), hs('msEntityFile', 'flashlight.ent'), hb('mbCanBeDropped', false), hb('mbHasCount', false), hi('mlCount', 1)]),
        hcls('cInventoryItem_GlobalSave', '', [hs('msName', 'battery'), hw('msGameName', 'Battery'), hw('msDescription', 'Energy & power.'), hi('mItemType', 3), hs('msSubType', ''), hs('msEntityFile', 'battery.ent'), hb('mbCanBeDropped', true), hb('mbHasCount', true), hi('mlCount', 3)]),
        hcls('cInventoryItem_GlobalSave', '', [hs('msName', 'glowstick'), hw('msGameName', 'Glowstick'), hw('msDescription', ''), hi('mItemType', 7), hs('msSubType', ''), hs('msEntityFile', 'glowstick.ent'), hb('mbCanBeDropped', false), hb('mbHasCount', false), hi('mlCount', 1)]),
      ]),
    ]),
    hcls('cNotebook_GlobalSave', 'mNotebook', [
      hlist('mlstNotes', 'cNotebookNote_GlobalSave', [hcls('cNotebookNote_GlobalSave', '', [hw('msName', 'Letter from Dad'), hb('mbRead', true), hs('msTextCat', 'Notes'), hs('msTextEntry', 'DadLetter')])]),
      hlist('mlstTasks', 'cNotebookTask_GlobalSave', [hcls('cNotebookTask_GlobalSave', '', [hs('msName', 'task_mine'), hw('msText', 'Find a way into the mine.')])]),
    ]),
    hlist('mvSceneLoadedMap', 'cSceneLoadedMap_GlobalSave', []),
    hlist('mlstScriptVars', 'cScriptVar', [scriptVar('GotFlashlight', 1), scriptVar('RadioMsg', 3)]),
    hptrs('mlstWorlds', [
      world('level01_01_outside.dae', 'Outside', [ent('cGameItem_SaveData', 'battery_1', 5, 'battery.ent', false)]),
      world(map, 'Mine Entrance', [{ ...ent('cGameSwingDoor_SaveData', 'door_1', 8, 'door.ent'), kids: [...(ent('cGameSwingDoor_SaveData', 'door_1', 8, 'door.ent') as { kids: HNode[] }).kids, hb('mbLocked', true)] } as HNode, ent('cGameItem_SaveData', 'glowstick_1', 5, 'glowstick.ent')]),
    ]),
  ]);
}

/** Amnesia: The Dark Descent (cLuxSaveGame_SaveData); pigs — вариант A Machine for Pigs. */
export function amnesiaSave(o: { pigs?: boolean; hard?: boolean; oil?: number } = {}): HNode {
  const pigs = !!o.pigs;
  const luxVar = (name: string, v: string) => hcls('cLuxScriptVar', '', [hs('msName', name), hs('msVal', v)]);
  const prop = (name: string, id: number, file: string, active = true) => hcls('cLuxProp_Item_SaveData', '', [
    hs('msName', name), hb('mbFullGameSave', true), hb('mbActive', active), hi('mlEntityType', 0), hi('mlID', id), hs('msFileName', file), hm('m_mtxOnLoadTransform'), hf('mfHealth', 100),
  ], true);
  const item = (name: string, type: number, entry: string, count = 1, amount = 0) => hcls('cLuxInventory_Item_SaveData', '', [
    hs('msName', name), hi('mlType', type), hs('msSubType', entry === 'OilPotion' ? entry : ''), hs('msVal', ''), hs('msExtraVal', ''), hs('msImageFile', `${name}.tga`), hf('mfAmount', amount), hi('mlCount', count),
    hs('msGameNameEntry', `ItemName_${entry}`), hs('msGameDescEntry', `ItemDesc_${entry}`),
  ]);
  const savedMap = (file: string, entry: string, vars: HNode[], ents: HNode[], cls = 'cLuxSavedGameMap') => hcls(cls, '', [
    hs(cls === 'cLuxSavedMap' ? 'msFileName' : 'msName', file), hs('msDisplayNameEntry', entry),
    hi('mlNumberOfQuests', 2), hi('mlTotalCompletionAmount', 40), hi('mlCurrentCompletionAmount', 15),
    ...(cls === 'cLuxSavedMap' ? [hs('msCheckPointName', 'PlayerStart')] : []),
    hptrs(cls === 'cLuxSavedMap' ? 'mlstEntities' : 'mlstFullEntities', ents),
    hlist('mlstVars', 'cLuxScriptVar', vars),
  ], cls !== 'cLuxSavedMap');
  const door = hcls('cLuxProp_SwingDoor_SaveData', '', [
    hs('msName', 'door_study'), hb('mbFullGameSave', true), hb('mbActive', true), hi('mlEntityType', 0), hi('mlID', 20), hs('msFileName', 'entities/door/castle_door.ent'), hm('m_mtxOnLoadTransform'), hf('mfHealth', 100),
    hcls('cEngineMeshEntity_SaveData', 'mMeshEntity', [hb('mbActive', true), hb('mbVisible', true), { k: 'var', type: 9, name: 'm_mtxTransform', val: [1, 0, 0, 2, 0, 1, 0, 0, 0, 0, 1, -6, 0, 0, 0, 1].map((x) => x.toFixed(6)).join(' ') }]),
    hb('mbLocked', true), hb('mbBroken', false), hb('mbClosed', true),
  ], true);
  const grunt = hcls('cLuxEnemy_Grunt_SaveData', '', [
    hs('msName', 'servant_grunt_1'), hb('mbFullGameSave', true), hb('mbActive', true), hi('mlEntityType', 2), hi('mlID', 30), hs('msFileName', 'entities/enemy/servant_grunt.ent'), hm('m_mtxOnLoadTransform'), hf('mfHealth', 100),
    hcls('cEngineCharacterBody_SaveData', 'mCharBody', [hb('mbActive', true), hv3('mvPosition', [8, 1, -2]), hf('mfYaw', 1)]),
  ], true);
  const cur = pigs ? '01_mansion_01.map' : '02_old_archives.map';
  return hcls('cLuxSaveGame_SaveData', '', [
    ...(pigs ? [] : [hb('mbHardmode', !!o.hard)]),
    hs('msMapFolder', 'maps/main/'),
    { ...savedMap(cur, pigs ? 'Mansion01' : 'OldArchives', [luxVar('Door1', '1')], [prop('key_study_1', 12, 'entities/item/key_study/key_study.ent'), prop('potion_oil_1', 13, 'entities/item/potion_oil/potion_oil.ent', false), door, grunt], 'cLuxSavedMap'), name: 'mMap' } as HNode,
    hcls('cLuxInventory_SaveData', 'mInventory', [
      hb('mbDisabled', false), hi('mlEquippedHandItem', -1),
      hlist('mvItems', 'cLuxInventory_Item_SaveData', pigs
        ? [item('lantern', 4, 'Lantern'), item('key_study', 0, 'KeyStudy')]
        : [item('lantern', 4, 'Lantern'), item('potion_oil', 7, 'OilPotion', 2, 0.25), item('key_study', 0, 'KeyStudy'), item('tinderbox', 8, 'Tinderbox', 1)]),
      hlist('mvCombineCallbacks', 'cLuxCombineItemsCallback', []),
    ]),
    hcls('cLuxJournal_SaveData', 'mJournal', [
      hi('mlLastReadTextCat', 0), hi('mlLastReadTextEntry', 0), hi('mlLastReadTextType', 0),
      hlist('mvNotes', 'cLuxNote', [hcls('cLuxNote', '', [hs('msNameEntry', 'Note_CH01L03_VillageTales_Name'), hs('msTextEntry', 'Note_CH01L03_VillageTales_Text'), hs('msIconFile', ''), hs('msImageFile', '')])]),
      hlist('mvDiaryConts', 'cLuxJournal_DiaryCont_SaveData', [hcls('cLuxJournal_DiaryCont_SaveData', '', [hs('msType', 'Daniel'), hlist('mvDiaries', 'cLuxDiary', [hcls('cLuxDiary', '', [hs('msNameEntry', 'Diary_Daniel_Name1'), hs('msTextEntry', 'Diary_Daniel_Text1')])])])]),
      hlist('mvQuestNotes', 'cLuxQuestNote', [hcls('cLuxQuestNote', '', [hb('mbActive', true), hs('msName', '00Trail'), hs('msNameEntry', 'Quest_00Trail_Name'), hs('msTextEntry', 'Quest_00Trail_Text')]), hcls('cLuxQuestNote', '', [hb('mbActive', false), hs('msName', '02Web'), hs('msNameEntry', 'Quest_02Web_Name'), hs('msTextEntry', 'Quest_02Web_Text')])]),
    ]),
    hcls('cLuxPlayer_SaveData', 'mPlayer', [
      hi('mlState', 0), hb('mbActive', true), hf('mfHealth', 64),
      ...(pigs ? [hf('mfInfection', 12)] : [hf('mfSanity', 81.5), hf('mfLampOil', o.oil ?? 37.5)]),
      hf('mfTerror', 0), hi('mlCoins', 0), hi('mlTinderboxes', pigs ? 0 : 9),
      hb('mbLanternOn', false), hb('mbLanternDisabled', false),
      hcls('cEngineCharacterBody_SaveData', 'mCharBody', [hb('mbActive', true), hf('mfMass', 60), hv3('mvPosition', [4, 1.25, -7.5]), hf('mfYaw', 0.5), hf('mfPitch', 0)]),
      hv3('mvCameraAngles', [0, 0.5, 0]),
    ]),
    hcls('cLuxGlobalDataHandler_SaveData', 'mGlobalDataHandler', [hlist('mlstVars', 'cLuxScriptVar', [luxVar('ChapterDone', '1'), luxVar('Ending', 'none')])]),
    hcls('cLuxSavedGameMapCollection', 'mpSavedMaps', [
      hptrs('mlstMaps', [savedMap(pigs ? '00_intro.map' : '01_old_archives.map', pigs ? 'Intro' : 'OldArchives', [luxVar('Visited', '1')], [prop('tinderbox_1', 5, 'tinderbox.ent', false)])]),
    ], true),
  ]);
}
