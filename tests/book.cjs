/* node tests/book.cjs depuis la racine, avec Playwright. Fiche factice sans connexion Foundry. */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { prepare } = require("./sheet.cjs");

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await prepare(page);
    const counts = await page.evaluate(async () => {
      const { actor, flags, sheet, host, action, draw, logged } = test;
      const check = (v, msg) => { if (!v) throw new Error(msg); };
      const q = sel => host.querySelector(sel);
      const frame = () => new Promise(requestAnimationFrame);
      const flow = () => q("[data-bgflow]");
      const write = html => {
        flow().insertAdjacentHTML("beforeend", html);
        flow().dispatchEvent(new InputEvent("input", { bubbles: true }));
      };
      const tab = async to => {
        await action("msTab", q(`[data-tab="${to}"]`));
        await sheet.draw;
      };
      const initial = JSON.stringify(actor);
      sheet.tab = "background";
      await draw();
      const wide = sheet._bgN;
      check(wide > 2 && sheet._bgPer === 2, "Pagination double");
      q('[data-bgpg="1"]').click();
      check(sheet._bgPg === 2 && q("[data-bgpage]").scrollLeft > 0, "Ouverture suivante");
      q('[data-bgcmd="toc"]').click();
      q(".bgx-toc footer a:last-child").click();
      check(sheet._bgPg + 2 >= wide, "Sommaire jusqu’à la fin du texte");
      await draw(520, 510);
      check(sheet._bgPer === 1 && q("[data-bgpage]").clientHeight > 200, "Page unique étroite");
      for (const z of [.7, 1, 1.3, 1.6]) {
        q(".ms-wrap").style.setProperty("--ms-zoom", z);
        await frame(); await frame();
        check(Math.abs(q(".ms-wrap").getBoundingClientRect().height - 510) < 2, "Hauteur au zoom " + z);
      }
      check(JSON.stringify(actor) === initial && !logged.length, "Lecture et redimensionnement sans écriture");

      delete flags.bg;
      actor.system.identity.personal.background = "<p>Historique conservé</p>";
      await draw();
      check(["Texte ancien", "Historique conservé"].every(s => flow().textContent.includes(s)), "Anciens champs d’identité");
      const secret = '<section class="secret" id="secret-1"><p>Texte MJ</p></section>';
      const oldSecret = "<section class='secret'><p>Secret sans identifiant</p></section>";
      const pop = '<span class="msw-pop" data-pop-id="special" data-pop-gm="1" data-pop="Note MJ">Mot</span>';
      flags.book = { style: { theme: "night" }, ch: {
        b: { title: "Demain", order: 20, html: "<p>Fin du récit</p>" + secret + pop },
        a: { title: "Hier", order: 10, html: "<p>Début du récit</p>" + oldSecret }
      }};
      const frozen = JSON.stringify(actor);
      game.user.isGM = false;
      await draw();
      check(flow().textContent.startsWith("HierDébut") && flow().textContent.includes("DemainFin"), "Ordre des chapitres");
      check(!/Texte MJ|Secret sans identifiant|Note MJ/.test(flow().innerHTML), "Secrets absents du texte joueur");
      check(!logged.length, "Aucune migration à l’ouverture");
      write("<p>Partie un</p>");
      await draw();
      check(flow().textContent.includes("Partie un"), "Brouillon lors d’un nouveau rendu");

      // Le focus quitte l'éditeur, une requête reste en vol puis le joueur modifie encore le texte.
      const update = actor.update;
      let release;
      const pending = new Promise(resolve => { release = resolve; });
      actor.update = async patch => { await pending; return update(patch); };
      flow().dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
      write("<p>Partie deux</p>");
      const switching = tab("identity");
      await frame();
      check(sheet.tab === "background" && !logged.length, "Attente de l’écriture en cours");
      release();
      await switching;
      actor.update = update;
      check(sheet.tab === "identity" && logged.length === 2, "Deux versions enregistrées dans l’ordre");
      const text = flags.bg.html;
      check(["Partie un", "Partie deux", "Texte MJ", "Secret sans identifiant", "Note MJ"].every(s => text.includes(s)), "Texte, blocs et bulles du MJ");
      check(!text.includes("ms-sec-ph") && !text.includes("bgx-"), "Pas de balises de pagination enregistrées");
      check(logged.every(u => Object.keys(u).join() === "flags.manhwa-sheet.bg.html"), "Écriture ciblée exclusivement");
      const copy = JSON.parse(JSON.stringify(actor));
      delete copy.flags["manhwa-sheet"].bg;
      check(JSON.stringify(copy) === frozen, "Personnage, anciens textes et champs tiers inchangés");

      game.user.isGM = true;
      await tab("background");
      check(flow().innerHTML === text, "Relecture intégrale par le MJ");
      const notifications = [];
      ui.notifications.error = s => notifications.push(s);
      actor.update = async () => { throw new Error("Hors ligne"); };
      write("<p>Après coupure</p>");
      await tab("identity");
      await sheet.close();
      check(notifications.length && sheet.rendered && sheet.tab === "background" && flow().textContent.includes("Après coupure"), "Coupure sans perte du brouillon");
      actor.update = update;
      flags.bg.html += "<p>Ajout distant</p>";
      foundry.applications.api.DialogV2.wait = async () => "cancel";
      await tab("identity");
      check(sheet.tab === "background" && !flags.bg.html.includes("Après coupure") && flags.bg.html.includes("Ajout distant"), "Pas d’écrasement distant silencieux");
      flags.bg.html = text;
      await sheet.close();
      check(!sheet.rendered && flags.bg.html.includes("Après coupure"), "Fermeture après enregistrement réussi");
      return { pages: wide, écritures: logged.length };
    });
    assert.deepEqual(errors, []);
    console.log("Contrôles du livre et de l’enregistrement", counts);
  } finally { await browser.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
