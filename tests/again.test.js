// Faster logging (v24): "Often at <meal>" and "Recent" rows in the Foods search log a past entry again in one tap,
// and a food remembers the amount you had last time. Unit tests for the picking rules, then the sheet at iPhone size.
// Screenshots: FT_SHOTS=some/folder npm test
"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path");
const{loadApp}=require("./helpers/load-app.js");
const{serve,playwright}=require("./helpers/browser.js");
const{seedBackup,CORRUPT}=require("./helpers/seed.js");

const TODAY="2026-12-16";
const names=l=>JSON.parse(JSON.stringify(l.map(e=>e.name)));
const E=(o)=>({id:Math.random().toString(36).slice(2),meal:"Breakfast",qtyTxt:"1 portion",src:"est",ts:1,kcal:300,p:20,c:30,f:10,fib:2,...o});

test("often and recent: what shows, in which order",()=>{
  const log=[
    E({name:"Oats",date:"2026-12-15",kcal:310}),E({name:"oats ",date:"2026-12-14",kcal:290}),E({name:"Oats",date:"2026-12-10"}), // 3 days at breakfast, one name
    E({name:"Eggs",date:"2026-12-15",ts:5}),E({name:"Eggs",date:"2026-12-15",ts:6}),                   // twice on one day: 1 day, not "often"
    E({name:"Toast",date:"2026-12-13"}),E({name:"Toast",date:"2026-12-12"}),                            // 2 days, older than Oats
    E({name:"Old thing",date:"2026-11-01"}),E({name:"Old thing",date:"2026-11-02"}),                    // outside 4 weeks
    E({name:"Future",date:"2026-12-20"}),                                                               // planned ahead: not offered
    E({name:"Steak",meal:"Dinner",date:"2026-12-16",ts:9}),E({name:"Steak",meal:"Dinner",date:"2026-12-11"}),
    E({name:"Bad kcal",date:"2026-12-15",kcal:"lots"}),E({name:"Negative",date:"2026-12-15",kcal:-50}),E({name:"   ",date:"2026-12-15"}),{date:"2026-12-15",kcal:5},
    E({name:"Cottage 5%",foodId:"cottage5",qty:250,qtyTxt:"250 g",date:"2026-12-14",ts:3}),E({name:"Cottage 5%",foodId:"cottage5",qty:125,qtyTxt:"125 g",date:"2026-12-15",ts:2}),
  ];
  const a=loadApp({now:TODAY,data:{log}});
  assert.deepEqual(a.errors.map(e=>e.message),[]);
  const b=a.againList("Breakfast","");
  assert.deepEqual(names(b.often),["Oats","Cottage 5%","Toast"]); // most days first; same day count: latest first
  assert.equal(b.often[0].kcal,310,"the latest entry of a name is the one offered");
  assert.equal(b.often[1].qtyTxt,"125 g","a food shows the amount you had last time");
  assert.deepEqual(names(b.recent),["Steak","Eggs"],"recent: latest first, not repeating the often rows");
  assert.equal(b.recent[1].ts,6);
  const d=a.againList("Dinner","");
  assert.deepEqual(names(d.often),["Steak"]);
  assert.deepEqual(names(a.againList("Breakfast","OAT".toLowerCase()).often),["Oats"],"filtered by what you type");
  assert.deepEqual(JSON.parse(JSON.stringify(a.againList("Breakfast","zzz"))),{often:[],recent:[]});
  const lim=a.againList("Breakfast","",1,1);assert.equal(lim.often.length,1);assert.equal(lim.recent.length,1);
});

