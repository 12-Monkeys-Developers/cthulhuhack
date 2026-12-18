import CtHackActorSheet from "./actor.mjs"
import { offerArchetypeAbilities } from "../archetype-abilities.mjs"
import { changeItemSize, getSizeDisplay, removeCondition } from "../item-actions.mjs"

const { ux } = foundry.applications

export default class CtHackCharacterSheet extends CtHackActorSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["character"],
    window: {
      contentClasses: ["character-content"],
    },
    position: {
      width: 1100,
      height: 745,
    },
    actions: {
      createItem: CtHackCharacterSheet.#onCreateItem,
      rollSave: CtHackCharacterSheet.#onSaveRoll,
      rollResource: CtHackCharacterSheet.#onResourceRoll,
      rollDamage: CtHackCharacterSheet.#onDamageRoll,
      rollMaterial: CtHackCharacterSheet.#onMaterialRoll,
      rollWeapon: CtHackCharacterSheet.#onWeaponRoll,
      rollSanity: CtHackCharacterSheet.#onSanityRoll,
      toggleAdrenaline: CtHackCharacterSheet.#onToggleAdrenaline,
      togglePrimarySave: CtHackCharacterSheet.#onTogglePrimarySave,
      toggleCompact: CtHackCharacterSheet.#onToggleCompact,
      changeSize: CtHackCharacterSheet.#onChangeSize,
      removeCondition: CtHackCharacterSheet.#onRemoveCondition,
      decreaseDuration: CtHackCharacterSheet.#onDecreaseDuration,
    },
  }

  /** @override */
  static PARTS = {
    header: {
      template: "systems/cthack/templates/sheets/parts/character-header.hbs",
    },
    equipment: {
      template: "systems/cthack/templates/sheets/parts/character-main.hbs",
      scrollable: [".column-equipment", ".column-abilities"],
    },
    description: {
      template: "systems/cthack/templates/sheets/parts/character-description.hbs",
    },
    notes: {
      template: "systems/cthack/templates/sheets/parts/character-notes.hbs",
    },
    compact: {
      template: "systems/cthack/templates/sheets/parts/character-compact.hbs",
      scrollable: [".compact-pages"],
    },
  }

  /**
   * Pages of the sheet: the navigation is drawn by the buttons of the header, not by a tab bar.
   * @override
   */
  static TABS = {
    primary: {
      tabs: [
        { id: "equipment", icon: "fa-solid fa-suitcase", label: "CTHACK.EquipmentAndAbilities" },
        { id: "description", icon: "fa-solid fa-user", label: "CTHACK.Description" },
        { id: "notes", icon: "fa-solid fa-book-open", label: "CTHACK.Notes" },
      ],
      initial: "equipment",
    },
    compact: {
      tabs: [
        { id: "rolls", icon: "fa-solid fa-dice-d20", label: "CTHACK.CompactSheet.Rolls" },
        { id: "equipment", icon: "fa-solid fa-suitcase", label: "CTHACK.Items" },
        { id: "abilities", icon: "fa-solid fa-star", label: "CTHACK.CompactSheet.Abilities" },
        { id: "conditions", icon: "fa-solid fa-heart-crack", label: "CTHACK.Conditions" },
      ],
      initial: "rolls",
    },
  }

  // #region Compact display

  /**
   * Display chosen by the user, kept while the sheet is in edit mode.
   * @type {boolean}
   */
  #compactChosen = false

  /**
   * Display of the last render.
   * @type {boolean}
   */
  #compactShown = false

  /**
   * Size and place of the normal display, to find them again after the compact one.
   * @type {Partial<ApplicationPosition>}
   */
  #normalPosition = {}

  /**
   * Is the sheet displayed in its compact version? The compact version only exists in play mode: the sheet is edited in its normal one.
   * @returns {boolean}
   */
  get isCompact() {
    return this.#compactChosen && this.isPlayMode
  }

  /**
   * Can the dice be rolled from the compact display?
   * @returns {boolean}
   */
  get canRoll() {
    return true
  }

  /**
   * Is it the sheet of the character linked to the user? In compact display it stays open when pressing Escape, finds its place again and
   * opens with Foundry.
   * @returns {boolean}
   */
  get isOwnCharacter() {
    return this.document === game.user.character
  }

  /**
   * Open the sheet when Foundry starts, if the user had left its compact version open.
   */
  async reopenCompact() {
    if (game.settings.get("cthack", "characterSheetCompact") && game.settings.get("cthack", "compactSheet").isOpen) await this.render({ force: true })
  }

  /** @param {{left?: number, top?: number, isOpen?: boolean}} changes */
  async #saveCompactState(changes) {
    const state = game.settings.get("cthack", "compactSheet")
    if (!foundry.utils.isEmpty(foundry.utils.diffObject(state, changes))) await game.settings.set("cthack", "compactSheet", { ...state, ...changes })
  }

  #savePlace = foundry.utils.debounce(() => {
    if (!this.rendered || !this.isCompact || !this.isOwnCharacter) return
    const { left, top } = this.position
    this.#saveCompactState({ left, top })
  }, 500)

  /** @override */
  _configureRenderParts(options) {
    const { compact, ...normal } = super._configureRenderParts(options)
    return this.isCompact ? { compact } : normal
  }

  /** @override */
  _configureRenderOptions(options) {
    if (options.isFirstRender) this.#compactChosen = game.settings.get("cthack", "characterSheetCompact")
    const { isCompact } = this
    const isChanged = isCompact !== this.#compactShown
    if (isChanged) options.parts = undefined
    super._configureRenderOptions(options)
    // A part of the other display can still be asked, for example by an editor which closes
    const parts = this._configureRenderParts(options)
    options.parts = options.parts.filter((partId) => partId in parts)
    if (!isChanged) return

    this.#compactShown = isCompact
    if (isCompact) {
      const { width, height, left, top } = this.position
      this.#normalPosition = { width, height, left, top }
      options.position = { ...options.position, width: 340, height: "auto" }
      if (this.isOwnCharacter) {
        const { left, top } = game.settings.get("cthack", "compactSheet")
        Object.assign(options.position, { left, top })
      }
    } else options.position = { ...options.position, ...this.#normalPosition }
  }

  /** @override */
  _replaceHTML(result, content, options) {
    this.element.classList.toggle("is-compact", this.isCompact)
    // The parts of the other display
    for (const part of content.querySelectorAll(":scope > [data-application-part]")) {
      if ((part.dataset.applicationPart === "compact") !== this.isCompact) part.remove()
    }
    super._replaceHTML(result, content, options)
  }

  /** @override */
  _getFrameButtons(options) {
    return [...super._getFrameButtons(options), { action: "toggleCompact", ...this.#getToggle() }]
  }

  /**
   * Icon and label of the button which changes the display.
   * @returns {{icon: string, label: string}}
   */
  #getToggle() {
    return this.isCompact ? { icon: "fa-solid fa-expand", label: "CTHACK.Manager.ToNormal" } : { icon: "fa-solid fa-compress", label: "CTHACK.Manager.ToCompact" }
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options)
    const { icon, label } = this.#getToggle()
    const button = this.element.querySelector('.window-header [data-action="toggleCompact"]')
    if (button) {
      button.className = `header-control ${icon} icon`
      button.setAttribute("aria-label", game.i18n.localize(label))
    }
    if (this.isCompact && this.isOwnCharacter) await this.#saveCompactState({ isOpen: true })
  }

  /** @override */
  _onPosition(position) {
    super._onPosition(position)
    this.#savePlace()
  }

  /** @override */
  async close(options = {}) {
    if (options.closeKey && this.isCompact && this.isOwnCharacter) return this
    return super.close(options)
  }

  /** @override */
  _onClose(options) {
    super._onClose(options)
    if (this.#compactChosen && this.isOwnCharacter) this.#saveCompactState({ isOpen: false })
  }

  // #endregion

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)
    context.tabs = this._prepareTabs(this.isCompact ? "compact" : "primary")

    // Enrich item descriptions
    context.abilities = []
    for (const item of this.document.itemTypes.ability.toSorted((a, b) => a.sort - b.sort)) {
      item.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(item.system.description, { async: true })
      context.abilities.push(item)
    }
    context.hasUses = context.abilities.some((item) => item.system.hasUse)

    context.magics = []
    for (const item of this.document.itemTypes.magic.toSorted((a, b) => a.sort - b.sort)) {
      item.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(item.system.description, { async: true })
      context.magics.push(item)
    }

    context.weapons = []
    for (const item of this.document.itemTypes.weapon.toSorted((a, b) => a.sort - b.sort)) {
      item.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(item.system.description, { async: true })
      context.weapons.push(item)
    }

    context.otheritems = []
    for (const item of this.document.itemTypes.item.toSorted((a, b) => a.sort - b.sort)) {
      item.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(item.system.description, { async: true })
      context.otheritems.push(item)
    }

    context.conditions = []
    for (const item of this.document.itemTypes.definition.toSorted((a, b) => a.sort - b.sort)) {
      item.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(item.system.description, { async: true })
      context.conditions.push(item)
    }

    // Enrich text fields
    context.enrichedBiography = await ux.TextEditor.implementation.enrichHTML(this.document.system.biography, {
      async: true,
    })
    context.enrichedNotes = await ux.TextEditor.implementation.enrichHTML(this.document.system.notes, { async: true })
    context.enrichedEquipment = await ux.TextEditor.implementation.enrichHTML(this.document.system.equipment, {
      async: true,
    })

    // Health display settings
    const healthDisplay = game.settings.get("cthack", "HealthDisplay")
    context.displayHD = true
    context.displayHP = true
    if (healthDisplay === "hp") {
      context.displayHD = false
    } else if (healthDisplay === "hd") {
      context.displayHP = false
    }

    context.diceGroups = this._prepareDiceGroups(context)

    // Encumbrance
    context.isEncumbranceEnabled = game.settings.get("cthack", "useSize")

    // Status button of the equipment
    for (const item of [...context.weapons, ...context.otheritems]) Object.assign(item, getSizeDisplay(item))

    if (this.isCompact) {
      context.canRoll = this.canRoll
      const { hp } = this.document.system
      context.hpPercent = hp.max > 0 ? Math.clamp(Math.round((100 * hp.value) / hp.max), 0, 100) : 0
      context.hasDisadvantage = this.document.system.hasOutOfActionDisadvantage
      context.equipmentGroups = [
        { label: "CTHACK.Manager.Weapons", isWeapons: true, items: context.weapons },
        { label: "CTHACK.Manager.Objects", items: context.otheritems },
      ].filter(({ items }) => items.length)
    }

    // Pre-computed saves context for formInput (Handlebars can't do dynamic schema lookups)
    // The input shows the source value: the displayed value includes active effects (e.g. -4 from a condition),
    // and submitting it would write the modified value back into the source
    const savesSchema = this.document.system.schema.fields.saves.fields
    const savesSource = this.document._source.system.saves
    context.savesContext = Object.entries(this.document.system.saves).map(([key, save]) => ({
      key,
      label: SYSTEM.SAVES[key].label,
      value: save.value,
      sourceValue: savesSource[key].value,
      advantage: save.advantage,
      valueField: savesSchema[key].fields.value,
      valueName: `system.saves.${key}.value`,
    }))

    return context
  }

  /**
   * Dice of the header, in two groups of tiles: the resources, then the fight dice. The tiles depend on the world settings.
   * @param {object} context The render context, read for displayHD
   * @returns {{id: string, label: string, tiles: object[]}[]}
   */
  _prepareDiceGroups({ displayHD }) {
    const attributes = this.document.system.attributes
    const fields = this.document.system.schema.fields.attributes.fields
    const wealth = game.settings.get("cthack", "Wealth")
    const miscellaneous = game.settings.get("cthack", "MiscellaneousResource")

    const faces = (die) => Number(die?.replace("d", "") || 0)
    const tile = (key, label, { damage = false, fixed = false, tooltip = "" } = {}) => {
      const { value, max } = attributes[key]
      return {
        key,
        label: game.i18n.localize(label),
        tooltip: game.i18n.localize(tooltip || label),
        value,
        max,
        img: `systems/cthack/ui/dice/${value || 0}.webp`,
        valueField: fields[key].fields.value,
        maxField: damage || fixed ? null : fields[key].fields.max,
        choices: damage ? SYSTEM.DICE_DAMAGE_VALUES : SYSTEM.DICE_VALUES,
        // Des dégâts de 1 se lancent aussi : dégâts fixes, avec la même fenêtre et la même carte
        rollable: !fixed && !(damage ? ["", "0"] : ["", "0", "1"]).includes(value),
        lost: !damage && !fixed && faces(value) < faces(max),
        action: damage ? "rollDamage" : "rollResource",
        dragType: damage ? "damage" : "resource",
      }
    }

    const resources = [
      tile("flashlights", "CTHACK.FlashLights", { tooltip: "CTHACK.FlashLightsDesc" }),
      tile("smokes", "CTHACK.Smokes", { tooltip: "CTHACK.SmokesDesc" }),
      tile("sanity", "CTHACK.Sanity", { tooltip: "CTHACK.SanityDesc" }),
    ]
    if (wealth !== "none") resources.push(tile("wealthDice", "CTHACK.Wealth", { fixed: wealth !== "resource" }))
    if (miscellaneous !== "" && (this.isEditMode || attributes.miscellaneous.value)) resources.push(tile("miscellaneous", miscellaneous))

    const fight = [tile("armedDamage", "CTHACK.ArmedDamage", { damage: true }), tile("unarmedDamage", "CTHACK.UnarmedDamage", { damage: true })]
    if (displayHD) fight.unshift(tile("hitDice", "CTHACK.HitDice"))

    return [
      { id: "resources", label: "CTHACK.Resources", tiles: resources },
      { id: "fight", label: "CTHACK.Fight", tiles: fight },
    ]
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options)
    this._createItemContextMenu(".character-contextmenu")
  }

  /** @override */
  _onDragStart(event) {
    if ("link" in event.target.dataset) return

    const li = event.currentTarget

    let dragData

    // Owned Items
    if (li.dataset.itemId) {
      const item = this.document.items.get(li.dataset.itemId)
      dragData = item.toDragData()
    }

    // Active Effect
    if (li.dataset.effectId) {
      const effect = this.document.effects.get(li.dataset.effectId)
      dragData = effect.toDragData()
    }

    if (!dragData) {
      const el = event.currentTarget.closest('[data-drag="true"]')
      const dataset = el.dataset
      const dragType = dataset.dragType

      switch (dragType) {
        case "resource":
        case "save":
        case "damage":
          dragData = {
            actorId: this.document.id,
            type: "roll",
            rollType: dragType,
            rollTarget: dataset.dragTarget,
            value: dataset.dragValue,
          }
          break
      }
    }

    if (!dragData) return

    event.dataTransfer.setData("text/plain", JSON.stringify(dragData))
  }

  /** @override */
  async _onDropItem(event, data) {
    const item = await fromUuid(data.uuid)
    // An item already owned by this character is being sorted, not added
    if (item.parent === this.document) return this._onSortItem(event, item)
    // In play mode, the GM can still give everything but an archetype, which replaces the dice of the character
    const isAllowed = this.isEditMode || (game.user.isGM && item.type !== "archetype")
    if (!isAllowed) {
      ui.notifications.warn(game.i18n.format("CTHACK.Notifications.DropNeedsEditMode", { name: item.name }))
      return false
    }

    switch (item.type) {
      case "archetype":
        return await this._onDropArchetypeItem(item.toObject())
      case "ability":
      case "definition":
      case "item":
      case "weapon":
      case "magic":
        return await this.document.addItem(item.toObject())
      default:
        return
    }
  }

  /**
   * Update data setting the primary save of the character, marked by a star. The field is named "advantage" because the primary save
   * gives an advantage to the experience roll made between two scenarios, not to the saves.
   * @param {string|null} primary Key of the primary save, null for none
   * @returns {Record<string, boolean>}
   */
  _primarySaveUpdate(primary) {
    return Object.fromEntries(Object.keys(SYSTEM.SAVES).map((key) => [`system.saves.${key}.advantage`, key === primary]))
  }

  // #region Drop handlers

  /**
   * Give the saves and the dice of an archetype to the character, then offer its abilities.
   * @param {object} itemData The data of the archetype
   * @returns {Promise<void>}
   */
  async _onDropArchetypeItem(itemData) {
    await this.document.update({
      ...this._primarySaveUpdate(itemData.system.primarysave),
      "system.archetype": itemData.name,
      "system.attributes.flashlights": { value: itemData.system.flashlights, max: itemData.system.flashlights },
      "system.attributes.smokes": { value: itemData.system.smokes, max: itemData.system.smokes },
      "system.attributes.sanity": { value: itemData.system.sanity, max: itemData.system.sanity },
      "system.attributes.hitDice": { value: itemData.system.hitdice, max: itemData.system.hitdice },
      "system.attributes.wealthDice": { value: itemData.system.wealthDice, max: itemData.system.wealthDice },
      "system.attributes.armedDamage": { value: itemData.system.armeddamage },
      "system.attributes.unarmedDamage": { value: itemData.system.unarmeddamage },
    })
    this.render()
    await offerArchetypeAbilities(this.document, itemData)
  }

  // #endregion

  // #region Action handlers

  /**
   * Handle creating a new item.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onCreateItem(event, target) {
    event.stopPropagation()
    const type = target.dataset.type
    const name = game.i18n.format("CTHACK.ItemNew", { type: game.i18n.localize(`CTHACK.ItemType${type.capitalize()}`) })
    const itemData = { name, type }
    return await this.document.createEmbeddedDocuments("Item", [itemData], { renderSheet: true })
  }

  /**
   * Handle rolling a save.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static #onSaveRoll(event, target) {
    event.stopPropagation()
    const save = target.closest("[data-save]").dataset.save
    this.document.rollSave(save, { event })
  }

  /**
   * Handle rolling a resource.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onResourceRoll(event, target) {
    event.stopPropagation()
    const resource = target.dataset.resource
    await this.document.rollResource(resource, { event })
  }

  /**
   * Handle rolling damage.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static #onDamageRoll(event, target) {
    event.stopPropagation()
    const damage = target.dataset.resource
    this.document.rollDamage(damage, { event })
  }

  /**
   * Handle rolling material.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onMaterialRoll(event, target) {
    event.stopPropagation()
    const li = target.closest(".item")
    if (!li) return
    const itemId = li.dataset.itemId
    if (!itemId) return
    const item = this.document.items.get(itemId)
    await this.document.rollMaterial(item, { event })
  }

  /**
   * Handle rolling the attack of a weapon, as the weapon macro does : Strength without range, Dexterity with a range.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onWeaponRoll(event, target) {
    event.stopPropagation()
    const itemId = target.closest(".item")?.dataset.itemId
    const item = itemId && this.document.items.get(itemId)
    if (!item) return
    await this.document.rollWeapon(item)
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

  /**
   * Handle toggling adrenaline.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static #onToggleAdrenaline(event, target) {
    event.stopPropagation()
    const adr = target.dataset.adrenaline
    if (adr === "1") {
      const value = this.document.system.attributes.adrenaline1.value
      const newValue = value === "pj" ? "mj" : "pj"
      this.document.update({ "system.attributes.adrenaline1.value": newValue })
    } else if (adr === "2") {
      const value = this.document.system.attributes.adrenaline2.value
      const newValue = value === "pj" ? "mj" : "pj"
      this.document.update({ "system.attributes.adrenaline2.value": newValue })
    }
  }

  /**
   * Handle choosing the primary save: only one at a time, a click on the current one removes it.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onTogglePrimarySave(event, target) {
    const key = target.closest("[data-save]").dataset.save
    const isPrimary = this.document.system.saves[key].advantage
    await this.document.update(this._primarySaveUpdate(isPrimary ? null : key))
  }

  /**
   * Handle changing the display of the sheet, normal or compact. The choice applies to the next sheets the user opens.
   */
  static async #onToggleCompact() {
    const compact = !this.isCompact
    if (this.isEditable) await this._saveForm()
    this._sheetMode = this.constructor.SHEET_MODES.PLAY
    this.#compactChosen = compact
    await game.settings.set("cthack", "characterSheetCompact", compact)
    if (!compact && this.isOwnCharacter) await this.#saveCompactState({ isOpen: false })
    await this.render()
  }

  /**
   * Handle changing the status of an item: equipped, unequipped, home (only for a Protection, and without home, when the Size setting is off).
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onChangeSize(event, target) {
    const item = this.document.items.get(target.closest("[data-item-id]").dataset.itemId)
    if (item) await changeItemSize(item)
  }

  /**
   * Handle removing a condition.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onRemoveCondition(event, target) {
    const item = this.document.items.get(target.closest("[data-item-id]").dataset.itemId)
    if (item) await removeCondition(item)
  }

  /**
   * Handle spending a unit of the duration of a condition.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onDecreaseDuration(event, target) {
    event.preventDefault()
    await this.document.items.get(target.closest("[data-item-id]").dataset.itemId)?.system.changeDuration(-1)
  }

  // #endregion
}
