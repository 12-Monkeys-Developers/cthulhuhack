export const SAVES = Object.freeze({
  str: {
    id: "str",
    label: "CTHACK.SaveStr",
    abbreviation: "CTHACK.SaveStrAbbr",
    description: "CTHACK.SaveStrDesc",
  },
  dex: {
    id: "dex",
    label: "CTHACK.SaveDex",
    abbreviation: "CTHACK.SaveDexAbbr",
    description: "CTHACK.SaveDexDesc",
  },
  con: {
    id: "con",
    label: "CTHACK.SaveCon",
    abbreviation: "CTHACK.SaveConAbbr",
    description: "CTHACK.SaveConDesc",
  },
  wis: {
    id: "wis",
    label: "CTHACK.SaveWis",
    abbreviation: "CTHACK.SaveWisAbbr",
    description: "CTHACK.SaveWisDesc",
  },
  int: {
    id: "int",
    label: "CTHACK.SaveInt",
    abbreviation: "CTHACK.SaveIntAbbr",
    description: "CTHACK.SaveIntDesc",
  },
  cha: {
    id: "cha",
    label: "CTHACK.SaveCha",
    abbreviation: "CTHACK.SaveChaAbbr",
    description: "CTHACK.SaveChaDesc",
  },
})

export const RESOURCES = Object.freeze({
  flashlights: {
    id: "flashlights",
    label: "CTHACK.FlashLights",
  },
  smokes: {
    id: "smokes",
    label: "CTHACK.Smokes",
  },
  sanity: {
    id: "sanity",
    label: "CTHACK.Sanity",
  },
  wealthDice: {
    id: "wealthDice",
    label: "CTHACK.Wealth",
  },
  hitDice: {
    id: "hitDice",
    label: "CTHACK.Hit",
  },
  miscellaneous: {
    id: "miscellaneous",
    label: "CTHACK.Misc",
  },
})

/** The attack with a ranged weapon : an advantage can concern it without concerning every Dexterity save */
export const ATTACK_ROLLS = Object.freeze({
  rangedAttack: {
    id: "rangedAttack",
    label: "CTHACK.RangedAttack",
  },
})

/**
 * Rolls which can be concerned by the advantage of an item : label of each save, resource and attack
 * @type {Record<string, string>}
 */
export const ADVANTAGE_ROLLS = Object.freeze(
  Object.fromEntries([...Object.values(SAVES), ...Object.values(RESOURCES), ...Object.values(ATTACK_ROLLS)].map(({ id, label }) => [id, label])),
)

export const DAMAGES = Object.freeze({
  armedDamage: {
    id: "armedDamage",
    label: "CTHACK.ArmedDamage",
  },
  unarmedDamage: {
    id: "unarmedDamage",
    label: "CTHACK.UnarmedDamage",
  },
})

export const ADRENALINE = Object.freeze({
  adrenaline1: {
    id: "adrenaline1",
    label: "CTHACK.Adrenaline1",
  },
  adrenaline2: {
    id: "adrenaline2",
    label: "CTHACK.Adrenaline2",
  },
})
