// Bug check 23 Dec 2026: the question you type to the coach is never lost, the coach hears about every change to the log, editing a food needs a
// real amount, and text in place of numbers in a hand-edited backup can't break a tab. Claude is simulated; no request leaves the machine.
"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const{serve,playwright}=require("./helpers/browser.js");
const{seedBackup}=require("./helpers/seed.js");
const pw=playwright(),skip=pw?false:"Playwright is not installed (npm i)";
const TODAY="2026-12-16",NOW=new Date(TODAY+"T12:00:00+02:00");

test("coach box, edited amounts and odd backups",{skip},async t=>{
  const srv=await serve(),browsers=[];
  for(const n of["chromium","webkit"]){try{browsers.push([n,await pw[n].launch()])}catch(e){if(n==="chromium")throw e}}
  // ai.hold: answers wait until release() is called; ai.off: no signal
  async function open(browser,change){
    const ctx=await browser.newContext({...pw.devices["iPhone 13"],viewport:{width:390,height:844},timezoneId:"Asia/Jerusalem",locale:"en-GB",serviceWorkers:"block"});
    const ai={sent:[],hold:false,off:false,wait:[],release(){this.hold=false;this.wait.splice(0).forEach(f=>f())}};
    await ctx.route(u=>!u.href.startsWith(srv.url),async r=>{if(!/api\.anthropic\.com/.test(r.request().url())||ai.off)return r.abort();
      if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*"}});
      ai.sent.push(r.request().postDataJSON());const n=ai.sent.length;if(ai.hold)await new Promise(ok=>ai.wait.push(ok));
      if(ai.off)return r.abort();
      return r.fulfill({headers:{"access-control-allow-origin":"*"},json:{stop_reason:"end_turn",usage:{input_tokens:1,output_tokens:1},content:[{type:"text",text:`Answer ${n}\n- one\n- two\n- three\n- four`}]}})});
    const s=seedBackup(TODAY);
    s.log.push({id:"bar",date:TODAY,meal:"Snacks",name:"Protein bar",foodId:"my-protein-bar",qty:1,qtyTxt:"1 bar",src:"label",ts:9,kcal:200,p:20,c:18,f:7,fib:3});
    if(change)change(s);
    await ctx.addInitScript(x=>{localStorage.setItem("fueltrain-claude-key","sk-ant-test");if(!sessionStorage.getItem("seeded")){localStorage.setItem("fueltrain-v1",x);sessionStorage.setItem("seeded","1")}},JSON.stringify(s));
    const page=await ctx.newPage(),problems=[];await page.clock.setFixedTime(NOW);
    page.on("pageerror",e=>problems.push(e.message));page.on("dialog",d=>{problems.push(d.message());d.dismiss()});
    await page.goto(srv.url+"index.html");await page.waitForSelector("#nav button");
    return{ctx,page,problems,ai}}
  const go=(p,x)=>p.click(`#nav button[data-go="${x}"]`),S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem("fueltrain-v1")));
  const waitFor=async f=>{for(let i=0;i<200;i++){if(await f())return;await new Promise(r=>setTimeout(r,20))}assert.fail("timed out: "+f)};
  const ask=async(p,ai,q)=>{const n=ai.sent.length;await p.fill("#coQ",q);await p.click("#coGo");await waitFor(()=>ai.sent.length>n);await p.waitForFunction(()=>!document.querySelector("#coChat .spin"));return ai.sent.at(-1).messages.at(-1).content};
  const bar=p=>p.locator("#diary button.ent",{hasText:"Protein bar"}).click();
  try{for(const[bn,browser]of browsers){
    const it=(name,change,fn)=>t.test(`${bn}: ${name}`,async()=>{const o=await open(browser,change);try{await fn(o);assert.deepEqual(o.problems,[])}finally{o.ai.release();await o.ctx.close()}});

    await it("typing goes on while the review arrives",null,async({page,ai})=>{
      ai.hold=true;await go(page,"coach");await waitFor(()=>ai.sent.length===1);
      await page.click("#coQ");await page.keyboard.type("my calf hurts");await page.waitForTimeout(500);for(let i=0;i<5;i++)await page.keyboard.press("ArrowLeft");
      const top=()=>page.evaluate(()=>Math.round(document.getElementById("coQ").getBoundingClientRect().top)),y=await top();
      ai.release();await page.waitForSelector("#coTop .review ul");
      assert.ok(Math.abs(await top()-y)<=2,"the box stays where it was on the screen");
      await page.keyboard.type("X");assert.equal(await page.inputValue("#coQ"),"my calf Xhurts","same text, same cursor");});

    await it("a check-in note goes on while the review arrives",null,async({page,ai})=>{
      ai.hold=true;await go(page,"coach");await waitFor(()=>ai.sent.length===1);
      await page.evaluate(()=>{document.querySelector(".ckmore").open=true});await page.click("#ckNote");await page.keyboard.type("slept ");await page.waitForTimeout(500); // the header folds first
      const top=()=>page.evaluate(()=>Math.round(document.getElementById("ckNote").getBoundingClientRect().top)),y=await top();
      ai.release();await page.waitForSelector("#coTop .review ul");assert.ok(Math.abs(await top()-y)<=2);
      await page.keyboard.type("badly");assert.equal((await S(page)).checks[TODAY].note,"slept badly")});

    await it("no signal: the question comes back, above what was typed since",null,async({page,ai})=>{
      await go(page,"coach");await page.waitForSelector("#coTop .review ul");
      ai.hold=true;await page.fill("#coQ","first question");await page.click("#coGo");await waitFor(()=>ai.sent.length===2);
      assert.equal(await page.inputValue("#coQ"),"","the box is free for the next one");
      await page.fill("#coQ","second");await go(page,"food");
      ai.off=true;ai.release();await waitFor(async()=>/first/.test(await page.inputValue("#coQ")));
      await go(page,"coach");assert.equal(await page.inputValue("#coQ"),"first question\nsecond");
      assert.equal(await page.locator("#coChat .u").count(),0);assert.equal((await S(page)).chat,null);
      await page.reload();await page.waitForSelector("#nav button");ai.off=false;await go(page,"coach");
      assert.equal(await page.inputValue("#coQ"),"first question\nsecond","a reload keeps it too");
      await page.click("#coGo");await page.waitForSelector("#coChat .a ul");assert.equal(await page.inputValue("#coQ"),"")});

    await it("clearing the chat while Claude answers",null,async({page,ai})=>{
      await go(page,"coach");await page.waitForSelector("#coTop .review ul");
      ai.hold=true;await page.fill("#coQ","hello");await page.click("#coGo");await waitFor(()=>ai.sent.length===2);
      await page.click("#coNew");ai.release();await page.waitForFunction(()=>!document.querySelector("#coChat .spin"));
      assert.equal((await S(page)).chat,null);assert.equal(await page.inputValue("#coQ"),"")});

    await it("the coach is told about an edit, an injection, a waist and a delete, and only then",null,async({page,ai})=>{
      await go(page,"coach");await page.waitForSelector("#coTop .review ul");await ask(page,ai,"one");
      assert.equal(await ask(page,ai,"two"),"two","nothing changed: only the question is sent");
      assert.match(await page.innerText("#coTop"),/Based on your logs/);
      await go(page,"food");await bar(page);await page.fill("#eQ","2");await page.click("#eGo");await go(page,"coach");
      assert.match(await page.innerText("#coTop"),/log has changed since this review/);
      assert.match(await ask(page,ai,"three"),/^MY LOG HAS CHANGED[\s\S]*Protein bar \([^)]*400 kcal/);
      await page.click("#mjLog");await page.click("#mjGo");assert.match(await ask(page,ai,"four"),/^MY LOG HAS CHANGED[\s\S]*## Wednesday[\s\S]*Mounjaro injection 5 mg/);
      await go(page,"train");await page.fill("#waist","99");await page.click("#saveBody");await go(page,"coach");
      assert.match(await ask(page,ai,"five"),/^MY LOG HAS CHANGED[\s\S]*waist 99 cm/);
      await go(page,"food");await bar(page);await page.click("#eDel");await page.click(".toast.ut button");await go(page,"coach");
      assert.equal(await ask(page,ai,"six"),"six","deleted and undone: nothing changed");
      await go(page,"food");await bar(page);await page.click("#eDel");await go(page,"coach");
      assert.match(await ask(page,ai,"seven"),/^MY LOG HAS CHANGED/)});

    await it("a review from before the update is not called out of date",s=>{s.review={d:TODAY,sig:"[[[1]]]",text:"Old review",at:+NOW}},async({page})=>{
      await go(page,"coach");assert.match(await page.innerText("#coTop"),/Old review[\s\S]*Based on your logs/)});

    await it("editing a food needs an amount above 0, and a broken one can be put right",s=>{
      s.log.push({id:"zero",date:TODAY,meal:"Lunch",name:"Zero bar",foodId:"my-protein-bar",qty:0,qtyTxt:"0 bar",mult:2,base:{kcal:0,p:0,c:0,f:0,fib:0},qtyBase:"0 bar",src:"label",ts:9,kcal:0,p:0,c:0,f:0,fib:0});
      s.log.push({id:"soup",date:TODAY,meal:"Lunch",name:"Soup",qtyTxt:"0 portions",qtyBase:"1 portion",mult:0,base:{kcal:300,p:10,c:30,f:10,fib:5},src:"est",ts:9,kcal:0,p:0,c:0,f:0,fib:0});
      s.log.push({id:"mix",date:TODAY,meal:"Lunch",name:"Mix",qtyTxt:"1 portion",items:[["my-protein-bar",1]],src:"mix",ts:9,kcal:200,p:20,c:18,f:7,fib:3});
      s.log.push({id:"gone",date:TODAY,meal:"Lunch",name:"Old stew",qtyTxt:"1 portion",items:[["deleted-food",1]],src:"mix",ts:9,kcal:450,p:20,c:18,f:7,fib:3});},async({page})=>{
      const before=(await S(page)).log,entry=async id=>(await S(page)).log.find(e=>e.id===id),ent=n=>page.locator("#diary button.ent",{hasText:n}).click();
      await go(page,"food");await bar(page);
      for(const v of["-3","0",""]){await page.fill("#eQ",v);await page.click("#eGo");assert.ok(await page.locator("#eGo").isVisible(),"stays open for "+JSON.stringify(v))}
      assert.ok(await page.evaluate(()=>{const z=q=>+getComputedStyle([...document.querySelectorAll(q)].at(-1)).zIndex;return z(".toast")>z(".sheet")}),"the message shows in front of the sheet");
      await page.click(".sheet [data-close]");
      await ent("Mix");await page.fill("#eX","-1");await page.click("#eGo");await page.fill("#eX","1");await page.fill('#eiI [data-j="0"]',"");await page.click("#eGo");
      await page.click('#eiI [data-rm="0"]');await page.click("#eGo");assert.ok(await page.locator("#eGo").isVisible());
      await page.click(".sheet [data-close]");assert.deepEqual((await S(page)).log,before,"nothing was changed");
      await ent("Zero bar");assert.equal(await page.inputValue("#eQ"),"");await page.fill("#eQ","1.5");await page.click("#eGo");{const z=await entry("zero");assert.equal(z.kcal,300);assert.equal(z.base,undefined);assert.equal(z.mult,undefined)}
      await ent("Old stew");await page.selectOption("#eM","Dinner");await page.click("#eGo");{const g=await entry("gone");assert.equal(g.meal,"Dinner");assert.equal(g.kcal,450);assert.deepEqual(g.items,[["deleted-food",1]])}
      await ent("Soup");await page.click("#eGo");assert.equal((await entry("soup")).kcal,300)});

    await it("text in place of sets, weight, waist, steps and check-ins opens every tab",s=>{
      s.works[TODAY+"_A"]={date:TODAY,kind:"A",done:true,minutes:50,sets:{"Lat pulldown":"x","Seated cable row":[null,"y",{kg:"32.5",reps:"12"}]}};
      s.works["2026-12-15_B"]={date:"2026-12-15",kind:"B",done:true,sets:"many"};
      s.body["2026-12-15"]="heavy";s.body["2026-12-14"]="95.5";s.body.someday=90;s.waist["2026-12-15"]={};s.days["2026-12-15"]={steps:"lots"};
      s.checks["2026-12-15"]="fine";s.checks[TODAY]={energy:"4",side:"Nausea"}},async({page})=>{
      for(const x of["food","train","coach","trends","more","today"]){await go(page,x);if(x==="train")await page.click('[data-tg="A"]');
        assert.doesNotMatch(await page.innerText(`section[data-tab="${x}"]`),/NaN|undefined/,x)}
      await go(page,"train");await page.fill("#steps","5000");await page.click("#saveBody"); // saves the repaired data
      const o=await S(page);assert.deepEqual(o.works[TODAY+"_A"].sets,{"Seated cable row":[{kg:32.5,reps:12}]});assert.equal(o.body["2026-12-14"],95.5);
      assert.equal(o.bad["body.2026-12-15"],"heavy");assert.equal(o.bad["sets."+TODAY+"_A.Lat pulldown"],"x");assert.equal(o.bad["sets.2026-12-15_B"],"many")});
  }}finally{for(const[,b]of browsers)await b.close();await srv.close()}
});

test("the folding header settles: the page never keeps jumping by itself",{skip},async()=>{
  const srv=await serve(),b=await pw.chromium.launch();
  try{const p=await(await b.newContext({...pw.devices["iPhone 13"],viewport:{width:390,height:664},serviceWorkers:"block"})).newPage();
    await p.addInitScript(x=>localStorage.setItem("fueltrain-v1",x),JSON.stringify(seedBackup(TODAY)));
    await p.clock.setFixedTime(NOW);await p.goto(srv.url+"index.html");await p.click('#nav button[data-go="coach"]');
    for(const y of[41,47,48,49,60,75]){
      const seen=await p.evaluate(async y=>{const fr=()=>new Promise(r=>requestAnimationFrame(r)),wait=ms=>new Promise(r=>setTimeout(r,ms));scrollTo(0,0);await wait(400);scrollTo(0,y);await wait(600);
        const s=new Set();for(let i=0;i<30;i++){await fr();s.add(Math.round(scrollY)+"/"+Math.round(document.querySelector("header").offsetHeight))}return[...s]},y);
      assert.equal(seen.length,1,"scrolled to "+y+": "+seen.join(" "))}
  }finally{await b.close();await srv.close()}
});
