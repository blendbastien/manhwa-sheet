/* Manhwa Sheet — item sheet (fields come from the item's category in the tree) */
import { goldResource, bonusActive, canEquip, levelColor, rankPower, rarityPower, ammoOn, ammoTxt } from "./config.js";
import { button as originButton } from "./places.js";
import { onlyChanged, deferRender } from "./sheetguard.js";
import { esc, getConfig, fieldsOf, pathOf, iconOf, featureOn, imgDefaults, itemBonuses, ITEM_FIELDS } from "./config.js";
import { rollItem } from "./dice.js";
import { portraitStyle, cropDialog, keepPics, keepScroll } from "./crop.js";
import { pickCategory } from "./category-picker.js";
import { canReadItem, itemReader, bindReader } from "./item-reader.js";
import { richEditor } from "./rich.js";
const { ItemSheetV2 } = foundry.applications.sheets;
export const FX_LIST = [["", "Aucun"], ["flame", "Flamme"], ["ember", "Braise"], ["lava", "Lave"], ["solar", "Solaire"], ["gold", "Or"], ["royal", "Royal"], ["divine", "Divin"], ["holy", "Sacré"],
  ["frost", "Givre"], ["ice", "Glace vive"], ["lunar", "Lunaire"], ["storm", "Tempête"], ["electric", "Électrique"], ["plasma", "Plasma"], ["neon", "Néon"], ["system", "Système"], ["hologram", "Hologramme"],
  ["nature", "Nature"], ["emerald", "Émeraude"], ["toxic", "Toxique"], ["sakura", "Sakura"], ["aurora", "Aurore"], ["prism", "Prisme"], ["rainbow", "Arc-en-ciel"], ["cosmic", "Cosmique"],
  ["void", "Néant"], ["abyss", "Abysses"], ["shadow", "Ombre"], ["blood", "Sang"], ["cursed", "Maudit"], ["runic", "Runique"], ["chrome", "Chrome"], ["glitch", "Glitch"]];
export const FX = FX_LIST.map(f => f[0]);

const FIELD_ICONS = {
  rank: "fa-shield-halved", rarity: "fa-gem", quantity: "fa-layer-group", level: "fa-angles-up",
  slots: "fa-boxes-stacked", element: "fa-fire", cost: "fa-bolt", range: "fa-crosshairs",
  execution: "fa-stopwatch", origin: "fa-location-dot", manufacturer: "fa-industry"
};
const NOTES = [
  ["description", "fa-scroll", "Description", "Décrire cet objet"],
  ["lore", "fa-book-open", "Lore", "Raconter son histoire"]
];
const icon = name => `<i class="fa-solid ${esc(name)}" aria-hidden="true"></i>`;
const ok = on => on ? " selected" : "";

// Une ancienne clé peut ne plus exister dans les listes du monde. La garder
// sélectionnée jusqu'à ce qu'on la remplace explicitement sur l'objet.
function choices(list, value, empty = "—") {
  const unknown = value && !list.some(x => x.key === value);
  return (empty || !value ? `<option value="">${esc(empty || "—")}</option>` : "")
    + (unknown ? `<option value="${esc(value)}" selected>${esc(value)}</option>` : "")
    + list.map(x => `<option value="${esc(x.key)}"${ok(x.key === value)}>${esc(x.name)}</option>`).join("");
}

function properties(item, cfg, fields, edit) {
  const s = item.system;
  return fields.map(key => {
    const d = ITEM_FIELDS[key];
    const value = s[key], name = `system.${key}`;
    const list = key === "rank" ? cfg.ranks : cfg[d.list];
    const coin = key === "value" ? goldResource(cfg) : null;
    const tint = coin?.color || (key === "value" ? "#ffd070" : key === "level" ? levelColor(value) : list?.find(x => x.key === value)?.color);
    const label = key === "slots" ? "Emplacements" : d.label;
    const glyph = key === "value" ? coin?.icon || "fa-coins" : FIELD_ICONS[key] || "fa-tag";
    const title = esc(d.label + (coin ? ` (${coin.name})` : ""));
    const cap = `<span>${icon(glyph)} ${esc(label)}${coin ? ` <small>${esc(coin.name)}</small>` : ""}</span>`;
    const attrs = `class="mi-field ${key}" title="${title}"${tint ? ` style="--ink:${esc(tint)}"` : ""}`;
    if (d.kind === "origin") return `<div ${attrs}>${cap}${originButton({value, uuid:item.uuid, path:name, disabled:!edit})}</div>`;
    const constraints = d.kind === "number" ? ' min="0"' + (key === "value" ? ' step="any"' : "") : "";
    const input = list
      ? `<select name="${name}" aria-label="${title}">${choices(list, value, key === "rank" ? "Aucun rang" : "—")}</select>`
      : `<input type="${d.kind}" name="${name}" value="${esc(value)}"${constraints}>`;
    return `<label ${attrs}>${cap}${input}</label>`;
  }).join("");
}

