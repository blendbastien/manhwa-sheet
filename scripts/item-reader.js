/* La fiche de lecture n'a aucun contrôle lié au formulaire Foundry. */
import { ammoOn, ammoTxt, bonusActive, esc, featureOn, fieldsOf, getConfig, goldResource, itemBonuses, pathOf } from "./config.js";
import { label as placeLabel } from "./places.js";
import { cleanHTML } from "./rich.js";

export const canReadItem = doc => game.user.isGM || doc.isOwner || doc.testUserPermission?.(game.user, "OBSERVER");

const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 });
const label = (list, key) => list?.find(x => x.key === key)?.name || key || "";
const fact = (name, value) => (value === undefined || value === null || value === "") ? "" :
  `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`;

// Même règle de lecture que dans la Boutique. Le contenu d'origine reste
// dans le document et son éditeur. Les notes privées ne passent pas dans le DOM.
function publicText(html) {
  if (!html) return "";
  const t = document.createElement("template");
  t.innerHTML = cleanHTML(html);
  t.content.querySelectorAll(".secret,.gm-only,[data-secret],[data-gm-only],[hidden],script,style,iframe,object,embed,template").forEach(el => el.remove());
  t.content.querySelectorAll("br,p,li,h1,h2,h3,h4,h5,h6,div").forEach(el => el.after("\n"));
  return esc(t.content.textContent.trim());
}

/* Profil autonome pour les mondes où la Boutique est absente ou ancienne. */
function localProfile(doc, cfg) {
  const s = doc.system;
  const fields = fieldsOf(cfg, s.category);
  const path = pathOf(cfg, s.category).map(node => node.name);
  const kind = path[0] || "Objet";
  const rank = cfg.ranks.find(x => x.key === s.rank), rarity = cfg.rarities.find(x => x.key === s.rarity);
  const grade = rank?.name || s.rank;
  const desc = publicText(s.description), lore = publicText(s.lore), condition = publicText(s.condition);
  const stats = [];
  if (fields.includes("level") || Number(s.level) > 1) stats.push(fact("Niveau", s.level));
  if (fields.includes("slots") || Number(s.slots)) stats.push(fact("Places", s.slots));
  if (Number(s.capacity)) stats.push(fact("Capacité", s.capacity));
  if (ammoOn(cfg, doc) && s.ammo?.max) stats.push(fact("Munitions", ammoTxt(doc)));
  for (const [key, list, title] of [["cost","costs","Coût"],["range","ranges","Portée"],["execution","executions","Exécution"]]) {
    if (s[key]) stats.push(fact(title, label(cfg[list], s[key])));
  }
  if (bonusActive(doc) && featureOn(cfg, "itemStats")) {
    for (const b of itemBonuses(doc)) {
      const n = Number(b.value);
      if (n) stats.push(fact(label(cfg.stats,b.stat) + (b.passive ? " · Passif" : ""), `${n > 0 ? "+" : ""}${number.format(n)}${b.pct ? " %" : ""}`));
    }
  }
  if (s.formula && featureOn(cfg, "dice")) stats.push(fact("Jet", s.formula));
  const price = `${number.format(Number(s.value) || 0)} ${goldResource(cfg)?.name || "G"}`;
  return `<article class="or-profile mi-local" style="--rare:${esc(rarity?.color || "#91cef8")};--rank:${esc(rank?.color || "#9eb8d4")}">
    <div class="or-hero"><div><img src="${esc(doc.img)}" alt="" draggable="false"></div>
      ${grade ? `<span class="or-rank" aria-label="Rang ${esc(grade)}">${esc(grade)}</span>` : ""}
    </div>
    <div class="or-naming"><small>${esc(rarity?.name || s.rarity || kind)}</small><h2>${esc(doc.name)}</h2><p>${esc(path.join(" / "))}</p></div>
    ${desc ? `<p class="or-description">${desc}</p>` : ""}
    ${stats.length ? `<dl class="or-stats">${stats.join("")}</dl>` : ""}
    ${s.extra?.evolution ? `<section class="or-attr"><strong>Évolution</strong><p>${publicText(s.extra.evolution)}</p></section>` : ""}
    ${condition ? `<section class="or-attr"><strong>Obtention</strong><p>${condition}</p></section>` : ""}
    ${lore ? `<p class="or-lore">${lore}</p>` : ""}
    <dl class="or-facts">${fact("Origine", placeLabel(s.origin))}${fact("Élément", label(cfg.elements, s.element))}
      ${fact("Fabricant", s.manufacturer)}${fact("Quantité", s.quantity ?? 1)}${fact("Valeur", price)}</dl>
  </article>`;
}

export function itemReader(doc, editable) {
  if (!canReadItem(doc)) return `<div class="ms-item-reader"><p>${esc(doc.name)}</p></div>`;
  const shop = game.modules.get("last-horizon-catalogue");
  let profile;
  if (shop?.active && typeof shop.api?.itemProfile === "function") {
    try { profile = shop.api.itemProfile(doc); }
    catch (error) { console.warn("manhwa-sheet | Affichage local de la fiche RPG", error); }
  }
  const cfg = getConfig();
  if (typeof profile !== "string" || !profile.trim()) profile = localProfile(doc, cfg);
  const roll = editable && featureOn(cfg, "dice") && doc.system.formula && fieldsOf(cfg, doc.system.category).includes("formula");
  return `<section class="ms-item-reader or-reader" aria-label="Fiche RPG">
    <div class="mi-reading">${profile}
    ${editable ? `<div class="mi-reader-actions">
      ${roll ? `<button type="button" data-action="roll" title="Lancer ${esc(doc.system.formula)}" aria-label="Lancer les dés"><i class="fa-solid fa-dice"></i></button>` : ""}
      <button type="button" data-action="editItemView"><i class="fa-solid fa-pen"></i> Modifier</button>
    </div>` : ""}
    </div>
  </section>`;
}
