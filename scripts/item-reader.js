/* Lecture seule par défaut. Les sélecteurs sont créés au clic et ne soumettent
 * jamais le formulaire de l'objet. Le rang et la rareté restent ceux du monde. */
import { SYS, ammoOn, ammoTxt, bonusActive, esc, featureOn, fieldsOf, getConfig, goldResource, iconOf, imgDefaults, itemBonuses, pathOf, rarityPower } from "./config.js";
import { label as placeLabel } from "./places.js";
import { cleanHTML } from "./rich.js";
import { portraitStyle } from "./crop.js";

export const canReadItem = doc => game.user.isGM || doc.isOwner || doc.testUserPermission?.(game.user, "OBSERVER");

const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 });
const label = (list, key) => list?.find(x => x.key === key)?.name || key || "";
const icon = name => `<i class="fa-solid ${esc(name)}" aria-hidden="true"></i>`;
const tone = (color, fallback = "#98bbf5") => /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(color) ? color : fallback;
const effects = [
  ["aura", "Aura de rareté et de rang"], ["runes", "Cercle runique"], ["stars", "Éclats et particules"],
  ["shine", "Reflets du nom"], ["reveal", "Révélation animée"]
];
const disabled = (doc, key) => doc.flags?.[SYS]?.readerFx?.[key] === false;
const fact = (name, value, glyph, color) => (value === undefined || value === null || value === "") ? "" :
  `<div class="mr-stat" style="--ink:${tone(color)}"><dt>${icon(glyph)}${esc(name)}</dt><dd>${esc(value)}</dd></div>`;

// Les notes du MJ sont retirées avant l'insertion. Un template inerte ne
// déclenche aucun téléchargement d'image incluse dans un texte de l'éditeur.
// Une correction de texte invalide seulement le champ concerné. Ni clé globale
// par ID ni copie persistante des données privées dans le navigateur.
const textCache = new WeakMap();
function publicText(doc, field, html) {
  if (typeof html !== "string" || !html) {
    const previous = textCache.get(doc);
    if (previous) delete previous[field];
    return "";
  }
  let cache = textCache.get(doc);
  if (!cache) { cache = {}; textCache.set(doc, cache); }
  if (cache[field]?.html !== html) cache[field] = { html, value: visibleText(html) };
  return cache[field].value;
}

function visibleText(html) {
  const value = cleanHTML(html);
  if (!/[<&]/.test(value)) return esc(value.trim());
  const t = document.createElement("template");
  t.innerHTML = value;
  t.content.querySelectorAll(".secret,.gm-only,[data-secret],[data-gm-only],[hidden],script,style,iframe,object,embed,template").forEach(el => el.remove());
  t.content.querySelectorAll("br,p,li,h1,h2,h3,h4,h5,h6,div").forEach(el => el.after("\n"));
  return esc(t.content.textContent.trim());
}

function crest(name) {
  const key = String(name).trim().toLowerCase();
  if (!/^(?:[fedcba]|s{1,3})$/.test(key)) return `<span class="mr-custom">${esc(name)}</span>`;
  const path = `systems/${SYS}/assets/ui/ranks/${key}.webp`;
  // Révision du jeu d'images, commune aux fiches et au sélecteur pour partager le cache.
  const image = `<img class="mr-crest" alt="${esc(name)}" src="${esc(foundry.utils.getRoute?.(path) || path)}?v=2" decoding="async" draggable="false">`;
  return key === "f" || key === "e" ? image : `<span class="mr-halo" data-mr-grade="${key}">${image}</span>`;
}

// Seule la Boutique connaît la correspondance entre un modèle et sa planche.
// Si l'objet a sa propre image, ne jamais générer un deuxième profil.
function illustration(doc, pos) {
  let src = doc.img;
  if (!src || src === "icons/svg/item-bag.svg" || src === globalThis.Item?.implementation?.DEFAULT_ICON || src.includes("last-horizon-catalogue/icons/")) {
    const shop = game.modules.get("last-horizon-catalogue");
    if (shop?.active && typeof shop.api?.itemProfile === "function") {
      try {
        const t = document.createElement("template");
        t.innerHTML = shop.api.itemProfile(doc) || "";
        const art = t.content.querySelector(".or-hero > div > :is(img,.or-sprite)");
        if (art?.matches(".or-sprite")) return art.outerHTML;
        src = art?.getAttribute("src") || src;
      } catch (error) { console.warn("manhwa-sheet | Illustration locale de la fiche RPG", error); }
    }
  }
  return `<span class="mi-art-frame"><img src="${esc(src || "icons/svg/item-bag.svg")}" alt="" style="${portraitStyle(pos)}" decoding="async" draggable="false"></span>`;
}

