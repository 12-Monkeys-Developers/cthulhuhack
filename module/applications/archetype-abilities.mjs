import { RollDialog } from "./roll-dialog.mjs"

/**
 * What to display for an ability of an archetype, known by its uuid.
 * @param {string} uuid
 * @returns {{uuid: string, name: string, img: string, isMissing: boolean}}
 */
export function getAbilityDisplay(uuid) {
  const ability = fromUuidSync(uuid, { strict: false })
  const ItemClass = CONFIG.Item.documentClass
  const isDefaultImg = !ability?.img || ability.img === ItemClass.DEFAULT_ICON
  return {
    uuid,
    name: ability?.name ?? game.i18n.localize("CTHACK.ArchetypeAbilities.missing"),
    img: isDefaultImg ? ItemClass.getDefaultArtwork({ type: "ability" }).img : ability.img,
    isMissing: !ability,
  }
}

/**
 * Load an ability. A player may have no access to the compendium it comes from.
 * @param {string|null} uuid
 * @returns {Promise<CtHackItem|null>}
 */
export async function loadAbility(uuid) {
  if (!uuid) return null
  try {
    const ability = await fromUuid(uuid)
    return ability?.type === "ability" ? ability : null
  } catch (error) {
    console.warn(error)
    return null
  }
}

/**
 * Offer the abilities of an archetype dropped on a character, then add the chosen ones : the primary one is checked,
 * the player checks one (campaign) or two (one-shot) secondary ones. The rule is displayed, not enforced.
 * @param {CtHackActor} actor The character
 * @param {{name: string, img: string, system: object}} archetype The data of the archetype
 * @returns {Promise<void>}
 */
export async function offerArchetypeAbilities(actor, archetype) {
  const { primary = null, secondary = [] } = archetype.system.abilities ?? {}
  if (!primary && !secondary.length) return

  const loaded = await Promise.all([primary, ...secondary].map(loadAbility))
  const [primaryAbility, ...secondaryAbilities] = loaded
  const expected = secondary.length + (primary ? 1 : 0)
  const abilities = loaded.filter(Boolean)
  if (abilities.length < expected) ui.notifications.warn(game.i18n.format("CTHACK.ArchetypeAbilities.unavailable", { name: archetype.name }))
  if (!abilities.length) return

  const prepare = async (ability) => {
    const isOwned = !!actor._findSameItem(ability)
    return {
      uuid: ability.uuid,
      name: ability.name,
      img: ability.displayImg,
      description: await foundry.applications.ux.TextEditor.implementation.enrichHTML(ability.system.description),
      isOwned,
      checked: ability === primaryAbility && !isOwned,
    }
  }
  const content = await RollDialog.renderContent("systems/cthack/templates/dialog/archetype-abilities.hbs", {
    archetype,
    groups: [
      { label: "CTHACK.ArchetypeAbilities.primary", abilities: primaryAbility ? [await prepare(primaryAbility)] : [] },
      { label: "CTHACK.ArchetypeAbilities.secondary", hint: "CTHACK.ArchetypeAbilities.rule", abilities: await Promise.all(secondaryAbilities.filter(Boolean).map(prepare)) },
    ].filter((group) => group.abilities.length),
  })
  const chosen = await foundry.applications.api.DialogV2.wait({
    window: { title: "CTHACK.Abilities" },
    classes: RollDialog.CLASSES,
    position: { width: RollDialog.WIDTH },
    content,
    buttons: [
      { action: "skip", label: "CTHACK.ArchetypeAbilities.skip", callback: () => [] },
      {
        action: "add",
        label: "CTHACK.ArchetypeAbilities.add",
        icon: "fa-solid fa-check",
        default: true,
        callback: (event, button) => Array.from(button.form.querySelectorAll('input[name="ability"]:checked'), (input) => input.value),
      },
    ],
    rejectClose: false,
  })
  if (!chosen?.length) return
  for (const ability of abilities.filter(({ uuid }) => chosen.includes(uuid))) await actor.addItem(ability.toObject())
}
