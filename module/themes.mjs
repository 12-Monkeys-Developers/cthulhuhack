/**
 * Interfaces au choix de chaque joueur (6.5.0) : « Classique » (l'interface d'origine), « Art déco 1920 »,
 * « Dossier d'enquête » et « Néons de R'lyeh ».
 *
 * Le choix est un réglage client : chaque joueur voit son interface, y compris les cartes du tchat. Une interface
 * autre que Classique pose sur le corps de la page les classes cth-theme et cth-<interface>, remplace les gabarits
 * des fiches de personnage et d'Opposant (mêmes actions, mêmes champs, mêmes menus contextuels) et dessine les dés
 * du tchat en néon.
 */

/** Interfaces proposées, dans l'ordre du menu. */
export const THEMES = Object.freeze({
  classique: "SETTINGS.InterfaceClassique",
  artdeco: "SETTINGS.InterfaceArtDeco",
  dossier: "SETTINGS.InterfaceDossier",
  rlyeh: "SETTINGS.InterfaceRlyeh",
})

/** Gabarits remplacés par une interface, par fiche et par partie. */
const TEMPLATES = Object.freeze({
  character: {
    sidebar: "systems/cthack/templates/themes/character-sidebar.hbs",
    header: "systems/cthack/templates/themes/character-header.hbs",
    equipment: "systems/cthack/templates/themes/character-equipment.hbs",
    abilities: "systems/cthack/templates/themes/character-abilities.hbs",
  },
  opponent: {
    header: "systems/cthack/templates/themes/opponent-header.hbs",
    combat: "systems/cthack/templates/themes/opponent-combat.hbs",
  },
})

/** Formes des dés néons (boîte de 48 × 48) : contour et facettes, comme un dé vu de dessus. */
const DIE_SHAPES = Object.freeze({
  4: { points: "24,4 45,42 3,42", facets: "M24,4 L24,30 M3,42 L24,30 M45,42 L24,30" },
  6: { points: "7,7 41,7 41,41 7,41", facets: "" },
  8: { points: "24,3 45,24 24,45 3,24", facets: "M3,24 L45,24" },
  10: { points: "24,3 45,21 24,45 3,21", facets: "M3,21 L24,29 L45,21 M24,29 L24,45" },
  12: { points: "24,3 45,18 37,44 11,44 3,18", facets: "" },
  20: {
    points: "24,2.5 43,13.5 43,34.5 24,45.5 5,34.5 5,13.5",
    facets: "M24,14 L36,34 L12,34 Z M24,2.5 L24,14 M43,13.5 L36,34 M43,34.5 L36,34 M24,45.5 L36,34 M24,45.5 L12,34 M5,34.5 L12,34 M5,13.5 L12,34 M5,13.5 L24,14 M43,13.5 L24,14",
  },
  other: { points: "24,4 44,24 24,44 4,24", facets: "" },
})

/** Crans des dés de ressource, du plus petit au plus grand. */
const LADDER = [4, 6, 8, 10, 12]

/**
 * Interface choisie par ce joueur ; Classique tant que le réglage n'est pas lisible.
 * @returns {string} La clé de l'interface
 */
export function currentTheme() {
  try {
    const theme = game.settings.get("cthack", "interface")
    return theme in THEMES ? theme : "classique"
  } catch {
    return "classique"
  }
}

/**
 * Vrai pour une interface autre que Classique.
 * @returns {boolean}
 */
export function isThemed() {
  return currentTheme() !== "classique"
}

/**
 * Enregistre le réglage client et pose les classes de l'interface sur le corps de la page.
 */
export function registerThemes() {
  game.settings.register("cthack", "interface", {
    name: "SETTINGS.InterfaceName",
    hint: "SETTINGS.InterfaceHint",
    scope: "client",
    config: true,
    type: String,
    choices: THEMES,
    default: "classique",
    requiresReload: true,
  })
  const theme = currentTheme()
  if (theme !== "classique") document.body.classList.add("cth-theme", `cth-${theme}`)
  registerThemeHelpers()
}

/**
 * En-tête de la fenêtre de jet : genre de jet, nom, dés à lancer (dessinés par animateRollDialog).
 * @param {string} rollType Le type de jet (save, weapon, resource, damage, attack, material, sanity)
 * @param {string} dice Les dés du jet (« d20 », « d8 », « 2d6 »…)
 * @param {string} title Le titre de la fenêtre (« Jet de ressource : Bagou »)
 * @returns {object|null} Le contexte de l'en-tête, null sans dé (dégâts fixes)
 */