function rounds(s, edit) {
  const max = Number(s.ammo?.max) || 0, val = Number(s.ammo?.value) || 0;
  const control = (d, glyph, label) => edit ? `<button type="button" data-action="ammo" data-d="${d}" title="${label}" aria-label="${label}">${icon(glyph)}</button>` : "";
  return `<div class="mi-ammo">
    <span>${icon("fa-gun")} Munitions</span>
    <meter min="0" max="${Math.max(1, max)}" value="${max ? val : 0}" aria-label="Chargeur"></meter>
    ${control("-1","fa-minus","Tirer")}
    <input type="number" name="system.ammo.value" aria-label="Munitions chargées" value="${val}" min="0"> /
    <input type="number" name="system.ammo.max" aria-label="Capacité du chargeur" value="${max}" min="0">
    ${control("1","fa-plus","Ajouter une munition")}${control("reload","fa-rotate","Recharger")}
  </div>`;
}

function formulaField(value, cfg, advanced, edit) {
  const f = String(value || "");
  const m = f.match(/^\s*(\d+)d(\d+)(?:\s*\+\s*@(\w+))?(?:\s*([+-])\s*(\d+))?\s*$/);
  const adv = advanced || (f && !m) || !edit;
  const count = m?.[1] || "1", die = m?.[2] || "20", stat = m?.[3] || "";
  const bonus = Number(m?.[5] || 0) * (m?.[4] === "-" ? -1 : 1);
  const dice = new Set(["4", "6", "8", "10", "12", "20", "100", die]);
  const roll = `<a data-action="roll" class="ms-btn small" title="Lancer les dés" aria-label="Lancer les dés">${icon("fa-dice")}</a>`;
  return `<div class="ms-iroll"><span>${icon("fa-dice-d20")} Jet
    ${edit && (!f || m) ? `<a data-action="rollMode" class="mode">${adv ? "Simple" : "Avancé"}</a>` : ""}</span>
    ${adv ? `<div class="row"><input type="text" name="system.formula" aria-label="Formule de jet" value="${esc(f)}" placeholder="2d6 + @force + 1">${roll}</div>`
    : `<div class="row build"><input type="hidden" name="system.formula" value="${esc(f)}">
      <input type="number" data-rb="n" aria-label="Nombre de dés" value="${count}" min="1" max="20">
      <select data-rb="die" aria-label="Dé">${[...dice].map(x => `<option value="${x}"${ok(x === die)}>d${x}</option>`).join("")}</select>
      <select data-rb="stat" aria-label="Statistique">${choices(cfg.stats, stat, "Sans stat")}</select>
      <input type="number" data-rb="bn" aria-label="Modificateur" title="Modificateur" value="${bonus}">
      <code class="prev">${esc(f || "—")}</code>${roll}</div>`}</div>`;
}

function notebook(fields, s, edit, current, id) {
  const pages = NOTES.filter(([key]) => key === "description" || fields.includes(key));
  const active = pages.some(([key]) => key === current) ? current : (pages.find(([key]) => s[key]?.trim())?.[0] || "description");
  return `<section class="mi-notes">
    <nav aria-label="Textes de l’objet">${pages.map(([key, glyph, label]) =>
      `<${edit ? 'button type="button"' : 'a role="button" tabindex="0"'} data-note="${key}" aria-pressed="${key === active}" title="${esc(ITEM_FIELDS[key].label)}">${icon(glyph)}${label}${s[key]?.trim() ? '<i class="mi-dot"></i>' : ""}</${edit ? "button" : "a"}>`).join("")}
      <small title="${esc(id)}">#${esc(id.slice(0, 6).toUpperCase())}</small>
    </nav>
    ${pages.map(([key,,, prompt]) => `<section data-page="${key}" style="--hint:'${prompt}'"${key === active ? "" : " hidden"}>${richEditor(`system.${key}`, s[key], edit)}</section>`).join("")}
  </section>`;
}


