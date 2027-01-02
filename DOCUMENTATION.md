# Fiche Manhwa pour Foundry VTT 13

## Fiche Manhwa 1.85.4

- **Blasons des objets** — Sur la fiche RPG et dans le sélecteur, les rangs D, C, B et A gagnent une lueur bleue, cyan, violette ou émeraude. Le S reçoit une couronne solaire, le SS un anneau écarlate et le SSS des rayons bleu argenté. F et E restent sobres.
- **Réglages** — Dans **Effets**, désactivez **Éclats et particules** pour garder les lueurs seules. **Aura de rareté et de rang** coupe aussi les lueurs. Les réglages du MJ restent prioritaires.

Les effets restent fixes et utilisent les images existantes. Aucune donnée des objets ou des personnages ne change à la mise à jour.

[Manifeste Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.85.4/system.json) · Foundry VTT 13.

## Fiche Manhwa 1.85.3

- **Nouveaux blasons** — Les neuf rangs F, E, D, C, B, A, S, SS et SSS utilisent les illustrations WebP transparentes sur la fiche RPG des objets et dans le sélecteur.
- **Affichage** — Le cadre s’adapte aux proportions de chaque illustration. Les ornements restent entiers sur les petites fiches. Seul le blason actif est chargé avant l’ouverture du sélecteur.

Les rangs attribués, les noms personnalisés et le choix **Aucun rang** sont conservés.

[Manifeste Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.85.3/system.json) · Foundry VTT 13.

## Fiche Manhwa 1.85.2

- **Rangs des objets** — Le bouton **+ Rang** et les blasons disposent d’une zone à gauche de l’illustration. Les rangs S, SS, SSS et les noms personnalisés s’adaptent à la fenêtre. Si la liste est longue, le menu défile et s’ouvre sur le rang sélectionné.
- **Prix** — Un encadré doré affiche le montant et la monnaie du monde à droite de l’objet. La quantité est indiquée séparément. Sur une fiche de 480 px de large ou moins, ces informations passent au-dessus de l’illustration.

Cette mise à jour concerne l’affichage. Les prix, les quantités, les rangs et les cadrages existants sont conservés.

[Manifeste Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.85.2/system.json) · Foundry VTT 13.

## Fiche Manhwa 1.85.1

- **Objets sans rang** — Cliquez sur le blason puis sur **Aucun rang** pour le retirer. Utilisez **+ Rang** pour choisir un nouveau rang. Le même choix est disponible dans **Modifier**, y compris lorsque le MJ masque les blasons.
- **Inventaire et équipement** — Un objet sans rang garde sa rareté et s’affiche sans blason dans les accès rapides. Un tiret indique l’absence de rang dans le tableau de l’inventaire.

Le rang de départ des nouveaux objets reste inchangé. Aucune migration des fiches ni des réglages du monde.

[Manifeste Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.85.1/system.json) · Foundry VTT 13.

## Fiche Manhwa 1.85.0

- **Présentation des objets** — Les rangs F, E, D, C, B, A, S, SS et SSS ont chacun un blason. Les rangs personnalisés conservent leur nom. La rareté reprend la couleur du monde. Cliquez sur le blason ou la rareté pour changer le choix si vous avez les droits d’édition.
- **Effets visuels** — Réglez l’aura, les runes, les éclats, les reflets du nom et la révélation. **Enregistrer** applique les changements à cet objet. Un observateur peut tester les effets dans sa fenêtre. Les préférences de réduction des animations restent prioritaires.
- **Lecture** — Les attributs et l’histoire partagent la fenêtre de l’objet. Une page vide disparaît. La quantité et la valeur gardent leurs icônes en bas de la fenêtre. La condition d’obtention reste dans les réglages de l’éditeur pour les catégories concernées.
- **Performances** — La fiche réutilise un décor précalculé et charge uniquement le blason visible à l’ouverture. Les menus sont créés au clic. L’animation s’arrête après la révélation. Un objet illustré n’a plus besoin de générer en parallèle sa fiche de Boutique.

La fenêtre s’ouvre en 590 × 514 px et reste redimensionnable. Aucune migration des inventaires, des cadrages, des titres ou des listes du MJ. Les objets en jeu gardent leurs propres images.

[Manifeste Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.85.0/system.json) · Foundry VTT 13.

## Fiche Manhwa 1.84.1

- **Images d’objet** — Un fichier choisi sur la fiche s’affiche en entier à 100 %, même s’il remplace une illustration agrandie. Le zoom et le déplacement utilisent l’image d’origine et conservent ses proportions.
- **Recadrage** — Pour retrouver les bords d’un ancien visuel, ouvrez **Modifier → Recadrer → Image entière → Enregistrer**. Le bouton **Par catégorie** rétablit le cadrage choisi par le MJ.
- **Affichage** — La fiche RPG, l’éditeur et les vignettes du personnage reprennent le cadrage de l’objet, avec ou sans la Boutique.

Les cadrages enregistrés restent disponibles. Ouvrir la fiche ou annuler un changement conserve les données de l’objet. Le recadrage ne modifie aucun fichier image.

[Manifeste Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.84.1/system.json) · Foundry VTT 13.

## Fiche Manhwa 1.84.0

