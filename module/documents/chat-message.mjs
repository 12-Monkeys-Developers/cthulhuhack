import { ROLL_TYPE } from "../config/system.mjs"
import { COMBAT_STATUS } from "../data/card-message.mjs"
import { CombatCard } from "../chat/combat-card.mjs"

/**
 * Title of the card by roll type
 * @type {Record<string, string>}
 */
const CARD_TITLES = {
  [ROLL_TYPE.SAVE]: "CTHACK.Dialog.titleSave",
  [ROLL_TYPE.WEAPON]: "CTHACK.Dialog.titleWeapon",
  [ROLL_TYPE.RESOURCE]: "CTHACK.Dialog.titleResource",
  [ROLL_TYPE.DAMAGE]: "CTHACK.Dialog.titleDamage",
  [ROLL_TYPE.ATTACK]: "CTHACK.Dialog.titleAttack",
  [ROLL_TYPE.MATERIAL]: "CTHACK.Dialog.titleMaterial",
  [ROLL_TYPE.SANITY]: "CTHACK.Dialog.titleSanity",
}

export default class CtHackChatMessage extends ChatMessage {
  static CARD_TEMPLATE = "systems/cthack/templates/chat/roll-card.hbs"

  static CARD_PARTIALS = {
    "cthack.card-dice": "systems/cthack/templates/chat/parts/card-dice.hbs",
    "cthack.card-damage": "systems/cthack/templates/chat/parts/card-damage.hbs",
  }

  /** @type {Promise|undefined} */
  static #partialsLoaded

  async renderHTML({ canDelete, canClose = false, ...rest } = {}) {
    const html = await super.renderHTML({ canDelete, canClose, ...rest })
    this._enrichChatCard(html)
    this._markPrivate(html)
    // Foundry has already rendered a safe placeholder for rolls hidden from this user.
    // Never replace it with the card, whose context contains private results and targets.
    if (this.type === "card" && this.isContentVisible) await this._renderCard(html)
    return html
  }

  /**
   * Render the card from its data and its rolls in place of the message content, and activate its buttons.
   * @param {HTMLElement} html The message element.
   */
  async _renderCard(html) {
    const content = html.querySelector(".message-content")
    if (!content) return
    CtHackChatMessage.#partialsLoaded ??= foundry.applications.handlebars.loadTemplates(CtHackChatMessage.CARD_PARTIALS)
    await CtHackChatMessage.#partialsLoaded
    content.innerHTML = await foundry.applications.handlebars.renderTemplate(CtHackChatMessage.CARD_TEMPLATE, this._prepareCardContext())
    content.addEventListener("click", this._onCardAction.bind(this))
  }

