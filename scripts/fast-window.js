/* Limité à l’instance ouverte. Conserver la fermeture native et ses options
 * (validation du formulaire, touche Échap, hooks de la suite). */
const instant = new WeakSet();
export function fastWindow(app) {
  if (!app || typeof app.close !== "function" || instant.has(app)) return;
  const close = app.close.bind(app);
  app.close = (options = {}) => close({ ...options, animate: false });
  instant.add(app);
}
