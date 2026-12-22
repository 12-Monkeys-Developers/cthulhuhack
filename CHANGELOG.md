7.2.1
- Fenêtre de recherche : un peu plus large, les quatre cases « Chercher dans » tiennent sur une ligne ; plus d'espaces en trop dans le nombre de compendiums cherchés

7.2.0
- Nouvelle fenêtre de recherche, à la place des résultats envoyés dans le chat : bouton Recherche de l'onglet Cthulhu Hack ou Ctrl + Maj + F. Recherche approchée (fautes de frappe tolérées, débuts de mots, expressions entre guillemets) ou exacte, sans tenir compte des majuscules ni des accents, dans les journaux, les acteurs et leurs objets, les objets et les compendiums choisis (seuls leurs noms et textes sont lus, sans charger les documents). Résultats pendant la frappe, groupés, avec des extraits surlignés ; un clic ouvre le document, un journal sur la page trouvée avec le texte surligné, et un résultat se glisse pour créer un lien. Ouverte à tous : chacun ne trouve que ce qu'il peut voir, sans les blocs secrets ni les pages cachées. Une aventure n'est cherchée qu'une fois importée dans le monde. Macros : `game.cthack.search("texte", { mode, scopes })`. Le bouton Surligner des anciens messages de recherche disparaît

7.1.0
- Nom d'un nouveau document accordé avec son type : « Nouvelle arme », « Nouvel objet », « Nouvel adversaire »… au lieu de « Nouveau arme », depuis la fiche comme depuis l'onglet Acteurs ou Objets
- Fiches de personnage et d'adversaire : les boutons Description et Notes sont en pointillé, avec l'infobulle « Description (aucune) » ou « Notes (aucune) », quand la description ou les notes sont vides, y compris quand la page est affichée
- Chat : nom de l'auteur des messages plus discret, en 16 px demi-gras au lieu de 18 px gras
- Traduction : « Échec » avec son accent sur les cartes de jet et dans le message de résultat
- Fiches de personnage et d'adversaire : un chevron après le nom signale les objets, armes, capacités, sorts, conditions et attaques qui ont une description à déplier ; les autres ne s'ouvrent plus pour rien
- Fiche de personnage : une ressource épuisée n'a plus deux bordures superposées (pointillés et trait plein), y compris avec les modules qui la colorent
- Demande de défense : une fois la Sauvegarde faite, le texte et le bouton « Se défendre » laissent place au résultat, chez le joueur comme chez le MJ
- Modules : trois crochets pour adapter les attaques des Adversaires. `cthack.attackDamage` décrit les dégâts d'une attaque (une attaque sans dégâts peut blesser, le texte affiché change sur la fiche, dans les fenêtres et sur la carte) ; `cthack.chooseOpponentAttack` fait choisir l'attaque au MJ avant le jet de Dé de vie de la riposte ; `cthack.preRollHitDice` règle l'Avantage du jet de Dé de vie selon l'attaque. Avec la santé en Dés de vie, la carte retient l'attaque choisie par le MJ. Sans personnage ciblé, une telle attaque demande de cibler le personnage touché

