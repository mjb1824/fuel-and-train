// Browser checks for the bugs found by the 17 Dec 2026 bug check: midnight rollover on every tab, Restore of My kitchen
// and picking the same file twice, NaN meal totals, negative quick add, and unticking Done in Train.
"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const{serve,playwright}=require("./helpers/browser.js");
const{seedBackup}=require("./helpers/seed.js");
const pw=playwright();

test("bug check 17 Dec fixes",{skip:pw?false:"Playwright is not installed (npm i)"},async t=>{
  const srv=await serve(),browser=await pw.chromium.launch();
  async function open(raw,time,install){
    const ctx=await browser.newContext({...pw.devices["iPhone 13"],viewport:{width:390,height:844},timezoneId:"Asia/Jerusalem",locale:"en-GB",serviceWorkers:"block",acceptDownloads:true});
    await ctx.route(u=>!u.href.startsWith(srv.url),r=>r.abort());
    await ctx.addInitScript(raw=>{if(raw!==null&&!sessionStorage.getItem("seeded")){localStorage.setItem("fueltrain-v1",raw);sessionStorage.setItem("seeded","1")}},raw??null);
    const page=await ctx.newPage(),problems=[];
    page.on("pageerror",e=>problems.push(e.message));page.on("dialog",d=>d.dismiss());
    if(install)await page.clock.install({time:new Date(time)});else await page.clock.setFixedTime(new Date(time));
    await page.goto(srv.url+"index.html");await page.waitForSelector("#nav button");
    return{ctx,page,problems}}
  const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")));
  const tab=(p,t)=>p.click(`#nav button[data-go="${t}"]`);
  const quick=async(p,meal,name,kcal)=>{await p.click(`[data-add="${meal}"]`);await p.click('#aMode [data-m="quick"]');await p.fill("#qN",name);await p.fill("#qK",String(kcal));await p.click("#qGo")};
  try{
    await t.test("after midnight, the Food tab moves to the new day",async()=>{
      const{ctx,page,problems}=await open(null,"2026-12-16T23:50:00+02:00",true);
      try{await tab(page,"food");await page.clock.fastForward("00:20:00");
        await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
        assert.match(await page.locator("#dDate").innerText(),/Today · 17 December/);
        await quick(page,"Breakfast","eggs",300);
        assert.equal((await S(page)).log[0].date,"2026-12-17");assert.deepEqual(problems,[])}finally{await ctx.close()}});
    await t.test("a day picked on purpose stays after midnight",async()=>{
      const{ctx,page}=await open(null,"2026-12-16T23:50:00+02:00",true);
      try{await page.click("#prev");await page.clock.fastForward("00:20:00");
        await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
        assert.match(await page.locator("#dDate").innerText(),/^15 December/)}finally{await ctx.close()}});
    await t.test("meal totals show 0, not NaN, for entries without numbers",async()=>{
      const raw=JSON.stringify({log:[{id:"a",date:"2026-12-15",meal:"Lunch",name:"no macros"},{id:"b",date:"2026-12-15",meal:"Lunch",name:"s",kcal:"lots"}]});
      const{ctx,page}=await open(raw,"2026-12-15T12:00:00+02:00");
      try{await tab(page,"food");const txt=await page.locator("#diary").innerText();assert.doesNotMatch(txt,/NaN/)}finally{await ctx.close()}});
    await t.test("quick add refuses negative calories",async()=>{
      const{ctx,page}=await open(null,"2026-12-16T12:00:00+02:00");
      try{await tab(page,"food");await quick(page,"Snacks","neg",-500);assert.equal(((await S(page))||{log:[]}).log.length,0)}finally{await ctx.close()}});
    await t.test("Done can be unticked after logging a set",async()=>{
      const{ctx,page}=await open(null,"2026-12-16T12:00:00+02:00");
      try{await tab(page,"train");await page.click('[data-tg="A"]');await page.locator('select[data-f="reps"]').first().selectOption("10");
        assert.equal(await page.locator(".dn").isChecked(),true);
        await page.locator(".dn").uncheck();
        const w=Object.values((await S(page)).works).find(w=>w.kind==="A");assert.equal(w.done,false);assert.ok(w.sets);
        await page.locator('select[data-f="reps"]').nth(1).selectOption("9");
        assert.equal(await page.locator(".dn").isChecked(),false,"stays unticked while you log more")}finally{await ctx.close()}});
    await t.test("Restore brings back My kitchen, and the same file can be picked again",async()=>{
      const seed=seedBackup("2026-12-16");seed.kitchen={items:[{name:"eggs",qty:"10",place:"Fridge"}],at:Date.parse("2026-12-16T10:00:00Z")};
      const buf=Buffer.from(JSON.stringify({app:"fuel-train",version:2,...seed}));
      const{ctx,page,problems}=await open(null,"2026-12-16T12:00:00+02:00");
      try{await tab(page,"more");
        await page.setInputFiles("#imp",{name:"b.json",mimeType:"application/json",buffer:buf});
        await page.waitForFunction(()=>JSON.parse(localStorage.getItem("fueltrain-v1")||"{}").log?.length>0);
        assert.deepEqual((await S(page)).kitchen,seed.kitchen);
        assert.equal(await page.evaluate(()=>document.getElementById("imp").value),"");assert.deepEqual(problems,[])}finally{await ctx.close()}});
  }finally{await browser.close();await srv.close()}
});
