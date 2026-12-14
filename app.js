(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const parse=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)};
const addDays=(d,n)=>{const x=parse(d);x.setDate(x.getDate()+n);return iso(x)};
const r0=n=>Math.round(n||0),r1=n=>Math.round((n||0)*10)/10;
const MEALS=["Breakfast","Lunch","Dinner","Snacks"];
const COL={A:"var(--red)",B:"#f07a3a",C:"var(--pro)",walk:"var(--fib)",incline:"var(--carb)",yoga:"var(--fat)",padel:"var(--teal)"};
const KEY="fueltrain-v1",KKEY="fueltrain-claude-key",MODEL="claude-opus-5-5";
const MK=["kcal","p","c","f","fib"];
const P_MIN=170,P_MAX=190; // protein target, g/day: reach 170, up to 190 is fine

/* ---------- storage ---------- */
let S;
try{S=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){S=null}
S=Object.assign({planx:{},planw:{},workx:{},workw:{},log:[],works:{},days:{},body:{},waist:{},checks:{},foods:[],favs:[],shop:{},shopx:{},recent:[],barcodes:{},chat:null,ai:{},backupAt:null,mj:{},adj:[],goal:null},S||{});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast("Could not save on this phone")}if(typeof pushSync==="function")pushSync()};
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const allFoods=()=>[...S.foods,...FOODS.filter(f=>!S.foods.some(x=>x.id===f.id))];
const foodById=()=>Object.fromEntries(allFoods().map(f=>[f.id,f]));
const getKey=()=>{try{return localStorage.getItem(KKEY)||""}catch(e){return ""}};
/* Claude and voice through the Fuel & Train Worker: the API key lives in Cloudflare, not on the phone.
   Only devices marked "owner" on the server may use it. */
const AIK="fueltrain-ai";
const aiRem=()=>{try{return JSON.parse(localStorage.getItem(AIK)||"null")||{}}catch(e){return{}}};
const hasAI=()=>!!getKey()||!!aiRem().claude;
const aiH=c=>({"x-device":c.id,"x-secret":c.secret});
let aiChecking=null;
function aiStatus(force){const c=pushCfg();if(!c||!c.id||!PUSH_URL)return Promise.resolve();
  if(aiChecking)return aiChecking;if(!force&&Date.now()-(aiRem().at||0)<6e4)return Promise.resolve();
  return aiChecking=(async()=>{try{const r=await fetch(PUSH_URL+"/ai-status",{method:"POST",headers:aiH(c)});const j=await r.json().catch(()=>({}));
    if(r.status>=500&&!j.error)return;
    const v={owner:r.ok,claude:!!(r.ok&&j.claude),voice:!!(r.ok&&j.voice),at:Date.now()},o=aiRem();
    try{localStorage.setItem(AIK,JSON.stringify(v))}catch(e){}
    if(o.owner!==v.owner||o.claude!==v.claude||o.voice!==v.voice)render()}catch(e){}finally{aiChecking=null}})()}

/* ---------- reminders (Web Push via the Fuel & Train Worker; only counts leave the phone) ---------- */
const PUSH_URL="https://fuel-train-push.fueltrain-sanudp.workers.dev",VAPID_PUB="BDyMz4VMtpXkKM8gv062TQnPScN_Ef2ZJgmbCFIGnnN_OtyBYG3N3aHhqa_TLNjKxVlUSGrAUM7pjbrxTdMR8zU",PKEY="fueltrain-push";
const pushCfg=()=>{try{return JSON.parse(localStorage.getItem(PKEY)||"null")}catch(e){return null}};
const pushSet=c=>{try{c?localStorage.setItem(PKEY,JSON.stringify(c)):localStorage.removeItem(PKEY)}catch(e){}};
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
const entries=d=>S.log.filter(e=>e.date===d);
// Calorie target = plan target for the day type + any adjustment applied from a date onwards (Trends → Calorie targets).
const adjOf=d=>{let a=0;for(const x of S.adj||[])if(x.from<=d)a=x.kcal;return a};
const goalOf=d=>TYPES[dtype(d)][1]+adjOf(d);
const dayDone=d=>!!dayO(d).complete;
// A day counts in averages when it's finished: marked complete, or a past day with at least 60% of its target logged.
const fullDay=d=>{const k=tot(d).kcal;if(k<=0)return false;if(dayDone(d))return true;return d<iso(new Date())&&k>=0.6*goalOf(d)};
const tot=d=>entries(d).reduce((a,e)=>{for(const k of MK)a[k]+=+e[k]||0;return a},{kcal:0,p:0,c:0,f:0,fib:0});
function toast(t,ms){const el=document.createElement("div");el.className="toast";el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms||1800)}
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
const actShort=([k,m,l])=>(l||PROG[k].n).split(/ \(| ·/)[0];
function header(){
  const d=D(),P=planOf(d),[kind,label]=dayKind(d,P),today=d===iso(new Date());
  const acts=P.acts.filter(a=>a[0]!=="walk").map(actShort);
  document.querySelector("header").className="k-"+kind;
  const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.content={padel:"#b5520f",rec:"#1f5fa8",train:"#1d6b44"}[kind];
  $("dTitle").textContent=cur.toLocaleDateString(undefined,{weekday:"long"});
  $("dDate").textContent=(today?"Today · ":"")+cur.toLocaleDateString("en-GB",{day:"numeric",month:"long"});
  $("dKind").textContent=label;
  $("dSub").textContent=(acts.length?acts.join(" + "):"Rest")+" · Week "+(P.week+1);
}
$("prev").onclick=()=>{cur.setDate(cur.getDate()-1);cur=new Date(cur);render()};
$("next").onclick=()=>{cur.setDate(cur.getDate()+1);cur=new Date(cur);render()};
$("dTitle").onclick=()=>{const t=new Date();cur=new Date(t.getFullYear(),t.getMonth(),t.getDate());render()};
function go(t){tab=t;$("nav").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x.dataset.go===t));document.querySelectorAll("section[data-tab]").forEach(s=>s.classList.toggle("on",s.dataset.tab===t));scrollTo(0,0);render()}
$("nav").querySelectorAll("button").forEach(b=>b.onclick=()=>go(b.dataset.go));

/* ---------- small UI helpers ---------- */
function overlay(html){const host=document.createElement("div");host.innerHTML=html;document.body.appendChild(host);return host}
function dropOverlay(host){if(host&&host.parentNode)host.parentNode.removeChild(host)}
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
function ringHTML(d,compact){
  const t=tot(d),goal=goalOf(d),left=goal-t.kcal,pct=Math.min(1,t.kcal/goal),R_=54,L=2*Math.PI*R_,over=left<0;
  const carbT=Math.round((goal-(P_MIN+P_MAX)/2*4-85*9)/4);
  const M=[["Protein","p",P_MIN,P_MAX,"var(--pro)"],["Carbs","c",null,carbT,"var(--carb)"],["Fat","f",70,100,"var(--fat)"],["Fiber","fib",30,38,"var(--fib)"]];
  return `<div class="ringwrap"><div class="ring"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="${R_}" fill="none" stroke="var(--panel)" stroke-width="13"/><circle cx="66" cy="66" r="${R_}" fill="none" stroke="${over?"var(--red)":"var(--green)"}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${L*pct} ${L}" transform="rotate(-90 66 66)"/></svg><div class="c"><b>${Math.abs(r0(left)).toLocaleString()}</b><span>${over?"over":"kcal left"}</span></div></div>
  <div>${M.map(([n,k,lo,hi,c])=>{const v=t[k],w=Math.min(100,v/(hi*1.15)*100);return `<div class="mac"><div class="l"><span>${n}</span><b>${r0(v)}<span style="color:var(--mute);font-weight:500">${lo==null?" g":" / "+lo+"–"+hi+" g"}</span></b></div><div class="bar"><i style="width:${w}%;background:${lo!=null&&v>hi*1.08?"var(--red)":c}"></i></div></div>`}).join("")}</div></div>
  <div class="eq"><span>Goal <b>${goal.toLocaleString()}</b></span><span>Food <b>${r0(t.kcal).toLocaleString()}</b></span><span>Left <b>${r0(left).toLocaleString()}</b></span></div>
`;
}

