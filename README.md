# Système Cthulhu Hack pour Foundry VTT

🇬🇧 [English version](README.en.md)

<div align="center">

![Supported Foundry VTT versions](https://img.shields.io/endpoint?url=https%3A%2F%2Ffoundryshields.com%2Fversion%3Fstyle%3Dflat%26url%3Dhttps%3A%2F%2Fraw.githubusercontent.com%2F12-Monkeys-Developers%2Fcthulhuhack%2Fmain%2Fsystem.json)
![Latest Release](https://img.shields.io/github/v/release/12-Monkeys-Developers/cthulhuhack?label=Latest%20release)

</div>

Cthulhu Hack est un jeu de rôle de Paul Baldowski édité par <a href="http://www.justcrunch.com">Just Crunch Games</a>.
Cthulhu Hack est édité en version française par <a href="https://www.les12singes.com">Les XII Singes</a> sous le nom Cthulhu Hack VF.
Cthulhu Hack VF fait partie de la collection Dark Monkeys.

La marque Cthulhu Hack VF, le logo Cthulhu Hack VF, la marque Dark Monkeys, le logo Dark Monkeys, la marque Les XII Singes, le logo Les XII Singes sont la propriété de ReSpell.
La marque Cthulhu Hack, le logo Cthulhu Hack, la marque Just Crunch Games, le logo Just Crunch Games sont la propriété de Just Crunch Games.

Les visuels utilisés sur Foundry VTT sont réalisés par Maxime Plasse (https://www.maxsmaps.com/). Ils sont fournis pour l'utilisation de Foundry VTT. Toute autre utilisation ou reproduction d'image doit obtenir l'accord de ReSpell / Les XII Singes.

Icônes : [game-icons.net](https://game-icons.net), par Delapouite, Lorc, Skoll, DarkZaitzev, Sbed, Carl Olsen et Zeromancer, sous licence [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) (Zeromancer : CC0), converties en PNG et webp.

Rejoignez la communauté Discord FR : <a href='https://discord.gg/pPSDNJk'>Foundry VTT Discord FR</a>

Ce système est développé par Khrystov, avec la contribution de Lightbringer pour les compendiums et les tests.
Merci à Limpar pour la traduction anglaise des compendiums.
Merci à Maxime pour les tests intensifs de la version 7.0.0.

## Fonctionnalités

Version 7.0.0 — compatible Foundry VTT V14. Le système applique les règles de la réédition. Le détail des évolutions est dans le [CHANGELOG](CHANGELOG.md).

Un **guide utilisateur**, en français et en anglais, est fourni dans les compendiums « FR - Guide du système » et « EN - System guide ».

### Modules supportés avec une adaptation spécifique
- Token Action HUD Cthulhu Hack (avec Token Action HUD Core)
- Dice So Nice (dés personnalisés)

### Personnage
- Fiche verrouillée par défaut, déverrouillable par un interrupteur dans la barre de titre
- En-tête toujours visible (points de vie, Armure, Fortune, conditions, sauvegardes, ressources, dégâts) et trois pages : Équipement, Capacités et Magie ; Description ; Notes
- Fiche compacte : une petite fenêtre à garder ouverte pendant la partie (touche C pour son propre personnage)
- Clic droit sur un dé pour changer sa valeur, sans déverrouiller la fiche
- Dé de matériel et ressources (Torche, Bagou, Santé mentale, richesse, ressource diverse) avec diminution automatique en cas d'échec
- Armure : la meilleure Protection équipée, déduite des dégâts d'un Adversaire ; usure et armure lourde gérées
- Objets et armes classés par type ; réglages d'attaque propres à chaque arme (dégâts, toucher, armure de la cible, enrayement)
- Capacités, objets et armes qui donnent un avantage, pour les jets choisis sur leur fiche
- Capacités à usages limités (par jour, scène, scénario…) avec date du dernier usage
- Sortilèges et rituels avec jet de sanité ; un sort épuisé peut encore être lancé au prix d'une Folie passagère
- Encombrement des armes et des objets (option)
- Archétype déposé sur la fiche : renseigne les ressources, le dé de vie, la richesse, les dégâts et la sauvegarde primaire, et propose ses capacités

### Adversaire
- Identité, points de vie, Dés de Vie, Armure et malus à gauche ; attaques, capacités et sorts, ou description, à droite
- Changer les Dés de Vie recalcule les PV maximum et le malus
- Attaques avec dégâts fixes et, pour les anciens suppléments, dé de dégâts

### Jets de dés
- Sauvegardes, ressources, matériel, sanité, dégâts et attaques
- Fenêtre de jet unique : cible, attaque Armée / Sans arme et ses dégâts, modificateur de +10 à −10, seuil final, modificateurs cliquables avec leur origine, cinq boutons d'avantage et de désavantage, visibilité du lancer
- Malus de l'Adversaire ciblé appliqué automatiquement, visible des joueurs ou non (option)
- Réussites et échecs critiques en attaque et en défense : dégâts doublés
- Cartes de jet : dés écartés grisés, détail du seuil, cause d'un désavantage automatique, bandeau Réussite / Échec, ressource perdue
- Combat sur une seule carte contre un Adversaire ciblé : dégâts du personnage en cas de réussite (automatiques avec l'option Dégâts simultanés), riposte choisie par le MJ en cas d'échec, bouton MJ « Appliquer » qui retire les dégâts des PV (armure déduite) ou jet de Dé de vie
- Messages privés signalés par une bordure en pointillés et leur visibilité
- Enrichers `@jet` / `@roll` pour demander un jet à tous depuis un journal, un acteur ou un objet

### Conditions
- Conditions Hors jeu, Folie passagère et Choc, ajoutées par glisser-déposer, avec une icône sur le token
- Effets automatiques : désavantages, malus aux sauvegardes, avantage ou rappel dans la fenêtre de jet
- Durée lancée au dé quand la condition est ajoutée

### Outils du MJ
- Onglet Cthulhu Hack dans la barre latérale : version, liens d'aide, gestionnaire de joueurs, recherche et notes de version
- Statut des joueurs (Alt + G), en affichage normal ou compact : points de vie, ressources et Fortune modifiables, sauvegardes, demande de jet à tous ou à un joueur, objets à déposer sur un personnage, résumé de sa fiche
- Suivi de combat sans initiative : Moments accomplis et attaques restantes des Adversaires
- Recherche dans les journaux, les acteurs et les objets du monde, descriptions et objets portés compris, avec surlignage

### Barre de macros
- Glisser un acteur, un journal, une sauvegarde, une ressource, des dégâts, une arme (clic : attaque, Maj + clic : matériel), un objet, une capacité, un sort ou une attaque d'Adversaire crée la macro correspondante
- Les macros d'objet, d'arme, de capacité, de sort et d'attaque agissent sur le token sélectionné

### Options
- Jetons de Fortune des personnages
- Points de vie, dés de vie ou les deux ; richesse et ressource diverse
- Encombrement, malus d'adversité, dégâts simultanés
- Style CSS personnalisable par un module

### Compendiums
- Rangés dans un dossier Cthulhu Hack, en sous-dossiers FR et EN. Les compendiums français suivent la réédition, les anglais la 1re édition anglaise
- Guide du système, consultable par tous les joueurs
- Archétypes : à déposer sur une fiche pour la remplir
- Capacités spéciales et armes, et matériel du livre (FR seulement)
- Conditions et tables Hors jeu, Folie passagère et Choc
- Prétirés : sept investigateurs prêts à jouer
- Adversaires : les créatures du livre de base et, en français, les ennemis communs
- Macros : tirages sur les tables
