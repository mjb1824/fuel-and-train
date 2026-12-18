// Undo after a delete (v22): every delete shows a toast with Undo for 6 seconds, and Undo puts back exactly what was removed.
// iPhone size, realistic seeded data. Screenshots: FT_SHOTS=some/folder npm test
"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path");
const{serve,playwright}=require("./helpers/browser.js");
const{seedBackup}=require("./helpers/seed.js");

const pw=playwright();
const TODAY="2026-12-16",NOW=new Date(TODAY+"T12:00:00+02:00");
const SHOTS=process.env.FT_SHOTS;

async function open(browser,base,data,dark){
  const ctx=await browser.newContext({...pw.devices["iPhone 13"],viewport:{width:390,height:844},timezoneId:"Asia/Jerusalem",locale:"en-GB",colorScheme:dark?"dark":"light",serviceWorkers:"block"});
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  await ctx.addInitScript(raw=>{if(!sessionStorage.getItem("seeded")){localStorage.setItem("fueltrain-v1",raw);sessionStorage.setItem("seeded","1")}},JSON.stringify(data));
  const page=await ctx.newPage(),problems=[];
  await page.clock.setFixedTime(NOW);
  page.on("pageerror",e=>problems.push("pageerror: "+e.message));
  page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource|ERR_FAILED|net::|Viewport argument key/.test(m.text()))problems.push("console: "+m.text())});
  page.on("dialog",d=>{problems.push("dialog: "+d.message());d.dismiss()}); // deletes must not ask any more
  await page.goto(base+"index.html");
  await page.waitForSelector("#nav button");
  return{ctx,page,problems}}
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")));
const go=(page,t)=>page.click(`#nav button[data-go="${t}"]`);
const shot=async(page,name)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+".png")})}};
async function undo(page){const b=page.locator(".toast.ut button");await b.waitFor();await b.click();await page.waitForTimeout(150)}

