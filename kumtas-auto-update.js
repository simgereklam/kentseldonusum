/* Independent update monitor; never interrupt an active form or voice session. */
(function(){
 if(window.__kumtasFreshMonitor||!('serviceWorker' in navigator)||!window.isSecureContext)return;
 if(window.KumtasNativeBridge||new URLSearchParams(location.search).has('yakutapk'))return;
 window.__kumtasFreshMonitor=true;
 navigator.serviceWorker.register('/kumtas-fresh-sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
 let dirty=false,lastActivity=Date.now(),baseline=null,pending=false,running=false;
 const versionKey='kumtas-release-version';
 let loadedVersion=null;
 try{loadedVersion=sessionStorage.getItem(versionKey);}catch(_){}
 async function releaseVersion(){const r=await fetch('/kumtas-release.txt?_check='+Date.now(),{cache:'no-store'});return r.ok?(await r.text()).trim():null;}
 const activity=()=>{lastActivity=Date.now();};
 ['pointerdown','keydown','touchstart'].forEach(n=>document.addEventListener(n,activity,{passive:true,capture:true}));
 ['input','change','submit'].forEach(n=>document.addEventListener(n,e=>{if(e.target.closest?.('form,input,textarea,select,[contenteditable]'))dirty=true;activity();},true));
 const urls=()=>[...new Set([location.pathname,...Array.from(document.querySelectorAll('script[src],link[rel="stylesheet"][href]')).map(n=>new URL(n.src||n.href,location.href)).filter(u=>u.origin===location.origin).map(u=>u.pathname+u.search)])];
 async function loadedSnapshot(){
  const parts=await Promise.all(urls().map(async u=>{
   const r=await fetch(new URL(u,location.origin),{cache:'force-cache'});if(!r.ok)throw Error('loaded freshness');
   const hash=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());
   return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  }));return parts.join(':');
 }
 async function snapshot(){
  const parts=await Promise.all(urls().map(async u=>{
   const fresh=new URL(u,location.origin);fresh.searchParams.set('_check',Date.now().toString());const r=await fetch(fresh,{cache:'no-store'});if(!r.ok)throw Error('freshness');
   const bytes=await r.arrayBuffer();const hash=await crypto.subtle.digest('SHA-256',bytes);
   return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  }));return parts.join(':');
 }
 function safe(){
  const desktop=!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)&&matchMedia('(hover:hover) and (pointer:fine)').matches;
  if(dirty||Date.now()-lastActivity<(desktop?15000:60000))return false;
  if(window.__yakutV9&&window.kumtasCanRefresh?.()!==true)return false;
  if(window.speechSynthesis?.speaking||window.speechSynthesis?.paused)return false;
  return !Array.from(document.querySelectorAll('audio,video')).some(m=>!m.paused&&!m.ended&&!m.closest('.header-preview-videos')&&!(m.tagName==='VIDEO'&&m.muted&&m.autoplay));
 }
 async function check(){
  if(running)return;running=true;
  try{const version=await releaseVersion();if(version){if(loadedVersion!==version){pending=true;} }if(baseline===null)baseline=await loadedSnapshot().catch(()=>null);const now=await snapshot();if(baseline===null){baseline=now;const u=new URL(location.pathname,location.origin);u.searchParams.set('_check',Date.now().toString());const response=await fetch(u,{cache:'no-store'});if(response.ok){const doc=new DOMParser().parseFromString(await response.text(),'text/html');const sig=d=>Array.from(d.querySelectorAll('script[src],link[rel=stylesheet][href]')).map(n=>n.getAttribute('src')||n.getAttribute('href')).filter(x=>x&&!x.includes('kumtas-auto-update')&&!x.includes('yakut-gemini')).join('|');const current=Array.from(document.querySelectorAll('script[src],link[rel=stylesheet][href]')).map(n=>n.getAttribute('src')||n.getAttribute('href'));const remote=sig(doc).split('|').filter(Boolean);if(remote.some(x=>!current.includes(x)))pending=true;}}else if(now!==baseline)pending=true;
   if(pending&&safe()){if(version)try{sessionStorage.setItem(versionKey,version);}catch(_){}const u=new URL(location.href);u.searchParams.set('_fresh',Date.now().toString());location.replace(u.href);}
  }catch(_){}finally{running=false;}
 }
 if(document.readyState==='complete')check();else window.addEventListener('load',check,{once:true});
 setInterval(check,15000);
 document.addEventListener('visibilitychange',()=>{check();});
})();
