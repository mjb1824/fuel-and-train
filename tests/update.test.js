// The service worker and the Claude calls, in Chromium: the app opens from the phone without the network, moves to a new
// release by itself (but not while you're typing), and the coach chat sends the right messages. No request leaves the machine.
"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),http=require("http"),fs=require("fs"),path=require("path");
const{playwright,ROOT}=require("./helpers/browser.js");
const{seedBackup}=require("./helpers/seed.js");
const pw=playwright(),skip=pw?false:"Playwright is not installed (npm i)";
const TYPES={".html":"text/html",".js":"text/javascript",".png":"image/png",".webmanifest":"application/manifest+json"};
const read=f=>fs.readFileSync(path.join(ROOT,f),"utf8");
const VER=read("sw.js").match(/const V="ft-v(\d+)"/)[1];

test("one version number everywhere: a release with an old one would never reach the phone",()=>{
  const h=read("index.html");
  for(const f of["data","quotes","app"])assert.ok(h.includes(`${f}.js?v=${VER}"`),f+".js?v= matches sw.js");
  assert.ok(h.includes(`Version ${VER} `),"More > App version matches sw.js");
});
test("every file the page loads is kept on the phone",()=>{
  const files=read("sw.js");for(const m of read("index.html").matchAll(/(?:src|href)="([\w./-]+?)(?:\?[^"]*)?"/g))assert.ok(files.includes(`"${m[1]}"`),m[1]);
});

// A server that can be switched off, and that can publish a "next release".
async function site(){const st={up:true,next:false};
  const srv=http.createServer((q,r)=>{if(!st.up)return q.socket.destroy();let f=new URL(q.url,"http://x").pathname;if(f==="/")f="/index.html";
    fs.readFile(path.join(ROOT,path.normalize(f)),(e,b)=>{if(e){r.writeHead(404);return r.end()}
      if(st.next&&/index\.html|sw\.js/.test(f))b=Buffer.from(b.toString("utf8").replaceAll("ft-v"+VER,"ft-vNEXT").replaceAll("Version "+VER+" ","Version NEXT "));
      r.writeHead(200,{"content-type":TYPES[path.extname(f)]||"text/plain","cache-control":"max-age=600"});r.end(b)})});
  await new Promise(ok=>srv.listen(0,"127.0.0.1",ok));
  return{st,url:"http://127.0.0.1:"+srv.address().port+"/",close:()=>{srv.closeAllConnections();srv.close()}}}
const ready=p=>p.evaluate(async()=>{await navigator.serviceWorker.ready;while(!navigator.serviceWorker.controller)await new Promise(r=>setTimeout(r,20))});
const version=p=>p.evaluate(()=>document.body.textContent.match(/Version (\w+) /)[1]);

test("opens without the network, then moves to a new release by itself",{skip},async()=>{
  const s=await site(),b=await pw.chromium.launch();
  try{const ctx=await b.newContext({...pw.devices["iPhone 13"]});await ctx.route(u=>!u.href.startsWith(s.url),r=>r.abort());
    let p=await ctx.newPage(),loads=0;p.on("load",()=>loads++);
    await p.goto(s.url);await ready(p);await p.waitForTimeout(300);assert.equal(loads,1,"no extra reload on the very first visit");await p.close();
    s.st.up=false;p=await ctx.newPage();await p.goto(s.url+"?d=2026-12-10");
    assert.match(await p.textContent("#dDate"),/10 December/);assert.equal(await version(p),VER);await p.close();
    s.st.up=true;s.st.next=true;p=await ctx.newPage();await p.goto(s.url);
    await p.click('#nav button[data-go="train"]');await p.fill("#weight","91.5"); // typing: must not be interrupted
    await p.waitForFunction(async()=>(await caches.keys()).includes("ft-vNEXT"));await p.waitForTimeout(3500);
    assert.equal(await version(p),VER);assert.equal(await p.inputValue("#weight"),"91.5");
    await p.click("#saveBody");
    await p.waitForFunction(()=>/Version NEXT /.test(document.body.textContent),null,{timeout:10000});
    assert.ok(await p.evaluate(()=>document.querySelector('section[data-tab="train"]').classList.contains("on")),"back on the same tab");
    assert.equal(await p.inputValue("#weight"),"91.5","saved weight is there");
    assert.deepEqual(await p.evaluate(()=>caches.keys()),["ft-vNEXT"]);
  }finally{await b.close();s.close()}
});

