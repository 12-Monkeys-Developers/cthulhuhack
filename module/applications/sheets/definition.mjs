import { SYSTEM } from "../../config/system.mjs"
import CtHackItemSheet from "./item.mjs"

export default class CtHackDefinitionSheet extends CtHackItemSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["definition"],
    window: {
      contentClasses: ["definition-content"],
    },
  }

  /** @override */
  static PARTS = {
    main: {
      template: "systems/cthack/templates/sheets/definition.hbs",
    },
  }

  /**
   * Only a GM changes a condition : its owner could otherwise remove its disadvantages or its duration. The player still reads and removes it.
   * @override
   */
  get isEditable() {
    return game.user.isGM && super.isEditable
  }

  /** @override */
  async _prepareContext() {
    const context = await super._prepareContext()
    context.definitionTypes = SYSTEM.DEFINITION_TYPE
    context.saveOptions = Object.values(SYSTEM.SAVES).map(({ id, label }) => ({ value: id, label: game.i18n.localize(label), group: game.i18n.localize("CTHACK.Saves") }))
    return context
  }
}
