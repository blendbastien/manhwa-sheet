/* Manhwa Sheet 1.29 — plein écran des grandes fenêtres de la suite (Appel des Étoiles, Boutique stellaire, Catalogue).
 * Une fenêtre qui porte la classe « ms-fsable » occupe tout l'écran, sans l'en-tête de Foundry, avec trois commandes :
 *  • grosse flèche néon « retour » (écran précédent, posé par attachBack) ;
 *  • « réduire » : la fenêtre devient une barre en bas de l'écran, un clic la remet en plein écran ;
 *  • « quitter » : retour au Menu si on venait du Menu (app._msFromMenu), sinon fermeture.
 * Fichier autonome (aucun import) : les modules peuvent l'utiliser sans dépendre du reste du système. */
export const FS_CLASS = "ms-fsable";
export const isFs = app => !!(app?.options?.classes?.includes?.(FS_CLASS) || app?.element?.classList?.contains(FS_CLASS));

const ARROW = `<svg viewBox="0 0 96 64" aria-hidden="true"><defs><linearGradient id="msfsA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9fdff"/><stop offset=".45" stop-color="#5ef0ff"/><stop offset="1" stop-color="#1a7dff"/></linearGradient></defs>
  <path class="tr t2" d="M70 14 L52 32 L70 50"/><path class="tr t1" d="M84 14 L66 32 L84 50"/>
  <path class="ar" d="M34 6 L8 32 L34 58 L34 42 L62 42 L62 22 L34 22 Z" fill="url(#msfsA)"/></svg>`;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function titleOf(app) { try { return app.title || app.options?.window?.title || ""; } catch (e) { return ""; } }
function iconOf(app) { return app.options?.window?.icon || "fa-solid fa-window-maximize"; }

/** pose les commandes (une seule fois par élément) puis les met à jour */
export function fsMount(app) {
  const el = app?.element; if (!el || !isFs(app)) return;
  el.classList.add(FS_CLASS);
  if (app._msWin === undefined) { const st = winState(app); app._msWin = !!st?.on; if (app._msWin) setTimeout(() => applyWin(app, st), 0); }
  if (!app.minimized && !app._msWin) el.classList.add("ms-fs");
  let ctl = el.querySelector(":scope > .ms-fs-ctl");
  if (!ctl) {
    ctl = document.createElement("div"); ctl.className = "ms-fs-ctl";
    ctl.innerHTML = `<div class="ms-fs-ttl"><i class="ic"></i><b></b></div><button type="button" class="ms-fs-back" data-fs="back">${ARROW}<span class="lb"></span></button>
      <div class="ms-fs-r"><button type="button" class="ms-fs-btn win" data-fs="win" data-tooltip="Fenêtre normale (taille et place libres)"><i class="fa-solid fa-window-restore"></i></button><button type="button" class="ms-fs-btn x" data-fs="quit"><i class="fa-solid fa-xmark"></i></button></div>`;
    el.append(ctl);
    const onClick = ev => { const b = ev.target.closest("[data-fs]"); if (!b) return; ev.preventDefault(); ev.stopPropagation(); fsAct(app, b.dataset.fs); };
    ctl.addEventListener("click", onClick);
    /* 1.70.2 — plus de bouton « − » ni de barre en bas : un double-clic sur le haut de la fenêtre la réduit en simple barre de titre,
     * comme une fenêtre de Foundry (on la déplace en la glissant, un double-clic sur la barre la rouvre en plein écran). */
    el.addEventListener("dblclick", ev => { if (app.minimized || !el.classList.contains("ms-fs")) return;
      if (ev.target.closest?.("button, a, input, select, textarea, label, iframe, video, audio, [contenteditable], [data-action], [data-a], [data-fs], [data-tab], [draggable='true']")) return;
      const band = el.classList.contains("ms-fs-band") ? 68 : 60; if (ev.clientY - el.getBoundingClientRect().top > band) return; ev.preventDefault(); ev.stopPropagation(); app.minimize(); });
  }
  fsWrap(app);
  fsSync(app);
}

/** met à jour flèche, bulle d'aide de « quitter » et barre réduite */
/** réduction native de Foundry pour une fenêtre plein écran : le temps qu'elle est réduite elle perd la classe « ms-fs »,
 * donc tout l'habillage plein écran s'efface et la barre de titre de Foundry réapparaît. */
