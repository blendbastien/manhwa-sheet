/* Manhwa Sheet 1.69 — LIEUX D'ORIGINE : galaxie › système › planète › lune.
 * La liste « Origines » de la configuration (Système, Eos, les mondes…) reste la liste du MJ et passe en tête.
 * En dessous, tout l'univers de la Carte Stellaire (si le module est actif) : on peut s'arrêter à n'importe quel niveau.
 * Valeur enregistrée dans `system.origin` :
 *   - la clé d'une Origine de la configuration (inchangé : « nova », « eos »…) ;
 *   - ou `@<clé du lieu>|<nom>` pour un lieu de l'univers (le nom est gardé dans la valeur : il s'affiche même sans la Carte).
 * Une planète qui porte le nom d'une Origine de la configuration (Nova, Eryndor…) EST cette Origine : on enregistre sa clé.
 * L'univers (1 Mo) n'est lu qu'au premier besoin (ouverture du sélecteur, filtre de la Boutique, fiche qui porte un lieu).
 * API : MANHWA.places = { load, ready, tree, info, label, within, fromName, pick, button } ; hook « manhwaPlaces » quand l'univers est lu. */
import { SYS, esc, getConfig, SOLAR_ORIGINS } from "./config.js";

const CARTE = "carte-stellaire-manhwa";
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const fr = (a, b) => String(a.name).localeCompare(String(b.name), "fr", { numeric: true });
const KIND = { world: ["Monde", "fa-earth-asia"], gal: ["Galaxie", "fa-hurricane"], sys: ["Système", "fa-sun"], pl: ["Planète", "fa-globe"], moon: ["Lune", "fa-moon"], place: ["Lieu", "fa-location-dot"], text: ["Origine", "fa-earth-asia"] };
const GREY = "#9fb0d4";
const SOLAR = new Set(SOLAR_ORIGINS.map(o => o.key));   /* 1.71 : planètes du Système solaire, à part dans le sélecteur */

const S = { state: "idle", promise: null, nodes: new Map(), roots: [], counts: { gal: 0, sys: 0, pl: 0, moon: 0 }, byName: new Map() };

const carteOn = () => !!game.modules.get(CARTE)?.active;
const origins = () => { try { return getConfig().origins || []; } catch (e) { return []; } };
const originOf = v => { if (v == null || v === "") return null; const n = norm(v); return origins().find(o => o.key === v) || origins().find(o => norm(o.name) === n) || null; };
const parse = v => { const s = String(v ?? ""); if (!s.startsWith("@")) return null; const i = s.indexOf("|"); return i < 0 ? { key: s.slice(1), name: s.slice(1) } : { key: s.slice(1, i), name: s.slice(i + 1) }; };
const valueOf = node => `@${node.key}|${node.name}`;

