import { SYSTEM } from "../config/system.mjs"
import CommonItem from "./common-item.mjs"
import CtHackItem from "../documents/item.mjs"

export default class CtHackDefinition extends CommonItem {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = ["CTHACK.Definition"]

  static defineSchema() {
    const fields = foundry.data.fields
    const common = super.defineSchema()
    const schema = { ...common }
    schema.definitionType = new fields.StringField({ required: true, nullable: false, initial: "" })
    schema.key = new fields.StringField({ required: true, nullable: false, initial: "" })
    schema.creationDate = new fields.StringField({ required: true, nullable: false, initial: "" })
    return schema
  }

  /** @type {string} The translated type of the definition, or the stored value when it is not a known type */
  get typeLabel() {
    const type = SYSTEM.DEFINITION_TYPE[this.definitionType]
    return type ? game.i18n.localize(type.label) : this.definitionType
  }

  hasDefaultImage() {
    return this.parent.img === CtHackItem.DEFAULT_ICON
  }
}
