(() => {
'use strict';
// Disable Yakut on mobile browsers only; native APK is unchanged.
if(!window.KumtasNativeBridge&&!new URLSearchParams(location.search).has('yakutapk')&&(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)))return;
const androidWeb=/Android/i.test(navigator.userAgent)&&!window.KumtasNativeBridge&&!new URLSearchParams(location.search).has('yakutapk')&&!/\bwv\b/i.test(navigator.userAgent);
if(!androidWeb&&(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)))return;
const isDesktopWeb=!androidWeb&&!window.KumtasNativeBridge&&!new URLSearchParams(location.search).has('yakutapk')&&!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

if(location.protocol==='http:'&&/^(?:www\.)?xn--kentseldnm-lcb7ea99k\.com\.tr$/i.test(location.hostname)){
 const secureUrl=new URL(location.href);
 secureUrl.protocol='https:';
 location.replace(secureUrl.href);
 return;
}
if(window.__yakutV9)return;window.__yakutV9=true;
// iPhone/iPad: keep website and video controls, disable voice assistant only.
if(/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){
 const setupAppleVideos=()=>{
  document.querySelectorAll('.header-preview-videos').forEach(el=>{el.querySelectorAll('video').forEach(v=>v.pause());el.remove();});
  document.querySelectorAll('video').forEach(v=>{
   if(v.dataset.appleSoundReady)return;
   v.dataset.appleSoundReady='1';
   v.controls=true;v.playsInline=true;
   const b=document.createElement('button');b.type='button';b.textContent='🔊 Videoyu sesli oynat';
   b.style.cssText='display:block;margin:6px auto;padding:8px 14px;border:0;border-radius:6px;background:#0755a6;color:white;font-weight:bold;cursor:pointer';
   v.insertAdjacentElement('afterend',b);
   b.addEventListener('click',()=>{v.defaultMuted=false;v.muted=false;v.volume=1;v.play().then(()=>{b.hidden=true;b.style.display='none'}).catch(()=>{});});
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setupAppleVideos,{once:true});else setupAppleVideos();
 return;
}

let persistentMobileTest=androidWeb&&!(window.SpeechRecognition||window.webkitSpeechRecognition);

const url=new URL('Yakut_Yuz.glb?v=5e574b84',document.currentScript.src).href;
const yakutFreshReload=performance.getEntriesByType('navigation')?.[0]?.type==='reload';
// Start downloading the model while Three.js loads.
const yakutModelData=fetch(url,{priority:'high'}).then(response=>{
 if(!response.ok)throw new Error('YAKUT_MODEL_HTTP_'+response.status);
 return response.arrayBuffer();
}).catch(error=>error);
const siteSpeech=window.yakutSiteVoice;
const welcome=siteSpeech.welcome;
const campaignOffer=siteSpeech['kampanya-teklif'];
const campaignDetails=['kampanya-odeme','kampanya-sozlesme','kampanya-dahil'].map(key=>siteSpeech[key]);
let campaignPending=false;
// Discard the old assistant's stale greeting flag once after migrating to Gemini-only audio.
try{
 if(sessionStorage.getItem('yakutGeminiOnlyMigration')!=='2'){
  sessionStorage.removeItem('yakutGreeted');
  sessionStorage.setItem('yakutGeminiOnlyMigration','2');
 }
}catch(_){}

const yakutVoiceReady=new Promise(resolve=>{
 const script=document.createElement('script');
 script.src=new URL('yakut-gemini-voice.js?v=kampanya-20261207',document.currentScript.src).href;
 script.onload=()=>resolve(window.YakutGeminiVoice?new window.YakutGeminiVoice({
  endpoint:document.querySelector('meta[name="yakut-chat-endpoint"]')?.content||
  'https://kumtas-yakut-chat.simgereklam.workers.dev/chat',
  onStart:()=>beginYakutAudioPlayback(),
  onError:error=>{
   console.warn('Yakut Gemini ses:',error);
   if(isDesktopWeb)talk.style.removeProperty('display');
   talk.hidden=false;
   talk.textContent=String(error?.message).endsWith('_429')
    ? '🔊 Ses kullanım sınırı · Sonra dene'
    : '🔊 Ses hatası · Tekrar dene';
   talk.title=String(error?.message||error||'Ses servisi hatası').slice(0,140);
  }
 }):null);
 script.onerror=()=>resolve(null);
 document.head.appendChild(script);
});
let yakutVoice=null;
yakutVoiceReady.then(engine=>{yakutVoice=engine;});

const css=document.createElement('style');
css.textContent=`
#yakut-v9{position:fixed;left:0;bottom:90px;width:clamp(255px,28vw,370px);height:min(73dvh,clamp(380px,53vw,580px));z-index:110;pointer-events:none;will-change:transform;filter:drop-shadow(0 6px 12px #001c3273)}
#yakut-v9 canvas{display:block;width:100%;height:100%}
#yakut-map-link{position:fixed;right:14px;bottom:74px;z-index:135;background:#09638c;color:white;padding:10px 14px;border-radius:20px;font:700 14px Arial,sans-serif;text-decoration:none}
#yakut-map-link[hidden]{display:none}
#yakut-v9-ui[hidden]{display:none!important}
#yakut-v9-ui{position:fixed;bottom:14px;left:3px;z-index:130;display:flex;gap:6px;align-items:center;max-width:calc(100vw - 24px);font:600 13px Arial,sans-serif}
#yakut-v9-ui button{border:1px solid #4fb3e9;background:#095983;color:#fff;border-radius:18px;padding:9px 12px;cursor:pointer;box-shadow:0 3px 10px #0003}
#yakut-v9-ui button:hover{background:#137aaa}
#yakut-v9-ui input{display:none;width:min(320px,45vw);padding:9px;border:1px solid #71c8fa;border-radius:14px;background:#fff;color:#122f44;font:13px Arial,sans-serif}
#yakut-v9-ui.open input{display:block}
@media(max-width:650px){#yakut-v9{width:clamp(225px,65vw,325px);height:min(62dvh,clamp(355px,101vw,500px));bottom:45px;left:0}#yakut-v9-ui{bottom:8px;left:3px;gap:4px}#yakut-v9-ui button{padding:8px;font-size:12px}#yakut-v9-ui input{width:min(180px,41vw)}}
@media(prefers-reduced-motion:reduce){#yakut-v9{transition:none!important}}
`;
// APK ana ekranında Yakut'u alt kenara indir; "Yakut · Dinliyor" etiketi üstte ve görünür kalsın.
if(new URLSearchParams(location.search).has('yakutapk')){
 css.textContent+='\n@media(max-width:650px){#yakut-v9{bottom:0!important}#yakut-v9-ui{bottom:8px!important;left:14px!important;z-index:140!important}}';
}
document.head.appendChild(css);
const stage=document.createElement('div');stage.id='yakut-v9';stage.setAttribute('aria-label','Hareketli 3D YAKUT asistanı');
stage.appendChild(document.createElement('canvas'));
const ui=document.createElement('div');ui.id='yakut-v9-ui';
ui.innerHTML='<button id="yakut-talk" type="button" aria-label="Yakut sesini etkinleştir">🔊 Sesi Aç</button><button id="yakut-close" type="button" aria-label="YAKUT’u gizle">✕</button>';
document.body.append(stage,ui);
const talk=ui.querySelector('#yakut-talk'),close=ui.querySelector('#yakut-close');

function setupYakutHelp(){
 if(/Macintosh|Mac OS X/i.test(navigator.userAgent)&&!/Android/i.test(navigator.userAgent))return;
 if(document.getElementById('yakut-help-guide'))return;
 const style=document.createElement('style');
 style.textContent='#yakut-help-guide{position:fixed;bottom:64px;right:16px;width:min(330px,calc(100vw - 32px));max-height:70vh;overflow:auto;z-index:145;background:white;color:#0755a6;border:1px solid #cbddeb;border-radius:14px;padding:16px;box-shadow:0 6px 24px #002b4926;font:14px/1.45 Arial,sans-serif;text-align:left}#yakut-help-guide[hidden]{display:none!important}#yakut-help-guide h2{font:700 19px Arial;margin:0 30px 8px 0;color:#0755a6}#yakut-help-guide p{margin:8px 0;color:#263d50}#yakut-help-guide ul{padding-left:19px;margin:10px 0}#yakut-help-guide li{margin:7px 0}#yakut-help-guide button{cursor:pointer;border:0;border-radius:8px;font:700 14px Arial}#yakut-help-dismiss{position:absolute;right:10px;top:10px;background:#eef4fa;color:#0755a6;padding:6px 9px}#yakut-help-ok{width:100%;padding:11px;background:#0755a6;color:white}';
 document.head.append(style);
 const panel=document.createElement('aside');panel.id='yakut-help-guide';panel.setAttribute('aria-label','Yakut kullanım rehberi');
 panel.innerHTML='<button id="yakut-help-dismiss" type="button" aria-label="Rehberi kapat">✕</button><h2>Yakut ile tanışın!</h2><p>Kumtaş İnşaat dijital asistanınızla sesli konuşabilirsiniz. Mikrofon izni istenirse izin verin.</p><ul><li><b>Yakut</b> — Konuşmayı başlatın.</li><li><b>Kurumsal sayfasını aç</b> — Sayfalar arasında gezinin.</li><li><b>Sayfa hakkında bilgi ver</b> — Bilgi alın.</li><li><b>Dur / Sus</b> — Konuşmayı durdurun.</li><li><b>Devam et</b> — Kaldığı yerden devam edin.</li></ul><button id="yakut-help-ok" type="button">Anladım, başlayalım</button>';
 const help=document.createElement('button');help.type='button';help.textContent='?';help.setAttribute('aria-label','Yakut kullanım rehberini aç');help.title='Yakut nasıl kullanılır?';help.setAttribute('aria-controls',panel.id);
 let seen=false;try{seen=localStorage.getItem('kumtasYakutGuideSeen')==='1'}catch(_){}
 panel.hidden=seen;help.setAttribute('aria-expanded',String(!seen));
 function dismiss(){panel.hidden=true;help.setAttribute('aria-expanded','false');try{localStorage.setItem('kumtasYakutGuideSeen','1')}catch(_){}}
 panel.querySelector('#yakut-help-dismiss').onclick=dismiss;panel.querySelector('#yakut-help-ok').onclick=dismiss;
 help.onclick=()=>{if(panel.hidden){panel.hidden=false;help.setAttribute('aria-expanded','true')}else dismiss()};
 document.body.append(panel);ui.append(help);
 close.addEventListener('click',()=>{if(stage.style.display==='none'){panel.hidden=true;help.hidden=true;help.setAttribute('aria-expanded','false')}else help.hidden=false});
}

 const micDebug=new URLSearchParams(location.search).has('yakutdebug');
 const micLog=micDebug?document.createElement('pre'):null;
 if(micLog){
 const panel=document.createElement('div');panel.style.cssText='position:fixed;top:8px;left:8px;right:8px;z-index:2147483647;background:#fff;color:#111;border:1px solid #aaa;padding:6px;border-radius:6px';
 const copy=document.createElement('button');copy.type='button';copy.textContent='Logları kopyala';copy.style.cssText='padding:8px 12px;cursor:pointer;background:#095983;color:#fff;border:0;border-radius:5px';
 micLog.style.cssText='font:12px monospace;white-space:pre-wrap;max-height:30vh;overflow:auto;user-select:text;margin:6px 0 0';
 copy.onclick=async()=>{const value=micLog.textContent;try{await navigator.clipboard.writeText(value);copy.textContent='Kopyalandı';}catch(e){const field=document.createElement('textarea');field.value=value;panel.append(field);field.select();try{copy.textContent=document.execCommand('copy')?'Kopyalandı':'Metni seçip kopyalayın';}catch{copy.textContent='Metni seçip kopyalayın';}if(copy.textContent==='Kopyalandı')field.remove();}setTimeout(()=>copy.textContent='Logları kopyala',2000);};
 const download=document.createElement('button');download.type='button';download.textContent='Logları indir (.txt)';download.style.cssText=copy.style.cssText+';margin-left:8px';
 download.onclick=()=>{const blob=new Blob([location.pathname+'\n'+new Date().toISOString()+'\n'+micLog.textContent],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='yakut-log-'+new Date().toISOString().replace(/[:.]/g,'-')+'.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 panel.append(copy,download,micLog);document.body.append(panel);
 }
 function traceMic(message){if(micLog){micLog.textContent=(new Date().toLocaleTimeString()+' '+message+'\n'+micLog.textContent).slice(0,30000);}}
 if(androidWeb){
  window.__yakutKwsTrace=traceMic;
  window.__yakutKwsSpeaking=()=>Boolean(speaking||processingSpeech||yakutAudioPlaying||yakutVoice?.playing);
  window.__yakutKwsShouldListen=()=>Boolean(listenEnabled&&!hidden&&!document.hidden);
  window.__yakutKwsCommand=(command,confidence)=>{
   if(!listenEnabled||hidden||document.hidden)return;
   traceMic('Android yerel komut: '+command+' '+confidence.toFixed(2));
   if(command==='dur'||command==='sus'){
    if(yakutVoice?.paused)return;
    if(speaking||processingSpeech||yakutAudioPlaying||yakutVoice?.playing)pauseYakutAnswer();
    else if(phase==='walking'||phase==='greeting'||phase==='reacting')stopYakutAnswer();
   }else if(command==='devam_et'){
    if(yakutVoice?.paused)resumeYakutAnswer();
   }else if(command==='yakut'){
    if(speaking||processingSpeech||yakutVoice?.paused)stopYakutAnswer();
    yakutWakeUntil=Date.now()+12000;
    talk.textContent='🟢 Dinliyorum';
   }
  };
  const kwsScript=document.createElement('script');
  kwsScript.src=new URL('yakut-android-kws.js?v=31ec96bd',document.currentScript.src).href;
  kwsScript.async=true;
  kwsScript.onload=()=>{if(listenEnabled&&!hidden)window.__yakutKwsStart?.();};
  kwsScript.onerror=()=>traceMic('Android KWS dosyası yüklenemedi');
  document.head.appendChild(kwsScript);
 }
 if(!androidWeb&&!isDesktopWeb)talk.style.setProperty('display','none','important');
 function showDesktopTalk(label){if(!isDesktopWeb||hidden)return;talk.style.removeProperty('display');talk.hidden=false;if(label)talk.textContent=label;}
 function hideDesktopTalk(){if(!isDesktopWeb)return;talk.hidden=hidden;}
 function yakutDesktopAudioReady(){return Boolean(audioUnlocked||yakutVoice?.ready);}
 function desktopTalkStatus(){return !yakutDesktopAudioReady()||yakutDeferredSpeech?'🔊 Sesi Aç':'🟢 Dinliyorum';}
let THREE,model,mixer,face,clips={},current=null,ready=false,hidden=false,speaking=false,recognition=null,listenEnabled=true,micStarting=false,listenRetry=null;
let androidVoiceOnly=false;
let openingGreeted=false,openingSpoken=false,characterRendered=false;
let micFailureCount=0,micLastError='',micRestartAt=0;
let emptyRecognitionCount=0;
let processingSpeech=false;
let micStartTimer;
let yakutMicStream=null,yakutMicRequest=null,yakutUseDefaultMic=false,desktopAecFailures=0;
let lastUserUtterance='',lastUserUtteranceAt=0;
let yakutGreetingRequested=false;
let yakutFirstGreetingDone=false,yakutPageOfferPending=false,yakutOfferSpoken=false,yakutIsGreetingWalking=false,yakutPendingPageSpeech=false;
let yakutGreetingInProgress=false,yakutGreetingEndAt=0;
let yakutCurrentPrompt='',yakutLastOfferAt=0,yakutLastInputAt=0,yakutOpeningBow=false,yakutSpeechEndedAt=0,yakutPausedAt=0;
let yakutPendingDesktopOffer='',yakutEchoSeenDuringSpeech=false,yakutFlushDesktopRecognition=null,yakutDesktopLastOfferKind='';
let yakutRecentSpoken=[];
function recordYakutSpoken(text){
 const t=String(text||'').trim();
 if(!t)return;
 const now=Date.now();
 yakutRecentSpoken=yakutRecentSpoken.filter(item=>now-item.at<15000);
 yakutRecentSpoken.push({text:t,at:now});
}
function getYakutRecentSpeechText(){
 const now=Date.now();
 yakutRecentSpoken=yakutRecentSpoken.filter(item=>now-item.at<15000);
 const parts=yakutRecentSpoken.map(item=>item.text);
 if(yakutCurrentPrompt&&!parts.includes(yakutCurrentPrompt))parts.push(yakutCurrentPrompt);
 return parts.join(' ');
}
let phase='loading',posX=-280,targetX=0,walkTimer=0,phaseTime=0,turnRight=true,dialogTimer=0,normalScale=1,basePosition=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function show(text,ms=7000){}
function play(name,once=false,speed=1){if(!THREE||!clips[name])return false;
const next=clips[name];if(current===next&&next.isRunning()&&!once)return true;
if(current&&current!==next)current.fadeOut(.18);
next.reset().setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity).setEffectiveTimeScale(speed).setEffectiveWeight(1).fadeIn(.22).play();
next.clampWhenFinished=!!once;current=next;return true;
}
let audioUnlocked=false,yakutAudioPlaying=false,yakutVoiceGeneration=0,yakutGestureClock=0;
let yakutDeferredSpeech=null;
let yakutAddressPending=false;
let yakutVoiceRetryAt=0;
let yakutStartTimer;
function unlockYakutVoice(engine,timeout=isDesktopWeb?900:350){
 if(!engine)return Promise.resolve(false);
 if(engine.ready)return Promise.resolve(true);
 let p;
 try{p=Promise.resolve(engine.unlock()).catch(()=>false);}catch(_){p=Promise.resolve(false);}
 if(!isDesktopWeb)return p;
 let settled=false;
 p.then(ok=>{if(settled&&(ok||engine.ready)&&!audioUnlocked&&!hidden)onYakutSoundReady();});
 return Promise.race([
  p.then(ok=>{settled=true;return Boolean(ok||engine.ready);}),
  new Promise(resolve=>setTimeout(()=>{settled=true;resolve(Boolean(engine.ready));},timeout))
 ]);
}
function resumeYakutSound(){
 // Unlock in the original trusted click whenever the engine has loaded.
 const engine=yakutVoice;
 if(!engine){
  yakutVoiceReady.then(v=>{
   if(v&&!hidden){
    unlockYakutVoice(v).then(ok=>{if(ok)onYakutSoundReady();else{showDesktopTalk('🔊 Sesi Aç');talk.hidden=false;talk.textContent='🔊 Sesi Aç';}});
   }
  });
  return;
 }
 unlockYakutVoice(engine).then(ok=>{
  if(ok)onYakutSoundReady();
  else{showDesktopTalk('🔊 Sesi Aç');talk.hidden=false;talk.textContent='🔊 Sesi Aç';}
 });
}
function onYakutSoundReady(){
 audioUnlocked=true;
 if(isDesktopWeb&&listenEnabled&&!hidden&&recognition&&!micStarting&&!speaking&&!processingSpeech&&!yakutDeferredSpeech)talk.textContent='🟢 Dinliyorum';
 if(listenEnabled&&!hidden)hideDesktopTalk();
 if(!ready||hidden)return;
 yakutVoice?.preloadRecording(yakutPageSpeech('kurumsal'),8000);
 talk.hidden=false;
 if(yakutDeferredSpeech){
  const answer=yakutDeferredSpeech;yakutDeferredSpeech=null;
  speaking=false;yakutIsGreetingWalking=false;
  speak(...answer);return;
 }
 if(getYakutCurrentPage()==='index.html'&&(characterRendered||androidVoiceOnly)&&!yakutAddressPending&&!yakutPendingPageSpeech&&!yakutGreetingRequested&&!speaking&&!processingSpeech){
  yakutGreetingRequested=true;
  if(model&&Math.abs(posX-yakutAutoPlace())>12)moveTo(yakutAutoPlace());
  yakutGreetingInProgress=true;
  pendingSpeechGesture=findYakutGesture('greet_01');
  speak(welcome);return;
 }
 if(yakutAddressPending&&!speaking){
  yakutGreetingRequested=true;
  yakutAddressPending=false;
  react('agree',yakutContact.address,'center');return;
 }
 if(yakutPendingPageSpeech&&!speaking){yakutGreetingRequested=true;offerYakutPage();return;}
 if(!speaking&&!processingSpeech&&!yakutIsGreetingWalking)queueListen(0);
}
function beginYakutVisit(){
 if(!ready||hidden||!model)return;
 if(getYakutCurrentPage()==='kentsel-donusum.html'&&audioUnlocked){
  try{if(sessionStorage.getItem('yakutExplainMalik')==='1'){yakutExplainMalik();return}}catch(_){}
 }
 let alreadyGreeted=false;
 try{alreadyGreeted=!yakutFreshReload&&sessionStorage.getItem('yakutGreeted')==='1'}catch(_){}
 // No automatic welcome animation: microphone has priority on every visit.
 if(getYakutCurrentPage()==='index.html'&&!alreadyGreeted)queueListen(0);
 if(yakutPageOfferPending&&audioUnlocked&&!yakutOfferSpoken){offerYakutPage();return}
 if(!speaking&&!processingSpeech)queueListen(50);
}
function rememberYakutActivation(){try{sessionStorage.setItem('yakutActivated','1')}catch(_){}}
function restoreYakutActivation(){try{return sessionStorage.getItem('yakutActivated')==='1'}catch(_){return false}}
function handleYakutActivation(event){
 if(!event.isTrusted||navigator.userActivation?.isActive===false||hidden||talk.contains(event.target))return;
 if(isDesktopWeb&&audioUnlocked&&yakutVoice?.ready&&!yakutDeferredSpeech&&listenEnabled&&(recognition||micStarting))return;
 rememberYakutActivation();
 micFailureCount=0;emptyRecognitionCount=0;micRestartAt=0;
 listenEnabled=true;
 if(androidWeb)window.__yakutKwsStart?.();
 startSpeech();
 resumeYakutSound();
}
if(isDesktopWeb)document.addEventListener('pointerdown',handleYakutActivation,true);
if(isDesktopWeb)document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!hidden&&(speaking||yakutAudioPlaying||yakutVoice?.playing))stopYakutAnswer();},true);
document.addEventListener('click',handleYakutActivation,true);
document.addEventListener('keydown',handleYakutActivation,true);
function finishYakutSpeech(restartAfterGreeting=false){
 endStopCapture();
 yakutAudioPlaying=false;
 speaking=false;processingSpeech=false;yakutSpeechEndedAt=Date.now();
 micRestartAt=0;
 if(yakutGreetingInProgress){
  yakutGreetingInProgress=false;yakutGreetingEndAt=Date.now();
  targetX=posX;phase='idle';play('wait');
  listenEnabled=true;
 }
 // Do not automatically offer another narrated answer after finishing one reply.
 if(listenEnabled&&!hidden){
  if(isDesktopWeb){
   const hadEcho=yakutEchoSeenDuringSpeech;
   yakutPendingDesktopOffer='';
   yakutEchoSeenDuringSpeech=false;
   micRestartAt=0;
   emptyRecognitionCount=0;
   talk.textContent=desktopTalkStatus();
   if(hadEcho&&recognition){
    traceMic('Masaüstü: konuşma bitti, yankı tamponu temizleniyor');
    releaseYakutMic();
    queueListen(20);
    return;
   }
   if(!recognition&&!micStarting){
    traceMic('Masaüstü: konuşma bitti, dinleme anında açılıyor');
    startSpeech();
    return;
   }
   yakutFlushDesktopRecognition?.();
   traceMic('Masaüstü: konuşma bitti, kesintisiz dinleme aktif');
   return;
  }
  if(restartAfterGreeting){
   if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)){listenEnabled=true;micFailureCount=0;emptyRecognitionCount=0;}
   // Keep the mobile recognition session alive after the greeting.
   micRestartAt=0;
   talk.textContent=recognition&&!micStarting||persistentMic?'🟢 Dinliyorum':'🎤 Mikrofon açılıyor';
  }else if(recognition&&!micStarting)talk.textContent='🟢 Dinliyorum';
  queueListen(0);
 }
}
async function speak(text,{external=false}={}){
 const phrases=(Array.isArray(text)?text:[text]).map(value=>String(value||'').trim()).filter(Boolean);
 if(!phrases.length)return;
 const parts=external?phrases.map(prepareYakutSpokenText):phrases;
 const prompt=parts.join(' ');
 stopYakutAudioOutput();
 yakutCurrentPrompt=prompt;recordYakutSpoken(prompt);speaking=true;yakutAudioPlaying=false;
 yakutPendingDesktopOffer='';yakutEchoSeenDuringSpeech=false;
 const turn=++yakutVoiceGeneration;
 const greeting=prompt===welcome;
 let playbackAttempted=false;
 try{
  const voice=await yakutVoiceReady;
  if(turn!==yakutVoiceGeneration||hidden)return;
  if(!voice){console.warn('Yakut: Emel ses motoru yüklenemedi.');return;}
  if(!voice.ready&&isDesktopWeb){
   const unlocked=await unlockYakutVoice(voice,600);
   if(turn!==yakutVoiceGeneration||hidden)return;
   if(unlocked)audioUnlocked=true;
  }
  if(voice.ready&&isDesktopWeb&&!audioUnlocked)audioUnlocked=true;
  if(!voice.ready){
   yakutDeferredSpeech=[text,{external}];
   showDesktopTalk('🔊 Sesi Aç');
   talk.hidden=false;talk.textContent='🔊 Sesi Aç';
   return;
  }
  queueListen(0);
  playbackAttempted=true;
  const offerCampaign=greeting&&Boolean(campaignOffer);
  if(offerCampaign)voice.preloadRecording(campaignOffer,8000);
  let ok=await voice.speak(parts,{recordedOnly:!external,mp3Only:offerCampaign||parts[0]===campaignDetails[0]});
  if(turn!==yakutVoiceGeneration)return;
  if(ok&&offerCampaign){
   campaignPending=true;
   yakutDesktopLastOfferKind='campaign';
   yakutLastOfferAt=Date.now();
   yakutCurrentPrompt=campaignOffer;recordYakutSpoken(campaignOffer);
   for(const phrase of campaignDetails)voice.preloadRecording(phrase,8000);
   ok=await voice.speak([campaignOffer],{recordedOnly:true,mp3Only:true});
   if(turn===yakutVoiceGeneration&&!ok)campaignPending=false;
  }
  if(turn!==yakutVoiceGeneration)return;
  if(ok&&greeting){
   try{sessionStorage.setItem('yakutGreeted','1')}catch(_){}
  }else if(!ok&&greeting){yakutGreetingRequested=false;}
 }catch(error){console.warn('Yakut Emel ses:',error);}
 finally{if(turn===yakutVoiceGeneration)finishYakutSpeech(greeting&&playbackAttempted);}
}