function settingsPanel(s, idef, gm, cfg, open, fields) {
  const sizes = [64,96,128,160,200,260].map(n => ({ key:String(n), name:`${n} px` }));
  sizes.unshift({key:"0", name:`Par défaut (${idef.size} px)`});
  return `<section class="ms-isettings"${open ? "" : " hidden"}>
    <label class="mi-field"><span>Image</span><select name="system.imgSize">${choices(sizes, String(s.imgSize || 0), false)}</select></label>
    <button type="button" class="mi-crop" data-action="cropPic">${icon("fa-crop-simple")} Recadrer</button>
    ${gm && cfg.equipment?.enabled ? `<label class="mi-field" title="0 pour ne prendre aucune place. Les fractions sont acceptées."><span>Places occupées</span><input type="number" name="system.slotCost" value="${esc(s.slotCost ?? 1)}" min="0" step="0.1"></label>` : ""}
    ${gm ? `<label class="mi-field"><span>Munitions</span><select name="system.ammoMode">
      <option value=""${ok(!s.ammoMode)}>Auto</option><option value="on"${ok(s.ammoMode === "on")}>Oui</option><option value="off"${ok(s.ammoMode === "off")}>Non</option></select></label>
      <label class="mi-field"><span>Effet du nom</span><select name="system.fx">${FX_LIST.map(([key,label]) => `<option value="${key}"${ok(key === (s.fx || ""))}>${label}</option>`).join("")}</select></label>` : ""}
    ${fields.includes("condition") ? `<div class="mi-condition"><strong>Condition du titre</strong>${richEditor("system.condition", s.condition, true)}</div>` : ""}
  </section>`;
}

function bonusPanel(item, cfg, edit, open) {
  const rows = itemBonuses(item);
  if (!bonusActive(item)) {
    if (!edit || !cfg.stats.length) return "";
    return `<div class="ms-ibonus-off"><button type="button" data-action="bonusMode" data-mode="on">${icon("fa-plus")} ${rows.length ? "Réactiver les bonus" : "Ajouter un bonus de stats"}</button></div>`;
  }
  const stat = b => cfg.stats.find(x => x.key === b.stat);
  const chips = rows.map(b => {
    const st = stat(b), v = Number(b.value) || 0;
    return `<b style="--sc:${esc(st?.color || "#8ea6d8")}" title="${esc(st?.name || b.stat)} · ${b.passive ? "Passif" : "Une fois équipé"}">
      ${icon(st?.icon || "fa-star")} ${esc(st?.abbr || st?.name || b.stat)} ${v > 0 ? "+" : ""}${v}${b.pct ? "%" : ""}${b.passive ? icon("fa-infinity") : ""}</b>`;
  }).join("");
  if (!edit) return `<div class="mi-bonuses">${chips}</div>`;
  return `<details class="ms-ibonus-on"${open ? " open" : ""}>
    <summary class="mi-bonuses">${icon("fa-chart-simple")} Bonus ${chips}${icon("fa-chevron-down")}</summary>
    <div class="ms-istats"><div class="list">${rows.map((b,k) => {
      const st = stat(b);
      return `<div class="brow" data-k="${k}" style="--sc:${esc(st?.color || "#8ea6d8")}">${icon(st?.icon || "fa-star")}
        <select data-bonus="stat" aria-label="Statistique">${choices(cfg.stats,b.stat,false)}</select>
        <input type="number" data-bonus="value" aria-label="Bonus" value="${Number(b.value) || 0}" step="0.1">
        <select data-bonus="pct" aria-label="Unité"><option value="0"${ok(!b.pct)}>points</option><option value="1"${ok(b.pct)}>%</option></select>
        <label class="ms-toggle sm" title="Actif même sans équiper l’objet"><input type="checkbox" data-bonus="passive"${b.passive ? " checked" : ""}><i></i><span>Passif</span></label>
        <button type="button" data-action="bonusDel" class="del" aria-label="Retirer ce bonus">${icon("fa-xmark")}</button></div>`;
    }).join("")}</div>
    <div class="addrow">
      ${cfg.stats.length ? `<button type="button" data-action="bonusAdd">${icon("fa-plus")} Ajouter</button><button type="button" data-action="bonusAdd" data-all="1">Toutes les stats</button>` : ""}
      <button type="button" data-action="bonusMode" data-mode="off" title="Conserver les bonus sans les appliquer">${icon("fa-power-off")} Désactiver</button>
    </div></div></details>`;
}