export function rollDialogHero(rollType, dice, title) {
  const match = /^(\d*)d(\d+)/i.exec(String(dice ?? "").trim())
  if (!match) return null
  const [kind, ...rest] = String(title ?? "").split(" : ")
  return {
    kind: rest.length ? kind : "",
    name: rest.length ? rest.join(" : ") : kind,
    faces: Number(match[2]),
    count: Math.min(Number(match[1]) || 1, 3),
    damage: rollType === "damage" || rollType === "attack",
  }
}

/**
 * Dés de la fenêtre de jet : ils roulent à l'ouverture, puis flottent. Avec le curseur Avantages et désavantages,
 * un dé par cran (un, deux ou trois), rouges en désavantage ; ils roulent de nouveau à chaque changement.
 * @param {HTMLElement} element La fenêtre
 * @returns {void} Rien
 */
export function animateRollDialog(element) {
  const hero = element?.querySelector(".cth-jet-heros")
  if (!hero) return
  const faces = Number(hero.dataset.faces) || 20
  const base = Number(hero.dataset.count) || 1
  const damage = hero.dataset.damage === "true"
  const range = element.querySelector('input[name="avantages"]')
  const tray = hero.querySelector(".cth-jet-des")
  const caption = hero.querySelector(".cth-jet-legende")
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  let shown = ""
  const draw = () => {
    const level = range ? Number(range.value) || 3 : 3
    const count = range ? 1 + Math.abs(level - 3) : base
    const red = damage || (range && level < 3)
    const label = range ? (element.querySelector('input[name="selectAvantages"]')?.value ?? "") : ""
    if (caption) caption.textContent = [`${count}d${faces}`, label].filter(Boolean).join(" · ")
    const key = `${count}|${red}`
    if (key === shown) return
    shown = key
    tray.innerHTML = Array.from({ length: count }, () => neonDie(faces, faces, red ? "degat" : "")).join("")
    tray.querySelectorAll(".cth-de").forEach((die, i) => die.style.setProperty("--i", i))
    if (!still) scramble(tray, faces)
  }
  draw()
  range?.addEventListener("change", draw)
  // Les modificateurs cochés déplacent le curseur sans événement : on relit après leur clic
  element.querySelectorAll(".bonus").forEach((bonus) => bonus.addEventListener("click", draw))
}

/**
 * Faces qui défilent pendant que les dés roulent, puis le nombre de faces du dé.
 * @param {HTMLElement} tray Le plateau des dés
 * @param {number} faces Le nombre de faces
 * @returns {void} Rien
 */
function scramble(tray, faces) {
  const labels = [...tray.querySelectorAll(".cth-de b")]
  let ticks = 0
  clearInterval(tray.cthScramble)
  tray.cthScramble = setInterval(() => {
    ticks += 1
    const done = ticks >= 14
    for (const b of labels) b.textContent = done ? String(faces) : String(1 + Math.floor(Math.random() * faces))
    if (done) clearInterval(tray.cthScramble)
  }, 55)
}

/**
 * Jets simples de Foundry (/r 1d100…) : dés néons, formule et total sur une ligne ; le détail des dés reste
 * au clic, comme d'habitude.
 * @param {ChatMessage} message Le message
 * @param {HTMLElement} html L'élément du message
 * @returns {void} Rien
 */
export function dressSimpleRolls(message, html) {
  if (!isThemed() || !(html instanceof HTMLElement) || !message?.isContentVisible) return
  html.querySelectorAll(".message-content > .dice-roll").forEach((el, i) => {
    const roll = message.rolls?.[i]
    const result = el.querySelector(":scope > .dice-result")
    const total = result?.querySelector(":scope > .dice-total")
    if (!roll || !total || result.querySelector(":scope > .cth-ligne")) return
    const dice = (roll.dice ?? []).flatMap((term) => (term.results ?? []).map((r) => neonDie(term.faces, r.result, r.discarded || r.active === false ? "ecarte" : "")))
    const line = document.createElement("div")
    line.className = "cth-ligne"
    const tray = document.createElement("span")
    tray.className = "cth-ligne-des"
    tray.innerHTML = dice.slice(0, 6).join("") + (dice.length > 6 ? `<i class="cth-ligne-plus">+${dice.length - 6}</i>` : "")
    line.append(tray)
    const formula = result.querySelector(":scope > .dice-formula")
    if (formula) line.append(formula)
    line.append(total)
    result.prepend(line)
    el.classList.add("cth-jet-simple")
  })
}

