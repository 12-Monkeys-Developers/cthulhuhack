// Import Modules
import { ASCII, SYSTEM_NAME, LOG_HEAD } from "./module/constants.mjs"
import { registerHandlebarsHelpers } from "./module/helpers.mjs"
import { registerSystemKeybindings, registerSystemSettings } from "./module/settings.mjs"
import { CthackUtils } from "./module/utils.mjs"
import { Macros } from "./module/macros.mjs"
import { registerHooks } from "./module/hooks.mjs"
import News from "./module/news.mjs"
import { setupTextEnrichers } from "./module/enrichers.mjs"
import { CombatCard } from "./module/chat/combat-card.mjs"
import { SearchSources } from "./module/utils/search-sources.mjs"

import { SYSTEM } from "./module/config/system.mjs"
export * from "./module/elements/_module.mjs"

globalThis.SYSTEM = SYSTEM

// Import modules
import * as models from "./module/data/_module.mjs"
import * as applications from "./module/applications/_module.mjs"
import * as documents from "./module/documents/_module.mjs"

Hooks.once("init", function () {
  console.log(LOG_HEAD + "Initialization of Cthulhu Hack system")
  console.log(ASCII)

  globalThis.cthack = game.system
  game.system.CONST = SYSTEM

  // Expose the system API
  game.system.api = {
    applications,
    models,
    documents,
  }

  game.cthack = {
    macros: Macros,
    /**
     * Open the search window and search a text.
     * @example game.cthack.search("Dozier", { mode: "exact", scopes: ["journals"] })
     */
    search: (query, options = {}) => applications.CtHackSearch.open({ query, ...options }),
  }
  SearchSources.registerHooks()

  // Combat without initiative : the GM orders the combatants, the Moments done and the attacks of the opponents are tracked
  CONFIG.Combat.documentClass = documents.CtHackCombat
  CONFIG.Combatant.documentClass = documents.CtHackCombatant
  CONFIG.ui.combat = applications.CtHackCombatTracker

  // Define socket
  game.socket.on("system.cthack", (data) => {
    CthackUtils.performSocketMesssage(data)
  })

  // Labels of the saves and of the attributes, localized in the "setup" hook. Kept for the modules (Token Action HUD) : the system reads SYSTEM.
  const getLabels = (entries) => Object.fromEntries(Object.values(entries).map(({ id, label }) => [id, label]))
  CONFIG.CTHACK = { saves: getLabels(SYSTEM.SAVES), attributes: getLabels({ ...SYSTEM.RESOURCES, ...SYSTEM.DAMAGES }) }

  // Define custom Entity classes
  CONFIG.Actor.documentClass = documents.CtHackActor
  CONFIG.Actor.dataModels = {
    character: models.CtHackCharacter,
    opponent: models.CtHackOpponent,
  }

  CONFIG.Item.documentClass = documents.CtHackItem
  CONFIG.Item.dataModels = {
    ability: models.CtHackAbility,
    archetype: models.CtHackArchetype,
    attack: models.CtHackAttack,
    definition: models.CtHackDefinition,
    item: models.CtHackItem,
    magic: models.CtHackMagic,
    weapon: models.CtHackWeapon,
    opponentAbility: models.CtHackOpponentAbility,
  }

  CONFIG.Actor.compendiumBanner = "systems/cthack/ui/cthulhu-hack-banner.webp"
  CONFIG.Item.compendiumBanner = "systems/cthack/ui/cthulhu-hack-banner.webp"
  CONFIG.JournalEntry.compendiumBanner = "systems/cthack/ui/cthulhu-hack-banner.webp"
  CONFIG.RollTable.compendiumBanner = "systems/cthack/ui/cthulhu-hack-banner.webp"
  CONFIG.Scene.compendiumBanner = "systems/cthack/ui/cthulhu-hack-banner.webp"
  CONFIG.Macro.compendiumBanner = "systems/cthack/ui/cthulhu-hack-banner.webp"

  // Register sheet application classes
  // themes: null : pas de choix de thème dans la configuration des fiches, elles imposent le thème sombre (document-sheet-mixin.mjs)
  foundry.documents.collections.Actors.unregisterSheet("core", foundry.applications.sheets.ActorSheetV2)
  foundry.documents.collections.Actors.registerSheet(SYSTEM_NAME, applications.PersonnageSheet, {
    types: ["character"],
    label: "CTHACK.SheetClassCharacter",
    makeDefault: true,
    themes: null,
  })
  foundry.documents.collections.Actors.registerSheet(SYSTEM_NAME, applications.AdversaireSheet, {
    types: ["opponent"],
    label: "CTHACK.SheetClassOpponent",
    makeDefault: true,
    themes: null,
  })

  foundry.documents.collections.Items.unregisterSheet("core", foundry.appv1.sheets.ItemSheet)
  foundry.documents.collections.Items.registerSheet(SYSTEM_NAME, applications.CapaciteSheet, {
    types: ["ability"],
    makeDefault: true,
    themes: null,
  })
  foundry.documents.collections.Items.registerSheet(SYSTEM_NAME, applications.ObjetSheet, {
    types: ["item"],
    makeDefault: true,
    themes: null,
  })
  foundry.documents.collections.Items.registerSheet(SYSTEM_NAME, applications.ArmeSheet, {
    types: ["weapon"],
    makeDefault: true,
    themes: null,
  })
  foundry.documents.collections.Items.registerSheet(SYSTEM_NAME, applications.MagieSheet, {
    types: ["magic"],
    makeDefault: true,
    themes: null,
  })
  foundry.documents.collections.Items.registerSheet(SYSTEM_NAME, applications.ArchetypeSheet, {
    types: ["archetype"],
    makeDefault: true,
    themes: null,
  })
  foundry.documents.collections.Items.registerSheet(SYSTEM_NAME, applications.AttaqueSheet, {
    types: ["attack"],
    makeDefault: true,
    themes: null,
  })
  foundry.documents.collections.Items.registerSheet(SYSTEM_NAME, applications.AdversaireCapaciteSheet, {
    types: ["opponentAbility"],
    makeDefault: true,
    themes: null,
  })
  foundry.documents.collections.Items.registerSheet(SYSTEM_NAME, applications.DefinitionSheet, {
    types: ["definition"],
    makeDefault: true,
    themes: null,
  })

  // Dice system configuration
  CONFIG.Dice.rolls.push(documents.CtHackRoll)

  // Register Handlebars Helpers
  registerHandlebarsHelpers()

  // Register System Settings
  registerSystemSettings()
  registerSystemKeybindings()

  // Register Hooks
  registerHooks()
  News.registerHooks()

  // Add a custom sidebar tab
  CONFIG.ui.sidebar.TABS.cthack = {
    active: false,
    icon: `cthack`,
    tooltip: `Cthulhu Hack`,
  }
  CONFIG.ui.cthack = applications.CthackSidebarMenu

  // Setup Text Enrichers
  setupTextEnrichers((anchor) => {
    applications.CthulhuHackManager.askRollForAll(anchor.dataset.rollType, anchor.dataset.rollTarget, anchor.dataset.rollTitle, anchor.dataset.rollAvantage)
  })

  // Other Document Configuration
  CONFIG.ChatMessage.documentClass = documents.CtHackChatMessage
  CONFIG.ChatMessage.dataModels = {
    card: models.CtHackCardMessage,
  }

  // Queries : a player asks the active GM to update a chat card he cannot modify
  CONFIG.queries["cthack.updateCard"] = CombatCard._handleUpdateQuery
  CONFIG.queries["cthack.markDefended"] = CombatCard._handleDefendedQuery
  // Queries : a player's roll against an opponent asks the active GM to use one of its attacks
  CONFIG.queries["cthack.useOpponentAction"] = documents.CtHackCombat._handleUseActionQuery

  console.log(LOG_HEAD + "Cthulhu Hack system initialized")
})

