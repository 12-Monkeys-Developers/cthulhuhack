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
  LEG: { text: "CTHACK.AdvantageLEG", rolls: ALL_SAVES },
  SELPRE: { text: "CTHACK.AdvantageSELPRE", rolls: ALL_SAVES },
  HAR: { text: "CTHACK.AdvantageHAR", rolls: ALL_SAVES },
})
