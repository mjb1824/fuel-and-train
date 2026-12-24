(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const parse=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)};
const addDays=(d,n)=>{const x=parse(d);x.setDate(x.getDate()+n);return iso(x)};
const r0=n=>Math.round(n||0),r1=n=>Math.round((n||0)*10)/10;
const MEALS=["Breakfast","Lunch","Dinner","Snacks"];
const COL={A:"var(--red)",B:"#f07a3a",C:"var(--pro)",walk:"var(--fib)",incline:"var(--carb)",yoga:"var(--fat)",padel:"var(--teal)"};
const KEY="fueltrain-v1",KKEY="fueltrain-claude-key",MODEL="claude-opus-5-6";
/* $ per million tokens: input, output, cache read (cache writes are 1.25× input) */
const PRICE={"claude-opus-5-6":[4,20,.2],"claude-sonnet-5-6":[2,10,.1],"claude-haiku-5-5":[.1,.5,.01]};
/* Model for food logging, label reading and My kitchen. The coach keeps MODEL. */
const FOOD_MODELS=[["claude-haiku-5-5","Haiku 5.5","cheapest, ~0.2¢"],["claude-sonnet-5-6","Sonnet 5.6","~3¢"],["claude-opus-5-6","Opus 5.6","most careful, ~6¢"]];
// Your choice is kept by family (haiku, sonnet, opus), so it survives a move to a newer version.
const family=id=>String(id||"").split("-")[1];
const foodModel=()=>(FOOD_MODELS.find(m=>family(m[0])===family(S.foodModel))||FOOD_MODELS[0])[0];
const MK=["kcal","p","c","f","fib"];
const P_MIN=170,P_MAX=190; // protein target, g/day: reach 170, up to 190 is fine

/* ---------- storage ---------- */
let S;
try{S=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){S=null}
const S0={planx:{},planw:{},workx:{},workw:{},log:[],works:{},days:{},body:{},waist:{},checks:{},foods:[],favs:[],shop:{},shopx:{},recent:[],barcodes:{},chat:null,ai:{},backupAt:null,mj:{},adj:[],goal:null};
// Repair wrong types (a damaged save, hand-edited backup or snapshot) so the app still opens. Nothing is thrown away: set-aside values stay in .bad and go into backups.
// Also run after a Restore. Single odd values (a day type, workout or favourite this version doesn't know) are set aside too, so one can't break a whole tab.
const repair=o=>{if(!o||typeof o!=="object"||Array.isArray(o))o=null;o=Object.assign(JSON.parse(JSON.stringify(S0)),o||{});
 const bad=(k,v)=>{if(v==null)return;const B=o.bad=o.bad&&typeof o.bad==="object"?o.bad:{},j=JSON.stringify(v);let n=k,i=2;while(n in B&&JSON.stringify(B[n])!==j)n=k+"#"+i++;B[n]=v}; // never overwrites what an earlier repair set aside
 const isO=x=>!!x&&typeof x==="object"&&!Array.isArray(x),isDate=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\d$/.test(x),num=(x,k,at)=>{const v=x[k];if(v==null||typeof v==="number")return;if(typeof v==="string"&&v.trim()&&isFinite(v))x[k]=+v;else{bad(at,v);x[k]=null}}; // these numbers go into the page as they are, so they must be numbers
 for(const k in S0){const z=S0[k];if(z===null)continue;const v=o[k],ok=Array.isArray(z)?Array.isArray(v):v&&typeof v==="object"&&!Array.isArray(v);if(!ok){bad(k,v);o[k]=Array.isArray(z)?[]:{}}}
 const bl=o.log.filter(e=>!e||typeof e!=="object");if(bl.length){bad("log",bl);o.log=o.log.filter(e=>e&&typeof e==="object")}
 for(const d in o.days){const y=o.days[d];if(!y||typeof y!=="object"||Array.isArray(y)){bad("days."+d,y);delete o.days[d]}else if(y.type!=null&&!TYPES[y.type]){bad("type."+d,y.type);delete y.type}}
 for(const k in o.works){const w=o.works[k];if(!w||typeof w!=="object"||!PROG[w.kind]||!isDate(w.date)){bad("works."+k,w);delete o.works[k]}else num(w,"minutes","minutes."+k)}
 for(const k in o.mj)if(!isDate(k)||!isO(o.mj[k])){bad("mj."+k,o.mj[k]);delete o.mj[k]}else{num(o.mj[k],"dose","dose."+k);delete o.mj[k].date} // the date is the key
 num(o,"goal","goal");for(const e of o.log)num(e,"mult","mult."+e.id);
 {const f=o.foods.filter(x=>isO(x)&&typeof x.name==="string"&&x.id!=null);if(f.length!==o.foods.length){bad("foods",o.foods.filter(x=>!f.includes(x)));o.foods=f}}
 if(isO(o.kitchen)&&Array.isArray(o.kitchen.items)){const it=o.kitchen.items,f=it.filter(x=>isO(x)&&typeof x.name==="string");if(f.length!==it.length){bad("kitchen",it.filter(x=>!f.includes(x)));o.kitchen.items=f}}
 for(const m of[o.workx,o.workw])for(const k in m){const W=m[k];if(W&&W.acts!=null&&!Array.isArray(W.acts)){bad("acts."+k,W.acts);delete W.acts}if(W&&Array.isArray(W.acts))W.acts.forEach(a=>{if(Array.isArray(a)){num(a,1,"actmin."+k);a[1]??=30}});if(W&&W.ex!=null){if(!isO(W.ex)){bad("ex."+k,W.ex);delete W.ex}else for(const x in W.ex)if(!Array.isArray(W.ex[x])||!W.ex[x].every(Array.isArray)){bad("ex."+k+"."+x,W.ex[x]);delete W.ex[x]}else W.ex[x].forEach(e=>[0,3,12].forEach((z,j)=>{num(e,j+1,"exnum."+k);e[j+1]??=z;if(j===1&&!(Number.isInteger(e[2])&&e[2]>0&&e[2]<21)){bad("exnum."+k,e[2]);e[2]=3}}))}if(W&&Array.isArray(W.acts)&&W.acts.some(a=>!Array.isArray(a)||!PROG[a[0]])){bad("acts."+k,W.acts);W.acts=W.acts.filter(a=>Array.isArray(a)&&PROG[a[0]])}}
 {const a=o.adj.filter(x=>x&&typeof x==="object"&&typeof x.from==="string"&&isFinite(x.kcal));if(a.length!==o.adj.length){bad("adj",o.adj);o.adj=a}for(const x of o.adj)x.kcal=+x.kcal} // a number saved as text ("-200") would be glued onto the target, not added
 {const f=o.favs.filter(x=>x&&typeof x==="object"&&Array.isArray(x.entries));if(f.length!==o.favs.length){bad("favs",o.favs.filter(x=>!f.includes(x)));o.favs=f}for(const x of f)for(const e of x.entries)if(isO(e))num(e,"mult","mult."+x.id)}
 return o};
S=repair(S);
let saveBad=false;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));saveBad=false}catch(e){saveBad=true;toast("Could not save on this phone")}pushSync()};
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const allFoods=()=>[...S.foods,...FOODS.filter(f=>!S.foods.some(x=>x.id===f.id))];
const foodById=()=>Object.fromEntries(allFoods().map(f=>[f.id,f]));
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
const lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const getKey=()=>{try{return localStorage.getItem(KKEY)||""}catch(e){return ""}};
/* Claude and voice through the Fuel & Train Worker: the API key lives in Cloudflare, not on the phone.
   Only devices marked "owner" on the server may use it. */
const AIK="fueltrain-ai";
const aiRem=()=>lsGet(AIK)||{};
const hasAI=()=>!!getKey()||!!aiRem().claude;
const aiH=c=>({"x-device":c.id,"x-secret":c.secret});
let aiChecking=null;
function aiStatus(force){const c=pushCfg();if(!c||!c.id||!PUSH_URL)return Promise.resolve();
  if(aiChecking)return aiChecking;if(!force&&Date.now()-(aiRem().at||0)<6e4)return Promise.resolve();
  return aiChecking=(async()=>{try{const r=await fetch(PUSH_URL+"/ai-status",{method:"POST",headers:aiH(c)});const j=await r.json().catch(()=>({}));
    if(r.status>=500&&!j.error)return;
    const v={owner:r.ok,claude:!!(r.ok&&j.claude),voice:!!(r.ok&&j.voice),at:Date.now()},o=aiRem();
    lsSet(AIK,v);
    if(o.owner!==v.owner||o.claude!==v.claude||o.voice!==v.voice)render()}catch(e){}finally{aiChecking=null}})()}

/* ---------- reminders (Web Push via the Fuel & Train Worker; only counts leave the phone) ---------- */
const PUSH_URL="https://fuel-train-push.fueltrain-sanudp.workers.dev",VAPID_PUB="BDyMz4VMtpXkKM8gv062TQnPScN_Ef2ZJgmbCFIGnnN_OtyBYG3N3aHhqa_TLNjKxVlUSGrAUM7pjbrxTdMR8zU",PKEY="fueltrain-push";
const pushCfg=()=>lsGet(PKEY);
const pushSet=c=>lsSet(PKEY,c);
const pushOK=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
const rnd=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>"abcdefghijklmnopqrstuvwxyz0123456789"[b%36]).join("");
const tzName=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||"Asia/Jerusalem"}catch(e){return "Asia/Jerusalem"}};
function pushStatus(){const days={},t0=iso(new Date());
  for(let i=0;i<3;i++){const d=addDays(t0,-i),es=entries(d),t=tot(d);
    days[d]={n:es.length,kcal:r0(t.kcal),p:r0(t.p),target:goalOf(d),meals:MEALS.filter(m=>es.some(e=>mealOf(e.meal)===m)),
      done:Object.values(S.works).filter(w=>w.date===d&&w.done).map(w=>w.kind),c:dayDone(d)?1:0,pT:P_MIN,mj:S.mj[d]?1:0};
    // Only workouts that count as missed: not walks, not "optional" ones, and A is covered by padel on "A or Padel" days.
    const x=days[d];x.planned=planOf(d).acts.filter(a=>a[0]!=="walk"&&!/optional/i.test(a[2]||"")&&!(a[0]==="A"&&/padel/i.test(a[2]||"")&&x.done.includes("padel"))&&!(/or a walk/i.test(a[2]||"")&&x.done.includes("walk"))).map(a=>a[0])}
  return{days,mjDue:mjNext()}}
async function pushPost(path,body,keepalive){return fetch(PUSH_URL+path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),keepalive:!!keepalive})}
let pushT=null;
function pushSync(delay,keepalive){const c=pushCfg();if(!c||!c.on||!PUSH_URL)return;clearTimeout(pushT);
  pushT=setTimeout(async()=>{const status=pushStatus(),sig=JSON.stringify([status,c.prefs]);
    if(sig===c.last&&Date.now()-(c.at||0)<4*36e5)return;
    try{const r=await pushPost("/status",{device:c.id,secret:c.secret,status,prefs:c.prefs,tz:tzName()},keepalive);
      if(r.ok){c.last=sig;c.at=Date.now();pushSet(c)}else if(r.status===404){c.on=false;pushSet(c)}}catch(e){}},delay==null?15000:delay)}
async function pushOn(){
  if(!PUSH_URL)return toast("Reminders aren't switched on for the app yet",3000);
  if(!pushOK())return toast(navigator.standalone===false?"Open Fuel & Train from the Home Screen icon to turn on reminders":"This browser can't receive notifications",4000);
  const perm=await Notification.requestPermission();
  if(perm!=="granted")return toast("Notifications are blocked. iPhone Settings → Notifications → Fuel & Train → Allow",4500);
  const b=busy("Turning on reminders…");
  try{const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
    if(!sub){const k=Uint8Array.from(atob(VAPID_PUB.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((VAPID_PUB.length+3)%4)),x=>x.charCodeAt(0));sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k})}
    const old=pushCfg(),c=old&&old.id?old:{id:rnd(24),secret:rnd(40),prefs:{morning:9,evening:21,summary:true}};
    const r=await pushPost("/subscribe",{device:c.id,secret:c.secret,subscription:sub.toJSON(),tz:tzName(),prefs:c.prefs});
    if(!r.ok)throw new Error("server "+r.status);
    c.on=true;c.last=null;pushSet(c);b.done();pushSync(0);toast("Reminders on");render();
    setTimeout(()=>pushPost("/test",{device:c.id,secret:c.secret}).catch(()=>{}),1500)}
  catch(e){b.done();toast("Couldn't turn on reminders: "+(e.message||e),4000)}}
async function pushOff(){const c=pushCfg();if(c)try{await pushPost("/unsubscribe",{device:c.id,secret:c.secret})}catch(e){}
  try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe()}catch(e){}
  pushSet(aiRem().owner&&c?{...c,on:false}:null);toast("Reminders off");render()}
function pushCard(){const el=$("pushCard");if(!el)return;
  if(!PUSH_URL){el.hidden=true;return}el.hidden=false;
  const c=pushCfg(),on=c&&c.on,P=(c&&c.prefs)||{morning:9,evening:21,summary:true};
  const opt=(v,list)=>`<option value="off"${v===false?" selected":""}>Off</option>`+list.map(h=>`<option value="${h}"${+v===h&&v!==false?" selected":""}>${String(h).padStart(2,"0")}:00</option>`).join("");
  el.innerHTML=`<h2>Reminders</h2>`+(on?`<p style="margin:0">On for this phone ✓</p>
    <p class="note" style="margin-top:4px">Morning: checks yesterday. If food or a planned workout wasn't logged, you get a nudge to fill it in. Evening: a heads-up if today is thin on logs or protein. Only counts (entries, kcal, protein, workouts done) are sent to the reminder server, never what you ate.</p>
    <div class="grid2"><label class="note">Morning check<select id="puM">${opt(P.morning,[7,8,9,10,11])}</select></label><label class="note">Evening check<select id="puE">${opt(P.evening,[18,19,20,21,22])}</select></label></div>
    <label class="rvx" style="margin-top:8px"><input type="checkbox" id="puS" ${P.summary!==false?"checked":""}> Morning summary even when nothing's missing</label>
    <label class="rvx"><input type="checkbox" id="puJ" ${P.mj!==false?"checked":""}> Mounjaro injection-day reminder (at the morning time)</label>
    <div class="mrow"><button class="sm" id="puT">Send a test</button><button class="sm" id="puY">Preview morning</button><button class="sm danger" id="puX">Turn off</button></div>`
    :`<p class="note" style="margin-top:0">Get a notification when yesterday's food or workout wasn't logged, plus an optional evening heads-up. Works from the Home Screen app (iOS 16.4 or later).</p><button class="pri" id="puOn" style="width:100%">Turn on reminders</button>`);
  if(!on){$("puOn").onclick=()=>pushOn();return}
  const upd=()=>{const v=x=>x==="off"?false:+x;c.prefs={morning:v($("puM").value),evening:v($("puE").value),summary:$("puS").checked,mj:$("puJ").checked};pushSet(c);pushSync(0);toast("Saved")};
  $("puM").onchange=upd;$("puE").onchange=upd;$("puS").onchange=upd;$("puJ").onchange=upd;
  const test=kind=>async()=>{pushSync(0);await new Promise(r=>setTimeout(r,800));try{const r=await pushPost("/test",{device:c.id,secret:c.secret,kind});const j=await r.json();toast(j.ok?"Sent. It should arrive in a few seconds":"Couldn't send ("+(j.status||j.error)+")",3000)}catch(e){toast("No connection",2500)}};
  $("puT").onclick=test();$("puY").onclick=test("morning");$("puX").onclick=()=>{if(confirm("Turn off reminders on this phone?"))pushOff()}}

/* ---------- state ---------- */
let cur=new Date();cur=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate());
let tab="today";
const D=()=>iso(cur);
const dayO=d=>S.days[d]||{};
const dtype=d=>dayO(d).type||(dayO(d).padel?"very":DAYS[parse(d).getDay()].t);
// The log grouped by day. Entries never change day in place, so it only needs regrouping when one is added or removed.
let byDay=null,byLog=null,byLen=-1;
const entries=d=>{if(byLog!==S.log||byLen!==S.log.length){byDay=new Map();for(const e of S.log){const a=byDay.get(e.date);a?a.push(e):byDay.set(e.date,[e])}byLog=S.log;byLen=S.log.length}return byDay.get(d)||[]};
// Calorie target = plan target for the day type + any adjustment applied from a date onwards (Trends → Calorie targets).
const adjOf=d=>{let a=0;for(const x of S.adj||[])if(x.from<=d)a=+x.kcal||0;return a};
const goalOf=d=>TYPES[dtype(d)][1]+adjOf(d);
// A day is complete once it's over (after midnight) and has food logged.
const dayDone=d=>d<iso(new Date())&&entries(d).length>0;
// A day counts in averages when it's finished: marked complete, or a past day with at least 60% of its target logged.
const fullDay=d=>{const k=tot(d).kcal;if(k<=0)return false;if(dayDone(d))return true;return d<iso(new Date())&&k>=0.6*goalOf(d)};
const tot=d=>entries(d).reduce((a,e)=>{for(const k of MK)a[k]+=+e[k]||0;return a},{kcal:0,p:0,c:0,f:0,fib:0});
function toast(t,ms){const el=document.createElement("div");el.className="toast";el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms||1800)}
/* Undo: a delete shows a toast with Undo for 6 s. back() puts back only what was removed, so anything changed meanwhile is kept. */
let undoEl=null,undoT=0;
function undoable(t,back){if(undoEl)undoEl.remove();clearTimeout(undoT);
  const el=document.createElement("div");el.className="toast ut";el.setAttribute("role","status");el.innerHTML='<span></span><button type="button">Undo</button>';el.firstChild.textContent=t;
  const end=()=>{clearTimeout(undoT);el.remove();if(undoEl===el)undoEl=null};
  el.querySelector("button").onclick=async()=>{end();vkClose();try{const ok=await back();save();render();toast(ok===false?"Not put back: you changed it again after deleting, so that version is kept.":"Put back",ok===false?3500:1800)}catch(e){toast("Couldn't undo that",2500)}};
  document.body.appendChild(el);undoEl=el;undoT=setTimeout(end,6000)}
const workKey=d=>parse(d).getDay()+"_"+weekOf(parse(d));
const workOver=d=>S.workx[d]||S.workw[workKey(d)]||null;
const exOf=(d,k)=>{const W=workOver(d);return(W&&W.ex&&W.ex[k])||PROG[k].ex};
function planOf(d){
  let P=planFor(parse(d));P={...P,meals:P.meals.map((m,i)=>({...m,pid:"b"+i}))};
  const WO=workOver(d);if(WO&&WO.acts)P={...P,acts:WO.acts,wo:S.workx[d]?"day":"week"};
  if(dayO(d).padel){const acts=[["padel",90,"Padel"],...P.acts.filter(a=>a[0]!=="A"&&a[0]!=="padel")];
    const meals=P.meals.some(m=>m.key==="preSession")?P.meals:[...P.meals,{slot:"Snacks",key:"preSession",r:R.preSession,pid:"padel"}];
    P={...P,acts,meals,type:P.type.replace(/ or Padel/,"")+" · Padel"}}
  const dt=parse(d),X=S.planx[d]||{},wp=dt.getDay()+"_"+P.week+"_";
  const meals=P.meals.map((m,i)=>{const o=X.m&&X.m[i],w=S.planw[wp+i];return o?{slot:o.slot||m.slot,key:"custom",r:o,edited:true,pid:m.pid}:w?{slot:w.slot||m.slot,key:"custom",r:w,wedited:true,pid:m.pid}:m});
  for(const r of X.extra||[])if(r)meals.push({slot:r.slot||"Snacks",key:"custom",r,extra:true,edited:true,pid:"x"+r.xid});
  return{...P,meals};
}
const mealOf=slot=>MEALS.includes(slot)?slot:"Snacks";
// Which planned meals are logged. Linked: logged from the plan (or the same recipe logged another way).
// Covered: a main meal (breakfast/lunch/dinner) where you logged other food instead.
function planState(d,P){
  const es=entries(d),pids=new Set(P.meals.map(m=>m.pid));let ch=false;
  const st=P.meals.map(m=>({linked:es.find(e=>e.plan===m.pid)||null,covered:false}));
  P.meals.forEach((m,i)=>{if(st[i].linked)return;const e=es.find(e=>!pids.has(e.plan)&&e.name===m.r.n);if(e){e.plan=m.pid;st[i].linked=e;ch=true}});
  const free=es.filter(e=>!pids.has(e.plan));
  P.meals.forEach((m,i)=>{const sl=mealOf(m.slot);if(!st[i].linked&&sl!=="Snacks"&&free.some(e=>e.meal===sl))st[i].covered=true});
  if(ch)save();return st}

/* ---------- header & nav ---------- */
// Kind of day for the header colour: padel day, training day or recovery day (from the plan, edits included).
function dayKind(d,P){if(P.acts.some(a=>a[0]==="padel"&&!/optional/i.test(a[2]||"")))return["padel","Padel day"];return dtype(d)==="rec"?["rec","Recovery day"]:["train","Training day"]}
function header(){
  const d=D(),P=planOf(d),[kind,label]=dayKind(d,P),today=d===iso(new Date());
  document.querySelector("header").className="k-"+kind+(scrollY>40?" sc":"");
  const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.content={padel:"#b5520f",rec:"#1f5fa8",train:"#1d6b44"}[kind];
  $("dTitle").textContent=cur.toLocaleDateString(undefined,{weekday:"long"});
  $("dDate").textContent=(today?"Today · ":"")+cur.toLocaleDateString("en-GB",{day:"numeric",month:"long"});
  $("dKind").textContent=label;
  // One quote per day, in a fixed order from 15 Dec 2026, so none repeats until the whole list has been shown.
  const q=QUOTES[(((Date.UTC(cur.getFullYear(),cur.getMonth(),cur.getDate())-Date.UTC(2026,11,15))/864e5)%QUOTES.length+QUOTES.length)%QUOTES.length];
  $("dQuote").innerHTML=esc(q[0])+(q[1]?`<cite>${esc(q[1])}</cite>`:"");
}
// Fold the quote away once the page is scrolled, so the sticky header stays slim.
addEventListener("scroll",()=>{const h=document.querySelector("header");if(scrollY>40)h.classList.add("sc");else if(scrollY<4)h.classList.remove("sc")},{passive:true});
// A day picked with the arrows stays, so picking one ends the hold on yesterday (rollDay).
const picked=()=>{held=false;shownToday=iso(new Date())};
$("prev").onclick=()=>{picked();cur.setDate(cur.getDate()-1);cur=new Date(cur);render()};
$("next").onclick=()=>{picked();cur.setDate(cur.getDate()+1);cur=new Date(cur);render()};
$("dTitle").onclick=()=>{const t=new Date();cur=new Date(t.getFullYear(),t.getMonth(),t.getDate());render()};
function go(t){tab=t;$("nav").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x.dataset.go===t));document.querySelectorAll("section[data-tab]").forEach(s=>s.classList.toggle("on",s.dataset.tab===t));scrollTo(0,0);render()}
$("nav").querySelectorAll("button").forEach(b=>b.onclick=()=>go(b.dataset.go));

/* ---------- small UI helpers ---------- */
function overlay(html){const host=document.createElement("div");host.innerHTML=html;document.body.appendChild(host);return host}
function dropOverlay(host){if(host&&host.parentNode){host.parentNode.removeChild(host);settle()}}
function sheet(title,inner,z){const host=overlay(`<div class="sheet" style="z-index:${z||30}"><div><div class="sh-h"><h2>${title}</h2><button class="x" data-close aria-label="Close">×</button></div>${inner}</div></div>`);
  host.querySelector("[data-close]").onclick=()=>dropOverlay(host);host.firstChild.onclick=e=>{if(e.target===host.firstChild)dropOverlay(host)};
  host.q=s=>host.querySelector(s);return host}
function md(t){
  const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g,"$1<i>$2</i>");
  let out="",list=false;
  for(const raw of String(t||"").split("\n")){const l=raw.trimEnd();
    const li=l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
    if(li){if(!list){out+="<ul>";list=true}out+="<li>"+inl(li[1])+"</li>";continue}
    if(list){out+="</ul>";list=false}
    const h=l.match(/^#{1,4}\s+(.*)/);
    if(h)out+="<h4>"+inl(h[1])+"</h4>";else if(l.trim())out+="<p>"+inl(l)+"</p>";
  }
  return out+(list?"</ul>":"");
}

