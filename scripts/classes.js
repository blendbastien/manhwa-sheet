/* Manhwa Sheet — CLASSES DU MULTIVERS : lignées par monde et rôle, évolutions (rang 2) et classes ultimes (rang 3),
 * plus les SOUS-CLASSES (artisanat, rôle, réservées aux natifs, titres spéciaux). Identité seulement : nom, rôle, icône, description, arbre.
 * Données par défaut : data/classes.json et data/subclasses.json ; le MJ peut tout modifier (réglage monde « classDefs »).
 * Personnage : drapeaux manhwa-sheet.cls (id de la classe actuelle) et manhwa-sheet.sub (id de la sous-classe). Hook « manhwaClasses ». */
import { WORLDS, searchKey, indexOf, worldOf, withNewWorlds } from "./class-worlds.js";
import { fastWindow } from "./fast-window.js";
import { moreChip } from "./morepop.js";
import { SYS, esc, themeEl } from "./config.js";
import { uid } from "./world.js";
import { revealed, revealBtn, openRevealPop, closeRevealPop } from "./wiki.js";
const { DialogV2, ApplicationV2 } = foundry.applications.api;
const fa = i => `<i class="fa-solid ${esc(i || "fa-circle")}"></i>`;
let DEF = { classes: { roles: {}, tiers: {}, list: [] }, subs: { cats: {}, list: [] } };
const PERMS = { gm: "Le MJ seulement", base: "Les joueurs choisissent leur classe de base et leur sous-classe (les évolutions : MJ)", all: "Les joueurs choisissent (classes de base, puis les évolutions des classes qu'ils possèdent, et les sous-classes)" };

async function loadDefaults() {
  for (const [k, f] of [["classes", "classes.json"], ["subs", "subclasses.json"]]) { try { const r = await fetch(`systems/${SYS}/data/${f}`); if (r.ok) DEF[k] = await r.json(); } catch (e) { console.warn(SYS, "classes : lecture", f, e); } }
}
const cfg = () => { let c = {}; try { c = game.settings.get(SYS, "classDefs") || {}; } catch (e) { console.debug("manhwa-sheet", e); } return c; };
export const classData = () => cfg().classes || DEF.classes;
export const subData = () => cfg().subs || DEF.subs;
export const classPerm = () => cfg().perm || "all";
export const classById = id => indexOf(classData()).byId.get(id) || null;
export const subById = id => indexOf(subData()).byId.get(id) || null;
export const roleOf = c => classData().roles?.[c?.role] || { name: "", color: "#8ea0c8", icon: "fa-circle" };
/* 1.58 : identité de couleur — chaque lignée (classe de base et ses évolutions) a sa nuance autour de la couleur de son rôle ;
 * chaque sous-classe a une nuance plus claire de la couleur de sa catégorie */
