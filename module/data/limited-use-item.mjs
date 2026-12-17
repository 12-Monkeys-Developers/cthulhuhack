import { SYSTEM } from "../config/system.mjs"
import CommonItem from "./common-item.mjs"
import { formatDate } from "../utils.mjs"

/**
 * An item with limited uses, permanent or per period : the abilities of the characters and of the opponents.
 */
export default class LimitedUseItem extends CommonItem {
  static defineSchema() {
    const fields = foundry.data.fields
    const schema = super.defineSchema()
    schema.uses = new fields.SchemaField({
      value: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0 }),
      max: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0 }),
      per: new fields.StringField({ required: true, choices: SYSTEM.ABILITY_USAGE, initial: "Permanent" }),
      last: new fields.StringField({ required: true, nullable: false, initial: "" }),
    })
    return schema
  }

  /** @type {boolean} Are the uses limited */
  get hasUse() {
    return this.uses.per !== "Permanent"
  }

  /** @type {boolean} Is the time of the last use known */
  get hasLastUse() {
    return this.uses.last !== ""
  }

  /** @type {boolean} Is there a use left */
  get isUsable() {
    return this.hasUse && this.uses.value > 0
  }

  /** @type {boolean} Has at least one use been spent */
  get isIncreaseable() {
    return this.hasUse && this.uses.value < this.uses.max
  }

  /** @type {boolean} Can all the uses be given back */
  get isResetable() {
    return this.isIncreaseable
  }

  /**
   * Spend a use and keep the time.
   * @returns {Promise<CtHackItem|undefined>} The updated item, undefined when there is no use left
   */
  async use() {
    if (!this.isUsable) return
    return this.parent.update({ "system.uses.value": this.uses.value - 1, "system.uses.last": formatDate(new Date()) })
  }

  /**
   * Give back all the uses and forget the time of the last one.
   * @returns {Promise<CtHackItem|undefined>} The updated item, undefined when no use has been spent
   */
  async resetUse() {
    if (!this.isResetable) return
    return this.parent.update({ "system.uses.value": this.uses.max, "system.uses.last": "" })
  }

  /**
   * Give back one use.
   * @returns {Promise<CtHackItem|undefined>} The updated item, undefined when no use has been spent
   */
  async increase() {
    if (!this.isIncreaseable) return
    return this.parent.update({ "system.uses.value": this.uses.value + 1 })
  }
}