function attributes(doc, cfg, fields) {
  const s = doc.system;
  const stats = [], powers = [];
  const power = (name, text, glyph) => text && powers.push(`<section class="mr-power">${icon(glyph)}<div><h3>${esc(name)}</h3><p>${text}</p></div></section>`);
  if (fields.includes("level") || Number(s.level) > 1) stats.push(fact("Niveau", s.level, "fa-angles-up", "#ffcd76"));
  if (fields.includes("slots") || Number(s.slots)) stats.push(fact("Places", s.slots, "fa-boxes-stacked", "#ffb778"));
  if (Number(s.capacity)) stats.push(fact("Capacité", s.capacity, "fa-box"));
  if (ammoOn(cfg, doc) && s.ammo?.max) stats.push(fact("Munitions", ammoTxt(doc), "fa-crosshairs", "#f89c79"));
  for (const [key, list, title, glyph] of [["cost","costs","Coût","fa-bolt"],["range","ranges","Portée","fa-crosshairs"],["execution","executions","Exécution","fa-stopwatch"]]) {
    if (s[key]) stats.push(fact(title, label(cfg[list], s[key]), glyph));
  }
  if (featureOn(cfg, "itemStats") && bonusActive(doc)) {
    for (const b of itemBonuses(doc)) {
      const n = Number(b.value);
      if (!Number.isFinite(n) || !n || !b.stat) continue;
      const st = cfg.stats.find(x => x.key === b.stat);
      const value = `${n > 0 ? "+" : ""}${number.format(n)}${b.pct ? " %" : ""}`;
      if (b.passive) power(`Passif · ${st?.name || b.stat}`, `${value} même sans équipement`, "fa-infinity");
      else stats.push(fact(st?.name || b.stat, value, st?.icon || "fa-chart-simple", st?.color));
    }
  }
  const element = cfg.elements?.find(e => e.key === s.element);
  if (s.element) stats.push(fact("Élément", element?.name || s.element, "fa-fire", element?.color));
  if (s.origin) stats.push(fact("Origine", placeLabel(s.origin), "fa-location-dot"));
  if (s.manufacturer) stats.push(fact("Fabricant", s.manufacturer, "fa-hammer"));
  if (s.formula && featureOn(cfg, "dice")) power("Jet", esc(s.formula), "fa-dice");
  power("Description", publicText(doc, "description", s.description), "fa-scroll");
  power("Évolution", publicText(doc, "evolution", s.extra?.evolution), "fa-arrow-trend-up");
  return (stats.length ? `<dl class="mr-stats">${stats.join("")}</dl>` : "") + powers.join("");
}

function choice(kind, html, name, editable, cls) {
  const tag = editable ? "button" : "span";
  const arrow = editable ? icon("fa-angle-down") : "";
  const caption = kind === "rank" ? `<small>Rang${arrow}</small>` : arrow;
  return `<${tag} class="${cls}" aria-label="${esc(name)}"${editable ? ` type="button" data-mr-open="${kind}" aria-expanded="false" aria-haspopup="dialog"` : ""}>${html}${caption}</${tag}>`;
}

