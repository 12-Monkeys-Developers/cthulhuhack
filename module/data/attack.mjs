import { SYSTEM } from "../config/system.mjs"
import CommonItem from "./common-item.mjs"

export default class CtHackAttack extends CommonItem {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = ["CTHACK.Attack"]

  static defineSchema() {
    const fields = foundry.data.fields
    const common = super.defineSchema()
    const schema = { ...common }
    schema.nb = new fields.NumberField({ required: true, nullable: false, initial: 1, min: 1 })
    schema.damage = new fields.NumberField({ required: true, nullable: false, initial: 0, min: 0 })
    schema.damageDice = new fields.StringField({
      required: true,
      nullable: false,
      blank: false,
      choices: SYSTEM.ATTACK_DAMAGE_DICE,
      initial: "0",
    })
    return schema
  }

  /**
   * Get the details of the item.
   * @returns {string} The details of the item.
   */
  get details() {
    let details = ""
    if (this.hasDamageDice) {
      details += ` ${this.damageDice} (${game.i18n.localize("CTHACK.Damage")})`
    }
    if (this.damage !== 0) {
      if (details) details += " + "
      details += `${this.damage} (${game.i18n.localize("CTHACK.Damage")})&nbsp;&nbsp;`
    }
    if (this.nb > 1) {
      details += `x ${this.nb}`
    }
    return details
  }

  /**
   * Checks if the attack has damage dice.
   * @returns {boolean} True if the attack has damage dice, false otherwise.
   */
  get hasDamageDice() {
    return this.damageDice !== "0" && this.damageDice !== ""
  }

  /**
   * Checks if the attack deals damage, with a dice or a fixed value.
   * @returns {boolean} True if the attack has damage dice or fixed damage.
   */
  get hasDamage() {
    return this.hasDamageDice || this.damage > 0
  }

  /**
   * The damage formula of the attack : the damage dice plus the fixed damage.
   * @returns {string} For example "d8 + 2", "2d6" or "3".
   */
  get damageFormula() {
    const parts = []
    if (this.hasDamageDice) parts.push(this.damageDice)
    if (this.damage > 0) parts.push(String(this.damage))
    return parts.join(" + ")
  }

  /**
   * What the attack deals, as used by the combat and displayed on the sheets, dialogs and cards.
   * A module may change it with the hook `cthack.attackDamage`, for example to declare that an attack without damage
   * still wounds a character (who then rolls its Hit Dice : use the "HealthDisplay" setting with the Hit Dice only).
   * @returns {{damaging: boolean, text: string, label: string}} Does the attack deal damage, the damage displayed (the formula by default),
   *   and the heading of the damage (fixed damage or damage).
   */
  get damageInfo() {
    const info = {
      damaging: this.hasDamage,
      text: this.damageFormula,
      label: game.i18n.localize(this.hasDamageDice ? "CTHACK.Label.degats" : "CTHACK.Card.fixedDamage"),
    }
    /**
     * A hook event that fires when the damage of an attack is described.
     * @function cthack.attackDamage
     * @memberof hookEvents
     * @param {Item} attack   The attack.
     * @param {Object} info   The description to change : damaging, text and label.
     */
    Hooks.callAll("cthack.attackDamage", this.parent, info)
    return info
  }
}
