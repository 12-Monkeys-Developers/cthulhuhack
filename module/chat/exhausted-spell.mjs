import { SYSTEM } from "../config/system.mjs"

/**
 * Casting a spell whose Sanity die is exhausted : no roll, but the character suffers a Temporary Insanity at once,
 * which the GM draws from the chat card.
 * @type {Object}
 */
export const ExhaustedSpell = {
  TEMPLATE: "systems/cthack/templates/chat/exhausted-spell.hbs",

  /** The Temporary Insanity table of the compendiums. */
  TABLES: {
    fr: "Compendium.cthack.gametables.RollTable.CFaiCtVZui0V2gMB",
    en: "Compendium.cthack.gametables-en.RollTable.7e5W0A3p3kHh6gqn",
  },

  /**
   * Ask for a confirmation, then tell the GMs in the chat that the character casts the spell.
   * @param {CtHackActor} actor The character.
   * @param {CtHackItem} item The exhausted spell.
   * @returns {Promise<ChatMessage|null>} The chat card, or null if the cast is not confirmed.
   */
  async cast(actor, item) {
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      classes: ["cthack", "themed", "theme-dark"],
      window: { title: "CTHACK.ExhaustedSpell.title" },
      content: `<p>${game.i18n.format("CTHACK.ExhaustedSpell.confirm", { spell: foundry.utils.escapeHTML(item.name) })}</p><p>${game.i18n.localize("CTHACK.ExhaustedSpell.rule")}</p>`,
      rejectClose: false,
      modal: true,
    })
    if (!confirmed) return null
    const spell = { actorUuid: actor.uuid, actorName: actor.token?.name ?? actor.name, name: item.name }
    // Réservé aux MJ, qui tirent la Folie passagère, et au joueur qui lance le sort
    return ChatMessage.create(
      {
        user: game.user.id,
        speaker: ChatMessage.getSpeaker({ actor }),
        content: await foundry.applications.handlebars.renderTemplate(ExhaustedSpell.TEMPLATE, { spell }),
        flags: { [SYSTEM.id]: { typeMessage: "exhaustedSpell", spell } },
      },
      { messageMode: "gm" },
    )
  },

  /**
   * Draw the Temporary Insanity, add it to the conditions of the character and write it on the card.
   * @param {ChatMessage} message The chat card.
   * @returns {Promise<void>}
   */
  async drawInsanity(message) {
    const spell = message.getFlag(SYSTEM.id, "spell")
    const actor = await fromUuid(spell.actorUuid)
    if (!actor) {
      ui.notifications.warn(game.i18n.format("CTHACK.Card.targetNotFound", { name: spell.actorName }))
      return
    }
    const table = await fromUuid(game.i18n.lang === "fr" ? ExhaustedSpell.TABLES.fr : ExhaustedSpell.TABLES.en)
    const results = table ? (await table.roll()).results : []
    const condition = results[0]?.documentUuid ? await fromUuid(results[0].documentUuid) : null
    if (!condition) {
      ui.notifications.warn(game.i18n.localize("CTHACK.ExhaustedSpell.noTable"))
      return
    }
    await actor.addItem(condition.toObject())
    await message.update({
      content: await foundry.applications.handlebars.renderTemplate(ExhaustedSpell.TEMPLATE, { spell, insanity: condition.name }),
    })
  },

  /**
   * Activate the button of the card, kept for the GM only.
   * @param {ChatMessage} message The chat message.
   * @param {HTMLElement} html The rendered message.
   */
  activateButton(message, html) {
    const button = html.querySelector(".draw-insanity")
    if (!button) return
    if (!game.user.isGM) {
      button.remove()
      return
    }
    button.addEventListener("click", async () => {
      button.disabled = true
      try {
        await ExhaustedSpell.drawInsanity(message)
      } finally {
        button.disabled = false
      }
    })
  },
}
