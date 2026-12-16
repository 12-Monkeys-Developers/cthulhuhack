import constructHTMLButton from "../../utils/construct-html-button.mjs"

const { HandlebarsApplicationMixin } = foundry.applications.api

/**
 * Augments a Document Sheet with Cthulhu Hack specific behavior
 * @template {Constructor<foundry.applications.api.DocumentSheet>} BaseDocumentSheet
 * @param {BaseDocumentSheet} base
 */
export default (base) => {
  return class CtHackDocumentSheet extends HandlebarsApplicationMixin(base) {
    /** @inheritdoc */
    static DEFAULT_OPTIONS = {
      // Always the dark theme of Foundry, whatever the preference of the user: the background of the sheets is dark in both themes
      classes: ["cthack", "themed", "theme-dark"],
      form: {
        submitOnChange: true,
        closeOnSubmit: false,
      },
      window: {
        resizable: true,
      },
    }

    /** @override */
    async _onRender(context, options) {
      await super._onRender(context, options)
      const editableImage = this.element.querySelector(".editable-image")
      if (editableImage) {
        editableImage.addEventListener("contextmenu", (event) => {
          CtHackDocumentSheet.#onResetImage(event, editableImage)
        })
      }
    }

    /** @inheritdoc */
    async _prepareContext(options) {
      // super context : document, editable, fields, rootId, source, user
      const context = await super._prepareContext(options)
      Object.assign(context, {
        locked: this.isPlayMode,
        unlocked: this.isEditMode,
        owner: this.document.isOwner,
        limited: this.document.limited,
        gm: game.user.isGM,
        system: this.document.system,
        systemSource: this.document.system._source,
        systemFields: this.document.system.schema.fields,
        flags: this.document.flags,
        config: game.system.CONST,
      })
      return context
    }

    /**
     * Resets the image of a document to its default.
     * @param {Event} event             The initiating click event.
     * @param {HTMLElement} target      The current target of the event listener.
     */
    static async #onResetImage(event, target) {
      event.preventDefault()
      const dataset = target.dataset
      if (!dataset) return
      const uuid = dataset.uuid
      if (!uuid) return
      const doc = fromUuidSync(uuid)
      if (!doc) return
      if (doc instanceof Actor) await doc.update({ img: "icons/svg/mystery-man.svg" })
      else if (doc.type === "magic") await doc.update({ img: "/systems/cthack/ui/icons/spell-book.png" })
      else await doc.update({ img: "icons/svg/item-bag.svg" })
    }
  }
}
