/* Manhwa Sheet — GM configuration apps (Configure Settings → Manhwa Sheet) */
import { choiceRule, searchKey } from "./sheet-choices.js";
import { cstData } from "./wiki.js";
import { info as originInfo, pick as pickOrigin } from "./places.js";
import { RES_LOOKS, SIZE_PRESETS } from "./config.js";
const preset = (path, cur, list) => { const has = list.some(o => String(o[0]) === String(cur)); return `<select data-path="${path}">${list.map(o => `<option value="${o[0]}"${String(o[0]) === String(cur) ? " selected" : ""}>${o[1]}</option>`).join("")}${has ? "" : `<option value="${esc(cur)}" selected>Personnalisé (${esc(cur)})</option>`}</select>`; };
import { SYS, esc, uid, getConfig, setConfig, DEFAULT_CONFIG, ITEM_FIELDS, ICONS, AWAKENING_ANIMS, costOfStep, costBetween, flattenTree, xpNeeded, xpBetween, XP_CURVES, STAT_CURVES, statCurveOf } from "./config.js";
import { listBackups, backupConfig, restoreBackup, CURRENT } from "./migrate.js";
import { safeHTML, snapshot, restoreDialog } from "./safeguard.js";
import { POS } from "./sheet-character.js";
import { descCell } from "./rich.js";
import { keepScroll } from "./crop.js";
/* texte d'exemple pour l'aperçu des bulles de description */
const DESC_SAMPLE = `<h3>Pouvoir éveillé</h3><p>Le porteur canalise le vent des plaines d'Éos. Chaque frappe libère une rafale tranchante qui repousse les ennemis proches. La puissance augmente avec le rang du personnage.</p><h3>Coût</h3><ul><li>10 points de mana par utilisation</li><li>Une recharge de deux tours</li><li>Interdit en zone sacrée</li></ul><h3>Limites</h3><p>${"Le vent obéit mal sous la pluie et dans les espaces clos, où sa portée est réduite de moitié. ".repeat(4)}</p><h3>Note du MJ</h3><p>Motlongsansespacepourverifierlacoupure${"A".repeat(120)}</p>`;
const { ApplicationV2 } = foundry.applications.api; const DialogV2 = foundry.applications.api.DialogV2;
const slug = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || uid();
const fmt = n => new Intl.NumberFormat("fr-FR").format(Number(n) || 0);
const inp = (path, v, type = "text", extra = "") => `<input type="${type}" data-path="${path}" value="${esc(v ?? "")}" ${extra}>`;
const chk = (path, v, label) => `<label class="ms-toggle"><input type="checkbox" data-path="${path}"${v ? " checked" : ""}><i></i>${label ? `<span>${label}</span>` : ""}</label>`;
const STAGE_OPTS = () => [["", "Auto (d'après la jauge)"], ...Object.entries(MANHWA.STAGE_PRESETS || {}).map(([k, p]) => [k, p.name]), ["custom", "Personnalisé"]];
const stageCfg = (g, i) => { const cur = g.stagePreset || ""; const labels = MANHWA.gaugeStages ? MANHWA.gaugeStages(g) : []; return `<label class="ms-f inline"><span>Termes</span><select data-path="gauges.${i}.stagePreset">${STAGE_OPTS().map(o => `<option value="${o[0]}"${cur === o[0] ? " selected" : ""}>${o[1]}</option>`).join("")}</select></label>${cur === "custom" ? `<label class="grow">Stades, du pire au meilleur, un par ligne<textarea data-path="gauges.${i}.stages" data-lines="1" rows="3">${esc(labels.join("\n"))}</textarea></label>` : `<em class="ex ms-stage-prev">${esc(labels.join(" · "))}</em>`}`; };
const iconBtn = (path, v) => `<a class="ms-iconbtn" data-act="pickIcon" data-path="${path}" title="Choisir une icône"><i class="fa-solid ${esc(v || "fa-star")}"></i><small>${esc((v || "").replace(/^fa-/, ""))}</small></a>`;
const color = (path, v) => `<input type="color" data-path="${path}" value="${esc(v || "#38a8ff")}">`;
const rowBtns = (list, i, n) => `<span class="ms-rb"><a data-act="up" data-list="${list}" data-i="${i}" ${i === 0 ? "class='off'" : ""}><i class="fa-solid fa-chevron-up"></i></a><a data-act="down" data-list="${list}" data-i="${i}" ${i === n - 1 ? "class='off'" : ""}><i class="fa-solid fa-chevron-down"></i></a><a data-act="del" data-list="${list}" data-i="${i}" class="danger"><i class="fa-solid fa-xmark"></i></a></span>`;

/* Le MJ prépare ses offres dans la copie de travail de la configuration.
 * Les identifiants retirés du catalogue restent cochés et identifiables. */
function choiceConfig(cfg) {
  const block = (field, icon, name) => {
    const rule = choiceRule(cfg, field), path = `sheetChoices.${field}`;
    return `<section class="mcx-policy">
      <label class="ms-f"><span><i class="fa-solid ${icon}"></i> ${name}</span>
        ${preset(path + ".mode", rule.mode, [["free", "Libre"], ["list", "Sélection du MJ"], ["draw", "Tirage par personnage"]])}</label>
      ${rule.mode === "draw" ? `<label class="ms-f"><span>Nombre de propositions</span>${inp(path + ".limit", rule.limit, "number", 'min="1" step="1"')}</label>
        <p class="hint">Tirage stable parmi les ${field === "origin" ? "origines configurées ci-dessous" : "constellations révélées au joueur"}. Rouvrir la fiche conserve le même tirage.</p>` : ""}
      ${rule.mode === "list" ? `<button type="button" data-act="choiceList" data-field="${field}"><i class="fa-solid fa-list-check"></i> Sélectionner · ${rule.ids.length}</button>
        ${field === "origin" && game.modules.get("carte-stellaire-manhwa")?.active ? '<button type="button" data-act="choiceMap"><i class="fa-solid fa-hurricane"></i> Ajouter un lieu de la carte</button>' : ""}
        <p class="hint">${rule.ids.length ? "Seules les entrées cochées peuvent être proposées." : "Aucune proposition tant que la liste est vide."}</p>` : ""}
    </section>`;
  };
  return `<div class="ms-cfg-sec"><h3>Choix des joueurs</h3>
    <p class="hint">Les restrictions s’appliquent aux nouveaux choix sur les fiches. Le MJ garde tout le catalogue. Chaque constellation doit aussi être révélée au joueur dans le registre.</p>
    <div class="ms-grid2">${block("sponsor", "fa-star", "Constellation")}${block("origin", "fa-earth-asia", "Origine")}</div></div>`;
}

async function editChoiceList(cfg, field) {
  const cst = field === "sponsor", selected = new Set(choiceRule(cfg, field).ids);
  let entries;
  if (cst) {
    const D = await cstData();
    const cats = new Map(D.cats.map(c => [c.id, c.nom]));
    entries = D.list.map(d => ({ id: d.id, name: d.nom, sub: [cats.get(d.c), d.m].filter(Boolean).join(" · ") }));
  } else entries = cfg.origins.map(o => ({ id: o.key, name: o.name, sub: "Monde" }));
  const present = new Set(entries.map(o => o.id));
  for (const id of selected) if (!present.has(id)) {
    const place = !cst && id.startsWith("@") && originInfo(id);
    entries.push({ id, name: place ? place.name : id, sub: place ? "Carte Stellaire" : "Hors catalogue" });
  }
  entries.sort((a, b) => Number(selected.has(b.id)) - Number(selected.has(a.id)) || a.name.localeCompare(b.name, "fr"));
  const rows = entries.map(x => `<label><input type="checkbox" name="choice" value="${esc(x.id)}"${selected.has(x.id) ? " checked" : ""}><span>${esc(x.name)}<small>${esc(x.sub)}</small></span></label>`);
  return DialogV2.prompt({
    window: { title: cst ? "Proposer des constellations" : "Proposer des origines" },
    classes: ["ms-dialog"], position: { width: Math.min(540, innerWidth - 24) }, rejectClose: false,
    content: `<div class="mcx-choose"><input type="search" aria-label="Rechercher" placeholder="Rechercher…" autocomplete="off">
      <output></output><div class="mcx-list">${rows.join("") || "Aucune entrée disponible."}</div></div>`,
    ok: { label: "Appliquer", icon: "fa-solid fa-check", callback: (ev, btn) =>
      [...btn.form.querySelectorAll('input[name="choice"]:checked')].map(e => e.value) },
    render: (ev, dlg) => {
      const root = (dlg.element ?? dlg).querySelector(".mcx-choose");
      const labels = [...root.querySelectorAll("label")].map(el => [el, searchKey(el.textContent)]);
      const count = () => { root.querySelector("output").textContent = `${root.querySelectorAll("input:checked").length} / ${labels.length}`; };
      root.addEventListener("change", count);
      root.querySelector("input[type=search]").addEventListener("input", e => {
        const q = searchKey(e.target.value);
        for (const [el, key] of labels) el.hidden = !key.includes(q);
      });
      count();
    }
  });
}

/* deux fenêtres de configuration écrivent le même réglage : chacune n'enregistre que ce qui lui appartient (l'autre fenêtre ouverte en même temps ne l'écrase pas) */
const PROG_OWNS = ["progression", "xp.costMode", "xp.simple", "xp.formula", "xp.tiers", "xp.manual", "xp.maxLevel", "xp.curve", "xp.curveBase"];
class BaseConfigApp extends ApplicationV2 {
  static merged(cfg) { const fresh = getConfig(true); const out = foundry.utils.deepClone(cfg); for (const p of PROG_OWNS) foundry.utils.setProperty(out, p, foundry.utils.deepClone(foundry.utils.getProperty(fresh, p))); return out; }
  static DEFAULT_OPTIONS = { classes: ["ms-config"], window: { resizable: true }, position: { width: 1000, height: 760 } };
  constructor(...a) { super(...a); this.cfg = getConfig(true); this.tab = this.constructor.TABS[0][0]; this.dirty = false; }
  async _renderHTML() {
    const tabs = this.constructor.TABS.map(t => `<a data-tab="${t[0]}" class="${this.tab === t[0] ? "on" : ""}"><i class="fa-solid ${t[2]}"></i>${t[1]}</a>`).join("");
    return `<div class="ms-cfg"><nav class="ms-tabs">${tabs}</nav><section class="ms-cfg-body">${this.body()}</section>
      <footer class="ms-cfg-foot"><span class="${this.dirty ? "dirty" : ""}">${this.dirty ? "Modifications non enregistrées" : "Enregistré"}</span><span class="grow"></span><button data-act="reset"><i class="fa-solid fa-rotate-left"></i> Réinitialiser cette page</button><button data-act="export"><i class="fa-solid fa-download"></i> Exporter JSON</button><button data-act="import"><i class="fa-solid fa-upload"></i> Importer JSON</button><button data-act="save" class="primary"><i class="fa-solid fa-check"></i> Enregistrer</button></footer></div>`;
  }
  /* 1.74.1 : ouvrir une branche, monter / descendre une ligne, cocher… redessine la page SANS perdre l'endroit où on était (changer d'onglet repart du haut) */
  _replaceHTML(r, c) { const draw = () => { c.innerHTML = r; this.activate(c.firstElementChild); }; const same = this._keepTab === this.tab; this._keepTab = this.tab; if (same) keepScroll(c, draw); else draw(); }
  activate(root) {
    root.querySelectorAll("nav.ms-tabs a").forEach(a => a.addEventListener("click", () => { this.tab = a.dataset.tab; this.render(); }));
    root.addEventListener("change", async ev => { const el = ev.target; if (el.dataset.act) { await this.extraAct(el.dataset.act, el); if (el.type === "checkbox" || el.type === "radio") this.render(); return; } const path = el.dataset.path; if (!path) return; let v = el.type === "checkbox" ? el.checked : el.type === "number" ? (el.value === "" ? 0 : Number(el.value)) : el.value; if (el.dataset.list) v = v.split(",").map(x => x.trim()).filter(Boolean); if (el.dataset.lines) v = String(v).split("\n").map(x => x.trim()).filter(Boolean); foundry.utils.setProperty(this.cfg, path, v); this.dirty = true; this.onChanged(path, el); });
    root.addEventListener("click", async ev => { const a = ev.target.closest("[data-act]"); if (!a || a.matches("input,select,textarea")) return; ev.preventDefault(); await this.act(a.dataset.act, a); });
  }
  onChanged() { this.render(); }
  listAt(path) { return foundry.utils.getProperty(this.cfg, path); }
  async act(act, a) {
    const list = a.dataset.list ? this.listAt(a.dataset.list) : null, i = Number(a.dataset.i);
    if (act === "up" && list && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; this.dirty = true; }
    else if (act === "down" && list && i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; this.dirty = true; }
    else if (act === "del" && list) { list.splice(i, 1); this.dirty = true; }
    else if (act === "save") { await setConfig(this.constructor.merged(this.cfg)); this.dirty = false; ui.notifications.info("Manhwa Sheet : configuration enregistrée. Les fiches ouvertes se rafraîchissent."); for (const app of foundry.applications.instances.values()) if (app.actor || app.item) app.render(); return this.close(); }
    else if (act === "reset") { const page = this.constructor.RESET[this.tab] || []; if (!page.length) return; if (!await DialogV2.confirm({ window: { title: "Réinitialiser cette page" }, content: `<p>Remplacer tout le contenu de la page <b>${esc(this.constructor.TABS.find(t => t[0] === this.tab)?.[1] || this.tab)}</b> par les valeurs par défaut ? Les autres pages ne bougent pas, rien n'est écrit avant Enregistrer${this.tab === "items" ? ", et les objets pointant vers une catégorie disparue restent sur leur fiche en attendant d'être réaffectés" : ""}.</p>` })) return; for (const k of page) foundry.utils.setProperty(this.cfg, k, foundry.utils.deepClone(foundry.utils.getProperty(DEFAULT_CONFIG, k))); this.dirty = true; }
    else if (act === "export") { const a2 = document.createElement("a"); a2.href = URL.createObjectURL(new Blob([JSON.stringify(this.cfg, null, 2)], { type: "application/json" })); a2.download = `manhwa-sheet-config-${new Date().toISOString().slice(0, 10)}.json`; a2.click(); return; }
    else if (act === "import") { const inp2 = document.createElement("input"); inp2.type = "file"; inp2.accept = ".json"; inp2.onchange = async () => { try { const j = JSON.parse(await inp2.files[0].text()); this.cfg = foundry.utils.mergeObject(foundry.utils.deepClone(DEFAULT_CONFIG), j, { inplace: false }); this.dirty = true; this.render(); } catch (e) { ui.notifications.error("JSON invalide."); } }; inp2.click(); return; }
    else await this.extraAct(act, a);
    this.render();
  }
  async extraAct() {}
}

