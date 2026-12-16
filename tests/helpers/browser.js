// Shared bits for the browser tests: a static file server and Playwright (from node_modules, or a global install).
"use strict";
const http=require("http"),fs=require("fs"),path=require("path"),{execSync}=require("child_process");
const ROOT=path.join(__dirname,"..","..");
const TYPES={".html":"text/html",".js":"text/javascript",".json":"application/json",".webmanifest":"application/manifest+json",".png":"image/png",".svg":"image/svg+xml",".css":"text/css"};

function serve(){return new Promise(ok=>{
  const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,"http://x").pathname);if(p.endsWith("/"))p+="index.html";
    const f=path.join(ROOT,path.normalize(p));if(!f.startsWith(ROOT)){r.writeHead(403);return r.end()}
    fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{"content-type":TYPES[path.extname(f)]||"application/octet-stream"});r.end(b)})});
  srv.listen(0,"127.0.0.1",()=>ok({url:"http://127.0.0.1:"+srv.address().port+"/",close:()=>new Promise(c=>srv.close(c))}))})}

function playwright(){
  try{return require("playwright")}catch(e){}
  try{return require(path.join(execSync("npm root -g",{encoding:"utf8"}).trim(),"playwright"))}catch(e){}
  return null;
}
module.exports={serve,playwright,ROOT};
