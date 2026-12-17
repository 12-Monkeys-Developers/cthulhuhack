import { CTHACK } from "../config.mjs"
import { formatDate } from "../utils.mjs"
import { CthackUtils } from "../utils.mjs"
import { LOG_HEAD } from "../constants.mjs"
import { ROLL_TYPE, SYSTEM } from "../config/system.mjs"

/**
 * @extends {Actor}
 */
export default class CtHackActor extends Actor {
  async _preCreate(data, options, user) {
    await super._preCreate(data, options, user)

    // Configure prototype token settings
    const prototypeToken = {}
    if (this.type === "character") {
      Object.assign(prototypeToken, {
        sight: { enabled: true },
        actorLink: true,
        disposition: CONST.TOKEN_DISPOSITIONS.FRIENDLY,
      })
      this.updateSource({ prototypeToken })
    }
  }

  /**
   * Rolls a save or weapon roll based on the provided save ID and options.
   *
   * @param {string} saveId - The ID of the save to be rolled.
   * @param {Object} [options={}] - Additional options for the roll.
   * @param {boolean} [options.isWeaponRoll=false] - Whether the roll is a weapon roll.
   * @param {boolean} [options.rollAdvantage=false] - Whether the roll has advantage (=, +, ++, -, --).
   * @param {string} [options.itemName] - The name of the item for weapon rolls.
   * @param {Object} [options.defense] - A save asked by the GM to defend against an opponent's attack : opponentTokenUuid and attackId.
   * @returns {Promise} - A promise that resolves with the result of the roll.
   */
  async rollSave(saveId, options = {}) {
    if (CTHACK.debug) console.log(`${LOG_HEAD}Roll save ${saveId}`)
    // The Out of Action disadvantage is added by CharacterData#roll, whatever the origin of the roll (sheet, macro, module)
    const rollAdvantage = options.rollAdvantage || "="

    // Weapon roll
    if (options.isWeaponRoll) {
      return await this.system.roll(ROLL_TYPE.WEAPON, saveId, { rollAdvantage, itemName: options.itemName })
    }
    // Save roll
    else {
      return await this.system.roll(ROLL_TYPE.SAVE, saveId, { rollAdvantage, defense: options.defense })
    }
  }

  /**
   * @name rollResource
   * @description Roll a Saving Throw
   *              Prompt the user for input regarding Advantage/Disadvantage
   * @public
   *
   * @param {String} resourceId   The resource ID (e.g. "smokes")
   * @param {Object} options      Options which configure how resource tests are rolled
   *
   * @returns {Promise<Roll>}      A Promise which resolves to the created Roll instance
   */
  async rollResource(resourceId, options = {}) {
    if (CTHACK.debug) console.log(`${LOG_HEAD}Roll resource ${resourceId}`)
    const label = game.i18n.localize(CTHACK.attributes[resourceId])
    const resourceValue = this.system.attributes[resourceId].value

    // Resource at 0
    if (resourceValue === "0") {
      return ui.notifications.warn(game.i18n.format("MACROS.ResourceAtZero", { resourceName: label }))
    }

    let title

    if (resourceId != "miscellaneous") {
      title = game.i18n.format("CTHACK.ResourceRollPromptTitle", { resource: label })
    } else {
      if (game.settings.get("cthack", "MiscellaneousResource")) {
        title = game.i18n.format("CTHACK.ResourceRollPromptTitle", {
          resource: game.settings.get("cthack", "MiscellaneousResource"),
        })
      } else {
        const resourceName = game.i18n.localize("CTHACK.Misc")
        title = game.i18n.format("CTHACK.ResourceRollPromptTitle", { resource: resourceName })
      }
    }

    return await this.system.roll(ROLL_TYPE.RESOURCE, resourceId, { rollAdvantage: options.rollAdvantage })
  }