function yakutChatEndpoint(){
 const endpoint=document.querySelector('meta[name="yakut-chat-endpoint"]')?.content;
 return endpoint||window.yakutChatServiceUrl||'https://kumtas-yakut-chat.simgereklam.workers.dev/chat';
}
async function ensureYakutAudio(){return Boolean(yakutVoice?.ready);}
function positionStage(){stage.style.transform='translate3d('+Math.round(posX)+'px,0,0)'}

// Prefer the requested page edge; use visible text rectangles to avoid covering content.
const yakutLeftPages=new Set(['kentsel-donusum.html','hizmetlerimiz.html','malzeme-listesi.html','kurumsal.html']);
let yakutPlacementTimer;
function yakutAutoPlace(){
 const preferred=yakutLeftPages.has(getYakutCurrentPage())?0:1;
 const vw=innerWidth,vh=innerHeight;
 const rects=[];
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let n;
 while((n=walker.nextNode())){
  if(!n.textContent.trim())continue;
  const e=n.parentElement;
  if(!e||e.closest('#yakut-v9,#yakut-v9-ui,#yakut-help-guide,script,style,noscript,svg,[hidden]'))continue;
  const st=getComputedStyle(e);
  if(st.visibility==='hidden'||st.display==='none'||st.opacity==='0')continue;
  const range=document.createRange();range.selectNodeContents(n);
  for(const q of range.getClientRects())if(q.width&&q.height&&q.bottom>0&&q.top<vh)rects.push(q);
 }
 for(const e of document.querySelectorAll('input,textarea,select,button,a[aria-label],.hero-company-logo,.brand-company')){
  if(e.closest('#yakut-v9-ui,#yakut-help-guide'))continue;
  const q=e.getBoundingClientRect();if(q.width&&q.height&&q.bottom>0&&q.top<vh)rects.push(q);
 }
 stage.style.width='';stage.style.height='';
 const w=stage.offsetWidth,h=stage.offsetHeight;
 let best=null;
 for(const scale of [1]){
  for(const side of [preferred,1-preferred]){
   const sw=w,sh=h,x=side?Math.max(0,vw-sw-16):0;
   const box={left:x+sw*.23,right:x+sw*.77,top:vh-90-sh+sh*.08,bottom:vh-90-sh*.04};
   let overlap=0;for(const q of rects)overlap+=Math.max(0,Math.min(box.right,q.right)-Math.max(box.left,q.left))*Math.max(0,Math.min(box.bottom,q.bottom)-Math.max(box.top,q.top));
   const score=overlap+((1-scale)*180)+(side===preferred?0:100);
   if(!best||score<best.score)best={score,scale,side,sw,sh};
   if(overlap===0&&side===preferred&&scale===1)break;
  }
 }
 if(!best)return 0;
 stage.style.width='';stage.style.height='';
 return best.side?Math.max(0,vw-stage.offsetWidth-16):0;
}
function scheduleYakutPlacement(){clearTimeout(yakutPlacementTimer);yakutPlacementTimer=setTimeout(()=>{if(!model||hidden||phase==='walking')return;posX=targetX=yakutAutoPlace();positionStage();},180);}
window.addEventListener('scroll',scheduleYakutPlacement,{passive:true});
window.addEventListener('resize',scheduleYakutPlacement);

