(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const parse=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)};
const r0=n=>Math.round(n||0),r1=n=>Math.round((n||0)*10)/10;
const MEALS=["Breakfast","Lunch","Dinner","Snacks"];
const COL={A:"var(--red)",B:"#f07a3a",C:"var(--pro)",walk:"var(--fib)",incline:"var(--carb)",yoga:"var(--fat)",padel:"var(--teal)"};
const KEY="fueltrain-v1";

/* ---------- storage ---------- */
let S;
try{S=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){S=null}
S=Object.assign({log:[],works:{},days:{},body:{},foods:[],shop:{},recent:[],barcodes:{},backupAt:null},S||{});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast("Could not save on this phone")}};
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const allFoods=()=>[...S.foods,...FOODS.filter(f=>!S.foods.some(x=>x.id===f.id))];
const foodById=()=>Object.fromEntries(allFoods().map(f=>[f.id,f]));

/* ---------- state ---------- */
let cur=new Date();cur=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate());
let tab="today";
const D=()=>iso(cur);
const dtype=d=>(S.days[d]&&S.days[d].type)||DAYS[parse(d).getDay()].t;
const entries=d=>S.log.filter(e=>e.date===d);
const tot=d=>entries(d).reduce((a,e)=>{for(const k of["kcal","p","c","f","fib"])a[k]+=+e[k]||0;return a},{kcal:0,p:0,c:0,f:0,fib:0});
function toast(t){const el=document.createElement("div");el.className="toast";el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),1800)}

/* ---------- header & nav ---------- */
function header(){
  const today=iso(new Date())===D(),P=planFor(cur);
  $("dTitle").textContent=today?"Today":cur.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"});
  $("dSub").textContent=(today?cur.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"})+" · ":"")+P.type+" · Week "+(P.week+1);
}
$("prev").onclick=()=>{cur.setDate(cur.getDate()-1);cur=new Date(cur);render()};
$("next").onclick=()=>{cur.setDate(cur.getDate()+1);cur=new Date(cur);render()};
$("dTitle").onclick=()=>{const t=new Date();cur=new Date(t.getFullYear(),t.getMonth(),t.getDate());render()};
$("nav").querySelectorAll("button").forEach(b=>b.onclick=()=>{tab=b.dataset.go;$("nav").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));document.querySelectorAll("section[data-tab]").forEach(s=>s.classList.toggle("on",s.dataset.tab===tab));scrollTo(0,0);render()});

/* ---------- ring ---------- */
function ringHTML(d,compact){
  const t=tot(d),goal=TYPES[dtype(d)][1],left=goal-t.kcal,pct=Math.min(1,t.kcal/goal),R=54,L=2*Math.PI*R,over=left<0;
  const carbT=Math.round((goal-180*4-85*9)/4);
  const M=[["Protein","p",170,190,"var(--pro)"],["Carbs","c",carbT,carbT,"var(--carb)"],["Fat","f",70,100,"var(--fat)"],["Fiber","fib",30,38,"var(--fib)"]];
  return `<div class="ringwrap"><div class="ring"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="${R}" fill="none" stroke="var(--panel)" stroke-width="13"/><circle cx="66" cy="66" r="${R}" fill="none" stroke="${over?"var(--red)":"var(--green)"}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${L*pct} ${L}" transform="rotate(-90 66 66)"/></svg><div class="c"><b>${Math.abs(r0(left)).toLocaleString()}</b><span>${over?"over":"kcal left"}</span></div></div>
  <div>${M.map(([n,k,lo,hi,c])=>{const v=t[k],w=Math.min(100,v/(hi*1.15)*100);return `<div class="mac"><div class="l"><span>${n}</span><b>${r0(v)}<span style="color:var(--mute);font-weight:500"> / ${lo===hi?"~"+hi:lo+"–"+hi} g</span></b></div><div class="bar"><i style="width:${w}%;background:${v>hi*1.08?"var(--red)":c}"></i></div></div>`}).join("")}</div></div>
  <div class="eq"><span>Goal <b>${goal.toLocaleString()}</b></span><span>Food <b>${r0(t.kcal).toLocaleString()}</b></span><span>Left <b>${r0(left).toLocaleString()}</b></span></div>
  ${compact?"":`<div class="seg">${Object.entries(TYPES).map(([k,[n,g]])=>`<button data-t="${k}" class="${dtype(d)===k?"on":""}">${n} ${g.toLocaleString()}</button>`).join("")}</div>`}`;
}
function bindSeg(root){root.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{S.days[D()]={...(S.days[D()]||{}),type:b.dataset.t};save();render()})}

