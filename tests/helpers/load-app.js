// Loads data.js, quotes.js and app.js into a sandbox with a stand-in browser, so node tests can call the app's own functions.
// The clock is frozen at `now` (a local "YYYY-MM-DD" date, noon) and storage starts from `data` (the fueltrain-v1 object).
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"..","..");
const src=f=>fs.readFileSync(path.join(ROOT,f),"utf8");

// An object that accepts anything: every property is another stub, calling it returns a stub, and it reads as "" or 0.
function stub(){
  const store={};
  const fn=function(){};
  return new Proxy(fn,{
    get(t,k){
      if(k===Symbol.toPrimitive)return h=>h==="number"?0:"";
      if(k===Symbol.iterator)return function*(){};
      if(k==="then")return undefined; // never look like a Promise
      if(k in store)return store[k];
      if(k==="length"||k==="offsetHeight"||k==="clientWidth"||k==="clientHeight"||k==="height"||k==="width"||k==="bottom"||k==="top"||k==="scrollTop")return 0;
      if(k==="value"||k==="textContent"||k==="innerHTML"||k==="className")return "";
      if(k==="checked"||k==="hidden")return false;
      if(k==="dataset"||k==="style")return store[k]=new Proxy({},{get:(o,x)=>o[x]??"",set:(o,x,v)=>(o[x]=v,true)});
      if(k==="classList")return store[k]={add(){},remove(){},toggle(){},contains:()=>false};
      if(k==="querySelectorAll"||k==="getElementsByTagName")return()=>[];
      return store[k]=stub();
    },
    set(t,k,v){store[k]=v;return true},
    apply(){return stub()},
    construct(){return stub()}
  });
}

function loadApp({now="2026-12-16",data=null,raw}={}){
  const[y,m,d]=now.split("-").map(Number);
  const NOW=new Date(y,m-1,d,12,0,0).getTime();
  const RealDate=Date;
  class FakeDate extends RealDate{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}}
  const ls={},store={getItem:k=>k in ls?ls[k]:null,setItem:(k,v)=>{ls[k]=String(v)},removeItem:k=>{delete ls[k]}};
  if(raw!==undefined)ls["fueltrain-v1"]=raw;else if(data)ls["fueltrain-v1"]=JSON.stringify(data);
  const doc=stub(),el=()=>stub();
  doc.getElementById=el;doc.createElement=el;doc.querySelector=el;doc.querySelectorAll=()=>[];doc.addEventListener=()=>{};doc.hidden=false;
  const FT_TEST={},errors=[];
  const win={
    FT_TEST,document:doc,localStorage:store,Date:FakeDate,console,
    location:{search:"",pathname:"/",href:"http://localhost/",origin:"http://localhost",reload(){},replace(){}},
    history:{replaceState(){}},
    navigator:{storage:{persist:()=>Promise.resolve(true)},userAgent:"node",standalone:false,onLine:true},
    matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),
    addEventListener(){},removeEventListener(){},
    setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>0,
    fetch:()=>Promise.reject(new Error("offline in tests")),
    indexedDB:{open:()=>stub()},
    screen:{width:390,height:844},innerWidth:390,innerHeight:844,scrollY:0,scrollTo(){},visualViewport:null,devicePixelRatio:2,
    caches:{keys:()=>Promise.resolve([]),open:()=>Promise.reject(new Error("no caches"))},Notification:undefined,getComputedStyle:()=>stub(),
    alert(){},confirm:()=>false,prompt:()=>null,
    URLSearchParams,URL,Blob:class{},File:class{},TextEncoder,TextDecoder,
    Intl,Math,JSON,Promise
  };
  win.window=win;win.self=win;win.globalThis=win;
  const ctx=vm.createContext(win);
  // data.js/quotes.js declare globals with const/function; run them in the same realm as app.js, like separate <script> tags.
  for(const f of["data.js","quotes.js","app.js"]){
    try{vm.runInContext(src(f),ctx,{filename:f})}catch(e){errors.push(e);if(f!=="app.js")throw e}
  }
  // Values like DAYS and TYPES are script-scoped consts; read them through the context.
  const get=name=>vm.runInContext(name,ctx);
  return{...FT_TEST,get,errors,ls,FT:FT_TEST};
}
module.exports={loadApp,stub};
