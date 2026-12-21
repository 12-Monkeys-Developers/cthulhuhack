import { SYSTEM, ROLL_TYPE } from "../config/system.mjs"
import CtHackRoll from "../documents/roll.mjs"
import { CthackUtils } from "../utils.mjs"
import { COMBAT_STATUS } from "./card-message.mjs"
import { CombatCard } from "../chat/combat-card.mjs"
import CtHackCombat from "../documents/combat.mjs"

export default class CtHackCharacter extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields
    const schema = {}

    schema.locked = new fields.BooleanField({ required: true, nullable: false, initial: false })

    // Saves
    const saveField = (label) => {
      const schema = {
        value: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 10, min: 0 }),
        advantage: new fields.BooleanField({ required: true, nullable: false, initial: false }),
      }
      return new fields.SchemaField(schema, { label })
    }
    schema.saves = new fields.SchemaField(
      Object.values(SYSTEM.SAVES).reduce((obj, save) => {
        obj[save.id] = saveField(save.label)
        return obj
      }, {}),
    )

    // Resources : attribute
    const resourceField = (label) => {
      const schema = {
        value: new fields.StringField({ required: false, blank: true, initial: "d6" }),
        max: new fields.StringField({ required: false, blank: true, initial: "d6" }),
      }
      return new fields.SchemaField(schema, { label })
    }
    const damageField = (label) => {
      const schema = {
        value: new fields.StringField({ required: false, blank: true, initial: "d6" }),
      }
      return new fields.SchemaField(schema, { label })
    }
    const adrenalineField = (label) => {
      const schema = {
        value: new fields.StringField({ required: false, blank: true, initial: "pj" }),
      }
      return new fields.SchemaField(schema, { label })
    }

    const resourcesObject = Object.values(SYSTEM.RESOURCES).reduce((obj, item) => {
      obj[item.id] = resourceField(item.label)
      return obj
    }, {})

    const savesObject = Object.values(SYSTEM.DAMAGES).reduce((obj, item) => {
      obj[item.id] = damageField(item.label)
      return obj
    }, {})

    const adrenalineObject = Object.values(SYSTEM.ADRENALINE).reduce((obj, item) => {
      obj[item.id] = adrenalineField(item.label)
      return obj
    }, {})

    const attributes = { ...resourcesObject, ...savesObject, ...adrenalineObject }

    schema.attributes = new fields.SchemaField(attributes)

    schema.shortDescription = new fields.HTMLField({ required: false, blank: true, textSearch: true })
    schema.biography = new fields.HTMLField({ required: false, blank: true, textSearch: true })
    schema.notes = new fields.HTMLField({ required: false, blank: true, textSearch: true })
    schema.equipment = new fields.HTMLField({ required: false, blank: true, textSearch: true })
    schema.archetype = new fields.StringField({ required: false, blank: true })
    schema.occupation = new fields.StringField({ required: false, blank: true })
    schema.skills = new fields.StringField({ required: false, blank: true })
    // Obsolète : n'est plus lu ni écrit, les capacités se lisent dans les objets possédés (itemTypes.ability)
    schema.abilities = new fields.ArrayField(
      new fields.SchemaField({
        id: new fields.StringField({ required: false, blank: true }),
        key: new fields.StringField({ required: true, blank: false, nullable: false }),
      }),
    )

    schema.hp = new fields.SchemaField({
      value: new fields.NumberField({ required: true, nullable: false, initial: 10, min: 0 }),
      min: new fields.NumberField({ required: true, nullable: false, initial: 0, min: 0 }),
      max: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 10 }),
    })

    // Bonus temporaire de Points d'Armure (Comme un roc, Loup solitaire, sorts), ajouté à la meilleure protection portée
    schema.armorBonus = new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0, min: 0 })

    // Encombrement : géré via une option, utilisé pour le module Section 13
    schema.encumbrance = new fields.SchemaField({
      value: new fields.NumberField({ required: true, nullable: false, initial: 0, min: 0 }),
      max: new fields.NumberField({ required: true, nullable: false, initial: 0, min: 0 }),
    })

    return schema
  }

  /** @inheritDoc */
  prepareBaseData() {
    // Encombrement si l'option est activée
    if (game.settings.get("cthack", "useSize")) {
      const items = this.parent.items.filter((i) => i.type === "item" || i.type === "weapon")
      const totalEncumbrance = items.reduce((total, item) => {
        // si le status est équipé ou non équippé, on prend la bonne valeur
        const size = item.system.size.status === "equipped" ? item.system.size.equipped : item.system.size.status === "unequipped" ? item.system.size.unequipped : 0
        return total + size
      }, 0)
      this.encumbrance.value = totalEncumbrance
    }
  }

  //#region Getters
  /** @type {boolean} Does the encumbrance exceed the maximum, when there is one */
  get isOverloaded() {
    return this.encumbrance.max > 0 && this.encumbrance.value > this.encumbrance.max
  }

  get hasShortDescription() {
    return !!this.shortDescription
  }

  get hasOccupation() {
    return !!this.occupation
  }

  get hasArchetype() {
    return !!this.archetype
  }

  get hasSkills() {
    return !!this.skills
  }

  /**
   * Protections worn by the character : the equipped objects of type Protection, with or without the Size setting.
   * @type {Item[]}
   */
  get wornProtections() {
    return this.parent.itemTypes.item.filter((item) => item.system.isProtection && item.system.isWorn)
  }

  /**
   * The best protection worn : several armors do not add up, the strongest one is kept.
   * @type {Item|null}
   */
  get bestProtection() {
    return this.wornProtections.reduce((best, item) => (!best || item.system.armor > best.system.armor ? item : best), null)
  }

  /**
   * Armor points of the character : the best protection worn plus the temporary bonus. Deducted from the damage taken.
   * @type {number}
   */
  get armor() {
    return (this.bestProtection?.system.armor ?? 0) + this.armorBonus
  }

  /**
   * Detail of the armor points, for the tooltip of the sheet.
   * @type {string}
   */
  get armorDetail() {
    const parts = []
    const best = this.bestProtection
    if (best) parts.push(`${best.name} : ${best.system.armor}`)
    if (this.armorBonus > 0) parts.push(`${game.i18n.localize("CTHACK.ArmorBonus")} : +${this.armorBonus}`)
    return parts.join("<br>")
  }

  /**
   * A heavy armor is worn while the Strength is strictly lower than 15 : disadvantage to the Dexterity saves.
   * @type {boolean}
   */
  get hasHeavyArmorDisadvantage() {
    return this.saves.str.value < 15 && this.wornProtections.some((item) => item.system.isHeavyArmor)
  }

  get infos() {
    const abilities = this.parent.itemTypes.ability
    const abilitiesTitle = game.i18n.localize("CTHACK.Abilities")
    const abilitiesName = abilities.map((ability) => ability.name)

    const magics = this.parent.itemTypes.magic
    const magicsTitle = game.i18n.localize("CTHACK.Ui.Magic")
    const magicsName = magics.map((magic) => magic.name)

    if (abilities.length === 0 && magics.length === 0) return ""
    if (abilities.length === 0) return `${magicsTitle} : ${magicsName.join(", ")}`
    if (magics.length === 0) return `${abilitiesTitle} : ${abilitiesName.join(", ")}`

    return `${abilitiesTitle} : ${abilitiesName.join(", ")} <br/> ${magicsTitle} : ${magicsName.join(", ")}`
  }

  //#endregion

  /**
   * Out of Action conditions which give a disadvantage to saves, weapon, resource and sanity rolls (Mild concussion, Staggered, Winded).
   * Computed from the condition items, so that removing one condition keeps the disadvantage of another.
   * @type {boolean}
   */
  get hasOutOfActionDisadvantage() {
    return this.disadvantageConditions.length > 0
  }

  /**
   * The conditions which give a disadvantage : Mild concussion, Staggered, Winded.
   * @type {CtHackItem[]}
   */
  get disadvantageConditions() {
    return this.parent.itemTypes.definition.filter(({ system }) => system.hasGeneralDisadvantage)
  }

  /**
   * The conditions which give a disadvantage to a roll : the Out of Action ones to every roll, and the ones with a disadvantage to this save.
   * @param {string} rollType The type of the roll.
   * @param {string} rollTarget The save of a save or of a weapon roll.
   * @returns {CtHackItem[]}
   */
  getDisadvantageConditions(rollType, rollTarget) {
    const isCheck = [ROLL_TYPE.SAVE, ROLL_TYPE.WEAPON].includes(rollType)
    if (!isCheck && ![ROLL_TYPE.RESOURCE, ROLL_TYPE.SANITY].includes(rollType)) return []
    const isSaveCondition = ({ system }) => isCheck && system.disadvantageSaves.has(rollTarget)
    return [...new Set([...this.disadvantageConditions, ...this.parent.itemTypes.definition.filter(isSaveCondition)])]
  }

  /**
   * Perform a roll based on the specified roll type and target.
   *
   * @param {string} rollType - The type of roll to perform (e.g., SAVE, WEAPON, RESOURCE, DAMAGE, MATERIAL, SANITY).
   * @param {string} rollTarget - The target of the roll, which can be a save, attribute, or item. If the roll is a damage roll, this is the id of the item.
   * @param {Object} [options={}] - Additional options for the roll.
   * @param {string} [options.rollAdvantage="="] - The advantage or disadvantage for the roll. If there is an avantage (+), a disadvantage (-), a double advantage (++), a double disadvantage (--) or a normal roll (=).
   * @param {boolean} [options.askedByGM=false] - Is the roll, with its advantage, asked by the GM.
   * @param {Object} [options.defense] - A save asked by the GM to defend against an opponent's attack.
   * @param {string} options.defense.opponentTokenUuid - The uuid of the opponent's token.
   * @param {string} options.defense.attackId - The id of the attack.
   * @returns {Promise<void>} - A promise that resolves when the roll is complete.
   */
  async roll(rollType, rollTarget, options = {}) {
    // "normal" : no advantage, as sent by roll requests created before 6.2.0
    let rollAdvantage = !options.rollAdvantage || options.rollAdvantage === "normal" ? "=" : options.rollAdvantage
    // Les causes du Désavantage, expliquées dans la fenêtre de jet et sur la carte
    const disadvantages = []
    const addReason = (label, reason) => disadvantages.push(game.i18n.format("CTHACK.Roll.disadvantageReason", { label: game.i18n.localize(label), reason }))
    if (options.askedByGM && ["-", "--"].includes(rollAdvantage)) {
      addReason(rollAdvantage === "--" ? "CTHACK.DoubleDisadvantage" : "CTHACK.Disadvantage", game.i18n.localize("CTHACK.Roll.reasonGM"))
    }
    const conditions = this.getDisadvantageConditions(rollType, rollTarget)
    if (conditions.length) {
      rollAdvantage = CtHackRoll.addDisadvantage(rollAdvantage)
      addReason("CTHACK.Disadvantage", conditions.map((item) => item.name).join(", "))
    }
    // Armure lourde sans 15 en Force : Désavantage aux Sauvegardes de Dextérité, attaques à distance comprises
    if ([ROLL_TYPE.SAVE, ROLL_TYPE.WEAPON].includes(rollType) && rollTarget === "dex" && this.hasHeavyArmorDisadvantage) {
      rollAdvantage = CtHackRoll.addDisadvantage(rollAdvantage)
      addReason("CTHACK.Disadvantage", game.i18n.localize("CTHACK.Roll.reasonHeavyArmor"))
    }
    // Soigneux et Profiteur amélioré : un Avantage chacun aux tests de Matériel
    const advantages = []
    if (rollType === ROLL_TYPE.MATERIAL) {
      const item = this.parent.items.get(rollTarget)
      const { CAREFUL, IMPROVED_SCROUNGER } = SYSTEM.ABILITY_AUTOMATED
      const abilities = [item.system.dice === "d4" && this.parent.getAbility(CAREFUL), item.type === "weapon" && this.parent.getAbility(IMPROVED_SCROUNGER)]
      for (const ability of abilities.filter(Boolean)) {
        rollAdvantage = CtHackRoll.addAdvantage(rollAdvantage)
        advantages.push(game.i18n.format("CTHACK.Roll.disadvantageReason", { label: game.i18n.localize("CTHACK.Advantage"), reason: ability.name }))
      }
    }
    let rollValue, opponentTarget
    let rollOptions = { advantages, disadvantages }
    // Rappels des états, par exemple l'Hystérie qui n'agit que sur le sens affecté
    if ([ROLL_TYPE.SAVE, ROLL_TYPE.WEAPON].includes(rollType)) {
      rollOptions.reminders = this.parent.itemTypes.definition.filter(({ system }) => system.saveReminder).map(({ name, system }) => `${name} : ${system.saveReminder}`)
    }
    switch (rollType) {
      case ROLL_TYPE.SAVE:
        rollValue = this.saves[rollTarget].value
        opponentTarget = game.user.targets.first()
        if (options.defense) {
          const defense = CtHackCharacter._getDefense(options.defense)
          if (!defense) return null
          opponentTarget = defense.token
          rollOptions.defenseAttack = defense.attack
          rollOptions.defenseAskMessageId = options.defense.askMessageId
        }
        break
      case ROLL_TYPE.WEAPON:
        rollValue = this.saves[rollTarget].value
        opponentTarget = game.user.targets.first()
        rollOptions.itemName = options.itemName
        rollOptions.weapon = options.weapon
        break
      case ROLL_TYPE.RESOURCE:
        rollValue = this.attributes[rollTarget].value
        break
      case ROLL_TYPE.DAMAGE:
        rollValue = this.attributes[rollTarget].value
        opponentTarget = game.user.targets.first()
        break
      case ROLL_TYPE.MATERIAL:
        rollValue = this.parent.items.get(rollTarget).system.dice
        break
      case ROLL_TYPE.SANITY:
        rollValue = this.parent.items.get(rollTarget).system.dice
        break
      default:
        // Handle other cases or do nothing
        break
    }
    return await this._roll(rollType, rollTarget, rollValue, opponentTarget, rollAdvantage, rollOptions)
  }

  /**
   * Rolls a dice for a character.
   * @param {("save"|"resource|damage")} rollType The type of the roll.
   * @param {number} rollTarget The target value for the roll. Which caracteristic or resource. If the roll is a damage roll, this is the id of the item.
   * @param {number} rollValue The value of the roll. If the roll is a damage roll, this is the dice to roll.
   * @param {Token} opponentTarget The target of the roll : used for save rolls to get the oppponent's malus.
   * @param {"="|"+"|"++"|"-"|"--"} rollAdvantage If there is an avantage (+), a disadvantage (-), a double advantage (++), a double disadvantage (--) or a normal roll (=).
   * @returns {Promise<null>} - A promise that resolves to null if the roll is cancelled.
   */
  async _roll(rollType, rollTarget, rollValue, opponentTarget = undefined, rollAdvantage = "=", rollOptions = {}) {
    const hasTarget = opponentTarget !== undefined
    let roll = await CtHackRoll.prompt({
      rollType,
      rollTarget,
      rollValue,
      actorId: this.parent.id,
      actorUuid: this.parent.uuid,
      actorName: this.parent.name,
      actorImage: this.parent.img,
      hasTarget,
      target: opponentTarget,
      rollAdvantage,
      itemName: rollOptions.itemName ? rollOptions.itemName : undefined,
      weapon: rollOptions.weapon,
      isDefense: !!rollOptions.defenseAttack,
      defenseAttack: rollOptions.defenseAttack,
      advantages: rollOptions.advantages,
      disadvantages: rollOptions.disadvantages,
      reminders: rollOptions.reminders,
    })
    if (!roll) return null

    const failed = roll.resultType === "failure"
    const system = {}

    // Perte de ressource pour un jet de ressource, de matériel ou de sanité : le dé perdu est affiché dans la carte
    let lostResource
    let lostSanity
    let lostArmor
    if (failed && [ROLL_TYPE.RESOURCE, ROLL_TYPE.MATERIAL, ROLL_TYPE.SANITY].includes(rollType)) {
      const from = rollType === ROLL_TYPE.RESOURCE ? this.attributes[rollTarget].value : this.parent.items.get(rollTarget).system.dice
      lostResource = { from, to: CthackUtils.findLowerDice(from) }
      system.resource = lostResource

      // Usure d'une protection : son dé de Matériel baisse d'un cran et elle perd 1 Point d'Armure
      const item = rollType === ROLL_TYPE.MATERIAL ? this.parent.items.get(rollTarget) : null
      if (item?.system.isProtection && item.system.armor > 0) {
        lostArmor = { from: item.system.armor, to: item.system.armor - 1 }
        system.armorLost = lostArmor
      }

      // Épuisement d'un sort (sortilège ou rituel) : le personnage perd un niveau de Santé mentale s'il le peut
      if (rollType === ROLL_TYPE.SANITY && lostResource.to === "0") {
        const sanityFrom = this.attributes.sanity.value
        if (sanityFrom && sanityFrom !== "0") {
          const sanityTo = CthackUtils.findLowerDice(sanityFrom)
          if (sanityTo !== undefined) {
            lostSanity = { from: sanityFrom, to: sanityTo }
            system.sanityLost = lostSanity
          }
        }
      }
    }

    // Arme qui s'enraye : un 20 au d20 (échec critique) baisse son dé de Matériel d'un cran, que l'attaque ait une cible ou non
    const weapon = rollOptions.weapon
    let jammedDice
    if (weapon?.system.jams && roll.total === 20 && weapon.system.isUsedBy(roll.options.attack)) {
      const from = weapon.system.isDice ? weapon.system.dice : ""
      jammedDice = from ? CthackUtils.findLowerDice(from) : undefined
      system.jammed = { from, to: jammedDice ?? "" }
    }

    // Attaque déclarée contre un Opposant, ou avec une arme sans cible : carte de combat, les dégâts (armés ou sans arme) sont lancés ensuite sur la même carte
    const attackDamage = roll.options.attack
    if (attackDamage) {
      system.attackDamage = attackDamage
      system.attackDetail = roll.options.attackDetail
      system.combat = this._getCombatStatus(roll.resultType, opponentTarget?.actor, roll.options.attackDetail.dice)
    }

    // Défense contre une attaque d'Opposant : l'échec inflige les dégâts de cette attaque
    let defenseRoll
    if (rollOptions.defenseAttack) {
      const defense = await CombatCard.resolveDefense(roll.resultType, rollOptions.defenseAttack, CthackUtils.getActorInfo(this.parent), !!roll.options.critical)
      Object.assign(system, defense.system)
      defenseRoll = defense.roll
    }

    const message = await roll.toMessage({ system }, { messageMode: roll.options.rollMode })
    // Dégâts fixes de la défense : le jet constant est ajouté à la carte, comme pour une riposte
    if (defenseRoll) await message.update({ rolls: [...message.rolls, defenseRoll].map((r) => r.toJSON()) })
    // La demande de défense affiche le résultat à la place de son bouton
    if (rollOptions.defenseAskMessageId) await CombatCard.markDefended(rollOptions.defenseAskMessageId, roll.resultType)

    // Une sauvegarde ou un jet d'arme contre un Opposant utilise une de ses attaques du round, sauf une défense : l'attaque a été décomptée à la demande du MJ
    if ([ROLL_TYPE.SAVE, ROLL_TYPE.WEAPON].includes(rollType) && opponentTarget?.actor?.type === "opponent" && !rollOptions.defenseAttack) {
      const usedAction = await CtHackCombat.useOpponentAction(opponentTarget.actor)
      if (usedAction && message?.system.canDeclineRiposte) await CombatCard.updateCard(message, { usedAction })
    }

    // Dégâts simultanés : le dé de dégâts de l'attaque subie est lancé tout de suite par le joueur
    if (system.combat === COMBAT_STATUS.AWAITING_OPPONENT_DICE && game.settings.get("cthack", "simultaneousDamage")) {
      await CombatCard.rollOpponentDice(message)
    }

    // Dégâts simultanés : les dégâts du personnage sont lancés tout de suite, sans attendre le bouton de la carte
    if (system.combat === COMBAT_STATUS.AWAITING_PLAYER && game.settings.get("cthack", "simultaneousDamage")) {
      await CombatCard.rollPlayerDamage(message)
    }

    if (lostResource) {
      if (rollType === ROLL_TYPE.RESOURCE) await this.parent.update({ [`system.attributes.${rollTarget}.value`]: lostResource.to })
      else await this.parent.items.get(rollTarget).update({ "system.dice": lostResource.to, ...(lostArmor ? { "system.armor": lostArmor.to } : {}) })
    }
    if (jammedDice) await weapon.update({ "system.dice": jammedDice })
    if (lostSanity) {
      await this.parent.update({ "system.attributes.sanity.value": lostSanity.to })
    }
    return roll
  }

  /**
   * The opponent's token and attack of a defense save. The token is found by its uuid : it does not need to be targeted, nor on the viewed scene.
   * @param {Object} defense
   * @param {string} defense.opponentTokenUuid The uuid of the opponent's token.
   * @param {string} defense.attackId The id of the attack.
   * @returns {{token: {actor: Actor, document: TokenDocument}, attack: Item}|null} The target of the roll and the attack, or null if not found.
   */
  static _getDefense({ opponentTokenUuid, attackId }) {
    const tokenDocument = fromUuidSync(opponentTokenUuid)
    const attack = tokenDocument?.actor?.items.get(attackId)
    if (!attack) {
      ui.notifications.warn(game.i18n.localize("CTHACK.Defense.attackNotFound"))
      return null
    }
    return { token: { actor: tokenDocument.actor, document: tokenDocument }, attack }
  }

  /**
   * The status of the combat card after an attack (weapon roll or save declared as an attack) against an opponent.
   * On success the character deals its armed or unarmed damage (rolled from the card, or at once with simultaneous damage),
   * on failure the opponent deals damage (the GM chooses the attack from the card),
   * or, when the health is managed with the Hit Dice, the character rolls its Hit Dice. Without a target, nothing follows a failure.
   * @param {"success"|"failure"} resultType The result of the weapon roll.
   * @param {CtHackActor} [opponent] The targeted opponent, if any.
   * @param {string} dice The damage die of the declared attack.
   * @returns {string} The combat status of the card.
   */
  _getCombatStatus(resultType, opponent, dice) {
    if (resultType === "success") {
      return dice && dice !== "0" ? COMBAT_STATUS.AWAITING_PLAYER : COMBAT_STATUS.NO_DAMAGE
    }
    if (!opponent) return COMBAT_STATUS.NONE
    if (!CthackUtils.getDamagingAttacks(opponent).length) return COMBAT_STATUS.NO_DAMAGE
    // Santé en Dés de vie : pas de choix d'attaque par le MJ, le personnage fait directement son jet de Dé de vie
    if (game.settings.get("cthack", "HealthDisplay") === "hd") {
      const choice = { choose: false }
      /**
       * A hook event that fires when a character fails an attack against an opponent, with the health managed with the Hit Dice.
       * Set `choice.choose` to true to let the GM choose the attack of the opponent before the Hit Dice roll.
       * @function cthack.chooseOpponentAttack
       * @memberof hookEvents
       * @param {Actor} opponent   The targeted opponent.
       * @param {Object} choice    The choice to change : choose.
       */
      Hooks.callAll("cthack.chooseOpponentAttack", opponent, choice)
      if (!choice.choose) return COMBAT_STATUS.AWAITING_HIT_DICE
    }
    return COMBAT_STATUS.AWAITING_GM
  }

  getSaveModifiers(saveId, weapon) {
    return this.parent.findSavesAdvantages(saveId, weapon)
  }
}