  /**
   * Roll a Material dice
   * @param {Item} item         The item used for the roll
   * @param {Object} options      Options which configure how resource tests are rolled
   * @return {Promise<Roll>}      A Promise which resolves to the created Roll instance
   */
  async rollMaterial(item, options = {}) {
    const dice = item.system.dice

    if (CTHACK.debug) console.log(`${LOG_HEAD}Roll dice ${dice} for material ${item.name}`)

    // Material without resource
    if (item.system.dice === "") {
      return ui.notifications.warn(game.i18n.format("MACROS.ObjectWithoutResource", { itemName: item.name }))
    }
    // Material with resource at 0
    if (item.system.dice === "0") {
      return ui.notifications.warn(game.i18n.format("MACROS.ObjectEmptyResource", { itemName: item.name }))
    }

    return await this.system.roll(ROLL_TYPE.MATERIAL, item.id)
  }

  /**
   * Roll the attack of a weapon : a Strength save for a weapon without range, a Dexterity save otherwise.
   * Used by the character sheet and the weapon macro.
   * @param {Item} item The weapon.
   * @param {Object} [options={}]
   * @param {string} [options.rollAdvantage="="] The advantage of the roll : =, +, ++, -, --.
   * @returns {Promise<Roll|null>}
   */
  async rollWeapon(item, options = {}) {
    // Weapon with resource at 0
    if (item.system.dice === "0") {
      return ui.notifications.warn(game.i18n.format("MACROS.ObjectEmptyResource", { itemName: item.name }))
    }
    const saveId = item.system.range === "" ? "str" : "dex"
    return await this.rollSave(saveId, { rollAdvantage: options.rollAdvantage || "=", isWeaponRoll: true, itemName: item.name })
  }

  /**
   * Roll a Sanity dice
   * @param {Item} item         The item used for the roll
   * @param {Object} options      Options which configure how resource tests are rolled
   * @return {Promise<Roll>}      A Promise which resolves to the created Roll instance
   */
  async rollSanity(item, options = {}) {
    const dice = item.system.dice

    if (CTHACK.debug) console.log(`${LOG_HEAD}Roll dice ${dice} for sanity ${item.name}`)

    // Sanity without resource
    if (item.system.dice === "") {
      return ui.notifications.warn(game.i18n.format("MACROS.ObjectWithoutResource", { itemName: item.name }))
    }
    // Sanity with resource at 0
    if (item.system.dice === "0") {
      return ui.notifications.warn(game.i18n.format("MACROS.ObjectEmptyResource", { itemName: item.name }))
    }

    if (this.type === "character") return await this.system.roll(ROLL_TYPE.SANITY, item.id)
    if (this.type === "opponent") return await this.system.rollSanity(item.id)
  }

  /**
   * @name useAbility
   * @description 		Handles ability use
   * 						Decreases the usage left by 1
   * 						Display the time of the use
   * @public
   *
   * @param {*} ability   The ability item used
   *
   */

  useAbility(ability) {
    if (CTHACK.debug) console.log(`${LOG_HEAD}Use ability ${ability.name}`)
    let remaining = ability.system.uses.value
    if (remaining === 0) {
      return
    }
    if (remaining > 0) {
      remaining--
    }
    const now = new Date()
    const lastTime = formatDate(now)
    ability.update({ "system.uses.value": remaining, "system.uses.last": lastTime })
  }

  /**
   * @name resetAbility
   * @description 		Handles ability reset
   * 						Reset usage to max
   * 						Reset the last time of the use
   * @public
   *
   * @param {*} ability   The ability item used
   *
   */

  resetAbility(ability) {
    if (CTHACK.debug) console.log(`${LOG_HEAD}Reset ability ${ability.name}`)
    ability.update({ "system.uses.value": ability.system.uses.max, "system.uses.last": "" })
  }

  /**
   * Decrease a material dice
   * @param {String} itemId   The id of the item
   * @param {String} dice   "d4""
   */
  async _decreaseMaterialResource(itemId, dice) {
    const newDiceValue = CthackUtils.findLowerDice(dice)
    this.updateEmbeddedDocuments("Item", [{ _id: itemId, "system.dice": newDiceValue }])
  }

