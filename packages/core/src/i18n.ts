/**
 * Texts in Russian and English: `tr()`, message registration, game texts.
 *
 * @module
 */
// Язык текстов библиотеки: подписи сводки, статистики, диагностики, названия пресетов. Русский по умолчанию,
// английский — из словарей модулей игр (registerMessages) и SaveGame.i18n.en.
import type { GameTexts, SaveGame } from './plugin';

export type Locale = 'ru' | 'en';
export type Messages = Record<string, { ru: string; en: string }>;

let locale: Locale = 'ru';
export const setLocale = (l: Locale): void => { locale = l; };
export const getLocale = (): Locale => locale;

const MSG: Messages = {};
export function registerMessages(m: Messages): void { Object.assign(MSG, m); }

/** Текст по ключу с подстановкой {параметров}. Неизвестный ключ возвращается как есть. */
export function tr(key: string, params: Record<string, string | number> = {}): string {
  const m = MSG[key];
  const s = m ? m[locale] : key;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}
export const hasMessage = (key: string): boolean => key in MSG;
export const messageKeys = (): string[] => Object.keys(MSG);

/** Подключить тексты игры (вызывает реестр). */
export function registerGameTexts(g: SaveGame): void {
  if (g.i18n?.messages) registerMessages(g.i18n.messages);
}

/** Название, подсказка, серия и путь к сейвам игры на текущем языке. */
export function gameText(g: SaveGame): Required<Pick<GameTexts, 'title' | 'hint' | 'group'>> & Pick<GameTexts, 'savesPath'> {
  const en = locale === 'en' ? g.i18n?.en : undefined;
  return { title: en?.title ?? g.title, hint: en?.hint ?? g.hint, group: en?.group ?? g.group, savesPath: en?.savesPath ?? g.savesPath };
}

registerMessages({
  'core.unknownFormat': { ru: 'Неизвестный формат сохранения (начало файла: «{sig}»)', en: 'Unknown save format (file starts with "{sig}")' },
  'core.mismatch': { ru: 'Это сохранение «{detected}», а выбрана игра «{expected}».', en: 'This is a "{detected}" save, but "{expected}" is selected.' },
  'core.bytes': { ru: '{n} Б', en: '{n} B' },
  'core.kb': { ru: '{n} КБ', en: '{n} KB' },
});
