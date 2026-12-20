import { SAVES } from "./character.mjs"

export const USE = Object.freeze({
  Permanent: {
    id: "Permanent",
    label: "CTHACK.AbilityUsePermanent",
  },
  Scenario: {
    id: "Scenario",
    label: "CTHACK.AbilityUseScenario",
  },
  Session: {
    id: "Session",
    label: "CTHACK.AbilityUsePerSession",
  },
  Day: {
    id: "Day",
    label: "CTHACK.AbilityUsePerDay",
  },
  Night: {
    id: "Night",
    label: "CTHACK.AbilityUsePerNight",
  },
  Hour: {
    id: "Hour",
    label: "CTHACK.AbilityUsePerHour",
  },
  Scene: {
    id: "Scene",
    label: "CTHACK.AbilityUsePerScene",
  },
  Fight: {
    id: "Fight",
    label: "CTHACK.AbilityUsePerFight",
  },
  Moment: {
    id: "Moment",
    label: "CTHACK.AbilityUsePerMoment",
  },
})

const ALL_SAVES = Object.keys(SAVES)

/**
 * Advantage of the standard abilities, by key : only for the abilities whose advantage has never been set on their sheet, as those
 * of the characters and modules made before the 7.0.0. The abilities of the compendiums have their own settings.
 * @type {Record<string, {text: string, rolls: string[]}>}
 */
export const STANDARD_ADVANTAGES = Object.freeze({
  SWILEA: { text: "CTHACK.AdvantageSWILEA", rolls: ["str", "dex", "con"] },
  STA: { text: "CTHACK.AdvantageSTA", rolls: ALL_SAVES },
  ANIHAN: { text: "CTHACK.AdvantageANIHAN", rolls: ALL_SAVES },
  IND: { text: "CTHACK.AdvantageIND", rolls: ["wis", "int", "cha"] },
  MEC: { text: "CTHACK.AdvantageMEC", rolls: ALL_SAVES },
  IROMIN: { text: "CTHACK.AdvantageIROMIN", rolls: ALL_SAVES },
  RIP: { text: "CTHACK.AdvantageRIP", rolls: ["str"] },
  LEG: { text: "CTHACK.AdvantageLEG", rolls: ["dex"] },
  SELPRE: { text: "CTHACK.AdvantageSELPRE", rolls: ["str", "dex", "con"] },
  HAR: { text: "CTHACK.AdvantageHAR", rolls: ["con"] },
})

/**
 * Keys of the standard abilities applied by the rolls. An ability created by hand has no key and changes nothing.
 * @enum {string}
 */
export const AUTOMATED = Object.freeze({
  /** +2 to the saves made with a disadvantage */
  AMBITIOUS: "ambitieux",
  /** Advantage to the material rolls with a d4 */
  CAREFUL: "soigneux",
  /** Advantage to the material rolls of a weapon */
  IMPROVED_SCROUNGER: "IMPSCR",
  /** Attack with the Charisma, with the armed damage */
  WITHERING_WORDS: "WITWOR",
})

/** Bonus of the Ambitious ability to the threshold */
export const AMBITIOUS_BONUS = 2
