/**
 * Full-text search engine of the search window, independent of the interface.
 *
 * Texts are normalized once (lower case, no diacritics, same length as the original so that a position found in the normalized text is also
 * the position in the original text) and their words are indexed : word → entries which contain it. An approximate search only compares the
 * query with the vocabulary (some tens of thousands of distinct words), never with the texts.
 */

/** Words of a normalized text : letters and digits */
const WORD = /[\p{L}\p{N}]+/gu

/** Normalized form of each character, computed once. The typographic apostrophes and quotes are the same as the straight ones. */
const CHAR_CACHE = new Map([..."’‘ʼ"].map((char) => [char, "'"]).concat([..."“”«»"].map((char) => [char, '"'])))

/** Words too common to be searched when the query has others */
const STOP_WORDS = new Set(
  "au aux avec ce ces cet cette dans de des du elle elles en et il ils la le les leur leurs ou par pour que qui sa se ses sous sur un une an and at by for from in of on or the to with".split(
    " ",
  ),
)

/** Tags which separate two paragraphs : the other ones (bold, links...) do not cut the text */
const BLOCK_TAGS =
  /<\/?(address|article|aside|blockquote|br|caption|dd|details|div|dl|dt|figcaption|figure|footer|h\d|header|hr|li|main|ol|p|pre|section|summary|table|tbody|td|tfoot|th|thead|tr|ul)\b[^>]*>/gi

/**
 * Normalize a text for comparison : lower case, without diacritics. The result has exactly the length of the text, character by character.
 * @param {string} text
 * @returns {string}
 */
export function normalize(text) {
  let result = ""
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    let normalized = CHAR_CACHE.get(char)
    if (normalized === undefined) {
      const code = char.charCodeAt(0)
      // Surrogate halves are kept as they are : normalizing half a character would change the length
      normalized = code >= 0xd800 && code <= 0xdfff ? char : char.normalize("NFD")[0].toLowerCase()[0] || char
      CHAR_CACHE.set(char, normalized)
    }
    result += normalized
  }
  return result
}

const ENTITIES = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", rsquo: "’", lsquo: "‘", laquo: "«", raquo: "»", hellip: "…", ndash: "–", mdash: "—" }

/**
 * Plain text of an HTML content : tags removed, entities decoded, links replaced by their label. One line per paragraph.
 * @param {string} html
 * @returns {string}
 */
export function htmlToText(html) {
  if (!html) return ""
  return html
    .replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, "$1")
    .replace(/@\w+\[[^\]]*\]/g, " ")
    .replace(/\s+/g, " ")
    .replace(BLOCK_TAGS, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (match, entity) => {
      if (entity[0] === "#") {
        const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
        return Number.isFinite(code) ? String.fromCodePoint(code) : match
      }
      return ENTITIES[entity.toLowerCase()] ?? match
    })
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim()
}

/**
 * Number of typing errors tolerated for a word of the query, depending on its length.
 * @param {number} length
 * @returns {number}
 */
export function tolerance(length) {
  if (length <= 3) return 0
  if (length <= 7) return 1
  return 2
}

/**
 * Edit distance (insertion, deletion, substitution, transposition of two neighbours) between two words, stopped as soon as it exceeds max.
 * @param {string} a
 * @param {string} b
 * @param {number} max
 * @returns {number} The distance, or max + 1 if it is greater than max
 */
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let before = null
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost)
      if (before && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, before[j - 2] + 1)
      current[j] = value
      if (value < rowMin) rowMin = value
    }
    if (rowMin > max) return max + 1
    before = previous
    previous = current
  }
  return previous[b.length]
}

/**
 * Ligatures written with two letters : « œil » is found by « oeil ». The normalized texts keep the ligature, to keep their length.
 * @param {string} text A normalized text
 * @returns {string}
 */
function foldLigatures(text) {
  return text.replaceAll("œ", "oe").replaceAll("æ", "ae")
}

/**
 * Pattern of a phrase in a normalized text : any space between the words, ligatures written in one or two letters.
 * @param {string} phrase
 * @returns {RegExp}
 */
function phrasePattern(phrase) {
  const pattern = foldLigatures(phrase)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replaceAll("oe", "(?:oe|œ)")
    .replaceAll("ae", "(?:ae|æ)")
    .replace(/\s+/g, "\\s+")
  return new RegExp(pattern, "gu")
}

/**
 * Split a query into the words to search approximately and the phrases between quotes, which must appear as they are.
 * @param {string} query
 * @param {"fuzzy"|"exact"} mode
 * @returns {{words: string[], phrases: RegExp[]}} Normalized words, without the most common ones, and patterns of the phrases
 */
