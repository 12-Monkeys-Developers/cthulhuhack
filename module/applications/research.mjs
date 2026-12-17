import { SYSTEM } from "../config/system.mjs"
import { RollDialog } from "./roll-dialog.mjs"

export class SearchChat {
  /** The highlight button of a result message (#highlight: messages created before 7.0.0) */
  static HIGHLIGHT_BUTTON = ".search-chat .search-highlight, .search-chat #highlight"

  /**
   * Constructor.
   */
  constructor() {
    this.chat = null
    this.searchPattern = null
    this.content = null
    this.template = null
    this.data = {
      pageResultCollection: [],
      itemResultCollection: [],
      actorResultCollection: [],
      ownedItemResultCollection: [],
    }
    this.template = `systems/${SYSTEM.id}/templates/chat/search-result.hbs`
  }

  /**
   * Creates the chat message.
   * @return this instance.
   */
  async create(searchPattern) {
    this.searchPattern = searchPattern
    this.data.user = game.user.id

    // GM only
    this.data.whisper = ChatMessage.getWhisperRecipients("GM").map((u) => u.id)
    // Create the chat
    return this
  }

  /**
   * Create the message content from the registered template.
   * @returns the message content or null if an error occurs.
   */
  async _createContent() {
    // Update the data to provide to the template
    const data = foundry.utils.duplicate(this.data)

    data.searchPattern = this.searchPattern
    return await foundry.applications.handlebars.renderTemplate(this.template, data)
  }

  /**
   * @description Displays the chat message
   * @returns this instance
   */
  async display() {
    // Create the chat content
    this.content = await this._createContent()

    // Create the chat data
    const chatData = foundry.utils.duplicate(this.data)
    chatData.user = game.user.id
    chatData.content = this.content
    chatData.flags = {
      world: {
        type: "searchPage",
        searchPattern: this.searchPattern,
      },
    }

    this.chat = await ChatMessage.create(chatData)
    return this
  }

  /**
   * @description Search the pattern and update data with the results
   * @returns this instance
   */
  async searchWorld() {
    let pages = []
    game.journal.forEach(async (doc) => {
      let pagesArray = doc.pages.search({ query: this.searchPattern })
      pagesArray.forEach((page) => {
        pages.push({ name: page.name, id: page._id, journalId: doc._id, journalName: doc.name })
      })
    })

    // Group by journal
    const groupedByJournal = pages.reduce((acc, page) => {
      // Create a new group for the journal if it doesn't exist
      acc[page.journalId] = acc[page.journalId] || {
        journalName: page.journalName,
        journalId: page.journalId,
        pages: [],
      }
      // Add the page to the journal's group
      acc[page.journalId].pages.push({ pageId: page.id })
      return acc
    }, {})

    this.data.pageResultCollection = groupedByJournal
    this.data.pageresults = pages.length

    const itemResults = await game.items.search({ query: this.searchPattern })
    this.data.itemResultCollection = itemResults.map((item) => item._id)
    this.data.itemresults = this.data.itemResultCollection.length

    const actorResults = await game.actors.search({ query: this.searchPattern })
    this.data.actorResultCollection = actorResults.map((actor) => actor._id)
    this.data.actorresults = this.data.actorResultCollection.length

    // Items owned by the actors, under the name of their owner
    this.data.ownedItemResultCollection = game.actors
      .map((actor) => ({ name: actor.name, items: actor.items.search({ query: this.searchPattern }).map((item) => item.uuid) }))
      .filter(({ items }) => items.length)
    this.data.owneditemresults = this.data.ownedItemResultCollection.reduce((total, { items }) => total + items.length, 0)

    this.data.hasresults = this.data.pageresults + this.data.itemresults + this.data.actorresults + this.data.owneditemresults
    this.data.tooMuchResults = this.data.hasresults > SYSTEM.SEARCH_MAX_RESULTS
    return
  }

  /**
   * Is the text highlighted in the journals? The enrichers last until the page is reloaded, and only exist for this user.
   * @param {string} searchPattern
   * @returns {boolean}
   */
  static isHighlighted(searchPattern) {
    return CONFIG.TextEditor.enrichers.some((enricher) => enricher.namePattern === searchPattern)
  }

  /**
   * Prepare the highlight button of a result message. Its label follows the real state, not the one saved in the message.
   * @param {HTMLButtonElement} button
   * @param {string} searchPattern
   */
  static activateHighlightButton(button, searchPattern) {
    button.dataset.pattern = searchPattern
    SearchChat.#updateHighlightButton(button)
    button.addEventListener("click", () => SearchChat.toggleEnricher(searchPattern))
  }

  /** @param {HTMLButtonElement} button */
  static #updateHighlightButton(button) {
    const state = SearchChat.isHighlighted(button.dataset.pattern) ? "Highlighted" : "Unhighlighted"
    const icon = document.createElement("i")
    icon.className = "fa-solid fa-highlighter"
    button.replaceChildren(icon, game.i18n.localize(`SEARCHTOOL.${state}Button`))
    button.dataset.tooltip = `SEARCHTOOL.${state}Tooltip`
  }

  /**
   * Toggle the highlighting of a text in the journals
   * @param {string} searchPattern
   */
  static async toggleEnricher(searchPattern) {
    // g for global, multiple replacements, i for case insensitive; the rest is for not replacing the html markup's content when the pattern appears in it
    const regexPattern = await new RegExp("(" + searchPattern + ")(?![^<]*>)", "gim")
    let isAlreadyHighlighted = CONFIG.TextEditor.enrichers.findIndex((element) => element.namePattern === searchPattern)
    if (isAlreadyHighlighted >= 0) {
      // Remove
      CONFIG.TextEditor.enrichers.splice(isAlreadyHighlighted, 1)
    } else {
      // Add
      CONFIG.TextEditor.enrichers = await CONFIG.TextEditor.enrichers.concat([
        {
          pattern: regexPattern,
          namePattern: searchPattern,
          enricher: async (match, options) => {
            const awdoc = document.createElement("mark")
            awdoc.innerHTML = `${match[1]}`
            return awdoc
          },
        },
      ])
    }

    const journals = foundry.applications.instances.values().filter((x) => x.document instanceof JournalEntry)

    for (const journal of journals) {
      foundry.applications.instances.get(journal.id).render(true)
    }

    for (const button of document.querySelectorAll(SearchChat.HIGHLIGHT_BUTTON)) {
      if (button.dataset.pattern === searchPattern) SearchChat.#updateHighlightButton(button)
    }
  }
}

/**
 * Prompt the user to perform a search.
 */
export class SearchDialog {
  /**
   * Ask for the text to search, then display the results in the chat.
   * @returns {Promise<void>}
   */
  static async open() {
    const content = await foundry.applications.handlebars.renderTemplate(`systems/${SYSTEM.id}/templates/search/search-dialog.hbs`)
    const searchPattern = await foundry.applications.api.DialogV2.wait({
      window: { title: "SEARCHTOOL.WindowTitle", icon: "fa-solid fa-magnifying-glass" },
      classes: RollDialog.CLASSES,
      position: { width: 460 },
      content,
      buttons: [
        {
          action: "research",
          label: "SEARCHTOOL.ButtonSearch",
          icon: "fa-solid fa-magnifying-glass",
          default: true,
          callback: (event, button) => button.form.elements.searchtext.value.trim(),
        },
      ],
      rejectClose: false,
    })
    if (!searchPattern) return
    const search = await new SearchChat().create(searchPattern)
    await search.searchWorld()
    await search.display()
  }
}
