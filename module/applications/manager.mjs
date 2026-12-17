const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api
import { SYSTEM } from "../config/system.mjs"
import CtHackCharacterDetails from "./character-details.mjs"
import { createDieMenu, getDieMenuItems } from "./die-menu.mjs"

/** Width of the normal display. The compact one takes the width of its content. */
const NORMAL_WIDTH = 1300

/**
 * An application for managing the players of the game, with a normal and a compact display.
 * @extends ApplicationV2
 * @mixes HandlebarsApplication
 */
export default class CtHackManager extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(options = {}) {
    super()
    Hooks.on("updateSetting", () => game.system.applicationManager.render(false))
    Hooks.on("updateActor", () => game.system.applicationManager.render(false))
    Hooks.on("renderPlayers", () => game.system.applicationManager.render(false))
    // Conditions, and saves lowered by their effects
    const refresh = foundry.utils.debounce(() => this.render(), 100)
    for (const name of ["createItem", "updateItem", "deleteItem", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
      Hooks.on(name, (document) => {
        if (document.parent?.documentName === "Actor") refresh()
      })
    }
  }

  /**
   * Window of the equipment, abilities, magic and conditions of a character.
   * @type {CtHackCharacterDetails|null}
   */
  #details = null

  /**
   * Display of the last render, to resize the window when it changes.
   * @type {boolean|null}
   */
  #wasCompact = null

  /** @type {boolean} Is the window displayed in its compact form? Kept for each user. */
  get isCompact() {
    return game.settings.get("cthack", "gmManagerCompact")
  }

  static DEFAULT_OPTIONS = {
    id: "cthack-application-manager",
    classes: ["themed", "theme-dark"],
    window: {
      contentClasses: ["cthack", "gm-manager"],
      title: "CTHACK.Manager.Title",
      resizable: true,
    },
    position: {
      top: 100,
      left: 120,
      width: NORMAL_WIDTH,
      height: "auto",
    },
    actions: {
      resourceAll: CtHackManager.#onResourceAll,
      resourceOne: CtHackManager.#onResourceOne,
      saveAll: CtHackManager.#onSaveAll,
      saveOne: CtHackManager.#onSaveOne,
      toggleCompact: CtHackManager.#onToggleCompact,
      toggleDetails: CtHackManager.#onToggleDetails,
      toggleFortune: CtHackManager.#onToggleFortune,
      adjustHp: CtHackManager.#onAdjustHp,
    },
  }

  /** @override */
  static PARTS = {
    main: {
      template: "systems/cthack/templates/manager.hbs",
    },
  }

