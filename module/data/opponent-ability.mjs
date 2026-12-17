import LimitedUseItem from "./limited-use-item.mjs"
import CtHackItem from "../documents/item.mjs"

export default class CtHackOpponentAbility extends LimitedUseItem {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = ["CTHACK.OpponentAbility"]

  hasDefaultImage() {
    return this.parent.img === CtHackItem.DEFAULT_ICON
  }
}