/* ---------- ring ---------- */
function ringHTML(d){
  const t=tot(d),goal=goalOf(d),left=goal-t.kcal,pct=Math.min(1,t.kcal/goal),R_=54,L=2*Math.PI*R_,over=left<0;
  const carbT=Math.round((goal-(P_MIN+P_MAX)/2*4-85*9)/4);
  const M=[["Protein","p",P_MIN,P_MAX,"var(--pro)"],["Carbs","c",null,carbT,"var(--carb)"],["Fat","f",70,100,"var(--fat)"],["Fiber","fib",30,38,"var(--fib)"]];
  return `<div class="ringwrap"><div class="ring"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="${R_}" fill="none" stroke="var(--panel)" stroke-width="13"/><circle cx="66" cy="66" r="${R_}" fill="none" stroke="${over?"var(--red)":"var(--green)"}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${L*pct} ${L}" transform="rotate(-90 66 66)"/></svg><div class="c"><b>${Math.abs(r0(left)).toLocaleString()}</b><span>${over?"over":"kcal left"}</span></div></div>
  <div>${M.map(([n,k,lo,hi,c])=>{const v=t[k],w=Math.min(100,v/(hi*1.15)*100);return `<div class="mac"><div class="l"><span>${n}</span><b>${r0(v)}<span style="color:var(--mute);font-weight:500">${lo==null?" g":" / "+lo+"–"+hi+" g"}</span></b></div><div class="bar"><i style="width:${w}%;background:${lo!=null&&v>hi*1.08?"var(--red)":c}"></i></div></div>`}).join("")}</div></div>
  <div class="eq"><span>Goal <b>${goal.toLocaleString()}</b></span><span>Food <b>${r0(t.kcal).toLocaleString()}</b></span><span>Left <b>${r0(left).toLocaleString()}</b></span></div>
`;
}

/* ---------- Claude ---------- */
function track(u,model,kind){if(!u)return;const m=iso(new Date()).slice(0,7),a=S.ai[m]||{usd:0,n:0},[pi,po,pr]=PRICE[model]||PRICE[MODEL];
  const usd=((u.input_tokens||0)*pi+(u.output_tokens||0)*po+(u.cache_creation_input_tokens||0)*pi*1.25+(u.cache_read_input_tokens||0)*pr)/1e6;
  a.usd+=usd;a.n++;if(kind){const k=a[kind]||{usd:0,n:0};k.usd+=usd;k.n++;a[kind]=k}S.ai[m]=a;save()}
async function claude({system,messages,schema,effort,max,signal,model,cache,kind}){
  const key=getKey(),rem=!key&&aiRem().claude&&pushCfg();if(!key&&!(rem&&rem.id))throw new Error("nokey");
  const body={model:model||MODEL,max_tokens:max||16000,system,messages,output_config:{effort:effort||"medium"}};
  if(cache)body.cache_control={type:"ephemeral"};
  if(schema)body.output_config.format={type:"json_schema",schema};
  let r;
  try{r=key?await fetch("https://api.anthropic.com/v1/messages",{method:"POST",signal,headers:{"content-type":"application/json","x-api-key":key,"anthropic-version":"2026-10-21","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify(body)})
    :await fetch(PUSH_URL+"/claude",{method:"POST",signal,headers:{"content-type":"application/json","anthropic-version":"2026-10-21",...aiH(rem)},body:JSON.stringify(body)})}
  catch(e){if(e&&e.name==="AbortError")throw e;throw new Error("Could not reach Claude. Check your connection and try again.")}
  const j=await r.json().catch(()=>null);
  if(!r.ok){const m=(j&&j.error&&j.error.message)||"";
    if(!key&&(r.status===403||(j&&j.error==="nokey"))){aiStatus(true);throw new Error(r.status===403?"This phone isn't linked to your Claude key any more. See More → Claude.":"Your Claude key isn't on your Cloudflare server yet. See More → Claude.")}
    throw new Error(r.status===401?(key?"Claude rejected the API key. Check it in More → Claude.":"Claude rejected the key saved in Cloudflare. Replace it there (More → Claude has the steps)."):/credit|balance|billing/i.test(m)?"Your Anthropic account is out of credit. Add credit at console.anthropic.com.":r.status===429?"Too many requests right now. Wait a minute and try again.":r.status>=500?"Claude is busy right now. Try again in a minute.":"Claude could not do that: "+m)}
  track(j.usage,body.model,kind);
  if(j.stop_reason==="refusal")throw new Error("Claude declined this request. Try describing it differently.");
  if(j.stop_reason==="schema_enforcement_failed")throw new Error("Claude's answer could not be read. Try again.");
  if(j.stop_reason==="max_tokens")throw new Error("Claude's answer was cut off. Try a shorter request.");
  const text=(j.content||[]).filter(b=>b.type==="text").map(b=>b.text).join("");
  let data=null;if(schema){try{data=JSON.parse(text)}catch(e){throw new Error("Claude's answer could not be read. Try again.")}}
  return{j,text,data};
}
function needKey(){
  const h=sheet("Connect Claude",`<p>Photo logging, Tell Claude and the coach use Claude through your own Anthropic API key. You set it up once, in Cloudflare or on this phone.</p><button class="pri" id="nkGo" style="width:100%">Set it up in More</button>`);
  h.q("#nkGo").onclick=()=>{dropOverlay(h);go("more");setTimeout(()=>$("aiCard").scrollIntoView({behavior:"smooth"}),50)};
}
function busy(msg){const ac=new AbortController();const h=overlay(`<div class="sheet busy" style="z-index:40"><div><div class="spin"></div><p>${esc(msg)}</p><button id="bzX">Cancel</button></div></div>`);
  h.querySelector("#bzX").onclick=()=>{ac.abort();dropOverlay(h)};return{signal:ac.signal,done:()=>dropOverlay(h)}}
function aiError(e){if(!e)return;if(e.message==="nokey")return needKey();if(e.name==="AbortError")return;toast(e.message,4000)}

/* photo capture: shrink on the phone before sending */
function pickPhoto(side){return new Promise((ok,no)=>{const i=document.createElement("input");i.type="file";i.accept="image/*";i.style.display="none";document.querySelectorAll("body>input[type=file]").forEach(x=>x.remove());i.dataset.t=Date.now();document.body.appendChild(i);setTimeout(settle,301e3);
  const gone=()=>{i.remove();settle()};
  i.onchange=()=>{const f=i.files[0];if(!f){gone();return no(new Error("none"))}shrink(f,side||1568).then(ok,no).finally(gone)}; // stays in the page while the photo is prepared, so midTask() knows
  i.oncancel=()=>{gone();no(new Error("none"))};i.click()})}
async function shrink(file,maxSide){
  const url=URL.createObjectURL(file);
  try{const img=await new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error("That photo could not be opened."));im.src=url});
    const s=Math.min(1,maxSide/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement("canvas");
    c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    const du=c.toDataURL("image/jpeg",.85);return{data:du.split(",")[1],url:du};
  }finally{URL.revokeObjectURL(url)}
}

/* context Claude gets about the user */
const PROFILE=`ABOUT ME: I live in Israel, shop at the Shuk (fresh produce, fish, meat) and AM:PM / online (packaged goods). I take Mounjaro (weekly injection), which lowers my appetite. I play padel. I have a history of calf injury, so legs stay conservative and incline walking stops if the calf tightens.
TARGETS: ${Object.values(TYPES).map(([n,g])=>n+" day "+g+" kcal").join(", ")}. Protein ${P_MIN}–${P_MAX} g, fat 70–100 g, fiber 30–38 g every day.
RULE: the incline DB chest press stays at 20 kg.
PROGRAM: ${Object.values(PROG).map(p=>p.n+(p.ex?": "+p.ex.map(([n,kg,s,r])=>`${n} ${kg?kg+" kg":"BW"} ${s}×${r}`).join(", "):"")+(p.note?" ("+p.note+")":"")).join(" | ")}
WEEK: ${DAYS.map(x=>x.d+": "+x.type).join("; ")}.`;
function foodCatalog(){return allFoods().map(f=>`${f.id} | ${f.name} | per ${f.unit==="g"?(f.id==="milk-lf"?"100 ml":"100 g"):f.serving} | ${f.kcal} kcal P${f.p} C${f.c} F${f.f} Fib${f.fib||0}`).join("\n")}
function recipeCatalog(){return Object.values(R).filter(r=>r.it).map(r=>r.n+": "+r.it.map(([id,q])=>id+" "+q).join(", ")).join("\n")}
function dayFacts(d){
  const t=tot(d),es=entries(d),W=Object.values(S.works).filter(w=>w.date===d&&w.done),c=S.checks[d],o=dayO(d);
  const L=[`## ${parse(d).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"short"})} (${d}) · plan: ${planOf(d).type} · target ${goalOf(d)} kcal${es.length&&d<iso(new Date())&&!fullDay(d)?" · probably not fully logged":""}`];
  L.push(es.length?`Food: ${r0(t.kcal)} kcal, protein ${r0(t.p)} g, carbs ${r0(t.c)} g, fat ${r0(t.f)} g, fiber ${r0(t.fib)} g. `+MEALS.map(m=>{const x=es.filter(e=>e.meal===m);return x.length?m+": "+x.map(e=>`${e.name} (${e.qtyTxt||""}, ${r0(e.kcal)} kcal, ${r0(e.p)} g P)`).join("; "):""}).filter(Boolean).join(" | "):"Food: nothing logged");
  L.push("Training: "+(W.length?W.map(w=>(PROG[w.kind]?PROG[w.kind].n:w.kind)+(w.minutes?" "+w.minutes+" min":"")+(w.sets&&Object.keys(w.sets).length?": "+Object.entries(w.sets).map(([n,ss])=>n+" "+ss.map(s=>(s.kg||"BW")+"×"+s.reps).join(", ")).join("; "):"")).join(" | "):"none logged"));
  const b=[S.body[d]!=null?"weight "+S.body[d]+" kg":"",S.waist[d]!=null?"waist "+S.waist[d]+" cm":"",o.steps!=null?o.steps+" steps":""].filter(Boolean);if(b.length)L.push("Body: "+b.join(", "));
  if(S.mj[d])L.push("Mounjaro injection"+(S.mj[d].dose?" "+S.mj[d].dose+" mg":"")+(S.mj[d].site?", "+S.mj[d].site:""));
  if(c)L.push("Check-in: "+[c.energy&&"energy "+c.energy+"/5",c.hunger&&"hunger "+c.hunger+"/5",c.sleep&&"sleep "+c.sleep+"/5",c.mood&&"mood "+c.mood+"/5",c.pain&&"pain: "+c.pain+(c.painWhere?" ("+c.painWhere+")":""),o.padel&&"played padel",c.side&&c.side.length&&"side effects: "+c.side.join(", "),c.note&&"note: "+c.note].filter(Boolean).join(", "));
  return L.join("\n");
}
function coachContext(n){
  const ds=[];for(let i=n-1;i>=0;i--)ds.push(addDays(D(),-i));
  const now=new Date();
  const mjL=mjDoses().slice(-6).map(x=>x.date+(x.dose?" "+x.dose+" mg":"")).join(", "),a=adjOf(D());
  return `${PROFILE}${a?`\nCALORIE TARGETS ARE CURRENTLY ADJUSTED by ${a>0?"+":""}${a} kcal on every day type (from the weight trend).`:""}${mjL?`\nRECENT MOUNJARO INJECTIONS: ${mjL}. Next due ${mjNext()}.`:""}${kitchenList().length?`\nMY KITCHEN (what I have at home, updated ${iso(new Date(S.kitchen.at))}): ${kitchenList().map(v=>v.name+(v.qty?" "+v.qty:"")).join(", ")}.`:""}\n\nNOW: ${now.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}, ${now.toTimeString().slice(0,5)}. The day I'm looking at in the app is ${D()}.\n\nMY LOG, last ${n} days (days with nothing logged may just be unlogged):\n${ds.map(dayFacts).join("\n\n")}\n\nTODAY'S PLAN: ${planOf(D()).meals.map(m=>m.slot+": "+m.r.n).join("; ")}. Workouts: ${planOf(D()).acts.map(a=>a[2]||PROG[a[0]].n).join(", ")}.`;
}

/* ---------- Apple Health steps (an iPhone Shortcut sends the count to the Worker) ---------- */
const HKK="fueltrain-hk";
const hkCfg=()=>lsGet(HKK)||{};
const hkSet=c=>lsSet(HKK,c);
let stepsAt=0;
async function stepsPull(force){const c=pushCfg(),hk=hkCfg();if(!c||!c.id||!hk.key||!PUSH_URL)return;if(!force&&Date.now()-stepsAt<6e4)return;stepsAt=Date.now();
  try{const r=await pushPost("/steps-get",{device:c.id,secret:c.secret});if(!r.ok)return;const j=await r.json();let ch=false;
    for(const[d,n]of Object.entries(j.steps||{})){if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!(n>=0))continue;const o=dayO(d);
      if(o.steps==null||o.stepsSrc!=="manual"||n>o.steps){if(o.steps!==n||o.stepsSrc!=="health"){S.days[d]={...o,steps:n,stepsSrc:"health"};ch=true}}}
    if(j.at&&j.at!==hk.last){hkSet({...hkCfg(),last:j.at});ch=true}
    // Something typed and not saved yet stays: only the steps box is refreshed then.
    if(ch){save();if(!unsaved())render();else if(tab==="train"&&!typed.has($("steps"))){const x=$("steps");x.dataset.was=x.value=dayO(D()).steps??""}}}catch(e){}}
async function hkSheet(){
  const c=pushCfg();if(!c||!c.id)return toast("Turn on Reminders in More first. Steps use the same server.",3500);
  let hk=hkCfg();
  if(!hk.key){const b=busy("Making your link…");try{const r=await pushPost("/steps-key",{device:c.id,secret:c.secret});const j=await r.json();b.done();if(!r.ok||!j.key)throw 0;hk={...hk,key:j.key};hkSet(hk)}catch(e){b.done();return toast("Couldn't reach your server. Try again.",3000)}}
  const link=`${PUSH_URL}/steps?k=${hk.key}&n=`;
  const h=sheet("Steps from Apple Health",`<p style="margin-top:0">Apple doesn't let web apps read Health, so a Shortcut on your iPhone sends today's step count to your Fuel &amp; Train server, and the app picks it up. One-time setup, about 2 minutes:</p>
    <ol class="steps"><li>Tap <b>Copy link</b> below.</li>
    <li>Open <b>Shortcuts</b> → <b>Automation</b> → <b>+</b> → <b>Time of Day</b>. Pick <b>21:00</b>, <b>Daily</b>, and <b>Run Immediately</b>. Tap Next → <b>New Blank Automation</b>.</li>
    <li>Add the action <b>Find Health Samples</b>. Set it to <b>Type is Steps</b> and <b>Start Date is Today</b>.</li>
    <li>Add <b>Calculate Statistics</b> and set it to <b>Sum</b> of Health Samples.</li>
    <li>Add <b>Get Contents of URL</b>. Paste the link, then tap right at its end (after <b>n=</b>) and pick the <b>Statistics</b> variable from the bar above the keyboard.</li>
    <li>Tap Done. Make 2 more the same way for <b>13:00</b> and <b>17:00</b> so steps update during the day.</li></ol>
    <p class="note">iPhone only lets Shortcuts read Health while the phone is unlocked, so a run at a moment it's locked is skipped; the next one catches up.</p>
    <button class="pri" id="hkCopy" style="width:100%">Copy link</button><button id="hkChk" style="width:100%;margin-top:8px">Check for steps now</button>`);
  h.q("#hkCopy").onclick=async()=>{try{await navigator.clipboard.writeText(link);toast("Link copied")}catch(e){prompt("Copy this link",link)}};
  h.q("#hkChk").onclick=async()=>{const b=busy("Checking…");await stepsPull(true);b.done();const x=hkCfg();toast(x.last?"Connected ✓ "+(dayO(iso(new Date())).steps??0).toLocaleString()+" steps today":"Nothing yet. Run the automation once from Shortcuts (tap it, then ▶).",3500)};
}

/* ---------- voice ---------- */
const canRec=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
const canVoice=()=>(aiRem().voice&&canRec())||!!SR;
function wavB64(buf){
  const sr=16000,ratio=buf.sampleRate/sr,len=Math.floor(buf.length/ratio),ch=buf.numberOfChannels,out=new Int16Array(len);
  const data=[...Array(ch)].map((_,i)=>buf.getChannelData(i));
  for(let i=0;i<len;i++){const s0=Math.floor(i*ratio),s1=Math.max(s0+1,Math.floor((i+1)*ratio));let v=0,n=0;for(let s=s0;s<s1&&s<buf.length;s++){for(let c=0;c<ch;c++)v+=data[c][s];n+=ch}v=n?v/n:0;out[i]=Math.max(-1,Math.min(1,v))*32767}
  const b=new ArrayBuffer(44+len*2),dv=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
  w(0,"RIFF");dv.setUint32(4,36+len*2,true);w(8,"WAVE");w(12,"fmt ");dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);w(36,"data");dv.setUint32(40,len*2,true);
  new Int16Array(b,44).set(out);
  const u=new Uint8Array(b);let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
// Opens a "listening" sheet; resolves with what was said, or "" if cancelled.
function listen(title){return new Promise(resolve=>{
  if(!canVoice()){toast(canRec()?"Voice needs the Claude link: More → Claude.":"Voice input isn't available on this phone.",3500);return resolve("")}
  const useRec=aiRem().voice&&canRec();let done=false,stream=null,rec=null,sr=null,chunks=[],t0=Date.now(),tick=null,heard="";
  const h=overlay(`<div class="sheet listen" style="z-index:45" role="dialog" aria-label="Listening"><div><h2>${esc(title||"Tell Claude")}</h2><button class="micbig on" id="liStop" aria-label="Done talking"><span>🎤</span></button>
    <p class="litime" id="liT">Starting the microphone…</p><p class="lisaid" id="liSaid"></p>
    <div class="mrow" style="justify-content:center"><button id="liX">Cancel</button><button class="pri" id="liGo">Done</button></div>
    <p class="note">Say it like you'd tell a friend: what you ate, roughly how much, where. Hebrew or English.</p></div></div>`);
  const end=txt=>{if(done)return;done=true;clearInterval(tick);try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}try{sr&&sr.abort()}catch(e){}dropOverlay(h);resolve(txt||"")};
  h.querySelector("#liX").onclick=()=>{if(rec&&rec.state!=="inactive"){rec.onstop=null;try{rec.stop()}catch(e){}}end("")};
  const finish=()=>{if(useRec){if(rec&&rec.state!=="inactive")rec.stop();else end("")}else{try{sr&&sr.stop()}catch(e){}setTimeout(()=>end(heard.trim()),400)}};
  h.querySelector("#liGo").onclick=finish;h.querySelector("#liStop").onclick=finish;
  const T=h.querySelector("#liT");
  tick=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);if(rec||sr)T.textContent="Listening… "+Math.floor(s/60)+":"+String(s%60).padStart(2,"0");if(s>=120)finish()},250);
  if(useRec){(async()=>{
    try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){toast(e&&e.name==="NotAllowedError"?"Allow the microphone: iPhone Settings → Fuel & Train (or Safari) → Microphone.":"Couldn't start the microphone.",4000);return end("")}
    if(done){stream.getTracks().forEach(t=>t.stop());return}
    const mt=["audio/mp4","audio/webm;codecs=opus","audio/webm"].find(m=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m));
    rec=new MediaRecorder(stream,mt?{mimeType:mt}:undefined);t0=Date.now();
    rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
    rec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());if(done)return;
      T.textContent="Turning your voice into text…";h.querySelector("#liStop").classList.remove("on");h.querySelector("#liGo").disabled=true;
      try{const blob=new Blob(chunks,{type:rec.mimeType||mt||"audio/mp4"});if(Date.now()-t0<600||!blob.size)throw new Error("short");
        const ab=await blob.arrayBuffer(),ac=new AudioContext();
        let buf;try{buf=await ac.decodeAudioData(ab)}finally{try{ac.close()}catch(e){}}
        const c=pushCfg(),r=await fetch(PUSH_URL+"/transcribe",{method:"POST",headers:{"content-type":"text/plain",...aiH(c)},body:wavB64(buf)});
        const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||"server "+r.status);
        if(!j.text){toast("I didn't catch anything. Try again a bit closer to the phone.",3500);return end("")}
        end(j.text)}
      catch(e){toast(e.message==="short"?"That was too short. Tap the mic and talk, then tap Done.":"Couldn't turn that into text. Try again or type it.",3500);end("")}};
    rec.start(1000)})()}
  else{try{sr=new SR();sr.lang=/^he/i.test(navigator.language||"")?"he-IL":"en-US";sr.continuous=true;sr.interimResults=true;t0=Date.now();
      sr.onresult=e=>{let f="",i="";for(const r of e.results)(r.isFinal?(f+=r[0].transcript+" "):(i+=r[0].transcript));heard=f;h.querySelector("#liSaid").textContent=(f+i).trim()};
      sr.onerror=e=>{toast(e.error==="not-allowed"?"Allow the microphone for this app in Settings":"Voice input didn't work here. Type it instead.",3500);end("")};
      sr.onend=()=>{if(!done)end(heard.trim())};sr.start()}catch(e){toast("Voice input didn't work here. Type it instead.",3000);end("")}}
})}
/* ---------- Tell Claude / photo → entries ---------- */
const ITEM={type:"object",additionalProperties:false,required:["name","foodId","amount","grams","kcal","p","c","f","fib","confidence"],properties:{
  name:{type:"string",description:"Short food name in English"},
  foodId:{type:"string",description:"Exact id from FOOD LIST when it is the same food, otherwise empty string"},
  amount:{type:"number",description:"If foodId is set: amount in that food's unit (grams or ml for foods listed per 100 g/ml, number of servings otherwise). If foodId is empty: grams."},
  grams:{type:"number",description:"Estimated weight in grams of the whole amount"},
  kcal:{type:"number"},p:{type:"number",description:"protein g"},c:{type:"number",description:"carbs g"},f:{type:"number",description:"fat g"},fib:{type:"number",description:"fiber g"},
  confidence:{type:"string",enum:["high","medium","low"]}}};
const PARSE_SCHEMA={type:"object",additionalProperties:false,required:["meal","items","activities","weight","steps","note"],properties:{
  meal:{type:"string",enum:[...MEALS,""]},
  items:{type:"array",items:ITEM},
  activities:{type:"array",items:{type:"object",additionalProperties:false,required:["kind","minutes"],properties:{kind:{type:"string",enum:Object.keys(PROG)},minutes:{type:"number"}}}},
  weight:{type:"number",description:"Body weight in kg if stated, else 0"},
  steps:{type:"number",description:"Step count if stated, else 0"},
  note:{type:"string",description:"One short sentence for me: what you assumed or what I should check. Empty if nothing."}}};