export function parseQuery(query, mode) {
  const normalized = normalize(query.trim())
  if (mode === "exact") {
    const phrase = normalized.replace(/"/g, "").trim()
    return { words: [], phrases: phrase.length >= 2 ? [phrasePattern(phrase)] : [] }
  }
  const phrases = []
  const rest = normalized.replace(/"([^"]*)"/g, (match, phrase) => {
    phrase = phrase.trim()
    if (phrase.length >= 2) phrases.push(phrasePattern(phrase))
    return " "
  })
  const words = [...new Set(foldLigatures(rest).match(WORD) ?? [])].filter((word) => word.length >= 2)
  const significant = words.filter((word) => !STOP_WORDS.has(word))
  return { words: significant.length || phrases.length ? significant : words, phrases }
}

/**
 * Positions of the terms found in a normalized text.
 * @param {string} normalized The normalized text
 * @param {{words: Set<string>, phrases: RegExp[]}} terms Words of the vocabulary and phrases to find
 * @returns {Array<[number, number]>} Start and end of each occurrence, sorted, without overlaps
 */
export function findMatches(normalized, terms) {
  const matches = []
  for (const phrase of terms.phrases) {
    for (const match of normalized.matchAll(phrase)) matches.push([match.index, match.index + match[0].length])
  }
  if (terms.words.size) {
    for (const match of normalized.matchAll(WORD)) {
      if (terms.words.has(match[0])) matches.push([match.index, match.index + match[0].length])
    }
  }
  matches.sort((a, b) => a[0] - b[0])
  const merged = []
  for (const match of matches) {
    const last = merged.at(-1)
    if (last && match[0] <= last[1]) last[1] = Math.max(last[1], match[1])
    else merged.push(match)
  }
  return merged
}

/**
 * Escape a text for HTML.
 * @param {string} text
 * @returns {string}
 */
function escape(text) {
  return text.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char])
}

/**
 * Extracts of a text around the terms found, in HTML, the terms in <mark>. The extracts with the most different terms are kept, in the order of the text.
 * @param {string} text The original text
 * @param {string} normalized The normalized text, of the same length
 * @param {{words: Set<string>, phrases: RegExp[]}} terms
 * @param {object} [options]
 * @param {number} [options.max=3] Maximum number of extracts
 * @param {number} [options.radius=70] Characters kept on each side of a term
 * @returns {string[]}
 */
export function snippets(text, normalized, terms, { max = 3, radius = 70 } = {}) {
  const matches = findMatches(normalized, terms)
  // Group the terms which fall in the same extract
  const groups = []
  for (let i = 0; i < matches.length;) {
    const limit = matches[i][1] + radius
    const found = new Set()
    let j = i
    do found.add(normalized.slice(...matches[j]))
    while (j + 1 < matches.length && matches[j + 1][1] <= limit && ++j)
    groups.push({ i, j, terms: found.size })
    i = j + 1
  }
  const kept = groups
    .sort((a, b) => b.terms - a.terms || a.i - b.i)
    .slice(0, max)
    .sort((a, b) => a.i - b.i)
  return kept.map(({ i, j }) => {
    let start = Math.max(0, matches[i][0] - radius)
    let end = Math.min(text.length, matches[i][1] + radius)
    // Cut on spaces, and inside the line of the term
    const lineStart = text.lastIndexOf("\n", matches[i][0] - 1) + 1
    const lineEnd = text.indexOf("\n", matches[j][1])
    if (start < lineStart) start = lineStart
    if (lineEnd !== -1 && end > lineEnd) end = lineEnd
    if (start > lineStart) start = text.indexOf(" ", start) + 1 || start
    if (end < (lineEnd === -1 ? text.length : lineEnd)) end = text.lastIndexOf(" ", end) > matches[j][1] ? text.lastIndexOf(" ", end) : end
    const lineStop = lineEnd === -1 ? text.length : lineEnd
    let html = start > lineStart ? "… " : ""
    let position = start
    for (let k = i; k <= j; k++) {
      html += escape(text.slice(position, matches[k][0])) + "<mark>" + escape(text.slice(matches[k][0], matches[k][1])) + "</mark>"
      position = matches[k][1]
    }
    html += escape(text.slice(position, end)) + (end < lineStop ? " …" : "")
    return html
  })
}

/**
 * @typedef {object} SearchEntry
 * @property {string} id The UUID of the document found
 * @property {string} root The key of the indexed document which contains it (journal, actor, item)
 * @property {string} scope journals, actors, items or compendiums
 * @property {string} documentName JournalEntryPage, Actor or Item
 * @property {string} name The name displayed
 * @property {string} path Where the document is : journal, owner, compendium
 * @property {string} [pack] The compendium, for the filter of the compendiums
 * @property {string} text The plain text, name first
 * @property {string} normalized The normalized text
 * @property {number} nameLength The length of the names at the start of the text
 */

/**
 * Index of the searchable texts.
 */
export class SearchIndex {
  /** @type {Map<string, SearchEntry>} */
  entries = new Map()

  /** @type {Map<string, Set<string>>} Word → ids of the entries which contain it */
  #postings = new Map()

  /** @type {Map<string, string[]>} Key of an indexed document → ids of its entries */
  #roots = new Map()

  /** @type {Array<[string, string]>|null} The words of the vocabulary, as they are and with their ligatures in two letters, rebuilt after a change */
  #vocabulary = null

