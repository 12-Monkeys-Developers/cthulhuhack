const { DialogV2 } = foundry.applications.api

/**
 * Icon of each status of an item: equipped, unequipped, home.
 * @type {Record<string, string>}
 */
export const SIZE_ICONS = Object.freeze({ equipped: "fa-user-shield", unequipped: "fa-suitcase", home: "fa-house" })

/**
 * Can the status of an item change : any weapon or object with the Size setting, only a Protection without it.
 * @param {CtHackItem} item
 * @returns {boolean}
 */
export function hasSizeStatus(item) {
  if (!["item", "weapon"].includes(item.type)) return false
  return game.settings.get("cthack", "useSize") || !!item.system.isProtection
}

/**
 * Icon and tooltip of the status button of an item. Without the Size setting, a Protection is only equipped or not.
 * @param {CtHackItem} item A weapon or an object
 * @returns {{sizeIcon: string, sizeLabel: string}} Empty strings when the item has no status
 */
export function getSizeDisplay(item) {
  if (!hasSizeStatus(item)) return { sizeIcon: "", sizeLabel: "" }
  const { status, equipped, unequipped } = item.system.size
  const useSize = game.settings.get("cthack", "useSize")
  const shown = useSize || status === SYSTEM.SIZE.equipped.id ? status : SYSTEM.SIZE.unequipped.id
  const parts = [`${game.i18n.localize("CTHACK.Status")} : ${game.i18n.localize(SYSTEM.SIZE[shown].label)}`]
  if (useSize) {
    parts.push(`${game.i18n.localize("CTHACK.ItemSizeEquipped")} : ${equipped}`)
    if (unequipped > 0) parts.push(`${game.i18n.localize("CTHACK.ItemSizeUnequipped")} : ${unequipped}`)
  }
  return { sizeIcon: SIZE_ICONS[shown], sizeLabel: parts.join(" · ") }
}

/**
 * Equip or unequip an item.
 * @param {CtHackItem} item A weapon or an object
 * @returns {Promise<CtHackItem>}
 */
export async function toggleEquipped(item) {
  const { equipped, unequipped } = SYSTEM.SIZE
  return await item.update({ "system.size.status": item.system.size.status === equipped.id ? unequipped.id : equipped.id })
}

/**
 * Give an item its next status: equipped, unequipped, then home. Without the Size setting, equipped or not.
 * @param {CtHackItem} item A weapon or an object
 * @returns {Promise<CtHackItem>}
 */
export async function changeItemSize(item) {
  if (!game.settings.get("cthack", "useSize")) return await toggleEquipped(item)
  const statuses = Object.keys(SYSTEM.SIZE)
  const next = statuses[(statuses.indexOf(item.system.size.status) + 1) % statuses.length]
  return await item.update({ "system.size.status": next })
}

/**
 * Remove a condition of a character after a confirmation. Its effect is deleted with it (CtHackItem#_onDelete).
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
  await item.delete()
}
