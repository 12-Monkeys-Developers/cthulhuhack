import CtHackItemSheet from "./item.mjs"

export default class CtHackCapaciteSheet extends CtHackItemSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["ability"],
    window: {
      contentClasses: ["ability-content"],
    },
  }

  /** @override */
  static PARTS = {
    main: {
      template: "systems/cthack/templates/sheets/ability.hbs",
    },
  }

  /** @override */
  async _prepareContext() {
    const context = await super._prepareContext()
    context.usage = SYSTEM.ABILITY_USAGE
    context.usePips = this._prepareUsePips()
    return context
  }
}
