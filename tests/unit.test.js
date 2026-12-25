// Unit tests for the app's maths. Run: npm test (or node --test tests/)
"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const{loadApp}=require("./helpers/load-app.js");
const{seedBackup,CORRUPT,back}=require("./helpers/seed.js");

const empty=(now="2026-12-16",extra={})=>loadApp({now,data:{...extra}});
// Objects from the app live in another realm; compare them as plain JSON.
const plain=x=>JSON.parse(JSON.stringify(x));
const eq=(a,b,m)=>assert.deepEqual(plain(a),plain(b),m);
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<=eps,`${a} is not within ${eps} of ${b}`);

test("app loads without errors on empty, seeded and damaged data",()=>{
  for(const a of[loadApp(),loadApp({data:seedBackup()}),...Object.values(CORRUPT).map(raw=>loadApp({raw}))])
    eq(a.errors.map(e=>e.message),[]);
});

test("damaged data is repaired without losing anything",()=>{
  const a=loadApp({raw:CORRUPT.wrongTypes}),S=a.S();
  assert.ok(Array.isArray(S.log)&&Array.isArray(S.foods)&&Array.isArray(S.favs)&&Array.isArray(S.adj));
  for(const k of["works","days","mj"])assert.equal(Object.prototype.toString.call(S[k]),"[object Object]",k);
  eq(S.bad,{works:[],days:"x",favs:{},mj:[],adj:{},"body.2026-12-10":"abc"});
  const b=loadApp({raw:CORRUPT.badEntries});
  assert.equal(b.S().log.length,3);eq(b.S().bad,{log:[null]});
  eq(b.tot("2026-12-15"),{kcal:0,p:0,c:0,f:0,fib:0}); // "lots" and null count as 0
  for(const raw of[CORRUPT.notJSON,CORRUPT.number,"null","[1,2]"])eq(loadApp({raw}).S().log,[]);
});

test("good data is left exactly as it was",()=>{
  const seed=seedBackup(),a=loadApp({data:seed}),S=a.S();
  for(const k of Object.keys(seed).filter(k=>!["app","version","exportedAt"].includes(k)))eq(S[k],seed[k],k);
  assert.equal(S.bad,undefined);
});

test("dates: local date keys, month and year ends",()=>{
  const a=empty();
  assert.equal(a.iso(new (a.get("Date"))(2026,0,5)),"2026-01-05");
  assert.equal(a.addDays("2026-12-31",1),"2027-01-01");
  assert.equal(a.addDays("2027-03-01",-1),"2027-02-28");
  assert.equal(a.addDays("2028-03-01",-1),"2028-02-29");
  // Daylight-saving changes (Israel 27 Mar 2026 / 25 Oct 2026, US 8 Mar 2027) must not skip or repeat a day.
  for(const d of["2026-03-26","2026-03-27","2026-10-24","2026-10-25","2027-03-07","2027-03-14"]){
    assert.equal(a.addDays(a.addDays(d,1),-1),d);assert.equal(a.addDays(d,7),back(d,-7))}
  assert.equal(a.iso(a.parse("2026-12-16")),"2026-12-16");
});

test("two-week rotation from Sunday 29 Nov 2026",()=>{
  const a=empty(),weekOf=a.get("weekOf"),Dt=a.get("Date");
  const w=s=>weekOf(a.parse(s));
  assert.equal(w("2026-11-29"),0);assert.equal(w("2026-12-05"),0);
  assert.equal(w("2026-12-06"),1);assert.equal(w("2026-12-12"),1);
  assert.equal(w("2026-12-13"),0);assert.equal(w("2026-11-28"),1);assert.equal(w("2026-11-22"),1);assert.equal(w("2026-11-15"),0);
  assert.equal(w("2027-03-21"),0);assert.equal(w("2027-11-07"),1); // after spring and autumn clock changes
  assert.equal(weekOf(new Dt(2026,11,6,23,59)),1); // time of day doesn't matter
  // planFor picks the right side of [week 1, week 2] recipes: Sunday dinner is tray1 then tray2.
  const planFor=a.get("planFor");
  assert.equal(planFor(a.parse("2026-11-29")).meals.find(m=>m.slot==="Dinner").key,"tray1");
  assert.equal(planFor(a.parse("2026-12-06")).meals.find(m=>m.slot==="Dinner").key,"tray2");
});

