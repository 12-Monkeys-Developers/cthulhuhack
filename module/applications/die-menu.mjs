const { ux } = foundry.applications

/**
 * Values proposed for a die of a character or one of its items. A resource can not go beyond its maximum, which shows how high it can
 * be raised.
 * @param {CtHackActor} actor
 * @param {HTMLElement} target Element of the die: data-die is the key of an attribute, or "item" for the die of an item
 * @returns {ContextMenuEntry[]}
 */
export function getDieMenuItems(actor, target) {
  const key = target.dataset.die
  const isItem = key === "item"
  const document = isItem ? actor.items.get(target.closest("[data-item-id]").dataset.itemId) : actor
  const path = isItem ? "system.dice" : `system.attributes.${key}.value`
  const current = foundry.utils.getProperty(document, path)

  const faces = (die) => Number(String(die).replace("d", ""))
  const isCapped = !isItem && !(key in SYSTEM.DAMAGES) && !(key === "wealthDice" && game.settings.get("cthack", "Wealth") === "fixed")
  const max = (isCapped && faces(actor.system.attributes[key].max)) || Infinity
  const choices = key in SYSTEM.DAMAGES ? SYSTEM.DICE_DAMAGE_VALUES : SYSTEM.DICE_VALUES

  return Object.keys(choices)
    .filter((die) => faces(die) <= max)
    .map((die) => ({
      label: die,
      classes: die === current ? "is-current" : "",
      onClick: () => document.update({ [path]: die }),
    }))
}

/**
 * Create the menu opened by a right click on the dice of an application. To call once, on the first render.
 * @param {HTMLElement} element The element of the application, which is kept from one render to the next
 * @param {(target: HTMLElement) => ContextMenuEntry[]} getItems The values proposed for the die, none to keep the menu closed
 */
export function createDieMenu(element, getItems) {
  const menu = new ux.ContextMenu.implementation(element, "[data-die]", [], {
    jQuery: false,
    fixed: true, // Positioned at the cursor, outside the application: its scrolling columns do not crop it
    classes: ["cthack-context-menu", "die-menu"],
    onOpen: (target) => (menu.menuItems = getItems(target)),
  })
}
