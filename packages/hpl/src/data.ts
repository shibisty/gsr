// Встроенный набор данных игры на HPL: нужные категории языковых файлов (английский, русский, если он есть в игре).
import { decodePack } from '@gsrjs/codecs';
import { getLocale } from '@gsrjs/core';
import type { HplLang } from './lang';

export const HPL_DATA_VERSION = 'hpl-data-1';

/** Предмет, который можно положить в инвентарь (из .ent игры и размещений на картах). */
export interface HplItemDef {
  /** Файл сущности (entities/item/…/x.ent). */
  ent: string;
  /** Тип предмета (eLuxItemType у Amnesia, eGameItemType у Penumbra). */
  type: number;
  /** Подтип (SubItemTypeName у Amnesia, SubType у Penumbra). */
  sub: string;
  /** Картинка инвентаря (Amnesia: файл в graphics/item; Penumbra: GfxObject). */
  image: string;
  /** Запас (HealAmount, OilAmount, CoinAmount…). */
  amount: number;
  /** Имена размещений на картах (скрипты ищут предмет по имени: HasItem("key_study_1")). */
  names: string[];
  /** Карты, где он лежит. */
  maps: string[];
  /** Penumbra: модель в руке, можно ли бросить, есть ли счётчик. */
  hud?: { model: string; name: string };
  canDrop?: boolean;
  hasCount?: boolean;
  /** Penumbra: название и описание (английский — из .lang по NameCat/NameEntry). */
  title?: string;
  desc?: string;
}

export interface HplData {
  version: string;
  /** Предметы для добавления в инвентарь (если набор собран с папкой игры целиком). */
  items?: HplItemDef[];
  /** Amnesia: записки, которые подбираются на картах (NoteText размещения → Note_<entry>_Name/_Text, картинка — ImageFile .ent). */
  notes?: { entry: string; image: string; maps: string[] }[];
  /** id игры (penumbra-overture, amnesia-tdd…). */
  game: string;
  langs: { en?: HplLang; ru?: HplLang };
  sources: { file: string; size: number }[];
}

export function decodeHplData(bytes: Uint8Array): HplData {
  const { json } = decodePack<HplData>(bytes);
  if (json.version !== HPL_DATA_VERSION) throw new Error(`набор данных HPL: версия ${json.version}, нужна ${HPL_DATA_VERSION}`);
  return json;
}

/** Загрузчик набора по адресу (один раз; null — недоступен) и подстановка вручную для тестов. */
export interface HplDataSource { get(): Promise<HplData | null>; use(d: HplData | null): void }
export function hplDataSource(url: () => URL): HplDataSource {
  let loaded: Promise<HplData | null> | undefined;
  return {
    get: () => (loaded ??= (async () => {
      try {
        const res = await fetch(url());
        if (!res.ok) return null;
        return decodeHplData(new Uint8Array(await res.arrayBuffer()));
      } catch { return null; }
    })()),
    use(d) { loaded = Promise.resolve(d); },
  };
}

/** Перевод записи на текущем языке (запасной — другой язык); undefined — записи нет. */
export function hplText(data: HplData | null | undefined, cat: string, entry: string): string | undefined {
  if (!data || !entry) return undefined;
  const { en, ru } = data.langs;
  const order = getLocale() === 'ru' ? [ru, en] : [en, ru];
  for (const l of order) { const t = l?.[cat]?.[entry]; if (t !== undefined && t !== '') return t; }
  return undefined;
}
