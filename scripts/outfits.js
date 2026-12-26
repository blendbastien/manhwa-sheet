/* Manhwa Sheet — tenues du portrait (1.71), refaites en armoire à volets (1.77).
 * Porter une tenue change le portrait de la fiche (img + system.portrait) et, si elle est rattachée à une « tenue complète » des objets, l'équipe.
 * flags.manhwa-sheet.outfits = { list: [{ id, name, img, crop, room?, item? }], cur, rooms: [{ id, name, icon }] }
 *   room : garde-robe (vide = seulement dans l'Armoire, qui montre tout) · item : id de l'objet rattaché.
 * Changer le portrait ou le recadrer à la main met à jour la tenue portée : rien ne se perd. */
import { SYS, esc, themeEl, getConfig, flattenTree, pathOf, canEquip, slotsUsed, equippedBags } from "./config.js";
import { cropDialog, portraitStyle } from "./crop.js";
import { equipPicker } from "./equippick.js";
const { ApplicationV2, DialogV2 } = foundry.applications.api;
const FP = () => foundry.applications.apps.FilePicker.implementation;
const uid = () => foundry.utils.randomID(8);
const clone = x => foundry.utils.deepClone(x);
const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const outfitsOf = a => { const o = a?.getFlag?.(SYS, "outfits") || {}; return { list: Array.isArray(o.list) ? o.list : [], cur: o.cur || "", rooms: Array.isArray(o.rooms) ? o.rooms : [] }; };
/* n'écrit que ce qui est donné : le reste de l'armoire n'est jamais effacé par mégarde */
const save = (a, o, extra = {}, opts = {}) => { const d = {}; for (const k of ["list", "cur", "rooms"]) if (o[k] !== undefined) d[`flags.${SYS}.outfits.${k}`] = o[k]; return a.update({ ...d, ...extra }, { msOutfit: true, ...opts }); };
const pickImage = current => new Promise(res => { new (FP())({ type: "image", current: current || "", callback: p => res(p) }).render(true); });

/* la tenue portée suit le portrait quand on le change ou le recadre ailleurs (clic sur l'image, recadrage, Interface…) */
Hooks.on("preUpdateActor", (a, ch, opts) => {
  if (opts?.msOutfit) return; const imgCh = Object.hasOwn(ch, "img"); const crCh = foundry.utils.hasProperty(ch, "system.portrait"); if (!imgCh && !crCh) return;
  const o = outfitsOf(a); const i = o.list.findIndex(x => x.id === o.cur); if (i < 0) return;
  const list = clone(o.list); if (imgCh) list[i].img = ch.img; if (crCh) list[i].crop = foundry.utils.getProperty(ch, "system.portrait");
  foundry.utils.setProperty(ch, `flags.${SYS}.outfits.list`, list);
});

/* ── objets « Tenues complètes » ── */
const fullNode = cfg => { const all = flattenTree(cfg.items); return all.find(n => n.id === "armor_outfits") || all.find(n => norm(n.name) === "tenues completes") || null; };
const isFull = (cfg, i) => { const n = fullNode(cfg); return !!n && pathOf(cfg, i.system?.category).some(p => p.id === n.id); };
const costOf = i => Number.isFinite(Number(i.system.slotCost)) ? Number(i.system.slotCost) : 1;