test("last amount of a food, and one-tap entries use the food as it is now",()=>{
  const R=o=>E({name:"Basmati rice, cooked",foodId:"basmati-cooked",...o});
  const log=[R({qty:150,qtyTxt:"150 g",date:"2026-12-10",ts:9}),R({qty:180,qtyTxt:"180 g",date:"2026-12-12",ts:1}),
    R({qty:0,qtyTxt:"0 g",date:"2026-12-15"}),R({qty:"x",date:"2026-12-15"}),R({qty:200,qtyTxt:"200 g",date:"2026-12-12",ts:2}),
    R({qty:3,qtyTxt:"3 × cup",date:"2026-12-14"}),R({qty:300,qtyTxt:"300 g",date:"2026-12-20"})]; // the last one is planned ahead: not "last time" // logged when the food had another unit: not this amount
  const a=loadApp({now:TODAY,data:{log}}),by=a.foodById(),rice=by["basmati-cooked"];
  assert.equal(a.lastQty(rice),200,"latest by date, then time; empty, odd or other-unit amounts skipped");
  assert.equal(a.lastQty({id:"pasta",unit:"g"}),null);
  const old=R({qty:150,qtyTxt:"150 g",kcal:999,p:1,src:"est"}),fresh=a.againFresh(old,by);
  assert.equal(Math.round(fresh.kcal),Math.round(rice.kcal*1.5),"macros from the food now, not the old entry");
  assert.equal(fresh.qtyTxt,"150 g");
  const other=R({qty:3,qtyTxt:"3 × cup",kcal:500});{const c=a.againFresh(other,by);assert.equal(c.kcal,500,"unit changed: copied as it was");assert.equal(c.foodId,undefined);assert.equal(c.qty,undefined,"no longer read as grams by Edit");assert.equal(c.qtyTxt,"3 × cup")}
  const gone=E({name:"Gone",foodId:"nope",qty:2,qtyTxt:"2 g",kcal:77});assert.equal(a.againFresh(gone,by).kcal,77);
});

test("empty, seeded and damaged data don't break the lists",()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(loadApp({now:TODAY}).againList("Lunch",""))),{often:[],recent:[]});
  const s=loadApp({now:TODAY,data:seedBackup(TODAY)}).againList("Snacks","");
  assert.ok(s.often.length>=2);for(const n of names(s.often))assert.ok(["Whey + banana","Apple","Mixed nuts 30 g"].includes(n),n);
  for(const raw of Object.values(CORRUPT)){const a=loadApp({now:TODAY,raw});assert.deepEqual(a.errors.map(e=>e.message),[]);a.againList("Lunch","");a.lastQty("x")}
});

const pw=playwright(),SHOTS=process.env.FT_SHOTS,NOW=new Date(TODAY+"T12:00:00+02:00");
async function open(browser,base,data,dark){
  const ctx=await browser.newContext({...pw.devices["iPhone 13"],viewport:{width:390,height:844},timezoneId:"Asia/Jerusalem",locale:"en-GB",colorScheme:dark?"dark":"light",serviceWorkers:"block"});
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  await ctx.addInitScript(raw=>{if(!sessionStorage.getItem("seeded")){if(raw)localStorage.setItem("fueltrain-v1",raw);sessionStorage.setItem("seeded","1")}},data?JSON.stringify(data):"");
  const page=await ctx.newPage(),problems=[];
  await page.clock.setFixedTime(NOW);
  page.on("pageerror",e=>problems.push("pageerror: "+e.message));
  page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource|ERR_FAILED|net::|Viewport argument key/.test(m.text()))problems.push("console: "+m.text())});
  page.on("dialog",d=>{problems.push("dialog: "+d.message());d.dismiss()});
  await page.goto(base+"index.html");await page.waitForSelector("#nav button");
  return{ctx,page,problems}}
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")||"{}"));
const shot=async(page,name)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+".png")})}};

