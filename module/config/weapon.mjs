export const RANGE = Object.freeze({
  contact: {
    id: "contact",
    label: "CTHACK.RangeContact",
  },
  contactNear: {
    id: "contactNear",
    label: "CTHACK.RangeContactNear",
  },
  near: {
    id: "near",
    label: "CTHACK.RangeNear",
  },
  far: {
    id: "far",
    label: "CTHACK.RangeFar",
  },
  distant: {
    id: "distant",
    label: "CTHACK.RangeDistant",
  },
  "3str": {
    id: "3str",
    label: "CTHACK.RangeThreeStr",
  },
})

export const SIZE = Object.freeze({
  equipped: {
    id: "equipped",
    label: "CTHACK.Equipped",
  },
  unequipped: {
    id: "unequipped",
    label: "CTHACK.Unequipped",
  },
  home: {
    id: "home",
    label: "CTHACK.Home",
  },
})

/** Dice of damage of a weapon or of an attack, from the lowest. The d20 is out of the levels : only a fixed die. */
export const DAMAGE_DICE = Object.freeze({ 0: "CTHACK.WeaponAttack.noDamage", 1: "1", d4: "d4", d6: "d6", d8: "d8", d10: "d10", d12: "d12", d20: "d20" })

/** Damage of a weapon which follows the unarmed die of the character (bare hands) */
export const UNARMED_DAMAGE = "unarmed"

/** The damage of a weapon on its sheet : the armed or unarmed die of the character, or a fixed die. A list : an object would put 0 and 1 first. */
export const DAMAGE_CHOICES = Object.freeze([
  { value: "", label: "CTHACK.WeaponAttack.characterDice" },
  { value: UNARMED_DAMAGE, label: "CTHACK.WeaponAttack.characterUnarmedDice" },
  ...Object.entries(DAMAGE_DICE).map(([value, label]) => ({ value, label })),
])

/** The levels of damage, from 1 to d12 */
export const DAMAGE_LEVELS = Object.freeze(["1", "d4", "d6", "d8", "d10", "d12"])

/** How the armor of the target applies to the damage of a weapon */
export const ARMOR_EFFECTS = Object.freeze({
  normal: "CTHACK.WeaponAttack.armorNormal",
  double: "CTHACK.WeaponAttack.armorDouble",
  ignore: "CTHACK.WeaponAttack.armorIgnore",
})
