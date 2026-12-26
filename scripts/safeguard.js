/* Manhwa Sheet 1.68 — filet de sécurité de toute la suite.
 * But : qu'un réglage perdu (mise à jour, import, navigateur vidé, fausse manœuvre) se retrouve en deux clics.
 * • une fois par jour, au démarrage du MJ : copie de TOUS les réglages des 13 paquets (monde + par joueur + ceux du navigateur du MJ) ;
 * • la copie est un fichier rangé dans les fichiers du monde (Forge : bibliothèque d'assets), jamais envoyé aux joueurs ; 10 jours glissants ;
 * • avant de copier, comparaison avec la dernière copie : si plusieurs réglages d'un paquet sont revenus à leur valeur par défaut
 *   ou ont disparu, une fenêtre le dit et propose de les remettre ;
 * • Configuration de la fiche › Sécurité : « Sauvegarder maintenant » et « Restaurer… » (par paquet).
 * Fichier autonome (aucun import) : les modules l'appellent par MANHWA.safeguard. */
const SYS = "manhwa-sheet";
export const SUITE = { "manhwa-sheet": "Fiche", "sidebar-manhwa": "Interface", "carte-stellaire-manhwa": "Carte Stellaire", "carte-terrestre-manhwa": "Carte Terrestre", "horlogia-manhwa": "Horlogia", "last-horizon-catalogue": "Boutique", "gacha-manhwa": "Gacha", "pnj-manhwa": "Portrait", "scenarios-manhwa": "Scénarios", "vehicules-manhwa": "Domaine", "notifications-manhwa": "Notifications", "last-horizon-worldbook": "Worldbook", "last-horizon-transfer": "Transfert" };
const SKIP = new Set([`${SYS}.configBackups`, `${SYS}.safeIndex`]);
const SLOTS = 10, ALERT_AT = 3;
const FP = () => foundry.applications.apps.FilePicker.implementation;
const source = () => (typeof ForgeVTT !== "undefined" && ForgeVTT.usingTheForge) ? "forgevtt" : "data";
const dir = () => `manhwa-sauvegardes/${game.world.id}`;
const nsOf = k => { const i = String(k).indexOf("."); return i < 0 ? "" : String(k).slice(0, i); };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const when = t => new Date(t).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const norm = raw => { try { return JSON.stringify(JSON.parse(raw)); } catch (e) { return String(raw); } };

async function gz(str) { const buf = new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); let b = ""; for (let i = 0; i < buf.length; i += 0x8000) b += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); return btoa(b); }
async function gunz(b64) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text(); }
async function mkdirs() { let cur = ""; for (const part of dir().split("/")) { cur = cur ? `${cur}/${part}` : part; try { await FP().createDirectory(source(), cur); } catch (e) { /* existe déjà */ } } }

export function registerSafeguard() { game.settings.register(SYS, "safeIndex", { scope: "world", config: false, type: Array, default: [] }); }
export const list = () => (game.settings.get(SYS, "safeIndex") || []).slice().sort((a, b) => b.at - a.at);
const versions = () => Object.fromEntries(Object.keys(SUITE).map(id => [id, id === SYS ? game.system.version : game.modules.get(id)?.active ? game.modules.get(id).version : null]).filter(x => x[1]));

function collect() {
  const settings = [];
  for (const d of game.settings.storage.get("world")) { const k = d.key; if (!SUITE[nsOf(k)] || SKIP.has(k)) continue; settings.push({ k, u: d._source.user || null, v: d._source.value }); }
  const client = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (SUITE[nsOf(k)]) client[k] = localStorage.getItem(k); } } catch (e) { /* stockage du navigateur indisponible */ }
  return { settings, client };
}

/** copie maintenant tous les réglages de la suite dans un fichier du monde → l'entrée d'index, ou null */
export async function snapshot(why = "manuelle") {
  if (!game.user.isGM) return null;
  const at = Date.now(); const c = collect();
  const body = JSON.stringify({ manhwaSauvegarde: 1, at, world: game.world.id, gz: await gz(JSON.stringify({ v: 1, at, world: game.world.id, why, versions: versions(), ...c })) });
  const idx = list(); const used = new Set(idx.map(e => e.slot)); let slot = 0; while (slot < SLOTS && used.has(slot)) slot++;
  if (slot >= SLOTS) slot = idx[idx.length - 1].slot;   /* toutes prises : la plus ancienne est remplacée */
  await mkdirs();
  const r = await FP().upload(source(), dir(), new File([body], `sauvegarde-${String(slot).padStart(2, "0")}.json`, { type: "application/json" }), {}, { notify: false });
  const path = r?.path || r?.url; if (!path) throw new Error("le fichier de sauvegarde n'a pas pu être enregistré");
  const entry = { slot, at, path, n: c.settings.length, nc: Object.keys(c.client).length, ko: Math.round(body.length / 1024), why, versions: versions() };
  await game.settings.set(SYS, "safeIndex", idx.filter(e => e.slot !== slot).concat(entry).sort((a, b) => b.at - a.at));
  return entry;
}
export async function load(entry) {
  const r = await fetch(`${entry.path}${String(entry.path).includes("?") ? "&" : "?"}t=${entry.at}`, { cache: "no-store" }); if (!r.ok) throw new Error(`sauvegarde illisible (${r.status})`);
  const j = await r.json(); if (!j?.gz) throw new Error("fichier de sauvegarde inattendu"); return JSON.parse(await gunz(j.gz));
}