function fsWrap(app) {
  if (app._msMinWrap) return; app._msMinWrap = true; const mn = app.minimize.bind(app), mx = app.maximize.bind(app);
  app.minimize = async (...args) => { if (app.minimized) return undefined; const el = app.element; el?.classList.remove("ms-fs"); app._msFsMin = true; app._msFsMinAt = Date.now();
    let r; try { r = await mn(...args); } catch (e) { el?.classList.add("ms-fs"); app._msFsMin = false; throw e; }
    try { const e2 = app.element; if (e2 && app.minimized) { const pos = app._msMinPos || { left: Math.max(8, Math.round(window.innerWidth / 2 - 130)), top: 72 }; e2.style.left = `${pos.left}px`; e2.style.top = `${pos.top}px`; if (app.position) { app.position.left = pos.left; app.position.top = pos.top; } } } catch (e) { console.debug("manhwa-sheet", e); }
    try { app.onFsMinimize?.(true); } catch (e) { console.warn("manhwa-sheet | plein écran", e); } return r; };
  app.maximize = async (...args) => { const was = app.minimized; if (was) { try { const b = app.element.getBoundingClientRect(); app._msMinPos = { left: Math.round(b.left), top: Math.round(b.top) }; } catch (e) { console.debug("manhwa-sheet", e); } }
    const r = await mx(...args); if (was) { const el = app.element; if (el) { try { el.getAnimations().forEach(a => a.cancel()); } catch (e) { console.debug("manhwa-sheet", e); } if (!app._msWin) el.classList.add("ms-fs"); } app._msFsMin = false; try { app.bringToFront?.(); } catch (e) { console.debug("manhwa-sheet", e); } try { app.onFsMinimize?.(false); } catch (e) { console.warn("manhwa-sheet | plein écran", e); } } return r; };
}

export function fsSync(app) {
  const el = app?.element; if (!el) return; const ctl = el.querySelector(":scope > .ms-fs-ctl"); if (!ctl) return;
  const back = typeof app._msBack === "function"; el.classList.toggle("has-back", back);
  const bk = ctl.querySelector(".ms-fs-back"); bk.dataset.tooltip = back ? `Revenir : ${app._msBackLabel || "Précédent"}` : ""; bk.querySelector(".lb").textContent = back ? (app._msBackLabel || "") : "";
  ctl.querySelector('[data-fs="quit"]').dataset.tooltip = typeof app._msFromMenu === "function" ? "Quitter (retour au Menu)" : "Fermer";
  const tt = ctl.querySelector(".ms-fs-ttl"); if (tt) { tt.querySelector(".ic").className = `ic ${iconOf(app)}`; tt.querySelector("b").textContent = titleOf(app);
    /* 1.36.2 : sous-titre en grand dans le bandeau (ex. Worldbook › Atlas des mondes) */
    tt.querySelector("em.sub")?.remove(); const sub = app.options?.window?.subtitle || ""; let em = ctl.querySelector(":scope > .ms-fs-sub");
    if (sub && !em) { em = document.createElement("div"); em.className = "ms-fs-sub"; ctl.append(em); } if (em) { em.textContent = sub; em.hidden = !sub; } }
  const bar = el.querySelector(":scope > .ms-fs-bar");
  if (bar) bar.innerHTML = `<i class="ic ${esc(iconOf(app))}"></i><b>${esc(titleOf(app))}</b><span class="hint">Agrandir</span><i class="up fa-solid fa-up-right-and-down-left-from-center"></i><button type="button" class="x" data-fs="quit" data-tooltip="Fermer"><i class="fa-solid fa-xmark"></i></button>`;
  el.classList.remove("ms-fs-min");
}

/* 1.36.2 — plusieurs fenêtres réduites : les barres se rangent côte à côte (puis sur plusieurs rangées), au lieu de s'empiler */
export function fsLayout() {
  /* fenêtres de la suite réduites + barres « externes » (ex. Carte Stellaire : élément .ms-fs-min-ext avec data-min-at) */
  const list = [...[...(foundry.applications.instances?.values?.() ?? [])].filter(a => a._msWinMin && a.element?.isConnected).map(a => ({ element: a.element, at: a._msFsMinAt || 0 })),
    ...[...document.querySelectorAll(".ms-fs-min-ext")].map(el => ({ element: el, at: Number(el.dataset.minAt) || 0 }))].sort((a, b) => a.at - b.at);
  const gap = 12, minW = 230, maxW = 560, avail = Math.max(minW, window.innerWidth * 0.92);
  const perRow = Math.max(1, Math.floor((avail + gap) / (minW + gap)));
  list.forEach((a, i) => {
    const row = Math.floor(i / perRow), inRow = Math.min(perRow, list.length - row * perRow), col = i % perRow;
    const w = Math.min(maxW, (avail - (inRow - 1) * gap) / inRow); const total = inRow * w + (inRow - 1) * gap;
    const x = (window.innerWidth - total) / 2 + col * (w + gap); const el = a.element;
    el.style.setProperty("--ms-fs-x", `${Math.round(x)}px`); el.style.setProperty("--ms-fs-w", `${Math.round(w)}px`); el.style.setProperty("--ms-fs-b", `${84 + row * 72}px`);
  });
}
const fsClear = el => { if (!el) return; for (const v of ["--ms-fs-x", "--ms-fs-w", "--ms-fs-b"]) el.style.removeProperty(v); };
window.addEventListener("resize", () => fsLayout());
globalThis.msFsLayout = fsLayout;   /* pour les modules qui ont leur propre barre réduite */

/** gardé pour les modules qui l'appellent : réduit (ou rouvre) la fenêtre à la façon de Foundry */
export async function fsMinimize(app, on = true) {
  if (!app?.element) return; fsWrap(app); if (on) { if (!app.minimized) await app.minimize(); } else if (app.minimized) await app.maximize();
}