function leftGreetingX(){return 0}
function yakutRightX(){return Math.max(0,innerWidth-stage.offsetWidth)}
function centerAnswerX(){return Math.max(0,(innerWidth-stage.offsetWidth)/2)}
function finishYakutGreetingWalk(){
 yakutIsGreetingWalking=false;yakutGreetingInProgress=true;phase='greeting';if(model)model.rotation.y=0;
 const bow=findYakutGesture('bow');
 if(bow&&clips[bow]){yakutOpeningBow=true;play(bow,true)}
 else completeYakutOpening();
}
function completeYakutOpening(){
 yakutOpeningBow=false;
 try{sessionStorage.setItem('yakutGreeted','1');sessionStorage.setItem('yakutVisited','1')}catch(_){}
 phase='idle';play('wait');
 speak(welcome);
}
function moveTo(x){if(!model)return;targetX=Math.max(0,Math.min(x,innerWidth-stage.offsetWidth));if(!reduced&&Math.abs(targetX-posX)>1){phase='walking';turnRight=targetX>posX;model.rotation.y=turnRight?Math.PI/2:-Math.PI/2;const gait=Object.keys(clips).find(n=>/^(walk|walk_\d+|walking)$/i.test(n))||Object.keys(clips).find(n=>/walk|yürü/i.test(n));if(gait)play(gait,false,1);else{targetX=posX;phase='idle';play('wait')}}else{posX=targetX;positionStage();phase='idle';play('wait')}}
let pendingSpeechGesture=null;
function findYakutGesture(preferred){
 if(preferred==='bow')return Object.keys(clips).find(n=>/^(to[ _-]?bow|bow|bow_\d+|bowing|respect|selam_eğil)$/i.test(n))||Object.keys(clips).find(n=>/bow|eğil|saygı/i.test(n))||null;
 return clips[preferred]?preferred:(clips.agree?'agree':'wait');
}
function react(clip,text,placement='left',options){
 if(!ready)return;
 if(model){
  if(phase==='walking'){targetX=posX;phase='idle';play('wait');walkTimer=0;}
  model.rotation.y=0;
 }
 phaseTime=0;
 pendingSpeechGesture=null;
 speak(text,options);
}
const yakutDistrictPages={'bağcılar':'bagcilar','bahçelievler':'bahcelievler','bakırköy':'bakirkoy','güngören':'gungoren','avcılar':'avcilar','esenler':'esenler','küçükçekmece':'kucukcekmece','zeytinburnu':'zeytinburnu','yenibosna':'yenibosna'};
const yakutPages={
 'imar-plani.html':['İmar Planı','imar planı soru cevap','imar planları','imar','imarı','imar planını'],
 'malzeme-listesi.html':['Malzemeler','malzemeleri','malzemelerimiz','malzeme listesi','malzeme ve marka listesi','kullanılan malzemeler'],
 'index.html':['Ana Sayfa','anasayfa','eve dön','başlangıç','başlangıca'],
 'kurumsal.html':['Kurumsal','kurumsalı','hakkımızda','şirket bilgileri',...(/Android/i.test(navigator.userAgent)?['kurumsallar']:[])],
 'kentsel-donusum.html':['Kentsel Dönüşüm','kentsel dönüşümü','dönüşüm','dönüşümü'],
 'hizmetlerimiz.html':['Hizmetlerimiz','hizmetler','hizmetleri','hizmetlerinizi'],
 'projelerimiz.html':['Projelerimiz','projeler','projeleri','projelerinizi','referanslar',...(/Android/i.test(navigator.userAgent)?['projeleri']:[])],
 'bolgeler.html':['Bölgeler','bölgeleri'],
 'bolgelerimiz.html':['Bölgelerimiz','hizmet bölgeleri'],
 'sss.html':['Sık Sorulan Sorular','sss','s s s','sorular','sıkça sorulan sorular'],
 'iletisim.html':['İletişim','iletişimi','ücretsiz keşif al','ücretsiz keşif','keşif almak istiyorum'],
 'basvuru.html':['Başvuru','ücretsiz başvuru'],
 ...Object.fromEntries(Object.entries(yakutDistrictPages).map(([name,slug])=>[
  slug+'-kentsel-donusum.html',[name+' Kentsel Dönüşüm',name]
 ]))
};
function yakutPageName(path){
 return yakutPages[path]?.[0]||document.querySelector('h1')?.textContent.trim()||'açık';
}
const yakutDesktopPageAliases={
 'imar-plani.html':['imar plan','imar durumu','imar planları sayfası','imar soru cevap','imar planına','imar planını','imar planlarına','imara','imar pilanı','imar pilan'],
 'malzeme-listesi.html':['malzeme','malzemelere','malzeme listesine','malzeme listesini','markalar','markalara','marka listesi','markalarımız','malzemeler sayfası'],
 'index.html':['ana menü','giriş','giriş sayfası','başa dön','başa','ilk sayfa','baş sayfa','ana sayfaya','ana sayfayı','anasayfaya','anasayfayı'],
 'kurumsal.html':['kurumsala','kurumsallar','kurum sal','kurum sağ','hakkınızda','biz kimiz','şirketimiz','şirket','firma','kumtaş','kumtaş inşaat'],
 'kentsel-donusum.html':['kentsel','kentsel dönüş','kentsel dönüşüme','kentsel dönüşümde','dönüşüme','bina yenileme','dönüşüm süreci','süreç','aşamalar'],
 'hizmetlerimiz.html':['hizmet','hizmetlerimize','hizmetlerimizi','hizmetlere','hizmetleriniz','servisler'],
 'projelerimiz.html':['proje','projelerimize','projelerimizi','projelere','referans','referanslara','referanslarımız','örnek projeler','çalışmalar','çalışmalarınız','yaptığınız binalar'],
 'bolgeler.html':['bölge','bölgelere','bölgelerimize','ilçeler','ilçelere','ilçelerimiz','hizmet bölgelerimiz'],
 'bolgelerimiz.html':['bölgelerimize','bölgelerimizi'],
 'sss.html':['soru cevap','merak edilenler','se se se','sesese','es es es','eseses','eses','sık sorular','sık sorulan','sık sorulanlar','sıkça sorulan','sorulara','soruları'],
 'iletisim.html':['iletişime','iletişim sayfası','irtibat','bize ulaş','bize ulaşın','ulaşım','keşif','keşif al','adres sayfası','telefon sayfası'],
 'basvuru.html':['başvur','başvuruya','başvuruyu','başvuru formu','form','ön değerlendirme','teklif al','keşif formu'],
 'bagcilar-kentsel-donusum.html':['bagcilar','bağcı lar','bağcılara'],
 'bahcelievler-kentsel-donusum.html':['bahcelievler','bahçeli evler','bahçelievlere','bahçeli evlere'],
 'bakirkoy-kentsel-donusum.html':['bakirkoy','bakır köy','bakırköye','bakır köye'],
 'gungoren-kentsel-donusum.html':['gungoren','gün gören','güngörene','gün görene'],
 'avcilar-kentsel-donusum.html':['avcilar','avcı lar','avcılara'],
 'esenler-kentsel-donusum.html':['esen ler','esenlere'],
 'kucukcekmece-kentsel-donusum.html':['kucukcekmece','küçük çekmece','küçükçekmeceye','küçük çekmeceye'],
 'zeytinburnu-kentsel-donusum.html':['zeytin burnu','zeytinburnuna','zeytin burnuna'],
 'yenibosna-kentsel-donusum.html':['yeni bosna','yenibosnaya','yeni bosnaya']
};
const yakutDesktopPageSuffixes=['a','e','ya','ye','ı','i','yı','yi','u','ü','yu','yü','na','ne','nı','ni','nu','nü'];
function yakutPageCommand(command){
 const raw=normalizeYakutCommand(command);
 const hasAction=isDesktopWeb
  ?/(?:^| )(?:aç|açar|açabilir|açsana|göster|gösterir|göstersene|git|gidelim|dön|geç|geçelim|götür|gir|girelim|bak|bakalım|getir|yönlendir|sayfa|sayfaya|sayfasına|sayfasını|sayfayı|kısmına|kısmını|bölümüne|bölümünü|menüsüne|menüsünü)(?: |$)/.test(raw)
  :/(?:^| )(?:aç|açar|açabilir|göster|gösterir|git|gidelim|dön|geç|götür|yönlendir|sayfa|sayfaya|sayfasına|sayfasını|sayfayı)(?: |$)/.test(raw);
 if(isDesktopWeb&&/(?:^| )(?:nedir|ne demek|nasıl|ne kadar|kaç|hangi|neden|niye|kim|kimdir|hakkında|anlat|anlatır|bilgi ver|özetle|ücretli|ücretsiz mi|paralı|var mı|kuruldu|marka|markası|fiyat|taksit|hibe|kredi|kira)(?: |$)/.test(raw)&&!/(?:sayfasını|sayfasına|sayfayı|sayfaya)\s+(?:aç|git|göster|geç|götür)/.test(raw))return null;
 const removeWords=isDesktopWeb
  ?['sayfasını','sayfasına','sayfası','sayfayı','sayfaya','sayfa','sayfalarına','sayfalara','sayfalar','kısmına','kısmını','bölümüne','bölümünü','menüsüne','menüsünü','açar mısınız','açar mısın','açabilir misiniz','açabilir misin','açsana','açar','aç','gösterir misin','gösterir misiniz','göstersene','göster','görmek istiyorum','gidelim','geçelim','girelim','bakalım','getir','dön','git','geç','gir','bak','götür','yönlendir','lütfen','istiyorum']
  :['sayfasını','sayfasına','sayfası','sayfayı','sayfaya','sayfa','sayfalarına','sayfalara','sayfalar','açar mısınız','açar mısın','açabilir misiniz','açabilir misin','açar','aç','gösterir misin','gösterir misiniz','göster','gidelim','dön','git','geç','götür','yönlendir','lütfen','istiyorum'];
 let words=' '+raw.replace(/^(?:(?:yakut|asistan|lütfen|hadi|hemen|beni|bizi|bana|bize) )+/,'')+' ';
 for(const phrase of removeWords)words=words.split(' '+phrase+' ').join(' ');
 words=words.replace(/\s+/g,' ').trim();
 if(!words)return null;
 const pageMap=isDesktopWeb
  ?Object.fromEntries(Object.entries(yakutPages).map(([path,names])=>[path,[...names,...(yakutDesktopPageAliases[path]||[])]]))
  :yakutPages;
 const suffixes=isDesktopWeb?yakutDesktopPageSuffixes:['a','e','ya','ye','ı','i','yı','yi'];
 const matchesLabel=(w,label)=>w===label||suffixes.some(suffix=>w===label+suffix||w===label+' '+suffix);
 // Exact page names (and Turkish directional/accusative suffixes on desktop) work without an action verb.
 if(!hasAction&&!Object.values(pageMap).some(names=>names.some(n=>{
  const label=normalizeYakutCommand(n);
  return isDesktopWeb?matchesLabel(words,label):label===words;
 })))return null;
 const entries=Object.entries(pageMap).sort((a,b)=>Math.max(...b[1].map(n=>n.length))-Math.max(...a[1].map(n=>n.length)));
 for(const [path,names] of entries){
  for(const name of names){
   const label=normalizeYakutCommand(name);
   if(matchesLabel(words,label))return path;
  }
 }
 return null;
}
function pickDesktopPageCommand(result){
 if(!isDesktopWeb||!result)return '';
 for(const alt of Array.from(result)){
  const raw=String(alt?.transcript||'').trim();
  if(!raw)continue;
  const clean=stripDesktopEchoPrefix(raw);
  if(isYakutHomeCommand(clean)||yakutPageCommand(clean))return clean;
 }
 return '';
}
function isDesktopExplicitPageAction(text){
 const raw=normalizeYakutCommand(text);
 return Boolean(raw&&(isYakutHomeCommand(raw)||yakutPageCommand(raw))&&/(?:^| )(?:aç|açar|açabilir|açsana|göster|gösterir|göstersene|git|gidelim|dön|geç|geçelim|götür|gir|girelim|bak|bakalım|getir|yönlendir|sayfasını|sayfasına|sayfayı|sayfaya)(?: |$)/.test(raw));
}
function navigateFromRecognition(transcript){
 const command=normalizeYakutCommand(transcript);
 const destination=isYakutHomeCommand(command)?'index.html':yakutPageCommand(command);
 if(!destination)return false;
 releaseYakutMic();
 openYakutPage(destination);
 return true;
}
function normalizeYakutCommand(message){
 return String(message||'').toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü0-9\s]/gi,' ').replace(/\s+/g,' ').trim();
}
function isYakutOwnVoice(text){
 const heard=normalizeYakutCommand(text);
 const own=normalizeYakutCommand(isDesktopWeb?getYakutRecentSpeechText():yakutCurrentPrompt);
 if(!heard||!own)return false;
 if(/^(?:dur|durr|durun|sus|süs|şus|suz|susun|bekle|yeter|kes|devam|devam et)$/.test(heard))return own.split(/\s+/).join(' ').includes(' '+heard+' ')||own===heard||own.startsWith(heard+' ')||own.endsWith(' '+heard);
 const heardWords=heard.split(' ').filter(Boolean);
 const activelySpeaking=speaking||yakutAudioPlaying||Boolean(yakutVoice?.playing);
 const recentOwn=activelySpeaking||(isDesktopWeb&&yakutSpeechEndedAt>0&&Date.now()-yakutSpeechEndedAt<2400);
 if(isDesktopWeb&&!recentOwn&&heard!==own&&heardWords.length<3)return false;
 if(isDesktopWeb&&!activelySpeaking&&heardWords.length<3){
  if(isYakutDesktopExactOfferReply(heard)||yakutOfferRejectRe.test(normalizeYakutOfferReply(heard)))return false;
  if((' '+own+' ').includes(' '+heard+' '))return true;
  if(recentOwn&&heard.length>=4&&own.includes(heard)&&!isYakutDesktopOfferReply(heard,true))return true;
  return false;
 }
 if(own.includes(heard)||heard.includes(own))return true;
 const words=heardWords.filter(word=>word.length>2);
 if(words.length<3)return false;
 const ownWords=new Set(own.split(' '));
 return words.filter(word=>ownWords.has(word)).length/words.length>=(isDesktopWeb?0.68:0.75);
}
function stripDesktopEchoPrefix(text){
 if(!isDesktopWeb)return text;
 const heard=normalizeYakutCommand(text);
 const own=normalizeYakutCommand(getYakutRecentSpeechText());
 if(!heard||!own)return heard;
 const activelyOrRecent=speaking||yakutAudioPlaying||Boolean(yakutVoice?.playing)||(yakutSpeechEndedAt>0&&Date.now()-yakutSpeechEndedAt<2600);
 if(!activelyOrRecent)return heard;
 if(isYakutHomeCommand(heard)||yakutPageCommand(heard)||isYakutDesktopExactOfferReply(heard))return heard;
 const words=heard.split(' ').filter(Boolean);
 if(words.length<2)return heard;
 const ownSet=new Set(own.split(' ').filter(Boolean));
 let cut=0;
 while(cut<words.length-1&&ownSet.has(words[cut]))cut++;
 if(cut===0)return heard;
 const prefix=words.slice(0,cut);
 const tail=words.slice(cut).join(' ');
 if(!tail)return heard;
 if(prefix.at(-1)==='bilgi'&&/^(?:ver|verir|verebilir|verebilirim)$/.test(tail))return heard;
 if(cut>=2||(cut===1&&prefix[0].length>3&&(' '+own+' ').includes(' '+prefix[0]+' '))){
  if(cut>=2||(' '+own+' ').includes(' '+prefix.join(' ')+' '))return tail;
 }
 return heard;
}
function isYakutStopCommand(command){
 return /^(?:(?:yakut|asistan|lütfen|hey|ya) )*(?:dur(?:un|sana)?|sus(?:un|sana)?|konuşma|konuşmayı (?:kes|durdur)|kes|yeter|bu kadar yeter|bekle|bir dakika(?: bekle)?|bi dakika|bir saniye(?: bekle)?|bi saniye|beni dinle|sessiz ol)(?: (?:lütfen|yakut|artık|ya))*$/.test(command);
}
function isYakutResumeCommand(t){return /^(?:(?:yakut|asistan|lütfen|hadi) )*(?:devam et|devam|kaldığın yerden devam et)(?: (?:lütfen|yakut|artık))*$/.test(t);}
function isYakutStopResult(result,answerInProgress){
 return Array.from(result).some(a=>{
  const t=normalizeYakutCommand(a.transcript);
  if(isYakutStopCommand(t))return true;
  return /^(?:(?:yakut|asistan|tamam|lütfen|hey|ya|bir|bi) )*(?:su[sş]+|sü[sş]+|suz|şus|dur+|susar mısın|susabilir misin)(?: (?:artık|lütfen|yakut|ya))*$/.test(t);
 });
}
// Android and desktop: recognize short commands at the end of an echo transcript.
const yakutAndroidBargeIn=/Android/i.test(navigator.userAgent)||!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
let yakutAndroidLastControl='',yakutAndroidLastControlAt=0;
function dispatchYakutAndroidBargeIn(results){
 if(!yakutAndroidBargeIn||!yakutVoice||!results.length)return false;
 const paused=Boolean(yakutVoice.paused);
 const active=paused||Boolean(yakutAudioPlaying||yakutVoice.playing);
 if(!active)return false;
 for(const result of results){
  for(const alt of Array.from(result)){
   const heard=normalizeYakutCommand(alt.transcript);
   if(!heard)continue;
   const words=heard.split(' ');
   const tail=words.slice(-3).join(' ');
   const stop=/^(?:sus|dur|bekle|sus lütfen|dur lütfen|yakut sus|yakut dur)$/.test(tail)
     || /(?:^| )(?:sus|dur)$/.test(heard);
   const resume=/(?:^| )devam et$/.test(heard);
   if(!stop&&!resume)continue;
   const command=stop?'stop':'resume';
   if(command==='stop'&&paused)return true;
   if(command==='resume'&&!paused)return true;
   // Avoid the assistant triggering itself when its scripted speech contains
   // the same command. Exact full echo is not a user interruption.
   if(isYakutOwnVoice(heard))continue;
   const now=Date.now();
   // State guards above already make repeated pause/resume idempotent.
   yakutAndroidLastControl=command;yakutAndroidLastControlAt=now;
   if(stop)pauseYakutAnswer();else resumeYakutAnswer();
   traceMic('Android araya girme: '+command);
   return true;
  }
 }
 return false;
}
function dispatchYakutControl(results){
 if(results.some(r=>isYakutStopResult(r,true))){
  if(yakutVoice?.paused)return true;
  if((phase==='walking'||phase==='reacting'||phase==='greeting')&&!speaking&&!processingSpeech&&!yakutAudioPlaying&&!yakutVoice?.playing)stopYakutAnswer();
  else if(!yakutVoice?.paused&&(speaking||processingSpeech||yakutAudioPlaying||yakutVoice?.playing))pauseYakutAnswer();
  return true;
 }
 if(results.some(r=>Array.from(r).some(a=>isYakutResumeCommand(normalizeYakutCommand(a.transcript))))){
  if(yakutVoice?.paused)resumeYakutAnswer();
  return true;
 }
 return false;
}
function isYakutRepeatedUtterance(text,speechStartedAt){
 const command=normalizeYakutCommand(text)
  .replace(/^(?:(?:yakut|asistan|lütfen) )+/,'').replace(/ lütfen$/,'');
 if(!command||isYakutStopResult([{transcript:command}],true)||isYakutResumeCommand(command))return false;
 const now=Date.now();
 // A late recognition result is still the same turn, even in a new session.
 if(isDesktopWeb){
  if(command===lastUserUtterance&&(
    (speechStartedAt>0&&speechStartedAt<=lastUserUtteranceAt)||
    now-lastUserUtteranceAt<1800))return true;
 }else if(command===lastUserUtterance&&(
   speechStartedAt<=Math.max(lastUserUtteranceAt,yakutSpeechEndedAt)||
   now-lastUserUtteranceAt<7000||now-yakutSpeechEndedAt<2500))return true;
 lastUserUtterance=command;lastUserUtteranceAt=now;
 return false;
}
function getYakutCurrentPage(){
 const path=location.pathname.split('/').filter(Boolean).pop()||'index.html';
 try{return decodeURIComponent(path).toLowerCase()}catch(_){return path.toLowerCase()}
}
function isYakutHomeCommand(message){
 const t=normalizeYakutCommand(message);
 return /^(?:(?:yakut|asistan|lütfen|beni|bizi|hemen|hadi)\s+)*(?:ana\s*sayfa(?:ya|yı)?|anasayfa(?:ya|yı)?|ana\s*sayfayı\s*aç|ana\s*sayfaya\s*(?:git|dön|geç)|eve\s*dön)(?:\s+(?:aç|git|dön|geç|götür|lütfen|istiyorum))?$/.test(t);
}
function yakutWantsCompanyInfo(command){
 const topic=command.replace(/^(?:(?:yakut|asistan|lütfen) )+/, '');
 if(/(?:sayfasını|sayfasına|sayfayı|sayfaya) (?:aç|göster|git|geç)|internette|webde|araştır|hakkındaki yorum/.test(topic))return false;
 if(/(?:ku[mn] ?taş|şirket|firmamız|firmanız|hakkımızda)/.test(topic)&&
    /(?:hakkında|bilgi|anlat|tanıt|ne iş|neler yap|kimdir|nedir)/.test(topic))return true;
 return /^(?:hakkımızda|şirket bilgileri(?:ni)?|firma bilgileri(?:ni)?)(?: (?:ver|anlat|istiyorum|verir misin|verebilir misin|almak istiyorum|lütfen))*$/.test(topic);
}
function stopYakutAudioOutput(){yakutVoice?.stop();}
function cancelYakutSpeech(){
 endStopCapture();
 stopYakutAudioOutput();
 yakutChatController?.abort();
 yakutChatController=null;
 ++yakutVoiceGeneration;yakutAudioPlaying=false;yakutDeferredSpeech=null;yakutPausedAt=0;
 yakutPendingDesktopOffer='';yakutEchoSeenDuringSpeech=false;
 pendingSpeechGesture=null;speaking=false;processingSpeech=false;
}
function pauseYakutAnswer(){
 if(yakutVoice?.pause()){yakutPausedAt=Date.now();yakutAudioPlaying=false;speaking=false;processingSpeech=false;if(isDesktopWeb)talk.textContent=desktopTalkStatus();targetX=posX;phase='idle';play('wait');micRestartAt=0;queueListen(0);return;}
 if(!yakutVoice?.paused)stopYakutAnswer();
}
function resumeYakutAnswer(){if(!yakutVoice?.paused)return false;yakutPausedAt=0;speaking=true;processingSpeech=false;if(yakutAndroidBargeIn||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent))yakutAudioPlaying=true;yakutVoice.resume();micRestartAt=0;queueListen(isDesktopWeb?40:120);return true;}
function stopYakutAnswer(){
 // "Dur" also stops walking, even when Yakut is not speaking.
 if(phase==='walking'){targetX=posX;phase='idle';walkTimer=0;if(model)model.rotation.y=0;play('wait');}
 yakutAddressPending=false;
 if(!speaking&&!processingSpeech){
  yakutScenario=null;yakutWeatherPending='';
 }
 yakutPageOfferPending=false;
 cancelYakutSpeech();
 if(phase==='reacting'||phase==='greeting'){phase='idle';play('wait')}
 finishYakutSpeech();
}
function collectYakutPageSpeech(){
 const root=document.querySelector('main')||document.body;
 const pieces=[],seen=new Set();
 for(const el of root.querySelectorAll('h1,h2,h3,h4,p,li,dt,dd')){
  if(el.closest('header,nav,footer,aside,form,button,#yakut-v9,#yakut-v9-ui,.cta,.breadcrumbs'))continue;
  if(el.closest('p,li,dt,dd')!==null&&el.closest('p,li,dt,dd')!==el)continue;
  if(el.closest('[hidden],[aria-hidden="true"]'))continue;
  const text=(el.textContent||'').replace(/\s+/g,' ').trim();
  if(text.length<12||seen.has(text)||/(çerez|cookie|tüm hakları saklıdır|whatsapp|iletişime geçin)/i.test(text))continue;
  if(/^(h1|h2|h3|h4)$/i.test(el.tagName) && text.length>135)continue;
  seen.add(text);pieces.push(text);
 }
 const summary=[];let length=0;
 for(const text of pieces){
  const sentence=/[.!?…:;]$/.test(text)?text:text+'.';
  if(length+sentence.length>1450)continue;
  summary.push(sentence);length+=sentence.length+1;
  if(summary.length===10)break;
 }
 return summary.join(' ');
}
function yakutPageIntro(path){
 return path==='index.html'?'Ana sayfadayız.':yakutPageName(path)+' sayfasındayız.';
}
function prepareYakutPageOffer(){
 if(!Object.hasOwn(yakutPages,getYakutCurrentPage()))return;
 yakutPageOfferPending=true;yakutOfferSpoken=false;
 if(ready&&audioUnlocked&&!speaking)offerYakutPage();
}
function offerYakutPage(){
 if(!ready||!yakutPageOfferPending||yakutOfferSpoken||speaking||yakutIsGreetingWalking||!audioUnlocked)return;
 yakutOfferSpoken=true;
 campaignPending=false;
 yakutDesktopLastOfferKind='page';
 const page=getYakutCurrentPage();
 // Prepare only this page's existing recording while the offer is being spoken.
 const pageAnswer=yakutPageSpeech(page.replace(/\.html$/,''));
 if(pageAnswer)yakutVoice?.preloadRecording(pageAnswer,8000);
 if(yakutPendingPageSpeech){
  yakutPendingPageSpeech=false;
 }
 const topics={
  'index.html':'Size Kumtaş İnşaat hakkında bilgi vermemi ister misiniz?',
  'kurumsal.html':'',
  'kentsel-donusum.html':'Size kentsel dönüşüm hakkında bilgi vermemi ister misiniz?',
  'hizmetlerimiz.html':'Size hizmetlerimiz hakkında bilgi vermemi ister misiniz?',
  'projelerimiz.html':'Size projelerimiz hakkında bilgi vermemi ister misiniz?',
  'bolgeler.html':'Size hizmet verdiğimiz bölgeler hakkında bilgi vermemi ister misiniz?',
  'bolgelerimiz.html':'Size hizmet bölgelerimiz hakkında bilgi vermemi ister misiniz?',
  'sss.html':'Size sık sorulan sorular hakkında bilgi vermemi ister misiniz?',
  'imar-plani.html':'Size imar planları hakkında bilgi vermemi ister misiniz?',
  'malzeme-listesi.html':'Size kullandığımız malzemeler hakkında bilgi vermemi ister misiniz?',
  'iletisim.html':'Size iletişim bilgilerimizi vermemi ister misiniz?',
  'basvuru.html':'Size başvuru süreci hakkında bilgi vermemi ister misiniz?'
 };
 const offer=page==='index.html'?[yakutPageIntro(page),topics[page]]:['Size sayfa hakkında bilgi vermemi ister misiniz?'];
 yakutLastOfferAt=Date.now();
 react('agree',offer,'left');
}
function yakutOfferWaiting(){
 return campaignPending||Boolean(yakutPageOfferPending&&yakutOfferSpoken);
}
function normalizeYakutOfferReply(text){
 return normalizeYakutCommand(text).replace(/^(?:(?:yakut|asistan|lütfen)\s+)+/,'').replace(/\s+lütfen$/,'').trim();
}
const yakutOfferRejectRe=/^(?:olmaz|verme|anlatma|hayır verme|hayır anlatma|hayır olmaz|hayır|hayır istemiyorum|hayır istemem|istemiyorum|istemiyorum teşekkürler|gerek yok|şimdilik hayır|sonra|daha sonra|şimdi değil|hayır teşekkürler|istemem|yok teşekkürler|hayır sağ ol|hayır gerek yok|yok istemiyorum|şimdilik gerek yok)$/;
const yakutDesktopOfferExactRe=/^(?:(?:evet|ver|anlat|istiyorum|isterim|dinliyorum|dinliyom|başla|tamam|olur|peki|tabii|hadi|buyur|aynen|devam)(?: (?:evet|ver|anlat|istiyorum|isterim|dinliyorum|dinliyom|başla|tamam|olur|peki|tabii|hadi|buyur|aynen|devam))*|(?:evet|olur|tabii|peki|tamam|hadi|buyur|aynen|dinliyorum|dinliyom|lütfen|bi|bir)\s+(?:ver|verin|verir misin|verebilir misin|anlat|anlatın|anlatsana|anlatır mısın|anlatabilir misin|anlatabilirsin|başla|başlayın|başlayabilirsin|başlayalım|bilgi ver|bilgi verin|detay ver|detay anlat|söyle|açıkla|özetle|oku|devam|devam et|istiyorum|isterim|dinliyorum)(?:\s+bakalım)?|verin|verir misin|verebilir misin|ver bakalım|ver bi|ver bir|ver istiyorum|bilgi ver|bilgi verin|bilgi verir misin|bilgi ver bakalım|bilgi vermeni istiyorum|bilgi alayım|bilgi almak istiyorum|bilgi almak isterim|bilgi almak isteriz|bilgi istiyorum|bilgileri anlat|bilgilendir|bilgilendir beni|detay ver|detay anlat|detayları anlat|anlatın|anlatsana|anlat bakalım|anlatır mısın|anlatabilir misin|anlatabilirsin|anlatmaya başla|anlatmanı istiyorum|sayfayı anlat|burayı anlat|kampanyayı anlat|ne var bu sayfada|dinliyoruz|seni dinliyorum|sizi dinliyorum|dinliyorum seni|dinliyorum bilgi ver|dinlemedeyim|dinlemek istiyorum|başlayın|başlayabilirsin|başla bakalım|başlayalım|başlat|devam et|devam edebilirsin|isteriz|istiyoruz|evet isteriz|evet istiyoruz|isteriz ver|tamamdır|olur tabii|olabilir|tabii ki|tabii ki isterim|elbette|buyurun|hadi bakalım|söyle|söyle bakalım|açıkla|açıklar mısın|özetle|oku|memnun olurum|memnuniyetle|gönder|gelsin)$/;
const yakutDesktopOfferFuzzyRe=/^(?:(?:(?:evet|tamam|olur|tabii|peki|hadi|buyur|bi|bir)\s+)?(?:var|ber|wer|verr|verdi|verir|vereyim|verelim|veriyor|mer|per|fer|der|ser|vel|bel|ver ya|ver hadi)|var|ber|wer|verr|verdi|verir|verdim|vereyim|verelim|veriyor|mer|per|fer|der|ser|vel|bel|var var|ber ber|wer wer|evett|ebet|hevet|hıhı|hı hı|ıhı|he|ha|eh|hı|ve|bilgi|sayfayı|sayfa bilgisi|anlatı|anlatır|anlatt|anlatırsın|anlatsın|dinliyor|dinliyo|dinliyon|dinliyordum|dinlerim|dinle|başlar|başladı|başlasın)$/;
function isDesktopOfferEchoWindow(){
 return isDesktopWeb&&(speaking||yakutAudioPlaying||Boolean(yakutVoice?.playing)||(yakutSpeechEndedAt>0&&Date.now()-yakutSpeechEndedAt<180));
}
function isYakutDesktopExactOfferReply(text){
 const n=normalizeYakutOfferReply(text);
 return Boolean(n)&&yakutDesktopOfferExactRe.test(n);
}
function isYakutDesktopOfferReply(text,allowFuzzy=false){
 const n=normalizeYakutOfferReply(text);
 if(!n||yakutOfferRejectRe.test(n))return false;
 if(yakutDesktopOfferExactRe.test(n))return true;
 return Boolean(allowFuzzy&&yakutDesktopOfferFuzzyRe.test(n));
}
function stripYakutOfferEchoTail(heard,allowFuzzy=false){
 const prompt=normalizeYakutCommand(isDesktopWeb?getYakutRecentSpeechText():yakutCurrentPrompt);
 const tailRe=isDesktopWeb
  ?/^(.+) ((?:(?:evet|tamam|olur|tabii|peki|hadi|buyur) )?(?:ver|verin|ver ver|verdi|verir|vereyim|anlat|anlatın|istiyorum|isterim|dinliyorum|dinliyom|başla|başlayın|başlayalım|devam|devam et|olur|tabii|tamam|peki|buyur|hadi|söyle|açıkla|özetle|bilgi ver|var|ber|wer|verr|mer|per|fer)|evet)$/
  :/^(.+) ((?:evet |tamam )?(?:ver|anlat|istiyorum|isterim|dinliyorum|olur|tabii|tamam|bilgi ver)|evet)$/;
 const tail=heard.match(tailRe);
 if(!tail)return heard;
 const prefix=tail[1], reply=tail[2];
 const promptWords=new Set(prompt.split(' ').filter(w=>w.length>2));
 const prefixWords=prefix.split(' ').filter(w=>w.length>2);
 const echoRatio=prefixWords.length?prefixWords.filter(w=>promptWords.has(w)).length/prefixWords.length:0;
 const fuzzyReply=isDesktopWeb&&!yakutDesktopOfferExactRe.test(normalizeYakutOfferReply(reply))&&yakutDesktopOfferFuzzyRe.test(normalizeYakutOfferReply(reply));
 if(fuzzyReply&&!allowFuzzy)return heard;
 const recentSpeech=speaking||yakutAudioPlaying||(isDesktopWeb&&yakutSpeechEndedAt>0&&Date.now()-yakutSpeechEndedAt<1500);
 if(recentSpeech&&(reply==='bilgi ver'||(reply==='ver'&&/(?:^| )bilgi$/.test(prefix))))return heard;
 if((prefix.split(' ').length>=2&&(' '+prompt).endsWith(' '+prefix))||(isDesktopWeb&&echoRatio>=0.5))return reply;
 return heard;
}
function pickDesktopOfferTranscript(result,allowFuzzy=false){
 if(!isDesktopWeb||!result)return '';
 const alts=Array.from(result).map(a=>String(a?.transcript||'').trim()).filter(Boolean);
 if(!alts.length)return '';
 if(yakutOfferRejectRe.test(normalizeYakutOfferReply(alts[0])))return alts[0];
 for(const alt of alts){
  const stripped=stripYakutOfferEchoTail(normalizeYakutCommand(alt),false);
  if(isYakutDesktopExactOfferReply(stripped))return stripped;
 }
 if(allowFuzzy){
  for(const alt of alts){
   const stripped=stripYakutOfferEchoTail(normalizeYakutCommand(alt),true);
   if(isYakutDesktopOfferReply(stripped,true))return stripped;
  }
 }
 return '';
}
function isYakutQuickOfferReply(text){
 // Only short, deliberate confirmations in an outstanding offer. Never fuzzy negatives.
 if(isDesktopWeb)return isYakutDesktopExactOfferReply(text);
 return /^(?:ver|isterim|anlat|dinliyorum|dinliyom|devam et|devam|evet|isteriz|istiyorum|verin|anlatın|bilgi ver|bilgi verin|evet ver|evet anlat|evet isterim|tamam ver|tamam anlat|olur|tabii|peki|tamam|evet evet|ver ver|dinliyoruz)$/.test(normalizeYakutOfferReply(text));
}
function acceptSpokenOffer(text){
 if(yakutVoice?.paused)return false;
 let heard=normalizeYakutCommand(text);
 if(!heard)return false;
 const prompt=normalizeYakutCommand(yakutCurrentPrompt);
 const activelySpeaking=speaking||yakutAudioPlaying||Boolean(yakutVoice?.playing);
 const recentEcho=yakutSpeechEndedAt>0&&Date.now()-yakutSpeechEndedAt<1200;
 if(isDesktopWeb&&activelySpeaking)return false;
 heard=stripYakutOfferEchoTail(heard,!isDesktopOfferEchoWindow());
 if(isDesktopWeb){
  if(isYakutOwnVoice(heard))return false;
  if(recentEcho&&prompt&&((' '+prompt+' ').includes(' '+heard+' ')||(heard.split(' ').length>=2&&prompt.includes(heard))))return false;
 }
 // A whole spoken word may be an echo. “ver” is distinct from “verebilirim”.
 if(activelySpeaking&&(' '+prompt+' ').includes(' '+heard+' '))return false;
 return handleYakutOfferAnswer(heard);
}
function handleYakutOfferAnswer(t){
 if(!yakutOfferWaiting())return false;
 const normalized=normalizeYakutOfferReply(t);
 if(isDesktopWeb&&(speaking||yakutAudioPlaying||Boolean(yakutVoice?.playing)))return false;
 const desktopConfirm=isDesktopWeb&&isYakutDesktopOfferReply(normalized,!isDesktopOfferEchoWindow());
 if(desktopConfirm||/^(?:evet|ver|anlat|istiyorum|isterim|dinliyorum)(?: (?:evet|ver|anlat|istiyorum|isterim|dinliyorum))*$/.test(normalized)||/^(?:isteriz|istiyoruz|evet isteriz|evet istiyoruz|evet isterim|isteriz ver|isterim ver|verin|anlatın|bilgi verin|bilgi almak isteriz|bilgi almak isterim|evet verin|evet anlatın|ver|tamam ver|evet ver|evet evet ver|olur ver|evet|peki|tamam|olur tabii|evet anlatır mısın|isterim|evet istiyorum|evet anlat|evet bilgi ver|istiyorum|istiyorum anlat|olur|olur anlat|olur isterim|tabii|tabii ki|tabii anlat|anlat|anlat bakalım|anlatsana|anlatır mısın|anlatabilir misin|anlatabilirsin|bilgi ver|bilgi verir misin|bilgileri anlat|bilgi almak istiyorum|dinliyorum|dinliyom|dinliyoruz|seni dinliyorum|sizi dinliyorum|dinliyorum anlat|ver ver|evet ver ver|ver istiyorum|bilgi istiyorum|bilgilendir beni|buyur|olabilir|tabii ki isterim|memnun olurum|bi anlatsana|bir anlatsana|burayı anlat|ne var bu sayfada|lütfen ver|lütfen anlat|evet lütfen|memnuniyetle|başlayabilirsin|başla|hadi anlat|buyur anlat|dinliyorum ver|dinliyom ver|dinliyorum bilgi ver|ver anlat|evet ver anlat|evet dinliyorum|evet dinliyom|evet dinliyorum ver|tamam anlat|tamam dinliyorum|tabii ver|peki ver|buyur ver|devam et|devam|anlat lütfen|ver bakalım|hadi ver|bilgi ver bakalım|anlatmanı istiyorum|bilgi vermeni istiyorum)$/.test(normalized)||/^(?:evet|olur|tabii|peki|tamam)\s+(?:anlat|anlatabilirsin|istiyorum|bilgi ver)(?:\s+bakalım)?$/.test(normalized)){
  yakutPendingDesktopOffer='';
  yakutPageOfferPending=false;yakutOfferSpoken=false;
  if(campaignPending){campaignPending=false;react('agree',campaignDetails);}
  else yakutSpeakCurrentPage();
  return true;
 }
 if(yakutOfferRejectRe.test(normalized)){
  yakutPendingDesktopOffer='';
  yakutDesktopLastOfferKind='';
  yakutPageOfferPending=false;yakutOfferSpoken=false;
  campaignPending=false;react('agree',siteSpeech['sayfa-ret'],'left');
  return true;
 }
 return false;
}
const yakutApprovedPageSpeech=Object.freeze({"kurumsal":"Sayfa güncellenmektedir.","kentsel-donusum":"Binanızı yıkmadan önce haklarınızı netleştirin. Süreç sade, anlaşılır ve maliklerin karar verebileceği şekilde ilerler. Birinci aşama, ön görüşme. İlçe, mahalle, ada parsel, daire metrekare ve bina bilgileri alınır. İkinci aşama, imar ve fizibilite. Arsa alanı, mevcut ruhsat, kat adedi ve yapılabilir proje modeli incelenir. Üçüncü aşama, malik bilgilendirme. Kat karşılığı model, metrekare dengesi ve teslim şartları anlatılır. Dördüncü aşama, sözleşme ve teminat. Noter onaylı sözleşme, teminat ve malzeme standardı netleştirilir. Beşinci aşama, yıkım ve ruhsat. Yasal süreçler, ruhsat hazırlığı ve kontrollü yıkım planlanır. Altıncı aşama, yeni bina teslimi. Kaba inşaat, ince işler, dış cephe ve anahtar teslim süreci tamamlanır."});
function yakutPageSpeech(page){
 return yakutApprovedPageSpeech[page]||window.yakutSiteVoice?.[page]||'';
}
function yakutSpeakCurrentPage(){
 const page=getYakutCurrentPage().replace(/\.html$/,'');
 const localText=yakutPageSpeech(page)||collectYakutPageSpeech();
 if(localText)react('agree',localText,'center');
}
const yakutPhoneNumbers={office:'02129555599',whatsapp:'05431813485'};
const yakutSpokenDigits=['sıfır','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'];
function speakYakutPhone(number){
 const tens=['','on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'];
 const digits=String(number).replace(/\D/g,'');
 function groupWords(group){
  const leading=group.match(/^0+/)?.[0].length||0;
  const n=Number(group),h=Math.floor(n/100),t=Math.floor(n%100/10),u=n%10;
  return [...Array(leading).fill('sıfır'),h===1?'yüz':h>1?yakutSpokenDigits[h]+' yüz':'',tens[t],u?yakutSpokenDigits[u]:''].filter(Boolean).join(' ');
 }
 return [digits.slice(0,4),digits.slice(4,7),digits.slice(7,9),digits.slice(9)].filter(Boolean).map(groupWords).join(', ');
}
function prepareYakutSpokenText(text){
 text=text.replace(/\b245\s*\/\s*a\b/gi,'iki yüz kırk beş bölü A');
 for(const number of Object.values(yakutPhoneNumbers)){
  const separator='[ .()\\-]*';
  const digits=number.slice(1).split('').join(separator);
  const phone=new RegExp('(?<!\\d)(?:(?:\\+?9)?0'+separator+')?'+digits+'(?!\\d)','g');
  text=text.replace(phone,()=>speakYakutPhone(number));
 }
 return text;
}
const yakutContact={
 address:siteSpeech.adres,
 landline:siteSpeech.ofis,
 mobile:siteSpeech.whatsapp,
 email:siteSpeech['e-posta']
};
function yakutIsAddressCommand(command){
 const t=normalizeYakutCommand(command);
 if(/(?:mail|e posta|eposta|ip adres|parsel|başka adres|yol tarifi|nasıl gider|nasıl gel|nasıl ulaş|metrobüs|taksi|telefon|whatsapp)/.test(t))return false;
 return /^(?:(?:yakut|lütfen|merkez(?:in)?|ofis(?:in|inizin|imizin)?|şirket|açık|bana|bize|kumtaş(?: inşaat)?(?: ın|ın)?|şirketin|firmanın) )*(?:adres|adresi|adresini|adresiniz|adresinizi|adresinizin|adresimiz|adresimizi|adresin)(?: |$)/.test(t)
 || /^(?:(?:yakut|lütfen|merkez|ofis|şirket) )*(?:neredesiniz|nerede bulunuyorsunuz)$/.test(t);
}
function yakutWantsLocation(command){
 return /(?:^| )(?:konum(?:u|unuz|unuzu|unu)?|lokasyon(?:u|unuz|unuzu)?|harita)(?: |$)/.test(command)&&
  /^(?:(?:yakut|lütfen) )*(?:konum(?:u|unuz|unuzu)?|harita)$|(?:^| )(?:nerede|at(?:ar)?|gönder(?:ir)?|paylaş(?:ır)?|ver(?:ir)?|göster(?:ir)?|istiyorum|şirket(?:in|inizin|imizin)?|firma(?:nın|nızın|mızın)?|ofis(?:in|inizin|imizin)?|kumtaş|yol tarifi)(?: |$)/.test(command)&&
  !/(?:parsel|arsa|binam|benim konum|proje konum)/.test(command);
}
function yakutShareLocation(){
 let link=document.getElementById('yakut-map-link');
 if(!link){
  link=document.createElement('a');
  link.id='yakut-map-link';
  const map=new URL('https://www.google.com/maps/search/');
  map.searchParams.set('api','1');
  map.searchParams.set('query','Kocasinan Merkez Mahallesi Mahmutbey Caddesi No 245/A Bahçelievler İstanbul');
  link.href=map.href;
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.textContent='Kumtaş konumunu haritada aç';
  document.body.appendChild(link);
 }
 link.hidden=false;
 react('agree',siteSpeech.konum,'left');
}
function yakutContactRequest(message){
 const t=normalizeYakutCommand(message);
 const wantsContact=/(iletişim bilgi|iletişimimiz|iletişim adres|iletişim numara|bize nasıl ulaş|nasıl ulaşabilirim|irtibat|adresimiz|adresinizi|adresiniz|telefon numara|telefonunuz|telefonunuzu|telefonlarımız|mail adres|e posta adres|eposta adres|mailiniz|mailinizi|numaranız|numaranızı)/.test(t);
 if(!wantsContact)return null;
 const asksAddress=/adres|neredesiniz|nerede bulunuyorsunuz/.test(t);
 const asksPhone=/telefon|numara|whatsapp|cep/.test(t);
 const asksEmail=/mail|e posta|eposta/.test(t);
 if(asksAddress&&!asksPhone&&!asksEmail&&!/iletişim bilgi/.test(t))return yakutContact.address;
 if(asksPhone&&!asksAddress&&!asksEmail&&!/iletişim bilgi/.test(t))return [yakutContact.landline,yakutContact.mobile];
 if(asksEmail&&!asksAddress&&!asksPhone&&!/iletişim bilgi/.test(t))return yakutContact.email;
 return Object.values(yakutContact);
}
function yakutPhoneAnswer(command){
 const request=command
  .replace(/^(?:(?:yakut|lütfen|bana|bize|sizin|kumtaş(?: inşaat)?(?: ın|ın)?|şirket(?:in|inizin|imizin)|firma(?:nın|nızın|mızın)) )+/,'')
  .replace(/ (?:kaç|ne|nedir|hangisi|söyle(?:r misin(?:iz)?|yebilir misin(?:iz)?)?|ver(?:ir misin(?:iz)?|ebilir misin(?:iz)?)?|istiyorum|alabilir miyim|lazım|lütfen)(?: lütfen)?$/,'');
 const office='(?:ofis(?:in|iniz(?:in)?|imiz(?:in)?)?|sabit)';
 const mobile='(?:whats ?app(?: ın|ın)?|cep|mobil)';
 const phone='(?:telefon(?:u|unu|unuz|unuzu|umuz|umuzu|lar|ları|larını|larınız|larınızı|larımız|larımızı)?|numara(?:sı|sını|nız|nızı|mız|mızı|lar|ları|larınız|larınızı|larını)?|hat(?:tı|tını|tınız)?)';
 const channel='(?:'+office+'|'+mobile+')';
 const line=new RegExp('^(?:'+channel+' |iletişim )*(?:'+phone+' )*'+phone+'$');
 const parts=request.split(/ (?:ve|ile) /);
 const bareChannel=new RegExp('^'+channel+'$');
 if(!parts.every(part=>line.test(part)||bareChannel.test(part)))return null;
 const asksOffice=new RegExp('(?:^| )'+office+'(?: |$)').test(request);
 const asksMobile=new RegExp('(?:^| )'+mobile+'(?: |$)').test(request);
 if(asksOffice&&!asksMobile)return yakutContact.landline;
 if(asksMobile&&!asksOffice)return yakutContact.mobile;
 return [yakutContact.landline,yakutContact.mobile];
}
const yakutMalikIntro='Malik hakları hakkında sizi bilgilendireyim. Kentsel dönüşümde riskli yapı tespiti ve tebligat, maliklerin karar sürecine katılımı ve sözleşme koşulları ayrı ayrı değerlendirilir. Riskli yapı tespitine itiraz ve kira yardımı gibi konularda süreler ve başvuru koşulları önemlidir. Hangisini ayrıntılı anlatalım?';
function yakutExplainMalik(){
 try{
  sessionStorage.removeItem('yakutExplainMalik');
  yakutChatHistory=[{role:'user',text:'Kentsel dönüşümde malik hakları'},{role:'assistant',text:yakutMalikIntro}];
  sessionStorage.setItem('yakutChatHistory',JSON.stringify(yakutChatHistory));
 }catch(_){}
 react('agree',yakutMalikIntro,'center');
}
function openYakutPage(path,narrate=false){
 const current=getYakutCurrentPage();
 yakutPageOfferPending=false;
 cancelYakutSpeech();
 if(current===path){
  if(narrate||(isDesktopWeb&&path!=='index.html'))yakutSpeakCurrentPage();
  else if(isDesktopWeb)react('agree',yakutPageIntro(path),'left');
  queueListen(0);return true;
 }
 try{
  sessionStorage.setItem('yakutVisited','1');
  if(path!=='index.html')sessionStorage.setItem('yakutPageOffer','anlat:'+path);
  else sessionStorage.removeItem('yakutPageOffer');
 }catch(e){console.warn('YAKUT sayfa geçişi:',e)}
 if(isDesktopWeb){releaseYakutMic();releaseYakutMicStream();}
 const freshPage=new URL(path,location.origin+'/');freshPage.searchParams.set('_fresh',Date.now().toString());location.assign(freshPage.href);
 return true;
}
let yakutScenario = null;
const yakutAreaUnit = '(?:m²|m2|metre\\s*kare|metrekare)';
function yakutNumberRecordings(value){
 const [integer,decimal]=value.toFixed(2).replace(/\.?0+$/,'').split('.');
 const words=[];
 const add=index=>words.push(siteSpeech['sayi-'+index]);
 const digits=Number(integer);
 const groups=[];
 for(let rest=digits;rest>=1;rest=Math.floor(rest/1000))groups.push(rest%1000);
 if(!groups.length)add(0);
 for(let scale=groups.length-1;scale>=0;scale--){
  const group=groups[scale];
  if(!group)continue;
  const hundreds=Math.floor(group/100),tens=Math.floor(group%100/10),ones=group%10;
  if(hundreds){if(hundreds>1)add(hundreds);add(19);}
  if(tens)add(9+tens);
  if(ones&&!(scale===1&&group===1))add(ones);
  if(scale)add(19+scale);
 }
 if(decimal){add(24);for(const digit of decimal)add(Number(digit));}
 return words;
}
function yakutScenarioRequest(message) {
 const t = normalizeYakutCommand(message.replace(/â/gi, 'a'));
 if (/(?:^| )(?:aç|git|götür|sayfasına|sayfasını)(?: |$)/.test(t)) return false;
 return /(?:ön hesap|senaryo hesabı|arsa alanım|kaç daire|kaç konut|kaç dükk[aâ]n|taban oturumu|inşaat alanı|(?:arsa|daire|dükk[aâ]n).{0,35}hesap)/.test(t) ||
  Boolean(yakutScenario && (
   /^(?:peki )?(?:dükk[aâ]n|mağaza)/.test(t) ||
   /(?:kat|brüt|arsam|arsa alanı)/.test(t) && /\d/.test(message) ||
   (yakutScenario.waiting && (/^\d+(?:[.,]\d+)?$/.test(message.trim()) ||
    new RegExp(yakutAreaUnit, 'i').test(message) ||
    Object.keys(yakutDistrictPages).some(name => t.startsWith(name))))
  ));
}
function yakutScenarioAnswer(message) {
 const original = message.toLocaleLowerCase('tr-TR');
 const t = normalizeYakutCommand(message.replace(/â/gi, 'a'));
 const namedDistrict = Object.keys(yakutDistrictPages).find(name =>
  new RegExp('(?:^| )' + name + '(?:$| |da|de|ta|te)').test(t));
 const state = yakutScenario ??= {district:null, area:null, floors:null, flat:null, shop:0, waiting:null};
 if (namedDistrict && state.district && namedDistrict !== state.district) {
  Object.assign(state, {area:null, floors:null, flat:null, shop:0, waiting:null});
 }
 state.district = namedDistrict || state.district;
 const number = '(\\d+(?:[.,]\\d+)*)';
 const read = value => value && Number(value.replace(/\.(?=\d{3}(?:[.,]|$))/g,'').replace(',','.'));
 const measuredAreas=[...original.matchAll(new RegExp(number+'\\s*'+yakutAreaUnit,'gi'))];
 const bare = original.trim().match(new RegExp('^' + number + '$'));
 const floors = original.match(/\b(\d+)\s*kat(?:lı|lıysa)?(?:[\s.,!?]|$)/);
 const shop = /dükk[aâ]n|mağaza/.test(t);
 const floorCount=Number(floors?.[1]);
 if (floorCount>0&&floorCount<=999) state.floors = floorCount;
 let previousEnd=0;
 for(const [index,measurement] of (bare?[bare]:measuredAreas).entries()){
  const before=original.slice(previousEnd,measurement.index);
  previousEnd=measurement.index+measurement[0].length;
  const after=original.slice(previousEnd,measuredAreas[index+1]?.index);
  const value=read(measurement[1]);
  if(!Number.isFinite(value)||value<0.01||value>1000000000)continue;
  if(/(?:arsa\S*|parsel\S*)(?: alan\S*)?\W*$/.test(before)||/^\s+(?:arsa|parsel)/.test(after))state.area=value;
  else if(/(?:brüt|daire başına)\W*$/.test(before)||/^\s+brüt/.test(after))state.flat=value;
  else if(/(?:dükk[aâ]n|mağaza)\W*$/.test(before)||/^\s+dükk[aâ]n/.test(after))state.shop=value;
  else if(state.waiting==='shop')state.shop=value;
  else if(state.waiting==='flat')state.flat=value;
  else if(state.waiting==='area'||!state.area&&measuredAreas.length)state.area=value;
  else if(bare&&state.waiting==='floors'&&Number.isInteger(value)&&value<=999)state.floors=value;
 }
 if (!state.district) {
  state.waiting = 'district';
  return siteSpeech['arsa-ilce'];
 }
 if (!state.area) {
  state.waiting = 'area';
  return siteSpeech['arsa-alan'];
 }
 const scenarios = [30,40,50].map(percent => ({percent, base:state.area * percent / 100}));
 const describe = fn => scenarios.flatMap(({percent,base}) => [siteSpeech['hesap-yuzde'],...yakutNumberRecordings(percent),siteSpeech['hesap-icin'],...fn(base)]);
 const areaSpeech = area => [...yakutNumberRecordings(area),siteSpeech['hesap-metre']];
 const base = [siteSpeech['hesap-taban'],...describe(areaSpeech)];
 if (shop && !state.shop) {
  state.waiting = 'shop';
  return [...base,siteSpeech['hesap-dukkan']];
 }
 if (!state.floors) {
  state.waiting = 'floors';
  return [...base,siteSpeech['hesap-kat']];
 }
 const total = [siteSpeech['hesap-brut'],...yakutNumberRecordings(state.floors),siteSpeech['hesap-toplam'],...describe(base=>areaSpeech(base*state.floors))];
 if (!state.flat) {
  state.waiting = 'flat';
  return [...total,siteSpeech['hesap-daire-alani']];
 }
 state.waiting = null;
 const intro=state.shop?[siteSpeech['hesap-zemin'],...yakutNumberRecordings(state.shop),siteSpeech['hesap-dukkan-ayir']]:[siteSpeech['hesap-daire']];
 const counts=describe(base=>state.shop>base?[siteSpeech['hesap-sigmaz']]:[
  ...yakutNumberRecordings(Math.floor(base/state.flat)*(state.floors-1)+Math.floor((base-state.shop)/state.flat)),siteSpeech['hesap-daire-adet']
 ]);
 return [...intro,...counts,siteSpeech['hesap-senaryo']];
}
let yakutChatHistory=[];
try{
 const history=JSON.parse(sessionStorage.getItem('yakutChatHistory')||'[]');
 if(Array.isArray(history))yakutChatHistory=history.slice(-4);
}catch(_){}
const yakutWeatherCities=['İstanbul','Ankara','İzmir','Bursa','Antalya','Adana','Konya','Kocaeli','Sakarya','Gaziantep','Trabzon','Eskişehir','Samsun','Tekirdağ','Yalova'];
let yakutWeatherCity='';
let yakutWeatherPending='';
function yakutWeatherRequest(command){
 const weather=/hava durumu|hava (?:(?:şu an|şu anda|bugün|yarın) )?(?:nasıl|ne durumda|kaç derece)|hava soğuk|hava sıcak|yağmur (?:var mı|yağacak mı|yağar mı)|kar (?:var mı|yağacak mı|yağar mı)|şemsiye (?:alayım|gerek)/.test(command);
 const explicitDay=command.match(/(?:^| )(\d{1,2} (?:ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)(?: \d{4})?|pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar)(?= |$)/)?.[1];
 const dayFollowup=/^(?:peki )?(?:yarın|bugün)(?: nasıl| ne olacak| nasıl olacak| peki)?$/.test(command)||Boolean(explicitDay&&/^(?:peki )?(?:\d|pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar)/.test(command));
 const rainFollowup=/^(?:peki )?(?:yarın |bugün )?(?:yağmur|kar) (?:var mı|yağacak mı|yağar mı)$/.test(command);
 const city=yakutWeatherCities.find(name=>{
  const word=name.toLocaleLowerCase('tr-TR');
  return new RegExp('(?:^| )'+word+'(?: ?(?:da|de|ta|te|nın|nin)| için)?(?: |$)').test(command);
 });
 const cityReply=city&&new RegExp('^(?:peki )?'+city.toLocaleLowerCase('tr-TR')+'(?: ?(?:da|de|ta|te)| için)?(?: (?:lütfen|bak|bugün|yarın))*$').test(command);
 if(!weather&&!(yakutWeatherPending&&cityReply)&&!(yakutWeatherCity&&dayFollowup))return null;
 const period=explicitDay?'date:'+explicitDay:/(?:^| )yarın(?: |$)/.test(command)?'tomorrow':/(?:^| )bugün(?: |$)/.test(command)?'today':yakutWeatherPending||'now';
 if(city)return {city,period};
 if(yakutWeatherCity&&(weather||dayFollowup||rainFollowup))return {city:yakutWeatherCity,period};
 if(/(?:[a-zçğıöşü]+ (?:da|de|ta|te) (?:hava|yağmur|kar)|[a-zçğıöşü]+(?:da|de|ta|te) (?:hava|yağmur|kar))/.test(command))return {city:'',period};
 return {ask:true,period};
}
function rememberYakutTurn(question,answer){
 yakutChatHistory=[...yakutChatHistory,{role:'user',text:question.slice(0,420)},
  {role:'assistant',text:answer.slice(0,420)}].slice(-4);
 try{sessionStorage.setItem('yakutChatHistory',JSON.stringify(yakutChatHistory))}catch(_){}
}
let yakutChatController=null;

