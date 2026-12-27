/** Les univers de jeu sont indépendants du thème graphique de la fiche. */
export const WORLDS = {
  medieval: { name: "Médiéval", icon: "fa-fort-awesome", color: "#ffc873" },
  modern: { name: "Moderne", icon: "fa-city", color: "#5fdcce" },
  future: { name: "Futuriste", icon: "fa-shuttle-space", color: "#b69aff" },
  custom: { name: "Autres", icon: "fa-pen-nib", color: "#f7a4cc" }
};
export const searchKey = text => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("œ", "oe").replace(/['’‒–-]/g, " ").trim();

const indices = new WeakMap();
export function indexOf(data) {
  let index = indices.get(data.list);
  if (!index) {
    const byId = new Map(), children = new Map(), peers = new Map();
    for (const c of data.list) {
      byId.set(c.id, c);
      const parent = c.parent || "";
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(c);
      if (!parent) {
        const key = c.cat || c.role;
        if (!peers.has(key)) peers.set(key, []);
        peers.get(key).push(c);
      }
    }
    index = { byId, children, peers };
    indices.set(data.list, index);
  }
  return index;
}

/** Résolution à la lecture des catalogues MJ antérieurs au multivers.
 * La lignée hérite du monde de sa racine et un ajout ancien reste accessible dans « Autres ». */
export function worldOf(entry, data, defaults) {
  const { byId } = indexOf(data);
  let root = entry;
  for (let i = 0; i < 10 && root?.parent && byId.has(root.parent); i++) root = byId.get(root.parent);
  const world = root?.world ?? indexOf(defaults).byId.get(root?.id)?.world;
  return Object.hasOwn(WORLDS, world) ? world : "custom";
}

/** Complément volontaire d'une ancienne liste personnalisée. Ne réinstalle pas les
 * suppressions du MJ et ne rattache aucune branche à un homonyme personnalisé. */
export function withNewWorlds(data, defaults, isSub) {
  const key = isSub ? "cats" : "roles";
  const groups = { ...data[key] };
  const existing = new Set(data.list.map(c => c.id));
  const names = new Set(data.list.map(c => searchKey(c.name)));
  const added = new Set();
  const extra = defaults.list.filter(c => {
    if (!/^(mod|fut)-/.test(c.id) || existing.has(c.id) || names.has(searchKey(c.name))) return false;
    if (c.parent && !added.has(c.parent)) return false;
    const group = c.cat || c.role;
    groups[group] ??= defaults[key][group];
    added.add(c.id);
    return true;
  });
  return { ...data, [key]: groups, list: [...data.list, ...extra], multiverse: 1 };
}