// Register world usage statistics
async function registerWorldCount(registerKey) {
  if (!game.user.isGM) return

  // Asynchronous : the interface is not blocked while waiting for the server
  try {
    let worldKey = game.settings.get(registerKey, "worldKey")
    if (!worldKey) {
      worldKey = foundry.utils.randomID(32)
      await game.settings.set(registerKey, "worldKey", worldKey)
    }

    // Simple API counter
    const worldData = {
      register_key: registerKey,
      world_key: worldKey,
      foundry_version: `${game.release.generation}.${game.release.build}`,
      system_name: game.system.id,
      system_version: game.system.version,
    }

    await fetch("https://worlds.qawstats.info/worlds-counter", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(worldData),
    })
  } catch (error) {
    console.warn(LOG_HEAD + "World count registration failed", error)
  }
}

Hooks.once("ready", function () {
  // Local development is told apart by its version, "#{VERSION}#"
  registerWorldCount("cthack")

  // Game Manager
  game.system.applicationManager = new applications.CthulhuHackManager()
  // Used by the "Players status" macro of the compendium, and by the copies imported in the worlds
  game.cthack.gmManager = game.system.applicationManager
  if (game.user.isGM) {
    game.system.applicationManager.render(true)
  }

  // Release notes, for the GM after an update of the system
  applications.ReleaseNotes.displayUnseen()

  // News of the publisher, read online, for the GM
  News.displayUnseen()

  // Compact sheet left open by the user
  const sheet = game.user.character?.sheet
  if (sheet instanceof applications.PersonnageSheet) sheet.reopenCompact()

  console.log(LOG_HEAD + game.i18n.localize("CTHACK.Logs.ReadyEnd"))
})
