# Fiche Manhwa — univers Multivers (1.79)

Quatorze univers complets, avec décor, emblème, couleurs et formes. Ils s'ajoutent aux thèmes existants, qui ne changent pas.

- Choix : Paramètres de la fiche, page Personnaliser, « Multivers ». Pour une fiche ou pour toutes. « Automatique » suit le choix commun.
- Clés : `mv-<univers>` (`mv-gold`, `mv-w-eos`…), dans `flags.manhwa-sheet.sheetTheme` ou le réglage `theme`. Les anciennes clés (`gold`, `mono`, `w-eos`…) gardent leur ancien rendu.
- Attribut : `data-ms-mv="<univers>"`. Sur une fiche de personnage, `data-ms-theme` vaut alors `mv`. Ailleurs (page, fenêtres), il garde le thème de base de l'univers.
- Fichiers : `styles/multivers.css`, `assets/multivers/` (14 décors et 14 emblèmes), `MULTIVERS` dans `scripts/config.js`.
- Le livre Background, les objets et les créatures gardent leur présentation.