/** équipe l'objet de la nouvelle tenue et retire celui de l'ancienne ; ne bloque jamais le changement de portrait */
async function swapItems(a, from, to) {
  const cfg = getConfig(); if (!cfg.equipment?.enabled) return; const old = from?.item && from.item !== to?.item ? a.items.get(from.item) : null; const it = to?.item ? a.items.get(to.item) : null; const up = [];
  if (old?.system.equipped) up.push({ _id: old.id, "system.equipped": false });
  if (it && !it.system.equipped && canEquip(cfg, it.system.category)) {
    const base = Number(cfg.equipment.slots) || 0; const max = base ? base + equippedBags(a).reduce((n, b) => n + (Number(b.system.slots) || 0), 0) : 0; const used = slotsUsed(a) - (old?.system.equipped ? costOf(old) : 0);
    if (max && used + costOf(it) > max + 1e-9) ui.notifications.warn(`Plus de place pour équiper « ${it.name} » : le portrait change, l'objet reste rangé.`); else up.push({ _id: it.id, "system.equipped": true }); }
  if (up.length) await a.updateEmbeddedDocuments("Item", up, { msOutfit: true });
}
export async function wearOutfit(a, id, { items = true } = {}) {
  const o = outfitsOf(a); const t = o.list.find(x => x.id === id); if (!t) return; const from = o.list.find(x => x.id === o.cur);
  await save(a, { cur: id }, { img: t.img, "system.portrait": t.crop || "center" }); if (items) await swapItems(a, from, t);
}
/* équiper l'objet depuis la fiche fait porter la tenue rattachée */
Hooks.on("updateItem", (it, ch, opts, userId) => { if (userId !== game.user.id || opts?.msOutfit || foundry.utils.getProperty(ch, "system.equipped") !== true) return; const a = it.parent; if (a?.documentName !== "Actor") return;
  const o = outfitsOf(a); const t = o.list.find(x => x.item === it.id); if (t && t.id !== o.cur) wearOutfit(a, t.id); });

const SORTS = { mine: "Mon ordre", name: "Nom (A à Z)", room: "Par garde-robe" };
const ROOM_ICONS = ["fa-door-closed", "fa-shirt", "fa-vest", "fa-shield-halved", "fa-khanda", "fa-crown", "fa-champagne-glasses", "fa-briefcase", "fa-school", "fa-dumbbell", "fa-moon", "fa-sun", "fa-snowflake", "fa-umbrella-beach", "fa-masks-theater", "fa-hat-wizard", "fa-heart", "fa-star"];