// Independent, short-utterance stop detector; never submits a chat question.
let stopCapture=null,stopCaptureEpoch=0;
function endStopCapture(){
 ++stopCaptureEpoch;
 const c=stopCapture;stopCapture=null;
 if(c){c.abort.abort();c.stream?.getTracks().forEach(t=>t.stop());c.context?.close().catch(()=>{});}
}

let persistentMic=null;
function closePersistentMobile(){
 const c=persistentMic;persistentMic=null;if(!c)return;
 c.abort.abort();c.stream?.getTracks().forEach(t=>t.stop());c.ctx?.close().catch(()=>{});
}
async function startPersistentMobile(){
 if(persistentMic||!listenEnabled||hidden||document.hidden)return;
 const c={abort:new AbortController()};persistentMic=c;
 try{
 const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:androidWeb,channelCount:1}});
 if(persistentMic!==c){stream.getTracks().forEach(t=>t.stop());return;}c.stream=stream;
 const ctx=new (window.AudioContext||window.webkitAudioContext)();c.ctx=ctx;await ctx.resume();
 const source=ctx.createMediaStreamSource(stream),node=ctx.createScriptProcessor(2048,1,1),mute=ctx.createGain();mute.gain.value=0;source.connect(node);node.connect(mute);mute.connect(ctx.destination);
 let parts=[],count=0,quiet=0,busy=false,lead=[],leadCount=0,voicedCount=0;
 talk.textContent='🟢 Dinliyorum';
 traceMic('Test: sürekli mikrofon açık');
 node.onaudioprocess=async e=>{
 if(persistentMic!==c||!listenEnabled||document.hidden||busy)return;
 const a=new Float32Array(e.inputBuffer.getChannelData(0));let sum=0;for(const x of a)sum+=x*x;
 const voice=Math.sqrt(sum/a.length)>(androidWeb?0.009:0.018);
 if(!count&&!voice){lead.push(a);leadCount+=a.length;while(leadCount>ctx.sampleRate*(androidWeb?.5:.2)&&lead.length>1)leadCount-=lead.shift().length;return;}
 if(!count){parts=lead;count=leadCount;lead=[];leadCount=0;}
 parts.push(a);count+=a.length;if(voice)voicedCount+=a.length;quiet=voice?0:quiet+a.length;
 if(quiet<ctx.sampleRate*(androidWeb&&yakutAudioPlaying?.18:.32)&&count<ctx.sampleRate*(androidWeb&&yakutAudioPlaying?1.2:3.5))return;
 const n0=count,list=parts,valid=voicedCount>ctx.sampleRate*(androidWeb?.065:.12);parts=[];count=quiet=voicedCount=0;if(!valid)return;
 busy=true;
 try{
 const all=new Float32Array(n0);let offset=0;for(const b of list){all.set(b,offset);offset+=b.length;}
 const n=Math.floor(n0*16000/ctx.sampleRate),buf=new ArrayBuffer(44+2*n),v=new DataView(buf);
 const tag=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i));};
 tag(0,'RIFF');v.setUint32(4,36+n*2,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,all[Math.floor(i*ctx.sampleRate/16000)]))*32767,true);
 let raw='';for(const b of new Uint8Array(buf))raw+=String.fromCharCode(b);
 const res=await fetch('https://kumtas-yakut-chat.simgereklam.workers.dev/stop-stt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audio:btoa(raw)}),signal:c.abort.signal});
 if(!res.ok){traceMic('Test STT HTTP '+res.status);return;}
 const t=String((await res.json()).text||'').trim();if(persistentMic!==c||!t)return;
 if(androidWeb&&/^(?:altyazı|izlediğiniz için teşekkür|teşekkürler[.!]?$)/i.test(t)){traceMic('Android: hatalı STT metni elendi');return;}
 if(androidWeb){
 const cmd=normalizeYakutCommand(t).replace(/[.!?,;:]/g,'').trim().replace(/^(?:yakut |lütfen )+/,'').replace(/ lütfen$/,'');
 traceMic('Android duydu: '+cmd);
 if((yakutAudioPlaying||speaking||yakutVoice?.playing)&&/^(?:dur|sus|süs|su|rus|dur dur|sus sus)$/.test(cmd)){pauseYakutAnswer();return;}
 // A non-paused "devam et" can answer a pending information offer.
 // A genuinely paused answer still resumes through the existing control path.
 if(!yakutVoice?.paused&&yakutOfferWaiting()&&isYakutQuickOfferReply(t)&&acceptSpokenOffer(t))return;
 if(dispatchYakutControl([[{transcript:t}]]))return;
 }
 if(acceptSpokenOffer(t))return;
 if((speaking||yakutAudioPlaying||Date.now()-yakutSpeechEndedAt<500)&&isYakutOwnVoice(t))return;
 traceMic('Test algılama: '+t);
 if(dispatchYakutControl([[{transcript:t}]]))return;
 if(navigateFromRecognition(t))return;
 if(yakutMotionCommand(normalizeYakutCommand(t))&&(speaking||processingSpeech||yakutVoice?.paused))stopYakutAnswer();
 if(!speaking&&!processingSpeech&&!yakutVoice?.paused){if(androidWeb){Promise.resolve(handle(t)).catch(e=>{processingSpeech=false;traceMic('Android komut: '+e.name);});}else await handle(t);}
 }catch(e){traceMic('Test STT: '+e.name);}finally{busy=false;}
 };
 }catch(e){traceMic('Test mikrofon: '+e.name);if(persistentMic===c){stopListening();talk.textContent='🎤 Mikrofonu Aç';}}
}
document.addEventListener('visibilitychange',()=>{
 if(persistentMobileTest){if(document.hidden)closePersistentMobile();else if(listenEnabled&&!hidden)startPersistentMobile();return;}
 if(isDesktopWeb&&!document.hidden&&ready&&listenEnabled&&!hidden&&!recognition&&!micStarting){micRestartAt=0;queueListen(30);}
});
if(isDesktopWeb){
 window.addEventListener('focus',()=>{if(!document.hidden&&ready&&listenEnabled&&!hidden&&!recognition&&!micStarting){micRestartAt=0;queueListen(30);}});
}
window.addEventListener('pagehide',()=>{if(persistentMobileTest)closePersistentMobile();});

