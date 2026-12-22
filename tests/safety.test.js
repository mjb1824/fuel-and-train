// Fixes from the 19 Dec bug check (v26): a restored backup can't run code in the app, and Train shows "Clear what's logged" as soon as a set is logged.
"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const{serve,playwright}=require("./helpers/browser.js");
const{seedBackup}=require("./helpers/seed.js");

const pw=playwright();
const TODAY="2026-12-16",NOW=new Date(TODAY+"T12:00:00+02:00");
const X=n=>`x"><img src=x onerror="window.PWN=(window.PWN||[]).concat('${n}')">`;

async function open(browser,base,data){
  const ctx=await browser.newContext({...pw.devices["iPhone 13"],viewport:{width:390,height:844},timezoneId:"Asia/Jerusalem",locale:"en-GB",serviceWorkers:"block"});
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  if(data)await ctx.addInitScript(raw=>{if(!sessionStorage.getItem("seeded")){localStorage.setItem("fueltrain-v1",raw);sessionStorage.setItem("seeded","1")}},JSON.stringify(data));
  const page=await ctx.newPage(),problems=[];
  await page.clock.setFixedTime(NOW);
  page.on("pageerror",e=>problems.push("pageerror: "+e.message));
  page.on("dialog",d=>{problems.push("dialog: "+d.message());d.dismiss()});
  await page.goto(base+"index.html");await page.waitForSelector("#nav button");
  return{ctx,page,problems}}
const go=(page,t)=>page.click(`#nav button[data-go="${t}"]`);

test("19 Dec bug check fixes",{skip:pw?false:"Playwright is not installed (npm i)"},async t=>{
  const srv=await serve(),browsers=[];
  for(const n of["chromium","webkit"]){try{browsers.push([n,await pw[n].launch()])}catch(e){if(n==="chromium")throw e}}
  try{for(const[bn,browser]of browsers){
    await t.test(`${bn}: a backup with code in ids and numbers restores as plain data`,async()=>{
      const s=seedBackup(TODAY);
      s.log.push({id:X("log id"),date:TODAY,meal:"Lunch",name:"Odd entry",foodId:"my-protein-bar",qty:X("qty"),qtyTxt:"1 bar",kcal:100,p:1,c:1,f:1,fib:0,ts:5});
      s.favs=[{id:X("fav id"),name:"Odd fav",entries:[{name:"a",kcal:10,p:1,c:1,f:1}]}];
      s.foods.push({id:"odd-food",name:"Odd food",unit:"g",kcal:X("food kcal"),p:X("food p"),c:1,f:1,fib:0,src:"label"});
      s.works[TODAY+"_A"]={date:TODAY,kind:"A",done:true,minutes:X("minutes"),sets:{}};s.mj[TODAY]={dose:X("dose"),site:"Belly",ts:1};s.goal=X("goal");
      s.adj=[{from:"2026-12-01",kcal:X("adj")},{from:"2026-12-02",kcal:"-200"}];
      const{ctx,page,problems}=await open(browser,srv.url);
      try{await go(page,"more");
        await page.setInputFiles("#imp",{name:"b.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(s))});
        await page.waitForFunction(()=>[...document.querySelectorAll(".toast")].some(t=>/restored/.test(t.textContent)));
        await go(page,"food");
        await page.locator("button.ent",{hasText:"Odd entry"}).click(); // the entry is still there and opens
        await page.waitForSelector("#eDel");
        await page.evaluate(()=>document.querySelectorAll(".sheet").forEach(s=>s.remove()));
        await page.click('#diary [data-add="Lunch"]');await page.click('#aMode button[data-m="food"]');
        assert.equal(await page.locator("#aRes [data-f]",{hasText:"Odd food"}).count(),1,"food listed in Foods");
        assert.ok(await page.locator("#aRes [data-ag]").count()>0,"Often and Recent rows listed");
        await page.click('#aMode button[data-m="meal"]');
        assert.equal(await page.locator(".favrow",{hasText:"Odd fav"}).count(),1,"favourite listed");
        await page.evaluate(()=>document.querySelectorAll(".sheet").forEach(s=>s.remove()));
        await go(page,"more");assert.match(await page.locator("#myFoods").innerText(),/Odd food/);
        for(const t of["train","today"]){await go(page,t);await page.waitForTimeout(50)}
        await go(page,"trends");const tg=await page.locator("#tgCard").innerText();
        assert.doesNotMatch(tg,/\d-200/,"adjustment is added, not glued on: "+tg);
        assert.equal(await page.evaluate(()=>window.PWN),undefined,"no code ran");
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: Train shows "Clear what's logged" as soon as a set is logged`,async()=>{
      const s=seedBackup(TODAY);for(const k in s.works)if(s.works[k].date===TODAY)delete s.works[k];
      const{ctx,page,problems}=await open(browser,srv.url,s);
      try{await go(page,"train");
        const k=await page.evaluate(()=>[...document.querySelectorAll("[data-tg]")].find(b=>/exercises/.test(b.textContent)).dataset.tg);
        await page.click(`[data-tg="${k}"]`);
        assert.equal(await page.locator(".act.open .wclr").isVisible(),false,"hidden while nothing is logged");
        const rs=page.locator('.act.open select[data-f="reps"]').first();
        await rs.selectOption((await rs.evaluate(s=>[...s.options].map(o=>o.value)))[3]);
        assert.equal(await page.locator(".act.open .wclr").isVisible(),true,"shown right after the first set");
        await page.click(".act.open .wclr");
        assert.equal(Object.keys((await page.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")))).works).some(x=>x.startsWith(TODAY)),false,"cleared");
        assert.deepEqual(problems,[])}finally{await ctx.close()}});
  }}finally{for(const[,b]of browsers)await b.close();await srv.close()}
});