export class OutfitsApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = { classes: ["ms-sheet", "ms-outfits"], window: { resizable: true, icon: "fa-solid fa-shirt" }, position: { width: 940, height: 660 } };
  static open(actor, frame = null) { const id = `ms-outfits-${actor.id}`; const app = foundry.applications.instances.get(id) ?? new OutfitsApp({ id }, actor); app.frame = frame; app.render({ force: true }); return app; }
  constructor(o, actor) { super(o); this.actor = actor; this.room = ""; this.q = ""; this.sort = "mine"; this.at = outfitsOf(actor).cur;
    const mine = (a, ch) => a.id === this.actor.id && this.rendered && (foundry.utils.hasProperty(ch, `flags.${SYS}.outfits`) || "img" in ch || "name" in ch || foundry.utils.hasProperty(ch, "system.portrait"));
    this._h = Hooks.on("updateActor", (a, ch) => { if (mine(a, ch)) this.render(); });
    const it = i => { if (i.parent?.id === this.actor.id && this.rendered && outfitsOf(this.actor).list.some(t => t.item === i.id)) this.render(); };
    this._hi = [["updateItem", Hooks.on("updateItem", it)], ["deleteItem", Hooks.on("deleteItem", it)]]; }
  /* le cadre du portrait sur la fiche donne sa forme aux volets et au recadrage ; la fiche se redessine, on reprend le cadre actuel */
  get pic() { if (!this.frame?.isConnected) this.frame = this.actor.sheet?.element?.querySelector?.(".ms-pic") || null; if (this.frame?.offsetWidth && this.frame?.offsetHeight) this._ratio = this.frame.offsetWidth / this.frame.offsetHeight; return this.frame; }
  get title() { return `Armoire de ${this.actor.name}`; }
  async close(o) { Hooks.off("updateActor", this._h); for (const [h, id] of this._hi) Hooks.off(h, id); this._ro?.disconnect(); return super.close(o); }

  /** tenues de l'onglet ouvert, dans l'ordre choisi */
  shown() { const o = outfitsOf(this.actor); const q = norm(this.q).trim(); const l = o.list.filter(t => (!this.room || t.room === this.room) && (!q || norm(t.name).includes(q)));
    const ri = t => { const k = o.rooms.findIndex(r => r.id === t.room); return k < 0 ? 1e9 : k; };
    if (this.sort === "name") l.sort((x, y) => x.name.localeCompare(y.name, "fr", { numeric: true })); else if (this.sort === "room") l.sort((x, y) => ri(x) - ri(y)); return l; }

  async _renderHTML() {
    const a = this.actor, o = outfitsOf(a), ed = a.isOwner; if (this.room && !o.rooms.some(r => r.id === this.room)) this.room = "";
    const tab = (id, icon, name, n) => `<a class="wd-tab${this.room === id ? " on" : ""}" data-of="room" data-room="${esc(id)}"><i class="fa-solid ${esc(icon)}"></i><span>${esc(name)}</span><b>${n}</b></a>`;
    return `<div class="wd-wrap"><nav class="wd-tabs">${tab("", "fa-door-open", `Armoire de ${a.name}`, o.list.length)}${o.rooms.map(r => tab(r.id, r.icon || "fa-door-closed", r.name, o.list.filter(t => t.room === r.id).length)).join("")}${ed ? `<a class="wd-tab new" data-of="roomNew"><i class="fa-solid fa-plus"></i><span>Garde-robe</span></a>` : ""}</nav>
      <div class="wd-bar"><label class="wd-find"><i class="fa-solid fa-magnifying-glass"></i><input type="text" data-of="find" value="${esc(this.q)}" placeholder="Chercher une tenue"></label>
        <select data-of="sort">${Object.entries(SORTS).map(([k, n]) => `<option value="${k}"${k === this.sort ? " selected" : ""}>${n}</option>`).join("")}</select>
        ${ed && this.room ? `<a class="wd-b" data-of="roomEdit"><i class="fa-solid fa-pen"></i> Garde-robe</a>` : ""}<span class="sp"></span>
        ${ed ? `<a class="wd-b" data-of="fromItem"><i class="fa-solid fa-vest"></i> Depuis mes objets</a><a class="wd-b main" data-of="add"><i class="fa-solid fa-plus"></i> Ajouter une tenue</a>` : ""}</div>
      <div class="wd-body"></div></div>`;
  }
  _replaceHTML(r, c) { c.innerHTML = r; this.c = c; themeEl(this.element, this.actor); this.#draw(); if (c.dataset.ofb) return; c.dataset.ofb = "1"; this.#bind(c); }

  /* les volets : tous pliés sauf un. Seules les images proches du volet ouvert sont chargées. */
  #draw() {
    const a = this.actor, o = outfitsOf(a), l = this.shown(), box = this.c.querySelector(".wd-body"); if (!l.some(t => t.id === this.at)) this.at = (l.find(t => t.id === o.cur) || l[0])?.id || "";
    if (!l.length) { box.innerHTML = `<div class="wd-empty"><i class="fa-solid fa-shirt"></i><p>${this.q ? "Aucune tenue de ce nom." : this.room ? "Cette garde-robe est vide." : "L'armoire est vide."}</p><small>${this.q ? "" : this.room ? "Ajoute une tenue ici, ou choisis cette garde-robe sous une tenue de l'Armoire." : "Ajoute une image : le portrait actuel est gardé comme « Tenue de base », pour pouvoir y revenir."}</small></div>`; return; }
    const room = t => o.rooms.find(r => r.id === t.room);
    box.innerHTML = `<div class="wd-stage noan" tabindex="0"><div class="wd-row">${l.map(t => `<div class="wd-leaf${t.id === o.cur ? " worn" : ""}" data-id="${esc(t.id)}" ${a.isOwner ? 'draggable="true"' : ""}><div class="wd-pic"><img data-src="${esc(t.img)}" style="${portraitStyle(t.crop)}" alt="" draggable="false"></div>
        <span class="wd-side"><b>${esc(t.name)}</b></span>${t.id === o.cur ? `<span class="wd-worn"><i class="fa-solid fa-check"></i><em>Portée</em></span>` : ""}<span class="wd-cap"><b>${esc(t.name)}</b>${room(t) ? `<small><i class="fa-solid ${esc(room(t).icon || "fa-door-closed")}"></i> ${esc(room(t).name)}</small>` : ""}</span></div>`).join("")}</div>
      <a class="wd-nav l" data-of="prev" aria-label="Tenue précédente"><i class="fa-solid fa-chevron-left"></i></a><a class="wd-nav r" data-of="next" aria-label="Tenue suivante"><i class="fa-solid fa-chevron-right"></i></a></div>
      <div class="wd-rail"><input type="range" min="0" max="${l.length - 1}" step="1" value="0" data-of="rail" aria-label="Parcourir les tenues"${l.length < 2 ? " disabled" : ""}><span class="n"></span></div><div class="wd-info"></div>`;
    this.l = l; const st = box.querySelector(".wd-stage"); this._ro?.disconnect(); this._ro = new ResizeObserver(() => this.#place()); this._ro.observe(st); this.#go(l.findIndex(t => t.id === this.at)); requestAnimationFrame(() => requestAnimationFrame(() => st.classList.remove("noan")));
  }
  #place() {
    const st = this.c?.querySelector(".wd-stage"); if (!st || !this.l) return; const W = st.clientWidth, H = st.clientHeight; if (!W || !H) return; const n = this.l.length, i = this.i ?? 0;
    this.pic; const ratio = this._ratio || 1; const open = Math.round(Math.min(W * .72, H * ratio)); const fold = n > 40 ? 44 : 56, gap = 6;
    st.style.setProperty("--ow", `${open}px`); st.style.setProperty("--fw", `${fold}px`); st.style.setProperty("--pr", String(ratio));
    const total = open + (n - 1) * (fold + gap); const x = total <= W ? (W - total) / 2 : Math.max(W - total, Math.min(0, W / 2 - (i * (fold + gap) + open / 2))); st.querySelector(".wd-row").style.transform = `translateX(${Math.round(x)}px)`;
    /* images : celles qui peuvent se voir, plus une marge */
    const m = Math.ceil(W / (fold + gap)) + 3; st.querySelectorAll(".wd-leaf").forEach((e, k) => { if (Math.abs(k - i) > m) return; const im = e.querySelector("img[data-src]"); if (im) { im.src = im.dataset.src; im.removeAttribute("data-src"); } });
  }
  #go(i) { if (!this.l?.length) return; i = Math.max(0, Math.min(this.l.length - 1, i)); this.i = i; const t = this.l[i]; this.at = t.id;
    this.c.querySelectorAll(".wd-leaf").forEach((e, k) => e.classList.toggle("open", k === i)); const r = this.c.querySelector('[data-of="rail"]'); r.value = i; r.style.setProperty("--p", `${this.l.length > 1 ? i / (this.l.length - 1) * 100 : 0}%`);
    this.c.querySelector(".wd-rail .n").textContent = `${i + 1} / ${this.l.length}`; this.c.querySelector(".wd-nav.l").classList.toggle("off", i === 0); this.c.querySelector(".wd-nav.r").classList.toggle("off", i === this.l.length - 1); this.#place(); this.#info(t); }
  /* la barre sous les volets : tout ce qui concerne la tenue ouverte */
  #info(t) {
    const a = this.actor, o = outfitsOf(a), ed = a.isOwner, on = t.id === o.cur; const it = t.item ? a.items.get(t.item) : null; const box = this.c.querySelector(".wd-info"); box.dataset.id = t.id;
    const link = it ? `<div class="wd-link"><img src="${esc(it.img)}" alt=""><span><small>Tenue complète</small><b data-of="itemOpen">${esc(it.name)}</b></span>${it.system.equipped ? `<em><i class="fa-solid fa-shield-halved"></i> Équipée</em>` : ""}${ed ? `<a class="wd-b" data-of="link">Changer</a><a class="wd-b" data-of="unlink">Détacher</a>` : ""}</div>`
      : ed ? `<div class="wd-link none"><i class="fa-solid fa-link"></i><span><small>Tenue complète</small><b>Aucune</b></span><a class="wd-b" data-of="link">Rattacher un objet</a><a class="wd-b" data-of="make">Créer l'objet</a></div>` : "";
    box.innerHTML = `<div class="r1"><input type="text" class="wd-name" data-of="name" value="${esc(t.name)}" ${ed ? "" : "disabled"} aria-label="Nom de la tenue">
        ${ed ? `<select data-of="toRoom" aria-label="Garde-robe"><option value="">Armoire seulement</option>${o.rooms.map(r => `<option value="${esc(r.id)}"${r.id === t.room ? " selected" : ""}>${esc(r.name)}</option>`).join("")}</select>` : ""}
        ${ed ? `<a class="wd-b main wear${on ? " on" : ""}" data-of="wear"><i class="fa-solid ${on ? "fa-check" : "fa-shirt"}"></i> ${on ? "Portée" : "Porter"}</a>` : ""}</div>
      <div class="r2">${link}<span class="sp"></span>${ed ? `<div class="wd-acts"><a class="wd-b" data-of="crop"><i class="fa-solid fa-crop-simple"></i> Recadrer</a><a class="wd-b" data-of="img"><i class="fa-solid fa-image"></i> Image</a>${this.sort === "mine" && !this.q ? `<a class="wd-b" data-of="up"><i class="fa-solid fa-arrow-left"></i> À gauche</a><a class="wd-b" data-of="down">À droite <i class="fa-solid fa-arrow-right"></i></a>` : ""}<a class="wd-b danger" data-of="del"><i class="fa-solid fa-trash"></i> Retirer</a></div>` : ""}</div>`;
  }

  #bind(c) {
    c.addEventListener("click", ev => { const t = ev.target.closest("[data-of]"); if (t && !/^(INPUT|SELECT)$/.test(t.tagName)) { ev.preventDefault(); return this.#act(t.dataset.of, t); }
      const f = ev.target.closest(".wd-leaf"); if (!f) return; const k = this.l.findIndex(x => x.id === f.dataset.id); if (k !== this.i) this.#go(k); });
    c.addEventListener("input", ev => { const t = ev.target; if (t.dataset.of === "rail") this.#go(Number(t.value)); else if (t.dataset.of === "find") { this.q = t.value; this.#draw(); } });
    c.addEventListener("change", ev => { const t = ev.target, k = t.dataset.of; if (k === "sort") { this.sort = t.value; return this.#draw(); } if (k === "name") return this.#edit(this.at, x => { x.name = t.value.trim() || x.name; }); if (k === "toRoom") return this.#edit(this.at, x => { x.room = t.value; }); });
    /* molette : un cran = un volet, vers la droite ou vers la gauche */
    let acc = 0, last = 0; c.addEventListener("wheel", ev => { if (!ev.target.closest(".wd-stage, .wd-rail") || !this.l?.length) return; ev.preventDefault(); const now = Date.now(); if (now - last > 260) acc = 0; acc += Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY; if (Math.abs(acc) < 30 || now - last < 90) return; last = now; this.#go(this.i + Math.sign(acc)); acc = 0; }, { passive: false });
    c.addEventListener("keydown", ev => { if (!ev.target.closest(".wd-stage")) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (d) { ev.preventDefault(); ev.stopPropagation(); this.#go(this.i + d); } else if (ev.key === "Enter") { ev.preventDefault(); this.#act("wear"); } });
    /* doigt : glisser fait défiler les volets */
    let tx = null; c.addEventListener("touchstart", ev => { tx = ev.target.closest(".wd-stage") ? ev.touches[0].clientX : null; }, { passive: true }); c.addEventListener("touchmove", ev => { if (tx == null) return; const d = tx - ev.touches[0].clientX; if (Math.abs(d) < 44) return; tx = ev.touches[0].clientX; this.#go(this.i + Math.sign(d)); }, { passive: true });
    /* souris : glisser un volet sur un onglet le range, sur un autre volet le déplace */
    let drag = null; const spot = ev => ev.target.closest(".wd-tab[data-room]") || (this.sort === "mine" && !this.q ? ev.target.closest(".wd-leaf") : null); const clean = () => c.querySelectorAll(".drop").forEach(x => x.classList.remove("drop"));
    c.addEventListener("dragstart", ev => { const f = ev.target.closest?.(".wd-leaf"); if (!f || !this.actor.isOwner) return; drag = f.dataset.id; ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", ""); ev.stopPropagation(); });
    c.addEventListener("dragover", ev => { if (!drag) return; const s = spot(ev); clean(); if (s && s.dataset.id !== drag) { ev.preventDefault(); s.classList.add("drop"); } });
    c.addEventListener("drop", ev => { if (!drag) return; const s = spot(ev), id = drag; drag = null; clean(); if (!s) return; ev.preventDefault(); ev.stopPropagation(); if (s.dataset.room !== undefined) return this.#edit(id, x => { x.room = s.dataset.room; });
      const list = clone(outfitsOf(this.actor).list), from = list.findIndex(x => x.id === id), to = list.findIndex(x => x.id === s.dataset.id); if (from < 0 || to < 0 || from === to) return; list.splice(to, 0, list.splice(from, 1)[0]); this.at = id; save(this.actor, { list }); });
    c.addEventListener("dragend", () => { drag = null; clean(); });
  }
  #edit(id, fn, extra = {}) { if (!this.actor.isOwner) return; const list = clone(outfitsOf(this.actor).list), x = list.find(y => y.id === id); if (!x) return; fn(x); return save(this.actor, { list }, extra); }
  /** ajoute des tenues ; la toute première garde le portrait actuel comme « Tenue de base » */
  async #push(news) { const a = this.actor, o = outfitsOf(a), list = clone(o.list); let cur = o.cur; if (!list.length) { const base = { id: uid(), name: "Tenue de base", img: a.img, crop: a.system.portrait || "center" }; list.push(base); cur = base.id; } list.push(...news); this.at = news[news.length - 1].id; this.q = ""; await save(a, { list, cur }); }

  async #act(k, el) {
    const a = this.actor, o = outfitsOf(a), t = o.list.find(x => x.id === this.at);
    if (k === "room") { this.room = el.dataset.room; this.at = ""; return this.render(); }
    if (k === "prev" || k === "next") return this.#go(this.i + (k === "next" ? 1 : -1));
    if (k === "itemOpen") return a.items.get(t?.item)?.sheet.render(true);
    if (!a.isOwner) return;
    if (k === "roomNew" || k === "roomEdit") return this.#roomDialog(k === "roomEdit" ? o.rooms.find(r => r.id === this.room) : null);
    if (k === "add") { const src = await pickImage(a.img); if (!src) return; const n = { id: uid(), name: `Tenue ${o.list.length + 1}`, img: src, crop: "center", room: this.room }; await this.#push([n]);
      const v = await cropDialog({ src, value: "center", frame: this.pic, title: `Recadrer — ${n.name}` }); if (v) await this.#edit(n.id, x => { x.crop = v; }); return; }
    if (k === "fromItem") { const cfg = getConfig(), used = new Set(o.list.map(x => x.item).filter(Boolean)), items = a.items.filter(i => isFull(cfg, i) && !used.has(i.id)); if (!items.length) return ui.notifications.info("Aucune tenue complète à ajouter dans les objets de cette fiche.");
      const ids = await equipPicker({ title: "Ajouter depuis mes objets", icon: "fa-vest", hint: "L'image de l'objet devient une tenue, déjà rattachée", items, actor: a }); if (!Array.isArray(ids) || !ids.length) return;
      return this.#push(ids.map(id => a.items.get(id)).filter(Boolean).map(i => ({ id: uid(), name: i.name, img: i.img, crop: "center", room: this.room, item: i.id }))); }
    if (!t) return;
    if (k === "wear") { if (t.id !== o.cur) return wearOutfit(a, t.id); return; }
    if (k === "crop") { const v = await cropDialog({ src: t.img, value: t.crop, frame: this.pic, title: `Recadrer — ${t.name}` }); if (!v || v === t.crop) return; return this.#edit(t.id, x => { x.crop = v; }, t.id === outfitsOf(a).cur ? { "system.portrait": v } : {}); }
    if (k === "img") { const src = await pickImage(t.img); if (!src) return; return this.#edit(t.id, x => { x.img = src; }, t.id === outfitsOf(a).cur ? { img: src } : {}); }
    if (k === "up" || k === "down") { const n = this.l[this.i + (k === "up" ? -1 : 1)]; if (!n) return; const list = clone(o.list), i = list.findIndex(x => x.id === t.id), j = list.findIndex(x => x.id === n.id); [list[i], list[j]] = [list[j], list[i]]; return save(a, { list }); }
    if (k === "link") { const cfg = getConfig(); let items = a.items.filter(i => isFull(cfg, i)); if (!items.length) return ui.notifications.info("Aucune tenue complète dans les objets de cette fiche. « Créer l'objet » en ajoute une.");
      const ids = await equipPicker({ title: "Rattacher un objet", icon: "fa-link", hint: "Porter la tenue équipera cet objet", items, on: t.item ? [t.item] : [], max: 1, actor: a }); if (!Array.isArray(ids)) return; return this.#link(t.id, ids[0] || ""); }
    if (k === "unlink") return this.#link(t.id, "");
    if (k === "make") { const cfg = getConfig(), n = fullNode(cfg); if (!n) return ui.notifications.warn("La catégorie « Tenues complètes » n'existe plus dans la configuration de la fiche."); const [it] = await a.createEmbeddedDocuments("Item", [{ name: t.name, type: "item", img: t.img, system: { category: n.id, rank: cfg.ranks[0]?.key || "", rarity: cfg.rarities[0]?.key || "" } }]); return it && this.#link(t.id, it.id); }
    if (k === "del") { const ok = await DialogV2.confirm({ window: { title: "Retirer la tenue" }, classes: ["ms-dialog"], content: `<p>Retirer « ${esc(t.name)} » de l'armoire ? L'image et l'objet rattaché ne sont pas supprimés.${t.id === o.cur ? " Le portrait actuel reste affiché." : ""}</p>` }); if (!ok) return;
      const now = outfitsOf(a), near = this.l[this.i + 1] || this.l[this.i - 1]; this.at = near?.id || ""; return save(a, { list: clone(now.list).filter(x => x.id !== t.id), cur: t.id === now.cur ? "" : now.cur }); }
  }
  /* un objet ne sert qu'à une tenue ; si la tenue est portée, l'objet suit tout de suite */
  async #link(id, item) { const a = this.actor, o = outfitsOf(a), before = clone(o.list.find(x => x.id === id)); await save(a, { list: clone(o.list).map(x => x.id === id ? { ...x, item } : item && x.item === item ? { ...x, item: "" } : x) }); if (item && id === o.cur) await swapItems(a, before, { item }); }
  async #roomDialog(r) {
    const icon = r?.icon || ROOM_ICONS[0]; const res = await DialogV2.wait({ window: { title: r ? "Modifier la garde-robe" : "Nouvelle garde-robe", icon: "fa-solid fa-door-closed" }, classes: ["ms-dialog", "ms-wdroom"], position: { width: 420 }, rejectClose: false, render: (ev, dlg) => themeEl(dlg.element ?? dlg, this.actor),
      content: `<label class="wd-f">Nom<input type="text" name="name" value="${esc(r?.name || "")}" maxlength="40" autofocus></label><div class="wd-icons">${ROOM_ICONS.map(i => `<label><input type="radio" name="icon" value="${i}"${i === icon ? " checked" : ""}><i class="fa-solid ${i}"></i></label>`).join("")}</div>`,
      buttons: [{ action: "ok", label: "Enregistrer", icon: "fa-solid fa-check", default: true, callback: (ev, b) => ({ name: b.form.elements.name.value.trim(), icon: b.form.elements.icon.value }) }, ...(r ? [{ action: "del", label: "Supprimer", icon: "fa-solid fa-trash" }] : []), { action: "no", label: "Annuler", icon: "fa-solid fa-xmark" }] });
    if (!res || res === "no") return; const o = outfitsOf(this.actor), rooms = clone(o.rooms);
    if (res === "del") { const n = o.list.filter(t => t.room === r.id).length; if (n && !await DialogV2.confirm({ window: { title: "Supprimer la garde-robe" }, classes: ["ms-dialog"], content: `<p>Supprimer « ${esc(r.name)} » ? Ses ${n} tenue${n > 1 ? "s restent" : " reste"} dans l'Armoire.</p>` })) return; this.room = ""; return save(this.actor, { rooms: rooms.filter(x => x.id !== r.id), list: clone(o.list).map(t => t.room === r.id ? { ...t, room: "" } : t) }); }
    if (r) { const x = rooms.find(y => y.id === r.id); if (x) { x.name = res.name || x.name; x.icon = res.icon; } } else { const n = { id: uid(), name: res.name || `Garde-robe ${rooms.length + 1}`, icon: res.icon }; rooms.push(n); this.room = n.id; this.at = ""; }
    return save(this.actor, { rooms });
  }
}
