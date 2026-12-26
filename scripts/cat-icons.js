/* Manhwa Sheet — 1.71 : icônes devinées d'après le nom d'une catégorie (quand le MJ n'en a pas choisi).
 * Affichage seulement : rien n'est écrit dans la configuration. */
const N = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const RULES = [
  [/epee|sabre|katana|claymore|espadon|cimeterre|blanche|tranchant/, "fa-khanda"], [/dague|couteau|dissimul/, "fa-utensils"], [/hache|machette/, "fa-khanda"],
  [/lance|pique|trident|hallebarde|hast|glaive|naginata|javeline|harpon/, "fa-arrow-up-long"], [/masse|marteau|gourdin|fleau|contondant/, "fa-hammer"],
  [/arc\b|fleche|carreau|trait|arbalete/, "fa-bullseye"], [/feu\b|a feu|balle|cartouche|fusil|pistolet|obus|poudre/, "fa-gun"], [/roquette|missile|lanceur|grenade|bombe|explosi/, "fa-bomb"],
  [/laser|plasma|energ|batterie|cellule|charge|railgun|pile/, "fa-bolt-lightning"], [/cryo|glace|givre|saison/, "fa-snowflake"], [/siege|catapulte/, "fa-chess-rook"],
  [/baton|focus|magi|sort|mana|rune|enchant/, "fa-wand-sparkles"], [/rituel|encens|bougie|autel|culte|religi/, "fa-place-of-worship"],
  [/luth|guitare|harpe|lyre|violon|musique|tambour|cor\b|flute|trompette|orgue|synth/, "fa-music"],
  [/casque|tete|heaume/, "fa-helmet-safety"], [/bouclier/, "fa-shield"], [/armure|robe|plastron|cuirasse/, "fa-shield-halved"], [/botte|pied|chaussure/, "fa-shoe-prints"], [/gant|main/, "fa-mitten"],
  [/bijou|bague|anneau|collier|joaill|amulette/, "fa-ring"], [/tenue|vetement|haute couture|uniforme|tissu|fibre|couture/, "fa-shirt"],
  [/potion|elixir|fiole|antidote/, "fa-flask"], [/poison|toxine|drogue/, "fa-skull-crossbones"], [/munition/, "fa-box-archive"], [/medic|soin|pharma|sante/, "fa-kit-medical"], [/prothese|implant/, "fa-robot"],
  [/sac|bourse|sacoche/, "fa-sack-dollar"], [/coffre|contenant|rangement/, "fa-box-open"], [/aliment|nourriture|ration|plat|viande|poisson|fromage|boulang|epicerie|fruit|legume|sucrer/, "fa-utensils"],
  [/eau|boisson|cafe|the\b|vin\b|spiritueux/, "fa-mug-hot"], [/hygiene|cosmet|parfum/, "fa-pump-soap"], [/outil|kit|fourniture|reparation|entretien|mecani/, "fa-screwdriver-wrench"],
  [/recuper|ferraille|recycl/, "fa-recycle"], [/tresor|butin|loot|devise|lingot|valeur/, "fa-coins"], [/gemme|cristal|minier|pierre|eclat/, "fa-gem"], [/relique|artefact|ancien/, "fa-monument"],
  [/specimen|echantillon|laboratoire|science|instrument/, "fa-microscope"], [/trophee|distinction|succes|honor/, "fa-trophy"], [/maudit|malediction|ombre|abyss/, "fa-skull"],
  [/livre|grimoire|savoir|lecteur|presse/, "fa-book"], [/carte|plan\b|plans|navigation|explor/, "fa-map"], [/donnee|programme|logiciel|ia\b|virus|terminal|electro|capteur|communication|numerique/, "fa-microchip"],
  [/document|permis|passage|identite|contrat|administr|lettre|papeterie|bureau|sceau|dette|pacte|assurance/, "fa-file-signature"],
  [/piege|securite/, "fa-triangle-exclamation"], [/ingredient|composant|essence|herbe|herbor|alchim/, "fa-mortar-pestle"], [/bois\b|resine|huile|os\b|corne|cuir|peau|minerai|verre|ceram|materiau/, "fa-cubes-stacked"],
  [/recette|craft|forge|artisanat|metier|construction|batiment|prefab/, "fa-hammer"], [/jeu\b|jouet|loisir|divertis|sport|roulette|loterie|billet|jeton/, "fa-dice"],
  [/graine|culture|plante|vegetal|agricole|fleur/, "fa-seedling"], [/elevage|animal|bete|chien/, "fa-paw"], [/cadeau|boite|souvenir/, "fa-gift"], [/meuble|studio|appartement|maison|manoir|palais|habitation/, "fa-couch"],
  [/service|formation|hebergement|information|abonnement|boutique/, "fa-store"], [/cle\b|cles\b|donjon/, "fa-key"], [/scenario|quete|mission|preuve|recompense|indice|prime|recherche/, "fa-scroll"],
  [/coffres|mystere|thematique/, "fa-box"], [/evolution|rang|niveau|progression/, "fa-arrow-up-right-dots"], [/apparence|aura|effet|interface|emote|silhouette|nom\b/, "fa-wand-magic-sparkles"],
  [/fragment|ame|memoire/, "fa-puzzle-piece"], [/oracle|vision|divination|intuition|perception/, "fa-eye"], [/monture|cheval/, "fa-horse"], [/navire|bateau|marin|sous-marin/, "fa-ship"],
  [/avion|aeronef|volant|ailes/, "fa-plane"], [/spatial|vaisseau|fusee|station/, "fa-rocket"], [/voiture|routier|terrestre|moto|vehicule/, "fa-car"],
  [/dragon|reptile|creature/, "fa-dragon"], [/esprit|fantome|ghost/, "fa-ghost"], [/automate|robot|machine/, "fa-robot"], [/mort-vivant|undead|squelette/, "fa-skull"], [/insecte|symbiote/, "fa-bug"],
  [/elementaire|feu\b/, "fa-fire"], [/oeuf/, "fa-egg"], [/mercenaire|ninja|furtiv/, "fa-user-ninja"], [/familier|chat/, "fa-cat"], [/avatar/, "fa-user-astronaut"],
  [/combat|duel|double|maitrise/, "fa-hand-fist"], [/passif|corps/, "fa-person-running"], [/commandement|social|societe|faction|guilde/, "fa-people-group"], [/soutien/, "fa-hand-holding-heart"],
  [/survie|camping/, "fa-campground"], [/pilotage/, "fa-gauge-high"], [/technolog|ingenier/, "fa-gears"], [/invocation/, "fa-circle-nodes"], [/domination|volonte|mental|brain|analyse|memoire/, "fa-brain"],
  [/espace|temps/, "fa-hourglass-half"], [/metamorph/, "fa-masks-theater"], [/langue/, "fa-language"], [/arts?\b|culturel|art\b/, "fa-palette"], [/raciale|monde/, "fa-earth-asia"], [/systeme/, "fa-terminal"],
  [/constellation|etoile/, "fa-star"], [/commerce/, "fa-store"], [/terrain|domaine/, "fa-mountain-sun"], [/industrie/, "fa-industry"], [/defensi/, "fa-chess-rook"], [/colonie/, "fa-city"], [/dimension/, "fa-infinity"],
  [/negatif/, "fa-skull"], [/cache/, "fa-eye-slash"], [/tueur/, "fa-dragon"], [/evenement/, "fa-calendar-day"], [/exceptionnel|legend|divin/, "fa-star"], [/improvis|fortune/, "fa-screwdriver-wrench"], [/exotique/, "fa-feather"]
];
export function guessIcon(name) { const s = N(name); if (!s) return ""; for (const [re, ic] of RULES) if (re.test(s)) return ic; return ""; }