/** ce qui a été perdu depuis une copie : { paquet: [clé…] } (revenu au défaut, ou disparu) */
export function diff(snap) {
  const lost = {}; const add = k => (lost[nsOf(k)] ??= []).push(k.slice(nsOf(k).length + 1));
  const coll = game.settings.storage.get("world");
  for (const s of snap.settings || []) {
    if (s.u && s.u !== game.user.id) continue;   /* les préférences des autres joueurs ne déclenchent pas l'alerte */
    const reg = game.settings.settings.get(s.k); if (!reg) continue;   /* paquet désactivé ou réglage retiré : pas une perte */
    let def; try { def = JSON.stringify(reg.default ?? null); } catch (e) { continue; }
    const was = norm(s.v); if (was === def || was === "{}" || was === "[]" || was === "null") continue;   /* il était déjà vide ou au défaut */
    const d = coll.find(x => x.key === s.k && (x._source.user || null) === s.u);
    const now = d ? norm(d._source.value) : null;
    if (now === null || (now !== was && (now === def || now === "{}" || now === "[]" || now === "null"))) add(s.k);
  }
  for (const k of Object.keys(snap.client || {})) {
    let gone = false; try { gone = localStorage.getItem(k) === null; } catch (e) { continue; }
    if (!gone || !game.settings.settings.get(k)) continue;
    if (coll.find(x => x.key === k && x._source.user === game.user.id)) continue;   /* repris dans la partie (réglage « utilisateur ») */
    add(k);
  }
  return lost;
}

/** remet les réglages des paquets choisis tels qu'ils étaient dans la copie → nombre de réglages remis */
export async function restore(snap, nss, { before = true } = {}) {
  if (!game.user.isGM) return 0;
  if (before) { try { await snapshot("avant restauration"); } catch (e) { console.warn(SYS, "copie avant restauration impossible", e); } }
  const S = foundry.documents.Setting.implementation; const coll = game.settings.storage.get("world"); const up = [], cr = [];
  for (const s of snap.settings || []) { if (!nss.includes(nsOf(s.k)) || SKIP.has(s.k)) continue;
    const d = coll.find(x => x.key === s.k && (x._source.user || null) === s.u);
    if (d) { if (d._source.value !== s.v) up.push({ _id: d.id, value: s.v }); }
    else { if (s.u && !game.users.get(s.u)) continue; cr.push({ key: s.k, value: s.v, ...(s.u ? { user: s.u } : {}) }); } }
  if (up.length) await S.updateDocuments(up); if (cr.length) await S.createDocuments(cr);
  let n = up.length + cr.length;
  try { for (const [k, v] of Object.entries(snap.client || {})) if (nss.includes(nsOf(k)) && localStorage.getItem(k) !== v) { localStorage.setItem(k, v); n++; } } catch (e) { /* stockage du navigateur indisponible */ }
  return n;
}

