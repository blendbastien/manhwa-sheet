/* 1.67 — Recadrage libre des images (portrait de personnage, créature, objet), comme dans le module Portrait.
 * Valeur enregistrée dans le même champ qu'avant (`system.portrait` / `system.imgPos`) :
 *   - un ancien préréglage (« center », « zoom2top »…) reste affiché à l'identique ;
 *   - un cadrage libre s'écrit « c:x,y,z » (x, y en % ; z = zoom en %, de 10 à 300).
 * keepPics() garde à l'écran les images déjà affichées quand la fiche se redessine : plus de rechargement du portrait à chaque modification. */

export const POS = [["center", "Centre"], ["top", "Haut"], ["bottom", "Bas"], ["left", "Gauche"], ["right", "Droite"], ["topleft", "Haut gauche"], ["topright", "Haut droite"], ["bottomleft", "Bas gauche"], ["bottomright", "Bas droite"], ["contain", "Image entière"], ["zoom", "Zoom ×1,5 centre"], ["zoomtop", "Zoom ×1,5 haut"], ["zoombottom", "Zoom ×1,5 bas"], ["zoom2", "Zoom ×2 centre"], ["zoom2top", "Zoom ×2 haut"], ["zoom3top", "Zoom ×3 haut (visage)"]];
export const POS_CSS = { center: ["cover", "center center", 1], top: ["cover", "center top", 1], bottom: ["cover", "center bottom", 1], left: ["cover", "left center", 1], right: ["cover", "right center", 1], topleft: ["cover", "left top", 1], topright: ["cover", "right top", 1], bottomleft: ["cover", "left bottom", 1], bottomright: ["cover", "right bottom", 1], contain: ["contain", "center center", 1], zoom: ["cover", "center center", 1.5], zoomtop: ["cover", "center 15%", 1.5], zoombottom: ["cover", "center 85%", 1.5], zoom2: ["cover", "center center", 2], zoom2top: ["cover", "center 12%", 2], zoom3top: ["cover", "center 10%", 3] };
export const ZMIN = 10, ZMAX = 300;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;

/** « c:x,y,z » → { x, y, z } ; sinon null */
export function parseCrop(pos) {
  const m = /^c:(-?[\d.]+),(-?[\d.]+),([\d.]+)$/.exec(String(pos || "")); if (!m) return null;
  return { x: clamp(Number(m[1]), 0, 100), y: clamp(Number(m[2]), 0, 100), z: clamp(Number(m[3]), ZMIN, ZMAX) };
}
export const cropValue = c => `c:${r1(c.x)},${r1(c.y)},${Math.round(c.z)}`;

/** [object-fit, object-position, échelle] pour un préréglage ou un cadrage libre (utilisé aussi par l'Interface via MANHWA.framingCss) */
export function framingCss(pos) {
  const c = parseCrop(pos); if (c) return ["cover", `${c.x}% ${c.y}%`, c.z / 100];
  return POS_CSS[pos] || POS_CSS.center;
}
export function portraitStyle(pos) { const c = framingCss(pos); return `object-fit:${c[0]};object-position:${c[1]};${c[2] !== 1 ? `transform:scale(${c[2]});transform-origin:${c[1]};` : ""}`; }

/* un préréglage → point de départ du recadrage */
const KW = { left: 0, top: 0, center: 50, right: 100, bottom: 100 };
function presetToCrop(pos, img, box) {
  const c = parseCrop(pos); if (c) return c;
  const [fit, p, s] = POS_CSS[pos] || POS_CSS.center; const [px, py] = p.split(" ").map(t => t.endsWith("%") ? Number(t.slice(0, -1)) : (KW[t] ?? 50));
  let z = s * 100;
  if (fit === "contain" && img?.naturalWidth && box) { const W = box.clientWidth, H = box.clientHeight, iw = img.naturalWidth, ih = img.naturalHeight; z = Math.min(W / iw, H / ih) / Math.max(W / iw, H / ih) * 100; }
  return { x: px, y: py, z: clamp(Math.round(z), ZMIN, ZMAX) };
}

/**
 * Fenêtre de recadrage. Rien n'est enregistré pendant les réglages : la valeur est rendue à « Enregistrer ».
 * @param {object} o  { src, value, frame (élément du cadre sur la fiche, pour la forme), title, defaultLabel (si « défaut » possible) }
 * @returns {Promise<string|null>}  nouvelle valeur, "" = défaut, null = annulé
 */
