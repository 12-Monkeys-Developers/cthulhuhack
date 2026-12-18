import { SYSTEM } from "../config/system.mjs"
import CommonItem from "./common-item.mjs"
import AdvantageItem from "./advantage-item.mjs"
import CtHackItem from "../documents/item.mjs"

export default class CtHackItemData extends AdvantageItem(CommonItem, Object.keys(SYSTEM.ADVANTAGE_ROLLS)) {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = ["CTHACK.ItemData"]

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
      choices: SYSTEM.ITEM_CATEGORY,
      initial: "",
    })
    schema.armor = new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0 })
    // Armure lourde : Désavantage aux Sauvegardes de Dextérité si la Force est strictement inférieure à 15
    schema.heavy = new fields.BooleanField({ required: true, nullable: false, initial: false })
    return schema
  }

  /** @type {boolean} Has the object a type (Outil, Protection, Vêtement, Accessoire) */
  get hasCategory() {
    return this.category !== ""
  }

  /** @type {string} Localized type of the object, empty if none */
  get categoryLabel() {
    return this.hasCategory ? game.i18n.localize(SYSTEM.ITEM_CATEGORY[this.category].label) : ""
  }

  /** @type {boolean} Is the object a protection, which has armor points */
  get isProtection() {
    return this.category === SYSTEM.ITEM_CATEGORY.protection.id
  }

  /** @type {boolean} Is the object a heavy armor */
  get isHeavyArmor() {
    return this.isProtection && this.heavy
  }

  /** @type {boolean} Does the object count for its owner : a Protection only when equipped, as any object with the Size setting */
  get isWorn() {
    return (!this.isProtection && !game.settings.get("cthack", "useSize")) || this.size.status === SYSTEM.SIZE.equipped.id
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
