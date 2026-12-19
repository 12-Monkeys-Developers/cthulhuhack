import { SYSTEM } from "../config/system.mjs"
import CommonItem from "./common-item.mjs"
import AdvantageItem from "./advantage-item.mjs"

export default class CtHackWeapon extends AdvantageItem(CommonItem, [...Object.keys(SYSTEM.SAVES), ...Object.keys(SYSTEM.RESOURCES)]) {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = ["CTHACK.Weapon"]

  static defineSchema() {
    const fields = foundry.data.fields
    const common = super.defineSchema()
    const schema = { ...common }
    schema.dice = new fields.StringField({
      required: true,
      nullable: false,
      blank: true,
      choices: SYSTEM.DICE_VALUES,
      initial: "",
    })
    schema.range = new fields.StringField({
      required: true,
      nullable: false,
      blank: true,
      choices: SYSTEM.RANGE,
      initial: "",
    })
    schema.size = new fields.SchemaField({
      equipped: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0, max: 3 }),
      unequipped: new fields.NumberField({
        required: true,
        nullable: false,
        integer: true,
        initial: 0,
        min: 0,
        max: 3,
      }),
      status: new fields.StringField({ required: true, choices: SYSTEM.SIZE, initial: SYSTEM.SIZE.equipped.id }),
    })
    schema.category = new fields.StringField({
      required: true,
      nullable: false,
      blank: true,
      choices: SYSTEM.WEAPON_CATEGORY,
      initial: "",
    })
    // Attaque : sans réglage, les dégâts armés du personnage
    schema.damage = new fields.SchemaField({
      // Dé fixe, vide pour le dé armé du personnage
      dice: new fields.StringField({ required: true, nullable: false, blank: true, choices: SYSTEM.WEAPON_DAMAGE_DICE, initial: "" }),
      // Niveaux ajoutés au dé armé du personnage
      levels: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0, min: -3, max: 3 }),
      bonus: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
      maximum: new fields.BooleanField({ required: true, nullable: false, initial: false }),
      armorEffect: new fields.StringField({ required: true, nullable: false, blank: false, choices: SYSTEM.ARMOR_EFFECTS, initial: "normal" }),
    })
    // Modificateur de la Sauvegarde d'attaque
    schema.hitModifier = new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 })
    // Arme qui ne se lance pas contre une cible (Dynamite) : pas de d20 sur la ligne
    schema.noAttack = new fields.BooleanField({ required: true, nullable: false, initial: false })
    // Arme qui s'enraye quand le d20 de l'attaque donne 20 (Pistolet)
    schema.jams = new fields.BooleanField({ required: true, nullable: false, initial: false })
    schema.tool = new fields.BooleanField({ required: true, nullable: false, initial: false })
    return schema
  }

  /** @type {boolean} Has the weapon a type or is it also a tool */
  get hasCategory() {
    return this.category !== "" || this.tool
  }

  /**
   * Localized type of the weapon, with "Outil" appended when the weapon can also be used as a tool,
   * e.g. "Arme de contact / Outil". Empty if none.
   * @type {string}
   */
  get categoryLabel() {
    const parts = []
    if (this.category !== "") parts.push(game.i18n.localize(SYSTEM.WEAPON_CATEGORY[this.category].label))
    if (this.tool) parts.push(game.i18n.localize("CTHACK.ItemCategory.tool"))
    return parts.join(" / ")
  }

  /**
   * The damage of an armed attack with this weapon.
   * @param {string} characterDice The armed damage of the character : "1" or a die.
   * @returns {{dice: string, bonus: number, maximum: boolean, armorEffect: string}}
   */
  getAttackDetail(characterDice) {
    const { dice, levels, bonus, maximum, armorEffect } = this.damage
    return { dice: dice || CtHackWeapon.#shiftDice(characterDice, levels), bonus, maximum, armorEffect }
  }

  /**
   * Change a damage die by some levels, between 1 and d12. A die out of the levels, as 0, is unchanged.
   * @param {string} dice
   * @param {number} levels
   * @returns {string}
   */
  static #shiftDice(dice, levels) {
    const scale = SYSTEM.WEAPON_DAMAGE_LEVELS
    const index = scale.indexOf(dice)
    return index < 0 ? dice : scale[Math.clamp(index + levels, 0, scale.length - 1)]
  }

  /** @type {string} Localized list of what the weapon changes to an attack, e.g. "+2 niveaux de dégâts · -2 au toucher". Empty if nothing. */
  get attackLabel() {
    const { dice, levels, bonus, maximum, armorEffect } = this.damage
    const format = (key, value) => game.i18n.format(`CTHACK.WeaponAttack.${key}`, { value })
    const parts = []
    if (this.noAttack) parts.push(game.i18n.localize("CTHACK.WeaponAttack.noAttack"))
    if (dice === "0") parts.push(game.i18n.localize("CTHACK.WeaponAttack.noDamage"))
    else if (dice) parts.push(format("summaryDice", dice))
    else if (levels) parts.push(format(Math.abs(levels) > 1 ? "summaryLevels" : "summaryLevel", levels.signedString()))
    if (bonus) parts.push(format("summaryBonus", bonus.signedString()))
    if (maximum) parts.push(game.i18n.localize("CTHACK.WeaponAttack.maximum"))
    if (this.hitModifier) parts.push(format("summaryHit", this.hitModifier.signedString()))
    if (armorEffect !== "normal") parts.push(game.i18n.localize(SYSTEM.ARMOR_EFFECTS[armorEffect]))
    if (this.jams) parts.push(game.i18n.localize("CTHACK.WeaponAttack.jams"))
    return parts.join(" · ")
  }

  get hasRange() {
    return this.range !== ""
  }

  get isDice() {
    return this.dice !== "" && this.dice !== "0" && this.dice !== "1"
  }

  get hasMaterialDice() {
    return this.dice !== ""
  }

  hasSizeUnequipped() {
    return this.size.unequipped > 0
  }
}
