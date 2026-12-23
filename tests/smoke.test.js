// iPhone-size smoke test: every tab opens with empty, realistic and damaged data, with no errors;
// export + restore keeps everything. Runs in Chromium, and WebKit too when it is installed.
// Screenshots: FT_SHOTS=some/folder npm test
"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path");
const{serve,playwright}=require("./helpers/browser.js");
const{seedBackup,CORRUPT}=require("./helpers/seed.js");

const pw=playwright();
const TODAY="2026-12-16",NOW=new Date(TODAY+"T12:00:00+02:00");
const TABS=["today","food","train","coach","trends","more"];
const SHOTS=process.env.FT_SHOTS;
// Keys the Restore button brings back (see $("imp").onchange in app.js).
const RESTORED=["log","works","barcodes","days","body","shop","waist","checks","shopx","planx","planw","workx","workw","mj","adj","goal","foods","favs","recent","ai","foodModel"];

async function launchAll(){const out=[];if(!pw)return out;
  for(const name of["chromium","webkit"]){try{out.push([name,await pw[name].launch()])}catch(e){if(name==="chromium")throw e}}
  return out}

async function open(browser,base,{raw,dark=false,before}={}){
  const ctx=await browser.newContext({...pw.devices["iPhone 13"],viewport:{width:390,height:844},timezoneId:"Asia/Jerusalem",locale:"en-GB",colorScheme:dark?"dark":"light",serviceWorkers:"block",acceptDownloads:true});
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort()); // nothing leaves the machine: no Worker, no Claude, no Open Food Facts
  await ctx.addInitScript(raw=>{if(raw!==null&&!sessionStorage.getItem("seeded")){localStorage.setItem("fueltrain-v1",raw);sessionStorage.setItem("seeded","1")}
    try{Object.defineProperty(navigator,"canShare",{value:undefined})}catch(e){}},raw??null);
  const page=await ctx.newPage(),problems=[];
  await page.clock.setFixedTime(NOW);
  page.on("pageerror",e=>problems.push("pageerror: "+e.message));
  page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource|ERR_FAILED|net::|Viewport argument key/.test(m.text()))problems.push("console: "+m.text())});
  page.on("dialog",d=>page.answer===true?d.accept():d.dismiss());
  if(before){await page.goto(base+"manifest.webmanifest");await page.evaluate(before)}
  await page.goto(base+"index.html");
  await page.waitForSelector("#nav button");
  return{ctx,page,problems}}

async function visitTabs(page,label){
  const bad=[]; // collect every problem, so one run shows them all
  for(const t of TABS){
    await page.click(`#nav button[data-go="${t}"]`);
    await page.waitForTimeout(150);
    const r=await page.evaluate(t=>{const s=document.querySelector(`section[data-tab="${t}"]`);const nav=document.getElementById("nav").getBoundingClientRect();
      const wideEl=[...s.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest("[style*=overflow],table")).slice(0,3).map(e=>e.tagName.toLowerCase()+(e.className?"."+String(e.className).split(" ")[0]:"")+" '"+(e.innerText||"").slice(0,30)+"'");
      return{on:s.classList.contains("on"),text:s.innerText.trim().length,wide:document.documentElement.scrollWidth-innerWidth,wideEl,navBottom:Math.round(nav.bottom),vh:innerHeight}},t);
    if(!r.on)bad.push(`${t} tab not shown`);
    if(r.text<=20)bad.push(`${t} tab is empty`);
    if(r.wide>1)bad.push(`${t} tab is ${r.wide}px wider than the screen: ${r.wideEl.join(", ")}`);
    if(!(r.navBottom<=r.vh&&r.navBottom>=r.vh-2))bad.push(`${t}: tab bar not at the bottom (${r.navBottom} of ${r.vh})`);
    if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,`${label}-${t}.png`),fullPage:true})}
  }
  assert.deepEqual(bad,[],label);
}