7.0.0
- Le système applique désormais uniquement les règles de la réédition. Le réglage « Cthulhu Hack Réédition » disparaît des réglages : les compétences du personnage sont toujours proposées comme modificateur des jets, comme son métier
- L'option Adrénaline devient l'option Fortune : les deux jetons de chaque personnage s'appellent Fortune, sur la fiche comme dans le gestionnaire de joueurs. Un monde qui avait activé l'option la garde activée, et les jetons des personnages sont conservés
- La réserve de Fortune commune à la table (règles de la 1re édition) est retirée : les réglages « Option Fortune » et « Nb jetons Fortune » disparaissent, ainsi que le total sur les fiches de personnage, son menu Utiliser / Augmenter et son rappel dans le gestionnaire de joueurs. Ces deux réglages et celui de la réédition restent enregistrés, masqués, pour que les macros et modules qui les lisent continuent de fonctionner
- Objets et armes : nouveau champ Type, comme dans le livre. Objet : Outil, Protection, Vêtement ou Accessoire ; une Protection a des Points d'Armure. Arme : à distance, de contact, à distance et de contact, diverse ou Explosifs, avec une case « Sert aussi d'outil » (Machette, Pied de biche). Le type s'affiche dans l'équipement du personnage
- Compendiums français alignés sur la réédition. Nouveau compendium « FR - Matériel » : les 35 objets du livre, rangés par type, avec leur avantage et leurs Points d'Armure (contribution de mech-tools). « FR - Armes » : les 19 armes du livre et le Revolver, rangés par type ; Fusil de chasse avec trépied et Spray au poivre (désormais un Accessoire) retirés. « FR - Capacités spéciales » : Polyvalent et Voyage onirique ajoutées, Héritage, Influent, Jugeote, Gros bras amélioré et le doublon de Polyglotte retirés, descriptions reprises du livre. Les compendiums anglais ne changent pas. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/24
- Armure des personnages : l'Armure (meilleure Protection portée, les armures ne s'additionnent pas, plus un bonus temporaire pour Comme un roc, Loup solitaire ou les sorts) s'affiche près des points de vie et se déduit des dégâts infligés par un Adversaire sur la carte. Un jet de matériel raté sur une Protection lui fait perdre 1 Point d'Armure (usure de fin de combat). Nouvelle case « Armure lourde » : portée avec moins de 15 en Force, elle donne un Désavantage aux Sauvegardes de Dextérité, attaques à distance comprises. L'Armure lourde du compendium Matériel est cochée. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/26
- Compendiums français Hors jeu, Folie passagère et Chocs alignés sur la réédition : textes repris du livre, Évanouissement et Paranoïa renommés, ordre des tables Folie passagère et Chocs conforme au livre
- Fiches d'item redessinées sur un modèle commun (objet, arme, magie, capacité, capacité d'adversaire, attaque, condition, archétype) : en-tête avec l'image, le type, le nom et la valeur clé (dé de Matériel ou de Sanité, utilisations restantes avec leurs pastilles, dégâts), puis des lignes libellé / valeur et la description, identiques en mode jeu et en mode édition. Fond assombri pour la lisibilité, largeur commune de 480 px (640 px pour l'archétype). Le type d'une condition est traduit et se choisit dans une liste
- Fiche de personnage redessinée : l'en-tête (identité, points de vie, Armure, Fortune, conditions, Sauvegardes, dés) reste visible sur toutes les pages, et trois boutons choisissent la page : « Équipement, Capacités et Magie », Description ou Notes. Boutons − et + pour les points de vie, un clic sur les utilisations restantes d'une capacité en dépense une, les ressources entamées sont signalées avec leur maximum. L'archétype s'affiche devant la description courte, et le métier devant les compétences. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/27. Même disposition en mode édition
- Fiche d'adversaire redessinée : identité, points de vie (boutons − et +), Dés de Vie, Armure et malus à gauche ; à droite les attaques, capacités et sorts (page par défaut) ou la description, modifiable en mode jeu. L'attaque se lance en cliquant sur ses dégâts ; en mode édition, dégâts et nombre d'attaques se changent sur la ligne. Même clic droit sur le dé d'un sort
- Sorts : un clic sur le dé de Sanité lance le jet, sur les fiches de personnage et d'adversaire ; l'icône de d20 disparaît. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/32
- Sort épuisé : un personnage peut encore le lancer, après confirmation. Une carte l'annonce au MJ dans le chat, qui y tire la Folie passagère, ajoutée aux conditions du personnage. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/33
- Désavantage automatique (armure lourde, condition, demande du MJ) : la fenêtre de jet et la carte en donnent la cause. Dans la fenêtre, elle précède les boutons d'avantage ; le bonus d'Ambitieux et le modificateur au toucher de l'arme s'affichent avec les modificateurs. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/34
- Protections : elles s'équipent et se déséquipent même sans l'option d'encombrement, par une icône sur leur ligne ou le clic droit. Non équipée, une Protection ne donne ni Points d'Armure, ni Désavantage d'armure lourde, ni avantage. Avec l'option, l'icône du statut s'affiche aussi sur la fiche normale. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/35
- Fiche d'adversaire : sans attaque, capacité ni sort, elle s'ouvre réduite à sa colonne de gauche, et s'élargit sur la page Description ou en mode édition. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/36
- Chaque type d'objet a sa propre image par défaut, affichée sur toutes les fiches, y compris pour les objets existants qui n'ont pas d'image. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/37
- Fenêtre de jet : un modificateur au texte long tient sur une ligne, avec le texte complet en infobulle. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/38
- Carte de dégâts : quand l'armure absorbe tout, la carte le dit au MJ, et aux joueurs si la victime est un personnage, et n'a pas de bouton d'application. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/39
- Carte de dégâts : la mention « Dégâts appliqués » n'est plus visible que du MJ. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/40
- Fiche d'archétype : la Richesse de départ, reliquat de la 1re édition, n'est plus affichée ; sa valeur reste enregistrée. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/41
- Archétypes : les capacités primaire et secondaires se déposent sur la fiche d'archétype et s'ouvrent d'un clic. Déposer un archétype sur un personnage propose de les ajouter. Les six archétypes français sont remplis. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/42
- Fenêtre de jet : le malus devient un modificateur, de +10 à -10. Le malus d'un Opposant au-delà de -10 (Shoggoth) est pris en compte. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/43
- Capacités appliquées par les jets : Ambitieux (+2 au seuil avec un Désavantage), Soigneux et Profiteur amélioré (Avantage aux tests de Matériel), Verbe blessant (attaque avec le Charisme). Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/44
- Attaque et défense contre un Opposant : un 1 naturel est une réussite critique et double les dégâts infligés, un 20 naturel est un échec critique et double les dégâts subis, bonus compris, avant l'armure. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/45
- Fiche d'Opposant : un malus au toucher saisi sans signe devient négatif (5 donne -5). Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/46
- Carte d'une attaque ratée : le MJ peut répondre « Autre action » ou « Pas de riposte », qui rend son attaque à l'Opposant. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/47
- Armes : dé de dégâts fixe ou niveaux ajoutés au dé du personnage, armé ou sans arme (pour un objet « Mains nues »), bonus aux dégâts, dégâts maximum, modificateur au toucher et armure de la cible doublée ou ignorée. Les dégâts se changent dans la fenêtre de jet, où une case « Dégâts doublés » sert à la capacité Attaque surprise (×4 avec un critique). Une attaque avec une arme sans cible propose aussi ses dégâts, lancés sur la carte après une réussite. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/48
- Armes : options « Pas de jet d'attaque », « S'enraye sur 20 » et « Aucun dégât ». Compendium français : dix armes sont réglées selon le livre. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/49
- Compendiums français : les termes de règle (Sauvegarde, Avantage, caractéristiques, ressources…) sont en gras dans toutes les descriptions. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/50
- Fiche de personnage : l'avantage d'un équipement et les réglages d'attaque d'une arme s'affichent au-dessus de sa description. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/51
- Avantage d'un objet, d'une arme ou d'une capacité : nouveau choix « Attaque à distance » dans les jets concernés. Compendium français : l'avantage de chaque équipement n'est proposé que pour ses jets. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/52
- Compendium français des adversaires : les 10 ennemis communs du livre, les capacités spéciales des créatures du Mythe en objets, des icônes pour les attaques et les capacités, deux dossiers, et des textes conformes au livre. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/53
- Fiche de personnage : les sauvegardes sont en colonnes, physiques à gauche et mentales à droite. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/54
- Fiche de personnage : la date et l'heure d'ajout d'une condition s'affichent à côté de son nom. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/55
- Conditions : dé de durée lancé quand la condition est appliquée, avec le résultat rappelé sur la fiche, et sauvegardes soumises à un Désavantage. Compendium français des chocs : durées, malus de Tremblements et Désavantage de Confus automatiques. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/56
- Conditions : avantage proposé comme modificateur et rappel affiché dans la fenêtre des sauvegardes. Compendium français des folies passagères : durées lancées au dé, Avantage de Paranoïa et rappel d'Hystérie. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/57
- Fiche compacte et résumé du personnage : un Désavantage est indiqué sur la ligne de la condition responsable. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/58
- Statut des joueurs : un résumé de chaque personnage, qui reprend sa fiche compacte, sans les jets. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/59
- Statut des joueurs : l'affichage compact n'a ni le nom du joueur, donné en infobulle, ni marge autour du tableau. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/60
- Fiche compacte et résumé du personnage : le métier et les compétences, coupés s'ils sont trop longs, s'affichent en entier dans une infobulle
- Fiche compacte : un message propre à chaque onglet vide. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/61
- Chat : les messages privés se distinguent par une bordure en pointillés et, pour ceux qui peuvent les lire, une mention de leur visibilité. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/28
- Fenêtre de jet : un joueur qui attaque un Opposant ou s'en défend ne peut plus choisir la visibilité « soi-même », qui cachait la carte au MJ et bloquait la riposte et les dégâts
- Le type d'objet « Définition » s'appelle désormais « Condition », comme sur les fiches de personnage. Seul le MJ peut modifier une condition, et voir sa clé, un identifiant technique
- Listes déroulantes : la liste ouverte et le choix survolé prennent les couleurs des fiches
- Fenêtres de jet et d'attaque redessinées dans le style des fiches : seuil ou dé en grand, dé de dégâts affiché pour une attaque armée ou sans arme, modificateurs avec leur origine, cinq boutons d'avantage à la place de la glissière, et une phrase qui explique le jet. Mêmes fenêtres pour l'attaque d'un adversaire : la défense du personnage indique l'attaque subie et ses dégâts
- Attaque d'un adversaire sans personnage ciblé : les dégâts se lancent, comme pour un personnage, au lieu d'être refusés. Dans un combat, l'attaque est décomptée du round
- Cartes de jet : le portrait de celui qui agit n'apparaît plus deux fois ; seule la cible, s'il y en a une, est rappelée dans la carte. Un clic sur le portrait de l'en-tête centre la vue sur son token
- Fiche d'attaque : les dés de dégâts s'affichent d4, d6, d8, d10 et d12 dans la liste
- Correction : dans Token Action HUD, le Dé de Vie suit le réglage de gestion des points de vie, et la Richesse n'apparaît que si elle est une ressource, même avec une ressource diverse
- Fenêtres de recherche, du nombre d'attaques par round et de gestion des joueurs : même style que les fiches
- Statut des joueurs : un bouton de la barre de titre passe de l'affichage normal à un affichage compact, et inversement. Dans les deux : boutons − et + pour les points de vie, clic sur un jeton de Fortune pour le donner au MJ ou le rendre au joueur, maximum des points de vie et des ressources entamées, désavantage dû à une condition, clic droit sur un dé pour le changer, objet à déposer sur la ligne d'un personnage, bouton ouvrant son équipement, ses capacités, sa magie et ses conditions. Un double-clic sur le nom ouvre la fiche, Alt+G ouvre ou ferme la fenêtre
- Fiche de personnage : un bouton de la barre de titre passe de l'affichage normal à un affichage compact (barre de points de vie, sauvegardes, ressources, dégâts, équipement, capacités, magie et conditions dans une petite fenêtre), et inversement. Pour le personnage lié au compte, la fiche compacte garde sa place, reste ouverte avec Échap et se rouvre au démarrage ; la touche C l'ouvre ou la ferme
- Sauvegarde primaire : une étoile, expliquée par une infobulle, remplace l'astérisque et la case à cocher. Une seule à la fois ; déposer un archétype choisit la sienne
- Fiche de personnage : la description et les notes se modifient aussi en mode jeu. Un texte en cours d'écriture n'est plus perdu quand la fiche change entre-temps (dégâts, ressource)
- Fiche de personnage : un clic droit sur un dé (ressource, Dé de Vie, dégâts, matériel, sort) propose toutes ses valeurs, 0 compris, sans passer en mode édition. Une ressource ne dépasse pas son maximum, qui ne se change qu'en mode édition. Le dé épuisé d'un objet reste affiché
- Menu du clic droit des fiches de personnage et d'adversaire : mis aux couleurs du système, entrées regroupées, icônes et libellés plus explicites
- Cases à cocher et interrupteur du mode édition des fiches : le rouge du système remplace le jaune et le vert
- Les fiches de personnage, d'adversaire et d'item gardent la même apparence, que le thème de Foundry soit clair ou sombre
- Recherche : le message des résultats reprend le style des cartes de jet, avec le nombre de résultats et des rubriques. Elle trouve aussi le texte des descriptions d'objets et d'adversaires, et les objets que portent les acteurs, sous le nom de leur propriétaire. Le bouton Surligner indique toujours le bon état, même après un rechargement. La fiche de journal du système, sans utilité, est retirée : les journaux qui l'avaient choisie s'ouvrent avec la fiche standard
- Corrections : les fiches d'item s'adaptent à la longueur de la description ; un archétype déposé règle aussi le maximum du Dé de Vie et de la Richesse ; les modificateurs de sauvegarde d'un token non lié sont ceux du token ; des dégâts de 1 se lancent, des dégâts à 0 n'ouvrent plus la fenêtre ; les macros acceptent un nom d'objet contenant des guillemets et préviennent quand le personnage n'a pas l'objet ; un joueur sans personnage est prévenu quand il répond à une demande de jet ; l'effet d'une condition suit son nom et disparaît toujours avec elle ; l'infobulle du personnage, dans le statut des joueurs, affiche « Magie » au lieu d'une clé de traduction
- Capacités, objets et armes : l'avantage donné indique maintenant les jets concernés, sauvegardes ou ressources, à cocher sur la fiche ; la fenêtre de jet ne le propose que pour ceux-là. Les dix capacités standard (Musclé, Agile…) affichent enfin leur avantage, modifiable, et sont réglées dans les compendiums français et anglais, ainsi que Crochetage amélioré (Torche) et Dites-moi tout (Charisme et Bagou) ; celles des personnages et des modules existants le gardent sans rien faire. La clé et la case « Personnalisée » disparaissent de la fiche de capacité : un doublon se reconnaît à son nom
- Dépôt sur la fiche de personnage en mode jeu : le MJ peut y déposer de l'équipement, des capacités, de la magie et des conditions ; un joueur est prévenu qu'il doit passer en mode édition
- Notes de version : après une mise à jour, une fenêtre présente les nouveautés au MJ, jusqu'à ce qu'il coche « Ne plus afficher ». Un bouton de l'onglet Cthulhu Hack la rouvre
- Nouvelles des XII Singes : le système les affiche au MJ dans le tchat, une seule fois et dans un seul message, à la place de ses modules
- Option d'encombrement : la fiche de personnage affiche en rouge un encombrement supérieur au maximum. Sur la fiche compacte et dans le détail du statut des joueurs, l'infobulle du statut d'un objet donne aussi son encombrement
- Macros Hors jeu, Folie passagère et Choc des compendiums : le tirage n'est visible que du MJ
- Guide du système mis à jour
- Icônes ajoutées aux 2 armes et 23 capacités spéciales françaises qui n'en avaient pas. Les icônes du système viennent de game-icons.net : leurs auteurs sont désormais crédités (licence CC BY 3.0) dans le README et le guide
- Magie : lorsqu'un sort (sortilège ou rituel) d'un personnage s'épuise (passe à 0), le personnage perd automatiquement un niveau de Santé mentale s'il lui en reste, et cette perte s'affiche sur la carte du jet. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/21
- Commotion, Titubant et Essoufflé : désavantage étendu aux tests de Ressource (dont Divers et le Dé de vie) et aux tests de Santé mentale des sorts. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/23
- Métier et Compétences proposés comme modificateurs des tests de Torche, Bagou, Richesse et Divers. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/25
- Objets et armes : nouveau champ « Donne un avantage », proposé comme modificateur des jets choisis sur la fiche. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/22

