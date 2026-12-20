import { ROLL_TYPE, SYSTEM } from "../config/system.mjs"

/**
 * Card status of a combat card (weapon roll with simultaneous damage).
 * @type {Readonly<Record<string, string>>}
 */
export const COMBAT_STATUS = Object.freeze({
  NONE: "",
  AWAITING_PLAYER: "awaitingPlayerDamage",
  AWAITING_GM: "awaitingGmDamage",
  AWAITING_HIT_DICE: "awaitingHitDice",
  AWAITING_OPPONENT_DICE: "awaitingOpponentDice",
  RESOLVED: "resolved",
  NO_DAMAGE: "noDamage",
  OTHER_ACTION: "otherAction",
  NO_RIPOSTE: "noRiposte",
})

/**
 * Data of a chat message of type "card": every roll card of the system.
 * The card is rendered from this data and the message rolls (rolls[0] : the main roll, rolls[1] : the damage roll of a combat card).
 */
export default class CtHackCardMessage extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields
    const participant = () => ({
      uuid: new fields.StringField({ required: true, blank: true, initial: "" }),
      tokenUuid: new fields.StringField({ required: true, blank: true, initial: "" }),
      name: new fields.StringField({ required: true, blank: true, initial: "" }),
      img: new fields.StringField({ required: true, blank: true, initial: "" }),
      type: new fields.StringField({ required: true, blank: true, initial: "" }),
    })
    return {
      rollType: new fields.StringField({ required: true, choices: Object.values(ROLL_TYPE), initial: ROLL_TYPE.SAVE }),
      // Label of the roll : the save, the resource, the item or the attack
      label: new fields.StringField({ required: true, blank: true, initial: "" }),
      itemName: new fields.StringField({ required: true, blank: true, initial: "" }),
      actor: new fields.SchemaField(participant()),
      target: new fields.SchemaField(
        {
          ...participant(),
          armor: new fields.NumberField({ required: true, nullable: true, initial: null }),
          malus: new fields.NumberField({ required: true, nullable: true, initial: null }),
        },
        { nullable: true, initial: null },
      ),
      targetsCount: new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, initial: 0 }),
      // Save or weapon roll : how the threshold is computed
      check: new fields.SchemaField({
        base: new fields.NumberField({ required: true, nullable: true, integer: true, initial: null }),
        adversity: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
        threshold: new fields.NumberField({ required: true, nullable: true, integer: true, initial: null }),
        hiddenMalus: new fields.NumberField({ required: true, nullable: true, initial: null }),
        modifiers: new fields.ArrayField(new fields.StringField()),
        // Bonus given by an ability (Ambitious)
        bonuses: new fields.ArrayField(
          new fields.SchemaField({
            label: new fields.StringField({ required: true, blank: true, initial: "" }),
            value: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
          }),
        ),
      }),
      advantage: new fields.StringField({ required: true, blank: true, initial: "" }),
      // Advantage : the abilities which give it
      advantages: new fields.ArrayField(new fields.StringField()),
      // Disadvantage : its reasons (heavy armor, condition, GM)
      disadvantages: new fields.ArrayField(new fields.StringField()),
      result: new fields.StringField({ required: true, blank: true, choices: ["", "success", "failure"], initial: "" }),
      // Attack, or defense against an opponent : natural 1 (success) or natural 20 (failure)
      critical: new fields.StringField({ required: true, blank: true, choices: ["", "success", "failure"], initial: "" }),
      // Resource, material or sanity roll : dice lost on a failure
      resource: new fields.SchemaField({
        from: new fields.StringField({ required: true, blank: true, initial: "" }),
        to: new fields.StringField({ required: true, blank: true, initial: "" }),
      }),
      // Sanity roll (magic) : character's Sanity dice lost when the spell or ritual reaches 0
      sanityLost: new fields.SchemaField({
        from: new fields.StringField({ required: true, blank: true, initial: "" }),
        to: new fields.StringField({ required: true, blank: true, initial: "" }),
      }),
      // Material roll of a protection (failure) : armor points lost
      armorLost: new fields.SchemaField(
        {
          from: new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, initial: 0 }),
          to: new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, initial: 0 }),
        },
        { nullable: true, initial: null },
      ),
      // Weapon jammed by a natural 20 : its material die goes down, empty for a weapon without die
      jammed: new fields.SchemaField(
        {
          from: new fields.StringField({ required: true, blank: true, initial: "" }),
          to: new fields.StringField({ required: true, blank: true, initial: "" }),
        },
        { nullable: true, initial: null },
      ),
      // Damage dealt : by the damage roll itself, or by the damage roll of a combat card
      damage: new fields.SchemaField(
        {
          side: new fields.StringField({ required: true, choices: ["character", "opponent"], initial: "character" }),
          source: new fields.StringField({ required: true, blank: true, initial: "" }),
          formula: new fields.StringField({ required: true, blank: true, initial: "" }),
          total: new fields.NumberField({ required: true, nullable: false, initial: 0 }),
          // 2 for a critical or a damage doubled by the player, 4 for both : the die and the bonus are multiplied, before the armor
          multiplier: new fields.NumberField({ required: true, nullable: false, integer: true, min: 1, initial: 1 }),
          bonus: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
          // The armor below is already doubled or ignored
          armorEffect: new fields.StringField({ required: true, choices: Object.keys(SYSTEM.ARMOR_EFFECTS), initial: "normal" }),
          armor: new fields.NumberField({ required: true, nullable: false, min: 0, initial: 0 }),
          real: new fields.NumberField({ required: true, nullable: false, min: 0, initial: 0 }),
          applied: new fields.BooleanField({ required: true, initial: false }),
          hpBefore: new fields.NumberField({ required: true, nullable: true, initial: null }),
          hpAfter: new fields.NumberField({ required: true, nullable: true, initial: null }),
        },
        { nullable: true, initial: null },
      ),
      // Santé gérée en Dés de vie : le personnage blessé fait un jet de ressource de son Dé de vie au lieu de perdre des PV
      hitDiceRolled: new fields.BooleanField({ required: true, initial: false }),
      // Attaque déclarée dans la fenêtre de jet : clé de l'attribut de dégâts du personnage (armé ou sans arme)
      attackDamage: new fields.StringField({ required: true, blank: true, choices: ["", "armedDamage", "unarmedDamage"], initial: "" }),
      // Dégâts de l'attaque déclarée, d'après l'arme et les choix du joueur. Absent des cartes d'avant la 7.0.0 : dé du personnage
      attackDetail: new fields.SchemaField(
        {
          dice: new fields.StringField({ required: true, blank: true, initial: "" }),
          bonus: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
          maximum: new fields.BooleanField({ required: true, initial: false }),
          doubled: new fields.BooleanField({ required: true, initial: false }),
          armorEffect: new fields.StringField({ required: true, choices: Object.keys(SYSTEM.ARMOR_EFFECTS), initial: "normal" }),
        },
        { nullable: true, initial: null },
      ),
      combat: new fields.StringField({ required: true, blank: true, choices: Object.values(COMBAT_STATUS), initial: COMBAT_STATUS.NONE }),
      // Attaque de l'Opposant décomptée par ce jet dans le suivi de combat, rendue s'il ne riposte pas
      usedAction: new fields.SchemaField(
        {
          combatantUuid: new fields.StringField({ required: true, blank: true, initial: "" }),
          round: new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, initial: 0 }),
        },
        { nullable: true, initial: null },
      ),
      // Sauvegarde demandée par le MJ pour se défendre d'une attaque d'Opposant (déjà décomptée à la demande)
      defense: new fields.BooleanField({ required: true, initial: false }),
      // Attaque de l'Opposant dont le dé de dégâts reste à lancer par le joueur : celle de la défense, ou celle choisie par le MJ pour la riposte
      opponentAttack: new fields.SchemaField(
        {
          id: new fields.StringField({ required: true, blank: true, initial: "" }),
          name: new fields.StringField({ required: true, blank: true, initial: "" }),
          formula: new fields.StringField({ required: true, blank: true, initial: "" }),
        },
        { nullable: true, initial: null },
      ),
    }
  }

  /** @type {boolean} Is it a combat card : weapon roll then damage on the same card */
  get isCombat() {
    return this.combat !== COMBAT_STATUS.NONE
  }

  /** @type {boolean} Is it a critical success or failure : the damage of the card is doubled */
  get isCritical() {
    return this.critical !== ""
  }

  /**
   * Can the GM declare that the opponent answers the failed attack of the character without attacking.
   * Not for a defense : the GM has already chosen the attack.
   * @type {boolean}
   */
  get canDeclineRiposte() {
    return !this.defense && [COMBAT_STATUS.AWAITING_GM, COMBAT_STATUS.AWAITING_HIT_DICE].includes(this.combat)
  }

  /** @type {boolean} Is the declared attack unarmed */
  get isUnarmed() {
    return this.attackDamage === "unarmedDamage"
  }

  /** @type {string} The damage attribute of the character for a combat card : armed by default (cards created before the attack choice) */
  get playerDamageId() {
    return this.attackDamage || "armedDamage"
  }

  /** @type {{dice: string, bonus: number, maximum: boolean, doubled: boolean, armorEffect: string}} The damage of the character for a combat card */
  get playerAttack() {
    if (this.attackDetail) return this.attackDetail
    const dice = fromUuidSync(this.actor.uuid)?.system.attributes?.[this.playerDamageId]?.value ?? ""
    return { dice, bonus: 0, maximum: false, doubled: false, armorEffect: "normal" }
  }

  /** @type {boolean} Is it a save or a weapon roll */
  get isCheck() {
    return this.rollType === ROLL_TYPE.SAVE || this.rollType === ROLL_TYPE.WEAPON
  }

  /** @type {boolean} Is it a resource, a material or a sanity roll */
  get isResource() {
    return [ROLL_TYPE.RESOURCE, ROLL_TYPE.MATERIAL, ROLL_TYPE.SANITY].includes(this.rollType)
  }

  /** @type {boolean} Is it a damage roll : character's damage or opponent's attack */
  get isDamage() {
    return this.rollType === ROLL_TYPE.DAMAGE || this.rollType === ROLL_TYPE.ATTACK
  }

  /**
   * The participant who takes the damage : the target of the character's damage,
   * the character for the riposte of a combat card, the target of an opponent's attack.
   * @type {Object|null}
   */
  get victim() {
    // Riposte en Dés de vie : pas de jet de dégâts, le personnage fait directement son jet de Dé de vie
    if (this.isCombat && !this.damage && (this.combat === COMBAT_STATUS.AWAITING_HIT_DICE || this.hitDiceRolled)) return this.actor
    if (!this.damage) return null
    if (this.damage.side === "opponent" && this.isCombat) return this.actor
    return this.target
  }

  /**
   * Is the health of the victim managed with its Hit Dice instead of its hit points :
   * a character, when the "HealthDisplay" setting only displays the Hit Dice, unless the armor absorbs all the damage.
   * @type {boolean}
   */
  get victimUsesHitDice() {
    return this.victim?.type === "character" && !this.isDamageAbsorbed && game.settings.get("cthack", "HealthDisplay") === "hd"
  }

  /** @type {boolean} The armor absorbs all the damage : nothing to apply */
  get isDamageAbsorbed() {
    return !!this.damage && this.damage.real <= 0
  }

  /** @type {boolean} The victim is a character or an opponent whose hit points can be reduced */
  get canApplyDamage() {
    if (this.isDamageAbsorbed) return false
    const victim = this.victim
    return !!victim?.uuid && ["character", "opponent"].includes(victim.type) && !this.victimUsesHitDice
  }

  /**
   * Can the user roll the Hit Dice of the wounded character : its owner or the GM
   * @param {User} user
   * @returns {boolean}
   */
  canRollHitDice(user = game.user) {
    if (!this.victimUsesHitDice || this.hitDiceRolled || !this.victim.uuid) return false
    if (user.isGM) return true
    const actor = fromUuidSync(this.victim.uuid)
    return !!actor?.testUserPermission(user, "OWNER")
  }

  /**
   * Can the user roll the damage dice of the opponent's attack on a combat card : the owner of the character who takes it, or the GM
   * @param {User} user
   * @returns {boolean}
   */
  canRollOpponentDice(user = game.user) {
    if (this.combat !== COMBAT_STATUS.AWAITING_OPPONENT_DICE || !this.opponentAttack) return false
    if (user.isGM) return true
    const actor = fromUuidSync(this.actor.uuid)
    return !!actor?.testUserPermission(user, "OWNER")
  }

  /** @type {Roll|undefined} The damage roll : the first roll of a damage card, the second one of a combat card */
  get damageRoll() {
    return this.parent.rolls[this.isCombat ? 1 : 0]
  }

  /**
   * Can the user roll the character's damage of a combat card : the owner of the character or the GM
   * @param {User} user
   * @returns {boolean}
   */
  canRollPlayerDamage(user = game.user) {
    if (this.combat !== COMBAT_STATUS.AWAITING_PLAYER) return false
    if (user.isGM) return true
    const actor = fromUuidSync(this.actor.uuid)
    return !!actor?.testUserPermission(user, "OWNER")
  }
}
