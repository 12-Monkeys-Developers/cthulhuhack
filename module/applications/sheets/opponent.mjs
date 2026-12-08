import CtHackActorSheet from "./actor.mjs"
import { CombatCard } from "../../chat/combat-card.mjs"
import { themeParts } from "../../themes.mjs"

const { ux } = foundry.applications

export default class CtHackOpponentSheet extends CtHackActorSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["opponent"],
    window: {
      contentClasses: ["opponent-content", "opponent-section"],
    },
    position: {
      width: 600,
      height: 500,
    },
    actions: {
      createItem: CtHackOpponentSheet.#onCreateItem,
      requestDefense: CtHackOpponentSheet.#onRequestDefense,
      rollSanity: CtHackOpponentSheet.#onSanityRoll,
    },
  }

  /** @override */
  static PARTS = {
    header: {
      template: "systems/cthack/templates/sheets/parts/opponent-header.hbs",
    },
    tabs: {
      template: "templates/generic/tab-navigation.hbs",
    },
    description: {
      template: "systems/cthack/templates/sheets/parts/opponent-description.hbs",
    },
    combat: {
      template: "systems/cthack/templates/sheets/parts/opponent-combat.hbs",
    },
  }

  /** @override */
  static TABS = {
    primary: {
      tabs: [
        { id: "description", icon: "", label: "CTHACK.Description" },
        { id: "combat", icon: "", label: "CTHACK.OpponentCombatTab" },
      ],
      initial: "description",
    },
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options)

    context.attacks = []
    const attacksRaw = this.document.itemTypes.attack.toSorted((a, b) => a.sort - b.sort)
    for (const attack of attacksRaw) {
      attack.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(attack.system.description, {
        async: true,
      })
      context.attacks.push(attack)
    }

    context.magics = []
    const magicsRaw = this.document.itemTypes.magic.toSorted((a, b) => a.sort - b.sort)
    for (const magic of magicsRaw) {
      magic.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(magic.system.description, {
        async: true,
      })
      context.magics.push(magic)
    }

    context.opponentAbilities = []
    const opponentAbilitiesRaw = this.document.itemTypes.opponentAbility.toSorted((a, b) => a.sort - b.sort)
    for (const ability of opponentAbilitiesRaw) {
      ability.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(ability.system.description, {
        async: true,
      })
      context.opponentAbilities.push(ability)
    }

    context.enrichedDescription = await ux.TextEditor.implementation.enrichHTML(this.document.system.description, {
      async: true,
    })
    context.hasShortDescription = !!this.document.system.shortDescription
    context.opponentHitDice = SYSTEM.OPPONENT_HIT_DICE

    return context
  }

  /**
   * Gabarits de l'interface choisie par le joueur (6.5.0).
   * @override
   */
  _configureRenderParts(options) {
    return themeParts("opponent", super._configureRenderParts(options))
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options)

    // Context menu for opponent items
    new foundry.applications.ux.ContextMenu.implementation(this.element, ".opponent-contextmenu", this._getEntryContextOptions(), { jQuery: false })
  }

  /** @override */
  async _onDropItem(event, data) {
    if (!this.isEditMode) return false
    const item = await fromUuid(data.uuid)
    // Only magic, attack and opponent-ability items can be dropped
    if (["archetype", "ability", "item", "weapon", "definition"].includes(item.type)) return false
    return super._onDropItem(event, data)
  }

  /**
   * Intercept form submission to compute derived values when hitDice changes.
   * @override
   */
  _prepareSubmitData(event, form, formData, updateData) {
    const submitData = super._prepareSubmitData(event, form, formData, updateData)
    // When hitDice changes, recompute HP max and malus while preserving any current wound.
    const newHitDice = submitData.system?.hitDice
    if (newHitDice !== undefined && newHitDice !== this.document.system.hitDice) {
      const newMax = 4 * newHitDice
      const oldMax = this.document.system.hp.max
      const oldValue = this.document.system.hp.value
      const wound = Math.max(0, oldMax - oldValue)
      submitData.system.hp ??= {}
      submitData.system.hp.max = newMax
      submitData.system.hp.value = Math.clamp(newMax - wound, 0, newMax)
      submitData.system.malus = -1 * (newHitDice - 1)
    }
    return submitData
  }

  /**
   * Context menu options for opponent items.
   * @returns {Array}
   */
  _getEntryContextOptions() {
    return [
      {
        label: game.i18n.localize("CTHACK.ContextMenuUse"),
        icon: '<i class="fas fa-check"></i>',
        visible: (li) => {
          const item = this.document.items.get(li.dataset.itemId)
          return item.isOwner && item.type === "opponentAbility" && item.system.isUsable
        },
        onClick: (event, li) => {
          const item = this.document.items.get(li.dataset.itemId)
          item.system.use()
          this.render()
        },
      },
      {
        label: game.i18n.localize("CTHACK.ContextMenuResetUse"),
        icon: '<i class="fa-solid fa-0"></i>',
        visible: (li) => {
          const item = this.document.items.get(li.dataset.itemId)
          return item.isOwner && item.type === "opponentAbility" && item.system.isResetable
        },
        onClick: (event, li) => {
          const item = this.document.items.get(li.dataset.itemId)
          item.system.resetUse()
          this.render()
        },
      },
      {
        label: game.i18n.localize("CTHACK.ContextMenuIncreaseUse"),
        icon: '<i class="fa-solid fa-plus"></i>',
        visible: (li) => {
          const item = this.document.items.get(li.dataset.itemId)
          return item.isOwner && item.type === "opponentAbility" && item.system.isIncreaseable
        },
        onClick: (event, li) => {
          const item = this.document.items.get(li.dataset.itemId)
          item.system.increase()
          this.render()
        },
      },
      {
        label: game.i18n.localize("CTHACK.ContextMenuEdit"),
        icon: '<i class="fas fa-edit"></i>',
        visible: (li) => {
          const item = this.document.items.get(li.dataset.itemId)
          return item.isOwner
        },
        onClick: (event, li) => {
          const item = this.document.items.get(li.dataset.itemId)
          item.sheet.render(true)
        },
      },
      {
        label: game.i18n.localize("CTHACK.ContextMenuDelete"),
        icon: '<i class="fas fa-trash"></i>',
        visible: (li) => {
          const item = this.document.items.get(li.dataset.itemId)
          return item.isOwner
        },
        onClick: async (event, li) => {
          const item = this.document.items.get(li.dataset.itemId)
          await this.document.deleteEmbeddedDocuments("Item", [item.id])
        },
      },
    ]
  }

  /**
   * Handle creating a new item for the opponent.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onCreateItem(event, target) {
    const type = target.dataset.type
    const name = game.i18n.format("CTHACK.ItemNew", { type: game.i18n.localize(`CTHACK.ItemType${type.capitalize()}`) })
    const itemData = { name, type }
    return await this.document.createEmbeddedDocuments("Item", [itemData], { renderSheet: true })
  }

  /**
   * Handle using an attack against the targeted character : its players are asked for a save.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onRequestDefense(event, target) {
    event.stopPropagation()
    const li = target.closest(".item")
    const itemId = li.dataset.itemId
    const item = this.document.items.get(itemId)
    await CombatCard.requestDefense(this.document, item)
  }

  /**
   * Handle rolling sanity.
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onSanityRoll(event, target) {
    event.stopPropagation()
    const li = target.closest(".item")
    const itemId = li.dataset.itemId
    const item = this.document.items.get(itemId)
    await this.document.rollSanity(item, { event })
    this.render()
  }
}
