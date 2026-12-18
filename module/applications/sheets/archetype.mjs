import CtHackItemSheet from "./item.mjs"

export default class CtHackArchetypeSheet extends CtHackItemSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["archetype"],
    position: {
      width: 640,
    },
    window: {
      contentClasses: ["archetype-content"],
    },
  }

  /** @override */
  static PARTS = {
    main: {
      template: "systems/cthack/templates/sheets/archetype.hbs",
    },
  }
}
