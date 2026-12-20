import CtHackItemSheet from "./item.mjs"
import { getAbilityDisplay, loadAbility } from "../archetype-abilities.mjs"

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
    actions: {
      openAbility: CtHackArchetypeSheet.#onOpenAbility,
      removeAbility: CtHackArchetypeSheet.#onRemoveAbility,
    },
  }

  /** @override */
  static PARTS = {
    main: {
      template: "systems/cthack/templates/sheets/archetype.hbs",
    },
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)
    const { primary, secondary } = this.document.system.abilities
    context.abilityRows = [
      { slot: "primary", label: "CTHACK.ArchetypeAbilities.primary", abilities: primary ? [getAbilityDisplay(primary)] : [] },
      { slot: "secondary", label: "CTHACK.ArchetypeAbilities.secondary", abilities: secondary.map(getAbilityDisplay) },
    ].filter(({ abilities }) => this.isEditMode || abilities.length)
    return context
  }

  /**
   * Drop an ability on one of the two zones. Elsewhere on the sheet, it becomes the primary one if there is none, else a secondary one.
   * @override
   */
  async _onDropDocument(event, document) {
    if (document?.documentName !== "Item" || document.type !== "ability") return super._onDropDocument(event, document)
    if (!this.isEditMode) {
      ui.notifications.warn(game.i18n.format("CTHACK.Notifications.DropNeedsEditMode", { name: document.name }))
      return null
    }
    // The ability of a character can be deleted with it : only the abilities of the world and of the compendiums are kept
    if (document.isEmbedded) {
      ui.notifications.warn(game.i18n.format("CTHACK.ArchetypeAbilities.embedded", { name: document.name }))
      return null
    }
    const { primary, secondary } = this.document.system.abilities
    const slot = event.target.closest("[data-ability-slot]")?.dataset.abilitySlot ?? (primary ? "secondary" : "primary")
    const others = secondary.filter((uuid) => uuid !== document.uuid)
    const abilities =
      slot === "primary" ? { primary: document.uuid, secondary: others } : { primary: primary === document.uuid ? null : primary, secondary: [...others, document.uuid] }
    await this.document.update({ "system.abilities": abilities })
    return document
  }

  /**
   * Open the sheet of an ability.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onOpenAbility(event, target) {
    const ability = await loadAbility(target.closest("[data-uuid]").dataset.uuid)
    if (ability) ability.sheet.render({ force: true })
    else ui.notifications.warn(game.i18n.localize("CTHACK.ArchetypeAbilities.missing"))
  }

  /**
   * Remove an ability from the archetype.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onRemoveAbility(event, target) {
    const { uuid } = target.closest("[data-uuid]").dataset
    const { primary, secondary } = this.document.system.abilities
    await this.document.update({ "system.abilities": { primary: primary === uuid ? null : primary, secondary: secondary.filter((id) => id !== uuid) } })
  }
}
