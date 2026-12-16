import CtHackActorSheet from "./actor.mjs"
import { formatDate } from "../../utils.mjs"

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
      adjustHp: CtHackCharacterSheet.#onAdjustHp,
      useAbility: CtHackCharacterSheet.#onUseAbility,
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
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)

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

    // End of the tooltip of the dice, for the users allowed to change them
    context.dieHint = this.isEditable ? ` — ${game.i18n.localize("CTHACK.DieHint")}` : ""
    context.diceGroups = this._prepareDiceGroups(context)

    // Encumbrance
    context.isEncumbranceEnabled = game.settings.get("cthack", "useSize")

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
   * @param {object} context The render context, read for displayHD and dieHint
   * @returns {{id: string, label: string, tiles: object[]}[]}
   */
  _prepareDiceGroups({ displayHD, dieHint }) {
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
        tooltip: `${game.i18n.localize(tooltip || label)}${dieHint}`,
        value,
        max,
        img: `systems/cthack/ui/dice/${value || 0}.webp`,
        valueField: fields[key].fields.value,
        maxField: damage || fixed ? null : fields[key].fields.max,
        choices: damage ? SYSTEM.DICE_DAMAGE_VALUES : SYSTEM.DICE_VALUES,
        rollable: !fixed && !["", "0", "1"].includes(value),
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
    // Before the menu of the items: on a die, the first menu to match stops the event
    this.#createDieMenu()
    this._createItemContextMenu(".character-contextmenu")
  }

  /**
   * Create the menu opened by a right click on a die: all the values it can take, in play as in edit mode.
   */
  #createDieMenu() {
    const menu = new foundry.applications.ux.ContextMenu.implementation(this.element, "[data-die]", [], {
      jQuery: false,
      fixed: true,
      classes: ["cthack-context-menu", "die-menu"],
      onOpen: (target) => (menu.menuItems = this._getDieMenuItems(target)),
    })
  }

  /**
   * Values proposed for a die of the sheet. A resource can not go beyond its maximum, which shows how high it can be raised.
   * @param {HTMLElement} target Element of the die: data-die is the key of an attribute, or "item" for the die of an item
   * @returns {ContextMenuEntry[]}
   */
  _getDieMenuItems(target) {
    if (!this.isEditable) return []
    const key = target.dataset.die
    const isItem = key === "item"
    const document = isItem ? this.document.items.get(target.closest("[data-item-id]").dataset.itemId) : this.document
    const path = isItem ? "system.dice" : `system.attributes.${key}.value`
    const current = foundry.utils.getProperty(document, path)

    const faces = (die) => Number(String(die).replace("d", ""))
    const isCapped = !isItem && !(key in SYSTEM.DAMAGES) && !(key === "wealthDice" && game.settings.get("cthack", "Wealth") === "fixed")
    const max = (isCapped && faces(this.document.system.attributes[key].max)) || Infinity
    const choices = key in SYSTEM.DAMAGES ? SYSTEM.DICE_DAMAGE_VALUES : SYSTEM.DICE_VALUES

    return Object.keys(choices)
      .filter((die) => faces(die) <= max)
      .map((die) => ({
        label: die,
        classes: die === current ? "is-current" : "",
        onClick: () => document.update({ [path]: die }),
      }))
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
    if (!this.isEditMode) return false

    switch (item.type) {
      case "archetype":
        return await this._onDropArchetypeItem(item.toObject())
      case "ability":
        return await this._onDropAbilityItem(item.toObject())
      case "definition":
        return await this._onDropDefinitionItem(item.toObject())
      case "item":
      case "weapon":
      case "magic":
        return await this._onDropStandardItem(item.toObject())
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

  async _onDropStandardItem(data) {
    if (!this.document.isOwner) return false
    return await this.document.createEmbeddedDocuments("Item", [data], { renderSheet: false })
  }

  async _onDropDefinitionItem(data) {
    if (!this.document.isOwner) return false
    const itemData = foundry.utils.deepClone(data)
    itemData.system.creationDate = formatDate(new Date())
    return this.document.createDefinitionItem(itemData)
  }

  _onDropArchetypeItem(itemData) {
    this.document.update({
      ...this._primarySaveUpdate(itemData.system.primarysave),
      "system.archetype": itemData.name,
      "system.attributes.flashlights": { value: itemData.system.flashlights, max: itemData.system.flashlights },
      "system.attributes.smokes": { value: itemData.system.smokes, max: itemData.system.smokes },
      "system.attributes.sanity": { value: itemData.system.sanity, max: itemData.system.sanity },
      "system.attributes.hitDice": { value: itemData.system.hitdice },
      "system.attributes.wealthDice": { value: itemData.system.wealthDice },
      "system.attributes.armedDamage": { value: itemData.system.armeddamage },
      "system.attributes.unarmedDamage": { value: itemData.system.unarmeddamage },
    })
    this.render()
  }

  async _onDropAbilityItem(itemData) {
    const key = itemData.system.key
    const alreadyOwned = this.document.itemTypes.ability.some((ability) => ability.system.key === key)
    if (alreadyOwned && !itemData.system.multiple) {
      ui.notifications.warn(game.i18n.format("CTHACK.Notifications.AbilityHasAlready", { abilityName: itemData.name }))
      return
    }
    return await this.document.createEmbeddedDocuments("Item", [itemData], { renderSheet: false })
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
   * Handle removing or adding one hit point.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onAdjustHp(event, target) {
    const { value, max } = this.document.system.hp
    const delta = Number(target.dataset.delta)
    if (delta > 0 && value >= max) return
    await this.document.update({ "system.hp.value": Math.max(0, value + delta) })
  }

  /**
   * Handle spending one use of an ability.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onUseAbility(event, target) {
    await this.document.items.get(target.closest("[data-item-id]").dataset.itemId)?.system.use()
  }

  // #endregion
}
