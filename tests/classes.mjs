/* Depuis la racine du dépôt avec Playwright, node tests/classes.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { searchKey, withNewWorlds, worldOf } from "../scripts/class-worlds.js";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { prepare } = require("./sheet.cjs");
const classes = JSON.parse(readFileSync("data/classes.json"));
const subs = JSON.parse(readFileSync("data/subclasses.json"));
for (const d of [classes, subs]) {
  assert.equal(new Set(d.list.map(c => c.id)).size, d.list.length);
  for (const c of d.list) {
    assert.ok((d.cats || d.roles)[c.cat || c.role]);
    assert.ok(["medieval", "modern", "future"].includes(c.world));
    if (c.parent || c.affinity) {
      const parent = classes.list.find(x => x.id === (c.parent || c.affinity));
      assert.equal(parent.world, c.world);
      if (c.parent) assert.equal(parent.tier + 1, c.tier);
    }
  }
}
assert.equal(classes.list.filter(c => c.tier === 1).length, 36);
assert.equal(searchKey("MÉDIÉVAL"), "medieval");
const old = { roles: { healer: { name: "Praticien" } }, list: [
  { id: "clerc", name: "Aumônier", role: "healer", tier: 1 },
  { id: "custom", name: "Solo", role: "healer", tier: 1 }
]};
const snapshot = structuredClone(old);
const merged = withNewWorlds(old, classes, false);
assert.deepEqual(old, snapshot);
assert.equal(worldOf(old.list[0], old, classes), "medieval");
assert.equal(worldOf(old.list[1], old, classes), "custom");
assert.equal(merged.roles.healer.name, "Praticien");
assert.ok(merged.list.some(c => c.name === "Infirmier"));
assert.ok(!merged.list.some(c => c.id === "barde" || c.id === "fut-solo" || c.parent === "fut-solo"));
assert.deepEqual(withNewWorlds(merged, classes, false), merged);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await prepare(page);
  await page.evaluate(async () => {
    const { actor, host, flags, settings } = test;
    const mod = await import("/systems/manhwa-sheet/scripts/classes.js");
    const ready = new Promise(resolve => Hooks.once("manhwaClasses", resolve));
    Hooks.callAll("setup"); await ready;
    host.remove();
    foundry.applications.api.DialogV2.wait = async opts => {
      const el = document.createElement("section");
      el.className = "application " + opts.classes.join(" ");
      el.style.cssText = "width:100%;height:740px;display:flex;flex-direction:column";
      el.innerHTML = '<div class="window-content"><form class="dialog-form"><div class="dialog-content">' + opts.content +
        '</div><footer class="form-footer"><button type="button">Enregistrer</button></footer></form></div>';
      document.body.append(el);
      opts.render(null, { element: el });
      return new Promise(resolve => { test.close = value => { el.remove(); resolve(value); }; });
    };
    test.pick = kind => { test.waiting = (kind === "sub" ? mod.pickSub : mod.pickClass)(actor); };
    test.save = async (value = "ok") => { test.close(value); await test.waiting; };
    test.mod = mod;
    settings.classDefs = { perm: "all" };
    game.settings.set = async (_, key, value) => { settings[key] = value; };
    flags.clsAll.push("clerc");
    test.pick("cls");
  });
  const select = world => page.locator('.mc-worlds button[data-world="' + world + '"]').click();
  const card = id => page.locator('.mc-card[data-id="' + id + '"]');
  const checkResponsive = async () => {
    for (const width of [400, 768, 970, 1100]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => {
        const nodes = document.querySelectorAll(".cx-body,.cx-layout,.cx-tools,.mc-card,.cx-identity,.ce-wrap,.ce-body,.ce-row");
        return [...nodes].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className);
      });
      assert.deepEqual(overflow, [], "Débordement à " + width + " px");
    }
  };
  assert.equal(await page.locator(".mc-card").count(), 60);
  await checkResponsive();
  await page.locator('[data-group="warrior"]').click();
  assert.equal(await page.locator(".cx-trees > .cx-node").count(), 3);
  assert.equal(await card("barde").count(), 0);
  await card("gardien").locator("[data-more]").press("Space");
  assert.equal(await card("gardien").locator(".cx-text").isVisible(), true);
  assert.equal(await card("gardien").locator(".cx-pick").getAttribute("aria-pressed"), "false");
  await card("gardien").locator(".cx-reveal").click();
  await page.locator('.rv-pop [data-rev="all"]').click();
  assert.equal(await card("gardien").locator(".rv-btn.s-all").count(), 1);
  await page.locator("[data-q]").fill("Bastion éternel");
  assert.equal(await page.locator(".mc-card").count(), 5);
  assert.equal(await page.locator(".rv-pop").count(), 0);
  await page.locator("[data-q]").fill("");
  assert.equal(await page.evaluate(() => test.logged.length), 0);
  await select("modern");
  assert.equal(await card("mod-agent").count(), 1);
  await card("mod-infirmier").click();
  await select("future");
  await card("fut-rocker").locator("[data-fav]").evaluate(el => el.click());
  assert.equal(await card("fut-rocker").evaluate(el => el.classList.contains("isfav")), true);
  await select("medieval");
  assert.equal(await card("barde").evaluate(el => el.classList.contains("own")), true);
  await page.evaluate(() => test.save());
  const { cls, clsAll } = await page.evaluate(() => test.flags);
  assert.equal(cls, "fut-rocker");
  assert.deepEqual(new Set(clsAll), new Set(["barde", "maison", "clerc", "mod-infirmier", "fut-rocker"]));
  await page.evaluate(() => { game.user.isGM = false; test.settings.classDefs.perm = "gm"; test.pick("cls"); });
  assert.equal(await page.locator("[data-revbtn]").count(), 0);
  assert.equal(await card("fut-solo").locator("[data-fav]").isDisabled(), true);
  assert.match(await card("fut-solo").locator(".cx-text").textContent(), /Pas encore débloquée/);
  await card("fut-solo").click();
  await page.locator('[data-mfav="clerc"]').click();
  await page.evaluate(() => test.save());
  assert.equal(await page.evaluate(() => test.flags.cls), "clerc");
  assert.deepEqual(new Set(await page.evaluate(() => test.flags.clsAll)), new Set(clsAll));
  await page.evaluate(() => { game.user.isGM = true; test.pick("sub"); });
  await checkResponsive();
  await page.locator('[data-group="production"]').click();
  assert.equal(await card("alchimiste").locator(".cx-affinity").textContent().then(s => s.trim()), "Sorcier");
  assert.equal(await page.locator(".cx-group").count(), 1);
  await select("future");
  await page.locator("[data-q]").fill("rocker");
  assert.equal(await page.locator(".mc-card").count(), 3);
  await page.locator(".mc-card").first().click();
  await page.evaluate(() => test.save("cancel"));
  assert.equal(await page.evaluate(() => test.flags.sub), "herboriste");
  await page.evaluate(() => { test.pick("cls"); });
  await page.evaluate(() => test.save());
  assert.equal(await page.evaluate(() => test.logged.length), 2);
  // Les droits et les prérequis sont réévalués après chaque sélection.
  await page.evaluate(() => {
    game.user.isGM = false;
    test.settings.classDefs.perm = "all";
    test.settings.reveals.cls.rempart = { all: true };
    test.pick("cls");
  });
  assert.equal(await card("rempart").locator("[data-fav]").isDisabled(), true);
  await card("gardien").locator(".cx-pick").click();
  assert.equal(await card("rempart").locator("[data-fav]").isDisabled(), false);
  await card("rempart").locator("[data-fav]").click();
  await card("gardien").locator(".cx-pick").click();
  assert.equal(await card("rempart").locator(".cx-pick").getAttribute("aria-pressed"), "false");
  await page.evaluate(() => test.save("cancel"));
  // Activation manuelle sur un catalogue MJ antérieur sans écriture sur les acteurs.
  await page.evaluate(async custom => {
    const { settings, mod } = test;
    game.user.isGM = true;
    settings.classDefs = { perm: "base", classes: custom, untouched: 42 };
    foundry.applications.api.DialogV2.confirm = async () => true;
    const editor = new mod.ClassesEditor();
    const target = document.createElement("section");
    target.className = "application ms-sheet ms-classes-app";
    target.style.height = "740px";
    document.body.append(target);
    editor.render = async () => editor._replaceHTML(await editor._renderHTML(), target);
    await editor.render();
  }, old);
  await page.locator('[data-a="addWorlds"]').click();
  await select("modern");
  assert.equal(await page.locator('.ce-row[data-id="mod-infirmier"]').count(), 1);
  assert.equal(await page.locator('.ce-row[data-id="clerc"]').count(), 0);
  await page.locator('.ce-row[data-id="mod-agent"] [data-f="world"]').selectOption("future");
  await select("future");
  assert.equal(await page.locator('.ce-row[data-id="mod-agent"]').count(), 1);
  const defs = await page.evaluate(() => test.settings.classDefs);
  assert.equal(defs.perm, "base");
  assert.equal(defs.untouched, 42);
  assert.deepEqual(defs.classes.list.slice(0, 2), old.list);
  assert.equal(defs.classes.list.find(c => c.id === "mod-agent-clandestin").world, "future");
  await checkResponsive();
  await page.locator('[data-k="sub"]').click();
  await checkResponsive();
  assert.equal(await page.evaluate(() => test.logged.length), 2);
  assert.deepEqual(errors, []);
  console.log("Classes, lignées, affinités, conservation du catalogue et favoris vérifiés.");
} finally {
  await browser.close();
}
