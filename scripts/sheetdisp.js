/* Manhwa Sheet 1.58 — AFFICHAGE D'UNE FICHE (bouton œil, MJ) : même D.A que le Centre du MJ.
 * Rail de catégories à gauche (Onglets, En-tête, Jauges, Monnaies & inventaire, Menu, Style), bandeau avec compteur,
 * tuiles à bascule, « Tout afficher / Tout masquer » par catégorie. Enregistre les drapeaux display, menuHide (fiche et joueurs),
 * sheetTheme et menuBtnTier. La clé « gauges » (toutes les jauges) n'existe plus : une tuile par jauge. */
import { SYS, esc, getConfig, THEMES, NEON_COLORS, OLD_NEON, MULTIVERS, mvOf, resolveTheme } from "./config.js";
import { menuCfg } from "./world.js";
import { keepScroll } from "./crop.js";
import { MENU_BTN_TIERS, firstTabDefault, sheetLookDefault, PORTRAIT_SIZES } from "./sheet-character.js";
import { SHEET_FONTS, FONT_GROUPS, sheetFontCss, fontSpots, cleanFonts } from "./sheet-fonts.js";
import { firstTabDefault as _ftd } from "./sheet-character.js";
const { ApplicationV2 } = foundry.applications.api;

/* 1.72 : la fenêtre devient « Paramètres » (roue crantée). Tout propriétaire de la fiche y règle l'apparence (catégorie Personnaliser) ;
 * le MJ y garde les éléments affichés ou masqués, et peut régler « Toutes les fiches » d'un coup (réglage par défaut du monde). */
const CATS = [
  { k: "perso", n: "Personnaliser", s: "Thème, portrait, ordre des onglets", i: "fa-sliders", c: "#7cc4ff", all: true },
  { k: "fonts", n: "Polices", s: "Chaque partie, chaque onglet", i: "fa-font", c: "#8ee6c8", all: true },
  { k: "tabs", n: "Onglets", s: "Ce que la fiche propose", i: "fa-folder-tree", c: "#38a8ff", all: true },
  { k: "head", n: "En-tête", s: "Niveau, XP, éveil, titre…", i: "fa-id-badge", c: "#b46bff", all: true },
  { k: "gauges", n: "Jauges", s: "Les jauges de ce monde", i: "fa-heart-pulse", c: "#ff5d6c", all: true },
  { k: "inv", n: "Monnaies & inventaire", s: "Chaque monnaie, sac, places, accès rapide", i: "fa-coins", c: "#ffc63d", all: true },
  { k: "menu", n: "Menu", s: "Icônes du Menu", i: "fa-bars", c: "#3ddc84" },
  { k: "style", n: "Bouton MENU", s: "Apparence du bouton MENU", i: "fa-wand-magic-sparkles", c: "#ff9ad5" }
];
const ELEMS = {
  tabs: [["background", "Background", "fa-book-open", "Le livre du personnage, en premier"], ["stats", "Statistiques", "fa-chart-simple", "Stats, points, jets"], ["identity", "Identité", "fa-id-card", "Infos personnelles, physique, famille…"], ["items", "Onglets d'objets", "fa-box-open", "Une catégorie d'objets par onglet"], ["equipped", "Équipé", "fa-user-shield", "Ce que le personnage porte sur lui"]],
  head: [["lv", "Niveau", "fa-angles-up", "Pastille du niveau"], ["xp", "Barre d'expérience", "fa-arrow-trend-up", "XP vers le niveau suivant"], ["aw", "Éveil", "fa-sun", "Stade d'éveil"], ["sp", "Constellation", "fa-star", "Constellation qui parraine"], ["or", "Origine", "fa-earth-asia", "Origine du personnage"], ["cl", "Classe & sous-classe", "fa-graduation-cap", "Pastilles de classe"], ["ti", "Titre", "fa-crown", "Titre(s) équipé(s)"], ["menu", "Bouton MENU", "fa-bars", "Accès au Menu du joueur"]],
  inv: [["bag", "Sac", "fa-sack-dollar", "Sac(s) équipé(s)"], ["slots", "Places", "fa-boxes-stacked", "Places d'équipement occupées"], ["qa", "Accès rapide", "fa-bolt", "Barre repliable des objets épinglés"]]
};
const ico = i => /^fa-/.test(String(i || "")) ? i : "fa-circle";

