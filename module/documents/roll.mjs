import { ROLL_TYPE, SYSTEM } from "../config/system.mjs"
import { RollDialog } from "../applications/roll-dialog.mjs"
import { CthackUtils } from "../utils.mjs"

export default class CtHackRoll extends Roll {
  /**
   * The HTML template path used to render dice checks of this type
   * @type {string}
   */
  static CHAT_TEMPLATE = "systems/cthack/templates/chat-message.hbs"

  get type() {
    return this.options.type
  }

  get isSave() {
    return this.type === ROLL_TYPE.SAVE
  }

  get isWeapon() {
    return this.type === ROLL_TYPE.WEAPON
  }

  get isResource() {
    return this.type === ROLL_TYPE.RESOURCE
  }

  get isDamage() {
    return this.type === ROLL_TYPE.DAMAGE
  }

  get isMaterial() {
    return this.type === ROLL_TYPE.MATERIAL
  }

  get isSanity() {
    return this.type === ROLL_TYPE.SANITY
  }

  get target() {
    return this.options.target
  }

  get value() {
    return this.options.value
  }

  get treshold() {
    return this.options.treshold
  }

  get actorId() {
    return this.options.actorId
  }

  get actorName() {
    return this.options.actorName
  }

  get actorImage() {
    return this.options.actorImage
  }

  get introText() {
    return this.options.introText
  }

  get introTextTooltip() {
    return this.options.introTextTooltip
  }

  get modificateur() {
    return this.options.modificateur
  }

  get avantages() {
    return this.options.avantages
  }

  get resultType() {
    return this.options.resultType
  }

  get isFailure() {
    return this.resultType === "failure"
  }

  get hasTarget() {
    return this.options.hasTarget
  }

  get targetName() {
    return this.options.targetName
  }

  get targetArmor() {
    return this.options.targetArmor
  }

  get targetMalus() {
    return this.options.targetMalus
  }

  get realDamage() {
    return this.options.realDamage
  }

  get selectedModifiers() {
    return this.options.selectedModifiers
  }

  get itemName() {
    return this.options.itemName
  }

  /**
   * Generates introductory text based on the roll type.
   *
   * @returns {string} The formatted introductory text for the roll.
   */
  _createIntroText() {
    let text
    let label

    switch (this.type) {
      case ROLL_TYPE.SAVE:
        label = game.i18n.localize(`CTHACK.Character.saves.${this.target}`)
        text = game.i18n.format("CTHACK.Roll.save", { save: label })
        text = text.concat("<br>").concat(`Seuil : ${this.treshold}`)
        break
      case ROLL_TYPE.WEAPON:
        label = game.i18n.localize(`CTHACK.Character.saves.${this.target}`)
        text = game.i18n.format("CTHACK.Roll.weapon", { item: this.itemName, save: label })
        text = text.concat("<br>").concat(`Seuil : ${this.treshold}`)
        break
      case ROLL_TYPE.RESOURCE:
        if (this.target !== "miscellaneous") label = game.i18n.localize(`CTHACK.Character.resources.${this.target}`)
        else {
          const resourceName = game.settings.get("cthack", "MiscellaneousResource")
          label = resourceName
        }
        text = game.i18n.format("CTHACK.Roll.resource", { resource: label })
        break
      case ROLL_TYPE.DAMAGE:
        label = game.i18n.localize(`CTHACK.Character.damage.${this.target}`)
        text = game.i18n.format("CTHACK.Roll.damage", { item: label })
        break
      case ROLL_TYPE.ATTACK:
        label = this.target
        text = game.i18n.format("CTHACK.Roll.attack", { item: label })
        break
      case ROLL_TYPE.MATERIAL:
        label = this.target
        text = game.i18n.format("CTHACK.Roll.material", { material: label })
        break
      case ROLL_TYPE.SANITY:
        label = this.target
        text = game.i18n.localize("CTHACK.Roll.sanity")
        break
    }
    return text
  }

  /**
   * Generates an introductory text tooltip with characteristics and modifiers.
   *
   * @returns {string} A formatted string containing the value, help, hindrance, and modifier.
   */
  _createIntroTextTooltip() {
    let tooltip = game.i18n.format("TOOLTIPS.saveIntroTextTooltip", {
      value: this.value,
      modificateur: this.modificateur,
    })
    if (this.selectedModifiers) {
      tooltip = tooltip.concat(`<br>Avantages : ${this.selectedModifiers}`)
    }
    if (this.hasTarget) {
      tooltip = tooltip.concat(`<br>Cible : ${this.targetName}`)
    }
    return tooltip
  }