export async function cropDialog(o) {
  const { DialogV2 } = foundry.applications.api;
  const fw = o.frame?.offsetWidth || 150, fh = o.frame?.offsetHeight || 200; const k = Math.min(260 / fw, 320 / fh, 3);
  const W = Math.round(fw * k), H = Math.round(fh * k);
  const cs = o.frame ? getComputedStyle(o.frame) : null; const rad = cs ? cs.borderRadius : "8px"; const clip = cs && cs.clipPath !== "none" ? cs.clipPath : "";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const content = `<div class="ms-crop">
    <div class="box" style="width:${W}px;height:${H}px;border-radius:${/%/.test(rad) ? rad : `calc(${rad} * ${k.toFixed(2)})`};${clip ? `clip-path:${clip};` : ""}"><img src="${esc(o.src)}" draggable="false"></div>
    <div class="ctrl"><label>Zoom <input type="range" name="z" min="${ZMIN}" max="${ZMAX}" step="1" value="100"><output>100%</output></label>
      <button type="button" class="reset" data-tooltip="Recentrer (100 %)"><i class="fa-solid fa-rotate-left"></i></button>
      ${o.defaultLabel ? `<button type="button" class="def" data-tooltip="${esc(o.defaultLabel)}"><i class="fa-solid fa-sitemap"></i></button>` : ""}</div>
    <p class="hint">Glisse l'image pour la cadrer, molette pour zoomer.</p></div>`;
  const c = { x: 50, y: 50, z: 100 }; let useDefault = false;
  return DialogV2.wait({ window: { title: o.title || "Recadrer l'image", icon: "fa-solid fa-crop-simple" }, classes: ["ms-crop-dlg"], position: { width: Math.max(320, W + 60) }, content, rejectClose: false,
    buttons: [{ action: "ok", label: "Enregistrer", icon: "fa-solid fa-check", default: true, callback: () => useDefault ? "" : cropValue(c) }, { action: "cancel", label: "Annuler", icon: "fa-solid fa-xmark", callback: () => null }],
    render: (ev, dlg) => {
      const el = dlg.element; const box = el.querySelector(".ms-crop .box"), img = box.querySelector("img"), z = el.querySelector('[name="z"]'), out = z.nextElementSibling;
      const apply = () => { c.x = clamp(c.x, 0, 100); c.y = clamp(c.y, 0, 100); c.z = clamp(c.z, ZMIN, ZMAX);
        img.style.objectPosition = `${c.x}% ${c.y}%`; img.style.transform = `scale(${c.z / 100})`; img.style.transformOrigin = `${c.x}% ${c.y}%`; z.value = c.z; out.textContent = Math.round(c.z) + "%"; };
      const start = () => { Object.assign(c, presetToCrop(o.value, img, box)); apply(); };
      if (img.complete && img.naturalWidth) start(); else { img.addEventListener("load", start, { once: true }); start(); }
      z.addEventListener("input", () => { useDefault = false; c.z = Number(z.value); apply(); });
      el.querySelector(".reset").addEventListener("click", () => { useDefault = false; Object.assign(c, { x: 50, y: 50, z: 100 }); apply(); });
      el.querySelector(".def")?.addEventListener("click", ev2 => { useDefault = !useDefault; ev2.currentTarget.classList.toggle("on", useDefault); });
      box.addEventListener("wheel", e => { e.preventDefault(); useDefault = false; const step = c.z <= 100 ? 5 : 8; c.z = c.z - Math.sign(e.deltaY) * step; apply(); }, { passive: false });
      let drag = null;
      box.addEventListener("pointerdown", e => { useDefault = false; drag = { x: e.clientX, y: e.clientY, cx: c.x, cy: c.y }; box.setPointerCapture(e.pointerId); });
      box.addEventListener("pointermove", e => { if (!drag) return; const rr = box.getBoundingClientRect(); const kk = 100 / Math.max(c.z / 100, 1); c.x = drag.cx - (e.clientX - drag.x) / rr.width * kk; c.y = drag.cy - (e.clientY - drag.y) / rr.height * kk; apply(); });
      const end = () => drag = null; box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
    } });
}

/**
 * Redessine le contenu d'une fiche en gardant les images déjà affichées (même adresse) : le navigateur ne les recharge pas
 * et ne les redécode pas. Seuls les attributs (cadrage, titre…) de la nouvelle image sont recopiés sur l'ancienne.
 */
/** 1.72.1 : redessiner une fenêtre sans perdre sa position de défilement (la fenêtre et chacune de ses zones qui défilent).
 *  Avant : changer le rang d'un objet (ou n'importe quel champ) redessinait sa fiche et la renvoyait tout en haut. */
export function keepScroll(content, draw) {
  const pathOf = e => { const p = []; while (e && e !== content) { p.unshift(Array.prototype.indexOf.call(e.parentElement.children, e)); e = e.parentElement; } return p; };
  const keep = []; for (const e of content.querySelectorAll("*")) if (e.scrollTop > 0 || e.scrollLeft > 0) keep.push([pathOf(e), e.scrollTop, e.scrollLeft]); const top0 = content.scrollTop, left0 = content.scrollLeft;
  draw();
  const put = () => { for (const [p, t, l] of keep) { let e = content; for (const i of p) { e = e?.children?.[i]; if (!e) break; } if (e) { if (Math.abs(e.scrollTop - t) > 1) e.scrollTop = t; if (Math.abs(e.scrollLeft - l) > 1) e.scrollLeft = l; } } if (top0 && Math.abs(content.scrollTop - top0) > 1) content.scrollTop = top0; if (left0) content.scrollLeft = left0; };
  put(); requestAnimationFrame(put);
}
export function keepPics(content, html, sel = 'img[data-edit="img"]') {
  const old = [...content.querySelectorAll(sel)];
  content.innerHTML = html;
  if (!old.length) return;
  const fresh = [...content.querySelectorAll(sel)];
  fresh.forEach((n, i) => { const o = old[i]; if (!o || o.getAttribute("src") !== n.getAttribute("src")) return;
    for (const at of [...o.attributes]) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
    for (const at of [...n.attributes]) if (at.name !== "src" && o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
    n.replaceWith(o); });
}