  /* -------------------------------------------- */
  /*  Rendering                                   */
  /* -------------------------------------------- */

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
  _configureRenderOptions(options) {
    super._configureRenderOptions(options)
    const compact = this.isCompact
    if (!options.isFirstRender && compact === this.#wasCompact) return
    options.position = Object.assign(options.position ?? {}, { width: compact ? "auto" : NORMAL_WIDTH, height: "auto" })
    this.#wasCompact = compact
  }

  /** @override */
  async _prepareContext(_options = {}) {
    const columns = this._prepareColumns()
    return {
      compact: this.isCompact,
      columns,
      players: game.users.filter((u) => u.hasPlayerOwner && u.active).map((user) => this._preparePlayer(user, columns)),
      emptySpan: columns.length + 2,
    }
  }

  /**
   * Columns after the names, which depend on the world settings. The icons replace the labels in the compact display.
   * @returns {object[]}
   */
  _prepareColumns() {
    const misc = game.settings.get("cthack", "MiscellaneousResource")
    const healthDisplay = game.settings.get("cthack", "HealthDisplay")
    const wealth = game.settings.get("cthack", "Wealth")
    const resource = (key, label, icon) => ({ type: "resource", key, label: game.i18n.localize(label), icon, die: key, actionAll: "resourceAll", actionOne: "resourceOne" })

    const columns = [resource("flashlights", "CTHACK.FlashLights", "fa-fire"), resource("smokes", "CTHACK.Smokes", "fa-smoking"), resource("sanity", "CTHACK.Sanity", "fa-brain")]
    // A fixed wealth is not rolled
    if (wealth === "resource") columns.push(resource("wealthDice", "CTHACK.Wealth", "fa-coins"))
    else if (wealth === "fixed") columns.push({ type: "fixed", key: "wealthDice", label: game.i18n.localize("CTHACK.Wealth"), icon: "fa-coins", die: "wealthDice" })
    if (misc !== "") columns.push(resource("miscellaneous", misc, "fa-dice"))
    if (healthDisplay !== "hp") columns.push(resource("hitDice", "CTHACK.HitDice", "fa-heart-pulse"))
    if (healthDisplay !== "hd") columns.push({ type: "hp", label: game.i18n.localize("CTHACK.HitPoints"), icon: "fa-heart" })
    if (game.settings.get("cthack", "Adrenaline")) columns.push({ type: "fortune", label: game.i18n.localize("CTHACK.Manager.Fortune"), icon: "fa-clover" })
    for (const [key, { label }] of Object.entries(SYSTEM.SAVES)) {
      const abbr = game.i18n.localize(`CTHACK.Save${key.capitalize()}Abbr`)
      columns.push({ type: "save", key, label: game.i18n.localize(label), abbr, actionAll: "saveAll", actionOne: "saveOne" })
    }
    return columns
  }

  /**
   * Line of a player.
   * @param {User} user
   * @param {object[]} columns
   * @returns {object}
   */
  _preparePlayer(user, columns) {
    const { id, name, character } = user
    if (!character) return { id, name }

    const { attributes, saves, hp, occupation, skills, infos, hasOutOfActionDisadvantage } = character.system
    const faces = (die) => Number(String(die ?? "").replace("d", ""))
    const cells = columns.map((column) => {
      switch (column.type) {
        case "save":
          return { ...column, value: saves[column.key].value }
        case "hp":
          return { ...column, value: hp.value, max: hp.max > 0 ? ` / ${hp.max}` : "" }
        case "fortune":
          return { ...column, tokens: [1, 2].map((id) => ({ id, value: attributes[`adrenaline${id}`].value, label: `CTHACK.Adrenaline${id}` })) }
        default: {
          const { value, max } = attributes[column.key]
          // A resource below its maximum shows it, as on the sheet
          const isLost = column.type === "resource" && faces(value) < faces(max)
          return { ...column, value: value || "—", max: isLost ? `max ${max}` : "" }
        }
      }
    })

    const occupationAndSkills = [occupation, skills].filter(Boolean).join(" · ")
    const tooltip = [this.isCompact ? "" : foundry.utils.escapeHTML(occupationAndSkills), infos, game.i18n.localize("CTHACK.Manager.OpenSheet")]
    return {
      id,
      name,
      character,
      cells,
      occupation: occupationAndSkills,
      tooltip: tooltip.filter(Boolean).join("<br/>"),
      hasDisadvantage: hasOutOfActionDisadvantage,
      conditions: character.itemTypes.definition.length,
    }
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options)
    const { element } = this
    element.addEventListener("dblclick", (event) => {
      if (event.target.closest("td.character")) this.#getCharacter(event.target)?.sheet.render({ force: true })
    })

    if (!game.user.isGM) return
    createDieMenu(element, (target) => getDieMenuItems(this.#getCharacter(target), target))
    this.#allowDrop(element, (target) => this.#getCharacter(target), ".character-resume")
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options)
    const { icon, label } = this.#getToggle()
    const button = this.element.querySelector('.window-header [data-action="toggleCompact"]')
    button.className = `header-control ${icon} icon`
    button.setAttribute("aria-label", game.i18n.localize(label))
  }

  /** @override */
  _onClose(options) {
    super._onClose(options)
    this.#details?.close()
  }

  /**
   * Character of the line of an element.
   * @param {HTMLElement} target
   * @returns {CtHackActor|undefined}
   */
  #getCharacter(target) {
    return game.actors.get(target.closest(".character-resume")?.dataset.characterId)
  }

