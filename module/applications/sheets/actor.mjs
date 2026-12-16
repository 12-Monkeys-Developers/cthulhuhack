import { CtHackDocumentSheetMixin } from "../api/_module.mjs"
import { SearchChat } from "../research.mjs"

const { sheets, ux } = foundry.applications

export default class CtHackActorSheet extends CtHackDocumentSheetMixin(sheets.ActorSheetV2) {
  /**
   * Different sheet modes.
   * @enum {number}
   */
  static SHEET_MODES = Object.freeze({
    EDIT: 0,
    PLAY: 1,
  })

  /**
   * The current sheet mode.
   * @type {number}
   */
  _sheetMode = this.constructor.SHEET_MODES.PLAY

  /**
   * Is this sheet in Play Mode?
   * @returns {boolean}
   */
  get isPlayMode() {
    return this._sheetMode === CtHackActorSheet.SHEET_MODES.PLAY
  }

  /**
   * Is this sheet in Edit Mode?
   * @returns {boolean}
   */
  get isEditMode() {
    return this._sheetMode === CtHackActorSheet.SHEET_MODES.EDIT
  }

  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    classes: ["actor"],
    position: {
      width: 600,
      height: 500,
    },
    form: {
      submitOnChange: true,
    },
    actions: {
      editImage: CtHackActorSheet.#onEditImage,
      shareImage: CtHackActorSheet.#onShareImage,
      adjustHp: CtHackActorSheet.#onAdjustHp,
      useAbility: CtHackActorSheet.#onUseAbility,
      searchName: {
        handler: CtHackActorSheet.#onSearchName,
        buttons: [2],
      },
    },
  }

  /**
   * Parts not refreshed because a text was being written in them.
   * @type {Set<string>}
   */
  #skippedParts = new Set()

  /**
   * Do not refresh a part whose text editor is open : it would be replaced and the text being written lost, for example when the
   * character takes damage meanwhile. The part is refreshed when the editor closes.
   * @override
   */
  _configureRenderOptions(options) {
    super._configureRenderOptions(options)
    if (options.isFirstRender) return
    options.parts = options.parts.filter((partId) => {
      const isWriting = !!this.parts[partId]?.querySelector("prose-mirror[open]")
      if (isWriting) this.#skippedParts.add(partId)
      return !isWriting
    })
  }

  /** @override */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options)
    this.#skippedParts.clear()
    // A click on a die or a button of an item line does not open its description
    this.element.addEventListener("click", (event) => {
      if (event.target.closest("summary :is([data-action], [data-die])")) event.preventDefault()
    })
    this.element.addEventListener("close", (event) => {
      if (event.target.tagName !== "PROSE-MIRROR" || !this.#skippedParts.size) return
      const parts = [...this.#skippedParts]
      this.#skippedParts.clear()
      this.render({ parts })
    })
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options)
    this._renderModeToggle(this.element)
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)

    Object.assign(context, {
      fields: this.document.schema.fields,
      systemFields: this.document.system.schema.fields,
      systemSource: this.document.system._source,
      actor: this.document,
      system: this.document.system,
      source: this.document.toObject(),
      hasImage: this.document.hasImage,
      diceValues: SYSTEM.DICE_VALUES,
      diceMaxValues: SYSTEM.DICE_MAX_VALUES,
      diceDamageValues: SYSTEM.DICE_DAMAGE_VALUES,
      unlocked: this.isEditMode,
      locked: this.isPlayMode,
      // End of the tooltip of the dice, for the users allowed to change them
      dieHint: this.isEditable ? ` — ${game.i18n.localize("CTHACK.DieHint")}` : "",
    })
    return context
  }

  /**
   * Create the context menu of the items of the sheet. To call once, on the first render: the menu listens to the element of the sheet,
   * which is kept from one render to the next.
   * @param {string} selector CSS selector of the items, which must have a data-item-id attribute
   * @protected
   */
  _createItemContextMenu(selector) {
    // Before the menu of the items: on a die, the first menu to match stops the event
    this.#createDieMenu()
    new ux.ContextMenu.implementation(this.element, selector, this._getItemContextOptions(), {
      jQuery: false,
      fixed: true, // Positioned at the cursor, outside the sheet: the scrolling columns do not crop it
      classes: ["cthack-context-menu"],
    })
  }

  /**
   * Create the menu opened by a right click on a die: all the values it can take, in play as in edit mode.
   */
  #createDieMenu() {
    const menu = new ux.ContextMenu.implementation(this.element, "[data-die]", [], {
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

  /**
   * Entries of the context menu of an item, in three groups: uses of an ability, chat, then management of the item.
   * @returns {ContextMenuEntry[]}
   * @protected
   */
  _getItemContextOptions() {
    const getItem = (li) => this.document.items.get(li.dataset.itemId)
    const entry = (group, label, icon, isVisible, onClick, classes = "") => ({
      group,
      label,
      icon: `fa-solid ${icon}`,
      classes,
      visible: (li) => {
        const item = getItem(li)
        return !!item?.isOwner && !!isVisible(item)
      },
      onClick: (event, li) => onClick(getItem(li)),
    })
    const hasChat = (item) => this.document.type === "character" && item.system.hasDescription

    return [
      entry(
        "uses",
        "CTHACK.ContextMenuUse",
        "fa-bolt",
        (item) => item.system.isUsable,
        (item) => item.system.use(),
      ),
      // With a single use, recovering one is the same as recovering all
      entry(
        "uses",
        "CTHACK.ContextMenuIncreaseUse",
        "fa-rotate-left",
        (item) => item.system.isIncreaseable && item.system.uses.max !== 1,
        (item) => item.system.increase(),
      ),
      entry(
        "uses",
        "CTHACK.ContextMenuResetUse",
        "fa-battery-full",
        (item) => item.system.isResetable,
        (item) => item.system.resetUse(),
      ),
      entry("chat", "CTHACK.ContextMenuSendToChatAll", "fa-comments", hasChat, (item) => this.#sendItemToChat(item)),
      entry(
        "chat",
        "CTHACK.ContextMenuSendToChatGM",
        "fa-user-secret",
        (item) => hasChat(item) && !game.user.isGM,
        (item) => this.#sendItemToChat(item, { whisper: ChatMessage.getWhisperRecipients("GM").map((u) => u.id) }),
      ),
      entry(
        "manage",
        "CTHACK.ContextMenuEdit",
        "fa-pen-to-square",
        () => true,
        (item) => item.sheet.render({ force: true }),
      ),
      entry(
        "manage",
        "CTHACK.ContextMenuDelete",
        "fa-trash-can",
        () => true,
        async (item) => {
          if (item.type === "definition") await this.document.deleteEffectFromItem(item)
          await this.document.deleteEmbeddedDocuments("Item", [item.id])
        },
        "is-danger",
      ),
    ]
  }

  /**
   * Send the description of an item to the chat.
   * @param {CtHackItem} item
   * @param {object} [messageData] Additional data of the message, such as its recipients
   */
  async #sendItemToChat(item, messageData = {}) {
    await ChatMessage.create({
      user: game.user.id,
      speaker: ChatMessage.getSpeaker({ actor: this.document, scene: canvas.scene }),
      content: await foundry.applications.handlebars.renderTemplate("systems/cthack/templates/chat/item-description.hbs", { item }),
      ...messageData,
    })
  }

  /**
   * Handle changing a Document's image.
   * @param {PointerEvent} event   The originating click event
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action]
   * @returns {Promise}
   * @private
   */
  static async #onEditImage(event, target) {
    const attr = target.dataset.edit
    const current = foundry.utils.getProperty(this.document, attr)
    const { img } = this.document.constructor.getDefaultArtwork?.(this.document.toObject()) ?? {}
    const fp = new foundry.applications.apps.FilePicker.implementation({
      current,
      type: "image",
      redirectToRoot: img ? [img] : [],
      callback: (path) => {
        this.document.update({ [attr]: path })
      },
      top: this.position.top + 40,
      left: this.position.left + 10,
    })
    return fp.browse()
  }

  /**
   * Handle sharing an image via ImagePopout.
   * @param {PointerEvent} event   The originating click event
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action]
   */
  static #onShareImage(event, target) {
    const imagePath = target.dataset.image
    const name = target.dataset.name
    const ip = new ImagePopout(imagePath, { title: name })
    ip.render(true)
  }

  /**
   * Handle searching for an actor name in the world.
   * @param {PointerEvent} event   The originating click event
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action]
   */
  static async #onSearchName(event, target) {
    const name = target.dataset.name
    let search = await new SearchChat().create(name)
    await search.searchWorld()
    await search.display()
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

  /**
   * Manage the lock/unlock button on the sheet
   * @param {Event} event
   */
  async _onSheetChangeLock(event) {
    event.preventDefault()
    const modes = this.constructor.SHEET_MODES
    this._sheetMode = this.isEditMode ? modes.PLAY : modes.EDIT
    // Closing an editor saves its text
    for (const editor of this.element.querySelectorAll("prose-mirror[open]")) editor.open = false
    await this.submit()
    this.render()
  }

  /**
   * Handle re-rendering the mode toggle on ownership changes.
   * @param {HTMLElement} element
   * @protected
   */
  _renderModeToggle(element) {
    const header = element.querySelector(".window-header")
    const toggle = header.querySelector(".mode-slider")
    if (this.isEditable && !toggle) {
      const toggle = document.createElement("cthack-toggle-switch")
      toggle.checked = this._sheetMode === this.constructor.SHEET_MODES.EDIT
      toggle.classList.add("mode-slider")
      toggle.dataset.tooltip = "CTHACK.SheetModeEdit"
      toggle.dataset.tooltipDirection = "UP"
      toggle.setAttribute("aria-label", game.i18n.localize("CTHACK.SheetModeEdit"))
      toggle.addEventListener("change", this._onSheetChangeLock.bind(this))
      toggle.addEventListener("dblclick", (event) => event.stopPropagation())
      toggle.addEventListener("pointerdown", (event) => event.stopPropagation())
      header.prepend(toggle)
    } else if (this.isEditable) {
      toggle.checked = this._sheetMode === this.constructor.SHEET_MODES.EDIT
    } else if (!this.isEditable && toggle) {
      toggle.remove()
    }
  }
}