test("iPhone smoke test",{skip:pw?false:"Playwright is not installed (npm i)"},async t=>{
  const srv=await serve(),browsers=await launchAll();
  try{
    for(const[bn,browser]of browsers){
      const cases=[["empty",null],["seeded",JSON.stringify(seedBackup(TODAY))],["seeded-dark",JSON.stringify(seedBackup(TODAY)),true],
        ...Object.entries(CORRUPT).map(([k,v])=>["damaged-"+k,v])];
      for(const[name,raw,dark]of cases)await t.test(`${bn}: ${name}`,async()=>{
        const{ctx,page,problems}=await open(browser,srv.url,{raw,dark});
        try{await visitTabs(page,`${bn}-${name}`);assert.deepEqual(problems,[])}finally{await ctx.close()}});

      await t.test(`${bn}: export then restore on an empty phone keeps everything`,async()=>{
        const seed=seedBackup(TODAY);
        const a=await open(browser,srv.url,{raw:JSON.stringify(seed)});let buf;
        try{await a.page.click('#nav button[data-go="more"]');
          const[dl]=await Promise.all([a.page.waitForEvent("download"),a.page.click("#exp")]);
          buf=fs.readFileSync(await dl.path());assert.deepEqual(a.problems,[])}finally{await a.ctx.close()}
        const j=JSON.parse(buf.toString("utf8"));
        assert.equal(j.app,"fuel-train");
        const b=await open(browser,srv.url);
        try{await b.page.click('#nav button[data-go="more"]');
          await b.page.setInputFiles("#imp",{name:"backup.json",mimeType:"application/json",buffer:buf});
          await b.page.waitForFunction(()=>JSON.parse(localStorage.getItem("fueltrain-v1")||"{}").log?.length>0);
          const S=await b.page.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")));
          for(const k of RESTORED)assert.deepEqual(S[k],seed[k],"restored "+k);
          // Restoring the same file twice adds nothing.
          await b.page.setInputFiles("#imp",{name:"backup.json",mimeType:"application/json",buffer:buf});
          await b.page.waitForTimeout(300);
          const S2=await b.page.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")));
          assert.equal(S2.log.length,seed.log.length);
          await visitTabs(b.page,`${bn}-restored`);assert.deepEqual(b.problems,[])}finally{await b.ctx.close()}});

      await t.test(`${bn}: daily snapshot is kept and can be restored and undone`,async()=>{
        const seed=seedBackup(TODAY);
        // An older version of the app already made the database (version 1, photos only), with a photo in it.
        const oldDb=()=>new Promise((ok,no)=>{const r=indexedDB.open("fueltrain",1);r.onupgradeneeded=()=>r.result.createObjectStore("photos",{keyPath:"id"});
          r.onsuccess=()=>{const tx=r.result.transaction("photos","readwrite");tx.objectStore("photos").put({id:"p1",date:"2026-12-01",url:"data:image/gif;base64,R0lGODlhAQABAAAAACw="});tx.oncomplete=()=>{r.result.close();ok()}};r.onerror=()=>no(r.error)});
        const{ctx,page,problems}=await open(browser,srv.url,{raw:JSON.stringify(seed),before:oldDb});
        const snaps=()=>page.evaluate(()=>new Promise(ok=>{const r=indexedDB.open("fueltrain");r.onsuccess=()=>{const db=r.result;if(!db.objectStoreNames.contains("snaps")){db.close();return ok([])}
          const q=db.transaction("snaps").objectStore("snaps").getAll();q.onsuccess=()=>{db.close();ok(q.result.map(x=>({id:x.id,n:x.n,log:JSON.parse(x.data).log.length,chat:"chat" in JSON.parse(x.data)})))}}}));
        const logLen=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")).log.length);
        try{
          await page.waitForFunction(()=>new Promise(ok=>{const r=indexedDB.open("fueltrain");r.onsuccess=()=>{const db=r.result;const has=db.objectStoreNames.contains("snaps");if(!has){db.close();return ok(false)}const q=db.transaction("snaps").objectStore("snaps").count();q.onsuccess=()=>{db.close();ok(q.result>0)}}}));
          let l=await snaps();
          assert.deepEqual(l,[{id:TODAY,n:seed.log.length,log:seed.log.length,chat:false}]);
          // The old photo survived the database upgrade.
          await page.click('#nav button[data-go="trends"]');await page.waitForSelector("#photos img",{state:"attached"});
          await page.click('#nav button[data-go="more"]');
          await page.waitForFunction(()=>/Daily snapshots: 1 kept/.test(document.getElementById("snapInfo").textContent));
          // Something goes wrong: the log is wiped. Opening the app again the same day keeps the morning snapshot as it was.
          await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem("fueltrain-v1"));s.log=[];localStorage.setItem("fueltrain-v1",JSON.stringify(s))});
          await page.reload();await page.waitForSelector("#nav button");await page.waitForTimeout(400);
          l=await snaps();assert.equal(l.length,1);assert.equal(l[0].log,seed.log.length);
          assert.equal(await logLen(),0);
          if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
          await page.click('#nav button[data-go="more"]');await page.click("#snapsBtn");await page.waitForSelector("[data-snap]");
          if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${bn}-snapshots-sheet.png`)});
          page.answer=true;await page.click('[data-snap="0"]');
          await page.waitForFunction(n=>JSON.parse(localStorage.getItem("fueltrain-v1")).log.length===n,seed.log.length);
          l=await snaps();assert.deepEqual(l.map(x=>[/^undo-\d+$/.test(x.id)?"undo":x.id,x.log]).sort(),[[TODAY,seed.log.length],["undo",0]]);
          const S=await page.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")));
          for(const k of RESTORED)assert.deepEqual(S[k],seed[k],"snapshot restored "+k);
          // Undo goes back to the wiped log.
          await page.click("#snapsBtn");await page.waitForSelector("[data-snap]");
          assert.match(await page.locator('[data-snap="0"]').locator("xpath=..").innerText(),/Before a restore/);
          await page.click('[data-snap="0"]');
          await page.waitForFunction(()=>JSON.parse(localStorage.getItem("fueltrain-v1")).log.length===0);
          // Undoing is itself undoable: the restored log was saved as a second "before a restore" copy.
          l=await snaps();assert.deepEqual(l.filter(x=>x.id.startsWith("undo-")).map(x=>x.log).sort((a,b)=>a-b),[0,seed.log.length]);
          await visitTabs(page,`${bn}-after-undo`);assert.deepEqual(problems,[])}finally{await ctx.close()}});
    }
  }finally{for(const[,b]of browsers)await b.close();await srv.close()}
});