/**
 * Parties d'une fiche avec les gabarits de l'interface choisie.
 * @param {"character"|"opponent"} sheet La fiche
 * @param {Record<string, object>} parts Les parties configurées par la fiche
 * @returns {Record<string, object>} Les mêmes parties, gabarits remplacés
 */
export function themeParts(sheet, parts) {
  if (!isThemed()) return parts
  for (const [id, template] of Object.entries(TEMPLATES[sheet] ?? {})) {
    if (parts[id]) parts[id].template = template
  }
  return parts
}

/**
 * Nombre de faces d'une valeur de dé du système (« d8 » → 8, « 0 » ou « 1 » → 0).
 * @param {string|number} value La valeur
 * @returns {number} Le nombre de faces
 */
export function dieFaces(value) {
  const match = /^d?(\d+)$/i.exec(String(value ?? "").trim())
  const faces = match ? Number(match[1]) : 0
  return faces > 1 ? faces : 0
}

/**
 * Dé néon : forme du dé, valeur au centre.
 * @param {number} faces Le nombre de faces
 * @param {string|number} value La valeur affichée
 * @param {string} [classes] Classes en plus (garde, ecarte, degat, ambre…)
 * @returns {string} Le HTML du dé
 */
export function neonDie(faces, value = "", classes = "") {
  const shape = DIE_SHAPES[faces] ?? DIE_SHAPES.other
  const facets = shape.facets ? `<path class="facettes" d="${shape.facets}"/>` : ""
  const text = foundry.utils.escapeHTML(String(value ?? ""))
  const svg = `<svg viewBox="0 0 48 48" aria-hidden="true"><polygon class="tube" points="${shape.points}"/>${facets}</svg>`
  return `<span class="cth-de d${faces} ${classes}">${svg}<b>${text}</b></span>`
}

/**
 * Échelle d'un dé de ressource : un cran par dé de d4 à d12, le dé actuel allumé, les crans perdus sous le maximum
 * barrés, ceux au-delà du maximum éteints.
 * @param {string} value Le dé actuel (« d8 », « 0 »)
 * @param {string} max Le dé maximum
 * @returns {string} Le HTML de l'échelle
 */
export function ladder(value, max) {
  const current = dieFaces(value)
  const top = dieFaces(max) || current
  const steps = LADDER.map((faces) => {
    const state = faces === current ? "on" : faces < current ? "bas" : faces <= top ? "perdu" : "hors"
    return `<i class="${state}">d${faces}</i>`
  })
  return `<span class="cth-echelle">${steps.join("")}</span>`
}

/** Helpers des gabarits des interfaces. */
function registerThemeHelpers() {
  const { SafeString } = Handlebars
  Handlebars.registerHelper("cthThemed", () => isThemed())
  Handlebars.registerHelper("cthDie", (value, shown, classes) => {
    const faces = dieFaces(value)
    const label = typeof shown === "string" || typeof shown === "number" ? shown : faces ? `d${faces}` : String(value ?? "")
    // Un dé épuisé (« 0 ») s'affiche éteint ; « 1 » (dégâts fixes) reste allumé
    const extra = String(value ?? "").trim() === "0" ? " ecarte" : ""
    return new SafeString(neonDie(faces || 6, label, (typeof classes === "string" ? classes : "") + extra))
  })
  Handlebars.registerHelper("cthDieFaces", (faces, value, classes) => new SafeString(neonDie(Number(faces) || 6, value, typeof classes === "string" ? classes : "")))
  Handlebars.registerHelper("cthLadder", (value, max) => new SafeString(ladder(value, max)))
  Handlebars.registerHelper("cthSaveAbbr", (key) => game.i18n.localize(SYSTEM.SAVES[key]?.abbreviation ?? key))
  Handlebars.registerHelper("cthSaveLabel", (key) => game.i18n.localize(SYSTEM.SAVES[key]?.label ?? key))
}

/**
 * Données des gabarits des interfaces pour la fiche de personnage : ressources et combat prêts à afficher.
 * @param {object} context Le contexte de la fiche (system, systemFields, réglages lus par la fiche)
 * @returns {object} Les données en plus
 */
