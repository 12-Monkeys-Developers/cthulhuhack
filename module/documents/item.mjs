/**
 * @extends {Item}
 */
export default class CtHackItem extends Item {
  static DEFAULT_ICON_MAGIC = "/systems/cthack/ui/icons/spell-book.png"
  static DEFAULT_ICON = "icons/svg/item-bag.svg"

  async _preCreate(data, options, user) {
    const allowed = await super._preCreate(data, options, user)
    if (allowed === false) return false

    // La clé d'une capacité custom est le nom en slug
    if (this.type === "ability" && this.system.isCustom) {
      this.updateSource({ "system.key": this.name.slugify() })
    }
  }

  async _preUpdate(changed, options, user) {
    const allowed = await super._preUpdate(changed, options, user)
    if (allowed === false) return false

    // Nom d'avant le renommage, pour retrouver l'effet d'une condition créé avant la 7.0.0
    if (this.type === "definition") (options.conditionNames ??= {})[this.id] = this.name

    // La clé d'une capacité custom suit le nom : écrite dans la requête pour être enregistrée
    if (this.type !== "ability") return
    const isCustom = foundry.utils.getProperty(changed, "system.isCustom") ?? this.system.isCustom
    if (isCustom) {
      foundry.utils.setProperty(changed, "system.key", (changed.name ?? this.name).slugify())
    }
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

  /** override */
  static getDefaultArtwork(itemData) {
    if (itemData.type === "magic") {
      return { img: this.DEFAULT_ICON_MAGIC }
    }
    return { img: this.DEFAULT_ICON }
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
   * Checks if the item has an image.
   * @returns {boolean} Returns true if the item has an image, false otherwise.
   */
  get hasImage() {
    if (this.type === "magic") return this.img && this.img !== CtHackItem.DEFAULT_ICON_MAGIC
    else return this.img && this.img !== CtHackItem.DEFAULT_ICON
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
        item: { img: this.img, name: this.name, enrichedDescription },
      }),
      ...messageData,
    })
  }
}
