import { CtHackDocumentSheetMixin } from "../api/_module.mjs"
import { SearchChat } from "../research.mjs"
import { createDieMenu, getDieMenuItems } from "../die-menu.mjs"
import { hasSizeStatus, toggleEquipped } from "../item-actions.mjs"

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

  /**
   * Pages showing a text of the actor : id of the page, field of the text, label of the button when the text is empty.
   * The Description page shows the biography of a character and the description of an opponent.
   * @type {Record<string, {field: string, emptyLabel: string}>}
   */
  get textPages() {
    return {
      description: { field: this.document.type === "character" ? "biography" : "description", emptyLabel: "CTHACK.DescriptionEmpty" },
      notes: { field: "notes", emptyLabel: "CTHACK.NotesEmpty" },
    }
  }

  /**
   * Is a text empty : a text made only of empty paragraphs counts as empty, a text with only an image does not.
   * @param {string} text
   * @returns {boolean}
   */
  static isEmptyText(text) {
    if (!text) return true
    if (/<(img|video|iframe)\b/i.test(text)) return false
    return text.replace(/<[^>]*>/g, "").replace(/&nbsp;|\s/g, "") === ""
  }

  /**
   * The button of the Description or Notes page is dashed, with the tooltip « Description (aucune) » or « Notes (aucune) », when its
   * text is empty.
   * @inheritDoc
   */
  _prepareTabs(group) {
    const tabs = super._prepareTabs(group)
    for (const [id, { field, emptyLabel }] of Object.entries(this.textPages)) {
      const tab = tabs[id]
      if (!tab || !CtHackActorSheet.isEmptyText(this.document.system[field])) continue
      tab.cssClass = [tab.cssClass, "is-empty"].filter(Boolean).join(" ")
      tab.label = emptyLabel
    }
    return tabs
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
    // A click on a die or a button of an item line does not open its description, nor a click on a line with nothing to unfold.
    // preventDefault only stops the opening : the actions of the dice and buttons still run.
    this.element.addEventListener("click", (event) => {
      if (event.target.closest("summary :is([data-action], [data-die]), details.is-empty > summary")) event.preventDefault()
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
    this.#markEmptyDetails()
  }

  /**
   * Lines of items that have nothing to unfold (no description, advantage or attack) : marked « is-empty », they do not open
   * and have no chevron. What unfolds is always the « .item-description » of the line : a new unfolding block must use it too.
   */
  #markEmptyDetails() {
    for (const details of this.element.querySelectorAll("details[data-sync]")) {
      const empty = CtHackActorSheet.isEmptyText(details.querySelector(".item-description")?.innerHTML)
      details.classList.toggle("is-empty", empty)
    }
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
    createDieMenu(this.element, (target) => this._getDieMenuItems(target))
    new ux.ContextMenu.implementation(this.element, selector, this._getItemContextOptions(), {
      jQuery: false,
      fixed: true, // Positioned at the cursor, outside the sheet: the scrolling columns do not crop it
      classes: ["cthack-context-menu"],
    })
  }

  /**
   * Values proposed for a die of the sheet, none for the users who can not change it.
   * @param {HTMLElement} target Element of the die: data-die is the key of an attribute, or "item" for the die of an item
   * @returns {ContextMenuEntry[]}
   */
  _getDieMenuItems(target) {
    return this.isEditable ? getDieMenuItems(this.document, target) : []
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
    const canEquip = (item) => this.document.type === "character" && hasSizeStatus(item)
    const isEquipped = (item) => item.system.size.status === SYSTEM.SIZE.equipped.id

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
      entry("chat", "CTHACK.ContextMenuSendToChatAll", "fa-comments", hasChat, (item) => item.sendToChat()),
      entry(
        "chat",
        "CTHACK.ContextMenuSendToChatGM",
        "fa-user-secret",
        (item) => hasChat(item) && !game.user.isGM,
        (item) => item.sendToChat({ whisper: ChatMessage.getWhisperRecipients("GM").map((u) => u.id) }),
      ),
      entry("manage", "CTHACK.ContextMenuEquip", "fa-user-shield", (item) => canEquip(item) && !isEquipped(item), toggleEquipped),
      entry("manage", "CTHACK.ContextMenuUnequip", "fa-suitcase", (item) => canEquip(item) && isEquipped(item), toggleEquipped),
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
          await this.document.deleteEmbeddedDocuments("Item", [item.id])
        },
        "is-danger",
      ),
    ]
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
    await this._saveForm()
    this.render()
  }

  /**
   * Save the fields of the sheet, texts being written included.
   * @protected
   */
  async _saveForm() {
    // Closing an editor saves its text
    for (const editor of this.element.querySelectorAll("prose-mirror[open]")) editor.open = false
    await this.submit()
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
