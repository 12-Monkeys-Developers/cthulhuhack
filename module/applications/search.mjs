import { SearchSources } from "../utils/search-sources.mjs"
import { findMatches, normalize, snippets } from "../utils/search-engine.mjs"

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api

/** The kinds of documents which can be searched, in the order of the groups of results */
const SCOPES = {
  journals: { label: "CTHACK.Search.Scope.journals", icon: "fa-solid fa-book-open" },
  actors: { label: "CTHACK.Search.Scope.actors", icon: "fa-solid fa-user" },
  items: { label: "CTHACK.Search.Scope.items", icon: "fa-solid fa-suitcase" },
  compendiums: { label: "CTHACK.Search.Scope.compendiums", icon: "fa-solid fa-atlas" },
}

/** Icon of a result, by type of document */
const ICONS = { JournalEntryPage: "fa-solid fa-file-lines", Actor: "fa-solid fa-user", Item: "fa-solid fa-suitcase" }

/** Results displayed in a group, then added by the « More » button */
const PAGE_SIZE = 50

/** Delay after the last key pressed before searching, in milliseconds */
const DEBOUNCE = 250

/** Name of the highlight of the terms found, in the CSS Custom Highlight API */
const HIGHLIGHT = "cthack-search"

/**
 * @typedef {object} SearchOptions
 * @property {"fuzzy"|"exact"} mode Approximate search, or exact phrase
 * @property {boolean} nameOnly Search only in the names
 * @property {Record<string, boolean>} scopes Kinds of documents searched
 * @property {string[]} excludedPacks Compendiums not searched : the new ones are searched
 */

/**
 * Search window : the journals, actors and items of the world and the compendiums, with an approximate or exact search. Each result opens
 * its document, on the page found for a journal, with the terms highlighted, and can be dragged as a link.
 */
export default class CtHackSearch extends HandlebarsApplicationMixin(ApplicationV2) {
  /** @override */
  static DEFAULT_OPTIONS = {
    id: "cthack-search",
    classes: ["cthack", "cthack-search", "themed", "theme-dark"],
    position: { width: 560, height: 680 },
    window: {
      title: "CTHACK.Search.Title",
      icon: "fa-solid fa-magnifying-glass",
      resizable: true,
    },
    actions: {
      openResult: CtHackSearch.#onOpenResult,
      showMore: CtHackSearch.#onShowMore,
      togglePacks: CtHackSearch.#onTogglePacks,
    },
  }

  /** @override */
  static PARTS = {
    form: { template: "systems/cthack/templates/search/search-form.hbs" },
    results: { template: "systems/cthack/templates/search/search-results.hbs", scrollable: [""] },
  }

  /** The text searched */
  query = ""

  /** @type {SearchOptions} */
  searchOptions = foundry.utils.deepClone(game.settings.get("cthack", "searchOptions"))

  /** @type {{results: Array<{entry: object, score: number}>, terms: object}|null} The last search, null if the query is too short */
  #search = null

  /** Results displayed in each group */
  #limits = {}

  /** Indexing in progress */
  #indexing = false

  /** Number of the last search, to ignore the results of an older one */
  #searchId = 0

  /** @type {Function} The search launched after the last key pressed */
  #debouncedSearch = foundry.utils.debounce(() => this.search(), DEBOUNCE)

