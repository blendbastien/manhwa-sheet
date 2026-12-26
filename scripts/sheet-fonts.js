/* Fiche 1.77 — POLICES DE LA FICHE, partie par partie et onglet par onglet.
 * Sans choix, rien n'est posé : chaque partie garde la police de son thème (« police d'origine »).
 * Rangé dans l'apparence de la fiche (drapeau « look ».fonts) ou dans celle de toutes les fiches (réglage monde « sheetLook ».fonts) : { clé: police }.
 * Clés : level, rank, aw, cst, origin, cls, scls, title, bag, slots, xp, menu, qa · r:<monnaie> · g:<jauge> · t:<onglet> (son nom et son contenu).
 * Le nom du personnage et « tous les noms d'onglets » gardent leurs anciennes clés (nameFont, tabFont). */
export const SHEET_FONTS = { "": "Police d'origine", exo: "Exo 2", josefin: "Josefin Sans", rajdhani: "Rajdhani", orbitron: "Orbitron", inter: "Inter", outfit: "Outfit", titillium: "Titillium Web", alegreya: "Alegreya Sans", mono: "Share Tech Mono",
  cinzel: "Cinzel", marcellus: "Marcellus", cormorant: "Cormorant Garamond", garamond: "EB Garamond", crimson: "Crimson", almendra: "Almendra", uncial: "Uncial Antiqua" };
export const FONT_GROUPS = [["Modernes", ["exo", "josefin", "rajdhani", "orbitron", "inter", "outfit", "titillium", "alegreya", "mono"]], ["Fantasy et classiques", ["cinzel", "marcellus", "cormorant", "garamond", "crimson", "almendra", "uncial"]]];
const CSS = { exo: "'Exo 2', sans-serif", josefin: "'Josefin Sans', sans-serif", rajdhani: "'Rajdhani', sans-serif", orbitron: "'Orbitron', sans-serif", inter: "'Inter', sans-serif", outfit: "'MSF Outfit', sans-serif", titillium: "'MSF Titillium', sans-serif", alegreya: "'MSF Alegreya', sans-serif", mono: "'Share Tech Mono', monospace",
  cinzel: "'Cinzel', serif", marcellus: "'MSF Marcellus', serif", cormorant: "'MSF Cormorant', serif", garamond: "'MSF Garamond', serif", crimson: "'MSF Crimson', serif", almendra: "'MSF Almendra', serif", uncial: "'MSF Uncial', serif" };
export const sheetFontCss = k => CSS[k] || "";
const q = s => globalThis.CSS?.escape ? globalThis.CSS.escape(s) : s;

/** parties réglables : [clé, libellé, sélecteur, sélecteur du texte principal (pour l'aperçu)] */
export function fontSpots(cfg) {
  return { head: [["level", "Niveau", ".ms-head .ms-lvchip", "b"], ["rank", "Rang", ".ms-head .ms-rankbox", "b"], ["aw", "Éveil", ".ms-head .ms-chip.aw", "b"], ["cst", "Constellation", ".ms-head .ms-chip.sp", "b"], ["origin", "Origine", ".ms-head .ms-chip.or", ".t"],
      ["cls", "Classe", ".ms-head .ms-chip.cl", "b"], ["scls", "Sous-classe", ".ms-head .ms-chip.scl", "b"], ["title", "Titre", ".ms-head .ms-chip.ti", "b"], ["bag", "Sac", ".ms-head .ms-bag", "b"], ["slots", "Places", ".ms-head .ms-chip.slots", "b"], ["menu", "Bouton MENU", ".ms-head .ms-menu-btn", "span"], ["qa", "Accès rapide", ".ms-qa", ".qa-lb b"]],
    count: [...(cfg.resources || []).filter(r => r.inHeader).map(r => [`r:${r.key}`, r.name, `.ms-head .ms-res:has([name="system.resources.${q(r.key)}"])`, "input"]), ...(cfg.gauges || []).map(g => [`g:${g.key}`, g.name, `.ms-head .ms-gauge[data-gauge="${q(g.key)}"]`, ".stg b, input"]), ["xp", "Expérience", ".ms-head .ms-xp", "input"]] };
}
/** pose les polices choisies sur la fiche ; onglet = son bouton et, s'il est ouvert, son contenu */
export function paintFonts(root, fonts, tab, cfg) {
  if (!root) return []; const used = new Set(); const put = (sel, k) => { const css = CSS[k]; if (!css) return; used.add(css); for (const e of root.querySelectorAll(sel)) { e.classList.add("fxf"); e.style.setProperty("--fx", css); } };
  if (!fonts || !Object.keys(fonts).length) return []; const S = fontSpots(cfg); for (const [k, , sel] of [...S.head, ...S.count]) put(sel, fonts[k]);
  for (const [k, v] of Object.entries(fonts)) if (k.startsWith("t:")) { const id = k.slice(2); put(`.ms-tabs [data-action="msTab"][data-tab="${q(id)}"]`, v); if (id === tab) put(".ms-mid > .ms-body", v); }
  return [...used];
}
/** ne garde que des polices connues */
export const cleanFonts = o => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k, v]) => v && CSS[v]));
