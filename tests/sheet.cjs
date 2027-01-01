/* Depuis la racine du dépôt, avec Playwright installé, node tests/sheet.cjs
 * CHROMIUM_PATH facultatif. Aucun serveur Foundry ni monde de jeu contacté. */
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const manifest = JSON.parse(fs.readFileSync("system.json"));
const base = "http://localhost/";
async function prepare(page) {
  const links = manifest.styles.map(file => '<link rel="stylesheet" href="/systems/manhwa-sheet/'+file+'">').join("");
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) return route.abort();
    if (url.pathname === "/") return route.fulfill({ contentType:"text/html", body:'<!doctype html><html lang="fr" class="ms-anim-off"><meta charset="utf-8">'+links+
      '<style>*{box-sizing:border-box}body{margin:0;font:14px sans-serif;background:#142133}.window-content{height:100%}.fa-solid{display:inline-block;width:1em}</style><body><form class="application ms-sheet ms-character"><section class="window-content"></section></form></body></html>' });
    const file = path.resolve(url.pathname.replace(/^\/systems\/manhwa-sheet\//,""));
    if (!file.startsWith(process.cwd()+path.sep) || !fs.existsSync(file)) return route.fulfill({ status:404 });
    return route.fulfill({ path:file });
  });
  await page.goto(base);
  await page.evaluate(async () => {
    const hooks = {}, host = document.querySelector("form"), content = host.firstElementChild;
    const clone = v => structuredClone(v);
    function mergeObject(a,b) {
      for (const [k,v] of Object.entries(b)) {
        if (v && typeof v === "object" && !Array.isArray(v)) a[k]=mergeObject(a[k] || {},v);
        else a[k]=clone(v);
      }
      return a;
    }
    function setProperty(doc,key,v) {
      const keys=key.split("."), last=keys.pop();
      keys.reduce((a,k)=>a[k]??={},doc)[last]=v;
    }
    const settings = { firstTabDefault:"stats", config:{showEmptyTabs:true,origins:[{key:"eos",name:"Éos",color:"#ababef"}],carnet:{enabled:false}} };
    window.Hooks = { on:(k,f)=>(hooks[k]??=[]).push(f), once:(k,f)=>(hooks[k]??=[]).push(f), callAll:(k,...args)=>hooks[k]?.forEach(f=>f(...args)) };
    window.game = { settings:{get:(_s,k)=>settings[k]}, users:[], actors:[], modules:new Map(), user:{id:"mj", isGM:true, getFlag:()=>null}, messages:[], i18n:{localize:k=>k} };
    window.ui = { notifications:{warn:console.warn, error:console.error, info:console.info} };
    class App {
      constructor() { Object.assign(this,{element:host,actor,document:actor,isEditable:true,rendered:true}); }
      render() {
        this.draw = this._renderHTML().then(html=>{this._replaceHTML(html,content); this._onRender({},{});});
        return this;
      }
      async close() {this.rendered=false;}
    }
    window.foundry = { applications:{sheets:{ActorSheetV2:App,ItemSheetV2:App},api:{ApplicationV2:App,DialogV2:class {}},instances:new Map()},
      utils:{mergeObject,deepClone:clone,randomID:()=>crypto.randomUUID().slice(0,8),setProperty,
        escapeHTML:v=>v.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"),
        getProperty:(a,k)=>k.split(".").reduce((o,i)=>o?.[i],a)} };
    const {CharacterSheet} = await import("/systems/manhwa-sheet/scripts/sheet-character.js");
    const {getConfig,MULTIVERS} = await import("/systems/manhwa-sheet/scripts/config.js");
    const cfg=getConfig(), logged=[], opened=[];
    const img="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 42 42'%3E%3Cpath fill='%235777aa' d='M21 0 35 21 21 42 7 21Z'/%3E%3C/svg%3E";
    const items = Array.from({length:18},(_,i)=>({id:"item"+i,name:"Relique "+i,img,
      system:{rank:i===0 ? "" : cfg.ranks[0].key, rarity:cfg.rarities[0].key, category:cfg.items[i%cfg.items.length].id, quantity:i+1, equipped:i===0},
      sheet:{render:()=>opened.push(i)}}));
    items.get=id=>items.find(it=>it.id===id);
    const flags={display:{stats:false},look:{},sheetTheme:"mv-w-eos",cls:"barde",clsAll:["barde","maison"],sub:"herboriste",
      bg:{html:"<h2>Les lumières du port</h2><p>"+("La nuit tombait sur la cité. ".repeat(600))+"</p>"},unknown:{custom:7}};
    const actor={id:"test",uuid:"Actor.test",name:"Léandre",type:"character",isOwner:true,img,items,flags:{"manhwa-sheet":flags},
      system:{stats:{force:55},level:12,rank:cfg.ranks[0].key,xp:4,resources:{coins:807},gauges:{},carnet:{},identity:{personal:{personal:"Texte ancien"}},sponsor:"Astre ancien",origin:"eos",favorites:["absent",...items.map(i=>i.id)]},
      getFlag:(scope,id)=>actor.flags[scope]?.[id],
      update:async changes=>{logged.push(changes); for(const [k,v] of Object.entries(changes)) setProperty(actor,k,v);return actor;}};
    const sheet = new CharacterSheet();
    const draw = async (w=980,h=716) => {
      Object.assign(host.style,{width:w+"px",height:h+"px"});
      await sheet.render().draw;
      await new Promise(requestAnimationFrame);
    };
    const action = async (name,t,e={})=>CharacterSheet.DEFAULT_OPTIONS.actions[name].call(sheet,e,t);
    function checkBanner() {
      const banner = document.querySelector(".cx-banner"), title = banner.querySelector("strong");
      const box = banner.getBoundingClientRect(), text = title.getBoundingClientRect();
      if (!title.textContent.trim() || !title.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
          text.left < box.left - 1 || text.right > box.right + 1 ||
          text.top < box.top - 1 || text.bottom > box.bottom + 1) throw Error("Titre du bandeau masqué ou tronqué");
      if (banner.querySelector("img, picture, image") || [banner, ...banner.querySelectorAll("*")].some(el =>
        [null, "::before", "::after"].some(part => getComputedStyle(el, part).backgroundImage.includes("url("))
      )) throw Error("Illustration dans le bandeau");
    }
    window.test={checkBanner,sheet,actor,flags,settings,host,content,cfg,getConfig,draw,action,logged,opened,worlds:Object.keys(MULTIVERS)};
  });
}
async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:1000}});
    const errors=[];
    page.on("pageerror", e=>{errors.push(e.message); console.error(e);});
    await prepare(page);
    const result = await page.evaluate(async()=>{
      const {sheet,flags,settings,host,draw,action,actor,logged,opened,worlds}=test;
      const check=(v,m)=>{if(!v)throw Error(m);};
      const snapshot=JSON.stringify(actor);
      const q=sel=>host.querySelector(sel);
      let views=0;
      const navOK = () => {
        const nav=q(".ms-tabs"), wrap=q(".ms-wrap"), first=nav.querySelector("a");
        check(nav.clientWidth>=wrap.clientWidth-4,"Largeur de la barre "+[nav.clientWidth,wrap.clientWidth]);
        check(first.getBoundingClientRect().left-nav.getBoundingClientRect().left<30,"Onglets tassés à droite");
        check(nav.querySelectorAll(".on").length===1 && nav.querySelector(".on").dataset.tab===sheet.tab,"Onglet actif");
        check(!q('[data-tab="stats"]'),"Statistiques masquées");
        views++;
      };
      await draw();
      check(sheet.tab==="background","Repli sur le livre");
      for(const theme of ["neon","w-eos",...worlds.map(k=>"mv-"+k)]) {
        flags.sheetTheme=theme;
        for(const [w,h] of [[980,716],[615,500],[1200,860]]) {
          for(const tab of ["background","identity"]) {
            sheet.tab=tab;
            await draw(w,h);
            navOK();
            if(tab==="background") {
              const page=q("[data-bgpage]"), nav=q(".ms-tabs");
              check(page.clientHeight>h*.34,"Hauteur du livre "+[theme,w,page.clientHeight]);
              check(nav.getBoundingClientRect().bottom<=page.getBoundingClientRect().top,"Superposition");
            }
          }
        }
      }
      flags.sheetTheme="mv-w-eos";
      flags.display={};
      settings.sheetLook={display:{stats:false}};
      flags.look={tabs:["stats","equipped","identity","background"]};
      sheet.tab="stats";
      await draw();
      check(sheet.tab==="equipped","Ordre MJ");
      const worn=q('.ms-eq[data-item="item0"]');
      check(worn && !worn.querySelector(".ms-rank"),"Équipement sans blason vide");
      const pin=q('.qa-i[data-item="item0"]');
      check(pin && !pin.querySelector(".qa-rb") && !pin.dataset.tooltipHtml.includes("Rang ") && !pin.dataset.tooltipHtml.includes("<span> · "),"Objet sans rang dans les favoris");
      check(q('.qa-i[data-item="item1"] .qa-rb'),"Blason conservé sur le favori classé");
      navOK();
      flags.display.equipped=false;
      await draw();
      check(sheet.tab==="identity","Onglet masqué en cours de jeu");
      for(const old of ["pills","side","smart","bar"]) {
        localStorage.setItem("ms-qa-mode",old);
        await draw(630,550);
        check(host.querySelectorAll(".ms-qa").length===1 && !q(".qa-modes,.qa-side,.qa-pill,.qa-smart"),"Une barre");
        check(q(".qa-row").clientWidth<q(".qa-row").scrollWidth && host.querySelectorAll(".qa-i").length===18,"Favoris accessibles");
        check(q(".qa-i").dataset.item==="item0","Ordre des favoris");
      }
      await action("qaUse",q(".qa-i"));
      check(opened[0]===0,"Ouverture d’objet");
      await action("qaFold"); await sheet.draw;
      check(q(".qa-folded")&&!q(".qa-row"),"Repli");
      await action("qaFold"); await sheet.draw;
      flags.display={qa:false};
      await draw(); check(!q(".ms-qa"),"Réglage MJ de l’accès rapide");
      settings.sheetLook={};flags.display={stats:false};flags.look={};
      sheet.tab=actor.items[0].system.category;
      await draw();
      const row=q('tr[data-item="item0"]');
      check(row?.querySelector(".c-rank")?.textContent==="—" && !row.querySelector(".ms-rank"),"Rang absent dans l’inventaire");
      check(row.querySelector(".c-rarity .ms-rar"),"Rareté conservée dans l’inventaire");
      check(logged.length===0 && JSON.stringify(actor)===snapshot,"Aucune écriture de données");
      flags.display={stats:false,identity:false,background:false,items:false,equipped:false};
      await draw(); check(!q(".ms-tabs,.ms-stats"),"Tous les onglets masqués");
      flags.display={}; sheet.tab="stats"; await draw(); check(q(".ms-stats"),"Rétablissement des statistiques");
      // Simuler le remplacement du réglage par Foundry. La copie de configuration
      // du début du test peut avoir expiré après les 97 rendus précédents.
      const originalConfig = settings.config;
      settings.config = {...originalConfig, stats:[]};
      await draw();
      check(!q('[data-tab="stats"]') && sheet.tab==="background","Liste de statistiques vide");
      settings.config = originalConfig;
      flags.display={stats:false};
      flags.sheetTheme="neon";
      for(const zoom of [60,100,125,160]) {
        settings.config = {...originalConfig, window:{...originalConfig.window,zoom}};
        sheet.tab="background";
        await draw(980,716);
        await action("msTab",q('[data-tab="identity"]'));
        await sheet.draw;
        const wrap=q(".ms-wrap").getBoundingClientRect(),nav=q(".ms-tabs").getBoundingClientRect();
        check(test.getConfig().window.zoom===zoom,"Zoom appliqué "+zoom);
        check(Math.abs(wrap.height-716)<2,"Hauteur au zoom "+zoom);
        check(nav.bottom<=wrap.bottom && nav.top>=wrap.top-1,"Navigation accessible au zoom "+zoom);
      }
      check(!logged.length && actor.system.stats.force===55, "Statistiques et données conservées");
      return {views,worlds:worlds.length};
    });
    console.log("Contrôles de navigation, thèmes et favoris",result);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
if (require.main===module) run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports = {prepare};