  /**
   * Decrease a Resource dice
   * @param {String} resourceId   The resource ID (e.g. "smo")
   */
  async decreaseResource(resourceId) {
    if (CTHACK.debug) console.log(`${LOG_HEAD}Decrease resource ${resourceId}`)
    const actorResource = this.system.attributes[resourceId]

    // old value is 0 or dx
    let oldValue = actorResource.value
    if (oldValue !== "0") {
      let newValue = CthackUtils.findLowerDice(oldValue)
      actorResource.value = newValue

      switch (resourceId) {
        case "flashlights":
          await this.update({ "system.attributes.flashlights": actorResource })
          break
        case "smokes":
          await this.update({ "system.attributes.smokes": actorResource })
          break
        case "sanity":
          await this.update({ "system.attributes.sanity": actorResource })
          break
        case "miscellaneous":
          await this.update({ "system.attributes.miscellaneous": actorResource })
          break
        case "wealthDice":
          await this.update({ "system.attributes.wealthDice": actorResource })
          break
        case "hitDice":
          await this.update({ "system.attributes.hitDice": actorResource })
          break
      }
    }
  }

  /**
   * Roll an armed or unarmed damage
   * @param {String} damageId     The damage ID (e.g. "armed" "unarmed")
   * @param {Object} options      Options which configure how damage tests are rolled
   * @return {Promise<Roll>}      A Promise which resolves to the created Roll instance
   */
  async rollDamage(damageId, options = {}) {
    if (CTHACK.debug) console.log(`${LOG_HEAD}Roll ${damageId} roll`)
    const damageDice = this.system.attributes[damageId].value

    // Damage at 0 : nothing to roll. Damage of 1 is a fixed damage, rolled as the others.
    if (["", "0"].includes(damageDice)) {
      return ui.notifications.warn(game.i18n.format("MACROS.DamageAtZero", { damageName: game.i18n.localize(`CTHACK.Character.damage.${damageId}`) }))
    }

    return await this.system.roll(ROLL_TYPE.DAMAGE, damageId)
  }

  findSavesAdvantagesHTML(saveId) {
    let advantages = "<ul>"
    let advantagesArray = this.findSavesAdvantages(saveId)

    for (let index = 0; index < advantagesArray.length; index++) {
      advantages += `<li> ${advantagesArray[index].text} </li>`
    }
    if (advantages === "<ul>") {
      advantages = ""
    } else advantages += "</ul>"
    return advantages
  }

  /**
   * Advantages given by the occupation and by the skills.
   * Offered for saves and for Flashlights, Smokes, Wealth and Miscellaneous resource rolls.
   * @returns {Array<{text: string, origin: string}>}
   */
  findOccupationAdvantages() {
    const advantages = []

    // Occupation avantage
    const { occupation, skills } = this.system
    if (occupation) {
      advantages.push({ text: occupation, origin: game.i18n.localize("CTHACK.Occupation") })
    }

    // Skills avantage
    if (skills) {
      advantages.push({ text: skills, origin: game.i18n.localize("CTHACK.Skills") })
    }
    return advantages
  }

  findSavesAdvantages(saveId) {
    const advantages = this.findOccupationAdvantages()

    // Mapping of ability keys to their respective advantages
    const abilityAdvantages = {
      SWILEA: {
        condition: ["str", "dex", "con"],
        text: "CTHACK.AdvantageSWILEA",
        origin: "CTHACK.StandardAbilities.SWILEA.label",
      },
      STA: { condition: [], text: "CTHACK.AdvantageSTA", origin: "CTHACK.StandardAbilities.STA.label" },
      ANIHAN: { condition: [], text: "CTHACK.AdvantageANIHAN", origin: "CTHACK.StandardAbilities.ANIHAN.label" },
      IND: {
        condition: ["wis", "int", "cha"],
        text: "CTHACK.AdvantageIND",
        origin: "CTHACK.StandardAbilities.IND.label",
      },
      MEC: { condition: [], text: "CTHACK.AdvantageMEC", origin: "CTHACK.StandardAbilities.MEC.label" },
      IROMIN: { condition: [], text: "CTHACK.AdvantageIROMIN", origin: "CTHACK.StandardAbilities.IROMIN.label" },
      RIP: { condition: ["str"], text: "CTHACK.AdvantageRIP", origin: "CTHACK.StandardAbilities.RIP.label" },
      LEG: { condition: [], text: "CTHACK.AdvantageLEG", origin: "CTHACK.StandardAbilities.LEG.label" },
      SELPRE: { condition: [], text: "CTHACK.AdvantageSELPRE", origin: "CTHACK.StandardAbilities.SELPRE.label" },
      HAR: { condition: [], text: "CTHACK.AdvantageHAR", origin: "CTHACK.StandardAbilities.HAR.label" },
    }

    // Check if the actor has the advantage from the standard abilities (once per key, even for multiple abilities)
    const abilityKeys = new Set(this.itemTypes.ability.map((ability) => ability.system.key))
    abilityKeys.forEach((key) => {
      const advantage = abilityAdvantages[key]
      if (advantage && (advantage.condition.length === 0 || advantage.condition.includes(saveId))) {
        advantages.push({ text: game.i18n.localize(advantage.text), origin: game.i18n.localize(advantage.origin) })
      }
    })

    // Check if the actor has the advantage from the custom abilities
    const customAdvantages = this._findSavesAdvantagesFromCustomAbilities()
    if (customAdvantages.length > 0) {
      advantages.push(...customAdvantages)
    }

    advantages.push(...this.findItemAdvantages())

    return advantages
  }