- **Lecture par défaut** — Ouvrir un objet affiche sa fiche RPG directement dans sa fenêtre, depuis le répertoire Objets comme depuis l’inventaire. Fermer puis rouvrir l’objet ramène à la lecture.
- **Édition** — Le bouton **Modifier** ouvre le formulaire si vous en avez le droit. Le crayon de l’inventaire et la création depuis le personnage y accèdent directement. Le bouton au livre ramène à la lecture. Si un éditeur de texte est ouvert, terminez la saisie avant de revenir à la fiche RPG.
- **Boutique** — La version 5.3.0 fournit les illustrations de la Boutique et retire le raccourci de lecture en double. Si elle est absente ou plus ancienne, la fiche RPG utilise l’image et les données de l’objet.

Aucune migration, aucune modification des objets à la consultation. Le changement de vue reste local à la fenêtre et respecte les droits du monde.

[Manifeste Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.84.0/system.json) · Foundry VTT 13.

## Fiche Manhwa 1.83.0

- **Fiches d’objet** — Les neuf familles partagent une fenêtre de 590 × 410 px redimensionnable. Le nom, la catégorie, la rareté et les valeurs utiles sont regroupés autour de l’image. Pour modifier le rang, cliquez sur l’insigne. Si le MJ a masqué cet insigne, le sélecteur reste dans les propriétés.
- **En jeu** — Les armes à distance réunissent chargeur et rechargement sur une ligne. Les sacs indiquent leurs emplacements, les compétences leurs paramètres de lancement, les véhicules leur constructeur et leur origine. Cliquez sur les bonus pour les modifier ou les désactiver sans les supprimer.
- **Textes** — Description, Lore et Obtention partagent le même espace. Un point signale les pages renseignées. Les changements de page, de mode de jet et l’ouverture des réglages ne recréent pas les éditeurs.
- **Enregistrement** — Les jets simples et avancés utilisent le champ de formule prévu. Modifier un jet simple ou un bonus ne soumet plus tous les champs de l’objet.

