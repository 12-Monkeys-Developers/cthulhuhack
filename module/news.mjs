import { LOG_HEAD, SYSTEM_NAME } from "./constants.mjs"

/**
 * A news of the publisher.
 * @typedef {Object} NewsItem
 * @property {number} version Number of the news, always higher than the previous ones.
 * @property {string} message HTML in French : a title "<h3>date - title</h3>" then the text.
 * @property {string} [messageEn] The same in English. Without it, the news is not shown to the users who do not play in French.
 */

/**
 * News of the publisher, read online and sent once to each GM in the chat. The modules of the publisher read the same file and send their
 * own message : the system shows the news in their place.
 */
export default class News {
  static URL = "https://raw.githubusercontent.com/12-Monkeys-Developers/news-messages/main/messages.json"

  static TEMPLATE = "systems/cthack/templates/chat/news.hbs"

  /** Setting of the system, for each user : number of the last news shown. */
  static SETTING = "lastNewsSeen"

  /** Setting of each module : number of the last news it has sent. */
  static MODULE_SETTING = "monkeysMessageVersion"

  /** Name under which the modules send the news. */
  static MODULE_ALIAS = /^News des 12 Singes$/i

  /** Show the news in place of the modules, even the versions already published. To be called before they are ready. */
  static registerHooks() {
    Hooks.on("preCreateChatMessage", (message) => {
      if (this.MODULE_ALIAS.test(message.speaker.alias ?? "")) return false
    })
  }

  /**
   * Send the news that the GM has not seen yet, in a single private message.
   * @returns {Promise<void>}
   */
  static async displayUnseen() {
    if (!game.user.isGM) return
    // Lu avant tout appel en ligne : les modules avancent leur compteur dès que le fichier est chargé
    const seen = this.#getLastSeen()
    const unseen = (await this.#load()).filter(({ version }) => version > seen)
    if (!unseen.length) return

    const news = unseen.map((item) => this.#prepare(item)).filter(Boolean)
    if (news.length) {
      await ChatMessage.create({
        speaker: { alias: game.i18n.localize("CTHACK.News.Alias") },
        whisper: [game.user.id],
        content: await foundry.applications.handlebars.renderTemplate(this.TEMPLATE, { news }),
        flags: { [SYSTEM_NAME]: { news: true } },
      })
    }
    await game.settings.set(SYSTEM_NAME, this.SETTING, Math.max(...unseen.map(({ version }) => version)))
  }

  /**
   * Number of the last news seen. The first time, it is the highest number known by the modules of the world, whose news have already been sent.
   * @returns {number}
   */
  static #getLastSeen() {
    const seen = game.settings.get(SYSTEM_NAME, this.SETTING)
    if (seen) return seen
    // Lu dans les réglages enregistrés : un module peut ne plus déclarer son compteur, ou l'avoir enregistré en double
    const counters = game.settings.storage
      .get("world")
      .filter(({ key }) => key.endsWith(`.${this.MODULE_SETTING}`))
      .map(({ value }) => Number(value))
    return Math.max(0, ...counters.filter(Number.isFinite))
  }

  /**
   * Read the news, the oldest first. Without network, or with an invalid file, there is no news : they will be read next time.
   * @returns {Promise<NewsItem[]>}
   */
  static async #load() {
    try {
      const response = await fetch(this.URL, { signal: AbortSignal.timeout(10000) })
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
      const { messages } = await response.json()
      return messages.filter(({ version }) => Number.isInteger(version)).sort((a, b) => a.version - b.version)
    } catch (error) {
      console.warn(`${LOG_HEAD}News not available`, error)
      return []
    }
  }

  /**
   * Split the title "date - title" from the text of a news, in the language of the user.
   * @param {NewsItem} item
   * @returns {{date: string, title: string, html: string}|null} Null if the news is not available in this language.
   */
  static #prepare({ message, messageEn }) {
    const source = game.i18n.lang === "fr" ? message : messageEn
    if (!source) return null
    const body = new DOMParser().parseFromString(source, "text/html").body
    const heading = body.querySelector("h3")
    const text = heading?.textContent.trim() ?? ""
    heading?.remove()
    const [, date = "", title = text] = text.match(/^(\d{1,2}\/\d{1,2}\/\d{2,4})\s*-\s*(.+)$/) ?? []
    return { date, title, html: body.innerHTML.trim() }
  }
}