  /**
   * The attack choices of the roll dialog, against a targeted opponent, or without any target for a weapon roll :
   * a weapon roll is armed by default, a Strength or Dexterity save is not an attack by default.
   * With the Withering Words ability, a Charisma save can be an attack too, with the armed damage.
   * @param {Object} options The options of the prompt.
   * @param {Object|null} targetInfo The target of the roll.
   * @returns {Array<{value: string, label: string, damage: string, img: string|null, checked: boolean}>|null} The choices, or null when the dialog does not offer them.
   */
  static _getAttackChoices(options, targetInfo) {
    // Une défense contre une attaque d'Opposant n'est pas une attaque du personnage
    if (options.isDefense) return null
    const isWeapon = options.rollType === ROLL_TYPE.WEAPON
    // Sans cible, seul un jet d'arme est sûrement une attaque : ses dégâts sont lancés sur la carte, sans armure ni riposte
    if (targetInfo ? targetInfo.type !== "opponent" : !isWeapon) return null
    const isAttackSave = options.rollType === ROLL_TYPE.SAVE && ["str", "dex", "cha"].includes(options.rollTarget)
    if (!isWeapon && !isAttackSave) return null
    const actor = fromUuidSync(options.actorUuid ?? "") ?? game.actors.get(options.actorId)
    if (actor?.type !== "character") return null
    const attack = (value, label) => {
      const detail = CtHackRoll._getAttackDetail(actor, value, options.weapon)
      const dice = `${detail.maximum ? "max " : ""}${detail.dice}${detail.bonus ? ` ${detail.bonus.signedString()}` : ""}`
      const damage = ["", "0"].includes(detail.dice) ? game.i18n.localize("CTHACK.WeaponAttack.noDamage") : `${game.i18n.localize("CTHACK.Label.degats")} ${dice}`
      return { value, label, damage, detail, img: RollDialog.getDieImage(dice), checked: false }
    }
    let choices
    if (isAttackSave && options.rollTarget === "cha") {
      const witheringWords = actor.getAbility(SYSTEM.ABILITY_AUTOMATED.WITHERING_WORDS)
      if (!witheringWords) return null
      choices = [attack("armedDamage", witheringWords.name)]
    } else if (options.weapon?.system.isUnarmed) {
      // Mains nues : l'arme est elle-même l'attaque sans arme
      choices = [attack("unarmedDamage", game.i18n.localize("CTHACK.Card.attackUnarmed"))]
    } else {
      choices = [attack("armedDamage", game.i18n.localize("CTHACK.Card.attackArmed")), attack("unarmedDamage", game.i18n.localize("CTHACK.Card.attackUnarmed"))]
    }
    if (isAttackSave) choices.unshift({ value: "", label: game.i18n.localize("CTHACK.Card.attackNone"), checked: false })
    choices[0].checked = true
    return choices
  }

  /**
   * The damage of an attack of a character, before the choices made in the roll dialog.
   * @param {CtHackActor} actor The character.
   * @param {"armedDamage"|"unarmedDamage"} attack The declared attack.
   * @param {CtHackItem} [weapon] The weapon used, unless the declared attack is made without it.
   * @returns {{dice: string, bonus: number, maximum: boolean, armorEffect: string}}
   */
  static _getAttackDetail(actor, attack, weapon) {
    const dice = actor.system.attributes[attack].value
    if (weapon?.system.isUsedBy(attack)) return weapon.system.getAttackDetail(dice)
    return { dice, bonus: 0, maximum: false, armorEffect: "normal" }
  }

