/* Depuis la racine du dépôt, avec Playwright installé, node tests/slots.cjs */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { prepare } = require("./sheet.cjs");

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:1250,height:1000}});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await prepare(page);
    const count = await page.evaluate(async () => {
      const {sheet,flags,host,settings,draw,actor,worlds,logged} = test;
      const check = (v,m) => { if (!v) throw Error(flags.sheetTheme + " · " + m); };
      const header = ".ms-head .ms-chip.slots b";
      const equipped = ".ms-eqbar .slots";
      const themes = ["neon", "w-eos", "w-inertia", ...worlds.map(w => "mv-" + w)];
      const compare = (selector, expected) => {
        const node = host.querySelector(selector);
        check(node?.textContent.startsWith(expected), selector + " · " + node?.textContent);
        const total = getComputedStyle(node), used = getComputedStyle(node.firstElementChild);
        for (const prop of ["fontFamily","fontSize","fontWeight","fontVariantNumeric","letterSpacing","lineHeight","color","textShadow"]) {
          check(used[prop] === total[prop], selector + " · " + prop + " · " + used[prop] + " ≠ " + total[prop]);
        }
        check(used.textDecorationLine === "none", "Soulignement du nombre de places");
        return total.fontFamily;
      };
      sheet.tab = "equipped";
      const item = actor.items[0].system;
      item.equipped = false;
      for (const theme of themes) {
        flags.sheetTheme = theme;
        await draw();
        compare(header, "0 / 6");
        compare(equipped, "0 / 6 places");
      }
      settings.sheetLook = {fonts:{slots:"inter"}};
      await draw(630,550);
      check(compare(header,"0 / 6").includes("Inter"), "Police des places définie par le MJ");
      flags.look.fonts = {slots:"rajdhani"};
      item.equipped = true;
      item.slotCost = 7.5;
      await draw(630,550);
      check(compare(header,"7,5 / 6").includes("Rajdhani"), "Police des places définie sur le personnage");
      compare(equipped,"7,5 / 6 places");
      check(host.querySelector(".ms-chip.slots.over"), "Dépassement de la capacité");
      settings.config = {...settings.config, equipment:{slots:0}};
      await draw();
      compare(header,"7,5 / ∞");
      compare(equipped,"7,5 / ∞ places");
      check(!host.querySelector(".ms-chip.slots.over"), "Alerte avec capacité illimitée");
      check(!logged.length, "Écriture au rendu de la fiche");
      return themes.length;
    });
    assert.deepEqual(errors,[]);
    console.log("Places OK · " + count + " thèmes, polices MJ et personnage, surcharge et capacité illimitée");
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