test("plan data is complete: every recipe, food and workout it names exists",()=>{
  const a=empty(),DAYS=a.get("DAYS"),R=a.get("R"),PROG=a.get("PROG"),BY=a.get("FOOD_BY_ID"),TYPES=a.get("TYPES"),FOODS=a.get("FOODS");
  assert.equal(DAYS.length,7);
  for(const D of DAYS){assert.ok(TYPES[D.t],D.d+" type");
    for(const[slot,r]of D.meals){assert.ok(["Breakfast","Lunch","Dinner","Snacks"].includes(slot),D.d+" "+slot);for(const k of[].concat(r))assert.ok(R[k],D.d+" recipe "+k)}
    for(const[k]of D.acts)assert.ok(PROG[k],D.d+" workout "+k)}
  for(const[k,r]of Object.entries(R)){assert.ok(r.n,k+" name");if(!r.est)for(const[id,q]of r.it){assert.ok(BY[id],k+" uses unknown food "+id);assert.ok(q>0,k+" qty")}}
  const ids=new Set();for(const f of FOODS){assert.ok(!ids.has(f.id),"duplicate food "+f.id);ids.add(f.id);
    for(const m of["kcal","p","c","f"])assert.ok(typeof f[m]==="number"&&f[m]>=0,f.id+" "+m);assert.ok(f.unit==="g"||f.serving||f.unit,f.id+" unit")}
});

test("food and recipe macros",()=>{
  const a=empty(),macrosOf=a.get("macrosOf"),recipeMacros=a.get("recipeMacros");
  const g={unit:"g",kcal:120,p:20,c:5,f:2,fib:1},s={unit:"serving",kcal:200,p:20,c:18,f:7};
  eq(macrosOf(g,250),{kcal:300,p:50,c:12.5,f:5,fib:2.5});
  eq(macrosOf(s,2),{kcal:400,p:40,c:36,f:14,fib:0});
  const by={x:g,y:s};
  eq(recipeMacros({it:[["x",100],["y",1],["gone",50]]},by),{kcal:320,p:40,c:23,f:9,fib:1});
  eq(recipeMacros({est:{kcal:500,p:30,c:40,f:20,fib:5},it:[["x",100]]},by),{kcal:500,p:30,c:40,f:20,fib:5});
  // Every built-in recipe adds up to sensible numbers.
  for(const[k,r]of Object.entries(a.get("R"))){const m=recipeMacros(r);for(const x of["kcal","p","c","f","fib"])assert.ok(Number.isFinite(m[x])&&m[x]>=0,k+" "+x);
    if(m.kcal>0)assert.ok(Math.abs(m.p*4+m.c*4+m.f*9-m.kcal)/m.kcal<0.35,k+": macros don't match calories")}
});

test("day totals",()=>{
  const a=empty("2026-12-16",{log:[
    {id:"1",date:"2026-12-15",kcal:500,p:40,c:50,f:10,fib:5},
    {id:"2",date:"2026-12-15",kcal:"250",p:"20.5",c:30,f:5},
    {id:"3",date:"2026-12-14",kcal:999,p:99,c:99,f:99,fib:9}]});
  eq(a.tot("2026-12-15"),{kcal:750,p:60.5,c:80,f:15,fib:5});
  eq(a.tot("2026-12-13"),{kcal:0,p:0,c:0,f:0,fib:0});
});

test("calorie targets by day type, padel, manual type and adjustments",()=>{
  const a=empty("2026-12-16",{days:{"2026-12-17":{padel:true},"2026-12-18":{type:"rec"}},adj:[{from:"2026-12-20",kcal:-150},{from:"2026-12-27",kcal:0}]});
  const TYPES=a.get("TYPES"),DAYS=a.get("DAYS");
  assert.equal(a.goalOf("2026-12-13"),TYPES[DAYS[0].t][1]); // Sunday from the plan
  assert.equal(a.goalOf("2026-12-16"),TYPES[DAYS[3].t][1]); // Wednesday
  assert.equal(a.dtype("2026-12-17"),"very");assert.equal(a.goalOf("2026-12-17"),TYPES.very[1]);
  assert.equal(a.dtype("2026-12-18"),"rec");
  assert.equal(a.adjOf("2026-12-19"),0);assert.equal(a.adjOf("2026-12-20"),-150);assert.equal(a.adjOf("2026-12-26"),-150);assert.equal(a.adjOf("2026-12-27"),0);
  assert.equal(a.goalOf("2026-12-22"),TYPES[DAYS[2].t][1]-150);
});

