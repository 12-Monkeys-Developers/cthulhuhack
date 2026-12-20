/**
 * @extends {Item}
 */
export default class CtHackItem extends Item {
  /** The icon of Foundry for every item, which was the default one of all the types except magic before 7.0.0. */
  static DEFAULT_ICON = "icons/svg/item-bag.svg"

  /** The default icon of each type. */
  static DEFAULT_ICONS = Object.freeze({
    weapon: "systems/cthack/ui/weapons/colt-m1911.png",
    item: "systems/cthack/ui/icons/backpack.png",
    ability: "systems/cthack/ui/icons/inspiration.png",
    magic: "systems/cthack/ui/icons/spell-book.png",
    attack: "systems/cthack/ui/icons/punch-blast.png",
    opponentAbility: "systems/cthack/ui/icons/sunken-eye.png",
    definition: "systems/cthack/ui/icons/first-aid-kit.png",
    archetype: "systems/cthack/ui/icons/drama-masks.png",
  })

  /**
   * Name of a new item : « Nouvelle arme », « Nouvel adversaire »… instead of the « Nouveau {type} » of Foundry, which does not
   * agree with the gender of the type. A number is added when the name is already taken, as Foundry does.
   * @inheritDoc
   */
  static defaultName({ type, parent, pack } = {}) {
    const key = `CTHACK.NewDocument.${type}`
    if (!type || !game.i18n.has(key)) return super.defaultName({ type, parent, pack })
    const name = game.i18n.localize(key)
    const collection = parent ? parent.getEmbeddedCollection(this.documentName) : pack ? game.packs.get(pack)?.index : game.collections.get(this.documentName)
    const taken = new Set(collection?.map((document) => document.name))
    if (!taken.has(name)) return name
    let count = 2
    while (taken.has(`${name} (${count})`)) count++
    return `${name} (${count})`
  }

  async _preUpdate(changed, options, user) {
    const allowed = await super._preUpdate(changed, options, user)
    if (allowed === false) return false

    // Nom d'avant le renommage, pour retrouver l'effet d'une condition créé avant la 7.0.0
    if (this.type === "definition") (options.conditionNames ??= {})[this.id] = this.name
  }

  /**
   * The effect of a condition follows its name. Done by the user who renamed the condition.
   * @inheritDoc
   */
  _onUpdate(changed, options, userId) {
    super._onUpdate(changed, options, userId)
    if (this.type !== "definition" || !this.actor || userId !== game.user.id || !("name" in changed)) return
    const effect = this.actor.getConditionEffect(this, options.conditionNames?.[this.id])
    if (effect && effect.name !== this.name) effect.update({ name: this.name })
  }

  /**
   * The effect of a condition is deleted with it, from a sheet, a macro or a module. Done by the user who deleted the condition.
   * @inheritDoc
   */
  _onDelete(options, userId) {
    super._onDelete(options, userId)
    if (this.type === "definition" && this.actor && userId === game.user.id) this.actor.deleteEffectFromItem(this)
  }

  /** @override */
  static getDefaultArtwork(itemData) {
    return { img: this.DEFAULT_ICONS[itemData.type] ?? this.DEFAULT_ICON }
  }

  /**
   * Checks if the item is unlocked.
   *
   * @returns {boolean} Returns true if the item is unlocked, false otherwise.
   */
  get isUnlocked() {
    return !this.system.locked
  }

  /**
   * The image to display : the default icon of the type instead of the bag of Foundry, kept by the items created before 7.0.0.
   * @returns {string}
   */
  get displayImg() {
    if (this.img && this.img !== CtHackItem.DEFAULT_ICON) return this.img
    return CtHackItem.getDefaultArtwork(this).img
  }

  /**
   * Send the description of the item to the chat.
   * @param {object} [messageData] Additional data of the message, such as its recipients
   * @returns {Promise<ChatMessage>}
   */
  async sendToChat(messageData = {}) {
    const enrichedDescription = await foundry.applications.ux.TextEditor.implementation.enrichHTML(this.system.description)
    return ChatMessage.create({
      user: game.user.id,
      speaker: ChatMessage.getSpeaker({ actor: this.actor, scene: canvas.scene }),
      content: await foundry.applications.handlebars.renderTemplate("systems/cthack/templates/chat/item-description.hbs", {
        item: { img: this.displayImg, name: this.name, enrichedDescription },
      }),
      ...messageData,
    })
  }
}