/* ── 1.71.1 — fenêtre normale : toute fenêtre plein écran de la suite peut devenir une fenêtre de Foundry (déplaçable, taille libre)
 * et revenir en plein écran (bouton dans sa barre de titre). Le choix, la place et la taille sont retenus par utilisateur. ── */
const WKEY = "fsWin";
Hooks.once("init", () => { try { game.settings.register("manhwa-sheet", WKEY, { scope: "user", config: false, type: Object, default: {} }); } catch (e) { console.debug("manhwa-sheet", e); } });
const winKey = app => String(app?.id || app?.constructor?.name || "").replace(/-[A-Za-z0-9]{16}$/, "");
function winState(app) { try { return (game.settings.get("manhwa-sheet", WKEY) || {})[winKey(app)] || null; } catch (e) { return null; } }
let winT = null;
function saveWin(app, on) { clearTimeout(winT); winT = setTimeout(() => { try { const all = foundry.utils.deepClone(game.settings.get("manhwa-sheet", WKEY) || {}); const p = app.position || {};
  const prev = all[winKey(app)] || {}; all[winKey(app)] = { on, pos: on ? { left: Math.round(p.left), top: Math.round(p.top), width: Math.round(p.width), height: Math.round(p.height) } : prev.pos };
  game.settings.set("manhwa-sheet", WKEY, all); } catch (e) { console.debug("manhwa-sheet", e); } }, 250); }
function winHeader(app) {
  const el = app.element; const head = el?.querySelector(":scope > .window-header"); if (!head || head.querySelector(".ms-fs-full")) return;
  const b = document.createElement("button"); b.type = "button"; b.className = "header-control icon fa-solid fa-expand ms-fs-full"; b.dataset.tooltip = "Plein écran"; b.setAttribute("aria-label", "Plein écran");
  b.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); toFull(app); });
  const close = head.querySelector('[data-action="close"]'); close ? head.insertBefore(b, close) : head.append(b);
  if (!el.dataset.msWinSave) { el.dataset.msWinSave = "1"; el.addEventListener("pointerup", ev => { if (app._msWin && ev.target.closest?.(".window-header, .window-resize-handle, .window-resizable-handle")) saveWin(app, true); }); }
}
function applyWin(app, st = null) {
  const el = app.element; if (!el) return; el.classList.remove("ms-fs", "has-back"); el.classList.add("ms-fs-win"); winHeader(app);
  if (!el.querySelector(":scope > .window-resize-handle, :scope > .window-resizable-handle")) el.classList.add("ms-fs-cssresize");
  const W = window.innerWidth, H = window.innerHeight; const p = st?.pos || {}; const width = Math.min(W - 20, p.width || Math.round(W * 0.7)), height = Math.min(H - 20, p.height || Math.round(H * 0.8));
  const left = Math.max(0, Math.min(W - 120, Number.isFinite(p.left) ? p.left : Math.round((W - width) / 2))), top = Math.max(0, Math.min(H - 60, Number.isFinite(p.top) ? p.top : Math.round((H - height) / 2)));
  try { app.setPosition({ left, top, width, height }); } catch (e) { console.debug("manhwa-sheet", e); }
}
export function toWin(app) { if (!app?.element) return; app._msWin = true; applyWin(app, winState(app)); saveWin(app, true); }
export function toFull(app) { const el = app?.element; if (!el) return; saveWin(app, false); app._msWin = false; el.classList.remove("ms-fs-win", "ms-fs-cssresize"); el.classList.add("ms-fs"); el.querySelector(":scope > .window-header .ms-fs-full")?.remove(); fsSync(app); }
globalThis.msFsWindow = { toWin, toFull };

async function fsAct(app, a) {
  if (a === "win") return toWin(app);
  if (a === "min") return fsMinimize(app, true);
  if (a === "restore") return fsMinimize(app, false);
  if (a === "back") { const f = app._msBack; if (typeof f !== "function") return; app._msBack = null; app._msFromMenu = null; await app.close({ animate: false }); return f(); }
  if (a === "quit") { const m = app._msFromMenu; app._msBack = null; app._msFromMenu = null; await app.close({ animate: false }); if (typeof m === "function") return m(); }
}

/* toute fenêtre « ms-fsable » reçoit ses commandes à chaque affichage (idempotent) */
Hooks.on("renderApplicationV2", app => { if (isFs(app)) fsMount(app); });
/* fenêtre fermée : elle se rouvrira en plein écran */
Hooks.on("closeApplicationV2", app => { if (app) { app._msFsMin = false; fsClear(app.element); } setTimeout(fsLayout, 0); });

/* 1.70.1 — la réduction « maison » d'un double-clic (barre rangée en bas de l'écran, 1.53) est retirée à la demande de Bastien :
 * toutes les fenêtres de la suite se réduisent comme celles de Foundry (double-clic sur la barre de titre = la barre seule, sur place ;
 * on la déplace en la glissant, un double-clic la rouvre). Voir aussi la règle « fenêtre réduite » de fullscreen.css. */