test("day-complete rule: only finished days with food count",()=>{
  const a=empty("2026-12-16",{log:[
    {id:"1",date:"2026-12-16",kcal:3000},{id:"2",date:"2026-12-15",kcal:400},{id:"3",date:"2026-12-14",kcal:0,p:0}]});
  assert.equal(a.dayDone("2026-12-16"),false);assert.equal(a.fullDay("2026-12-16"),false); // today is never complete
  assert.equal(a.dayDone("2026-12-15"),true);assert.equal(a.fullDay("2026-12-15"),true);
  assert.equal(a.dayDone("2026-12-14"),true);assert.equal(a.fullDay("2026-12-14"),false); // logged but 0 kcal
  assert.equal(a.dayDone("2026-12-13"),false);assert.equal(a.fullDay("2026-12-13"),false);
  assert.equal(a.dayDone("2026-12-20"),false);
});

test("7-day weight average (trend line)",()=>{
  const a=empty();
  const all=[["2026-12-01",90],["2026-12-03",89],["2026-12-08",88],["2026-12-09","87.5"]];
  near(a.avg7(all,"2026-12-03"),89.5);
  near(a.avg7(all,"2026-12-08"),88.5); // 1 Dec drops out after 7 days
  near(a.avg7(all,"2026-12-09"),(89+88+87.5)/3);
  near(a.avg7(all,"2026-12-10"),(88+87.5)/2); // 3 Dec drops out
  assert.ok(Number.isNaN(a.avg7(all,"2026-11-30")));
});

test("weight trend rate needs 8 weigh-ins over 14 days, then fits a line",()=>{
  const few={};for(let i=0;i<7;i++)few[back("2026-12-16",i*3)]=90;
  assert.match(empty("2026-12-16",{body:few}).weightRate().need,/7 of 8 weigh-ins/);
  const short={};for(let i=0;i<10;i++)short[back("2026-12-16",i)]=90;
  assert.match(empty("2026-12-16",{body:short}).weightRate().need,/9 of 14 days/);
  const body={};for(let i=0;i<=28;i+=2)body[back("2026-12-16",i)]=90-(28-i)*0.1; // exactly -0.7 kg a week
  const w=empty("2026-12-16",{body}).weightRate();near(w.rate,-0.7,1e-9);assert.equal(w.n,15);assert.equal(w.span,28);
  // Only weigh-ins since the last target change count.
  const w2=empty("2026-12-16",{body,adj:[{from:"2026-12-09",kcal:-100}]}).weightRate();assert.ok(w2.need);assert.equal(w2.start,"2026-12-09");
});

test("next-session targets (double progression)",()=>{
  const sets=(kg,...reps)=>reps.map(r=>({kg,reps:r}));
  const mk=(k,n,s)=>empty("2026-12-16",{works:{["2026-12-09_"+k]:{date:"2026-12-09",kind:k,done:true,sets:{[n]:s}}}});
  assert.equal(empty().suggest("A",["Lat pulldown",50,3,10],"2026-12-16").kg,50); // never logged: plan weight
  let g=mk("A","Lat pulldown",sets(50,12,12,12)).suggest("A",["Lat pulldown",50,3,10],"2026-12-16");assert.equal(g.kg,52.5);assert.equal(g.up,true);
  g=mk("A","Lat pulldown",sets(50,12,11,12)).suggest("A",["Lat pulldown",50,3,10],"2026-12-16");assert.equal(g.kg,50);assert.ok(!g.up);
  g=mk("A","DB biceps curl",sets(8,12,12,12)).suggest("A",["DB biceps curl",10,3,10],"2026-12-16");assert.equal(g.kg,9); // light dumbbells: +1 kg
  g=mk("A","DB biceps curl",sets(12,12,12,12)).suggest("A",["DB biceps curl",10,3,10],"2026-12-16");assert.equal(g.kg,14);
  g=mk("B","Seated leg curl",sets(20,12,12,12)).suggest("B",["Seated leg curl",20,3,13],"2026-12-16");assert.equal(g.kg,20); // B needs 15s
  g=mk("B","Seated leg curl",sets(20,15,15,15)).suggest("B",["Seated leg curl",20,3,13],"2026-12-16");assert.equal(g.kg,22.5);
  g=mk("A","Incline DB chest press",sets(20,12,12,12,12)).suggest("A",["Incline DB chest press",20,4,12],"2026-12-16");assert.equal(g.kg,20); // stays at 20 kg
  // A session on the same day doesn't count as "last time".
  g=mk("A","Lat pulldown",sets(50,12,12,12)).suggest("A",["Lat pulldown",50,3,10],"2026-12-09");assert.equal(g.kg,50);
});

