/* Les paliers sont des vues de la progression. Seul un clic explicite sur un
 * niveau écrit sur l’acteur, via le chemin Foundry habituel des notifications. */
import { esc, getConfig } from "./config.js";

const DEFAULT_TIERS = ["Initié", "Débutant", "Apprenti", "Aguerri", "Confirmé", "Expert", "Élite", "Maître", "Grand Maître", "Légende"].map(name => ({ name, note: "" }));
const PAGE = 20;
const GROUPS = 10;
const icon = name => `<i class="fa-solid fa-${name}" aria-hidden="true"></i>`;
const palette = ["#5eddff", "#60bbff", "#859fff", "#ae99ff", "#cb93ff", "#ee94ec", "#ff8ba6", "#ff996e", "#ffbf62", "#ffdd80"];
const tierIndex = (level, size) => Math.floor((level - 1) / size);
const positive = (v, fallback) => Number.isSafeInteger(+v) && +v > 0 ? +v : fallback;

// Lecture seule. Les éventuelles notes du MJ restent dans le réglage de monde.
export function levelRules(wiki) {
  const size = Math.max(2, positive(wiki.tierSize, 10));
  const names = Array.isArray(wiki.tiers) && wiki.tiers.length ? wiki.tiers : DEFAULT_TIERS;
  const name = i => names[Math.min(names.length - 1, i)]?.name || "";
  const label = level => {
    const n = Math.max(1, Number(level) || 1);
    // Garder le libellé historique du dernier palier au-delà de la liste du MJ.
    const i = Math.min(names.length - 1, tierIndex(n, size));
    return name(i) + (n - 1 - i * size >= Math.ceil(size / 2) ? " +" : "");
  };
  return { size, names, name, label };
}
const maxLevel = () => positive(getConfig().xp?.maxLevel, 100);

export class LevelPicker {
  constructor(app) { this.app = app; }
  get level() { return Number(this.app.actor?.system?.level) || 0; }

  html(wiki) {
    this.rules = levelRules(wiki);
    this.max = maxLevel();
    this.count = Math.ceil(this.max / this.rules.size);
    this.locate(this.target ?? this.level);
    const editable = this.app.canSet;
    return `<div class="cx-panel lv-panel" aria-busy="${!!this.pending}">
      <div class="cx-banner"><span class="cx-kicker">Système</span><strong>Niveaux</strong></div>
      <div class="lv-tools">
        <button type="button" class="lv-current" data-current aria-label="Revenir au niveau actuel">
          ${icon("angles-up")}<span>Niveau actuel</span><b aria-live="polite">${this.currentText()}</b>
        </button>
        <div class="lv-jump">
          <label for="${esc(this.app.id)}-goto">Aller au niveau</label>
          <input id="${esc(this.app.id)}-goto" data-goto type="number" min="1" max="${this.max}" step="1" placeholder="1–${this.max}" aria-label="Afficher le niveau">
          <button type="button" data-go aria-label="Afficher ce niveau sans l’attribuer">${icon("arrow-right")}</button>
        </div>
      </div>
      <div class="lv-layout">
        <aside class="lv-rail">
          <div class="cx-label">Paliers</div>
          <nav aria-label="Paliers de niveaux">${this.rail()}</nav>
        </aside>
        <div class="lv-main">
          <div class="lv-head">
            <div class="lv-caption">${this.caption()}</div>
            <div class="lv-arrows">
              <button type="button" data-step="-1" aria-label="Niveaux précédents"${this.start === 1 ? " disabled" : ""}>${icon("chevron-left")}</button>
              <button type="button" data-step="1" aria-label="Niveaux suivants"${this.end === this.max ? " disabled" : ""}>${icon("chevron-right")}</button>
            </div>
          </div>
          <div class="lv-grid" style="--lv:${this.tint(this.index)}">${this.cards()}</div>
          <div class="lv-status" role="status">${editable ? icon("circle-info") + " Sélectionne un niveau pour l’appliquer à la fiche." : icon("lock") + " Consultation uniquement."}</div>
        </div>
      </div>
    </div>`;
  }

