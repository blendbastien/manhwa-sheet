# Fiche - Manhwa (système) — `manhwa-sheet`

Système Foundry VTT v13 au centre de la suite : fiche de personnage, d'objet et de créature, Menu de jeu (groupe, quêtes, guilde, courrier, annonces, téléphone, carnet, wiki…) et **toutes les données partagées** de la suite (Groupes MJ, saisons, classes, catégories d'objets, cosmétiques, réglages communs). Point d'entrée : `scripts/manhwa.js`.

La documentation détaillée du module est dans `DOCUMENTATION.md`.

Code de la version **1.85.4** (dernière release), pour Foundry VTT v13.

[Installer la version 1.85.4 dans The Forge](https://github.com/blendbastien/manhwa-sheet/releases/download/v1.85.4/system.json) · [Notes de version](https://github.com/blendbastien/manhwa-sheet/releases/tag/v1.85.4)

**Objets.** Un clic sur le nom ou l’image ouvre la **fiche RPG**. Utilisez **Modifier** ou le crayon de l’inventaire pour éditer l’objet et le livre pour revenir à la lecture. Avec la Boutique 5.3.0, l’illustration de la Boutique apparaît si l’objet n’a pas d’image propre. La lecture fonctionne aussi sans la Boutique.

**Fiche RPG.** Sur la fiche et dans le sélecteur, les blasons de D à SSS portent une lueur propre à chaque rang. F et E restent sans effet. Si vous pouvez modifier l’objet, cliquez sur le blason puis sur **Aucun rang** pour le retirer. Le bouton **+ Rang** permet d’en choisir un à nouveau. Cliquez sur la rareté pour la changer indépendamment. Dans **Effets**, prévisualisez les changements avec **Aura de rareté et de rang** et **Éclats et particules** avant de les enregistrer. L’étoile ajoute l’objet aux accès rapides du personnage quand cette option est disponible. Le prix en doré et la quantité figurent à droite de l’illustration ou au-dessus sur une fiche étroite. Pour les catégories qui disposent d’une condition d’obtention, son texte reste modifiable dans **Modifier → Réglages de l’objet → Condition du titre**.

**Images d’objet.** Un nouveau fichier choisi sur la fiche s’affiche en entier à 100 %. Pour retrouver les bords d’une ancienne image, utilisez **Modifier → Recadrer → Image entière → Enregistrer**. Le bouton **Par catégorie** rétablit le réglage du MJ. Le recadrage modifie uniquement l’affichage.

**En édition.** Cliquez sur l’insigne de rang pour le modifier, sur la catégorie pour en changer et sur la roue dentée pour régler l’image et les options disponibles. Les points des onglets indiquent les textes renseignés. Le bouton **Boutique** de l’onglet **Objets** est fourni par [Boutique du Système](https://github.com/blendbastien/catalogue/releases/latest/download/module.json).

**Fiches existantes.** L’installation garde les identifiants, les réglages du monde et les fiches. Le mode de choix initial est libre, dans la limite des autorisations déjà accordées. Pour appliquer un choix restreint, voir **Configuration de la fiche → Éveil & origines → Choix des joueurs**. Pour enrichir un catalogue MJ déjà personnalisé, voir **Centre du MJ → Classes et sous-classes**.

## Liens avec la suite Manhwa

La suite compte un système (Fiche - Manhwa) et 11 modules. La Fiche est le centre : les données partagées y vivent et les modules les lisent via `globalThis.MANHWA`.

- **Fournit à tous** l'API `globalThis.MANHWA` et les hooks `manhwaGmGroups`, `manhwaSeason`, `manhwaSeasonEvents`, `manhwaClasses`, `manhwaMenuCfg`, `manhwaSheetReady`.
- Groupes MJ → Carte Stellaire, Horlogia, Portrait, Scénarios, Boutique. Saisons → Horlogia, Boutique, Gacha. Catégories / config → Boutique, Transfert, Scénarios. Sélecteurs de destinataires → Gacha, Domaine.
- Pose le thème commun `body[data-ms-theme]` utilisé par l'Interface et toute la direction artistique.
- Utilise, s'ils sont actifs : Horlogia (saison, fêtes du jour ; écoute `horlogiaChange`), la Boutique, les Notifications (montées de niveau).
- Règle commune : un module ne plante jamais si un autre est absent (vérifier `game.modules.get(id)?.active` avant d'appeler son API).

## Vérifications locales

Les tests s’exécutent à la racine du dépôt sous Node.js 24 avec Playwright et Chromium. Ils simulent les services de Foundry sur des personnages fictifs et bloquent les requêtes externes. La variable facultative `CHROMIUM_PATH` désigne un navigateur déjà installé.

```bash
node tests/sheet.cjs
node tests/items.cjs
node tests/crop.cjs
node tests/book.cjs
node tests/choices.cjs
node tests/classes.mjs
node tests/levels.cjs
node tests/slots.cjs
```

## Livraison

1. Mettre à jour `version` et le numéro de version de `download` dans `system.json` (jamais deux livraisons au même numéro).
2. Construire le zip, qui doit contenir le dossier `manhwa-sheet/` :
   ```bash
   mkdir -p build/manhwa-sheet && git archive HEAD | tar -x -C build/manhwa-sheet
   cd build && zip -qr manhwa-sheet.zip manhwa-sheet
   ```
3. Créer la release GitHub `vX.Y.Z` avec **exactement 2 fichiers** : `system.json` et `manhwa-sheet.zip`. Le lien `manifest` reste sur `releases/latest/download/system.json`. Le lien `download` désigne le ZIP de la version publiée.
4. The Forge : Bazaar → *Install From Manifest* avec l'URL versionnée `https://github.com/blendbastien/manhwa-sheet/releases/download/vX.Y.Z/system.json`. Ne jamais utiliser *Update All Packages*.
5. Redémarrer le monde de test, vérifier la version installée et tester.
