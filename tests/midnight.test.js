// Finishing something after midnight: what you had open keeps the day you started it, unless the phone was left overnight.
// Also: photos and daily snapshots say why when the phone's database can't open. Chromium, iPhone size, pretend clock.
"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const{serve,playwright}=require("./helpers/browser.js");
const{seedBackup}=require("./helpers/seed.js");
const pw=playwright();

test("midnight while you're logging",{skip:pw?false:"Playwright is not installed (npm i)"},async t=>{
  const srv=await serve(),browser=await pw.chromium.launch();
  async function open(time="2026-12-16T23:50:00+02:00",{raw=null,init,session}={}){
    const ctx=await browser.newContext({...pw.devices["iPhone 13"],viewport:{width:390,height:844},timezoneId:"Asia/Jerusalem",locale:"en-GB",serviceWorkers:"block"});
    await ctx.route(u=>!u.href.startsWith(srv.url),r=>r.abort());
    await ctx.addInitScript(({raw,session})=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");
      if(raw)localStorage.setItem("fueltrain-v1",raw);if(session)sessionStorage.setItem("fueltrain-resume",session)},{raw,session});
    if(init)await ctx.addInitScript(init);
    const page=await ctx.newPage(),problems=[];
    page.on("pageerror",e=>problems.push(e.message));page.on("dialog",d=>d.dismiss());
    await page.clock.install({time:new Date(time)});
    await page.goto(srv.url+"index.html");await page.waitForSelector("#nav button");
    return{ctx,page,problems}}
  const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")));
  const tab=(p,t)=>p.click(`#nav button[data-go="${t}"]`);
  const later=async(p,hms)=>{await p.clock.fastForward(hms);await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")))};
  const date=p=>p.locator("#dDate").innerText();
  const toastText=p=>p.locator(".toast.dy").innerText();
  const fillQuick=async(p,name,kcal)=>{await p.click('#aMode [data-m="quick"]');await p.fill("#qN",name);await p.fill("#qK",String(kcal))};
  const run=(name,opts,fn)=>t.test(name,async()=>{const o=await open(...opts);try{await fn(o.page);assert.deepEqual(o.problems,[])}finally{await o.ctx.close()}});
  try{
    await run("an Add sheet open across midnight saves on the day it was opened, then the app moves on",[],async p=>{
      await tab(p,"food");await p.click('[data-add="Dinner"]');await fillQuick(p,"late dinner",700);
      await later(p,"00:20:00");
      assert.match(await toastText(p),/still on Wednesday,? 16 December/);assert.match(await date(p),/^16 December/);
      assert.equal(await p.inputValue("#qN"),"late dinner");
      await p.click("#qGo");await p.clock.runFor(50);
      assert.equal((await S(p)).log[0].date,"2026-12-16");
      assert.match(await date(p),/Today · 17 December/);assert.match(await toastText(p),/now on Thursday,? 17 December/)});
    await run("several foods in one sheet all go to the day it was opened; Undo still works after",[undefined,{raw:JSON.stringify(seedBackup("2026-12-16"))}],async p=>{
      const n=(await S(p)).log.length;
      await tab(p,"food");await p.click('[data-add="Snacks"]');await later(p,"00:20:00");
      await p.locator("[data-ag]").first().click();await p.clock.runFor(1000);await p.locator("[data-ag]").nth(1).click();
      assert.deepEqual((await S(p)).log.slice(n).map(e=>e.date),["2026-12-16","2026-12-16"]);
      await p.click("#shX");await p.clock.runFor(50);assert.match(await date(p),/Today · 17/);
      await p.click(".toast.ut button");await p.waitForFunction(n=>JSON.parse(localStorage.getItem("fueltrain-v1")).log.length===n,n+1)});
    await run("left overnight: the sheet saves on the new day",[],async p=>{
      await tab(p,"food");await p.click('[data-add="Breakfast"]');await fillQuick(p,"eggs",300);
      await later(p,"07:30:00");assert.match(await date(p),/Today · 17/);assert.match(await toastText(p),/now on Thursday.*Check the day/);
      await p.click("#qGo");assert.equal((await S(p)).log[0].date,"2026-12-17")});
    await run("held after midnight, then left until the morning: moves to the new day",[],async p=>{
      await tab(p,"food");await p.click('[data-add="Dinner"]');await later(p,"00:20:00");assert.match(await date(p),/^16/);
      await later(p,"07:00:00");assert.match(await date(p),/Today · 17/)});
    await run("an open workout keeps its day, set by set, until you leave it",[],async p=>{
      await tab(p,"train");await p.click('[data-tg="A"]');await p.locator('select[data-f="reps"]').first().selectOption("10");
      await later(p,"00:20:00");assert.match(await date(p),/^16/);
      await p.locator('select[data-f="reps"]').nth(1).selectOption("9");
      assert.equal(await p.locator("#restPill").count(),1,"the rest timer still starts");
      const w=(await S(p)).works;assert.deepEqual(Object.keys(w),["2026-12-16_A"]);assert.equal(Object.values(w["2026-12-16_A"].sets)[0].length,2);
      await tab(p,"today");await p.clock.runFor(50);assert.match(await date(p),/Today · 17/)});
    await run("a typed weight isn't wiped at midnight and is saved on its day",[],async p=>{
      await tab(p,"train");await p.fill("#weight","91.5");await later(p,"00:20:00");
      assert.equal(await p.inputValue("#weight"),"91.5");await p.click("#saveBody");await p.clock.runFor(50);
      assert.deepEqual((await S(p)).body,{"2026-12-16":91.5});assert.match(await date(p),/Today · 17/)});
    await run("nothing open: straight to the new day, with no message",[],async p=>{
      await tab(p,"train");await later(p,"00:20:00");assert.match(await date(p),/Today · 17/);assert.equal(await p.locator(".toast.dy").count(),0)});
    await run("the + button suggests Dinner, not Breakfast, while still on yesterday",[],async p=>{
      await p.click("#fab");await later(p,"00:20:00");await p.click('[data-l="search"]');await p.clock.runFor(50);
      assert.equal(await p.inputValue("#aMeal"),"Dinner");assert.match(await date(p),/^16/)});
    await run("a day you picked yourself stays, also with a sheet open",[],async p=>{
      await p.click("#prev");await tab(p,"food");await p.click('[data-add="Lunch"]');await fillQuick(p,"soup",200);await later(p,"00:20:00");
      await p.click("#qGo");await p.clock.runFor(50);assert.equal((await S(p)).log[0].date,"2026-12-15");assert.match(await date(p),/^15/)});
    const at=x=>new Date(x).getTime();
    await run("an app update just after midnight keeps the open workout's day",["2026-12-17T00:10:00+02:00",{session:JSON.stringify({tab:"train",d:"2026-12-16",open:"A",y:0,t:"2026-12-16",u:at("2026-12-17T00:08:00+02:00")})}],async p=>{
      assert.match(await date(p),/^16/);await p.locator('select[data-f="reps"]').first().selectOption("10");
      assert.deepEqual(Object.keys((await S(p)).works),["2026-12-16_A"]);
      await tab(p,"food");await p.clock.runFor(50);assert.match(await date(p),/Today · 17/)});
    await run("an app update after midnight with nothing open moves to the new day",["2026-12-17T00:10:00+02:00",{session:JSON.stringify({tab:"food",d:"2026-12-16",open:null,y:0,t:"2026-12-16",u:at("2026-12-17T00:08:00+02:00")})}],async p=>{
      assert.match(await date(p),/Today · 17/)});

    await run("when the phone can't save, that message stays and nothing claims it was logged",[],async p=>{
      await tab(p,"food");await p.click('[data-add="Dinner"]');await fillQuick(p,"late dinner",700);await later(p,"00:20:00");await p.clock.runFor(5100);
      await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error("full")}});
      await p.click("#qGo");await p.clock.runFor(100);assert.match((await p.locator(".toast").allInnerTexts()).join("|"),/Could not save on this phone/);
      await p.clock.runFor(2500);assert.match(await toastText(p),/now on Thursday/);assert.doesNotMatch(await toastText(p),/just logged/)});
    await run("on screen all through midnight: the app moves by itself, and the rest timer starts",[],async p=>{
      await p.clock.runFor(11*6e4);assert.match(await date(p),/Today · 17/);
      await tab(p,"train");await p.click("#trAdd");await p.click('#awK [data-k="A"]');await p.click("#awGo");
      await p.click('[data-tg="A"]');await p.locator('select[data-f="reps"]').first().selectOption("10");assert.equal(await p.locator("#restPill").count(),1)});
    await run("a typed weight is still kept after typing in a sheet and closing it",[],async p=>{
      await tab(p,"train");await p.fill("#weight","91.5");await p.click("#fab");await p.fill("#lgT","x");await p.click(".sheet [data-close]");
      await later(p,"00:20:00");assert.equal(await p.inputValue("#weight"),"91.5");assert.match(await date(p),/^16/)});
    await run("screen never off, sheet held and left until the morning: the next tap is on the new day",[],async p=>{
      await tab(p,"food");await p.click('[data-add="Dinner"]');await fillQuick(p,"eggs",300);await later(p,"00:20:00");
      await p.clock.fastForward("07:00:00");await p.clock.runFor(61e3);await p.click("#qGo");assert.equal((await S(p)).log[0].date,"2026-12-17")});
    await run("a sheet that closes by itself (Claude failed) lets the app move on",[undefined,{init:()=>{localStorage.setItem("fueltrain-claude-key","sk-ant-test");
      const f=window.fetch;window.fetch=(u,o)=>/anthropic/.test(u)?new Promise((_,no)=>{window.failNow=()=>no(new TypeError("offline"))}):f(u,o)}}],async p=>{
      await p.click("#fab");await p.fill("#lgT","two eggs");await p.click("#lgGo");await later(p,"00:20:00");assert.match(await date(p),/^16/);
      await p.evaluate(()=>window.failNow());await p.clock.runFor(100);assert.match(await date(p),/Today · 17/);
      assert.match((await p.locator(".toast").allInnerTexts()).join("|"),/Could not reach Claude/)});
    await run("a photo picker left behind by a cancel doesn't keep the app on yesterday",[],async p=>{
      await p.evaluate(()=>{const i=document.createElement("input");i.type="file";i.dataset.t=Date.now();document.body.appendChild(i)});
      await later(p,"00:20:00");assert.match(await date(p),/Today · 17/)});

    await run("a progress photo picked after midnight keeps the day you started it",["2026-12-16T23:58:00+02:00"],async p=>{
      await tab(p,"trends");const[fc]=await Promise.all([p.waitForEvent("filechooser"),p.click("#phAdd")]);await later(p,"00:04:00");
      assert.match(await date(p),/^16/);
      await fc.setFiles(require("path").join(__dirname,"..","icon-180.png"));await p.waitForSelector("#photos [data-ph]",{state:"attached"});
      const d=await p.evaluate(()=>new Promise(ok=>{const r=indexedDB.open("fueltrain",2);r.onsuccess=()=>{const q=r.result.transaction("photos").objectStore("photos").getAll();q.onsuccess=()=>{r.result.close();ok(q.result.map(x=>x.date))}}}));
      assert.deepEqual(d,["2026-12-16"])});
    await run("a check-in note is already saved, so it doesn't hold the day",[],async p=>{
      await tab(p,"coach");await p.click(".ckmore summary");await p.fill("#ckNote","tired");await later(p,"00:20:00");
      assert.match(await date(p),/Today · 17/);assert.equal((await S(p)).checks["2026-12-16"].note,"tired")});
    await run("the app keyboard: closing it without typing lets the app move on",[undefined,{init:()=>{localStorage.setItem("fueltrain-vk","1");Object.defineProperty(navigator,"standalone",{value:true})}}],async p=>{
      await tab(p,"train");await p.locator("#weight").tap();await p.waitForSelector("#vk");await later(p,"00:20:00");assert.match(await date(p),/^16/);
      await p.locator('#vk [data-k="done"]').tap();await p.clock.runFor(50);assert.equal(await p.locator("#vk").count(),0);assert.match(await date(p),/Today · 17/)});

    await run("a weight typed on a day you picked isn't wiped at midnight",[],async p=>{
      await p.click("#prev");await tab(p,"train");await p.fill("#weight","91.5");await p.clock.runFor(11*6e4);assert.equal(await p.inputValue("#weight"),"91.5");
      await p.click("#saveBody");assert.deepEqual((await S(p)).body,{"2026-12-15":91.5});assert.match(await date(p),/^15/)});
    await run("a check-in note being typed as midnight passes isn't cut off",["2026-12-16T23:59:30+02:00"],async p=>{
      await tab(p,"coach");await p.click(".ckmore summary");await p.click("#ckNote");await p.keyboard.type("calf hurts ");await p.clock.runFor(9e4);await p.keyboard.type("after padel");
      assert.equal((await S(p)).checks["2026-12-16"].note,"calf hurts after padel")});
    await run("the day arrows go one day at a time after midnight, and a day picked with them stays",[],async p=>{
      await tab(p,"train");await p.click('[data-tg="A"]');await later(p,"00:20:00");
      for(const[b,d]of[["prev",/^15/],["next",/^16/],["next",/Today · 17/]]){await p.click("#"+b);await p.clock.runFor(50);assert.match(await date(p),d)}});
    await run("a check-in tapped across midnight stays on one day",["2026-12-16T23:59:30+02:00"],async p=>{
      await tab(p,"coach");await p.click('[data-k="energy"][data-v="4"]');await p.clock.runFor(9e4);await p.click('[data-k="hunger"][data-v="2"]');
      const c=(await S(p)).checks;assert.equal(c["2026-12-16"].energy,4);assert.equal(c["2026-12-16"].hunger,2);assert.equal(c["2026-12-17"],undefined);
      await p.clock.runFor(4*6e4);assert.match(await date(p),/Today · 17/)});
    await run("a workout added seconds after midnight, before the app has noticed, opens on its day too",["2026-12-16T23:59:30+02:00"],async p=>{
      await tab(p,"train");await p.click("#trAdd");await p.click('#awK [data-k="B"]');await p.clock.runFor(35e3);await p.click("#awGo");await p.clock.runFor(9e4);
      assert.match(await date(p),/^16/);assert.equal(await p.locator('.act.open[data-k="B"]').count(),1)});
    await run("a weight typed and left overnight is still in the box, with a note about the day",[],async p=>{
      await tab(p,"train");await p.fill("#weight","91.5");await later(p,"00:20:00");await later(p,"07:00:00");
      assert.match(await date(p),/Today · 17/);assert.equal(await p.inputValue("#weight"),"91.5");assert.match(await toastText(p),/Check the day before you save/)});
    await run("a box cleared yesterday doesn't blank the new day's value",[undefined,{raw:JSON.stringify({body:{"2026-12-16":95,"2026-12-17":94}})}],async p=>{
      await tab(p,"train");await p.fill("#weight","");await later(p,"07:30:00");assert.equal(await p.inputValue("#weight"),"94")});
    await run("a photo picker left open overnight saves on the new day",[],async p=>{
      await tab(p,"trends");const[fc]=await Promise.all([p.waitForEvent("filechooser"),p.click("#phAdd")]);await later(p,"07:30:00");
      await fc.setFiles(require("path").join(__dirname,"..","icon-180.png"));await p.waitForSelector("#photos [data-ph]",{state:"attached"});
      assert.match(await p.locator("#photos [data-ph]").innerText(),/17/)});
    await run("the app keyboard doesn't keep the app on yesterday after Add",[undefined,{init:()=>{localStorage.setItem("fueltrain-vk","1");Object.defineProperty(navigator,"standalone",{value:true})}}],async p=>{
      await tab(p,"food");await p.click('[data-add="Dinner"]');await fillQuick(p,"late",300);await p.locator("#qP").tap();await p.waitForSelector("#vk");await later(p,"00:20:00");assert.match(await date(p),/^16/);
      await p.evaluate(()=>document.getElementById("qGo").click());await p.clock.runFor(50);assert.equal(await p.locator("#vk").count(),0);assert.match(await date(p),/Today · 17/)});
    await run("Add workout left open overnight saves on the new day",[],async p=>{
      await tab(p,"train");await p.click("#trAdd");await later(p,"07:30:00");assert.match(await toastText(p),/Check the day/);await p.click('#awK [data-k="padel"]');await p.click("#awGo");
      assert.deepEqual(Object.keys((await S(p)).works),["2026-12-17_padel"])});
    await run("Add workout that names yesterday keeps to it, also after the night",[],async p=>{
      await tab(p,"train");await p.click('[data-tg="A"]');await later(p,"00:20:00");await p.click("#trAdd");assert.match(await p.locator(".sheet").innerText(),/16 Dec/);
      await later(p,"07:00:00");await p.click('#awK [data-k="padel"]');await p.click("#awGo");assert.deepEqual(Object.keys((await S(p)).works),["2026-12-16_padel"])});
    await run("a day picked in the first minute after midnight stays",["2026-12-16T23:59:30+02:00"],async p=>{
      await p.click("#prev");await p.clock.runFor(35e3);await p.click("#next");await p.clock.runFor(5*6e4);assert.match(await date(p),/^16/)});
    await run("a key being entered in More survives midnight",["2026-12-16T23:59:30+02:00"],async p=>{
      await tab(p,"more");await p.fill("#aiKey","sk-ant-abc");await p.clock.runFor(5*6e4);assert.equal(await p.inputValue("#aiKey"),"sk-ant-abc")});
    await run("cursor left in a box as midnight passes: says so, and moves on after saving",[],async p=>{
      await tab(p,"food");await p.click('[data-add="Dinner"]');await fillQuick(p,"late",300);await p.clock.runFor(11*6e4);
      assert.match(await date(p),/^16/);await p.click("#qGo");await p.clock.runFor(50);assert.match(await date(p),/Today · 17/);assert.equal((await S(p)).log[0].date,"2026-12-16")});
    await run("a sheet still open at 04:00 moves to the new day and says so",[],async p=>{
      await tab(p,"food");await p.click('[data-add="Dinner"]');await later(p,"02:00:00");await p.click("#aQ");await later(p,"02:15:00");
      assert.match(await date(p),/Today · 17/);assert.match(await toastText(p),/Check the day before you save/)});
    await run("a workout added just after midnight opens on its day for the sets",[],async p=>{
      await tab(p,"train");await p.click("#trAdd");await later(p,"00:20:00");await p.click('#awK [data-k="B"]');await p.click("#awGo");await p.clock.runFor(50);
      assert.match(await date(p),/^16/);await p.locator('select[data-f="reps"]').first().selectOption("10");assert.ok((await S(p)).works["2026-12-16_B"].sets)});
    await run("clearing a saved weight counts as unsaved, and Save removes it from its day",[undefined,{raw:JSON.stringify({body:{"2026-12-16":191.5}})}],async p=>{
      await tab(p,"train");assert.equal(await p.inputValue("#weight"),"191.5");await p.fill("#weight","");await later(p,"00:20:00");await p.click("#saveBody");
      assert.deepEqual((await S(p)).body,{})});
    await run("a workout card left open doesn't hold the day past 04:00, however often you look",[],async p=>{
      await tab(p,"train");await p.click('[data-tg="A"]');
      for(const h of["02:00:00","01:30:00"]){await later(p,h);assert.match(await date(p),/^16/);await p.locator("#acts .actb .note").first().click()}
      await later(p,"01:00:00");assert.match(await date(p),/Today · 17/)});
    await run("typing something and deleting it doesn't hold the day",[],async p=>{
      await tab(p,"train");await p.fill("#weight","9");await p.fill("#weight","");await later(p,"00:20:00");assert.match(await date(p),/Today · 17/)});
    const vk=()=>{localStorage.setItem("fueltrain-vk","1");Object.defineProperty(navigator,"standalone",{value:true})};
    await run("the app keyboard left open overnight on a check-in note: the note stays",[undefined,{init:vk}],async p=>{
      await tab(p,"coach");await p.click(".ckmore summary");await p.locator("#ckNote").tap();await p.waitForSelector("#vk");
      for(const c of"tired")await p.locator(`#vk [data-k="${c}"]`).tap();
      await later(p,"07:30:00");assert.match(await date(p),/Today · 17/);assert.equal(await p.locator("#vk").count(),0);
      const c=(await S(p)).checks;assert.equal(c["2026-12-16"].note,"tired");assert.equal(c["2026-12-17"],undefined)});
    await run("new Apple Health steps don't wipe a typed weight",[undefined,{init:()=>{localStorage.setItem("fueltrain-push",JSON.stringify({id:"x",secret:"y"}));localStorage.setItem("fueltrain-hk",JSON.stringify({key:"k"}));
      const f=window.fetch;window.fetch=(u,o)=>/steps-get/.test(u)&&window.stepsNow?Promise.resolve(new Response(JSON.stringify({steps:{"2026-12-16":window.stepsNow},at:Date.now()}))):f(u,o)}}],async p=>{
      await tab(p,"train");await p.fill("#weight","91.5");await p.evaluate(()=>{window.stepsNow=8123});await later(p,"00:20:00");
      await p.waitForFunction(()=>document.getElementById("steps").value==="8123");assert.equal(await p.inputValue("#weight"),"91.5");
      await p.click("#saveBody");const s=await S(p);assert.equal(s.body["2026-12-16"],91.5);assert.equal(s.days["2026-12-16"].steps,8123);assert.equal(s.days["2026-12-16"].stepsSrc,"health")});

    // The phone's database stays blocked, as when an old copy of the app holds it open.
    const block=()=>{indexedDB.open=()=>{const r={};setTimeout(()=>r.onblocked&&r.onblocked(),0);return r}};
    await run("blocked database: snapshots and photos say why instead of looking empty",[undefined,{init:block,raw:JSON.stringify(seedBackup("2026-12-16"))}],async p=>{
      await tab(p,"more");await p.clock.runFor(3100);
      assert.match(await p.locator("#snapInfo").innerText(),/Another copy of the app is open/);
      await p.click("#snapsBtn");await p.clock.runFor(500);assert.match(await p.locator(".sheet").innerText(),/Opening your snapshots/);
      await p.clock.runFor(3000);assert.equal(await p.locator(".sheet").count(),1);
      const s=await p.locator(".sheet").innerText();assert.match(s,/Another copy of the app is open/);assert.doesNotMatch(s,/No snapshots yet/);
      await p.click(".sheet [data-close]");
      await p.click("#snapsBtn");await p.clock.runFor(500);await p.click("#bzX");await p.clock.runFor(3000);assert.equal(await p.locator(".sheet").count(),0,"Cancel means no sheet later");
      await p.click("#snapsBtn");await p.clock.runFor(500);await p.click("#bzX");await p.click("#snapsBtn");await p.clock.runFor(3600);assert.match(await p.locator(".sheet").innerText(),/Another copy/,"works again right after Cancel");await p.click(".sheet [data-close]");
      await tab(p,"trends");await p.clock.runFor(3100);assert.match(await p.locator("#photos").innerText(),/not lost/);
      await p.click("#phTry");assert.match(await p.locator("#photos").innerText(),/Opening your photos/)});
    await run("screen never off until the morning: the first tap still works, on the new day",[],async p=>{
      await tab(p,"food");await p.clock.fastForward("07:00:00");await p.clock.runFor(61e3);await p.click('[data-add="Breakfast"]');await p.clock.runFor(50);
      assert.match(await date(p),/Today · 17/);await fillQuick(p,"eggs",300);await p.click("#qGo");assert.equal((await S(p)).log[0].date,"2026-12-17")});
    await t.test("really blocked by an old copy: every place says so, and it works once that copy is closed",async()=>{
      const ctx=await browser.newContext({...pw.devices["iPhone 13"],serviceWorkers:"block"});
      try{const old=await ctx.newPage();await old.goto(srv.url+"manifest.webmanifest");
        await old.evaluate(()=>new Promise(ok=>{const r=indexedDB.open("fueltrain",1);r.onupgradeneeded=()=>r.result.createObjectStore("photos",{keyPath:"id"});r.onsuccess=()=>{window.db=r.result;ok()}}));
        const p=await ctx.newPage();await p.addInitScript(raw=>localStorage.setItem("fueltrain-v1",raw),JSON.stringify(seedBackup("2026-12-16")));
        await p.goto(srv.url+"index.html"); // the startup snapshot takes the only "blocked" event
        await tab(p,"trends");await p.waitForFunction(()=>/Another copy/.test(document.querySelector("#photos").textContent),null,{timeout:8000});
        await tab(p,"more");await p.waitForFunction(()=>/Another copy/.test(document.querySelector("#snapInfo").textContent),null,{timeout:8000});
        await p.click("#snapsBtn");await p.waitForFunction(()=>/Another copy/.test(document.querySelector(".sheet")?.textContent||""),null,{timeout:8000});
        await old.close();await p.click(".sheet [data-close]");
        await tab(p,"trends");await p.waitForFunction(()=>/Same spot/.test(document.querySelector("#photos").textContent),null,{timeout:8000})}finally{await ctx.close()}});
  }finally{await browser.close();await srv.close()}
});