async function startStopCapture(){
 if(persistentMobileTest){startPersistentMobile();return;}
 if(stopCapture||!listenEnabled||hidden||!navigator.mediaDevices?.getUserMedia)return;
 const epoch=++stopCaptureEpoch;
 const c={abort:new AbortController()};stopCapture=c;
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false}});
  if(epoch!==stopCaptureEpoch){stream.getTracks().forEach(t=>t.stop());return;}
  c.stream=stream;
  const ctx=new (window.AudioContext||window.webkitAudioContext)();c.context=ctx;
  await ctx.resume();
  if(epoch!==stopCaptureEpoch)return;
  const input=ctx.createMediaStreamSource(stream),node=ctx.createScriptProcessor(2048,1,1),mute=ctx.createGain();mute.gain.value=0;
  input.connect(node);node.connect(mute);mute.connect(ctx.destination);
  let chunks=[],samples=0,quiet=0,busy=false,last=0;
  node.onaudioprocess=async e=>{
   if(epoch!==stopCaptureEpoch||(!yakutAudioPlaying&&!yakutVoice?.paused)||busy)return;
   const a=e.inputBuffer.getChannelData(0);let energy=0;for(const x of a)energy+=x*x;
   const voiced=Math.sqrt(energy/a.length)>0.025;
   if(!samples&&!voiced)return;
   chunks.push(new Float32Array(a));samples+=a.length;quiet=voiced?0:quiet+a.length;
   if(samples<ctx.sampleRate*0.28|| (quiet<ctx.sampleRate*0.22&&samples<ctx.sampleRate*1.25))return;
   const parts=chunks;const count=samples;chunks=[];samples=0;quiet=0;
   if(Date.now()-last<1000)return;
   last=Date.now();busy=true;
   try{
    const all=new Float32Array(count);let offset=0;for(const p of parts){all.set(p,offset);offset+=p.length;}
    const n=Math.floor(count*16000/ctx.sampleRate),buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
    const tag=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i));};
    tag(0,'RIFF');v.setUint32(4,36+n*2,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,n*2,true);
    for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,all[Math.floor(i*ctx.sampleRate/16000)]))*32767,true);
    const bytes=new Uint8Array(buf);let raw='';for(const b of bytes)raw+=String.fromCharCode(b);
    const res=await fetch('https://kumtas-yakut-chat.simgereklam.workers.dev/stop-stt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audio:btoa(raw)}),signal:c.abort.signal});
    if(!res.ok){traceMic('Whisper HTTP '+res.status);return;}
    const data=await res.json(),t=normalizeYakutCommand(data.text||'').replace(/[.!?,]/g,'').trim();
    traceMic('Whisper duydu: '+t);
    if(epoch===stopCaptureEpoch&&/^(?:yakut )?(?:dur|sus|devam et|devam)(?: lütfen)?$/.test(t)&&dispatchYakutControl([[{transcript:t}]])){traceMic('Whisper kontrol: '+t);}
    else if(epoch===stopCaptureEpoch&&yakutAudioPlaying&&/^(?:hey )?yakut /.test(t)&&!isYakutOwnVoice(t)){navigateFromRecognition(t.replace(/^(?:hey )?yakut /,''));}
   }catch{}finally{busy=false;}
  };
 }catch(e){traceMic('Whisper mikrofon: '+e.name);if(epoch===stopCaptureEpoch){endStopCapture();micRestartAt=0;queueListen(0);}}
}