/* ---------- Claude ---------- */
function track(u){if(!u)return;const m=iso(new Date()).slice(0,7),a=S.ai[m]||{usd:0,n:0};
  a.usd+=((u.input_tokens||0)*4+(u.output_tokens||0)*20+(u.cache_creation_input_tokens||0)*5+(u.cache_read_input_tokens||0)*0.2)/1e6;a.n++;S.ai[m]=a;save()}
async function claude({system,messages,schema,effort,max,signal}){
  const key=getKey(),rem=!key&&aiRem().claude&&pushCfg();if(!key&&!(rem&&rem.id))throw new Error("nokey");
  const body={model:MODEL,max_tokens:max||16000,system,messages,output_config:{effort:effort||"medium"}};
  if(schema)body.output_config.format={type:"json_schema",schema};
  let r;
  try{r=key?await fetch("https://api.anthropic.com/v1/messages",{method:"POST",signal,headers:{"content-type":"application/json","x-api-key":key,"anthropic-version":"2026-10-21","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify(body)})
    :await fetch(PUSH_URL+"/claude",{method:"POST",signal,headers:{"content-type":"application/json","anthropic-version":"2026-10-21",...aiH(rem)},body:JSON.stringify(body)})}
  catch(e){if(e&&e.name==="AbortError")throw e;throw new Error("Could not reach Claude. Check your connection and try again.")}
  const j=await r.json().catch(()=>null);
  if(!r.ok){const m=(j&&j.error&&j.error.message)||"";
    if(!key&&(r.status===403||(j&&j.error==="nokey"))){aiStatus(true);throw new Error(r.status===403?"This phone isn't linked to your Claude key any more. See More → Claude.":"Your Claude key isn't on your Cloudflare server yet. See More → Claude.")}
    throw new Error(r.status===401?(key?"Claude rejected the API key. Check it in More → Claude.":"Claude rejected the key saved in Cloudflare. Replace it there (More → Claude has the steps)."):/credit|balance|billing/i.test(m)?"Your Anthropic account is out of credit. Add credit at console.anthropic.com.":r.status===429?"Too many requests right now. Wait a minute and try again.":r.status>=500?"Claude is busy right now. Try again in a minute.":"Claude could not do that: "+m)}
  track(j.usage);
  if(j.stop_reason==="refusal")throw new Error("Claude declined this request. Try describing it differently.");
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
function pickPhoto(){return new Promise((ok,no)=>{const i=document.createElement("input");i.type="file";i.accept="image/*";i.style.display="none";document.body.appendChild(i);
  i.onchange=()=>{const f=i.files[0];i.remove();if(!f)return no(new Error("none"));shrink(f,1568).then(ok,no)};i.click()})}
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
  const L=[`## ${parse(d).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"short"})} (${d}) · plan: ${planOf(d).type} · target ${goalOf(d)} kcal${dayDone(d)?" · day marked complete":es.length&&d<iso(new Date())&&!fullDay(d)?" · probably not fully logged":""}`];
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
  return `${PROFILE}${a?`\nCALORIE TARGETS ARE CURRENTLY ADJUSTED by ${a>0?"+":""}${a} kcal on every day type (from the weight trend).`:""}${mjL?`\nRECENT MOUNJARO INJECTIONS: ${mjL}. Next due ${mjNext()}.`:""}\n\nNOW: ${now.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}, ${now.toTimeString().slice(0,5)}. The day I'm looking at in the app is ${D()}.\n\nMY LOG, last ${n} days (days with nothing logged may just be unlogged):\n${ds.map(dayFacts).join("\n\n")}\n\nTODAY'S PLAN: ${planOf(D()).meals.map(m=>m.slot+": "+m.r.n).join("; ")}. Workouts: ${planOf(D()).acts.map(a=>a[2]||PROG[a[0]].n).join(", ")}.`;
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
        const ab=await blob.arrayBuffer(),AC=window.AudioContext||window.webkitAudioContext,ac=new AC();
        let buf;try{buf=await new Promise((ok,no)=>{const p=ac.decodeAudioData(ab,ok,no);if(p&&p.then)p.then(ok,no)})}finally{try{ac.close()}catch(e){}}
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
  try{const res=await claude({system:PARSE_SYS(),messages:msgs,schema:PARSE_SCHEMA,effort:"medium",signal:b.signal});b.done();reviewSheet(res.data,msgs,res.j,img,said)}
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
    save();dropOverlay(h);toast(n?"Logged "+n+(n===1?" item":" items"):"Nothing selected");render();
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
  try{const res=await claude({system:"You read nutrition facts labels (often Hebrew: אנרגיה = energy, חלבונים = protein, פחמימות = carbohydrates, שומנים = fat, סיבים תזונתיים = fiber, ל-100 גרם = per 100 g). Copy the per-100 g (or 100 ml) values exactly as printed. If only per-serving values are printed, convert to per 100 g and say so in note. If energy is only in kJ, divide by 4.184.",messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:"image/jpeg",data:img.data}},{type:"text",text:"Read this label."}]}],schema:LABEL_SCHEMA,effort:"low",signal:b.signal});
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
  const ta=h.q("#lgT"),close=()=>{if(typeof vkClose==="function")vkClose();dropOverlay(h)};
  h.q("#lgGo").onclick=()=>{const t=ta.value.trim();if(!t)return toast("Type what you ate or did");close();tellClaude(t)};
  if(h.q("#lgMic"))h.q("#lgMic").onclick=async()=>{if(!hasAI())return needKey();const typed=ta.value.trim(),t=await listen();if(!t)return;close();tellClaude((typed?typed+" ":"")+t,null,t)};
  h.querySelectorAll("[data-l]").forEach(b=>b.onclick=async()=>{const l=b.dataset.l,t=ta.value.trim();
    if(l==="photo"){if(!hasAI())return needKey();try{const img=await pickPhoto();close();tellClaude(t,img)}catch(e){if(e.message!=="none")toast(e.message)}return}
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
  {const nx=mjNext();if(isToday&&nx&&nx<=d&&!S.mj[d]&&addDays(nx,3)>=d)ban.push(`<div class="banner"><span>Mounjaro injection due${nx===d?" today":""}.</span><button class="sm pri" data-b="mj">Log it</button></div>`)}
  if(S.log.length>10&&(!S.backupAt||Date.now()-S.backupAt>7*864e5))ban.push(`<div class="banner"><span>Your log is only on this phone. Last backup: ${S.backupAt?new Date(S.backupAt).toLocaleDateString():"never"}.</span><button class="sm" data-b="backup">Back up</button></div>`);
  $("tBanner").innerHTML=ban.join("");
  $("tBanner").querySelectorAll("[data-b]").forEach(b=>b.onclick=()=>b.dataset.b==="check"?go("coach"):b.dataset.b==="mj"?mjSheet(d):$("exp").click());
  $("tSummary").innerHTML=ringHTML(d,false);
  const added=Object.values(S.works).filter(w=>w.date===d&&w.done&&!P.acts.some(a=>a[0]===w.kind)).map(w=>[w.kind,w.minutes||0,null,true]);
  $("tWork").innerHTML=[...P.acts,...added].map(([k,min,label,extra])=>{const w=S.works[d+"_"+k],pr=PROG[k],n=pr.ex&&!extra?exOf(d,k).length:0;
    return `<div class="wrow"><span class="dot" style="background:${COL[k]}"></span><b>${esc(label||pr.n)}</b>${extra?'<span class="tag ai">added</span>':""}${w&&w.done?'<span class="tag ok">done</span>':""}<span class="note">${n?n+" exercises · ":""}${min} min</span></div>`}).join("")+
    `${P.wo?`<p class="note">${P.wo==="day"?"Edited for this day.":"Your weekly version."}</p>`:""}<div class="mrow" style="margin-top:8px"><button class="sm" id="woAddT">+ Add workout</button><button class="sm" id="woEdit">Edit workouts</button><button class="sm pri" id="goTrain">Log training</button></div>`;
  $("woEdit").onclick=()=>workEdit(d);
  $("woAddT").onclick=()=>addWorkout(d);
  $("goTrain").onclick=()=>go("train");
  shopCard(d);
}
// "Day complete": tells averages and reminders that this day is fully logged.
function doneRow(d){if(d>iso(new Date())||!entries(d).length)return "";
  return dayDone(d)?`<div class="donerow"><span class="tag ok">✓ Day complete</span><span class="note" style="margin:0">Counts in your averages.</span><button class="linkb" data-dn="0">Undo</button></div>`
    :`<div class="donerow"><button class="sm" data-dn="1">✓ Mark day complete</button><span class="note" style="margin:0">Tap when everything you ate is logged.</span></div>`}
function bindDone(root,d){root.querySelectorAll("[data-dn]").forEach(b=>b.onclick=()=>{const on=b.dataset.dn==="1",o={...dayO(d)};if(on)o.complete=true;else delete o.complete;S.days[d]=o;save();toast(on?"Day marked complete":"Day not complete");render()})}
function logRecipe(r,meal,planIdx,mult){
  const by=foodById(),x=recipeMacros(r,by),m=mult||1,v={};for(const k of MK)v[k]=x[k]*m;
  S.log.push({id:uid(),date:D(),meal,name:r.n,qtyTxt:r.it?"1 portion":"estimate",qtyBase:r.it?"1 portion":"estimate",mult:m,base:x,src:r.est?"est":(r.it.some(([id])=>by[id]&&by[id].src!=="label")?"mix":"label"),items:r.it||null,plan:planIdx,ts:Date.now(),...v});
  const e=S.log[S.log.length-1];if(m!==1)e.qtyTxt=portionTxt(m);save();
}
const portionTxt=m=>(m===0.5?"½":m===1.5?"1½":m===0.75?"¾":m===1.25?"1¼":r1(m))+" portion"+(m>1?"s":"");
/* shopping: built from the meals actually planned between this shop and the next */
function nextShop(d){for(let i=0;i<7;i++){const x=addDays(d,i);if(SHOP[parse(x).getDay()])return x}return null}
function shopWindow(sd){const ds=[sd];for(let i=1;i<7;i++){const x=addDays(sd,i);if(SHOP[parse(x).getDay()])break;ds.push(x)}return ds}
function shopNeed(sd){
  const need={},batches={};let padel=false;
  for(const d of shopWindow(sd)){if(dayO(d).padel||planOf(d).acts.some(a=>a[0]==="padel"))padel=true;
    for(const m of planOf(d).meals){const r=m.r;if(!r||!r.it)continue;
      if(r.batch){(batches[r.n]=batches[r.n]||{r,n:0}).n++;continue}
      for(const[id,q]of r.it)need[id]=(need[id]||0)+q}}
  for(const{r,n}of Object.values(batches)){const mult=Math.ceil(n/r.batch)*r.batch;for(const[id,q]of r.it)need[id]=(need[id]||0)+q*mult}
  return{need,padel};
}
const gTxt=q=>q>=1000?r1(q/1000)+" kg":Math.ceil(q/50)*50+" g";
function shopItemText(f,q){
  const nm=f.name.replace(/\s*\(.*?\)/g,"").replace(/,.*$/,"").trim(),pk=PACK[f.id];
  if(STORE.pantry.includes(f.id))return nm+" ("+(f.unit==="g"?"~"+gTxt(q):(Math.ceil(q*2-1e-9)/2)+" "+f.serving+(q>1&&!/tbsp|tsp/.test(f.serving)?"s":""))+")";
  if(f.unit!=="g")return nm+" ×"+Math.ceil(q-1e-9);
  if(pk){const n=Math.max(1,Math.ceil(q/pk[0]-0.15));return nm+" ×"+n+" ("+(pk[1]||"~"+gTxt(q))+")"}
  return nm+" "+(f.id==="milk-lf"?r1(q/1000)+" L":gTxt(q));
}
function shopLists(sd){
  const sh=SHOP[parse(sd).getDay()],X=S.shopx[sd]||{},hide=X.hide||[],by=foodById(),{need,padel}=shopNeed(sd);
  const L={shuk:[],ampm:[],pantry:[]};
  for(const f of allFoods()){const q=need[f.id];if(!q)continue;const where=STORE.pantry.includes(f.id)?"pantry":STORE.shuk.includes(f.id)?"shuk":"ampm";L[where].push({k:"f-"+f.id,t:shopItemText(f,q)})}
  sh.shuk.forEach((t,i)=>L.shuk.push({k:"s"+i,t}));sh.ampm.forEach((t,i)=>L.ampm.push({k:"a"+i,t}));
  if(padel)L.ampm.push({k:"padel",t:"Electrolytes (padel this week)"});
  for(const w of["shuk","ampm"])L[w].push(...(((X.add||{})[w])||[]));
  for(const w in L)L[w]=L[w].filter(x=>!hide.includes(x.k));
  return{...L,hidden:hide.length,days:shopWindow(sd)};
}
function shopCard(d){
  const sd=nextShop(d),el=$("tShop");if(!sd||(sd!==d&&addDays(d,1)!==sd)){el.hidden=true;return}el.hidden=false;
  const L=shopLists(sd),ck=S.shop[sd]||{},when=sd===d?"today":parse(sd).toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"});
  const n=L.shuk.length+L.ampm.length,left=[...L.shuk,...L.ampm].filter(x=>!ck[x.k]).length;
  const span=L.days.length>1?parse(L.days[0]).toLocaleDateString(undefined,{weekday:"short"})+"–"+parse(L.days[L.days.length-1]).toLocaleDateString(undefined,{weekday:"short"}):"";
  const list=(arr,which)=>arr.map(x=>`<div class="shi ${ck[x.k]?"done":""}"><label><input type="checkbox" data-s="${x.k}" ${ck[x.k]?"checked":""}><span>${esc(x.t)}</span></label><button class="x sm" data-h="${x.k}" data-w="${which}" aria-label="Remove">×</button></div>`).join("")||'<p class="note">Nothing on this list.</p>';
  el.innerHTML=`<div class="askh"><div><h2>Shopping · ${esc(when)}</h2><p class="note" style="margin:2px 0 0">For your meals ${span}, edits included</p></div><button class="sm" id="shShare">Share</button></div>
  <h3 style="margin-top:4px">Shuk</h3><div class="shop">${list(L.shuk,"shuk")}</div><h3 style="margin-top:14px">AM:PM / online</h3><div class="shop">${list(L.ampm,"ampm")}</div>
  ${L.pantry.length?`<h3 style="margin-top:14px">Check you have</h3><div class="shop">${list(L.pantry,"pantry")}</div>`:""}
  <div class="fixrow"><input id="shNew" placeholder="Add an item"><select id="shWhere" style="width:auto"><option value="shuk">Shuk</option><option value="ampm">AM:PM</option></select><button id="shAdd">Add</button></div>
  <div class="mrow">${L.hidden?`<button class="sm" id="shReset">Restore ${L.hidden} removed item${L.hidden>1?"s":""}</button>`:""}</div>`;
  const X=()=>(S.shopx[sd]=S.shopx[sd]||{add:{shuk:[],ampm:[]},hide:[]});
  el.querySelectorAll("[data-s]").forEach(c=>c.onchange=()=>{S.shop[sd]={...(S.shop[sd]||{}),[c.dataset.s]:c.checked};save();c.closest(".shi").classList.toggle("done",c.checked)});
  el.querySelectorAll("[data-h]").forEach(b=>b.onclick=()=>{const x=X(),k=b.dataset.h;if(k.startsWith("x")){x.add[b.dataset.w]=(x.add[b.dataset.w]||[]).filter(i=>i.k!==k)}else x.hide=[...(x.hide||[]),k];save();render()});
  $("shAdd").onclick=()=>{const t=$("shNew").value.trim();if(!t)return;const x=X();x.add=x.add||{shuk:[],ampm:[]};(x.add[$("shWhere").value]=x.add[$("shWhere").value]||[]).push({k:"x"+uid(),t});if(typeof vkClose==="function")vkClose();save();render()};
  if($("shReset"))$("shReset").onclick=()=>{X().hide=[];save();render()};
  $("shShare").onclick=async()=>{const L2=shopLists(sd),c2=S.shop[sd]||{},f=a=>a.filter(x=>!c2[x.k]).map(x=>"• "+x.t).join("\n");
    const text=`Shopping ${when}\n\nShuk\n${f(L2.shuk)}\n\nAM:PM / online\n${f(L2.ampm)}`+(L2.pantry.length?`\n\nCheck you have\n${f(L2.pantry)}`:"");
    try{if(navigator.share){await navigator.share({text});return}}catch(e){if(e&&e.name==="AbortError")return}
    try{await navigator.clipboard.writeText(text);toast("Copied")}catch(e){toast("Could not share")}};
}

/* ---------- add a workout you did (extra padel, a walk, anything not planned) ---------- */
function addWorkout(d){
  const P=planOf(d),have=new Set(Object.values(S.works).filter(w=>w.date===d&&w.done).map(w=>w.kind));
  const ks=Object.keys(PROG).filter(k=>!have.has(k));
  if(!ks.length)return toast("Everything is already logged for this day");
  const h=sheet("Add workout",`<p class="note" style="margin-top:0">Logs it as done for ${d===iso(new Date())?"today":parse(d).toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"})}.</p>
    <div class="seg" id="awK">${ks.map((k,i)=>`<button data-k="${k}" class="${i===0?"on":""}">${esc(PROG[k].n.replace(/ ·.*$/,""))}</button>`).join("")}</div>
    <label class="lbl">Minutes<input id="awM" type="number" inputmode="numeric" value=""></label>
    <button class="pri" id="awGo" style="width:100%;margin-top:12px">Add</button>`);
  let k=ks[0];const defMin=k=>{const a=P.acts.find(x=>x[0]===k);return a?a[1]:k==="padel"?90:PROG[k].time?parseInt(PROG[k].time)||30:30};
  h.q("#awM").value=defMin(k);
  h.querySelectorAll("#awK [data-k]").forEach(b=>b.onclick=()=>{k=b.dataset.k;h.querySelectorAll("#awK [data-k]").forEach(x=>x.classList.toggle("on",x===b));h.q("#awM").value=defMin(k)});
  h.q("#awGo").onclick=()=>{const m=+h.q("#awM").value||0,w=S.works[d+"_"+k]||{};S.works[d+"_"+k]={...w,date:d,kind:k,done:true,minutes:m,ts:Date.now()};
    if(typeof vkClose==="function")vkClose();save();dropOverlay(h);toast(PROG[k].ex?"Added. Log your sets in Train":"Added "+PROG[k].n.replace(/ ·.*$/,""),2400);render()};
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
    if(typeof vkClose==="function")vkClose();save();dropOverlay(h);toast("Workouts saved");render()};
  if(h.q("#woReset"))h.q("#woReset").onclick=()=>{const day=!!S.workx[d];delete S.workx[d];if(!day||(S.workw[workKey(d)]&&confirm("Also stop using your version on every "+wname+"?")))delete S.workw[workKey(d)];save();dropOverlay(h);toast("Back to the plan");render()};
}

