import { SearchIndex, htmlToText } from "./search-engine.mjs"

/** Types of documents searched in the compendiums */
export const SEARCHED_PACK_TYPES = ["JournalEntry", "Actor", "Item"]

/** Time spent indexing before giving the hand back to the interface, in milliseconds */
const TIME_SLICE = 16

/**
 * Do something with each element, without freezing the interface.
 * @template T
 * @param {Iterable<T>} elements
 * @param {(element: T) => void} callback
 * @returns {Promise<void>}
 */
async function forEachSliced(elements, callback) {
  let start = performance.now()
  for (const element of elements) {
    callback(element)
    if (performance.now() - start < TIME_SLICE) continue
    await new Promise((resolve) => setTimeout(resolve))
    start = performance.now()
  }
}

/**
 * Text of an HTML content which the user can read : the secret blocks not revealed are for the owners only, as in the sheets.
 * @param {string} html
 * @param {boolean} secrets Can the user read the secret blocks ?
 * @returns {string}
 */
function readableText(html, secrets) {
  if (!secrets && /\bsecret\b/.test(html)) {
    const { body } = new DOMParser().parseFromString(html, "text/html")
    for (const secret of body.querySelectorAll("section.secret:not(.revealed)")) secret.remove()
    html = body.innerHTML
  }
  return htmlToText(html)
}

/**
 * The searchable texts of the world and of the compendiums, indexed on demand and kept up to date by the hooks of the documents.
 * The compendiums are read through their index, restricted to the names and the texts : no document is created.
 */
export class SearchSources {
  /** The index shared by the search windows */
  static index = new SearchIndex()

  /** @type {Promise<void>|null} Indexing of the world, done once */
  static #world = null

  /** @type {Map<string, Promise<void>>} Indexing of each compendium, done once */
  static #packs = new Map()

  /** @type {Map<string, string[]>} Paths of the HTML fields of each document type, as in "system.description" */
  static #htmlPaths = new Map()

  /**
   * Paths of the HTML fields of the data models of a document type.
   * @param {"Actor"|"Item"} documentName
   * @returns {string[]}
   */
  static htmlPaths(documentName) {
    if (SearchSources.#htmlPaths.has(documentName)) return SearchSources.#htmlPaths.get(documentName)
    const paths = new Set()
    const walk = (schema, prefix) => {
      for (const [key, field] of Object.entries(schema.fields ?? {})) {
        const path = `${prefix}.${key}`
        if (field instanceof foundry.data.fields.HTMLField) paths.add(path)
        else if (field instanceof foundry.data.fields.SchemaField) walk(field, path)
      }
    }
    for (const model of Object.values(CONFIG[documentName].dataModels ?? {})) walk(model.schema, "system")
    const result = [...paths]
    SearchSources.#htmlPaths.set(documentName, result)
    return result
  }

  /**
   * Text of an actor or an item, the name first : works on a document as on an index entry.
   * @param {object} data
   * @param {"Actor"|"Item"} documentName
   * @param {boolean} secrets Can the user read the secret blocks ?
   * @returns {{text: string, nameLength: number}}
   */
  static #text(data, documentName, secrets) {
    const name = data.name ?? ""
    const texts = SearchSources.htmlPaths(documentName)
      .map((path) => foundry.utils.getProperty(data, path))
      .filter((value) => typeof value === "string" && value)
      .map((html) => readableText(html, secrets))
    return { text: [name, ...texts].join("\n"), nameLength: name.length }
  }

