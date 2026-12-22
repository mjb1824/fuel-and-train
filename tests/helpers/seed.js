// Realistic seeded data in the backup (Restore) format: 4 weeks of food, workouts, weigh-ins, check-ins and Mounjaro doses.
"use strict";
const pad=n=>String(n).padStart(2,"0");
const key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const back=(today,n)=>{const[y,m,d]=today.split("-").map(Number);return key(new Date(y,m-1,d-n))};
function rng(seed){let s=seed>>>0;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)}

function seedBackup(today="2026-12-16",days=28){
  const r=rng(42),log=[],works={},body={},waist={},checks={},mj={},dayso={};
  const foods=[["Greek yogurt bowl","Breakfast",520,42,60,12,7],["Chicken tray bake","Lunch",680,55,62,20,9],["Whey + banana","Snacks",260,27,30,3,3],["Salmon, rice, salad","Dinner",720,48,70,24,6],["Apple","Snacks",80,0,21,0,4],["Mixed nuts 30 g","Snacks",180,6,6,15,2]];
  for(let i=days;i>=0;i--){
    const d=back(today,i);
    if(i%9===4)continue; // a few days with nothing logged
    const n=i===0?2:foods.length-(i%3===0?2:0);
    foods.slice(0,n).forEach(([name,meal,kcal,p,c,f,fib],j)=>{const x=0.9+r()*0.2;
      log.push({id:"seed"+i+"_"+j,date:d,meal,name,qtyTxt:"1 portion",src:"est",ts:Date.UTC(2026,0,1)+i*1e5+j,kcal:Math.round(kcal*x),p:Math.round(p*x),c:Math.round(c*x),f:Math.round(f*x),fib:fib})});
    if(i%2===0)body[d]=Math.round((96.4-(days-i)*0.07+(r()-0.5)*0.6)*10)/10;
    if(i%7===3)waist[d]=104-Math.round((days-i)/7);
    const wd=new Date(...d.split("-").map((v,k)=>k===1?v-1:+v)).getDay();
    if(wd===2)works[d+"_B"]={date:d,kind:"B",done:true,minutes:40,sets:{"Seated leg curl":[{kg:20,reps:13},{kg:20,reps:12},{kg:20,reps:12}],"Leg extension":[{kg:20,reps:12},{kg:20,reps:12},{kg:20,reps:11}]},ts:1};
    if(wd===3)works[d+"_A"]={date:d,kind:"A",done:true,minutes:55,sets:{"Lat pulldown":[{kg:50,reps:10},{kg:50,reps:10},{kg:50,reps:9}],"Seated cable row":[{kg:32.5,reps:12},{kg:32.5,reps:12},{kg:32.5,reps:12}]},ts:1};
    if(wd===1)works[d+"_padel"]={date:d,kind:"padel",done:true,minutes:90,ts:1};
    if(i%2===1)checks[d]={energy:3+(i%3),sleep:3,mood:4,side:i%5===0?["Nausea"]:[],painWhere:"",note:"",ts:1};
    if(wd===4&&i>0)mj[d]={dose:5,site:"Belly",ts:1};
    if(i%6===1)dayso[d]={steps:8000+Math.round(r()*4000),stepsSrc:"manual"};
  }
  return{app:"fuel-train",version:2,exportedAt:"2026-12-16T10:00:00.000Z",
    planx:{},planw:{},workx:{},workw:{},log,works,days:dayso,body,waist,checks,
    foods:[{id:"my-protein-bar",name:"Protein bar",unit:"serving",serving:"bar",kcal:200,p:20,c:18,f:7,fib:3,src:"label"}],
    favs:[],shop:{},shopx:{},recent:["my-protein-bar"],barcodes:{},ai:{"2026-11":{usd:0.41,n:23,food:{usd:0.05,n:19}},"2026-12":{usd:0.18,n:11,food:{usd:0.02,n:9}}},backupAt:null,mj,adj:[],goal:-0.5,foodModel:"claude-haiku-5-5"};
}
// Things a broken or hand-edited backup can contain.
const CORRUPT={
  notJSON:"{this is not json",
  wrongTypes:JSON.stringify({log:null,works:[],days:"x",body:{"2026-12-10":"abc","2026-12-11":null},checks:{"2026-12-12":null},foods:null,favs:{},adj:{},mj:[]}),
  badEntries:JSON.stringify({log:[{date:"2026-12-15",meal:"Lunch",name:"no macros"},{date:"2026-12-15",kcal:"lots",p:null},null,{}]}),
  emptyObject:"{}",
  number:"5"
};
module.exports={seedBackup,CORRUPT,back};