/* ---------- ingredient list editor (planned meals and logged meals) ---------- */
function ingUI(h,pre,items,onChange){
  const by=foodById(),L=h.q("#"+pre+"I"),q=h.q("#"+pre+"Q"),res=h.q("#"+pre+"Res");
  const unit=f=>f.unit==="g"?(f.id==="milk-lf"?"ml":"g"):esc(f.serving);
  const draw=()=>{L.innerHTML=items.map(([id,qq],j)=>{const f=by[id];if(!f)return "";const v=macrosOf(f,qq);
      return `<div class="rv" style="grid-template-columns:minmax(0,1fr) auto auto"><div><b>${esc(f.name)}</b><small>${r0(v.kcal)} kcal · P ${r1(v.p)}</small></div><div class="amt"><input type="number" step="any" inputmode="decimal" data-j="${j}" value="${qq}" aria-label="Amount of ${esc(f.name)}"><span>${unit(f)}</span></div><button class="x" data-rm="${j}" aria-label="Remove ${esc(f.name)}">×</button></div>`}).join("")||'<p class="note">No ingredients. Search below to add.</p>';
    L.querySelectorAll("[data-j]").forEach(x=>x.oninput=()=>{const j=+x.dataset.j;items[j][1]=+x.value||0;const f=by[items[j][0]],v=macrosOf(f,items[j][1]);x.closest(".rv").querySelector("small").textContent=`${r0(v.kcal)} kcal · P ${r1(v.p)}`;onChange()});
    L.querySelectorAll("[data-rm]").forEach(x=>x.onclick=()=>{items.splice(+x.dataset.rm,1);draw();onChange()})};
  q.oninput=()=>{const s=q.value.trim().toLowerCase();if(!s){res.hidden=true;return}const fs=allFoods().filter(f=>f.name.toLowerCase().includes(s)).slice(0,8);res.hidden=false;
    res.innerHTML=fs.map(f=>`<button data-add="${esc(f.id)}">${esc(f.name)}<span>${f.kcal} kcal / ${f.unit==="g"?"100 g":esc(f.serving)}</span></button>`).join("")||'<p class="note" style="padding:8px">No match. Add it in More → My foods.</p>';
    res.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{const f=by[b.dataset.add];items.push([f.id,f.unit==="g"?(f.servingG||100):1]);q.value="";res.hidden=true;draw();onChange();if(typeof vkClose==="function")vkClose()})};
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
  if(h.q("#meDel"))h.q("#meDel").onclick=()=>{S.planx[d].extra=S.planx[d].extra.filter(x=>x&&x.xid!==m.r.xid);S.log.filter(x=>x.date===d&&x.plan===m.pid).forEach(x=>delete x.plan);save();dropOverlay(h);toast("Removed");render()};
  h.q("#meFav").onclick=()=>{const r=cur(),x=recipeMacros(r,by);S.favs=[{id:uid(),name:r.n,entries:[{name:r.n,qtyTxt:"1 portion",qtyBase:"1 portion",mult:1,base:x,items:r.it||null,src:r.est?"est":"mix",...x}]},...S.favs];save();toast("Saved to favourites")};
}

