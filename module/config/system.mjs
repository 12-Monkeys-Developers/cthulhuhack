import * as CHARACTER from "./character.mjs"
import * as OPPONENT from "./opponent.mjs"
import * as ABILITY from "./ability.mjs"
import * as MAGIC from "./magic.mjs"
import * as ATTACK from "./attack.mjs"
import * as WEAPON from "./weapon.mjs"
import * as ITEM from "./item.mjs"

export const SYSTEM_ID = "cthack"

export const DICE_DAMAGE_VALUES = { 0: "0", 1: "1", d4: "4", d6: "6", d8: "8", d10: "10", d12: "12" }
export const DICE_VALUES = { 0: "0", d4: "4", d6: "6", d8: "8", d10: "10", d12: "12" }
export const DICE_MAX_VALUES = { d4: "4", d6: "6", d8: "8", d10: "10", d12: "12" }
export const WEALTH_START = { 2: "CHA*2", 3: "CHA*3", 4: "CHA*4", sp: "CTHACK.WealthStartSpecial" }
export const SEARCH_MAX_RESULTS = 20

export const ROLL_TYPE = Object.freeze({
  SAVE: "save",
  RESOURCE: "resource",
  DAMAGE: "damage",
  ATTACK: "attack",
  MATERIAL: "material",
  WEAPON: "weapon",
  SANITY: "sanity",
})

/**
 * Include all constant definitions within the SYSTEM global export
 * @type {Object}
 */
export const SYSTEM = {
  id: SYSTEM_ID,
  // Detailed logs of the rolls : SYSTEM.debug = true in the console
  debug: false,
  ABILITY_USAGE: ABILITY.USE,
  ABILITY_STANDARD_ADVANTAGES: ABILITY.STANDARD_ADVANTAGES,
  ABILITY_AUTOMATED: ABILITY.AUTOMATED,
  AMBITIOUS_BONUS: ABILITY.AMBITIOUS_BONUS,
  DICE_DAMAGE_VALUES: DICE_DAMAGE_VALUES,
  DICE_VALUES,
  DICE_MAX_VALUES,
  WEALTH_START,
  SAVES: CHARACTER.SAVES,
  RESOURCES: CHARACTER.RESOURCES,
  ADVANTAGE_ROLLS: CHARACTER.ADVANTAGE_ROLLS,
  ATTACK_ROLLS: CHARACTER.ATTACK_ROLLS,
  DAMAGES: CHARACTER.DAMAGES,
  ADRENALINE: CHARACTER.ADRENALINE,
  MAGIC_TYPE: MAGIC.MAGIC_TYPE,
  OPPONENT_HIT_DICE: OPPONENT.HIT_DICE,
  ATTACK_DAMAGE_DICE: ATTACK.DAMAGE_DICE,
  SIZE: WEAPON.SIZE,
  RANGE: WEAPON.RANGE,
  WEAPON_DAMAGE_DICE: WEAPON.DAMAGE_DICE,
  WEAPON_DAMAGE_CHOICES: WEAPON.DAMAGE_CHOICES,
  WEAPON_UNARMED_DAMAGE: WEAPON.UNARMED_DAMAGE,
  WEAPON_DAMAGE_LEVELS: WEAPON.DAMAGE_LEVELS,
  ARMOR_EFFECTS: WEAPON.ARMOR_EFFECTS,
  ITEM_CATEGORY: ITEM.ITEM_CATEGORY,
  WEAPON_CATEGORY: ITEM.WEAPON_CATEGORY,
  DEFINITION_TYPE: ITEM.DEFINITION_TYPE,
  DURATION_UNITS: ITEM.DURATION_UNITS,
  SEARCH_MAX_RESULTS,
}
