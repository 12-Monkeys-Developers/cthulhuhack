import { CTHACK } from "../config.mjs"
import { createDieMenu, getDieMenuItems } from "./die-menu.mjs"

const { HandlebarsApplicationMixin, ApplicationV2, DialogV2 } = foundry.applications.api
const { ux } = foundry.applications

const SIZE_ICONS = { equipped: "fa-user-shield", unequipped: "fa-suitcase", home: "fa-house" }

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
    const equipment = ({ size }) => ({
      hasDie: true,
      sizeIcon: useSize ? SIZE_ICONS[size.status] : "",
      sizeLabel: useSize ? `${game.i18n.localize("CTHACK.Status")} : ${game.i18n.localize(SYSTEM.SIZE[size.status].label)}` : "",
    })

    const sections = [
      { label: "CTHACK.Manager.Weapons", items: await prepare(itemTypes.weapon, equipment) },
      { label: "CTHACK.Manager.Objects", items: await prepare(itemTypes.item, equipment) },
      {
        label: "CTHACK.Abilities",
        items: await prepare(itemTypes.ability, ({ hasUse, uses }) => ({
          hasUse,
          details: hasUse ? [game.i18n.localize(CTHACK.abilityUsePeriod[uses.per]), uses.last] : [],
        })),
      },
      { label: "CTHACK.Ui.Magic", items: await prepare(itemTypes.magic, (magic) => ({ hasDie: true, details: [magic.subtypeLabel, magic.incantation] })) },
      {
        label: "CTHACK.Conditions",
        items: await prepare(itemTypes.definition, ({ typeLabel, creationDate }) => ({ isCondition: true, details: [typeLabel, creationDate] })),
      },
    ].filter(({ items }) => items.length)
    for (const { items } of sections) for (const item of items) item.details = item.details?.filter(Boolean).join(" · ")

    return Object.assign(context, {
      sections,
      hasDisadvantage: system.hasOutOfActionDisadvantage,
      encumbrance: useSize ? system.encumbrance : null,
      isOverloaded: system.encumbrance.max > 0 && system.encumbrance.value > system.encumbrance.max,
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

  /** Go to the next status: equipped, unequipped, then home. */
  static async #onChangeSize(event, target) {
    const item = this.#getItem(target)
    if (!item) return
    const statuses = Object.keys(SYSTEM.SIZE)
    const next = statuses[(statuses.indexOf(item.system.size.status) + 1) % statuses.length]
    await item.update({ "system.size.status": next })
  }

  static async #onRemoveCondition(event, target) {
    const item = this.#getItem(target)
    if (!item) return
    const confirmed = await DialogV2.confirm({
      classes: ["cthack", "themed", "theme-dark"],
      window: { title: "CTHACK.Manager.RemoveCondition" },
      content: `<p>${game.i18n.format("CTHACK.Manager.RemoveConditionConfirm", { name: foundry.utils.escapeHTML(item.name) })}</p>`,
      rejectClose: false,
      modal: true,
    })
    if (!confirmed) return
    await this.actor.deleteEffectFromItem(item)
    await item.delete()
  }
}