test("coach: Opus 5.6, plain earlier answers, and a newer log when something changed",{skip},async()=>{
  const s=await site(),b=await pw.chromium.launch();
  try{const ctx=await b.newContext({...pw.devices["iPhone 13"],serviceWorkers:"block"}),sent=[];let stop="end_turn";
    await ctx.route(u=>!u.href.startsWith(s.url),r=>{if(!/api\.anthropic\.com/.test(r.request().url()))return r.abort();
      sent.push(r.request().postDataJSON());
      return r.fulfill({json:{stop_reason:stop,usage:{input_tokens:1,output_tokens:1},content:[{type:"thinking",thinking:"",signature:"x"},{type:"text",text:"Answer "+sent.length}]}})});
    const today=new Date(),d=today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0")+"-"+String(today.getDate()).padStart(2,"0");
    const seed={...seedBackup(d),foodModel:"claude-opus-5-5",
      chat:{msgs:[{role:"user",content:"OLD LOG"},{role:"assistant",content:[{type:"thinking",thinking:"",signature:"old"},{type:"text",text:"Old answer"}]}],view:[{role:"user",text:"hi"},{role:"assistant",text:"Old answer"}]}};
    await ctx.addInitScript(x=>{localStorage.setItem("fueltrain-v1",x);localStorage.setItem("fueltrain-claude-key","sk-ant-test")},JSON.stringify(seed));
    const p=await ctx.newPage();await p.goto(s.url);await p.click('#nav button[data-go="coach"]');await p.waitForSelector(".review ul,.review p");
    const ask=async q=>{const n=sent.length;await p.fill("#coQ",q);await p.click("#coGo");await p.waitForFunction(()=>!document.querySelector("#coChat .spin"));assert.equal(sent.length,n+1);return sent.at(-1)};
    const one=await ask("one");
    assert.equal(one.model,"claude-opus-5-6");
    assert.ok(!JSON.stringify(one.messages).includes("thinking"));
    assert.equal(one.messages[1].content,"Old answer");
    assert.match(one.messages.at(-1).content,/^MY LOG HAS CHANGED/); // a chat from before: today's log goes along
    assert.equal((await ask("two")).messages.at(-1).content,"two"); // nothing new since: just the question
    await p.click('#nav button[data-go="train"]');await p.fill("#weight","90");await p.click("#saveBody");await p.click('#nav button[data-go="coach"]');
    const three=await ask("three");assert.match(three.messages.at(-1).content,/^MY LOG HAS CHANGED[\s\S]*weight 90 kg[\s\S]*WHAT I SAY: three$/);
    assert.equal(three.messages.length,7);
    await p.click('#nav button[data-go="more"]');assert.equal(await p.inputValue("#foodModel"),"claude-opus-5-6"); // the old Opus choice is kept
    assert.match(await p.textContent("#aiCard"),/Coach: Claude Opus 5\.6/);
    stop="schema_enforcement_failed";await p.click("#fab");await p.fill("#lgT","two eggs");await p.click("#lgGo");
    await p.waitForFunction(()=>[...document.querySelectorAll(".toast")].some(t=>/could not be read/.test(t.textContent)));
    assert.equal(sent.at(-1).model,"claude-opus-5-6");assert.ok(sent.at(-1).output_config.format);
  }finally{await b.close();s.close()}
});