const PARSE_SYS=()=>`You turn what I ate or did into entries for my nutrition and training log. I may write in English or Hebrew, or send a photo of my food.

Rules:
- Match each food to FOOD LIST when it is the same food or a close generic equivalent, and use its id. Then "amount" is in that food's unit: grams (ml for milk) for foods listed per 100 g, number of servings for the others. kcal and macros must equal that food's values scaled to the amount.
- If nothing in the list matches, leave foodId empty, give grams as amount, and estimate kcal and macros for the whole amount from standard nutrition data.
- If I name one of MY RECIPES, split it into its ingredients with the recipe amounts (scaled if I say half, double, etc.).
- If I don't give an amount, use a typical portion for me. For photos, judge portions from plate size (dinner plate about 26 cm), cutlery and packaging. Include oil, sauces and drinks you can see. Count hidden cooking oil when food is clearly fried or roasted.
- Activities: only what I say I did. Weight and steps only if I state them, otherwise 0.
- meal: the meal I name, or "" if unclear.
- confidence: low when you are guessing the food or the portion.
- I often speak rather than type, so the text may be a voice transcription: casual, with filler words, self-corrections ("two eggs, no, three") or mixed Hebrew and English. Use what I finally meant.
- Restaurant, café and takeaway dishes: estimate from typical Israeli portions and preparation, including the oil, tahini, sauces and bread that usually come with them. Split a dish into its main parts so I can adjust each one.
- Never ask me questions. Make your best estimate and put the key assumption in note (e.g. "Assumed a café-size shakshuka with 3 eggs").

FOOD LIST (id | name | unit | values):
${foodCatalog()}

MY RECIPES:
${recipeCatalog()}`;
async function tellClaude(text,img,said){
  if(!hasAI())return needKey();
  if(!text&&!img)return toast("Type what you ate or did, or take a photo");
  const now=new Date(),content=[];
  if(img)content.push({type:"image",source:{type:"base64",media_type:"image/jpeg",data:img.data}});
  content.push({type:"text",text:`Now: ${now.toLocaleDateString("en-GB",{weekday:"long"})} ${now.toTimeString().slice(0,5)}. Logging for ${D()}.\n\n`+(img?"Photo of what I'm eating."+(text?" My notes: "+text:""):text)});
  runParse([{role:"user",content}],img,said);
}
async function runParse(msgs,img,said){
  const b=busy(img?"Claude is looking at your photo…":"Claude is reading that…");
  try{const res=await claude({system:PARSE_SYS(),messages:msgs,schema:PARSE_SCHEMA,effort:"medium",max:8000,model:foodModel(),cache:true,kind:"food",signal:b.signal});b.done();reviewSheet(res.data,msgs,res.j,img,said)}
  catch(e){b.done();aiError(e)}
}
function reviewSheet(data,msgs,j,img,said){
  const by=foodById(),d=D();
  const items=(data.items||[]).map(it=>{const f=it.foodId&&by[it.foodId]||null;return{...it,est:{kcal:it.kcal,p:it.p,c:it.c,f:it.f,fib:it.fib},f,amt:r1(it.amount)||0,base:r1(it.amount)||1}});
  const val=it=>{if(it.f)return macrosOf(it.f,it.amt);const s=it.amt/(it.base||1);const o={};for(const k of MK)o[k]=(+it.est[k]||0)*s;return o};
  const unitTxt=it=>it.f?(it.f.unit==="g"?(it.f.id==="milk-lf"?"ml":"g"):esc(it.f.serving)):"g";
  const h=sheet(img?"From your photo":"Claude understood",`${img?`<img src="${img.url}" alt="" class="revimg">`:""}${said?`<p class="said">“${esc(said)}”</p>`:""}
    ${data.note?`<p class="note" style="margin-top:0">${esc(data.note)}</p>`:""}
    ${items.length?`<label class="lbl">Meal<select id="rvMeal">${MEALS.map(m=>`<option ${m===(data.meal||guessMeal())?"selected":""}>${m}</option>`).join("")}</select></label>
    <div id="rvItems">${items.map((it,i)=>`<div class="rv" data-i="${i}"><input type="checkbox" checked><div><b>${esc(it.f?it.f.name:it.name)}</b>${it.f?(it.f.src==="label"?'<span class="tag ok">my food</span>':'<span class="tag est">est.</span>'):'<span class="tag ai">AI est.</span>'}${it.confidence==="low"?'<span class="tag warn">check</span>':""}<small class="mx"></small></div><div class="amt"><input type="number" step="any" inputmode="decimal" value="${it.amt}" aria-label="Amount"><span>${unitTxt(it)}</span></div></div>`).join("")}</div>
    <div class="preview" id="rvTot"></div>`:""}
    ${(data.activities||[]).map((a,i)=>`<label class="rvx"><input type="checkbox" checked data-act="${i}"> ${esc(PROG[a.kind]?PROG[a.kind].n:a.kind)} · ${r0(a.minutes)} min</label>`).join("")}
    ${data.weight>0?`<label class="rvx"><input type="checkbox" checked id="rvW"> Weight ${r1(data.weight)} kg</label>`:""}
    ${data.steps>0?`<label class="rvx"><input type="checkbox" checked id="rvS"> ${r0(data.steps).toLocaleString()} steps</label>`:""}
    ${!items.length&&!(data.activities||[]).length&&!(data.weight>0)&&!(data.steps>0)?'<p>Claude found nothing to log. Add more detail below.</p>':""}
    <button class="pri" id="rvGo" style="width:100%;margin-top:12px">Log it</button>
    <div class="fixrow"><input id="rvFix" placeholder="Not right? e.g. “it was 2 eggs, not 3”">${canVoice()?'<button id="rvMic" aria-label="Say the correction">🎤</button>':""}<button id="rvFixGo">Fix</button></div>`);
  const upd=()=>{const t={kcal:0,p:0,c:0,f:0,fib:0};h.querySelectorAll(".rv").forEach(row=>{const it=items[+row.dataset.i];it.amt=+row.querySelector(".amt input").value||0;it.on=row.querySelector("input[type=checkbox]").checked;const v=val(it);row.querySelector(".mx").textContent=`${r0(v.kcal)} kcal · P ${r1(v.p)} · C ${r1(v.c)} · F ${r1(v.f)}`;row.classList.toggle("off",!it.on);if(it.on)for(const k of MK)t[k]+=v[k]});
    const T=h.q("#rvTot");if(T)T.innerHTML=`<b>${r0(t.kcal)} kcal</b> · P ${r0(t.p)} g · C ${r0(t.c)} g · F ${r0(t.f)} g · Fiber ${r0(t.fib)} g`};
  h.querySelectorAll(".rv input").forEach(i=>i.oninput=upd);upd();
  h.q("#rvGo").onclick=()=>{
    const meal=h.q("#rvMeal")?h.q("#rvMeal").value:guessMeal();let n=0;
    for(const it of items){if(!it.on||!it.amt)continue;const v=val(it);n++;
      if(it.f)S.log.push({id:uid(),date:d,meal,name:it.f.name,foodId:it.f.id,qty:it.amt,qtyTxt:qtyText(it.f,it.amt),src:it.f.src==="label"?"label":"est",ai:1,ts:Date.now(),...v});
      else S.log.push({id:uid(),date:d,meal,name:it.name,qtyTxt:"~"+r0(it.amt)+" g",src:"ai",ai:1,ts:Date.now(),...v});}
    h.querySelectorAll("[data-act]").forEach(c=>{if(!c.checked)return;const a=data.activities[+c.dataset.act];if(!PROG[a.kind])return;const k=d+"_"+a.kind,w=S.works[k]||{};S.works[k]={...w,date:d,kind:a.kind,done:true,minutes:Math.max(w.minutes||0,r0(a.minutes)),ts:Date.now()};n++});
    if(h.q("#rvW")&&h.q("#rvW").checked){S.body[d]=r1(data.weight);n++}
    if(h.q("#rvS")&&h.q("#rvS").checked){S.days[d]={...dayO(d),steps:r0(data.steps)};n++}
    save();dropOverlay(h);toast(n?"Logged "+n+(n===1?" item":" items")+(d===D()?"":" on "+dayName(d)):"Nothing selected",n&&d!==D()?3000:0);render();
  };
  const fix=t=>{dropOverlay(h);runParse([...msgs,{role:"assistant",content:j.content},{role:"user",content:"Correction: "+t+"\nReturn the full corrected result."}],img,said)};
  h.q("#rvFixGo").onclick=()=>{const t=h.q("#rvFix").value.trim();if(!t)return toast("Type what to fix");fix(t)};
  if(h.q("#rvMic"))h.q("#rvMic").onclick=async()=>{const t=await listen("What should change?");if(t)fix(t)};
}
const LABEL_SCHEMA={type:"object",additionalProperties:false,required:["name","barcode","kcal","p","c","f","fib","servingG","note"],properties:{
  name:{type:"string",description:"Brand and product name in English (translate Hebrew)"},
  barcode:{type:"string",description:"Barcode digits if visible, else empty"},
  kcal:{type:"number",description:"per 100 g or 100 ml"},p:{type:"number",description:"protein per 100 g"},c:{type:"number",description:"carbs per 100 g"},f:{type:"number",description:"fat per 100 g"},fib:{type:"number",description:"fiber per 100 g, 0 if not shown"},
  servingG:{type:"number",description:"grams in one serving or pack if shown, else 0"},
  note:{type:"string",description:"Anything I should check, e.g. values you converted from per-serving. Empty if none."}}};
async function labelFlow(onFood){
  if(!hasAI())return needKey();
  let img;try{img=await pickPhoto()}catch(e){if(e.message!=="none")toast(e.message);return}
  const b=busy("Claude is reading the label…");
  try{const res=await claude({system:"You read nutrition facts labels (often Hebrew: אנרגיה = energy, חלבונים = protein, פחמימות = carbohydrates, שומנים = fat, סיבים תזונתיים = fiber, ל-100 גרם = per 100 g). Copy the per-100 g (or 100 ml) values exactly as printed. If only per-serving values are printed, convert to per 100 g and say so in note. If energy is only in kJ, divide by 4.184.",messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:"image/jpeg",data:img.data}},{type:"text",text:"Read this label."}]}],schema:LABEL_SCHEMA,effort:"low",max:4000,model:foodModel(),kind:"food",signal:b.signal});
    b.done();const x=res.data,code=(x.barcode||"").replace(/\D/g,"");
    productSheet(validCode(code)?code:null,{product_name:x.name,serving_quantity:x.servingG||"",nutriments:{"energy-kcal_100g":x.kcal,proteins_100g:x.p,carbohydrates_100g:x.c,fat_100g:x.f,fiber_100g:x.fib}},"label",onFood||((f,g)=>addSheet(guessMeal(),f,g)),x.note);
  }catch(e){b.done();aiError(e)}
}
function logSheet(){
  const has=hasAI(),v=canVoice();
  const h=sheet("Log",`<p class="note" style="margin-top:0">Tell Claude what you ate or did, the way you'd say it to a friend. It estimates calories, protein, carbs, fat and fiber, and you check before it's logged.</p>
  ${v?'<button class="pri talk" id="lgMic"><span>🎤</span> Speak</button>':""}
  <textarea id="lgT" rows="4" placeholder="${v?"Or type it":"Type it"}: e.g. big shakshuka at a café with 2 slices of bread and a cappuccino with oat milk · walked 40 min · weight 88.2"></textarea>
  <button class="${v?"":"pri"}" id="lgGo" style="width:100%;margin-top:8px">Send to Claude</button>${has?"":'<p class="note">Claude needs to be connected first: More → Claude.</p>'}
  <div class="lgrid"><button data-l="photo">${CAM}<span>Meal photo</span></button><button data-l="label">${CAM}<span>Label photo</span></button><button data-l="scan"><b>▥</b><span>Barcode</span></button>
  <button data-l="search"><b>⌕</b><span>Search foods</span></button><button data-l="meal"><b>★</b><span>Favourites & recipes</span></button><button data-l="quick"><b>+</b><span>Quick add kcal</span></button></div>`);
  const ta=h.q("#lgT"),close=()=>{vkClose();dropOverlay(h)};
  h.q("#lgGo").onclick=()=>{const t=ta.value.trim();if(!t)return toast("Type what you ate or did");close();tellClaude(t)};
  if(h.q("#lgMic"))h.q("#lgMic").onclick=async()=>{if(!hasAI())return needKey();const typed=ta.value.trim(),t=await listen();if(!t)return;close();tellClaude((typed?typed+" ":"")+t,null,t)};
  h.querySelectorAll("[data-l]").forEach(b=>b.onclick=async()=>{const l=b.dataset.l,t=ta.value.trim();
    if(l==="photo"){if(!hasAI())return needKey();try{const img=await pickPhoto(1024);close();tellClaude(t,img)}catch(e){if(e.message!=="none")toast(e.message)}return}
    close();
    if(l==="label")return labelFlow();
    if(l==="scan")return scanFlow(f=>addSheet(guessMeal(),f));
    addSheet(guessMeal(),null,null,l==="search"?"food":l)});
}
const CAM='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-3px"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

/* ---------- today ---------- */
function today(){
  const d=D(),P=planOf(d),isToday=d===iso(new Date());
  const ban=[];
  if(isToday&&[1,4].includes(parse(d).getDay())&&!S.checks[d])ban.push(`<div class="banner"><span>Twice-weekly check-in: how are you feeling? 3 taps.</span><button class="sm pri" data-b="check">Check in</button></div>`);
  {const nx=mjNext();if(isToday&&nx===d&&!S.mj[d])ban.push(`<div class="banner"><span>Mounjaro injection today.</span><button class="sm pri" data-b="mj">Log it</button></div>`)}
  if(S.log.length>10&&(!S.backupAt||Date.now()-S.backupAt>7*864e5))ban.push(`<div class="banner"><span>Your log is only on this phone. Last backup: ${S.backupAt?new Date(S.backupAt).toLocaleDateString():"never"}.</span><button class="sm" data-b="backup">Back up</button></div>`);
  $("tBanner").innerHTML=ban.join("");
  $("tBanner").querySelectorAll("[data-b]").forEach(b=>b.onclick=()=>b.dataset.b==="check"?go("coach"):b.dataset.b==="mj"?mjSheet(d):$("exp").click());
  $("tSummary").innerHTML=ringHTML(d);
  const added=Object.values(S.works).filter(w=>w.date===d&&w.done&&!P.acts.some(a=>a[0]===w.kind)).map(w=>[w.kind,w.minutes||0,null,true]);
  $("tWork").innerHTML=[...P.acts,...added].map(([k,min,label,extra])=>{const w=S.works[d+"_"+k],pr=PROG[k],n=pr.ex&&!extra?exOf(d,k).length:0;
    return `<div class="wrow"><span class="dot" style="background:${COL[k]}"></span><b>${esc(label||pr.n)}</b>${extra?'<span class="tag ai">added</span>':""}${w&&w.done?'<span class="tag ok">done</span>':""}<span class="note">${n?n+" exercises · ":""}${min} min</span></div>`}).join("")+
    `${P.wo?`<p class="note">${P.wo==="day"?"Edited for this day.":"Your weekly version."}</p>`:""}<div class="mrow" style="margin-top:8px"><button class="sm" id="woAddT">+ Add workout</button><button class="sm" id="woEdit">Edit workouts</button><button class="sm pri" id="goTrain">Log training</button></div>`;
  $("woEdit").onclick=()=>workEdit(d);
  $("woAddT").onclick=()=>addWorkout(d);
  $("goTrain").onclick=()=>go("train");
}
function logRecipe(r,meal,planIdx,mult){
  const by=foodById(),x=recipeMacros(r,by),m=mult||1,v={};for(const k of MK)v[k]=x[k]*m;
  S.log.push({id:uid(),date:D(),meal,name:r.n,qtyTxt:r.it?"1 portion":"estimate",qtyBase:r.it?"1 portion":"estimate",mult:m,base:x,src:r.est?"est":(r.it.some(([id])=>by[id]&&by[id].src!=="label")?"mix":"label"),items:r.it||null,plan:planIdx,ts:Date.now(),...v});
  const e=S.log[S.log.length-1];if(m!==1)e.qtyTxt=portionTxt(m);save();
}
const portionTxt=m=>(m===0.5?"½":m===1.5?"1½":m===0.75?"¾":m===1.25?"1¼":r1(m))+" portion"+(m>1?"s":"");

/* ---------- add a workout you did (extra padel, a walk, anything not planned) ---------- */
function addWorkout(d){
  const P=planOf(d),have=new Set(Object.values(S.works).filter(w=>w.date===d&&w.done).map(w=>w.kind));
  const ks=Object.keys(PROG).filter(k=>!have.has(k));
  if(!ks.length)return toast("Everything is already logged for this day");
  const h=sheet("Add workout",`<p class="note" style="margin-top:0">Logs it as done for ${d===iso(new Date())?"today":parse(d).toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"})}.</p>
    <div class="seg" id="awK">${ks.map((k,i)=>`<button data-k="${k}" class="${i===0?"on":""}">${esc(PROG[k].n.replace(/ ·.*$/,""))}</button>`).join("")}</div>
    <label class="lbl">Minutes<input id="awM" type="number" inputmode="numeric" value=""></label>
    <button class="pri" id="awGo" style="width:100%;margin-top:12px">Add</button>`);
  const forToday=d===iso(new Date());let k=ks[0];const defMin=k=>{const a=P.acts.find(x=>x[0]===k);return a?a[1]:k==="padel"?90:PROG[k].time?parseInt(PROG[k].time)||30:30};
  h.q("#awM").value=defMin(k);
  h.querySelectorAll("#awK [data-k]").forEach(b=>b.onclick=()=>{k=b.dataset.k;h.querySelectorAll("#awK [data-k]").forEach(x=>x.classList.toggle("on",x===b));h.q("#awM").value=defMin(k)});
  h.q("#awGo").onclick=()=>{if(forToday)d=shownToday; // it says "today": left open overnight, that is the new day. A day it names stays.
    const m=+h.q("#awM").value||0,w=S.works[d+"_"+k]||{};S.works[d+"_"+k]={...w,date:d,kind:k,done:true,minutes:m,ts:Date.now()};
    vkClose();save();dropOverlay(h);toast(PROG[k].ex?"Added. Log your sets in Train":"Added "+PROG[k].n.replace(/ ·.*$/,""),2400);
    if(d===shownToday&&d<iso(new Date())&&PROG[k].ex){trainOpen=k;if(tab!=="train")return go("train")} // just after midnight: open it, so its sets go on the same day
    render()};
}

/* ---------- edit the day's workouts ---------- */
function workEdit(d){
  const dt=parse(d),wname=dt.toLocaleDateString(undefined,{weekday:"long"}),wk=weekOf(dt),WO=workOver(d);
  let acts=JSON.parse(JSON.stringify((WO&&WO.acts)||planFor(dt).acts));
  const ex={};for(const k of Object.keys(PROG))if(PROG[k].ex)ex[k]=JSON.parse(JSON.stringify(exOf(d,k)));
  const h=sheet("Edit workouts",`<p class="note" style="margin-top:0">${esc(wname)}, week ${wk+1}. Change minutes, remove or add activities, and adjust the exercises.</p><div id="woL"></div>
    <div class="fixrow"><select id="woK"></select><button id="woAdd">Add</button></div>
    <label class="rvx"><input type="checkbox" id="woW" ${S.workw[workKey(d)]&&!S.workx[d]?"checked":""}> Use this every ${esc(wname)} of week ${wk+1}</label>
    <button class="pri" id="woGo" style="width:100%">Save</button>
    ${WO?'<button class="sm" id="woReset" style="margin-top:10px">Back to the original plan</button>':""}`);
  const read=()=>{h.querySelectorAll("[data-a]").forEach(x=>{acts[+x.dataset.a][1]=+x.value||0});
    h.querySelectorAll("[data-xk]").forEach(x=>{const r=ex[x.dataset.xk][+x.dataset.xj],f=x.dataset.xf;r[f==="n"?0:f==="kg"?1:f==="s"?2:3]=f==="n"?x.value:(+x.value||0)})};
  const draw=()=>{
    h.q("#woL").innerHTML=acts.map(([k,min,label],i)=>`<div class="woa"><div class="woh"><span class="dot" style="background:${COL[k]}"></span><b>${esc(label||PROG[k].n)}</b><input type="number" inputmode="numeric" data-a="${i}" value="${min}" aria-label="Minutes"><span class="note" style="margin:0">min</span><button class="x" data-ra="${i}" aria-label="Remove">×</button></div>
      ${PROG[k].ex?`<div class="woex">${ex[k].map((e,j)=>`<div class="wor"><input data-xk="${k}" data-xj="${j}" data-xf="n" value="${esc(e[0])}" aria-label="Exercise"><input type="number" step="0.5" inputmode="decimal" data-xk="${k}" data-xj="${j}" data-xf="kg" value="${e[1]}" aria-label="kg"><input type="number" inputmode="numeric" data-xk="${k}" data-xj="${j}" data-xf="s" value="${e[2]}" aria-label="Sets"><input type="number" inputmode="numeric" data-xk="${k}" data-xj="${j}" data-xf="r" value="${e[3]}" aria-label="Reps"><button class="x" data-rx="${k}" data-rj="${j}" aria-label="Remove exercise">×</button></div>`).join("")}
      <div class="worh"><span>exercise</span><span>kg</span><span>sets</span><span>reps</span><span></span></div><button class="sm" data-addx="${k}">+ Exercise</button></div>`:""}</div>`).join("")||'<p class="note">Rest day: nothing planned.</p>';
    h.q("#woK").innerHTML=Object.keys(PROG).filter(k=>!acts.some(a=>a[0]===k)).map(k=>`<option value="${k}">${PROG[k].n}</option>`).join("");
    h.querySelectorAll("[data-ra]").forEach(b=>b.onclick=()=>{read();acts.splice(+b.dataset.ra,1);draw()});
    h.querySelectorAll("[data-rx]").forEach(b=>b.onclick=()=>{read();ex[b.dataset.rx].splice(+b.dataset.rj,1);draw()});
    h.querySelectorAll("[data-addx]").forEach(b=>b.onclick=()=>{read();ex[b.dataset.addx].push(["New exercise",0,3,12]);draw()});
  };
  draw();
  h.q("#woAdd").onclick=()=>{const k=h.q("#woK").value;if(!k)return;read();acts.push([k,PROG[k].time?parseInt(PROG[k].time)||30:30]);draw()};
  h.q("#woGo").onclick=()=>{read();const used={};for(const[k]of acts)if(ex[k])used[k]=ex[k].filter(e=>String(e[0]).trim()).map(e=>[String(e[0]).trim(),+e[1]||0,Math.max(1,Math.min(4,+e[2]||3)),+e[3]||10]);
    const o={acts,ex:used};
    if(h.q("#woW").checked){S.workw[workKey(d)]=o;delete S.workx[d]}else S.workx[d]=o;
    vkClose();save();dropOverlay(h);toast("Workouts saved");render()};
  if(h.q("#woReset"))h.q("#woReset").onclick=()=>{const day=!!S.workx[d];delete S.workx[d];if(!day||(S.workw[workKey(d)]&&confirm("Also stop using your version on every "+wname+"?")))delete S.workw[workKey(d)];save();dropOverlay(h);toast("Back to the plan");render()};
}

/* ---------- ingredient list editor (planned meals and logged meals) ---------- */
function ingUI(h,pre,items,onChange){
  const by=foodById(),L=h.q("#"+pre+"I"),q=h.q("#"+pre+"Q"),res=h.q("#"+pre+"Res");
  const unit=f=>f.unit==="g"?(f.id==="milk-lf"?"ml":"g"):esc(f.serving);
  const draw=()=>{L.innerHTML=items.map(([id,qq],j)=>{const f=by[id];if(!f)return "";const v=macrosOf(f,qq);
      return `<div class="rv" style="grid-template-columns:minmax(0,1fr) auto auto"><div><b>${esc(f.name)}</b><small>${r0(v.kcal)} kcal · P ${r1(v.p)}</small></div><div class="amt"><input type="number" step="any" inputmode="decimal" data-j="${j}" value="${esc(qq)}" aria-label="Amount of ${esc(f.name)}"><span>${unit(f)}</span></div><button class="x" data-rm="${j}" aria-label="Remove ${esc(f.name)}">×</button></div>`}).join("")||'<p class="note">No ingredients. Search below to add.</p>';
    L.querySelectorAll("[data-j]").forEach(x=>x.oninput=()=>{const j=+x.dataset.j;items[j][1]=+x.value||0;const f=by[items[j][0]],v=macrosOf(f,items[j][1]);x.closest(".rv").querySelector("small").textContent=`${r0(v.kcal)} kcal · P ${r1(v.p)}`;onChange()});
    L.querySelectorAll("[data-rm]").forEach(x=>x.onclick=()=>{items.splice(+x.dataset.rm,1);draw();onChange()})};
  q.oninput=()=>{const s=q.value.trim().toLowerCase();if(!s){res.hidden=true;return}const fs=allFoods().filter(f=>f.name.toLowerCase().includes(s)).slice(0,8);res.hidden=false;
    res.innerHTML=fs.map(f=>`<button data-add="${esc(f.id)}">${esc(f.name)}<span>${esc(f.kcal)} kcal / ${f.unit==="g"?"100 g":esc(f.serving)}</span></button>`).join("")||'<p class="note" style="padding:8px">No match. Add it in More → My foods.</p>';
    res.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{const f=by[b.dataset.add];items.push([f.id,f.unit==="g"?(f.servingG||100):1]);q.value="";res.hidden=true;draw();onChange();vkClose()})};
  draw();return{draw};
}