export class ManhwaItemSheet extends ItemSheetV2 {
  /* 1.59 : pas de rendu pendant qu'on écrit (mise à jour venue d'ailleurs) ; seul le champ modifié est envoyé */
  render(options, _options) { if (this._editItem && deferRender(this, options, _options)) return this; return super.render(options, _options); }
  _prepareSubmitData(event, form, formData, updateData) { if (!this._editItem || !this.isEditable) return {}; return onlyChanged(this, event, super._prepareSubmitData(event, form, formData, updateData)); }
  static DEFAULT_OPTIONS = { classes: ["ms-sheet", "ms-item"], position: { width: 590, height: 514 }, window: { resizable: true, icon: "fa-solid fa-cube" }, form: { submitOnChange: true, closeOnSubmit: false }, actions: {
    editItemView() { return this.openItemView("edit"); },
    readItemView() { return this.openItemView("read"); },
    editImage: ManhwaItemSheet.#editImage, cropPic: ManhwaItemSheet.#cropPic, bonusMode: ManhwaItemSheet.#bonusMode, pickCat: ManhwaItemSheet.#pickCat, iSettings: ManhwaItemSheet.#settings, roll: ManhwaItemSheet.#roll, bonusAdd: ManhwaItemSheet.#bonusAdd, bonusDel: ManhwaItemSheet.#bonusDel, rollMode: ManhwaItemSheet.#rollMode, ammo: ManhwaItemSheet.#ammo } };
  constructor(...a) { super(...a); this._editItem = false; this.settingsOpen = false; }

  // La vue est locale à cette fenêtre, sans flag sur le personnage, l'objet ou le monde.
  openItemView(view) {
    const edit = view === "edit" && this.isEditable && canReadItem(this.item);
    if (this.minimized) this.maximize?.();
    if (this.rendered && this._editItem && this.isEditable) {
      if (edit) { this.bringToFront?.(); return this; }
      if (this.element?.querySelector("prose-mirror.active, prose-mirror .editor-menu")) {
        ui.notifications.warn("Enregistre ou ferme le texte en cours avant de revenir à la fiche RPG.");
        return this;
      }
    }
    this._editItem = !!edit;
    return this.render({ force: true });
  }

  // Foundry désactive les boutons de formulaire pour les observateurs.
  // Seules la navigation et la prévisualisation sont présentes dans cette vue.
  _onRender(context, options) {
    super._onRender?.(context, options);
    if (!this.isEditable && !this._editItem) {
      for (const b of this.element.querySelectorAll(".ms-item-reader button:disabled")) b.disabled = false;
    }
  }

  async close(options) {
    const closed = await super.close(options);
    if (!this.rendered) {
      this._editItem = false;
      this.settingsOpen = false;
      this.note = null;
      this.readPage = null;
    }
    return closed;
  }
  get title() { try { if (canReadItem(this.item) && ammoOn(getConfig(), this.item) && Number(this.item.system.ammo?.max)) return `${this.item.name} ${ammoTxt(this.item)}`; } catch (e) { console.debug("manhwa-sheet", e); } return this.item.name; }
  async _renderHTML() {
    if (!this.isEditable || !canReadItem(this.item)) this._editItem = false;
    if (!this._editItem) return itemReader(this.item, this.isEditable, this.readPage);
    const i = this.item, s = i.system, cfg = getConfig();
    const edit = this.isEditable, gm = game.user.isGM;
    const path = pathOf(cfg, s.category), root = path[0];
    const fields = [...new Set(fieldsOf(cfg, s.category))].filter(key => {
      const field = ITEM_FIELDS[key];
      return field && !field.hidden && (!field.feature || featureOn(cfg, field.feature));
    });
    const idef = imgDefaults(cfg, s.category), size = Number(s.imgSize) || idef.size;
    const rk = cfg.ranks.find(r => r.key === s.rank), rar = cfg.rarities.find(r => r.key === s.rarity);
    const rs = cfg.itemRankStyle || {};
    const rsCls = ["header", "frame", "name", "fields", "badge"].filter(k => rs[k] !== false).map(k => `irs-${k}`).join(" ") + ` irs-bg-${esc(rs.bg || "glow")}`;
    const rp = rarityPower(cfg, s.rarity), kp = rankPower(cfg, s.rank);
    const rank = rk?.name || s.rank;
    const badge = rank && rs.badge !== false && fields.includes("rank") && [...String(rank)].length <= 5;
    const basic = fields.filter(f => ["rank", "rarity", "value", "quantity", "level", "slots"].includes(f) && !(f === "rank" && badge));
    const extra = fields.filter(f => !basic.includes(f) && f !== "rank" && f !== "slotCost" && !["rich","stats","formula"].includes(ITEM_FIELDS[f].kind));
    const crumbs = path.length ? path.map((n,k) => `<span>${k ? icon("fa-angle-right") : icon(iconOf(n) || "fa-cube")}${esc(n.name)}</span>`).join("") : `<span>${icon("fa-cube")}Sans catégorie</span>`;
    const bonus = featureOn(cfg, "itemStats") && (fields.includes("stats") || canEquip(cfg, s.category) || root?.id === "title");
    const ammo = ammoOn(cfg, i);
    return `<div class="ms-wrap ms-itemwrap ${rsCls}${rp ? ` rar-pow rar-pow${rp}` : ""}${kp ? ` rk-pow${kp}` : ""}" data-kind="${esc(root?.id)}"
      style="--rarc:${esc(rar?.color || "#fff")};--rk:${esc(rk?.color || "#8ea6d8")};--rc:var(--rk);--tc:${esc(root?.color || "#38a8ff")};--rs:${Number(rs.strength) || 1}">
      <header class="ms-ihead">
        <div class="ms-iimg" style="--sz:${size}px">
          <div class="ms-ipic"><img src="${esc(i.img)}" alt="${esc(i.name)}" style="${portraitStyle(s.imgPos || idef.pos)}"${edit ? ' data-action="editImage" data-edit="img" title="Changer l’image"' : ""}>
            ${edit ? `<button type="button" class="ms-crop-btn" data-action="cropPic" aria-label="Recadrer l’image" title="Recadrer l’image">${icon("fa-crop-simple")}</button>` : ""}
          </div>
          ${badge ? hexBadge(rank, edit ? choices(cfg.ranks, s.rank, "Aucun rang") : "") : ""}
        </div>
        <div class="ms-iinfo">
          <div class="mi-line">
            ${edit ? `<button type="button" data-action="pickCat" class="mi-path" title="Changer de catégorie">${crumbs}${icon("fa-pen")}</button>` : `<div class="mi-path">${crumbs}</div>`}
            <button type="button" class="mi-return" data-action="readItemView" title="Revenir à la fiche RPG" aria-label="Revenir à la fiche RPG">${icon("fa-book-open")}<span>Fiche RPG</span></button>
            ${edit ? `<button type="button" data-action="iSettings" class="gear" aria-label="Réglages de l’objet" aria-expanded="${this.settingsOpen}" title="Réglages de l’objet">${icon("fa-gear")}</button>` : ""}
          </div>
          <div class="mi-line">
            <input class="ms-name ${s.fx ? "fx-" + esc(s.fx) : ""}" type="text" name="name" aria-label="Nom de l’objet" value="${esc(i.name)}" title="${esc(i.name)}">
            ${s.equipped ? `<span class="mi-worn">${icon("fa-user-shield")} Équipé</span>` : ""}
          </div>
          ${basic.length ? `<div class="mi-grid mi-basic">${properties(i,cfg,basic,edit)}</div>` : ""}
        </div>
      </header>
      <section class="ms-body">
        ${edit ? settingsPanel(s, idef, gm, cfg, this.settingsOpen, fields) : ""}
        ${extra.length ? `<div class="mi-grid mi-extra">${properties(i,cfg,extra,edit)}</div>` : ""}
        ${ammo ? rounds(s, edit) : ""}
        ${fields.includes("formula") ? formulaField(s.formula, cfg, this.rollAdv, edit) : ""}
        ${bonus ? bonusPanel(i, cfg, edit, this.bonusesOpen) : ""}
        ${notebook(fields,s,edit,this.note,i.id)}
      </section>
    </div>`;
  }

  _replaceHTML(result, content) {
    // Une mise à jour conserve le défilement dans la même vue. Lors d'un
    // changement de vue, repartir en haut et laisser les anciens contrôles sortir du DOM.
    const reader = content.querySelector(".ms-item-reader");
    if (reader) {
      const top = reader.querySelector(".mi-reading")?.scrollTop || 0;
      keepPics(content, result, ".mi-art-frame img");
      const pane = content.querySelector(".mi-reading");
      if (top && pane) pane.scrollTop = top;
    } else if (this._editItem) {
      keepScroll(content, () => keepPics(content, result, ".ms-ipic img"));
    } else content.innerHTML = result;
    const next = content.querySelector(".ms-item-reader");
    if (next) {
      if (!reader) next.classList.add("mr-enter");
      bindReader(this, next);
      return;
    }
    // Changer de page ne détruit pas les éditeurs ouverts, ni leur brouillon.
    const book = content.querySelector(".mi-notes");
    book.querySelector("nav").addEventListener("click", event => {
      const button = event.target.closest("[data-note]");
      if (!button) return;
      this.note = button.dataset.note;
      for (const tab of book.querySelectorAll("nav [data-note]")) tab.setAttribute("aria-pressed", String(tab === button));
      for (const page of book.querySelectorAll(":scope > [data-page]")) page.hidden = page.dataset.page !== this.note;
    });
    if (!this.isEditable) {
      // En lecture seule, Foundry désactive les boutons de formulaire.
      book.querySelector("nav").addEventListener("keydown", event => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          event.target.closest("[data-note]")?.click();
        }
      });
      for (const field of content.querySelectorAll("input, select, [data-ms-origin]")) field.disabled = true;
      return;
    }
    const panel = content.querySelector("details.ms-ibonus-on");
    if (panel) {
      panel.addEventListener("toggle", () => { this.bonusesOpen = panel.open; });
      panel.addEventListener("change", event => {
        const input = event.target;
        if (!input.matches("[data-bonus]")) return;
        event.stopPropagation();
        const key = input.dataset.bonus, index = Number(input.closest(".brow").dataset.k);
        const rows = itemBonuses(this.item);
        if (!rows[index]) return;
        const value = {stat: input.value, value: Number(input.value) || 0, pct: input.value === "1", passive: input.checked}[key];
        rows[index] = {...rows[index], [key]: value};
        this.item.update({"system.bonuses": rows});
      });
    }
    content.querySelector(".ms-body").addEventListener("change", event => {
      if (!event.target.matches("[data-rb]")) return;
      const rb = event.target.closest(".ms-iroll .build");
      if (!rb) return;
      event.stopPropagation();
      const g = k => rb.querySelector(`[data-rb="${k}"]`).value;
      const bn = Number(g("bn")) || 0;
      const f = `${Math.max(1, Number(g("n")) || 1)}d${g("die")}${g("stat") ? ` + @${g("stat")}` : ""}${bn ? ` ${bn > 0 ? "+" : "-"} ${Math.abs(bn)}` : ""}`;
      rb.querySelector('input[name="system.formula"]').value = f;
      rb.querySelector(".prev").textContent = f;
      this.item.update({"system.formula": f});
    });
  }

