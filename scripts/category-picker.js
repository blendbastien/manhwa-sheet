/* Manhwa Sheet — category picker: cascading lists over the item tree (type › family › category › sub-category)
 * 1.71.1 : même interface qu'avant (colonnes en cascade), seulement plus de couleur (celle du type) et une icône partout
 * (celle choisie par le MJ, sinon devinée d'après le nom).
 * 1.74.2 : on peut s'arrêter à N'IMPORTE QUEL niveau (type, famille, catégorie ou sous-catégorie) ; double-clic = choisir tout de suite. */
import { esc, flattenTree, iconOf } from "./config.js";
const DialogV2 = foundry.applications.api.DialogV2;

export async function pickCategory(cfg, rootId = "", startId = "", currentId = "", title = "Choisir une catégorie") {
  const roots = cfg.items; const all = flattenTree(cfg.items);
  const cur = all.find(n => n.id === (currentId || startId)); const path = []; let n = cur; while (n) { path.unshift(n.id); n = n.parent; }
  if (!path.length && rootId) path.push(rootId);
  const content = `<div class="ms-catpick"><div class="ms-cols"></div><div class="ms-catpath"><i class="fa-solid fa-sitemap"></i><span class="p">—</span><small>Tu peux t'arrêter à n'importe quel niveau.</small></div><input type="hidden" name="cat" value=""></div>`;
  return DialogV2.prompt({ window: { title, icon: "fa-solid fa-sitemap" }, classes: ["ms-dialog", "ms-catdlg"], position: { width: 720 }, content,
    ok: { label: "Choisir", callback: (ev, btn) => btn.form.elements.cat.value || null },
    render: (ev, dlg) => {
      const el = dlg?.element ?? dlg; const cols = el.querySelector(".ms-cols"), hid = el.querySelector('[name="cat"]'), out = el.querySelector(".ms-catpath .p"), okBtn = el.querySelector('button[data-action="ok"]');
      let sel = [...path], changed = 0;
      const ic = x => `<i class="fa-solid ${esc(iconOf(x) || "fa-tag")}"></i>`;
      const draw = (first = false) => {
        const tops = [...cols.children].map(c => c.scrollTop);   /* 1.74.1 : chaque colonne reste où elle était */
        cols.innerHTML = ""; let level = roots; let depth = 0;
        const rootColor = roots.find(r => r.id === sel[0])?.color || "#38a8ff";
        el.querySelector(".ms-catpick").style.setProperty("--cc", rootColor);
        while (level && level.length) {
          const chosen = level.find(x => x.id === sel[depth]);
          const col = document.createElement("div"); col.className = `ms-col${depth ? "" : " roots"}`;
          col.innerHTML = level.map(x => `<a data-id="${x.id}" class="${x.id === sel[depth] ? "on" : ""}${x.children?.length ? " has" : ""}" style="--cc:${esc(depth ? rootColor : (x.color || "#38a8ff"))}">${ic(x)}<span>${esc(x.name)}</span>${x.children?.length ? '<i class="fa-solid fa-angle-right more"></i>' : ""}</a>`).join("");
          const d = depth; col.querySelectorAll("a").forEach(a => a.addEventListener("click", e => { sel = sel.slice(0, d); sel.push(a.dataset.id); changed = d; draw(); if (e.detail === 2) okBtn?.click(); }));
          cols.appendChild(col); if (first) { const on = col.querySelector("a.on"); if (on) col.scrollTop = Math.max(0, on.offsetTop - col.offsetTop - col.clientHeight / 2); } else if (depth <= changed) col.scrollTop = tops[depth] || 0;
          level = chosen?.children; depth++;
        }
        const node = all.find(x => x.id === sel[sel.length - 1]); const ok = !!node;
        out.textContent = sel.map(id => all.find(x => x.id === id)?.name).filter(Boolean).join(" › ") || "—"; hid.value = ok ? node.id : ""; if (okBtn) okBtn.disabled = !ok;
        cols.scrollLeft = cols.scrollWidth;
      };
      draw(true);
    } });
}