/* ---------- edit a planned meal ---------- */
function mealEdit(d,i){
  const P=planOf(d),m=i==null?null:P.meals[i],dt=parse(d),dow=dt.getDay(),wk=weekOf(dt),wname=dt.toLocaleDateString(undefined,{weekday:"long"});
  const src=m?m.r:{n:"",it:[]},est=!!src.est;
  const items=(src.it||[]).map(([id,q])=>[id,q]),slot=m?mealOf(m.slot):guessMeal();
  const by=foodById(),wkey=dow+"_"+wk+"_"+i;
  const h=sheet(m?"Edit meal":"Add a meal to "+(d===iso(new Date())?"today":wname),`
    <input id="meN" value="${esc(src.n)}" placeholder="Meal name" aria-label="Meal name">
    <div class="grid2"><label class="lbl">Meal<select id="meS">${MEALS.map(x=>`<option ${x===slot?"selected":""}>${x}</option>`).join("")}</select></label>
    <label class="lbl">Start from a recipe<select id="meR"><option value="">—</option>${Object.entries(R).filter(([k,r])=>r.it).map(([k,r])=>`<option value="${k}">${esc(r.n)}</option>`).join("")}</select></label></div>
    ${est?`<p class="note">Eating out: your best estimate.</p><div class="grid2">${[["kcal","kcal"],["p","Protein g"],["c","Carbs g"],["f","Fat g"],["fib","Fiber g"]].map(([k,l])=>`<label class="lbl">${l}<input data-est="${k}" type="number" inputmode="decimal" value="${r0(src.est[k])}"></label>`).join("")}</div>`
    :`<h3 style="margin-top:12px">Ingredients</h3><div id="meI"></div>
    <div style="position:relative"><input id="meQ" placeholder="+ Add an ingredient (search)" autocomplete="off" style="margin-top:8px"><div class="results" id="meRes" hidden></div></div>`}
    <label class="lbl">How to make it (optional)<textarea id="meH" rows="2">${esc(src.how||"")}</textarea></label>
    <div class="preview" id="meT"></div>
    ${m&&!m.extra?`<label class="rvx"><input type="checkbox" id="meW"> Use this every ${esc(wname)} of week ${wk+1}, not just this day</label>`:""}
    <button class="pri" id="meGo" style="width:100%;margin-top:6px">Save</button>
    <div class="mrow" style="margin-top:10px">${m&&(m.edited||m.wedited)?`<button class="sm" id="meReset">Back to the original plan</button>`:""}${m&&m.extra?`<button class="sm danger" id="meDel">Remove this meal</button>`:""}<button class="sm" id="meFav">☆ Save as favourite</button></div>`);
  const cur=()=>{if(est){const e={};h.querySelectorAll("[data-est]").forEach(x=>e[x.dataset.est]=+x.value||0);return{n:h.q("#meN").value.trim()||src.n||"My meal",est:e,how:h.q("#meH").value.trim()||undefined}}
    return{n:h.q("#meN").value.trim()||"My meal",it:items.filter(([id,q])=>by[id]&&q>0),how:h.q("#meH").value.trim()||undefined}};
  const tot_=()=>{const x=recipeMacros(cur(),by);h.q("#meT").innerHTML=`<b>${r0(x.kcal)} kcal</b> · P ${r0(x.p)} g · C ${r0(x.c)} g · F ${r0(x.f)} g · Fiber ${r0(x.fib)} g`};
  let ui=null;
  if(est)h.querySelectorAll("[data-est]").forEach(x=>x.oninput=tot_);else ui=ingUI(h,"me",items,tot_);
  tot_();
  h.q("#meR").onchange=()=>{const r=R[h.q("#meR").value];if(!r)return;if(est)return toast("This is an eating-out estimate; change the numbers instead");items.splice(0,items.length,...r.it.map(([id,q])=>[id,q]));h.q("#meN").value=r.n;h.q("#meH").value=r.how||"";ui.draw();tot_()};
  const updLogged=(r,pid)=>{const e=S.log.find(x=>x.date===d&&x.plan===pid);if(!e)return false;const x=recipeMacros(r,by),mu=e.mult||1;
    Object.assign(e,{name:r.n,items:r.it||null,base:x,meal:mealOf(r.slot||e.meal)});for(const k of MK)e[k]=x[k]*mu;return true};
  h.q("#meGo").onclick=()=>{const r={...cur(),slot:h.q("#meS").value};
    if(!est&&!r.it.length)return toast("Add at least one ingredient");
    const X=(S.planx[d]=S.planx[d]||{m:{},extra:[]});X.m=X.m||{};X.extra=X.extra||[];
    if(!m){r.xid=uid();X.extra.push(r)}
    else if(m.extra){r.xid=m.r.xid;const j=X.extra.findIndex(x=>x&&x.xid===m.r.xid);if(j>=0)X.extra[j]=r;else X.extra.push(r)}
    else if(h.q("#meW")&&h.q("#meW").checked){S.planw[wkey]=r;delete X.m[i]}
    else X.m[i]=r;
    const up=m?updLogged(r,m.pid):false;save();dropOverlay(h);toast(up?"Saved. Your logged entry was updated too":"Saved");render()};
  if(h.q("#meReset"))h.q("#meReset").onclick=()=>{if(S.planx[d]&&S.planx[d].m)delete S.planx[d].m[i];if(m.wedited&&confirm("Also stop using your edit on every "+wname+"?"))delete S.planw[wkey];
    const r=planOf(d).meals[i].r;updLogged(r,m.pid);save();dropOverlay(h);toast("Back to the plan");render()};
  if(h.q("#meDel"))h.q("#meDel").onclick=()=>{const ex=S.planx[d].extra,j=ex.findIndex(x=>x&&x.xid===m.r.xid),r=ex[j],linked=S.log.filter(x=>x.date===d&&x.plan===m.pid);
    S.planx[d].extra=ex.filter(x=>x&&x.xid!==m.r.xid);linked.forEach(x=>delete x.plan);save();dropOverlay(h);render();const left=linked.map(x=>x.plan); // render may link them to a same-named planned meal
    if(r)undoable("Meal removed from the plan",()=>{const X=S.planx[d]=S.planx[d]||{};X.extra=X.extra||[];if(!X.extra.some(x=>x&&x.xid===r.xid))X.extra.splice(Math.min(j,X.extra.length),0,r);
      linked.forEach((x,n)=>{if(x.plan===left[n]&&S.log.includes(x))x.plan=m.pid})})};
  h.q("#meFav").onclick=()=>{const r=cur(),x=recipeMacros(r,by);S.favs=[{id:uid(),name:r.n,entries:[{name:r.n,qtyTxt:"1 portion",qtyBase:"1 portion",mult:1,base:x,items:r.it||null,src:r.est?"est":"mix",...x}]},...S.favs];save();toast("Saved to favourites")};
}

/* ---------- food ---------- */
function food(){
  const d=D();$("fRing").innerHTML=ringHTML(d);
  const y=addDays(d,-1);
  $("diary").innerHTML=MEALS.map(m=>{const es=entries(d).filter(e=>e.meal===m).sort((a,b)=>a.ts-b.ts),k=es.reduce((a,e)=>a+(+e.kcal||0),0),p=es.reduce((a,e)=>a+(+e.p||0),0),ye=entries(y).filter(e=>e.meal===m);
    return `<div class="mealh"><h3>${m}</h3><span>${r0(k)} kcal · ${r0(p)} g P</span></div>${es.length?es.map(e=>`<button class="li ent" data-ed="${esc(e.id)}"><div>${esc(e.name)}${e.src==="ai"?'<span class="tag ai">AI est.</span>':e.src==="est"||e.src==="mix"?'<span class="tag est">est.</span>':""}<small>${esc(e.qtyTxt||"")}${e.changed?" · adjusted":""} · P ${r1(e.p)} · C ${r1(e.c)} · F ${r1(e.f)}</small></div><span class="v">${r0(+e.kcal)}</span></button>`).join(""):`<p class="note">Nothing yet</p>`}
    <div class="mrow"><button class="sm" data-add="${m}">+ ${m}</button>${!es.length&&ye.length?`<button class="sm" data-copy="${m}">Copy yesterday (${r0(ye.reduce((a,e)=>a+(+e.kcal||0),0))} kcal)</button>`:""}${es.length?`<button class="sm" data-fav="${m}">☆ Save as favourite</button>`:""}</div>`}).join("")+`<p class="note">Tap an entry to change the amount, what was in it, the meal, or delete it.</p>`;
  $("diary").querySelectorAll("[data-ed]").forEach(b=>b.onclick=()=>{const e=S.log.find(x=>x.id===b.dataset.ed);if(e)editSheet(e)});
  $("diary").querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>addSheet(b.dataset.add));
  $("diary").querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>{const m=b.dataset.copy;entries(y).filter(e=>e.meal===m).forEach(e=>{const{plan,...rest}=e;S.log.push({...rest,id:uid(),date:d,ts:Date.now()})});save();toast("Copied");render()});
  $("diary").querySelectorAll("[data-fav]").forEach(b=>b.onclick=()=>{const m=b.dataset.fav,es=entries(d).filter(e=>e.meal===m);const name=prompt("Name this favourite",es.length===1?es[0].name:"My "+m.toLowerCase());if(!name)return;
    S.favs=[{id:uid(),name,entries:es.map(({id,date,ts,plan,meal,...r})=>r)},...S.favs];save();toast("Saved to favourites")});
  kitchenCard();
}
$("addBtn").onclick=()=>logSheet();$("fab").onclick=()=>logSheet();
/* ---------- my kitchen: what's in the fridge and cupboards ---------- */
const PLACES=["Fridge","Freezer","Fruit & veg","Cupboard"];
const KITCHEN_SCHEMA={type:"object",additionalProperties:false,required:["items","note"],properties:{
  items:{type:"array",items:{type:"object",additionalProperties:false,required:["name","qty","place"],properties:{name:{type:"string",description:"Short English name, e.g. Eggs, Cottage cheese 5%, Chicken breast"},qty:{type:"string",description:"Short amount, e.g. 10, 1 kg, 2 packs, half left. Empty if unknown."},place:{type:"string",enum:PLACES}}}},
  note:{type:"string",description:"One short sentence: what changed, or what you weren't sure about. Empty if nothing."}}};
const kitchenList=()=>(S.kitchen&&S.kitchen.items)||[];
function kitchenCard(){const el=$("kitchen");if(!el)return;const it=kitchenList(),at=S.kitchen&&S.kitchen.at;
  el.innerHTML=`<div class="askh"><h2>My kitchen</h2>${at?`<span class="note" style="margin:0">updated ${new Date(at).toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})}</span>`:""}</div>
  <p class="note" style="margin-top:0">${it.length?"What you have at home. Claude uses it for advice; nothing here is logged as eaten.":"Tell Claude what you bought or have at home, or snap the fridge or a receipt. Nothing here is logged as eaten; it's so you and Claude know what's in stock."}</p>
  <div class="mrow">${canVoice()?'<button class="sm pri" id="kSpeak">🎤 Tell</button>':""}<button class="sm" id="kPhoto">${CAM} Photo</button></div>
  <div class="fixrow"><input id="kText" placeholder="e.g. bought 10 eggs and 2 cottage · finished the milk"><button id="kGo">Update</button></div>
  ${it.length?PLACES.map(p=>{const x=it.map((v,i)=>({...v,i})).filter(v=>v.place===p);return x.length?`<h3 style="margin-top:12px">${p}</h3><div class="kit">${x.map(v=>`<span class="kchip">${esc(v.name)}${v.qty?` <small>${esc(v.qty)}</small>`:""}<button data-kx="${v.i}" aria-label="Remove ${esc(v.name)}">×</button></span>`).join("")}</div>`:""}).join(""):""}`;
  if($("kSpeak"))$("kSpeak").onclick=async()=>{if(!hasAI())return needKey();const t=await listen("What did you buy or use up?");if(t)kitchenUpdate(t,null,t)};
  $("kPhoto").onclick=async()=>{if(!hasAI())return needKey();try{const img=await pickPhoto();kitchenUpdate($("kText").value.trim(),img)}catch(e){if(e.message!=="none")toast(e.message)}};
  $("kGo").onclick=()=>{const t=$("kText").value.trim();if(!t)return toast("Type what you bought or used up");vkClose();kitchenUpdate(t)};
  el.querySelectorAll("[data-kx]").forEach(b=>b.onclick=()=>{vkClose();const old=S.kitchen,l=[...kitchenList()],i=+b.dataset.kx,it=l[i];if(!it)return;l.splice(i,1);const now=S.kitchen={items:l,at:Date.now()};save();render();
    undoable("Removed "+(it.name||"the item"),()=>{if(S.kitchen===now)S.kitchen=old;else if(!kitchenList().some(v=>v&&String(v.name).toLowerCase()===String(it.name).toLowerCase())){const k=[...kitchenList()];k.splice(Math.min(i,k.length),0,it);S.kitchen={...S.kitchen,items:k}}})});
}
async function kitchenUpdate(text,img,said){
  if(!hasAI())return needKey();
  const cur=kitchenList().map(v=>`${v.place} | ${v.name} | ${v.qty}`).join("\n")||"(empty)";
  const content=[];if(img)content.push({type:"image",source:{type:"base64",media_type:"image/jpeg",data:img.data}});
  content.push({type:"text",text:`CURRENT LIST (place | name | amount):\n${cur}\n\n${img?"Photo (fridge, cupboard, shopping or a receipt)."+(text?" My notes: "+text:""):"What I said: "+text}`});
  const b=busy(img?"Claude is looking at your photo…":"Updating your kitchen…");
  try{const res=await claude({system:`You keep the list of food I have at home (Israel; receipts and packs are often in Hebrew: translate names to short English). Apply what I tell you or what the photo shows to CURRENT LIST and return the complete updated list.
- Bought or have: add it, or increase the amount of a matching item. A fridge or cupboard photo shows what's there now for that place: add what you see and keep other places as they are.
- Finished, used up, threw away: remove it. Used some: lower the amount.
- Keep items I didn't mention unchanged. Merge duplicates. Skip non-food (bags, cleaning products).
- place: Fridge, Freezer, Fruit & veg (fresh produce kept out or in the drawer), Cupboard (dry and long-life).
- What I say may be a voice transcription: casual, mixed Hebrew and English, with self-corrections. Never ask questions.`,messages:[{role:"user",content}],schema:KITCHEN_SCHEMA,effort:"low",model:foodModel(),signal:b.signal});b.done();kitchenReview(res.data,said)}
  catch(e){b.done();aiError(e)}}
function kitchenReview(data,said){
  const old=new Map(kitchenList().map(v=>[v.name.toLowerCase(),v])),nw=data.items||[],gone=kitchenList().filter(v=>!nw.some(x=>x.name.toLowerCase()===v.name.toLowerCase()));
  const tag=v=>{const o=old.get(v.name.toLowerCase());return !o?'<span class="tag ok">new</span>':o.qty!==v.qty?'<span class="tag ai">changed</span>':""};
  const h=sheet("Your kitchen",`${said?`<p class="said">“${esc(said)}”</p>`:""}${data.note?`<p class="note" style="margin-top:0">${esc(data.note)}</p>`:""}
    ${PLACES.map(p=>{const x=nw.filter(v=>v.place===p);return x.length?`<h3 style="margin-top:10px">${p}</h3>${x.map(v=>`<div class="li"><div>${esc(v.name)}${v.qty?` <small style="display:inline">${esc(v.qty)}</small>`:""}${tag(v)}</div></div>`).join("")}`:""}).join("")}
    ${gone.length?`<p class="note">Removed: ${gone.map(v=>esc(v.name)).join(", ")}</p>`:""}
    <button class="pri" id="kSave" style="width:100%;margin-top:12px">Save</button>`);
  h.q("#kSave").onclick=()=>{S.kitchen={items:nw.map(({name,qty,place})=>({name,qty,place})),at:Date.now()};save();dropOverlay(h);toast("Kitchen updated");render()};
}
// Still finishing yesterday's log just after midnight (see rollDay): that's a late dinner, not breakfast.
function guessMeal(){const h=new Date().getHours();if(h<4&&D()===shownToday&&shownToday<iso(new Date()))return"Dinner";return h<11?"Breakfast":h<15?"Lunch":h<18?"Snacks":"Dinner"}
function editSheet(e){
  const by=foodById(),f=e.foodId&&by[e.foodId],byQty=!!(f&&e.qty),mult=e.mult||1;
  const items=!byQty&&Array.isArray(e.items)&&e.items.length?e.items.map(([id,q])=>[id,q]):null;
  let base=e.base||Object.fromEntries(MK.map(k=>[k,(+e[k]||0)/mult]));
  const h=sheet("Edit entry",`<input id="eN" value="${esc(e.name)}" aria-label="Name">
    <label class="lbl">Meal<select id="eM">${MEALS.map(m=>`<option ${m===e.meal?"selected":""}>${m}</option>`).join("")}</select></label>
    ${byQty?`<label class="lbl">Amount (${f.unit==="g"?(f.id==="milk-lf"?"ml":"grams"):esc(f.serving)+"s"})<input id="eQ" type="number" step="any" inputmode="decimal" value="${esc(e.qty)}"></label>`
      :`${items?`<h3 style="margin-top:12px">What was in it <span class="note" style="font-weight:400">(1 portion)</span></h3><div id="eiI"></div><div style="position:relative"><input id="eiQ" placeholder="+ Add an ingredient (search)" autocomplete="off" style="margin-top:8px"><div class="results" id="eiRes" hidden></div></div>`:""}<label class="lbl">Portion</label><div class="seg" id="eP">${[0.5,0.75,1,1.25,1.5,2].map(m=>`<button data-p="${m}" class="${m===mult?"on":""}">${m===0.5?"½":m===0.75?"¾":m===1.25?"1¼":m===1.5?"1½":m}×</button>`).join("")}</div><input id="eX" type="number" step="any" inputmode="decimal" value="${esc(mult)}" style="margin-top:8px" aria-label="Multiplier">`}
    <div class="preview" id="ePrev"></div>
    <button class="pri" id="eGo" style="width:100%">Save</button>
    <div class="mrow" style="margin-top:10px"><button class="sm" id="eFav">☆ Favourite</button><button class="sm" id="eDup">Log again</button><button class="sm danger" id="eDel">Delete</button></div>`);
  const calc=()=>{if(byQty)return macrosOf(f,+h.q("#eQ").value||0);if(items)base=recipeMacros({it:items.filter(([id,q])=>by[id]&&q>0)},by);const m=+h.q("#eX").value||0;return Object.fromEntries(MK.map(k=>[k,base[k]*m]))};
  const prev=()=>{const v=calc();h.q("#ePrev").innerHTML=`<b>${r0(v.kcal)} kcal</b> · P ${r1(v.p)} g · C ${r1(v.c)} g · F ${r1(v.f)} g · Fiber ${r1(v.fib)} g`};
  if(byQty)h.q("#eQ").oninput=prev;else{h.q("#eX").oninput=()=>{h.querySelectorAll("[data-p]").forEach(b=>b.classList.toggle("on",+b.dataset.p===+h.q("#eX").value));prev()};
    h.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{h.q("#eX").value=b.dataset.p;h.q("#eX").oninput()})}
  if(items)ingUI(h,"ei",items,()=>prev());
  prev();
  h.q("#eGo").onclick=()=>{const v=calc();e.name=h.q("#eN").value.trim()||e.name;e.meal=h.q("#eM").value;Object.assign(e,v);
    if(items){const it=items.filter(([id,q])=>by[id]&&q>0);if(JSON.stringify(it)!==JSON.stringify(e.items)){e.items=it;e.changed=1;if(e.src!=="est")e.src=it.some(([id])=>by[id].src!=="label")?"mix":"label"}}
    if(byQty){e.qty=+h.q("#eQ").value||0;e.qtyTxt=qtyText(f,e.qty)}else{const m=+h.q("#eX").value||0;e.qtyBase=e.qtyBase||e.qtyTxt;e.base=base;e.mult=m;e.qtyTxt=m===1?e.qtyBase:(/portion/.test(e.qtyBase)?portionTxt(m):e.qtyBase+" × "+r1(m))}
    save();dropOverlay(h);toast("Saved");render()};
  h.q("#eDel").onclick=()=>{const i=S.log.findIndex(x=>x.id===e.id);S.log=S.log.filter(x=>x.id!==e.id);save();dropOverlay(h);render();
    undoable("Deleted "+(e.name||"the entry"),()=>{if(S.log.some(x=>x.id===e.id))return;let r=e;if(e.plan!=null&&S.log.some(x=>x.date===e.date&&x.plan===e.plan)){const{plan,...o}=e;r=o} // the planned meal was logged again meanwhile: keep one link
      S.log.splice(Math.max(0,Math.min(i,S.log.length)),0,r)})};
  h.q("#eDup").onclick=()=>{const{plan,...r}=e;S.log.push({...r,id:uid(),date:D(),ts:Date.now()});save();dropOverlay(h);toast("Logged again");render()};
  h.q("#eFav").onclick=()=>{const{id,date,ts,plan,meal,...r}=e;S.favs=[{id:uid(),name:e.name,entries:[r]},...S.favs];save();toast("Saved to favourites")};
}
/* Faster logging (v24): things you've logged before come back in one tap, and a food remembers the amount you had last time. Nothing new is stored; it is all read from the log. */
// One row per food, or per name for everything else; the row shows your latest entry of it (so the amount you had last time).
const againKey=e=>e.foodId?"f\u0001"+e.foodId:"n\u0001"+e.name.trim().toLowerCase().replace(/\s+/g," ");
// often: had at this meal on 2+ days in the last 4 weeks, most days first. recent: the latest other things you logged. q filters by name.
function againList(meal,q,no=4,nr=4){const t=iso(new Date()),from=addDays(t,-28),M=new Map(),later=(a,b)=>a.date!==b.date?(a.date>b.date?1:-1):(+a.ts||0)-(+b.ts||0);
  for(const e of S.log){if(!e||typeof e.name!=="string"||!e.name.trim()||typeof e.date!=="string"||e.date>t||e.date<from||!isFinite(+e.kcal)||+e.kcal<0)continue;
    if(q&&!e.name.toLowerCase().includes(q))continue;
    const k=againKey(e);let o=M.get(k);if(!o)M.set(k,o={e,days:new Set()});else if(later(e,o.e)>0)o.e=e;if(e.meal===meal)o.days.add(e.date)}
  const all=[...M.values()],often=all.filter(o=>o.days.size>=2).sort((a,b)=>b.days.size-a.days.size||later(b.e,a.e)).slice(0,no),
    recent=all.filter(o=>!often.includes(o)).sort((a,b)=>later(b.e,a.e)).slice(0,nr);
  const by=foodById();return{often:often.map(o=>againFresh(o.e,by)),recent:recent.map(o=>againFresh(o.e,by))}}
// A food entry is made again from the food as it is now, so label values you added since win over an old estimate.
// If the food's unit has changed since (the amount would mean something else), or it is gone, the entry is copied as it was, without the link to the food (so editing it later changes the portion, not a wrong amount).
const sameUnit=(e,f)=>!!f&&+e.qty>0&&e.qtyTxt===qtyText(f,+e.qty);
function againFresh(e,by){const f=e.foodId&&by[e.foodId];if(!sameUnit(e,f)){if(!e.foodId)return e;const{foodId,qty,...o}=e;return o}const q=+e.qty;return{...e,name:f.name,qtyTxt:qtyText(f,q),src:f.src==="label"?"label":"est",...macrosOf(f,q)}}
// The amount of this food in your latest entry of it (same unit as the food has now), or null.
function lastQty(f){let b=null;const t=iso(new Date());for(const e of S.log)if(e&&e.foodId===f.id&&typeof e.date==="string"&&e.date<=t&&sameUnit(e,f)&&(!b||e.date>b.date||e.date===b.date&&(+e.ts||0)>(+b.ts||0)))b=e;return b?+b.qty:null}
function logAgain(e,meal){const{id,date,ts,plan,meal:m0,changed,...r}=e,n={...r,id:uid(),date:D(),meal,ts:Date.now()};S.log.push(n);
  if(e.foodId)S.recent=[e.foodId,...S.recent.filter(x=>x!==e.foodId)].slice(0,12);save();render();
  undoable("Added "+e.name+" to "+meal,()=>{S.log=S.log.filter(x=>x.id!==n.id)});return n}