/* ---------- today ---------- */
function today(){
  const d=D(),P=planFor(cur);
  $("tSummary").innerHTML=ringHTML(d,false);bindSeg($("tSummary"));
  $("tWork").innerHTML=P.acts.map(([k,min,label])=>{const w=S.works[d+"_"+k];const pr=PROG[k];
    return `<div class="li"><div><span class="dot" style="background:${COL[k]}"></span><b>${esc(label||pr.n)}</b>${w&&w.done?'<span class="tag ok">done</span>':""}<small>${min} min${pr.note?" · "+esc(pr.note):""}</small>${pr.ex?`<small>${pr.ex.map(([n,kg,s,r])=>`${n} ${kg?kg+" kg":"BW"} ${s}×${r}`).join(" · ")}${pr.extra?" · "+pr.extra:""}</small>`:""}</div><span></span></div>`}).join("")+`<button style="margin-top:10px;width:100%" id="goTrain">Log training</button>`;
  $("goTrain").onclick=()=>$("nav").querySelector('[data-go="train"]').click();
  const by=foodById();
  $("tMeals").innerHTML=P.meals.map((m,i)=>{const x=recipeMacros(m.r,by);const logged=entries(d).some(e=>e.plan===i);
    return `<div class="li"><div><b>${esc(m.slot)}</b> · ${esc(m.r.n)}${m.r.est?'<span class="tag out">out</span>':""}<small>${m.r.it?m.r.it.map(([id,q])=>by[id]?esc(by[id].name.replace(/,.*$/,""))+" "+qtyText(by[id],q):"").join(", "):esc(m.r.how||"")}</small>${m.r.how&&m.r.it?`<small>${esc(m.r.how)}</small>`:""}<small>${r0(x.kcal)} kcal · ${r0(x.p)} g protein</small></div>${logged?'<span class="tag ok">logged</span>':`<button class="sm pri" data-log="${i}">Log</button>`}</div>`}).join("")+
    (()=>{const pt=P.meals.reduce((a,m)=>{const x=recipeMacros(m.r,by);a.k+=x.kcal;a.p+=x.p;return a},{k:0,p:0});const g=TYPES[dtype(d)][1];return `<div class="eq"><span>Plan <b>${r0(pt.k).toLocaleString()} kcal · ${r0(pt.p)} g</b></span><span>Room for extras <b>${Math.max(0,r0(g-pt.k))} kcal</b></span></div>`})();
  $("tMeals").querySelectorAll("[data-log]").forEach(b=>b.onclick=()=>{const m=P.meals[+b.dataset.log];logRecipe(m.r,m.slot==="Snacks"?"Snacks":m.slot==="Lunch"?"Lunch":m.slot==="Dinner"?"Dinner":"Breakfast",+b.dataset.log);toast("Logged "+m.r.n);render()});
  const sh=SHOP[cur.getDay()];$("tShop").hidden=!sh;
  if(sh){const w=P.week,ck=S.shop[d]||{};const list=(arr,pre)=>arr.map(x=>Array.isArray(x)?x[w]:x).filter(Boolean).map((x,i)=>`<label class="${ck[pre+i]?"done":""}"><input type="checkbox" data-s="${pre+i}" ${ck[pre+i]?"checked":""}><span>${esc(x)}</span></label>`).join("");
    $("tShop").innerHTML=`<h2>Shopping</h2><h3 style="margin-top:4px">Shuk</h3><div class="shop">${list(sh.shuk,"s")}</div><h3 style="margin-top:14px">AM:PM / online</h3><div class="shop">${list(sh.ampm,"a")}</div>`;
    $("tShop").querySelectorAll("[data-s]").forEach(c=>c.onchange=()=>{S.shop[d]={...(S.shop[d]||{}),[c.dataset.s]:c.checked};save();c.parentElement.classList.toggle("done",c.checked)});}
  $("tPrep").textContent=P.prep;
}
function logRecipe(r,meal,planIdx){
  const by=foodById(),x=recipeMacros(r,by);
  S.log.push({id:uid(),date:D(),meal,name:r.n,qtyTxt:r.it?"1 portion":"estimate",src:r.est?"est":(r.it.some(([id])=>by[id]&&by[id].src!=="label")?"mix":"label"),items:r.it||null,plan:planIdx,ts:Date.now(),...x});save();
}