/* ---------- food ---------- */
function food(){
  const d=D();$("fRing").innerHTML=ringHTML(d,false);
  const y=addDays(d,-1);
  $("diary").innerHTML=MEALS.map(m=>{const es=entries(d).filter(e=>e.meal===m).sort((a,b)=>a.ts-b.ts),k=es.reduce((a,e)=>a+e.kcal,0),p=es.reduce((a,e)=>a+e.p,0),ye=entries(y).filter(e=>e.meal===m);
    return `<div class="mealh"><h3>${m}</h3><span>${r0(k)} kcal · ${r0(p)} g P</span></div>${es.length?es.map(e=>`<button class="li ent" data-ed="${e.id}"><div>${esc(e.name)}${e.src==="ai"?'<span class="tag ai">AI est.</span>':e.src==="est"||e.src==="mix"?'<span class="tag est">est.</span>':""}<small>${esc(e.qtyTxt||"")}${e.changed?" · adjusted":""} · P ${r1(e.p)} · C ${r1(e.c)} · F ${r1(e.f)}</small></div><span class="v">${r0(e.kcal)}</span></button>`).join(""):`<p class="note">Nothing yet</p>`}
    <div class="mrow"><button class="sm" data-add="${m}">+ ${m}</button>${!es.length&&ye.length?`<button class="sm" data-copy="${m}">Copy yesterday (${r0(ye.reduce((a,e)=>a+e.kcal,0))} kcal)</button>`:""}${es.length?`<button class="sm" data-fav="${m}">☆ Save as favourite</button>`:""}</div>`}).join("")+`${doneRow(d)}<p class="note">Tap an entry to change the amount, what was in it, the meal, or delete it.</p>`;
  bindDone($("diary"),d);
  $("diary").querySelectorAll("[data-ed]").forEach(b=>b.onclick=()=>{const e=S.log.find(x=>x.id===b.dataset.ed);if(e)editSheet(e)});
  $("diary").querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>addSheet(b.dataset.add));
  $("diary").querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>{const m=b.dataset.copy;entries(y).filter(e=>e.meal===m).forEach(e=>{const{plan,...rest}=e;S.log.push({...rest,id:uid(),date:d,ts:Date.now()})});save();toast("Copied");render()});
  $("diary").querySelectorAll("[data-fav]").forEach(b=>b.onclick=()=>{const m=b.dataset.fav,es=entries(d).filter(e=>e.meal===m);const name=prompt("Name this favourite",es.length===1?es[0].name:"My "+m.toLowerCase());if(!name)return;
    S.favs=[{id:uid(),name,entries:es.map(({id,date,ts,plan,meal,...r})=>r)},...S.favs];save();toast("Saved to favourites")});
}
$("addBtn").onclick=()=>logSheet();$("fab").onclick=()=>logSheet();
function guessMeal(){const h=new Date().getHours();return h<11?"Breakfast":h<15?"Lunch":h<18?"Snacks":"Dinner"}
function editSheet(e){
  const by=foodById(),f=e.foodId&&by[e.foodId],byQty=!!(f&&e.qty),mult=e.mult||1;
  const items=!byQty&&Array.isArray(e.items)&&e.items.length?e.items.map(([id,q])=>[id,q]):null;
  let base=e.base||Object.fromEntries(MK.map(k=>[k,(+e[k]||0)/mult]));
  const h=sheet("Edit entry",`<input id="eN" value="${esc(e.name)}" aria-label="Name">
    <label class="lbl">Meal<select id="eM">${MEALS.map(m=>`<option ${m===e.meal?"selected":""}>${m}</option>`).join("")}</select></label>
    ${byQty?`<label class="lbl">Amount (${f.unit==="g"?(f.id==="milk-lf"?"ml":"grams"):esc(f.serving)+"s"})<input id="eQ" type="number" step="any" inputmode="decimal" value="${e.qty}"></label>`
      :`${items?`<h3 style="margin-top:12px">What was in it <span class="note" style="font-weight:400">(1 portion)</span></h3><div id="eiI"></div><div style="position:relative"><input id="eiQ" placeholder="+ Add an ingredient (search)" autocomplete="off" style="margin-top:8px"><div class="results" id="eiRes" hidden></div></div>`:""}<label class="lbl">Portion</label><div class="seg" id="eP">${[0.5,0.75,1,1.25,1.5,2].map(m=>`<button data-p="${m}" class="${m===mult?"on":""}">${m===0.5?"½":m===0.75?"¾":m===1.25?"1¼":m===1.5?"1½":m}×</button>`).join("")}</div><input id="eX" type="number" step="any" inputmode="decimal" value="${mult}" style="margin-top:8px" aria-label="Multiplier">`}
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
  h.q("#eDel").onclick=()=>{S.log=S.log.filter(x=>x.id!==e.id);save();dropOverlay(h);toast("Deleted");render()};
  h.q("#eDup").onclick=()=>{const{plan,...r}=e;S.log.push({...r,id:uid(),date:D(),ts:Date.now()});save();dropOverlay(h);toast("Logged again");render()};
  h.q("#eFav").onclick=()=>{const{id,date,ts,plan,meal,...r}=e;S.favs=[{id:uid(),name:e.name,entries:[r]},...S.favs];save();toast("Saved to favourites")};
}
function addSheet(meal,preset,presetAmt,startMode){
  let sel=null,mode=startMode||"food",pickRef=null;
  const host=$("sheetHost");
  host.innerHTML=`<div class="sheet" id="sh"><div><div class="sh-h"><h2>Add to <select id="aMeal" style="width:auto;display:inline-block;font-weight:700">${MEALS.map(m=>`<option ${m===meal?"selected":""}>${m}</option>`).join("")}</select></h2><button class="x" id="shX" aria-label="Close">×</button></div>
  <div class="seg" id="aMode">${[["food","Foods"],["meal","Favourites & meals"],["quick","Quick add"]].map(([m,l])=>`<button data-m="${m}" class="${m===mode?"on":""}">${l}</button>`).join("")}</div>
  <div id="aBody"></div></div></div>`;
  const close=()=>host.innerHTML="";
  $("shX").onclick=close;$("sh").onclick=e=>{if(e.target.id==="sh")close()};
  $("aMode").querySelectorAll("button").forEach(b=>b.onclick=()=>{mode=b.dataset.m;$("aMode").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));body()});
  function body(){
    const B=$("aBody");
    if(mode==="food"){
      B.innerHTML=`<div style="display:flex;gap:8px;margin-top:10px"><input id="aQ" placeholder="Search foods" autocomplete="off"><button class="pri" id="aScan" style="flex:none">Scan</button><button id="aLabel" style="flex:none" aria-label="Photo of a label">${CAM}</button></div><div class="results" id="aRes"></div><div class="grid2"><input id="aAmt" type="number" step="any" inputmode="decimal" placeholder="Amount"><span id="aUnit" class="note" style="align-self:center;margin:0">pick a food</span></div><div class="preview" id="aPrev">Pick a food and an amount.</div><button class="pri" id="aGo" style="width:100%">Add</button>`;
      const unitOf=f=>f.unit==="g"?(f.id==="milk-lf"?"ml":"grams"):esc(f.serving)+"(s)";
      const list=()=>{const q=$("aQ").value.trim().toLowerCase();const fs=allFoods();const rec=S.recent.map(id=>fs.find(f=>f.id===id)).filter(Boolean);
        const pool=q?fs.filter(f=>f.name.toLowerCase().includes(q)):[...rec,...fs.filter(f=>!rec.includes(f))];
        $("aRes").innerHTML=pool.slice(0,60).map(f=>`<button data-f="${esc(f.id)}" class="${sel&&sel.id===f.id?"sel":""}">${esc(f.name)}${f.src==="label"?"":'<span class="tag est">est.</span>'}<span>${f.kcal} kcal / ${f.unit==="g"?"100 g":esc(f.serving)}</span></button>`).join("")||`<p class="note" style="padding:8px">No match. Try Tell Claude, a label photo, or More → My foods.</p>`;
        $("aRes").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{sel=fs.find(f=>f.id===b.dataset.f);$("aUnit").textContent=unitOf(sel);if(!$("aAmt").value)$("aAmt").value=sel.unit==="g"?(sel.servingG||100):1;list();prev();$("aAmt").focus()})};
      const prev=()=>{const q=+$("aAmt").value;if(!sel||!q){$("aPrev").textContent="Pick a food and an amount.";return}const m=macrosOf(sel,q);$("aPrev").innerHTML=`<b>${r0(m.kcal)} kcal</b> · P ${r1(m.p)} g · C ${r1(m.c)} g · F ${r1(m.f)} g · Fiber ${r1(m.fib)} g`};
      const pick=(f,amt)=>{sel=f;$("aUnit").textContent=unitOf(f);$("aAmt").value=amt||(f.unit==="g"?(f.servingG||100):1);$("aQ").value=f.name;list();prev()};pickRef=pick;
      $("aScan").onclick=()=>scanFlow(f=>{pick(f);$("aAmt").focus()});
      $("aLabel").onclick=()=>labelFlow((f,g)=>{pick(f,g);$("aAmt").focus()});
      $("aQ").oninput=list;$("aAmt").oninput=prev;list();
      $("aGo").onclick=()=>{const q=+$("aAmt").value;if(!sel||!q)return toast("Pick a food and amount");
        S.log.push({id:uid(),date:D(),meal:$("aMeal").value,name:sel.name,foodId:sel.id,qty:q,qtyTxt:qtyText(sel,q),src:sel.src==="label"?"label":"est",ts:Date.now(),...macrosOf(sel,q)});
        S.recent=[sel.id,...S.recent.filter(x=>x!==sel.id)].slice(0,12);save();toast("Added");sel=null;$("aAmt").value="";$("aQ").value="";list();prev();render()};
    }else if(mode==="meal"){
      const by=foodById();
      B.innerHTML=`<div class="results" style="max-height:60vh">${S.favs.length?`<div class="rh">Favourites</div>`+S.favs.map(f=>{const k=f.entries.reduce((a,e)=>a+(+e.kcal||0),0),p=f.entries.reduce((a,e)=>a+(+e.p||0),0);return `<div class="favrow"><button data-fv="${f.id}">★ ${esc(f.name)}<span>${r0(k)} kcal · ${r0(p)} g</span></button><button class="x" data-fx="${f.id}" aria-label="Remove favourite">×</button></div>`}).join(""):""}
      <div class="rh">My recipes</div>${Object.entries(R).map(([k,r])=>{const x=recipeMacros(r,by);return `<button data-r="${k}">${esc(r.n)}<span>${r0(x.kcal)} kcal · ${r0(x.p)} g</span></button>`}).join("")}</div>`;
      B.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{logRecipe(R[b.dataset.r],$("aMeal").value);toast("Added "+R[b.dataset.r].n);render()});
      B.querySelectorAll("[data-fv]").forEach(b=>b.onclick=()=>{const f=S.favs.find(x=>x.id===b.dataset.fv);f.entries.forEach(e=>S.log.push({...e,id:uid(),date:D(),meal:$("aMeal").value,ts:Date.now()}));save();toast("Added "+f.name);render()});
      B.querySelectorAll("[data-fx]").forEach(b=>b.onclick=()=>{if(!confirm("Remove this favourite?"))return;S.favs=S.favs.filter(x=>x.id!==b.dataset.fx);save();body()});
    }else{
      B.innerHTML=`<input id="qN" placeholder="Name, e.g. Dinner out" style="margin-top:10px"><div class="grid2" style="margin-top:8px"><input id="qK" type="number" inputmode="numeric" placeholder="kcal"><input id="qP" type="number" inputmode="decimal" placeholder="Protein g"><input id="qC" type="number" inputmode="decimal" placeholder="Carbs g"><input id="qF" type="number" inputmode="decimal" placeholder="Fat g"></div><button class="pri" id="qGo" style="width:100%;margin-top:10px">Add</button>`;
      $("qGo").onclick=()=>{const n=$("qN").value.trim(),k=+$("qK").value;if(!n||!k)return toast("Name and kcal needed");S.log.push({id:uid(),date:D(),meal:$("aMeal").value,name:n,qtyTxt:"quick add",src:"est",ts:Date.now(),kcal:k,p:+$("qP").value||0,c:+$("qC").value||0,f:+$("qF").value||0,fib:0});save();toast("Added");close();render()};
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
function train(){
  const d=D(),P=planOf(d),planned=P.acts.map(a=>a[0]);
  const logged=Object.values(S.works).filter(w=>w.date===d).map(w=>w.kind);
  const kinds=[...new Set([...planned,...logged])];
  $("extraK").innerHTML=Object.keys(PROG).filter(k=>!kinds.includes(k)).map(k=>`<option value="${k}">${PROG[k].n}</option>`).join("");
  $("acts").innerHTML=kinds.map(k=>{const w=S.works[d+"_"+k]||{},pr=PROG[k],a=P.acts.find(x=>x[0]===k);
    return `<div class="act" data-k="${k}"><div class="h"><label><input type="checkbox" class="dn" ${w.done?"checked":""}><span><span class="dot" style="background:${COL[k]}"></span>${esc((a&&a[2])||pr.n)}</span></label><input class="mn" type="number" inputmode="numeric" value="${w.minutes??(a?a[1]:30)}" aria-label="Minutes"><span class="note" style="margin:0">min</span></div>
    ${pr.note?`<p class="note">${esc(pr.note)}</p>`:""}${pr.ex?`${exOf(d,k).some(ex=>lastSession(k,ex[0],d))?`<button class="sm same" style="margin-top:8px">Fill in same as last time</button>`:""}<div class="sets"><table>${exOf(d,k).map(ex=>{const[n,kg,s,r]=ex,got=(w.sets||{})[n]||[],sg=suggest(k,ex,d),lr=sg.last||[];return `<tr><td colspan="5" class="exn"><b>${n}</b> <span class="note">${sg.kg?sg.kg+" kg":"BW"} · ${s}×${r}</span><br><span class="sug ${sg.up?"up":""}">${esc(sg.text)}</span></td></tr><tr>${[0,1,2,3].map(i=>i<s?`<td><input data-e="${esc(n)}" data-i="${i}" data-f="kg" type="number" step="0.5" inputmode="decimal" value="${got[i]?.kg??sg.kg}" aria-label="kg"><br><input data-e="${esc(n)}" data-i="${i}" data-f="reps" data-last="${lr[i]?lr[i].reps:""}" data-lkg="${lr[i]?lr[i].kg:""}" type="number" inputmode="numeric" value="${got[i]?.reps??""}" placeholder="${lr[i]?lr[i].reps:r}" aria-label="reps"></td>`:"<td></td>").join("")}<td class="sn">kg<br>reps</td></tr>`}).join("")}</table><p class="note">Grey numbers are last session's reps. Entering reps for your newest set starts a 90 s rest timer.</p></div>`:""}
    <p class="note svd">${w.ts?"Saved automatically ✓":"Saves automatically as you type"}</p></div>`}).join("");
  $("acts").querySelectorAll(".act").forEach(el=>{
    const k=el.dataset.k;
    const store=()=>{const sets={};
      el.querySelectorAll("input[data-e]").forEach(i=>{const a=(sets[i.dataset.e]=sets[i.dataset.e]||[]);a[i.dataset.i]=a[i.dataset.i]||{};a[i.dataset.i][i.dataset.f]=i.value===""?null:+i.value});
      for(const n in sets){sets[n]=sets[n].filter(s=>s&&s.reps);if(!sets[n].length)delete sets[n]}
      const any=Object.keys(sets).length>0,dn=el.querySelector(".dn");if(any&&!dn.checked)dn.checked=true;
      S.works[d+"_"+k]={date:d,kind:k,done:dn.checked,minutes:+el.querySelector(".mn").value||0,sets:PROG[k].ex?sets:undefined,ts:Date.now()};save();
      el.querySelector(".svd").textContent="Saved automatically ✓"};
    let tmr=null;const soon=()=>{clearTimeout(tmr);tmr=setTimeout(store,250)};
    el.querySelectorAll("input[data-e],.mn").forEach(i=>{i.addEventListener("input",soon);i.addEventListener("change",store)});
    el.querySelector(".dn").onchange=()=>{store();render()};
    const same=el.querySelector(".same");if(same)same.onclick=()=>{el.querySelectorAll('input[data-f="reps"]').forEach(i=>{if(i.dataset.last){i.value=i.dataset.last;const kg=el.querySelector(`input[data-f="kg"][data-e="${CSS.escape(i.dataset.e)}"][data-i="${i.dataset.i}"]`);if(kg&&i.dataset.lkg)kg.value=i.dataset.lkg}});store();toast("Filled in and saved. Adjust anything that changed.",2600)};
    el.querySelectorAll('input[data-f="reps"]').forEach(i=>{i.dataset.was=i.value;i.addEventListener("change",()=>{
      const was=i.dataset.was;i.dataset.was=i.value;if(!i.value||was||d!==iso(new Date()))return;
      const later=[...el.querySelectorAll(`input[data-f="reps"][data-e="${CSS.escape(i.dataset.e)}"]`)].filter(x=>+x.dataset.i>+i.dataset.i&&x.value);
      if(!later.length)rest(90)})});
  });
  $("steps").value=dayO(d).steps??"";$("weight").value=S.body[d]??"";$("waist").value=S.waist[d]??"";
}
$("extraGo").onclick=()=>{const k=$("extraK").value;if(!k)return;S.works[D()+"_"+k]={date:D(),kind:k,done:true,minutes:30,ts:Date.now()};save();render()};
$("saveBody").onclick=()=>{const s=$("steps").value,w=$("weight").value,wa=$("waist").value;{const o={...dayO(D())};if(s!=="")o.steps=+s;else delete o.steps;S.days[D()]=o}if(w!=="")S.body[D()]=+w;else delete S.body[D()];if(wa!=="")S.waist[D()]=+wa;else delete S.waist[D()];save();toast("Saved");render()};
document.querySelectorAll("[data-rest]").forEach(b=>b.onclick=()=>rest(+b.dataset.rest));
/* rest timer */
let restT=null,restEnd=0,actx=null;
function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;g.gain.value=.2;o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+.35)}catch(e){}}
function rest(sec){
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume&&actx.resume()}catch(e){}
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
  $("cCheck").innerHTML=`<div class="askh"><h2>Daily check-in</h2><span class="tag ok" id="ckSaved" ${S.checks[d]?"":"hidden"}>saved</span></div>
  ${scale("energy","Energy","drained","great")}${scale("hunger","Hunger","none","starving")}
  <div class="ck"><span>Pain</span><div class="seg">${["None","Mild","Moderate","Bad"].map(v=>`<button data-k="pain" data-v="${v}" class="${(c.pain||"")===v?"on":""}">${v}</button>`).join("")}</div></div>
  <input id="ckWhere" placeholder="Where? e.g. left calf, lower back" value="${esc(c.painWhere||"")}" ${c.pain&&c.pain!=="None"?"":"hidden"} style="margin-top:6px">
  <details class="ckmore" ${c.sleep||c.mood||(c.side||[]).length||c.note?"open":""}><summary>More: sleep, mood, side effects, note</summary>
  ${scale("sleep","Sleep","bad","great")}${scale("mood","Mood","low","great")}
  <div class="ck"><span>Side effects</span><div class="seg">${SIDE.map(v=>`<button data-side="${v}" class="${(c.side||[]).includes(v)?"on":""}">${v}</button>`).join("")}</div></div>
  <textarea id="ckNote" rows="2" placeholder="Anything else? How the workout felt, cravings, stress…" style="margin-top:8px">${esc(c.note||"")}</textarea></details>
  <p class="note">Each tap saves straight away.</p>`;
  const cur_={...c,side:[...(c.side||[])]};
  const ckSave=()=>{S.checks[d]={...cur_,painWhere:$("ckWhere").value.trim(),note:$("ckNote").value.trim(),ts:Date.now()};save();$("ckSaved").hidden=false};
  $("cCheck").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=k==="pain"?b.dataset.v:+b.dataset.v;cur_[k]=cur_[k]===v?undefined:v;$("cCheck").querySelectorAll(`[data-k="${k}"]`).forEach(x=>x.classList.toggle("on",(k==="pain"?x.dataset.v:+x.dataset.v)===cur_[k]));if(k==="pain")$("ckWhere").hidden=!cur_.pain||cur_.pain==="None";ckSave()});
  $("cCheck").querySelectorAll("[data-side]").forEach(b=>b.onclick=()=>{const v=b.dataset.side;cur_.side=cur_.side.includes(v)?cur_.side.filter(x=>x!==v):[...cur_.side,v];b.classList.toggle("on");ckSave()});
  ["ckWhere","ckNote"].forEach(id=>{$(id).addEventListener("input",ckSave);$(id).addEventListener("change",ckSave)});
  mjCard();
  const ch=S.chat,has=!!hasAI();
  $("cCoach").innerHTML=`<div class="askh"><h2>Claude coach</h2>${ch&&ch.view.length?'<button class="sm" id="coNew">New chat</button>':""}</div>
  ${has?"":`<p class="note" style="margin-top:0">Add your API key in More → Claude to use the coach.</p>`}
  <div class="quick"><button data-q="day">How did today go?</button><button data-q="week">Weekly review</button><button data-q="eat">What should I eat now?</button><button data-q="lift">Next workout: what weights?</button></div>
  <div class="chat" id="coChat">${ch?ch.view.map(m=>`<div class="${m.role==="user"?"u":"a"}">${m.role==="user"?esc(m.text):md(m.text)}</div>`).join(""):""}${coachBusy?'<div class="a"><span class="spin sm"></span> Claude is thinking…</div>':""}</div>
  <div class="fixrow"><textarea id="coQ" rows="2" placeholder="${ch&&ch.view.length?"Ask a follow-up":"Ask anything about your food, training or progress"}"></textarea><button class="pri" id="coGo">Ask</button></div>
  <p class="note">Claude sees your profile, plan and the last 7 days of logs (14 for the weekly review). <button class="linkb" id="coSend">Or send your week to the Claude app</button></p>`;
  const Q={day:["How did today go? Compare with my targets and plan. What should I do for the rest of today and tomorrow?",7],week:["Give me my weekly review: what went well, the 2–3 biggest gaps, and concrete changes for next week, including weight progressions for my lifts and anything in my check-ins worth noticing.",14],eat:["What should I eat for the rest of today to hit my targets? Give 2–3 options with amounts, using foods I usually have.",3],lift:["What weights and reps should I use in my next Workout A and B, based on my recent sets? Remember the chest press rule.",21]};
  $("cCoach").querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>coachAsk(Q[b.dataset.q][0],{fresh:true,days:Q[b.dataset.q][1]}));
  $("coGo").onclick=()=>{const q=$("coQ").value.trim();if(!q)return;coachAsk(q,{})};
  if($("coNew"))$("coNew").onclick=()=>{S.chat=null;save();render()};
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
    if(dd!==date)delete S.mj[date];S.mj[dd]={dose:dz||null,site:h.q("#mjS").value,ts:Date.now()};if(typeof vkClose==="function")vkClose();save();dropOverlay(h);toast("Injection logged");render()};
  if(h.q("#mjDel"))h.q("#mjDel").onclick=()=>{if(!confirm("Delete this injection entry?"))return;delete S.mj[date];save();dropOverlay(h);toast("Deleted");render()};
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
async function coachAsk(q,{fresh,days}){
  if(!hasAI())return needKey();
  if(coachBusy)return toast("Claude is still answering");
  if(fresh||!S.chat)S.chat={msgs:[],view:[]};
  const content=S.chat.msgs.length?q:`${coachContext(days||7)}\n\nMY QUESTION: ${q}`;
  S.chat.msgs.push({role:"user",content});S.chat.view.push({role:"user",text:q});coachBusy=true;
  if(tab!=="coach")go("coach");else render();
  try{const{j,text}=await claude({system:COACH_SYS,messages:S.chat.msgs,effort:"medium"});S.chat.msgs.push({role:"assistant",content:j.content});S.chat.view.push({role:"assistant",text})}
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
async function resolveCode(code,onFood){
  const fs=allFoods(),known=S.barcodes[code]&&fs.find(f=>f.id===S.barcodes[code]);
  if(known){toast(known.name);onFood(known);return}
  toast("Looking up "+code+"…");
  let p=null,status="none";
  try{
    const r=await fetch("https://world.openfoodfacts.org/api/v2/product/"+code+".json?fields=product_name,product_name_en,product_name_he,brands,nutriments,serving_size,serving_quantity",{headers:{Accept:"application/json"}});
    if(r.ok){const j=await r.json();if(j&&j.status===1&&j.product){p=j.product;status="found"}else status="missing"}else status=r.status===404?"missing":"error";
  }catch(e){status="offline"}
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
function drawW(){
  const el=$("wFig"),all=Object.entries(S.body).sort(),pts=all.filter(p=>p[0]>=addDays(D(),-90)&&p[0]<=D()),W=el.clientWidth||320,H=el.clientHeight||180;
  if(!pts.length){el.innerHTML='<p class="note">Log your weight in Train (or tell Claude) to start this chart.</p>';$("wH").textContent="Body weight";return}
  const avgAt=d=>{const w=all.filter(p=>p[0]<=d&&p[0]>addDays(d,-7)).map(p=>+p[1]);return w.reduce((a,b)=>a+b,0)/w.length};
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
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open("fueltrain",1);r.onupgradeneeded=()=>r.result.createObjectStore("photos",{keyPath:"id"});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const idbDo=(mode,fn)=>idb().then(db=>new Promise((ok,no)=>{const st=db.transaction("photos",mode).objectStore("photos"),q=fn(st);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}));
async function photos(){
  const el=$("photos");let ps=[];try{ps=(await idbDo("readonly",s=>s.getAll())).sort((a,b)=>a.date<b.date?1:-1)}catch(e){}
  el.innerHTML=`<div class="thumbs">${ps.map(p=>`<button data-ph="${p.id}"><img src="${p.url}" alt="Progress photo ${p.date}"><span>${parse(p.date).toLocaleDateString(undefined,{day:"numeric",month:"short"})}</span></button>`).join("")}</div>${ps.length?"":'<p class="note" style="margin-top:0">Same spot, same light, every 2 weeks. Photos stay on this phone and are not in backups.</p>'}`;
  el.querySelectorAll("[data-ph]").forEach(b=>b.onclick=()=>{const p=ps.find(x=>x.id===b.dataset.ph);const h=sheet(parse(p.date).toLocaleDateString(),`<img src="${p.url}" alt="" style="width:100%;border-radius:12px"><button class="sm danger" id="phDel" style="margin-top:10px">Delete photo</button>`);
    h.q("#phDel").onclick=async()=>{if(!confirm("Delete this photo?"))return;await idbDo("readwrite",s=>s.delete(p.id));dropOverlay(h);photos()}});
}
$("phAdd").onclick=async()=>{try{const img=await pickPhoto();await idbDo("readwrite",s=>s.put({id:uid(),date:D(),url:img.url}));toast("Photo saved");photos()}catch(e){if(e&&e.message!=="none")toast("Could not save the photo")}};

/* ---------- more ---------- */
function more(){
  const k=getKey(),m=S.ai[iso(new Date()).slice(0,7)],R=aiRem(),pc=pushCfg();aiStatus();
  const use=`This month: ${m?"$"+m.usd.toFixed(2)+" over "+m.n+" requests (estimate)":"no requests yet"}. Model: Claude Opus 5.5.`;
  const cfSteps=`<ol class="steps"><li>On console.anthropic.com: add credit, set a monthly limit, then API keys → Create key → Copy.</li><li>Go to <b>dash.cloudflare.com</b> → Workers &amp; Pages → <b>fuel-train-push</b> → Settings → Variables and Secrets → Add.</li><li>Type: <b>Secret</b>. Name: <b>ANTHROPIC_API_KEY</b>. Paste the key as the value, then Deploy.</li><li>Come back here and tap Check again.</li></ol>`;
  if(!k&&R.claude){$("aiCard").innerHTML=`<h2>Claude</h2><p style="margin:0">Connected through your Cloudflare server ✓</p><p class="note">Nothing to enter on this phone. Voice: ${R.voice?"on":"not available"}. ${use}</p><div class="mrow"><button class="sm" id="aiTest">Test</button></div>`;
    $("aiTest").onclick=async()=>{const b=busy("Testing…");try{await claude({messages:[{role:"user",content:"Reply with the single word OK."}],effort:"low",max:2000,signal:b.signal});b.done();toast("Claude is connected")}catch(e){b.done();aiError(e)}};}
  else if(!k&&R.owner){$("aiCard").innerHTML=`<h2>Claude</h2><p class="note" style="margin-top:0">This phone is linked to your Cloudflare server. Put your Anthropic API key there once and you never have to enter it in the app:</p>${cfSteps}<button class="pri" id="aiRe" style="width:100%;margin-top:8px">Check again</button>
    <details style="margin-top:10px"><summary class="note">Or keep the key on this phone only</summary><div class="fixrow"><input id="aiKey" type="password" autocomplete="off" placeholder="sk-ant-…"><button id="aiPaste">Paste</button></div><button id="aiSave" style="width:100%;margin-top:8px">Save key on this phone</button></details>`;
    $("aiRe").onclick=async()=>{const b=busy("Checking…");await aiStatus(true);b.done();if(!aiRem().claude)toast("No key there yet. It can take a minute after you deploy.",3500)};}
  else $("aiCard").innerHTML=k?`<h2>Claude</h2><p style="margin:0">Connected · key ending <b>…${esc(k.slice(-4))}</b></p><p class="note">This month: ${m?"$"+m.usd.toFixed(2)+" over "+m.n+" requests (estimate)":"no requests yet"}. Model: Claude Opus 5.5.</p><div class="mrow"><button class="sm" id="aiTest">Test</button><button class="sm danger" id="aiDel">Remove key</button></div>`
    :`<h2>Claude</h2><p class="note" style="margin-top:0">Turns on meal photos, label reading, Tell Claude and the coach. Uses your own Anthropic API key, paid per use (about 2–4 cents a photo).</p>
    <ol class="steps"><li>Go to <b>console.anthropic.com</b> and sign in (separate from your Claude app subscription).</li><li>Billing: add credit (for example $10) and set a monthly spending limit.</li><li>API keys → Create key, copy it.</li><li>Paste it here. It stays on this phone only; it is never in backups or on GitHub.</li></ol>
    <div class="fixrow"><input id="aiKey" type="password" autocomplete="off" placeholder="sk-ant-…"><button id="aiPaste">Paste</button></div><button class="pri" id="aiSave" style="width:100%;margin-top:8px">Save key</button>
    ${pc&&pc.id?"":'<p class="note">Tip: turn on Reminders below first. Your phone can then use a key stored in Cloudflare, so you never enter it here.</p>'}`;
  if(k){$("aiDel").onclick=()=>{if(!confirm("Remove the API key from this phone?"))return;try{localStorage.removeItem(KKEY)}catch(e){}render()};
    $("aiTest").onclick=async()=>{const b=busy("Testing…");try{await claude({messages:[{role:"user",content:"Reply with the single word OK."}],effort:"low",max:2000,signal:b.signal});b.done();toast("Claude is connected")}catch(e){b.done();aiError(e)}}}
  if($("aiPaste"))$("aiPaste").onclick=async()=>{try{const t=((await navigator.clipboard.readText())||"").trim();if(!t)return toast("The clipboard is empty. Copy the key first.");$("aiKey").value=t;$("aiSave").click()}catch(e){toast("Couldn't read the clipboard. Allow pasting when iPhone asks.",3500)}};
  if($("aiSave"))$("aiSave").onclick=()=>{const v=$("aiKey").value.trim();if(!/^sk-ant-/.test(v))return toast("That doesn't look like an Anthropic key (starts with sk-ant-)",3000);try{localStorage.setItem(KKEY,v)}catch(e){return toast("Could not save")}toast("Saved");render()};
  kbSettings();pushCard();$("lastBackup").textContent=S.backupAt?"Last backup: "+new Date(S.backupAt).toLocaleDateString():"No backup yet.";
  $("myFoods").innerHTML=S.foods.length?S.foods.map(f=>`<div class="li"><div>${esc(f.name)}<small>${f.kcal} kcal · P ${f.p} · C ${f.c} · F ${f.f} per ${f.unit==="g"?"100 g":esc(f.serving)}${f.barcode?" · barcode "+esc(f.barcode):""}</small></div><button class="x" data-rm="${esc(f.id)}" aria-label="Delete">×</button></div>`).join(""):'<p class="note" style="margin:0">None yet. Add foods from their nutrition labels for exact numbers.</p>';
  $("myFoods").querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{S.foods=S.foods.filter(f=>f.id!==b.dataset.rm);for(const c in S.barcodes)if(S.barcodes[c]===b.dataset.rm)delete S.barcodes[c];save();render()});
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
$("imp").onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{const j=JSON.parse(t);if(j.app!=="fuel-train")throw 0;
  const ids=new Set(S.log.map(x=>x.id));S.log=[...S.log,...(j.log||[]).filter(x=>!ids.has(x.id))];
  for(const k of["works","barcodes","days","body","shop","waist","checks","shopx","planx","planw","workx","workw","mj"])S[k]={...(j[k]||{}),...S[k]};
  if(!(S.adj||[]).length&&Array.isArray(j.adj))S.adj=j.adj;if(S.goal==null&&j.goal!=null)S.goal=j.goal;
  const fid=new Set(S.foods.map(x=>x.id));S.foods=[...S.foods,...(j.foods||[]).filter(x=>!fid.has(x.id))];
  const vid=new Set(S.favs.map(x=>x.id));S.favs=[...S.favs,...(j.favs||[]).filter(x=>!vid.has(x.id))];
  save();toast("Backup restored");render()}).catch(()=>toast("That file is not a Fuel & Train backup"))};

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
function render(){header();({today,food,train,coach,trends,more})[tab]()}
{const q=new URLSearchParams(location.search).get("d");if(q&&/^\d{4}-\d{2}-\d{2}$/.test(q)){cur=parse(q);history.replaceState(null,"",location.pathname)}}
render();pushSync(2000);setTimeout(()=>aiStatus(true),1200);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pushSync(0,true);else pushSync(1500)});
navigator.serviceWorker&&navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.go&&/^\d{4}-\d{2}-\d{2}$/.test(e.data.go)){cur=parse(e.data.go);go("today")}});
document.addEventListener("visibilitychange",()=>{if(!document.hidden){const t=new Date();if(iso(t)!==D()&&tab==="today"){cur=new Date(t.getFullYear(),t.getMonth(),t.getDate());render()}}});
if("serviceWorker" in navigator){
  addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(r=>{r.update().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{}));
  let reloaded=false;navigator.serviceWorker.addEventListener("controllerchange",()=>{if(reloaded)return;reloaded=true;location.reload()});
}
$("upd").onclick=async()=>{toast("Updating…");try{const rs=await navigator.serviceWorker?.getRegistrations?.()||[];await Promise.all(rs.map(r=>r.unregister()));const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(e){}location.replace(location.pathname+"?u="+Date.now())};
})();