test("Mounjaro: next dose is a week after the last one",()=>{
  const a=empty("2026-12-16",{mj:{"2026-12-03":{dose:5},"2026-12-10":{dose:5}}});
  assert.equal(a.mjNext(),"2026-12-17");eq(a.mjDoses().map(x=>x.date),["2026-12-03","2026-12-10"]);
  assert.equal(empty().mjNext(),null);
});

test("seeded month: averages behave",()=>{
  const a=loadApp({data:seedBackup()}),days=[];for(let i=1;i<=28;i++)days.push(back("2026-12-16",i));
  const full=days.filter(a.fullDay);assert.ok(full.length>=20&&full.length<28,"complete days "+full.length);
  const avg=full.reduce((x,d)=>x+a.tot(d).kcal,0)/full.length;assert.ok(avg>1500&&avg<3000,"avg "+avg);
  const w=a.weightRate();assert.ok(w.rate<0&&w.rate>-1,"rate "+w.rate);
});

test("the log grouped by day matches a plain filter after adds, deletes and undo",()=>{
  const app=loadApp({now:"2026-12-16",data:seedBackup("2026-12-16")}),S=app.S();
  const same=()=>{for(const d of["2026-12-16","2026-12-15","2026-12-01","2020-01-01"])assert.equal(JSON.stringify(app.entries(d)),JSON.stringify(S.log.filter(e=>e.date===d)),d)};
  same();const e={id:"n1",date:"2026-12-15",meal:"Lunch",name:"x",kcal:100};
  S.log.push(e);same();S.log=S.log.filter(x=>x!==e);same();S.log.splice(3,0,e);same();
  e.kcal=250;assert.equal(app.entries("2026-12-15").find(x=>x.id==="n1").kcal,250);
});
test("your food model choice survives a new model version",()=>{
  const pick=m=>loadApp({data:{foodModel:m}}).foodModel();
  assert.equal(pick("claude-opus-5-5"),"claude-opus-5-6");assert.equal(pick("claude-sonnet-5-5"),"claude-sonnet-5-6");
  assert.equal(pick("claude-haiku-5-5"),"claude-haiku-5-5");assert.equal(pick(undefined),"claude-haiku-5-5");assert.equal(pick("other"),"claude-haiku-5-5");
});

test("single odd values are set aside so no tab breaks (bug check 17 Dec)",()=>{
  const seed=seedBackup(),d="2026-12-16";
  seed.days[d]={type:"bogus",steps:5000};seed.works[d+"_zumba"]={date:d,kind:"zumba",done:true};
  seed.workx[d]={acts:[["A",55],["zumba",30]]};seed.adj=[null,{from:"2026-12-01",kcal:-100}];seed.favs=[{id:"f1",name:"broken"},{id:"f2",name:"ok",entries:[]}];
  const a=loadApp({data:seed}),S=a.S();
  eq(a.errors.map(e=>e.message),[]);
  assert.equal(S.days[d].type,undefined);assert.equal(S.days[d].steps,5000);
  assert.equal(S.works[d+"_zumba"],undefined);eq(S.workx[d].acts,[["A",55]]);
  eq(S.adj,[{from:"2026-12-01",kcal:-100}]);eq(S.favs.map(f=>f.id),["f2"]);
  assert.equal(a.goalOf(d),a.get("TYPES")[a.dtype(d)][1]-100);
  eq(Object.keys(S.bad).sort(),["acts."+d,"adj","favs","type."+d,"works."+d+"_zumba"].sort());
});

