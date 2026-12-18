import { SYSTEM } from "../config/system.mjs"
import CommonItem from "./common-item.mjs"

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
    // Durée décomptée à la main, sans durée si le maximum est à 0
    schema.duration = new fields.SchemaField({
      value: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0 }),
      max: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0 }),
      unit: new fields.StringField({ required: true, choices: SYSTEM.DURATION_UNITS, initial: "minute" }),
    })
    return schema
  }

  /** @type {boolean} Has the condition a duration */
  get hasDuration() {
    return this.duration.max > 0
  }

  /** @type {boolean} Is the duration over : the condition has no effect any more */
  get isOver() {
    return this.hasDuration && this.duration.value === 0
  }

  /** @type {boolean} Can the duration be given back */
  get isDurationIncreaseable() {
    return this.duration.value < this.duration.max
  }

  /** @type {string} The remaining and the initial duration, e.g. "12/20 minutes" */
  get durationLabel() {
    const { value, max, unit } = this.duration
    const { one, label } = SYSTEM.DURATION_UNITS[unit]
    return `${value}/${max} ${game.i18n.localize(max > 1 ? label : one)}`
  }

  /**
   * Change the remaining duration, between 0 and the initial duration.
   * @param {number} delta 1 or -1
   * @returns {Promise<CtHackItem|undefined>} The updated item, undefined when nothing changes
   */
  async changeDuration(delta) {
    const value = Math.clamp(this.duration.value + delta, 0, this.duration.max)
    if (value !== this.duration.value) return this.parent.update({ "system.duration.value": value })
  }

  /** @type {string} The translated type of the definition, or the stored value when it is not a known type */
  get typeLabel() {
    const type = SYSTEM.DEFINITION_TYPE[this.definitionType]
    return type ? game.i18n.localize(type.label) : this.definitionType
  }
}