test("Log again in one tap, at iPhone size",{skip:pw?false:"Playwright is not installed (npm i)"},async t=>{
  const srv=await serve(),browsers=[];
  for(const n of["chromium","webkit"]){try{browsers.push([n,await pw[n].launch()])}catch(e){if(n==="chromium")throw e}}
  try{for(const[bn,browser]of browsers){
    const seed=seedBackup(TODAY);
    seed.log.push({id:"rice1",date:"2026-12-14",meal:"Lunch",name:"Basmati rice, cooked",foodId:"basmati-cooked",qty:180,qtyTxt:"180 g",src:"est",ts:5,kcal:234,p:5,c:50,f:0.5,fib:0.7});

    await t.test(`${bn}: tap an often row: logged to that meal and day, Undo takes it away`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed);
      try{await page.click('#nav button[data-go="food"]');await page.click('[data-add="Snacks"]');
        await page.waitForSelector("#aRes [data-ag]");
        const heads=await page.locator("#aRes .rh").allInnerTexts();
        assert.ok(/often at snacks/i.test(heads[0]),"often first: "+heads);assert.ok(heads.some(h=>/recent/i.test(h)));assert.ok(heads.some(h=>/all foods/i.test(h)));
        await shot(page,`${bn}-again-sheet`);
        const n0=(await saved(page)).log.length,first=(await page.locator("#aRes [data-ag]").first().innerText()).split("\n")[0];
        await page.locator("#aRes [data-ag]").first().dblclick(); // a double tap logs one thing
        let S=await saved(page);assert.equal(S.log.length,n0+1);
        const e=S.log[S.log.length-1];assert.equal(e.name,first);assert.equal(e.meal,"Snacks");assert.equal(e.date,TODAY);assert.equal(e.plan,undefined);
        assert.match(await page.locator(".toast.ut").innerText(),/Added .* to Snacks/);
        assert.equal(await page.locator("#sh").count(),1,"sheet stays open for the next thing");
        const[tb,pb]=await page.evaluate(()=>[document.querySelector(".toast.ut").getBoundingClientRect().bottom,document.querySelector("#sh>div").getBoundingClientRect().top]);
        assert.ok(tb<=pb,`Undo toast (bottom ${tb}) stays above the sheet (top ${pb}), off the list being tapped`);
        await shot(page,`${bn}-again-added`);
        await page.locator(".toast.ut button").click();await page.waitForTimeout(150);
        S=await saved(page);assert.equal(S.log.length,n0);assert.ok(!S.log.some(x=>x.id===e.id));
        // Rows fit: nothing wider than the screen, tap targets 44 px.
        const r=await page.evaluate(()=>[...document.querySelectorAll("#aRes [data-ag]")].map(b=>{const x=b.getBoundingClientRect();return[x.height,x.right,b.scrollWidth-b.clientWidth]}));
        for(const[h,rt,ov]of r){assert.ok(h>=44,"row height "+h);assert.ok(rt<=390,"inside the screen");assert.ok(ov<=1,"no sideways overflow")}
        // Changing the meal changes the often rows.
        await page.selectOption("#aMeal","Breakfast");
        assert.match((await page.locator("#aRes .rh").first().innerText()),/often at breakfast/i);
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: search finds past entries; a food fills in last time's amount`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,seed,true);
      try{await page.click('#nav button[data-go="food"]');await page.click('[data-add="Lunch"]');
        await page.fill("#aQ","chicken");
        assert.match(await page.locator("#aRes [data-ag]").first().innerText(),/Chicken tray bake/);
        await page.fill("#aQ","basmati rice, cooked");
        await page.locator("#aRes [data-f]").first().click();
        assert.equal(await page.inputValue("#aAmt"),"180","last time's amount");
        assert.match(await page.locator("#aUnit").innerText(),/as last time/);
        await shot(page,`${bn}-again-lastamount-dark`);
        // Typing another amount drops the "as last time" note; picking another food gives that food its own amount.
        await page.fill("#aAmt","90");assert.doesNotMatch(await page.locator("#aUnit").innerText(),/last time/);
        await page.fill("#aQ","basmati rice, dry");await page.locator("#aRes [data-f]").first().click();
        assert.equal(await page.inputValue("#aAmt"),"100","the new food's own amount, not 90 g of the last one");
        assert.deepEqual(problems,[])}finally{await ctx.close()}});

    await t.test(`${bn}: empty phone: no extra rows, foods list as before`,async()=>{
      const{ctx,page,problems}=await open(browser,srv.url,null);
      try{await page.click('#nav button[data-go="food"]');await page.click('[data-add="Breakfast"]');
        await page.waitForSelector("#aRes [data-f]");
        assert.equal(await page.locator("#aRes [data-ag]").count(),0);assert.equal(await page.locator("#aRes .rh").count(),0);
        await page.locator("#aRes [data-f]").first().click();
        assert.notEqual(await page.inputValue("#aAmt"),"");assert.doesNotMatch(await page.locator("#aUnit").innerText(),/last time/);
        await shot(page,`${bn}-again-empty`);
        assert.deepEqual(problems,[])}finally{await ctx.close()}});
  }}finally{for(const[,b]of browsers)await b.close();srv.close()}
});
