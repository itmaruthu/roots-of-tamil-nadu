// A portable rehearsal client. No authentication, production bookings or local server.
import {build} from 'esbuild';
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
const js=readdirSync('dist/assets').find(x=>x.startsWith('js-'));
const sdk=readFileSync('dist/assets/'+js+'/vendor/supabase.js','utf8');
const {outputFiles}=await build({entryPoints:['src/assets/js/modules/judge-room.js'],format:'iife',bundle:true,minify:true,write:false,define:{'import.meta.url':'location.href'}});
const code=(sdk+';\n'+outputFiles[0].text).replaceAll('</script','<\\/script');
mkdirSync('.preview',{recursive:true});
writeFileSync('.preview/Ooru-Nanbar-Live.html',`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Ooru Nanbar · Roots of Tamil Nadu</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:22px;max-width:630px;font:17px/1.55 system-ui;background:#fbf5ea;color:#401827}
header,.room-banner{background:#59172b;color:#ffe3ac;border-radius:18px;padding:16px 22px}header{font:26px Georgia}
h1{font:32px Georgia}strong,label,input,progress{display:block;width:100%}progress{accent-color:#1d685a}
button,input{max-width:100%;padding:12px 18px;font:inherit;border-radius:22px;border:1px solid #701830;margin:9px 0}
button{color:white;background:#701830;cursor:pointer}button:disabled{opacity:.6}a{color:#701830}
#room-code{font:600 24px monospace;letter-spacing:.12em}#room-link{display:none}form{margin-top:18px}
</style><body><header>ஊர் நண்பர் · Ooru Nanbar</header>
<button onclick="location.hash=location.hash==='#ta'?'en':'ta';location.reload()">தமிழ் / English</button>
<h1 id="request-heading"></h1><p id="sync-state"></p><main id="request-data"></main><a id="room-link"></a>
<script>if(location.hash==='#ta')document.documentElement.lang=document.documentElement.dataset.lang='ta';
${code}
</script></body></html>`);
