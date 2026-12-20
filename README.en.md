# Cthulhu Hack System for Foundry VTT

🇫🇷 [Version française](README.md)

<div align="center">

![Supported Foundry VTT versions](https://img.shields.io/endpoint?url=https%3A%2F%2Ffoundryshields.com%2Fversion%3Fstyle%3Dflat%26url%3Dhttps%3A%2F%2Fraw.githubusercontent.com%2F12-Monkeys-Developers%2Fcthulhuhack%2Fmain%2Fsystem.json)
![Latest Release](https://img.shields.io/github/v/release/12-Monkeys-Developers/cthulhuhack?label=Latest%20release)

</div>

The Cthulhu Hack is a role playing game created by Paul Baldowski published by <a href="http://www.justcrunch.com">Just Crunch Games</a>. The Cthulhu Hack trademark, the Cthulhu Hack logo, the Just Crunch Games trademark and the Just Crunch Games logo are the property of Just Crunch Games.

The Cthulhu Hack is published in French by <a href="https://www.les12singes.com">Les XII Singes</a> under the name Cthulhu Hack VF. Cthulhu Hack VF is part of the Dark Monkeys collection. The Cthulhu Hack VF trademark, the Cthulhu Hack VF logo, the Dark Monkeys trademark, the Dark Monkeys logo, the XII Monkeys trademark and the XII Monkeys logo are the property of ReSpell.

The graphics used for Foundry VTT are produced by Maxime Plasse (https://www.maxsmaps.com/). They are provided for Foundry VTT use. Any other use or reproduction of images must obtain the agreement of ReSpell / Les XII Singes.

Icons: [game-icons.net](https://game-icons.net), by Delapouite, Lorc, Skoll, DarkZaitzev, Sbed, Carl Olsen and Zeromancer, under the [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) license (Zeromancer: CC0), converted to PNG and webp.

Join the Discord FR community: <a href='https://discord.gg/pPSDNJk'>Foundry VTT Discord FR</a>

This system is developed by Khrystov, with the contribution of Lightbringer for the compendiums and tests.
Thanks to Limpar for the English translation of the compendiums.
Thanks to Maxime for the intensive testing of version 7.0.0.

## Features

Version 7.0.0 — compatible with Foundry VTT V14. The system applies the rules of the reissue. See the [CHANGELOG](CHANGELOG.md) for the detailed history (in French).

A **user guide**, in French and English, is provided in the "FR - Guide du système" and "EN - System guide" compendiums.

### Supported modules with specific adaptation
- Token Action HUD Cthulhu Hack (with Token Action HUD Core)
- Dice So Nice (custom dice)

### Character
- Sheet locked by default, unlocked with a switch in the title bar
- Header always visible (hit points, Armor, Fortune, conditions, saves, resources, damage) and three pages: Equipment, Abilities and Magic; Description; Notes
- Compact sheet: a small window to keep open during the game (C key for your own character)
- Right-click a die to change its value, without unlocking the sheet
- Material die and resources (Flashlights, Smokes, Sanity, wealth, miscellaneous resource) with automatic reduction on failure
- Armor: the best equipped Protection, deducted from an Opponent's damage; wear and heavy armor handled
- Items and weapons sorted by type; attack settings for each weapon (damage, to hit, armor of the target, jamming)
- Abilities, items and weapons that give an advantage, for the rolls chosen on their sheet
- Abilities with limited uses (per day, scene, scenario…) with last-use date
- Spells and rituals with a sanity roll; an exhausted spell can still be cast at the cost of a Temporary Insanity
- Weapon and item encumbrance (option)
- Archetype dropped on the sheet: fills in the resources, hit dice, wealth, damage and primary save, and offers its abilities

### Opponent
- Identity, hit points, Hit Dice, Armor and penalty on the left; attacks, abilities and spells, or the description, on the right
- Changing the Hit Dice recomputes the maximum HP and the penalty
- Attacks with fixed damage and, for older supplements, a damage die

### Dice rolls
- Saves, resources, material, sanity, damage and attacks
- Single roll dialog: target, Armed / Unarmed attack and its damage, modifier from +10 to −10, final threshold, clickable modifiers with their origin, five advantage and disadvantage buttons, roll visibility
- Targeted Opponent's malus applied automatically, shown to the players or not (option)
- Critical successes and failures in attack and defense: doubled damage
- Roll cards: discarded dice greyed out, threshold breakdown, cause of an automatic disadvantage, Success / Failure banner, lost resource
- Combat on a single card against a targeted Opponent: the character's damage on a success (automatic with the Simultaneous damage option), counter-attack chosen by the GM on a failure, GM "Apply" button that removes the damage from HP (armor deducted) or Hit Dice roll
- Private messages marked with a dashed border and their visibility
- `@jet` / `@roll` enrichers to ask everyone for a roll from a journal, an actor or an item

### Conditions
- Out of Action, Temporary Insanity and Shock conditions, added by drag and drop, with an icon on the token
- Automatic effects: disadvantages, penalties to saves, advantage or reminder in the roll dialog
- Duration rolled when the condition is added

### GM tools
- Cthulhu Hack sidebar tab: version, help links, players manager, search and release notes
- Players status (Alt + G), in normal or compact display: editable hit points, resources and Fortune, saves, ask one or all players for a roll, items to drop on a character, summary of their sheet
- Combat tracker without initiative: Moments done and remaining attacks of the Opponents
- Search in the world's journals, actors and items, including descriptions and owned items, with highlighting

### Macro bar
- Drag an actor, a journal, a save, a resource, damage, a weapon (click: attack, Shift + click: material), an item, an ability, a spell or an Opponent attack to create the matching macro
- Item, weapon, ability, spell and attack macros act on the selected token

### Options
- Characters' Fortune tokens
- Hit points, hit dice or both; wealth and miscellaneous resource
- Encumbrance, opponent malus, simultaneous damage
- CSS style customizable by a module

### Compendiums
- Grouped in a Cthulhu Hack folder, with FR and EN subfolders. The French compendiums follow the reissue, the English ones the English first edition
- System guide, readable by all players
- Archetypes: drop one on a sheet to fill it in
- Special abilities and weapons, and the equipment of the book (FR only)
- Out of Action, Temporary Insanity and Shock conditions and tables
- Example characters: seven ready-to-play investigators
- Opponents: the creatures of the core book and, in French, the common enemies
- Macros: table draws