  currentText() { return this.level > 0 ? `${this.level} · ${esc(this.rules.label(this.level))}` : "Aucun"; }
  tint(i) { return palette[Math.min(i, palette.length - 1)]; }
  range(i) { return [i * this.rules.size + 1, Math.min(this.max, (i + 1) * this.rules.size)]; }
  locate(level) {
    this.target = Math.max(1, Math.min(this.max, Math.trunc(level) || 1));
    this.index = tierIndex(this.target, this.rules.size);
    const [first, last] = this.range(this.index);
    this.start = first + Math.floor((this.target - first) / PAGE) * PAGE;
    this.end = Math.min(last, this.start + PAGE - 1);
    this.group = Math.floor(this.index / GROUPS) * GROUPS;
  }
  rail() {
    const end = Math.min(this.group + GROUPS, this.count);
    const rows = [];
    const next = (level, text, arrow) => `<button type="button" class="lv-group" data-view="${level}">${icon(arrow)} ${text}</button>`;
    if (this.group) rows.push(next(this.range(this.group - 1)[0], "Paliers précédents", "angles-left"));
    for (let i = this.group; i < end; i++) {
      const [from, to] = this.range(i);
      rows.push(`<button type="button" data-view="${from}" data-tier="${i}" aria-pressed="${this.index === i}" aria-current="${this.level >= from && this.level <= to}" style="--lv:${this.tint(i)}">
        <span>${esc(this.rules.name(i))}</span><small>${from}–${to}</small></button>`);
    }
    if (end < this.count) rows.push(next(this.range(end)[0], "Paliers suivants", "angles-right"));
    return rows.join("");
  }
  caption() {
    return `<span class="cx-label">Palier ${String(this.index + 1).padStart(2, "0")} &nbsp; / &nbsp; ${this.start}–${this.end}</span>
      <strong>${esc(this.rules.name(this.index))}</strong>`;
  }
  cards() {
    const tiles = [], editable = this.app.canSet;
    for (let n = this.start; n <= this.end; n++) {
      const name = esc(this.rules.label(n));
      tiles.push(`<button type="button" data-lv="${n}" aria-pressed="${n === this.level}" aria-label="Niveau ${n} · ${name}"${editable ? "" : ' aria-disabled="true"'}>
        <span class="lv-value">${n}</span><span class="lv-name">${name}</span>${icon("check")}</button>`);
    }
    return tiles.join("");
  }

  // Les flèches et la saisie déplacent uniquement la vue, jamais le niveau.
  show(level, focus = false) {
    const el = this.el, old = this.group;
    this.locate(level);
    const rail = el.querySelector(".lv-rail nav");
    if (this.group !== old) rail.innerHTML = this.rail();
    else for (const row of rail.querySelectorAll("[data-tier]")) row.setAttribute("aria-pressed", String(+row.dataset.tier === this.index));
    const grid = el.querySelector(".lv-grid");
    grid.style.setProperty("--lv", this.tint(this.index));
    grid.innerHTML = this.cards();
    el.querySelector(".lv-caption").innerHTML = this.caption();
    el.querySelector('[data-step="-1"]').disabled = this.start === 1;
    el.querySelector('[data-step="1"]').disabled = this.end === this.max;
    el.querySelector(".lv-main").scrollTop = 0;
    this.align();
    if (focus) grid.querySelector(`[data-lv="${this.target}"]`)?.focus();
  }
  align() {
    this.el.querySelector('.lv-rail [aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  }
  mount(el) {
    this.el = el;
    const input = el.querySelector("[data-goto]");
    const jump = () => {
      if (!input.value || !input.reportValidity()) { input.focus(); return; }
      this.show(+input.value, true);
      input.value = "";
    };
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); jump(); }
    });
    el.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-go")) return jump();
      if (b.hasAttribute("data-current")) return this.show(this.level, true);
      if (b.dataset.view) return this.show(+b.dataset.view, !b.hasAttribute("data-tier"));
      if (b.dataset.step) return this.show(+b.dataset.step < 0 ? this.start - 1 : this.end + 1);
      if (b.dataset.lv) this.choose(+b.dataset.lv);
    });
    if (this.index !== 0) this.align();
  }
  async choose(n) {
    if (this.pending || !this.app.canSet || !Number.isSafeInteger(n) || n < this.start || n > this.end || n > maxLevel() || n === this.level) return;
    this.pending = true;
    this.el.setAttribute("aria-busy", "true");
    try {
      await this.app.actor.update({ "system.level": n });
    } catch (error) {
      console.error("manhwa-sheet | niveau", error);
      ui.notifications.error("Impossible d’enregistrer le niveau.");
    } finally {
      this.pending = false;
      const el = this.el;
      // Une mise à jour réseau peut aboutir après la fermeture ou après une navigation.
      if (el.isConnected) {
        el.setAttribute("aria-busy", "false");
        el.querySelector(".lv-current b").innerHTML = this.currentText();
        for (const b of el.querySelectorAll("[data-lv]")) b.setAttribute("aria-pressed", String(+b.dataset.lv === this.level));
        for (const b of el.querySelectorAll("[data-tier]")) {
          const [a, z] = this.range(+b.dataset.tier);
          b.setAttribute("aria-current", String(this.level >= a && this.level <= z));
        }
      }
    }
  }
}