test("damaged data is repaired into a fresh copy, and daily snapshots keep the newest 14 days",()=>{
  const a=loadApp();
  const x=a.repair({log:[null,{id:"a"}],works:[],goal:1});
  assert.equal(x.log.length,1);assert.deepEqual(x.bad.log,[null]);assert.deepEqual(x.bad.works,[]);assert.equal(x.goal,1);
  const y=a.repair(null),z=a.repair("nope");y.log.push({id:"b"});y.body.x=1;
  assert.equal(z.log.length,0,"repaired states never share arrays");assert.deepEqual(z.body,{});
  const days=Array.from({length:17},(_,i)=>"2026-12-"+String(i+1).padStart(2,"0"));
  assert.deepEqual([...a.snapOld([...days,"undo"])],["2026-12-03","2026-12-02","2026-12-01"]);
  assert.deepEqual([...a.snapOld(days.slice(0,14))],[]);
  const undos=[5,40,7,1000,12,300].map(n=>"undo-"+n);
  assert.deepEqual([...a.snapOld(undos)],["undo-5"],"keeps the 5 newest undo copies, by time not text");
  const ai={"2026-12":{usd:0.5,n:10}};
  a.aiMerge(ai,{"2026-12":{usd:0.2,n:4},"2026-11":{usd:"x",n:3},"2026-10":{usd:0.3,n:5,food:{usd:0.1,n:2},junk:{n:1}},"bad":{usd:1,n:1}});
  assert.deepEqual(JSON.parse(JSON.stringify(ai)),{"2026-12":{usd:0.5,n:10},"2026-10":{usd:0.3,n:5,food:{usd:0.1,n:2}}});
  a.aiMerge(ai,null);a.aiMerge(ai,{"2026-12":{usd:0.9,n:12}});assert.equal(ai["2026-12"].n,12);
  assert.equal(a.hasData(a.repair({})),false);assert.equal(a.hasData(a.repair({body:{"2026-12-01":90}})),true);
});

test("a calorie adjustment saved as text is added as a number (bug check 21 Dec)",()=>{
  const d="2026-12-16",seed=seedBackup();
  seed.adj=[{from:"2026-12-01",kcal:"-200"},{from:"2026-12-20",kcal:"<img src=x>"}];
  const a=loadApp({data:seed}),plan=a.get("TYPES")[a.dtype(d)][1];
  assert.strictEqual(a.adjOf(d),-200);assert.strictEqual(a.goalOf(d),plan-200);
  eq(a.S().adj,[{from:"2026-12-01",kcal:-200}]);
  assert.equal(a.S().bad.adj.length,2,"the original is kept aside");
  eq(a.repair({adj:[{from:"2026-12-01",kcal:"150"}]}).adj,[{from:"2026-12-01",kcal:150}]); // snapshots and Restore use the same repair
});

test("repair: numbers stay numbers, broken items are set aside, and nothing set aside is overwritten",()=>{
  const a=loadApp(),x="<img src=x onerror=1>",d="2026-12-16";
  const r=a.repair({works:{[d+"_A"]:{date:d,kind:"A",minutes:x},[d+"_B"]:{date:d,kind:"B",minutes:"40"},bad:{date:"2026-"+x,kind:"A"}},favs:[{id:"v",entries:[{name:"a",mult:x}]}],mj:{[d]:{dose:x,site:"Belly",date:x},"2026-12-09":{dose:"5"},[x]:{dose:5}},
    goal:x,log:[{id:"l",date:d,mult:"2"}],workx:{[d]:{acts:[["A",x]],ex:{A:[["Row","20",x,10],["Dip",0,"2.5",8]],B:"x"}},"2026-12-17":{acts:{}}},foods:[null,{id:"f",name:"ok"}],kitchen:{at:1,items:[null,{name:"eggs"}]},bad:{goal:"older"}});
  assert.equal(r.works[d+"_A"].minutes,null);assert.equal(r.works[d+"_B"].minutes,40);
  eq(Object.keys(r.mj).sort(),["2026-12-09",d]);assert.equal(r.mj[d].dose,null);assert.equal(r.mj["2026-12-09"].dose,5);
  assert.equal(r.goal,null);assert.equal(r.log[0].mult,2);assert.equal(r.workx[d].acts[0][1],30);eq(r.workx[d].ex,{A:[["Row",20,3,10],["Dip",0,3,8]]});assert.equal(r.works.bad,undefined);assert.equal(r.mj[d].date,undefined);assert.equal(r.favs[0].entries[0].mult,null);assert.equal(r.workx["2026-12-17"].acts,undefined);
  eq(r.foods.map(f=>f.id),["f"]);eq(r.kitchen.items,[{name:"eggs"}]);
  assert.equal(r.bad.goal,"older");assert.equal(r.bad["goal#2"],x);assert.equal(r.bad["minutes."+d+"_A"],x);
  const good=seedBackup();eq(a.repair(JSON.parse(JSON.stringify(good))).works,good.works);assert.equal(a.repair(JSON.parse(JSON.stringify(good))).bad,undefined,"healthy data is untouched");
});