  /**
   * Place of the details: on a side of the window, at the height of the line, or below it when the screen is too narrow.
   * @param {HTMLElement} button The button of the line
   * @returns {{left: number, top: number}}
   */
  #getDetailsPosition(button) {
    const gap = 8
    const { left, right, bottom } = this.element.getBoundingClientRect()
    const { width } = this.#details.position
    const top = button.getBoundingClientRect().top - gap
    if (right + gap + width <= window.innerWidth) return { left: right + gap, top }
    if (left - gap - width >= 0) return { left: left - gap - width, top }
    return { left: right - width, top: bottom + gap }
  }

  /**
   * Add to a character the items dropped on an element, without its sheet.
   * @param {HTMLElement} element Element of an application
   * @param {(target: HTMLElement) => CtHackActor|undefined} getActor The character receiving the items dropped on a target
   * @param {string} selector CSS selector of the highlighted zone
   */
  #allowDrop(element, getActor, selector) {
    const highlight = (zone) => {
      for (const other of element.querySelectorAll(".is-drop-target")) if (other !== zone) other.classList.remove("is-drop-target")
      zone?.classList.add("is-drop-target")
    }
    element.addEventListener("dragover", (event) => {
      if (!getActor(event.target)) return highlight(null)
      event.preventDefault()
      highlight(event.target.closest(selector))
    })
    element.addEventListener("dragleave", (event) => {
      if (!element.contains(event.relatedTarget)) highlight(null)
    })
    element.addEventListener("drop", async (event) => {
      highlight(null)
      const actor = getActor(event.target)
      const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event)
      if (!actor || data.type !== "Item") return
      event.preventDefault()
      const item = await Item.implementation.fromDropData(data)
      if (!item || item.parent === actor) return
      const created = await actor.addItem(item.toObject())
      if (created) ui.notifications.info(game.i18n.format("CTHACK.Manager.ItemAdded", { name: item.name, actor: actor.name }))
    })
  }

  /* -------------------------------------------- */
  /*  Actions                                     */
  /* -------------------------------------------- */

  static async #onResourceAll(event, target) {
    CtHackManager.askRollForAll("resource", target.dataset.resource)
  }

  static async #onSaveAll(event, target) {
    CtHackManager.askRollForAll("save", target.dataset.save)
  }

  static #onResourceOne(event, target) {
    const { userId, characterName } = target.closest(".character-resume").dataset
    CtHackManager.askRollForOne("resource", target.dataset.resource, userId, characterName)
  }

  static async #onSaveOne(event, target) {
    const { userId, characterName } = target.closest(".character-resume").dataset
    CtHackManager.askRollForOne("save", target.dataset.save, userId, characterName)
  }

  /** Give a Fortune token of the character to the other side: from the player to the GM, or back. */
  static async #onToggleFortune(event, target) {
    const actor = this.#getCharacter(target)
    if (!actor) return
    const path = `system.attributes.adrenaline${target.dataset.token}.value`
    await actor.update({ [path]: foundry.utils.getProperty(actor, path) === "pj" ? "mj" : "pj" })
  }

  /** Remove or add a hit point, without going below 0 or beyond the maximum. */
  static async #onAdjustHp(event, target) {
    const actor = this.#getCharacter(target)
    if (!actor) return
    const { value, max } = actor.system.hp
    const delta = Number(target.dataset.delta)
    if (delta > 0 && value >= max) return
    await actor.update({ "system.hp.value": Math.max(0, value + delta) })
  }

  /** Change the display, normal or compact. */
  static async #onToggleCompact() {
    await game.settings.set("cthack", "gmManagerCompact", !this.isCompact)
    this.render()
  }

  /** Open the details of a character beside the window, or close them. */
  static async #onToggleDetails(event, target) {
    const actor = this.#getCharacter(target)
    if (!actor || !game.user.isGM) return
    const isOpen = this.#details?.rendered && this.#details.actor === actor
    await this.#details?.close()
    this.#details = null
    if (isOpen) return

    this.#details = new CtHackCharacterDetails({ actor })
    await this.#details.render({ force: true, position: this.#getDetailsPosition(target) })
    this.#allowDrop(this.#details.element, () => actor, ".window-content")
  }

  static async askRollForAll(type, value, title = null, avantage = null) {
    let text

    if (type === "save") text = game.i18n.format("CHAT.AskRollForAll", { resource: game.i18n.localize(SYSTEM.SAVES[value].label) })
    else {
      let label
      if (value === "miscellaneous") {
        label = game.settings.get("cthack", "MiscellaneousResource")
      } else {
        label = game.i18n.localize(SYSTEM.RESOURCES[value].label)
      }
      text = game.i18n.format("CHAT.AskRollForAll", { resource: label })
    }

    if (avantage) {
      switch (avantage) {
        case "++":
          text += ` ${game.i18n.localize("CTHACK.DoubleAdvantage")}`
          break
        case "+":
          text += ` ${game.i18n.localize("CTHACK.Advantage")}`
          break
        case "-":
          text += ` ${game.i18n.localize("CTHACK.Disadvantage")}`
          break
        case "--":
          text += ` ${game.i18n.localize("CTHACK.DoubleDisadvantage")}`
          break
        default:
          break
      }
    }
    ChatMessage.create({
      user: game.user.id,
      content: await foundry.applications.handlebars.renderTemplate(`systems/cthack/templates/chat/ask-roll.hbs`, {
        title: title !== null ? title : "",
        text: text,
        rollType: type,
        value: value,
        avantage: avantage,
      }),
      flags: { cthack: { typeMessage: "askRoll" } },
    })
  }

  static async askRollForOne(type, value, recipient, name) {
    let label
    if (type === "resource" && value === "miscellaneous") {
      label = game.settings.get("cthack", "MiscellaneousResource")
    } else label = game.i18n.localize(`CTHACK.Manager.${value}`)
    const text = game.i18n.format("CHAT.AskRollIndividual", { resource: label, name: name })

    game.socket.emit(`system.${SYSTEM.id}`, {
      msg: "askRoll",
      data: {
        userId: recipient,
      },
    })

    ChatMessage.create({
      user: game.user.id,
      content: await foundry.applications.handlebars.renderTemplate(`systems/cthack/templates/chat/ask-roll.hbs`, {
        text: text,
        rollType: type,
        value: value,
      }),
      whisper: [recipient],
      flags: { cthack: { typeMessage: "askRoll" } },
    })
  }
}