6.4.3
- Correction : le comptage anonyme des mondes actifs, désactivé par erreur depuis la 4.0.0, fonctionne de nouveau. L'envoi ne bloque plus l'interface si le serveur ne répond pas

6.4.2
- Release technique (correctif du comptage des mondes non présent)

6.4.1
- Diminution de la taille de la police du texte standard

6.4.0
- Suivi de combat adapté aux règles : plus d'initiative (ni colonne, ni jets, ni entrées de menu). Le MJ réordonne les combattants par glisser-déposer ; chaque combattant a une case « Moment accompli », cochée par « Tour suivant » ou à la main (MJ ou propriétaire), et le MJ peut donner la main à n'importe quel combattant. Les attaques d'un Opposant pour le round (somme des attaques de sa fiche, modifiable par clic droit) s'affichent en pastilles à cocher. Un nouveau round remet à zéro Moments et attaques
- Décompte automatique des attaques d'un Opposant dans le combat en cours : une attaque utilisée par le MJ contre un personnage (fiche ou macro), ou une sauvegarde ou un jet d'arme d'un personnage ciblant l'Opposant, réussi ou non, même lancé par un joueur (le MJ connecté fait la mise à jour), utilise une attaque du round. Rien n'est décompté quand l'Opposant n'a plus d'attaque ; le choix de l'attaque sur la carte de combat ne décompte rien de plus
- Les joueurs lancent toujours les dés : l'icône d'attaque de la fiche d'Opposant (et la macro d'attaque) ne lance plus de dégâts côté MJ. Elle s'affiche pour toute attaque infligeant des dégâts et demande une Sauvegarde au personnage ciblé : le MJ choisit Dextérité ou Force et l'avantage, l'attaque est décomptée dans le suivi de combat, et un message visible de tous annonce l'attaque, avec un bouton « Se défendre » pour les seuls joueurs du personnage. Une réussite évite l'attaque ; un échec inflige ses dégâts fixes sur la carte du jet, ou fait lancer son dé de dégâts par le joueur, puis le MJ les applique
- Riposte : une attaque à dé de dégâts (Adversaires des anciens suppléments) choisie par le MJ est désormais lancée par le joueur depuis la carte ; une attaque à dégâts fixes s'applique toujours aussitôt
- Correction : glisser une arme, un objet ou une capacité dans la barre de macros réutilisait la macro du même nom créée par le MJ, que le joueur n'a pas le droit d'exécuter (« You do not have permission to execute Macro »). Le joueur reçoit désormais sa propre macro
- Fiche de personnage, armes : l'icône de d20 lance le jet d'attaque (Force sans portée, Dextérité avec une portée), comme la macro de l'arme, et le dé de matériel lance le jet de matériel. Les dés cliquables des fiches de personnage et d'Adversaire affichent le curseur main