/* ---------- food ---------- */
function food(){
  const d=D();$("fRing").innerHTML=ringHTML(d,false);bindSeg($("fRing"));
  $("diary").innerHTML=MEALS.map(m=>{const es=entries(d).filter(e=>e.meal===m).sort((a,b)=>a.ts-b.ts),k=es.reduce((a,e)=>a+e.kcal,0),p=es.reduce((a,e)=>a+e.p,0);
    return `<div class="mealh"><h3>${m}</h3><span>${r0(k)} kcal · ${r0(p)} g P</span></div>${es.length?es.map(e=>`<div class="li"><div>${esc(e.name)}${e.src==="est"||e.src==="mix"?'<span class="tag est">est.</span>':""}<small>${esc(e.qtyTxt||"")} · P ${r1(e.p)} · C ${r1(e.c)} · F ${r1(e.f)}</small></div><div style="display:flex;gap:8px;align-items:center"><span class="v">${r0(e.kcal)}</span><button class="x" data-del="${e.id}" aria-label="Remove">×</button></div></div>`).join(""):`<p class="note">Nothing yet</p>`}<button class="sm" data-add="${m}" style="margin-top:6px">+ ${m}</button>`}).join("");
  $("diary").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{S.log=S.log.filter(e=>e.id!==b.dataset.del);save();render()});
  $("diary").querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>addSheet(b.dataset.add));
}
$("addBtn").onclick=()=>addSheet(guessMeal());
function guessMeal(){const h=new Date().getHours();return h<11?"Breakfast":h<15?"Lunch":h<19?"Snacks":"Dinner"}
function addSheet(meal){
  let sel=null,mode="food";
  const host=$("sheetHost");
  host.innerHTML=`<div class="sheet" id="sh"><div><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0">Add to <select id="aMeal" style="width:auto;display:inline-block;font-weight:700">${MEALS.map(m=>`<option ${m===meal?"selected":""}>${m}</option>`).join("")}</select></h2><button class="x" id="shX" aria-label="Close">×</button></div>
  <div class="seg" id="aMode"><button data-m="food" class="on">Foods</button><button data-m="meal">My meals</button><button data-m="quick">Quick add</button></div>
  <div id="aBody"></div></div></div>`;
  const close=()=>host.innerHTML="";
  $("shX").onclick=close;$("sh").onclick=e=>{if(e.target.id==="sh")close()};
  $("aMode").querySelectorAll("button").forEach(b=>b.onclick=()=>{mode=b.dataset.m;$("aMode").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));body()});
  function body(){
    const B=$("aBody");
    if(mode==="food"){
      B.innerHTML=`<div style="display:flex;gap:8px;margin-top:10px"><input id="aQ" placeholder="Search foods" autocomplete="off"><button class="pri" id="aScan" style="flex:none">Scan</button></div><div class="results" id="aRes"></div><div class="grid2"><input id="aAmt" type="number" step="any" inputmode="decimal" placeholder="Amount"><span id="aUnit" class="note" style="align-self:center;margin:0">pick a food</span></div><div class="preview" id="aPrev">Pick a food and an amount.</div><button class="pri" id="aGo" style="width:100%">Add</button>`;
      const list=()=>{const q=$("aQ").value.trim().toLowerCase();const fs=allFoods();const rec=S.recent.map(id=>fs.find(f=>f.id===id)).filter(Boolean);
        const pool=q?fs.filter(f=>f.name.toLowerCase().includes(q)):[...rec,...fs.filter(f=>!rec.includes(f))];
        $("aRes").innerHTML=pool.slice(0,60).map(f=>`<button data-f="${esc(f.id)}" class="${sel&&sel.id===f.id?"sel":""}">${esc(f.name)}${f.src==="label"?"":'<span class="tag est">est.</span>'}<span>${f.kcal} kcal / ${f.unit==="g"?"100 g":esc(f.serving)}</span></button>`).join("")||'<p class="note" style="padding:8px">No match. Add it in More → My foods.</p>';
        $("aRes").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{sel=fs.find(f=>f.id===b.dataset.f);$("aUnit").textContent=sel.unit==="g"?(sel.id==="milk-lf"?"ml":"grams"):esc(sel.serving)+"(s)";if(!$("aAmt").value)$("aAmt").value=sel.unit==="g"?100:1;list();prev();$("aAmt").focus()})};
      const prev=()=>{const q=+$("aAmt").value;if(!sel||!q){$("aPrev").textContent="Pick a food and an amount.";return}const m=macrosOf(sel,q);$("aPrev").innerHTML=`<b>${r0(m.kcal)} kcal</b> · P ${r1(m.p)} g · C ${r1(m.c)} g · F ${r1(m.f)} g · Fiber ${r1(m.fib)} g`};
      const pick=(f,amt)=>{sel=f;$("aUnit").textContent=f.unit==="g"?(f.id==="milk-lf"?"ml":"grams"):esc(f.serving)+"(s)";$("aAmt").value=amt||(f.unit==="g"?(f.servingG||100):1);$("aQ").value=f.name;list();prev()};
      $("aScan").onclick=()=>scanFlow(f=>{pick(f);$("aAmt").focus()});
      $("aQ").oninput=list;$("aAmt").oninput=prev;list();
      $("aGo").onclick=()=>{const q=+$("aAmt").value;if(!sel||!q)return toast("Pick a food and amount");
        S.log.push({id:uid(),date:D(),meal:$("aMeal").value,name:sel.name,foodId:sel.id,qty:q,qtyTxt:qtyText(sel,q),src:sel.src==="label"?"label":"est",ts:Date.now(),...macrosOf(sel,q)});
        S.recent=[sel.id,...S.recent.filter(x=>x!==sel.id)].slice(0,12);save();toast("Added");sel=null;$("aAmt").value="";$("aQ").value="";list();prev();render()};
    }else if(mode==="meal"){
      const by=foodById();
      B.innerHTML=`<div class="results" style="max-height:60vh">${Object.entries(R).map(([k,r])=>{const x=recipeMacros(r,by);return `<button data-r="${k}">${esc(r.n)}<span>${r0(x.kcal)} kcal · ${r0(x.p)} g</span></button>`}).join("")}</div>`;
      B.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{logRecipe(R[b.dataset.r],$("aMeal").value);toast("Added "+R[b.dataset.r].n);render()});
    }else{
      B.innerHTML=`<input id="qN" placeholder="Name, e.g. Dinner out" style="margin-top:10px"><div class="grid2" style="margin-top:8px"><input id="qK" type="number" inputmode="numeric" placeholder="kcal"><input id="qP" type="number" inputmode="decimal" placeholder="Protein g"><input id="qC" type="number" inputmode="decimal" placeholder="Carbs g"><input id="qF" type="number" inputmode="decimal" placeholder="Fat g"></div><button class="pri" id="qGo" style="width:100%;margin-top:10px">Add</button>`;
      $("qGo").onclick=()=>{const n=$("qN").value.trim(),k=+$("qK").value;if(!n||!k)return toast("Name and kcal needed");S.log.push({id:uid(),date:D(),meal:$("aMeal").value,name:n,qtyTxt:"quick add",src:"est",ts:Date.now(),kcal:k,p:+$("qP").value||0,c:+$("qC").value||0,f:+$("qF").value||0,fib:0});save();toast("Added");close();render()};
    }
  }
  body();
}

