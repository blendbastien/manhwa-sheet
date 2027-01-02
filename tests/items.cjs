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
      const item = {id:"VITM25",uuid:actor.uuid+".Item.VITM25",documentName:"Item",type:"item",name:"Bâton de mage",img:actor.img,
        parent:actor,actor,isOwner:true,system:s, getFlag:()=>null,
        testUserPermission:(user,level)=>user.isGM || item.isOwner || level==="OBSERVER",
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

      // L'ouverture standard utilise la fiche RPG dans l'application de l'objet.
      // Aucun éditeur ou dialogue parallèle n'est nécessaire pour lire l'objet.
      let readings = 0;
      const reader = (editable=true)=>{
        const readers = host.querySelectorAll(".ms-item-reader");
        check(readers.length===1 && readers[0].checkVisibility(),"une seule fiche RPG visible");
        check(!q("prose-mirror, input, select, textarea"),"éditeur chargé en lecture");
        check(host.querySelectorAll('[data-action="editItemView"]').length===Number(editable),"accès à l’édition");
        check(!readers[0].innerHTML.includes("Fin du chapitre IV") && !q('[data-mr-tab="condition"]'),"obtention en lecture");
        for (const el of [readers[0],...readers[0].querySelectorAll(".mi-reading,.mr-head,.mr-footer")]) {
          check(el.clientWidth>0 && el.scrollWidth<=el.clientWidth+1,"débordement horizontal de la fiche RPG "+el.className);
        }
        readings++;
        return readers[0];
      };
      const original = JSON.stringify(s);
      await draw();
      check(reader().textContent.includes(item.name),"nom manquant sur la fiche autonome");
      const click = selector=>{
        const el = q(selector);
        check(el && !el.disabled,"commande absente ou désactivée "+selector);
        el.click();
      };
      const menu = key=>click('[data-mr-open="'+key+'"]');
      const escMenu = ()=>document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
      const picture = q(".mi-art-frame img");
      check(q(".mr-name .fx-frost") && q(".mr-footer .fa-layer-group") && q(".mr-price .fa-coins"),"effet du nom et icônes de quantité et de prix");
      check(q(".mr-custom")?.textContent==="S+" && !q(".mr-overlay"),"rang personnalisé ou menu créé prématurément");
      click('[data-mr-tab="lore"]');
      check(q(".mr-story").checkVisibility() && !q('[data-mr-page="stats"]').checkVisibility() && q(".mi-art-frame img")===picture,"histoire sans recréer la fiche");
      await draw();
      check(!q(".mr-story").hidden && q(".mi-art-frame img")===picture,"page et image conservées au rafraîchissement");
      click('[data-mr-tab="stats"]');
      for (const key of ["rank","rarity"]) {
        menu(key);
        check(q(".mi-reading").inert && q(".mr-dialog"),"ouverture de la sélection "+key);
        escMenu();
        check(!q(".mr-overlay") && !q(".mi-reading").inert,"annulation "+key);
        menu(key);
        click('[data-mr-set][aria-pressed="true"]');
        check(!q(".mr-overlay") && !writes.length,"confirmation sans changement de "+key);
      }
      menu("fx");
      check(q('[data-mr-fx="reveal"]').disabled && !q("[data-mr-play]"),"préférence sans animation ignorée");
      click('[data-mr-fx="stars"]');
      check(q(".mr-no-stars") && !writes.length,"prévisualisation des éclats");
      click("[data-mr-close]");
      check(!q(".mr-no-stars,.mr-overlay") && !writes.length,"annulation des effets");
      const empty = sheet._prepareSubmitData({type:"submit"},host,{"system.quantity":1});
      check(Object.keys(empty).length===0,"soumission de données pendant la consultation");
      await action("editItemView");
      check(field("description") && !q(".ms-item-reader"),"passage à la modification");
      await draw();
      check(field("description") && !q(".ms-item-reader"),"mode perdu au rafraîchissement");
      const active = field("description");
      active.classList.add("active");
      await action("readItemView");
      check(active===field("description") && !q(".ms-item-reader"),"éditeur actif perdu pendant un changement de vue");
      active.classList.remove("active");
      await action("readItemView");
      reader();
      await sheet.openItemView("edit");
      await sheet.draw;
      check(field("description"),"édition demandée explicitement");
      await sheet.close();
      await sheet.render({force:true}).draw;
      sheet.rendered = true;
      reader();
      const staff = s.category;
      for (const root of cfg.items) {
        s.category = root.id;
        await draw(340,380);
        const view = reader();
        check(view.textContent.includes(item.name) && view.textContent.includes(root.name),"identité de l’objet en lecture");
        check(view.textContent.includes('Éclat & "givre"'),"description importée");
        const button = q('[data-action="editItemView"]');
        const box = button.getBoundingClientRect();
        check(button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)),"édition hors de portée");
      }
      s.category = staff;

      // Une feuille de style chargée après la fiche peut fixer la taille des
      // boutons. Tester les cadres réels, y compris le menu et ses ancêtres.
      const defaults = document.createElement("style");
      defaults.textContent = `.application button {width:100%;height:var(--input-height,32px);max-height:var(--input-height,32px);overflow:hidden}
        .application img {max-height:100%}`;
      document.head.append(defaults);
      const grades = ["S","SS","SSS","EX+"], initialItem = {...s};
      const rankChoices = ["F","E","D","C","B","A",...grades].map(name=>({key:name,name}));
      settings.config = {...config,ranks:rankChoices};
      let rankLayouts = 0;
      const lit = (node,part="::before")=>{
        const style = getComputedStyle(node,part);
        return style.content!=="none" && style.backgroundImage!=="none" && Number(style.opacity)>0;
      };
      for (const [w,h,simple] of [[340,310],[340,740,true],[340,900],[481,900],[590,514],[900,310]]) {
        Object.assign(s,initialItem);
        if (simple) Object.assign(s,{stats:{},level:1,slots:0,origin:"",manufacturer:"",formula:"",description:"",lore:""});
        for (const grade of ["",...grades]) {
          s.rank = grade;
          s.value = grade==="SSS" ? 9876543 : initialItem.value;
          await draw(w,h);
          reader();
          const state = (grade || "sans rang")+" à "+w+"×"+h;
          if (simple) check(q(".mr-simple"),"cas sans description ni bonus absent "+state);
          const framed = (el,label)=>{
            check(el?.checkVisibility() && el.clientWidth && el.clientHeight,label+" absent "+state);
            check(el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1,label+" tronqué "+state);
            const r = el.getBoundingClientRect();
            for (let p = el.parentElement; p; p = p.parentElement) {
              const style = getComputedStyle(p), box = p.getBoundingClientRect();
              if (p===host || style.overflowX!=="visible") check(r.left>=box.left-1 && r.right<=box.right+1,label+" rogné en largeur par "+p.className+" "+state);
              if (p===host || style.overflowY!=="visible") check(r.top>=box.top-1 && r.bottom<=box.bottom+1,label+" rogné en hauteur par "+p.className+" "+state);
              if (p===host) break;
            }
            return r;
          };
          const button = q(grade ? ".mr-rank" : ".mr-assign");
          const crest = button?.querySelector(".mr-crest,.mr-custom");
          if (crest instanceof HTMLImageElement) await crest.decode();
          const box = framed(button,"commande de rang");
          const halo = button.querySelector(".mr-halo");
          if (["S","SS","SSS"].includes(grade)) check(halo && lit(halo),"lueur absente "+state);
          else check(!halo,"lueur sur un rang personnalisé ou vide "+state);
          check(button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)),"commande de rang masquée "+state);
          if (grade) {
            const badge = framed(crest,"blason");
            check(badge.top>=box.top-1 && badge.bottom<=box.bottom+1 && badge.left>=box.left-1 && badge.right<=box.right+1,"blason hors du bouton "+state);
          }
          const price = q(".mr-banner .mr-price");
          const value = framed(price,"prix");
          check(/prix/i.test(price.innerText) && price.innerText.toLowerCase().replace(/\s/g,"").includes(s.value+"gold"),"montant ou monnaie illisible "+state);
          check(q(".mr-qty b")?.innerText===String(s.quantity),"quantité confondue avec le prix "+state);
          // Mesurer le cadre de l’image, pas le fichier volontairement agrandi
          // par le recadrage enregistré sur l’objet.
          const art = q(".or-hero > .mr-display").getBoundingClientRect();
          const hero = q(".or-hero").getBoundingClientRect(), banner = q(".mr-banner").getBoundingClientRect();
          check(art.width>=90 && Math.abs(art.width-art.height)<=1,"illustration déformée ou trop petite "+state);
          check(art.width<=hero.width+1 && art.height<=hero.height+1 && Math.abs(art.x+art.width/2-banner.x-banner.width/2)<=1,"illustration décentrée ou hors cadre "+state);
          const separate = (a,b)=>a.right<=b.left+1 || b.right<=a.left+1 || a.bottom<=b.top+1 || b.bottom<=a.top+1;
          check(separate(box,art) && separate(value,art) && separate(box,value),"prix, rang ou illustration superposés "+state);
          menu("rank");
          framed(q("[data-mr-clear]"),"bouton Aucun rang");
          if (grade) framed(q('[data-mr-set][aria-pressed="true"]'),"rang actif à l’ouverture");
          const options = host.querySelectorAll("[data-mr-set]");
          check(options.length===rankChoices.length,"rangs manquants dans le menu "+state);
          if (!rankLayouts) {
            const icons = Array.from(host.querySelectorAll("[data-mr-set] .mr-crest"));
            check(icons.length===9,"neuf blasons standard attendus");
            await Promise.all(icons.map(img=>img.decode()));
            for (const img of icons) {
              const label = img.closest("button").getAttribute("aria-label");
              const glow = img.closest(".mr-halo");
              if (["F","E"].includes(label)) check(!glow,"lueur inattendue pour "+label);
              else check(glow?.dataset.mrGrade===label.toLowerCase() && lit(glow) && lit(glow,"::after"),"effets du menu pour "+label);
              check(img.alt===label && new URL(img.src).pathname.endsWith("/"+label.toLowerCase()+".webp"),"blason incorrect pour "+label);
              check(getComputedStyle(img).objectFit==="contain","blason déformé ou coupé pour "+label);
            }
          }
          for (const option of options) {
            option.scrollIntoView({block:"nearest"});
            framed(option,"option "+option.getAttribute("aria-label"));
            framed(option.querySelector(".mr-crest,.mr-custom"),"blason du menu");
          }
          escMenu();
          rankLayouts++;
        }
      }
      defaults.remove();
      s.rank = "SS";
      for (const itemRankStyle of [{bg:"none"},{strength:0}]) {
        settings.config = {...config,ranks:rankChoices,itemRankStyle};
        await draw();
        menu("rank");
        const halos = host.querySelectorAll(".mr-halo");
        check(halos.length===8 && [...halos].every(h=>!lit(h) && !lit(h,"::after")),"lueurs désactivées par le MJ encore visibles");
        escMenu();
      }
      settings.config = config;
      Object.assign(s,initialItem);
      const own = item.img, requests = [];
      let art = '<span class="or-sprite art-2" style="--ix:25%;--iy:50%"></span>';
      const shop = {active:true,api:{itemProfile(doc) {
        requests.push(doc);
        return '<article class="or-profile" data-boutique><div class="or-hero"><div>'+art+'</div></div><p>Condition secrète de la Boutique</p></article>';
      }}};
      game.modules.set("last-horizon-catalogue",shop);
      await draw();
      check(!requests.length && q(".mi-art-frame img").getAttribute("src")===own,"profil Boutique inutile pour une image personnelle");
      item.img = "icons/svg/item-bag.svg";
      for (let i=0; i<2; i++) {
        await draw();
        const view = reader();
        check(view.querySelectorAll(".or-sprite.art-2").length===1 && q(".or-sprite").style.getPropertyValue("--ix")==="25%","illustration Boutique absente ou dupliquée");
        check(!q("[data-boutique]") && !view.innerHTML.includes("Condition secrète"),"profil ou condition de la Boutique injectés");
      }
      art = '<img src="pack/illustration.webp" alt="">';
      await draw();
      check(q(".mi-art-frame img").getAttribute("src")==="pack/illustration.webp" && !q(".or-sprite"),"repli sur une illustration de la Boutique");
      check(requests.length && requests.every(doc=>doc===item),"mauvais objet envoyé à la Boutique");
      const requestCount = requests.length;
      shop.active = false;
      await draw();
      check(requests.length===requestCount && q(".mi-art-frame img").getAttribute("src")===item.img,"lecture par une Boutique désactivée");
      shop.active = true;
      shop.api.itemProfile = ()=>null;
      await draw();
      check(reader().textContent.includes(item.name),"profil absent de la Boutique");
      delete shop.api.itemProfile;
      await draw();
      check(reader().textContent.includes(item.name),"ancienne Boutique sans profil");
      item.img = own;
      game.modules.delete("last-horizon-catalogue");
      check(JSON.stringify(s)===original && !writes.length && !logged.length,"écriture au changement de vue");
      await sheet.openItemView("edit");
      await sheet.draw;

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
      sheet.isEditable = item.isOwner = actor.isOwner = false;
      s.category = "vehicle";
      const publicText = s.description;
      const oldLore = s.lore;
      s.description = publicText+'<p class="secret">secretCache</p><p data-gm-only>noteCachee</p>';
      s.lore += '<p hidden>loreCache</p>';
      s.extra = {evolution:'<p>Ascension</p><p data-secret>evolutionCache</p>'};
      await draw();
      check(reader(false).textContent.includes("Manuscrit ancien"),"lore accessible en lecture seule");
      check(!/secretCache|noteCachee|loreCache|evolutionCache/.test(host.innerHTML) && host.textContent.includes("Éclat") && host.textContent.includes("Ascension"),"filtrage des informations MJ");
      check(!q('[data-mr-open="rank"],[data-mr-open="rarity"],[data-mr-fav],[data-action="roll"]'),"commandes de propriétaire en lecture seule");
      // Foundry désactive les boutons de formulaire avant _onRender pour un observateur.
      host.querySelectorAll("button").forEach(el=>{el.disabled=true;});
      sheet._onRender({},{});
      click('[data-mr-tab="lore"]');
      check(!q(".mr-story").hidden,"navigation de l’observateur");
      menu("fx");
      click('[data-mr-fx="runes"]');
      click("[data-mr-apply]");
      check(q(".mr-no-runes") && !writes.length && !item.flags,"préférence locale de l’observateur");
      await sheet.openItemView("edit");
      await sheet.draw;
      reader(false);
      check(!q("input:enabled, select:enabled"),"champs modifiables en lecture seule");
      for (const key of ["iSettings","editImage","cropPic","pickCat","bonusMode","bonusAdd","bonusDel","ammo"]) {
        check(!q('[data-action="'+key+'"]:not([disabled])'),"action en lecture seule "+key);
      }
      const permission = item.testUserPermission;
      item.testUserPermission = ()=>false;
      item.img = "icons/svg/item-bag.svg";
      shop.api.itemProfile = doc=>{requests.push(doc);return "<strong>privé</strong>";};
      game.modules.set("last-horizon-catalogue",shop);
      await draw();
      check(reader(false).textContent.trim()===item.name && sheet.title===item.name && requests.length===requestCount,"détails accessibles sans permission");
      game.modules.delete("last-horizon-catalogue");
      item.img = own;
      item.testUserPermission = permission;
      s.description = publicText;
      s.lore = oldLore;
      delete s.extra;
      game.user.isGM = item.isOwner = actor.isOwner = sheet.isEditable = true;
      await sheet.openItemView("edit");
      await sheet.draw;
      sheet.settingsOpen = false;
      settings.config = {...config,features:{dice:false,itemStats:false}};
      s.category = "weapon_firearms";
      s.ammoMode = "off";
      await draw();
      check(!field("formula") && !q("[data-bonus]") && !field("ammo.value"),"options désactivées");
      await action("readItemView");
      check(!q('[data-action="roll"]') && !/2d6|\+4|Munitions/.test(reader().textContent),"options désactivées en lecture");
      await action("editItemView");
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
      check(!q('[data-note="condition"]') && q(".ms-isettings .mi-condition")?.contains(field("condition")),"condition absente des réglages ou présente dans les onglets");
      await action("iSettings");
      check(field("condition").checkVisibility() && field("condition").getAttribute("value")===s.condition,"condition modifiable dans les réglages");
      await action("iSettings");
      check(!field("condition").checkVisibility() && field("description")===editor,"conservation des éditeurs après fermeture des réglages");
      for (const note of ["lore","description"]) {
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

      // Les menus utilisent les clés du monde, y compris les rangs aux noms
      // personnalisés. Seul le champ validé peut être modifié.
      const unusual = 'Éclat <em>ancien</em> & "or"';
      settings.config = {...config,ranks:[{key:"secret",name:unusual},{key:"suprême",name:"SSS"}],
        rarities:[{key:"perso",name:unusual},{key:"éclat",name:"Épique"}]};
      s.category = staff;
      s.rank = "secret";
      s.rarity = "perso";
      item.name = unusual;
      item.flags = {"manhwa-sheet":{unknown:7,readerFx:{stars:false}}};
      const snapshot = JSON.stringify(s), recorded = writes.length;
      await sheet.openItemView("read");
      await sheet.draw;
      await draw(340,380);
      check(q(".mr-power") && host.textContent.includes("2,5 % même sans équipement"),"bonus passif en lecture");
      check(q(".mr-name h2").textContent===unusual && q(".mr-custom").textContent===unusual && q(".mr-rare").textContent===unusual && !q("em"),"texte personnalisé interprété comme du HTML");
      for (const [key,newKey] of [["rank","suprême"],["rarity","éclat"]]) {
        menu(key);
        const n = writes.length;
        check(q('[data-mr-set="0"]').getAttribute("aria-label")===unusual && !q(".mr-dialog em"),"nom incorrect dans le sélecteur "+key);
        click('[data-mr-set="1"]');
        check(writes.length===n+1 && Object.keys(writes.at(-1)).join()==="system."+key && s[key]===newKey,"modification isolée de "+key);
        await draw();
      }
      check(new URL(q(".mr-rank img").src).pathname.endsWith("/sss.webp") && q(".mr-rare").textContent==="Épique","relecture du blason et de la rareté");
      const aura = q(".mr-rank .mr-halo");
      check(aura && lit(aura) && !lit(aura,"::after"),"éclats désactivés indépendamment de la lueur");
      menu("fx");
      click('[data-mr-fx="aura"]');
      check(!lit(aura),"lueur visible malgré la désactivation de l’aura");
      escMenu();
      check(lit(aura) && writes.length===recorded+2,"annulation de la prévisualisation de l’aura");
      menu("rank");
      s.rank = "changement concurrent";
      click('[data-mr-set="0"]');
      check(s.rank==="changement concurrent" && writes.length===recorded+2,"écrasement d’un changement concurrent");
      s.rank = "suprême";
      menu("fx");
      click('[data-mr-fx="stars"]');
      click("[data-mr-apply]");
      check(writes.length===recorded+3 && Object.keys(writes.at(-1)).join()==="flags.manhwa-sheet.readerFx.stars" && item.flags["manhwa-sheet"].readerFx.stars===true,"écriture isolée des effets");
      await draw();
      check(!q(".mr-no-stars") && item.flags["manhwa-sheet"].unknown===7,"effets ou drapeaux non conservés");
      check(lit(q(".mr-rank .mr-halo"),"::after"),"éclats non rétablis sur le blason");
      menu("fx");
      click("[data-mr-apply]");
      check(writes.length===recorded+3 && JSON.stringify({...s,rank:"secret",rarity:"perso"})===snapshot,"écriture d’effets inchangés ou données annexes modifiées");
      const favorites = actor.system.favorites.slice();
      for (const active of [true,false]) {
        click("[data-mr-fav]");
        await Promise.resolve();
        check(actor.system.favorites.includes(item.id)===active && Object.keys(logged.at(-1)).join()==="system.favorites","accès rapide");
      }
      check(JSON.stringify(favorites)===JSON.stringify(actor.system.favorites) && writes.length===recorded+3,"autres favoris altérés");

      // L'absence de rang est une valeur de l'objet, indépendante de la rareté.
      const ranked = JSON.stringify(s), beforeClear = writes.length;
      menu("rarity");
      check(!q("[data-mr-clear]"),"retrait du rang proposé dans les raretés");
      escMenu();
      menu("rank");
      check(q("[data-mr-clear]")?.textContent.trim()==="Aucun rang" && q('[data-mr-clear][aria-pressed="false"]'),"option Aucun rang");
      escMenu();
      check(writes.length===beforeClear && JSON.stringify(s)===ranked,"annulation du retrait du rang");
      menu("rank");
      click("[data-mr-clear]");
      check(writes.length===beforeClear+1 && Object.keys(writes.at(-1)).join()==="system.rank" && s.rank==="","suppression isolée du rang");
      await sheet.close();
      await draw(340,380);
      sheet.rendered = true;
      reader();
      check(!q(".mr-crest,.mr-custom") && q('[data-mr-open="rank"]')?.checkVisibility() && q(".mr-rare").textContent==="Épique","objet sans rang après réouverture");
      menu("rank");
      check(q('[data-mr-clear][aria-pressed="true"]') && !q('[data-mr-set][aria-pressed="true"]'),"sélection du rang vide");
      click("[data-mr-clear]");
      check(!q(".mr-overlay") && writes.length===beforeClear+1,"confirmation du rang vide sans écriture");
      game.user.isGM = sheet.isEditable = item.isOwner = false;
      await draw();
      reader(false);
      check(!q('[data-mr-open="rank"],.mr-crest,.mr-custom'),"rang ou sélecteur parasite pour un observateur");
      game.user.isGM = sheet.isEditable = item.isOwner = true;
      await draw();
      menu("rank");
      click('[data-mr-set="1"]');
      await draw();
      check(q(".mr-rank img") && writes.length===beforeClear+2 && JSON.stringify(s)===ranked,"réattribution du rang personnalisé");

      // Avec et sans insigne, le formulaire doit transmettre la chaîne vide
      // malgré d'autres valeurs présentes dans la soumission Foundry.
      await action("editItemView");
      for (const badge of [true,false]) {
        settings.config = {...settings.config,itemRankStyle:{badge}};
        await draw(340,380);
        const rank = field("rank");
        check(!!rank.closest(".ms-ihex")===badge && rank.value==="suprême","sélecteur de rang avec insigne "+badge);
        check(rank.querySelector('option[value=""]')?.textContent==="Aucun rang","option vide dans l’éditeur");
        rank.value = "";
        const data = sheet._prepareSubmitData({type:"change",target:rank},host,{"system.rank":rank.value,"system.rarity":"perso"});
        check(Object.keys(data).join()==="system.rank" && data["system.rank"]==="","rang vide perdu à la soumission");
        await item.update(data);
        await draw(340,380);
        layout();
        check(field("rank").selectedOptions[0]?.textContent==="Aucun rang" && s.rarity==="éclat","rang vide perdu dans l’éditeur");
        await item.update({"system.rank":"suprême"});
      }

      // Depuis l'inventaire, seul le crayon doit demander directement l'édition.
      settings.config = config;
      const calls = [];
      actor.items[0].sheet = {render:()=>calls.push("read"),openItemView:view=>calls.push(view)};
      host.className = "application ms-sheet ms-character";
      test.sheet.tab = "weapon";
      await test.draw();
      for (const selector of [".nm a[data-action]",".ms-thumb",".ed"]) {
        const target = q('tr[data-item="item0"] '+selector);
        check(target?.dataset.action,"accès à l’objet absent "+selector);
        await test.action(target.dataset.action,target);
      }
      check(calls.join()==="read,read,edit","ouverture par le nom, l’image et le crayon "+calls.join());
      return {categories:nodes.length,racines:cfg.items.length,combinaisons:sets.size,layouts,readings,rankLayouts};
    });
    assert.deepEqual(errors,[]);
    console.log("Contrôles des fiches d’objet",result);
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
