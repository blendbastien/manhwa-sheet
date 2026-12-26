/* Fiche 1.76 — AUCUN DESCRIPTIF AU SURVOL dans la Fiche (demande de Bastien, 26/12/2026).
 * Partout où la Fiche dessine quelque chose (fiches, menu, téléphone, réglages, fenêtres, barre, cartes du chat), les bulles du navigateur
 * (title) et celles de Foundry (data-tooltip…) sont retirées avant de pouvoir s'afficher. Le texte devient un aria-label sur les boutons
 * sans texte : invisible à l'écran, utile aux lecteurs d'écran. Le reste de l'interface de Foundry n'est pas touché.
 * Ne plus écrire de title / data-tooltip dans la Fiche en comptant sur leur affichage : ils ne se voient pas. */
const HOME = '[class^="ms-"], [class*=" ms-"], [id^="ms-"], [id^="mph-"], [class*="wk-pop"], .rv-pop, .bgx-gm, .bgx-toc';
const TIPS = ["title", "data-tooltip", "data-tooltip-html", "data-tooltip-text", "data-tooltip-class", "data-tooltip-direction"];
const SEL = "[title], [data-tooltip], [data-tooltip-html], [data-tooltip-text]";
const inside = el => { const r = el?.closest?.(HOME); return !!r && r !== document.body && r !== document.documentElement; };
function clear(el) {
  let say = el.getAttribute("title") || el.getAttribute("data-tooltip") || ""; if (say && game.i18n?.has(say)) say = game.i18n.localize(say);
  for (const k of TIPS) if (el.hasAttribute(k)) el.removeAttribute(k);
  if (say && !el.hasAttribute("aria-label") && !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !el.textContent.trim() && !say.startsWith("<")) el.setAttribute("aria-label", say);
}
export function stripHints(root) { if (!(root instanceof Element)) return; if (root.matches(SEL)) clear(root); for (const el of root.querySelectorAll(SEL)) clear(el); }
/* à l'ouverture et à chaque nouvel affichage d'une fenêtre de la Fiche (couvre aussi les champs verrouillés, que le survol ne signale pas) */
for (const h of ["renderApplicationV2", "renderApplication"]) Hooks.on(h, (app, html) => { const el = app?.element instanceof HTMLElement ? app.element : app?.element?.[0] ?? (html instanceof HTMLElement ? html : html?.[0]); if (inside(el)) stripHints(el); });
/* et juste avant le survol, pour tout ce qui a été ajouté entre-temps : pointerover arrive avant l'événement qu'écoute Foundry */
window.addEventListener("pointerover", ev => { const t = ev.target; if (!(t instanceof Element) || !inside(t)) return; stripHints(t); for (let e = t.parentElement; e && e !== document.body; e = e.parentElement) if (e.matches(SEL) && inside(e)) clear(e); }, { capture: true, passive: true });
