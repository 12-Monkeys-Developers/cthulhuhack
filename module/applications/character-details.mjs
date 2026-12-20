import CtHackCharacterSheet from "./sheets/character.mjs"

/**
 * Summary of a character, opened by the GM from the players window to manage it without its sheet : the compact display of the sheet,
 * without the rolls, which are left to the player.
 * @extends CtHackCharacterSheet
 */
export default class CtHackCharacterDetails extends CtHackCharacterSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    position: {
      width: 340,
      height: "auto",
    },
  }

  /** @override */
  get title() {
    return this.document.name
  }

  /** @override */
  get isCompact() {
    return true
  }

  /** @override */
  get canRoll() {
    return false
  }

  /**
   * The place and the state of the compact sheet of the user are not the ones of this window.
   * @override
   */
  get isOwnCharacter() {
    return false
  }

  /** @override */
  _getFrameButtons(options) {
    return super._getFrameButtons(options).filter(({ action }) => action !== "toggleCompact")
  }

  /** @override */
  _getHeaderControls() {
    return []
  }

  /**
   * Always in play mode : no toggle.
   * @override
   */
  _renderModeToggle() {}
}
