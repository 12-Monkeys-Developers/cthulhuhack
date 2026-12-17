import { CtHackDocumentSheetMixin } from "../api/_module.mjs"

const { sheets, ux } = foundry.applications

export default class CtHackItemSheet extends CtHackDocumentSheetMixin(sheets.ItemSheetV2) {
  /**
   * Partials shared by the item sheets : header (image, type, name and an optional value slot), description, size, advantage and usage rows, uses of the abilities.
   * @type {Record<string, string>}
   */
  static ITEM_PARTIALS = {
    "cthack.item-header": "systems/cthack/templates/sheets/parts/item-header.hbs",
    "cthack.item-description": "systems/cthack/templates/sheets/parts/item-description.hbs",
    "cthack.item-size": "systems/cthack/templates/sheets/parts/item-size.hbs",
    "cthack.item-advantage": "systems/cthack/templates/sheets/parts/item-advantage.hbs",
    "cthack.item-uses": "systems/cthack/templates/sheets/parts/item-uses.hbs",
    "cthack.item-usage": "systems/cthack/templates/sheets/parts/item-usage.hbs",
  }

  /** @type {Promise|undefined} */
  static #partialsLoaded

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
    return this._sheetMode === CtHackItemSheet.SHEET_MODES.PLAY
  }

  /**
   * Is this sheet in Edit Mode?
   * @returns {boolean}
   */
  get isEditMode() {
    return this._sheetMode === CtHackItemSheet.SHEET_MODES.EDIT
  }

  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    classes: ["item"],
    position: {
      width: 480,
      height: "auto",
    },
    form: {
      submitOnChange: true,
    },
    actions: {
      editImage: CtHackItemSheet.#onEditImage,
    },
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options)

    // Set toggle state and add status class to frame
    this._renderModeToggle(this.element)
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)
    CtHackItemSheet.#partialsLoaded ??= foundry.applications.handlebars.loadTemplates(CtHackItemSheet.ITEM_PARTIALS)
    await CtHackItemSheet.#partialsLoaded

    Object.assign(context, {
      fields: this.document.schema.fields,
      systemFields: this.document.system.schema.fields,
      systemSource: this.document.system._source,
      item: this.document,
      system: this.document.system,
      source: this.document.toObject(),
      enrichedDescription: await ux.TextEditor.implementation.enrichHTML(this.document.system.description, {
        async: true,
      }),
      diceValues: SYSTEM.DICE_VALUES,
      diceMaxValues: SYSTEM.DICE_MAX_VALUES,
      diceDamageValues: SYSTEM.DICE_DAMAGE_VALUES,
      typeLabel: game.i18n.localize(CONFIG.Item.typeLabels[this.document.type]),
      advantageRollOptions: this.document.system.constructor.advantageRollOptions,
      hasDefaultImage: this.document.system.hasDefaultImage?.() ?? false,
      showDescription: this.isEditMode || this.document.system.hasDescription,
    })
    return context
  }

  /**
   * The rolls which are not offered on the sheet, as a resource not used in this world, keep their choice.
   * @inheritDoc
   */
  _processFormData(event, form, formData) {
    const data = super._processFormData(event, form, formData)
    const rolls = data.system?.advantageRolls
    if (rolls) {
      const offered = new Set(this.document.system.constructor.advantageRollOptions.map(({ value }) => value))
      data.system.advantageRolls = [...rolls, ...this.document.system.advantage.rolls.difference(offered)]
    }
    return data
  }

  /**
   * Pips of the uses of an ability, one per maximum use, filled while the use is still available.
   * @returns {boolean[]|null} The pips, or null when the maximum is 0 or too high to draw them
   */
  _prepareUsePips() {
    const { value, max } = this.document.system.uses
    if (max < 1 || max > 10) return null
    return Array.from({ length: max }, (_, index) => index < value)
  }

  /**
   * Handle changing a Document's image.
   *
   * @this TenebrisCharacterSheet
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
   * Manage the lock/unlock button on the sheet
   * @param {Event} event
   */
  async _onSheetChangeLock(event) {
    event.preventDefault()
    const modes = this.constructor.SHEET_MODES
    this._sheetMode = this.isEditMode ? modes.PLAY : modes.EDIT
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