  /**
   * The rendering context of the card.
   * @returns {Object}
   */
  _prepareCardContext() {
    const system = this.system
    const isGM = game.user.isGM
    const isPrivate = !this.isContentVisible
    const mainRoll = this.rolls[0]
    const damageRoll = system.damageRoll
    const status = system.combat
    const isWeaponCard = system.rollType === ROLL_TYPE.WEAPON
    return {
      system,
      isGM,
      isPrivate,
      title: game.i18n.localize(CARD_TITLES[system.rollType]),
      subtitle: isWeaponCard && system.itemName ? `${system.itemName} · ${system.label}` : system.label,
      actor: system.actor,
      target: system.target,
      multipleTargets: system.targetsCount > 1,
      isCheck: system.isCheck,
      isResource: system.isResource,
      isDamage: system.isDamage,
      isCombat: system.isCombat,
      result: system.result,
      isSuccess: system.result === "success",
      resultLabel: system.result ? game.i18n.localize(system.isCritical ? `CTHACK.Roll.critical${system.result.capitalize()}` : `CTHACK.Roll.${system.result}`) : "",
      // Un critique l'emporte sur le seuil : pas de signe de comparaison quand il le contredit
      showCompare: !system.isCritical || mainRoll?.total <= system.check.threshold === (system.result === "success"),
      mainDice: CtHackChatMessage._getDiceResults(mainRoll),
      mainTotal: mainRoll?.total,
      mainFormula: mainRoll?.formula,
      advantageLabel: system.advantage && system.advantage !== "normal" ? game.i18n.localize(`CTHACK.Roll.${system.advantage}`) : "",
      showHiddenMalus: isGM && system.check.hiddenMalus !== null,
      // Malus caché : le joueur ne voit ni le seuil ni son détail, qui le trahiraient
      hideThreshold: !isGM && system.check.hiddenMalus !== null,
      // Sans modificateur, bonus ni malus caché, le seuil se résume à la sauvegarde : pas de détail dépliable
      hasThresholdDetail: system.check.adversity !== 0 || system.check.bonuses.length > 0 || (isGM && system.check.hiddenMalus !== null),
      resourceLost: system.isResource && system.result === "failure" && system.resource.from,
      sanityLost: system.rollType === ROLL_TYPE.SANITY && system.result === "failure" && system.sanityLost.from,
      armorLost: system.rollType === ROLL_TYPE.MATERIAL && system.result === "failure" && system.armorLost,
      // Combat card : the damage step
      awaitingPlayer: status === COMBAT_STATUS.AWAITING_PLAYER,
      awaitingGm: status === COMBAT_STATUS.AWAITING_GM,
      noDamage: status === COMBAT_STATUS.NO_DAMAGE,
      otherAction: status === COMBAT_STATUS.OTHER_ACTION,
      noRiposte: status === COMBAT_STATUS.NO_RIPOSTE,
      canDeclineRiposte: isGM && system.canDeclineRiposte,
      awaitingHitDice: status === COMBAT_STATUS.AWAITING_HIT_DICE,
      hitDiceDone: system.isCombat && !system.damage && system.hitDiceRolled,
      canRollHitDice: system.canRollHitDice(),
      canRollPlayerDamage: system.canRollPlayerDamage(),
      // Attaque déclarée : pastille de l'en-tête et libellé du bouton des dégâts du personnage
      attackLabel: system.isCombat && system.attackDamage ? game.i18n.localize(system.isUnarmed ? "CTHACK.Card.attackUnarmed" : "CTHACK.Card.attackArmed") : "",
      // Défense : l'attaque de l'Opposant à éviter
      defenseLabel: system.defense && system.opponentAttack ? game.i18n.format("CTHACK.Card.defense", { attack: system.opponentAttack.name }) : "",
      rollPlayerDamageLabel:
        status === COMBAT_STATUS.AWAITING_PLAYER
          ? game.i18n.format(system.isUnarmed ? "CTHACK.Card.rollUnarmedDamage" : "CTHACK.Card.rollArmedDamage", {
              dice: CtHackChatMessage._getAttackFormula(system.playerAttack),
            })
          : "",
      canRollOpponentDamage: isGM && status === COMBAT_STATUS.AWAITING_GM,
      awaitingOpponentDice: status === COMBAT_STATUS.AWAITING_OPPONENT_DICE,
      canRollOpponentDice: system.canRollOpponentDice(),
      // The damage block : a damage card, or a resolved combat card
      damage: system.damage && damageRoll ? CtHackChatMessage._getDamageContext(system, damageRoll, isGM) : null,
    }
  }

  /**
   * The damage of the character on the button which rolls it, e.g. "(d6 +2) ×2".
   * @param {{dice: string, bonus: number, maximum: boolean, doubled: boolean}} attack
   * @returns {string}
   */
  static _getAttackFormula({ dice, bonus, maximum, doubled }) {
    const formula = `${maximum ? "max " : ""}${dice}${bonus ? ` ${bonus.signedString()}` : ""}`
    if (!doubled) return formula
    return bonus ? `(${formula}) ×2` : `${formula} ×2`
  }