export class SheetDisplayApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = { classes: ["ms-sheet", "ms-progapp", "ms-dispapp"], position: { width: 980, height: 660 }, window: { resizable: true, icon: "fa-solid fa-gear" } };
  static open(actor) { const id = `ms-disp-${actor.id}`; const ex = foundry.applications.instances.get(id); if (ex) { ex.bringToFront(); return ex; } const a = new SheetDisplayApp({ id, actor }); a.render(true); return a; }
  constructor(opts) { super(opts); const a = this.actor = opts.actor; const disp = a.getFlag(SYS, "display") || {};
    this.cat = "perso"; this.dirty = false; this.gm = game.user.isGM; this.scope = "one";
    this.look = { ...(a.getFlag(SYS, "look") || {}) }; this.w = foundry.utils.deepClone(sheetLookDefault()); this.w.display ||= {}; try { this.wTheme = game.settings.get(SYS, "theme") || "solo-neon"; } catch (e) { this.wTheme = "solo-neon"; }
    this.d = {}; for (const [k, v] of Object.entries(disp)) if (v === false && k !== "gauges") this.d[k] = false;
    this.first = ["stats", "background"].includes(disp.firstTab) ? disp.firstTab : "";   /* 1.71 : "" = réglage général (toutes les fiches) */
    if (disp.gauges === false) for (const g of getConfig().gauges || []) this.d[`g:${g.key}`] = false;
    if (disp.res === false) { delete this.d.res; for (const r of getConfig().resources || []) this.d[`r:${r.key}`] = false; }   /* ancien « Monnaies (toutes) » */   /* ancien « Jauges (toutes) » */
    this.hideA = new Set(a.getFlag(SYS, "menuHide") || []);
    this.owners = game.users.filter(u => !u.isGM && a.testUserPermission(u, "OWNER"));
    this.hideU = Object.fromEntries(this.owners.map(u => [u.id, new Set(u.getFlag(SYS, "menuHide") || [])]));
    this.theme = a.getFlag(SYS, "sheetTheme") || ""; this.mbt = Number(a.getFlag(SYS, "menuBtnTier")) || 0; }
  get title() { return `Paramètres — ${this.actor.name}`; }
  get all() { return this.gm && this.scope === "all"; }
  D() { return this.all ? this.w.display : this.d; }       /* éléments masqués : de cette fiche, ou de toutes */
  LK() { return this.all ? this.w : this.look; }          /* apparence : de cette fiche, ou de toutes */
  cats() { return CATS.filter(c => c.k === "perso" || c.k === "fonts" || (this.gm && (!this.all || c.all))); }
  /* tous les onglets possibles d'une fiche, dans l'ordre habituel */
  tabList() { const cfg = getConfig(); const base = _ftd() === "stats" ? ["stats", "background"] : ["background", "stats"];
    const L = [...base.map(k => k === "stats" ? ["stats", "Statistiques", "fa-chart-simple"] : ["background", "Background", "fa-book-open"]), ["identity", "Identité", "fa-id-card"], ...(cfg.equipment?.enabled ? [["equipped", "Équipé", "fa-user-shield"]] : []), ...(cfg.items || []).map(r => [r.id, r.name, ico(r.icon)])];
    const ord = Array.isArray(this.LK().tabs) ? this.LK().tabs : []; if (!ord.length) return L; const rank = k => { const i = ord.indexOf(k); return i < 0 ? 1e6 : i; };
    return L.map((x, i) => [x, rank(x[0]), i]).sort((x, y) => x[1] - y[1] || x[2] - y[2]).map(x => x[0]); }
  /* éléments à bascule d'une catégorie : [clé d'état, libellé, icône, aide, couleur] */
  items(k) {
    if (k === "inv") return [...(getConfig().resources || []).filter(r => r.inHeader).map(r => [`d|r:${r.key}`, r.name, ico(r.icon), "Monnaie de l'en-tête", r.color]), ...(ELEMS.inv || []).map(([key, n, i, h]) => [`d|${key}`, n, i, h])];
    if (k === "gauges") return (getConfig().gauges || []).map(g => [`d|g:${g.key}`, g.name, ico(g.icon), g.abbr ? `Abrégée « ${g.abbr} »` : "Jauge", g.color]);
    if (k === "menu") { const tabs = (menuCfg().tabs || []).filter(t => t.on); return [...tabs.map(t => [`m|${t.key}`, t.name, ico(t.icon), "Cette fiche", t.color]), ...this.owners.flatMap(u => tabs.map(t => [`u|${u.id}|${t.key}`, t.name, ico(t.icon), u.name, t.color]))]; }
    return (ELEMS[k] || []).map(([key, n, i, h]) => [`d|${key}`, n, i, h]);
  }
  isOn(id) { const [kind, a, b] = id.split("|"); if (kind === "d") return this.D()[a] !== false; if (kind === "m") return !this.hideA.has(a); if (kind === "u") return !this.hideU[a]?.has(b); return true; }
  setOn(id, on) { const [kind, a, b] = id.split("|"); if (kind === "d") { if (on) delete this.D()[a]; else this.D()[a] = false; } else if (kind === "m") on ? this.hideA.delete(a) : this.hideA.add(a); else if (kind === "u") on ? this.hideU[a]?.delete(b) : this.hideU[a]?.add(b); this.dirty = true; }
  count(k) { const L = this.items(k); return [L.filter(x => this.isOn(x[0])).length, L.length]; }
  chip(l, v, c) { return `<span class="pg-chip"${c ? ` style="--cc:${c}"` : ""}><small>${l}</small><b>${v}</b></span>`; }
  panel(t, ic, body, { hint = "", c = "", extra = "" } = {}) { return `<section class="pg-panel"${c ? ` style="--pc:${c}"` : ""}><header><i class="fa-solid ${ic}"></i><b>${t}</b></header>${hint ? `<p class="pg-hint">${hint}</p>` : ""}${extra}${body}</section>`; }
  tile([id, n, i, h, c]) { return `<label class="pg-tile pg-ck"${c ? ` style="--pc:${esc(c)}"` : ""}><input type="checkbox" data-el="${esc(id)}"${this.isOn(id) ? " checked" : ""}><i class="fa-solid ${esc(i)}"></i><b>${esc(n)}</b><small>${esc(h || "")}</small></label>`; }
  themes() { const out = {}; const p = document.createElement("div"); p.className = "ms-sheet"; p.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:0;height:0"; document.body.append(p);
    try { for (const k of ["", ...Object.keys(THEMES).filter(x => x !== "neon" && !OLD_NEON[x] && !mvOf(x)), ...Object.keys(NEON_COLORS).map(x => `neon:${x}`)]) { const nk = k.startsWith("neon:") ? k.slice(5) : "";
        if (nk) { p.dataset.msTheme = "neon"; p.style.setProperty("--neon", NEON_COLORS[nk][1]); p.style.setProperty("--neon2", NEON_COLORS[nk][2]); } else { p.style.removeProperty("--neon"); p.style.removeProperty("--neon2"); if (k) p.dataset.msTheme = k; else delete p.dataset.msTheme; } const cs = getComputedStyle(p); const v = n => cs.getPropertyValue(n).trim(); out[k] = { bg: v("--ms-bg") || "#060a18", pn: v("--ms-panel") || "#0e1736", a: v("--ms-acc") || "#38a8ff", a2: v("--ms-acc2") || "#b46bff", tx: v("--ms-tx") || "#e6eeff", bd: v("--ms-bd2") || v("--ms-bd") || "#22325f" }; } }
    finally { p.remove(); } return out; }
  async _renderHTML() {
    const CL = this.cats(); if (!CL.some(c => c.k === this.cat)) this.cat = "perso"; const C = CL.find(c => c.k === this.cat) || CL[0];
    const cnt = k => { if (["style", "perso", "fonts"].includes(k)) return ""; const [o, t] = this.count(k); return t ? `${o}/${t}` : ""; };
    const scope = this.gm ? `<div class="sd-scope"><a data-scope="one" class="${this.all ? "" : "on"}"><i class="fa-solid fa-id-card"></i><span>Cette fiche</span></a><a data-scope="all" class="${this.all ? "on" : ""}"><i class="fa-solid fa-layer-group"></i><span>Toutes les fiches</span></a></div>` : "";
    const nav = scope + CL.map(c => `<a data-cat="${c.k}" class="${c.k === C.k ? "on" : ""}" style="--pc:${c.c}"><i class="fa-solid ${c.i}"></i><span><b>${c.n}</b><small>${c.s}</small></span>${cnt(c.k) ? `<em class="pg-cnt" data-cnt="${c.k}">${cnt(c.k)}</em>` : ""}</a>`).join("");
    let sum = "", acts = "", body = "";
    if (C.k === "perso") {
      const LK = this.LK(); const T = this.themes(); const sw = k => { const t = T[k] || T[""]; return `<span class="sd-sw" style="--bg:${t.bg};--pn:${t.pn};--a:${t.a};--a2:${t.a2};--tx:${t.tx};--bd:${t.bd}"><em></em><em></em><u>Aa</u></span>`; };
      /* valeur d'une tuile de thème : "" (comme toutes les fiches), "neon:<couleur>", ou la clé d'un autre thème */
      const tv = (key, neon) => { if (!key) return ""; if (mvOf(key)) return key; const r = resolveTheme(key, neon); return r.theme === "neon" ? `neon:${r.neon}` : r.theme; };
      const curTheme = this.all ? tv(this.wTheme, this.w.neon) : tv(this.theme, this.look.neon); const wTv = tv(this.wTheme, this.w.neon);
      const tName = v => v.startsWith("neon:") ? `Néon ${NEON_COLORS[v.slice(5)]?.[0].toLowerCase() || ""}` : (THEMES[v]?.split(/\s[—(]/)[0] || "");
      const auto = this.all ? [] : [["", "Comme toutes les fiches", tName(wTv)]];
      const neons = Object.entries(NEON_COLORS).map(([k, [n]]) => [`neon:${k}`, n, "Néon"]);
      const others = Object.entries(THEMES).filter(([k]) => k !== "neon" && !OLD_NEON[k] && !mvOf(k)).map(([k, n]) => [k, n.split(/\s[—(]/)[0], (n.match(/[—(]\s*([^)]*)\)?$/) || [])[1] || ""]);
      const univ = Object.entries(MULTIVERS).map(([k, v]) => [`mv-${k}`, v.n, v.s]);
      const tile = ([k, n, h]) => `<label class="pg-tile pg-ck sd-th"${mvOf(k || wTv) ? ` data-mv-theme="${esc(mvOf(k || wTv))}"` : ""}><input type="radio" name="sd-theme" value="${esc(k)}"${curTheme === k ? " checked" : ""}>${sw(k || wTv)}<b>${esc(n)}</b><small>${esc(h)}</small></label>`;
      const gen = (v, lab) => this.all ? [] : [["", "Comme toutes les fiches", lab(v)]]; const wd = this.w;
      const sizes = [...gen(wd.pw, v => PORTRAIT_SIZES[v]?.[0] || "Moyen"), ...Object.entries(PORTRAIT_SIZES).map(([k, [n, px]]) => [k, n, `${px} px`])];
      const shapes = [...gen(wd.shape, v => v === "square" ? "Carré" : v === "rect" ? "Portrait" : "Réglage du monde"), ["rect", "Portrait", "Plus haut que large"], ["square", "Carré", "Aussi haut que large"]];
      const tabs = this.tabList(); const custom = Array.isArray(LK.tabs) && LK.tabs.length;
      sum = this.chip("Réglage", this.all ? "Toutes les fiches" : "Cette fiche", this.all ? "#ffc63d" : "#7cc4ff");
      const LKbg = LK.bg || ""; const dim = Number(LK.bgDim) || 55;
      body = this.panel(this.all ? "Thème de toutes les fiches" : "Thème de cette fiche", "fa-palette", `${auto.length ? `<div class="pg-tiles sd-themes">${auto.map(tile).join("")}</div>` : ""}<div class="sd-sub">Néon : choisis la couleur</div><div class="pg-tiles sd-themes sd-neons">${neons.map(tile).join("")}</div><div class="sd-sub">Multivers : un univers complet, avec son décor</div><div class="pg-tiles sd-themes sd-mvs">${univ.map(tile).join("")}</div><div class="sd-sub">Autres thèmes</div><div class="pg-tiles sd-themes">${others.map(tile).join("")}</div>`, { hint: "Le thème change les couleurs et le décor, jamais la disposition." })
        + this.panel("Image de fond", "fa-image", `<div class="sd-bg"><input type="text" name="sd-bg" value="${esc(LKbg)}" placeholder="${this.all ? "Aucune image : le fond du thème" : "Vide : comme toutes les fiches"}"><button type="button" data-sd="pickbg"><i class="fa-solid fa-folder-open"></i> Choisir</button>${LKbg ? `<button type="button" data-sd="clearbg"><i class="fa-solid fa-xmark"></i> Retirer</button>` : ""}</div><label class="sd-dim"><span>Assombrir l'image</span><input type="range" name="sd-bgdim" min="0" max="90" step="5" value="${dim}"><output>${dim} %</output></label>`, { hint: "Une image derrière toute la fiche, à la place du fond du thème. Assombris-la assez pour que le texte reste lisible." })
        + this.panel("Portrait", "fa-image-portrait", `<div class="sd-sub">Taille</div><div class="pg-tiles sd-pws">${sizes.map(([k, n, h]) => `<label class="pg-tile pg-ck"><input type="radio" name="sd-pw" value="${k}"${(LK.pw || "") === k ? " checked" : ""}><i class="fa-solid fa-image-portrait" style="font-size:${k ? 10 + (PORTRAIT_SIZES[k][1] - 110) / 13 : 14}px"></i><b>${esc(n)}</b><small>${esc(h)}</small></label>`).join("")}</div><div class="sd-sub">Forme</div><div class="pg-tiles">${shapes.map(([k, n, h]) => `<label class="pg-tile pg-ck"><input type="radio" name="sd-shape" value="${k}"${(LK.shape || "") === k ? " checked" : ""}><i class="fa-solid ${k === "square" ? "fa-square" : k === "rect" ? "fa-image-portrait" : "fa-layer-group"}"></i><b>${esc(n)}</b><small>${esc(h)}</small></label>`).join("")}</div>`)
        + this.panel("Ordre des onglets", "fa-arrows-up-down", `<ol class="sd-order">${tabs.map(([k, n, i], x) => `<li draggable="true" data-k="${esc(k)}"><i class="fa-solid fa-grip-vertical grip"></i><i class="fa-solid ${esc(i)}"></i><b>${esc(n)}</b><a data-ord="up" data-k="${esc(k)}"${x ? "" : ' class="off"'}><i class="fa-solid fa-chevron-up"></i></a><a data-ord="down" data-k="${esc(k)}"${x < tabs.length - 1 ? "" : ' class="off"'}><i class="fa-solid fa-chevron-down"></i></a></li>`).join("")}</ol>`, { hint: "Fais glisser un onglet, ou utilise les flèches. Le premier de la liste est celui qui s'ouvre avec la fiche.", extra: custom ? `<a class="pg-add sd-ordreset" data-ord="reset"><i class="fa-solid fa-rotate-left"></i> ${this.all ? "Ordre habituel" : "Comme toutes les fiches"}</a>` : "" })
        + (this.all ? this.panel("Remettre toutes les fiches sur ce réglage", "fa-layer-group", `<a class="pg-add" data-sd="applyall"><i class="fa-solid fa-layer-group"></i> Effacer les réglages propres de chaque fiche</a>`, { hint: "Chaque fiche suit le réglage ci-dessus tant qu'elle n'a pas le sien. Ce bouton efface le thème, le portrait, les polices et l'ordre des onglets choisis fiche par fiche. Une copie de sécurité est faite avant." }) : "");
    } else if (C.k === "fonts") { sum = `<span data-fsum>${this.fontSum()}</span>`; acts = `<div class="sd-acts"><a class="pg-add" data-sd="fontreset"><i class="fa-solid fa-rotate-left"></i> Polices d'origine partout</a></div>`; body = this.fontPage();
    } else if (C.k === "style") {
      const T = this.themes(); const sw = k => { const t = T[k] || T[""]; return `<span class="sd-sw" style="--bg:${t.bg};--pn:${t.pn};--a:${t.a};--a2:${t.a2};--tx:${t.tx};--bd:${t.bd}"><em></em><em></em><u>Aa</u></span>`; };
      const th = [["", "Automatique", "Thème du monde"], ...Object.entries(THEMES).map(([k, n]) => [k, n.split(/\s[—(]/)[0], (n.match(/[—(]\s*([^)]*)\)?$/) || [])[1] || ""])];
      sum = this.chip("Bouton MENU", this.mbt ? `Palier ${this.mbt}` : "Auto");
      body = ""
        + this.panel("Bouton MENU de cette fiche", "fa-wand-magic-sparkles", `<div class="pg-tiles sd-mbts">${MENU_BTN_TIERS.map((n, i) => `<label class="pg-tile pg-ck sd-mb"><input type="radio" name="sd-mbt" value="${i}"${this.mbt === i ? " checked" : ""}><span class="sd-mbp">${i ? `<span class="ms-menu-btn mbt mb-t${i}"><i class="fa-solid fa-bars"></i><span>MENU</span>${i >= 5 ? `<em class="sp"></em><em class="sp s2"></em><em class="sp s3"></em>` : ""}</span>` : `<i class="fa-solid fa-arrows-rotate"></i>`}</span><b>${esc(n.split(" — ")[0])}</b><small>${esc(n.split(" — ")[1] || "1-9, 10-29, 30-59, 60-99, 100+")}</small></label>`).join("")}</div>`, { hint: "Automatique : le bouton monte de palier avec le niveau du personnage." });
    } else {
      const [o, t] = this.count(C.k);
      sum = `<span data-sum>${this.chip("Visibles", `${o} / ${t}`, o === t ? "#3ddc84" : o ? "#ffc63d" : "#ff5d6c")}</span>`;
      acts = t ? `<div class="sd-acts"><a class="pg-add" data-all="1"><i class="fa-solid fa-eye"></i> Tout afficher</a><a class="pg-add" data-all="0"><i class="fa-solid fa-eye-slash"></i> Tout masquer</a></div>` : "";
      const L = this.items(C.k);
      if (C.k === "menu") { const tabs = L.filter(x => x[0].startsWith("m|"));
        body = this.panel("Icônes du Menu pour cette fiche", "fa-id-card", `<div class="pg-tiles">${tabs.map(x => this.tile(x)).join("") || `<p class="pg-hint">Aucun onglet actif dans le Menu.</p>`}</div>`, { hint: "Masquées pour les joueurs quand ils ouvrent le Menu depuis cette fiche. Le MJ garde l'accès à tout." })
          + this.owners.map(u => this.panel(`Pour le joueur ${esc(u.name)} <small class="sd-sm">toutes ses fiches</small>`, "fa-user", `<div class="pg-tiles">${L.filter(x => x[0].startsWith(`u|${u.id}|`)).map(x => this.tile(x)).join("")}</div>`, { c: (u.color?.css ?? String(u.color || "")) || "" })).join(""); }
      else if (C.k === "gauges") body = this.panel("Jauges affichées", "fa-heart-pulse", L.length ? `<div class="pg-tiles">${L.map(x => this.tile(x)).join("")}</div>` : `<p class="pg-hint">Aucune jauge dans la configuration de ce monde.</p>`, { hint: "Seulement les jauges de ce monde, chacune avec sa couleur." });
      else body = (C.k === "tabs" && !this.all ? this.panel("Onglet en premier", "fa-arrow-up-1-9", `<div class="pg-tiles">${[["", "Réglage général", "fa-globe", `Comme toutes les fiches : ${firstTabDefault() === "stats" ? "Statistiques" : "Background"} en premier`], ["background", "Background en premier", "fa-book-open", "Le livre ouvre la fiche, puis Statistiques"], ["stats", "Statistiques en premier", "fa-chart-simple", "Les stats ouvrent la fiche, puis Background"]].map(([k, n, i, h]) => `<label class="pg-tile pg-ck"><input type="radio" name="sd-first" value="${k}"${this.first === k ? " checked" : ""}><i class="fa-solid ${i}"></i><b>${n}</b><small>${h}</small></label>`).join("")}</div>`, { hint: "Ordre des premiers onglets et onglet affiché à l'ouverture de la fiche.", extra: game.user.isGM ? `<label class="sd-firstall"><i class="fa-solid fa-globe"></i><span>Réglage général (toutes les fiches)</span><select name="sd-firstall"><option value="background"${firstTabDefault() !== "stats" ? " selected" : ""}>Background en premier</option><option value="stats"${firstTabDefault() === "stats" ? " selected" : ""}>Statistiques en premier</option></select></label>` : "" }) : "") + this.panel(C.n, C.i, `<div class="pg-tiles">${L.map(x => this.tile(x)).join("")}</div>`, { hint: C.k === "tabs" ? "Un onglet masqué disparaît de la barre d'onglets pour tout le monde." : C.k === "inv" ? "Chaque monnaie de l'en-tête se masque à part. « Accès rapide » : la barre d'objets épinglés en haut de la fiche." : "Masqué pour tout le monde sur cette fiche." });
    }
    return `<div class="pg-root" style="--pc:${C.c}"><nav class="pg-rail"><div class="pg-brand"><i class="fa-solid fa-gear"></i><b>PARAMÈTRES</b><small>${esc(this.all ? "TOUTES LES FICHES" : this.actor.name.toUpperCase())}</small></div>${nav}</nav>
      <section class="pg-body"><header class="pg-band"><i class="fa-solid ${C.i}"></i><div><small>${esc(C.s)}</small><h2>${esc(C.n)}</h2></div><div class="pg-sum">${sum}</div>${acts}</header><div class="pg-page">${body}</div></section>
      <footer class="pg-foot sd-foot"><span class="${this.dirty ? "dirty" : ""}">${this.dirty ? "● Modifications non enregistrées" : "✓ À jour"}</span><span class="grow"></span><button type="button" data-sd="cancel"><i class="fa-solid fa-xmark"></i> Fermer</button><button type="button" data-sd="save" class="primary"><i class="fa-solid fa-check"></i> Enregistrer</button></footer></div>`;
  }
  _replaceHTML(r, el) { keepScroll(el, () => { el.innerHTML = r; }); }
  _onFirstRender() {
    const el = this.element;
    el.addEventListener("click", ev => {
      const c = ev.target.closest(".pg-rail a[data-cat]"); if (c) { this.cat = c.dataset.cat; this.render(); return; }
      const sc = ev.target.closest(".sd-scope a[data-scope]"); if (sc && this.gm) { this.scope = sc.dataset.scope; this.render(); return; }
      const od = ev.target.closest("[data-ord]"); if (od) { ev.preventDefault(); const LK = this.LK();
        if (od.dataset.ord === "reset") LK.tabs = []; else { const L = this.tabList().map(x => x[0]); const i = L.indexOf(od.dataset.k), j = i + (od.dataset.ord === "up" ? -1 : 1); if (i < 0 || j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; LK.tabs = L; }
        this.dirty = true; this.render(); return; }
      const all = ev.target.closest("[data-all]"); if (all) { for (const x of this.items(this.cat)) this.setOn(x[0], all.dataset.all === "1"); this.render(); return; }
      const b = ev.target.closest("[data-sd]"); if (b) { if (b.dataset.sd === "save") this.save(); else if (b.dataset.sd === "applyall") this.applyAll();
        else if (b.dataset.sd === "pickbg") new (foundry.applications.apps.FilePicker.implementation)({ type: "image", current: this.LK().bg || "", callback: p => { this.LK().bg = p; if (!this.LK().bgDim) this.LK().bgDim = 55; this.dirty = true; this.render(); } }).render(true);
        else if (b.dataset.sd === "fontreset") { const L = this.LK(); L.nameFont = ""; L.tabFont = ""; L.fonts = {}; this.dirty = true; this.render(); }
        else if (b.dataset.sd === "clearbg") { this.LK().bg = ""; this.dirty = true; this.render(); }
        else this.close(); }
    });
    /* glisser un onglet dans la liste d'ordre */
    el.addEventListener("dragstart", ev => { const li = ev.target.closest?.(".sd-order li"); if (!li) return; this._drag = li.dataset.k; ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", li.dataset.k); });
    el.addEventListener("dragover", ev => { if (this._drag && ev.target.closest?.(".sd-order li")) ev.preventDefault(); });
    el.addEventListener("drop", ev => { const li = ev.target.closest?.(".sd-order li"); const k = this._drag; this._drag = null; if (!li || !k || li.dataset.k === k) return; ev.preventDefault();
      const L = this.tabList().map(x => x[0]).filter(x => x !== k); const r = li.getBoundingClientRect(); const at = L.indexOf(li.dataset.k) + (ev.clientY > r.top + r.height / 2 ? 1 : 0); L.splice(at, 0, k); this.LK().tabs = L; this.dirty = true; this.render(); });
    el.addEventListener("change", ev => { const t = ev.target;
      if (t.dataset.el) this.setOn(t.dataset.el, t.checked);
      else if (t.name === "sd-theme") { const v = t.value; const neon = v.startsWith("neon:") ? v.slice(5) : ""; const key = neon ? "neon" : v;
        if (this.all) { this.wTheme = key || this.wTheme; if (neon) this.w.neon = neon; } else { this.theme = key; if (neon) this.look.neon = neon; else delete this.look.neon; } this.dirty = true; }
      else if (t.name === "sd-bg") { this.LK().bg = t.value.trim(); this.dirty = true; }
      else if (t.name === "sd-bgdim") { this.LK().bgDim = Number(t.value) || 0; this.dirty = true; const o = t.parentElement.querySelector("output"); if (o) o.textContent = `${t.value} %`; }
      else if (t.name === "sd-pw") { this.LK().pw = t.value; this.dirty = true; }
      else if (t.name === "sd-shape") { this.LK().shape = t.value; this.dirty = true; }
      else if (t.dataset.font) { const k = t.dataset.font, L = this.LK(); if (k === "nameFont" || k === "tabFont") L[k] = t.value; else { L.fonts = { ...(L.fonts || {}) }; if (t.value) L.fonts[k] = t.value; else delete L.fonts[k]; } this.dirty = true; const pv = t.parentElement.querySelector(".sd-fprev"); if (pv) pv.style.fontFamily = sheetFontCss(t.value) || pv.dataset.base || ""; t.parentElement.classList.toggle("set", !!t.value); const n = this.element.querySelector("[data-fsum]"); if (n) n.innerHTML = this.fontSum(); }
      else if (t.name === "sd-mbt") { this.mbt = Number(t.value) || 0; this.dirty = true; }
      else if (t.name === "sd-first") { this.first = t.value; this.dirty = true; }
      else if (t.name === "sd-firstall") { game.settings.set(SYS, "firstTabDefault", t.value).then(() => this.render()); return; }
      else return;
      this.live(); });
  }
  /* ── 1.77 : polices, une ligne par partie de la fiche et par onglet ── */
  fontSum() { const L = this.LK(); const n = Object.keys(cleanFonts(L.fonts)).length + (L.nameFont ? 1 : 0) + (L.tabFont ? 1 : 0); return this.chip("Polices changées", n || "aucune", n ? "#8ee6c8" : ""); }
  fontPage() { const L = this.LK(), F = cleanFonts(L.fonts), W = this.w, cfg = getConfig(), S = fontSpots(cfg), sheet = this.actor.sheet?.rendered ? this.actor.sheet.element : null;
    /* police d'origine lue sur la fiche ouverte : le nom et l'aperçu montrent la vraie police de cette partie */
    const base = (sel, sub) => { const e = sheet?.querySelector(sel); if (!e || e.classList.contains("fxf")) return ""; return getComputedStyle((sub && e.querySelector(sub)) || e).fontFamily || ""; }; const first = f => (f.split(",")[0] || "").replace(/["']/g, "").replace(/^MSF? /, "").trim();
    const row = (k, n, cur, wd, b, txt) => { const def = this.all || !wd ? `Police d'origine${b ? ` (${first(b)})` : ""}` : `Comme toutes les fiches (${SHEET_FONTS[wd]})`; const bf = (!this.all && sheetFontCss(wd)) || b;
      return `<label class="${cur ? "set" : ""}"><span>${esc(n)}</span><select data-font="${esc(k)}"><option value="">${esc(def)}</option>${FONT_GROUPS.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(x => `<option value="${x}"${cur === x ? " selected" : ""} style="font-family:${esc(sheetFontCss(x))}">${esc(SHEET_FONTS[x])}</option>`).join("")}</optgroup>`).join("")}</select><span class="sd-fprev" data-base="${esc(bf)}" style="font-family:${esc(sheetFontCss(cur) || bf)}">${esc(txt)}</span></label>`; };
    const text = (sel, sub, n) => { const e = sheet?.querySelector(sel), x = e && ((sub && e.querySelector(sub)) || e); const v = x ? (x.value ?? x.innerText ?? x.textContent) : ""; return String(v || "").trim().split("\n")[0].slice(0, 28) || n; };
    const spots = l => `<div class="sd-fonts">${l.map(([k, n, sel, sub]) => row(k, n, F[k], cleanFonts(W.fonts)[k], base(sel, sub), text(sel, sub, n))).join("")}</div>`;
    const wf = cleanFonts(W.fonts);
    return this.panel("En-tête", "fa-id-badge", `<div class="sd-fonts">${row("nameFont", "Nom du personnage", L.nameFont, this.all ? "" : W.nameFont, sheet?.querySelector(".ms-wrap.nf") ? "" : base(".ms-name"), this.actor.name)}</div>${spots(S.head)}`)
      + this.panel("Monnaies, jauges et expérience", "fa-coins", spots(S.count))
      + this.panel("Onglets", "fa-folder-tree", `<div class="sd-fonts">${row("tabFont", "Tous les noms d'onglets", L.tabFont, this.all ? "" : W.tabFont, sheet?.querySelector(".ms-wrap.tf") ? "" : base(".ms-tabs a"), "STATISTIQUES · OBJETS")}${this.tabList().map(([id, n]) => row(`t:${id}`, n, F[`t:${id}`], wf[`t:${id}`], "", n)).join("")}</div>`, { hint: "La police d'un onglet s'applique à son nom et à tout son contenu. Dans le Background, les textes dont tu as choisi la police dans l'éditeur gardent la leur." }); }
  /* compteurs et pied mis à jour sans tout redessiner */
  live() { const el = this.element; for (const c of CATS) { const e = el.querySelector(`[data-cnt="${c.k}"]`); if (e) { const [o, t] = this.count(c.k); e.textContent = `${o}/${t}`; } }
    const s = el.querySelector("[data-sum]"); if (s) { const [o, t] = this.count(this.cat); s.innerHTML = this.chip("Visibles", `${o} / ${t}`, o === t ? "#3ddc84" : o ? "#ffc63d" : "#ff5d6c"); }
    const f = el.querySelector(".sd-foot > span"); if (f) { f.className = "dirty"; f.textContent = "● Modifications non enregistrées"; } }
  /* apparence nettoyée : seules les valeurs choisies sont gardées */
  cleanLook(o) { const out = {}; if (Array.isArray(o.tabs) && o.tabs.length) out.tabs = o.tabs.filter(k => typeof k === "string"); for (const k of ["nameFont", "tabFont"]) if (o[k] && SHEET_FONTS[o[k]]) out[k] = o[k]; const fx = cleanFonts(o.fonts); if (Object.keys(fx).length) out.fonts = fx; if (PORTRAIT_SIZES[o.pw]) out.pw = o.pw; if (["rect", "square"].includes(o.shape)) out.shape = o.shape;
    if (NEON_COLORS[o.neon]) out.neon = o.neon; if (o.bg && typeof o.bg === "string") { out.bg = o.bg; out.bgDim = Math.max(0, Math.min(90, Number(o.bgDim) || 0)); } return out; }
  async save() { const a = this.actor;
    if (this.gm) {
      /* toutes les fiches : réglage par défaut du monde + thème du monde */
      const w = this.cleanLook(this.w); const hid = {}; for (const [k, v] of Object.entries(this.w.display || {})) if (v === false) hid[k] = false; if (Object.keys(hid).length) w.display = hid;
      if (JSON.stringify(w) !== JSON.stringify(sheetLookDefault())) await game.settings.set(SYS, "sheetLook", w);
      if (THEMES[this.wTheme] && game.settings.get(SYS, "theme") !== this.wTheme) await game.settings.set(SYS, "theme", this.wTheme);
      /* cette fiche : éléments affichés, Menu, bouton MENU */
      await a.update({ [`flags.${SYS}.-=display`]: null });
      await a.update({ [`flags.${SYS}.display`]: { ...this.d, ...(this.first ? { firstTab: this.first } : {}) }, [`flags.${SYS}.menuHide`]: [...this.hideA], [`flags.${SYS}.menuBtnTier`]: this.mbt });
      for (const u of this.owners) await u.setFlag(SYS, "menuHide", [...(this.hideU[u.id] || [])]);
    }
    /* cette fiche : apparence (tout propriétaire) */
    await a.update({ [`flags.${SYS}.-=look`]: null });
    await a.update({ [`flags.${SYS}.look`]: this.cleanLook(this.look), [`flags.${SYS}.sheetTheme`]: this.theme });
    this.dirty = false; ui.notifications.info(`Paramètres de ${a.name} enregistrés.`); this.close(); }
  /* MJ : toutes les fiches reviennent au réglage par défaut (thème, portrait, polices, ordre des onglets) ; copie de sécurité avant */
  async applyAll() { if (!this.gm) return;
    const list = game.actors.filter(x => ["character", "npc"].includes(x.type) && (x.getFlag(SYS, "sheetTheme") || Object.keys(x.getFlag(SYS, "look") || {}).length));
    if (!list.length) return ui.notifications.info("Aucune fiche n'a de réglage propre : elles suivent déjà toutes le réglage par défaut.");
    const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: "Remettre toutes les fiches sur le réglage par défaut" }, content: `<p><b>${list.length}</b> fiche${list.length > 1 ? "s ont" : " a"} un réglage propre (thème, portrait, polices ou ordre des onglets) :</p><p style="max-height:160px;overflow:auto">${list.map(x => esc(x.name)).join(", ")}</p><p>Ces réglages seront effacés et ces fiches suivront le réglage par défaut. Les éléments masqués fiche par fiche ne changent pas. Une copie de sécurité est faite avant.</p>`, rejectClose: false }).catch(() => false);
    if (!ok) return;
    try { await globalThis.MANHWA?.safeguard?.snapshot?.("Paramètres des fiches : retour au réglage par défaut"); } catch (e) { console.warn(SYS, e); }
    for (const x of list) await x.update({ [`flags.${SYS}.-=look`]: null, [`flags.${SYS}.sheetTheme`]: "" });
    this.look = {}; this.theme = ""; ui.notifications.info(`${list.length} fiche${list.length > 1 ? "s remises" : " remise"} sur le réglage par défaut.`); this.render(); }
}
