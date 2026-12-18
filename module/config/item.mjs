/**
 * Types of equipment (objects), as listed in the revised rulebook
 */
export const ITEM_CATEGORY = Object.freeze({
  tool: {
    id: "tool",
    label: "CTHACK.ItemCategory.tool",
  },
  protection: {
    id: "protection",
    label: "CTHACK.ItemCategory.protection",
  },
  clothing: {
    id: "clothing",
    label: "CTHACK.ItemCategory.clothing",
  },
  accessory: {
    id: "accessory",
    label: "CTHACK.ItemCategory.accessory",
  },
})

/**
 * Types of weapons, as listed in the revised rulebook.
 * A weapon that can also be used as a tool (Machette, Pied de biche) has the "tool" field checked instead of a dedicated type.
 */
export const WEAPON_CATEGORY = Object.freeze({
  ranged: {
    id: "ranged",
    label: "CTHACK.WeaponCategory.ranged",
  },
  melee: {
    id: "melee",
    label: "CTHACK.WeaponCategory.melee",
  },
  rangedMelee: {
    id: "rangedMelee",
    label: "CTHACK.WeaponCategory.rangedMelee",
  },
  misc: {
    id: "misc",
    label: "CTHACK.WeaponCategory.misc",
  },
  explosive: {
    id: "explosive",
    label: "CTHACK.WeaponCategory.explosive",
  },
})

/**
 * Types of definitions (conditions) : the stored value is the id, kept as in the compendiums
 */
/** Units of the duration of a condition, counted by hand : labels for one and for several */
export const DURATION_UNITS = Object.freeze({
  moment: { id: "moment", one: "CTHACK.DurationUnit.moment", label: "CTHACK.DurationUnit.moments" },
  minute: { id: "minute", one: "CTHACK.DurationUnit.minute", label: "CTHACK.DurationUnit.minutes" },
  hour: { id: "hour", one: "CTHACK.DurationUnit.hour", label: "CTHACK.DurationUnit.hours" },
})

export const DEFINITION_TYPE = Object.freeze({
  OutOfAction: {
    id: "OutOfAction",
    label: "CTHACK.DefinitionType.OutOfAction",
  },
  TemporaryInsanity: {
    id: "TemporaryInsanity",
    label: "CTHACK.DefinitionType.TemporaryInsanity",
  },
  Shock: {
    id: "Shock",
    label: "CTHACK.DefinitionType.Shock",
  },
})
