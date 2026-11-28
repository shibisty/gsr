// Порядок pairs() таблицы Lua 5.1: ожидания получены настоящей Lua 5.1 (lupa.lua51) на ключах тайников ЧН.
import { describe, expect, it } from 'vitest';
import { luaPairsOrder, luaStrHash } from '../src/luatable';

describe('таблица Lua 5.1', () => {
  it('порядок обхода совпадает с Lua 5.1', () => {
    const keys = ['agr_duty_bar_secret_1', 'agr_treasure_1', 'agru_quest_treasure_1', 'dark_valley_treasure_16', 'esc_quest_treasure_1', 'esc_treasure_14', 'gar_quest_treasure_1', 'gar_treasure_14', 'gar_treasure_quest_digger_reward', 'lim_treasure_5', 'mar_quest_treasure_4', 'mar_treasure_18', 'mar_treasure_31', 'mar_treasure_5', 'mil_treasure_1', 'mil_treasure_4', 'red_quest_treasure_8', 'red_treasure_21', 'val_quest_treasure_2', 'yan_quest_treasure_8', 'yantar_treasure_8'];
    expect(luaPairsOrder(keys)).toEqual(['mil_treasure_4', 'gar_quest_treasure_1', 'esc_treasure_14', 'red_treasure_21', 'gar_treasure_14', 'lim_treasure_5', 'mar_treasure_18', 'mil_treasure_1', 'yantar_treasure_8', 'yan_quest_treasure_8', 'val_quest_treasure_2', 'mar_quest_treasure_4', 'red_quest_treasure_8', 'agru_quest_treasure_1', 'mar_treasure_5', 'agr_duty_bar_secret_1', 'mar_treasure_31', 'gar_treasure_quest_digger_reward', 'esc_quest_treasure_1', 'agr_treasure_1', 'dark_valley_treasure_16']);
  });
  it('хеш строки: пустая и короткая', () => {
    expect(luaStrHash(new Uint8Array())).toBe(0);
    expect(luaPairsOrder(['a'])).toEqual(['a']);
    expect(luaPairsOrder(['a', 'b', 'a'])).toHaveLength(2);
  });
});