  /**
   * Prompt the user with a dialog to configure and execute a roll.
   *
   * @param {Object} options Configuration options for the roll.
   * @param {string} options.rollType The type of roll being performed (e.g., RESOURCE, DAMAGE, ATTACK, SAVE).
   * @param {string} options.rollValue The initial value or formula for the roll.
   * @param {string} options.rollTarget The target of the roll.
   * @param {string} options.actorId The ID of the actor performing the roll.
   * @param {string} options.actorName The name of the actor performing the roll.
   * @param {string} options.actorImage The image of the actor performing the roll.
   * @param {boolean} options.hasTarget Whether the roll has a target.
   * @param {Object} options.target The target of the roll, if any.
   * @param {Object} options.data Additional data for the roll.
   * @param {Object} options.rollAdvantage Default advantage for the roll : =, + , ++, -, --
   * @param {CtHackItem} [options.weapon] The weapon of a weapon roll.
   * @param {boolean} [options.isDefense] A save asked by the GM to defend against an opponent's attack : the target is the opponent, whatever the targets of the user.
   * @param {Item} [options.defenseAttack] The attack of the opponent the save defends against, described in the dialog.
   *
   * @returns {Promise<Object|null>} The roll result or null if the dialog was cancelled.
   */
  static async prompt(options = {}) {
    let formula = options.rollValue

    // Formula for a resource roll
    if (options.rollType === ROLL_TYPE.RESOURCE) {
      let ressource = game.i18n.localize(`CTHACK.Character.resources.${options.rollTarget}`)
      if (formula === "0" || formula === "") {
        ui.notifications.warn(game.i18n.format("CTHACK.Warning.noResource", { ressource: ressource }))
        return null
      }
    }

    const rollModes = { ...CONFIG.ChatMessage.modes }
    let defaultRollMode = game.settings.get("core", "messageMode") ?? CONST.DICE_ROLL_MODES.PUBLIC

    let damageDice

    // Damage roll or Attack roll
    if (options.rollType === ROLL_TYPE.DAMAGE || options.rollType === ROLL_TYPE.ATTACK) {
      damageDice = options.rollValue
    }

    // Material roll or Sanity roll
    if (options.rollType === ROLL_TYPE.MATERIAL || options.rollType === ROLL_TYPE.SANITY) {
      options.rollTarget = (fromUuidSync(options.actorUuid ?? "") ?? game.actors.get(options.actorId)).items.get(options.rollTarget).name
    }

    let malus = "0"
    let targetMalus = "0"
    let targetName
    let targetArmor
    let saveModifiers
    const displayOpponentMalus = game.settings.get("cthack", "displayOpponentMalus")
    const isCheckRoll = options.rollType === ROLL_TYPE.SAVE || options.rollType === ROLL_TYPE.WEAPON
    const isDamageRoll = options.rollType === ROLL_TYPE.DAMAGE || options.rollType === ROLL_TYPE.ATTACK

    // The target is described in the dialog and stored in the chat card
    const targetInfo = options.hasTarget ? CthackUtils.getTargetInfo(options.target) : null
    if (targetInfo) targetName = targetInfo.name

    if (isCheckRoll && targetInfo?.type === "opponent") {
      if (displayOpponentMalus) malus = targetInfo.malus.toString()
      else targetMalus = targetInfo.malus.toString()
    }

    // De +10 à -10, plus le malus de l'Opposant s'il en sort (Shoggoth : -11). Un tableau : un objet rangerait les clés positives en premier
    const modifiers = new Set(Array.fromRange(21, -10)).add(parseInt(malus, 10))
    const choiceModificateur = [...modifiers].sort((a, b) => b - a).map((value) => ({ value: String(value), label: value ? value.signedString() : "0" }))

    if (options.rollType === ROLL_TYPE.DAMAGE && targetInfo?.type === "opponent") {
      targetArmor = targetInfo.armor.toString()
    }

    // Attaque contre un Opposant, ou avec une arme sans cible : le joueur déclare une attaque armée ou sans arme, une sauvegarde de FOR ou de DEX peut aussi en être une
    const attackChoices = CtHackRoll._getAttackChoices(options, targetInfo)

    // Attaque ou défense d'un joueur contre un Opposant : le MJ doit voir la carte pour la riposte et les dégâts, pas de jet « soi-même »
    if (!game.user.isGM && targetInfo && (attackChoices || options.isDefense)) {
      delete rollModes.self
      if (defaultRollMode === "self") defaultRollMode = "gm"
    }

    if (options.rollType === ROLL_TYPE.SAVE || options.rollType === ROLL_TYPE.WEAPON) {
      saveModifiers = (fromUuidSync(options.actorUuid ?? "") ?? game.actors.get(options.actorId)).system.getSaveModifiers(options.rollTarget, options.weapon)
    } else if (options.rollType === ROLL_TYPE.RESOURCE) {
      // Métier et compétences pour Torche, Bagou, Richesse et Divers  ; capacités, objets et armes dont l'avantage concerne la ressource
      const actor = fromUuidSync(options.actorUuid ?? "") ?? game.actors.get(options.actorId)
      if (actor?.type === "character") {
        const occupation = ["hitDice", "sanity"].includes(options.rollTarget) ? [] : actor.findOccupationAdvantages()
        saveModifiers = [...occupation, ...actor.findItemAdvantages(options.rollTarget)]
      }
    }

    let avantages = 3
    if (options.rollAdvantage) {
      switch (options.rollAdvantage) {
        case "+":
          avantages = 4
          break
        case "++":
          avantages = 5
          break
        case "-":
          avantages = 2
          break
        case "--":
          avantages = 1
          break
        case "=":
        default:
          avantages = 3
          break
      }
    }

    // Sauvegarde et arme : un d20 ; sinon le dé de la ressource, de l'objet ou des dégâts
    const die = isCheckRoll ? "d20" : String(formula)
    // Dégâts fixes d'un Opposant : il n'y a pas de dé à lancer
    const isFixedDamage = isDamageRoll && !/d\d/.test(die)
    const diceToRoll = (level) => (isDamageRoll ? die.replace(/^d/, "1d") : RollDialog.getDice(die, level))
    const showTargetMalus = isCheckRoll && targetInfo?.type === "opponent" && (displayOpponentMalus || game.user.isGM)
    const showTargetArmor = options.rollType === ROLL_TYPE.DAMAGE && targetInfo?.type === "opponent" && game.user.isGM
    // Malus caché par le réglage : le seuil affiché n'est pas le seuil réel, la phrase ne l'annonce pas
    const isMalusHidden = isCheckRoll && targetInfo?.type === "opponent" && !displayOpponentMalus
    // Ambitieux : un bonus au seuil tant que le jet est fait avec un Désavantage (niveaux 1 et 2)
    const rollingActor = fromUuidSync(options.actorUuid ?? "") ?? game.actors.get(options.actorId)
    const ambitious = isCheckRoll ? rollingActor?.getAbility(SYSTEM.ABILITY_AUTOMATED.AMBITIOUS) : undefined
    const getAbilityBonus = (level) => (ambitious && level < 3 ? SYSTEM.AMBITIOUS_BONUS : 0)
    // Arme : son modificateur au toucher, sauf si le joueur déclare une attaque sans arme
    let declaredAttack = attackChoices?.find(({ checked }) => checked)
    const getHitModifier = () => (options.weapon?.system.isUsedBy(declaredAttack?.value) ? options.weapon.system.hitModifier : 0)
    const getShownThreshold = (level, adversity) => options.rollValue + adversity + getAbilityBonus(level) + getHitModifier()
    const describe = (level, adversity) => {
      const parts = [RollDialog.describeRoll(die, level, isCheckRoll)]
      if (isCheckRoll) {
        if (!isMalusHidden) parts.push(game.i18n.format("CTHACK.Roll.hintThreshold", { threshold: getShownThreshold(level, adversity) }))
      } else {
        const lower = CthackUtils.findLowerDice(die)
        parts.push(!lower || lower === "0" ? game.i18n.localize("CTHACK.Roll.hintExhausted") : game.i18n.format("CTHACK.Roll.hintLower", { dice: lower }))
      }
      return parts.join(" ")
    }

    // Les précisions sous le nom de la cible
    const targetStats = []
    if (showTargetMalus && targetInfo.malus) targetStats.push(`${game.i18n.localize("CTHACK.Roll.adversite")} : ${targetInfo.malus.signedString()}`)
    if (showTargetArmor) targetStats.push(`${game.i18n.localize("CTHACK.Card.armor")} : ${targetInfo.armor}`)

    // Défense : l'attaque subie, et ce que coûte un échec selon la gestion de la santé
    let defense
    if (options.isDefense && options.defenseAttack) {
      const damageFormula = options.defenseAttack.system.damageFormula
      defense = { name: options.defenseAttack.name, damage: { formula: options.defenseAttack.system.damageInfo.text, img: RollDialog.getDieImage(damageFormula) } }
      const usesHitDice = game.settings.get("cthack", "HealthDisplay") === "hd"
      targetStats.push(game.i18n.localize(usesHitDice ? "CTHACK.Defense.failureHitDice" : "CTHACK.Defense.failureDamage"))
    }

    const dialogContext = {
      isCheck: isCheckRoll,
      header: CtHackRoll._getDialogHeader(options),
      die: {
        img: isCheckRoll ? null : RollDialog.getDieImage(die),
        formula: die,
        label: isFixedDamage ? "CTHACK.Card.fixedDamage" : options.rollType === ROLL_TYPE.ATTACK ? "CTHACK.Label.degats" : "CTHACK.Roll.die",
      },
      rollModes,
      defaultRollMode,
      choiceModificateur,
      formula,
      malus,
      saveModifiers,
      hasAdvantages: !isDamageRoll,
      advantageChoices: RollDialog.getAdvantageChoices(avantages),
      hint: isDamageRoll ? "" : describe(avantages, parseInt(malus, 10)),
      initialAvantages: avantages,
      advantages: options.advantages,
      disadvantages: options.disadvantages,
      reminders: options.reminders,
      abilityBonus: ambitious ? { label: `${ambitious.name} : ${SYSTEM.AMBITIOUS_BONUS.signedString()}`, isActive: getAbilityBonus(avantages) !== 0 } : null,
      // Sauvegarde et arme sans cible : pas de bloc Cible
      showTarget: (isCheckRoll && !!targetInfo) || isDamageRoll,
      target: targetInfo,
      targetStats,
      defense,
      multipleTargets: !options.isDefense && game.user.targets.size > 1,
      threshold: isCheckRoll ? getShownThreshold(avantages, parseInt(malus, 10)) : undefined,
      attackChoices,
      attackDetail: declaredAttack?.detail,
      damageDice: attackChoices ? { ...SYSTEM.WEAPON_DAMAGE_DICE, 0: game.i18n.localize("CTHACK.WeaponAttack.noDamageShort") } : null,
      hitModifier: options.weapon?.system.hitModifier
        ? { label: `${options.weapon.name} : ${options.weapon.system.hitModifier.signedString()}`, isActive: getHitModifier() !== 0 }
        : null,
    }

    const content = await RollDialog.renderContent("systems/cthack/templates/roll-dialog-v2.hbs", dialogContext)

    const title = CtHackRoll.createTitle(options)
    const buttonLabel = (level) => (isFixedDamage ? game.i18n.localize("CTHACK.Roll.showDamage") : `${game.i18n.localize("CTHACK.Roll.roll")} ${diceToRoll(level)}`)
    const rollContext = await foundry.applications.api.DialogV2.wait({
      window: { title: title },
      classes: RollDialog.CLASSES,
      position: { width: RollDialog.WIDTH },
      content,
      buttons: [
        {
          label: buttonLabel(avantages),
          callback: (event, button, dialog) => {
            const output = Array.from(button.form.elements).reduce((obj, input) => {
              // Boutons radio et cases : seul un choix coché est retenu
              if (["radio", "checkbox"].includes(input.type) && !input.checked) return obj
              if (input.name) obj[input.name] = input.value
              return obj
            }, {})
            // Avantages
            if (output.avantages) output.selectAvantages = this._convertAvantages(parseInt(output.avantages, 10))
            switch (output.avantages) {
              case "1":
                output.avantages = "doubleDesavantage"
                break
              case "2":
                output.avantages = "desavantage"
                break
              case "3":
                output.avantages = "normal"
                break
              case "4":
                output.avantages = "avantage"
                break
              case "5":
                output.avantages = "doubleAvantage"
                break
            }
            return output
          },
        },
      ],
      rejectClose: false, // Click on Close button will not launch an error
      render: (event, dialog) => {
        if (SYSTEM.debug) console.debug("dialog", dialog)
        // Initialisation de la valeur du select Visibilité
        const visibilitySelect = dialog.element.querySelector('select[name="visibility"]')
        if (visibilitySelect) visibilitySelect.value = defaultRollMode
        const button = dialog.element.querySelector(".form-footer button")
        // La visibilité à côté du bouton, qui porte l'image du dé lancé
        button.before(dialog.element.querySelector(".dialog-visibility"))
        const dieImage = RollDialog.getDieImage(die)
        if (dieImage) {
          const image = document.createElement("img")
          image.src = dieImage
          image.alt = ""
          button.prepend(image)
        }

        const modifierSelect = dialog.element.querySelector('select[name="modificateur"]')
        const levels = dialog.element.querySelectorAll('input[name="avantages"]')
        const bonusElements = dialog.element.querySelectorAll(".bonus")
        const selectedModifiersInput = dialog.element.querySelector('input[name="selectedModifiers"]')

        // Seuil, phrase d'explication et bouton suivent les choix
        const refresh = () => {
          const adversity = parseInt(modifierSelect?.value, 10) || 0
          if (!levels.length) return
          const level = parseInt(Array.from(levels).find((input) => input.checked).value, 10)
          if (modifierSelect) dialog.element.querySelector("[data-preview-threshold]").textContent = getShownThreshold(level, adversity)
          dialog.element.querySelector("[data-ability-bonus]")?.toggleAttribute("hidden", getAbilityBonus(level) === 0)
          dialog.element.querySelector("[data-hit-modifier]")?.toggleAttribute("hidden", getHitModifier() === 0)
          dialog.element.querySelector("[data-roll-hint]").textContent = describe(level, adversity)
          button.querySelector("span").textContent = buttonLabel(level)
        }
        modifierSelect?.addEventListener("change", refresh)

        // Attaque déclarée : ses dégâts préremplis, que le joueur peut changer
        const damageFields = dialog.element.querySelector("[data-attack-damage]")
        dialog.element.querySelectorAll('input[name="attack"]').forEach((input) =>
          input.addEventListener("change", () => {
            declaredAttack = attackChoices.find(({ value }) => value === input.value)
            const detail = declaredAttack.detail
            damageFields.toggleAttribute("hidden", !detail)
            if (detail) {
              damageFields.querySelector('[name="attackDice"]').value = detail.dice
              damageFields.querySelector('[name="attackBonus"]').value = detail.bonus
              damageFields.querySelector('[name="attackMaximum"]').checked = detail.maximum
            }
            refresh()
          }),
        )

        // Choix direct d'un niveau d'avantage : les modificateurs sont remis à zéro
        levels.forEach((input) =>
          input.addEventListener("change", () => {
            bonusElements.forEach((element) => element.setAttribute("aria-pressed", "false"))
            selectedModifiersInput.value = ""
            refresh()
          }),
        )

        // Modificateur coupé : son texte complet en infobulle, à la souris comme au clavier. Mesuré au survol : la fenêtre n'a pas encore
        // sa largeur à ce stade du rendu. L'événement pointerover précède le pointerenter sur lequel Foundry lit l'infobulle
        bonusElements.forEach((element) => {
          const updateTooltip = () => {
            const texts = Array.from(element.children)
            if (texts.some((text) => text.scrollWidth > text.clientWidth)) element.dataset.tooltipText = texts.map((text) => text.textContent).join(" · ")
            else delete element.dataset.tooltipText
          }
          element.addEventListener("pointerover", updateTooltip)
          element.addEventListener("focus", () => {
            updateTooltip()
            if (element.dataset.tooltipText && element.matches(":focus-visible")) game.tooltip.activate(element)
          })
          element.addEventListener("blur", () => game.tooltip.deactivate())
        })

        // Chaque modificateur choisi monte d'un niveau, à partir de l'avantage initial
        bonusElements.forEach((element) => {
          element.addEventListener("click", () => {
            element.setAttribute("aria-pressed", String(element.getAttribute("aria-pressed") !== "true"))
            const selected = Array.from(bonusElements).filter((bonus) => bonus.getAttribute("aria-pressed") === "true")
            selectedModifiersInput.value = selected.map((bonus) => bonus.dataset.modifier).join(", ")
            const level = Math.min(avantages + selected.length, 5)
            levels.forEach((input) => (input.checked = parseInt(input.value, 10) === level))
            refresh()
          })
        })
      },
    })

    // If the user cancels the dialog, exit
    if (rollContext === null) return
    if (SYSTEM.debug) console.debug("rollContext", rollContext)

    /* Exemple of rollContext : modificateur correspond à l'adversité, selectedModifiers correspond aux modificateurs sélectionnés, initialAvantages correspond à l'avantage initial (utile pour une macro)
      avantages correspond au niveau d'avantage (1, 2, 3, 4, 5), selectAvantages correspond au label de l'avantage sélectionné
    "modificateur": "-3",
    "selectedModifiers": "",
    "initialAvantages": "3",
    "avantages": "normal",
    "selectAvantages": "Normal",
    "visibility": "publicroll"
    */

    // Treshold is used for a save or a weapon roll
    let treshold
    const bonuses = []
    if (options.rollType === ROLL_TYPE.SAVE || options.rollType === ROLL_TYPE.WEAPON) {
      const modificateur = rollContext.modificateur === "" ? 0 : parseInt(rollContext.modificateur, 10)
      // The Opponent's malus hidden from the players (setting "displayOpponentMalus" off) still applies
      const isDisadvantage = ["desavantage", "doubleDesavantage"].includes(rollContext.avantages)
      if (ambitious && isDisadvantage) bonuses.push({ label: ambitious.name, value: SYSTEM.AMBITIOUS_BONUS })
      if (getHitModifier()) bonuses.push({ label: options.weapon.name, value: getHitModifier() })
      treshold = options.rollValue + modificateur + (parseInt(targetMalus, 10) || 0) + bonuses.reduce((sum, { value }) => sum + value, 0)
    }

    // Formula for a save roll, a weapon roll
    if (options.rollType === ROLL_TYPE.SAVE || options.rollType === ROLL_TYPE.WEAPON) {
      let dice = "1d20"
      switch (rollContext.avantages) {
        case "avantage":
          dice = "2d20kl"
          break
        case "desavantage":
          dice = "2d20kh"
          break
        case "doubleAvantage":
          dice = "3d20kl"
          break
        case "doubleDesavantage":
          dice = "3d20kh"
          break
      }
      formula = `${dice}`
    }

    // Formula for a resource roll or a material roll
    if (options.rollType === ROLL_TYPE.RESOURCE || options.rollType === ROLL_TYPE.MATERIAL || options.rollType === ROLL_TYPE.SANITY) {
      let dice = formula
      switch (rollContext.avantages) {
        case "avantage":
          dice = `2${dice}kh`
          break
        case "desavantage":
          dice = `2${dice}kl`
          break
        case "doubleAvantage":
          dice = `3${dice}kh`
          break
        case "doubleDesavantage":
          dice = `3${dice}kl`
          break
      }
      formula = `${dice}`
    }

    // Formula for a damage roll
    if (options.rollType === ROLL_TYPE.DAMAGE) {
      formula = damageDice
    }

    // Formula for an attack roll
    if (options.rollType === ROLL_TYPE.ATTACK) {
      formula = damageDice
    }

    // Dégâts de l'attaque déclarée, tels que choisis dans la fenêtre
    let attackDetail
    if (rollContext.attack) {
      attackDetail = {
        dice: rollContext.attackDice,
        bonus: parseInt(rollContext.attackBonus, 10) || 0,
        maximum: "attackMaximum" in rollContext,
        doubled: "attackDoubled" in rollContext,
        armorEffect: declaredAttack.detail.armorEffect,
      }
    }

    const rollData = {
      type: options.rollType,
      target: options.rollTarget,
      value: options.rollValue,
      treshold: treshold,
      actorId: options.actorId,
      actorUuid: options.actorUuid,
      actorName: options.actorName,
      actorImage: options.actorImage,
      targetInfo,
      targetsCount: options.isDefense ? 1 : game.user.targets.size,
      rollMode: rollContext.visibility,
      hasTarget: options.hasTarget,
      targetName,
      targetArmor,
      targetMalus,
      itemName: options.itemName ? options.itemName : undefined,
      advantages: options.advantages,
      disadvantages: options.disadvantages,
      bonuses,
      attackDetail,
      ...rollContext,
    }

    if (SYSTEM.debug) console.debug("rollData", rollData)

    /**
     * A hook event that fires before the roll is made.
     * @function cthack.preRoll
     * @memberof hookEvents
     * @param {Object} options          Options for the roll.
     * @param {Object} rollData         All data related to the roll.
     * @returns {boolean}               Explicitly return `false` to prevent roll to be made.
     */
    if (Hooks.call("cthack.preRoll", options, rollData) === false) return

    const roll = new this(formula, {}, rollData)

    await roll.evaluate()

    let resultType
    // Attaque, ou défense contre un Opposant : un 1 naturel est une réussite critique, un 20 naturel un échec critique, quel que soit le seuil
    let critical = ""
    if (options.rollType === ROLL_TYPE.SAVE || options.rollType === ROLL_TYPE.WEAPON) {
      resultType = roll.total <= treshold ? "success" : "failure"
      if (rollContext.attack || options.isDefense) {
        // La formule ne contient que le d20 : le total est le dé conservé
        if (roll.total === 1) critical = resultType = "success"
        else if (roll.total === 20) critical = resultType = "failure"
      }
    } else if (options.rollType === ROLL_TYPE.RESOURCE) {
      resultType = roll.total === 1 || roll.total === 2 ? "failure" : "success"
    } else if (options.rollType === ROLL_TYPE.MATERIAL) {
      resultType = roll.total === 1 || roll.total === 2 ? "failure" : "success"
    } else if (options.rollType === ROLL_TYPE.SANITY) {
      resultType = roll.total === 1 || roll.total === 2 ? "failure" : "success"
    }

    // Armor of the target is taking into account
    let realDamage
    if (options.rollType === ROLL_TYPE.DAMAGE) {
      realDamage = Math.max(0, roll.total - parseInt(targetArmor, 10))
    }

    if (SYSTEM.debug) console.debug("roll", roll)
    roll.options.resultType = resultType
    roll.options.critical = critical
    roll.options.treshold = treshold
    roll.options.introText = roll._createIntroText()
    roll.options.introTextTooltip = roll._createIntroTextTooltip()
    roll.options.realDamage = realDamage

    /**
     * A hook event that fires after the roll has been made.
     * @function CTHACK.Roll
     * @memberof hookEvents
     * @param {Object} options          Options for the roll.
     * @param {Object} rollData         All data related to the roll.
      @param {CtHackRoll} roll        The resulting roll.
     * @returns {boolean}               Explicitly return `false` to prevent roll to be made.
     */
    if (Hooks.call("cthack.Roll", options, rollData, roll) === false) return

    return roll
  }