Aucune migration des personnages, des inventaires ou des réglages du monde. Le correctif du bouton **Boutique** du répertoire **Objets** est distribué séparément dans la [Boutique du Système 5.2.1](https://github.com/blendbastien/catalogue/releases/download/v5.2.1/module.json).

[Manifeste pour The Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.83.0/system.json) · Foundry VTT 13.

## Fiche Manhwa 1.82.1

Les menus Niveaux, Classes et Sous-classes ainsi que le catalogue du MJ adoptent un bandeau plus compact. Le titre centré et les traits fins se détachent sur un dégradé bleu nuit, avec une touche de cyan ou de violet. L’ancienne illustration a été retirée de l’archive.

Aucune modification des fiches, des choix enregistrés ou des paramètres du monde.

[Manifeste pour The Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.82.1/system.json) · Foundry VTT 13.

## Fiche Manhwa 1.82.0

- **Classes et sous-classes** — Les premières lignées et cartes s’affichent à l’ouverture. Les suivantes apparaissent au fil du défilement ou avec le bouton « Afficher la suite ». La recherche couvre immédiatement tout le catalogue, y compris les cartes encore invisibles. Changer de favorite actualise seulement les cartes concernées.
- **Niveaux** — Le menu s’ouvre sur le palier du personnage et reprend le bandeau illustré des classes. Les flèches et « Aller au niveau » permettent de consulter les autres paliers sans rien attribuer. Seul un clic sur une carte applique le niveau, selon les permissions du MJ. Un clic sur le niveau actuel ramène à son palier.
- **Réactivité** — Une seule lecture des réglages de paliers à l’ouverture. La sélection du niveau conserve la fenêtre en place. Les trois menus se ferment sans animation et la fermeture n’interrompt pas la sauvegarde d’un niveau déjà choisi.

Aucune migration des personnages ni du catalogue. Les permissions, les noms de paliers personnalisés et les choix existants sont conservés.

[Manifeste pour The Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.82.0/system.json) · Foundry VTT 13. Sauvegardez le monde avant installation et relancez-le après la mise à jour.

Vérifications sous Chromium avec Foundry simulé. Le monde de jeu réel n’a pas été ouvert.

## Fiche Manhwa 1.81.0

- **Classes** — Le nouveau bandeau réunit les trois mondes. Chaque lignée relie la classe de base à ses évolutions et à ses classes ultimes. Les filtres isolent un rôle et la recherche conserve toute la lignée. La flèche de chaque carte déplie sa description.
- **Sous-classes** — Les cartes regroupent nom, description et affinité éventuelle. Filtrez par monde ou catégorie et cliquez sur l’étoile pour choisir la favorite affichée sur la fiche.
- **Catalogue du MJ** — Les champs de l’éditeur se réorganisent dans les fenêtres étroites. Le MJ conserve les réglages de visibilité depuis l’œil de chaque carte.
- **Emplacements de sac** — Les places occupées et la capacité utilisent la même typographie dans l’en-tête et dans l’onglet Équipé. Le zéro du thème Éos perd sa barre et son halo.

Aucune migration des personnages ni du catalogue. Les identifiants, les favoris et les autorisations existantes sont conservés.

[Manifeste pour The Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.81.0/system.json) · Foundry VTT 13. Sauvegardez le monde avant installation et relancez-le après la mise à jour.

Vérifications sous Chromium avec Foundry simulé. Le monde de jeu réel n’a pas été ouvert.

## Fiche Manhwa 1.80.0

- **Navigation.** Quand le MJ masque les statistiques ou vide leur liste, la fiche ouvre le premier onglet visible dans l’ordre choisi. Les onglets restent sur toute la largeur, y compris dans le livre.
- **Background.** Deux pages côte à côte sur grand écran, une seule dans une petite fenêtre. Les changements d’onglet et la fermeture attendent l’enregistrement. Si celui-ci échoue, le brouillon reste dans la fiche ouverte. En cas de modification concurrente détectée, la fiche demande quelle version conserver.
- **Origines et constellations.** Dans **Configuration de la fiche → Éveil & origines → Choix des joueurs**, choisissez séparément le mode libre, une liste du MJ ou un tirage stable par personnage. Le tirage propose trois possibilités par défaut. Les révélations des constellations et les verrouillages du MJ restent prioritaires.
- **Multivers.** 36 classes de base et 144 évolutions réparties entre trois univers, avec 242 sous-classes. Les 230 entrées existantes conservent leurs identifiants. Si vous avez personnalisé un catalogue, utilisez **Centre du MJ → Classes et sous-classes → Ajouter les nouveautés du multivers** dans chaque liste que vous souhaitez enrichir.
- **Accès rapide.** Une barre repliable regroupe les objets épinglés dans leur ordre actuel. Le clic utilise l’objet ou l’ouvre, le clic droit ouvre sa fiche et Maj + clic retire l’épingle.

Aucune migration des personnages ou des objets. Les choix déjà attribués restent enregistrés. La lecture du livre ne réécrit pas les anciens textes.

[Manifeste pour The Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.80.0/system.json) · Foundry VTT 13. Sauvegardez le monde avant installation et relancez-le après la mise à jour.

Tests sous Chromium avec l’hôte Foundry simulé. Le monde de jeu réel n’a pas été ouvert.

## Conservation des données

Le système lit le texte actuel dans `flags.manhwa-sheet.bg.html`, puis, en son absence, les anciens chapitres `book.ch` ou les textes de la section Identité. Le passage d’une à deux pages ne modifie que la mise en page. Les anciens champs sont conservés même après la première édition.

L’origine et la constellation restent chacune une valeur unique. Les listes restreignent les possibilités proposées lors du choix. Le tirage reste le même tant que le personnage et les entrées éligibles restent identiques. Les origines proviennent de la configuration du monde. Pour proposer des lieux précis de la Carte Stellaire, utilisez la sélection du MJ. Une liste vide ne propose aucun nouveau choix.

Les classes et sous-classes possédées restent associées au personnage lorsqu’on change de monde dans le sélecteur. Les affinités des sous-classes sont indicatives. L’étoile désigne la favorite affichée sur la fiche.

## Historique

### Manhwa Sheet 1.13.2 — version perso (français, DA « verre »)

Cette version est celle de Bastien, pas la version Patreon : interface entièrement en français, polices en ligne (Google Fonts, repli sur les TTF embarqués),
fond de fiche en couches, en-tête condensé (monnaies sur une ligne, jauges compactes), surfaces en verre dépoli avec reflet pour les sous-onglets,
cartes et bandeaux. Arbre des objets aligné sur LE CATALOGUE (1 154 nœuds, noms français, entrées de l'univers : mondes, races, Lecteur, tenues traditionnelles)
avec les armures réorganisées par zone du corps (Tête, Haut du corps, Bas du corps, Pieds, Mains & bras, Bijoux & accessoires, Boucliers, Tenues complètes, Exceptionnel).
Migration de configuration v3 : un arbre resté d'origine est remplacé par le nouveau, sinon seuls les noms anglais sont traduits ; les identifiants des feuilles ne changent pas.

**1.13.2** — Compatibilité avec le module **Véhicules Manhwa** : les véhicules n'apparaissent plus parmi les personnages et PNJ (destinataires du courrier, groupes, amis, messagerie).

**1.13.1** — Correctif : le nouvel ordre des onglets (Annonces, Courrier, Amis, Messages, Échanges…) s'applique bien aux mondes existants ; chiffres des récompenses lisibles (le zéro n'est plus barré) ; boîte aux lettres vide sans message en double.

**1.13.0** — **Ordre des onglets du Menu** par défaut : Annonces, Courrier, Amis, Messages, Échanges, puis le reste ; chaque joueur **réordonne les onglets en les faisant glisser** (mémorisé par joueur). **Amis** : cartes plus compactes, boutons à l'horizontale, **favoris** (étoile) et **tri** (favoris, nom, niveau, en ligne). **Courrier** : la boîte aux lettres prend toute la place, bouton « Nouvelle lettre » en haut à droite ; fenêtre d'écriture agrandie avec choix des destinataires en deux blocs (**Joueurs › leurs fiches liées**, puis **PNJ** par groupe), recherche, pièces jointes visibles (zone de dépôt qui s'allume, étiquettes des objets ajoutés). **Annonces** : 14 types, 8 styles de monde (système, fantasy, sci-fi, cyber, royal, horreur, festif, sobre), couleur et intensité du néon au choix, aperçu en direct, **destinataires** (tous ou certains joueurs). **Récompenses** : XP et toutes les monnaies (Gold, P.I, points W…), ciblage par groupes et par personnages joueurs (pas de PNJ). Titres : l'infobulle du chip Titre explique où régler le nombre de titres équipables.

**1.12.0** — **Annonces** (événements, raids, festivals… épinglées en grand, badge « nouveau », publication dans le chat), **Courrier** (boîte aux lettres : expéditeur, objet, texte, objets et Gold à récupérer ; le MJ envoie sous un nom libre à plusieurs destinataires avec des objets glissés du répertoire ; un joueur envoie depuis son inventaire), **Amis** en grandes cartes rectangulaires (ou liste, ou mosaïque, au choix du joueur) avec boutons écrire / inviter au groupe / échanger / fiche / retirer, **cadre de groupe permanent** dans un coin de l'écran (repliable, coin au choix, le joueur peut quitter le groupe), **couleur par onglet** du Menu, **macros** (glisser un onglet sur la barre de macros, ou « Créer toutes les macros » dans les Réglages : `MANHWA.openMenuFor("onglet")`), réglages **échanges dans le chat oui / non** et **suppression de l'historique** (échanges, messages privés, courrier, annonces).

**1.11.0** — **Quêtes** : présentation choisie dans Menu › Réglages (plus de boutons à la vue de tous) ; **objectifs chiffrés** (« Récupérer du bois [150] » → 0 / 150, avancement partiel avec − / + ou saisie, Maj = ±10, barre de progression). **Stats** : nombre de cartes par ligne au choix (auto, 3 à 8) dans Configuration › Apparence. **Messagerie** : images (glisser, coller ou bouton ; compressées dans le navigateur sous 400 ko, envoyées sur le serveur ou gardées dans le message), émojis, effets de message (Crier, Chuchoter, Lumineux, Tremblant, Arc-en-ciel, Cœurs, Explosion, Fantôme, Système — joués une seule fois à l'arrivée). **Amis** : à choisir dans la liste des personnages que le joueur voit, ou en nom libre.

**1.10.0** — **Menu** (bouton MENU à côté du nom, remplace le Carnet) : fenêtre de jeu en verre dépoli avec onglets **Groupe** (membres pris parmi les joueurs connectés, les groupes de PNJ Manhwa ou glissés ; parts d'XP et de Gold en % ; chef ; jauges), **Quêtes** (tableau / liste / fenêtre système, filtres statut-rang-type, objectifs, récompenses versées au groupe selon ses parts, annonce dans le chat, acceptation par les joueurs), **Guilde** (emblème, devise, rang, rôles, trésor avec dépôts et retraits, annonces), **Messagerie** (bulles sur verre entre personnages et PNJ, non lus), **Échange** (fenêtre système dans le chat, objets et Gold des deux côtés, double validation, transfert exécuté par le MJ), **Amis / Téléportation / Notes** (l'ancien Carnet). Onglet **Réglages** (MJ) : chaque onglet activable, visible des joueurs ou MJ seulement, renommable, icône, ordre ; types de quêtes personnalisables. Bouton **Récompenses** (contrôles de jetons, MJ) : XP et Gold à un groupe ou aux jetons sélectionnés (selon les parts, parts égales, ou montant entier pour chacun). Les actions des joueurs (accepter une quête, trésor, échange) passent par le MJ connecté.

**1.9.1** — Style de monnaie « Encre & plume » (Points W par défaut, icône plume à encre).

**1.9.0** — **Stades** : numéro au choix (« Stade 10 », « 10/10 » ou rien) et **termes par jauge** — Santé (Agonie → Parfait), Mana (À sec → Débordant), Énergie (Effondré → Inépuisable), Moral, Faim, Contrôle/corruption ou Personnalisé ; choisis automatiquement d'après la jauge. **Monnaies** : nouveaux styles qui suivent la couleur de la monnaie — Cristal facetté (Points W par défaut), Constellation (P.I par défaut), Holo-crédit, Sceau runique, Cachet de cire, Lingot ; plus de point qui défile. **Néons des hauts rangs** (fiche et objets) : une lueur passe lentement de gauche à droite sur toute la largeur puis s'arrête quelques secondes ; plus de liseré qui tourne vite ni de clignotement.

**1.8.0** — **Jauges en mode narratif** : santé, mana, énergie… s'affichent sur la fiche en **stades** (dix états nommés, du pire au meilleur — segments cliquables et + / −), sans chiffres. Option dans Configuration › Mode de jeu › « Jauges en mode narratif » (cochée par défaut), avec les libellés des stades modifiables par jauge. Le stade est enregistré à part : repasser en mode Général retrouve les valeurs chiffrées. **Badge de rang des objets extensible** : l'hexagone s'allonge pour SS, SSS, EX+… au lieu de déborder.

**1.7.0** — **Puissance** : à partir du rang B, la fiche perso s'embrase (liseré tournant autour de l'en-tête, halo du rang, aura du portrait, nom en néon net ; A : balayage d'énergie ; S : étincelles et onglets embrasés ; SS : liseré tournant sur toute la fenêtre et voile de nébuleuse ; SSS : prisme qui change de teinte, nom qui vacille). Objets à partir d'Épique : aura et liseré tournant autour de l'image, nom en néon, rareté lumineuse, balayage (Légendaire), étincelles (Mythique), prisme (Codex et au-delà) — aussi dans l'inventaire (ligne teintée, liseré, reflet) et dans Équipé (cadre tournant). Mode JDR narratif : plus aucune jauge ni stade. « Places occupées » déplacé dans les réglages de l'objet (roue dentée, avec cadrage, taille et effet du nom), 1 par défaut.

**1.6.0** — **Carnet refait** : trois arborescences de dossiers (Amis, Téléportation, Notes). Amis et lieux = juste un nom, rangé dans des dossiers et sous-dossiers (groupes, zones, sous-zones), renommable, déplaçable, supprimable ; un ami dont le nom est exactement celui d'un personnage ou d'un PNJ affiche son portrait et un bouton vers sa fiche. Notes = de vrais journaux Foundry (chapitres = pages), créés dans le dossier « Carnets » du journal, nommés, organisés en dossiers dans le carnet, supprimables (le journal est supprimé avec) ; notes partagées = journaux du dossier « Notes partagées », ouverts à toute la table, rangés par dossier. Les joueurs doivent avoir la permission « Créer des journaux ». Plus d'exemples dans les champs, plus de libellés « SYS:: ». **Jauges narratives** : max « Stades narratifs (1 → 10) » — dix stades nommés (Agonie → Parfait, modifiables par jauge), affichés sans chiffres (segments + nom du stade), visibles aussi en JDR narratif (option « Afficher les jauges par stades »). Reflets diagonaux retirés des stats, bandeaux et sous-catégories. Puce Places entièrement en Orbitron. La section de configuration « Équipé sur soi, sac & titres » (onglet Fiche) contient « Titres équipables en même temps ».

**1.5.1** — correctif : les écouteurs du Carnet étaient posés à chaque rendu (un clic sur « Le créer » créait plusieurs journaux) ; posés une seule fois, création protégée.

**1.5.0** — Carnet (bouton « Carnet » dans la barre d'onglets, désactivable dans la configuration) : amis (personnages et PNJ liés à leur fiche, ou simples noms, avec note ; glisser un acteur sur le carnet l'ajoute), points de téléportation (nom, zone, note, carte liée avec bouton « afficher la carte » ; tri par zone ou par nom ; glisser une scène l'ajoute), notes personnelles (visibles par le joueur et le MJ) et notes partagées (un journal « Notes partagées » créé par le MJ, ouvert à toute la table en écriture, édité depuis le carnet ou depuis le journal). Correctifs : plus de carré blanc à côté de l'œil du badge « lire », reflets diagonaux bien plus discrets sur les stats, bandeaux et sous-catégories, puce « Places » à la même taille que « Sac » et « Titre », moyenne des stats masquée par défaut (option « Afficher la moyenne » dans la configuration). API : `MANHWA.openCarnet(actor, tab)`, `MANHWA.sharedJournal()`.

# Manhwa Sheet 1.0

Standalone Foundry VTT v13 system for manhwa-style play (hunters, regressors, murim, system apocalypses).

**v0.1 scope (test build):** configurable stats, currencies, ranks & color behavior, awakening states, origins, lists (rarities, elements, costs, ranges, executions), item category tree with inherited field sets, identity sections, progression (paid stats off by default; cost by tiers / formula / one by one; caps; tiers), themes (GM-imposed world setting), character sheet (header, stats, identity, item tabs built from the tree, optional Equipped tab), item sheet.

Everything lives in **Configure Settings → Manhwa Sheet**: *Sheet configuration*, *Progression & costs*, *Theme*. Export/import the configuration as JSON.

Fonts bundled under OFL (Orbitron, Rajdhani, Share Tech Mono, Cinzel). Icons: Font Awesome Free (shipped with Foundry).

**v0.2** — rich text editors (ProseMirror, toggled) for identity long texts, item descriptions and lore; description column in item tables, folded past N characters with a block tooltip (hover to read, click to pin); search and sort per item table; item sheet fields follow the category.

**v0.3** — level-up and stat-tier notices (chat, plus the Manhwa Notices module when active; texts configurable under Progression → Notices); equipped bag grants extra body slots; paid stats, caps, tiers, seals, equipped title, folded descriptions all configurable.

**1.0** — default item taxonomy aligned with the Catalogue (8 types › families › 187 categories › sub-categories, 1 079 nodes, English, generic), category picker with cascading columns (sheet « New … » button and item sheet « Change »), no more per-item « equippable » flag (equip allowed per top-level category, Equipped tab and bag on by default; bags = categories with a Capacity field), portrait shape setting (rectangle / square), bigger Awakening / Rank / Sponsor controls, refined art direction (brackets, cut corners, finer type), level/tier notices off by default, public API `MANHWA.api` (resources, stats, categories, createItem) and hook `manhwaSheetReady`.


## 1.34.1
- Correctif : la fenêtre MJ « Réglages du Menu et saison du monde » (ouverte depuis le Centre du MJ) s'affiche sur toute la largeur au lieu d'être écrasée dans la colonne de gauche.

## 1.34.0
- Centre du MJ refait : catégories colorées à gauche (Temps et jours, Joueurs et groupes, Menu et saison, Fiche, Économie, Univers, Récit, Domaine, Tous les réglages), tuiles, recherche.
- Temps et jours : horloge Horlogia (Lecture / Pause, combat, avancer chaque groupe) et « Faire passer des jours pour les modules » (Signal Quotidien, offres limitées, réassort, limites de la Boutique stellaire) avec historique.
- Joueurs et groupes : groupes d'aventure (Menu) et groupes de la Boutique au même endroit (nom, couleur, membres).
- Réglages du Menu et Saison du monde : fenêtre du MJ, sans passer par la fiche d'un personnage.
- Saison de la suite : suit Horlogia (groupe de référence) quand il est actif ; outil Horlogia dans le groupe Univers.

## 1.33.0
- Carnet (Téléportation, Amis, Notes) : dossiers et entrées avec couleur et icône (fenêtre « Modifier »), tri manuel par glisser-déposer (avant, après, dans un dossier, à la racine), tri A → Z et par zone (tout ou un dossier).
- Boutons 3D néon (bandeau, actions de ligne).
- Téléportation : fond étoilé, dossiers en bandeaux à leur couleur avec icône en hexagone, pastille de zone spatiale, bouton Téléportation bleu néon.

## 1.32.1
- Fond des thèmes du Menu fixe (ne défile plus avec les onglets), thèmes plus marqués ; barre de raccourcis placée en haut par défaut ; statut « Acceptée » affiché aussi pour le MJ.

## 1.32.0
- Bouton MENU de la fiche : néon qui évolue avec le niveau (1-9, 10-29, 30-59, 60-99, 100+) ; le MJ peut imposer un palier (œil › Bouton MENU).
- Menu en plein écran réductible (réglage personnel « Menu en plein écran »).
- Colonne de gauche spatiale à thèmes (Nébuleuse, Aurore, Abysse, Solaire, Tactique, Néant), débloqués par des compétences Système › Interface (réglable par le MJ).
- Bloc du personnage : niveau en badge néon, rang en hexagone de sa couleur.
- Catégories (Orbis Astra, Communication, Aventure, Personnel) encadrées de couleurs distinctes ; on glisse un onglet d'une catégorie à l'autre, disposition enregistrée sur la fiche.
- MJ : « Appliquer ce Menu à toutes les fiches » (disposition + thème) et « Tout remettre par défaut ».
- Barre de raccourcis du Menu (désactivée par défaut) : le joueur l'active, ajoute ses onglets (clic droit ou glisser), la déplace.
- Téléportation : cartes de lieux néon, bouton dégradé, statut de la demande (en attente, acceptée, refusée).

## 1.30.0
- Nouveau nom : « Fiche - Manhwa ».
- Barre d'outils de gauche : les outils de la suite sont répartis en 4 groupes (MJ, Économie, Univers, Récit) avec des icônes 3D. Réglage client « Icônes de la barre d'outils » : fond dégradé, fond transparent ou icônes simples.

## 1.0 — play modes

* **Narrative RPG** (default): the sheet is a tracker — stats, identity, inventory, equipped gear, no dice.
* **General**: Sheet configuration › Play mode. Gauges (health, mana, stamina… with token bars), experience bar (automatic or manual level-up, customizable look), dice (stat rolls, item formulas), stat bonuses on equipped items, quick access per tab. Each feature can be turned off individually.
* **Permissions**: what players may change on their own sheet (level, rank, currencies…).
* **NPC sheet**: full or compact, with a GM-only notes tab.

## Your data across updates

Characters, NPCs and items live in your world and are never rewritten by an update. The configuration is layered over the defaults: lists you changed are kept as they are, new options only fill gaps. Before any configuration migration a backup is stored (Sheet configuration › Safety, last 8, restorable). Deleting a category never deletes items: they are flagged on their sheet until reassigned.


## Changements

- **1.29.1** : plein écran — boutons réduire / quitter à leur vraie taille, flèche visible seulement s'il y a un écran précédent, barre réduite au-dessus de la barre de macros.
- **1.29.0** : plein écran pour l'Appel des Étoiles, la Boutique stellaire et le Catalogue (`scripts/fullscreen.js`, classe `ms-fsable`) — grosse flèche néon animée pour revenir, bouton réduire (barre en bas, un clic pour revenir en plein écran), quitter (retour au Menu si on en venait, sinon fermeture).
- **1.28.2** : test de la fiche côté joueur — notes du carnet créées par le MJ quand le joueur n'a pas la permission « Créer des journaux » ; jauges en stades : le bouton − ne reste plus bloqué quand la jauge a moins de points que de stades ; Groupe : plus de « % % », bouton de fiche masqué pour les personnages que le joueur ne peut pas voir ; objets d'une catégorie renommée : bouton « Ranger dans … » en un clic ; confirmations en Oui / Non ; réglages d'objet : aide réservée au MJ masquée pour les joueurs ; crayon des descriptions visible ; Guilde : libellé « Guildes existantes ».
- **1.28.1** : fiche Créature — les cadrages « zoom » zooment dans le cadre du portrait (avant : l'image entière grandissait) ; taille de fenêtre mémorisée et mise en page qui s'adapte, comme la fiche de personnage.
- **1.28.0** : **9 thèmes des mondes** pour les fiches (Eos, Cordelia, Eryndor, Hyperion, Andromeda, Clockwork, Nova, Inertia, Triangulum) : palette, polices, fond, coins, onglets, cartes de stats et jauges propres à chaque monde ; à choisir pour tout le monde (réglage Thème) ou fiche par fiche (bouton œil du MJ).
- **1.27.1** : clic droit sur un acteur › **Convertir en créature** (MJ) : crée une créature à partir de l'acteur (nom, image, jeton, niveau, rang, jauges), l'original est conservé.
- **1.27.0** : **fiche Créature** (nouveau type d'acteur : niveau, rang, type, XP et Gold donnés, jauges, attaques et sorts écrits à la main, butin possible avec quantité et chance — glisser un objet l'ajoute) avec bouton **Récompenser** (nombre de créatures abattues) ; outil MJ **Butin de combat** (jetons sélectionnés + toute créature du monde, quantité de chacune, totaux XP/Gold, butin à cocher, tirage selon les chances, destinataire du butin). **Saisie relative** « +200 / −200 » dans l'XP, les monnaies et les jauges. **Munitions** « 6/6 » (armes à feu et énergétiques, ou objet réglé à munitions par le MJ) dans le titre de l'arme, l'inventaire et Équipé, avec − / + / recharger. **Affichage par fiche** (MJ, bouton œil) : éléments visibles, style de la fiche, icônes du Menu pour la fiche et pour chaque joueur. **Inter-node** dans le Store du téléphone : contrats d'anomalies (quêtes « Inter-node », visibles des joueurs choisis). Quêtes : diffusion à certains joueurs. Cadrage des vignettes d'objets (les zooms sont découpés dans leur cadre), cadrage réglable par le propriétaire, défaut de catégorie pour les nouveaux objets. Dégradé de rareté peint sur la ligne (plus de bandes par case). Émojis du téléphone réparés. **Arbre des objets v7** : catégories du Catalogue ajoutées (De fortune, Matériaux, Butin, Récupération), Tenues complètes et Munitions enrichies (balles, énergétiques…), Instruments à côté de Magie, niveaux inutiles retirés (Boucliers › Boucliers…) — migration qui garde les catégories et réglages du MJ.
- **1.26.1** : la messagerie (téléphone) ne s'affiche plus dans le chat — l'option « Afficher les messages privés dans le chat » est retirée, les anciens messages privés du chat sont masqués. Les échanges gardent leur option.
- **1.26.0** : **XP paramétrable comme le coût des stats** — Progression & coûts › Expérience : modèles Simple (base + par niveau), Par paliers (une plage de niveaux = un coût), Un par un (l'XP de chaque niveau, remplissable depuis les autres modèles) et Formule, avec aperçu cumulé. **Fin du mode narratif** : chaque fonction (jauges, XP, dés, bonus d'objets) reste optionnelle, et un réglage « Affichage des jauges : Nombres / Stades » montre la même valeur en chiffres ou en dix stades nommés (bascule sans perte ; l'ancien mode narratif est converti automatiquement, ses stades recopiés dans les valeurs). **Dossiers créés par les joueurs** : la création est relayée au MJ connecté (plus d'erreur « lacks permission to create Folder » avec les modules qui en créent). **Polices préchargées** au démarrage (plus de saut de police à l'ouverture des onglets).
- **1.25.0** : **solidité quand joueurs et MJ agissent en même temps**. Toute lecture-puis-écriture d'une donnée partagée (groupes, quêtes, guildes, courrier, annonces, réglages du Menu, or et XP d'un personnage, carnet) passe par un verrou : deux opérations sur la même donnée s'enchaînent au lieu de se croiser (avant, la seconde pouvait effacer la première). Les requêtes des joueurs sont traitées une par une par le MJ, avec rejet des doublons (double clic) et des requêtes forgées (expéditeur inconnu ou se disant MJ). Courrier : la lettre est enregistrée avant que les pièces jointes soient prises à l'expéditeur, et un double clic sur « Récupérer » ne donne plus deux fois les objets. Échange : marqué « transfert en cours » avant tout mouvement, objets retirés avant d'être donnés, restitution si une étape échoue. Guilde : dépôt/retrait vérifiés au moment exact de l'écriture. Quêtes : « Terminer » ne verse plus deux fois les récompenses. Téléphone : une seule conversation à deux même si les deux écrivent au même instant, ajouts/retraits de membres appliqués à la liste actuelle, file « sans réseau » vidée par le seul MJ actif, appel décroché sur un seul poste. API pour les modules : `MANHWA.withLock`, `MANHWA.actorLock`, `MANHWA.updateActorLocked`.
- **1.24.4** : les objets de la fiche se glissent : vers la barre des Objets (copie dans le monde), le Catalogue ou une autre fiche.
- **1.24.3** : la saisie n'est plus perdue quand le Menu ou le téléphone se redessine (message reçu, joueur qui agit…). Titres : catégorie « Obtention » renommée **« Succès »** et nouveau champ **Condition d'obtention**. Amis : les personnages des joueurs et les PNJ trouvables s'affichent avec leur image même sans droit de voir la fiche ; réglage « PNJ trouvables par les joueurs » (PNJ des groupes + visibles, visibles seulement, tous). API `MANHWA.parties()`.
- **1.24.2** : barre d'outils de gauche : tous les boutons de la suite (Appel des Étoiles, Catalogue, Worldbook, Garage, journaux, scénarios, nouvelles, PNJ, récompenses, Centre du MJ) regroupés dans le premier onglet (jetons), dans un ordre logique, avec les icônes du Menu (pack d'images de l'Appel des Étoiles, réglage « Icônes du pack dans le Menu Manhwa »).
- **1.24.1** : saison avec **Calendaria** corrigée : la saison est maintenant calculée d'après la date du calendrier (Calendaria se trompait sur certains calendriers, par exemple Printemps au 1er janvier au lieu d'Hiver).
- **1.24.0** : **Centre du MJ** (bouton couronne dans les outils de gauche, réglages de Foundry, touche configurable) : tous les réglages de la suite au même endroit, avec recherche (fiche, Menu, saison, téléphone, récompenses, gacha, Catalogue, véhicules, sidebar, PNJ, scénarios). API `MANHWA.pickers` : la barre de recherche de joueurs façon Roll20 utilisable par les modules de la suite.
- **1.23.0** : **Saison du monde** gérée par la fiche (Menu › Réglages) : automatique d'après le calendrier du monde (Calendaria ou calendrier de Foundry, sinon date réelle) ou choisie par le MJ, plus un **événement** (les 16 fêtes du Catalogue : Fêtes d'hiver, Nuit des Masques, Floraison…, ou la fête du calendrier). Affichée dans le Menu, transmise au Catalogue et à l'Appel des Étoiles (API `MANHWA.season()`, hook `manhwaSeason`). Téléphone : changer de fond ou de cadre ne fait plus remonter la page ni trembler l'écran.
- **1.22.0** : Téléphone : **Store** d'applis (Galerie, Horloge, Calculatrice et raccourcis vers les onglets du Menu) ; pour chaque appli le MJ choisit Libre, Sur demande (le joueur demande, le MJ autorise ou refuse) ou Masquée. **Écran d'accueil en pages** (glisser, molette, points), **mode modifier** (appui long ou bouton) : ranger les applis en les faisant glisser, dock de 4 applis, tri A → Z ou par couleur, désinstaller. Appli Notes retirée (les notes restent dans le Menu). Numéros remplacés par un **identifiant stellaire** (ex. SQ-A6C-HMC). Barre d'état sci-fi (lien astral, noyau d'éther). Les cadres ne changent plus la taille du téléphone (simple bordure) et le fond d'écran ne se mélange plus avec le cadre. Interrupteurs (Silencieux…) corrigés. Fenêtre du téléphone qui restait vide à l'ouverture : corrigé. Recherche de destinataires : la liste flotte au-dessus des fenêtres et n'est plus coupée (12 résultats).
- **1.21.0** : **Téléphone** (onglet Messagerie, ou fenêtre à part via raccourci clavier / `MANHWA.openPhone()`) : écran verrouillé avec notifications, accueil avec applis (Messages, Contacts, Appels, Galerie, Notes, Réglages, MJ), barre d'état (heure du monde, réseau, silencieux). Messages sci-fi groupés par date, « écrit… », « Vu à », réactions, réponse citée, images, partage de lieu (demande de téléportation) et d'objet, épingler / archiver / rechercher, bloquer, supprimer pour moi ou pour tous, **supprimer une conversation** (avec confirmation, efface aussi ses copies dans le chat). Contacts par **numéro**, **groupes** (nom, photo, membres), **appels** simulés avec sonnerie et journal d'appels, notifications (bannière, son, vibreur), silencieux global ou par conversation, messages en attente hors réseau, avertissement des non-lus à la connexion. Émojis par catégories + récents. Réglages par joueur : volume (bas par défaut), sonnerie, son de notification, thème, fond (téléphone et par conversation), couleur des messages, photo et statut. **Cadres et effets de message verrouillés** : visibles du MJ seulement, débloqués par joueur (outils MJ ou Boutique stellaire). Outils MJ : voir tous les téléphones, écrire en PNJ, numéros, appel scénarisé, scènes sans réseau. Notes liées au Carnet. Stockage dans un journal caché par conversation (50 messages par page), anciens messages privés migrés. **Choix des destinataires façon Roll20** partout (Courrier, Annonces, Amis, Groupe, Guilde, Échange, Téléphone) : une barre de recherche, résultats par pseudo du joueur ou nom de personnage (joueurs hors ligne compris), clic pour valider, plusieurs fois quand c'est possible.
- **1.20.0** : Téléportation : chaque lieu peut avoir son nom de zone ; bouton doré « Téléportation » sur chaque lieu : la demande arrive chez le MJ (Accepter / Refuser) et la réponse s'affiche en vert ou en rouge dans le chat (joueur + MJ) avec une notification.
- **1.19.0** : API `MANHWA.framing(document)` : cadrage choisi pour un portrait d'acteur ou l'image d'un objet (avec le défaut de la catégorie), utilisé par la barre latérale.
- **1.18.0** : le Menu ne s'ouvre plus jamais directement sur l'Appel des Étoiles ; les onglets « fenêtre » des modules (Appel des Étoiles, Boutique stellaire, Catalogue) s'ouvrent à la place du Menu, à la même position, avec un bouton « ‹ Menu » dans l'en-tête qui ramène sur l'onglet d'où l'on venait ; API `MANHWA.attachBack(fenêtre, retour, libellé)` et `registerMenuTab({ open })` pour les modules.
- **1.17.0** : les fenêtres de la suite Manhwa (fiche, Menu, Appel des Étoiles, Catalogue, Véhicules, PNJ, Sidebar, Scénarios, Encyclopédie) **gardent leur taille et leur place** pour chaque joueur, ont une taille minimale et reviennent dans l'écran s'il rétrécit ; **polices intégrées** (Exo 2, Inter, Orbitron, Rajdhani, Cinzel, Share Tech Mono, Josefin Sans) : plus aucune dépendance à Google Fonts ; **fiche étroite** : statistiques, ressources et jauges se réorganisent au lieu d'être coupées ; **Menu** : la colonne d'onglets garde sa position quand on clique un onglet en bas, mode étroit propre (icônes centrées, groupes en filets), icône d'image pour « Réglages », repli sur l'icône d'origine si une image manque ; flous d'arrière-plan retirés là où ils coûtaient sans se voir (cartes, onglets, bulles, cadre de groupe).