function addSheet(meal,preset,presetAmt,startMode){
  let sel=null,mode=startMode||"food",pickRef=null;
  const host=$("sheetHost");
  host.innerHTML=`<div class="sheet" id="sh"><div><div class="sh-h"><h2>Add to <select id="aMeal" style="width:auto;display:inline-block;font-weight:700">${MEALS.map(m=>`<option ${m===meal?"selected":""}>${m}</option>`).join("")}</select></h2><button class="x" id="shX" aria-label="Close">×</button></div>
  <div class="seg" id="aMode">${[["food","Foods"],["meal","Favourites & meals"],["quick","Quick add"]].map(([m,l])=>`<button data-m="${m}" class="${m===mode?"on":""}">${l}</button>`).join("")}</div>
  <div id="aBody"></div></div></div>`;
  const close=()=>{vkClose();host.innerHTML=""};
  $("shX").onclick=close;$("sh").onclick=e=>{if(e.target.id==="sh")close()};
  $("aMode").querySelectorAll("button").forEach(b=>b.onclick=()=>{mode=b.dataset.m;$("aMode").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));body()});
  function body(){
    const B=$("aBody");
    if(mode==="food"){
      B.innerHTML=`<div style="display:flex;gap:8px;margin-top:10px"><input id="aQ" placeholder="Search foods" autocomplete="off"><button class="pri" id="aScan" style="flex:none">Scan</button><button id="aLabel" style="flex:none" aria-label="Photo of a label">${CAM}</button></div><div class="results" id="aRes"></div><div class="grid2"><input id="aAmt" type="number" step="any" inputmode="decimal" placeholder="Amount"><span id="aUnit" class="note" style="align-self:center;margin:0">pick a food</span></div><div class="preview" id="aPrev">Pick a food and an amount.</div><button class="pri" id="aGo" style="width:100%">Add</button>`;
      const unitOf=f=>f.unit==="g"?(f.id==="milk-lf"?"ml":"grams"):esc(f.serving)+"(s)";
      const defAmt=f=>lastQty(f)||(f.unit==="g"?(f.servingG||100):1),unitTxt=f=>{const l=lastQty(f);return unitOf(f)+(l&&+$("aAmt").value===l?" · as last time":"")};
      let agT=-1e4;const list=()=>{const q=$("aQ").value.trim().toLowerCase();const fs=allFoods();const rec=S.recent.map(id=>fs.find(f=>f.id===id)).filter(Boolean);
        const pool=q?fs.filter(f=>f.name.toLowerCase().includes(q)):[...rec,...fs.filter(f=>!rec.includes(f))],m=$("aMeal").value,ag=againList(m,q,q?3:4,q?3:4),agl=[...ag.often,...ag.recent];
        const agRow=(e,i)=>`<button data-ag="${i}" class="again"><div>${esc(e.name)}<small>${esc(e.qtyTxt||"")}${e.qtyTxt?" · ":""}${r0(+e.kcal||0)} kcal · P ${r0(+e.p||0)}</small></div><span class="plus" aria-hidden="true">+</span></button>`;
        $("aRes").innerHTML=(agl.length?(ag.often.length?`<div class="rh">Often at ${esc(m.toLowerCase())} · tap to add</div>`+ag.often.map(agRow).join(""):"")+(ag.recent.length?`<div class="rh">Recent · tap to add</div>`+ag.recent.map((e,i)=>agRow(e,i+ag.often.length)).join(""):"")+(pool.length?`<div class="rh">${q?"Foods":"All foods"}</div>`:""):"")+pool.slice(0,60).map(f=>`<button data-f="${esc(f.id)}" class="${sel&&sel.id===f.id?"sel":""}">${esc(f.name)}${f.src==="label"?"":'<span class="tag est">est.</span>'}<span>${esc(f.kcal)} kcal / ${f.unit==="g"?"100 g":esc(f.serving)}</span></button>`).join("")||`<p class="note" style="padding:8px">No match. Try Tell Claude, a label photo, or More → My foods.</p>`;
        $("aRes").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{const was=sel;sel=fs.find(f=>f.id===b.dataset.f);if(!$("aAmt").value||was&&was!==sel)$("aAmt").value=defAmt(sel);list();prev();$("aAmt").focus()}); // a new food gets its own amount; one you typed before picking is kept
        $("aRes").querySelectorAll("[data-ag]").forEach(b=>b.onclick=ev=>{const e=agl[+b.dataset.ag];if(!e||ev.timeStamp-agT<500)return;agT=ev.timeStamp; // the rows reorder after a tap, so a double tap must not log the next food
          vkClose();logAgain(e,$("aMeal").value);list()})};
      const prev=()=>{const q=+$("aAmt").value;if(sel)$("aUnit").textContent=unitTxt(sel);if(!sel||!q){$("aPrev").textContent="Pick a food and an amount.";return}const m=macrosOf(sel,q);$("aPrev").innerHTML=`<b>${r0(m.kcal)} kcal</b> · P ${r1(m.p)} g · C ${r1(m.c)} g · F ${r1(m.f)} g · Fiber ${r1(m.fib)} g`};
      const pick=(f,amt)=>{sel=f;$("aAmt").value=amt||defAmt(f);$("aQ").value=f.name;list();prev()};pickRef=pick;
      $("aScan").onclick=()=>scanFlow(f=>{pick(f);$("aAmt").focus()});
      $("aLabel").onclick=()=>labelFlow((f,g)=>{pick(f,g);$("aAmt").focus()});
      $("aQ").oninput=list;$("aAmt").oninput=prev;$("aMeal").onchange=()=>{if(mode==="food")list()};list();
      $("aGo").onclick=()=>{const q=+$("aAmt").value;if(!sel||!(q>0))return toast("Pick a food and amount");
        S.log.push({id:uid(),date:D(),meal:$("aMeal").value,name:sel.name,foodId:sel.id,qty:q,qtyTxt:qtyText(sel,q),src:sel.src==="label"?"label":"est",ts:Date.now(),...macrosOf(sel,q)});
        S.recent=[sel.id,...S.recent.filter(x=>x!==sel.id)].slice(0,12);save();toast("Added");sel=null;$("aAmt").value="";$("aQ").value="";list();prev();render()};
    }else if(mode==="meal"){
      const by=foodById();
      B.innerHTML=`<div class="results" style="max-height:60vh">${S.favs.length?`<div class="rh">Favourites</div>`+S.favs.map(f=>{const k=f.entries.reduce((a,e)=>a+(+e.kcal||0),0),p=f.entries.reduce((a,e)=>a+(+e.p||0),0);return `<div class="favrow"><button data-fv="${esc(f.id)}">★ ${esc(f.name)}<span>${r0(k)} kcal · ${r0(p)} g</span></button><button class="x" data-fx="${esc(f.id)}" aria-label="Remove favourite">×</button></div>`}).join(""):""}
      <div class="rh">My recipes</div>${Object.entries(R).map(([k,r])=>{const x=recipeMacros(r,by);return `<button data-r="${k}">${esc(r.n)}<span>${r0(x.kcal)} kcal · ${r0(x.p)} g</span></button>`}).join("")}</div>`;
      B.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{logRecipe(R[b.dataset.r],$("aMeal").value);toast("Added "+R[b.dataset.r].n);render()});
      B.querySelectorAll("[data-fv]").forEach(b=>b.onclick=()=>{const f=S.favs.find(x=>x.id===b.dataset.fv);f.entries.forEach(e=>S.log.push({...e,id:uid(),date:D(),meal:$("aMeal").value,ts:Date.now()}));save();toast("Added "+f.name);render()});
      B.querySelectorAll("[data-fx]").forEach(b=>b.onclick=()=>{const i=S.favs.findIndex(x=>x.id===b.dataset.fx),f=S.favs[i];if(!f)return;S.favs=S.favs.filter(x=>x!==f);save();body();
        undoable("Favourite removed",()=>{if(!S.favs.some(x=>x.id===f.id))S.favs.splice(Math.min(i,S.favs.length),0,f);if(B.isConnected&&mode==="meal")body()})});
    }else{
      B.innerHTML=`<input id="qN" placeholder="Name, e.g. Dinner out" style="margin-top:10px"><div class="grid2" style="margin-top:8px"><input id="qK" type="number" inputmode="numeric" placeholder="kcal"><input id="qP" type="number" inputmode="decimal" placeholder="Protein g"><input id="qC" type="number" inputmode="decimal" placeholder="Carbs g"><input id="qF" type="number" inputmode="decimal" placeholder="Fat g"></div><button class="pri" id="qGo" style="width:100%;margin-top:10px">Add</button>`;
      $("qGo").onclick=()=>{const n=$("qN").value.trim(),k=+$("qK").value;if(!n||!(k>0))return toast("Name and kcal needed");S.log.push({id:uid(),date:D(),meal:$("aMeal").value,name:n,qtyTxt:"quick add",src:"est",ts:Date.now(),kcal:k,p:+$("qP").value||0,c:+$("qC").value||0,f:+$("qF").value||0,fib:0});save();toast("Added");close();render()};
    }
  }
  body();
  if(preset&&pickRef)pickRef(preset,presetAmt);
}

/* ---------- train ---------- */
function lastSession(k,n,before){return Object.values(S.works).filter(w=>w.kind===k&&w.date<before&&w.sets&&w.sets[n]&&w.sets[n].length).sort((a,b)=>a.date<b.date?1:-1)[0]}
function suggest(k,[n,kg,s,r],d){
  const L=lastSession(k,n,d),target=k==="B"?15:12,locked=/chest press/i.test(n);
  if(!L)return{kg,text:`First time logged: ${kg?kg+" kg":"bodyweight"} × ${r}.`};
  const sets=L.sets[n],lkg=Math.max(...sets.map(x=>+x.kg||0)),reps=sets.map(x=>+x.reps||0),full=sets.length>=s&&Math.min(...reps)>=target,last=reps.join("/");
  if(locked)return{kg:20,last:sets,text:full?`Last: 20 kg × ${last}. Stays at 20 kg (your rule): slow the lowering to 3 s.`:`Last: 20 kg × ${last}. Stays at 20 kg; aim for ${target} on every set.`};
  if(!lkg)return{kg:0,last:sets,text:`Last: ${last}. ${full?"Add a 2 s squeeze or a single-leg set.":"Aim for "+target+" on every set."}`};
  if(full){const inc=/^DB/.test(n)?(lkg<10?1:2):2.5,nk=r1(lkg+inc);return{kg:nk,up:true,last:sets,text:`Last: ${lkg} kg × ${last}, goal reached. Go up to ${nk} kg for ${r} reps.`}}
  return{kg:lkg,last:sets,text:`Last: ${lkg} kg × ${last}. Same weight; beat one set (goal ${s}×${target}).`};
}
let trainOpen=null;
const MIN_OPTS=[5,10,15,20,25,30,35,40,45,50,55,60,70,75,80,90,100,105,120,150,180];
function kgOpts(n,base,cur){
  // dumbbells: whole kilos; machines: 2.5 kg steps about ±25 kg around the working weight; bodyweight: BW + added weight
  let o;if(/\bDB\b/.test(n))o=[...Array(Math.max(30,(+base||0)+10))].map((_,i)=>i+1);
  else if(!base)o=[0,2.5,5,7.5,10,12.5,15,17.5,20];
  else{const lo=Math.max(2.5,Math.round((base-25)/2.5)*2.5);o=[...Array(21)].map((_,i)=>lo+i*2.5)}
  if(!base&&!o.includes(0))o=[0,...o];
  for(const v of[base,cur])if(v!=null&&v!==""&&!o.includes(+v))o.push(+v);
  return [...new Set(o)].sort((x,y)=>x-y)}
const sel=(cls,attrs,opts,v,lab)=>`<select class="${cls}" ${attrs} aria-label="${lab}">${opts.map(([val,t])=>`<option value="${val}" ${String(val)===String(v??"")?"selected":""}>${t}</option>`).join("")}</select>`;
function train(){
  const d=D(),P=planOf(d);
  const added=Object.values(S.works).filter(w=>w.date===d&&!P.acts.some(a=>a[0]===w.kind)).map(w=>[w.kind,w.minutes||30,null,true]);
  const list=[...P.acts,...added];
  if(trainOpen&&!list.some(a=>a[0]===trainOpen))trainOpen=null;
  $("acts").innerHTML=list.map(([k,min,label,extra])=>{const w=S.works[d+"_"+k]||{},pr=PROG[k],ex=pr.ex?exOf(d,k):[],open=trainOpen===k,mins=w.minutes??min;
    const head=`<button class="acth" data-tg="${k}" aria-expanded="${open}"><span class="dot" style="background:${COL[k]}"></span><span class="an">${esc(label||pr.n)}${extra?' <span class="tag ai">added</span>':""}</span><span class="note">${mins} min${ex.length?" · "+ex.length+" exercises":""}</span>${w.done?'<span class="tag ok">done</span>':""}<span class="chev">${open?"⌄":"›"}</span></button>`;
    if(!open)return `<div class="act" data-k="${k}">${head}</div>`;
    const exs=ex.map(e=>{const[n,kg,s,r]=e,got=(w.sets||{})[n]||[],sg=suggest(k,e,d),ko=kgOpts(n,sg.kg,null);
      return `<div class="ex"><div class="exh"><b>${esc(n)}</b><span class="note">${sg.kg?sg.kg+" kg":"bodyweight"} · ${s}×${r}</span></div><div class="sug ${sg.up?"up":""}">${esc(sg.text)}</div>
      ${[...Array(s)].map((_,i)=>{const kv=got[i]?.kg??sg.kg,opts=kgOpts(n,sg.kg,kv).map(v=>[v,v?v+" kg":"BW"]);
        return `<div class="setrow"><span class="sn">Set ${i+1}</span>${sel("kg",`data-e="${esc(n)}" data-i="${i}" data-f="kg"`,opts,kv,"kg")}<span>×</span>${sel("rp",`data-e="${esc(n)}" data-i="${i}" data-f="reps"`,[["","reps"],...[...Array(25)].map((_,j)=>[j+1,(j+1)+" reps"])],got[i]?.reps??"","reps")}</div>`}).join("")}</div>`}).join("");
    const canSame=ex.some(e=>lastSession(k,e[0],d));
    return `<div class="act open" data-k="${k}">${head}<div class="actb">
      <div class="arow"><label class="rvx" style="margin:0"><input type="checkbox" class="dn" ${w.done?"checked":""}> Done</label>${sel("mn","",MIN_OPTS.includes(+mins)?MIN_OPTS.map(m=>[m,m+" min"]):[...MIN_OPTS,+mins].sort((x,y)=>x-y).map(m=>[m,m+" min"]),mins,"Minutes")}</div>
      ${pr.note?`<p class="note">${esc(pr.note)}</p>`:""}
      ${ex.length?`${canSame?'<button class="sm same">Same as last time</button>':""}${exs}<div class="mrow" style="margin-top:10px"><span class="note" style="margin:0">Rest timer</span><button class="sm" data-rest="60">1:00</button><button class="sm" data-rest="90">1:30</button><button class="sm" data-rest="150">2:30</button></div>`:""}
      <p class="note svd">${w.ts?"Saved ✓":"Saves as you pick"}</p><button class="sm danger wclr" data-extra="${extra?1:""}" ${S.works[d+"_"+k]?"":"hidden"}>${extra?"Remove this workout":"Clear what's logged"}</button></div></div>`}).join("")+
    `<button class="sm" id="trAdd" style="margin-top:4px">+ Log something else</button>`;
  $("trHint").hidden=!!trainOpen;
  $("acts").querySelectorAll("[data-tg]").forEach(b=>b.onclick=()=>{trainOpen=trainOpen===b.dataset.tg?null:b.dataset.tg;render();if(trainOpen)setTimeout(()=>{const el=document.querySelector(`.act[data-k="${trainOpen}"]`);if(el)el.scrollIntoView({block:"start",behavior:"smooth"})},30)});
  $("trAdd").onclick=()=>addWorkout(d);
  $("acts").querySelectorAll("[data-rest]").forEach(b=>b.onclick=()=>rest(+b.dataset.rest));
  const el=$("acts").querySelector(".act.open");if(!el)return;
  const k=el.dataset.k;
  const store=()=>{const sets={};
    el.querySelectorAll("select[data-e]").forEach(i=>{const a=(sets[i.dataset.e]=sets[i.dataset.e]||[]);a[i.dataset.i]=a[i.dataset.i]||{};a[i.dataset.i][i.dataset.f]=i.value===""?null:+i.value});
    for(const n in sets){sets[n]=sets[n].filter(s=>s&&s.reps);if(!sets[n].length)delete sets[n]}
    const any=Object.keys(sets).length>0,dn=el.querySelector(".dn");if(any&&!dn.checked&&!Object.keys((S.works[d+"_"+k]||{}).sets||{}).length)dn.checked=true; // the first set ticks Done; if you untick it, it stays unticked
    S.works[d+"_"+k]={date:d,kind:k,done:dn.checked,minutes:+el.querySelector(".mn").value||0,sets:PROG[k].ex?sets:undefined,ts:Date.now()};save();
    el.querySelector(".svd").textContent="Saved ✓";el.querySelector(".wclr").hidden=false;const tg=el.querySelector(".acth .tag.ok");if(dn.checked&&!tg)el.querySelector(".chev").insertAdjacentHTML("beforebegin",'<span class="tag ok">done</span>');if(!dn.checked&&tg)tg.remove()};
  el.querySelectorAll("select[data-e],.mn").forEach(i=>i.addEventListener("change",store));
  el.querySelector(".dn").onchange=store;
  const clr=el.querySelector(".wclr");if(clr)clr.onclick=()=>{const key=d+"_"+k,w=S.works[key];if(!w)return;delete S.works[key];save();render();
    undoable(clr.dataset.extra?"Workout removed":"Workout log cleared",()=>{if(tab==="train")trainOpen=k;if(S.works[key])return false;S.works[key]=w})};
  const same=el.querySelector(".same");if(same)same.onclick=()=>{for(const e of exOf(d,k)){const L=lastSession(k,e[0],d);if(!L)continue;L.sets[e[0]].forEach((s,i)=>{const q=f=>el.querySelector(`select[data-e="${CSS.escape(e[0])}"][data-i="${i}"][data-f="${f}"]`);
      const kg=q("kg"),rp=q("reps");if(kg&&s.kg!=null){if(![...kg.options].some(o=>+o.value===+s.kg))kg.add(new Option(s.kg+" kg",s.kg));kg.value=s.kg}if(rp&&s.reps)rp.value=s.reps})}
    store();toast("Filled in from last time and saved. Change anything that's different.",2800)};
  el.querySelectorAll('select[data-f="reps"]').forEach(i=>{i.dataset.was=i.value;i.addEventListener("change",()=>{
    const was=i.dataset.was;i.dataset.was=i.value;if(!i.value||was||d!==shownToday&&d!==iso(new Date()))return;
    const later=[...el.querySelectorAll(`select[data-f="reps"][data-e="${CSS.escape(i.dataset.e)}"]`)].filter(x=>+x.dataset.i>+i.dataset.i&&x.value);
    if(!later.length)rest(90)})});
}
function bodyCard(){const d=D(),o=dayO(d);
  $("steps").value=o.steps??"";$("weight").value=S.body[d]??"";$("waist").value=S.waist[d]??"";for(const k of["steps","weight","waist"])$(k).dataset.was=$(k).value;
  const hk=hkCfg();$("hkRow").innerHTML=hk.key?`<span class="note" style="margin:0">Steps come from Apple Health${hk.last?" · last update "+new Date(hk.last).toLocaleString(undefined,{weekday:"short",hour:"2-digit",minute:"2-digit"}):" · waiting for the first update"}${o.stepsSrc==="health"?" ✓":""}</span><button class="linkb" id="hkSet">Setup</button>`
    :`<button class="sm" id="hkSet">Get steps from Apple Health</button>`;
  $("hkSet").onclick=hkSheet;stepsPull()}
$("saveBody").onclick=()=>{const s=$("steps").value,w=$("weight").value,wa=$("waist").value;{const o={...dayO(D())};if(s!==""){if(+s!==o.steps)o.stepsSrc="manual";o.steps=+s}else{delete o.steps;delete o.stepsSrc}S.days[D()]=o}if(w!=="")S.body[D()]=+w;else delete S.body[D()];if(wa!=="")S.waist[D()]=+wa;else delete S.waist[D()];save();toast("Saved");render()};
/* rest timer */
let restT=null,restEnd=0,actx=null;
function beep(){try{actx=actx||new AudioContext();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;g.gain.value=.2;o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+.35)}catch(e){}}
function rest(sec){
  try{actx=actx||new AudioContext();actx.resume&&actx.resume()}catch(e){}
  restEnd=Date.now()+sec*1000;clearInterval(restT);
  let el=$("restPill");if(!el){el=document.createElement("div");el.id="restPill";el.className="rest";document.body.appendChild(el)}
  const tick=()=>{const s=Math.max(0,Math.ceil((restEnd-Date.now())/1000));
    el.innerHTML=s?`<span>Rest <b>${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}</b></span><button data-add>+30 s</button><button data-stop>Stop</button>`:`<span><b>Rest done</b> · next set</span><button data-stop>OK</button>`;
    el.querySelector("[data-stop]").onclick=()=>{clearInterval(restT);el.remove()};
    const a=el.querySelector("[data-add]");if(a)a.onclick=()=>{restEnd+=30000;tick()};
    if(!s){clearInterval(restT);beep();if(navigator.vibrate)navigator.vibrate([200,100,200]);setTimeout(()=>{if(restEnd<Date.now()-9000)el.remove()},10000)}};
  tick();restT=setInterval(tick,500);
}