export function itemReader(doc, editable, page) {
  if (!canReadItem(doc)) return `<div class="ms-item-reader"><p>${esc(doc.name)}</p></div>`;
  const cfg = getConfig(), s = doc.system, fields = fieldsOf(cfg, s.category);
  const path = pathOf(cfg, s.category);
  const rank = cfg.ranks.find(x => x.key === s.rank), rarity = cfg.rarities.find(x => x.key === s.rarity);
  const grade = rank?.name || s.rank, rare = rarity?.name || s.rarity;
  const rs = cfg.itemRankStyle || {}, pos = s.imgPos || imgDefaults(cfg, s.category).pos;
  const canRank = editable && fields.includes("rank") && rs.badge !== false;
  const rankButton = grade && rs.badge !== false
    ? choice("rank", crest(grade), "Rang "+grade, canRank, "mr-rank")
    : canRank ? `<button type="button" class="mr-assign" data-mr-open="rank" aria-haspopup="dialog" aria-expanded="false" aria-label="Aucun rang · Choisir un rang">${icon("fa-plus")} Rang</button>` : "";
  const roll = editable && featureOn(cfg, "dice") && s.formula && fields.includes("formula");
  const fav = editable && doc.actor?.isOwner && Array.isArray(doc.actor.system?.favorites) && featureOn(cfg, "favorites");
  const lore = publicText(doc, "lore", s.lore), body = attributes(doc, cfg, fields);
  const history = !!lore && (!body || page === "lore");
  const buttons = !!(lore && body);
  const fx = effects.filter(([id]) => disabled(doc, id)).map(([id]) => `mr-no-${id}`);
  if (rs.name === false) fx.push("mr-no-shine");
  if (rs.bg === "none") fx.push("mr-no-aura");
  if (!body && !lore) fx.push("mr-simple");
  const tier = rarityPower(cfg, s.rarity);
  const diamonds = `<span aria-hidden="true" class="mr-gems${tier ? " mr-rich" : ""}"></span>`;
  const titleFx = /^[a-z]+$/.test(s.fx || "") ? "fx-" + s.fx : "";
  const price = number.format(Number(s.value) || 0);
  const currency = goldResource(cfg)?.name || "G";
  const name = esc(doc.name);
  return `<section class="ms-item-reader ${fx.join(" ")}" aria-label="Fiche RPG" style="--rare:${tone(rarity?.color)};--rank:${tone(rank?.color)};--power:${tier};--strength:${Math.max(0, Math.min(2, Number(rs.strength ?? 1)))}">
    <div class="mi-reading">
      <div class="mr-head">
        <div class="mr-trail" title="${esc(path.map(n => n.name).join(" / "))}">${icon(iconOf(path[0]) || "fa-cube")}<span>${esc([...new Set([path[0]?.name,path.at(-1)?.name].filter(Boolean))].join("  ›  ") || "Objet")}</span></div>
        <div class="mi-reader-actions">
          <button type="button" data-mr-open="fx" aria-label="Effets visuels" aria-expanded="false" aria-haspopup="dialog" title="Effets visuels">${icon("fa-wand-magic-sparkles")}<span>Effets</span></button>
          ${fav ? `<button type="button" data-mr-fav aria-label="Accès rapide" title="Accès rapide" aria-pressed="${doc.actor.system.favorites.includes(doc.id)}">${icon("fa-star")}</button>` : ""}
          ${roll ? `<button type="button" data-action="roll" title="Lancer ${esc(s.formula)}" aria-label="Lancer les dés">${icon("fa-dice")}</button>` : ""}
          ${editable ? `<button type="button" data-action="editItemView" aria-label="Modifier" title="Modifier">${icon("fa-pen")}<span>Modifier</span></button>` : ""}
        </div>
      </div>
      <section class="mr-banner">
        <span aria-hidden="true" class="mr-mist"></span><span aria-hidden="true" class="mr-runes"></span><span aria-hidden="true" class="mr-stars"></span>
        ${rankButton ? `<div class="mr-grade">${rankButton}</div>` : ""}
        <div class="or-hero">
          <div class="mr-display">${illustration(doc, pos)}
            <button type="button" class="mr-replay" aria-label="Rejouer la révélation" title="Rejouer la révélation"></button>
          </div>
        </div>
        <div class="mr-name">
          ${rare ? `<div class="mr-order">${diamonds}${choice("rarity", esc(rare), "Rareté "+rare, editable && fields.includes("rarity"), "mr-rare")}${diamonds}</div>` : ""}
          <h2 class="${titleFx}">${name}</h2>
        </div>
        <div class="mr-footer">
          <div class="mr-price">
            <span>${icon("fa-coins")} Prix</span>
            <strong>${price} <small>${esc(currency)}</small></strong>
          </div>
          <span class="mr-qty" title="Quantité">${icon("fa-layer-group")} Quantité <b>${number.format(s.quantity ?? 1)}</b></span>
          ${s.equipped ? `<span class="mr-worn">${icon("fa-shield-halved")} Équipé</span>` : ""}
        </div>
      </section>
      ${buttons ? `<nav class="mr-nav" aria-label="Sections de l’objet">
        <button type="button" data-mr-tab="stats" aria-pressed="${!history}">${icon("fa-gem")} Attributs</button>
        <button type="button" data-mr-tab="lore" aria-pressed="${history}">${icon("fa-book-open")} Histoire</button>
      </nav>` : ""}
      ${body ? `<div class="mr-page" data-mr-page="stats"${history ? " hidden" : ""}>${body}</div>` : ""}
      ${lore ? `<div class="mr-page mr-story" data-mr-page="lore"${!history ? " hidden" : ""}>${lore}</div>` : ""}
    </div>
  </section>`;
}
// Tout est attaché à la fenêtre courante. Pas de hook global ni de boucle de rendu.
export function bindReader(app, root) {
  const item = app.item;
  if (!root.querySelector(".mi-reading")) return;
  const canEdit = () => app.isEditable && canReadItem(item) && !app._editItem;
  const canAnimate = () => !document.documentElement.matches(".ms-anim-off,.ms-anim-low") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  function play() {
    if (!canAnimate()) return;
    const node = root.querySelector(".or-hero");
    node.getAnimations().forEach(a => a.cancel());
    node.animate([{transform:"scale(.96)"},{transform:"scale(1.015)",offset:.55},{transform:"none"}], {duration:410,easing:"ease-out"});
    const circle = root.querySelector(".mr-runes");
    circle.getAnimations().forEach(a => a.cancel());
    circle.animate([{rotate:"-13deg",scale:".75"},{rotate:"0deg",scale:"1"}],{duration:540,easing:"ease-out"});
  }
  let opener, overlay, original, current, choices;
  function close(cancel = true) {
    if (!overlay) return;
    if (cancel && original) root.className = original;
    overlay.remove();
    overlay = original = null;
    root.querySelector(".mi-reading").inert = false;
    opener.setAttribute("aria-expanded", "false");
    opener.focus({preventScroll:true});
  }
  function open(button) {
    const kind = button.dataset.mrOpen;
    if (kind !== "fx" && !canEdit()) return;
    opener = button;
    const cfg = getConfig();
    const list = kind === "rank" ? cfg.ranks : cfg.rarities;
    const title = {rank:"Rang",rarity:"Rareté",fx:"Effets visuels"}[kind];
    current = item.system[kind];
    choices = list;
    const controls = kind === "fx" ? effects.map(([id,text]) => {
      const locked = (id === "aura" && cfg.itemRankStyle?.bg === "none") || (id === "shine" && cfg.itemRankStyle?.name === false) || (id === "reveal" && !canAnimate());
      return `<button type="button" data-mr-fx="${id}" aria-pressed="${!locked && !root.classList.contains("mr-no-"+id)}"${locked ? ' disabled title="Désactivé dans les réglages de la fiche ou du navigateur"' : ""}>${text}<i></i></button>`;
    }).join("") + (canAnimate() ? `<button type="button" data-mr-play>${icon("fa-play")} Rejouer</button>` : "") :
      list.map((e, i) => `<button type="button" data-mr-set="${i}" style="--ink:${tone(e.color)}" aria-label="${esc(e.name)}" aria-pressed="${e.key === current}">${kind === "rank" ? crest(e.name) : icon("fa-gem") + esc(e.name)}</button>`).join("");
    if (kind === "fx") original = root.className;
    button.setAttribute("aria-expanded","true");
    root.querySelector(".mi-reading").inert = true;
    root.insertAdjacentHTML("beforeend", `<div class="mr-overlay" data-popup="${kind}"><section class="mr-dialog" role="dialog" aria-modal="true" aria-label="${title}">
      <div class="mr-dialog-head">${title}
      ${kind === "rank" ? `<button type="button" data-mr-clear aria-pressed="${!current}">${icon(!current ? "fa-check" : "fa-circle-minus")} Aucun rang</button>` : ""}
      ${kind === "fx" ? `<button type="button" data-mr-apply>${icon("fa-check")} ${canEdit() ? "Enregistrer" : "Appliquer"}</button>` : ""}
      <button type="button" data-mr-close title="Annuler" aria-label="Annuler">${icon("fa-xmark")}</button></div>
      <div class="mr-options">${controls}</div></section></div>`);
    overlay = root.lastElementChild;
    const focus = overlay.querySelector('[aria-pressed="true"]') || overlay.querySelector("button");
    focus.focus({preventScroll:true});
    const options = overlay.querySelector(".mr-options");
    if (focus.parentElement === options && options.scrollHeight > options.clientHeight)
      options.scrollTop = focus.offsetTop - (options.clientHeight - focus.offsetHeight) / 2;
  }
  root.addEventListener("keydown", event => {
    if (!overlay) return;
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
    else if (event.key === "Tab") {
      const buttons = overlay.querySelectorAll("button:not(:disabled)");
      const first = buttons[0], last = buttons[buttons.length-1];
      if (event.shiftKey ? event.target === first : event.target === last) {
        event.preventDefault(); (event.shiftKey ? last : first).focus();
      }
    }
  });
  root.addEventListener("click", async event => {
    if (event.target === overlay) return close();
    const b = event.target.closest("button");
    if (!b || b.disabled || b.dataset.action || !canReadItem(item)) return;
    const d = b.dataset;
    if (d.mrTab) {
      app.readPage = d.mrTab;
      for (const el of root.querySelectorAll("[data-mr-tab]")) el.setAttribute("aria-pressed", String(el === b));
      for (const el of root.querySelectorAll("[data-mr-page]")) el.hidden = el.dataset.mrPage !== d.mrTab;
      return;
    }
    if (d.mrOpen) return open(b);
    if ("mrClose" in d) return close();
    if (d.mrFx) {
      b.setAttribute("aria-pressed", String(!root.classList.toggle("mr-no-"+d.mrFx)));
      return;
    }
    if ("mrPlay" in d || b.classList.contains("mr-replay")) return play();
    try {
      if ("mrApply" in d) {
        const changes = {};
        for (const el of overlay.querySelectorAll("[data-mr-fx]:not(:disabled)")) {
          const key = el.dataset.mrFx, enabled = el.getAttribute("aria-pressed")==="true";
          if (disabled(item,key) === enabled) changes[`flags.${SYS}.readerFx.${key}`] = enabled;
        }
        close(false);
        if (canEdit() && Object.keys(changes).length) await item.update(changes);
      } else if ((d.mrSet !== undefined || "mrClear" in d) && canEdit()) {
        const kind = overlay.dataset.popup;
        const field = kind === "rank" ? "ranks" : "rarities";
        const clear = kind === "rank" && "mrClear" in d;
        const key = clear ? "" : choices[Number(d.mrSet)]?.key;
        close();
        if (key === undefined || key === (current ?? "")) return;
        if (current !== item.system[kind] || (!clear && !getConfig()[field].some(e => e.key === key)))
          return ui.notifications.warn("Les choix ont changé. Rouvre la fiche pour vérifier la sélection.");
        await item.update({[`system.${kind}`]:key});
      } else if ("mrFav" in d && canEdit() && item.actor?.isOwner && featureOn(getConfig(),"favorites")) {
        const ids = item.actor.system.favorites || [];
        const on = !ids.includes(item.id);
        b.disabled = true;
        await item.actor.update({"system.favorites":on ? [...ids,item.id] : ids.filter(id => id !== item.id)});
        b.setAttribute("aria-pressed",String(on));
      }
    } catch (error) {
      console.error("manhwa-sheet | Fiche RPG",error);
      ui.notifications.error("Impossible d’enregistrer la modification de la fiche RPG.");
      app.render({force:true});
    } finally { if ("mrFav" in d) b.disabled = false; }
  });
}