/* ---------- train ---------- */
function train(){
  const d=D(),P=planFor(cur),planned=P.acts.map(a=>a[0]);
  const logged=Object.values(S.works).filter(w=>w.date===d).map(w=>w.kind);
  const kinds=[...new Set([...planned,...logged])];
  $("extraK").innerHTML=Object.keys(PROG).filter(k=>!kinds.includes(k)).map(k=>`<option value="${k}">${PROG[k].n}</option>`).join("");
  $("acts").innerHTML=kinds.map(k=>{const w=S.works[d+"_"+k]||{},pr=PROG[k],a=P.acts.find(x=>x[0]===k);
    return `<div class="act" data-k="${k}"><div class="h"><label><input type="checkbox" class="dn" ${w.done?"checked":""}><span><span class="dot" style="background:${COL[k]}"></span>${esc((a&&a[2])||pr.n)}</span></label><input class="mn" type="number" inputmode="numeric" value="${w.minutes??(a?a[1]:30)}" aria-label="Minutes"><span class="note" style="margin:0">min</span></div>
    ${pr.ex?`<div class="sets"><table><tr><th></th>${[1,2,3,4].map(i=>`<th>Set ${i}</th>`).join("")}</tr>${pr.ex.map(([n,kg,s,r])=>{const got=(w.sets||{})[n]||[];return `<tr><td style="white-space:normal;min-width:96px">${n}<br><span class="note">${kg?kg+" kg":"BW"} · ${s}×${r}</span></td>${[0,1,2,3].map(i=>i<s?`<td><input data-e="${esc(n)}" data-i="${i}" data-f="kg" type="number" step="0.5" inputmode="decimal" value="${got[i]?.kg??kg}" aria-label="kg"><br><input data-e="${esc(n)}" data-i="${i}" data-f="reps" type="number" inputmode="numeric" value="${got[i]?.reps??""}" placeholder="${r}" aria-label="reps"></td>`:"<td></td>").join("")}</tr>`}).join("")}</table><p class="note">Top: kg · bottom: reps. Leave reps empty for sets you skipped.</p></div>`:""}
    <button class="sm pri sv" style="margin-top:8px">Save</button></div>`}).join("");
  $("acts").querySelectorAll(".act").forEach(el=>{el.querySelector(".sv").onclick=()=>{
    const k=el.dataset.k,sets={};
    el.querySelectorAll("input[data-e]").forEach(i=>{const a=(sets[i.dataset.e]=sets[i.dataset.e]||[]);a[i.dataset.i]=a[i.dataset.i]||{};a[i.dataset.i][i.dataset.f]=i.value===""?null:+i.value});
    for(const n in sets){sets[n]=sets[n].filter(s=>s&&s.reps);if(!sets[n].length)delete sets[n]}
    S.works[d+"_"+k]={date:d,kind:k,done:el.querySelector(".dn").checked||Object.keys(sets).length>0,minutes:+el.querySelector(".mn").value||0,sets:PROG[k].ex?sets:undefined,ts:Date.now()};save();toast("Saved");render()};
    el.querySelector(".dn").onchange=()=>el.querySelector(".sv").click();});
  $("steps").value=(S.days[d]&&S.days[d].steps)??"";$("weight").value=S.body[d]??"";
}
$("extraGo").onclick=()=>{const k=$("extraK").value;if(!k)return;S.works[D()+"_"+k]={date:D(),kind:k,done:true,minutes:30,ts:Date.now()};save();render()};
$("saveBody").onclick=()=>{const s=$("steps").value,w=$("weight").value;if(s!=="")S.days[D()]={...(S.days[D()]||{}),steps:+s};if(w!=="")S.body[D()]=+w;save();toast("Saved");render()};

