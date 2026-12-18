import { SYSTEM } from "../config/system.mjs"
import { createDieMenu, getDieMenuItems } from "./die-menu.mjs"
import { changeItemSize, getSizeDisplay, removeCondition } from "./item-actions.mjs"

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api
const { ux } = foundry.applications

/**
 * Equipment, abilities, magic and conditions of a character, opened by the GM from the players window to manage them without the sheet.
 * Rolls are left to the player.
 * @extends ApplicationV2
 * @mixes HandlebarsApplication
 */
export default class CtHackCharacterDetails extends HandlebarsApplicationMixin(ApplicationV2) {
  /**
   * @param {object} options
   * @param {CtHackActor} options.actor The character
   */
  constructor({ actor, ...options }) {
    super(options)
    this.actor = actor
  }

  /** @override */
  static DEFAULT_OPTIONS = {
    id: "cthack-character-details",
    classes: ["themed", "theme-dark"],
    window: {
      contentClasses: ["cthack", "gm-manager", "gm-details"],
    },
    position: {
      width: 380,
      height: "auto",
    },
    actions: {
      useAbility: CtHackCharacterDetails.#onUseAbility,
      increaseAbility: CtHackCharacterDetails.#onIncreaseAbility,
      sendToChat: CtHackCharacterDetails.#onSendToChat,
      changeSize: CtHackCharacterDetails.#onChangeSize,
      removeCondition: CtHackCharacterDetails.#onRemoveCondition,
      changeDuration: CtHackCharacterDetails.#onChangeDuration,
    },
  }

  /** @override */
  static PARTS = {
    main: {
      template: "systems/cthack/templates/character-details.hbs",
      scrollable: [""],
    },
  }

  /** @override */
  get title() {
    return this.actor.name
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)
    const { itemTypes, system } = this.actor
    const useSize = game.settings.get("cthack", "useSize")

    const prepare = (items, getData) =>
      Promise.all(
        items
          .toSorted((a, b) => a.sort - b.sort)
          .map(async (item) => ({
            id: item.id,
            name: item.name,
            system: item.system,
            description: item.system.description ? await ux.TextEditor.implementation.enrichHTML(item.system.description) : "",
            ...getData(item.system),
          })),
      )
    const equipment = ({ parent }) => ({ hasDie: true, ...getSizeDisplay(parent) })

    const sections = [
      { label: "CTHACK.Manager.Weapons", items: await prepare(itemTypes.weapon, equipment) },
      { label: "CTHACK.Manager.Objects", items: await prepare(itemTypes.item, equipment) },
      {
        label: "CTHACK.Abilities",
        items: await prepare(itemTypes.ability, ({ hasUse, uses }) => ({
          hasUse,
          details: hasUse ? [game.i18n.localize(SYSTEM.ABILITY_USAGE[uses.per].label), uses.last] : [],
        })),
      },
      { label: "CTHACK.Ui.Magic", items: await prepare(itemTypes.magic, (magic) => ({ hasDie: true, details: [magic.subtypeLabel, magic.incantation] })) },
      {
        label: "CTHACK.Conditions",
        items: await prepare(itemTypes.definition, ({ typeLabel, creationDate, isOver }) => ({
          isCondition: true,
          details: [typeLabel, creationDate, isOver ? game.i18n.localize("CTHACK.DurationOver") : ""],
        })),
      },
    ].filter(({ items }) => items.length)
    for (const { items } of sections) for (const item of items) item.details = item.details?.filter(Boolean).join(" · ")

    return Object.assign(context, {
      sections,
      hasDisadvantage: system.hasOutOfActionDisadvantage,
      encumbrance: useSize ? system.encumbrance : null,
      isOverloaded: system.isOverloaded,
    })
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options)
    // Rendered again with the sheets of the actor, and closed if it is deleted
    this.actor.apps[this.id] = this
    createDieMenu(this.element, (target) => getDieMenuItems(this.actor, target))
    this.element.addEventListener("contextmenu", (event) => {
      if (event.target.closest("[data-die]")) return
      const item = this.#getItem(event.target)
      if (!item) return
      event.preventDefault()
      item.sheet.render({ force: true })
    })
  }

  /** @override */
  _onClose(options) {
    super._onClose(options)
    delete this.actor.apps[this.id]
  }

  /**
   * Item of the line of an element.
   * @param {HTMLElement} target
   * @returns {CtHackItem|undefined}
   */
  #getItem(target) {
    return this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId)
  }

  static async #onUseAbility(event, target) {
    await this.#getItem(target)?.system.use()
  }

  static async #onIncreaseAbility(event, target) {
    await this.#getItem(target)?.system.increase()
  }

  static async #onSendToChat(event, target) {
    await this.#getItem(target)?.sendToChat()
  }

  static async #onChangeSize(event, target) {
    const item = this.#getItem(target)
    if (item) await changeItemSize(item)
  }

  static async #onRemoveCondition(event, target) {
    const item = this.#getItem(target)
    if (item) await removeCondition(item)
  }

  static async #onChangeDuration(event, target) {
    await this.#getItem(target)?.system.changeDuration(Number(target.dataset.delta))
  }
}
