/* Depuis la racine, avec Playwright installé, node tests/items.cjs
 * Réutilise la simulation locale de tests/sheet.cjs, sans ouvrir de monde. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { prepare } = require("./sheet.cjs");

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:1200,height:940}});
    const errors = [];
    page.on("pageerror", e=>errors.push(e.message));
    await prepare(page);
    const result = await page.evaluate(async () => {
      const {ManhwaItemSheet} = await import("/systems/manhwa-sheet/scripts/sheet-item.js");
      const {ITEM_FIELDS,flattenTree,fieldsOf,ammoOn} = await import("/systems/manhwa-sheet/scripts/config.js");
      const {actor,host,settings,getConfig,logged} = test;
      const config = settings.config = {...settings.config,features:{dice:true,itemStats:true},equipment:{enabled:true}};
      const cfg = getConfig(), writes = [];
      const rich = '<p><b>Éclat &amp; "givre"</b> de la tour.</p>';
      const s = {
        category:"weapon_blunt_staff", rank:cfg.ranks.at(-1).key, rarity:cfg.rarities.at(-1).key,
        quantity:3, value:12000, level:25, slots:6, slotCost:0.5, equipped:true, manufacturer:"Forge & Fils",
        origin:"Éos", description:"'"+rich, lore:"<h2>Manuscrit ancien</h2>", condition:"<p>Fin du chapitre IV</p>",
        stats:{str:4,agi:0}, formula:"2d6 + @str - 1", ammo:{value:3,max:9}, fx:"frost", imgSize:0, imgPos:"c:33,66,120",
        custom:{edition:7,private:true}
      };
      const item = {id:"VITM25",uuid:actor.uuid+".Item.VITM25",name:"Bâton de mage",img:actor.img,
        parent:actor,actor,isOwner:true,system:s, getFlag:()=>null,
        async update(patch) {
          writes.push(structuredClone(patch));
          for (const [k,v] of Object.entries(patch)) foundry.utils.setProperty(this,k,v);
          return this;
        }};
      const sheet = new ManhwaItemSheet();
      Object.assign(sheet,{item,document:item});
      sheet._onRender ??= ()=>{};
      host.className = "application "+ManhwaItemSheet.DEFAULT_OPTIONS.classes.join(" ");
      const q = sel=>host.querySelector(sel);
      const field = name=>q('[name="system.'+name+'"]');
      const check = (ok,msg)=>{ if (!ok) throw Error(s.category+" — "+msg); };
      const draw = async (w=640,h=640)=>{
        Object.assign(host.style,{width:w+"px",height:h+"px"});
        const before = JSON.stringify(s), count = writes.length;
        await sheet.render().draw;
        await document.fonts.ready;
        check(count===writes.length && JSON.stringify(s)===before,"écriture au rendu");
      };
      const action = async (key,selector="")=>{
        const target = q('[data-action="'+key+'"]'+selector);
        check(target,"action absente "+key+selector);
        await ManhwaItemSheet.DEFAULT_OPTIONS.actions[key].call(sheet,{stopPropagation(){},preventDefault(){}},target);
        await sheet.draw;
      };
      const change = (sel,value,key)=>{
        const el = q(sel), count = writes.length;
        let submitted = false;
        const submit = ()=>{ submitted = true; };
        host.addEventListener("change",submit);
        el.value = value;
        el.dispatchEvent(new Event("change",{bubbles:true}));
        host.removeEventListener("change",submit);
        check(!submitted,"soumission de tout le formulaire depuis "+sel);
        check(writes.length===count+1 && Object.keys(writes.at(-1)).join()===key,"écriture isolée de "+key);
      };
      let layouts = 0;
      function layout() {
        const rect = host.getBoundingClientRect();
        for (const el of host.querySelectorAll(".window-content,.ms-itemwrap,.ms-ihead,.ms-body,.ms-isettings,.mi-grid,.mi-notes,.ms-iroll,.mi-ammo,.ms-ibonus-on")) {
          if (el.clientWidth) check(el.scrollWidth<=el.clientWidth+1,
            el.className+" déborde à "+rect.width+" px ("+el.scrollWidth+" > "+el.clientWidth+")");
        }
        // Une image recadrée peut dépasser sa fenêtre de découpe.
        for (const el of host.querySelectorAll("input,select,a[data-action],button,prose-mirror")) {
          const box = el.getBoundingClientRect();
          if (box.width) check(box.left>=rect.left-1 && box.right<=rect.right+1,
            (el.name || el.dataset.action || el.outerHTML.slice(0,60))+" hors cadre à "+rect.width+" px");
        }
        check(q(".ms-body").clientHeight>80,"contenu inaccessible à "+rect.width+" px");
        if (field("rank")) {
          const rank = field("rank"), box = rank.getBoundingClientRect();
          check(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===rank,"rang inaccessible au clic à "+rect.width+" px");
        }
        layouts++;
      }

      // Tout le catalogue en HTML. Une vraie mise en page par racine et par combinaison de champs.
      const nodes = flattenTree(cfg.items), sets = new Map(), before = JSON.stringify(s);
      for (const node of nodes) {
        s.category = node.id;
        const fields = fieldsOf(cfg,node.id), ammo = ammoOn(cfg,item);
        const expected = ["name","system.description","system.imgSize","system.ammoMode","system.slotCost","system.fx"];
        for (const f of fields) {
          if (ITEM_FIELDS[f] && !ITEM_FIELDS[f].hidden && !["stats","slotCost","origin","description"].includes(f)) expected.push("system."+f);
        }
        if (ammo) expected.push("system.ammo.value","system.ammo.max");
        const html = await sheet._renderHTML();
        const actual = [...html.matchAll(/\sname="([^"]+)"/g)].map(m=>m[1]);
        check(actual.sort().join()===expected.sort().join(),"champs reçus "+actual+" / attendus "+expected);
        check(html.includes('data-path="system.origin"')===fields.includes("origin"),"sélecteur d'origine");
        sets.set(fields.join(",")+":"+ammo,node.id);
      }
      s.category = "weapon_blunt_staff";
      check(!writes.length && before===JSON.stringify(s),"données du catalogue altérées");
      const samples = new Set([...cfg.items.map(n=>n.id),...sets.values(),s.category,"ancien_objet"]);
      for (const id of samples) {
        s.category = id;
        for (const [w,h] of [[340,380],[380,500],[590,380],[640,640],[886,655]]) {
          host.dataset.msTheme = w===380 ? "w-eos" : w===640 ? "neon" : "w-cordelia";
          await draw(w,h);
          layout();
          check(q('[name="name"]').value===item.name,"nom");
          check(field("description").getAttribute("value")===rich,"valeur HTML importée");
          for (const f of ["condition","lore"]) if (field(f)) check(field(f).getAttribute("value")===s[f],f);
          for (const f of ["rank","rarity","level","quantity","value","slots","manufacturer","formula"]) {
            if (field(f)) check(field(f).value===String(s[f]),"valeur de "+f);
          }
        }
      }

      s.category = "weapon_blunt_staff";
      s.ammoMode = "on";
      await draw();
      check(q(".ms-ipic img").style.objectPosition==="33% 66%" && q(".ms-ipic img").style.transform==="scale(1.2)","cadrage");
      check(q(".irs-header.irs-badge.irs-frame.irs-fields.irs-name") && q(".fx-frost"),"thème de rang et effet du nom");
      check(field("ammo.value").value==="3" && field("ammo.max").value==="9" && sheet.title.includes("3/9"),"munitions");
      const description = field("description");
      check(!field("slotCost").checkVisibility(),"réglages initialement fermés");
      await action("iSettings");
      check(field("slotCost").checkVisibility() && field("description")===description,"ouverture sans recréer l'éditeur");
      check(field("slotCost").value==="0.5" && field("ammoMode").value==="on" && field("fx").value==="frost","réglages MJ");
      await draw(380,500);
      layout();
      game.user.isGM = false;
      await draw();
      check(field("imgSize") && !field("ammoMode") && !field("slotCost") && !field("fx"),"réglages du propriétaire");
      sheet.isEditable = item.isOwner = false;
      s.category = "vehicle";
      await draw();
      check(q("[data-ms-origin]").disabled && !q("prose-mirror") && host.textContent.includes("Manuscrit ancien"),"lecture seule");
      q('[data-note="lore"]').click();
      check(q('[data-page="lore"]').checkVisibility(), "lore accessible en lecture seule");
      check(!q("input:enabled, select:enabled"),"champs modifiables en lecture seule");
      for (const key of ["iSettings","editImage","cropPic","pickCat","bonusMode","bonusAdd","bonusDel","ammo"]) {
        check(!q('[data-action="'+key+'"]:not([disabled])'),"action en lecture seule "+key);
      }
      game.user.isGM = item.isOwner = sheet.isEditable = true;
      sheet.settingsOpen = false;
      settings.config = {...config,features:{dice:false,itemStats:false}};
      s.category = "weapon_firearms";
      s.ammoMode = "off";
      await draw();
      check(!field("formula") && !q("[data-bonus]") && !field("ammo.value"),"options désactivées");
      check(!writes.length && !logged.length,"écritures au changement de réglages");
      const saved = {...s};
      // Cas usuel de la fiche du bâton, à la taille d'ouverture hors barre de titre.
      settings.config = {...config,features:{dice:false,itemStats:true}};
      Object.assign(s,{category:"weapon_blunt_staff",rank:"E",rarity:"ordinaire",quantity:1,value:20,
        stats:{},equipped:false,description:"",lore:"",imgPos:"",fx:""});
      const {width,height} = ManhwaItemSheet.DEFAULT_OPTIONS.position;
      await draw(width,height-30);
      layout();
      const wrap = q(".ms-itemwrap");
      check(wrap.scrollHeight<=wrap.clientHeight+1 && q('[data-action="bonusMode"]'),"fiche simple trop haute ou incomplète");
      Object.assign(s,{rank:"SSS++",imgSize:260,description:"<p>https://exemple.fr/"+"a".repeat(120)+"</p>"});
      await draw(340,380);
      check(field("rank").value===s.rank,"ancien rang sur le badge");
      layout();
      Object.assign(s,saved);

      // Catégorie et thème du monde, y compris les anciens champs masqués.
      settings.config = {...config,items:[{id:"relique",name:"Reliques de l’ancienne cité",fields:Object.keys(ITEM_FIELDS),
        imgSize:200,imgPos:"c:50,25,100",children:[{id:"sceau",name:"Sceau de l’archimage"}]}],
        itemRankStyle:{frame:false,fields:false,badge:false,header:false,name:false,bg:"hatch",strength:0.7}};
      Object.assign(s,{category:"sceau",imgPos:"",ammoMode:"on",rank:"ancien_rang",rarity:"rarete_retiree",element:"Glace & feu"});
      await draw(380,500);
      layout();
      check(q(".irs-bg-hatch") && !q(".irs-frame,.irs-fields,.irs-badge,.irs-header,.irs-name"),"thème personnalisé");
      check(q(".ms-ipic img").style.objectPosition==="50% 25%" && !field("capacity"),"héritage de la catégorie");
      check(q("[data-ms-origin]").dataset.value===s.origin && field("condition") && field("lore"),"champs personnalisés");
      for (const f of ["rank","rarity","element"]) check(field(f).value===s[f] && field(f).checkVisibility(),"ancienne clé de "+f+" absente du nouveau catalogue");
      const editor = field("description");
      for (const note of ["condition","lore","description"]) {
        const button = q('[data-note="'+note+'"]');
        check(button,"accès à "+note);
        button.click();
        check(field(note).checkVisibility() && field("description")===editor && !writes.length,"changement de page vers "+note);
        layout();
      }
      check(q('[data-bonus="value"]').value==="4" && !s.bonuses,"ancien bonus de stat");
      s.bonuses = [{stat:"agi",value:1.5,pct:true,passive:true,source:"import"}];
      await draw(380,500);
      q(".ms-ibonus-on summary").click();
      layout();
      check(q('[data-bonus="pct"]').value==="1" && q('[data-bonus="passive"]').checked,"bonus passif en pourcentage");
      change('[data-bonus="value"]',"2.5","system.bonuses");
      check(s.bonuses[0].value===2.5 && s.bonuses[0].pct && s.bonuses[0].passive && s.bonuses[0].source==="import","édition d'un bonus");
      await action("bonusMode",'[data-mode="off"]');
      await draw();
      check(!q("[data-bonus]") && s.bonuses[0].value===2.5,"bonus masqués et conservés");
      await action("bonusMode",'[data-mode="on"]');
      await draw();
      check(q('[data-bonus="value"]').value==="2.5","réactivation des bonus");
      await action("bonusAdd",'[data-all="1"]');
      await draw(380,500);
      check(new Set(s.bonuses.map(b=>b.stat)).size===cfg.stats.length,"ajout de toutes les stats");
      layout();
      await action("ammo",'[data-d="-1"]');
      check(s.ammo.value===2,"tir");
      await action("ammo",'[data-d="reload"]');
      await action("ammo",'[data-d="1"]');
      check(s.ammo.value===9 && s.ammo.max===9,"rechargement et limite");

      check(field("formula").type==="hidden" && q('[data-rb="stat"]').value==="str","formule simple");
      change('[data-rb="bn"]',"4","system.formula");
      check(s.formula==="2d6 + @str + 4" && field("formula").value===s.formula,"composition du jet");
      const draft = field("description");
      await action("rollMode");
      check(field("description")===draft,"éditeur conservé au changement de mode de jet");
      check(field("formula").type==="text" && field("formula").value===s.formula,"passage en mode avancé");
      // Simule la soumission Foundry d'une formule pendant qu'une autre fiche a changé la quantité.
      foundry.applications.sheets.ItemSheetV2.prototype._prepareSubmitData = (_e,_form,data)=>data;
      foundry.utils.flattenObject = data=>data;
      foundry.utils.expandObject = data=>data;
      const input = field("formula");
      input.value = "2d8 + @agi + @level";
      const patch = sheet._prepareSubmitData({type:"change",target:input},host,{"system.formula":input.value,"system.quantity":1});
      check(Object.keys(patch).join()==="system.formula" && patch["system.formula"]===input.value,"envoi de la formule seule");
      await item.update(patch);
      sheet.rollAdv = false;
      await draw();
      check(field("formula").value===input.value && field("formula").type==="text","relecture du jet avancé");
      check(s.quantity===3 && s.custom.edition===7 && s.description==="'"+rich && s.stats.str===4 && !logged.length,"données annexes conservées");
      return {categories:nodes.length,racines:cfg.items.length,combinaisons:sets.size,layouts};
    });
    assert.deepEqual(errors,[]);
    console.log("Contrôles des fiches d’objet",result);
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