function tone(hex, dh = 0, dl = 0) { const m = String(hex || "").match(/^#?([0-9a-f]{6})$/i); if (!m) return hex || "#5ee0ff"; const n = parseInt(m[1], 16); const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return `hsl(${Math.round((h + dh + 360) % 360)} ${Math.round(Math.max(45, s * 100))}% ${Math.round(Math.min(78, Math.max(42, l * 100 + dl)))}%)`; }
const HEX = v => /^#[0-9a-f]{6}$/i.test(String(v || "")) ? v : "";
/* 1.74 : une classe (ou une sous-classe) peut avoir SA couleur (éditeur du MJ) ; une évolution sans couleur reprend celle de sa lignée */
function lineageColor(c, data) {
  if (!c) return "#8ea0c8";
  if (HEX(c.color)) return c.color;
  const { byId, peers } = indexOf(data);
  const base = pathIn(c.id, byId)[0] || c;
  if (HEX(base.color)) return base.color;
  const roots = peers.get(base.role) || [];
  const i = Math.max(0, roots.findIndex(x => x.id === base.id));
  return tone(data.roles?.[c.role]?.color || "#8ea0c8", roots.length > 1 ? -26 + 52 * i / (roots.length - 1) : 0, 0);
}
function subColor(s, S) { if (!s) return "#8ea0c8"; if (HEX(s.color)) return s.color; const L = indexOf(S).peers.get(s.cat) || []; const i = Math.max(0, L.findIndex(x => x.id === s.id)); const n = L.length;
  return tone(S.cats?.[s.cat]?.color || "#5ee0ff", n > 1 ? -18 + 36 * i / (n - 1) : 0, 6 + (i % 3) * 4); }
export const classTone = c => lineageColor(c, classData());
export const subTone = s => subColor(s, subData());
/** chemin de la classe de base jusqu'à la classe actuelle */
function pathIn(id, byId) {
  const out = [];
  let c = byId.get(id);
  while (c && out.length < 10) {
    out.unshift(c);
    c = c.parent ? byId.get(c.parent) : null;
  }
  return out;
}
export const classPath = id => pathIn(id, indexOf(classData()).byId);
export const childrenOf = id => indexOf(classData()).children.get(id || "") || [];
export const actorClass = a => classById(a?.getFlag?.(SYS, "cls")); export const actorSub = a => subById(a?.getFlag?.(SYS, "sub"));
async function saveDefs(patch) { if (!game.user.isGM) return; const c = { ...cfg(), ...patch }; await game.settings.set(SYS, "classDefs", c); }

/* ── 1.36 : plusieurs classes et sous-classes par personnage (comme les titres), une FAVORITE affichée sur la fiche ──
 * drapeaux : cls / sub = la favorite ; clsAll / subAll = toutes celles possédées. */
const flagKeys = kind => kind === "sub" ? ["sub", "subAll"] : ["cls", "clsAll"];
export function ownedIds(actor, kind = "cls") { const [f, all] = flagKeys(kind); const byId = kind === "sub" ? subById : classById; const fav = actor?.getFlag?.(SYS, f);
  return [...new Set([fav, ...(actor?.getFlag?.(SYS, all) || [])].filter(id => id && byId(id)))]; }
export async function setOwned(actor, kind, ids, fav) { const [f, all] = flagKeys(kind); ids = [...new Set(ids)]; if (!ids.includes(fav)) fav = ids[0] || null;
  await actor.update({ [`flags.${SYS}.${all}`]: ids, [`flags.${SYS}.${f}`]: fav }); }

/* ── cadres de l'en-tête de la fiche : la favorite, puis « +N » (la liste des autres au survol) ── */
export function classChips(actor, editable) {
  const c = actorClass(actor), s = actorSub(actor); const T = classData().tiers || {};
  const more = (kind, favId) => { const o = ownedIds(actor, kind).filter(id => id !== favId); if (!o.length) return ""; const byId = kind === "sub" ? subById : classById;
    return moreChip(o.map(byId).filter(Boolean).map(x => ({ n: x.name, icon: x.icon || (kind === "sub" ? "fa-briefcase" : "fa-graduation-cap"), c: kind === "sub" ? subTone(x) : classTone(x), s: kind === "sub" ? subData().cats?.[x.cat]?.name || "" : roleOf(x).name || "" })), kind === "sub" ? "Autres sous-classes" : "Autres classes"); };
  return `<div class="ms-chip cl anim${editable ? " pick" : ""}" style="--c:${esc(c ? classTone(c) : "#8ea0c8")}" ${editable ? 'data-action="pickClass"' : ""} title="${c ? esc(`${classPath(c.id).map(x => x.name).join(" › ")} — ${c.desc || ""}`) : "Aucune classe"}">${fa(c?.icon || "fa-graduation-cap")}<span>Classe</span><b>${c ? `${esc(c.name)}${c.tier > 1 ? `<small class="tier t${c.tier}">${esc(T[c.tier] || "")}</small>` : ""}` : "<em>aucune</em>"}</b>${more("cls", c?.id)}</div>
    <div class="ms-chip scl anim${editable ? " pick" : ""}" style="--c:${esc(s ? subTone(s) : "#8ea0c8")}" ${editable ? 'data-action="pickSub"' : ""} title="${s ? esc(`${s.name} — ${s.desc || ""}`) : "Aucune sous-classe"}">${fa(s?.icon || "fa-briefcase")}<span>Sous-classe</span><b>${s ? esc(s.name) : "<em>aucune</em>"}</b>${more("sub", s?.id)}</div>`;
}
/* ce que l'utilisateur a le droit d'ajouter : le MJ tout ; le joueur choisit (classe de base, puis une évolution d'une classe qu'il possède) */
/* 1.47 : tout est verrouillé pour les joueurs ; le MJ débloque chaque classe / sous-classe à tous, à un groupe MJ ou à un joueur */
const allowed = (kind, target, owned, perm) => perm !== "gm" &&
  (kind === "sub" || (target?.tier || 1) === 1 || (perm === "all" && owned.has(target?.parent)));
const canPick = (actor, kind, target, owned) => game.user.isGM ||
  (actor?.isOwner && revealed(kind, target.id) && allowed(kind, target, owned, classPerm()));
const dlgSize = () => ({ width: Math.min(1100, window.innerWidth - 40), height: Math.min(860, window.innerHeight - 40) });

/* Le filtre n'écrit jamais sur la fiche. Une sous-classe partage son univers avec
 * les classes, son affinité est indicative et ne bloque aucun ancien choix. */
const worlds = { all: { name: "Multivers", icon: "fa-layer-group", color: "#90ccff" }, ...WORLDS };
const worldTabs = (active, counts, editor = false) => `<nav class="mc-worlds" aria-label="Monde">${Object.entries(worlds)
  .filter(([k]) => editor || k === "all" || counts[k])
  .map(([k, w]) => `<button type="button" data-world="${k}" aria-pressed="${active === k}" style="--wc:${w.color}">${fa(w.icon)}<span>${w.name}</span><small>${counts[k] || 0}</small></button>`).join("")}</nav>`;
const countWorlds = (list, world) => {
  const counts = { all: list.length };
  for (const x of list) { const k = world(x); counts[k] = (counts[k] || 0) + 1; }
  return counts;
};
const worldSelect = active => `<select data-f="world" aria-label="Monde">${Object.entries(WORLDS).map(([k, w]) => `<option value="${k}"${active === k ? " selected" : ""}>${w.name}</option>`).join("")}</select>`;

async function pickMany(actor, kind) {
  const isSub = kind === "sub", gm = game.user.isGM;
  const D = isSub ? subData() : classData(), defaults = isSub ? DEF.subs : DEF.classes;
  const { byId: entries, children } = indexOf(D);
  const byId = id => entries.get(id);
  const [single, all] = flagKeys(kind);
  const flags = () => [actor.getFlag(SYS, single), actor.getFlag(SYS, all) || []];
  const [first, savedIds] = flags();
  const before = JSON.stringify([first, savedIds]);
  const initial = [...new Set([first, ...savedIds].filter(id => id && entries.has(id)))];
  const owned = new Set(initial);
  let fav = initial[0] || null;
  if (!gm && !actor.isOwner) return ui.notifications.warn("Cette fiche est en lecture seule.");
  const perm = classPerm(), onlyFav = !gm && perm === "gm";
  const world = c => worldOf(c, D, defaults);
  const counts = countWorlds(D.list, world);
  const classes = isSub ? classData() : D;
  const classIndex = indexOf(classes).byId;
  const main = isSub && classIndex.get(actor.getFlag(SYS, "cls"));
  const preferred = fav ? world(byId(fav)) : main && worldOf(main, classes, DEF.classes);
  let active = counts[preferred] ? preferred : Object.keys(WORLDS).find(k => counts[k]) || "all";
  const roots = children.get("") || [];
  const catalog = (isSub ? D.cats : D.roles) || {};
  const groupOf = c => isSub ? c.cat : c.role;
  const branch = c => children.get(c.id) || [];
  const title = isSub ? "Sous-classes" : "Classes";
  let filter = "";

  // Les fiches de recherche restent locales à cette fenêtre, sans reconstruire
  // l’index du catalogue ni normaliser tous les textes à l’ouverture.
  const records = new Map();
  const record = c => {
    if (!records.has(c.id)) {
      const known = gm || revealed(kind, c.id);
      const w = world(c);
      const id = isSub && (c.affinity ?? indexOf(defaults).byId.get(c.id)?.affinity);
      const link = id && classIndex.get(id);
      const related = link && worldOf(link, classes, DEF.classes) === w ? link.name : "";
      records.set(c.id, { known, related, world: WORLDS[w] });
    }
    return records.get(c.id);
  };
  const matches = (c, q) => {
    const row = record(c);
    row.search ??= searchKey([c.name, row.related, row.known && c.desc, row.world.name].filter(Boolean).join(" "));
    return row.search.includes(q) || branch(c).some(child => matches(child, q));
  };
  const stateOf = c => {
    const selected = owned.has(c.id);
    const locked = !gm && !selected && (!record(c).known || !allowed(kind, c, owned, perm));
    const favorite = fav === c.id;
    return { selected, favorite, locked, icon: selected ? fa("fa-check") : locked ? fa("fa-lock") : "" };
  };
  const card = c => {
    const row = record(c);
    const { known, related, world: w } = row;
    row.color ??= esc(isSub ? subColor(c, D) : lineageColor(c, D));
    const det = known ? esc(c.desc || "") : "Pas encore débloquée par le MJ.";
    const name = esc(c.name);
    const tier = isSub ? "" : ["", "I", "II", "III", "IV", "V"][c.tier] || esc(c.tier);
    const { selected, favorite, locked, icon } = stateOf(c);
    return `<article class="mc-card${selected ? " own" : ""}${favorite ? " isfav" : ""}${locked ? " cx-locked" : ""}" data-id="${esc(c.id)}" data-tier="${isSub ? "sub" : esc(c.tier)}" style="--c:${row.color}">
      <button type="button" class="cx-pick" aria-label="${name}" aria-pressed="${selected}" aria-disabled="${locked || onlyFav}">
        <span class="cx-emblem">${fa(c.icon)}<span class="cx-state">${icon}</span></span>
        <span class="cx-identity">
          ${isSub ? "" : `<span class="cx-tier">${c.tier >= 3 ? fa("fa-crown") : ""}${tier} · ${esc(D.tiers?.[c.tier] || "")}</span>`}
          <span class="cx-name">${name}</span>
          ${active === "all" ? `<span class="cx-world" style="--wc:${w.color}">${fa(w.icon)} ${w.name}</span>` : ""}
        </span>
      </button>
      <div class="cx-actions">
        <button type="button" data-fav aria-label="Afficher ${name} sur la fiche" aria-pressed="${favorite}"${locked ? " disabled" : ""}>${fa("fa-star")}</button>
        ${gm ? `<button type="button" class="cx-reveal" aria-label="Visibilité de ${name}">${revealBtn(kind, c.id)}</button>` : ""}
        ${!isSub && det ? `<button type="button" data-more aria-expanded="false" aria-label="Description de ${name}">${fa("fa-chevron-down")}</button>` : ""}
      </div>
      ${det ? `<div class="cx-text">${det}</div>` : ""}
      ${related ? `<div class="cx-affinity">${fa("fa-link")} ${esc(related)}</div>` : ""}
    </article>`;
  };
  const tree = c => {
    const kids = branch(c);
    return `<div class="cx-node${kids.length ? " cx-parent" : ""}">${card(c)}${kids.length ? `<div class="cx-children">${kids.map(tree).join("")}</div>` : ""}</div>`;
  };
  const content = `<div class="cx-panel">
    <div class="cx-banner">
      <span class="cx-kicker">Système</span>
      <strong>${title}</strong>
    </div>
    <div class="cx-tools">
      ${worldTabs(active, counts)}
      <label class="cx-search">${fa("fa-magnifying-glass")}<input type="search" data-q aria-label="Rechercher" placeholder="Rechercher…"></label>
    </div>
    <div class="cx-layout">
      <aside class="cx-rail">
        <div class="cx-label">${isSub ? "Catégories" : "Rôles"}</div>
        <nav class="cx-filters" aria-label="${isSub ? "Catégories" : "Rôles"}"></nav>
        <div class="cx-label">Ma sélection <span data-count></span></div>
        <div class="cx-mine" data-mine><span>Aucune sélection</span></div>
        <div class="cx-hint">${onlyFav ? "Le MJ attribue les classes." : "Clique sur une carte pour l’ajouter ou la retirer."} ${fa("fa-star")} désigne la favorite affichée sur la fiche.${gm || isSub || onlyFav ? "" : " Chaque évolution nécessite la classe précédente."}</div>
      </aside>
      <div class="cx-body">
        <div class="cx-results"></div>
        <button type="button" class="cx-next" hidden>Afficher la suite ${fa("fa-chevron-down")}</button>
      </div>
    </div>
  </div>`;
  let observer;
  const stopLoading = () => {
    observer?.disconnect();
    observer?.takeRecords();
  };
  const r = await DialogV2.wait({ window: { title: `${title} — ${actor.name}`, icon: `fa-solid ${isSub ? "fa-briefcase" : "fa-graduation-cap"}`, resizable: true }, classes: ["ms-dialog", "ms-menu-dialog", "mc-dlg", "ms-paths", isSub ? "pk-sub" : "pk-cls"], position: dlgSize(), content, rejectClose: false,
    buttons: [{ action: "ok", label: "Enregistrer", icon: "fa-solid fa-check", default: true, callback: () => "ok" }],
    render: (ev, dlg) => {
      const el = dlg.element ?? dlg; fastWindow(dlg); themeEl(el, actor);
      const mine = el.querySelector("[data-mine]"), body = el.querySelector(".cx-body"), query = el.querySelector("[data-q]");
      const filters = el.querySelector(".cx-filters"), results = body.querySelector(".cx-results");
      const next = body.querySelector(".cx-next"), count = el.querySelector("[data-count]");
      let groups = [], queue = [], cursor = 0, lastQuery = "";
      let previous = new Set(), previousFav = null;

      // Seuls le choix modifié, ses évolutions directes et les deux favoris
      // peuvent changer d’état. Les cartes non affichées liront cet état plus tard.
      const draw = () => {
        const dirty = new Set(fav === previousFav ? [] : [fav, previousFav].filter(Boolean));
        let added = "";
        for (const id of new Set([...owned, ...previous])) {
          if (owned.has(id) === previous.has(id)) continue;
          dirty.add(id);
          if (!isSub && !gm) for (const child of children.get(id) || []) dirty.add(child.id);
          const c = byId(id);
          if (owned.has(id)) {
            added += `<button type="button" data-mfav="${esc(id)}" aria-pressed="${id === fav}" aria-label="Afficher ${esc(c.name)} sur la fiche · ${WORLDS[world(c)].name}">${fa("fa-star")}<span>${esc(c.name)}</span></button>`;
          } else mine.querySelector(`[data-mfav="${CSS.escape(id)}"]`)?.remove();
        }
        if (added) mine.insertAdjacentHTML("beforeend", added);
        if (fav !== previousFav) {
          for (const id of [fav, previousFav]) if (id && previous.has(id)) {
            mine.querySelector(`[data-mfav="${CSS.escape(id)}"]`)?.setAttribute("aria-pressed", String(id === fav));
          }
        }
        if (count.textContent !== String(owned.size)) {
          count.textContent = owned.size;
          mine.firstElementChild.hidden = !!owned.size;
        }
        for (const id of dirty) {
          if (!cursor) break;
          const a = results.querySelector(`.mc-card[data-id="${CSS.escape(id)}"]`);
          if (!a) continue;
          const { selected, favorite, locked, icon } = stateOf(byId(id));
          a.classList.toggle("own", selected);
          a.classList.toggle("isfav", favorite);
          a.classList.toggle("cx-locked", locked);
          const pick = a.querySelector(".cx-pick"), star = a.querySelector("[data-fav]");
          pick.setAttribute("aria-pressed", String(selected));
          pick.setAttribute("aria-disabled", String(locked || onlyFav));
          star.setAttribute("aria-pressed", String(favorite));
          star.disabled = locked;
          a.querySelector(".cx-state").innerHTML = icon;
        }
        previous = new Set(owned);
        previousFav = fav;
      };

      // Une page de lignées complètes ou de sous-classes à la fois. Les lots
      // suivants se greffent sur la grille sans redessiner les choix existants.
      const append = (focus = false) => {
        if (cursor >= queue.length) return;
        stopLoading();
        const firstId = queue[cursor].item.id;
        const end = Math.min(cursor + (isSub ? 18 : 3), queue.length);
        while (cursor < end) {
          const { g } = queue[cursor];
          if (queue[cursor - 1]?.g !== g) {
            results.insertAdjacentHTML("beforeend", `<section class="cx-group" style="--c:${HEX(g.color) || "var(--cx)"}">
              <div class="cx-heading">${fa(g.icon)}<strong>${esc(g.name)}</strong>${g.desc ? `<span>${esc(g.desc)}</span>` : ""}</div>
              <div class="${isSub ? "cx-grid" : "cx-trees"}"></div>
            </section>`);
          }
          let html = "";
          while (cursor < end && queue[cursor].g === g) {
            const c = queue[cursor++].item;
            html += isSub ? card(c) : tree(c);
          }
          results.lastElementChild.lastElementChild.insertAdjacentHTML("beforeend", html);
        }
        next.hidden = cursor >= queue.length;
        if (!next.hidden) observer?.observe(next);
        if (focus) results.querySelector(`[data-id="${CSS.escape(firstId)}"] .cx-pick`)?.focus();
      };
      stopLoading();
      if (window.IntersectionObserver) {
        observer = new IntersectionObserver(entries => {
          if (next.isConnected && document.activeElement !== next && entries.some(e => e.isIntersecting)) append();
        }, { root: body, rootMargin: "0px 0px 64px" });
      }
      next.addEventListener("click", () => append(true));

      // La recherche porte sur tout le catalogue, y compris les cartes non rendues.
      const show = (q = searchKey(query.value)) => {
        stopLoading();
        closeRevealPop();
        if (cursor) body.scrollTop = 0;
        lastQuery = q;
        if (filters.dataset.renderedWorld !== active) {
          filters.dataset.renderedWorld = active;
          const visible = roots.filter(c => active === "all" || world(c) === active);
          groups = Object.entries(catalog).map(([k, g]) => ({
            k, g, items: visible.filter(c => groupOf(c) === k)
          })).filter(group => group.items.length);
          const tabs = [{ k: "", g: { name: isSub ? "Toutes" : "Tous les rôles", icon: "fa-layer-group" }, items: visible }, ...groups];
          filters.innerHTML = tabs.map(({ k, g, items }) => `<button type="button" data-group="${esc(k)}" style="--c:${HEX(g.color) || "var(--cx)"}">${fa(g.icon)}<span>${esc(g.name)}</span><small>${items.length}</small></button>`).join("");
          for (const btn of el.querySelectorAll(".mc-worlds button")) btn.setAttribute("aria-pressed", String(btn.dataset.world === active));
        }
        for (const btn of filters.children) btn.setAttribute("aria-pressed", String(btn.dataset.group === filter));
        queue = [];
        for (const { k, g, items } of groups) {
          if (filter && k !== filter) continue;
          for (const item of items) if (!q || matches(item, q)) queue.push({ g, item });
        }
        cursor = 0;
        results.replaceChildren();
        if (queue.length) append();
        else {
          next.hidden = true;
          results.innerHTML = `<div class="cx-empty">Aucun résultat.${active !== "all" || filter ? ' <button type="button" data-world="all">Chercher dans tout le multivers</button>' : ""}</div>`;
        }
      };
      body.addEventListener("scroll", closeRevealPop, { passive: true });
      el.querySelector(".cx-panel").addEventListener("click", e => {
        const tab = e.target.closest("button[data-world]");
        if (tab) { e.preventDefault(); if (active !== tab.dataset.world || filter) { active = tab.dataset.world; filter = ""; show(); } return; }
        const group = e.target.closest("[data-group]");
        if (group) { if (filter !== group.dataset.group) { filter = group.dataset.group; show(); } return; }
        const mf = e.target.closest("[data-mfav]"); if (mf) { fav = mf.dataset.mfav; return draw(); }
        const rvb = e.target.closest(".cx-reveal")?.querySelector("[data-revbtn]");
        if (rvb && gm) {
          e.preventDefault(); e.stopPropagation();
          const k = rvb.dataset.rk, id = rvb.dataset.rid;
          openRevealPop(rvb, k, id, { actor, name: byId(id)?.name || "", after: () => { const button = body.querySelector(`[data-revbtn][data-rid="${CSS.escape(id)}"]`); if (button) button.outerHTML = revealBtn(k, id); } });
          return;
        }
        const mo = e.target.closest("[data-more]");
        if (mo) {
          e.preventDefault(); e.stopPropagation();
          mo.setAttribute("aria-expanded", String(mo.closest(".mc-card").classList.toggle("cx-open")));
          return;
        }
        if (e.target.closest(".cx-text") && !isSub) return;
        const a = e.target.closest(".mc-card"); if (!a) return;
        e.preventDefault(); const id = a.dataset.id;
        if (e.target.closest("[data-fav]")) {
          if (!owned.has(id) && !canPick(actor, kind, byId(id), owned)) return;
          owned.add(id);
          fav = id;
          return draw();
        }
        if (!gm && classPerm() === "gm") return ui.notifications.warn("Le MJ attribue les classes. Clique sur l’étoile pour choisir ta favorite.");
        if (owned.has(id)) {
          owned.delete(id);
          if (!isSub && !gm) for (const child of owned) if (pathIn(child, entries).some(x => x.id === id)) owned.delete(child);
          if (!owned.has(fav)) fav = [...owned][0] || null;
        } else {
          if (!canPick(actor, kind, byId(id), owned)) return ui.notifications.warn(isSub ? "Réservé au MJ." : "Possède d’abord la classe précédente ou demande au MJ.");
          owned.add(id);
          if (!fav) fav = id;
        }
        draw();
      });
      query.addEventListener("input", () => {
        const q = searchKey(query.value);
        if (q !== lastQuery) show(q);
      });
      draw(); show(); query.focus({ preventScroll: true });
    } });
  stopLoading();
  closeRevealPop();
  if (r !== "ok" || (fav === (initial[0] || null) && owned.size === initial.length && initial.every(id => owned.has(id)))) return;
  if (before !== JSON.stringify(flags())) return ui.notifications.warn("Les choix ont changé depuis l’ouverture. Rouvre la liste pour les actualiser.");
  // Les références temporairement absentes du catalogue MJ restent dans les drapeaux.
  const [oldFav, saved] = flags();
  const unknown = [oldFav, ...saved].filter(id => id && !entries.has(id));
  if (!gm && classPerm() === "gm") {
    if (!initial.includes(fav) || owned.size !== initial.length || !initial.every(id => owned.has(id))) return ui.notifications.warn("Le MJ attribue les classes.");
  }
  return setOwned(actor, kind, [...owned, ...unknown], fav);
}
export const pickClass = actor => pickMany(actor, "cls");
export const pickSub = actor => pickMany(actor, "sub");

/* ── éditeur du MJ ── */
export class ClassesEditor extends ApplicationV2 {
  static DEFAULT_OPTIONS = { id: "ms-classes", classes: ["ms-sheet", "ms-classes-app"], window: { title: "Classes et sous-classes", icon: "fa-solid fa-graduation-cap", resizable: true }, position: { width: 1100, height: 780 } };
  static open(tab) {
    const current = foundry.applications.instances.get("ms-classes");
    const a = current || new ClassesEditor({ position: { width: Math.min(1100, window.innerWidth - 40), height: Math.min(780, window.innerHeight - 40) } });
    if (tab) a.tab = tab;
    a.render({ force: true });
    return a;
  }
  tab = "cls"; q = ""; cat = ""; world = "all";
  async _renderHTML() {
    const D = classData(), S = subData();
    const { byId, children } = indexOf(D);
    const isSub = this.tab === "sub", current = isSub ? S : D, defaults = isSub ? DEF.subs : DEF.classes;
    const world = c => worldOf(c, current, defaults);
    const visible = c => this.world === "all" || this.world === world(c);
    const addWorlds = !current.multiverse && defaults.multiverse && withNewWorlds(current, defaults, isSub).list.length > current.list.length;
    /* 1.74 : tout se règle ici, du contenu à la couleur — rôles (icône, nom, couleur, description), noms des trois paliers, catégories de sous-classes,
       et une couleur propre par classe ou sous-classe (« auto » = la nuance tirée du rôle ou de la catégorie) */
    const colCell = (own, fallback) => `<span class="cl"><input type="color" data-f="color" value="${esc(HEX(own) || HEX(fallback) || "#5ee0ff")}"><a data-a="autoColor" class="au${HEX(own) ? "" : " on"}">auto</a></span>`;
    const row = c => `<div class="ce-row t${c.tier}" data-id="${esc(c.id)}" style="--c:${esc(lineageColor(c, D))}"><span class="ind">${["", "I", "II", "III"][c.tier] || esc(c.tier)}</span><input class="ic" data-f="icon" value="${esc(c.icon)}" placeholder="fa-…">${fa(c.icon)}<input class="nm" data-f="name" value="${esc(c.name)}">${c.parent ? `<em>${esc(D.tiers?.[c.tier] || "")}</em>` : worldSelect(world(c))}<input class="ds" data-f="desc" value="${esc(c.desc || "")}" placeholder="Description">
      ${colCell(c.color, HEX(pathIn(c.id, byId)[0]?.color) || D.roles?.[c.role]?.color || "#8ea0c8")}${c.tier < 3 ? `<a data-a="addKid" aria-label="Ajouter une évolution">${fa("fa-code-branch")}</a>` : `<span></span>`}<a class="x" data-a="del" aria-label="Supprimer cette classe et ses évolutions">${fa("fa-trash")}</a></div>`;
    const tree = id => (children.get(id) || []).map(c => row(c) + tree(c.id)).join("");
    const cls = isSub ? "" : `<div class="ce-perm"><label>Qui choisit la classe ?<select data-perm>${Object.entries(PERMS).map(([k, v]) => `<option value="${k}"${classPerm() === k ? " selected" : ""}>${v}</option>`).join("")}</select></label></div>
      <div class="ce-tiers"><b>${fa("fa-layer-group")} Nom des paliers</b>${[1, 2, 3].map(t => `<label><span>${["", "I", "II", "III"][t]}</span><input data-tier="${t}" value="${esc(D.tiers?.[t] || "")}"></label>`).join("")}</div>
      ${Object.entries(D.roles || {}).map(([rk, r]) => `<section class="ce-role" data-role="${esc(rk)}" style="--c:${esc(r.color)}"><header><input class="ic" data-rf="icon" value="${esc(r.icon || "")}" placeholder="fa-…">${fa(r.icon)}<input class="nm" data-rf="name" value="${esc(r.name || "")}" placeholder="Nom du rôle"><input type="color" data-rf="color" value="${esc(HEX(r.color) || "#5ee0ff")}"><input class="ds" data-rf="desc" value="${esc(r.desc || "")}" placeholder="Description du rôle"><a class="ms-mbtn" data-a="addBase" data-role="${esc(rk)}">${fa("fa-plus")} Classe de base</a><a class="x" data-a="delRole">${fa("fa-trash")}</a></header>
        ${D.list.filter(c => c.role === rk && !c.parent && visible(c)).map(c => `<div class="ce-tree">${row(c)}${tree(c.id)}</div>`).join("")}</section>`).join("")}
      <div class="ce-add"><a class="ms-mbtn" data-a="addRole">${fa("fa-plus")} Rôle</a></div>`;
    const list = !isSub ? [] : S.list.filter(s => visible(s) && (!this.cat || s.cat === this.cat) && (!this.q || `${s.name} ${s.desc}`.toLowerCase().includes(this.q)));
    const sub = !isSub ? "" : `<div class="ce-cats"><b>${fa("fa-tags")} Catégories</b>${Object.entries(S.cats || {}).map(([k, c]) => `<div class="ce-cat" data-cat="${esc(k)}" style="--c:${esc(c.color)}"><input class="ic" data-cf="icon" value="${esc(c.icon || "")}" placeholder="fa-…">${fa(c.icon)}<input class="nm" data-cf="name" value="${esc(c.name || "")}" placeholder="Nom"><input type="color" data-cf="color" value="${esc(HEX(c.color) || "#5ee0ff")}"><a class="x" data-a="delCat">${fa("fa-trash")}</a></div>`).join("")}<a class="ms-mbtn" data-a="addCat">${fa("fa-plus")} Catégorie</a></div>
      <div class="ce-top"><input type="search" data-q value="${esc(this.q)}" placeholder="Rechercher…"><div class="scl-cats"><a class="${this.cat ? "" : "on"}" data-c="">Toutes</a>${Object.entries(S.cats || {}).map(([k, c]) => `<a class="${this.cat === k ? "on" : ""}" data-c="${esc(k)}" style="--c:${esc(c.color)}">${fa(c.icon)} ${esc(c.name)}</a>`).join("")}</div><a class="ms-mbtn" data-a="addSub">${fa("fa-plus")} Sous-classe</a></div>
      <div class="ce-subs">${list.map(s => `<div class="ce-row sub" data-sid="${esc(s.id)}" style="--c:${esc(subColor(s, S))}"><input class="ic" data-f="icon" value="${esc(s.icon)}" placeholder="fa-…">${fa(s.icon)}<input class="nm" data-f="name" value="${esc(s.name)}">${worldSelect(world(s))}<select data-f="cat">${Object.entries(S.cats || {}).map(([k, c]) => `<option value="${k}"${s.cat === k ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select><input class="ds" data-f="desc" value="${esc(s.desc || "")}" placeholder="Description">${colCell(s.color, S.cats?.[s.cat]?.color)}<a class="x" data-a="delSub" aria-label="Supprimer cette sous-classe">${fa("fa-trash")}</a></div>`).join("")}</div>`;
    return `<div class="ce-wrap"><div class="cx-banner"><span class="cx-kicker">Maître du jeu</span><strong>Catalogue</strong></div><nav class="ce-tabs"><a data-a="tab" data-k="cls" class="${this.tab === "cls" ? "on" : ""}">${fa("fa-sitemap")} Classes <em>${D.list.length}</em></a><a data-a="tab" data-k="sub" class="${this.tab === "sub" ? "on" : ""}">${fa("fa-briefcase")} Sous-classes <em>${S.list.length}</em></a><span class="sp"></span><a class="ms-mbtn ghost" data-a="reset">${fa("fa-rotate-left")} Revenir aux listes d'origine</a></nav>
      ${worldTabs(this.world, countWorlds(current.list, world), true)}
      ${addWorlds ? `<div class="ce-worlds-import"><span>Ton catalogue personnalisé est conservé.</span><a class="ms-mbtn" data-a="addWorlds">${fa("fa-plus")} Ajouter les nouveautés du multivers</a></div>` : ""}
      <section class="ce-body">${this.tab === "cls" ? cls : sub}</section></div>`;
  }
  _replaceHTML(html, el) { const b = el.querySelector(".ce-body"); const top = b?.scrollTop || 0; el.innerHTML = html; const nb = el.querySelector(".ce-body"); if (nb) nb.scrollTop = top; if (el.dataset.bound) return; el.dataset.bound = "1";
    el.addEventListener("click", e => { const tab = e.target.closest("button[data-world]");
      if (tab) { e.preventDefault(); this.world = tab.dataset.world; this.cat = ""; this.q = ""; el.querySelector(".ce-body").scrollTop = 0; return this.render(); }
      const a = e.target.closest("[data-a], .scl-cats a"); if (!a) return; e.preventDefault(); if (a.matches(".scl-cats a")) { this.cat = a.dataset.c; return this.render(); } this.#act(a); });
    el.addEventListener("change", e => this.#change(e.target)); el.addEventListener("input", e => { if (e.target.matches("[data-q]")) { this.q = e.target.value.trim().toLowerCase(); clearTimeout(this._qt); this._qt = setTimeout(() => this.render().then(() => { const q = this.element.querySelector("[data-q]"); q?.focus(); q?.setSelectionRange(q.value.length, q.value.length); }), 250); } }); }
  async #act(a) { const k = a.dataset.a; if (k === "tab") { a.closest(".ce-wrap").querySelector(".ce-body").scrollTop = 0; this.tab = a.dataset.k; this.cat = ""; this.q = ""; return this.render(); }
    if (k === "addWorlds") {
      const isSub = this.tab === "sub", name = isSub ? "sous-classes" : "classes";
      const field = isSub ? "subs" : "classes", prev = cfg()[field];
      if (!prev || prev.multiverse || !DEF[field].multiverse) return;
      const next = withNewWorlds(prev, DEF[field], isSub);
      if (!await DialogV2.confirm({ window: { title: "Compléter le catalogue" }, classes: ["ms-dialog"], content: `<p>Ajouter ${next.list.length - prev.list.length} ${name} modernes et futuristes à cette liste ? Les entrées personnalisées et les choix des personnages seront conservés.</p>` })) return;
      if (JSON.stringify(prev) !== JSON.stringify(cfg()[field])) return ui.notifications.warn("Catalogue modifié depuis l’ouverture. Rouvre l’éditeur.");
      await saveDefs({ [field]: next });
      this.world = "all"; this.cat = ""; this.q = "";
      return this.render();
    }
    if (k === "reset") { if (!await DialogV2.confirm({ window: { title: "Listes d'origine" }, classes: ["ms-dialog"], content: `<p>Remettre les ${this.tab === "cls" ? "classes" : "sous-classes"} d'origine ? Tes modifications sur cet onglet seront perdues.</p>` })) return; await saveDefs(this.tab === "cls" ? { classes: null } : { subs: null }); return this.render(); }
    const D = foundry.utils.deepClone(classData()), S = foundry.utils.deepClone(subData());
    if (k === "addBase") { D.list.push({ id: uid(), world: this.world === "all" ? "custom" : this.world, name: "Nouvelle classe", role: a.dataset.role, tier: 1, parent: "", icon: "fa-star", desc: "" }); await saveDefs({ classes: D }); return this.render(); }
    if (k === "addKid") { const p = D.list.find(c => c.id === a.closest("[data-id]").dataset.id); D.list.push({ id: uid(), world: worldOf(p, D, DEF.classes), name: "Nouvelle évolution", role: p.role, tier: Math.min(3, p.tier + 1), parent: p.id, icon: "fa-star", desc: "" }); await saveDefs({ classes: D }); return this.render(); }
    if (k === "del") { const id = a.closest("[data-id]").dataset.id; const drop = new Set([id]); let grow = true; while (grow) { grow = false; for (const c of D.list) if (drop.has(c.parent) && !drop.has(c.id)) { drop.add(c.id); grow = true; } } D.list = D.list.filter(c => !drop.has(c.id)); await saveDefs({ classes: D }); return this.render(); }
    if (k === "addRole") { D.roles ||= {}; D.roles[uid()] = { name: "Nouveau rôle", color: "#5ee0ff", icon: "fa-star", desc: "" }; await saveDefs({ classes: D }); return this.render(); }
    if (k === "delRole") { const rk = a.closest("[data-role]").dataset.role; const n = D.list.filter(c => c.role === rk).length; if (n) return ui.notifications.warn(`Ce rôle contient encore ${n} classe(s) : supprime-les d'abord.`);
      if (!await DialogV2.confirm({ window: { title: "Supprimer le rôle" }, classes: ["ms-dialog"], content: `<p>Supprimer le rôle <b>${esc(D.roles?.[rk]?.name || "")}</b> ?</p>` })) return; delete D.roles[rk]; await saveDefs({ classes: D }); return this.render(); }
    if (k === "addCat") { S.cats ||= {}; S.cats[uid()] = { name: "Nouvelle catégorie", color: "#5ee0ff", icon: "fa-star" }; await saveDefs({ subs: S }); return this.render(); }
    if (k === "delCat") { const ck = a.closest("[data-cat]").dataset.cat; const n = S.list.filter(x => x.cat === ck).length; if (n) return ui.notifications.warn(`Cette catégorie contient encore ${n} sous-classe(s) : déplace-les ou supprime-les d'abord.`);
      if (!await DialogV2.confirm({ window: { title: "Supprimer la catégorie" }, classes: ["ms-dialog"], content: `<p>Supprimer la catégorie <b>${esc(S.cats?.[ck]?.name || "")}</b> ?</p>` })) return; delete S.cats[ck]; if (this.cat === ck) this.cat = ""; await saveDefs({ subs: S }); return this.render(); }
    if (k === "autoColor") { const cRow = a.closest("[data-id]"), sRow = a.closest("[data-sid]");
      if (cRow) { const c = D.list.find(x => x.id === cRow.dataset.id); if (c) { delete c.color; await saveDefs({ classes: D }); } } else if (sRow) { const x = S.list.find(y => y.id === sRow.dataset.sid); if (x) { delete x.color; await saveDefs({ subs: S }); } }
      return this.render(); }
    if (k === "addSub") { S.list.unshift({ id: uid(), world: this.world === "all" ? "custom" : this.world, cat: this.cat || Object.keys(S.cats || {})[0] || "role", name: "Nouvelle sous-classe", icon: "fa-star", desc: "" }); await saveDefs({ subs: S }); return this.render(); }
    if (k === "delSub") { const id = a.closest("[data-sid]").dataset.sid; S.list = S.list.filter(s => s.id !== id); await saveDefs({ subs: S }); return this.render(); } }
  async #change(el) { if (el.matches("[data-perm]")) return saveDefs({ perm: el.value });
    if (el.dataset.tier) { const D = foundry.utils.deepClone(classData()); D.tiers = { ...(D.tiers || {}), [el.dataset.tier]: el.value.trim() }; await saveDefs({ classes: D }); return this.render(); }
    if (el.dataset.rf) { const D = foundry.utils.deepClone(classData()); const r = D.roles?.[el.closest("[data-role]")?.dataset.role]; if (!r) return; r[el.dataset.rf] = el.value.trim(); await saveDefs({ classes: D }); return this.render(); }
    if (el.dataset.cf) { const S = foundry.utils.deepClone(subData()); const c = S.cats?.[el.closest("[data-cat]")?.dataset.cat]; if (!c) return; c[el.dataset.cf] = el.value.trim(); await saveDefs({ subs: S }); return this.render(); }
    const f = el.dataset.f; if (!f) return;
    const cRow = el.closest("[data-id]"), sRow = el.closest("[data-sid]");
    if (cRow) { const D = foundry.utils.deepClone(classData()); const c = D.list.find(x => x.id === cRow.dataset.id); if (!c) return;
      if (f === "world") {
        const lineage = D.list.filter(item => classPath(item.id)[0]?.id === c.id);
        for (const item of lineage) item.world = el.value;
      } else c[f] = el.value.trim();
      await saveDefs({ classes: D }); }
    else if (sRow) { const S = foundry.utils.deepClone(subData()); const s = S.list.find(x => x.id === sRow.dataset.sid); if (!s) return; s[f] = el.value.trim(); await saveDefs({ subs: S }); }
    if (f === "world" || f === "icon" || f === "cat" || f === "color") this.render(); }
}

Hooks.once("init", () => { game.settings.register(SYS, "classDefs", { scope: "world", config: false, type: Object, default: {}, onChange: () => { Hooks.callAll("manhwaClasses"); for (const a of game.actors) if (a.sheet?.rendered) a.sheet.render(); } }); });
Hooks.once("setup", () => { loadDefaults().then(() => Hooks.callAll("manhwaClasses")); });

export const classesApi = { list: () => classData().list, roles: () => classData().roles, subclasses: () => subData().list, subCategories: () => subData().cats, get: classById, getSub: subById, path: classPath, owned: (a, kind = "cls") => ownedIds(a, kind), of: a => ({ cls: actorClass(a), sub: actorSub(a), path: classPath(actorClass(a)?.id) }), pick: pickClass, pickSub, editor: tab => ClassesEditor.open(tab) };