// Pick a single short gesture from the actual spoken reply; never animate in a loop.
function yakutReplyGesture(text){
 const t=normalizeYakutCommand(text);
 if(!t)return null;
 if(/(?:merhaba|hoş geldiniz|günaydın|iyi akşamlar|selam)/.test(t))return 'greet_01';
 if(/(?:üzgünüm|maalesef|bulunamadı|doğrulanamadı|mümkün değil|hata oluştu)/.test(t))return 'frustrated_01';
 if(/(?:teşekkür|rica ederim|memnuniyetle|elbette|tabii ki|harika|evet)/.test(t))return 'agree';
 if(/(?:hemen bakıp cevap vereyim|araştırıyorum|kontrol ediyorum)/.test(t))return 'wait';
 if(t.length>75)return 'agree';
 return null;
}
function beginYakutAudioPlayback(){
 if(isDesktopWeb&&!hidden&&yakutDesktopAudioReady())talk.textContent='⏹ Durdur';
 if(model&&phase==='walking'&&!yakutIsGreetingWalking){targetX=posX;phase='idle';walkTimer=0;model.rotation.y=0;play('wait');}
 traceMic('Ses başladı; mikrofon: '+(recognition?'aktif veya açılıyor':'kapalı'));
 if(listenEnabled&&!recognition){micRestartAt=0;queueListen(0);}
 yakutGestureClock=0;
 const gesture=pendingSpeechGesture||(!yakutGreetingInProgress?yakutReplyGesture(yakutCurrentPrompt):null);
 pendingSpeechGesture=null;
 if(gesture&&gesture!=='wait'&&phase!=='walking'&&clips[gesture]&&play(gesture,true))phase='reacting';
 yakutAudioPlaying=true;
 if(!(window.SpeechRecognition||window.webkitSpeechRecognition)&&listenEnabled)startStopCapture();
}
let yakutSocialLast={};
function yakutSocialReply(command){
 const t=command.replace(/^yakut\s+/,'').replace(/\s+yakut$/,'').trim();
 const rules=[
 [/^(?:(?:ben de|ben|bende) )?(?:çok )?(?:iyiyim|iyiyiz|gayet iyiyim|çok şükür iyiyim)(?: (?:çok )?(?:teşekkür ederim|teşekkürler|sağ ol|sağ olun|şükür))?$/,['İyi olmanıza sevindim.','Ne güzel, umarım gününüz güzel geçer.']],
 [/^(?:sen )?(?:çok |gerçekten |ne kadar )?(?:tatlısın|tatlısınız|güzelsin|güzelsiniz|sevimlisin|şirinsin|mükemmelsin|süpersin|muhteşemsin|harikasın|çok iyisin)(?: yakut)?$/,['Çok teşekkür ederim, ne kadar naziksiniz.','Bunu duymak çok güzel, teşekkür ederim.','Beğenmenize çok sevindim.']],
 [/^(?:ben )?seni (?:çok )?(?:seviyorum|beğeniyorum)$/,['Çok naziksiniz, teşekkür ederim.','Güzel sözleriniz için teşekkür ederim.']],
 [/^(?:sen )?(?:çok |gerçekten )?(?:kötüsün|berbatsın|başarısızsın|hiç iyi değilsin|yardımcı olmadın|yardımcı olamadın|beni anlamadın|yanlış anladın)$/,['Size yardımcı olamadıysam üzgünüm. Nasıl yardımcı olabilirim?','Üzgünüm, daha iyi yardımcı olmak isterim.']],
 [/^(?:ben )?(?:iyi değilim|kötüyüm|üzgünüm|moralim bozuk|canım sıkkın|çok yorgunum|yorgunum)$/,['Bunu duyduğuma üzüldüm. Umarım daha iyi hissedersiniz.','Umarım gününüz daha güzel geçer.']],
 [/^(?:çok mutluyum|mutluyum|çok sevindim|sevindim|keyfim yerinde)$/,['Buna çok sevindim.','Ne güzel, mutluluğunuz daim olsun.']],
 [/^(?:özür dilerim|kusura bakma|kusura bakmayın|affedersin)$/,['Hiç sorun değil.','Estağfurullah, hiç önemli değil.']],
 [/^(?:hoş bulduk|hoşbulduk|hoş buldum)$/,['Tekrar hoş geldiniz.']],
 [/^(?:ne yapıyorsun|ne yapıyorsunuz|napıyorsun)$/,['Sizi dinliyorum, yardımcı olmak için buradayım.']],
 [/^(?:kaç yaşındasın|yaşın kaç|sen kimsin|adın ne|ismin ne)$/,['Ben Yakut, Kumtaş İnşaat dijital asistanıyım.']],
 [/^(?:iyi günler|iyi günler dilerim|kendine iyi bak|bay bay|sonra görüşürüz)$/,['Size de iyi günler, görüşmek üzere.']],
 [/^(?:çok komiksin|komiksin|beni güldürdün)$/,['Gülümsemenize vesile olduysam ne mutlu.']],
 [/^(?:memnun oldum|tanıştığımıza memnun oldum)$/,['Ben de memnun oldum.']],
 [/^(?:çok teşekkür ederim|iyiyim teşekkür ederim sen nasılsın)$/,['Rica ederim, iyi olmanıza sevindim.']],
 [/^(?:merhaba(?:lar)?|selam(?:lar)?)(?:\s+(?:yakut|merhaba|selam|hoş bulduk))*$/,['Merhaba, sizi dinliyorum.']],
 [/^(?:(?:çok|çok çok) )?(?:teşekkür(?:ler| ederim| ediyoruz)?|sağ ?ol(?:un)?|çok sağ ?ol(?:un)?|eyvallah)$/,['Rica ederim, ne demek.','Her zaman yardımcı olmaktan mutluluk duyarım.','Rica ederim, her zaman buradayım.']],
 [/^(?:nasılsın|nasılsınız|ne haber|naber)$/,['İyiyim, teşekkür ederim. Siz nasılsınız?']],
 [/^(?:günaydın|hayırlı sabahlar)$/,['Günaydın, güzel bir gün geçirmenizi dilerim.']],
 [/^(?:iyi akşamlar|hayırlı akşamlar)$/,['İyi akşamlar, hoş geldiniz.']],
 [/^(?:aferin(?: sana)?|bravo|harikasın|çok iyisin)$/,['Çok teşekkür ederim.','Teşekkür ederim, çok naziksiniz.']],
 [/^(?:beni duyuyor musun|sesimi duyuyor musun|beni dinliyor musun)$/,['Evet, sizi dinliyorum.']],
 [/^(?:bir dakika bekle|biraz bekle|bir saniye bekle)$/,['Tabii, bekliyorum.']],
 [/^(?:anlamadım|anlayamadım|daha anlaşılır anlat)$/,['Tabii, hangi kısmı daha anlaşılır anlatmamı istersiniz?']],
 [/^(?:görüşürüz|hoşça kal(?:ın)?|iyi geceler|kendine iyi bak)$/,['Görüşmek üzere, kendinize iyi bakın.']],
 [/^(?:yardım istemiyorum|bir şey istemiyorum|gerek yok)(?: teşekkürler)?$/,['Peki, ihtiyacınız olduğunda buradayım.']]
 ];
 for(let i=0;i<rules.length;i++){
  const [pattern,replies]=rules[i];if(!pattern.test(t))continue;
  const next=((yakutSocialLast[i]??-1)+1)%replies.length;
  yakutSocialLast[i]=next;return replies[next];
 }
 return '';
}
function yakutDesktopKnowledgeMatch(spokenCommand){
 if(!isDesktopWeb||!spokenCommand)return null;
 if(/(?:hava durumu|döviz|dolar|euro|altın|borsa|maç|skor|haber|yol tarifi|otobüs|metrobüs|internette|webde ara)/.test(spokenCommand))return null;
 const rules=[
  ["tuğla yapıştırıcı|duvar yapıştırıcı","malzeme-3"],
  ["seramik yapıştırıcı|fayans yapıştırıcı","malzeme-12"],
  ["dış cephe boya|dış boya","malzeme-9"],
  ["tavan boya","malzeme-7"],
  ["çelik kapı|dış kapı|giriş kapı","malzeme-22"],
  ["(?:dükkan|dükkân|iş yeri|işyeri|mağaza|ticari).*(?:hibe|kredi|destek|yardım|ne kadar)|(?:hibe|kredi|destek|yardım).*(?:dükkan|dükkân|iş yeri|işyeri|mağaza)","sss-isyeri"],
  ["(?:kredi|borç).*(?:geri ödeme|vade|faiz|taksit|ödemesi|ne zaman başlar|kaç yıl)|(?:faiz|vade).*(?:ne kadar|kaç|nasıl|var mı)","sss-odeme"],
  ["(?:gelir|kredi puanı|kredi notu|maaş|bordro|findeks|sicil).*(?:şart|gerek|aran|bakıl|önemli)","sss-gelir"],
  ["(?:karot|karat).*(?:alıyor|alır|yapıyor|hizmet|çekiyor|bakıyor|var mı|alımı)","sss-karot"],
  ["6306|altı bin üç yüz altı|kentsel dönüşüm kanun|dönüşüm yasa","sss-kanun"],
  ["yarısı bizden.*(?:nereye|nasıl başvur|başvuru nasıl|kim başvur|nereye gidil)","sss-basvuru"],
  ["yarısı bizden.*(?:son tarih|ne zaman bit|ne zamana kadar|uzatıldı|tarih)","bilgi-13"],
  ["kira.*(?:kaç ay|ne kadar sürer|süresi|kaç yıl)","bilgi-12"],
  ["taşınma (?:yardımı|desteği|parası|ücreti)|tahliye (?:desteği|yardımı|parası)","bilgi-0"],
  ["(?:konut|daire|ev).*(?:hibe|kredi|destek|yardım)|(?:hibe|kredi|destek|yardım).*(?:konut|daire|ev)|yarısı bizden","bilgi-1"],
  ["kira (?:yardımı|desteği|parası)|(?:devlet|bakanlık|ibb|belediye).*kira","bilgi-2"],
  ["(?:imar planı|imar durumu|taks|task|tax|kaks|kask|kax|emsal|e imar).*(?:nasıl|nereden|öğren|bakılır|sorgula|alınır|bulurum)","bilgi-4"],
  ["(?:bina|imar) çapı|imar durumu(?: belgesi)?|çap belgesi|çap nasıl","bilgi-3"],
  ["(?:^| )(?:taks|task|tax)(?:$| )|taban alanı kat ?sayı|taksi (?:nedir|ne demek|oranı|imar)","bilgi-5"],
  ["(?:^| )(?:kaks|kask|kax|caks|emsal)(?:$| )|kat alanı kat ?sayı","bilgi-6"],
  ["çekme mesafe|bahçe mesafe|ön bahçe|yan bahçe|arka bahçe|komşu mesafe|çekme payı","bilgi-7"],
  ["plan notu|plan notları|imar plan not","bilgi-8"],
  ["riskli yapı.*(?:tespit|nasıl|kim yapar|nereye)|deprem testi|bina testi|sağlamlık testi|(?:^| )(?:karot|karat)(?:$| )","bilgi-9"],
  ["iskan|yapı kullanma|yapı kullanım izin|oturma izni","bilgi-10"],
  ["(?:inşaat|yapı) ruhsat|ruhsat (?:nedir|nasıl|ne demek|alın)","bilgi-11"],
  ["kumtaş.*(?:faaliyet|işleri|ne iş|hizmet|referans|neler yap|kimdir)","bilgi-14"],
  ["^(?:sen kimsin|kendini tanıt|sen nesin|nesin sen|yakut kim|kimsin sen)$","bilgi-15"],
  ["inşaat demir|demir markası|hangi demir|nervürlü demir|demir ne|demiri","malzeme-0"],
  ["hazır beton|beton markası|hangi beton|beton kalite|beton ne|betonu","malzeme-1"],
  ["tuğla","malzeme-2"],
  ["mantolama|taş ?yünü|ısı yalıtım|yalıtım","malzeme-4"],
  ["alçı|perlitli","malzeme-5"],
  ["iç cephe boya|duvar boyası|ev boyası|iç boya|boya markası|hangi boya|boyası","malzeme-6"],
  ["kompozit|dış cephe kaplama|dış cephe malzeme","malzeme-8"],
  ["pvc|pimapen|pencere|doğrama|üç cam|çift cam","malzeme-10"],
  ["seramik|fayans|kalebodur","malzeme-11"],
  ["parke|laminat|yer döşeme|zemin kaplama","malzeme-13"],
  ["kombi|yoğuşmalı","malzeme-14"],
  ["yerden ısıtma|ısıtma sistemi|kalorifer|petek|nasıl ısını","malzeme-15"],
  ["klima|ankastre|ocak|fırın|davlumbaz","malzeme-16"],
  ["iç kapı|oda kapı|daire kapı|kapı markası|hangi kapı","malzeme-17"],
  ["armatür|lavabo|klozet|musluk|batarya|vitrifiye|banyo malzeme","malzeme-18"],
  ["elektrik malzeme|elektrik tesisat|priz|kablo","malzeme-19"],
  ["sıhhi tesisat|su tesisat|sessiz boru|pis su|tesisat","malzeme-20"],
  ["diafon|diyafon|interkom|görüntülü zil","malzeme-21"],
  ["asansör","malzeme-23"],
  ["merdiven|sahanlık|basamak|mermer","malzeme-24"],
  ["cephe aydınlatma|dış aydınlatma|aydınlatma","malzeme-25"],
  ["mutfak|dolap kapağı","malzeme-26"],
  ["hangi malzeme|malzeme listesi|malzemeleriniz|hangi markalar|markalarınız|kullanılan malzeme","malzeme-listesi"]
 ];
 const hit=rules.find(([pattern])=>new RegExp(pattern,'u').test(spokenCommand));
 return hit&&siteSpeech[hit[1]]?siteSpeech[hit[1]]:null;
}
function yakutDesktopLocalTopic(command){
 if(!isDesktopWeb||!command)return null;
 const t=command.replace(/^(?:(?:yakut|asistan|lütfen|bana|bize|peki) )+/,'').replace(/ lütfen$/,'').trim();
 if(!t||/(?:hava durumu|döviz|dolar|euro|altın|borsa|maç|skor|haber|yol tarifi|otobüs|metrobüs|internette|webde ara)/.test(t))return null;
 const rules=[
  [/riskli yapı|riskli bina|çürük bina|binam riskli mi/,'riskli-yapi'],
  [/malik hak|ev sahibi hak|daire sahibi hak|haklarımız|haklarım neler|kentsel dönüşümde hak/,'malik-haklari'],
  [/(?:bütün|tüm|herkes|komşu|daire|malik).*(?:onay|rıza|imza)|salt çoğunluk|yüzde elli bir|çoğunluk (?:ne kadar|şart|gerek|kaç)/,'malik-onay'],
  [/metrekare nasıl (?:değerlendir|belirlen|hesaplan)|kat karşılığı.*metrekare|daire metrekaresi nasıl/,'metrekare-degeri'],
  [/(?:daire|ev|metrekare).*(?:korunur|küçülür|düşer|azalır|kaybı|aynı kalır)/,'metrekare-koruma'],
  [/(?:ilk görüşme|görüşme|ön değerlendirme|değerlendirme|keşif).*(?:ücret|paralı|bedava)|ücret alıyor musunuz|paralı mı|keşif ücretsiz mi/,'ucretsiz'],
  [/(?:kentsel dönüşüm|dönüşüm|süreç|inşaat|bina|teslim).*(?:ne kadar sürer|kaç ay|kaç yıl|ne zaman biter|süresi)/,'sure'],
  [/teminat|güvence|teminatlı inşaat/,'teminat'],
  [/ada ?parsel|ada ve parsel/,'ada-parsel'],
  [/ön değerlendirme|ön görüşme/,'on-degerlendirme'],
  [/imar.*inceleme|imar araştırma/,'imar-inceleme'],
  [/kat karşılığı/,'kat-karsiligi'],
  [/noter.*sözleşme|sözleşme.*(?:noter|nedir|nasıl|şart)/,'sozlesme'],
  [/anahtar teslim/,'anahtar-teslim'],
  [/(?:hangi (?:ilçe|bölge|semt|yer)|nerelerde|nerelere).*(?:hizmet|çalış|var|bakıyor|yapıyor)|hizmet bölgeleri(?:niz)?(?: neler)?/,'bolgeler'],
  [/(?:hangi hizmet|hizmetleriniz|ne tür hizmet|neler yapıyorsunuz|ne iş yapıyorsunuz|hangi işleri)/,'hizmetlerimiz'],
  [/(?:hangi proje|projeleriniz|yaptığınız (?:proje|bina|iş)|referanslarınız|örnek proje)/,'projelerimiz'],
  [/(?:başvuru.*(?:nasıl|bilgi|şart|süreç|lazım|gerek)|nasıl başvur)/,'basvuru']
 ];
 const key=rules.find(([pattern])=>pattern.test(t))?.[1];
 return key?siteSpeech[key]:null;
}
function isYakutDesktopCampaignQuery(command){
 if(!isDesktopWeb||!command||isYakutOwnVoice(command))return false;
 if(/(?:isterseniz|bilgi verebilirim|bilgi vermemi ister misiniz|şirketimizin kentsel dönüşüm kampanyası)/.test(command))return false;
 return /(?:(?:kampanya|peşin indirim|yüzde yirmi|ödeme şart|ödeme plan|tefe tüfe|ek ödeme|on iki taksit|12 taksit))/.test(command);
}
function isYakutDesktopCurrentPageQuery(command){
 return isDesktopWeb&&/^(?:(?:yakut|lütfen|bana|bize) )*(?:(?:bu|bulunduğumuz|açık) )?(?:sayfa(?:yı|daki bilgileri|da ne var| hakkında)?\s*(?:anlat(?:ır mısın|abilir misin|sana)?|özetle(?:r misin|yebilir misin)?|oku(?:r musun)?|bilgi ver(?:ir misin|ebilir misin)?)|burayı anlat|burası ne|bu sayfada ne var|sayfayı oku|baştan anlat|tekrar anlat|tekrar oku|sayfa hakkında bilgi)(?: lütfen)?$/.test(command);
}
function hasDesktopLocalCommandMatch(rawText){
 const command=normalizeYakutCommand(rawText);
 if(!command)return false;
 const spokenCommand=command.replace(/^(?:(?:merhaba|selam|hey|alo)\s+)?yakut(?:\s+|$)/,'').trim()||command;
 if(isYakutHomeCommand(command)||yakutPageCommand(command)||yakutPageCommand(spokenCommand))return true;
 if(isYakutStopCommand(command)||isYakutResumeCommand(command)||yakutMotionCommand(command))return true;
 if(isYakutDesktopCampaignQuery(command)||isYakutDesktopCurrentPageQuery(command))return true;
 if(yakutDesktopKnowledgeMatch(spokenCommand)||yakutLocalTopic(spokenCommand)||yakutDesktopLocalTopic(spokenCommand))return true;
 if(yakutSocialReply(spokenCommand)||yakutIsAddressCommand(spokenCommand)||yakutWantsCompanyInfo(command)||yakutWantsLocation(command)||yakutPhoneAnswer(command)||yakutContactRequest(command))return true;
 const localPage=yakutPageCommand(spokenCommand.replace(/(?: sayfası(?:nı)?)? (?:hakkında bilgi(?: ver(?:ir misin|ebilir misin)?)?|anlat(?:ır mısın|abilir misin)?|özetle(?:r misin|yebilir misin)?)(?: lütfen)?$/, ''));
 return Boolean(localPage&&yakutPageSpeech(localPage.replace(/\.html$/,'')));
}
function pickDesktopBestTranscript(resultsSlice,fallbackCandidate){
 if(!isDesktopWeb||!resultsSlice?.length)return fallbackCandidate;
 const last=resultsSlice.at(-1);
 if(!last||last.length<=1)return fallbackCandidate;
 const prefix=resultsSlice.slice(0,-1).map(r=>String(r[0]?.transcript||'').trim()).filter(Boolean).join(' ');
 const candidates=Array.from(last).map(a=>[prefix,String(a?.transcript||'').trim()].filter(Boolean).join(' ').replace(/\s+/g,' ').trim()).filter(Boolean);
 if(candidates.length<=1)return fallbackCandidate;
 // Priority 1: explicit control or page navigation across all alternatives
 for(const c of candidates){
  const n=normalizeYakutCommand(c);
  if(isYakutStopCommand(n)||isYakutResumeCommand(n)||isYakutHomeCommand(n)||yakutPageCommand(n))return c;
 }
 // Priority 2: any local Q&A, material, FAQ, contact, or topic match across all alternatives
 for(const c of candidates){
  if(hasDesktopLocalCommandMatch(c))return c;
 }
 return fallbackCandidate;
}
function yakutLocalTopic(command){
 const rules=[
  [/^(?:riskli yapı|riskli bina)(?: nedir| ne demek| hakkında bilgi(?: ver)?| ne anlama gelir)?$/,'riskli-yapi'],
  [/^(?:malik hakları)(?: nelerdir| nedir| hakkında bilgi(?: ver)?)?$/,'malik-haklari'],
  [/^(?:bütün|tüm) maliklerin (?:onayı|rızası) (?:gerekir mi|şart mı)$/,'malik-onay'],
  [/^kat karşılığı inşaatta metrekare nasıl (?:değerlendirilir|belirlenir)$/,'metrekare-degeri'],
  [/^(?:teminatlı inşaat)(?: ne demek(?:tir)?| nedir| ne anlama gelir)?$/,'teminat'],
  [/^(?:ilk görüşme|(?:ön )?değerlendirme|keşif) (?:ücretli mi|ücretsiz mi)$/,'ucretsiz'],
  [/^ada(?: ve)? parsel(?: bilgisi)? (?:neden|niye) (?:istenir|gerekli(?:dir)?)$/,'ada-parsel'],
  [/^(?:mevcut )?daire metrekare(?:m|si|miz)? korunur mu$/,'metrekare-koruma'],
  [/^(?:kentsel dönüşüm(?: süreci)?|süreç) ne kadar sürer$/,'sure'],
  [/^(?:ücretsiz )?ön değerlendirme (?:nedir|nasıl yapılır)$/,'on-degerlendirme'],
  [/^imar ve ada parsel incelemesi(?: nedir| nasıl yapılır)?$/,'imar-inceleme'],
  [/^kat karşılığı inşaat(?: nedir| ne demek| nasıl oluyor)?$/,'kat-karsiligi'],
  [/^noter onaylı sözleşme(?: nedir| ne demek| nasıl yapılır)?$/,'sozlesme'],
  [/^anahtar teslim(?: bina yenileme)?(?: nedir| ne demek| nasıl yapılır)?$/,'anahtar-teslim'],
  [/^(?:hangi (?:ilçelerde|bölgelerde)|nerelerde) (?:hizmet veriyorsunuz|çalışıyorsunuz)$/,'bolgeler'],
  [/^(?:hangi hizmetleri veriyorsunuz|hizmetleriniz neler|ne tür hizmetler sunuyorsunuz)$/,'hizmetlerimiz'],
  [/^(?:başvuru için hangi bilgiler (?:lazım|gerekli)|başvuru nasıl yapılır|nasıl başvurabilirim)$/,'basvuru']
 ];
 const t=command.replace(/^(?:(?:yakut|asistan|lütfen|bana) )+/,'').replace(/ lütfen$/,'');
 const key=rules.find(([pattern])=>pattern.test(t))?.[1];
 return key?siteSpeech[key]:null;
}
const motionMap={'dans et':'dance_01','alkışla':'clap','gül':'laugh_02','üzül':'frustrated_01','selam ver':'greet_01','el salla':'greet_02','eğil':'bow','veda et':'wave_goodbye_02','onayla':'agree','beklemede kal':'wait','yüz hareketlerini göster':'Goz kirpma','utan':'bow','göz kırp':'Goz kirpma','tek göz kırp':'Sol goz'};
function yakutMotionCommand(command){
 const t=command.replace(/^(?:(?:hey|alo|yakut|asistan|lütfen|hadi|bana|biraz|bir) )+/,'').replace(/(?: (?:lütfen|yakut))+$/,'');
 if(/^(?:dans ?et|dans|dans etsene|dans (?:eder|edebilir) misin(?:iz)?|dans et bakalım)$/.test(t))return 'dans et';
 return Object.hasOwn(motionMap,t)||/^(?:yürü|sağa yürü|sola yürü|ortaya gel)$/.test(t)?t:'';
}
async function handle(message){
const q=String(message||'').trim();if(!q||!ready)return;
const command=normalizeYakutCommand(q);
const desktopCleanOffer=isDesktopWeb?stripYakutOfferEchoTail(command,true):command;
if(navigateFromRecognition(command))return;
if(isYakutStopCommand(command)){stopYakutAnswer();return}
 yakutAddressPending=false;
 try{sessionStorage.removeItem('yakutAddressPending')}catch(_){}
if(handleYakutOfferAnswer(desktopCleanOffer))return;
if(isDesktopWeb&&!isYakutOwnVoice(desktopCleanOffer)&&isYakutDesktopOfferReply(desktopCleanOffer,!isDesktopOfferEchoWindow()||isYakutDesktopExactOfferReply(desktopCleanOffer))){
 yakutPageOfferPending=false;yakutOfferSpoken=false;
 if(yakutDesktopLastOfferKind==='campaign'||(getYakutCurrentPage()==='index.html'&&yakutDesktopLastOfferKind!=='page')){
  campaignPending=false;react('agree',campaignDetails);
 }else yakutSpeakCurrentPage();
 return;
}
if(!isDesktopWeb||command.split(' ').length>=2)campaignPending=false;
if(/^(?:(?:yakut|bana|şirketinizin|kumtaş|kentsel dönüşüm) )*(?:kampanya|kampanyayı|kampanyanızı|kampanyanız|kampanyanızın şartları)(?: hakkında)?(?: bilgi ver| anlat| nedir| neler)?$/.test(command)||isYakutDesktopCampaignQuery(command)){react('agree',campaignDetails);return;}
const motionCommand=yakutMotionCommand(command);
if(motionCommand){
 if(!model){traceMic('Hareket için model yüklenemedi');return;}
 if(Object.hasOwn(motionMap,motionCommand)){
  const clip=motionMap[motionCommand];
  if(play(clip,clip!=='wait')){phase=clip==='wait'?'idle':'reacting';model.rotation.y=0;}
  else traceMic('Animasyon bulunamadı: '+clip);
 }else moveTo(motionCommand==='ortaya gel'?centerAnswerX():motionCommand==='sola yürü'?leftGreetingX():motionCommand==='sağa yürü'?yakutRightX():posX>centerAnswerX()?leftGreetingX():yakutRightX());
 return;
}
const spokenCommand=command.replace(/^(?:(?:merhaba|selam|hey|alo)\s+)?yakut(?:\s+|$)/,'').trim()||command;
const knowledgeMatch=[["(?:dükkan|dükkân|iş yeri|işyeri).*(?:hibe|kredi|destek)|(?:hibe|kredi|destek).*(?:dükkan|dükkân|iş yeri|işyeri)","sss-isyeri"],["(?:kredi|borç).*(?:geri ödeme|vade|faiz|taksit|ödemesi)","sss-odeme"],["(?:gelir|kredi puanı|kredi notu).*(?:şart|gerek|aran)","sss-gelir"],["karot.*(?:alıyor|alır|yapıyor|hizmet)","sss-karot"],["6306|altı bin üç yüz altı|kentsel dönüşüm kanunu","sss-kanun"],["yarısı bizden.*(?:nereye|nasıl başvur)","sss-basvuru"],["(?:konut|daire).*(?:hibe|kredi|destek).*(?:ne kadar|kaç)|(?:hibe|kredi|destek).*(?:konut|daire)","bilgi-1"],["kira.*(?:kaç ay|ne kadar sürer)","bilgi-12"],["yarısı bizden.*(?:son tarih|ne zaman|başvuru)","bilgi-13"],["tuğla yapıştırıcı","malzeme-3"],["seramik yapıştırıcı","malzeme-12"],["dış cephe boya","malzeme-9"],["taşınma (?:yardımı|desteği)|tahliye desteği","bilgi-0"],["yarısı bizden.*(?:ne kadar|hibe|kredi|destek)|^yarısı bizden$","bilgi-1"],["kira (?:yardımı|desteği).*|.*kira (?:yardımı|desteği)","bilgi-2"],["(?:bina|imar) çapı|imar durumu belgesi","bilgi-3"],["(?:imar planı|taks|kaks|task|kask|emsal).*(?:nasıl|nereden|öğren|alınır)","bilgi-4"],["^(?:taks|task)(?: nedir| ne demek)?$","bilgi-5"],["^(?:kaks|kask|emsal)(?: nedir| ne demek)?$","bilgi-6"],["çekme mesafesi|bahçe mesafesi","bilgi-7"],["plan notu","bilgi-8"],["riskli yapı.*(?:tespit|nasıl)|karot","bilgi-9"],["iskan|yapı kullanım izin","bilgi-10"],["(?:inşaat|yapı) ruhsatı","bilgi-11"],["kira.*(?:kaç ay|ne kadar sürer)","bilgi-12"],["yarısı bizden.*(?:son tarih|ne zaman|başvuru)","bilgi-13"],["kumtaş.*(?:faaliyet|işleri|ne iş|hizmet|referans)","bilgi-14"],["^(?:sen kimsin|kendini tanıt|sen nesin)$","bilgi-15"],["inşaat demiri|hangi demir","malzeme-0"],["hazır beton|hangi beton","malzeme-1"],["(?:hangi|marka|kullan).{0,25}tuğla|tuğla markası","malzeme-2"],["tuğla yapıştırıcı","malzeme-3"],["mantolama|taş yünü","malzeme-4"],["saten alçı|kaba alçı","malzeme-5"],["iç cephe boya","malzeme-6"],["tavan boya","malzeme-7"],["dış cephe kompozit","malzeme-8"],["dış cephe boya","malzeme-9"],["pvc|pimapen|pencere markası","malzeme-10"],["seramik markası|hangi seramik","malzeme-11"],["seramik yapıştırıcı","malzeme-12"],["parke","malzeme-13"],["kombi","malzeme-14"],["yerden ısıtma","malzeme-15"],["klima|ankastre","malzeme-16"],["iç kapı","malzeme-17"],["armatür|lavabo|klozet","malzeme-18"],["elektrik malzeme","malzeme-19"],["sıhhi tesisat|sessiz boru","malzeme-20"],["diafon","malzeme-21"],["çelik kapı","malzeme-22"],["asansör","malzeme-23"],["merdiven|sahanlık","malzeme-24"],["cephe aydınlatma","malzeme-25"],["mutfak","malzeme-26"]].find(([pattern])=>new RegExp(pattern,'u').test(spokenCommand));
if(knowledgeMatch&&siteSpeech[knowledgeMatch[1]]){react('agree',siteSpeech[knowledgeMatch[1]]);return;}
const desktopKnowledge=yakutDesktopKnowledgeMatch(spokenCommand);
if(desktopKnowledge){react('agree',desktopKnowledge);return;}
if(handleYakutOfferAnswer(command))return;
const socialReply=yakutSocialReply(spokenCommand);
if(socialReply){
 if(/^(?:yardım istemiyorum|bir şey istemiyorum|gerek yok)/.test(spokenCommand)){
  yakutScenario=null;cancelYakutSpeech();yakutPageOfferPending=false;
 }
 react('agree',socialReply);return;
}
const routeQuestion=/(?:nasıl (?:gider\w*|gidilir|ulaşılır|gelirim)|yol tarifi|hangi (?:otobüs|metro|metrobüs))/.test(spokenCommand)||
 Object.keys(yakutDistrictPages).some(district=>spokenCommand.includes(district)&&/nasıl ulaş/.test(spokenCommand));
if(!routeQuestion&&yakutIsAddressCommand(spokenCommand)){
 rememberYakutTurn(q,yakutContact.address);
 react('agree',yakutContact.address);return;
}
if(/^(?:yakut\s+)?(?:hayır|istemiyorum|bir şey istemiyorum|yardım istemiyorum|gerek yok|şimdilik gerek yok|sonra|şimdi değil)(?:\s+teşekkürler)?$/.test(command)){yakutScenario=null;cancelYakutSpeech();yakutPageOfferPending=false;return}
if(/^(?:yakut|yakut dinle)$/.test(command)) {react('agree',siteSpeech.dinliyorum);return;}
if(isYakutHomeCommand(command)||isYakutHomeCommand(spokenCommand))return openYakutPage('index.html');
if(/(?:hangi sayfadayız|hangi sayfadasın|hangi sayfadayım|bu sayfanın adı|şu an neredeyiz)/.test(command)){
 react('agree',yakutPageIntro(getYakutCurrentPage()).trim());return;
}
if(yakutScenario?.waiting==='district'&&Object.hasOwn(yakutDistrictPages,command)){react('agree',yakutScenarioAnswer(q));return;}
if(/(?:kumtaş|şirketiniz|firma(?:nız)?) (?:ne zaman|hangi yılda|kaç yılında) kuruldu/.test(command)){
 react('agree',siteSpeech.kurulus,'center');return;
}
if(yakutWantsCompanyInfo(command)){react('agree',yakutPageSpeech('kurumsal'),'center');return;}
if(/başvuru (?:yapmak istiyorum|yapacağım|yapabilir miyim|yapmak isterim|yapmak için)|(?:ücretsiz )?keşif (?:al|istiyorum|talep etmek istiyorum)/.test(command))return openYakutPage('iletisim.html');
if(!routeQuestion&&yakutWantsLocation(command)){yakutShareLocation();return;}

const phoneAnswer=yakutPhoneAnswer(command);
if(phoneAnswer){
 rememberYakutTurn(q,[phoneAnswer].flat().join(' '));react('agree',phoneAnswer,'center');return;
}
const destination=yakutPageCommand(command)||yakutPageCommand(spokenCommand);
if(destination){yakutScenario=null;return openYakutPage(destination);}
if(handleYakutOfferAnswer(command))return;
const localPage=yakutPageCommand(spokenCommand.replace(/(?: sayfası(?:nı)?)? (?:hakkında bilgi(?: ver(?:ir misin|ebilir misin)?)?|anlat(?:ır mısın|abilir misin)?|özetle(?:r misin|yebilir misin)?)(?: lütfen)?$/, ''));
const recording=localPage?.replace(/\.html$/,'');
if(recording&&yakutPageSpeech(recording)){
 react('agree',yakutPageSpeech(recording),'center');return;
}
const localContact=routeQuestion?null:yakutContactRequest(command);
if(localContact){
 react('agree',localContact,'center');return;
}
if(isDesktopWeb&&!routeQuestion&&/^(?:(?:yakut|lütfen|bana|bize) )*(?:mail|e posta|eposta|e posta adresiniz|mailiniz|ofisiniz nerede|şirket nerede|yeriniz nerede|neredesiniz|nasıl ulaşırım|nasıl ulaşabiliriz)$/.test(spokenCommand)){
 const quickContact=/mail|posta/.test(spokenCommand)?yakutContact.email:/nerede/.test(spokenCommand)?yakutContact.address:Object.values(yakutContact);
 react('agree',quickContact,'center');return;
}
if(/^(?:(?:yakut|lütfen|bana) )*(?:(?:bu|bulunduğumuz|açık) )?sayfa(?:yı|daki bilgileri| hakkında)? (?:anlat(?:ır mısın|abilir misin)?|özetle(?:r misin|yebilir misin)?|bilgi ver(?:ir misin|ebilir misin)?)(?: lütfen)?$/.test(command)||isYakutDesktopCurrentPageQuery(command)){
 yakutPageOfferPending=false;yakutSpeakCurrentPage();return;
}
const siteAnswer=yakutLocalTopic(spokenCommand)||yakutDesktopLocalTopic(spokenCommand);
if(siteAnswer){react('agree',siteAnswer,'center');return;}
const weather=yakutWeatherRequest(command);
const correctionRequest=/(?:yanlış cevap|yanlış bilgi|bu yanlış|doğru değil|tekrar araştır|nereden öğrendin|nereden biliyorsun|kaynağı ne|emin misin|sen araştırmadın mı)/.test(command);
const webRequest=routeQuestion||correctionRequest||/(?:araştır|internet|kaynak|webde ara|güncel|son dakika|en son|maç|skor|kaç kaç|kim kazandı|kim yendi|fikstür|puan durumu|haber|döviz|dolar|euro|altın|borsa|ne yenir|nerede yenir|gezilecek|konser|etkinlik|sefer saati|taşınma yardımı|tahliye desteği|destek tutarı|hibe|kaç (?:tl|lira)|ne kadar yardım)/.test(command);
const officialResearch=/(?:yasal|kanun|mevzuat|güncel destek|kira yardımı)/.test(command);
if(!weather&&!webRequest&&yakutScenarioRequest(q)){react('agree',yakutScenarioAnswer(q),'center');return}
if(isDesktopWeb){
 if(isYakutOwnVoice(command)){traceMic('Masaüstü: kendi sesi dış aramadan engellendi');return;}
 if(command.length<=2||/^(?:ı+|a+|e+|o+|u+|m+|h+|hm+|hmm+|eh|ha|he|hı|ya|şey|eee|ııı|mmm|bi|bir|ve|de|da|ki|mi|mı|mu|mü|ne|bu|şu|o)$/.test(command)){
  traceMic('Masaüstü: kısa gürültü yok sayıldı: '+command);return;
 }
}
if(yakutChatController)return;
processingSpeech=true;
 if(!weather){yakutWeatherPending='';yakutWeatherCity='';}
 if(weather?.ask){
  yakutWeatherPending=weather.period;
  const reply=siteSpeech['hava-sehir'];
  rememberYakutTurn(q,reply);
  processingSpeech=false;react('agree',reply,'center');return;
 }
 if(weather){yakutWeatherPending='';yakutWeatherCity=weather.city;}
 let answer=siteSpeech['dis-yanit-hatasi'];
 let externalAnswer=false;
 const url=new URL(yakutChatEndpoint());
 const research=true; // All questions reaching this external branch use verified web research; site commands above remain local.
 // External lookup only: acknowledge the wait once, without repeating the question.
 // Keep all local commands, microphone and voice engine untouched.
 const acknowledgement=research&&yakutVoice?.ready
  ?speak('Hemen bakıp cevap vereyim.',{external:true})
  :Promise.resolve();
 const generation=yakutVoiceGeneration;
 const page=getYakutCurrentPage();
 const reference=(yakutPageSpeech(page.replace(/\.html$/,''))||yakutPageIntro(page)).slice(0,1500);
 const previousQuestion=[...yakutChatHistory].reverse().find(item=>item.role==='user')?.text||'';
 const researchQuestion=correctionRequest&&previousQuestion
  ?previousQuestion+' — Önceki yanıt yanlış bulundu. Resmî kaynaklardan güncel tutarı yeniden doğrula; farklı destek programlarını ayır. Kullanıcının itirazı: '+q
  :q;
 const datedWeather=weather?.city&&weather.period.startsWith('date:');
 const payload={question:(datedWeather?`${weather.city} ${weather.period.slice(5)} hava durumu tahmini, sıcaklık ve yağış`:researchQuestion).slice(0,500),reference,history:yakutChatHistory};
 const controller=new AbortController();
 yakutChatController=controller;
 queueListen(100);
  try{
  const ask=async search=>{
   const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...payload,research:search,weather:weather?.city&&!datedWeather?weather:undefined}),
    signal:AbortSignal.any([controller.signal,AbortSignal.timeout(isDesktopWeb?20000:(search?45000:25000))])});
   return response.ok?await response.json():null;
  };
  // Request research directly when the question already signals a need for current information.
  let result=await ask(research);
  const needsSearch=research||result?.answer?.trim()==='WEB_ARAMASI_GEREKLI';
  if(!research&&needsSearch)result=await ask(true);
  if(generation!==yakutVoiceGeneration||hidden)return;
  if(typeof result?.answer==='string'&&result.answer.trim()&&result.answer.trim()!=='WEB_ARAMASI_GEREKLI'){
   answer=result.answer.trim().replace(/\*\*/g,'');
   if(/(?:api\s*(?:key|anahtar)|access token|hesap (?:aç|oluştur|girin)|sign up|unauthorized|rate limit|invalid api)/i.test(answer)) answer=siteSpeech['dis-yanit-hatasi'];
   externalAnswer=true;
   rememberYakutTurn(q,answer);
  }else if(needsSearch)answer=siteSpeech['dis-arama-hatasi'];
 }catch(error){
  if(!controller.signal.aborted){
   console.warn('Yakut sohbet isteği:',error);
   answer=siteSpeech[research?'dis-arama-hatasi':'dis-yanit-hatasi'];
  }
 }finally{
  // Keep this question locked until the complete Emel acknowledgement finishes.
  await acknowledgement;
  if(yakutChatController===controller){yakutChatController=null;processingSpeech=false;}
 }
 if(generation!==yakutVoiceGeneration||hidden)return;
 processingSpeech=false;