  /**
   * Advantages given by the objects and weapons of the character, offered for saves and resource rolls.
   * With the Size setting, only the equipped ones.
   * @returns {Array<{text: string, origin: string}>}
   */
  findItemAdvantages() {
    const useSize = game.settings.get("cthack", "useSize")
    return [...this.itemTypes.item, ...this.itemTypes.weapon]
      .filter((item) => item.system.hasAdvantage && (!useSize || item.system.size.status === SYSTEM.SIZE.equipped.id))
      .map((item) => ({ text: item.system.advantageText, origin: item.name }))
  }

  /**
   * @name _findSavesAdvantagesFromCustomAbilities
   * @private
   *
   * @description Find advantages given by abilities with an advantage text, custom or not
   *
   * @returns
   */
  _findSavesAdvantagesFromCustomAbilities() {
    return this.items
      .filter((item) => item.type === "ability" && item.system.advantageGiven && item.system.advantageText !== "")
      .map((item) => ({ text: item.system.advantageText, origin: item.name }))
  }

  /**
   * Add a copy of an item to the character, with the rules of its type: an ability is owned once unless it is multiple, and a condition
   * is dated and creates its active effect.
   * @param {object} itemData Data of a weapon, an object, an ability, a magic or a condition
   * @returns {Promise<CtHackItem[]|undefined>} The created items, undefined if the item is refused
   */
  async addItem(itemData) {
    if (!this.isOwner) return
    const { type, name, system } = itemData
    const isOwned = !!this._findSameItem(itemData)
    switch (type) {
      case "ability":
        if (isOwned && !system.multiple) {
          ui.notifications.warn(game.i18n.format("CTHACK.Notifications.AbilityHasAlready", { abilityName: name }))
          return
        }
        break
      case "definition":
        if (isOwned) {
          ui.notifications.warn(game.i18n.format("CTHACK.Notifications.ConditionHasAlready", { name }))
          return
        }
        return this.createDefinitionItem({ ...itemData, system: { ...system, creationDate: formatDate(new Date()) } })
      case "item":
      case "weapon":
      case "magic":
        break
      default:
        ui.notifications.warn(game.i18n.format("CTHACK.Notifications.ItemUnsupported", { name }))
        return
    }
    return this.createEmbeddedDocuments("Item", [itemData], { renderSheet: false })
  }

  /**
   * An item of the actor which is the same as the given one : same type and same key, or same name when they have no key.
   * @param {object} itemData
   * @returns {CtHackItem|undefined}
   */
  _findSameItem({ type, name, system }) {
    const key = system?.key ?? ""
    return this.itemTypes[type]?.find((item) => (item.system.key ?? "") === key && (key !== "" || item.name === name))
  }

  /**
   * Create a definition item with the active effect if necessary
   * @param {object} itemData
   * @returns {Promise<CtHackItem[]>} The created item, or the one already owned
   */
  async createDefinitionItem(itemData) {
    // Si l'item a déjà été créé, ne rien faire
    const existingItem = this._findSameItem({ ...itemData, type: "definition" })
    if (existingItem) return [existingItem]

    // Create the owned item, then its effect which keeps the id of the item
    const items = await this.createEmbeddedDocuments("Item", [itemData])
    if (items[0] && this._hasConditionEffect(items[0].system.key)) await this._createActiveEffect(items[0])
    return items
  }