  static #editImage() {
    if (!this.isEditable) return;
    const item = this.item, src = item.img, current = item.system.imgPos || "";
    const Picker = foundry.applications.apps.FilePicker.implementation;
    return new Picker({
      type: "image", current: src,
      callback: path => {
        if (!this.isEditable || !path || path === src || path === item.img) return;
        if (item.img !== src || (item.system.imgPos || "") !== current) {
          ui.notifications.warn("L’image ou son cadrage a changé entre-temps. Rouvre le sélecteur pour vérifier avant de la remplacer.");
          return;
        }
        // Réinitialiser le cadrage seulement lors d'un remplacement manuel.
        // Un import avec cadrage, une annulation ou un simple rendu ne changent rien.
        const defaults = imgDefaults(getConfig(), item.system.category);
        const pos = defaults.pos === "contain" ? "" : "contain";
        return item.update({ img: path, "system.imgPos": pos });
      }
    }).render(true);
  }

  static async #cropPic(ev) {
    if (!this.isEditable) return;
    ev.stopPropagation();
    const item = this.item, s = item.system;
    const src = item.img, current = s.imgPos || "";
    const defaults = imgDefaults(getConfig(), s.category);
    const v = await cropDialog({
      item: true, src, current, value: current || defaults.pos, defaultValue: defaults.pos,
      title: `Recadrer — ${item.name}`, defaultLabel: "Revenir au cadrage de la catégorie"
    });
    if (typeof v !== "string" || v === current || !this.isEditable) return;
    if (item.img !== src || (item.system.imgPos || "") !== current) {
      ui.notifications.warn("L’image ou son cadrage a changé entre-temps. Rouvre le recadrage pour repartir de la version actuelle.");
      return;
    }
    await item.update({ "system.imgPos": v });
  }
  static async #bonusAdd(ev, t) { if (!this.isEditable) return; const cfg = getConfig(); const cur = itemBonuses(this.item); const add = t.dataset.all ? cfg.stats.filter(st => !cur.some(b => b.stat === st.key)).map(st => ({ stat: st.key, value: 0, pct: false, passive: false })) : [{ stat: cfg.stats.find(st => !cur.some(b => b.stat === st.key))?.key || cfg.stats[0]?.key, value: 1, pct: false, passive: false }]; await this.item.update({ "system.bonuses": [...cur, ...add] }); }
  static async #bonusDel(ev, t) { if (!this.isEditable) return; const k = Number(t.closest(".brow").dataset.k); const cur = itemBonuses(this.item); cur.splice(k, 1); await this.item.update({ "system.bonuses": cur }); }
  static async #bonusMode(ev, t) { if (!this.isEditable) return; const mode = t.dataset.mode; this.bonusesOpen = mode === "on"; const upd = { "system.bonusMode": mode }; if (mode === "on" && !itemBonuses(this.item).length) { const cfg = getConfig(); upd["system.bonuses"] = [{ stat: cfg.stats[0]?.key, value: 1, pct: false, passive: false }]; } await this.item.update(upd); }
  static #rollMode(ev, target) {
    if (!this.isEditable) return;
    const row = target.closest(".ms-iroll");
    const value = row.querySelector('[name="system.formula"]').value;
    this.rollAdv = !this.rollAdv;
    row.outerHTML = formulaField(value, getConfig(), this.rollAdv, true);
  }
  static async #ammo(ev, t) { if (!this.isEditable) return; const a = this.item.system.ammo || {}; const max = Number(a.max) || 0; const cur = Number(a.value) || 0; const v = t.dataset.d === "reload" ? max : Math.max(0, Math.min(max || Infinity, cur + Number(t.dataset.d))); if (v !== cur) await this.item.update({ "system.ammo.value": v }); }
  static #settings(ev, target) {
    if (!this.isEditable) return;
    this.settingsOpen = !this.settingsOpen;
    this.element.querySelector(".ms-isettings").hidden = !this.settingsOpen;
    target.setAttribute("aria-expanded", String(this.settingsOpen));
  }
  static async #roll() { await rollItem(this.item.parent, this.item); }
  static async #pickCat() { if (!this.isEditable) return; const cfg = getConfig(); const root = pathOf(cfg, this.item.system.category)[0]; const cat = await pickCategory(cfg, root?.id, "", this.item.system.category); if (cat) await this.item.update({ "system.category": cat }); }
}

/* badge de rang extensible : hexagone pour 1 caractère, hexagone allongé au-delà (SS, SSS, EX+…) */
function hexBadge(name, options) { const n = [...String(name)].length; const W = n <= 1 ? 46 : 30 + n * 15;
  const d = n <= 1 ? "M23 2 L43 13 L43 39 L23 50 L3 39 L3 13 Z" : `M13 3 L${W - 13} 3 L${W - 2} 26 L${W - 13} 49 L13 49 L2 26 Z`;
  return `<div class="ms-ihex" title="Rang ${esc(name)}" data-len="${Math.min(n, 5)}" style="width:${W}px"><svg viewBox="0 0 ${W} 52" preserveAspectRatio="none"><path d="${d}"/></svg><b>${esc(name)}</b>${options ? `<select name="system.rank" aria-label="Rang">${options}</select>` : ""}</div>`; }