6.3.1
- Correction : les jets aveugles ou réservés au MJ ne révèlent plus rien aux joueurs non autorisés. La carte du jet (cible, seuil, réussite ou échec, état du combat, boutons d'action) et le détail des dés restent masqués ; seul l'emplacement anonyme prévu par Foundry s'affiche
- Correction : le roulement de tambour joué chez le joueur quand le MJ lui demande un jet depuis le gestionnaire de joueurs manquait dans l'archive publiée du système ; il y est désormais inclus

6.3.0
- Correction : la description des fiches de capacité, d'objet et de capacité d'Opposant était invisible à l'ouverture (il fallait agrandir la fenêtre). La fenêtre s'adapte désormais à la longueur de la description, avec un ascenseur pour les textes longs. L'image d'en-tête de ces fiches et de celle d'arme passe de 120 à 100 px
- Correction : les capacités d'un personnage sont désormais lues directement dans ses objets. Une capacité supprimée autrement que par le menu contextuel (ou un exemplaire d'une capacité multiple) ne laisse plus d'avantage fantôme et peut être redéposée
- Correction : la case Custom de la fiche de capacité n'était jamais enregistrée. La clé d'une capacité Custom suit désormais son nom de manière fiable (elle est enregistrée dès la création et à chaque renommage) ; le champ Clé n'est plus modifiable pour ces capacités
- « Donne un avantage » fonctionne pour toute capacité, plus seulement pour les capacités Custom
- Capacités de personnage et d'Opposant : « Réinitialiser » est proposé dès qu'une utilisation a été dépensée, et non plus seulement à zéro ; les utilisations restantes sont des nombres entiers
- Fiches de capacité et de capacité d'Opposant réorganisées. En mode jeu, seules les informations utiles s'affichent : utilisations et dernier usage si la capacité n'est pas permanente, avantage s'il y en a un. En mode édition, les champs sont regroupés en cadres (Paramètres, Utilisations, Avantage) ; le maximum et les utilisations restantes n'apparaissent que pour une capacité non permanente, le texte de l'avantage seulement si « Donne un avantage » est coché, et le dernier usage n'est plus modifiable à la main. La fiche de capacité d'Opposant est un peu plus large