export function characterThemeContext(context) {
  const attributes = context.system.attributes
  const fields = context.systemFields.attributes.fields
  const resource = (key, label, tooltip, extra = {}) => ({
    key,
    label: game.i18n.localize(label),
    tooltip: tooltip ? game.i18n.localize(tooltip) : "",
    value: attributes[key].value,
    max: attributes[key].max,
    lost: attributes[key].value !== attributes[key].max,
    rollable: dieFaces(attributes[key].value) > 0,
    valueField: fields[key].fields.value,
    maxField: fields[key].fields.max,
    valueName: `system.attributes.${key}.value`,
    maxName: `system.attributes.${key}.max`,
    withMax: true,
    ...extra,
  })
  const resources = [
    resource("flashlights", "CTHACK.FlashLights", "CTHACK.FlashLightsDesc"),
    resource("smokes", "CTHACK.Smokes", "CTHACK.SmokesDesc"),
    resource("sanity", "CTHACK.Sanity", "CTHACK.SanityDesc"),
  ]
  const wealth = game.settings.get("cthack", "Wealth")
  if (wealth !== "none") {
    const asResource = wealth === "resource"
    resources.push(
      resource("wealthDice", "CTHACK.Wealth", "", {
        withMax: asResource,
        rollable: asResource && dieFaces(attributes.wealthDice.value) > 0,
        lost: asResource && attributes.wealthDice.value !== attributes.wealthDice.max,
      }),
    )
  }
  const misc = game.settings.get("cthack", "MiscellaneousResource")
  if (misc && (context.unlocked || dieFaces(attributes.miscellaneous.value) > 0)) {
    resources.push(resource("miscellaneous", misc, ""))
  }
  const hp = context.system.hp
  return {
    cthResources: resources,
    cthHitDice: context.displayHD ? resource("hitDice", "CTHACK.HitDice", "") : null,
    cthHp: context.displayHP
      ? {
          value: hp.value,
          max: hp.max,
          pct: hp.max > 0 ? Math.clamp(Math.round((100 * hp.value) / hp.max), 0, 100) : 0,
          pips: Array.from({ length: Math.min(Number(hp.max) || 0, 20) }, (_, i) => i < hp.value),
        }
      : null,
    cthDamages: ["armedDamage", "unarmedDamage"].map((key) => ({
      key,
      label: game.i18n.localize(key === "armedDamage" ? "CTHACK.ArmedDamage" : "CTHACK.UnarmedDamage"),
      value: attributes[key].value,
      rollable: dieFaces(attributes[key].value) > 0,
      field: fields[key].fields.value,
      name: `system.attributes.${key}.value`,
    })),
    cthTheme: currentTheme(),
  }
}

/*
 * Contrôle de cohérence
 * - HandlebarsApplicationMixin (Foundry v14, client/applications/api/handlebars-application.mjs) : _configureRenderOptions
 *   appelle _configureRenderParts à chaque rendu et rend chaque partie avec le gabarit qu'elle renvoie ; changer le
 *   gabarit d'une partie y suffit. Le réglage demande un rechargement (requiresReload) : pas de fiche ouverte avec
 *   l'ancien gabarit.
 * - Actions reprises telles quelles par les gabarits des interfaces (applications/sheets/character.mjs) : rollSave lit
 *   target.closest("[data-save]").dataset.save ; rollResource et rollDamage lisent target.dataset.resource ;
 *   rollWeapon, rollMaterial et rollSanity lisent target.closest(".item").dataset.itemId ; createItem lit data-type et
 *   data-alt-type (touche Maj) ; toggleAdrenaline lit data-adrenaline. Menus contextuels : .character-contextmenu et
 *   .character-sidebar-contextmenu (li.dataset.itemId), .opponent-contextmenu sur la fiche d'Opposant.
 * - Glisser-déposer : ActorSheetV2 lie son DragDrop sur .draggable ; _onDragStart de la fiche lit data-item-id, ou
 *   [data-drag="true"] avec data-drag-type, data-drag-target et data-drag-value.
 * - Valeurs des dés du système (config/system.mjs) : chaînes « d4 » à « d12 », « 0 » (épuisé) et « 1 » (dégâts fixes),
 *   d'où dieFaces. Math.clamp existe dans Foundry v14 (utilisé par applications/sheets/opponent.mjs).
 * - Handlebars.SafeString : sortie HTML des helpers ; la valeur d'un dé est échappée par foundry.utils.escapeHTML.
 */