  /**
   * Create the Active Effect shown on the token for an Out of Action, Temporary Insanity or Shock condition.
   * Out of Action "Cracked bones" also lowers the physical saves; the disadvantage of the other Out of Action
   * conditions is computed from the condition items (CharacterData#hasOutOfActionDisadvantage).
   * @param {CtHackItem} item The condition (definition item) of the actor
   */
  async _createActiveEffect(item) {
    if (CTHACK.debug) console.log(`CTHACK | Create active effect of ${item.name}`)

    const key = item.system.key
    let img
    let seconds = 3600
    if (key.startsWith("OOA")) {
      img = "systems/cthack/ui/icons/first-aid-kit.png"
      seconds = { "OOA-MIC": 1200, "OOA-STA": 600, "OOA-WIN": 60 }[key] ?? 3600
    } else if (key.startsWith("TI")) img = "systems/cthack/ui/icons/screaming.png"
    else if (key.startsWith("SK")) img = "systems/cthack/ui/icons/dead-head.png"
    else return

    const effectData = {
      name: item.name,
      img,
      type: "base",
      duration: { value: seconds, units: "seconds" },
      tint: "#BB0022",
      flags: { [SYSTEM.id]: { conditionId: item.id } },
    }
    if (key === "OOA-CRB") {
      effectData.system = {
        changes: ["str", "dex", "con"].map((save) => ({ key: `system.saves.${save}.value`, type: "add", value: "-4", phase: "initial", priority: 20 })),
      }
    }

    // Create the Active Effect
    return this.createEmbeddedDocuments("ActiveEffect", [effectData], { renderSheet: false })
  }

  /**
   * The active effect of a condition. The effects created before 7.0.0 do not keep the id of their condition : they are found by their name.
   * @param {CtHackItem} item The condition
   * @param {string} [name] The name of the condition, when it has just changed
   * @returns {ActiveEffect|undefined}
   */
  getConditionEffect(item, name = item.name) {
    if (!this._hasConditionEffect(item.system.key)) return
    const getId = (effect) => effect.getFlag(SYSTEM.id, "conditionId")
    return this.effects.find((effect) => getId(effect) === item.id) ?? this.effects.find((effect) => !getId(effect) && effect.name === name)
  }

  /**
   * Delete the active effect of a condition. Called when the condition is deleted, whatever the way.
   * @param {CtHackItem} item The condition
   * @returns {Promise<void>}
   */
  async deleteEffectFromItem(item) {
    await this.getConditionEffect(item)?.delete()
  }

  /**
   * Has a condition an active effect : the Out of Action, Temporary Insanity and Shock ones
   * @param {string} key The key of the condition
   * @returns {boolean}
   */
  _hasConditionEffect(key) {
    return ["OOA", "TI", "SK"].some((prefix) => key.startsWith(prefix))
  }

  /**
   * The attributes of the actor which are used in the world, depending on the settings : the same ones as the dice of the character sheet.
   * The Fortune tokens are not returned. Used by the module Token Action HUD.
   * @returns {Array<[string, Object]>} The keys and the values of the available attributes.
   */
  getAvailableAttributes() {
    const unavailable = new Set(["adrenaline1", "adrenaline2"])
    if (game.settings.get("cthack", "HealthDisplay") === "hp") unavailable.add("hitDice")
    // Une Richesse fixe ne se lance pas
    if (game.settings.get("cthack", "Wealth") !== "resource") unavailable.add("wealthDice")
    if (game.settings.get("cthack", "MiscellaneousResource") === "") unavailable.add("miscellaneous")
    return Object.entries(this.system.attributes).filter(([id]) => !unavailable.has(id))
  }

  get isUnlocked() {
    if (this.getFlag(game.system.id, "SheetUnlocked")) return true
    return false
  }

  get hasImage() {
    return this.img && this.img !== "icons/svg/mystery-man.svg"
  }
}