6.2.1
- Release technique (guide et correctifs non présents)

6.2.0
- Guide utilisateur du système pour le MJ, en français et en anglais, dans les compendiums « FR - Guide du système » et « EN - System guide »
- Combat depuis le tchat : un Opposant ciblé, le joueur déclare dans la fenêtre de jet une attaque Armée ou Sans arme (jet d'arme, ou sauvegarde de FOR ou de DEX). Une seule carte Attaque + Dégâts suit l'échange : dégâts armés ou sans arme du personnage en cas de réussite, attaque de l'Opposant choisie par le MJ en cas d'échec. Nouveau réglage « Dégâts simultanés » : les dégâts du personnage sont lancés aussitôt après une réussite, sans passer par le bouton de la carte. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/19
- Refonte des cartes de jet du tchat : jetons de l'acteur et de sa cible, dés lancés (dés écartés grisés en cas d'avantage ou de désavantage), seuil final détaillé (sauvegarde, adversité, modificateurs), bandeau Réussite/Échec, dé de ressource perdu (« d8 → d6 »)
- Fenêtre de jet : bloc Cible avec l'image du token, et aperçu du seuil final mis à jour selon l'adversité ; avertissement quand plusieurs tokens sont ciblés (seule la première cible est prise en compte)
- Carte de combat mise à jour en place : en cas de réussite, le joueur lance ses dégâts depuis la carte (ou automatiquement avec les Dégâts simultanés) ; en cas d'échec, le MJ choisit l'attaque de l'Opposant dans une nouvelle fenêtre, et ses dégâts (dés ou valeur fixe) s'ajoutent à la même carte
- Bouton MJ « Appliquer » sur les cartes de dégâts : retire les dégâts des points de vie de celui qui les subit, Opposant ciblé (armure déduite) ou personnage (riposte de l'Opposant, attaque d'Opposant ciblant un personnage). Quand la santé n'affiche que les Dés de vie, le bouton est remplacé, pour un personnage blessé, par un jet de ressource de son Dé de vie ; une attaque ratée passe alors directement à ce jet, sans choix d'attaque par le MJ
- Les jets d'attaque d'un Opposant ajoutent les dégâts fixes aux dés de dégâts (« d8 + 2 »), comme l'indique la fiche
- Les messages de jet sont désormais un sous-type de message (`card`) ; les anciens messages restent lisibles
- Correction : en mode édition, modifier la fiche ou la reverrouiller réécrivait les sauvegardes avec la valeur réduite par une condition (Os brisés : −4 rendu permanent et cumulable). Les champs affichent désormais la valeur de base. Les fiches déjà touchées sont à corriger à la main
- Correction : avec le réglage « Afficher le malus d'adversité » désactivé, le malus de l'Opposant ciblé n'était jamais déduit du seuil. Il s'applique désormais en secret : la carte du joueur n'affiche ni le seuil ni son détail, le MJ voit le détail complet
- Correction : le titre d'un lien `@jet[cible]{titre}(avantage)` n'était affiché nulle part. Il remplace désormais le texte du lien et s'affiche sous la demande de jet dans le tchat. Un lien sans avantage n'empêche plus le désavantage dû à une condition Hors jeu
- Correction des conditions Hors jeu, Folie passagère et Choc : les effets sont créés au format V14 et retrouvent leur icône sur le token (les conditions déjà posées gardent l'icône générique jusqu'à ce qu'elles soient reposées). Le désavantage de Commotion, Titubant et Essoufflé est calculé à partir des conditions présentes : retirer l'une d'elles ne l'annule plus si une autre l'impose, et il s'applique aussi aux jets lancés par macro
- Correction : la macro « Statut des joueurs (MJ) » du compendium (et ses copies importées dans les mondes) n'ouvrait plus le gestionnaire de joueurs
- Correction : glisser un objet, une arme, une capacité ou un sort sur une autre ligne de la même fiche de personnage le dupliquait ; il est désormais réordonné, et les listes des fiches respectent cet ordre
- Corrections mineures : libellés « Encombrement actuel / max » traduits, coquille du réglage « Wealth » en anglais, traces de débogage retirées des fiches d'attaque et de sort
- Compendiums Folie passagère (FR et EN) : la condition Délire avait une clé erronée (`DEL` au lieu de `TI-DEL`) et n'affichait pas d'icône sur le token. Une condition Délire déjà posée doit être reposée depuis le compendium
- Orthographe : « Essouflé » devient « Essoufflé » (condition Hors jeu, table des conséquences, traduction)

6.1.2
- Correction du glisser-déposer vers la barre de raccourcis pour les joueurs : une macro déjà existante est désormais assignée à l'emplacement, et un message s'affiche quand la création est impossible. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/13

6.1.1
- Corrige l'affichage de la ressource Divers quand la valeur n'est pas définie. Initialement vu dans le module Les Encagés, avec la ressource Respect. Corrige https://github.com/12-Monkeys-Developers/cthulhuhack/issues/17

6.1.0
- Correction du glisser-déposer vers la barre de raccourcis, cassé par un changement d'API V14 (armes, objets, capacités, sorts, sauvegardes, ressources, dégâts, attaques/capacités/sorts adversaire)
- Correction du jet d'attaque adversaire via macro
- Glisser un sort ou une capacité adversaire vers la hotbar crée désormais une macro fonctionnelle
- Affichage de l'icône et du nom du personnage/PNJ dans l'en-tête des messages de tchat (jets, description d'objet envoyée au chat, utilisation de Fortune), à la place du nom de l'utilisateur connecté
- Suppression de l'icône devenue redondante dans le corps des cartes de jet

6.0.2
- Correction sur le @jet pour qu'il soit pris en compte quand le journal est "détaché"

6.0.1
- Update package release API url

6.0.0
- Compatibilité V14

5.6.0
- Convert actors sheet to ApplicationV2
- Width of character sheet depends of the mode locked/unlocked
- Opponent : 2 tabs now ; "description" and "attacks, abilitiles, magics"
- All font size are now relative and use rem as unity

5.5.3
- Definition item can't be duplicated on character
- :bug: Fix the deletion of condition item on the character sheet

5.5.2
- :bug: Fix range input not saved with no Size option

5.5.1
- Fix some values not saved for some items (archetype, attack, definition, magic)

5.5.0
- Change dices displayed on character sheet (thanks to Pretre)
- Convert items sheet to ApplicationV2
- Changes in items design
- New system option : Size(Encombrement) to handle Section 13 module
- Display of size in object and weapon sheets

5.0.1
- Fix sanity roll for character and opponent
- Fix material roll for character

5.0.0
- Compatibility with Foundry V13

4.4.0
- Update compendiums Archetype and Abilities to revised edition
- Enrichers : fix char instead of cha
- Minor css fixes

4.3.1
- Fix bug on enricher of type cha
- Minor css fix : html text in edit mode in prose mirror

4.3.0
- Add roll enricher to allow custom linked in journals, actors or items
- Refactoring of GM Manager to use AppV2
- Manage Fortune depending of version
- Change Fortune's icons
- Remove V1 roll : only V2 roll right now

4.2.1
- Fix chat's labels for rolls asked from the GM Manager

4.2.0
- Roll V2 : by default the visibility in the Dialog is the same as the default visibiity in the Chat

4.1.0
- Add advantage select to Resource and Material roll

4.0.0
- Revised version updates
- Save success is now less or equal instead of less : applied in V1 and V2
- Display max of a ressource only with a tooltip in Locked Mode
- New Revised Setting : to activate V2 features
- New Roll if Revised setting is on : new dialog window. Can choose bonus from standard abilities, custom abilities, occupation, and skills (revised only)
- New Setting : display adversary malus, used with Revised version option
- New Roll : can used adversary malus of a target if the option is on
- Players status menu is now a toggle
- Revised hotbar drop and now Resource, Save, Damage can be dropped
- Ability : key can't be changed and is now generated from the name

3.0.2
- GM Manager : Fix Roll for all for Wealth

3.0.1
- Fix the automatic decrease in case of failure for ressources : miscellaneous, wealthDice, hitDice

3.0.0
- Compatibility V12 : The async option for Roll#evaluate has been removed

2.9.2
- Add maximum compatibiliy to V11

2.9.1
- Fix font color of chat result from random tables
- GM Manager : Add click on character name to open the character sheet
- GM Manager : Add tooltip on character name to display abilities and magics items name

2.9.0
- CSS system can now be customized by a module

2.8.1
- Fix potential error in character's abilitites : allow undefined in model

2.8.0
- Change option about HitDice and HitPoints settings : Now the option is no more a boolean but has 3 values : HD, HP or both
- Fix missing description expand
- Refresh of character sheet if Fortune Value Setting is changed
- Add context menu to Increase or Decrease Fortune value (GM only) : instead of the use button
- Update gm-manager design and display according to the new options
- By default, compendium are hidden to players
- Send item's description to the chat for all players or only the GM
- Add locked: true to many items (all except abilites and opponents)

2.7.1
- Fix objects links in NPC descriptions

2.7.0
- Fix empty packs, which are now in YAML and not in JSON

2.6.0
- Fix display in chat
- Change the way to do packs and fix some opponent's description
- Add search on right click on character (for pregenerated characters)
- Fix display of long image in character sheet
- Fix background color of GM Manager

2.5.0
- Rework on all actors : DataModels usage and new sheet organization
- Lot of new features : short description for actors
- Add Sheet locked/unlocked feature for character and opponent sheets
- Update search feature to use toggle button
- Add 3 new values for Per Usage : by day, by night, per moment

2.0.0
- Rework on all items : DataModels usage and new sheet organization
- Add Sheet locked/unlocked feature
- Rework of NPC Character sheet
- Add search feature : to be able to search in journals and items
- Use packFolders to display compendiums in directories
 
1.5.2
- Fix expand ability on actor sheet

1.5.1
- Fix type select in item of type magic

1.5.0
- Add new item type : magic item for spell and ritual
- Display magic on abilities tab

1.4.2
- Technical release

1.4.1 (V11)
- Add missing Scenario value for usage

1.4.0 (V11)
- V11 compatibility

1.3.1 (V10)
- Add missing Scenario value for usage

1.3.0 (V10)
- Technical release to fix maximum version to Foundry 10

1.2.9
- Fix drop acteur ou journal
- Display dice only if dice damage is defined
- Opponent sheet rework : remove attacks'tab to have everything in the same page

1.2.8
- Fix worlds counter api's url

1.2.7
- Add background image to connexion window
- For opponent, don't calculate malus as a derived value. The malus' value is changed if the HitDice value is changed, but the malus'value could be manually changed
- Add a call to worlds counter api

1.2.6
- Change github repository

1.2.5
- Add a system menu in Control Buttons for the GM : first action is to display the GM Manager
- GM Manager : add a sound when a single player is notified for a roll

1.2.4
- Two new options to hide FR or EN system compendiums

1.2.3
- Fix bug on archetype, occupation and saves updates
- Update Font : font EBGaramond not available on Google
- Update item creation from the sheet : click to create an item and Shift + click to create a weapon
- New type of usage : per scenario
- Fix macro creation on hotbar : no more duplicate creation, one for system, one for generic
- Fix editor asynchronous enrichment since V10

1.2.2
- Fix bug on archetype, occupation and saves updates

1.2.1
- Fix bug for Token Action HUD

1.2.0
- v10 compatible version
- Use standard ToolTips
- Change the option about Wealth to allow : no, fixed or resource
- Change the order of displaying the character sheet depending of options : first line for resources, second line for combat

1.1.1
- Add button for players in the chat when a roll is asked

1.1.0
- Add to GM Manager the ability to ask for a roll

1.0.1
- Fix english translation
- Remove sheet's opening by default of a dropped item

1.0.0
- Add compendiums' English translation 

0.9.9
- Improve english translation thanks to Limpar

0.9.8
- Fix issue with color of succes/failure

0.9.7
- Add rollWeaponMacro : click for save with automatic choice, SHIFT + Click for material roll
- Add modifier malus depending of target
- Update chat message design for rolls : difficulty displayed and modifier applied on it, dice result is now displayed
- Add notes tab
- Global design improvement for all sheets

0.9.6
- Add customized dices and Dice So Nice configuration

0.9.5
Technical release to move from Gitlab to Github

0.9.4
Technical release

0.9.3
Technical release

0.9.2
- Images change : pause logo and above left menu
- Add a new GM only windows : display ressources summary for each connected player

0.9.1
- Update to V9 version
- Fix drag and drop in hotbar : no more macro's duplication

0.8.9.4
- Update all opponent data (hitdice and armor malus)
- Add localization of actor and item types
- Fix wrong chat message displayed (#6)

0.8.3
- Add per scene value to ability's usage type

0.8.2
- Fix error during ability deletion

0.8.1
- Fix delete definition item

0.8.0
- Compatible version with Foundry 0.8.6

0.7.3
- Add double advantage and double disadvantage for rolls : Saves, Resources, Weapons, Material of a character
- Update dice roll interface with tooltips
- Change tooltip's design and position for Saves and Resources

0.7.2
- Fix miscellaneous resource

0.7.1
- Fix for Token Action HUD

0.7.0
- Add macros creation and hotbar management
- Refactor to be compatible with Token Action HUD

0.6.3
- Improve chat display

0.6.1
- Automatic descrease if Material roll failed
- Remove rollable if resource at 0

0.6.0
- Template update
- Highlights success or failure in chat message
- Allow a miscellaneous resource in option
- Add custom abilities management

0.5.0
- Global improve of design, in particular with dices images
- Refactor of templates select
- Change actor sheet background image
- Refresh all open actor sheets if settings are changed

0.4.4
 Technical release
 
0.4.3
- Change Fortune use management :
  - Remove spend button for players
  - Display button for GM if there is enough tokens
  - Add message about the use in the chat for all
- Minor fixes

0.4.2
- Fix advantage and disadvantage for armed and unarmed roll
- Fix sheet template choice

0.4.1
- Add opponents compendium
- Add macros compendium

0.4.0
- Add button reset of usage for capacity
- Add Active Effect to out of actions status
- Add icon on token for conditions

0.3.16
- Add out-of-action conditions display
- Add read only keys for all conditions

0.3.10 to 0.3.14
- Technical releases to improve package delivery

0.3.9
- Add new item type : definition
- Add compendium of rolltable Out of Action (Hors jeu)
- Add compendium of Out of Action (Hors jeu) items

0.3.8 : technical release
0.3.7 : technical release

0.3.6
- Add missing js files to opponent refactor

0.3.5
- Refactor opponent sheet to allow damage dice field and roll

0.3.4
- Add expendable description for opponent's item
- Change hp calculation for opponent : field is now editable

0.3.3
- Add special weapons compendium 
- Add attack'd description field

0.3.2 Features
--------------

Actor
- Character
    - Add/modify/delete objects and special abilities
    - Save roll with advantage/disadvantage/bonus/malus, display of the possible advantage given by a special ability
    - Resource roll with advantage/disadvantage/bonus/malus and decrease management
- Opponent
    - Attacks are items

Item
- Ability: special ability
- Item : management of the supplies die with the possibility to make a roll (known limitation : in case of loss of resource, the die must be decreased by hand)
- Weapon: for weapons, drag and drop on the character sheet
- Attack: opponent's attacks, to be dragged on the opponent's card

Options
- Fortune: activates/deactivates the display on the form
    - The GM activates the option and makes the number of tokens available to the players.
    - Display of the number of tokens under the portrait and possibility to spend for a player (known limitation: after spending, you have to close and open the card to see the remaining number updated)
- Adrenaline: activates/deactivates the display on the card
    - Under the portrait: token lightning for the player, skull and crossbones for the GM.
- Hit dice as a resource: activates/deactivates the display on the form
- Wealth as a resource: enables/disables display on the form

Compendiums
- Only in French right now