  /**
   * The header of the roll dialog : the kind of roll and the name of what is rolled.
   * @param {Object} options The options of the prompt.
   * @returns {{kind: string, name: string}}
   */
  static _getDialogHeader(options) {
    const label = (key) => game.i18n.localize(key)
    const target = options.rollTarget
    switch (options.rollType) {
      case ROLL_TYPE.SAVE:
        return { kind: label("CTHACK.Label.sauvegarde"), name: label(`CTHACK.Character.saves.${target}`) }
      case ROLL_TYPE.WEAPON:
        return { kind: `${label("CTHACK.Card.attack")} · ${label(`CTHACK.Character.saves.${target}`)}`, name: options.itemName ?? "" }
      case ROLL_TYPE.RESOURCE:
        return {
          kind: label("CTHACK.Label.ressource"),
          name: target === "miscellaneous" ? game.settings.get("cthack", "MiscellaneousResource") : label(`CTHACK.Character.resources.${target}`),
        }
      case ROLL_TYPE.DAMAGE:
        return { kind: label("CTHACK.Label.degats"), name: label(target === "armedDamage" ? "CTHACK.Card.attackArmed" : "CTHACK.Card.attackUnarmed") }
      case ROLL_TYPE.ATTACK:
        return { kind: `${label("CTHACK.Card.attack")} · ${options.actorName}`, name: target }
      case ROLL_TYPE.MATERIAL:
        return { kind: label("CTHACK.Label.material"), name: target }
      case ROLL_TYPE.SANITY:
        return { kind: label("CTHACK.Label.sanity"), name: target }
      default:
        return { kind: "", name: label("CTHACK.Dialog.titleStandard") }
    }
  }

