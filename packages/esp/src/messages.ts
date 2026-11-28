// Тексты общих для сейвов Bethesda частей: таблица changeForms, списки плагинов и глобальных блоков.
import type { Messages } from '@gsrjs/core';

export const MESSAGES: Messages = {
  'bgs.cf.title': { ru: 'ChangeForms', en: 'ChangeForms' },
  'bgs.cf.type': { ru: 'Тип', en: 'Type' },
  'bgs.cf.name': { ru: 'Название', en: 'Name' },
  'bgs.cf.flags': { ru: 'Флаги', en: 'Flags' },
  'bgs.cf.size': { ru: 'Размер', en: 'Size' },
  'bgs.cf.note': { ru: '* — данные сжаты, в подробностях показываются распакованными', en: '* — data is compressed, details show it unpacked' },
  'bgs.plugins': { ru: 'Плагины ({n})', en: 'Plugins ({n})' },
  'bgs.lightPlugins': { ru: 'Light-плагины ({n})', en: 'Light plugins ({n})' },
  'bgs.col.index': { ru: 'Индекс', en: 'Index' },
  'bgs.col.plugin': { ru: 'Плагин', en: 'Plugin' },
  'bgs.globals': { ru: 'Global data ({n})', en: 'Global data ({n})' },
  'bgs.col.type': { ru: 'Тип', en: 'Type' },
  'bgs.col.name': { ru: 'Блок', en: 'Block' },
  'bgs.col.size': { ru: 'Размер, Б', en: 'Size, B' },
  'bgs.col.table': { ru: 'Таблица', en: 'Table' },
  'bgs.player': { ru: 'changeForm игрока (0x14)', en: 'Player changeForm (0x14)' },
  'bgs.player.yes': { ru: 'есть, флаги {flags}, {n} Б', en: 'present, flags {flags}, {n} B' },
  'bgs.player.no': { ru: 'не найден', en: 'not found' },
  'bgs.formIds': { ru: 'formID-массив', en: 'formID array' },
  'bgs.stats': { ru: 'Статистика', en: 'Statistics' },
};
