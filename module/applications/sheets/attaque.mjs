import CtHackItemSheet from "./item.mjs"

export default class CtHackAttaqueSheet extends CtHackItemSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["attack"],
    window: {
      contentClasses: ["attack-content"],
    },
  }

  /** @override */
  static PARTS = {
    main: {
      template: "systems/cthack/templates/sheets/attack.hbs",
    },
  }
}
