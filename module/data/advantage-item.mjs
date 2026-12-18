import { SYSTEM } from "../config/system.mjs"

/**
 * An item which can give an advantage, offered as a modifier in the dialog of the rolls it concerns : abilities, objects and weapons.
 * @param {typeof foundry.abstract.TypeDataModel} Base
 * @param {string[]} defaultRolls Rolls concerned by an item whose rolls have never been chosen
 */
export default (Base, defaultRolls) =>
  class AdvantageItem extends Base {
    static defineSchema() {
      const fields = foundry.data.fields
      const schema = super.defineSchema()
      schema.advantageGiven = new fields.BooleanField({ required: true, nullable: false, initial: false })
      schema.advantageText = new fields.StringField({ required: true, nullable: false, initial: "" })
      // Null tant que les jets n'ont jamais été choisis : la capacité standard garde alors l'avantage lié à sa clé
      schema.advantageRolls = new fields.SetField(new fields.StringField({ required: true, blank: false, choices: SYSTEM.ADVANTAGE_ROLLS }), {
        required: true,
        nullable: true,
        initial: null,
      })
      return schema
    }

    /**
     * The advantage given by the item : its own settings, else the one of the standard ability with the same key.
     * @type {{given: boolean, text: string, rolls: Set<string>}}
     */
    get advantage() {
      const standard = this.advantageRolls === null && !this.advantageGiven ? SYSTEM.ABILITY_STANDARD_ADVANTAGES[this.key] : undefined
      if (standard) return { given: true, text: game.i18n.localize(standard.text), rolls: new Set(standard.rolls) }
      return { given: this.advantageGiven, text: this.advantageText, rolls: new Set(this.advantageRolls ?? defaultRolls) }
    }

    /** @type {boolean} Does the item give an advantage, offered as a modifier in the roll dialog */
    get hasAdvantage() {
      const { given, text } = this.advantage
      return given && text !== ""
    }

    /**
     * Does the item give an advantage for this roll
     * @param {string} rollId Id of a save or of a resource
     * @param {CtHackItem} [weapon] The weapon of an attack : the advantage can concern only the ranged attacks
     * @returns {boolean}
     */
    hasAdvantageFor(rollId, weapon) {
      if (!this.hasAdvantage) return false
      const { rolls } = this.advantage
      return rolls.has(rollId) || (!!weapon?.system.hasRange && rolls.has(SYSTEM.ATTACK_ROLLS.rangedAttack.id))
    }

    /** @type {string} Localized list of the rolls concerned, e.g. "Force, Torche" or "Toutes les sauvegardes" */
    get advantageRollsLabel() {
      const { rolls } = this.advantage
      const groups = [
        [Object.values(SYSTEM.SAVES), "CTHACK.AdvantageAllSaves"],
        [AdvantageItem.#availableResources, "CTHACK.AdvantageAllResources"],
      ]
      const labels = groups.flatMap(([choices, all]) => {
        const chosen = choices.filter(({ id }) => rolls.has(id))
        if (chosen.length === choices.length) return [game.i18n.localize(all)]
        return chosen.map(AdvantageItem.#rollLabel)
      })
      const attacks = Object.values(SYSTEM.ATTACK_ROLLS).filter(({ id }) => rolls.has(id))
      return [...labels, ...attacks.map(AdvantageItem.#rollLabel)].join(", ")
    }

    /** @type {{id: string, label: string}[]} The resources rolled in this world : the miscellaneous one needs a name in the settings, and a fixed wealth is not rolled */
    static get #availableResources() {
      const unavailable = new Set()
      if (game.settings.get("cthack", "MiscellaneousResource") === "") unavailable.add("miscellaneous")
      if (game.settings.get("cthack", "Wealth") !== "resource") unavailable.add("wealthDice")
      return Object.values(SYSTEM.RESOURCES).filter(({ id }) => !unavailable.has(id))
    }

    /**
     * Localized label of a save or of a resource, with the name chosen in the settings for the miscellaneous resource
     * @param {{id: string, label: string}} roll
     * @returns {string}
     */
    static #rollLabel({ id, label }) {
      return game.i18n.localize(id === "miscellaneous" ? game.settings.get("cthack", "MiscellaneousResource") : label)
    }

    /** @type {object[]} The rolls which can be chosen on the sheet, grouped by saves, resources and attacks */
    static get advantageRollOptions() {
      const options = (choices, group) => choices.map((roll) => ({ value: roll.id, label: AdvantageItem.#rollLabel(roll), group: game.i18n.localize(group) }))
      return [
        ...options(Object.values(SYSTEM.SAVES), "CTHACK.Saves"),
        ...options(AdvantageItem.#availableResources, "CTHACK.Resources"),
        ...options(Object.values(SYSTEM.ATTACK_ROLLS), "CTHACK.Card.attack"),
      ]
    }
  }
