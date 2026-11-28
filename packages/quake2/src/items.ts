// itemlist из g_items.c Quake II 3.20: индекс предмета в инвентаре = номер в этом списке (0 — пусто).
export interface Q2Item { cls: string; name: string; kind: 'weapon' | 'ammo' | 'armor' | 'key' | 'power' | 'health' | 'other' }
export const Q2_ITEMS: readonly Q2Item[] = [
{
"cls": "",
"name": "",
"kind": "other"
},
{
"cls": "item_armor_body",
"name": "Body Armor",
"kind": "armor"
},
{
"cls": "item_armor_combat",
"name": "Combat Armor",
"kind": "armor"
},
{
"cls": "item_armor_jacket",
"name": "Jacket Armor",
"kind": "armor"
},
{
"cls": "item_armor_shard",
"name": "Armor Shard",
"kind": "armor"
},
{
"cls": "item_power_screen",
"name": "Power Screen",
"kind": "armor"
},
{
"cls": "item_power_shield",
"name": "Power Shield",
"kind": "armor"
},
{
"cls": "weapon_blaster",
"name": "Blaster",
"kind": "weapon"
},
{
"cls": "weapon_shotgun",
"name": "Shotgun",
"kind": "weapon"
},
{
"cls": "weapon_supershotgun",
"name": "Super Shotgun",
"kind": "weapon"
},
{
"cls": "weapon_machinegun",
"name": "Machinegun",
"kind": "weapon"
},
{
"cls": "weapon_chaingun",
"name": "Chaingun",
"kind": "weapon"
},
{
"cls": "ammo_grenades",
"name": "Grenades",
"kind": "weapon"
},
{
"cls": "weapon_grenadelauncher",
"name": "Grenade Launcher",
"kind": "weapon"
},
{
"cls": "weapon_rocketlauncher",
"name": "Rocket Launcher",
"kind": "weapon"
},
{
"cls": "weapon_hyperblaster",
"name": "HyperBlaster",
"kind": "weapon"
},
{
"cls": "weapon_railgun",
"name": "Railgun",
"kind": "weapon"
},
{
"cls": "weapon_bfg",
"name": "BFG10K",
"kind": "weapon"
},
{
"cls": "ammo_shells",
"name": "Shells",
"kind": "ammo"
},
{
"cls": "ammo_bullets",
"name": "Bullets",
"kind": "ammo"
},
{
"cls": "ammo_cells",
"name": "Cells",
"kind": "ammo"
},
{
"cls": "ammo_rockets",
"name": "Rockets",
"kind": "ammo"
},
{
"cls": "ammo_slugs",
"name": "Slugs",
"kind": "ammo"
},
{
"cls": "item_quad",
"name": "Quad Damage",
"kind": "power"
},
{
"cls": "item_invulnerability",
"name": "Invulnerability",
"kind": "power"
},
{
"cls": "item_silencer",
"name": "Silencer",
"kind": "power"
},
{
"cls": "item_breather",
"name": "Rebreather",
"kind": "power"
},
{
"cls": "item_enviro",
"name": "Environment Suit",
"kind": "power"
},
{
"cls": "item_ancient_head",
"name": "Ancient Head",
"kind": "other"
},
{
"cls": "item_adrenaline",
"name": "Adrenaline",
"kind": "other"
},
{
"cls": "item_bandolier",
"name": "Bandolier",
"kind": "other"
},
{
"cls": "item_pack",
"name": "Ammo Pack",
"kind": "other"
},
{
"cls": "key_data_cd",
"name": "Data CD",
"kind": "key"
},
{
"cls": "key_power_cube",
"name": "Power Cube",
"kind": "key"
},
{
"cls": "key_pyramid",
"name": "Pyramid Key",
"kind": "key"
},
{
"cls": "key_data_spinner",
"name": "Data Spinner",
"kind": "key"
},
{
"cls": "key_pass",
"name": "Security Pass",
"kind": "key"
},
{
"cls": "key_blue_key",
"name": "Blue Key",
"kind": "key"
},
{
"cls": "key_red_key",
"name": "Red Key",
"kind": "key"
},
{
"cls": "key_commander_head",
"name": "Commander's Head",
"kind": "key"
},
{
"cls": "key_airstrike_target",
"name": "Airstrike Marker",
"kind": "key"
},
{
"cls": "",
"name": "Health",
"kind": "health"
},
{
"cls": "",
"name": "",
"kind": "other"
}
];