  /**
   * Creates the title of the Prompt Dialog based on the given type.
   *
   * @param {string} type The type of the roll.
   * @param {string} target The target of the roll.
   * @returns {string} The generated title.
   */
  static createTitle(options = {}) {
    switch (options.rollType) {
      case ROLL_TYPE.SAVE:
        return `${game.i18n.localize("CTHACK.Dialog.titleSave")} : ${game.i18n.localize(`CTHACK.Character.saves.${options.rollTarget}`)}`
      case ROLL_TYPE.WEAPON:
        return `${game.i18n.localize("CTHACK.Dialog.titleWeapon")} : ${options.itemName} (${game.i18n.localize(`CTHACK.Character.saves.${options.rollTarget}`)})`
      case ROLL_TYPE.RESOURCE:
        if (options.rollTarget !== "miscellaneous")
          return `${game.i18n.localize("CTHACK.Dialog.titleResource")} : ${game.i18n.localize(`CTHACK.Character.resources.${options.rollTarget}`)}`
        else {
          const resourceName = game.settings.get("cthack", "MiscellaneousResource")
          return `${game.i18n.localize("CTHACK.Dialog.titleResource")} : ${resourceName}`
        }
      case ROLL_TYPE.DAMAGE:
        return `${game.i18n.localize("CTHACK.Dialog.titleDamage")} : ${game.i18n.localize(`CTHACK.Character.damage.${options.rollTarget}`)}`
      case ROLL_TYPE.ATTACK:
        return `${game.i18n.localize("CTHACK.Dialog.titleAttack")} : ${options.rollTarget}`
      case ROLL_TYPE.MATERIAL:
        return `${game.i18n.localize("CTHACK.Dialog.titleMaterial")} : ${options.rollTarget}`
      case ROLL_TYPE.SANITY:
        return `${game.i18n.localize("CTHACK.Dialog.titleSanity")} : ${options.rollTarget}`
      default:
        return game.i18n.localize("CTHACK.Dialog.titleStandard")
    }
  }

