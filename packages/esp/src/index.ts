// @gsrjs/esp — общее для сейвов игр Bethesda (Skyrim, Fallout 3 / New Vegas), но не формат сейва:
// тексты подключает игра (ESP_MESSAGES в её i18n.messages). RefID → FormID, чтение плагинов .esm/.esp/.esl, .strings и BSA для названий объектов, таблица changeForms, списки.
export * from './refid';
export * from './plugins';
export * from './names';
export * from './bsa';
export * from './changeforms';
export * from './lists';
export * from './world';
export * from './catalog';
export { MESSAGES as ESP_MESSAGES } from './messages';
export * from './pack';
export * from './script';
export * from './questflow';
export * from './plans';
