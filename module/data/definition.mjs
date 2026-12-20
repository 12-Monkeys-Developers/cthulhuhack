import { SYSTEM } from "../config/system.mjs"
import CommonItem from "./common-item.mjs"
import AdvantageItem from "./advantage-item.mjs"

export default class CtHackDefinition extends AdvantageItem(CommonItem, Object.keys(SYSTEM.SAVES)) {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = ["CTHACK.Definition"]

  /** @type {Record<string, string>} The label of each save */
  static get saveLabels() {
    return Object.fromEntries(Object.values(SYSTEM.SAVES).map(({ id, label }) => [id, label]))
  }

  static defineSchema() {
    const fields = foundry.data.fields
    const common = super.defineSchema()
    const schema = { ...common }
    schema.definitionType = new fields.StringField({ required: true, nullable: false, initial: "" })
    schema.key = new fields.StringField({ required: true, nullable: false, initial: "" })
    schema.creationDate = new fields.StringField({ required: true, nullable: false, initial: "" })
    // Durée lancée au dé quand l'état est appliqué à un personnage, rappelée sur la fiche. Rien n'est décompté
    schema.duration = new fields.SchemaField({
      value: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0 }),
      unit: new fields.StringField({ required: true, choices: SYSTEM.DURATION_UNITS, initial: "minute" }),
      // Par exemple "1d6"
      formula: new fields.StringField({ required: true, nullable: false, blank: true, initial: "" }),
    })
    // Rappel affiché dans la fenêtre des sauvegardes, pour un effet que le système ne peut pas décider
    schema.saveReminder = new fields.StringField({ required: true, nullable: false, blank: true, initial: "" })
    // Sauvegardes faites avec un Désavantage
    schema.disadvantageSaves = new fields.SetField(new fields.StringField({ required: true, blank: false, choices: CtHackDefinition.saveLabels }))
    return schema
  }

  /** @type {string} The rolled duration, e.g. "4 moments". Empty when none was rolled */
  get durationLabel() {
    const { value, unit, formula } = this.duration
    if (!formula || !value) return ""
    const { one, label } = SYSTEM.DURATION_UNITS[unit]
    return `${value} ${game.i18n.localize(value > 1 ? label : one)}`
  }

  /** @type {string} The duration shown on the sheet : the rolled one, else the die to roll, e.g. "1d6 moments" */
  get durationText() {
    const { formula, unit } = this.duration
    return this.durationLabel || (formula && `${formula} ${game.i18n.localize(SYSTEM.DURATION_UNITS[unit].label)}`)
  }

  /** @type {boolean} Does the condition give a disadvantage to every roll : Mild concussion, Staggered, Winded */
  get hasGeneralDisadvantage() {
    return ["OOA-MIC", "OOA-STA", "OOA-WIN"].includes(this.key)
  }

  /** @type {string} The disadvantage given, e.g. "Désavantage" or "Désavantage : Sagesse". Empty if none */
  get disadvantageLabel() {
    const label = game.i18n.localize("CTHACK.Disadvantage")
    if (this.hasGeneralDisadvantage) return label
    return this.disadvantageSavesLabel ? `${label} : ${this.disadvantageSavesLabel}` : ""
  }

  /** @type {string} The saves with a disadvantage, e.g. "Sagesse, Intelligence" */
  get disadvantageSavesLabel() {
    return Object.values(SYSTEM.SAVES)
      .filter(({ id }) => this.disadvantageSaves.has(id))
      .map(({ label }) => game.i18n.localize(label))
      .join(", ")
  }

  /**
   * The changes of the active effect of the condition : Cracked bones lowers the physical saves by 4, Shaking lowers the Strength and
   * the Dexterity by its rolled duration.
   * @type {object[]}
   */
  get effectChanges() {
    const lower = (saves, value) => saves.map((save) => ({ key: `system.saves.${save}.value`, type: "add", value: String(-value), phase: "initial", priority: 20 }))
    if (this.key === "OOA-CRB") return lower(["str", "dex", "con"], 4)
    if (this.key === "SK-SHA" && this.duration.value) return lower(["str", "dex"], this.duration.value)
    return []
  }

  /** @type {string} The translated type of the definition, or the stored value when it is not a known type */
  get typeLabel() {
    const type = SYSTEM.DEFINITION_TYPE[this.definitionType]
    return type ? game.i18n.localize(type.label) : this.definitionType
  }
}
