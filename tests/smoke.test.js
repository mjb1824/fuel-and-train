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
const RESTORED=["log","works","barcodes","days","body","shop","waist","checks","shopx","planx","planw","workx","workw","mj","adj","goal","foods","favs"];

async function launchAll(){const out=[];if(!pw)return out;
  for(const name of["chromium","webkit"]){try{out.push([name,await pw[name].launch()])}catch(e){if(name==="chromium")throw e}}
  return out}

async function open(browser,base,{raw,dark=false}={}){
  const ctx=await browser.newContext({...pw.devices["iPhone 13"],viewport:{width:390,height:844},timezoneId:"Asia/Jerusalem",locale:"en-GB",colorScheme:dark?"dark":"light",serviceWorkers:"block",acceptDownloads:true});
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort()); // nothing leaves the machine: no Worker, no Claude, no Open Food Facts
  await ctx.addInitScript(raw=>{if(raw!==null&&!sessionStorage.getItem("seeded")){localStorage.setItem("fueltrain-v1",raw);sessionStorage.setItem("seeded","1")}
    try{Object.defineProperty(navigator,"canShare",{value:undefined})}catch(e){}},raw??null);
  const page=await ctx.newPage(),problems=[];
  await page.clock.setFixedTime(NOW);
  page.on("pageerror",e=>problems.push("pageerror: "+e.message));
  page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource|ERR_FAILED|net::|Viewport argument key/.test(m.text()))problems.push("console: "+m.text())});
  page.on("dialog",d=>d.dismiss());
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
    }
  }finally{for(const[,b]of browsers)await b.close();await srv.close()}
});