/* ---------- coach (check-in + Claude) ---------- */
const SIDE=["Nausea","Low appetite","Reflux","Constipation","Tired","Headache"];
function coach(){
  const d=D(),c=S.checks[d]||{},o=dayO(d);
  const scale=(k,lab,lo,hi)=>`<div class="ck"><span>${lab}</span><div class="seg">${[1,2,3,4,5].map(v=>`<button data-k="${k}" data-v="${v}" class="${c[k]===v?"on":""}">${v}</button>`).join("")}</div><small>${lo} → ${hi}</small></div>`;
  $("cCheck").innerHTML=`<div class="askh"><h2>Check-in</h2><span class="tag ok" id="ckSaved" ${S.checks[d]?"":"hidden"}>✓ saved</span></div>
  ${scale("energy","Energy","drained","great")}${scale("hunger","Hunger","none","starving")}
  <div class="ck"><span>Pain</span><div class="seg">${["None","Mild","Moderate","Bad"].map(v=>`<button data-k="pain" data-v="${v}" class="${(c.pain||"")===v?"on":""}">${v}</button>`).join("")}</div></div>
  <input id="ckWhere" placeholder="Where? e.g. left calf, lower back" value="${esc(c.painWhere||"")}" ${c.pain&&c.pain!=="None"?"":"hidden"} style="margin-top:6px">
  <details class="ckmore" ${c.sleep||c.mood||(c.side||[]).length||c.note?"open":""}><summary>More: sleep, mood, side effects, note</summary>
  ${scale("sleep","Sleep","bad","great")}${scale("mood","Mood","low","great")}
  <div class="ck"><span>Side effects</span><div class="seg">${SIDE.map(v=>`<button data-side="${v}" class="${(c.side||[]).includes(v)?"on":""}">${v}</button>`).join("")}</div></div>
  <textarea id="ckNote" rows="2" placeholder="Anything else? How the workout felt, cravings, stress…" style="margin-top:8px">${esc(c.note||"")}</textarea></details>
  <p class="note">Saves as you tap or type; no button needed. Claude reads it for your Coach review: pain, tiredness and side effects change its advice.</p>
  <button class="sm danger" id="ckClr" style="margin-top:4px" ${S.checks[d]?"":"hidden"}>Clear this check-in</button>`;
  const cur_={...c,side:[...(c.side||[])]};
  const ckSave=()=>{S.checks[d]={...cur_,painWhere:$("ckWhere").value.trim(),note:$("ckNote").value.trim(),ts:Date.now()};ckAt=Date.now();save();$("ckSaved").hidden=false;$("ckClr").hidden=false};
  $("ckClr").onclick=()=>{vkClose();const old=S.checks[d];if(!old)return;delete S.checks[d];save();render();undoable("Check-in cleared",()=>{const c=S.checks[d];if(c&&(["energy","hunger","pain","sleep","mood"].some(k=>c[k]!=null)||(c.side||[]).length||c.note||c.painWhere))return false;S.checks[d]=old})};
  $("cCheck").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=k==="pain"?b.dataset.v:+b.dataset.v;cur_[k]=cur_[k]===v?undefined:v;$("cCheck").querySelectorAll(`[data-k="${k}"]`).forEach(x=>x.classList.toggle("on",(k==="pain"?x.dataset.v:+x.dataset.v)===cur_[k]));if(k==="pain")$("ckWhere").hidden=!cur_.pain||cur_.pain==="None";ckSave()});
  $("cCheck").querySelectorAll("[data-side]").forEach(b=>b.onclick=()=>{const v=b.dataset.side;cur_.side=cur_.side.includes(v)?cur_.side.filter(x=>x!==v):[...cur_.side,v];b.classList.toggle("on");ckSave()});
  ["ckWhere","ckNote"].forEach(id=>{$(id).addEventListener("input",ckSave);$(id).addEventListener("change",ckSave)});
  mjCard();
  const ch=S.chat,has=!!hasAI(),t=iso(new Date()),rv=S.review&&S.review.d===t?S.review:null,stale=rv&&rv.sig!==reviewSig();
  if(has&&!rv&&!reviewBusy&&!reviewFailed)makeReview();
  $("cCoach").innerHTML=`<div class="askh"><h2>Claude coach</h2>${rv&&!reviewBusy?`<button class="sm ${stale?"pri":""}" id="rvUpd">${stale?"Update":"Refresh"}</button>`:""}</div>
  ${has?"":`<p class="note" style="margin-top:0">Connect Claude in More → Claude to get your status review.</p>`}
  ${reviewBusy?'<div class="review"><span class="spin sm"></span> Reviewing your logs…</div>':rv?`<div class="review">${md(rv.text)}</div><p class="note">${stale?"You've logged more since this review. Tap Update.":"Based on your logs, check-ins and kitchen up to "+new Date(rv.at).toTimeString().slice(0,5)+"."}</p>`:has&&reviewFailed?'<p class="note">The review didn\'t load. <button class="linkb" id="rvRetry">Try again</button></p>':""}
  ${ch&&ch.view.length?`<div class="askh" style="margin-top:12px"><h3 style="margin:0">Your chat</h3><button class="linkb" id="coNew">Clear</button></div>`:""}
  <div class="chat" id="coChat">${ch?ch.view.map(m=>`<div class="${m.role==="user"?"u":"a"}">${m.role==="user"?esc(m.text):md(m.text)}</div>`).join(""):""}${coachBusy?'<div class="a"><span class="spin sm"></span> Claude is thinking…</div>':""}</div>
  <div class="fixrow"><textarea id="coQ" rows="2" placeholder="Tell Claude anything: pain, tiredness, what you ate or bought, or ask a question"></textarea>${canVoice()?'<button id="coMic" aria-label="Speak">🎤</button>':""}<button class="pri" id="coGo">Send</button></div>
  <p class="note"><button class="linkb" id="coSend">Send your week to the Claude app</button></p>`;
  $("coGo").onclick=()=>{const q=$("coQ").value.trim();if(!q)return;coachAsk(q,{})};
  if($("coMic"))$("coMic").onclick=async()=>{if(!hasAI())return needKey();const q=await listen("Tell Claude");if(q)coachAsk(q,{})};
  if($("coNew"))$("coNew").onclick=()=>{S.chat=null;save();render()};
  if($("rvUpd"))$("rvUpd").onclick=()=>makeReview();
  if($("rvRetry"))$("rvRetry").onclick=()=>{reviewFailed=false;makeReview()};
  $("coSend").onclick=()=>sendWeek();
  const cc=$("coChat");if(cc.lastElementChild&&(coachBusy||ch))cc.lastElementChild.scrollIntoView({block:"nearest"});
}
/* ---------- Mounjaro log ---------- */
const MJ_DOSES=[2.5,5,7.5,10,12.5,15],MJ_SITES=["Stomach, left","Stomach, right","Thigh, left","Thigh, right","Arm, left","Arm, right"];
const mjDoses=()=>Object.entries(S.mj||{}).map(([date,x])=>({date,...x})).sort((a,b)=>a.date<b.date?-1:1);
const mjLast=(before)=>{const a=mjDoses().filter(x=>!before||x.date<=before);return a[a.length-1]||null};
const mjNext=()=>{const l=mjLast();return l?addDays(l.date,7):null};
const mjDayN=d=>{const l=mjLast(d);if(!l)return null;return Math.round((parse(d)-parse(l.date))/864e5)};
function mjSheet(date){
  const ex=S.mj[date],last=mjLast(),si=last&&last.site?(MJ_SITES.indexOf(last.site)+1)%MJ_SITES.length:0;
  const dose=ex?ex.dose:last?last.dose:null,site=ex?ex.site:MJ_SITES[si];
  const h=sheet("Mounjaro injection",`<label class="lbl">Date<select id="mjD">${[...new Set([date,...lastNFrom(iso(new Date()),13).reverse()])].sort().reverse().map(x=>`<option value="${x}" ${x===date?"selected":""}>${parse(x).toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"})}</option>`).join("")}</select></label>
    <label class="lbl">Dose<div class="seg" id="mjDose">${MJ_DOSES.map(x=>`<button data-dz="${x}" class="${x===dose?"on":""}">${x} mg</button>`).join("")}</div></label>
    <label class="lbl">Site${ex?"":` <span class="note">(suggested: next in rotation)</span>`}<select id="mjS">${MJ_SITES.map(x=>`<option ${x===site?"selected":""}>${x}</option>`).join("")}</select></label>
    <button class="pri" id="mjGo" style="width:100%;margin-top:12px">Save</button>${ex?'<button class="sm danger" id="mjDel" style="margin-top:10px">Delete this entry</button>':""}`);
  let dz=dose;h.querySelectorAll("[data-dz]").forEach(b=>b.onclick=()=>{dz=+b.dataset.dz;h.querySelectorAll("[data-dz]").forEach(x=>x.classList.toggle("on",x===b))});
  h.q("#mjGo").onclick=()=>{const dd=h.q("#mjD").value;if(!/^\d{4}-\d{2}-\d{2}$/.test(dd)||dd>iso(new Date()))return toast("Pick a date up to today");
    if(dd!==date)delete S.mj[date];S.mj[dd]={dose:dz||null,site:h.q("#mjS").value,ts:Date.now()};vkClose();save();dropOverlay(h);toast("Injection logged");render()};
  if(h.q("#mjDel"))h.q("#mjDel").onclick=()=>{const old=S.mj[date];delete S.mj[date];save();dropOverlay(h);render();undoable("Injection entry deleted",()=>{if(!old||S.mj[date])return false;S.mj[date]=old})};
}
function mjInsight(){
  // hunger and energy in the 3 days after an injection vs the rest of the week (needs enough check-ins)
  const a={h:[[],[]],e:[[],[]]};
  for(const[d,c]of Object.entries(S.checks)){const n=mjDayN(d);if(n==null||n>6)continue;const g=n<=2?0:1;if(c.hunger)a.h[g].push(c.hunger);if(c.energy)a.e[g].push(c.energy)}
  const av=x=>x.reduce((p,q)=>p+q,0)/x.length,out=[];
  if(a.h[0].length>=3&&a.h[1].length>=3)out.push(`hunger ${r1(av(a.h[0]))} vs ${r1(av(a.h[1]))}`);
  if(a.e[0].length>=3&&a.e[1].length>=3)out.push(`energy ${r1(av(a.e[0]))} vs ${r1(av(a.e[1]))}`);
  return out.length?`<p class="note">Days 0–2 after an injection vs days 3–6: ${out.join(", ")} (out of 5).</p>`:""}
function mjCard(){
  const el=$("cMj");if(!el)return;const t=iso(new Date()),l=mjLast(),nx=mjNext(),n=mjDayN(t),fmt=d=>parse(d).toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"});
  const due=nx&&nx<=t&&!S.mj[t];
  el.innerHTML=`<div class="askh"><h2>Mounjaro</h2>${S.mj[t]?'<span class="tag ok">logged today</span>':""}</div>`+(l?`<p style="margin:0">Last: <b>${fmt(l.date)}</b>${l.dose?" · "+l.dose+" mg":""}${l.site?" · "+esc(l.site):""}${n!=null&&n<=6?` <span class="note">(day ${n+1} of 7)</span>`:""}</p>
    <p class="note" style="margin-top:2px">${due?`<b style="color:var(--red)">Due ${nx===t?"today":"since "+fmt(nx)}</b>`:"Next: "+fmt(nx)}. ${mjDoses().length} injection${mjDoses().length>1?"s":""} logged.</p>${mjInsight()}`
    :`<p class="note" style="margin-top:0">Log your weekly injection to see dose days next to your hunger and energy, get a reminder on injection day, and let the coach take it into account.</p>`)+
    `<div class="mrow"><button class="sm ${due||!l?"pri":""}" id="mjLog">${S.mj[t]?"Edit today's injection":"Log injection today"}</button>${l?'<button class="sm" id="mjHist">History</button>':""}</div>`;
  $("mjLog").onclick=()=>mjSheet(t);
  if($("mjHist"))$("mjHist").onclick=()=>{const h=sheet("Injections",mjDoses().reverse().map(x=>`<button class="li ent" data-mj="${x.date}"><div>${fmt(x.date)}<small>${x.dose?x.dose+" mg":"dose not noted"}${x.site?" · "+esc(x.site):""}</small></div><span class="v">Edit</span></button>`).join(""));
    h.querySelectorAll("[data-mj]").forEach(b=>b.onclick=()=>{dropOverlay(h);mjSheet(b.dataset.mj)})};
}

let coachBusy=false;
const COACH_SYS=`You are my personal nutrition and training coach inside my Fuel & Train app. You can see my profile, plan and logs below.
- Be specific: use my actual numbers, foods and exercises. Keep it short: a few bullet points, about 150 words unless I ask for more.
- Work within my plan and rules (chest press stays at 20 kg; legs conservative because of my calf). Use the progression rules in the program notes.
- Remember Mounjaro lowers appetite: help me reach protein even when hungry is low.
- Days with nothing logged may be unlogged rather than fasting; say so if it matters.
- You are not a doctor. For persistent pain, injection side effects or anything medical, tell me to check with my doctor.
- Plain text with simple "- " bullets and **bold**; no tables.`;
/* status review: short, made once a day when Coach opens, and again on request after new logs */
let reviewBusy=false,reviewFailed=false;
function reviewSig(){const t=iso(new Date());return JSON.stringify([[t,addDays(t,-1),addDays(t,-2)].map(d=>[entries(d).length,Object.values(S.works).filter(w=>w.date===d&&w.done).length,(S.checks[d]||{}).ts||0,S.body[d]??null,dayO(d).steps??null]),(S.kitchen||{}).at||0])}
const REVIEW_Q=`Give me my status review. Keep it under 110 words: 3–5 short bullets, no intro and no sign-off.
Cover: how completely I've logged the last few days (say plainly if today or yesterday look unlogged), food against my targets (calories, protein), training done against the plan, anything in my check-ins (pain, tiredness, sleep, side effects) and what to change because of it, and my kitchen (what to use up, or what's missing for the coming days) if I've listed it.
Bold the single most important thing to do next.`;
async function makeReview(){
  if(reviewBusy||!hasAI())return;reviewBusy=true;reviewFailed=false;if(tab==="coach")render();
  try{const sig=reviewSig(),{text}=await claude({system:COACH_SYS,messages:[{role:"user",content:`${coachContext(4)}\n\nMY REQUEST: ${REVIEW_Q}`}],effort:"medium",max:8000});
    S.review={d:iso(new Date()),sig,text,at:Date.now()};save()}
  catch(e){reviewFailed=true;if(e&&e.message!=="nokey")toast(e.message,3500)}
  finally{reviewBusy=false;if(tab==="coach")render()}}
async function coachAsk(q,{fresh,days}){
  if(!hasAI())return needKey();
  if(coachBusy)return toast("Claude is still answering");
  if(fresh||!S.chat)S.chat={msgs:[],view:[]};
  const rv=S.review&&S.review.d===iso(new Date())?S.review.text:"";
  // A chat can run for days: when something was logged (or the day changed) since the last answer, send the newer log along.
  const first=!S.chat.msgs.length,sig=reviewSig(),t=iso(new Date());
  const content=first?`${coachContext(days||7)}${rv?`\n\nYOUR STATUS REVIEW FROM EARLIER TODAY:\n${rv}`:""}\n\nWHAT I SAY: ${q}`
    :S.chat.sig!==sig?`MY LOG HAS CHANGED since my last message. Where it differs from what I sent before, use this:\n${coachContext(S.chat.d===t?3:7)}\n\nWHAT I SAY: ${q}`:q;
  S.chat.msgs.push({role:"user",content});S.chat.view.push({role:"user",text:q});coachBusy=true;
  if(tab!=="coach")go("coach");else render();
  // Only the text of earlier answers is kept: Claude's private thinking is tied to one exact prompt, model and account, so resending it could fail after an app update.
  const plain=c=>typeof c==="string"?c:(c||[]).filter(b=>b.type==="text").map(b=>b.text).join("");
  try{const{text}=await claude({system:COACH_SYS,messages:S.chat.msgs.map(m=>({role:m.role,content:plain(m.content)})).filter(m=>m.content),effort:"medium",cache:true});
    if(!text)throw new Error("Claude sent an empty answer. Try again.");
    S.chat.msgs.push({role:"assistant",content:text});S.chat.sig=sig;S.chat.d=t;S.chat.view.push({role:"assistant",text})}
  catch(e){S.chat.msgs.pop();S.chat.view.pop();if(!S.chat.msgs.length)S.chat=null;aiError(e)}
  finally{coachBusy=false;save();if(tab==="coach")render()}
}
async function sendWeek(){
  const text=coachContext(7).replace(/^/,"Here is my last week from my Fuel & Train app. Please review it and give me specific advice.\n\n");
  try{if(navigator.share){await navigator.share({title:"My week",text});return}}catch(e){if(e&&e.name==="AbortError")return}
  try{await navigator.clipboard.writeText(text);toast("Copied. Paste it into the Claude app",3000)}catch(e){toast("Could not copy")}
}

/* ---------- barcode scanner ---------- */
let zxingLoad=null;
const loadZXing=()=>zxingLoad||(zxingLoad=new Promise((ok,no)=>{const s=document.createElement("script");s.src="vendor/zxing.min.js";s.onload=()=>ok(window.ZXing);s.onerror=()=>{zxingLoad=null;no(new Error("load"))};document.head.appendChild(s)}));
const validCode=c=>/^\d{8}$|^\d{12,14}$/.test(c);
function scanFlow(onFood){
  const host=overlay(`<div class="sheet" style="z-index:30"><div><div class="sh-h"><h2>Scan a barcode</h2><button class="x" id="scX" aria-label="Close">×</button></div>
  <div style="position:relative;margin-top:10px;border-radius:12px;overflow:hidden;background:#000;aspect-ratio:4/3"><video id="scV" playsinline muted style="width:100%;height:100%;object-fit:cover"></video><div style="position:absolute;left:10%;right:10%;top:38%;height:24%;border:3px solid #fff;border-radius:10px;box-shadow:0 0 0 999px rgba(0,0,0,.35)"></div></div>
  <p class="note" id="scMsg">Point the camera at the barcode and hold steady.</p>
  <div style="display:flex;gap:8px;margin-top:8px"><input id="scCode" inputmode="numeric" placeholder="Or type the numbers under the barcode"><button id="scGo">Look up</button></div></div></div>`);
  let stream=null,reader=null,done=false,timer=null;
  const stop=()=>{done=true;clearTimeout(timer);try{reader&&reader.reset()}catch(e){}if(stream)stream.getTracks().forEach(t=>t.stop());stream=null};
  const close=()=>{stop();dropOverlay(host)};
  host.querySelector("#scX").onclick=close;
  const got=code=>{if(done)return;stop();if(navigator.vibrate)navigator.vibrate(60);dropOverlay(host);resolveCode(code,onFood)};
  host.querySelector("#scGo").onclick=()=>{const c=host.querySelector("#scCode").value.replace(/\D/g,"");if(!validCode(c))return toast("Enter the 8 or 13 digits");got(c)};
  const msg=t=>{const m=host.querySelector("#scMsg");if(m)m.textContent=t};
  const video=host.querySelector("#scV");
  (async()=>{
    try{
      if("BarcodeDetector" in window){
        const det=new BarcodeDetector({formats:["ean_13","ean_8","upc_a","upc_e"]});
        stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
        if(done){stop();return}video.srcObject=stream;await video.play();
        const tick=async()=>{if(done)return;try{const r=await det.detect(video);const c=r.map(x=>x.rawValue).find(validCode);if(c)return got(c)}catch(e){}timer=setTimeout(tick,200)};tick();
      }else{
        const Z=await loadZXing();if(done)return;
        const hints=new Map();hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);
        reader=new Z.BrowserMultiFormatReader(hints,250);
        await reader.decodeFromConstraints({video:{facingMode:"environment"},audio:false},video,(res)=>{if(res&&validCode(res.getText()))got(res.getText())});
        stream=video.srcObject;
      }
    }catch(e){msg(e&&e.name==="NotAllowedError"?"Camera access was blocked. Allow it in Settings → Safari → Camera, or type the numbers below.":"The camera could not start here. Type the numbers under the barcode instead.")}
  })();
}
let looking=false; // waiting for the food database, with no sheet on screen
async function resolveCode(code,onFood){
  const fs=allFoods(),known=S.barcodes[code]&&fs.find(f=>f.id===S.barcodes[code]);
  if(known){toast(known.name);onFood(known);return}
  toast("Looking up "+code+"…");
  let p=null,status="none";looking=true;
  try{
    const r=await fetch("https://world.openfoodfacts.org/api/v2/product/"+code+".json?fields=product_name,product_name_en,product_name_he,brands,nutriments,serving_size,serving_quantity",{headers:{Accept:"application/json"}});
    if(r.ok){const j=await r.json();if(j&&j.status===1&&j.product){p=j.product;status="found"}else status="missing"}else status=r.status===404?"missing":"error";
  }catch(e){status="offline"}finally{looking=false}
  productSheet(code,p,status,onFood);
}
function productSheet(code,p,status,onFood,extra){
  const n=p&&p.nutriments||{},num=v=>v===undefined||v===null||v===""||isNaN(+v)?"":r1(+v);
  let kcal=n["energy-kcal_100g"];if(kcal==null&&n["energy-kj_100g"]!=null)kcal=n["energy-kj_100g"]/4.184;if(kcal==null&&n["energy_100g"]!=null)kcal=n["energy_100g"]/4.184;
  const name=p?[p.brands&&String(p.brands).split(",")[0].trim(),p.product_name_en||p.product_name||p.product_name_he].filter(Boolean).join(" "):"";
  const sq=p&&+p.serving_quantity>0?r0(+p.serving_quantity):"";
  const note={found:"Found in Open Food Facts, a free community food database. Compare the numbers with the label before saving.",missing:"Not in the food database yet. Enter the values per 100 g from the label, or tap Read label with Claude.",offline:"No connection. Enter the values from the label, or link it to one of your foods.",error:"The food database did not answer. Enter the values from the label.",label:"Read from your photo by Claude. Check the numbers against the label before saving."+(extra?" "+extra:"")}[status];
  const host=overlay(`<div class="sheet" style="z-index:30"><div><div class="sh-h"><h2>${status==="found"||status==="label"?"Check and save":"New product"}</h2><button class="x" id="pX" aria-label="Close">×</button></div>
  <p class="note">${code?"Barcode "+esc(code)+". ":""}${esc(note)}</p>
  ${status==="missing"||status==="error"?`<button id="pRead" style="width:100%;margin-top:8px">${CAM} Read label with Claude</button>`:""}
  <label class="lbl">Same as one of my foods?<select id="pLink"><option value="">No, save as a new food</option>${allFoods().map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join("")}</select></label>
  <div id="pNew"><input id="pN" placeholder="Product name" value="${esc(name)}" style="margin-top:8px">
  <p class="note">Per 100 g (or 100 ml)</p>
  <div class="grid2"><label class="lbl">kcal<input id="pK" type="number" inputmode="decimal" value="${num(kcal)}"></label><label class="lbl">Protein g<input id="pP" type="number" inputmode="decimal" value="${num(n.proteins_100g)}"></label><label class="lbl">Carbs g<input id="pC" type="number" inputmode="decimal" value="${num(n.carbohydrates_100g)}"></label><label class="lbl">Fat g<input id="pF" type="number" inputmode="decimal" value="${num(n.fat_100g)}"></label><label class="lbl">Fiber g<input id="pFi" type="number" inputmode="decimal" value="${num(n.fiber_100g)}"></label><label class="lbl">One serving / pack, g<input id="pS" type="number" inputmode="decimal" value="${sq}" placeholder="e.g. 200"></label></div></div>
  <button class="pri" id="pGo" style="width:100%;margin-top:12px">Save and use</button></div></div>`);
  const $$=id=>host.querySelector("#"+id);
  $$("pX").onclick=()=>dropOverlay(host);
  if($$("pRead"))$$("pRead").onclick=()=>{dropOverlay(host);labelFlow((f,g)=>{if(code){S.barcodes[code]=f.id;save()}onFood(f,g)})};
  $$("pLink").onchange=()=>{$$("pNew").hidden=!!$$("pLink").value};
  $$("pGo").onclick=()=>{
    const link=$$("pLink").value;
    if(link){if(code)S.barcodes[code]=link;save();dropOverlay(host);const f=allFoods().find(x=>x.id===link);toast("Linked to "+f.name);onFood(f);return}
    const nm=$$("pN").value.trim(),k=+$$("pK").value;
    if(!nm||!$$("pK").value||isNaN(k))return toast("Name and kcal per 100 g are needed");
    const f={id:code?"bc-"+code:"my-"+uid(),barcode:code||undefined,name:nm,unit:"g",serving:"",servingG:+$$("pS").value||null,kcal:r1(k),p:+$$("pP").value||0,c:+$$("pC").value||0,f:+$$("pF").value||0,fib:+$$("pFi").value||0,src:"label"};
    S.foods=[f,...S.foods.filter(x=>x.id!==f.id)];if(code)S.barcodes[code]=f.id;save();dropOverlay(host);toast("Saved "+nm);onFood(f,f.servingG);render();
  };
}

/* ---------- trends ---------- */
const lastN=n=>{const a=[];for(let i=n-1;i>=0;i--)a.push(addDays(D(),-i));return a};
function trends(){
  const ds=lastN(14),wd=d=>"SMTWTFS"[parse(d).getDay()],full=ds.map(fullDay);
  const kc=ds.map(d=>tot(d).kcal),mx=Math.max(3600,...kc);
  $("calCols").innerHTML=ds.map((d,i)=>{const g=goalOf(d);return `<div><u style="bottom:${g/mx*100}%"></u>${kc[i]>0?`<i style="height:${kc[i]/mx*100}%;background:${kc[i]>g?"var(--red)":"var(--green)"};opacity:${full[i]?1:.35}"></i>`:'<b class="gap"></b>'}</div>`}).join("");
  $("calX").innerHTML=$("proX").innerHTML=ds.map(d=>`<span>${wd(d)}</span>`).join("");
  const L=ds.filter((d,i)=>full[i]);
  $("calH").textContent=L.length?`Calories: ${r0(L.reduce((a,d)=>a+tot(d).kcal,0)/L.length).toLocaleString()} a day (${L.length} complete day${L.length>1?"s":""})`:"Calories, last 14 days";
  const pr=ds.map(d=>tot(d).p),pm=Math.max(220,...pr);
  $("proCols").innerHTML=ds.map((d,i)=>`<div><u style="bottom:${P_MIN/pm*100}%"></u>${kc[i]>0?`<i style="height:${pr[i]/pm*100}%;background:var(--pro);opacity:${!full[i]?.25:pr[i]>=P_MIN?1:.55}"></i>`:'<b class="gap"></b>'}</div>`).join("");
  let st=0;for(let i=0;i<400;i++){const x=addDays(iso(new Date()),-i),p=tot(x).p;if(p>=P_MIN)st++;else if(i>0)break}
  $("proH").textContent=L.length?`Protein: ${P_MIN} g hit on ${ds.filter((d,i)=>full[i]&&pr[i]>=P_MIN).length} of ${L.length} complete day${L.length>1?"s":""}`:"Protein, last 14 days";
  $("streak").innerHTML=st?`<b>${st}-day</b> protein streak${st>=7?" 🔥":""}`:`Hit ${P_MIN} g today to start a protein streak.`;
  weekly();drawW();targetsCard();photos();
  const h=lastN(28),order=["A","B","padel","incline","yoga","C","walk"];
  $("heat").innerHTML=h.map(d=>{const w=Object.values(S.works).filter(x=>x.date===d&&x.done);const m=order.find(k=>w.some(x=>x.kind===k));return `<div style="${m?`background:${COL[m]};color:#fff`:""}">${parse(d).getDate()}</div>`}).join("");
  $("heatLegend").innerHTML=order.map(k=>`<span style="white-space:nowrap;margin-right:10px"><span class="dot" style="background:${COL[k]}"></span>${PROG[k].n.replace(/ ·.*/,"")}</span>`).join("");
  const W=Object.values(S.works),nd=addDays(D(),1);
  $("strength").innerHTML=["A","B"].map(k=>`<h3 style="margin:10px 0 4px">${PROG[k].n}</h3>`+PROG[k].ex.map(ex=>{const[n]=ex;
    const ses=W.filter(w=>w.kind===k&&w.sets&&w.sets[n]&&w.sets[n].length).sort((a,b)=>a.date<b.date?-1:1);
    const best=w=>w.sets[n].reduce((m,x)=>((+x.kg||0)*1000+(+x.reps||0))>(m.kg*1000+m.reps)?{kg:+x.kg||0,reps:+x.reps||0}:m,{kg:-1,reps:0});
    const Lx=ses[ses.length-1],F=ses[0];let ch="";
    if(ses.length>1){const a=best(F),b=best(Lx);ch=b.kg>a.kg?"+"+r1(b.kg-a.kg)+" kg since "+F.date.slice(5):b.kg===a.kg&&b.reps>a.reps?"+"+(b.reps-a.reps)+" reps since "+F.date.slice(5):""}
    const sg=suggest(k,ex,nd);
    return `<div class="str"><b>${n}</b>${Lx?`<small>Best last time: ${best(Lx).kg||"BW"} × ${best(Lx).reps} (${Lx.date.slice(5)})${ch?" · <span class='upc'>"+ch+"</span>":""}</small><small class="sug ${sg.up?"up":""}">Next: ${sg.kg?sg.kg+" kg":"BW"}${sg.up?" ↑":""}</small>`:`<small>Not logged yet · plan ${ex[1]?ex[1]+" kg":"BW"} ${ex[2]}×${ex[3]}</small>`}</div>`}).join("")).join("");
}
function weekly(){
  const sun=addDays(D(),-parse(D()).getDay()),rows=[];
  for(let w=0;w<6;w++){const s=addDays(sun,-7*w),ds=[0,1,2,3,4,5,6].map(i=>addDays(s,i)).filter(d=>d<=D());
    const lg=ds.filter(fullDay),avg=(a,f)=>a.length?a.reduce((x,d)=>x+f(d),0)/a.length:null;
    const wts=ds.filter(d=>S.body[d]!=null),en=ds.filter(d=>S.checks[d]&&S.checks[d].energy),wa=ds.filter(d=>S.waist[d]!=null);
    const wk=Object.values(S.works).filter(x=>x.done&&x.kind!=="walk"&&ds.includes(x.date)).length;
    rows.push(`<tr><td>${parse(s).toLocaleDateString(undefined,{day:"numeric",month:"short"})}</td><td>${lg.length?r0(avg(lg,d=>tot(d).kcal)).toLocaleString():"–"}</td><td>${lg.length?r0(avg(lg,d=>tot(d).p)):"–"}</td><td>${wk||"–"}</td><td>${wts.length?r1(avg(wts,d=>S.body[d])):"–"}</td><td>${wa.length?r1(avg(wa,d=>S.waist[d])):"–"}</td><td>${en.length?r1(avg(en,d=>S.checks[d].energy)):"–"}</td></tr>`)}
  $("weekly").innerHTML=`<table><tr><th>Week</th><th>kcal</th><th>Prot.</th><th>Sess.</th><th>Weight</th><th>Waist</th><th>Energy</th></tr>${rows.join("")}</table>`;
}
// 7-day average weight at date d from sorted [date, kg] pairs: the green trend line in Trends.
const avg7=(all,d)=>{const w=all.filter(p=>p[0]<=d&&p[0]>addDays(d,-7)).map(p=>+p[1]);return w.reduce((a,b)=>a+b,0)/w.length};
function drawW(){
  const el=$("wFig"),all=Object.entries(S.body).filter(p=>p[1]!=null&&p[1]!==""&&isFinite(p[1])).sort(),pts=all.filter(p=>p[0]>=addDays(D(),-90)&&p[0]<=D()),W=el.clientWidth||320,H=el.clientHeight||180;
  if(!pts.length){el.innerHTML='<p class="note">Log your weight in Train (or tell Claude) to start this chart.</p>';$("wH").textContent="Body weight";return}
  const avgAt=d=>avg7(all,d);
  const ks=pts.map(p=>+p[1]),av=pts.map(p=>avgAt(p[0])),lo=Math.floor(Math.min(...ks)-0.5),hi=Math.ceil(Math.max(...ks)+0.5),Lm=34,Rm=70,T=10,B=20;
  const t0=parse(pts[0][0]).getTime(),t1=parse(pts[pts.length-1][0]).getTime(),span=Math.max(1,t1-t0);
  const x=i=>Lm+(pts.length===1?(W-Lm-Rm)/2:(parse(pts[i][0]).getTime()-t0)/span*(W-Lm-Rm)),y=v=>T+(hi-v)*(H-T-B)/Math.max(1,hi-lo);
  const ch=r1(av[av.length-1]-av[0]),last=r1(av[av.length-1]);
  $("wH").textContent=pts.length>1?`Body weight: trend ${last} kg (${ch>0?"+":""}${ch} kg)`:"Body weight";
  el.innerHTML=`<svg>${[lo,(lo+hi)/2,hi].map(v=>`<line x1="${Lm}" x2="${W-Rm}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${Lm-5}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="var(--mute)">${r1(v)}</text>`).join("")}
  ${pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(+p[1])}" r="3" fill="var(--mute)" opacity=".55"/>`).join("")}
  <polyline fill="none" stroke="var(--green)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${av.map((v,i)=>x(i)+","+y(v)).join(" ")}"/>
  <text x="${x(pts.length-1)+7}" y="${y(av[av.length-1])+4}" font-size="13" font-weight="700" fill="var(--ink)">${last} kg</text></svg>`;
}
addEventListener("resize",()=>{if(tab==="trends")drawW()});
/* adaptive calorie targets: compare the weight trend with the goal rate, suggest a change at most every 14 days */
const GOALS=[[-0.75,"Lose 0.75 kg a week"],[-0.5,"Lose 0.5 kg a week"],[-0.25,"Lose 0.25 kg a week"],[0,"Keep my weight"],[0.25,"Gain 0.25 kg a week"]];
function weightRate(){
  const t=iso(new Date()),la=(S.adj||[]).length?S.adj[S.adj.length-1].from:null,start=[addDays(t,-28),la].filter(Boolean).sort().pop();
  const pts=Object.entries(S.body).filter(([d,w])=>d>=start&&d<=t&&w!=null&&w!=="").sort((a,b)=>a[0]<b[0]?-1:1).map(([d,w])=>[Math.round((parse(d)-parse(start))/864e5),+w]);
  if(pts.length<8)return{need:`${pts.length} of 8 weigh-ins`,start};
  const span=pts[pts.length-1][0]-pts[0][0];if(span<14)return{need:`${Math.round(span)} of 14 days`,start};
  const n=pts.length,mx=pts.reduce((a,p)=>a+p[0],0)/n,my=pts.reduce((a,p)=>a+p[1],0)/n;
  const slope=pts.reduce((a,p)=>a+(p[0]-mx)*(p[1]-my),0)/pts.reduce((a,p)=>a+(p[0]-mx)**2,0);
  return{rate:slope*7,start,n,span};
}
function targetsCard(){
  const el=$("tgCard");if(!el)return;const t=iso(new Date()),a=adjOf(t),g=S.goal;
  const tg=Object.values(TYPES).map(([n,k])=>`${n} ${(k+a).toLocaleString()}`).join(" · ");
  let body="";
  if(g==null)body=`<p class="note">Pick your goal and the app will check your weight trend against it every two weeks, then suggest a small change to your calorie targets.</p>`;
  else{const w=weightRate(),since=w.start>addDays(t,-28)?" since your last change":"";
    if(w.need)body=`<p class="note">Not enough weigh-ins yet${since} (${w.need}). Weigh in most mornings; a suggestion appears after 2 weeks.</p>`;
    else{const diff=w.rate-g,days=lastNFrom(t,w.span).filter(d=>d<t&&fullDay(d)),ia=days.length?days.reduce((x,d)=>x+tot(d).kcal,0)/days.length:null,ta=days.length?days.reduce((x,d)=>x+goalOf(d),0)/days.length:null;
      const rt=`Your trend: <b>${w.rate>0?"+":""}${(Math.round(w.rate*100)/100).toFixed(2)} kg a week</b> over ${Math.round(w.span)} days${since}; goal ${g>0?"+":""}${g} kg.`;
      if(Math.abs(diff)<0.15)body=`<p style="margin:0">${rt}</p><p class="note">On track. Keep the targets as they are.</p>`;
      else{let delta=Math.max(-250,Math.min(250,Math.round(-diff*7700/7/50)*50));
        if(TYPES.rec[1]+a+delta<1500)delta=1500-TYPES.rec[1]-a;
        const off=ia!=null&&days.length>=7&&Math.abs(ia-ta)>300;
        if(off)body=`<p style="margin:0">${rt}</p><p class="note">Before changing targets: on your ${days.length} complete days you logged about <b>${r0(ia).toLocaleString()} kcal</b> against a target of ${r0(ta).toLocaleString()}. Your weight is following what you eat, so ${ia<ta?"eating closer to your target (or logging everything) comes first":"getting back to your target comes first"}.</p>`;
        else if(delta===0)body=`<p style="margin:0">${rt}</p><p class="note">Your targets are already at the lowest the app will suggest. Talk to your doctor before going lower.</p>`;
        else body=`<p style="margin:0">${rt}</p><p class="note">${diff>0?"Slower than your goal":"Faster than your goal"}. Suggested: <b>${delta>0?"+":""}${delta} kcal a day</b> on every day type. The meal plan stays the same; the ring shows the new target.</p>${days.length<7?`<p class="note">Only ${days.length} complete day${days.length===1?"":"s"} logged in this period, so this is based on weight alone.</p>`:""}<button class="sm pri" id="tgApply" data-delta="${delta}">Apply ${delta>0?"+":""}${delta} kcal from today</button>`}}}
  el.innerHTML=`<h2>Calorie targets</h2><p style="margin:0">${tg}${a?` <span class="note">(${a>0?"+":""}${a} kcal adjustment)</span>`:""}</p>
  <label class="lbl">Goal<select id="tgGoal"><option value="">Choose…</option>${GOALS.map(([v,l])=>`<option value="${v}" ${g===v?"selected":""}>${l}</option>`).join("")}</select></label>${body}
  ${a?'<button class="sm" id="tgReset" style="margin-top:8px">Back to the plan targets</button>':""}`;
  $("tgGoal").onchange=e=>{S.goal=e.target.value===""?null:+e.target.value;save();render()};
  if($("tgApply"))$("tgApply").onclick=()=>{const dl=+$("tgApply").dataset.delta;S.adj=(S.adj||[]).filter(x=>x.from!==t);S.adj.push({from:t,kcal:a+dl});S.adj.sort((x,y)=>x.from<y.from?-1:1);save();toast("Targets changed by "+(dl>0?"+":"")+dl+" kcal");render()};
  if($("tgReset"))$("tgReset").onclick=()=>{if(!confirm("Go back to the plan's targets from today?"))return;S.adj=(S.adj||[]).filter(x=>x.from!==t);S.adj.push({from:t,kcal:0});S.adj.sort((x,y)=>x.from<y.from?-1:1);save();render()};
}
const lastNFrom=(end,n)=>{const a=[];for(let i=Math.ceil(n);i>=0;i--)a.push(addDays(end,-i));return a};
/* progress photos (IndexedDB, stay on the phone) */
// An older copy of the app still open (for example in a Safari tab) can block the upgrade. Only the first open gets a "blocked" event; later ones queue behind it
// in silence, so every open has its own timer: give up after 3 s when blocked, 9 s otherwise. The place that asked says why (idbWhy).
let idbBlocked=false;
const idb=()=>new Promise((ok,no)=>{let done=false,mine=false,n=0;const r=indexedDB.open("fueltrain",2);
  const end=()=>{clearInterval(tm);if(mine)idbBlocked=false},tm=setInterval(()=>{if(!idbBlocked&&++n<3)return;clearInterval(tm);done=true;no(new Error(idbBlocked?"blocked":"slow"))},3000);
  r.onupgradeneeded=()=>{const db=r.result;for(const n of["photos","snaps"])if(!db.objectStoreNames.contains(n))db.createObjectStore(n,{keyPath:"id"})};
  r.onsuccess=()=>{end();const db=r.result;if(done)return db.close();done=true;db.onversionchange=()=>db.close();ok(db)};
  r.onerror=()=>{end();done=true;no(r.error)};
  r.onblocked=()=>{mine=idbBlocked=true}});
const idbWhy=(what,e)=>e&&e.message==="blocked"?`Another copy of the app is open, maybe in Safari, so your ${what} can't open. They are not lost. Close the other copy and try again.`:`Your ${what} couldn't be opened on this phone just now. Close the app, open it again and try once more.`;
const idbDo=(mode,fn,name="photos")=>idb().then(db=>new Promise((ok,no)=>{const tx=db.transaction(name,mode),q=fn(tx.objectStore(name));tx.oncomplete=()=>{db.close();ok(q.result)};tx.onerror=tx.onabort=()=>{db.close();no(tx.error||q.error)}}));
async function photos(){
  const el=$("photos");let ps=[];try{ps=(await idbDo("readonly",s=>s.getAll())).sort((a,b)=>a.date<b.date?1:-1)}catch(e){
    el.innerHTML=`<p class="note" style="margin-top:0">${idbWhy("photos",e)}</p><button class="sm" id="phTry">Try again</button>`;$("phTry").onclick=()=>{el.innerHTML='<p class="note" style="margin-top:0">Opening your photos…</p>';photos()};return}
  el.innerHTML=`<div class="thumbs">${ps.map(p=>`<button data-ph="${p.id}"><img src="${p.url}" alt="Progress photo ${p.date}"><span>${parse(p.date).toLocaleDateString(undefined,{day:"numeric",month:"short"})}</span></button>`).join("")}</div>${ps.length?"":'<p class="note" style="margin-top:0">Same spot, same light, every 2 weeks. Photos stay on this phone and are not in backups.</p>'}`;
  el.querySelectorAll("[data-ph]").forEach(b=>b.onclick=()=>{const p=ps.find(x=>x.id===b.dataset.ph);const h=sheet(parse(p.date).toLocaleDateString(),`<img src="${p.url}" alt="" style="width:100%;border-radius:12px"><button class="sm danger" id="phDel" style="margin-top:10px">Delete photo</button>`);
    h.q("#phDel").onclick=async()=>{try{await idbDo("readwrite",s=>s.delete(p.id))}catch(e){return toast("Couldn't delete the photo",2500)}dropOverlay(h);photos();
      undoable("Photo deleted",async()=>{await idbDo("readwrite",s=>s.put(p));photos()})}});
}
$("phAdd").onclick=async()=>{const d=D(),at=Date.now(),day=()=>d===was&&!sameNight(at)?D():d,was=shownToday;try{const img=await pickPhoto(),date=day();await idbDo("readwrite",s=>s.put({id:uid(),date,url:img.url}));toast("Photo saved");photos()}catch(e){if(e&&e.message!=="none")toast(e.message==="blocked"?"Photo not saved. "+idbWhy("photos",e):"Could not save the photo",e.message==="blocked"?6000:0)}};

/* automatic daily snapshots (IndexedDB, stay on the phone): how the whole log looked when the app was first opened each day, last SNAPN days,
   plus the newest UNDON "before a restore" copies, saved each time a snapshot is restored, so a restore can be undone. Not a replacement for Export: a lost phone loses them too. */
const SNAPN=14,UNDON=5,isDay=k=>/^\d{4}-\d\d-\d\d$/.test(k),isUndo=k=>/^undo-\d+$/.test(k);
// keys to delete: keep the newest SNAPN days and the newest UNDON "before a restore" copies
const snapOld=ks=>[...ks.filter(isDay).sort().reverse().slice(SNAPN),...ks.filter(isUndo).sort((a,b)=>b.slice(5)-a.slice(5)).slice(UNDON)];
// Claude spend per month: take a month from src only if it is well formed and counts more requests
const aiMerge=(dst,src)=>{if(!src||typeof src!=="object")return;for(const m in src){const a=src[m];if(!/^\d{4}-\d\d$/.test(m)||!a||typeof a!=="object"||!isFinite(a.usd)||!isFinite(a.n))continue;
  const b={usd:+a.usd,n:+a.n};for(const k in a)if(a[k]&&typeof a[k]==="object"&&isFinite(a[k].usd)&&isFinite(a[k].n))b[k]={usd:+a[k].usd,n:+a[k].n};
  if(!dst[m]||b.n>(+dst[m].n||0))dst[m]=b}};
const snapData=()=>{const{chat,...d}=S;return JSON.stringify(d)};
const hasData=o=>o.log.length>0||["works","body","checks","mj","waist"].some(k=>Object.keys(o[k]).length>0);
let snapBusy=null,snapWarned=false;
const snapAuto=()=>snapBusy||(snapBusy=(async()=>{if(!window.indexedDB||!hasData(S))return;const d=iso(new Date()),data=snapData(),n=S.log.length;
  try{const ks=await idbDo("readonly",s=>s.getAllKeys(),"snaps");if(ks.includes(d))return;
    await idbDo("readwrite",s=>s.put({id:d,at:Date.now(),n,data}),"snaps");if(tab==="more")snapInfo();
    const old=snapOld([...ks,d]);if(old.length)await idbDo("readwrite",s=>{old.forEach(k=>s.delete(k));return s.count()},"snaps")}catch(e){if(e&&e.message==="blocked"&&!snapWarned){snapWarned=true;toast(idbWhy("photos and daily snapshots",e),6000)}}})().finally(()=>{snapBusy=null}));
const snapList=async()=>(await idbDo("readonly",s=>s.getAll(),"snaps")).filter(x=>x&&typeof x.data==="string");
async function snapInfo(){const el=$("snapInfo");if(!el)return;let l,per=null;try{l=(await snapList()).filter(x=>isDay(x.id))}catch(e){el.textContent=idbWhy("daily snapshots",e);return}
  try{per=navigator.storage&&navigator.storage.persisted?await navigator.storage.persisted():null}catch(e){}
  const nw=l.map(x=>x.id).sort().pop();
  el.textContent=(l.length?`Daily snapshots: ${l.length} kept on this phone, newest ${parse(nw).toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})}.`:"Daily snapshots start the first time you open the app on a day with something logged.")+" They stay on this phone, so keep exporting too."+(per===true?" This phone has agreed not to clear the app's storage.":"")}
let snapOpening=false;
async function snapSheet(){
  if(snapOpening)return;snapOpening=true;let all,b=null;const tm=setTimeout(()=>{b=busy("Opening your snapshots…");b.signal.addEventListener("abort",()=>{snapOpening=false})},400); // normally instant; a second tap while waiting does nothing
  try{all=await snapList()}catch(e){if(!(b&&b.signal.aborted))sheet("Daily snapshots",`<p>${idbWhy("daily snapshots",e)}</p>`);return}finally{clearTimeout(tm);if(b)b.done();if(!(b&&b.signal.aborted))snapOpening=false}
  if(b&&b.signal.aborted)return;
  const l=all.filter(x=>isDay(x.id)||isUndo(x.id)).sort((a,b)=>isUndo(a.id)!==isUndo(b.id)?(isUndo(a.id)?-1:1):isUndo(a.id)?b.at-a.at:a.id<b.id?1:-1);
  const day=t=>new Date(t).toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"}),lbl=x=>isUndo(x.id)?"Before a restore, "+day(x.at):day(parse(x.id));
  const when=x=>new Date(x.at).toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit"});
  const h=sheet("Daily snapshots",`<p class="note" style="margin-top:0">Each day the app keeps a copy of everything as it was when you first opened it that day. If something went wrong, go back to an earlier day. Your log as it is now is saved first, so you can undo.</p>
    ${l.length?l.map((x,i)=>`<div class="li"><div>${esc(lbl(x))}<small>${isUndo(x.id)?"Saved at "+when(x):"First opened at "+when(x)} · ${+x.n||0} food entries</small></div><button class="sm" data-snap="${i}">Restore</button></div>`).join(""):'<p class="note">No snapshots yet. The first one is taken the next time you open the app with something logged.</p>'}`);
  let going=false;
  h.querySelectorAll("[data-snap]").forEach(b=>b.onclick=async()=>{if(going)return;const x=l[+b.dataset.snap];
    if(!confirm(`Go back to ${isUndo(x.id)?"your log as it was before the restore at "+when(x)+" on "+day(x.at):"your log as it was when you first opened the app on "+lbl(x)}? Anything added since then will be replaced. Your log as it is now is kept here, so you can undo this.`))return;
    let o;try{o=JSON.parse(x.data)}catch(e){return toast("That snapshot is damaged and can't be restored")}
    going=true;h.querySelectorAll("[data-snap]").forEach(y=>y.disabled=true);
    const t=Math.max(Date.now(),...l.filter(y=>isUndo(y.id)).map(y=>+y.id.slice(5)+1)),old=snapOld([...l.map(y=>y.id),"undo-"+t]);
    try{await idbDo("readwrite",s=>{old.forEach(k=>s.delete(k));return s.put({id:"undo-"+t,at:t,n:S.log.length,data:snapData()})},"snaps")}catch(e){going=false;h.querySelectorAll("[data-snap]").forEach(y=>y.disabled=false);return toast("Couldn't save your current log first, so nothing was changed",3500)}
    // Keep what belongs to the phone rather than the log: the coach chat, the last export date, Claude spend and the food-logging model.
    const{chat,backupAt,ai,foodModel}=S;S=repair(o);S.chat=chat;S.backupAt=Math.max(+backupAt||0,+S.backupAt||0)||null;aiMerge(ai,S.ai);S.ai=ai;if(foodModel!=null)S.foodModel=foodModel;
    save();dropOverlay(h);toast(isUndo(x.id)?"Back to how it was before that restore":"Restored to "+lbl(x),2500);render()});
}
$("snapsBtn").onclick=()=>snapSheet();
document.addEventListener("visibilitychange",()=>{if(!document.hidden)snapAuto()});

/* ---------- more ---------- */
function more(){
  const k=getKey(),m=S.ai[iso(new Date()).slice(0,7)],R=aiRem(),pc=pushCfg();aiStatus();
  const fl=m&&m.food,use=`This month: ${m?"$"+m.usd.toFixed(2)+" over "+m.n+" requests (estimate)":"no requests yet"}.${fl&&fl.n?` Food logs: $${fl.usd.toFixed(2)} for ${fl.n}, about ${(fl.usd/fl.n*100).toFixed(1)}¢ each.`:""} Coach: Claude ${FOOD_MODELS.find(m=>m[0]===MODEL)[1]}.`,
    fm=`<label class="note" for="foodModel" style="display:block;margin-top:10px">Model for food logging, labels and My kitchen (cost per photo)</label><div class="fixrow" style="margin-top:4px"><select id="foodModel">${FOOD_MODELS.map(([id,n,d])=>`<option value="${id}"${id===foodModel()?" selected":""}>${n} · ${d}</option>`).join("")}</select></div>`;
  const cfSteps=`<ol class="steps"><li>On console.anthropic.com: add credit, set a monthly limit, then API keys → Create key → Copy.</li><li>Go to <b>dash.cloudflare.com</b> → Workers &amp; Pages → <b>fuel-train-push</b> → Settings → Variables and Secrets → Add.</li><li>Type: <b>Secret</b>. Name: <b>ANTHROPIC_API_KEY</b>. Paste the key as the value, then Deploy.</li><li>Come back here and tap Check again.</li></ol>`;
  if(!k&&R.claude){$("aiCard").innerHTML=`<h2>Claude</h2><p style="margin:0">Connected through your Cloudflare server ✓</p><p class="note">Nothing to enter on this phone. Voice: ${R.voice?"on":"not available"}. ${use}</p>${fm}<div class="mrow"><button class="sm" id="aiTest">Test</button></div>`;}
  else if(!k&&R.owner){$("aiCard").innerHTML=`<h2>Claude</h2><p class="note" style="margin-top:0">This phone is linked to your Cloudflare server. Put your Anthropic API key there once and you never have to enter it in the app:</p>${cfSteps}<button class="pri" id="aiRe" style="width:100%;margin-top:8px">Check again</button>
    <details style="margin-top:10px"><summary class="note">Or keep the key on this phone only</summary><div class="fixrow"><input id="aiKey" type="password" autocomplete="off" placeholder="sk-ant-…"><button id="aiPaste">Paste</button></div><button id="aiSave" style="width:100%;margin-top:8px">Save key on this phone</button></details>`;
    $("aiRe").onclick=async()=>{const b=busy("Checking…");await aiStatus(true);b.done();if(!aiRem().claude)toast("No key there yet. It can take a minute after you deploy.",3500)};}
  else $("aiCard").innerHTML=k?`<h2>Claude</h2><p style="margin:0">Connected · key ending <b>…${esc(k.slice(-4))}</b></p><p class="note">${use}</p>${fm}<div class="mrow"><button class="sm" id="aiTest">Test</button><button class="sm danger" id="aiDel">Remove key</button></div>`
    :`<h2>Claude</h2><p class="note" style="margin-top:0">Turns on meal photos, label reading, Tell Claude and the coach. Uses your own Anthropic API key, paid per use (well under a cent per meal photo with the default model; a few cents per coach answer).</p>
    <ol class="steps"><li>Go to <b>console.anthropic.com</b> and sign in (separate from your Claude app subscription).</li><li>Billing: add credit (for example $10) and set a monthly spending limit.</li><li>API keys → Create key, copy it.</li><li>Paste it here. It stays on this phone only; it is never in backups or on GitHub.</li></ol>
    <div class="fixrow"><input id="aiKey" type="password" autocomplete="off" placeholder="sk-ant-…"><button id="aiPaste">Paste</button></div><button class="pri" id="aiSave" style="width:100%;margin-top:8px">Save key</button>
    ${pc&&pc.id?"":'<p class="note">Tip: turn on Reminders below first. Your phone can then use a key stored in Cloudflare, so you never enter it here.</p>'}`;
  if(k){$("aiDel").onclick=()=>{if(!confirm("Remove the API key from this phone?"))return;try{localStorage.removeItem(KKEY)}catch(e){}render()};}
  if($("aiTest"))$("aiTest").onclick=async()=>{const b=busy("Testing…");try{await claude({messages:[{role:"user",content:"Reply with the single word OK."}],effort:"low",max:2000,signal:b.signal});b.done();toast("Claude is connected")}catch(e){b.done();aiError(e)}};
  if($("foodModel"))$("foodModel").onchange=e=>{S.foodModel=e.target.value;save();toast("Food logging now uses "+FOOD_MODELS.find(x=>x[0]===e.target.value)[1])};
  if($("aiPaste"))$("aiPaste").onclick=async()=>{try{const t=((await navigator.clipboard.readText())||"").trim();if(!t)return toast("The clipboard is empty. Copy the key first.");$("aiKey").value=t;$("aiSave").click()}catch(e){toast("Couldn't read the clipboard. Allow pasting when iPhone asks.",3500)}};
  if($("aiSave"))$("aiSave").onclick=()=>{const v=$("aiKey").value.trim();if(!/^sk-ant-/.test(v))return toast("That doesn't look like an Anthropic key (starts with sk-ant-)",3000);try{localStorage.setItem(KKEY,v)}catch(e){return toast("Could not save")}toast("Saved");render()};
  kbSettings();pushCard();$("lastBackup").textContent=S.backupAt?"Last backup: "+new Date(S.backupAt).toLocaleDateString():"No backup yet.";snapInfo();
  $("myFoods").innerHTML=S.foods.length?S.foods.map(f=>`<div class="li"><div>${esc(f.name)}<small>${esc(f.kcal)} kcal · P ${esc(f.p)} · C ${esc(f.c)} · F ${esc(f.f)} per ${f.unit==="g"?"100 g":esc(f.serving)}${f.barcode?" · barcode "+esc(f.barcode):""}</small></div><button class="x" data-rm="${esc(f.id)}" aria-label="Delete">×</button></div>`).join(""):'<p class="note" style="margin:0">None yet. Add foods from their nutrition labels for exact numbers.</p>';
  $("myFoods").querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{const id=b.dataset.rm,i=S.foods.findIndex(f=>f.id===id),f=S.foods[i];if(!f)return;const codes=Object.keys(S.barcodes).filter(c=>S.barcodes[c]===id);
    S.foods=S.foods.filter(x=>x!==f);for(const c of codes)delete S.barcodes[c];save();render();
    undoable("Deleted "+(f.name||"the food"),()=>{if(!S.foods.some(x=>x.id===id))S.foods.splice(Math.min(i,S.foods.length),0,f);for(const c of codes)if(!S.barcodes[c])S.barcodes[c]=id})});
}
$("sendWeek").onclick=()=>sendWeek();
$("labelFood").onclick=()=>labelFlow((f,g)=>{toast("Saved to My foods");render()});
$("newFood").onclick=()=>{
  const h=sheet("New food from label",`<input id="nN" placeholder="Name"><div class="grid2" style="margin-top:8px"><select id="nU"><option value="g">Per 100 g / 100 ml</option><option value="serving">Per serving</option></select><input id="nS" placeholder="Serving name (e.g. bar)"></div>
  <div class="grid2" style="margin-top:8px"><input id="nK" type="number" inputmode="decimal" placeholder="kcal"><input id="nP" type="number" inputmode="decimal" placeholder="Protein g"><input id="nC" type="number" inputmode="decimal" placeholder="Carbs g"><input id="nF" type="number" inputmode="decimal" placeholder="Fat g"><input id="nFi" type="number" inputmode="decimal" placeholder="Fiber g"></div>
  <button class="pri" id="nGo" style="width:100%;margin-top:10px">Save food</button><p class="note">Using the same name as a built-in food replaces it.</p>`);
  h.q("#nGo").onclick=()=>{const n=h.q("#nN").value.trim(),k=+h.q("#nK").value;if(!n||isNaN(k)||h.q("#nK").value==="")return toast("Name and kcal needed");
    const base=FOODS.find(f=>f.name.toLowerCase()===n.toLowerCase());
    const f={id:base?base.id:"my-"+uid(),name:n,unit:h.q("#nU").value,serving:h.q("#nS").value||"serving",kcal:k,p:+h.q("#nP").value||0,c:+h.q("#nC").value||0,f:+h.q("#nF").value||0,fib:+h.q("#nFi").value||0,src:"label"};
    S.foods=[f,...S.foods.filter(x=>x.id!==f.id)];save();dropOverlay(h);toast("Saved");render()};
};
$("exp").onclick=async()=>{
  const{chat,...data}=S;
  const blob=new Blob([JSON.stringify({app:"fuel-train",version:2,exportedAt:new Date().toISOString(),...data},null,1)],{type:"application/json"});
  const name="fuel-train-backup-"+iso(new Date())+".json";
  try{const file=new File([blob],name,{type:"application/json"});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});S.backupAt=Date.now();save();render();return}}catch(e){if(e&&e.name==="AbortError")return}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();S.backupAt=Date.now();save();render();
};
$("imp").onchange=e=>{const f=e.target.files[0];e.target.value="";if(!f)return;f.text().then(t=>{const j=JSON.parse(t);if(j.app!=="fuel-train")throw 0;
  const ids=new Set(S.log.map(x=>x.id));S.log=[...S.log,...(j.log||[]).filter(x=>!ids.has(x.id))];
  for(const k of["works","barcodes","days","body","shop","waist","checks","shopx","planx","planw","workx","workw","mj"])S[k]={...(j[k]||{}),...S[k]};
  if(!(S.adj||[]).length&&Array.isArray(j.adj))S.adj=j.adj;if(S.goal==null&&j.goal!=null)S.goal=j.goal;
  const fid=new Set(S.foods.map(x=>x.id));S.foods=[...S.foods,...(j.foods||[]).filter(x=>!fid.has(x.id))];
  const vid=new Set(S.favs.map(x=>x.id));S.favs=[...S.favs,...(j.favs||[]).filter(x=>!vid.has(x.id))];
  if(!kitchenList().length&&j.kitchen&&Array.isArray(j.kitchen.items))S.kitchen=j.kitchen;
  if(Array.isArray(j.recent))S.recent=[...S.recent,...j.recent.filter(x=>typeof x==="string"&&!S.recent.includes(x))].slice(0,12);
  aiMerge(S.ai,j.ai);
  if(S.foodModel==null&&FOOD_MODELS.some(m=>m[0]===j.foodModel))S.foodModel=j.foodModel;
  S=repair(S);save();toast("Backup restored");render()}).catch(()=>toast("That file is not a Fuel & Train backup"))};

/* ---------- keyboard ----------
   Some iPhones never show the system keyboard inside a Home Screen web app (an iOS bug; even native dialogs get no keyboard).
   The app therefore has its own keyboard: English, Hebrew, numbers, and voice where iOS allows it. */
const standalone=navigator.standalone===true||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches);
const TXT="input:not([type=checkbox]):not([type=file]):not([type=radio]):not([type=password]),textarea";
const VKF="fueltrain-vk";
let vkOn=false;try{vkOn=localStorage.getItem(VKF)==="1"}catch(e){}
const setVk=v=>{vkOn=v;try{localStorage.setItem(VKF,v?"1":"0")}catch(e){}};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const VKL={en:["qwertyuiop","asdfghjkl","zxcvbnm"],he:["'קראטוןםפ","שדגכעיחלךף","זסבהנמצתץ"],sym:["1234567890","-/:;()₪&@\"",".,?!'%+=#"]};
let vkEl=null,vkRec=null;
function vkClose(){
  if(vkRec){try{vkRec.abort()}catch(e){}vkRec=null}
  const k=$("vk");if(k)k.remove();document.body.classList.remove("vkopen");
  if(vkEl){vkEl.classList.remove("vkfocus");vkEl.dispatchEvent(new Event("change",{bubbles:true}));vkEl=null}
  settle();
}
function vkOpen(el){
  vkClose();vkEl=el;el.classList.add("vkfocus");try{el.blur()}catch(e){}
  const isNum=el.type==="number",multi=el.tagName==="TEXTAREA";
  let buf=String(el.value??""),lay=isNum?"pad":(/[֐-׿]/.test(buf)?"he":"en"),shift=false,listening=false;
  const lab=(el.getAttribute("aria-label")||(el.closest("label")&&el.closest("label").textContent.trim())||el.placeholder||"").slice(0,60);
  const k=document.createElement("div");k.id="vk";k.className="vk";document.body.appendChild(k);document.body.classList.add("vkopen");
  const push=()=>{
    if(isNum){if(buf===""||/^-?\d*\.?\d+$/.test(buf))el.value=buf}else el.value=buf;
    el.dispatchEvent(new Event("input",{bubbles:true}));
    const p=k.querySelector(".vkp");if(p){p.querySelector("span").textContent=buf;p.classList.toggle("ph",!buf);p.scrollTop=p.scrollHeight}
  };
  const key=(v,cls,label)=>`<button type="button" data-k="${esc(v)}" class="${cls||""}">${label||esc(v)}</button>`;
  const draw=()=>{
    let rows;
    if(lay==="pad")rows=[["1","2","3"],["4","5","6"],["7","8","9"],[".","0","⌫"]].map(r=>`<div class="vkr pad">${r.map(c=>c==="⌫"?key("bs","fn","⌫"):key(c)).join("")}</div>`).join("");
    else{const L=VKL[lay];
      rows=`<div class="vkr">${[...L[0]].map(c=>key(lay==="en"&&shift?c.toUpperCase():c)).join("")}</div>
      <div class="vkr">${[...L[1]].map(c=>key(lay==="en"&&shift?c.toUpperCase():c)).join("")}</div>
      <div class="vkr">${lay==="en"?key("shift","fn"+(shift?" on":""),"⇧"):""}${[...L[2]].map(c=>key(lay==="en"&&shift?c.toUpperCase():c)).join("")}${key("bs","fn","⌫")}</div>
      <div class="vkr">${key(lay==="sym"?"abc":"sym","fn",lay==="sym"?"ABC":"123")}${key("lang","fn",lay==="he"?"EN":"עב")}${SR?key("mic","fn"+(listening?" on":""),"🎤"):""}${key(" ","space","space")}${multi?key("nl","fn","⏎"):""}</div>`}
    k.innerHTML=`<div class="vkt"><div class="vkp ${buf?"":"ph"}" data-ph="${esc(lab||"Type")}"><span>${esc(buf)}</span><i></i></div><button type="button" data-k="clear" class="fn sm">Clear</button><button type="button" data-k="done" class="pri">Done</button></div>${rows}`;
    document.documentElement.style.setProperty("--vkh",k.offsetHeight+"px");
    const p=k.querySelector(".vkp");p.scrollTop=p.scrollHeight;
  };
  const act=v=>{
    if(v==="done")return vkClose();
    if(v==="bs"){buf=[...buf].slice(0,-1).join("");return push()}
    if(v==="clear"){buf="";return push()}
    if(v==="shift"){shift=!shift;return draw()}
    if(v==="sym"||v==="abc"){lay=v==="sym"?"sym":"en";return draw()}
    if(v==="lang"){lay=lay==="he"?"en":"he";shift=false;return draw()}
    if(v==="nl"){buf+="\n";return push()}
    if(v==="mic")return mic();
    buf+=v;push();
    if(shift){shift=false;draw()}
  };
  const mic=()=>{
    if(listening){try{vkRec&&vkRec.stop()}catch(e){}return}
    try{vkRec=new SR();vkRec.lang=lay==="he"?"he-IL":"en-US";vkRec.interimResults=false;vkRec.maxAlternatives=1;
      vkRec.onresult=e=>{const t=e.results[0][0].transcript;buf+=(buf&&!/\s$/.test(buf)?" ":"")+t;push()};
      vkRec.onerror=e=>toast(e.error==="not-allowed"?"Allow the microphone for this app in Settings":"Voice input didn't work here. Use the keys.",3000);
      vkRec.onend=()=>{listening=false;vkRec=null;if($("vk"))draw()};
      vkRec.start();listening=true;draw();toast(lay==="he"?"מקשיב…":"Listening…")}catch(e){toast("Voice input isn't available here")}
  };
  let rep=null;
  const stopRep=()=>{clearTimeout(rep);clearInterval(rep);rep=null};
  k.addEventListener("pointerdown",e=>{const b=e.target.closest("[data-k]");if(!b)return;e.preventDefault();b.classList.add("down");
    const v=b.dataset.k;act(v);if(v==="bs")rep=setTimeout(()=>{rep=setInterval(()=>act("bs"),80)},450)});
  const up=e=>{stopRep();k.querySelectorAll(".down").forEach(x=>x.classList.remove("down"))};
  k.addEventListener("pointerup",up);k.addEventListener("pointercancel",up);k.addEventListener("pointerleave",up);
  k.addEventListener("touchend",e=>e.preventDefault(),{passive:false});
  draw();
  setTimeout(()=>{const r=el.getBoundingClientRect(),top=innerHeight-k.offsetHeight;if(r.bottom>top-10||r.top<60)el.scrollIntoView({block:"center",behavior:"smooth"})},30);
}
/* chip shown when the system keyboard fails to appear */
let kbBase=0,kbTimer=null;
const vh=()=>window.visualViewport?visualViewport.height:innerHeight;
function kbChip(el){dropKb();const c=document.createElement("button");c.id="kbChip";c.className="kbchip";c.textContent="Keyboard didn't open? Use the app keyboard";
  c.onclick=()=>{dropKb();setVk(true);vkOpen(el);toast("The app keyboard is now on. Change it in More.",3000)};document.body.appendChild(c);setTimeout(dropKb,8000)}
function dropKb(){const c=$("kbChip");if(c)c.remove()}
document.addEventListener("touchstart",e=>{if(e.target.closest&&e.target.closest(TXT))kbBase=vh()},{passive:true,capture:true});
document.addEventListener("touchend",e=>{
  if(e.target.closest&&e.target.closest("#vk"))return;
  const el=e.target.closest&&e.target.closest(TXT);
  if(!el){if($("vk")&&!(e.target.closest&&e.target.closest("button,select,label")))vkClose();return}
  if(el.disabled||el.readOnly)return;
  if(standalone&&vkOn){e.preventDefault();vkOpen(el);return}
  if(document.activeElement===el)el.blur();el.focus();
  if(!standalone)return;clearTimeout(kbTimer);kbTimer=setTimeout(()=>{if(vh()>kbBase-120)kbChip(el)},900)},{passive:false});
if(window.visualViewport)visualViewport.addEventListener("resize",()=>{if(vh()<kbBase-120)dropKb()});
function kbSettings(){const el=$("kbCard");if(!el)return;
  el.innerHTML=`<h2>Keyboard</h2><label class="rvx"><input type="checkbox" id="vkT" ${vkOn?"checked":""}> Use the app's own keyboard in the Home Screen app</label><p class="note" style="margin-top:0">For iPhones where the normal keyboard doesn't open in Home Screen apps. It has English, Hebrew (עב), numbers and a 🎤 button for voice when iOS allows it. ${standalone?"":"You're in Safari now, where the normal keyboard is used."}</p>`;
  $("vkT").onchange=e=>{setVk(e.target.checked);toast(e.target.checked?"App keyboard on":"App keyboard off")}}

/* ---------- migrate older data ---------- */
(()=>{let ch=false;
  for(const X of Object.values(S.planx))if(X&&Array.isArray(X.extra)){X.extra=X.extra.filter(Boolean);for(const r of X.extra)if(!r.xid){r.xid=uid();ch=true}}
  for(const e of S.log)if(typeof e.plan==="number"){const m=planOf(e.date).meals[e.plan];if(m)e.plan=m.pid;else delete e.plan;ch=true}
  for(const[d,c]of Object.entries(S.checks))if(c&&c.mj){if(!S.mj[d])S.mj[d]={dose:null,site:null,ts:c.ts||Date.now()};delete c.mj;ch=true}
  if(ch)save()})();

/* ---------- render ---------- */
const TYPE=TXT+",input[type=password]";let typing=false;const typed=new Set(); // something typed and not saved yet, and where (the check-in saves as you type)
document.addEventListener("input",e=>{if(e.target.matches(TYPE)){typing=true;lastKey=Date.now();if(!e.target.closest("#cCheck"))typed.add(e.target)}});
// The day the app takes as "today". It stays on yesterday for a while after midnight if you were in the middle of something (rollDay, below).
let shownToday=iso(new Date()),held=false,lastUse=Date.now(),lastKey=0,ckAt=0; // last touch, last typing, last check-in answer
const RESUME="fueltrain-resume",lsTake=k=>{try{const v=JSON.parse(sessionStorage.getItem(k)||"null");sessionStorage.removeItem(k);return v}catch(e){return null}};
function render(){typing=false;lastKey=0;typed.clear();header();({today,food,train:()=>{train();bodyCard()},coach,trends,more})[tab]()}
{const q=new URLSearchParams(location.search).get("d");if(q&&/^\d{4}-\d{2}-\d{2}$/.test(q)){cur=parse(q);history.replaceState(null,"",location.pathname)}}
{const r=lsTake(RESUME);if(r&&document.querySelector(`section[data-tab="${r.tab}"]`)){if(/^\d{4}-\d{2}-\d{2}$/.test(r.d))cur=parse(r.d);if(/^\d{4}-\d{2}-\d{2}$/.test(r.t)&&r.t<shownToday&&+r.u){shownToday=r.t;lastUse=+r.u;held=!!r.held}trainOpen=r.open||null;go(r.tab);scrollTo(0,r.y||0)}else render()}
snapAuto();pushSync(2000);setTimeout(()=>{aiStatus(true);stepsPull(true)},1200);
navigator.serviceWorker&&navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.go&&/^\d{4}-\d{2}-\d{2}$/.test(e.data.go)){cur=parse(e.data.go);shownToday=iso(new Date());held=false;go("today")}});
// After midnight (the app often resumes from memory), move to the new day on every tab if you were looking at "today". A day you picked yourself stays.
// Exception: in the middle of something (a sheet, an open workout, unsaved typing) you stay on the day you started it, so a late dinner or workout is
// saved there. The app moves on when you finish, after HOLD without a touch (left open overnight), and at 04:00 at the latest.
const HOLD=3*36e5,sameNight=since=>Date.now()-since<HOLD&&new Date().getHours()<4,dayName=d=>parse(d).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"});
// A photo being picked counts for 5 minutes at most: older iPhones don't say when you cancel, and leave the picker's input behind.
const sheetOpen=()=>!!document.querySelector(".sheet")||!!(vkEl&&vkEl.isConnected)||looking||[...document.querySelectorAll("body>input[type=file]")].some(i=>Date.now()-i.dataset.t<3e5);
const unsaved=()=>[...typed].some(e=>e.isConnected&&e.value!==(e.dataset.was??"")); // dataset.was: the saved value a box was filled with
// The cursor is in a text box you typed in during the last 2 minutes: drawing the page again would cut the typing off.
const typingNow=()=>{const a=document.activeElement;return!!a&&a.matches(TYPE)&&Date.now()-lastKey<12e4};
const midTask=()=>typingNow()||sheetOpen()||tab==="train"&&!!trainOpen||tab==="coach"&&Date.now()-ckAt<12e4||unsaved();
let dayT=0;const dayToast=t=>{clearTimeout(dayT);document.querySelectorAll(".toast.dy").forEach(x=>x.remove());
  if(document.querySelector(".toast:not(.ut)")){dayT=setTimeout(dayToast,300,t);return} // let another message (an error, say) finish first
  toast(t,5000);document.body.lastElementChild.classList.add("dy")};
const rollDay=()=>{const t=iso(new Date());if(t===shownToday){held=false;return}
  const was=shownToday,on=D()===was,recent=sameNight(lastUse);
  if(on&&t>was&&recent&&midTask()){if(!held){held=true;header();dayToast(`It's past midnight. You're still on ${dayName(was)} until you finish this.`)}return}
  if(!on&&recent&&midTask()){shownToday=t;held=false;header();return} // on a day you picked: nothing to move, so don't disturb what you're doing
  const open=sheetOpen()||unsaved(),keep=[...typed].filter(e=>e.id&&e.isConnected&&e.value.trim()&&e.value!==(e.dataset.was??"")).map(e=>[e.id,e.value]),told=on&&(held||open);held=false;vkClose(); // the app keyboard writes to the box it was opened on, so close it before the page is drawn again
  if(on)cur=parse(t);shownToday=t;render();
  for(const[id,v]of keep){const e=$(id);if(e&&(!e.value||e.value===v)){e.value=v;typing=true;typed.add(e)}} // typed but not saved: put it back, unless the new day has a value there
  if(told)dayToast(`You're now on ${dayName(t)}.`+(!recent?open?" Check the day before you save what's open.":"":saveBad?"":` Anything you just logged is on ${dayName(was)}.`))};
