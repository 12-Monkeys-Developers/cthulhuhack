import CtHackActorSheet from "./actor.mjs"
import { CombatCard } from "../../chat/combat-card.mjs"

const { ux } = foundry.applications

export default class CtHackOpponentSheet extends CtHackActorSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["opponent"],
    window: {
      contentClasses: ["opponent-content"],
    },
    position: {
      width: 800,
      height: 460,
    },
    actions: {
      createItem: CtHackOpponentSheet.#onCreateItem,
      requestDefense: CtHackOpponentSheet.#onRequestDefense,
      rollSanity: CtHackOpponentSheet.#onSanityRoll,
    },
  }

  /** @override */
  static PARTS = {
    header: {
      template: "systems/cthack/templates/sheets/parts/opponent-header.hbs",
    },
    combat: {
      template: "systems/cthack/templates/sheets/parts/opponent-combat.hbs",
      scrollable: [""],
    },
    description: {
      template: "systems/cthack/templates/sheets/parts/opponent-description.hbs",
    },
  }

  /**
   * Pages of the sheet: the navigation is drawn by the buttons of the header, not by a tab bar.
   * @override
   */
  static TABS = {
    primary: {
      tabs: [
        { id: "combat", icon: "fa-solid fa-hand-fist", label: "CTHACK.OpponentCombatTab" },
        { id: "description", icon: "fa-solid fa-book-open", label: "CTHACK.Description" },
      ],
      initial: "combat",
    },
  }

  // #region Reduced sheet

  /**
   * Is the sheet displayed with its left column only.
   * @type {boolean}
   */
  #reducedShown = false

  /**
   * Size of the full sheet, to give it back when the sheet is enlarged.
   * @type {{width: number, height: number|"auto"}|null}
   */
  #fullSize = null

  /**
   * An opponent without attack, ability and magic has nothing to show on the main page: in play mode, the sheet is reduced to its left column.
   * @returns {boolean}
   */
  get isReduced() {
    if (!this.isPlayMode || (this.tabGroups.primary ?? "combat") !== "combat") return false
    const { attack, opponentAbility, magic } = this.document.itemTypes
    return !attack.length && !opponentAbility.length && !magic.length
  }

  /**
   * The size to apply when the sheet is reduced or enlarged.
   * @returns {{width: number, height: number|"auto"}|null} Null if the display does not change
   */
  #switchReduced() {
    const { isReduced } = this
    if (isReduced === this.#reducedShown) return null
    this.#reducedShown = isReduced
    if (!isReduced) return this.#fullSize
    const { width, height } = this.position
    this.#fullSize = { width, height }
    return { width: 340, height: "auto" }
  }

  /** @override */
  _configureRenderOptions(options) {
    super._configureRenderOptions(options)
    const size = this.#switchReduced()
    if (size) options.position = { ...options.position, ...size }
  }

  /** @override */
  _replaceHTML(result, content, options) {
    this.element.classList.toggle("is-reduced", this.#reducedShown)
    super._replaceHTML(result, content, options)
  }

  /** @override */
  changeTab(tab, group, options) {
    super.changeTab(tab, group, options)
    const size = this.#switchReduced()
    if (!size) return
    this.element.classList.toggle("is-reduced", this.#reducedShown)
    this.setPosition(size)
  }

  // #endregion

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)

    context.attacks = []
    const attacksRaw = this.document.itemTypes.attack.toSorted((a, b) => a.sort - b.sort)
    for (const attack of attacksRaw) {
      attack.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(attack.system.description, {
        async: true,
      })
      context.attacks.push(attack)
    }

    context.magics = []
    const magicsRaw = this.document.itemTypes.magic.toSorted((a, b) => a.sort - b.sort)
    for (const magic of magicsRaw) {
      magic.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(magic.system.description, {
        async: true,
      })
      context.magics.push(magic)
    }

    context.opponentAbilities = []
    const opponentAbilitiesRaw = this.document.itemTypes.opponentAbility.toSorted((a, b) => a.sort - b.sort)
    for (const ability of opponentAbilitiesRaw) {
      ability.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(ability.system.description, {
        async: true,
      })
      context.opponentAbilities.push(ability)
    }

    context.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(this.document.system.description, {
      async: true,
    })
    context.hasShortDescription = !!this.document.system.shortDescription
    context.opponentHitDice = SYSTEM.OPPONENT_HIT_DICE
    context.malus = CtHackOpponentSheet.#formatMalus(this.document.system.malus)

    return context
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options)
    this._createItemContextMenu(".opponent-contextmenu")
    this.element.addEventListener("change", this.#onChangeItemField.bind(this), { capture: true })
  }

  /**
   * Handle changing a value of an attack directly from its line: the item is updated, not the opponent.
   * @param {Event} event
   */
  async #onChangeItemField(event) {
    const { itemField } = event.target.dataset
    if (!itemField) return
    event.stopPropagation()
    const item = this.document.items.get(event.target.closest("[data-item-id]").dataset.itemId)
    const { valueAsNumber: value, min } = event.target
    if (Number.isFinite(value)) await item.update({ [itemField]: Math.max(Number(min), Math.round(value)) })
    else this.render()
  }

  /** @override */
  async _onDropItem(event, data) {
    if (!this.isEditMode) return false
    const item = await fromUuid(data.uuid)
    // Only magic, attack and opponent-ability items can be dropped
    if (["archetype", "ability", "item", "weapon", "definition"].includes(item.type)) return false
    return super._onDropItem(event, data)
  }

  /**
   * The malus as it is written in its field : a rare positive one keeps its sign, see #parseMalus.
   * @param {number} malus
   * @returns {string}
   */
  static #formatMalus(malus) {
    return malus > 0 ? `+${malus}` : String(malus)
  }

  /**
   * Read the malus : a number without sign is a malus, so 5 means -5. Only an explicit plus gives a bonus to the attackers.
   * @param {string} text
   * @param {number} fallback The malus kept when the text is not a number
   * @returns {number}
   */
  static #parseMalus(text, fallback) {
    const value = text.replace(/\s/g, "").replace("−", "-").replace(",", ".")
    const number = Number(value)
    if (value === "" || !Number.isFinite(number) || number === 0) return Number.isFinite(number) ? 0 : fallback
    return value.startsWith("+") ? number : -Math.abs(number)
  }

  /** @override */
  _processFormData(event, form, formData) {
    const submitData = super._processFormData(event, form, formData)
    const input = form.elements["system.malus"]
    if (input && submitData.system?.malus !== undefined) {
      submitData.system.malus = CtHackOpponentSheet.#parseMalus(input.value, this.document.system.malus)
      // Sans changement de valeur la fiche n'est pas redessinée : le champ montre quand même la valeur retenue
      input.value = CtHackOpponentSheet.#formatMalus(submitData.system.malus)
    }
    return submitData
  }

  /**
   * Intercept form submission to compute derived values when hitDice changes.
   * @override
   */
  _prepareSubmitData(event, form, formData, updateData) {
    const submitData = super._prepareSubmitData(event, form, formData, updateData)
    // When hitDice changes, recompute HP max and malus while preserving any current wound.
    const newHitDice = submitData.system?.hitDice
    if (newHitDice !== undefined && newHitDice !== this.document.system.hitDice) {
      const newMax = 4 * newHitDice
      const oldMax = this.document.system.hp.max
      const oldValue = this.document.system.hp.value
      const wound = Math.max(0, oldMax - oldValue)
      submitData.system.hp ??= {}
      submitData.system.hp.max = newMax
      submitData.system.hp.value = Math.clamp(newMax - wound, 0, newMax)
      submitData.system.malus = 1 - newHitDice
    }
    return submitData
  }

  /**
   * Handle creating a new item for the opponent.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onCreateItem(event, target) {
    const type = target.dataset.type
    const name = game.i18n.format("CTHACK.ItemNew", { type: game.i18n.localize(`CTHACK.ItemType${type.capitalize()}`) })
    const itemData = { name, type }
    return await this.document.createEmbeddedDocuments("Item", [itemData], { renderSheet: true })
  }

  /**
   * Handle using an attack against the targeted character : its players are asked for a save.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onRequestDefense(event, target) {
    event.stopPropagation()
    const li = target.closest(".item")
    const itemId = li.dataset.itemId
    const item = this.document.items.get(itemId)
    await CombatCard.requestDefense(this.document, item)
  }

  /**
   * Handle rolling sanity.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onSanityRoll(event, target) {
    event.stopPropagation()
    const li = target.closest(".item")
    const itemId = li.dataset.itemId
    const item = this.document.items.get(itemId)
    await this.document.rollSanity(item, { event })
    this.render()
  }
}