  /**
   * The rendering context of the damage block.
   * @param {CtHackCardMessage} system The card data.
   * @param {Roll} roll The damage roll.
   * @param {boolean} isGM Is the user a GM.
   * @returns {Object}
   */
  static _getDamageContext(system, roll, isGM) {
    const damage = system.damage
    const fromOpponent = damage.side === "opponent"
    const victim = system.victim
    const isMultiplied = damage.multiplier > 1
    // Critique, dégâts doublés par le joueur (Attaque surprise), ou les deux
    const isDoubled = !fromOpponent && !!system.attackDetail?.doubled
    return {
      ...damage,
      isMultiplied,
      multiplierTooltip: isDoubled ? (system.isCritical ? "CTHACK.Card.criticalDoubledDamage" : "CTHACK.Card.doubledDamage") : "CTHACK.Card.criticalDamage",
      // Le bonus est multiplié avec le dé
      hasParentheses: isMultiplied && damage.bonus !== 0,
      // Le résultat du dé changé par un critique ou un bonus, avant l'armure
      hasSubtotal: isMultiplied || damage.bonus !== 0,
      subtotal: Math.max(0, (damage.total + damage.bonus) * damage.multiplier),
      showArmorIgnored: isGM && damage.armorEffect === "ignore",
      armorTooltip: damage.armorEffect === "double" ? "CTHACK.WeaponAttack.armorDouble" : "CTHACK.Card.armor",
      dice: CtHackChatMessage._getDiceResults(roll),
      isFixed: roll.dice.length === 0,
      fromOpponent,
      victim,
      isGM,
      // L'armure de l'Opposant et les dégâts réels ne sont connus que du MJ ; l'armure d'un personnage blessé est connue de tous
      showArmor: damage.armor > 0 && (isGM || fromOpponent),
      // Dégâts entièrement absorbés : même règle, l'armure d'un Opposant ne doit pas être révélée aux joueurs
      showAbsorbed: system.isDamageAbsorbed && damage.armor > 0 && damage.total > 0 && (isGM || fromOpponent),
      showReal: (isGM && damage.side === "character" && system.target?.type === "opponent") || (fromOpponent && damage.armor > 0),
      canApply: isGM && system.canApplyDamage && !damage.applied,
      // Santé en Dés de vie : le joueur du personnage blessé fait un jet de ressource de son Dé de vie
      usesHitDice: system.victimUsesHitDice,
      hitDiceRolled: system.hitDiceRolled,
      canRollHitDice: system.canRollHitDice(),
    }
  }

  /**
   * The results of the dice of a roll : the kept dice and the discarded ones.
   * @param {Roll} [roll]
   * @returns {Array<{value: number, faces: number, discarded: boolean}>}
   */
  static _getDiceResults(roll) {
    if (!roll) return []
    return roll.dice.flatMap((die) =>
      die.results.map((r) => ({
        value: r.result,
        faces: die.faces,
        discarded: r.discarded || r.active === false,
      })),
    )
  }

  /**
   * Handle the click on a button of the card.
   * @param {PointerEvent} event
   */
  async _onCardAction(event) {
    const button = event.target.closest("[data-action]")
    if (!button) return
    event.preventDefault()
    event.stopPropagation()
    const action = button.dataset.action
    if (action === "panToToken") return CombatCard.panToToken(button.dataset.tokenUuid)
    if (button.disabled) return
    button.disabled = true
    try {
      switch (action) {
        case "rollPlayerDamage":
          return await CombatCard.rollPlayerDamage(this)
        case "rollOpponentDamage":
          return await CombatCard.rollOpponentDamage(this)
        case "otherAction":
          return await CombatCard.declineRiposte(this, COMBAT_STATUS.OTHER_ACTION)
        case "noRiposte":
          return await CombatCard.declineRiposte(this, COMBAT_STATUS.NO_RIPOSTE)
        case "rollOpponentDice":
          return await CombatCard.rollOpponentDice(this)
        case "applyDamage":
          return await CombatCard.applyDamage(this)
        case "rollHitDice":
          return await CombatCard.rollHitDice(this)
      }
    } finally {
      button.disabled = false
    }
  }

