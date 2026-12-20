/**
 * Common parts of the roll dialogs : the roll, the attack of an opponent and the choice of its attack.
 * @type {Object}
 */
export const RollDialog = {
  /** The classes of every dialog of the system : same look whatever the theme of Foundry. */
  CLASSES: ["cthack", "themed", "theme-dark"],

  WIDTH: 620,

  PARTIALS: {
    "cthack.dialog-advantages": "systems/cthack/templates/dialog/parts/advantages.hbs",
    "cthack.dialog-participant": "systems/cthack/templates/dialog/parts/participant.hbs",
  },

  /**
   * Render the content of a dialog, with the partials it uses.
   * @param {string} path The template.
   * @param {Object} context
   * @returns {Promise<string>}
   */
  async renderContent(path, context) {
    await foundry.applications.handlebars.loadTemplates(RollDialog.PARTIALS)
    return foundry.applications.handlebars.renderTemplate(path, context)
  },

  /**
   * The image of a die, if the formula is a single die.
   * @param {string} formula For example "d8" or "1d8".
   * @returns {string|null} The image, or null for another formula ("2d6", "d8 + 2", "3").
   */
  getDieImage(formula) {
    const die = /^1?(d(?:4|6|8|10|12|20))$/.exec(String(formula ?? "").trim())
    return die ? `systems/cthack/ui/dice/${die[1]}.webp` : null
  },

  /**
   * The five levels of advantage, from 1 (double disadvantage) to 5 (double advantage).
   * @param {number} current The level checked by default.
   * @returns {Array<{value: number, label: string, checked: boolean}>}
   */
  getAdvantageChoices(current = 3) {
    return ["--", "-", "=", "+", "++"].map((id, index) => ({
      value: index + 1,
      label: game.i18n.localize(`CTHACK.Defense.advantage.${id}`),
      checked: index + 1 === current,
    }))
  },

  /**
   * The dice rolled for a level of advantage.
   * @param {string} die The die, for example "d20".
   * @param {number} level From 1 to 5.
   * @returns {string} For example "2d20".
   */
  getDice(die, level) {
    return `${Math.abs(level - 3) + 1}${die}`
  },

  /**
   * Explain what is rolled for a level of advantage.
   * @param {string} die The die, for example "d20".
   * @param {number} level From 1 to 5.
   * @param {boolean} isCheck A check succeeds with a low result, a resource with a high one.
   * @returns {string}
   */
  describeRoll(die, level, isCheck) {
    const dice = RollDialog.getDice(die, level)
    if (level === 3) return game.i18n.format("CTHACK.Roll.hintNormal", { dice })
    const keepLowest = level > 3 === isCheck
    return game.i18n.format(keepLowest ? "CTHACK.Roll.hintLowest" : "CTHACK.Roll.hintHighest", { dice })
  },
}
