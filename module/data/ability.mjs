import { SYSTEM } from "../config/system.mjs"
import AdvantageItem from "./advantage-item.mjs"
import LimitedUseItem from "./limited-use-item.mjs"
import CtHackItem from "../documents/item.mjs"

export default class CtHackAbility extends AdvantageItem(LimitedUseItem, Object.keys(SYSTEM.SAVES)) {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = ["CTHACK.Ability"]

  static defineSchema() {
    const fields = foundry.data.fields
    const common = super.defineSchema()
    const schema = { ...common }
    // Clé des capacités standard d'avant la 7.0.0, masquée : elle ne sert qu'à retrouver leur avantage (voir AdvantageItem#advantage)
    schema.key = new fields.StringField({ required: true, nullable: false, initial: "" })
    schema.multiple = new fields.BooleanField({ required: true, nullable: false, initial: false })
    return schema
  }

  hasDefaultImage() {
    return this.parent.img === CtHackItem.DEFAULT_ICON
  }
}