for(const ev of["pointerdown","keydown","input"])document.addEventListener(ev,()=>{lastUse=Date.now()},{capture:true,passive:true});
setInterval(()=>{if(!document.hidden)rollDay()},6e4); // the screen can stay on through midnight, with no event to tell
function settle(){if(held)setTimeout(rollDay,0)} // called when a tap, or something ending by itself, may have finished it
document.addEventListener("click",settle,true);
rollDay();
document.addEventListener("visibilitychange",()=>{if(document.hidden)return pushSync(0,true);rollDay();stepsPull();pushSync(1500)});addEventListener("pageshow",rollDay);addEventListener("focus",rollDay);
if("serviceWorker" in navigator){
  addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(r=>{r.update().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{}));
  // A new version has installed: reload into it, but never while you're in the middle of something, and come back to the same place.
  if(navigator.serviceWorker.controller){let ready=false;
    const busyNow=()=>typing||sheetOpen()||document.querySelector(".toast.ut,body>input[type=file]")||restEnd>Date.now()||coachBusy||reviewBusy;
    const swap=()=>{if(!ready||document.hidden)return;if(busyNow())return void setTimeout(swap,3000);
      ready=false;try{sessionStorage.setItem(RESUME,JSON.stringify({tab,d:D(),open:trainOpen,y:scrollY,t:shownToday,u:lastUse,held}))}catch(e){}location.reload()};
    navigator.serviceWorker.addEventListener("controllerchange",()=>{ready=true;swap()});
    document.addEventListener("visibilitychange",swap)}
}
$("upd").onclick=async()=>{toast("Updating…");try{const rs=await navigator.serviceWorker?.getRegistrations?.()||[];await Promise.all(rs.map(r=>r.unregister()));const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(e){}location.replace(location.pathname+"?u="+Date.now())};
/* iOS 26 home-screen bug (WebKit 301994): the page can lay out shorter than the screen, so fixed bars float above the bottom.
   Measure the gap between the tab bar and the real bottom of the view and pull the bars down by it. Does nothing when there is no gap. */
(()=>{const nav=$("nav"),R=document.documentElement,sa=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const ins=s=>{const d=document.createElement("div");d.style.cssText="position:fixed;visibility:hidden;pointer-events:none;height:env(safe-area-inset-"+s+")";document.body.appendChild(d);const h=d.offsetHeight;d.remove();return h};
let gap=0;
const fit=()=>{const ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return;
  const r=nav.getBoundingClientRect();if(!r.height)return;
  const vh=Math.max(window.innerHeight,document.documentElement.clientHeight,window.visualViewport?window.visualViewport.height:0);
  const g=Math.round(vh-(r.bottom+gap));const n=sa&&g>2&&g<240?g:0;
  if(n!==gap){gap=n;R.style.setProperty("--vgap",n+"px");R.style.setProperty("--vpad",n&&!ins("bottom")?"20px":"0px")}
  const di=$("dispInfo");if(di)di.textContent="Screen "+screen.width+"×"+screen.height+" · view "+window.innerWidth+"×"+window.innerHeight+" · page "+document.documentElement.clientHeight+" · bar ends "+Math.round(nav.getBoundingClientRect().bottom)+" · insets "+ins("top")+"/"+ins("bottom")+(sa?" · home-screen app":" · browser")+(gap?" · bar moved down "+gap:"")};
const later=()=>{fit();setTimeout(fit,250);setTimeout(fit,1000)};
addEventListener("resize",later);addEventListener("orientationchange",later);addEventListener("pageshow",later);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)later()});
document.addEventListener("focusout",()=>setTimeout(fit,400));
if(window.visualViewport)visualViewport.addEventListener("resize",later);
nav.addEventListener("click",()=>setTimeout(fit,50));
later()})();
/* Test hook for tests/ (node): does nothing in the app, where FT_TEST is never defined. */
if(typeof FT_TEST==="object"&&FT_TEST)Object.assign(FT_TEST,{entries,foodModel,againList,lastQty,againKey,againFresh,foodById,S:()=>S,iso,parse,addDays,tot,goalOf,adjOf,dtype,dayDone,fullDay,avg7,weightRate,planOf,planState,suggest,mjNext,mjDoses,repair,snapOld,hasData,aiMerge});
})();