  /**
   * Open the search window, or bring it to the front, and search a text.
   * @param {object} [options]
   * @param {string} [options.query] The text to search
   * @param {"fuzzy"|"exact"} [options.mode]
   * @param {string[]} [options.scopes] Kinds of documents to search : journals, actors, items, compendiums
   * @returns {Promise<CtHackSearch>}
   */
  static async open({ query, mode, scopes } = {}) {
    const app = foundry.applications.instances.get("cthack-search") ?? new CtHackSearch()
    if (mode) app.searchOptions.mode = mode
    if (scopes) for (const scope of Object.keys(SCOPES)) app.searchOptions.scopes[scope] = scopes.includes(scope)
    if (query !== undefined) app.query = query
    await app.render({ force: true })
    app.bringToFront()
    app.element.querySelector("input[name=query]")?.focus()
    if (query !== undefined) await app.search()
    return app
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)
    return Object.assign(context, { query: this.query, options: this.searchOptions })
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options)
    if (partId === "form") {
      context.scopes = Object.entries(SCOPES).map(([key, { label, icon }]) => ({ key, label, icon, checked: this.searchOptions.scopes[key] }))
      context.packs = this.#packGroups()
      context.packsSelected = context.packs.reduce((total, group) => total + group.packs.filter((pack) => pack.checked).length, 0)
      context.packsTotal = context.packs.reduce((total, group) => total + group.packs.length, 0)
      context.packsOpen = this.packsOpen
    }
    if (partId === "results") Object.assign(context, this.#resultsContext())
    return context
  }

  /** Is the list of the compendiums open ? */
  packsOpen = false

  /**
   * The compendiums which can be searched, grouped by package.
   * @returns {Array<{title: string, packs: Array<{id: string, title: string, checked: boolean}>}>}
   */
  #packGroups() {
    const groups = new Map()
    for (const pack of SearchSources.searchablePacks()) {
      const title = SearchSources.packageTitle(pack)
      if (!groups.has(title)) groups.set(title, { title, packs: [] })
      groups.get(title).packs.push({ id: pack.collection, title: pack.title, checked: !this.searchOptions.excludedPacks.includes(pack.collection) })
    }
    return [...groups.values()]
  }

  /**
   * The results, grouped by kind of document.
   * @returns {object}
   */
  #resultsContext() {
    if (this.#indexing) return { status: "indexing" }
    if (!this.query.trim()) return { status: "empty" }
    if (!this.#search) return { status: "tooShort" }
    const { results, terms } = this.#search
    if (!results.length) return { status: "none" }
    const groups = []
    for (const [key, { label, icon }] of Object.entries(SCOPES)) {
      const found = results.filter(({ entry }) => entry.scope === key)
      if (!found.length) continue
      const limit = this.#limits[key] ?? PAGE_SIZE
      groups.push({
        key,
        label,
        icon,
        count: found.length,
        more: found.length > limit,
        results: found.slice(0, limit).map(({ entry }) => ({
          uuid: entry.id,
          documentName: entry.documentName,
          icon: ICONS[entry.documentName],
          name: entry.name,
          path: entry.path,
          // Extracts of the text, after the name
          snippets: this.searchOptions.nameOnly ? [] : snippets(entry.text.slice(entry.nameLength), entry.normalized.slice(entry.nameLength), terms),
        })),
      })
    }
    return { status: "results", total: results.length, groups }
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options)
    if (options.parts.includes("form")) this.#activateForm()
    if (options.parts.includes("results")) {
      for (const li of this.element.querySelectorAll(".search-result[data-uuid]")) {
        li.addEventListener("dragstart", (event) => {
          const { uuid, documentName } = li.dataset
          event.dataTransfer.setData("text/plain", JSON.stringify({ type: documentName, uuid }))
        })
      }
    }
  }

  /**
   * Listen to the fields of the form : they search at once, without submitting.
   */
  #activateForm() {
    const form = this.element.querySelector(".search-form")
    const input = form.querySelector("input[name=query]")
    input.addEventListener("input", () => {
      this.query = input.value
      this.#debouncedSearch()
    })
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return
      event.preventDefault()
      this.query = input.value
      this.search()
    })
    form.addEventListener("change", (event) => {
      const target = event.target
      if (target.name === "query") return
      if (target.name === "mode") this.searchOptions.mode = target.value
      else if (target.name === "nameOnly") this.searchOptions.nameOnly = target.checked
      else if (target.name === "scope") {
        this.searchOptions.scopes[target.value] = target.checked
        // The list of the compendiums has no effect without them
        if (target.value === "compendiums") form.querySelector(".search-packs")?.toggleAttribute("hidden", !target.checked)
      } else if (target.name === "pack") {
        const excluded = new Set(this.searchOptions.excludedPacks)
        if (target.checked) excluded.delete(target.value)
        else excluded.add(target.value)
        this.searchOptions.excludedPacks = [...excluded]
        const count = form.querySelector(".search-packs-count")
        if (count) count.textContent = form.querySelectorAll("input[name=pack]:checked").length
      }
      game.settings.set("cthack", "searchOptions", this.searchOptions)
      this.search()
    })
  }

  /**
   * The compendiums searched.
   * @returns {CompendiumCollection[]}
   */
  #searchedPacks() {
    if (!this.searchOptions.scopes.compendiums) return []
    return SearchSources.searchablePacks().filter((pack) => !this.searchOptions.excludedPacks.includes(pack.collection))
  }

  /**
   * Search the text of the field, after indexing what is needed, and display the results.
   * @returns {Promise<void>}
   */
  async search() {
    const searchId = ++this.#searchId
    this.#limits = {}
    const { scopes } = this.searchOptions
    const packs = this.#searchedPacks()
    // Index what has never been searched : the world, the compendiums
    const world = scopes.journals || scopes.actors || scopes.items
    const missing = packs.filter((pack) => !SearchSources.isPackIndexed(pack.collection))
    if ((world && !SearchSources.isWorldIndexed) || missing.length) {
      this.#indexing = true
      await this.render({ parts: ["results"] })
    }
    try {
      await Promise.all([world ? SearchSources.indexWorld() : null, ...packs.map((pack) => SearchSources.indexPack(pack))])
    } catch (error) {
      console.error(error)
      ui.notifications.error("CTHACK.Search.IndexError", { localize: true })
    }
    this.#indexing = false
    if (searchId !== this.#searchId) return

    const packIds = new Set(packs.map((pack) => pack.collection))
    this.#search = SearchSources.index.search(this.query, {
      mode: this.searchOptions.mode,
      nameOnly: this.searchOptions.nameOnly,
      filter: (entry) => (entry.scope === "compendiums" ? packIds.has(entry.pack) : scopes[entry.scope]),
    })
    CtHackSearch.terms = this.#search?.terms ?? null
    await this.render({ parts: ["results"] })
  }

  /** @type {{words: Set<string>, phrases: RegExp[]}|null} The terms of the last search, highlighted in the journals opened from the results */
  static terms = null

  /**
   * Open the document of a result. A journal opens on the page found, with the terms highlighted.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onOpenResult(event, target) {
    const uuid = target.closest("[data-uuid]").dataset.uuid
    const doc = await fromUuid(uuid)
    if (!doc) return ui.notifications.warn("CTHACK.Search.NotFound", { localize: true })
    if (doc.documentName !== "JournalEntryPage") return doc.sheet.render({ force: true })
    const sheet = doc.parent.sheet
    await sheet.render({ force: true, pageId: doc.id })
    sheet.goToPage?.(doc.id)
    // Wait for the page to be displayed and scrolled to
    setTimeout(() => CtHackSearch.highlight(sheet.element?.querySelector(`.journal-entry-page[data-page-id="${doc.id}"]`), CtHackSearch.terms), 200)
  }

  /**
   * Highlight the terms of the search in an element, and scroll to the first one.
   * @param {HTMLElement|null} element
   * @param {{words: Set<string>, phrases: RegExp[]}|null} terms
   */
  static highlight(element, terms) {
    if (!element || !terms || !globalThis.CSS?.highlights) return
    const ranges = []
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const [start, end] of findMatches(normalize(node.data), terms)) {
        const range = new Range()
        range.setStart(node, start)
        range.setEnd(node, end)
        ranges.push(range)
      }
    }
    CSS.highlights.set(HIGHLIGHT, new Highlight(...ranges))
    ranges[0]?.startContainer.parentElement?.scrollIntoView({ block: "center", behavior: "smooth" })
  }

  /**
   * Display more results in a group.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static #onShowMore(event, target) {
    const key = target.dataset.group
    this.#limits[key] = (this.#limits[key] ?? PAGE_SIZE) + PAGE_SIZE
    this.render({ parts: ["results"] })
  }

  /**
   * Open or close the list of the compendiums.
   */
  static #onTogglePacks() {
    this.packsOpen = !this.packsOpen
    this.element.querySelector(".search-packs")?.classList.toggle("open", this.packsOpen)
  }

  /** @override */
  async close(options) {
    globalThis.CSS?.highlights?.delete(HIGHLIGHT)
    return super.close(options)
  }
}
