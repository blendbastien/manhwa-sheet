/* Offres de la fiche uniquement. Les données de l'acteur et le catalogue partagé
 * restent indépendants de la règle appliquée au joueur. */
import { esc } from "./config.js";

export function choiceRule(cfg, field, gm = false) {
  const raw = cfg?.sheetChoices?.[field];
  const mode = !gm && ["list", "draw"].includes(raw?.mode) ? raw.mode : "free";
  const n = Math.floor(Number(raw?.limit ?? 3));
  return { mode, limit: Number.isFinite(n) ? Math.max(1, n) : 3,
    ids: Array.isArray(raw?.ids) ? [...new Set(raw.ids.filter(id => typeof id === "string" && id))] : [] };
}

/* Une priorité pseudo-aléatoire par couple personnage/entrée. Aucun tirage à
 * enregistrer, aucune relance en fermant la fenêtre ou en filtrant par nom. */
function priority(seed, id) {
  const s = seed + "/" + id;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}

export function offered(entries, rule, seed) {
  if (rule.mode === "free") return entries;
  const byId = new Map(entries.map(x => [x.id, x]));
  if (rule.mode === "list") return rule.ids.map(id => byId.get(id)).filter(Boolean);
  return [...byId.values()].map(item => ({ item, order: priority(seed, item.id) }))
    .sort((a, b) => a.order - b.order || a.item.id.localeCompare(b.item.id))
    .slice(0, rule.limit).map(x => x.item);
}

export const searchKey = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/* Lignes de rang réutilisées pour les deux champs. Le registre complet reste
 * consultable à part. La recherche porte seulement sur les choix proposés. */
export function fillChoiceMenu(el, { field, items, current, currentName, canSet, more, mode }) {
  const cst = field === "sponsor";
  const title = cst ? "Constellation" : "Origine";
  const icon = cst ? "fa-star" : "fa-earth-asia";
  const pageSize = 24;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", title);
  el.innerHTML = `<header><b><i class="fa-solid ${icon}"></i>${title}</b><small>${canSet ? (mode === "list" ? "Sélection MJ" : mode === "draw" ? "Tirage" : "") : "Consultation"}</small><span class="mcx-count"></span></header>
    ${currentName ? `<div class="mcx-current"><span>Actuel</span><strong>${esc(currentName)}</strong></div>` : ""}
    ${items.length > 6 ? `<label class="mcx-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" aria-label="Rechercher" placeholder="Rechercher…" autocomplete="off"></label>` : ""}
    <div class="wk-rows"></div>
    ${more || (canSet && currentName) ? `<footer>${more ? `<button type="button" data-details><i class="fa-solid ${cst ? "fa-book-open" : "fa-hurricane"}"></i>${cst ? "Registre" : "Explorer l’univers"}</button>` : ""}
      ${canSet && currentName ? '<button type="button" data-clear>Retirer</button>' : ""}</footer>` : ""}`;
  const rows = el.querySelector(".wk-rows"), input = el.querySelector("input");
  const indexed = items.map(x => ({ ...x, hay: searchKey([x.name, x.sub, x.search].join(" ")) }));
  const row = x => {
    const on = current === x.id;
    return `<div class="wk-row g${x.grade ?? 1}${on ? " on" : ""}" style="--c:${esc(x.color || "#7cc4ff")}"><button type="button" class="wk-rowbar" data-choice="${esc(x.id)}" aria-pressed="${on}"${canSet ? "" : " disabled"}>
      <span class="wk-bdg" aria-hidden="true">${x.glyph ? esc(x.glyph) : `<i class="fa-solid ${esc(x.icon || icon)}"></i>`}</span>
      <span class="wk-nm"><b>${esc(x.name)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span>
      ${on ? '<span class="wk-cur"><i class="fa-solid fa-check"></i></span>' : ""}
    </button></div>`;
  };
  let matches, end;
  const next = () => {
    rows.querySelector("[data-next]")?.remove();
    const start = end;
    end = Math.min(end + pageSize, matches.length);
    rows.insertAdjacentHTML("beforeend", matches.slice(start, end).map(row).join("") +
      (end < matches.length ? `<button type="button" data-next>Voir la suite · ${matches.length - end}</button>` : ""));
  };
  const filter = () => {
    const q = searchKey(input?.value);
    matches = q ? indexed.filter(x => x.hay.includes(q)) : indexed;
    end = 0;
    rows.replaceChildren();
    rows.scrollTop = 0;
    el.querySelector(".mcx-count").textContent = q ? `${matches.length} / ${items.length}` : String(items.length);
    if (matches.length) next();
    else rows.innerHTML = `<p>${q ? "Aucun résultat." : cst ? "Aucune constellation proposée pour le moment." : "Aucune origine proposée pour le moment."}</p>`;
  };
  rows.addEventListener("click", e => { if (e.target.closest("[data-next]")) next(); });
  input?.addEventListener("input", filter);
  input?.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "Enter") {
    e.preventDefault(); rows.querySelector("[data-choice]")?.focus();
  } });
  rows.addEventListener("keydown", e => {
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const buttons = [...rows.querySelectorAll("button:enabled")];
    const target = buttons.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1);
    (target < 0 ? input : buttons[target])?.focus();
  });
  filter();
}
