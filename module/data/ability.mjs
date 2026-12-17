import LimitedUseItem from "./limited-use-item.mjs"
import CtHackItem from "../documents/item.mjs"

export default class CtHackAbility extends LimitedUseItem {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = ["CTHACK.Ability"]

  static defineSchema() {
    const fields = foundry.data.fields
    const common = super.defineSchema()
    const schema = { ...common }
    schema.key = new fields.StringField({ required: true, nullable: false, initial: "" })
    schema.multiple = new fields.BooleanField({ required: true, nullable: false, initial: false })
    schema.isCustom = new fields.BooleanField({ required: true, nullable: false, initial: false })
    schema.advantageGiven = new fields.BooleanField({ required: true, nullable: false, initial: false })
    schema.advantageText = new fields.StringField({ required: true, nullable: false, initial: "" })
    return schema
  }

  hasDefaultImage() {
    return this.parent.img === CtHackItem.DEFAULT_ICON
  }

  /** @type {boolean} Does the ability give an advantage, offered as a modifier in the roll dialog */
  get hasAdvantage() {
    return this.advantageGiven && this.advantageText !== ""
  }
}