test("Undo after a delete",{skip:pw?false:"Playwright is not installed (npm i)"},async t=>{
  const srv=await serve(),browsers=[];
  for(const n of["chromium","webkit"]){try{browsers.push([n,await pw[n].launch()])}catch(e){if(n==="chromium")throw e}}
  try{for(const[bn,browser]of browsers){
    const seed=seedBackup(TODAY);seed.barcodes={"7290000000001":"my-protein-bar"};

    await t.test(`${bn}: food entry comes back in the same place; a second delete replaces the first toast`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed);
      try{await go(page,"food");const before=await saved(page);
        const ids=before.log.filter(e=>e.date===TODAY).map(e=>e.id);assert.equal(ids.length,2);
        await page.click(`[data-ed="${ids[0]}"]`);await page.click("#eDel");
        assert.equal((await saved(page)).log.some(e=>e.id===ids[0]),false,"deleted at once");
        assert.match(await page.locator(".toast.ut").innerText(),/Deleted Greek yogurt bowl/);
        await shot(page,`${bn}-undo-toast-food`);
        // The toast and its button sit above the tab bar and are a real tap target.
        const r=await page.evaluate(()=>{const b=document.querySelector(".toast.ut button").getBoundingClientRect(),n=document.getElementById("nav").getBoundingClientRect(),t=document.querySelector(".toast.ut").getBoundingClientRect(),f=document.getElementById("fab"),fr=f&&f.offsetParent?f.getBoundingClientRect():null;return{bh:b.height,bw:b.width,tb:t.bottom,nt:n.top,tl:t.left,tr:t.right,w:innerWidth,fab:fr?t.bottom<=fr.top||t.top>=fr.bottom||t.right<=fr.left:true}});
        assert.ok(r.bh>=44&&r.bw>=44,"Undo button is at least 44 px");assert.ok(r.tb<=r.nt,"toast above the tab bar");assert.ok(r.tl>=0&&r.tr<=r.w,"toast inside the screen");assert.ok(r.fab,"toast clear of the + button");
        await page.click(`[data-ed="${ids[1]}"]`);await page.click("#eDel");
        assert.equal(await page.locator(".toast.ut").count(),1,"one undo toast at a time");
        await undo(page);
        const after=await saved(page);
        assert.equal(after.log.some(e=>e.id===ids[0]),false,"first delete stays");
        assert.deepEqual(after.log.filter(e=>e.id!==ids[0]),before.log.filter(e=>e.id!==ids[0]),"second entry back, same place, same data");
        assert.equal(await page.locator(`[data-ed="${ids[1]}"]`).count(),1,"shown again");
        assert.equal(await page.locator(".toast.ut").count(),0);
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: the toast goes after 6 seconds and the delete stays`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed);
      try{await go(page,"food");const id=(await saved(page)).log.find(e=>e.date===TODAY).id;
        await page.click(`[data-ed="${id}"]`);await page.click("#eDel");
        await page.waitForTimeout(5000);assert.equal(await page.locator(".toast.ut").count(),1,"still there at 5 s");
        await page.waitForTimeout(1500);assert.equal(await page.locator(".toast.ut").count(),0,"gone after 6 s");
        assert.equal((await saved(page)).log.some(e=>e.id===id),false);
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: a change made before Undo is kept`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed);
      try{await go(page,"food");const id=(await saved(page)).log.find(e=>e.date===TODAY).id;
        await page.click(`[data-ed="${id}"]`);await page.click("#eDel");
        // a check-in in between, made on another tab
        await go(page,"coach");await page.click('#cCheck [data-k="energy"][data-v="4"]');
        await undo(page);
        const S=await saved(page);
        assert.ok(S.log.some(e=>e.id===id),"entry back");assert.equal(S.checks[TODAY].energy,4,"check-in kept");
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: My foods: food and its barcode come back`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed);
      try{await go(page,"more");await page.click('#myFoods [data-rm="my-protein-bar"]');
        let S=await saved(page);assert.equal(S.foods.length,0);assert.deepEqual(S.barcodes,{});
        await shot(page,`${bn}-undo-toast-more`);
        await undo(page);S=await saved(page);
        assert.deepEqual(S.foods,seed.foods);assert.deepEqual(S.barcodes,seed.barcodes);
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: Train: clearing a workout log, then Undo`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed);
      try{await go(page,"train");
        const key=Object.keys(seed.works).find(k=>k.startsWith(TODAY));assert.ok(key,"seed has a workout today");
        const kind=key.split("_")[1];
        await page.click(`.act[data-k="${kind}"] [data-tg]`);await page.waitForTimeout(100);
        await shot(page,`${bn}-train-open`);
        await page.click(`.act[data-k="${kind}"] .wclr`);
        assert.equal((await saved(page)).works[key],undefined);
        await undo(page);
        assert.deepEqual((await saved(page)).works[key],seed.works[key]);
        assert.equal(await page.locator(`.act.open[data-k="${kind}"] .wclr`).count(),1,"opened again after Undo");
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: an added workout can be removed, then Undo`,async()=>{
      const s={...seed,works:{...seed.works,[TODAY+"_padel"]:{date:TODAY,kind:"padel",done:true,minutes:60,ts:1}}};
      const{ctx,page,problems}=await open(browser,srv.url,s);
      try{await go(page,"train");
        const added=await page.locator('.act[data-k="padel"] .tag.ai').count();
        await page.click('.act[data-k="padel"] [data-tg]');
        const b=page.locator('.act[data-k="padel"] .wclr');
        assert.equal(await b.innerText(),added?"Remove this workout":"Clear what's logged");
        await b.click();
        assert.equal((await saved(page)).works[TODAY+"_padel"],undefined);
        if(added)assert.equal(await page.locator('.act[data-k="padel"]').count(),0,"gone from the list");
        await undo(page);
        assert.deepEqual((await saved(page)).works[TODAY+"_padel"],s.works[TODAY+"_padel"]);
        assert.equal(await page.locator('.act[data-k="padel"]').count(),1);
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: check-in: Clear shows only when saved, then Undo`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed);
      try{await go(page,"coach");
        assert.equal(await page.locator("#ckClr").isVisible(),false,"no Clear before a check-in");
        await page.click('#cCheck [data-k="energy"][data-v="2"]');await page.click('#cCheck [data-k="pain"][data-v="Mild"]');
        assert.equal(await page.locator("#ckClr").isVisible(),true);
        const c=(await saved(page)).checks[TODAY];
        await page.click("#ckClr");
        assert.equal((await saved(page)).checks[TODAY],undefined);
        assert.equal(await page.locator('#cCheck [data-k="energy"].on').count(),0,"taps cleared on screen");
        await shot(page,`${bn}-undo-toast-checkin`);
        await undo(page);
        assert.deepEqual((await saved(page)).checks[TODAY],c);
        assert.equal(await page.locator('#cCheck [data-k="energy"][data-v="2"].on').count(),1,"shown again");
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: check-in changed again before Undo: the new one is kept and Undo says so`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed);
      try{await go(page,"coach");await page.click('#cCheck [data-k="energy"][data-v="2"]');await page.click("#ckClr");
        await page.click('#cCheck [data-k="hunger"][data-v="5"]');
        await undo(page);
        const c=(await saved(page)).checks[TODAY];assert.equal(c.hunger,5);assert.equal(c.energy,undefined);
        assert.match(await page.locator(".toast:not(.ut)").last().innerText(),/Not put back/);
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: Mounjaro entry and favourite: no confirm box, Undo instead`,async()=>{
      const s={...seed,favs:[{id:"f1",name:"Usual breakfast",entries:[{name:"Greek yogurt bowl",kcal:520,p:42,c:60,f:12,fib:7,meal:"Breakfast"}]}]};
      const{ctx,page,problems}=await open(browser,srv.url,s);
      try{const mjd=Object.keys(s.mj).sort().pop();
        await go(page,"coach");await page.click("#mjHist");await page.click(`[data-mj="${mjd}"]`);await page.click("#mjDel");
        assert.equal((await saved(page)).mj[mjd],undefined);
        await undo(page);assert.deepEqual((await saved(page)).mj[mjd],s.mj[mjd]);
        await go(page,"food");await page.click('#diary [data-add]');await page.click('#aMode [data-m="meal"]');
        await page.click('[data-fx="f1"]');assert.equal((await saved(page)).favs.length,0);
        await shot(page,`${bn}-undo-toast-favourite`);
        assert.ok(await page.locator(".toast.ut").isVisible(),"toast shows above the sheet");
        const top=await page.evaluate(()=>{const b=document.querySelector(".toast.ut button").getBoundingClientRect();return document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)?.closest(".toast.ut")!=null});
        assert.ok(top,"Undo is not covered by the sheet");
        await undo(page);assert.deepEqual((await saved(page)).favs,s.favs);
        assert.equal(await page.locator('[data-fx="f1"]').count(),1,"list in the open sheet updated");
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: My kitchen item comes back`,async()=>{
      const s={...seed,kitchen:{items:[{name:"Eggs",qty:"10",place:"Fridge"},{name:"Cottage",qty:"2",place:"Fridge"},{name:"Rice",place:"Cupboard"}],at:Date.UTC(2026,11,15)}};
      const{ctx,page,problems}=await open(browser,srv.url,s);
      try{await go(page,"food");await page.click('#kitchen [data-kx="1"]');
        assert.deepEqual((await saved(page)).kitchen.items.map(v=>v.name),["Eggs","Rice"]);
        await undo(page);assert.deepEqual((await saved(page)).kitchen,s.kitchen,"back exactly as it was, date included");
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: progress photo comes back`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed);
      try{await page.evaluate(()=>new Promise((ok,no)=>{const r=indexedDB.open("fueltrain");r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("photos"))r.result.createObjectStore("photos",{keyPath:"id"})};
          r.onsuccess=()=>{const db=r.result,tx=db.transaction("photos","readwrite");tx.objectStore("photos").put({id:"p1",date:"2026-12-10",url:"data:image/gif;base64,R0lGODlhAQABAAAAACw="});tx.oncomplete=()=>{db.close();ok()};tx.onerror=()=>no(tx.error)};r.onerror=()=>no(r.error)}));
        await go(page,"trends");await page.waitForSelector('[data-ph="p1"]');
        await page.click('[data-ph="p1"]');await page.click("#phDel");
        await page.waitForFunction(()=>!document.querySelector('[data-ph="p1"]'));
        await undo(page);await page.waitForSelector('[data-ph="p1"]');
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: dark mode toast`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed,true);
      try{await go(page,"food");const id=(await saved(page)).log.find(e=>e.date===TODAY).id;
        await page.click(`[data-ed="${id}"]`);await page.click("#eDel");await shot(page,`${bn}-undo-toast-food-dark`);
        assert.deepEqual(problems,[])}finally{await ctx.close()}});
  }}finally{for(const[,b]of browsers)await b.close();await srv.close()}
});
