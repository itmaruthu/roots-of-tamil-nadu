// Development only. Serve a fixed, in-memory bundle on loopback, outside dist/.
import {createServer} from 'node:http';
import {build} from 'esbuild';
const {outputFiles}=await build({entryPoints:['scripts/payment-fixture.js'],bundle:true,write:false,format:'esm'});
const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Booking rehearsal · M2P Nexus</title>
<style>
*{box-sizing:border-box}body{background:#fcf8ef;color:#30221e;font:1rem/1.5 system-ui;margin:0}
main{margin:5vh auto;max-width:38rem;padding:1rem}
header{color:#782139;font-weight:bold}h1{font:2rem Georgia;margin:.6em 0}
section,form,dialog{background:white;border:1px solid #c8954a;border-radius:14px;padding:1rem}
dialog::backdrop{background:#27141799}form,section,label{display:grid;gap:.6rem}
button,input,summary{font:inherit;min-height:46px;padding:.6rem;border-radius:10px;max-width:100%}
input{width:100%;border:1px solid #786652}button,summary{background:#762332;color:white;cursor:pointer;border:0;margin:.25rem 0}
button:hover{background:#50202a}p{margin:.45rem 0}.chip,#reset{background:#22544e}
</style>
<main><header>M2P NEXUS · LOCAL SIMULATION</header>
<h1>Madurai artisan visit</h1>
<p>Two guests · ₹625 each · Confirmed visit</p>
<p>Fictional booking. No money moves. Refresh to start again.</p>
<div id="flow" aria-live="polite"></div>
<button id="reset">Start again</button></main>
<script type="module" src="/demo.js"></script></html>`;
createServer((req,res)=>{
 const js=req.url==='/demo.js';
 res.writeHead(js||req.url==='/'?200:404,{'Content-Type':js?'text/javascript':'text/html; charset=utf-8',
 'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'none'; frame-ancestors 'none'"});
 res.end(js?outputFiles[0].contents:req.url==='/'?html:'');
}).listen(8096,'127.0.0.1',()=>console.log('Local simulation http://127.0.0.1:8096/'));