function add(key, name, kind, color, parent, extra = {}) {
  const n = { key, name: String(name || "?"), kind, color: color || parent?.color || GREY, parent: parent || null, children: [], norm: norm(name), ...extra };
  S.nodes.set(key, n); if (parent) parent.children.push(n); else S.roots.push(n); S.counts[kind]++;
  const l = S.byName.get(n.norm); if (l) l.push(n); else S.byName.set(n.norm, [n]); return n;
}
function build(u) {
  S.nodes.clear(); S.roots = []; S.byName.clear(); S.counts = { gal: 0, sys: 0, pl: 0, moon: 0 };
  for (const [gid, g] of Object.entries(u?.gal || {})) {
    const G = add(`g:${gid}`, g.n, "gal", u.galmeta?.[gid]?.c, null);
    for (const s of g.systems || []) {
      const Sy = add(String(s.id), s.n, "sys", s.star?.c || G.color, G, { major: !!s.host });
      for (const p of s.planets || []) {
        const P = add(String(p.id), p.n, "pl", p.c, Sy, { major: !!p.ref?.maj });
        (p.moons || []).forEach((m, i) => add(`${p.id}~${i}`, m.n, "moon", m.c, P));
      }
    }
  }
  const order = (a, b) => (b.major ? 1 : 0) - (a.major ? 1 : 0) || fr(a, b);
  S.roots.sort(fr); for (const n of S.nodes.values()) n.children.sort(order);
}
/** lit l'univers de la Carte Stellaire (une seule fois) ; ne lève jamais d'erreur : sans la Carte, l'arbre est vide */
export function load() {
  if (S.promise) return S.promise;
  S.promise = (async () => {
    if (!carteOn()) { S.state = "absent"; return false; }
    S.state = "loading";
    try { const r = await fetch(foundry.utils.getRoute(`modules/${CARTE}/data/universe.json`)); if (!r.ok) throw new Error(`univers illisible (${r.status})`); build(await r.json()); S.state = "ready"; }
    catch (e) { console.warn(SYS, "lieux d'origine : univers de la Carte Stellaire illisible", e); S.state = "error"; S.promise = null; return false; }
    try { refreshButtons(); Hooks.callAll("manhwaPlaces", { counts: { ...S.counts } }); } catch (e) { console.debug(SYS, e); }
    return true;
  })();
  return S.promise;
}
const ready = () => S.state === "ready";
const pathOfNode = n => { const p = []; for (let x = n; x; x = x.parent) p.unshift(x); return p; };
/** le lieu de l'univers qui correspond à une Origine de la configuration : sa planète majeure, sinon la galaxie du même nom */
function nodeOfOrigin(o) { if (!ready() || !o) return null; const l = S.byName.get(norm(o.name)) || []; return l.find(n => n.kind === "pl" && n.major) || l.find(n => n.kind === "gal") || null; }
/** l'Origine de la configuration que représente ce lieu (planète majeure ou galaxie du même nom) */
function originOfNode(n) { if (!n || !(n.kind === "gal" || (n.kind === "pl" && n.major))) return null; const o = origins().find(x => norm(x.name) === n.norm); return o && nodeOfOrigin(o) === n ? o : null; }
function nodeOf(v) {
  const p = parse(v); if (p) return ready() ? (S.nodes.get(p.key) || (S.byName.get(norm(p.name)) || [])[0] || null) : null;
  if (!ready() || v == null || v === "") return null; const l = S.byName.get(norm(v)) || [];
  return l.find(n => n.kind === "gal") || l.find(n => n.kind === "pl" && n.major) || (l.length === 1 ? l[0] : null);
}

/** tout ce qu'on sait d'une valeur d'origine : { value, name, kind, kindLabel, icon, color, path: [noms], known } ; null si vide */
export function info(v) {
  if (v == null || v === "") return null;
  const mk = (value, name, kind, color, path, known = true) => ({ value, name, kind, kindLabel: KIND[kind][0], icon: KIND[kind][1], color: color || GREY, path, known });
  const o = originOf(v);
  if (o) { const n = nodeOfOrigin(o); return mk(o.key, o.name, "world", o.color || n?.color, n ? pathOfNode(n).map(x => x.name) : [o.name]); }
  const n = nodeOf(v);
  if (n) { const oo = originOfNode(n); if (oo) return mk(oo.key, oo.name, "world", oo.color || n.color, pathOfNode(n).map(x => x.name)); return mk(valueOf(n), n.name, n.kind, n.color, pathOfNode(n).map(x => x.name)); }
  const p = parse(v); if (p) return mk(String(v), p.name, "place", GREY, [p.name], false);
  return mk(String(v), String(v), "text", GREY, [String(v)], false);
}
export const label = v => info(v)?.name || "";
/** valeur à enregistrer pour un nom (objets de la Boutique : « Eos », « Holstein »…) */
export function fromName(name) { const i = info(name); return i ? i.value : ""; }
/* jetons d'identité : la valeur elle-même et tout ce qui la contient */
function chain(v) {
  const out = new Set(); if (v == null || v === "") return out;
  const o = originOf(v); let n = o ? nodeOfOrigin(o) : nodeOf(v);
  if (o) out.add(`o:${o.key}`);
  if (!o && !n) { const p = parse(v); out.add(p ? p.key : `t:${norm(v)}`); return out; }
  for (let x = n; x; x = x.parent) { out.add(x.key); const oo = originOfNode(x); if (oo) out.add(`o:${oo.key}`); }
  return out;
}
function ident(v) { const o = originOf(v); if (o) return `o:${o.key}`; const n = nodeOf(v); if (n) { const oo = originOfNode(n); return oo ? `o:${oo.key}` : n.key; } const p = parse(v); return p ? p.key : `t:${norm(v)}`; }
/** vrai si `value` est `filter` ou se trouve dedans (une planète est dans son système, dans sa galaxie) */
export function within(value, filter) { if (filter == null || filter === "") return true; if (value == null || value === "") return false; return chain(value).has(ident(filter)); }
/** arbre en lecture seule : [{ key, value, name, kind, color, major, children }] */
export function tree() { const out = n => ({ key: n.key, value: info(valueOf(n)).value, name: n.name, kind: n.kind, color: n.color, major: !!n.major, children: n.children.map(out) }); return S.roots.map(out); }

