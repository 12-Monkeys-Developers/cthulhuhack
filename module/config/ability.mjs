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

/**
 * Keys of the standard abilities, which a custom ability cannot use
 * @type {string[]}
 */
export const RESERVED_KEYS = Object.freeze([
  "ANIHAN",
  "ADRRUS",
  "BAC",
  "BETALO",
  "DEADEY",
  "IMPDEADEY",
  "DED",
  "ERU",
  "FIEMED",
  "GRIDET",
  "HAR",
  "HEAHIT",
  "IMPHEAHIT",
  "HOUCAR",
  "IND",
  "INF",
  "INH",
  "IROMIN",
  "JACHOL",
  "LEG",
  "LIKROC",
  "LOC",
  "IMPLOC",
  "MAC",
  "MEC",
  "NARESC",
  "PUG",
  "IMPPUG",
  "RIP",
  "ROB",
  "SAV",
  "SCR",
  "IMPSCR",
  "SELPRE",
  "SIZIUP",
  "SLICUS",
  "STA",
  "STEHAN",
  "IMPSTEHAN",
  "SURATT",
  "SWILEA",
  "TACADV",
  "WITWOR",
])
