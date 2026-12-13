import { SYSTEM } from "../config/system.mjs"
import CommonItem from "./common-item.mjs"
import CtHackItem from "../documents/item.mjs"

export default class CtHackWeapon extends CommonItem {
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
    schema.advantageGiven = new fields.BooleanField({ required: true, nullable: false, initial: false })
    schema.advantageText = new fields.StringField({ required: true, nullable: false, initial: "" })
    schema.category = new fields.StringField({
      required: true,
      nullable: false,
      blank: true,
      choices: SYSTEM.WEAPON_CATEGORY,
      initial: "",
    })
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

  /** @type {boolean} Does the object give an advantage, offered as a modifier in the roll dialog */
  get hasAdvantage() {
    return this.advantageGiven && this.advantageText !== ""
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

  hasDefaultImage() {
    return this.parent.img === CtHackItem.DEFAULT_ICON
  }
}
