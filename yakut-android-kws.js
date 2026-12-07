/* Android mobile web: isolated local keyword spotting. Does not run on desktop or APK WebView. */
(()=>{'use strict';
const android=/Android/i.test(navigator.userAgent)&&!window.KumtasNativeBridge&&!/\bwv\b/i.test(navigator.userAgent)&&!new URLSearchParams(location.search).has('yakutapk');
if(!android||window.__yakutKwsStart)return;
const modelUrl=new URL('kws_tr_commands%281%29.tflite?v=45348eaf',document.currentScript.src).href;
const names=['diger','dur','sus','devam_et','yakut'];
const sr=16000,N=512,W=400,H=160,F=98,M=64;
let retryAfter=0,runner=null,loadPromise=null,ctx=null,stream=null,node=null,source=null,mute=null;
let running=false,loading=false,ring=new Float32Array(sr),write=0,total=0,resamplePhase=0,lastEval=0,lastTrigger=0,pending='',pendingAt=0,lastReport=0,inferenceBusy=false;
const trace=t=>window.__yakutKwsTrace?.('KWS: '+t);
function loadScript(url){
 return new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=url;s.async=true;s.onload=resolve;
  s.onerror=()=>reject(new Error('CDN_yuklenemedi'));
  document.head.appendChild(s);
 });
}
async function loadModel(){
 if(runner)return runner;
 if(loadPromise)return loadPromise;
 loadPromise=(async()=>{
  trace('Türkçe komut modeli hazırlanıyor');
  if(!window.tf?.tensor4d)await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
  if(!window.tflite)await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-tflite@0.0.1-alpha.10/dist/tf-tflite.min.js');
  window.tflite.setWasmPath('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-tflite@0.0.1-alpha.10/dist/');
  await window.tf.ready();
  if(typeof window.tflite?.loadTFLiteModel!=='function')throw new Error('TFLite runtime eksik');
  runner=await window.tflite.loadTFLiteModel(modelUrl,{numThreads:0});
  trace('Model hazır: dur / sus / devam et / Yakut');
  return runner;
 })().catch(e=>{loadPromise=null;trace('model yüklenemedi: '+(e.message||e));throw e});
 return loadPromise;
}
const hann=new Float32Array(W);
for(let i=0;i<W;i++)hann[i]=0.5-0.5*Math.cos(2*Math.PI*i/W);
const mel=f=>2595*Math.log10(1+f/700);
const inv=m=>700*(Math.pow(10,m/2595)-1);
const edges=Array.from({length:M+2},(_,i)=>inv(mel(50)+(mel(7600)-mel(50))*i/(M+1)));
const filters=Array.from({length:M},(_,i)=>{
 const start=edges[i],middle=edges[i+1],end=edges[i+2],factor=2/(end-start);
 const bins=[];
 for(let k=0;k<=N/2;k++){
  const hz=k*sr/N;
  if(hz<=start||hz>=end)continue;
  const w=(hz<middle?(hz-start)/(middle-start):(end-hz)/(end-middle))*factor;
  if(w>0)bins.push([k,w]);
 }
 return bins;
});
function fft(re,im){
 for(let i=1,j=0;i<N;i++){
  let bit=N>>1;
  for(;j&bit;bit>>=1)j^=bit;
  j^=bit;if(i<j){let v=re[i];re[i]=re[j];re[j]=v;v=im[i];im[i]=im[j];im[j]=v;}
 }
 for(let len=2;len<=N;len<<=1){
  const angle=-2*Math.PI/len,wr=Math.cos(angle),wi=Math.sin(angle);
  for(let i=0;i<N;i+=len){
   let cr=1,ci=0;
   for(let j=0;j<len/2;j++){
    const p=i+j,q=p+len/2,tr=cr*re[q]-ci*im[q],ti=cr*im[q]+ci*re[q];
    re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;
    const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr;
   }
  }
 }
}
function features(samples){
 const data=new Float32Array(F*M),re=new Float32Array(N),im=new Float32Array(N),power=new Float32Array(N/2+1);
 let maxDb=-Infinity;
 for(let frame=0;frame<F;frame++){
  re.fill(0);im.fill(0);
  const start=frame*H;
  for(let i=0;i<W;i++)re[i]=samples[start+i]*hann[i];
  fft(re,im);
  for(let k=0;k<power.length;k++)power[k]=re[k]*re[k]+im[k]*im[k];
  for(let m=0;m<M;m++){
   let e=0;for(const [k,w] of filters[m])e+=power[k]*w;
   const db=10*Math.log10(Math.max(e,1e-12));data[frame*M+m]=db;
   if(db>maxDb)maxDb=db;
  }
 }
 const ref=Math.max(maxDb,-60);
 for(let i=0;i<data.length;i++)data[i]=Math.max(-2,Math.min(2,(data[i]-ref+40)/40));
 return data;
}
function snapshot(){
 const out=new Float32Array(sr);
 const pos=write;
 out.set(ring.subarray(pos));out.set(ring.subarray(0,pos),sr-pos);
 return out;
}
function evaluate(){
 if(!running||!runner||inferenceBusy||total<sr)return;
 const now=performance.now();
 if(now-lastEval<220)return;
 lastEval=now;
 const sample=snapshot();
 let power=0;for(let i=0;i<sr;i++)power+=sample[i]*sample[i];
 const rms=Math.sqrt(power/sr);
 if(rms<0.006){pending='';return;}
 inferenceBusy=true;
 let input=null,output=null;
 try{
  input=window.tf.tensor4d(features(sample),[1,F,M,1],'float32');
  output=runner.predict(input);
  const score=Array.from((Array.isArray(output)?output[0]:output).dataSync());
  const ix=score.indexOf(Math.max(...score));
  const active=Boolean(window.__yakutKwsSpeaking?.());
  const limit=(ix===3?.74:ix===4?.75:.76)+(active?.08:0);
  if(now-lastReport>3500){trace('en yüksek: '+names[ix]+' '+score[ix].toFixed(2)+' / RMS '+rms.toFixed(3));lastReport=now;}
  if(ix===0||score[ix]<limit){pending='';return;}
  if(pending!==names[ix]||now-pendingAt>800){pending=names[ix];pendingAt=now;return;}
  if(now-lastTrigger<450)return;
  pending='';lastTrigger=now;
  trace('ALGILANDI: '+names[ix]+' '+score[ix].toFixed(2));
  window.__yakutKwsCommand?.(names[ix],score[ix]);
 }catch(e){trace('çıkarım hatası: '+(e.message||e));running=false;stop();}
 finally{
  input?.dispose?.();
  if(output)for(const x of Array.isArray(output)?output:[output])x?.dispose?.();
  inferenceBusy=false;
 }
}
async function start(){
 if(running||loading||document.hidden||Date.now()<retryAfter)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.AudioContext&&!window.webkitAudioContext){trace('mikrofon desteklenmiyor');return;}
 loading=true;
 try{
  await loadModel();
  if(document.hidden||running)return;
  const currentStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
  if(document.hidden){currentStream.getTracks().forEach(t=>t.stop());return;}
  stream=currentStream;ctx=new (window.AudioContext||window.webkitAudioContext)();
  await ctx.resume();
  source=ctx.createMediaStreamSource(stream);node=ctx.createScriptProcessor(2048,1,1);
  mute=ctx.createGain();mute.gain.value=0;source.connect(node);node.connect(mute);mute.connect(ctx.destination);
  ring.fill(0);write=total=0;resamplePhase=0;running=true;
  node.onaudioprocess=e=>{
   if(!running||document.hidden)return;
   const pcm=e.inputBuffer.getChannelData(0),rate=sr/ctx.sampleRate;
   for(let i=0;i<pcm.length;i++){
    resamplePhase+=rate;
    while(resamplePhase>=1){
     resamplePhase-=1;ring[write]=pcm[i];write=(write+1)%sr;total++;
    }
   }
   evaluate();
  };
  trace('yerel mikrofon ve komut algılama açık');
 }catch(e){retryAfter=Date.now()+15000;trace('başlatma hatası: '+(e.message||e));stop();}
 finally{loading=false;}
}
function stop(){
 running=false;
 if(node){node.onaudioprocess=null;try{node.disconnect()}catch(_){}node=null;}
 if(source){try{source.disconnect()}catch(_){}source=null;}
 if(mute){try{mute.disconnect()}catch(_){}mute=null;}
 stream?.getTracks().forEach(t=>t.stop());stream=null;
 ctx?.close().catch(()=>{});ctx=null;
}
window.__yakutKwsStart=start;window.__yakutKwsStop=stop;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(window.__yakutKwsShouldListen?.())start();});
window.addEventListener('pagehide',stop);
loadModel().catch(()=>{});
})();