react('agree',answer,'center',{external:externalAnswer});
}
function queueListen(delay=50){
 clearTimeout(listenRetry);
 if(!ready||!listenEnabled||hidden||recognition)return;
 const ms=Math.max(delay,micRestartAt-Date.now(),0);
 listenRetry=setTimeout(startSpeech,ms);
}
function releaseYakutMic(){
 clearTimeout(micStartTimer);
 const rec=recognition;
 recognition=null;micStarting=false;yakutFlushDesktopRecognition=null;
 try{rec?.abort()}catch(_){}
}
function stopListening(){
 if(androidWeb)window.__yakutKwsStop?.();
 if(persistentMobileTest)closePersistentMobile();
 endStopCapture();
 listenEnabled=false;clearTimeout(listenRetry);releaseYakutMic();
 releaseYakutMicStream();
 talk.hidden=false;
 talk.textContent='🎤 Mikrofonu Aç';
}
function releaseYakutMicStream(){
 yakutMicRequest=null;
 yakutMicStream?.getTracks().forEach(track=>track.stop());
 yakutMicStream=null;
}
let micTrackSilentCycles=0;
function prepareYakutMicStream(){
 // On desktop web, native rec.start() avoids Chromium 135+ MediaStreamTrack silent stalls across subpages.
 if(isDesktopWeb)return false;
 const chromeVersion=Number(navigator.userAgent.match(/\bChrom(?:e|ium)\/(\d+)/)?.[1]);
 if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent))return false;
 if(yakutUseDefaultMic||!(chromeVersion>=135)||!navigator.mediaDevices?.getUserMedia)return false;
 const existingTrack=yakutMicStream?.getAudioTracks()[0];
 if(existingTrack&&existingTrack.readyState==='live'&&!existingTrack.muted)return false;
 if(yakutMicStream)releaseYakutMicStream();
 if(yakutMicRequest)return true;
 const request=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
 yakutMicRequest=request;
 const micReqTimer=setTimeout(()=>{
  if(yakutMicRequest!==request)return;
  yakutMicRequest=null;
  yakutUseDefaultMic=true;
  traceMic('Masaüstü AEC zaman aşımı; standart mikrofon açılıyor');
  startSpeech();
 },2500);
 request.then(stream=>{
  clearTimeout(micReqTimer);
  if(yakutMicRequest===request){
   yakutMicStream=stream;
   const tr=stream.getAudioTracks()[0];
   if(tr)tr.onended=()=>{if(yakutMicStream===stream)yakutMicStream=null;};
   traceMic('Masaüstü AEC yankı önleyici mikrofon hazır');
  }else stream.getTracks().forEach(track=>track.stop());
 }).catch(()=>{
  clearTimeout(micReqTimer);
  if(yakutMicRequest===request)yakutUseDefaultMic=true;
 }).finally(()=>{
  clearTimeout(micReqTimer);
  if(yakutMicRequest!==request)return;
  yakutMicRequest=null;
  startSpeech();
 });
 return true;
}
function speechProblem(err){
 if(!listenEnabled||hidden)return;
 if(err==='not-allowed'||err==='service-not-allowed'){
  stopListening();talk.hidden=false;talk.style.removeProperty('display');talk.textContent='🎤 Mikrofon İzni';return;
 }
 if(err==='audio-capture'){
  if(isDesktopWeb){
   releaseYakutMicStream();
   micRestartAt=Date.now()+800;
   return;
  }
  stopListening();showDesktopTalk('🎤 Mikrofonu Aç');talk.hidden=false;talk.textContent='🎤 Mikrofonu Aç';return;
 }
 if(err==='aborted')return;
  if(err==='no-speech'){
   emptyRecognitionCount++;
   micRestartAt=Date.now()+(isDesktopWeb?30:Math.min(850,180*emptyRecognitionCount));
   return;
  }
 micFailureCount++;
 if(err==='network'){
    if(isDesktopWeb){
     micRestartAt=Date.now()+Math.min(3000,800*Math.min(micFailureCount,4));
     return;
    }
    if(micFailureCount>=4){if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)){micFailureCount=1;}else{stopListening();talk.textContent='🎤 Tekrar dene';return;}}
    micRestartAt=Date.now()+Math.min(15000,1500*micFailureCount);
 }else if(err==='language-not-supported'||err==='language-unavailable'){
  stopListening();return;
 }else{
  if(isDesktopWeb){
   micRestartAt=Date.now()+Math.min(2500,600*Math.min(micFailureCount,4));
   return;
  }
  if(micFailureCount>=5){stopListening();showDesktopTalk('🎤 Mikrofonu Aç');talk.textContent='🎤 Mikrofonu Aç';return;}
  micRestartAt=Date.now()+Math.min(5000,1000*micFailureCount);
 }
}
let yakutWakeUntil=0;
function startSpeech(){
 if(androidWeb)window.__yakutKwsStart?.();
 if(persistentMobileTest){if(ready&&listenEnabled&&!hidden&&!document.hidden)startPersistentMobile();return;}
 if(!ready||!listenEnabled||hidden||recognition||document.hidden||stopCapture)return;
 // Mobile must keep listening even during the greeting so 'sus' can interrupt it.
 const API=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!API){if(yakutAudioPlaying)startStopCapture();return}
 if(prepareYakutMicStream())return;
 const micTrack=yakutMicStream?.getAudioTracks()[0]||null;
 const rec=new API();recognition=rec;micStarting=true;
 rec.lang='tr-TR';rec.interimResults=true;rec.continuous=/Android/i.test(navigator.userAgent)?true:! /Android/i.test(navigator.userAgent);rec.maxAlternatives=isDesktopWeb?5:3;
 rec.onstart=()=>{traceMic('Mikrofon başladı');if(recognition!==rec)return;clearTimeout(micStartTimer);micStarting=false;if(isDesktopWeb){micFailureCount=0;if(micTrack)desktopAecFailures=0;if(yakutDesktopAudioReady()&&listenEnabled)hideDesktopTalk();}if(!speaking&&!processingSpeech)talk.textContent=isDesktopWeb?desktopTalkStatus():'🟢 Dinliyorum'};
 let finalText='';
 let interimText='';
 let recognizedResults=[];
 let nextResultIndex=0;
 let consumedInterim=false;
 let acceptedInput=false;
 let utteranceEnded=false;
 let speechStartedAt=0;
 let timer;
 const consumeResults=()=>{
  finalText='';interimText='';
  nextResultIndex=recognizedResults.length;
  consumedInterim=recognizedResults.some(result=>!result.isFinal);
 };
 yakutFlushDesktopRecognition=()=>{
  if(recognition!==rec)return;
  clearTimeout(timer);
  consumeResults();
  handledControlSlots.clear();
  speechStartedAt=0;
  utteranceEnded=false;
 };
 const submit=()=>{
  clearTimeout(timer);
  const freshSlice=recognizedResults.slice(nextResultIndex);
  const lastFreshResult=freshSlice.at(-1);
  let candidate=[finalText,interimText].filter(Boolean).join(' ').replace(/\s+/g,' ').trim();
  if(isDesktopWeb&&candidate&&freshSlice.length){
   const best=pickDesktopBestTranscript(freshSlice,candidate);
   if(best&&best!==candidate){
    traceMic('Masaüstü alternatif seçildi: '+best+' (ilk: '+candidate+')');
    candidate=best;
   }
  }
  consumeResults();
  if(recognition!==rec||!candidate||!listenEnabled||hidden)return false;
  if(isDesktopWeb){
   const unprefixed=stripDesktopEchoPrefix(candidate);
   if(unprefixed&&unprefixed!==normalizeYakutCommand(candidate)){
    traceMic('Masaüstü yankı öneki temizlendi: '+unprefixed);
    candidate=unprefixed;
   }
  }
  const normalized=normalizeYakutCommand(candidate);
  const wakeAcceptedUntil=yakutWakeUntil;
  const addressed=/^(?:hey )?yakut(?: |$)/.test(normalized);
  const active=speaking||processingSpeech||yakutAudioPlaying||yakutVoice?.playing||(!isDesktopWeb&&yakutDeferredSpeech);
  const paused=Boolean(yakutVoice?.paused);
  const desktopPausedReady=isDesktopWeb&&paused&&(Date.now()-yakutPausedAt>800);
  const possibleEcho=active||(speechStartedAt>0&&speechStartedAt<=yakutSpeechEndedAt)||Date.now()-yakutSpeechEndedAt<500;

  // A pending spoken page offer permits its own exact answers without a wake word.
  const desktopOfferBlocked=isDesktopWeb&&active;
  if(isDesktopWeb&&yakutOfferWaiting()&&!paused&&!desktopOfferBlocked&&lastFreshResult){
   const desktopOffer=pickDesktopOfferTranscript(lastFreshResult,!isDesktopOfferEchoWindow());
   if(desktopOffer&&acceptSpokenOffer(desktopOffer)){
    yakutWakeUntil=0;acceptedInput=true;return true;
   }
  }
  if(!desktopOfferBlocked&&acceptSpokenOffer(candidate)){
   yakutWakeUntil=0;acceptedInput=true;return true;
  }
  if(possibleEcho&&!addressed&&Date.now()>wakeAcceptedUntil&&isYakutOwnVoice(candidate))return false;
  if(!addressed&&(isYakutHomeCommand(normalized)||yakutPageCommand(normalized))){
   yakutWakeUntil=0;acceptedInput=true;
   return navigateFromRecognition(candidate);
  }
  if(addressed){
   const rest=normalized.replace(/^(?:hey )?yakut(?: |$)/,'');
   if(!rest||/^(?:dinle|konuş)$/.test(normalizeYakutCommand(rest))){
    stopYakutAnswer();yakutWakeUntil=Date.now()+12000;acceptedInput=true;
    talk.textContent='🟢 Dinliyorum';
    pendingSpeechGesture=findYakutGesture('agree');
    speak('Efendim, dinliyorum.');
    return true;
   }
   yakutWakeUntil=0;
   if(speaking||processingSpeech||yakutVoice?.paused)stopYakutAnswer();
   candidate=rest;
  }else{
   if((active||(paused&&!desktopPausedReady))&&Date.now()>wakeAcceptedUntil&&!yakutMotionCommand(normalized))return false;
   if(active||(paused&&!desktopPausedReady))stopYakutAnswer();
   yakutWakeUntil=0;
  }
  if(dispatchYakutControl([[{transcript:candidate}]])){acceptedInput=true;emptyRecognitionCount=0;micRestartAt=0;return true;}
  if(navigateFromRecognition(candidate)){acceptedInput=true;traceMic('Sayfa komutu (öncelikli): '+candidate);return true;}
  if(yakutVoice?.paused){
   if(desktopPausedReady&&!isYakutOwnVoice(candidate)){stopYakutAnswer();}
   else{traceMic('Bekleme modu: diğer konuşma yok sayıldı');return false;}
  }
  if(speaking||processingSpeech)return false;
  if(isDesktopWeb&&yakutDeferredSpeech&&yakutVoice?.ready)yakutDeferredSpeech=null;
  acceptedInput=true;
  if(isYakutRepeatedUtterance(candidate,speechStartedAt))return false;
  if(yakutVoice?.paused){if(isYakutOwnVoice(candidate))return false;stopYakutAnswer();}
  Promise.resolve(handle(candidate)).catch(error=>{
   console.warn('Yakut komut hatası:',error);
   processingSpeech=false;
  }).finally(()=>{
   if(!speaking&&!processingSpeech)queueListen(0);
  });
  return true;
 };
 const waitForSentenceEnd=()=>{
  clearTimeout(timer);
  // Short replies need not wait indefinitely for the browser's speech-end event.
  // Only act on a stable interim after the offer has finished playing.
  const offerIdle=()=>yakutOfferWaiting()&&!yakutVoice?.paused&&!speaking&&!processingSpeech&&!yakutAudioPlaying&&!yakutVoice?.playing&&!yakutDeferredSpeech;
  if(!finalText&&interimText&&offerIdle()&&(isYakutQuickOfferReply(interimText)||(isDesktopWeb&&isYakutDesktopOfferReply(interimText,true)))){
   const phrase=interimText, prompt=yakutCurrentPrompt, slot=recognizedResults.length-1;
   timer=setTimeout(()=>{
    const samePhrase=isDesktopWeb
     ?normalizeYakutOfferReply(interimText)===normalizeYakutOfferReply(phrase)
     :interimText===phrase;
    if(recognition!==rec||!listenEnabled||hidden||document.hidden||!offerIdle()||yakutCurrentPrompt!==prompt||!samePhrase)return;
    if(acceptSpokenOffer(phrase)){
     yakutWakeUntil=0;acceptedInput=true;
     if(slot>=0)handledControlSlots.set(slot,normalizeYakutCommand(recognizedResults[slot]?.[0]?.transcript||phrase));
     consumeResults();
     traceMic('Yakut hızlı bilgi onayı: '+normalizeYakutOfferReply(phrase));
    }
   },isDesktopWeb?(utteranceEnded?30:60):(utteranceEnded?150:350));
   return;
  }
  if(isDesktopWeb&&(finalText||interimText)){
   const combined=[finalText,interimText].filter(Boolean).join(' ').trim();
   const pageCmd=(isYakutHomeCommand(normalizeYakutCommand(combined))||yakutPageCommand(normalizeYakutCommand(combined)))
    ?combined:pickDesktopPageCommand(recognizedResults.slice(nextResultIndex).at(-1));
   if(pageCmd){
    if(isDesktopExplicitPageAction(pageCmd)){
     timer=setTimeout(submit,(finalText&&!interimText)||utteranceEnded?0:100);
     return;
    }
    timer=setTimeout(submit,(finalText&&!interimText)||utteranceEnded?0:300);
    return;
   }
  }
  if(finalText&&!interimText)timer=setTimeout(submit,isDesktopWeb?(utteranceEnded?0:120):(utteranceEnded?0:250));
  else if(utteranceEnded&&interimText)timer=setTimeout(submit,isDesktopWeb?150:180);
  else if(isDesktopWeb&&(finalText||interimText))timer=setTimeout(submit,finalText?450:650);
 };
 rec.onspeechstart=()=>{
  if(recognition!==rec)return;
  if((finalText||interimText)&&(!isDesktopWeb||Date.now()-lastRecognitionActivity>1400))submit();
  if(recognition!==rec)return;
  // A new utterance can reuse a slot when the browser dropped an interim result.
  if(consumedInterim){
   nextResultIndex=recognizedResults.filter(result=>result.isFinal).length;
   for(const slot of handledControlSlots.keys())if(slot>=nextResultIndex)handledControlSlots.delete(slot);
   consumedInterim=false;
  }
  speechStartedAt=Date.now();lastRecognitionActivity=Date.now();micTrackSilentCycles=0;utteranceEnded=false;clearTimeout(timer);traceMic('Yeni konuşma algılandı');
  // Keep playback volume stable: recognition may hear Yakut's own greeting.
 };
 rec.onspeechend=()=>{utteranceEnded=true;waitForSentenceEnd();};
 // Renew a silent recognition session without touching playback or its queue.
 let lastRecognitionActivity=Date.now();
 const recognitionWatchdog=setInterval(()=>{
  if(recognition!==rec){clearInterval(recognitionWatchdog);return;}
  if(!listenEnabled||hidden||document.hidden||micStarting)return;
  if(persistentMobileTest)return;
  if(isDesktopWeb&&(speaking||processingSpeech||finalText.trim()||interimText.trim()))return;
  if(Date.now()-lastRecognitionActivity<(isDesktopWeb?15000:30000))return;
  if(finalText.trim()||interimText.trim())traceMic('Sağlık kontrolü: eski algılama metni temizleniyor');
  finalText='';interimText='';
  traceMic('Mikrofon sağlık kontrolü: oturum tazeleniyor');
  clearInterval(recognitionWatchdog);clearTimeout(timer);releaseYakutMic();micRestartAt=0;queueListen(isDesktopWeb?30:150);
 },1000);
 const handledControlSlots=new Map();
 rec.onresult=e=>{
  lastRecognitionActivity=Date.now();micTrackSilentCycles=0;
  if(micDebug)traceMic('Algılanan: '+Array.from(e.results).slice(e.resultIndex).map(r=>{
   const primary=r[0]?.transcript||'';
   if(!isDesktopWeb||r.length<=1)return primary;
   const alts=Array.from(r).slice(1).map(a=>a?.transcript).filter(Boolean);
   return alts.length?`${primary} [${alts.join(' / ')}]`:primary;
  }).join(' | '));
  if(recognition!==rec||!listenEnabled||hidden)return;
  micFailureCount=0;emptyRecognitionCount=0;
  clearTimeout(timer);
  const results=Array.from(e.results);
  recognizedResults=results;
  if(isDesktopWeb&&consumedInterim&&e.resultIndex<nextResultIndex){
   nextResultIndex=e.resultIndex;
   consumedInterim=false;
  }
  nextResultIndex=Math.min(nextResultIndex,results.length);
  const answerInProgress=speaking||processingSpeech||(!isDesktopWeb&&Boolean(yakutDeferredSpeech))||Boolean(yakutVoice?.playing);
  if(isDesktopWeb&&answerInProgress&&results.slice(e.resultIndex).some(r=>isYakutOwnVoice(r[0]?.transcript||'')))yakutEchoSeenDuringSpeech=true;
  // On desktop, never let a finalized pure-echo slot stay ahead of a newer user utterance slot.
  if(isDesktopWeb&&!answerInProgress){
   while(nextResultIndex<results.length-1&&results[nextResultIndex]?.isFinal&&isYakutOwnVoice(results[nextResultIndex]?.[0]?.transcript||'')){
    nextResultIndex++;
   }
  }
  // An interim result can grow into a stop or navigation command at the same index.
  const changed=results.slice(e.resultIndex).filter((result,i)=>{
   const idx=e.resultIndex+i;
   const norm=normalizeYakutCommand(result[0]?.transcript||'');
   if(!handledControlSlots.has(idx))return true;
   if(isDesktopWeb&&handledControlSlots.get(idx)!==norm){handledControlSlots.delete(idx);return true;}
   return Boolean(yakutPageCommand(norm)||(isDesktopWeb&&pickDesktopPageCommand(result)));
  });
  const markControlSlots=()=>{for(let i=e.resultIndex;i<results.length;i++)if(changed.includes(results[i]))handledControlSlots.set(i,normalizeYakutCommand(results[i]?.[0]?.transcript||''));};
  const wasPaused=Boolean(yakutVoice?.paused);
  const offerContinuation=!wasPaused&&yakutOfferWaiting()&&/^(?:devam et|devam)$/.test(normalizeYakutOfferReply(results.slice(nextResultIndex).at(-1)?.[0]?.transcript));
  if(androidWeb&&!offerContinuation&&dispatchYakutAndroidBargeIn(results.slice(e.resultIndex))){acceptedInput=true;markControlSlots();consumeResults();return;}
  // Kurumsal-only low latency test: exact primary interim command, before slot dedup.
  {
   const scanResults=isDesktopWeb?results.slice(e.resultIndex).reverse():[results.slice(e.resultIndex).at(-1)].filter(Boolean);
   let matchedFast='';
   const ownPromptNorm=' '+normalizeYakutCommand(isDesktopWeb?getYakutRecentSpeechText():yakutCurrentPrompt)+' ';
   for(const result of scanResults){
    const alts=isDesktopWeb&&result?Array.from(result).map(a=>a?.transcript||''):[result?.[0]?.transcript||''];
    for(const rawAlt of alts){
     const cmd=normalizeYakutCommand(rawAlt).replace(/^(?:yakut |lütfen )+/,'').replace(/ lütfen$/,'');
     if(!cmd)continue;
     const lastWord=cmd.split(' ').at(-1)||'';
     const desktopTailStop=isDesktopWeb&&/(?:^| )(?:sus|süs|şus|suz|susun|sussana|dur|durr|durun|dursana|bekle|yeter|kes|konuşma|sessiz ol)$/.test(cmd)&&!ownPromptNorm.includes(' '+lastWord+' ');
     const desktopTailResume=isDesktopWeb&&wasPaused&&/(?:^| )(?:devam|devam et|sürdür)$/.test(cmd);
     if(!desktopTailStop&&!desktopTailResume&&isYakutOwnVoice(cmd))continue;
     const fastStop=/^(?:sus|süs|şus|suz|susun|sussana|dur|durr|durun|dursana|bekle|yeter|kes|konuşma|sessiz ol|konuşmayı durdur|konuşmayı kes)$/.test(cmd)||desktopTailStop;
     const fastResume=wasPaused&&(/^(?:devam|devam et|sürdür)$/.test(cmd)||desktopTailResume);
     if(fastResume||(!wasPaused&&answerInProgress&&fastStop)){matchedFast=desktopTailStop?lastWord:cmd;break;}
    }
    if(matchedFast)break;
   }
   if(matchedFast){
    if(wasPaused)resumeYakutAnswer();else pauseYakutAnswer();
    acceptedInput=true;emptyRecognitionCount=0;micRestartAt=0;markControlSlots();consumeResults();
    traceMic('Kurumsal hızlı kontrol: '+matchedFast);
    if(!isDesktopWeb){clearInterval(recognitionWatchdog);releaseYakutMic();micRestartAt=0;queueListen(0);}
    traceMic('Kurumsal: yeni kontrol için temiz dinleme');return;
   }
  }
  // During playback accept deliberate interruptions and suppress unrelated speech.
  if(!changed.length)return;
  const rawHeard=normalizeYakutCommand(results.slice(nextResultIndex).map(r=>r[0]?.transcript||'').join(' '));
  const heard=isDesktopWeb?stripDesktopEchoPrefix(rawHeard):rawHeard;
  const desktopPageHit=isDesktopWeb?pickDesktopPageCommand(results.slice(nextResultIndex).at(-1)):'';
  const desktopFresh=results.slice(nextResultIndex);
  const desktopFinalPage=isDesktopWeb&&!answerInProgress&&desktopFresh.length&&desktopFresh.every(r=>r.isFinal)&&!isYakutOwnVoice(rawHeard)
   ?((isYakutHomeCommand(heard)||yakutPageCommand(heard))?heard:(desktopFresh.length===1?desktopPageHit:'')):'';
  if(desktopFinalPage){
   if(wasPaused)stopYakutAnswer();
   acceptedInput=true;emptyRecognitionCount=0;micRestartAt=0;markControlSlots();consumeResults();
   if(navigateFromRecognition(desktopFinalPage))return;
  }
  if(!wasPaused&&yakutOfferWaiting()){
   const fresh=results.slice(nextResultIndex);
   const last=fresh.at(-1);
   if(isDesktopWeb){
    if(!answerInProgress&&last){
     const desktopOffer=pickDesktopOfferTranscript(last,!isDesktopOfferEchoWindow());
     if(desktopOffer){
      if(last.isFinal){
       if(acceptSpokenOffer(desktopOffer)){
        yakutPendingDesktopOffer='';acceptedInput=true;markControlSlots();consumeResults();return;
       }
      }else{
       finalText='';interimText=desktopOffer;
       waitForSentenceEnd();return;
      }
     }
    }
   }else{
    if(last?.isFinal&&acceptSpokenOffer(last[0]?.transcript)){
     acceptedInput=true;markControlSlots();consumeResults();return;
    }
    if(last&&!last.isFinal&&isYakutQuickOfferReply(last[0]?.transcript)){
     finalText='';interimText=last[0].transcript;
     waitForSentenceEnd();return;
    }
   }
  }
  const blockWhilePaused=wasPaused&&!(isDesktopWeb&&(Date.now()-yakutPausedAt>800));
  if(isDesktopWeb&&answerInProgress&&Date.now()>yakutWakeUntil){
   const desktopAllowDuringSpeech=!isYakutOwnVoice(rawHeard)&&(/^(?:hey )?yakut(?: |$)/.test(heard)||isDesktopExplicitPageAction(heard)||isDesktopExplicitPageAction(desktopPageHit)||Boolean(yakutMotionCommand(heard)));
   if(!desktopAllowDuringSpeech){
    finalText='';interimText='';
    if(changed.every(r=>r.isFinal))consumeResults();
    return;
   }
  }else if((answerInProgress||blockWhilePaused)&&Date.now()>yakutWakeUntil&&! /^(?:hey )?yakut(?: |$)/.test(heard)&&!isYakutHomeCommand(heard)&&!yakutPageCommand(heard)&&!desktopPageHit&&!yakutMotionCommand(heard)){
   finalText='';interimText='';
   if(changed.every(r=>r.isFinal))consumeResults();
   return;
  }
  // Interrupt playback on an explicit wake word without consuming the growing question.
  if((answerInProgress||wasPaused)&&/^(?:hey )?yakut(?: |$)/.test(heard)&&!isYakutOwnVoice(heard)){
   stopYakutAnswer();yakutWakeUntil=Date.now()+12000;
   talk.textContent='🟢 Dinliyorum';
   traceMic('Yakut: erken araya girme');
  }
  const freshResults=results.slice(nextResultIndex);
  finalText=freshResults.filter(result=>result.isFinal)
   .map(result=>result[0].transcript.trim()).join(' ').trim();
  interimText=freshResults.filter(result=>!result.isFinal)
   .map(result=>result[0].transcript.trim()).join(' ').trim();
  // Some browsers end recognition with only an interim result.
  // Preserve the heard question instead of silently discarding it.
  waitForSentenceEnd();
 };
 rec.onerror=e=>{
  clearInterval(recognitionWatchdog);
  traceMic('Mikrofon hatası: '+e.error);
  if(recognition!==rec)return;
  clearTimeout(timer);releaseYakutMic();
  micLastError=e.error||'unknown';
  if(micTrack&&/^(?:audio-capture|not-allowed|service-not-allowed)$/.test(micLastError)){
   if(isDesktopWeb&&micLastError==='audio-capture'&&desktopAecFailures<1){
    desktopAecFailures++;releaseYakutMicStream();queueListen(300);return;
   }
   yakutUseDefaultMic=true;releaseYakutMicStream();queueListen(isDesktopWeb?150:0);return;
  }
  if(androidWeb&&navigator.mediaDevices?.getUserMedia&&/^(?:network|language-not-supported|language-unavailable)$/.test(micLastError)){
   persistentMobileTest=true;endStopCapture();startPersistentMobile();return;
  }
  if(!isDesktopWeb&&yakutAudioPlaying&&/^(?:network|audio-capture|service-not-allowed|language-not-supported|language-unavailable)$/.test(micLastError)){clearTimeout(listenRetry);startStopCapture();return;}
  if((speaking||processingSpeech)&&/^(?:no-speech|aborted|audio-capture)$/.test(micLastError)){micRestartAt=0;queueListen(isDesktopWeb?40:150);return;}
  speechProblem(micLastError);if(listenEnabled&&!hidden)queueListen(isDesktopWeb?40:180);
 };
 rec.onend=()=>{
  clearInterval(recognitionWatchdog);
  traceMic('Mikrofon oturumu bitti');
  if(recognition!==rec)return;
  clearTimeout(timer);
  if(finalText.trim()||interimText.trim())submit();
  if(recognition===rec){clearTimeout(micStartTimer);micStarting=false;recognition=null}
  if(listenEnabled&&!hidden){
    if(speaking||processingSpeech){micRestartAt=0;queueListen(isDesktopWeb?40:0);return;}
    if(!isDesktopWeb&&yakutAndroidBargeIn&&(yakutAudioPlaying||yakutVoice?.paused)){
     // Android recognition ends naturally between short utterances. During
     // playback, reopen promptly instead of applying idle/no-speech backoff.
     emptyRecognitionCount=0;micRestartAt=0;
     traceMic('Android: konuşma sırasında mikrofon yeniden açılıyor');
     queueListen(30);
     return;
    }
    if(!isDesktopWeb&&yakutAndroidBargeIn&&document.visibilityState==='visible'){
     // Android only: keep the next short recognition session ready during
     // an active chat; never change voice, command handling or desktop.
     emptyRecognitionCount=0;micRestartAt=0;
     queueListen(30);
     return;
    }
    if(acceptedInput){emptyRecognitionCount=0;micRestartAt=0;}
    if(!acceptedInput){
     emptyRecognitionCount++;
     micRestartAt=Date.now()+(isDesktopWeb?Math.min(80,30*Math.min(emptyRecognitionCount,3)):Math.min(850,180*emptyRecognitionCount));
    }
    talk.textContent=isDesktopWeb?desktopTalkStatus():'🎤 Yeniden dinliyorum';
    queueListen(/Android/i.test(navigator.userAgent)?90:isDesktopWeb?30:240);
   }
  else if(!listenEnabled)talk.textContent='🎤 YAKUT';
 };
 micStartTimer=setTimeout(()=>{
  if(recognition!==rec||!micStarting)return;
  releaseYakutMic();
  if(micTrack){
   if(isDesktopWeb&&desktopAecFailures<1){desktopAecFailures++;releaseYakutMicStream();queueListen(300);return;}
   yakutUseDefaultMic=true;releaseYakutMicStream();queueListen(isDesktopWeb?150:0);return;
  }
  if(!isDesktopWeb&&yakutAudioPlaying){startStopCapture();return;}
  speechProblem('start-failed');queueListen(150);
 },isDesktopWeb&&micTrack?3000:4500);
 try{if(micTrack)rec.start(micTrack);else rec.start()}catch(e){
  clearTimeout(micStartTimer);
  micStarting=false;if(recognition===rec)recognition=null;
  if(micTrack){
   if(isDesktopWeb&&desktopAecFailures<1){desktopAecFailures++;releaseYakutMicStream();queueListen(300);return;}
   yakutUseDefaultMic=true;releaseYakutMicStream();queueListen(isDesktopWeb?150:0);return;
  }
  speechProblem('start-failed');if(listenEnabled)queueListen(500);
 }
}
if(isDesktopWeb){
 let desktopSpeakingStuckAt=0;
 setInterval(()=>{
  if(!audioUnlocked&&yakutVoice?.ready&&!hidden)onYakutSoundReady();
  if(processingSpeech&&!yakutChatController&&!speaking)processingSpeech=false;
  if(speaking&&!yakutAudioPlaying&&!yakutVoice?.playing&&!processingSpeech){
   if(!desktopSpeakingStuckAt)desktopSpeakingStuckAt=Date.now();
   else if(Date.now()-desktopSpeakingStuckAt>5000){
    desktopSpeakingStuckAt=0;
    traceMic('Masaüstü: askıda kalan konuşma durumu kurtarıldı');
    finishYakutSpeech();
   }
  }else desktopSpeakingStuckAt=0;
  if(ready&&listenEnabled&&!hidden&&!document.hidden&&!recognition&&!micStarting&&!yakutMicRequest&&Date.now()>=micRestartAt){
   micRestartAt=0;
   startSpeech();
  }
 },1500);
}
talk.onclick=()=>{
 rememberYakutActivation();
 if(isDesktopWeb&&yakutDesktopAudioReady()&&(speaking||yakutAudioPlaying||yakutVoice?.playing)){
  stopYakutAnswer();
  return;
 }
 // A real click is required by some browsers to unlock Web Audio playback.
 listenEnabled=true;micFailureCount=0;emptyRecognitionCount=0;micRestartAt=0;
 if(isDesktopWeb){yakutUseDefaultMic=false;desktopAecFailures=0;micTrackSilentCycles=0;releaseYakutMic();releaseYakutMicStream();}
 startSpeech();
 resumeYakutSound();
};
close.onclick=()=>{
hidden=!hidden;stage.style.display=hidden?'none':'block';
if(hidden){stopListening();cancelYakutSpeech()}
close.textContent=hidden?'Göster':'✕';
if(androidWeb||isDesktopWeb){talk.hidden=hidden;if(!hidden)talk.style.removeProperty('display');}else talk.style.setProperty('display','none','important');
if(!hidden){if(androidWeb||isDesktopWeb)listenEnabled=true;positionStage();resumeYakutSound();if(isDesktopWeb)queueListen(50);}
};
window.addEventListener('resize',()=>{posX=Math.max(-stage.offsetWidth,Math.min(posX,innerWidth-stage.offsetWidth));targetX=Math.max(0,Math.min(targetX,innerWidth-stage.offsetWidth));positionStage()});
function addYakutChestLogo() {
 const chest = model.getObjectByName('Spine02') || model.getObjectByName('mixamorigSpine2');
 if (!chest) return;
 const artwork = document.createElement('canvas');
 artwork.width = 400;
 artwork.height = 350;
 const paint = artwork.getContext('2d', {willReadFrequently: true});
 if (!paint) return;
 const texture = new THREE.CanvasTexture(artwork);
 texture.colorSpace = THREE.SRGBColorSpace;
 texture.anisotropy = 4;
 const centerDepth = [0.0788, 0.0916, 0.0998, 0.1051, 0.1085, 0.1109, 0.1118, 0.1114, 0.1087];
 const sideDepth = [0.0696, 0.0850, 0.0930, 0.0991, 0.1028, 0.1036, 0.1024, 0.1001, 0.0958];
 const geometry = new THREE.PlaneGeometry(0.105, 0.092, 12, centerDepth.length - 1);
 const vertices = geometry.attributes.position;
 for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i);
  const y = vertices.getY(i);
  const row = Math.floor(i / 13);
  const edgeWeight = (x / 0.0525) ** 2;
  const depth = THREE.MathUtils.lerp(centerDepth[row], sideDepth[row], edgeWeight);
  vertices.setXYZ(i, x, 0.648 + y, depth + 0.0035);
 }
 const material = new THREE.MeshBasicMaterial({
  map: texture,
  alphaTest: 0.35,
  toneMapped: false
 });
 const logo = new THREE.Mesh(geometry, material);
 logo.frustumCulled = false;
 model.add(logo);
 chest.attach(logo);
 // Use the same vector artwork as the site header, with a stacked wordmark for the chest.
 const emblem = new Path2D('M0 68 29 49V175H0ZM37 27 75 0V99L84 92V42L124 68 75 109V140L105 175H37ZM92 124 123 99V161Z');
 paint.fillStyle = '#0755a6';
 paint.save();
 paint.translate(144, 8);
 paint.scale(.9, .9);
 paint.fill(emblem);
 paint.restore();
 paint.font = 'bold 78px Arial, sans-serif';
 paint.textAlign = 'center';
 paint.fillText('KUMTAŞ', 200, 246, 376);
 paint.fillText('İNŞAAT', 200, 326, 376);
 texture.needsUpdate = true;
}