/* ---------- barcode scanner ---------- */
let zxingLoad=null;
const loadZXing=()=>zxingLoad||(zxingLoad=new Promise((ok,no)=>{const s=document.createElement("script");s.src="vendor/zxing.min.js";s.onload=()=>ok(window.ZXing);s.onerror=()=>{zxingLoad=null;no(new Error("load"))};document.head.appendChild(s)}));
const validCode=c=>/^\d{8}$|^\d{12,14}$/.test(c);
function overlay(html){const host=document.createElement("div");host.innerHTML=html;document.body.appendChild(host);return host}
function dropOverlay(host){if(host&&host.parentNode)host.parentNode.removeChild(host)}
function scanFlow(onFood){
  const host=overlay(`<div class="sheet" style="z-index:30"><div><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0">Scan a barcode</h2><button class="x" id="scX" aria-label="Close">×</button></div>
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
function productSheet(code,p,status,onFood){
  const n=p&&p.nutriments||{},num=v=>v===undefined||v===null||v===""||isNaN(+v)?"":r1(+v);
  let kcal=n["energy-kcal_100g"];if(kcal==null&&n["energy-kj_100g"]!=null)kcal=n["energy-kj_100g"]/4.184;if(kcal==null&&n["energy_100g"]!=null)kcal=n["energy_100g"]/4.184;
  const name=p?[p.brands&&String(p.brands).split(",")[0].trim(),p.product_name_en||p.product_name||p.product_name_he].filter(Boolean).join(" "):"";
  const sq=p&&+p.serving_quantity>0?r0(+p.serving_quantity):"";
  const note={found:"Found in Open Food Facts, a free community food database. Compare the numbers with the label before saving.",missing:"Not in the food database yet. Enter the values per 100 g from the label; next time this barcode is instant.",offline:"No connection. Enter the values from the label, or link it to one of your foods.",error:"The food database did not answer. Enter the values from the label."}[status];
  const host=overlay(`<div class="sheet" style="z-index:30"><div><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0">${status==="found"?"Check and save":"New product"}</h2><button class="x" id="pX" aria-label="Close">×</button></div>
  <p class="note">Barcode ${esc(code)}. ${note}</p>
  <label style="font-size:13px;display:block;margin-top:8px">Same as one of my foods?<select id="pLink"><option value="">No, save as a new food</option>${allFoods().map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join("")}</select></label>
  <div id="pNew"><input id="pN" placeholder="Product name" value="${esc(name)}" style="margin-top:8px">
  <p class="note">Per 100 g (or 100 ml)</p>
  <div class="grid2"><label style="font-size:13px">kcal<input id="pK" type="number" inputmode="decimal" value="${num(kcal)}"></label><label style="font-size:13px">Protein g<input id="pP" type="number" inputmode="decimal" value="${num(n.proteins_100g)}"></label><label style="font-size:13px">Carbs g<input id="pC" type="number" inputmode="decimal" value="${num(n.carbohydrates_100g)}"></label><label style="font-size:13px">Fat g<input id="pF" type="number" inputmode="decimal" value="${num(n.fat_100g)}"></label><label style="font-size:13px">Fiber g<input id="pFi" type="number" inputmode="decimal" value="${num(n.fiber_100g)}"></label><label style="font-size:13px">One serving / pack, g<input id="pS" type="number" inputmode="decimal" value="${sq}" placeholder="e.g. 200"></label></div></div>
  <button class="pri" id="pGo" style="width:100%;margin-top:12px">Save and use</button></div></div>`);
  const $$=id=>host.querySelector("#"+id);
  $$("pX").onclick=()=>dropOverlay(host);
  $$("pLink").onchange=()=>{$$("pNew").hidden=!!$$("pLink").value};
  $$("pGo").onclick=()=>{
    const link=$$("pLink").value;
    if(link){S.barcodes[code]=link;save();dropOverlay(host);const f=allFoods().find(x=>x.id===link);toast("Linked to "+f.name);onFood(f);return}
    const nm=$$("pN").value.trim(),k=+$$("pK").value;
    if(!nm||!$$("pK").value||isNaN(k))return toast("Name and kcal per 100 g are needed");
    const f={id:"bc-"+code,barcode:code,name:nm,unit:"g",serving:"",servingG:+$$("pS").value||null,kcal:r1(k),p:+$$("pP").value||0,c:+$$("pC").value||0,f:+$$("pF").value||0,fib:+$$("pFi").value||0,src:"label"};
    S.foods=[f,...S.foods.filter(x=>x.id!==f.id)];S.barcodes[code]=f.id;save();dropOverlay(host);toast("Saved "+nm);onFood(f,f.servingG);render();
  };
}

/* ---------- trends ---------- */
const lastN=n=>{const a=[];for(let i=n-1;i>=0;i--){const x=new Date(cur);x.setDate(cur.getDate()-i);a.push(iso(x))}return a};
function trends(){
  const ds=lastN(14),wd=d=>"SMTWTFS"[parse(d).getDay()];
  const kc=ds.map(d=>tot(d).kcal),mx=Math.max(3600,...kc);
  $("calCols").innerHTML=ds.map((d,i)=>{const g=TYPES[dtype(d)][1];return `<div><u style="bottom:${g/mx*100}%"></u><i style="height:${kc[i]/mx*100}%;background:${kc[i]>g?"var(--red)":"var(--green)"}"></i></div>`}).join("");
  $("calX").innerHTML=$("proX").innerHTML=ds.map(d=>`<span>${wd(d)}</span>`).join("");
  const L=ds.filter((d,i)=>kc[i]>0);
  $("calH").textContent=L.length?`Calories: ${r0(L.reduce((a,d)=>a+tot(d).kcal,0)/L.length).toLocaleString()} a day (${L.length} days logged)`:"Calories, last 14 days";
  const pr=ds.map(d=>tot(d).p),pm=Math.max(220,...pr);
  $("proCols").innerHTML=ds.map((d,i)=>`<div><u style="bottom:${170/pm*100}%"></u><i style="height:${pr[i]/pm*100}%;background:var(--pro);opacity:${pr[i]>=170?1:.45}"></i></div>`).join("");
  $("proH").textContent=L.length?`Protein: 170 g hit on ${ds.filter((d,i)=>pr[i]>=170).length} of ${L.length} days`:"Protein, last 14 days";
  drawW();
  const h=lastN(28),order=["A","B","padel","incline","yoga","C","walk"];
  $("heat").innerHTML=h.map(d=>{const w=Object.values(S.works).filter(x=>x.date===d&&x.done);const m=order.find(k=>w.some(x=>x.kind===k));return `<div style="${m?`background:${COL[m]};color:#fff`:""}">${parse(d).getDate()}</div>`}).join("");
  $("heatLegend").innerHTML=order.map(k=>`<span style="white-space:nowrap;margin-right:10px"><span class="dot" style="background:${COL[k]}"></span>${PROG[k].n.replace(/ ·.*/,"")}</span>`).join("");
  const W=Object.values(S.works);
  $("strength").innerHTML=`<table><tr><th>Exercise</th><th>Plan</th><th>Best last time</th><th>Change</th></tr>${["A","B"].flatMap(k=>PROG[k].ex.map(([n,kg,s,r])=>{
    const ses=W.filter(w=>w.kind===k&&w.sets&&w.sets[n]&&w.sets[n].length).sort((a,b)=>a.date<b.date?-1:1);
    const best=w=>w.sets[n].reduce((m,x)=>((+x.kg||0)*1000+(+x.reps||0))>(m.kg*1000+m.reps)?{kg:+x.kg||0,reps:+x.reps||0}:m,{kg:-1,reps:0});
    const Lx=ses[ses.length-1],F=ses[0];let ch="";
    if(ses.length>1){const a=best(F),b=best(Lx);ch=b.kg>a.kg?"+"+r1(b.kg-a.kg)+" kg":b.kg===a.kg&&b.reps>a.reps?"+"+(b.reps-a.reps)+" reps":"holding"}
    return `<tr><td>${n}</td><td>${kg?kg+" kg":"BW"} ${s}×${r}</td><td>${Lx?`${best(Lx).kg||"BW"} × ${best(Lx).reps} <span class="note">${Lx.date.slice(5)}</span>`:"–"}</td><td>${ch}</td></tr>`})).join("")}</table>`;
}
function drawW(){
  const el=$("wFig"),pts=Object.entries(S.body).sort().slice(-60),W=el.clientWidth||320,H=el.clientHeight||180;
  if(!pts.length){el.innerHTML='<p class="note">Log your weight in Train to start this chart.</p>';$("wH").textContent="Body weight";return}
  const ks=pts.map(p=>+p[1]),lo=Math.floor(Math.min(...ks)-1),hi=Math.ceil(Math.max(...ks)+1),Lm=34,Rm=58,T=10,B=20;
  const x=i=>Lm+(pts.length===1?(W-Lm-Rm)/2:i*(W-Lm-Rm)/(pts.length-1)),y=v=>T+(hi-v)*(H-T-B)/(hi-lo);
  const ch=r1(ks[ks.length-1]-ks[0]);$("wH").textContent=pts.length>1?`Body weight: ${ch>0?"+":""}${ch} kg`:"Body weight";
  el.innerHTML=`<svg>${[lo,(lo+hi)/2,hi].map(v=>`<line x1="${Lm}" x2="${W-Rm}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${Lm-5}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="var(--mute)">${r1(v)}</text>`).join("")}<polyline fill="none" stroke="var(--green)" stroke-width="3" stroke-linejoin="round" points="${pts.map((p,i)=>x(i)+","+y(+p[1])).join(" ")}"/>${pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(+p[1])}" r="3" fill="var(--green)"/>`).join("")}<text x="${x(pts.length-1)+7}" y="${y(ks[ks.length-1])+4}" font-size="13" font-weight="700" fill="var(--ink)">${ks[ks.length-1]} kg</text></svg>`;
}
addEventListener("resize",()=>{if(tab==="trends")drawW()});

/* ---------- more ---------- */
function more(){
  $("lastBackup").textContent=S.backupAt?"Last backup: "+new Date(S.backupAt).toLocaleDateString():"No backup yet.";
  $("myFoods").innerHTML=S.foods.length?S.foods.map(f=>`<div class="li"><div>${esc(f.name)}<small>${f.kcal} kcal · P ${f.p} · C ${f.c} · F ${f.f} per ${f.unit==="g"?"100 g":esc(f.serving)}${f.barcode?" · barcode "+esc(f.barcode):""}</small></div><button class="x" data-rm="${esc(f.id)}" aria-label="Delete">×</button></div>`).join(""):'<p class="note" style="margin:0">None yet. Add foods from their nutrition labels for exact numbers.</p>';
  $("myFoods").querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{S.foods=S.foods.filter(f=>f.id!==b.dataset.rm);for(const c in S.barcodes)if(S.barcodes[c]===b.dataset.rm)delete S.barcodes[c];save();render()});
}
$("newFood").onclick=()=>{
  $("sheetHost").innerHTML=`<div class="sheet" id="sh"><div><div style="display:flex;justify-content:space-between"><h2>New food from label</h2><button class="x" id="shX">×</button></div>
  <input id="nN" placeholder="Name"><div class="grid2" style="margin-top:8px"><select id="nU"><option value="g">Per 100 g / 100 ml</option><option value="serving">Per serving</option></select><input id="nS" placeholder="Serving name (e.g. bar)"></div>
  <div class="grid2" style="margin-top:8px"><input id="nK" type="number" inputmode="decimal" placeholder="kcal"><input id="nP" type="number" inputmode="decimal" placeholder="Protein g"><input id="nC" type="number" inputmode="decimal" placeholder="Carbs g"><input id="nF" type="number" inputmode="decimal" placeholder="Fat g"><input id="nFi" type="number" inputmode="decimal" placeholder="Fiber g"></div>
  <button class="pri" id="nGo" style="width:100%;margin-top:10px">Save food</button><p class="note">Using the same name as a built-in food replaces it.</p></div></div>`;
  const close=()=>$("sheetHost").innerHTML="";$("shX").onclick=close;
  $("nGo").onclick=()=>{const n=$("nN").value.trim(),k=+$("nK").value;if(!n||isNaN(k))return toast("Name and kcal needed");
    const base=FOODS.find(f=>f.name.toLowerCase()===n.toLowerCase());
    const f={id:base?base.id:"my-"+uid(),name:n,unit:$("nU").value,serving:$("nS").value||"serving",kcal:k,p:+$("nP").value||0,c:+$("nC").value||0,f:+$("nF").value||0,fib:+$("nFi").value||0,src:"label"};
    S.foods=[f,...S.foods.filter(x=>x.id!==f.id)];save();close();toast("Saved");render()};
};
$("exp").onclick=async()=>{
  const blob=new Blob([JSON.stringify({app:"fuel-train",version:1,exportedAt:new Date().toISOString(),...S},null,1)],{type:"application/json"});
  const name="fuel-train-backup-"+iso(new Date())+".json";
  try{const file=new File([blob],name,{type:"application/json"});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});S.backupAt=Date.now();save();render();return}}catch(e){if(e&&e.name==="AbortError")return}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();S.backupAt=Date.now();save();render();
};
$("imp").onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{const j=JSON.parse(t);if(j.app!=="fuel-train")throw 0;
  const ids=new Set(S.log.map(x=>x.id));S.log=[...S.log,...(j.log||[]).filter(x=>!ids.has(x.id))];
  S.works={...j.works,...S.works};S.barcodes={...(j.barcodes||{}),...S.barcodes};S.days={...j.days,...S.days};S.body={...j.body,...S.body};S.shop={...j.shop,...S.shop};
  const fid=new Set(S.foods.map(x=>x.id));S.foods=[...S.foods,...(j.foods||[]).filter(x=>!fid.has(x.id))];save();toast("Backup restored");render()}).catch(()=>toast("That file is not a Fuel & Train backup"))};

/* ---------- render ---------- */
function render(){header();({today,food,train,trends,more})[tab]()}
render();
document.addEventListener("visibilitychange",()=>{if(!document.hidden){const t=new Date();if(iso(t)!==D()&&tab==="today"){cur=new Date(t.getFullYear(),t.getMonth(),t.getDate());render()}}});
if("serviceWorker" in navigator){
  addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(r=>{r.update().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{}));
  let reloaded=false;navigator.serviceWorker.addEventListener("controllerchange",()=>{if(reloaded)return;reloaded=true;location.reload()});
}
$("upd").onclick=async()=>{toast("Updating…");try{const rs=await navigator.serviceWorker?.getRegistrations?.()||[];await Promise.all(rs.map(r=>r.unregister()));const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(e){}location.replace(location.pathname+"?u="+Date.now())};
})();
