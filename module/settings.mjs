import CtHackSearch from "./applications/search.mjs"

export const registerSystemSettings = function () {
  /**
   * Revised option
   * Since 7.0.0 the revised rules always apply: the setting is no longer read nor shown, but it stays registered
   * so that world macros and modules reading it do not throw.
   */
  game.settings.register("cthack", "Revised", {
    name: "SETTINGS.RevisedName",
    hint: "SETTINGS.RevisedHint",
    scope: "world",
    config: false,
    type: Boolean,
    default: true,
    requiresReload: true,
  })

  /**
   * Fortune option: two tokens per character (revised rules)
   * The key stays "Adrenaline" and the tokens stay in system.attributes.adrenaline1/adrenaline2, so that existing worlds
   * keep their setting and their tokens.
   */
  game.settings.register("cthack", "Adrenaline", {
    name: "SETTINGS.AdrenalineName",
    hint: "SETTINGS.AdrenalineHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    requiresReload: true,
  })

  /**
   * Shared Fortune pool (first edition)
   * Since 7.0.0 the pool is no longer shown: the setting stays registered, hidden, so that world macros and modules
   * reading it do not throw.
   */
  game.settings.register("cthack", "FortuneAvailable", {
    name: "SETTINGS.FortuneAvailableName",
    hint: "SETTINGS.FortuneAvailableHint",
    scope: "world",
    config: false,
    type: Boolean,
    default: false,
    requiresReload: true,
  })

  /**
   * Value of the shared Fortune pool (first edition)
   * Hidden since 7.0.0, kept registered for the same reason as FortuneAvailable.
   */
  game.settings.register("cthack", "FortuneValue", {
    name: "SETTINGS.FortuneValueName",
    hint: "SETTINGS.FortuneValueHint",
    scope: "world",
    config: false,
    type: Number,
    default: 0,
    requiresReload: false,
  })

  /**
   * HitDice as resource option
   */
  game.settings.register("cthack", "HitDiceResource", {
    name: "SETTINGS.HitDiceResourceName",
    hint: "SETTINGS.HitDiceResourceHint",
    scope: "world",
    config: false,
    type: Boolean,
    default: false,
    requiresReload: true,
  })

  /**
   * Wealth as resource option
   */
  game.settings.register("cthack", "Wealth", {
    name: "SETTINGS.WealthName",
    hint: "SETTINGS.WealthHint",
    scope: "world",
    config: true,
    type: String,
    choices: {
      none: "SETTINGS.WealthNone",
      fixed: "SETTINGS.WealthFixedValue",
      resource: "SETTINGS.WealthResource",
    },
    default: "fixed",
    requiresReload: true,
  })

  /**
   * Miscellaneous resource option
   */
  game.settings.register("cthack", "MiscellaneousResource", {
    name: "SETTINGS.MiscellaneousResourceName",
    hint: "SETTINGS.MiscellaneousResourceHint",
    scope: "world",
    config: true,
    type: String,
    default: "",
    requiresReload: true,
  })

  /**
   * New HitDice Resource option
   */
  game.settings.register("cthack", "HealthDisplay", {
    name: "SETTINGS.HealthDisplayName",
    hint: "SETTINGS.HealthDisplayHint",
    scope: "world",
    config: true,
    type: String,
    choices: {
      hp: "SETTINGS.HealthDisplayHp",
      hd: "SETTINGS.HealthDisplayHd",
      both: "SETTINGS.HealthDisplayBoth",
    },
    default: "both",
    requiresReload: true,
  })

  game.settings.register("cthack", "displayOpponentMalus", {
    name: "SETTINGS.displayOpponentMalus",
    hint: "SETTINGS.displayOpponentMalusHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  })

  game.settings.register("cthack", "simultaneousDamage", {
    name: "SETTINGS.simultaneousDamage",
    hint: "SETTINGS.simultaneousDamageHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
  })

  /**
   * Use Size option for weapons and items (for Section 13 module)
   */
  game.settings.register("cthack", "useSize", {
    name: "SETTINGS.UseSizeName",
    hint: "SETTINGS.UseSizeHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    requiresReload: true,
  })

  /**
   * World key used for statistics
   */
  game.settings.register("cthack", "worldKey", {
    name: "Unique world key",
    scope: "world",
    config: false,
    type: String,
    default: "",
  })

  /**
   * Newest version whose release notes have been hidden by the user.
   */
  game.settings.register("cthack", "lastReleaseNotesSeen", {
    name: "Release notes hidden",
    scope: "user",
    config: false,
    type: String,
    default: "",
  })

  /**
   * Number of the last news of the publisher shown to the user.
   */
  game.settings.register("cthack", "lastNewsSeen", {
    name: "Last news seen",
    scope: "user",
    config: false,
    type: Number,
    default: 0,
  })

  /**
   * Display of the players window, normal or compact. Changed by the button of its title bar.
   */
  game.settings.register("cthack", "gmManagerCompact", {
    name: "Compact players window",
    scope: "user",
    config: false,
    type: Boolean,
    default: false,
  })

  /**
   * Display of the character sheets, normal or compact. Changed by the button of their title bar.
   */
  game.settings.register("cthack", "characterSheetCompact", {
    name: "Compact character sheets",
    scope: "user",
    config: false,
    type: Boolean,
    default: false,
  })

  /**
   * Compact sheet of the character linked to the user: its place on the screen, and whether to open it again when Foundry starts.
   */
  game.settings.register("cthack", "compactSheet", {
    name: "Place of the compact character sheet",
    scope: "user",
    config: false,
    type: Object,
    default: { left: 110, top: 100, isOpen: false },
  })

  /**
   * Search window : mode, kinds of documents and compendiums searched, kept for each user.
   */
  game.settings.register("cthack", "searchOptions", {
    name: "Options of the search window",
    scope: "user",
    config: false,
    type: Object,
    default: { mode: "fuzzy", nameOnly: false, scopes: { journals: true, actors: true, items: true, compendiums: true }, excludedPacks: [] },
  })
}

/**
 * Keyboard shortcuts, which each user can change in the controls of Foundry
 */
export const registerSystemKeybindings = function () {
  game.keybindings.register("cthack", "search", {
    name: "CTHACK.Search.Keybinding",
    editable: [{ key: "KeyF", modifiers: ["Control", "Shift"] }],
    onDown: () => {
      CtHackSearch.open()
      return true
    },
  })

  game.keybindings.register("cthack", "gmManager", {
    name: "CTHACK.Manager.Keybinding",
    editable: [{ key: "KeyG", modifiers: ["Alt"] }],
    restricted: true,
    onDown: () => {
      const manager = game.system.applicationManager
      if (manager.rendered) manager.close()
      else manager.render({ force: true })
      return true
    },
  })
}