  getAssociatedActor() {
    if (this.speaker.scene && this.speaker.token) {
      const scene = game.scenes.get(this.speaker.scene)
      const token = scene?.tokens.get(this.speaker.token)
      if (token) return token.actor
    }
    return game.actors.get(this.speaker.actor)
  }

  /**
   * The visibility of a private message, deduced from its recipients : Foundry does not keep the chosen mode.
   * @returns {{icon: string, label: string}|null} Null for a public message.
   */
  _getPrivacy() {
    if (!this.whisper.length) return null
    const { gm, blind, self } = CONFIG.ChatMessage.modes
    const toMode = ({ icon, label }) => ({ icon, label: game.i18n.localize(label) })
    if (this.blind) return toMode(blind)
    // Un MJ seul à sa table : « MJ » et « soi-même » donnent le même destinataire, le message est marqué « MJ »
    const gms = game.users.filter((user) => user.isGM)
    if (gms.length && gms.every((user) => this.whisper.includes(user.id)) && this.whisper.every((id) => game.users.get(id)?.isGM)) return toMode(gm)
    if (this.whisper.length === 1 && this.whisper[0] === this.author?.id) return toMode(self)
    // Message adressé à des utilisateurs précis
    const names = this.whisper.map((id) => game.users.get(id)?.name).filterJoin(", ")
    return { icon: gm.icon, label: game.i18n.format("CTHACK.Card.privateTo", { names }) }
  }

  /**
   * Mark a private message : a border, and a line with its visibility in place of the recipients shown by Foundry.
   * A roll hidden from this user only has the border : Foundry already tells that a private roll was made, and its visibility is not for them.
   * @param {HTMLElement} html The message element.
   */
  _markPrivate(html) {
    const privacy = this._getPrivacy()
    if (!privacy) return
    // News of the publisher : nothing secret, the mark would only be in the way
    if (this.getFlag("cthack", "news")) {
      html.querySelector(".whisper-to")?.remove()
      return
    }
    html.classList.add("cthack-private")
    if (!this.isContentVisible) return
    const line = document.createElement("span")
    line.classList.add("private-notice")
    const icon = document.createElement("i")
    icon.className = privacy.icon
    icon.inert = true
    line.append(icon, privacy.label)
    const header = html.querySelector(".message-header")
    header?.querySelector(".whisper-to")?.remove()
    header?.querySelector(".message-metadata")?.after(line)
  }

  _enrichChatCard(html) {
    const actor = this.getAssociatedActor()

    let img
    let nameText
    if (this.isContentVisible) {
      img = this.getFlag("cthack", "news") ? "systems/cthack/ui/cthack-logo.webp" : (actor?.img ?? this.author.avatar)
      nameText = this.alias
    } else {
      img = this.author.avatar
      nameText = this.author.name
    }

    const avatar = document.createElement("a")
    avatar.classList.add("avatar")
    if (actor && this.isContentVisible) avatar.dataset.uuid = actor.uuid
    const avatarImg = document.createElement("img")
    Object.assign(avatarImg, { src: img, alt: nameText })
    avatar.append(avatarImg)
    // Carte de jet : un clic sur le portrait centre la vue sur le token de celui qui agit
    const tokenUuid = this.type === "card" && this.isContentVisible ? this.system.actor.tokenUuid : ""
    if (tokenUuid) {
      avatar.classList.add("pan-to-token")
      avatar.addEventListener("click", (event) => {
        event.preventDefault()
        CombatCard.panToToken(tokenUuid)
      })
    }

    const name = document.createElement("span")
    name.classList.add("name-stacked")
    const title = document.createElement("span")
    title.classList.add("title")
    title.append(nameText)
    name.append(title)

    const sender = html.querySelector(".message-sender")
    sender?.replaceChildren(avatar, name)
  }
}