function startYakutSession(){
 if(ready)return;
 clearTimeout(yakutStartTimer);
 ready=true;
 try{setupYakutHelp()}catch(error){console.warn("Yakut rehberi:",error)}
 listenEnabled=true;
 yakutPageOfferPending=false;
 try{
  if(!yakutFreshReload&&sessionStorage.getItem('yakutGreeted')==='1'){
   openingSpoken=true;openingGreeted=true;yakutFirstGreetingDone=true;
  }
  const page=getYakutCurrentPage();
  yakutAddressPending=page==='iletisim.html'&&sessionStorage.getItem('yakutAddressPending')==='1';
  sessionStorage.removeItem('yakutAddressPending');
  const pageOffer=sessionStorage.getItem('yakutPageOffer');
  sessionStorage.removeItem('yakutPageOffer');
  yakutPendingPageSpeech=page!=='index.html'||pageOffer==='anlat:'+page;
  yakutPageOfferPending=yakutPendingPageSpeech;
 }catch(e){}
 // Start sound and native mic uniformly across all 21 pages on desktop.
 resumeYakutSound();
 if(isDesktopWeb)queueListen(40);
 else if(audioUnlocked||restoreYakutActivation())queueListen(0);
}
window.addEventListener('pagehide',()=>{
 stopListening();
 cancelYakutSpeech();
 audioUnlocked=false;
});
window.addEventListener('pageshow',event=>{
 if(!event.persisted)return;
 listenEnabled=true;
 if(yakutGreetingInProgress){
  yakutGreetingInProgress=false;yakutOpeningBow=false;moveTo(yakutAutoPlace());
 }
 resumeYakutSound();
 queueListen(120);
});
async function init(){
try{
const [three,{GLTFLoader}]=await Promise.all([
import('https://esm.sh/three@0.164.1'),
import('https://esm.sh/three@0.164.1/examples/jsm/loaders/GLTFLoader.js')
]);THREE=three;
const renderer=new THREE.WebGLRenderer({canvas:stage.querySelector('canvas'),alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,androidWeb?1.5:2));
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,50);
camera.position.set(0,0,3.3);camera.lookAt(0,0,0);
scene.add(new THREE.HemisphereLight(0xe7f8ff,0x273c57,2.6));
const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(-4,5,6);scene.add(light);
const fill=new THREE.DirectionalLight(0x46bbff,1.6);fill.position.set(4,4,-2);scene.add(fill);
const modelData=await yakutModelData;
if(modelData instanceof Error)throw modelData;
const gltf=await new GLTFLoader().parseAsync(modelData,new URL('.',url).href);model=gltf.scene;
const bbox=new THREE.Box3().setFromObject(model);
addYakutChestLogo();
const size=bbox.getSize(new THREE.Vector3()),center=bbox.getCenter(new THREE.Vector3());
normalScale=1.55/Math.max(size.y,0.01);
model.scale.setScalar(normalScale);model.position.set(-center.x*normalScale,-center.y*normalScale,-center.z*normalScale);
basePosition=model.position.clone();
model.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false;
 if(o.morphTargetDictionary&&!face&&Object.keys(o.morphTargetDictionary).some(n=>/jawOpen|viseme|blink/i.test(n)))face=o;
});
scene.add(model);mixer=new THREE.AnimationMixer(model);
gltf.animations.forEach(c=>clips[c.name]=mixer.clipAction(c));
mixer.addEventListener('finished',event=>{if(event.action!==current)return;if(yakutOpeningBow){completeYakutOpening();return}if(phase==='reacting'||phase==='greeting'){phase='idle';play('wait');walkTimer=0}});
let greetedBefore=false;
try{greetedBefore=sessionStorage.getItem('yakutGreeted')==='1'}catch(_){}
// Every full load starts from the same left-hand position, including refresh.
// Walk to the center/right only after the initial greeting when requested.
posX=yakutAutoPlace();
targetX=posX;model.rotation.y=0;phase='idle';play('wait');
positionStage();
startYakutSession();
if(audioUnlocked)queueListen(0);
const clock=new THREE.Clock();
let lastCanvasWidth=0,lastCanvasHeight=0;
let blinkTime=0,blinkAt=2.5,blinkPhase=0;
const speakingArms=[];
model.traverse(bone=>{
 if(bone.isBone&&/^(?:L_Upperarm|R_Upperarm|(?:mixamorig:?)?(?:Left|Right)Arm)$/.test(bone.name))
  speakingArms.push({bone,pose:bone.quaternion.clone(),side:/^(?:L_|(?:mixamorig:?)?Left)/.test(bone.name)?1:-1});
});
const gestureAxis=new THREE.Vector3(0,0,1),gestureTurn=new THREE.Quaternion();
let gestureTime=0,gestureLevel=0;
const headBone=model.getObjectByName('Head'),headPose=new THREE.Quaternion(),headTilt=new THREE.Quaternion(),headAxis=new THREE.Vector3(1,0,0);
function frame(){
if(!stage.isConnected)return;requestAnimationFrame(frame);
const dt=Math.min(clock.getDelta(),.06),rect=stage.getBoundingClientRect();
const canvasW=Math.max(Math.round(rect.width),1),canvasH=Math.max(Math.round(rect.height),1);
if(canvasW!==lastCanvasWidth||canvasH!==lastCanvasHeight){
 lastCanvasWidth=canvasW;lastCanvasHeight=canvasH;
 renderer.setSize(canvasW,canvasH,false);
 camera.aspect=canvasW/canvasH;camera.updateProjectionMatrix();
}
if(!hidden){
mixer.update(dt);
if(headBone){headPose.copy(headBone.quaternion);const tilt=current===clips.bow?35:5;headBone.quaternion.multiply(headTilt.setFromAxisAngle(headAxis,THREE.MathUtils.degToRad(tilt)));}
gestureTime+=dt;
gestureLevel=THREE.MathUtils.damp(gestureLevel,yakutAudioPlaying&&(phase==='idle'||phase==='reacting')&&!yakutGreetingInProgress?1:0,5,dt);
for(const {bone,pose,side} of speakingArms){
 pose.copy(bone.quaternion);
 if(gestureLevel<.001||!bone.parent)continue;
 const left=side===1;
 const child=model.getObjectByName(left?'L_Forearm':'R_Forearm')||model.getObjectByName(left?'mixamorig:LeftForeArm':'mixamorig:RightForeArm')||model.getObjectByName(left?'LeftForeArm':'RightForeArm');
 if(!child)continue;
 const from=child.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
 const mq=model.getWorldQuaternion(new THREE.Quaternion());
 const right=new THREE.Vector3(1,0,0).applyQuaternion(mq);
 const other=model.getObjectByName(left?'R_Upperarm':'L_Upperarm')||model.getObjectByName(left?'mixamorig:RightArm':'mixamorig:LeftArm');
 if(other&&bone.getWorldPosition(new THREE.Vector3()).sub(other.getWorldPosition(new THREE.Vector3())).dot(right)<0)right.negate();
 const down=new THREE.Vector3(0,-1,0).applyQuaternion(mq);
 const target=right.multiplyScalar(.82).addScaledVector(down,.57).normalize();
 const amount=gestureLevel*(.85+.15*Math.sin(gestureTime*1.8));
 const to=from.clone().lerp(target,amount).normalize();
 const parentInverse=bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
 from.applyQuaternion(parentInverse);to.applyQuaternion(parentInverse);
 bone.quaternion.premultiply(gestureTurn.setFromUnitVectors(from,to));
}
// Preserve authored greeting and other explicit gestures.
if(phase==='walking'){
const step=(innerWidth<650?65:105)*dt;
if(Math.abs(targetX-posX)<=step){posX=targetX;phase='idle';model.rotation.y=0;play('wait');walkTimer=0;
 if(pendingSpeechGesture&&yakutAudioPlaying){const gesture=pendingSpeechGesture;pendingSpeechGesture=null;play(gesture,true);phase='reacting'}
 if(yakutIsGreetingWalking)finishYakutGreetingWalk();
}else{posX+=Math.sign(targetX-posX)*step;}
positionStage();
}
if(face&&current!==clips.YAKUT_Yuz_Goz_Dudak&&current!==clips.YAKUT_Tam_Canli_Akis){
blinkTime+=dt;
if(blinkTime>=blinkAt){blinkTime=0;blinkAt=2.6+Math.random()*3.9;blinkPhase=.17;}
const blink=blinkPhase>0?Math.sin(Math.PI*(1-Math.max(0,blinkPhase)/.17)):0;
blinkPhase=Math.max(0,blinkPhase-dt);
let amp=yakutAudioPlaying?.35:0;
if(yakutAudioPlaying&&yakutVoice)amp=yakutVoice.getLevel();
for(const [name,i] of Object.entries(face.morphTargetDictionary)){
const isMouth=/jawOpen|viseme_/i.test(name);
const isBlink=/eyeBlink|blinkLeft|blinkRight|eyesClosed|blink/i.test(name);
if(!isMouth&&!isBlink)continue; // Keep authored facial expressions intact.
const vowel=['A','O','U','E','MBP'][Math.floor(gestureTime*9)%5];
 const influence=isBlink?blink:/jawOpen/i.test(name)?Math.min(1,amp*.845):name.toUpperCase()===('VISEME_'+vowel)?Math.min(1,amp*.624):0;
face.morphTargetInfluences[i]=THREE.MathUtils.damp(face.morphTargetInfluences[i],influence,48,dt)}
}
}
renderer.render(scene,camera);
if(!characterRendered&&!hidden){
 characterRendered=true;
 requestAnimationFrame(()=>{if(audioUnlocked)onYakutSoundReady();});
}
if(!hidden){if(headBone)headBone.quaternion.copy(headPose);for(const {bone,pose} of speakingArms)bone.quaternion.copy(pose);}
}frame();
}catch(err){
console.error('YAKUT V9 modeli yüklenemedi:',err);stage.remove();
model=null;
androidVoiceOnly=androidWeb;
if(isDesktopWeb)characterRendered=true;
if((androidVoiceOnly||isDesktopWeb)&&audioUnlocked)onYakutSoundReady();
if(yakutIsGreetingWalking)finishYakutGreetingWalk();
else if(yakutOpeningBow)completeYakutOpening();
startYakutSession();
}}
window.kumtasCanRefresh=()=>!speaking&&!processingSpeech&&!yakutAudioPlaying&&!yakutVoice?.playing&&!yakutVoice?.paused&&!yakutDeferredSpeech&&!yakutIsGreetingWalking&&!recognition&&!micStarting&&phase==='idle';
yakutStartTimer=setTimeout(startYakutSession,0);
init();
})();
