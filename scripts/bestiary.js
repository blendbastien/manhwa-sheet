/* Manhwa Sheet — 1.75 : types de créatures, en familles et sous-familles, choisis comme une catégorie d'objet.
 * Liste de départ ; chaque monde garde la sienne dans Configuration de la fiche › Types de créatures. */
const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const L = [
  ["Bêtes", "fa-paw", "#d9a05b", { "Canidés": "Loup, Chien, Renard, Hyène, Chacal", "Félins": "Lion, Tigre, Panthère, Lynx, Chat", "Ours": "Ours brun, Ours polaire", "Rongeurs": "Rat, Écureuil, Lapin", "Sangliers et bovins": "Sanglier, Taureau, Buffle", "Cervidés": "Cerf, Élan", "Équidés": "Cheval, Mule", "Primates": "Singe, Gorille", "Oiseaux": "Aigle, Corbeau, Chouette, Vautour", "Chauves-souris": "", "Pachydermes": "Éléphant, Rhinocéros, Hippopotame" }],
  ["Reptiles et amphibiens", "fa-frog", "#7bc65a", { "Serpents": "Vipère, Constricteur, Serpent géant, Basilic", "Lézards": "Varan, Salamandre", "Crocodiliens": "", "Tortues": "", "Grenouilles et crapauds": "", "Dinosaures": "Carnivore, Herbivore, Volant" }],
  ["Insectes et arachnides", "fa-spider", "#a7b84a", { "Araignées": "Tisseuse, Chasseuse, Reine", "Scorpions": "", "Fourmis": "Ouvrière, Soldat, Reine", "Abeilles et guêpes": "", "Mantes": "", "Scarabées": "", "Mille-pattes": "", "Vers": "Ver des sables, Sangsue", "Essaims": "" }],
  ["Créatures aquatiques", "fa-fish-fins", "#3fb2cf", { "Poissons": "Requin, Piranha, Anguille", "Crustacés": "Crabe, Homard", "Céphalopodes": "Pieuvre, Calmar géant, Kraken", "Peuple des mers": "Sirène, Triton", "Serpents de mer": "", "Léviathans": "" }],
  ["Bêtes magiques", "fa-horse", "#e8b04a", { "Griffon": "", "Hippogriffe": "", "Pégase": "", "Licorne": "", "Phénix": "", "Chimère": "", "Manticore": "", "Cerbère": "", "Hydre": "", "Sphinx": "", "Cocatrice": "" }],
  ["Dragons", "fa-dragon", "#ff6a5a", { "Dragon": "Feu, Glace, Foudre, Poison, Terre, Eau, Lumière, Ténèbres", "Wyverne": "", "Drake": "", "Dragon-serpent": "", "Dracosaure": "", "Dragonnet": "", "Dragon ancien": "" }],
  ["Morts-vivants", "fa-skull", "#a9b6c9", { "Squelettes": "Guerrier, Archer, Mage, Cavalier", "Zombies": "", "Goules": "", "Momies": "", "Vampires": "Rejeton, Vampire, Ancien", "Chevaliers de la mort": "", "Liches": "", "Assemblages de chair": "" }],
  ["Esprits et spectres", "fa-ghost", "#9bb4ff", { "Fantômes": "", "Spectres": "", "Banshees": "", "Poltergeists": "", "Ombres": "", "Esprits de la nature": "", "Esprits gardiens": "", "Esprits vengeurs": "" }],
  ["Démons", "fa-fire-flame-curved", "#e0574f", { "Diablotins": "", "Démons mineurs": "", "Démons majeurs": "", "Succubes et incubes": "", "Molosses infernaux": "", "Seigneurs démons": "" }],
  ["Célestes", "fa-dove", "#ffe08a", { "Anges": "Messager, Guerrier, Archange", "Gardiens célestes": "", "Anges déchus": "", "Bêtes sacrées": "" }],
  ["Humanoïdes", "fa-person", "#c9a27a", { "Humains": "Bandit, Soldat, Mage, Assassin, Cultiste", "Gobelins": "Gobelin, Hobgobelin, Chaman, Chef", "Kobolds": "", "Orques": "Guerrier, Berserker, Chaman, Chef", "Hommes-lézards": "", "Hommes-bêtes": "Homme-loup, Homme-rat, Minotaure, Centaure, Harpie", "Elfes": "", "Elfes noirs": "", "Nains": "", "Lycanthropes": "Loup-garou, Tigre-garou, Ours-garou" }],
  ["Géants", "fa-mountain", "#b08d6a", { "Trolls": "Forêt, Montagne, Glace", "Ogres": "", "Cyclopes": "", "Ettins": "", "Géants": "Pierre, Feu, Givre, Tempête", "Titans": "" }],
  ["Élémentaires", "fa-bolt", "#5bd0ff", { "Feu": "", "Eau": "", "Terre": "", "Air": "", "Foudre": "", "Glace": "", "Métal": "", "Lumière": "", "Ténèbres": "" }],
  ["Plantes et champignons", "fa-seedling", "#4fbf73", { "Plantes carnivores": "", "Arbres vivants": "", "Lianes": "", "Champignons": "", "Mandragores": "", "Dryades": "" }],
  ["Gelées et vases", "fa-droplet", "#58d6b0", { "Slimes": "Commun, Acide, Poison, Métal, Roi", "Gelées": "", "Mimiques": "" }],
  ["Golems et artificiels", "fa-gears", "#9aa7b8", { "Golems": "Argile, Pierre, Fer, Cristal, Chair", "Gargouilles": "", "Armures animées": "", "Objets animés": "", "Automates": "", "Marionnettes": "" }],
  ["Machines", "fa-robot", "#7ad7ff", { "Drones": "", "Robots de combat": "", "Androïdes": "", "Cyborgs": "", "Mechas": "", "Intelligences artificielles": "" }],
  ["Aberrations", "fa-eye", "#b86fd6", { "Tentaculaires": "", "Mutants": "", "Parasites": "", "Métamorphes": "Doppelgänger", "Horreurs du vide": "", "Aliens": "" }],
  ["Créatures de cauchemar", "fa-moon", "#7d7bea", { "Croque-mitaines": "", "Dévoreurs de rêves": "", "Épouvantails": "", "Poupées maudites": "" }],
  ["Fées", "fa-hand-sparkles", "#f08ac0", { "Pixies": "", "Feux follets": "", "Lutins": "", "Changelins": "", "Nymphes": "" }]
];
export const DEFAULT_CREATURES = L.map(([name, icon, color, kids]) => { const id = `cr_${slug(name)}`;
  return { id, name, icon, color, children: Object.entries(kids).map(([n, sub]) => { const i2 = `${id}_${slug(n)}`; return { id: i2, name: n, children: sub ? sub.split(", ").map(x => ({ id: `${i2}_${slug(x)}`, name: x, children: [] })) : [] }; }) }; });

/* type d'une créature → chemin [famille, …] ; un ancien type écrit à la main est retrouvé par son nom, sinon gardé tel quel */
const N = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/s$/, "");
export function kindPath(cfg, kind, flatten) { if (!kind) return []; const all = flatten(cfg.creatures); let n = all.find(x => x.id === kind) || all.find(x => N(x.name) === N(kind)); const out = []; while (n) { out.unshift(n); n = n.parent; } return out; }