const D = () => foundry.applications.api.DialogV2;
async function askReload(n) {
  if (!n) return ui.notifications.info("Sauvegarde : rien à remettre, tout était déjà identique.");
  if (await D().confirm({ window: { title: "Réglages remis", icon: "fa-solid fa-shield-halved" }, classes: ["ms-dialog"], content: `<p>${n} réglage${n > 1 ? "s remis" : " remis"}. Recharger la page maintenant pour que tout s'affiche correctement ?</p>` })) location.reload();
}
/** fenêtre « Restaurer… » : choix de la copie et des paquets */
export async function restoreDialog(preset = null) {
  if (!game.user.isGM) return; const idx = list(); if (!idx.length) return ui.notifications.warn("Aucune sauvegarde de la suite pour l'instant.");
  const pk = Object.entries(SUITE).filter(([id]) => id === SYS || game.modules.get(id)?.active);
  let el; const res = await D().wait({ window: { title: "Restaurer des réglages", icon: "fa-solid fa-rotate-left" }, classes: ["ms-dialog"], position: { width: 520 }, rejectClose: false,
    content: `<div class="ms-safe"><p>Les réglages des paquets cochés reprennent les valeurs de la sauvegarde choisie. Les personnages, objets, scènes et journaux ne sont pas touchés. Une copie de l'état actuel est faite juste avant.</p>
      <label class="ms-safe-row"><span>Sauvegarde</span><select name="slot">${idx.map(e => `<option value="${e.slot}">${esc(when(e.at))} · ${esc(e.why)} · ${e.n} réglages</option>`).join("")}</select></label>
      <div class="ms-safe-pk">${pk.map(([id, n]) => `<label><input type="checkbox" name="pk" value="${id}"${!preset || preset.includes(id) ? " checked" : ""}> ${esc(n)}</label>`).join("")}</div></div>`,
    buttons: [{ action: "go", label: "Restaurer", icon: "fa-solid fa-rotate-left", default: true, callback: (ev, b, dlg) => { el = b?.form ?? dlg?.element ?? dlg; return "go"; } }, { action: "cancel", label: "Annuler" }] });
  if (res !== "go" || !el) return;
  const e = idx.find(x => String(x.slot) === el.querySelector('[name="slot"]').value); const nss = [...el.querySelectorAll('[name="pk"]:checked')].map(i => i.value); if (!e || !nss.length) return;
  let snap; try { snap = await load(e); } catch (err) { console.error(SYS, err); return ui.notifications.error("Cette sauvegarde n'a pas pu être relue."); }
  await askReload(await restore(snap, nss));
}

/** HTML de la section, pour Configuration › Sécurité */
export function safeHTML() {
  const idx = list();
  return `<div class="ms-cfg-sec"><h3>Sauvegardes de toute la suite</h3>
    <p class="hint">Une fois par jour, à ton arrivée, tous les réglages de la Fiche et des modules sont copiés dans un fichier de ton monde (10 jours conservés), avec tes préférences personnelles et celles des joueurs. Si des réglages reviennent à leur valeur par défaut ou disparaissent, une fenêtre te le signale au démarrage et propose de les remettre.</p>
    <button data-act="suiteSnap"><i class="fa-solid fa-floppy-disk"></i> Sauvegarder maintenant</button> <button data-act="suiteRestore"${idx.length ? "" : " disabled"}><i class="fa-solid fa-rotate-left"></i> Restaurer…</button>
    ${idx.length ? `<table class="ms-cfg-table"><thead><tr><th>Date</th><th>Raison</th><th>Réglages</th><th>Taille</th></tr></thead><tbody>${idx.map(e => `<tr><td>${esc(when(e.at))}</td><td>${esc(e.why)}</td><td>${e.n}${e.nc ? ` + ${e.nc} du navigateur` : ""}</td><td>${e.ko} Ko</td></tr>`).join("")}</tbody></table>` : `<p class="hint">Aucune sauvegarde pour l'instant : la première se fait au prochain démarrage.</p>`}</div>`;
}

/** au démarrage du MJ : alerte si des réglages ont été perdus depuis la dernière copie, puis copie du jour */
export async function daily() {
  if (!game.user.isGM || game.users.activeGM?.id !== game.user.id) return;
  const last = list()[0];
  if (last) {
    let snap = null; try { snap = await load(last); } catch (e) { console.warn(SYS, "dernière sauvegarde illisible", e); }
    if (snap) { const lost = Object.entries(diff(snap)).filter(([, l]) => l.length >= ALERT_AT);
      if (lost.length) {
        const total = lost.reduce((t, [, l]) => t + l.length, 0);
        const res = await D().wait({ window: { title: "Des réglages ont changé tout seuls", icon: "fa-solid fa-triangle-exclamation" }, classes: ["ms-dialog"], position: { width: 480 }, rejectClose: false,
          content: `<div class="ms-safe"><p>Depuis la sauvegarde du <b>${esc(when(last.at))}</b>, ${total} réglages sont revenus à leur valeur par défaut ou ont disparu :</p><ul>${lost.map(([ns, l]) => `<li><b>${esc(SUITE[ns])}</b> : ${l.length} réglage${l.length > 1 ? "s" : ""}</li>`).join("")}</ul><p>Si ce n'est pas toi, tu peux les remettre tout de suite.</p></div>`,
          buttons: [{ action: "restore", label: "Les remettre", icon: "fa-solid fa-rotate-left", default: true }, { action: "ok", label: "C'est voulu" }] });
        if (res === "restore") { await askReload(await restore(snap, lost.map(x => x[0]))); return; }
        if (res !== "ok") return;   /* fenêtre fermée sans répondre : on garde les copies telles quelles, la question reviendra */
      } }
  }
  if (!last || new Date(last.at).toDateString() !== new Date().toDateString()) await snapshot("quotidienne");
}
Hooks.once("ready", () => { setTimeout(() => daily().catch(e => console.error(SYS, "sauvegarde de la suite", e)), 20000); });

export const safeguardApi = { snapshot, list, load, diff, restore, restoreDialog, packages: SUITE };