  /**
   * Add or replace the entries of an indexed document. Only the entries whose text changed are indexed again.
   * @param {string} root
   * @param {Array<Omit<SearchEntry, "root"|"normalized">>} entries
   */
  set(root, entries) {
    const ids = new Set(entries.map(({ id }) => id))
    for (const id of this.#roots.get(root) ?? []) if (!ids.has(id)) this.#removeEntry(id)
    for (const data of entries) {
      const current = this.entries.get(data.id)
      if (current?.text === data.text) Object.assign(current, data)
      else {
        this.#removeEntry(data.id)
        this.#addEntry({ ...data, root, normalized: normalize(data.text) })
      }
    }
    this.#roots.set(root, [...ids])
  }

  /**
   * Remove the entries of an indexed document.
   * @param {string} root
   */
  remove(root) {
    for (const id of this.#roots.get(root) ?? []) this.#removeEntry(id)
    this.#roots.delete(root)
  }

  /** @param {SearchEntry} entry */
  #addEntry(entry) {
    this.entries.set(entry.id, entry)
    for (const [word] of entry.normalized.matchAll(WORD)) {
      if (word.length < 2) continue
      let posting = this.#postings.get(word)
      if (!posting) {
        posting = new Set()
        this.#postings.set(word, posting)
        this.#vocabulary = null
      }
      posting.add(entry.id)
    }
  }

  /** @param {string} id */
  #removeEntry(id) {
    const entry = this.entries.get(id)
    if (!entry) return
    this.entries.delete(id)
    for (const [word] of entry.normalized.matchAll(WORD)) {
      const posting = this.#postings.get(word)
      if (!posting) continue
      posting.delete(id)
      if (posting.size) continue
      this.#postings.delete(word)
      this.#vocabulary = null
    }
  }

  /**
   * Search the index.
   * @param {string} query
   * @param {object} options
   * @param {"fuzzy"|"exact"} options.mode
   * @param {boolean} [options.nameOnly=false] Search only in the names
   * @param {(entry: SearchEntry) => boolean} [options.filter] Keep only the entries accepted by this function
   * @returns {{results: Array<{entry: SearchEntry, score: number}>, terms: {words: Set<string>, phrases: RegExp[]}}|null} null if the query is too short
   */
  search(query, { mode, nameOnly = false, filter = () => true }) {
    const { words, phrases } = parseQuery(query, mode)
    if (!words.length && !phrases.length) return null
    const terms = { words: new Set(), phrases }

    // Approximate words : compared with the vocabulary, not with the texts. Every word of the query must be found in the entry.
    /** @type {Map<string, number>|null} Entry id → score */
    let scores = null
    /** @type {Array<Set<string>>} The forms found for each word of the query */
    const forms = []
    for (const word of words) {
      const found = this.#matchWord(word)
      forms.push(new Set(found.keys()))
      const wordScores = new Map()
      for (const [match, quality] of found) {
        terms.words.add(match)
        for (const id of this.#postings.get(match)) {
          if (scores && !scores.has(id)) continue
          if ((wordScores.get(id) ?? 0) < quality) wordScores.set(id, quality)
        }
      }
      if (scores) for (const [id, score] of wordScores) wordScores.set(id, score + scores.get(id))
      scores = wordScores
      if (!scores.size) break
    }

    const candidates = scores ? scores.keys() : this.entries.keys()
    const results = []
    for (const id of candidates) {
      const entry = this.entries.get(id)
      if (!entry || !filter(entry)) continue
      const name = entry.normalized.slice(0, entry.nameLength)
      let score = scores?.get(id) ?? 0
      // Phrases : the text must contain them as they are
      if (phrases.length) {
        const searched = nameOnly ? name : entry.normalized
        if (!phrases.every((phrase) => searched.search(phrase) !== -1)) continue
        score += phrases.length * 3
      }
      // Search in the names only : every word of the query must be in the name
      if (nameOnly && forms.length) {
        const nameWords = new Set(Array.from(name.matchAll(WORD), ([w]) => w))
        if (!forms.every((set) => [...nameWords].some((w) => set.has(w)))) continue
      }
      if (findMatches(name, terms).length) score += 5
      results.push({ entry, score })
    }
    results.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    return { results, terms }
  }

  /**
   * Words of the vocabulary close to a word of the query, with a quality : 3 identical, 2 starts with it, 1 with typing errors.
   * @param {string} word
   * @returns {Map<string, number>}
   */
  #matchWord(word) {
    const found = new Map()
    this.#vocabulary ??= Array.from(this.#postings.keys(), (candidate) => [candidate, foldLigatures(candidate)])
    const max = tolerance(word.length)
    for (const [candidate, folded] of this.#vocabulary) {
      if (folded === word) found.set(candidate, 3)
      else if (word.length >= 3 && folded.startsWith(word)) found.set(candidate, 2)
      else if (max && Math.abs(folded.length - word.length) <= max && distance(word, folded, max) <= max) found.set(candidate, 1)
    }
    return found
  }
}