  /** @override */ async render(chatOptions = {}) {
    // The legacy card template exposes contextual details even when it masks the total.
    // Use Foundry's private roll context and template whenever the roll is hidden.
    if (chatOptions.isPrivate) return super.render({ ...chatOptions, template: Roll.CHAT_TEMPLATE })
    const chatData = await this._getChatCardData(false)
    return await foundry.applications.handlebars.renderTemplate(this.constructor.CHAT_TEMPLATE, chatData)
  }

  /**
   * Generates the data required for rendering a roll chat card.
   *
   * @param {boolean} isPrivate Indicates if the chat card is private.
   * @returns {Promise<Object>} A promise that resolves to an object containing the chat card data.
   * @property {Array<string>} css - CSS classes for the chat card.
   * @property {Object} data - The data associated with the roll.
   * @property {number} diceTotal - The total value of the dice rolled.
   * @property {boolean} isGM - Indicates if the user is a Game Master.
   * @property {string} formula - The formula used for the roll.
   * @property {number} total - The total result of the roll.
   * @property {boolean} isSave - Indicates if the roll is a saving throw.
   * @property {boolean} isResource - Indicates if the roll is related to a resource.
   * @property {boolean} isDamage - Indicates if the roll is for damage.
   * @property {boolean} isMaterial - Indicates if the roll is for material.
   * @property {boolean} isFailure - Indicates if the roll is a failure.
   * @property {Array} avantages - Advantages associated with the roll.
   * @property {string} actorId - The ID of the actor performing the roll.
   * @property {string} actingCharName - The name of the character performing the roll.
   * @property {string} actingCharImg - The image of the character performing the roll.
   * @property {string} introText - Introductory text for the roll.
   * @property {string} introTextTooltip - Tooltip for the introductory text.
   * @property {string} resultType - The type of result (e.g., success, failure).
   * @property {boolean} hasTarget - Indicates if the roll has a target.
   * @property {string} targetName - The name of the target.
   * @property {number} targetArmor - The armor value of the target.
   * @property {number} realDamage - The real damage dealt.
   * @property {boolean} isPrivate - Indicates if the chat card is private.
   * @property {string} cssClass - The combined CSS classes as a single string.
   * @property {string} tooltip - The tooltip text for the chat card.
   */
  async _getChatCardData(isPrivate) {
    const cardData = {
      css: [SYSTEM.id, "dice-roll"],
      data: this.data,
      diceTotal: this.dice.reduce((t, d) => t + d.total, 0),
      isGM: game.user.isGM,
      formula: this.formula,
      total: this.total,
      isSave: this.isSave,
      isWeapon: this.isWeapon,
      isResource: this.isResource,
      isMaterial: this.isMaterial,
      isSanity: this.isSanity,
      isDamage: this.isDamage,
      isFailure: this.isFailure,
      avantages: this.avantages,
      actorId: this.actorId,
      actingCharName: this.actorName,
      actingCharImg: this.actorImage,
      introText: this.introText,
      introTextTooltip: this.introTextTooltip,
      resultType: this.resultType,
      hasTarget: this.hasTarget,
      targetName: this.targetName,
      targetArmor: this.targetArmor,
      realDamage: this.realDamage,
      isPrivate: isPrivate,
    }
    cardData.cssClass = cardData.css.join(" ")
    cardData.tooltip = isPrivate ? "" : await this.getTooltip()
    return cardData
  }

