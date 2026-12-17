import { highlightSuccessFailure } from "./chat.mjs"
import { configureDiceSoNice } from "./dice.mjs"
import { Macros } from "./macros.mjs"
import { SearchChat } from "./applications/research.mjs"

export function registerHooks() {
  Hooks.once("setup", function () {
    // Localize CONFIG objects once up-front
    for (const labels of Object.values(CONFIG.CTHACK)) {
      for (const [id, label] of Object.entries(labels)) labels[id] = game.i18n.localize(label)
    }
  })

  /**
   * Create a macro when dropping an entity on the hotbar
   * Item      - open roll dialog
   * Actor     - open actor sheet
   * Journal   - open journal sheet
   */
  Hooks.on("hotbarDrop", (bar, data, slot) => {
    if (["Actor", "Item", "JournalEntry", "roll"].includes(data.type)) {
      Macros.createCthackMacro(data, slot).catch((err) => console.error(err))
      return false
    }
  })

  // Dice-so-nice Ready
  Hooks.once("diceSoNiceReady", (dice3d) => {
    configureDiceSoNice(dice3d)
  })

  Hooks.on("renderChatMessageHTML", (app, html, data) => {
    highlightSuccessFailure(app, html, data)
    if (game.user.isGM) {
      html.querySelectorAll(".ask-roll-dice, .ask-defense-dice").forEach((btn) => {
        btn.style.display = "none"
      })
    } else {
      // Défense contre une attaque d'Opposant : message public, seuls les propriétaires du personnage attaqué ont le bouton
      html.querySelectorAll(".ask-defense-dice").forEach((btn) => {
        const { actorUuid, opponentTokenUuid, attackId, save, avantage } = btn.dataset
        const character = fromUuidSync(actorUuid)
        if (!character?.isOwner) {
          btn.style.display = "none"
          return
        }
        btn.addEventListener("click", (event) => {
          character.rollSave(save, { rollAdvantage: avantage || "=", defense: { opponentTokenUuid, attackId } })
        })
      })
      html.querySelectorAll(".ask-roll-dice").forEach((btn) => {
        btn.addEventListener("click", (event) => {
          const type = btn.dataset.type
          const value = btn.dataset.value
          // Messages created before 6.2.0 store "normal" for no advantage
          const avantage = !btn.dataset.avantage || btn.dataset.avantage === "normal" ? "=" : btn.dataset.avantage
          const character = game.user.character
          if (!character) return ui.notifications.warn(game.i18n.localize("CTHACK.Notifications.NoCharacter"))
          if (type === "resource") character.rollResource(value, { rollAdvantage: avantage })
          else if (type === "save") character.rollSave(value, { rollAdvantage: avantage })
        })
      })
    } // Search feature
    const typeMessage = data.message.flags.world?.type
    if (typeMessage === "searchPage") {
      //html.find("#ouvrirpage").click(async (event) => await SearchChat.onOpenJournalPage(event, data.message.flags.world?.searchPattern));
      //html.find("#highlight").click(async (event) => await SearchChat.toggleEnricher(event, data.message.flags.world?.searchPattern));
      const messageId = data.message._id
      const highlightBtn = html.querySelector("#highlight")
      if (highlightBtn) {
        highlightBtn.addEventListener("click", async (event) => {
          await SearchChat.toggleEnricher(event, data.message.flags.world?.searchPattern, messageId)
        })
      }
    }
  })
}
