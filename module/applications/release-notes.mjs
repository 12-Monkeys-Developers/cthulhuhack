import { LOG_HEAD } from "../constants.mjs"

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api

/**
 * @typedef {object} ReleaseNote
 * @property {string} version The version, as written in the level 1 heading
 * @property {string} markdown The text of the version
 */

/**
 * Release notes of the system. They come from the files release-notes.md and release-notes.en.md, with one level 1 heading per version, the
 * newest first. The window opens for the GM when the world is loaded, until he ticks the box which hides these versions.
 */
export default class ReleaseNotes extends HandlebarsApplicationMixin(ApplicationV2) {
  /**
   * @param {object} [options]
   * @param {ReleaseNote[]} [options.notes] The notes to display
   */
  constructor({ notes = [], ...options } = {}) {
    super(options)
    this.notes = notes
  }

  /** @override */
  static DEFAULT_OPTIONS = {
    id: "cthack-release-notes",
    classes: ["cthack", "release-notes", "themed", "theme-dark"],
    position: { width: 640, height: 720 },
    window: {
      title: "CTHACK.ReleaseNotes.Title",
      icon: "fa-solid fa-scroll",
      resizable: true,
    },
  }

  /** @override */
  static PARTS = {
    content: {
      template: "systems/cthack/templates/release-notes.hbs",
      root: true,
      scrollable: [".release-notes-body"],
    },
  }

  /** @type {string} The newest version displayed, kept when the GM ticks the box */
  get latestVersion() {
    return this.notes.reduce((latest, { version }) => (foundry.utils.isNewerVersion(version, latest) ? version : latest), "0.0.0")
  }

  /**
   * Read the notes in the language of the user, English if it is not French. A missing file is not an error for the user: no note.
   * @returns {Promise<ReleaseNote[]>}
   */
  static async load() {
    const source = `systems/cthack/release-notes${game.i18n.lang === "fr" ? "" : ".en"}.md`
    let text
    try {
      const response = await fetch(source)
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
      text = await response.text()
    } catch (error) {
      console.warn(`${LOG_HEAD}Release notes not available (${source})`, error)
      return []
    }
    // Ce qui précède le premier titre (le mode d'emploi du fichier) est ignoré
    const [, ...parts] = text.replaceAll("\r\n", "\n").split(/^# +(.+)$/m)
    const notes = []
    for (let i = 0; i < parts.length; i += 2) notes.push({ version: parts[i].trim(), markdown: parts[i + 1].trim() })
    return notes
  }

  /**
   * Open the window for the GM if some versions have not been hidden. The version of the system is not read: the files are delivered with it.
   * @returns {Promise<void>}
   */
  static async displayUnseen() {
    if (!game.user.isGM) return
    const seen = game.settings.get("cthack", "lastReleaseNotesSeen")
    const notes = (await this.load()).filter(({ version }) => !seen || foundry.utils.isNewerVersion(version, seen))
    if (notes.length) await new this({ notes }).render({ force: true })
  }

  /**
   * Open the window with all the versions, from the sidebar.
   * @returns {Promise<void>}
   */
  static async displayAll() {
    await new this({ notes: await this.load() }).render({ force: true })
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)
    const converter = new window.showdown.Converter(CONST.SHOWDOWN_OPTIONS)
    const seen = game.settings.get("cthack", "lastReleaseNotesSeen")
    return Object.assign(context, {
      notes: this.notes.map(({ version, markdown }) => ({ version, html: converter.makeHtml(markdown) })),
      isHidden: !!seen && !foundry.utils.isNewerVersion(this.latestVersion, seen),
    })
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options)
    // Saved at once: the choice is kept whatever the way the window is closed
    this.element.querySelector("input[name=hide]")?.addEventListener("change", (event) => {
      game.settings.set("cthack", "lastReleaseNotesSeen", event.currentTarget.checked ? this.latestVersion : "")
    })
  }
}