/* ═══════════ Sheet configuration ═══════════ */
export class SheetConfigApp extends BaseConfigApp {
  static DEFAULT_OPTIONS = { id: "ms-config", window: { title: "Manhwa Sheet — Configuration de la fiche", icon: "fa-solid fa-sliders" } };
  static TABS = [["sheet", "Fiche", "fa-id-card"], ["mode", "Fonctions & jauges", "fa-gamepad"], ["stats", "Stats", "fa-chart-simple"], ["resources", "Monnaies", "fa-coins"], ["ranks", "Rangs & couleurs", "fa-ranking-star"], ["states", "Éveil & origines", "fa-sun"], ["lists", "Listes", "fa-list"], ["items", "Catégories d'objets", "fa-sitemap"], ["creatures", "Types de créatures", "fa-dragon"], ["identity", "Sections d'identité", "fa-id-card"], ["locks", "Permissions", "fa-lock"], ["safety", "Sécurité", "fa-shield-halved"]];
  static RESET = { sheet: ["window", "headerSizes", "uiSize", "portraitShape", "statsTotalBar", "statColorMode", "equipment", "rankTintsSheet", "showEmptyTabs", "itemIconSize", "itemImageSize"], stats: ["stats", "statColorMode"], resources: ["resources"], ranks: ["ranks", "rankColor", "itemRankStyle"], states: ["awakening", "origins", "epochs", "sheetChoices"], lists: ["rarities", "elements", "costs", "ranges", "executions"], items: ["items", "equipment"], creatures: ["creatures"], identity: ["identity"], mode: ["features", "gaugeDisplay", "gauges", "gaugeStyle", "xp", "dice"], locks: ["locks"], safety: [] };
  body() {
    const c = this.cfg;
    const simpleList = (key, title, hint, cols) => `<div class="ms-cfg-sec"><h3>${title}</h3><p class="hint">${hint}</p><table class="ms-cfg-table"><thead><tr>${cols.map(x => `<th>${x}</th>`).join("")}<th></th></tr></thead><tbody>${(c[key] || []).map((r, i) => `<tr><td>${inp(`${key}.${i}.name`, r.name)}</td>${cols.includes("Couleur") ? `<td>${color(`${key}.${i}.color`, r.color)}</td>` : ""}<td><code>${esc(r.key)}</code></td><td>${rowBtns(key, i, c[key].length)}</td></tr>`).join("")}</tbody></table><button data-act="add" data-list="${key}"><i class="fa-solid fa-plus"></i> Ajouter</button></div>`;
    switch (this.tab) {
      case "sheet": { const W = c.window || {}, H = c.headerSizes || {}; return `<div class="ms-cfg-sec"><h3>Fenêtre</h3><p class="hint">Taille d'ouverture des fiches, zoom général (tout grossit ou rétrécit), largeur du portrait. La fenêtre se redimensionne librement et la mise en page s'adapte ; si « mémoriser » est coché, chaque fiche se rouvre à la dernière taille choisie sur ce navigateur.</p>
        <div class="ms-grid2"><label class="ms-f"><span>Largeur à l'ouverture (px)</span>${inp("window.width", W.width ?? 1020, "number", 'min="480" step="10"')}</label><label class="ms-f"><span>Hauteur à l'ouverture (px)</span>${inp("window.height", W.height ?? 820, "number", 'min="400" step="10"')}</label>
        <label class="ms-f"><span>Zoom de la fiche</span>${preset("window.zoom", W.zoom ?? 100, SIZE_PRESETS.zoom)}</label><label class="ms-f"><span>Portrait</span>${preset("window.portrait", W.portrait ?? 150, SIZE_PRESETS.portrait)}</label>
        <label class="ms-f"><span>Onglets, sous-catégories, bandeaux, lignes d'objets</span>${preset("uiSize", c.uiSize || "m", SIZE_PRESETS.ui)}</label><label class="ms-f"><span>Vignettes des objets</span>${preset("itemIconSize", c.itemIconSize ?? 40, SIZE_PRESETS.icon)}</label></div>
        ${chk("window.remember", W.remember !== false, "Mémoriser la taille de chaque fiche (par navigateur)")}
        <h3>En-tête</h3><p class="hint">Taille des barres de l'en-tête et de leur texte.</p>
        <div class="ms-grid2"><label class="ms-f"><span>Monnaies</span>${preset("headerSizes.res", H.res ?? 36, SIZE_PRESETS.header)}</label><label class="ms-f"><span>Titre équipé</span>${preset("headerSizes.title", H.title ?? 36, SIZE_PRESETS.header)}</label>
        <label class="ms-f"><span>Sac</span>${preset("headerSizes.bag", H.bag ?? 36, SIZE_PRESETS.header)}</label><label class="ms-f"><span>Niveau, éveil & constellation</span>${preset("headerSizes.awakening", H.awakening ?? 36, SIZE_PRESETS.header)}</label>
        <label class="ms-f"><span>Texte de l'en-tête</span>${preset("headerSizes.font", H.font ?? 100, SIZE_PRESETS.font)}</label></div></div>
        <div class="ms-cfg-sec"><h3>Portrait</h3><label class="ms-f"><span>Forme</span><select data-path="portraitShape"><option value="rect"${c.portraitShape === "rect" ? " selected" : ""}>Rectangle (portrait 3:4)</option><option value="square"${c.portraitShape === "square" ? " selected" : ""}>Carré</option></select></label>
        <h3>Stats</h3><label class="ms-f"><span>La couleur de la stat teinte</span><select data-path="statColorMode"><option value="card"${c.statColorMode === "card" ? " selected" : ""}>toute la carte</option><option value="number"${c.statColorMode === "number" ? " selected" : ""}>le chiffre seulement</option><option value="watermark"${c.statColorMode === "watermark" ? " selected" : ""}>l'icône en filigrane seulement</option></select></label>
        <label class="ms-f"><span>Total des stats sous les cartes</span><select data-path="statsTotalBar"><option value="center"${c.statsTotalBar === "center" ? " selected" : ""}>centré</option><option value="side"${c.statsTotalBar === "side" ? " selected" : ""}>sur le côté</option><option value="hidden"${c.statsTotalBar === "hidden" ? " selected" : ""}>masqué</option></select></label>
        <label class="ms-f"><span>Cartes de stats par ligne</span><select data-path="statsCols" data-num="1">${[[0, "Automatique (selon la largeur)"], [3, "3"], [4, "4"], [5, "5"], [6, "6"], [7, "7"], [8, "8"]].map(o => `<option value="${o[0]}"${(Number(c.statsCols) || 0) === o[0] ? " selected" : ""}>${o[1]}</option>`).join("")}</select></label>
        ${chk("statsAverage", !!c.statsAverage, "Afficher la moyenne des stats dans le total des points")}
        <h3>Menu</h3>${chk("carnet.enabled", c.carnet?.enabled !== false, "Bouton « Menu » sur la fiche (groupe, quêtes, guilde, messagerie, échange, carnet) — onglets réglables dans le Menu › Réglages")}
        <h3>Rang</h3>${chk("rankTintsSheet", c.rankTintsSheet !== false, "La couleur du rang du personnage teinte toute la fiche (coins, halo du nom, bord du portrait, bords des panneaux)")}
        <h3>Onglets d'objets & images</h3>${chk("showEmptyTabs", !!c.showEmptyTabs, "Toujours afficher tous les onglets de catégories — décoché : un onglet apparaît dès que le personnage possède un objet de ce type, et un onglet « + » ouvre les autres")}
        <div class="ms-grid2"><label class="ms-f"><span>Taille d'image par défaut sur les fiches d'objet (px)</span>${inp("itemImageSize", c.itemImageSize ?? 128, "number")}</label></div>
        <h3>Équipé sur soi, sac & titres</h3><p class="hint">Activé par défaut : un bouton bouclier sur les objets équipables (ils restent dans l'inventaire et apparaissent aussi dans l'onglet Équipé), un sélecteur de sac dans l'en-tête. Un sac est tout objet dont la catégorie a un champ Capacité (Sacs, ou Objets › Survie & Quotidien › Contenants) ; ses « emplacements offerts » s'ajoutent aux emplacements de base.</p>
        ${chk("equipment.enabled", c.equipment.enabled, "Activer l'onglet Équipé et le sac")} <div class="ms-grid2"><label class="ms-f"><span>Places de base (0 = illimité)</span>${inp("equipment.slots", c.equipment.slots, "number")}</label><label class="ms-f"><span>Titres équipables en même temps</span>${inp("equipment.titles", c.equipment.titles ?? 1, "number", 'min="1" max="20"')}</label></div>
        ${chk("equipment.slotsInHeader", c.equipment.slotsInHeader !== false, "Afficher le compteur de places (0 / 6) dans l'en-tête de la fiche")}
        <p class="hint">Chaque objet équipable a un champ « Places occupées » sur sa fiche : 1 par défaut, 0 pour un objet qui ne compte pas, 0,5 ou 2 pour les objets légers ou encombrants. Le compteur additionne les places des objets équipés.</p>
        <p class="hint">Quelles catégories de premier niveau peuvent être équipées sur soi :</p><div class="ms-chips">${c.items.map(r => `<label class="ms-chip${(c.equipment.roots || []).includes(r.id) ? " on" : ""}"><input type="checkbox" data-act="toggleEqRoot" data-v="${r.id}"${(c.equipment.roots || []).includes(r.id) ? " checked" : ""}>${esc(r.name)}</label>`).join("")}</div></div>`; }
      case "mode": { const F = c.features || {}; const stg = c.gaugeDisplay === "stages"; const sw = (path, cur, opts) => `<select data-path="${path}">${opts.map(o => `<option value="${o[0]}"${cur === o[0] ? " selected" : ""}>${o[1]}</option>`).join("")}</select>`;
        return `<div class="ms-cfg-sec"><h3>Fonctions</h3><p class="hint">Chaque fonction est optionnelle : décoche ce dont ta table ne se sert pas (un JDR narratif peut garder les stats et l'inventaire sans dés ni barre d'XP).</p><div class="ms-grid2">${chk("features.gauges", F.gauges, "Jauges (santé, mana, endurance… et barres de token)")}${chk("features.xp", F.xp, "Barre d'expérience")}${chk("features.dice", F.dice, "Dés — jets de stats et formules d'objets")}${chk("features.itemStats", F.itemStats, "Bonus de stats sur les objets (appliqués une fois équipés)")}${chk("features.favorites", F.favorites !== false, "Accès rapide (barre des objets épinglés, hors Background)")}</div></div>
        ${F.gauges ? `<div class="ms-cfg-sec"><h3>Jauges</h3>
        <div class="ms-modes"><label class="ms-mode${!stg ? " on" : ""}"><input type="radio" name="gaugeDisplay" data-path="gaugeDisplay" value="numbers"${!stg ? " checked" : ""}><i class="fa-solid fa-hashtag"></i><b>Nombres</b><small>Valeur / max, ex. 84 / 120, avec + / − et saisie directe.</small></label><label class="ms-mode${stg ? " on" : ""}"><input type="radio" name="gaugeDisplay" data-path="gaugeDisplay" value="stages"${stg ? " checked" : ""}><i class="fa-solid fa-signal"></i><b>Stades</b><small>Dix états nommés (Agonie → Parfait), calculés depuis la même valeur : on peut basculer à tout moment sans rien perdre.</small></label></div>
        ${stg ? `<div class="ms-grid2"><label class="ms-f"><span>Numéro du stade</span>${sw("features.stageFormat", F.stageFormat || "stage", [["stage", "« Stade 10 », « Stade 9 »…"], ["fraction", "« 10/10 », « 9/10 »…"], ["none", "Aucun (seulement le nom)"]])}</label></div>` : ""}
        <p class="hint">Chaque jauge a un maximum. <b>Simple</b> : une base, plus tant par niveau, plus une stat × un facteur — ex. 50 + 5 par niveau + Vitalité × 10. <b>Avancé</b> : écris la formule toi-même (<code>@vit * 10 + @level * 5</code>). <b>Manuel</b> : le MJ saisit le max sur chaque personnage. <b>Stades seulement</b> : une jauge sans chiffres, toujours en stades.</p>
        <div class="ms-gauge-cfg">${(c.gauges || []).map((g, i) => { const sm = g.simple || {}; return `<div class="ms-gauge-row" style="--c:${esc(g.color)}"><div class="l1">${iconBtn(`gauges.${i}.icon`, g.icon)}${inp(`gauges.${i}.name`, g.name)}<span class="w60">${inp(`gauges.${i}.abbr`, g.abbr)}</span>${color(`gauges.${i}.color`, g.color)}
            <label class="ms-f inline"><span>Max</span>${sw(`gauges.${i}.maxMode`, g.maxMode, [["simple", "Simple"], ["formula", "Formule avancée"], ["manual", "Manuel par personnage"], ["stages", "Stades seulement (1 → 10)"]])}</label>${chk(`gauges.${i}.token`, g.token, "Barre de token")}<code>${esc(g.key)}</code>${rowBtns("gauges", i, c.gauges.length)}</div>
            <div class="l2">${g.maxMode === "stages" ? `${stageCfg(g, i)}` : g.maxMode === "manual" ? `<label>Max par défaut ${inp(`gauges.${i}.maxValue`, g.maxValue, "number")}</label>` : g.maxMode === "formula" ? `<label class="grow">Formule ${inp(`gauges.${i}.formula`, g.formula, "text", 'placeholder="@vit * 10 + @level * 5"')}</label>` : `<label>Base ${inp(`gauges.${i}.simple.base`, sm.base ?? 0, "number")}</label><span class="op">+</span><label>${inp(`gauges.${i}.simple.perLevel`, sm.perLevel ?? 0, "number")} par niveau</label><span class="op">+</span><label>${sw(`gauges.${i}.simple.stat`, sm.stat || "", [["", "aucune stat"], ...c.stats.map(st => [st.key, st.name])])} ×${inp(`gauges.${i}.simple.perStat`, sm.perStat ?? 0, "number")}</label><em class="ex">→ ${esc(MANHWA.gaugeFormula ? MANHWA.gaugeFormula(g) : "")}</em>`}</div>${stg && g.maxMode !== "stages" ? `<div class="l2">${stageCfg(g, i)}</div>` : ""}</div>`; }).join("")}</div>
        <button data-act="add" data-list="gauges"><i class="fa-solid fa-plus"></i> Ajouter une jauge</button>
        <h3>Aspect des jauges & alertes</h3><div class="ms-grid2"><label class="ms-f"><span>Style</span>${sw("gaugeStyle.look", c.gaugeStyle.look, [["hatch", "Néon hachuré"], ["liquid", "Liquide"], ["bar", "Barre de progression"], ["segments", "Segments"]])}</label><span></span>
        <label class="ms-f"><span>Bas en dessous de (%) — ambre</span>${inp("gaugeStyle.warn", c.gaugeStyle.warn, "number", 'min="0" max="100"')}</label><label class="ms-f"><span>Critique en dessous de (%) — rouge, pulsé</span>${inp("gaugeStyle.crit", c.gaugeStyle.crit, "number", 'min="0" max="100"')}</label>
        <label class="ms-f"><span>Couleur « bas »</span>${color("gaugeStyle.warnColor", c.gaugeStyle.warnColor)}</label><label class="ms-f"><span>Couleur « critique »</span>${color("gaugeStyle.critColor", c.gaugeStyle.critColor)}</label></div>
        <div class="ms-gauges look-${esc(c.gaugeStyle.look)} demo" style="--warn:${esc(c.gaugeStyle.warnColor)};--crit:${esc(c.gaugeStyle.critColor)}">${[["", 78], ["warn", Math.max(1, Math.min(99, Number(c.gaugeStyle.warn) - 5))], ["crit", Math.max(1, Number(c.gaugeStyle.crit) - 5)]].map(([st, pct]) => `<div class="ms-gauge ${st}" style="--c:${esc(c.gauges[0]?.color || "#ff4d6d")};--pct:${pct}%"><div class="top"><i class="fa-solid ${esc(c.gauges[0]?.icon || "fa-heart")} ic"></i><span class="nm">${esc(c.gauges[0]?.abbr || "HP")}</span><span class="st">${st === "crit" ? "CRITIQUE" : st === "warn" ? "BAS" : ""}</span><b class="mx" style="margin-left:auto">${pct} / 100</b></div><div class="bar"><i class="fill"><u></u></i>${c.gaugeStyle.look === "segments" ? '<i class="segs"></i>' : ""}<span class="pct">${pct}%</span></div></div>`).join("")}</div></div>
` : ""}
        ${F.xp ? `<div class="ms-cfg-sec"><h3>Expérience</h3><div class="ms-grid2"><label class="ms-f"><span>Passage de niveau</span>${sw("xp.mode", c.xp.mode, [["auto", "Automatique — atteindre le seuil monte le niveau"], ["manual", "Manuel — un bouton Niveau + apparaît quand la barre est pleine"]])}</label><div class="ms-f"><span>XP nécessaire par niveau</span><a class="ms-btn small" data-act="openXpCosts"><i class="fa-solid fa-sliders"></i> Régler dans Progression & coûts › Expérience</a><small class="hint">Actuellement : ${esc({ curve: "courbe", simple: "simple", tiers: "par paliers", manual: "un par un", formula: "formule" }[c.xp.costMode || "simple"] || "simple")} — niveau 1 → 2 : ${fmt(MANHWA.xpNeeded ? MANHWA.xpNeeded(c, 1) : 0)} XP, 10 → 11 : ${fmt(MANHWA.xpNeeded ? MANHWA.xpNeeded(c, 10) : 0)} XP.</small></div>
        <label class="ms-f"><span>Couleur de la barre</span>${color("xp.color", c.xp.color)}</label><label class="ms-f"><span>Style de la barre</span>${sw("xp.style", c.xp.style, [["flat", "Néon plat"], ["wave", "Vague"], ["liquid", "Liquide"]])}</label>
        <label class="ms-f"><span>Hachures</span>${sw("xp.hatchOn", c.xp.hatch === false ? "none" : c.xp.hatchOn, [["filled", "Sur la partie remplie"], ["empty", "Sur la partie vide"], ["none", "Sans hachures"]])}</label>${chk("xp.carry", c.xp.carry !== false, "Le surplus est reporté sur le niveau suivant")}</div>
        <div class="ms-xp-demo"><div class="ms-xp style-${esc(c.xp.style)}${c.xp.hatch !== false && c.xp.hatchOn !== "none" ? ` hatch-${esc(c.xp.hatchOn)}` : ""}" style="--c:${esc(c.xp.color)};--pct:62%"><span class="lb"><i class="fa-solid fa-arrow-trend-up"></i><b>XP</b><small>NIV 12 <i class="fa-solid fa-angles-right"></i> 13</small></span><div class="bar"><i class="track"></i><i class="fill"><u></u><s></s></i><span class="pct"><b>62</b><small>%</small></span></div><span class="num"><b class="v">744</b><em>/ 1 200</em></span></div></div></div>` : ""}
        ${F.dice ? `<div class="ms-cfg-sec"><h3>Dés</h3><div class="ms-grid2"><label class="ms-f"><span>Formule des jets de stat (@value = la stat, @level)</span>${inp("dice.statFormula", c.dice.statFormula)}</label></div><p class="hint">Les objets ont un champ « Formule de jet » quand leur catégorie l'inclut (Catégories d'objets › icône colonnes), ex. <code>2d6 + @force</code>.</p></div>` : ""}`; }
      case "locks": return `<div class="ms-cfg-sec"><h3>Ce que les joueurs peuvent changer sur leur fiche</h3><p class="hint">Coché = MJ seulement. Les joueurs voient toujours la valeur.</p><div class="ms-grid2">${[["level", "Niveau"], ["rank", "Rang"], ["awakening", "Éveil"], ["sponsor", "Constellation"], ["origin", "Origine"], ["resources", "Monnaies"], ["stats", "Stats (boutons + / −)"], ["gauges", "Jauges (valeur courante)"], ["xp", "Expérience"], ["bag", "Sac équipé"]].map(x => chk(`locks.${x[0]}`, c.locks?.[x[0]], `${x[1]} — MJ seulement`)).join("")}</div>
        <p class="hint">La baisse des stats par les joueurs et la gratuité pour le MJ restent dans Configurer les options › Manhwa Sheet.</p></div>`;
      case "safety": { const bk = listBackups(); return `${safeHTML()}<div class="ms-cfg-sec"><h3>Tes données au fil des mises à jour</h3>
        <p class="hint">Personnages, PNJ et objets vivent dans ton monde : une mise à jour du système ne les réécrit jamais — les nouveaux champs apparaissent simplement avec leurs défauts. Cette configuration se superpose aux défauts : tes stats, monnaies, rangs, catégories, sections d'identité et chaque valeur modifiée sont conservées ; une mise à jour n'ajoute que de nouvelles options. Avant toute migration, la version précédente est sauvegardée ci-dessous (8 dernières), et « Réinitialiser cette page » ne touche que la page affichée. Format de configuration : v${CURRENT}${(game.settings.get(SYS, "config")?.configVersion) ? ` (enregistrée v${game.settings.get(SYS, "config").configVersion})` : ""}.</p>
        <button data-act="backupNow"><i class="fa-solid fa-floppy-disk"></i> Sauvegarder la configuration maintenant</button>
        <h3>Sauvegardes</h3>${bk.length ? `<table class="ms-cfg-table"><thead><tr><th>Date</th><th>Raison</th><th>Format</th><th>Système</th><th></th></tr></thead><tbody>${bk.map(b => `<tr><td>${new Date(b.at).toLocaleString()}</td><td>${esc(b.reason)}</td><td>v${esc(b.version)}</td><td>${esc(b.system || "")}</td><td><button data-act="restore" data-at="${b.at}"><i class="fa-solid fa-rotate-left"></i> Restaurer</button> <button data-act="dlBackup" data-at="${b.at}"><i class="fa-solid fa-download"></i> JSON</button></td></tr>`).join("")}</tbody></table>` : `<p class="hint">Aucune sauvegarde pour l'instant.</p>`}</div>`; }
      case "stats": return `<div class="ms-cfg-sec"><h3>Stats</h3><p class="hint">Ajoute, renomme, réordonne ou retire des stats. Chacune a une icône (classe Font Awesome), une couleur, des bornes, un multiplicateur de coût (si les stats sont payantes) et un sceau optionnel (verrouillée tant que le MJ ne la descelle pas sur un personnage).</p>
        <table class="ms-cfg-table"><thead><tr><th>Nom</th><th>Abr.</th><th>Icône</th><th>Couleur</th><th>Min</th><th>Max</th><th>Coût ×</th><th>Scellée</th><th>Clé</th><th></th></tr></thead><tbody>${c.stats.map((s, i) => `<tr style="--sc:${esc(s.color)}"><td>${inp(`stats.${i}.name`, s.name)}</td><td class="w70">${inp(`stats.${i}.abbr`, s.abbr)}</td><td class="icon">${iconBtn(`stats.${i}.icon`, s.icon)}</td><td>${color(`stats.${i}.color`, s.color)}</td><td class="w60">${inp(`stats.${i}.min`, s.min, "number")}</td><td class="w60">${inp(`stats.${i}.max`, s.max, "number")}</td><td class="w60">${inp(`stats.${i}.costMult`, s.costMult, "number", 'step="0.1"')}</td><td>${chk(`stats.${i}.locked`, s.locked, "")}</td><td><code>${esc(s.key)}</code></td><td>${rowBtns("stats", i, c.stats.length)}</td></tr>`).join("")}</tbody></table>
        <button data-act="add" data-list="stats"><i class="fa-solid fa-plus"></i> Ajouter une stat</button>
        <p class="hint">Le comportement des couleurs et la barre de total sont dans l'onglet Fiche.</p></div>`;
      case "resources": return `<div class="ms-cfg-sec"><h3>Monnaies & ressources</h3><p class="hint">Gold, pièces, points, karma… Tout nombre suivi par la fiche. L'une d'elles peut payer les stats (réglages de Progression).</p>
        <table class="ms-cfg-table"><thead><tr><th>Nom</th><th>Icône</th><th>Couleur</th><th>Style</th><th>Départ</th><th>Min</th><th>En-tête</th><th>Clé</th><th></th></tr></thead><tbody>${c.resources.map((r, i) => `<tr><td>${inp(`resources.${i}.name`, r.name)}</td><td class="icon">${iconBtn(`resources.${i}.icon`, r.icon)}</td><td>${color(`resources.${i}.color`, r.color)}</td><td><select data-path="resources.${i}.look">${Object.entries(RES_LOOKS).map(([k, l]) => `<option value="${k}"${(r.look || "") === k ? " selected" : ""}>${l}</option>`).join("")}</select></td><td class="w70">${inp(`resources.${i}.start`, r.start, "number")}</td><td class="w70">${inp(`resources.${i}.min`, r.min, "number")}</td><td>${chk(`resources.${i}.inHeader`, r.inHeader, "")}</td><td><code>${esc(r.key)}</code></td><td>${rowBtns("resources", i, c.resources.length)}</td></tr>`).join("")}</tbody></table><button data-act="add" data-list="resources"><i class="fa-solid fa-plus"></i> Ajouter une monnaie</button></div>`;
      case "ranks": return `${simpleList("ranks", "Échelle des rangs", "Du plus faible au plus fort. Utilisée par les personnages et les objets.", ["Nom", "Couleur", "Clé"])}
        <div class="ms-cfg-sec"><h3>Fiche d'objet — ce que la couleur du rang habille</h3><p class="hint">La couleur du rang d'un objet peut habiller sa fiche. Coche ce qu'elle doit teinter ; l'effet de fond et l'intensité sont communs à tous les objets.</p>
        <div class="ms-grid2">${[["header", "Fond de l'en-tête"], ["frame", "Coins du cadre & bords des cartes"], ["name", "Halo du nom"], ["fields", "Bordures des champs (néon)"], ["badge", "Hexagone de rang sur l'image"]].map(x => chk(`itemRankStyle.${x[0]}`, (c.itemRankStyle || {})[x[0]] !== false, x[1])).join("")}</div>
        <div class="ms-grid2"><label class="ms-f"><span>Effet de fond</span><select data-path="itemRankStyle.bg">${[["none", "Aucun"], ["glow", "Halo doux"], ["hatch", "Hachures"], ["scan", "Lignes de balayage"]].map(x => `<option value="${x[0]}"${(c.itemRankStyle?.bg || "glow") === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select></label>
        <label class="ms-f"><span>Intensité</span><input type="range" data-path="itemRankStyle.strength" min="0.3" max="2" step="0.1" value="${c.itemRankStyle?.strength ?? 1}"><output>${c.itemRankStyle?.strength ?? 1}</output></label></div></div>`;
      case "states": return `${choiceConfig(c)}<div class="ms-cfg-sec"><h3>États d'éveil</h3><p class="hint">Non éveillé, Éveillé, Transcendé… ou classes, royaumes de cultivation, licences de chasseur. Chaque état a une couleur et une animation sur la barre Éveil de la fiche.</p>
        <table class="ms-cfg-table"><thead><tr><th>Nom</th><th>Couleur</th><th>Animation</th><th>Clé</th><th></th></tr></thead><tbody>${c.awakening.map((r, i) => `<tr><td>${inp(`awakening.${i}.name`, r.name)}</td><td>${color(`awakening.${i}.color`, r.color)}</td><td><select data-path="awakening.${i}.anim">${Object.entries(AWAKENING_ANIMS).map(([k, v]) => `<option value="${k}"${(r.anim || "none") === k ? " selected" : ""}>${v}</option>`).join("")}</select></td><td><code>${esc(r.key)}</code></td><td>${rowBtns("awakening", i, c.awakening.length)}</td></tr>`).join("")}</tbody></table><button data-act="add" data-list="awakening"><i class="fa-solid fa-plus"></i> Ajouter</button></div>
        ${simpleList("origins", "Origines", "Mondes, régions, nations, factions d'origine. Cette liste sert aussi à la Boutique (filtres, tri, couleurs).", ["Nom", "Couleur", "Clé"])}
        ${simpleList("epochs", "Époques", "Dans l'ordre du temps. Liste commune à toute la suite : la Boutique s'en sert pour filtrer, trier et colorer les objets.", ["Nom", "Couleur", "Clé"])}`;
      case "lists": return simpleList("rarities", "Raretés", "", ["Nom", "Couleur", "Clé"]) + simpleList("elements", "Éléments", "", ["Nom", "Couleur", "Clé"]) + simpleList("costs", "Coûts des compétences", "", ["Nom", "Clé"]) + simpleList("ranges", "Portées", "", ["Nom", "Clé"]) + simpleList("executions", "Exécutions", "", ["Nom", "Clé"]);
      case "items": case "creatures": return this.itemsTab();
      case "identity": return this.identityTab();
    }
  }
  /* l'arbre affiché : catégories d'objets ou types de créatures (même éditeur) */
  get tree() { return this.cfg[this.tab === "creatures" ? "creatures" : "items"]; }
  itemsTab() {
    const cr = this.tab === "creatures"; const nodes = flattenTree(this.tree); this.open ||= new Set(this.cfg.items.map(r => r.id));
    const isOpen = n => this.open.has(n.id); const visible = n => { let p = n.parent; while (p) { if (!isOpen(p)) return false; p = p.parent; } return true; };
    const fieldChips = (n) => { const own = n.fields || []; const inherited = !own.length; const eff = inherited ? this.effFields(n) : own; return `<div class="ms-chips small ${inherited ? "inherited" : ""}" title="${inherited ? "Hérite des champs du parent — coche pour définir son propre jeu" : "Jeu de champs propre"}">${Object.entries(ITEM_FIELDS).filter(([, d]) => !d.hidden).map(([k, d]) => `<label class="ms-chip${eff.includes(k) ? " on" : ""}"><input type="checkbox" data-act="toggleField" data-node="${n.id}" data-f="${k}"${eff.includes(k) ? " checked" : ""}>${d.label}</label>`).join("")}${!inherited && n.parent ? `<a data-act="inheritFields" data-node="${n.id}" class="ms-inh">hériter du parent</a>` : ""}</div>
      <div class="ms-node-img"><span><i class="fa-solid fa-image"></i> Image par défaut pour cette branche</span><label>Taille (px, 0 = hérité)<input type="number" data-act="nodeImgSize" data-node="${n.id}" value="${Number(n.imgSize) || 0}" min="0"></label><label>Cadrage<select data-act="nodeImgPos" data-node="${n.id}"><option value="">hérité</option>${POS.map(([x, l]) => `<option value="${x}"${n.imgPos === x ? " selected" : ""}>${l}</option>`).join("")}</select></label></div>`; };
    const count = n => (n.children || []).reduce((k, x) => k + 1 + count(x), 0);
    const rows = nodes.filter(visible).map(n => `<div class="ms-node d${Math.min(n.depth, 4)}${this.sel === n.id ? " sel" : ""}" style="--rc:${esc(n.color || n.parent?.color || "#38a8ff")}"><div class="ms-node-row">
        ${n.children?.length ? `<a data-act="nodeToggle" data-node="${n.id}" class="tg"><i class="fa-solid ${isOpen(n) ? "fa-caret-down" : "fa-caret-right"}"></i></a>` : `<span class="tg leaf"></span>`}
        <a class="ms-iconbtn mini" data-act="pickNodeIcon" data-node="${n.id}" title="Icône"><i class="fa-solid ${esc(n.icon || (n.children?.length ? "fa-folder" : "fa-tag"))}"></i></a>
        <input type="text" data-act="nodeName" data-node="${n.id}" value="${esc(n.name)}">${n.children?.length ? `<span class="cnt">${count(n)}</span>` : ""}${n.depth === 0 ? `<input type="color" data-act="nodeColor" data-node="${n.id}" value="${esc(n.color || "#38a8ff")}">` : ""}
        ${cr ? "" : `<a data-act="nodeFields" data-node="${n.id}" class="fl${n.fields?.length ? " own" : ""}" title="${n.fields?.length ? "Jeu de champs propre — cliquer pour modifier" : "Champs hérités — cliquer pour voir ou surcharger"}"><i class="fa-solid fa-table-columns"></i></a>`}
        <span class="ms-rb"><a data-act="nodeAdd" data-node="${n.id}" title="Ajouter une sous-catégorie"><i class="fa-solid fa-plus"></i></a><a data-act="nodeUp" data-node="${n.id}"><i class="fa-solid fa-chevron-up"></i></a><a data-act="nodeDown" data-node="${n.id}"><i class="fa-solid fa-chevron-down"></i></a><a data-act="nodeDel" data-node="${n.id}" class="danger" title="${n.children?.length ? "Retirer d'abord les sous-catégories" : "Supprimer"}"><i class="fa-solid fa-xmark"></i></a></span></div>${this.sel === n.id && !cr ? fieldChips(n) : ""}</div>`).join("");
    return `<div class="ms-cfg-sec"><h3>${cr ? "Types de créatures" : "Catégories d'objets"} <small>${nodes.length} ${cr ? "types" : "nœuds"}</small></h3><p class="hint">${cr ? "Famille › espèce › variante, profondeur libre. C'est la liste proposée sur la fiche de créature, bouton « Changer ». Une créature peut s'arrêter à n'importe quel niveau." : `Type › famille › catégorie › sous-catégorie, profondeur libre. Premier niveau = onglets de la fiche ; deuxième = sous-onglets. Clique l'icône colonnes d'un nœud pour voir ou surcharger ses champs (les enfants héritent). Un objet peut être rangé à n'importe quel niveau.`}</p>
      <div class="ms-tree-tools"><button data-act="treeExpand"><i class="fa-solid fa-angles-down"></i> Tout déplier</button><button data-act="treeCollapse"><i class="fa-solid fa-angles-up"></i> Tout replier</button></div>
      <div class="ms-tree">${rows}</div><button data-act="nodeAddRoot"><i class="fa-solid fa-plus"></i> ${cr ? "Ajouter une famille" : "Ajouter une catégorie de premier niveau"}</button></div>`;
  }
  effFields(n) { let x = n; while (x) { if (x.fields?.length) return x.fields; x = x.parent; } return []; }
  identityTab() {
    const c = this.cfg;
    return `<div class="ms-cfg-sec"><h3>Sections d'identité</h3><p class="hint">Sous-onglets de l'onglet Identité, chacun avec ses champs : texte court, texte long, nombre ou liste de choix (options séparées par des virgules).</p>
      ${c.identity.map((s, si) => `<div class="ms-sec"><div class="ms-sec-h"><input type="text" data-path="identity.${si}.name" value="${esc(s.name)}">${rowBtns("identity", si, c.identity.length)}</div>
        <table class="ms-cfg-table"><thead><tr><th>Libellé</th><th>Type</th><th>Options</th><th>Clé</th><th></th></tr></thead><tbody>${s.fields.map((f, fi) => `<tr><td>${inp(`identity.${si}.fields.${fi}.label`, f.label)}</td><td><select data-path="identity.${si}.fields.${fi}.kind">${[["short", "Texte court"], ["rich", "Texte long"], ["number", "Nombre"], ["select", "Choix"]].map(k => `<option value="${k[0]}"${f.kind === k[0] ? " selected" : ""}>${k[1]}</option>`).join("")}</select></td><td>${f.kind === "select" ? `<input type="text" data-path="identity.${si}.fields.${fi}.options" data-list="1" value="${esc((f.options || []).join(", "))}" placeholder="A, B, C">` : ""}</td><td><code>${esc(f.key)}</code></td><td>${rowBtns(`identity.${si}.fields`, fi, s.fields.length)}</td></tr>`).join("")}</tbody></table><button data-act="addField" data-si="${si}"><i class="fa-solid fa-plus"></i> Ajouter un champ</button></div>`).join("")}
      <button data-act="add" data-list="identity"><i class="fa-solid fa-plus"></i> Ajouter une section</button></div>`;
  }
  onChanged(path, el) {
    if (path === "sheetChoices.sponsor.limit" || path === "sheetChoices.origin.limit") {
      const field = path.split(".")[1];
      el.value = this.cfg.sheetChoices[field].limit = choiceRule(this.cfg, field).limit;
    }
    if (path.startsWith("descriptions.")) { const pv = this.element.querySelector(".ms-desc-prev"); if (pv) pv.innerHTML = `<b>Aperçu</b>${descCell(DESC_SAMPLE, { ...this.cfg.descriptions, collapse: true })}`; }
    if (el.type === "range") { el.nextElementSibling.textContent = el.value; return; } if (el.type === "text" || el.type === "number" || el.type === "color") { this.element.querySelector(".ms-cfg-foot span").className = "dirty"; return; } this.render(); }
  async extraAct(act, a) {
    const c = this.cfg; const nodes = flattenTree(this.tree); const node = a.dataset.node ? nodes.find(n => n.id === a.dataset.node) : null; const real = node ? this.realNode(node.id) : null; const siblings = node ? (node.parent ? this.realNode(node.parent.id).children : this.tree) : null;
    if (act === "choiceList") {
      const field = a.dataset.field;
      const ids = await editChoiceList(c, field);
      if (Array.isArray(ids)) { c.sheetChoices[field].ids = ids; this.dirty = true; }
    }
    else if (act === "choiceMap") {
      const id = await pickOrigin({ title: "Proposer une origine", noneLabel: "Annuler" });
      if (id && !c.sheetChoices.origin.ids.includes(id)) { c.sheetChoices.origin.ids.push(id); this.dirty = true; }
    }
    else if (act === "pickIcon") { const v = await pickIcon(foundry.utils.getProperty(c, a.dataset.path)); if (!v) return; foundry.utils.setProperty(c, a.dataset.path, v); this.dirty = true; }
    else if (act === "pickNodeIcon" && real) { const v = await pickIcon(real.icon); if (!v) return; real.icon = v; this.dirty = true; }
    else if (act === "add") { const list = this.listAt(a.dataset.list); const name = await ask("Nouvelle entrée", "Nom"); if (!name) return; const key = slug(name); if (list.some(x => x.key === key)) return ui.notifications.warn("Cette clé existe déjà."); const base = { key, name };
      if (a.dataset.list === "stats") Object.assign(base, { abbr: name.slice(0, 4).toUpperCase(), icon: "fa-star", color: "#38a8ff", min: 1, max: 99, costMult: 1, locked: false });
      else if (a.dataset.list === "resources") Object.assign(base, { icon: "fa-coins", color: "#ffd070", start: 0, min: 0, inHeader: true, paysStats: false });
      else if (a.dataset.list === "identity") Object.assign(base, { fields: [] });
      else if (a.dataset.list === "gauges") Object.assign(base, { abbr: base.name.slice(0, 2).toUpperCase(), icon: "fa-heart", color: "#38a8ff", maxMode: "manual", formula: "", maxValue: 50, token: false }); else base.color = "#38a8ff";
      list.push(base); this.dirty = true; }
    else if (act === "addField") { const s = c.identity[Number(a.dataset.si)]; const label = await ask("Nouveau champ", "Libellé"); if (!label) return; s.fields.push({ key: slug(label), label, kind: "short" }); this.dirty = true; }
    else if (act === "openXpCosts") { const app = foundry.applications.instances.get("ms-progression") || new ProgressionApp(); app.tab = "xp"; app.render({ force: true }); return; }
    else if (act === "suiteSnap") { try { const e = await snapshot("manuelle"); ui.notifications.info(`Sauvegarde de la suite faite : ${e.n} réglages.`); } catch (e) { console.error(e); ui.notifications.error("La sauvegarde de la suite n'a pas pu être enregistrée."); } }
    else if (act === "suiteRestore") { await restoreDialog(); return; }
    else if (act === "backupNow") { await backupConfig("manual"); ui.notifications.info("Manhwa Sheet : configuration sauvegardée."); }
    else if (act === "restore") { if (!await DialogV2.confirm({ window: { title: "Restaurer la configuration" }, content: `<p>Remplacer la configuration actuelle par la sauvegarde du <b>${new Date(Number(a.dataset.at)).toLocaleString("fr-FR")}</b> ? L'actuelle est sauvegardée d'abord.</p>` })) return; await restoreBackup(a.dataset.at); this.cfg = getConfig(true); this.dirty = false; ui.notifications.info("Manhwa Sheet : configuration restaurée."); for (const app of foundry.applications.instances.values()) if (app.actor || app.item) app.render(); }
    else if (act === "dlBackup") { const b = listBackups().find(x => x.at === Number(a.dataset.at)); if (!b) return; const a2 = document.createElement("a"); a2.href = URL.createObjectURL(new Blob([JSON.stringify(b.cfg, null, 2)], { type: "application/json" })); a2.download = `manhwa-sheet-config-backup-${new Date(b.at).toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`; a2.click(); return; }
    else if (act === "nodeImgSize" && real) { real.imgSize = Number(a.value) || 0; this.dirty = true; return; }
    else if (act === "nodeImgPos" && real) { real.imgPos = a.value; this.dirty = true; return; }
    else if (act === "toggleEqRoot") { const v = a.dataset.v; const t = c.equipment.roots || []; c.equipment.roots = t.includes(v) ? t.filter(x => x !== v) : [...t, v]; this.dirty = true; }
    else if (act === "nodeToggle" && node) { this.open ||= new Set(); if (this.open.has(node.id)) this.open.delete(node.id); else this.open.add(node.id); return this.render(); }
    else if (act === "nodeFields" && node) { this.sel = this.sel === node.id ? null : node.id; return this.render(); }
    else if (act === "treeExpand") { this.open = new Set(nodes.map(n => n.id)); return this.render(); }
    else if (act === "treeCollapse") { this.open = new Set(this.tab === "creatures" ? [] : c.items.map(r => r.id)); return this.render(); }
    else if (act === "toggleTarget") { const v = a.dataset.v; const t = c.rankColor.targets; c.rankColor.targets = t.includes(v) ? t.filter(x => x !== v) : [...t, v]; this.dirty = true; }
    else if (act === "toggleField" && real) { const f = a.dataset.f; let own = real.fields?.length ? [...real.fields] : [...this.effFields(node)]; own = own.includes(f) ? own.filter(x => x !== f) : [...own, f]; real.fields = own; this.dirty = true; }
    else if (act === "inheritFields" && real) { delete real.fields; this.dirty = true; }
    else if (act === "nodeName" && real) { real.name = a.value; this.dirty = true; return; }
    else if (act === "nodeIcon" && real) { real.icon = a.value; this.dirty = true; return; }
    else if (act === "nodeColor" && real) { real.color = a.value; this.dirty = true; return; }
    else if (act === "nodeAdd" && real) { const name = await ask("Nouvelle sous-catégorie", "Nom"); if (!name) return; real.children ||= []; real.children.push({ id: slug(name) + "_" + uid().slice(0, 4), name, icon: "fa-folder", children: [] }); this.dirty = true; }
    else if (act === "nodeAddRoot") { const cr = this.tab === "creatures"; const name = await ask(cr ? "Nouvelle famille de créatures" : "Nouvelle catégorie de premier niveau", "Nom"); if (!name) return; this.tree.push({ id: slug(name) + "_" + uid().slice(0, 4), name, icon: cr ? "fa-dragon" : "fa-folder", color: "#38a8ff", ...(cr ? {} : { fields: ["rank", "rarity", "quantity", "value", "lore"] }), children: [] }); this.dirty = true; }
    else if ((act === "nodeUp" || act === "nodeDown") && real) { const i = siblings.indexOf(real), j = act === "nodeUp" ? i - 1 : i + 1; if (j < 0 || j >= siblings.length) return; [siblings[i], siblings[j]] = [siblings[j], siblings[i]]; this.dirty = true; }
    else if (act === "nodeDel" && real) { if (real.children?.length) return ui.notifications.warn("Retire d'abord ses sous-catégories.");
      const used = this.usage(real.id); if (used && !await DialogV2.confirm({ window: { title: this.tab === "creatures" ? "Supprimer le type" : "Supprimer la catégorie" }, content: this.tab === "creatures" ? `<p><b>${used}</b> créature${used > 1 ? "s" : ""} de ce monde ${used > 1 ? "sont" : "est"} de type <b>${esc(real.name)}</b>. Elle${used > 1 ? "s ne seront pas supprimées : leur type sera" : " ne sera pas supprimée : son type sera"} à choisir de nouveau. Supprimer quand même ?</p>` : `<p><b>${used}</b> objet${used > 1 ? "s" : ""} de ce monde utilise${used > 1 ? "nt" : ""} <b>${esc(real.name)}</b>. Ils ne seront pas supprimés : ils apparaîtront sur leur fiche en « catégorie retirée » jusqu'à réaffectation. Supprimer quand même ?</p>` })) return;
      siblings.splice(siblings.indexOf(real), 1); this.dirty = true; }
  }
  /* how many items (actors' and world items) point to this category */
  usage(id) { let n = 0; if (this.tab === "creatures") return game.actors.filter(a => a.type === "creature" && a.system.kind === id).length; try { for (const a of game.actors) n += a.items.filter(i => i.system?.category === id).length; n += game.items.filter(i => i.system?.category === id).length; } catch (e) { console.debug("manhwa-sheet", e); } return n; }
  realNode(id) { const walk = arr => { for (const n of arr || []) { if (n.id === id) return n; const r = walk(n.children); if (r) return r; } return null; }; return walk(this.tree); }
}

/* ═══════════ Progression & costs ═══════════
 * 1.56 — nouvelle D.A : rail néon par catégorie (une couleur chacune), bandeau de page avec résumé vivant, panneaux séparés,
 * modes en grosses tuiles, cartes de courbes + graphique comparatif (XP et stats payantes), simulateur, boutons − / + sur les nombres. */
const MODE_IC = { curve: "fa-chart-area", tiers: "fa-stairs", multiplier: "fa-chart-line", manual: "fa-list-ol", simple: "fa-plus-minus", formula: "fa-square-root-variable" };
const PG_TABS = [
  ["paid", "Stats payantes", "fa-coins", "#f5c518", "Ce que coûte chaque point de stat"],
  ["xp", "Expérience", "fa-arrow-trend-up", "#38a8ff", "XP nécessaire pour chaque niveau"],
  ["caps", "Plafonds & paliers", "fa-layer-group", "#b46bff", "Limites et titres de palier"],
  ["sim", "Simulateur", "fa-calculator", "#38e0ff", "Combien coûte un objectif"],
  ["notices", "Annonces", "fa-bell", "#3ddc84", "Niveau gagné, palier atteint"],
  ["desc", "Descriptions", "fa-align-left", "#ff8a3a", "Bulles et résumés dans les tableaux"],
  ["messages", "Messages", "fa-message", "#ff6bd5", "Textes des refus"]
];
const short = n => { n = Number(n) || 0; const a = Math.abs(n); return a >= 1e9 ? `${(n / 1e9).toFixed(a >= 1e10 ? 0 : 1).replace(".", ",")} Md` : a >= 1e6 ? `${(n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(".", ",")} M` : a >= 1e4 ? `${Math.round(n / 1e3)} k` : fmt(Math.round(n)); };
const num = (path, v, { min = 0, max = "", step = 1 } = {}) => `<span class="pg-num"><a data-act="nstep" data-d="${-step}" title="−${step}">−</a><input type="number" data-path="${path}" value="${esc(v ?? "")}" min="${min}"${max !== "" ? ` max="${max}"` : ""} step="${step}"><a data-act="nstep" data-d="${step}" title="+${step}">+</a></span>`;
const panel = (title, icon, body, { hint = "", cls = "", live = "" } = {}) => `<section class="pg-panel ${cls}"${live ? ` data-live="${live}"` : ""}><header><i class="fa-solid ${icon}"></i><b>${title}</b></header>${hint ? `<p class="pg-hint">${hint}</p>` : ""}${body}</section>`;
const field = (label, ctl, cls = "") => `<label class="pg-f ${cls}"><span>${label}</span>${ctl}</label>`;
const tiles = (name, path, cur, list) => `<div class="pg-tiles">${list.map(o => `<label class="pg-tile${cur === o[0] ? " on" : ""}"><input type="radio" name="${name}" data-path="${path}" value="${o[0]}"${cur === o[0] ? " checked" : ""}><i class="fa-solid ${MODE_IC[o[0]] || "fa-circle"}"></i><b>${o[1]}</b><small>${o[2]}</small></label>`).join("")}</div>`;
/* petite courbe (échelle log) et graphique comparatif */
const logPts = (vals, w, h, mn, mx) => vals.map((y, i) => `${(i / Math.max(1, vals.length - 1) * w).toFixed(1)},${(h - 3 - (Math.log10(Math.max(1, y)) - mn) / Math.max(0.01, mx - mn) * (h - 6)).toFixed(1)}`).join(" ");
function spark(cv, base, n) { const v = Array.from({ length: n }, (_, i) => cv.f(i + 1, base)); const lg = v.map(x => Math.log10(Math.max(1, x))); return `<svg viewBox="0 0 160 48" preserveAspectRatio="none"><polyline points="${logPts(v, 160, 48, Math.min(...lg) - 0.05, Math.max(...lg))}"/></svg>`; }
function bigChart(curves, cur, base, n, unit) {
  const W = 640, H = 210; const all = Object.entries(curves).map(([k, cv]) => [k, cv, Array.from({ length: n }, (_, i) => Math.max(1, cv.f(i + 1, base)))]);
  const lg = all.flatMap(x => x[2].map(y => Math.log10(y))); const mn = Math.min(...lg) - 0.05, mx = Math.max(...lg);
  const grid = [0, .25, .5, .75, 1].map(t => { const y = (H - 3 - t * (H - 6)).toFixed(1); return `<line x1="0" x2="${W}" y1="${y}" y2="${y}" class="gl"/><text x="4" y="${Math.max(10, y - 3)}">${short(10 ** (mn + t * (mx - mn)))}</text>`; }).join("");
  const xs = [1, Math.round(n / 4), Math.round(n / 2), Math.round(n * 3 / 4), n].map(v => `<text class="xl" x="${((v - 1) / Math.max(1, n - 1) * W).toFixed(1)}" y="${H + 14}">${v}</text>`).join("");
  const lines = all.sort((a, b) => (a[0] === cur) - (b[0] === cur)).map(([k, cv, v]) => `<polyline class="${k === cur ? "cur" : "ghost"}" style="--cc:${cv.c}" points="${logPts(v, W, H, mn, mx)}"><title>${esc(cv.n)}</title></polyline>`).join("");
  const leg = Object.entries(curves).map(([k, cv]) => `<span class="${k === cur ? "on" : ""}" style="--cc:${cv.c}"><i></i>${esc(cv.n)}</span>`).join("");
  return `<div class="pg-chart"><svg viewBox="0 -2 ${W} ${H + 20}" preserveAspectRatio="none">${grid}${lines}${xs}</svg><div class="pg-leg">${leg}</div><small class="pg-hint">Échelle logarithmique : chaque ligne horizontale multiplie le coût. ${unit}</small></div>`;
}
function curveCards(curves, cur, base, n, name, path, lbl) {
  const tot = cv => { let t = 0; for (let v = 1; v < n; v++) t += Math.round(cv.f(v, base)); return t; }; const mid = Math.max(2, Math.round(n / 2));
  return `<div class="pg-curves">${Object.entries(curves).map(([k, cv]) => `<label class="pg-curve${k === cur ? " on" : ""}" style="--cc:${cv.c}"><input type="radio" name="${name}" data-path="${path}" value="${k}"${k === cur ? " checked" : ""}>
    <header><i class="fa-solid ${cv.ic}"></i><b>${esc(cv.n)}</b>${k === cur ? `<em>Choisie</em>` : ""}</header>${spark(cv, base, n)}<small>${esc(cv.d)}</small>
    <dl><dt>${lbl} 1 → 2</dt><dd>${fmt(Math.round(cv.f(1, base)))}</dd><dt>${mid - 1} → ${mid}</dt><dd>${fmt(Math.round(cv.f(mid - 1, base)))}</dd><dt>${n - 1} → ${n}</dt><dd>${fmt(Math.round(cv.f(n - 1, base)))}</dd><dt>Total 1 → ${n}</dt><dd class="t">${short(tot(cv))}</dd></dl></label>`).join("")}</div>`;
}
export class ProgressionApp extends BaseConfigApp {
  static merged(cfg) { const out = getConfig(true); for (const p of PROG_OWNS) foundry.utils.setProperty(out, p, foundry.utils.deepClone(foundry.utils.getProperty(cfg, p))); return out; }
  static DEFAULT_OPTIONS = { id: "ms-progression", classes: ["ms-progapp"], window: { title: "Progression & coûts", icon: "fa-solid fa-arrow-trend-up" }, position: { width: 1120, height: 800 } };
  static TABS = PG_TABS;
  static RESET = { xp: ["xp.costMode", "xp.simple", "xp.formula", "xp.tiers", "xp.manual", "xp.maxLevel", "xp.curve", "xp.curveBase"], paid: ["progression.paidStats", "progression.payWith", "progression.refundOnLower", "progression.costMode", "progression.tiers", "progression.multiplier", "progression.manual", "progression.curve", "progression.curveBase", "progression.curveMax", "progression.statCurves"], caps: ["progression.capPerStat", "progression.capTotal", "progression.tierEvery", "progression.tierNames"], notices: ["progression.levelUp", "progression.tierUp"], desc: ["descriptions"], messages: ["progression.messages"] };
  /* fenêtre trop étroite (ancienne taille mémorisée) : on l'élargit une fois pour la nouvelle mise en page */
  _onFirstRender(ctx, opts) { super._onFirstRender?.(ctx, opts); setTimeout(() => { if (this.rendered && this.position.width < 1000 && innerWidth > 1100) this.setPosition({ width: Math.min(1120, innerWidth - 60), left: Math.max(10, (innerWidth - Math.min(1120, innerWidth - 60)) / 2) }); }, 60); }
  get tabDef() { return PG_TABS.find(t => t[0] === this.tab) || PG_TABS[0]; }
  async _renderHTML() {
    const T = this.tabDef;
    const nav = PG_TABS.map(t => `<a data-tab="${t[0]}" class="${this.tab === t[0] ? "on" : ""}" style="--pc:${t[3]}"><i class="fa-solid ${t[2]}"></i><span><b>${t[1]}</b><small>${t[4]}</small></span></a>`).join("");
    return `<div class="ms-cfg pg-root" style="--pc:${T[3]}"><nav class="ms-tabs pg-rail"><div class="pg-brand"><i class="fa-solid fa-arrow-trend-up"></i><b>PROGRESSION</b><small>[ SYSTÈME ] COÛTS</small></div>${nav}</nav>
      <section class="ms-cfg-body pg-body"><header class="pg-band"><i class="fa-solid ${T[2]}"></i><div><small>${esc(T[4])}</small><h2>${esc(T[1])}</h2></div><div class="pg-sum" data-live="sum">${this.summary()}</div></header><div class="pg-page">${this.body()}</div></section>
      <footer class="ms-cfg-foot pg-foot"><span class="${this.dirty ? "dirty" : ""}">${this.dirty ? "● Modifications non enregistrées" : "✓ Enregistré"}</span><span class="grow"></span><button data-act="reset"><i class="fa-solid fa-rotate-left"></i> Réinitialiser cette page</button><button data-act="export"><i class="fa-solid fa-download"></i> Exporter</button><button data-act="import"><i class="fa-solid fa-upload"></i> Importer</button><button data-act="save" class="primary"><i class="fa-solid fa-check"></i> Enregistrer</button></footer></div>`;
  }
  _replaceHTML(r, c) { const sc = c.querySelector(".pg-body")?.scrollTop || 0; c.innerHTML = r; this.activate(c.firstElementChild); const b = c.querySelector(".pg-body"); if (b && this._keepTab === this.tab) b.scrollTop = sc; this._keepTab = this.tab; }
  chip(label, v, c) { return `<span class="pg-chip"${c ? ` style="--cc:${c}"` : ""}><small>${label}</small><b>${v}</b></span>`; }
  payRes() { const c = this.cfg; return c.resources.find(r => r.key === c.progression.payWith) || c.resources[0]; }
  summary() { const c = this.cfg, p = c.progression, x = c.xp;
    if (this.tab === "paid") { if (!p.paidStats) return this.chip("Stats payantes", "Désactivées", "#ff6b8a"); const n = Number(p.curveMax) || 100; return this.chip("Payé en", esc(this.payRes()?.name || "?")) + this.chip("Point 1 → 2", fmt(costOfStep(c, 1, {}))) + this.chip(`Stat 1 → 50`, short(costBetween(c, 1, 50, {}))) + this.chip(`Stat 1 → ${n}`, short(costBetween(c, 1, n, {}))); }
    if (this.tab === "xp") return this.chip("Niveau 1 → 2", `${fmt(xpNeeded(c, 1))} XP`) + this.chip("Niveau 49 → 50", `${short(xpNeeded(c, 49))} XP`) + this.chip("Total → 100", `${short(xpBetween(c, 1, 100))} XP`);
    if (this.tab === "caps") return this.chip("Max par stat", p.capPerStat ? fmt(p.capPerStat) : "Propre à chaque stat") + this.chip("Max total", p.capTotal ? fmt(p.capTotal) : "Aucun") + this.chip("Paliers", p.tierEvery ? `tous les ${p.tierEvery}` : "Désactivés");
    if (this.tab === "notices") return this.chip("Niveau", p.levelUp.enabled ? "Annoncé" : "Silencieux", p.levelUp.enabled ? "#3ddc84" : "#8ea6d8") + this.chip("Palier", p.tierUp.enabled ? "Annoncé" : "Silencieux", p.tierUp.enabled ? "#3ddc84" : "#8ea6d8");
    if (this.tab === "sim") return this.chip("Calculé avec", "les réglages affichés");
    if (this.tab === "desc") return this.chip("Replier", c.descriptions.collapse ? `dès ${c.descriptions.minLength} car.` : "Non");
    return this.chip("Messages", "4");
  }
  body() { return ({ paid: () => this.paidTab(), xp: () => this.xpTab(), caps: () => this.capsTab(), sim: () => this.simTab(), notices: () => this.noticesTab(), desc: () => this.descTab(), messages: () => this.msgTab() }[this.tab] || (() => ""))(); }
  /* ── Stats payantes ── */
  paidTab() {
    const c = this.cfg, p = c.progression; const m = p.costMode || "tiers"; const n = Math.max(10, Math.min(999, Number(p.curveMax) || 100));
    const res = c.resources.map(r => `<option value="${esc(r.key)}"${r.key === p.payWith ? " selected" : ""}>${esc(r.name)}</option>`).join("");
    const on = panel("Activation", "fa-power-off", `<div class="pg-row">${chk("progression.paidStats", p.paidStats, "Les stats coûtent une ressource")}${field("Payé avec", `<select data-path="progression.payWith">${res}</select>`)}${chk("progression.refundOnLower", p.refundOnLower, "Baisser une stat rembourse le dernier point")}</div>`, { hint: "Décoché : les boutons − / + de la fiche changent les stats librement." });
    const mode = panel("Modèle de coût", "fa-shapes", tiles("costMode", "progression.costMode", m, [["curve", "Courbes", "8 courbes toutes faites, du point 1 au point 100."], ["tiers", "Par paliers", "« De 11 à 30, chaque point coûte 250 ». Le plus simple."], ["multiplier", "Par formule", "Base + augmentation par point déjà possédé."], ["manual", "Un par un", "Un coût pour chaque valeur, retouchable."]]));
    let ed = "";
    if (m === "curve") { const base = Math.max(1, Number(p.curveBase) || 100); const cur = STAT_CURVES[p.curve] ? p.curve : "square";
      ed = panel("Courbe", "fa-chart-area", `<div class="pg-row">${field("Coût du point 1 → 2 (base)", num("progression.curveBase", base, { min: 1, step: 10 }))}${field("Valeurs affichées (jusqu'à)", num("progression.curveMax", n, { min: 10, max: 999, step: 10 }))}</div>${curveCards(STAT_CURVES, cur, base, n, "statCurve", "progression.curve", "Point")}`, { hint: "Clique une carte pour la choisir. Les chiffres tiennent compte de la base ; le multiplicateur propre à chaque stat s'applique en plus." })
        + panel("Comparaison des 8 courbes", "fa-chart-line", bigChart(STAT_CURVES, cur, base, n, "Coût d'un point selon la valeur de la stat."))
        + panel("Courbe par stat", "fa-sliders", `<table class="pg-table"><thead><tr><th>Stat</th><th>Courbe</th><th>Multiplicateur</th><th>Point 1 → 2</th><th>Total 1 → 50</th><th>Total 1 → ${n}</th></tr></thead><tbody>${c.stats.map(st => { const k = p.statCurves?.[st.key] || ""; return `<tr><td><b>${esc(st.name)}</b></td><td><select data-path="progression.statCurves.${st.key}"><option value="">Globale (${esc(STAT_CURVES[cur].n)})</option>${Object.entries(STAT_CURVES).map(([ck, cv]) => `<option value="${ck}"${ck === k ? " selected" : ""}>${esc(cv.n)}</option>`).join("")}</select></td><td>×${esc(st.costMult || 1)}</td><td>${fmt(costOfStep(c, 1, st))}</td><td>${short(costBetween(c, 1, 50, st))}</td><td class="t">${short(costBetween(c, 1, n, st))}</td></tr>`; }).join("")}</tbody></table>`, { hint: "Une stat peut suivre sa propre courbe (ex. la Chance en Abîme). Le multiplicateur se règle dans Configuration de la fiche › Stats." }); }
    else if (m === "tiers") ed = panel("Paliers", "fa-stairs", `<table class="pg-table tiers"><thead><tr><th>De la valeur</th><th>À la valeur</th><th>Coût d'un point</th><th></th></tr></thead><tbody>${p.tiers.map((t, i) => `<tr style="--tc:${["#5aff9a", "#7fd6ff", "#b46bff", "#f5c518", "#ff8a3a", "#ff4d6a"][i % 6]}"><td>${num(`progression.tiers.${i}.from`, t.from)}</td><td>${num(`progression.tiers.${i}.to`, t.to)}</td><td>${num(`progression.tiers.${i}.cost`, t.cost, { step: 50 })}</td><td>${rowBtns("progression.tiers", i, p.tiers.length)}</td></tr>`).join("")}</tbody></table><button class="pg-add" data-act="addTier"><i class="fa-solid fa-plus"></i> Ajouter un palier</button>`, { hint: "Au-delà du dernier palier, son coût continue de s'appliquer." });
    else if (m === "multiplier") ed = panel("Formule", "fa-chart-line", `<div class="pg-row">${field("Coût du premier point", num("progression.multiplier.base", p.multiplier.base, { step: 10 }))}${field("Augmentation par point possédé", num("progression.multiplier.perPoint", p.multiplier.perPoint, { step: 5 }))}</div>`, { hint: "Coût de v → v + 1 = base + augmentation × (v − 1). Exemple : 100 + 25 × (v − 1) → 100, 125, 150…" });
    else ed = panel("Un par un", "fa-list-ol", `<p class="pg-hint">Remplir depuis : <a data-act="paidFill" data-from="curve">la courbe choisie</a> · <a data-act="paidFill" data-from="tiers">les paliers</a> · <a data-act="paidFill" data-from="multiplier">la formule</a>, puis ajuster.</p><div class="pg-manual">${Array.from({ length: n - 1 }, (_, i) => i + 1).map(v => `<label><span>${v} → ${v + 1}</span>${inp(`progression.manual.${v}`, p.manual[v] ?? "", "number")}</label>`).join("")}</div>`);
    return on + mode + ed + panel("Aperçu (stat ×1)", "fa-calculator", `<div class="pg-live">${this.paidPreview()}</div>`, { live: "paidPrev" });
  }
  paidPreview() { const c = this.cfg; return `<div class="pg-chips">${[10, 25, 50, 75, 100].map(v => this.chip(`1 → ${v}`, short(costBetween(c, 1, v, {})))).join("")}</div><div class="pg-chips sub">${[1, 10, 25, 50, 75, 99].map(v => this.chip(`point ${v} → ${v + 1}`, fmt(costOfStep(c, v, {})), "#8ea6d8")).join("")}</div>`; }
  /* ── Expérience ── */
  xpPreview() { const c = this.cfg; return `<div class="pg-chips">${[10, 20, 50, 100].map(l => this.chip(`Niv. 1 → ${l}`, `${short(xpBetween(c, 1, l))} XP`)).join("")}</div><div class="pg-chips sub">${[1, 2, 5, 10, 20, 50, 99].map(l => this.chip(`${l} → ${l + 1}`, fmt(xpNeeded(c, l)), "#8ea6d8")).join("")}</div>`; }
  xpTab() {
    const c = this.cfg, x = c.xp; const m = x.costMode || "simple"; const maxL = Math.max(10, Math.min(500, Number(x.maxLevel) || 100));
    const mode = panel("Modèle", "fa-shapes", tiles("xpCostMode", "xp.costMode", m, [["curve", "Courbes", "8 courbes toutes faites jusqu'au niveau 100."], ["simple", "Simple", "Une base + tant par niveau : 100 + 50 × niveau."], ["tiers", "Par paliers", "« Du niveau 11 au 30, 1 000 XP par niveau »."], ["manual", "Un par un", "L'XP de chaque niveau, saisie à la main."], ["formula", "Formule", "Ta propre formule avec @level."]]), { hint: "Le passage de niveau (automatique ou bouton « Niveau + ») et le style de la barre se règlent dans Configuration de la fiche › Fonctions & jauges." });
    let ed;
    if (m === "curve") { const base = Math.max(1, Number(x.curveBase) || 100); const cur = XP_CURVES[x.curve] ? x.curve : "classic";
      ed = panel("Courbe", "fa-chart-area", `<div class="pg-row">${field("XP du niveau 1 → 2 (base)", num("xp.curveBase", base, { min: 1, step: 10 }))}</div>${curveCards(XP_CURVES, cur, base, 100, "xpCurve", "xp.curve", "Niv.")}`, { hint: "Clique une carte pour la choisir. Pour retoucher un niveau précis : « Un par un » puis « Remplir depuis la courbe »." })
        + panel("Comparaison des 8 courbes", "fa-chart-line", bigChart(XP_CURVES, cur, base, 100, "XP pour passer au niveau suivant.")); }
    else if (m === "tiers") ed = panel("Paliers", "fa-stairs", `<table class="pg-table tiers"><thead><tr><th>Du niveau</th><th>Au niveau</th><th>XP par niveau</th><th></th></tr></thead><tbody>${x.tiers.map((t, i) => `<tr style="--tc:${["#5aff9a", "#7fd6ff", "#b46bff", "#f5c518", "#ff8a3a", "#ff4d6a"][i % 6]}"><td>${num(`xp.tiers.${i}.from`, t.from)}</td><td>${num(`xp.tiers.${i}.to`, t.to)}</td><td>${num(`xp.tiers.${i}.cost`, t.cost, { step: 100 })}</td><td>${rowBtns("xp.tiers", i, x.tiers.length)}</td></tr>`).join("")}</tbody></table><button class="pg-add" data-act="xpAddTier"><i class="fa-solid fa-plus"></i> Ajouter un palier</button>`, { hint: "Au-delà du dernier palier, son coût continue de s'appliquer." });
    else if (m === "manual") ed = panel("Un par un", "fa-list-ol", `<div class="pg-row">${field("Niveaux affichés", num("xp.maxLevel", maxL, { min: 10, max: 500, step: 10 }))}</div><p class="pg-hint">Remplir depuis : <a data-act="xpFill" data-from="curve">la courbe choisie</a> · <a data-act="xpFill" data-from="simple">le mode simple</a> · <a data-act="xpFill" data-from="tiers">les paliers</a> · <a data-act="xpFill" data-from="formula">la formule</a>, puis ajuster. Case vide = même valeur que le niveau précédent.</p><div class="pg-manual">${Array.from({ length: maxL }, (_, i) => i + 1).map(l => `<label><span>${l} → ${l + 1}</span>${inp(`xp.manual.${l}`, x.manual?.[l] ?? "", "number", 'min="0"')}</label>`).join("")}</div>`);
    else if (m === "formula") ed = panel("Formule", "fa-square-root-variable", field("Formule (@level = niveau actuel)", inp("xp.formula", x.formula, "text", 'placeholder="@level * @level * 20 + 100"'), "wide"), { hint: "Nombres, + − × ÷ et parenthèses. Exemples : <code>@level * 100</code> (linéaire), <code>@level * @level * 25 + 75</code> (s'accélère)." });
    else ed = panel("Simple", "fa-plus-minus", `<div class="pg-row">${field("Base", num("xp.simple.base", x.simple?.base ?? 100, { step: 10 }))}${field("En plus, par niveau", num("xp.simple.perLevel", x.simple?.perLevel ?? 50, { step: 10 }))}</div>`, { hint: "XP pour passer du niveau N au suivant = base + par niveau × N." });
    return mode + ed + panel("Aperçu", "fa-calculator", `<div class="pg-live">${this.xpPreview()}</div>`, { live: "xpPrev" });
  }
  capsTab() { const p = this.cfg.progression;
    return panel("Plafonds", "fa-ban", `<div class="pg-row">${field("Max par stat (0 = le max propre de chaque stat)", num("progression.capPerStat", p.capPerStat, { step: 5 }))}${field("Max total de toutes les stats (0 = aucun)", num("progression.capTotal", p.capTotal, { step: 10 }))}</div>`)
      + panel("Paliers (titres sur la carte du joueur)", "fa-layer-group", `<div class="pg-row">${field("Un palier toutes les N valeurs (0 = désactivé)", num("progression.tierEvery", p.tierEvery))}</div>${field("Noms des paliers, séparés par des virgules", `<input type="text" data-path="progression.tierNames" data-list="1" value="${esc(p.tierNames.join(", "))}">`, "wide")}<div class="pg-tiers">${p.tierNames.map((t, i) => `<span style="--tc:hsl(${200 + i * 22} 90% 65%)"><small>${p.tierEvery ? `${i * p.tierEvery + 1} – ${(i + 1) * p.tierEvery}` : "—"}</small><b>${esc(t)}</b></span>`).join("")}</div>`); }
  noticesTab() { const p = this.cfg.progression;
    return panel("Passage de niveau", "fa-arrow-up", `<div class="pg-row">${chk("progression.levelUp.enabled", p.levelUp.enabled, "Annoncer quand un personnage gagne un niveau")}${chk("progression.levelUp.chat", p.levelUp.chat, "Carte dans le chat du joueur (avec « Partager »)")}</div>${field("Texte — {name} {level}", inp("progression.levelUp.text", p.levelUp.text), "wide")}`, { hint: "Notification au centre de l'écran du joueur (Notifications Manhwa)." })
      + panel("Palier de stat atteint", "fa-layer-group", `<div class="pg-row">${chk("progression.tierUp.enabled", p.tierUp.enabled, "Annoncer quand une stat entre dans un nouveau palier")}${chk("progression.tierUp.chat", p.tierUp.chat, "Aussi dans le chat")}</div>${field("Texte — {name} {stat} {tier} {value}", inp("progression.tierUp.text", p.tierUp.text), "wide")}`); }
  descTab() { const c = this.cfg;
    return panel("Descriptions longues dans les tableaux", "fa-compress", `<div class="pg-row">${chk("descriptions.collapse", c.descriptions.collapse, "Replier : résumé court, clic pour lire la suite")}${field("Replier à partir de (caractères)", num("descriptions.minLength", c.descriptions.minLength, { step: 10 }))}</div>`)
      + panel("Bulles de description", "fa-message", `<div class="pg-row wrap">${field("Largeur de la bulle (px)", num("descriptions.width", c.descriptions.width ?? 480, { min: 300, max: 700, step: 10 }))}${field("Hauteur max d'une page (px)", num("descriptions.pageH", c.descriptions.pageH ?? 340, { min: 150, max: 600, step: 10 }))}${field("Taille du texte (px)", num("descriptions.font", c.descriptions.font ?? 12.5, { min: 10, max: 18, step: 0.5 }))}${field("Colonne Description, largeur max (px)", num("descriptions.colW", c.descriptions.colW ?? 300, { min: 120, max: 600, step: 10 }))}${field("Résumé : lignes (1 ou 2)", num("descriptions.lines", c.descriptions.lines ?? 1, { min: 1, max: 2 }))}</div>${chk("descriptions.anim", c.descriptions.anim !== false, "Effet de page qui tourne")}<div class="ms-desc-prev"><b>Aperçu (clique)</b>${descCell(DESC_SAMPLE, { ...c.descriptions, collapse: true })}</div>`, { hint: "Au-delà d'une page, la bulle se découpe en pages (blocs, paragraphes, phrases, puis mots)." }); }
  msgTab() { const p = this.cfg.progression; return panel("Messages de refus", "fa-message", [["locked", "Stat scellée", "fa-lock"], ["cap", "Plafond de stat atteint", "fa-ban"], ["total", "Plafond total atteint", "fa-layer-group"], ["broke", "Ressource insuffisante", "fa-coins"]].map(m => field(`<i class="fa-solid ${m[2]}"></i> ${m[1]}`, inp(`progression.messages.${m[0]}`, p.messages[m[0]]), "wide")).join(""), { hint: "{resource} = nom de la ressource qui paie." }); }
  /* ── Simulateur (réglages affichés, même non enregistrés) ── */
  simTab() { const c = this.cfg; const S = this.sim ||= { kind: "stat" };
    const actors = game.actors.filter(a => ["character", "npc"].includes(a.type)).sort((a, b) => (b.hasPlayerOwner - a.hasPlayerOwner) || a.name.localeCompare(b.name, "fr"));
    const a = game.actors.get(S.actor) || actors[0]; if (a) S.actor = a.id;
    const st = c.stats.find(x => x.key === S.stat) || c.stats[0]; if (st) S.stat = st.key;
    const curV = a ? (S.kind === "stat" ? Number(a.system.stats?.[st?.key]) || 1 : Number(a.system.level) || 1) : 1;
    const from = Math.max(1, Number(S.from) || curV); const to = Math.max(from + 1, Number(S.to) || from + 10);
    const sel = `<div class="pg-row wrap">${field("Personnage", `<select data-act="sim" data-k="actor">${actors.map(x => `<option value="${x.id}"${x.id === a?.id ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>`)}
      ${field("Objectif", `<div class="pg-seg">${[["stat", "Une stat", "fa-chart-simple"], ["level", "Un niveau", "fa-arrow-trend-up"]].map(k => `<a data-act="simKind" data-v="${k[0]}" class="${S.kind === k[0] ? "on" : ""}"><i class="fa-solid ${k[2]}"></i>${k[1]}</a>`).join("")}</div>`)}
      ${S.kind === "stat" ? field("Stat", `<select data-act="sim" data-k="stat">${c.stats.map(x => `<option value="${x.key}"${x.key === st?.key ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>`) : ""}
      ${field("De", `<input type="number" data-act="sim" data-k="from" value="${from}" min="1">`)}${field("À", `<input type="number" data-act="sim" data-k="to" value="${to}" min="2">`)}<a class="pg-add" data-act="simReset"><i class="fa-solid fa-rotate"></i> Valeur actuelle</a></div>`;
    let out;
    if (S.kind === "stat") { const res = this.payRes(); const cost = costBetween(c, from, to, st); const have = a ? Number(a.system.resources?.[res?.key]) || 0 : 0; const miss = Math.max(0, cost - have); const pct = cost ? Math.min(100, have / cost * 100) : 100;
      out = `<div class="pg-sim"><div class="big"><small>${esc(st?.name || "Stat")} ${from} → ${to}${c.progression.paidStats ? "" : " · stats payantes désactivées"}</small><b>${fmt(cost)}</b><em>${esc(res?.name || "")}</em></div><div class="bar"><i style="width:${pct}%"></i></div><div class="pg-chips">${this.chip("Possédé", fmt(have), "#3ddc84")}${this.chip("Manque", miss ? fmt(miss) : "Rien", miss ? "#ff4d6a" : "#3ddc84")}${this.chip("Point suivant", fmt(costOfStep(c, from, st)))}${this.chip("Dernier point", fmt(costOfStep(c, to - 1, st)))}${this.chip("Courbe", esc(c.progression.costMode === "curve" ? STAT_CURVES[statCurveOf(c, st)].n : { tiers: "Paliers", multiplier: "Formule", manual: "Un par un" }[c.progression.costMode] || "—"))}</div></div>`; }
    else { const xpNow = from === curV && a ? Number(a.system.xp) || 0 : 0; const need = Math.max(0, xpBetween(c, from, to) - xpNow); const pct = need ? Math.min(100, xpNow / (need + xpNow) * 100) : 100;
      out = `<div class="pg-sim lv"><div class="big"><small>Niveau ${from} → ${to}</small><b>${fmt(need)}</b><em>XP</em></div><div class="bar"><i style="width:${pct}%"></i></div><div class="pg-chips">${this.chip("XP actuelle", fmt(xpNow), "#3ddc84")}${this.chip("Niveau suivant", `${fmt(xpNeeded(c, from))} XP`)}${this.chip("Dernier niveau", `${fmt(xpNeeded(c, to - 1))} XP`)}${this.chip("Niveaux", fmt(to - from))}</div></div>`; }
    return panel("Objectif", "fa-crosshairs", sel, { hint: "Calculé avec les réglages affichés dans cette fenêtre, même non enregistrés : essaie une courbe, regarde le résultat ici." }) + panel("Résultat", "fa-calculator", out, { cls: "pg-res" }); }
  liveRefresh() { const r = this.element; if (!r) return; const s = r.querySelector('[data-live="sum"]'); if (s) s.innerHTML = this.summary(); const pp = r.querySelector('[data-live="paidPrev"] .pg-live'); if (pp) pp.innerHTML = this.paidPreview(); const xp = r.querySelector('[data-live="xpPrev"] .pg-live'); if (xp) xp.innerHTML = this.xpPreview(); const f = r.querySelector(".pg-foot span"); if (f) { f.className = "dirty"; f.textContent = "● Modifications non enregistrées"; } }
  onChanged(path, el) {
    if (path.startsWith("descriptions.")) { const pv = this.element.querySelector(".ms-desc-prev"); if (pv) pv.innerHTML = `<b>Aperçu (clique)</b>${descCell(DESC_SAMPLE, { ...this.cfg.descriptions, collapse: true })}`; }
    if (el.type === "radio" || el.type === "checkbox" || el.tagName === "SELECT" || ["xp.maxLevel", "xp.curveBase", "progression.curveBase", "progression.curveMax", "progression.tierNames", "progression.tierEvery"].includes(path)) return this.render();
    this.liveRefresh(); }
  async act(act, a) {
    const x = this.cfg.xp, p = this.cfg.progression;
    if (act === "nstep") { const i = a.parentElement.querySelector("input"); const d = Number(a.dataset.d) || 1; let v = (Number(i.value) || 0) + d; if (i.min !== "") v = Math.max(Number(i.min), v); if (i.max !== "") v = Math.min(Number(i.max), v); i.value = Math.round(v * 100) / 100; i.dispatchEvent(new Event("change", { bubbles: true })); return; }
    if (act === "simKind") { this.sim.kind = a.dataset.v; this.sim.from = this.sim.to = null; return this.render(); }
    if (act === "simReset") { this.sim.from = this.sim.to = null; return this.render(); }
    if (act === "xpAddTier") { const last = x.tiers[x.tiers.length - 1]; x.tiers.push({ from: (Number(last?.to) || 0) + 1, to: (Number(last?.to) || 0) + 10, cost: last ? Number(last.cost) * 2 : 300 }); this.dirty = true; return this.render(); }
    if (act === "xpFill") { const from = a.dataset.from; const tmp = { xp: { ...foundry.utils.deepClone(x), costMode: from } }; if (from === "formula" && !x.formula) return ui.notifications.warn("Aucune formule saisie (mode Formule)."); const n = Math.max(10, Math.min(500, Number(x.maxLevel) || 100)); x.manual = []; for (let l = 1; l <= n; l++) x.manual[l] = xpNeeded(tmp, l); this.dirty = true; return this.render(); }
    if (act === "paidFill") { const tmp = { progression: { ...foundry.utils.deepClone(p), costMode: a.dataset.from } }; const n = Math.max(10, Math.min(999, Number(p.curveMax) || 100)); const man = []; for (let v = 1; v < n; v++) man[v] = costOfStep(tmp, v, {}); p.manual = man; this.dirty = true; return this.render(); }
    return super.act(act, a);
  }
  async extraAct(act, el) {
    const p = this.cfg.progression;
    if (act === "sim") { this.sim[el.dataset.k] = el.value; if (el.dataset.k === "actor" || el.dataset.k === "stat") this.sim.from = this.sim.to = null; return this.render(); }
    if (act === "addTier") { const last = p.tiers[p.tiers.length - 1]; p.tiers.push({ from: (last?.to || 0) + 1, to: (last?.to || 0) + 10, cost: last ? last.cost * 2 : 100 }); this.dirty = true; }
  }
}

/* icon picker: a grid of curated Font Awesome Free icons, with a filter */
async function pickIcon(current) {
  const grid = ICONS.map(i => `<a class="ms-ico${i === current ? " on" : ""}" data-i="${i}" title="${i}"><i class="fa-solid ${i}"></i></a>`).join("");
  return DialogV2.prompt({ window: { title: "Choisir une icône", icon: "fa-solid fa-icons" }, classes: ["ms-dialog", "ms-iconpick"], position: { width: 560 },
    content: `<div class="ms-form"><input type="text" class="q" placeholder="Filtrer… (ex. fire, hand, shield)" autofocus><div class="ms-icogrid">${grid}</div><input type="hidden" name="v" value="${esc(current || "")}"><p class="hint">Toute autre classe Font Awesome Free solid peut être saisie ici :</p><input type="text" name="custom" placeholder="fa-…"></div>`,
    ok: { label: "Utiliser cette icône", callback: (ev, btn) => btn.form.elements.custom.value.trim() || btn.form.elements.v.value },
    render: (ev, dlg) => { const el = dlg?.element ?? dlg; const q = el.querySelector(".q"), hv = el.querySelector('[name="v"]'); q.addEventListener("input", () => { const t = q.value.toLowerCase(); el.querySelectorAll(".ms-ico").forEach(x => x.style.display = x.dataset.i.includes(t) ? "" : "none"); }); el.querySelectorAll(".ms-ico").forEach(x => x.addEventListener("click", () => { el.querySelectorAll(".ms-ico").forEach(y => y.classList.remove("on")); x.classList.add("on"); hv.value = x.dataset.i; })); } });
}
async function ask(title, label) { const r = await DialogV2.prompt({ window: { title }, classes: ["ms-dialog"], content: `<div class="ms-form"><label>${esc(label)}<input type="text" name="v" autofocus></label></div>`, ok: { label: "OK", callback: (ev, btn) => btn.form.elements.v.value.trim() } }); return r || null; }
