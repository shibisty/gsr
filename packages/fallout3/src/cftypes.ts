// Типы changeForms в сейвах New Vegas. Сверено с FalloutNV.esm: FormID changeForms каждого номера — записи этого типа.
// Номера, которые в настоящих сейвах не встретились, не подписаны (показываются числом).
export const CF_TYPES_FNV: Record<number, string> = {
  0: 'REFR', 1: 'ACHR', 2: 'ACRE', 4: 'PGRE', 7: 'CELL', 8: 'INFO', 9: 'QUST', 10: 'NPC_', 11: 'CREA', 13: 'TACT',
  31: 'NOTE', 32: 'ECZN', 33: 'CLAS', 34: 'FACT', 35: 'PACK', 37: 'FLST', 40: 'LVLI', 43: 'REPU', 50: 'CHAL',
};
export const cfTypeNameFnv = (t: number): string => CF_TYPES_FNV[t] ?? String(t);

/** Пояснения к типам записей (общие для игр Bethesda). */
export const RECORD_TYPE_TEXTS: Record<string, { ru: string; en: string }> = {
  REFR: { ru: 'объекты в мире', en: 'placed objects' }, ACHR: { ru: 'персонажи в мире', en: 'placed NPCs' }, ACRE: { ru: 'существа в мире', en: 'placed creatures' },
  PGRE: { ru: 'гранаты в полёте', en: 'placed grenades' }, CELL: { ru: 'ячейки', en: 'cells' }, INFO: { ru: 'реплики диалогов', en: 'dialogue lines' },
  QUST: { ru: 'квесты', en: 'quests' }, NPC_: { ru: 'персонажи', en: 'NPCs' }, CREA: { ru: 'виды существ', en: 'creature types' }, TACT: { ru: 'говорящие объекты', en: 'talking activators' },
  NOTE: { ru: 'записки и голозаписи', en: 'notes and holotapes' }, ECZN: { ru: 'зоны встреч', en: 'encounter zones' }, CLAS: { ru: 'классы', en: 'classes' },
  FACT: { ru: 'фракции', en: 'factions' }, PACK: { ru: 'поведение ИИ', en: 'AI packages' }, FLST: { ru: 'списки форм', en: 'form lists' },
  LVLI: { ru: 'списки добычи', en: 'leveled items' }, REPU: { ru: 'репутация', en: 'reputation' }, CHAL: { ru: 'испытания', en: 'challenges' },
};
