/* Depuis la racine du dépôt, Playwright et Chromium installés. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { prepare } = require("./sheet.cjs");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 940, height: 666 } });
    const errors = [];
    page.setDefaultTimeout(4000);
    page.on("pageerror", e => errors.push(e.message));
    await prepare(page);
    await page.evaluate(async () => {
      const { actor, settings, host } = test;
      const wiki = await import("/systems/manhwa-sheet/scripts/wiki.js");
      const { WikiApp } = wiki;
      test.wiki = wiki;
      host.remove();
      const get = game.settings.get;
      game.settings.get = (s, k) => {
        if (k === "wiki") ++test.reads;
        return get(s, k);
      };
      const proto = foundry.applications.api.ApplicationV2.prototype;
      proto.close = async function(options) {
        this.rendered = false;
        this.element.remove();
        test.closeOptions = options;
      };
      proto.render = function() {
        test.renders++;
        if (!this.element.isConnected) {
          this.element = document.createElement("section");
          this.element.className = "application " + WikiApp.DEFAULT_OPTIONS.classes.join(" ");
          this.element.style.cssText = "width:100%;height:100vh;display:flex;flex-direction:column";
          this.element.innerHTML = '<header class="window-header" style="height:34px"></header><div class="window-content"></div>';
          document.body.append(this.element);
        }
        this.draw = this._renderHTML().then(html => this._replaceHTML(html, this.element.lastChild));
        return this;
      };
      test.openLevel = async (max, level, rules = {}, lock = false) => {
        await test.app?.close();
        actor.system.level = level;
        settings.config = { ...settings.config, xp:{ maxLevel:max }, locks:{ level:lock } };
        settings.wiki = rules;
        test.reads = test.renders = 0;
        test.app = wiki.openWiki(actor, "lv");
        await test.app.draw;
      };
      await test.openLevel(100, 12);
    });
    const writes = () => page.evaluate(() => test.logged);
    const card = n => page.locator('[data-lv="' + n + '"]');
    const active = () => page.locator('[data-lv][aria-pressed="true"]').getAttribute("data-lv");
    const go = async n => {
      await page.locator("[data-goto]").fill(String(n));
      await page.locator("[data-goto]").press("Enter");
    };
    assert.equal(await page.evaluate(() => test.reads), 1);
    assert.equal(await active(), "12");
    assert.equal(await page.locator("[data-lv]").count(), 10);
    await card(12).click();
    await page.locator('[data-tier="8"]').click();
    assert.equal(await card(86).locator(".lv-name").textContent(), "Grand Maître +");
    await go(73);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.lv), "73");
    await page.locator("[data-current]").click();
    assert.equal(await active(), "12");
    assert.deepEqual(await writes(), []);
    assert.equal(await page.evaluate(() => test.reads), 1);
    await card(18).click();
    assert.deepEqual(await writes(), [{ "system.level":18 }]);
    assert.equal(await active(), "18");
    assert.equal(await page.evaluate(() => test.renders), 1);

    // Les réglages du MJ peuvent définir des tailles impaires et des noms atypiques.
    await page.evaluate(() => test.openLevel(499, 497, {tierSize:7, tiers:[
      {name:"Élève <A>", note:"Privé"}, {name:"Émissaire des quatre vents", note:"Non public"}
    ]}));
    assert.equal(await page.evaluate(() => test.reads), 1);
    assert.ok(await page.locator("[data-tier]").count() <= 10);
    assert.equal(await active(), "497");
    assert.equal(await page.locator(".lv-panel").textContent().then(s => s.includes("Privé")), false);
    await page.locator('[data-step="1"]').click();
    assert.equal(await page.locator("[data-lv]").count(), 2);
    assert.equal(await card(500).count(), 0);
    await go(1);
    assert.equal(await card(4).locator(".lv-name").textContent(), "Élève <A>");
    assert.equal(await card(5).locator(".lv-name").textContent(), "Élève <A> +");
    assert.equal(await page.locator(".lv-panel a").count(), 0);
    await page.locator(".lv-group").last().click();
    assert.equal(await card(71).count(), 1);
    await page.locator(".lv-group").first().click();
    assert.equal(await card(64).count(), 1);
    await go(498);
    assert.equal(await card(498).locator(".lv-name").textContent(), await page.evaluate(() => test.wiki.levelName(498)));
    await page.setViewportSize({ width: 340, height: 560 });
    assert.equal(await page.locator(".cx-banner").isVisible(), false);
    for (const width of [340, 430, 600, 776, 940]) {
      await page.setViewportSize({ width, height: 665 });
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(await page.evaluate(() => {
        test.checkBanner();
        const nodes = document.querySelectorAll(".lv-panel,.lv-main,.lv-rail,.lv-tools,.lv-grid,[data-lv]");
        return [...nodes].filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.className);
      }), [], "Largeur " + width);
    }
    await page.evaluate(() => test.openLevel(500, 300, {tierSize:300}));
    assert.equal(await page.locator("[data-lv]").count(), 20);
    assert.equal(await active(), "300");
    await page.locator('[data-step="1"]').click();
    assert.equal(await card(301).count(), 1);
    await page.locator('[data-step="-1"]').click();
    assert.equal(await active(), "300");

    // Consultation, changement de permission et échec réseau.
    await page.evaluate(() => { game.user.isGM = false; return test.openLevel(50, 23, {}, true); });
    assert.equal(await card(24).getAttribute("aria-disabled"), "true");
    await card(24).dispatchEvent("click");
    await page.evaluate(() => test.openLevel(50, 23));
    await page.evaluate(() => { test.actor.isOwner = false; });
    await card(24).click();
    assert.equal((await writes()).length, 1);
    await page.evaluate(() => {
      test.actor.isOwner = true;
      test.update = test.actor.update;
      test.actor.update = async () => { throw Error("Échec simulé"); };
      ui.notifications.error = () => { test.errorShown = true; };
    });
    await card(25).click();
    assert.equal(await page.evaluate(() => test.errorShown), true);
    assert.equal(await active(), "23");
    // Pas de seconde écriture quand on clique à nouveau pendant une demande.
    await page.evaluate(() => {
      test.requests = 0;
      test.actor.update = patch => new Promise(resolve => {
        test.requests++;
        test.finish = async () => resolve(await test.update(patch));
      });
    });
    await card(26).click();
    await card(27).click();
    assert.equal(await page.evaluate(() => test.requests), 1);
    await page.evaluate(async () => {
      await test.app.close({ closeKey:true });
      await test.finish();
    });
    assert.deepEqual(await page.evaluate(() => test.closeOptions), { closeKey:true, animate:false });
    assert.equal(await page.locator(".lv-panel").count(), 0);
    assert.equal(await page.evaluate(() => test.renders), 1);
    assert.deepEqual(await writes(), [{ "system.level":18 }, { "system.level":26 }]);
    assert.equal(await page.evaluate(() => test.actor.system.xp), 4);
    assert.deepEqual(errors, []);
    console.log("Niveaux OK · lecture unique, paliers personnalisés, accès, fermeture et sauvegarde.");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
