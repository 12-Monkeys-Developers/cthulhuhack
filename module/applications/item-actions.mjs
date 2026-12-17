const { DialogV2 } = foundry.applications.api

/**
 * Icon of each status of an item: equipped, unequipped, home.
 * @type {Record<string, string>}
 */
export const SIZE_ICONS = Object.freeze({ equipped: "fa-user-shield", unequipped: "fa-suitcase", home: "fa-house" })

/**
 * Give an item its next status: equipped, unequipped, then home.
 * @param {CtHackItem} item A weapon or an object
 * @returns {Promise<CtHackItem>}
 */
export async function changeItemSize(item) {
  const statuses = Object.keys(SYSTEM.SIZE)
  const next = statuses[(statuses.indexOf(item.system.size.status) + 1) % statuses.length]
  return await item.update({ "system.size.status": next })
}

/**
 * Remove a condition of a character and its effect, after a confirmation.
 * @param {CtHackItem} item The condition
 * @returns {Promise<void>}
 */
export async function removeCondition(item) {
  const confirmed = await DialogV2.confirm({
    classes: ["cthack", "themed", "theme-dark"],
    window: { title: "CTHACK.Manager.RemoveCondition" },
    content: `<p>${game.i18n.format("CTHACK.Manager.RemoveConditionConfirm", { name: foundry.utils.escapeHTML(item.name) })}</p>`,
    rejectClose: false,
    modal: true,
  })
  if (!confirmed) return
  await item.parent.deleteEffectFromItem(item)
  await item.delete()
}
