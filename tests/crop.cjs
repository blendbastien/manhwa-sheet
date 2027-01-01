/* node tests/crop.cjs — vérifie les pixels réellement visibles après object-fit,
 * le zoom et la découpe des cadres. Aucune image ni donnée du monde n'est requise. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { prepare } = require("./sheet.cjs");

// L'image de test porte une couleur différente au milieu de chacun de ses bords.
// La capture reste en mémoire et Chromium décode lui-même le PNG.
async function edges(frame) {
  const png = await frame.screenshot();
  return frame.page().evaluate(async src => {
    const image = new Image();
    image.src = "data:image/png;base64," + src;
    await image.decode();
    const {width:w, height:h} = image;
    const ctx = new OffscreenCanvas(w,h).getContext("2d");
    ctx.drawImage(image,0,0);
    const pixels = ctx.getImageData(0,0,w,h).data;
    const markers = [[255,0,0],[0,255,0],[0,0,255],[255,255,0]];
    const count = markers.map(()=>0);
    let left=w, top=h, right=0, bottom=0;
    for (let i=0; i<pixels.length; i+=4) {
      const match = markers.findIndex(rgb=>rgb.every((v,k)=>Math.abs(pixels[i+k]-v)<12));
      if (match<0) continue;
      count[match]++;
      const x=(i/4)%w, y=Math.floor(i/4/w);
      left=Math.min(left,x); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
    return {count, width:right-left+1, height:bottom-top+1};
  },png.toString("base64"));
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:1080,height:840}});
    const errors = [];
    page.on("pageerror", e=>errors.push(e.message));
    await prepare(page);
    await page.evaluate(async () => {
      const {ManhwaItemSheet:Sheet} = await import("/systems/manhwa-sheet/scripts/sheet-item.js");
      const {framingCss} = await import("/systems/manhwa-sheet/scripts/crop.js");
      const {host,actor,cfg} = test;
      host.className = "application " + Sheet.DEFAULT_OPTIONS.classes.join(" ");
      Object.assign(host.style,{width:"590px",height:"410px"});
      const writes = [];
      const item = {...actor.items[0], documentName:"Item", type:"item", isOwner:true,
        system:{category:"weapon_blunt_staff",rank:cfg.ranks[0].key,quantity:1,description:"<p>Ancien texte</p>"},
        async update(patch) {
          writes.push(structuredClone(patch));
          for (const [k,v] of Object.entries(patch)) foundry.utils.setProperty(this,k,v);
        }};
      const sheet = new Sheet();
      Object.assign(sheet,{item, document:item});
      sheet._onRender ??= ()=>{};
      let pending, answer, selected;
      class Picker {
        constructor(options) { selected=options.callback; }
        browse() {}
        render() {}
      }
      foundry.applications.apps = {FilePicker:{implementation:Picker}};
      foundry.applications.api.DialogV2.wait = options => new Promise(resolve => {
        const element = document.createElement("section");
        element.className = options.classes.join(" ");
        Object.assign(element.style,{position:"absolute",left:"620px",top:"15px",width:options.position.width+"px"});
        element.innerHTML = options.content;
        document.body.append(element);
        options.render({}, {element});
        answer = action => {
          resolve(options.buttons.find(b=>b.action===action).callback());
          element.remove();
        };
      });
      window.crop = {
        writes, item, framingCss,
        source(w,h) {
          writes.length=0;
          item.system.imgPos="";
          const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'
            +'<rect width="100%" height="100%" fill="#999"/>'
            +'<rect y="30%" width="12%" height="40%" fill="red"/>'
            +'<rect x="88%" y="30%" width="12%" height="40%" fill="lime"/>'
            +'<rect x="30%" width="40%" height="12%" fill="blue"/>'
            +'<rect x="30%" y="88%" width="40%" height="12%" fill="yellow"/></svg>';
          item.img="data:image/svg+xml,"+encodeURIComponent(svg);
        },
        async view(mode) {
          await sheet.openItemView(mode);
          await sheet.render().draw;
          await host.querySelector("img").decode();
        },
        async choose(src, before) {
          selected=null;
          const target=host.querySelector('.ms-ipic [data-action="editImage"]');
          await Sheet.DEFAULT_OPTIONS.actions.editImage.call(sheet,{target,stopPropagation(){},preventDefault(){}},target);
          before?.();
          await selected(src);
        },
        async open() {
          pending=Sheet.DEFAULT_OPTIONS.actions.cropPic.call(sheet,{stopPropagation(){}},host.querySelector('[data-action="cropPic"]'));
          await document.querySelector(".ms-crop .box img").decode();
          await new Promise(requestAnimationFrame);
        },
        zoom(value) {
          const input=document.querySelector(".ms-crop [name=z]");
          input.value=value;
          input.dispatchEvent(new Event("input",{bubbles:true}));
        },
        async finish(action) { answer(action); await pending; }
      };
    });
    const read=page.locator(".or-hero > div"), edit=page.locator(".ms-ipic"), box=page.locator(".ms-crop .box");
    const slider=page.locator(".ms-crop [name=z]");
    for (const [w,h] of [[720,180],[180,720],[360,360]]) {
      const full = async (frame,stage,normal) => {
        const pic=await edges(frame), label=w+" × "+h+" · "+stage;
        assert.ok(pic.count.every(n=>n>1),label+" · un bord manque "+pic.count);
        assert.ok(Math.abs(pic.width*h/w-pic.height)<=Math.max(3,3*h/w),label+" · proportions déformées");
        if (normal) {
          assert.ok(Math.abs(pic.width-normal.width/2)<=2,label+" · largeur à 50 %");
          assert.ok(Math.abs(pic.height-normal.height/2)<=2,label+" · hauteur à 50 %");
        }
        return pic;
      };
      await page.evaluate(([w,h])=>crop.source(w,h),[w,h]);
      await page.evaluate(()=>crop.view("read"));
      const reader=await full(read,"lecture");
      await page.evaluate(()=>crop.view("edit"));
      const editor=await full(edit,"édition");
      await page.evaluate(()=>crop.open());
      const initial=await full(box,"aperçu");
      await page.evaluate(()=>crop.zoom(200));
      const enlarged=await edges(box);
      assert.equal(enlarged.count[w>=h?0:2],0,"à 200 %, le zoom doit être visible");
      await page.evaluate(()=>crop.zoom(50));
      await full(box,"dézoom après agrandissement",initial);
      assert.deepEqual(await page.evaluate(()=>crop.writes),[]);
      await page.evaluate(()=>crop.finish("ok"));
      const saved=await page.evaluate(()=>crop.item.system.imgPos);
      assert.deepEqual(await page.evaluate(()=>crop.writes),[{"system.imgPos":saved}]);
      assert.deepEqual(await page.evaluate(()=>crop.framingCss(crop.item.system.imgPos)),["contain","50% 50%",0.5]);
      await page.evaluate(()=>crop.view("read"));
      await full(read,"lecture enregistrée",reader);
      await page.evaluate(()=>crop.view("edit"));
      await full(edit,"édition enregistrée",editor);
      await page.evaluate(()=>crop.open());
      assert.equal(await slider.inputValue(),"50");
      await full(box,"réouverture",initial);
      await page.locator(".ms-crop .reset").click();
      assert.equal(await slider.inputValue(),"100");
      await full(box,"image entière");
      await page.evaluate(()=>crop.finish("cancel"));
      assert.deepEqual(await page.evaluate(()=>crop.writes),[{"system.imgPos":saved}]);
      await page.evaluate(async()=>{crop.item.system.imgPos="c:33,66,120"; await crop.view("edit"); await crop.open();});
      await page.locator(".ms-crop .reset").click();
      await full(box,"image entière après un ancien cadrage");
      await page.evaluate(()=>crop.finish("cancel"));
      assert.equal(await page.evaluate(()=>crop.item.system.imgPos),"c:33,66,120");
      assert.equal(await page.evaluate(()=>crop.writes.length),1);
      await page.evaluate(async()=>{ await crop.open(); await crop.finish("ok"); });
      assert.equal(await page.evaluate(()=>crop.writes.length),1,"Enregistrement sans changement");
      await page.evaluate(async()=>{ await crop.open(); document.querySelector(".ms-crop .reset").click(); await crop.finish("ok"); });
      assert.deepEqual(await page.evaluate(()=>crop.writes.at(-1)),{"system.imgPos":"contain"});
      await page.evaluate(()=>crop.view("edit"));
      await full(edit,"retour durable à l’image entière");
    }
    // Image carrée : la zone visible est plus grande que l'image à 50 % et
    // plus petite à 200 %. Dans les deux cas, le glissement doit suivre la souris.
    await page.evaluate(()=>crop.open());
    const region=await box.boundingBox(), x=region.x+region.width/2, y=region.y+region.height/2;
    for (const zoom of [50,200]) {
      await page.locator(".ms-crop .reset").click();
      await page.evaluate(v=>crop.zoom(v),zoom);
      const img=box.locator("img"), before=await img.boundingBox();
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x+24,y+16,{steps:4});
      await page.mouse.up();
      const after=await img.boundingBox();
      assert.ok(Math.abs(after.x-before.x-24)<1 && Math.abs(after.y-before.y-16)<1,"Glisser à "+zoom+" %");
    }
    await page.evaluate(()=>crop.finish("cancel"));

    // Changer le fichier remplace le cadrage de l'ancienne image. Une simple
    // confirmation du chemin courant ne doit modifier ni l'image ni le cadrage.
    const replacement=await page.evaluate(async()=>{
      const {item,writes}=crop;
      const src=item.img;
      crop.source(720,180);
      const next=item.img;
      item.img=src;
      item.system.imgPos="c:20,80,170";
      await crop.view("edit");
      await crop.choose(src);
      if (writes.length || item.system.imgPos!=="c:20,80,170") throw Error("Écriture sans changement du fichier");
      await crop.choose(next);
      await crop.view("edit");
      return {writes,next};
    });
    assert.deepEqual(replacement.writes,[{img:replacement.next,"system.imgPos":""}]);
    assert.ok((await edges(edit)).count.every(n=>n>1),"Image de remplacement tronquée");

    // Un cadrage de catégorie explicite doit rester accessible, mais ne
    // doit pas découper le nouveau fichier choisi manuellement.
    await page.evaluate(async()=>{
      const items=[{id:"weapon",name:"Armes",imgPos:"left",children:[{id:"weapon_blunt_staff",name:"Bâton"}]}];
      test.settings.config={...test.settings.config,items};
      crop.writes.length=0;
      await crop.choose(crop.item.img.replace("%23999","%23888"));
      await crop.view("edit");
    });
    assert.equal(await page.evaluate(()=>crop.item.system.imgPos),"contain");
    assert.ok((await edges(edit)).count.every(n=>n>1),"Image découpée par la catégorie");
    await page.evaluate(()=>crop.open());
    await page.locator(".ms-crop .def").click();
    assert.equal(await slider.inputValue(),"400","Cadrage hérité sur une image quatre fois plus large que haute");
    await page.evaluate(async()=>{await crop.finish("ok"); await crop.view("edit");});
    assert.deepEqual(await page.evaluate(()=>crop.writes.at(-1)),{"system.imgPos":""});
    const inherited=await edges(edit);
    assert.ok(inherited.count[0]>0 && !inherited.count[1],"Cadrage hérité à gauche");
    // Deux personnes peuvent ouvrir le même objet. Ne pas écraser la nouvelle
    // image ou le nouveau cadrage si l'ancien dialogue est encore ouvert.
    const conflicts=await page.evaluate(async () => {
      const {item,writes}=crop;
      writes.length=0;
      await crop.open();
      crop.zoom(50);
      item.img=item.img.replace("%23888","%23777");
      await crop.finish("ok");
      await crop.choose("image.webp",()=>{item.system.imgPos="right";});
      return writes;
    });
    assert.deepEqual(conflicts,[],"Changement concurrent");
    assert.deepEqual(errors,[]);
    console.log("Recadrage des objets validé sur les quatre bords, zoom, réouverture et annulation.");
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