/* ───────── bouton affiché sur les fiches ───────── */
const tip = i => i ? (i.path.length > 1 ? i.path.join(" › ") : `${i.kindLabel} : ${i.name}`) : "Choisir une origine";
/** bouton « Origine » : il ouvre le sélecteur puis enregistre la valeur dans le document (`uuid`, `path`) */
export function button({ value = "", uuid = "", path = "system.origin", disabled = false, empty = "—" } = {}) {
  const i = info(value); if (i && !i.known && parse(value)) load();
  return `<button type="button" class="ms-orbtn${i ? "" : " none"}" data-ms-origin data-uuid="${esc(uuid)}" data-path="${esc(path)}" data-value="${esc(value ?? "")}" data-empty="${esc(empty)}" data-tooltip="${esc(tip(i))}" style="--c:${esc(i?.color || GREY)}"${disabled ? " disabled" : ""}><i class="dot"></i><span class="t">${esc(i?.name || empty)}</span><i class="fa-solid fa-chevron-down cv"></i></button>`;
}
function paint(b, v) { const i = info(v); b.dataset.value = v ?? ""; b.classList.toggle("none", !i); b.style.setProperty("--c", i?.color || GREY); b.dataset.tooltip = tip(i); const t = b.querySelector(".t"); if (t) t.textContent = i?.name || b.dataset.empty || "—"; }
function refreshButtons() { document.querySelectorAll("[data-ms-origin]").forEach(b => paint(b, b.dataset.value)); }
async function onButton(b) {
  if (b.disabled || b.dataset.busy) return; b.dataset.busy = "1";
  try {
    const v = await pick({ value: b.dataset.value });
    if (v === undefined || v === b.dataset.value) return;
    const doc = b.dataset.uuid ? await fromUuid(b.dataset.uuid) : null;
    if (doc) await doc.update({ [b.dataset.path || "system.origin"]: v });
    if (b.isConnected) paint(b, v);
    b.dispatchEvent(new CustomEvent("ms-origin", { bubbles: true, detail: { value: v } }));
  } catch (e) { console.error(SYS, "origine", e); ui.notifications?.error("L'origine n'a pas pu être enregistrée."); }
  finally { delete b.dataset.busy; }
}

/* ───────── sélecteur ───────── */
const subOf = n => { const c = n.children.length; if (!c) return ""; const w = n.kind === "gal" ? ["système", "systèmes"] : n.kind === "sys" ? ["planète", "planètes"] : ["lune", "lunes"]; return `${c} ${w[c > 1 ? 1 : 0]}`; };
const nf = n => Number(n).toLocaleString("fr-FR");
let OPEN = null;

/** ouvre le sélecteur. Rend la valeur choisie, "" pour « aucune », ou undefined si la fenêtre est fermée sans choisir.
 * options : value (valeur actuelle), title, noneLabel (libellé du choix vide), extra: [{ value, name, color }] (entrées en plus, en tête) */