  /**
   * Converts the roll result to a chat card : a chat message of type "card".
   *
   * @param {Object} [messageData={}] Additional data to include in the message. Its system data is merged into the card data.
   * @param {Object} options Options for message creation.
   * @param {string} options.messageMode The mode of the roll (e.g., public, private).
   * @param {boolean} [options.create=true] Whether to create the message.
   * @returns {Promise<ChatMessage|Object>} The created message, or its data.
   */
  async toMessage(messageData = {}, { messageMode, create = true } = {}) {
    const actor = this._getActor()
    const { system = {}, ...rest } = messageData
    return super.toMessage(
      {
        speaker: ChatMessage.getSpeaker({ actor, token: actor?.token, scene: canvas.scene }),
        type: "card",
        // Un contenu avec un élément empêche le cœur de rendre les jets : la carte est rendue par CtHackChatMessage
        content: '<div class="cthack-card"></div>',
        system: foundry.utils.mergeObject(this._getCardData(actor), system, { inplace: false }),
        ...rest,
      },
      { messageMode, create },
    )
  }

  /**
   * The actor who made the roll.
   * @returns {Actor|undefined}
   */
  _getActor() {
    return (this.options.actorUuid && fromUuidSync(this.options.actorUuid)) || game.actors.get(this.actorId)
  }

