// Тексты модулей id Tech 4 (Doom 3, DOOM 3: BFG Edition, Quake 4).
import type { Messages } from '@gsrjs/core';

export const MESSAGES: Messages = {
  'd3.game': { ru: 'Игра', en: 'Game' },
  'd3.version': { ru: 'Версия сейва', en: 'Save version' },
  'd3.build': { ru: 'Сборка', en: 'Build' },
  'd3.map': { ru: 'Карта', en: 'Map' },
  'd3.name': { ru: 'Название', en: 'Name' },
  'd3.location': { ru: 'Место', en: 'Location' },
  'd3.skill': { ru: 'Сложность', en: 'Difficulty' },
  'd3.skill.0': { ru: 'новобранец', en: 'recruit' },
  'd3.skill.1': { ru: 'морпех', en: 'marine' },
  'd3.skill.2': { ru: 'ветеран', en: 'veteran' },
  'd3.skill.3': { ru: 'кошмар', en: 'nightmare' },
  'd3.playtime': { ru: 'Время игры', en: 'Play time' },
  'd3.expansion': { ru: 'Часть', en: 'Episode' },
  'd3.expansion.0': { ru: 'DOOM 3', en: 'DOOM 3' },
  'd3.expansion.1': { ru: 'Resurrection of Evil', en: 'Resurrection of Evil' },
  'd3.expansion.2': { ru: 'The Lost Mission', en: 'The Lost Mission' },
  'd3.health': { ru: 'Здоровье', en: 'Health' },
  'd3.armor': { ru: 'Броня', en: 'Armor' },
  'd3.weapons': { ru: 'Оружие', en: 'Weapons' },
  'd3.ammo': { ru: 'Боеприпасы', en: 'Ammo' },
  'd3.items': { ru: 'Предметы ({n})', en: 'Items ({n})' },
  'd3.pdas': { ru: 'КПК, видео и письма', en: 'PDAs, videos and e-mails' },
  'd3.col.kind': { ru: 'Вид', en: 'Kind' },
  'd3.col.name': { ru: 'Имя', en: 'Name' },
  'd3.col.value': { ru: 'Значение', en: 'Value' },
  'd3.col.count': { ru: 'Кол-во', en: 'Count' },
  'd3.col.class': { ru: 'Класс', en: 'Class' },
  'd3.col.has': { ru: 'Есть', en: 'Owned' },
  'd3.kind.pda': { ru: 'КПК', en: 'PDA' },
  'd3.kind.video': { ru: 'видео', en: 'video' },
  'd3.kind.email': { ru: 'письмо', en: 'e-mail' },
  'd3.persistent': { ru: 'Данные игрока для перехода на карту ({n})', en: 'Player data carried between maps ({n})' },
  'd3.serverinfo': { ru: 'Настройки сервера ({n})', en: 'Server info ({n})' },
  'd3.details': { ru: 'game.details ({n})', en: 'game.details ({n})' },
  'd3.objects': { ru: 'Объекты по классам ({n})', en: 'Objects by class ({n})' },
  'd3.note.blob': { ru: 'Состояние уровня записано объектами подряд без размеров: показаны заголовок, данные игрока для перехода и список объектов. Правка не предлагается — игра восстанавливает игрока из состояния уровня.', en: 'The level state is a stream of objects without sizes: shown are the header, the player data carried between maps and the object list. No editing: the game restores the player from the level state.' },
  'd3.note.strings': { ru: 'Имена классов лежат в gamedata.strings той же папки — добавьте его, чтобы увидеть их вместо смещений.', en: 'Class names live in gamedata.strings of the same folder — add it to see them instead of offsets.' },
  'd3.note.save': { ru: 'Сам сейв — gamedata.save той же папки: добавьте его для списка объектов.', en: 'The save itself is gamedata.save of the same folder: add it for the object list.' },
  'd3.desc': { ru: 'Описание', en: 'Description' },
  'd3.wrongGame': { ru: 'Это сейв другой игры ({game})', en: 'This is a save of another game ({game})' },
  'd3.yes': { ru: 'да', en: 'yes' },
};

/** def_weapon0… из def/player.def (pak000.pk4). */
export const D3_WEAPONS = ['Fists', 'Pistol', 'Shotgun', 'Machine gun', 'Chaingun', 'Grenades', 'Plasma gun', 'Rocket launcher', 'BFG 9000', 'Soul cube', 'Chainsaw', 'Flashlight', 'PDA'];
/** Quake 4, def/player.def (pak001.pk4). */
export const Q4_WEAPONS = ['Blaster', 'Machine gun', 'Shotgun', 'Hyperblaster', 'Grenade launcher', 'Nailgun', 'Rocket launcher', 'Railgun', 'Lightning gun', 'Dark Matter Gun'];
