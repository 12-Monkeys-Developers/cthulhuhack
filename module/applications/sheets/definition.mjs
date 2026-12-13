import { SYSTEM } from "../../config/system.mjs"
import CtHackItemSheet from "./item.mjs"

export default class CtHackDefinitionSheet extends CtHackItemSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["definition"],
    position: {
      width: 480,
      height: 200,
    },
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

  /** @override */
  async _prepareContext() {
    const context = await super._prepareContext()
    context.hasDefaultImage = this.document.system.hasDefaultImage()
    context.definitionTypes = SYSTEM.DEFINITION_TYPE
    return context
  }
}