export async function pick({ value = "", title = "Origine", noneLabel = "Aucune", extra = [] } = {}) {
  try { OPEN?.close(); } catch (e) { console.debug(SYS, e); }
  await load();
  const { ApplicationV2 } = foundry.applications.api;
  return new Promise(resolve => {
    let cur = info(value)?.value ?? "", done = false;
    const finish = v => { if (done) return; done = true; resolve(v); };
    const worlds = [...origins().map(o => ({ value: o.key, name: o.name, color: o.color || "#7cc4ff" })), ...extra.filter(x => x?.name && !originOf(x.value ?? x.name) && !nodeOf(x.value ?? x.name)).map(x => ({ value: x.value ?? x.name, name: x.name, color: x.color || GREY }))];
    const row = (n, sub = null) => { const v = info(valueOf(n)); const kids = n.children.length;
      return `<div class="opk-row k-${n.kind}${n.major ? " major" : ""}${v.value === cur ? " on" : ""}" data-k="${esc(n.key)}" data-v="${esc(v.value)}" style="--c:${esc(v.color)}">${sub == null ? `<a class="opk-cv${kids ? "" : " off"}" data-tog><i class="fa-solid fa-chevron-right"></i></a>` : ""}<i class="opk-ic fa-solid ${KIND[n.kind][1]}"></i><span class="opk-n">${esc(n.name)}</span>${n.major && n.kind === "pl" ? `<em class="opk-tag">monde</em>` : ""}<em class="opk-sub">${esc(sub ?? subOf(n))}</em></div>${sub == null && kids ? `<div class="opk-kids" hidden></div>` : ""}`; };
    const chip = w => `<a class="opk-chip${w.value === cur ? " on" : ""}" data-v="${esc(w.value)}" style="--c:${esc(w.color)}"><i class="dot"></i>${esc(w.name)}</a>`;
    const treeNote = ready() ? `<em>${nf(S.counts.gal)} galaxies · ${nf(S.counts.sys)} systèmes · ${nf(S.counts.pl)} planètes · ${nf(S.counts.moon)} lunes</em>` : "";
    const treeBody = ready() ? S.roots.map(n => row(n)).join("") : `<p class="opk-empty"><i class="fa-solid fa-circle-info"></i> ${S.state === "absent" ? "La Carte Stellaire n'est pas active : seuls les mondes de la liste sont proposés." : "L'univers de la Carte Stellaire n'a pas pu être lu. Les mondes de la liste restent disponibles."}</p>`;
    const html = `<div class="opk"><div class="opk-top"><i class="fa-solid fa-magnifying-glass"></i><input type="search" data-q placeholder="Chercher une galaxie, un système, une planète, une lune…" autocomplete="off"></div>
      <div class="opk-body">
        <section data-sec="worlds"><h4>Mondes</h4><div class="opk-chips">${worlds.filter(w => !SOLAR.has(w.value)).map(chip).join("") || `<p class="opk-empty">La liste des Origines est vide (Configuration › Éveil &amp; origines).</p>`}</div></section>
        ${worlds.some(w => SOLAR.has(w.value)) ? `<section data-sec="solar"><h4><i class="fa-solid fa-sun"></i> Système solaire</h4><div class="opk-chips">${worlds.filter(w => SOLAR.has(w.value)).map(chip).join("")}</div></section>` : ""}
        <section data-sec="tree"><h4>Univers ${treeNote}</h4><div class="opk-list">${treeBody}</div></section>
        <section data-sec="res" hidden><h4>Résultats <em data-rn></em></h4><div class="opk-list" data-res></div></section>
      </div>
      <footer class="opk-foot"><div class="opk-cur" data-cur></div><button type="button" data-a="none">${esc(noneLabel)}</button><button type="button" data-a="ok" class="ok"><i class="fa-solid fa-check"></i> Valider</button></footer></div>`;
    class OriginPicker extends ApplicationV2 {
      static DEFAULT_OPTIONS = { id: "ms-origin-picker", classes: ["ms-origin"], window: { title, icon: "fa-solid fa-earth-asia", resizable: true }, position: { width: 560, height: Math.min(700, Math.max(420, window.innerHeight - 120)) } };
      async _renderHTML() { return html; }
      _replaceHTML(result, content) { content.innerHTML = result; if (content.dataset.opkBound) return; content.dataset.opkBound = "1"; bind(this, content); }
      async close(o) { OPEN = OPEN === this ? null : OPEN; finish(undefined); return super.close(o); }
    }
    const bind = (app, el) => {
      const q = el.querySelector("[data-q]");
      const showCur = () => { let i = info(cur); if (i && !i.known) { const x = worlds.find(w => w.value === cur); if (x) i = { ...i, name: x.name, color: x.color, kindLabel: "Monde", path: [x.name] }; } el.querySelector("[data-cur]").innerHTML = i ? `<i class="dot" style="--c:${esc(i.color)}"></i><span><small>${esc(i.kindLabel)}</small><b>${i.path.map(esc).join(' <i class="fa-solid fa-chevron-right"></i> ')}</b></span>` : `<span><small>Origine</small><b class="none">${esc(noneLabel)}</b></span>`;
        el.querySelectorAll("[data-v]").forEach(r => r.classList.toggle("on", r.dataset.v === cur && cur !== "")); };
      const open = r => { const box = r.nextElementSibling; if (!box?.classList.contains("opk-kids")) return; const n = S.nodes.get(r.dataset.k); if (!box.dataset.filled) { box.innerHTML = n.children.map(c => row(c)).join(""); box.dataset.filled = "1"; } box.hidden = false; r.classList.add("open"); };
      const shut = r => { const box = r.nextElementSibling; if (box?.classList.contains("opk-kids")) box.hidden = true; r.classList.remove("open"); };
      const search = () => { const t = norm(q.value); const res = el.querySelector('[data-sec="res"]'); const on = t.length >= 2;
        res.hidden = !on; el.querySelector('[data-sec="tree"]').hidden = on;
        el.querySelectorAll(".opk-chip").forEach(c => { c.hidden = on && !norm(c.textContent).includes(t); });
        for (const sec of el.querySelectorAll('[data-sec="worlds"], [data-sec="solar"]')) sec.hidden = on && ![...sec.querySelectorAll(".opk-chip")].some(c => !c.hidden);
        if (!on) return; const hit = []; for (const n of S.nodes.values()) { const i = n.norm.indexOf(t); if (i >= 0) hit.push([i === 0 ? 0 : 1, n]); }
        hit.sort((a, b) => a[0] - b[0] || "gal sys pl moon".indexOf(a[1].kind) - "gal sys pl moon".indexOf(b[1].kind) || fr(a[1], b[1]));
        el.querySelector("[data-rn]").textContent = hit.length > 80 ? `80 sur ${nf(hit.length)} — précise la recherche` : `${hit.length}`;
        el.querySelector("[data-res]").innerHTML = hit.slice(0, 80).map(([, n]) => row(n, pathOfNode(n).slice(0, -1).map(x => x.name).join(" › ") || KIND[n.kind][0])).join("") || `<p class="opk-empty">Aucun lieu ne porte ce nom.</p>`; showCur(); };
      let st = 0; q.addEventListener("input", () => { clearTimeout(st); st = setTimeout(search, 90); });
      q.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); const first = el.querySelector('[data-sec="res"]:not([hidden]) .opk-row'); if (first && cur !== first.dataset.v) { cur = first.dataset.v; showCur(); } else { finish(cur); app.close(); } } });
      el.addEventListener("click", e => {
        const a = e.target.closest("[data-a]"); if (a) { finish(a.dataset.a === "none" ? "" : cur); app.close(); return; }
        const tg = e.target.closest("[data-tog]"); const r = e.target.closest(".opk-row");
        if (tg && r) { if (r.classList.contains("open")) shut(r); else open(r); return; }
        if (r) { cur = r.dataset.v; if (!r.classList.contains("open")) open(r); showCur(); return; }
        const c = e.target.closest(".opk-chip"); if (c) { cur = c.dataset.v; showCur(); }
      });
      el.addEventListener("dblclick", e => { const r = e.target.closest(".opk-row, .opk-chip"); if (!r || e.target.closest("[data-tog]")) return; cur = r.dataset.v; finish(cur); app.close(); });
      /* déplie jusqu'à la valeur actuelle */
      const n0 = (() => { const o = originOf(cur); return o ? nodeOfOrigin(o) : nodeOf(cur); })();
      if (n0) { for (const x of pathOfNode(n0).slice(0, -1)) { const r = el.querySelector(`.opk-row[data-k="${CSS.escape(x.key)}"]`); if (r) open(r); } setTimeout(() => el.querySelector(`.opk-row[data-k="${CSS.escape(n0.key)}"]`)?.scrollIntoView({ block: "center" }), 60); }
      showCur(); setTimeout(() => q.focus({ preventScroll: true }), 80);
    };
    OPEN = new OriginPicker(); OPEN.render(true);
  });
}

export const placesApi = { load, ready, tree, info, label, within, fromName, pick, button, counts: () => ({ ...S.counts }), state: () => S.state };

Hooks.once("ready", () => {
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-ms-origin]"); if (!b || b.hasAttribute("data-manual")) return; e.preventDefault(); onButton(b); });
  Hooks.on("manhwaWorlds", () => { try { refreshButtons(); } catch (e) { console.debug(SYS, e); } });
});