  /**
   * Entries of a journal : one per page.
   * @param {object} journal A JournalEntry or its index entry
   * @param {object} where
   * @param {string} where.uuid The UUID of the journal
   * @param {string} where.scope
   * @param {string} where.path Where the journal is
   * @param {string} [where.pack]
   * @param {(page: object) => boolean} where.visible Can the user see the page ?
   * @param {(page: object) => boolean} where.secrets Can the user read the secret blocks of the page ?
   * @returns {object[]}
   */
  static #journalEntries(journal, { uuid, scope, path, pack, visible, secrets }) {
    const entries = []
    for (const page of journal.pages ?? []) {
      if (!visible(page)) continue
      const name = page.name ?? ""
      const content = page.type === "text" ? readableText(page.text?.content ?? "", secrets(page)) : ""
      entries.push({
        id: `${uuid}.JournalEntryPage.${page._id}`,
        scope,
        pack,
        documentName: "JournalEntryPage",
        name,
        path: [path, journal.name].filter(Boolean).join(" › "),
        text: `${name}\n${content}`,
        nameLength: name.length,
      })
    }
    return entries
  }

  /**
   * Entries of an actor : the actor, then each of its items.
   * @param {object} actor An Actor or its index entry
   * @param {object} where
   * @param {string} where.uuid
   * @param {string} where.scope
   * @param {string} [where.path]
   * @param {string} [where.pack]
   * @param {boolean} where.secrets Can the user read the secret blocks ?
   * @returns {object[]}
   */
  static #actorEntries(actor, { uuid, scope, path, pack, secrets }) {
    const entries = [{ id: uuid, scope, pack, documentName: "Actor", name: actor.name, path: path ?? "", ...SearchSources.#text(actor, "Actor", secrets) }]
    for (const item of actor.items ?? []) {
      entries.push({
        id: `${uuid}.Item.${item._id}`,
        scope,
        pack,
        documentName: "Item",
        name: item.name,
        path: [path, actor.name].filter(Boolean).join(" › "),
        ...SearchSources.#text(item, "Item", secrets),
      })
    }
    return entries
  }

  /**
   * Index a document of the world, or remove it if the user can no longer see it.
   * @param {JournalEntry|Actor|Item} document
   */
  static #indexWorldDocument(document) {
    const index = SearchSources.index
    if (!document.testUserPermission(game.user, "OBSERVER")) return index.remove(document.uuid)
    switch (document.documentName) {
      case "JournalEntry":
        return index.set(
          document.uuid,
          SearchSources.#journalEntries(document, {
            uuid: document.uuid,
            scope: "journals",
            path: document.folder?.name,
            visible: (page) => page.testUserPermission(game.user, "OBSERVER"),
            secrets: (page) => page.isOwner,
          }),
        )
      case "Actor":
        return index.set(document.uuid, SearchSources.#actorEntries(document, { uuid: document.uuid, scope: "actors", path: document.folder?.name, secrets: document.isOwner }))
      case "Item":
        return index.set(document.uuid, [
          {
            id: document.uuid,
            scope: "items",
            documentName: "Item",
            name: document.name,
            path: document.folder?.name ?? "",
            ...SearchSources.#text(document, "Item", document.isOwner),
          },
        ])
    }
  }

  /** @returns {boolean} Is the world indexed, or being indexed ? */
  static get isWorldIndexed() {
    return SearchSources.#world !== null
  }

  /**
   * Index the journals, actors and items of the world, once. The interface stays responsive : the documents are indexed by slices.
   * @returns {Promise<void>}
   */
  static indexWorld() {
    SearchSources.#world ??= forEachSliced([...game.journal, ...game.actors, ...game.items], SearchSources.#indexWorldDocument)
    return SearchSources.#world
  }

  /**
   * Fields of the index of a compendium : names and texts only.
   * @param {string} documentName
   * @returns {string[]}
   */
  static #indexFields(documentName) {
    switch (documentName) {
      case "JournalEntry":
        return ["pages.name", "pages.type", "pages.ownership", "pages.text.content"]
      case "Actor":
        return [...SearchSources.htmlPaths("Actor"), "items.name", ...SearchSources.htmlPaths("Item").map((path) => `items.${path}`)]
      case "Item":
        return SearchSources.htmlPaths("Item")
    }
    return []
  }

  /**
   * The label of the package of a compendium : the system, a module or the world.
   * @param {CompendiumCollection} pack
   * @returns {string}
   */
  static packageTitle(pack) {
    const { packageType, packageName } = pack.metadata
    if (packageType === "system") return game.system.title
    if (packageType === "world") return game.world.title
    return game.modules.get(packageName)?.title ?? packageName
  }

  /**
   * Can the user see a page of a journal of a compendium ? Same rule as Document#testUserPermission, for a page or its index entry.
   * @param {object} page
   * @returns {boolean}
   */
  static #isPackPageVisible(page) {
    if (game.user.hasRole("ASSISTANT")) return true
    const { INHERIT, OBSERVER } = CONST.DOCUMENT_OWNERSHIP_LEVELS
    const level = page.ownership?.[game.user.id] ?? page.ownership?.default ?? INHERIT
    return level === INHERIT || level >= OBSERVER
  }

  /**
   * Index a document of a compendium, from its index entry or from the document itself.
   * @param {CompendiumCollection} pack
   * @param {object} data
   */
  static #indexPackDocument(pack, data) {
    const uuid = pack.getUuid(data._id)
    const secrets = pack.testUserPermission(game.user, "OWNER")
    const where = { uuid, scope: "compendiums", pack: pack.collection, path: `${SearchSources.packageTitle(pack)} › ${pack.title}`, secrets }
    const index = SearchSources.index
    switch (pack.documentName) {
      case "JournalEntry":
        return index.set(uuid, SearchSources.#journalEntries(data, { ...where, visible: SearchSources.#isPackPageVisible, secrets: () => secrets }))
      case "Actor":
        return index.set(uuid, SearchSources.#actorEntries(data, where))
      case "Item":
        return index.set(uuid, [
          { id: uuid, scope: "compendiums", pack: pack.collection, documentName: "Item", name: data.name, path: where.path, ...SearchSources.#text(data, "Item", secrets) },
        ])
    }
  }

  /**
   * Index a compendium, once, from its index restricted to the names and the texts.
   * @param {CompendiumCollection} pack
   * @returns {Promise<void>}
   */
  static indexPack(pack) {
    if (!SearchSources.#packs.has(pack.collection)) {
      SearchSources.#packs.set(
        pack.collection,
        (async () => {
          const entries = await pack.getIndex({ fields: SearchSources.#indexFields(pack.documentName) })
          await forEachSliced(entries, (data) => SearchSources.#indexPackDocument(pack, data))
        })().catch((error) => {
          SearchSources.#packs.delete(pack.collection)
          throw error
        }),
      )
    }
    return SearchSources.#packs.get(pack.collection)
  }

  /**
   * Is a compendium already indexed ?
   * @param {string} collection
   * @returns {boolean}
   */
  static isPackIndexed(collection) {
    return SearchSources.#packs.has(collection)
  }

  /**
   * The compendiums which can be searched by the user.
   * @returns {CompendiumCollection[]}
   */
  static searchablePacks() {
    return game.packs.filter((pack) => SEARCHED_PACK_TYPES.includes(pack.documentName) && pack.visible)
  }

  /**
   * Does a change concern what is searched : names, texts, folders, permissions ? Losing a hit point does not index an actor again.
   * @param {foundry.abstract.Document} document
   * @param {object} changes
   * @returns {boolean}
   */
  static #isSearched(document, changes) {
    if (["name", "type", "folder", "ownership", "text"].some((key) => key in changes)) return true
    if (!["Actor", "Item"].includes(document.documentName) || !("system" in changes)) return false
    // The whole system data replaced by an operator
    if (Object.getPrototypeOf(changes.system) !== Object.prototype) return true
    return SearchSources.htmlPaths(document.documentName).some((path) => foundry.utils.hasProperty(changes, path))
  }

  /**
   * A document changed : index it again, if its source is already indexed. The actors of the unlinked tokens are not documents of the world.
   * @param {foundry.abstract.Document} document A journal, an actor or an item, or a page or an item which belongs to one
   */
  static #onChange(document) {
    if ((document.actor ?? document).isToken) return
    const root = document.parent ?? document
    if (root.pack) {
      if (!SearchSources.#packs.has(root.pack)) return
      SearchSources.#indexPackDocument(game.packs.get(root.pack), root)
    } else if (SearchSources.#world) {
      SearchSources.#indexWorldDocument(root)
    }
  }

  /**
   * A journal, an actor or an item was deleted : remove it from the index.
   * @param {foundry.abstract.Document} document
   */
  static #onDelete(document) {
    if (document.parent) return SearchSources.#onChange(document)
    SearchSources.index.remove(document.uuid)
  }

  /**
   * Keep the index up to date. Nothing is done until a search has indexed the source of the document.
   */
  static registerHooks() {
    for (const documentName of ["JournalEntry", "JournalEntryPage", "Actor", "Item"]) {
      Hooks.on(`create${documentName}`, (document) => SearchSources.#onChange(document))
      Hooks.on(`update${documentName}`, (document, changes) => {
        if (SearchSources.#isSearched(document, changes)) SearchSources.#onChange(document)
      })
      Hooks.on(`delete${documentName}`, (document) => SearchSources.#onDelete(document))
    }
  }
}