  /**
   * The label of the roll : the save, the resource, the damage, the attack or the item.
   * @returns {string}
   */
  _getCardLabel() {
    switch (this.type) {
      case ROLL_TYPE.SAVE:
      case ROLL_TYPE.WEAPON:
        return game.i18n.localize(`CTHACK.Character.saves.${this.target}`)
      case ROLL_TYPE.RESOURCE:
        if (this.target === "miscellaneous") return game.settings.get("cthack", "MiscellaneousResource")
        return game.i18n.localize(`CTHACK.Character.resources.${this.target}`)
      case ROLL_TYPE.DAMAGE:
        return game.i18n.localize(`CTHACK.Character.damage.${this.target}`)
      default:
        return this.target ?? ""
    }
  }

  /**
   * The data of the chat card (system data of the chat message of type "card").
   * @param {Actor} [actor] The actor who made the roll.
   * @returns {Object}
   */
  _getCardData(actor) {
    const target = this.options.targetInfo ?? null
    const data = {
      rollType: this.type,
      label: this._getCardLabel(),
      itemName: this.itemName ?? "",
      actor: actor ? CthackUtils.getActorInfo(actor) : { name: this.actorName ?? "", img: this.actorImage ?? "" },
      target,
      targetsCount: this.options.targetsCount ?? 0,
      advantage: this.avantages ?? "",
      // Les causes ne sont rappelées que si le jet est fait avec un Avantage ou un Désavantage
      advantages: ["avantage", "doubleAvantage"].includes(this.avantages) ? (this.options.advantages ?? []) : [],
      disadvantages: ["desavantage", "doubleDesavantage"].includes(this.avantages) ? (this.options.disadvantages ?? []) : [],
      result: this.resultType ?? "",
      critical: this.options.critical ?? "",
    }
    if (this.isSave || this.isWeapon) {
      const hiddenMalus = parseInt(this.options.targetMalus, 10) || 0
      data.check = {
        base: this.value,
        adversity: parseInt(this.modificateur, 10) || 0,
        threshold: this.treshold,
        hiddenMalus: hiddenMalus || null,
        bonuses: this.options.bonuses ?? [],
        modifiers: this.selectedModifiers ? this.selectedModifiers.split(", ").filter(Boolean) : [],
      }
    }
    if (this.isResource) data.check = { modifiers: this.selectedModifiers ? this.selectedModifiers.split(", ").filter(Boolean) : [] }
    if (this.isDamage || this.type === ROLL_TYPE.ATTACK) {
      const side = this.isDamage ? "character" : "opponent"
      data.damage = CtHackRoll.computeDamage(this, { side, source: this._getCardLabel(), target })
    }
    return data
  }

  /**
   * The damage dealt by a damage roll, taking into account the armor of the victim : an opponent hit by a character, or a character hit by an opponent.
   * @param {Roll} roll The evaluated damage roll.
   * @param {Object} options
   * @param {"character"|"opponent"} options.side Who deals the damage.
   * @param {string} options.source The name of the damage or of the attack.
   * @param {Object|null} options.target The target data of the card.
   * @param {boolean} [options.isCritical] A natural 1 of the character who hits, or a natural 20 of the one who is hit : the damage is doubled, before the armor.
   * @param {boolean} [options.isDoubled] The player doubles the damage (Surprise Attack) : four times the damage with a critical.
   * @param {number} [options.bonus] Added to the result of the dice, then multiplied with it.
   * @param {"normal"|"double"|"ignore"} [options.armorEffect] How the armor of the victim applies.
   * @returns {Object} The damage data of the card.
   */
  static computeDamage(roll, { side, source, target, isCritical = false, isDoubled = false, bonus = 0, armorEffect = "normal" }) {
    const multiplier = (isCritical ? 2 : 1) * (isDoubled ? 2 : 1)
    let armor = 0
    if (side === "character" && target?.type === "opponent") armor = target.armor ?? 0
    // Armure du personnage blessé : sa meilleure protection portée et son bonus temporaire, lus au moment des dégâts
    else if (side === "opponent" && target?.type === "character") armor = fromUuidSync(target.uuid)?.system.armor ?? 0
    const isArmorIgnored = armorEffect === "ignore" && armor > 0
    if (armorEffect === "double") armor *= 2
    else if (armorEffect === "ignore") armor = 0
    return {
      side,
      source,
      formula: roll.formula,
      total: roll.total,
      multiplier,
      bonus,
      armor,
      armorEffect: armor > 0 || isArmorIgnored ? armorEffect : "normal",
      real: Math.max(0, (roll.total + bonus) * multiplier - armor),
      applied: false,
      hpBefore: null,
      hpAfter: null,
    }
  }

  // Used in the avantages select : convert the selected value to the corresponding string
  static _convertAvantages(value) {
    if (value <= 1) return game.i18n.localize("CTHACK.Roll.doubleDesavantage")
    else if (value >= 5) return game.i18n.localize("CTHACK.Roll.doubleAvantage")
    else if (value === 2) return game.i18n.localize("CTHACK.Roll.desavantage")
    else if (value === 3) return game.i18n.localize("CTHACK.Roll.normal")
    else if (value === 4) return game.i18n.localize("CTHACK.Roll.avantage")
  }

  /**
   * Adjusts the given advantage with a new advantage.
   * @param {string} avantage The current advantage : =, +, ++, -, --
   * @returns {string}
   */
  static addAdvantage(avantage) {
    const advantageMap = { "--": "-", "-": "=", "=": "+", "+": "++", "++": "++" }
    return advantageMap[avantage] || avantage
  }

  /**
   * Adjusts the given advantage with a new disadvantage.
   *
   * @param {string} avantage - The current advantage level, which can be one of "++", "+", "=", "-", or "--".
   * @returns {string} - The adjusted disadvantage level. If the input is not one of the predefined levels, it returns the input as is.
   */
  static addDisadvantage(avantage) {
    const disadvantageMap = {
      "++": "+",
      "+": "=",
      "=": "-",
      "-": "--",
      "--": "--",
    }
    return disadvantageMap[avantage] || avantage
  }
}
