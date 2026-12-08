
document.addEventListener('DOMContentLoaded', function(){
  document.querySelectorAll('img').forEach(function(img){
    img.addEventListener('error', function(){
      var c = img.closest('.project-card,.step-card,.card');
      if(c) c.classList.add('image-missing');
      img.remove();
    });
  });

  document.querySelectorAll('[data-whatsapp-form]').forEach(function(form){
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var data = new FormData(form);
      var lines = ['Merhaba, kentsel dönüşüm ön değerlendirme istiyorum.'];
      data.forEach(function(v,k){ if(String(v).trim()) lines.push(k + ': ' + v); });
      window.open('https://wa.me/905431813485?text=' + encodeURIComponent(lines.join('\n')), '_blank');
    });
  });

  function activateGalleryLightbox(){
  if(document.querySelector('.img-lightbox')) return;
  var zoomImages = Array.prototype.slice.call(document.querySelectorAll('.project-card img, .step-card img'));
  if(zoomImages.length){
    var currentIndex = 0;
    var lightbox = document.createElement('div');
    lightbox.className = 'img-lightbox';
    lightbox.setAttribute('aria-hidden','true');
    lightbox.innerHTML = '<div class="img-lightbox-inner">' +
      '<button class="img-lightbox-close" type="button" aria-label="Kapat">×</button>' +
      '<button class="img-lightbox-prev" type="button" aria-label="Önceki görsel">‹</button>' +
      '<img src="" alt="">' +
      '<button class="img-lightbox-next" type="button" aria-label="Sonraki görsel">›</button>' +
      '<div class="img-lightbox-caption"></div>' +
      '</div>';
    document.body.appendChild(lightbox);

    var lbImg = lightbox.querySelector('img');
    var caption = lightbox.querySelector('.img-lightbox-caption');
    var closeBtn = lightbox.querySelector('.img-lightbox-close');
    var prevBtn = lightbox.querySelector('.img-lightbox-prev');
    var nextBtn = lightbox.querySelector('.img-lightbox-next');

    function imageTitle(img){
      var card = img.closest('.project-card,.step-card');
      var title = card ? card.querySelector('h3,b') : null;
      return (title && title.textContent.trim()) || img.getAttribute('alt') || '';
    }
    function show(index){
      if(!zoomImages.length) return;
      currentIndex = (index + zoomImages.length) % zoomImages.length;
      var img = zoomImages[currentIndex];
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || '';
      caption.textContent = imageTitle(img);
      lightbox.classList.add('open');
      lightbox.setAttribute('aria-hidden','false');
      document.body.style.overflow = 'hidden';
    }
    function close(){
      lightbox.classList.remove('open');
      lightbox.setAttribute('aria-hidden','true');
      lbImg.src = '';
      document.body.style.overflow = '';
    }
    function move(step){ show(currentIndex + step); }

    zoomImages.forEach(function(img, idx){
      img.setAttribute('title','Büyütmek için tıklayın');
      img.addEventListener('click', function(){ show(idx); });
    });
    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', function(e){ e.stopPropagation(); move(-1); });
    nextBtn.addEventListener('click', function(e){ e.stopPropagation(); move(1); });
    lightbox.addEventListener('click', function(e){ if(e.target === lightbox) close(); });
    lbImg.addEventListener('click', function(e){ e.stopPropagation(); });
    document.addEventListener('keydown', function(e){
      if(!lightbox.classList.contains('open')) return;
      if(e.key === 'Escape') close();
      if(e.key === 'ArrowLeft') move(-1);
      if(e.key === 'ArrowRight') move(1);
    });
  }
  }
  document.addEventListener('yakut:gallery-ready',activateGalleryLightbox);
  activateGalleryLightbox();
});

/* Responsive header CTA; independent of Yakut audio and recognition. */
(function(){
 var style=document.createElement('style');
 style.textContent='.header .nav-cta{background:#092340!important;color:#ffe5a0!important;border:1px solid #d7b66c;border-radius:10px;padding:10px 14px!important;font-size:14px;flex:0 0 auto;box-shadow:none!important;animation:none!important;white-space:nowrap}.header .nav-cta:hover{background:#153653!important}.header .navwrap{height:auto;min-height:76px;flex-wrap:wrap;gap:10px 16px;padding-block:8px}.header .navwrap .menu{min-width:0;flex:1 1 auto;flex-wrap:wrap;white-space:normal}.header .navwrap .menu a{white-space:nowrap;padding-block:10px}@media(max-width:900px){.header .navwrap{min-height:54px}.header .navwrap .menu{flex-wrap:nowrap;flex-basis:100%;overflow-x:auto}.header .nav-cta{display:none}}';
 document.head.appendChild(style);
 // Fresh document navigation for internal page links, not audio or external links.
 document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;
  var u=new URL(a.href,location.href);if(u.origin!==location.origin||!(/\.html$/i.test(u.pathname)||u.pathname==='/')||u.hash)return;
  u.searchParams.set('_fresh',Date.now().toString());a.href=u.href;
 },true);
})();

/* Desktop visual alignment only. */
(function(){var s=document.createElement('style');s.textContent='@media(min-width:901px){.hero-clean-logo svg{width:min(96%,1100px)!important;transform:scaleX(1.25);transform-origin:center;max-width:80%}#yakut-v9{bottom:-30px!important}}';document.head.appendChild(s);})();

/* Independent freshness monitor */
(function(){if(window.KumtasNativeBridge||new URLSearchParams(location.search).has('yakutapk'))return;var s=document.createElement('script');s.src='/kumtas-auto-update.js?v=20261206-release';s.async=true;document.head.appendChild(s);})();

/* Meta advertising pixel — opt-in only; no form data. */
(function(){
 if(window.KumtasNativeBridge||new URLSearchParams(location.search).has('yakutapk')||!/^\/(?:index\.html|kurumsal\.html|kentsel-donusum\.html|projelerimiz\.html|hizmetlerimiz\.html|bolgeler(?:imiz)?\.html|sss\.html|iletisim\.html|imar-plani\.html|malzeme-listesi\.html|basvuru\.html|[a-z]+-kentsel-donusum\.html)?$/.test(location.pathname))return;
 var key='kumtas_meta_consent_v2',started=false, panel;
 function read(){try{return localStorage.getItem(key)}catch(e){return null}}
 function start(){if(started)return;started=true;
 !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
 fbq('consent','grant');fbq('init','4501009390216852');fbq('track','PageView');
 if(/^\/(?:kentsel-donusum|hizmetlerimiz|[a-z]+-kentsel-donusum)\.html$/.test(location.pathname))fbq('track','ViewContent',{content_category:'Kentsel dönüşüm hizmetleri'});

 }
 function event(name,params){if(started&&read()==='yes'&&typeof window.fbq==='function')window.fbq('track',name,params)}
 document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;
  var href=a.getAttribute('href')||'';
  if(/^tel:/i.test(href))event('Contact',{contact_method:'Phone'});
  else if(/^https?:\/\/(?:wa\.me|api\.whatsapp\.com|web\.whatsapp\.com|whatsapp\.com)(?:\/|$)/i.test(href)||/^whatsapp:/i.test(href))event('Contact',{contact_method:'WhatsApp'});
 },true);
 document.addEventListener('submit',function(e){
  if(e.target.matches&&e.target.matches('form[data-whatsapp-form]')&&e.target.checkValidity())event('Lead',{content_name:'Free assessment request',submission_method:'WhatsApp handoff'});
 },true);
 function choose(v){try{localStorage.setItem(key,v)}catch(e){}if(v==='yes')start();else if(started&&window.fbq){fbq('consent','revoke');['_fbp','_fbc'].forEach(function(n){document.cookie=n+'=; Max-Age=0; path=/';document.cookie=n+'=; Max-Age=0; path=/; domain=.'+location.hostname});location.reload()}if(panel)panel.hidden=true}
 function ui(){var foot=document.createElement('div');foot.style.cssText='text-align:center;padding:8px;background:white;color:#0755a6';var settings=document.createElement('button');settings.type='button';settings.textContent='Çerez tercihleri';settings.style.cssText='background:white;color:#0755a6;border:1px solid #0755a6;border-radius:6px;padding:6px 12px;cursor:pointer';foot.appendChild(settings);document.body.appendChild(foot);
 panel=document.createElement('section');panel.setAttribute('aria-label','Reklam çerezleri');panel.style.cssText='position:fixed;top:12px;right:12px;width:min(360px,calc(100vw - 24px));z-index:2147483000;background:white;color:#14283d;border:1px solid #ccd5df;border-radius:12px;padding:16px;box-shadow:0 4px 24px #0003;font:14px/1.5 Arial,sans-serif;box-sizing:border-box';
 panel.innerHTML='<strong>Reklam çerezleri</strong><p>İzninizle Meta Pikseli, reklam performansını ölçmek ve kişiselleştirilmiş reklamlar için sayfa ziyaretlerinizi ve iletişim/başvuru butonlarıyla etkileşimlerinizi Meta ile paylaşır. Reddetmeniz site kullanımını etkilemez. Tercihinizi daha sonra değiştirebilirsiniz.</p><div style="display:flex;gap:8px"><button type="button" style="flex:1;padding:9px;border:1px solid #0755a6;background:white;color:#0755a6;border-radius:6px">Reddet</button><button type="button" style="flex:1;padding:9px;border:1px solid #0755a6;background:white;color:#0755a6;border-radius:6px">Kabul et</button></div>';
 document.body.appendChild(panel);var buttons=panel.querySelectorAll('button');buttons[0].onclick=function(){choose('no')};buttons[1].onclick=function(){choose('yes')};settings.onclick=function(){panel.hidden=false};panel.hidden=true;if(read()==='yes')start();
 }if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ui);else ui();
})();

(function(){
 if(!/Android/i.test(navigator.userAgent)||window.KumtasNativeBridge||new URLSearchParams(location.search).has('yakutapk')||/; wv\)/i.test(navigator.userAgent))return;
 document.documentElement.classList.add('kumtas-android-web');
 // Some pages omit the assistant scripts on Android. Reuse the shared engine after deferred scripts finish.
 async function loadAndroidYakut(){
  if(window.__yakutV9)return;
  function loadScript(file){
   return new Promise((resolve,reject)=>{
    const el=document.createElement('script');el.src=new URL(file,location.origin+'/');el.onload=resolve;el.onerror=reject;document.head.appendChild(el);
   });
  }
  try{
   if(!window.yakutSiteVoice)await loadScript('yakut-site-voice.js?v=kampanya-20261207');
   if(!window.__yakutV9)await loadScript('yakut-v9.js?v=android-restore-3d93cbe7');
  }catch(error){console.warn('Android Yakut yüklenemedi.',error);}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadAndroidYakut,{once:true});
 else if(document.readyState==='complete')loadAndroidYakut();
 else window.addEventListener('load',loadAndroidYakut,{once:true});
 const style=document.createElement('style');
 style.textContent=`
 @media(max-width:980px){
 html.kumtas-android-web body .header{position:relative!important;padding:8px 0!important}
 html.kumtas-android-web body .header .navwrap{display:flex!important;flex-direction:column!important;width:100%!important;gap:10px!important;padding:8px 12px!important}
 html.kumtas-android-web body .header .brand-company{justify-content:center!important;width:100%!important}
 html.kumtas-android-web body .header .navwrap .menu{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:2px!important;margin:0!important;overflow:visible!important;width:100%!important;padding:8px!important}
 html.kumtas-android-web body .header .navwrap .menu a{font-size:16px!important;min-height:36px!important;justify-content:center!important;text-align:center!important;white-space:normal!important;padding:4px 4px!important}
 html.kumtas-android-web body .header .navwrap .menu .nav-cta{grid-column:1/-1!important}
 html.kumtas-android-web body .hero-banner{display:flex!important;align-items:center!important;justify-content:center!important;height:auto!important;min-height:240px!important;padding:12px 0!important;overflow:hidden!important}
 html.kumtas-android-web body .hero-company-logo{position:static!important;width:100%!important;height:auto!important;max-width:100%!important;max-height:none!important;transform:none!important}
 html.kumtas-android-web body .container{max-width:100%!important}
 html.kumtas-android-web body .header-preview-videos{display:none!important}
 html.kumtas-android-web body .float-wa{right:12px!important;bottom:12px!important;font-size:14px!important;padding:10px 14px!important}
 }
 html.kumtas-android-web body #yakut-v9{width:clamp(150px,44vw,250px)!important;height:min(46dvh,365px)!important;bottom:calc(58px + env(safe-area-inset-bottom))!important}
 html.kumtas-android-web #yakut-v9-ui{bottom:calc(8px + env(safe-area-inset-bottom));max-width:calc(100vw - 12px);gap:4px}
 html.kumtas-android-web #yakut-v9-ui button{min-height:40px}
 html.kumtas-android-web #yakut-talk{max-width:40vw}
 html.kumtas-android-web body .float-wa{bottom:calc(55px + env(safe-area-inset-bottom))!important}
 `;
 document.head.appendChild(style);
})();

(function(){
 if(!document.documentElement.classList.contains('kumtas-android-web'))return;
 const s=document.createElement('style');s.textContent=`
 @media(max-width:980px){
 html.kumtas-android-web body .page-hero.kumtas-corporate-video{display:flex!important;flex-direction:column!important;aspect-ratio:auto!important;min-height:0!important;padding:0!important}
 html.kumtas-android-web body .kumtas-corporate-bg{position:relative!important;inset:auto!important;width:100%!important;height:auto!important;object-fit:contain!important;display:block!important;z-index:0!important}
 html.kumtas-android-web body .kumtas-corporate-video::before{display:none!important}
 html.kumtas-android-web body .kumtas-corporate-video>.container{padding:18px 14px!important;background:#102c44!important}
 html.kumtas-android-web body .kumtas-corporate-video h1{font-size:24px!important;line-height:1.2!important;margin-bottom:12px!important}
 html.kumtas-android-web body .kumtas-corporate-video p{font-size:15px!important}
 }`;document.head.appendChild(s);
})();

(function(){
 if(!document.documentElement.classList.contains('kumtas-android-web'))return;
 const menu=document.querySelector('.header .navwrap .menu');if(!menu)return;
 const button=document.createElement('button');button.type='button';button.className='android-menu-toggle';button.textContent='☰ Menü';button.setAttribute('aria-expanded','false');menu.id=menu.id||'android-main-menu';button.setAttribute('aria-controls',menu.id);menu.before(button);
 button.addEventListener('click',()=>{const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));button.textContent=open?'✕ Menüyü kapat':'☰ Menü';menu.classList.toggle('android-menu-open',open)});
 const s=document.createElement('style');s.textContent=`
 .android-menu-toggle{display:none}
 @media(max-width:980px){
 html.kumtas-android-web body .header .navwrap .android-menu-toggle{display:block;width:100%;min-height:46px;background:#0755a6;color:white;border:0;border-radius:10px;font-size:18px;font-weight:800;cursor:pointer}
 html.kumtas-android-web body .header .navwrap .menu:not(.android-menu-open){display:none!important}
 html.kumtas-android-web body .header .navwrap .menu.android-menu-open{display:grid!important}
 html.kumtas-android-web body .header .navwrap .menu a{min-height:44px!important}
 }`;document.head.appendChild(s);
})();

(function(){
 if(!document.documentElement.classList.contains('kumtas-android-web')||!/^\/(?:index\.html)?$/.test(location.pathname))return;
 const style=document.createElement('style');style.textContent=`
 @media(max-width:980px){
 html.kumtas-android-web body .hero{border-bottom:0!important}
 html.kumtas-android-web body .hero-banner{perspective:900px;min-height:0!important;padding:8px 0!important}
 html.kumtas-android-web body .hero-banner svg.hero-company-logo{width:145%!important;max-width:none!important;flex:0 0 auto!important;height:auto!important;transform-origin:center;animation:kumtasAndroidSpinFixed .85s ease-out 1 both!important}
 html.kumtas-android-web body .hero-bottom-area h1{font-size:clamp(22px,6vw,30px)!important;line-height:1.2!important}
 }
 @keyframes kumtasAndroidSpinFixed{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}
 @media(prefers-reduced-motion:reduce){html.kumtas-android-web body .hero-banner svg.hero-company-logo{animation:none!important}}
 `;document.head.appendChild(style);
})();

(function(){
 if(!document.documentElement.classList.contains('kumtas-android-web')||!/^\/(?:index\.html)?$/.test(location.pathname))return;
 const logo=document.querySelector('.hero-company-logo');if(!logo)return;
 const style=document.createElement('style');style.textContent=`
 @media(max-width:980px){
 html.kumtas-android-web body .hero-banner svg.hero-company-logo{width:185%!important;max-width:none!important;animation:none!important;filter:drop-shadow(2px 2px 0 #06396a) drop-shadow(3px 4px 2px #a3b9cc)!important;transform:rotateY(0deg)!important}
 html.kumtas-android-web body .hero-banner{perspective:850px;min-height:0!important;padding:0!important}
 html.kumtas-android-web body .hero-bottom-area{padding-bottom:24px!important}
 }`;document.head.appendChild(style);
 if(matchMedia('(max-width:980px)').matches&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
 const play=()=>{logo.animate([{transform:'perspective(850px) rotateY(0deg) scale(.92)'},{transform:'perspective(850px) rotateY(180deg) scale(.96)'},{transform:'perspective(850px) rotateY(360deg) scale(1)'}],{duration:1400,easing:'ease-in-out',fill:'none'});};
 // Remove competing important transform declarations during the animation using inline priority.
 const spin=()=>{const start=performance.now();function frame(now){const t=Math.min(1,(now-start)/1400);logo.style.setProperty('transform','perspective(850px) rotateY('+(360*(t*t*(3-2*t)))+'deg)','important');if(t<1)requestAnimationFrame(frame);else logo.style.removeProperty('transform')}requestAnimationFrame(frame)};
 setTimeout(spin,450);logo.addEventListener('click',spin);
 }
})();

(function(){
 if(!document.documentElement.classList.contains('kumtas-android-web')||!/^\/(?:index\.html)?$/.test(location.pathname))return;
 const hero=document.querySelector('.hero'),header=document.querySelector('.header'),logo=document.querySelector('.hero-company-logo');if(!hero||!header||!logo)return;
 const style=document.createElement('style');style.textContent=`
 @media(max-width:980px){
 html.kumtas-android-web body .hero{min-height:var(--android-hero-height,75dvh)!important;background:#fff!important;box-sizing:border-box!important;display:flex!important;flex-direction:column!important;justify-content:center!important;border:0!important}
 html.kumtas-android-web body .hero-banner svg.hero-company-logo g{fill:url(#androidMetalShine)!important}
 }`;document.head.appendChild(style);
 const fit=()=>hero.style.setProperty('--android-hero-height',Math.max(0,window.innerHeight-hero.getBoundingClientRect().top-window.scrollY)+'px');fit();window.addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(header);
 const ns='http://www.w3.org/2000/svg',gradient=document.createElementNS(ns,'linearGradient');gradient.id='androidMetalShine';gradient.setAttribute('gradientUnits','userSpaceOnUse');gradient.setAttribute('x1','-700');gradient.setAttribute('x2','0');gradient.setAttribute('y1','0');gradient.setAttribute('y2','300');
 for(const [offset,color] of [['0','#0755a6'],['.35','#0755a6'],['.48','#60b9f5'],['.52','#e1f6ff'],['.62','#167ac8'],['1','#0755a6']]){const stop=document.createElementNS(ns,'stop');stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);gradient.appendChild(stop)}
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches){const anim=document.createElementNS(ns,'animateTransform');anim.setAttribute('attributeName','gradientTransform');anim.setAttribute('type','translate');anim.setAttribute('values','0 0;2400 0;2400 0');anim.setAttribute('keyTimes','0;.45;1');anim.setAttribute('dur','4s');anim.setAttribute('repeatCount','indefinite');gradient.appendChild(anim)}
 logo.querySelector('defs').appendChild(gradient);
})();

(function(){
 if(!document.documentElement.classList.contains('kumtas-android-web'))return;
 const pages=['index.html','kurumsal.html','kentsel-donusum.html','projelerimiz.html','hizmetlerimiz.html','bolgeler.html','sss.html','imar-plani.html','malzeme-listesi.html','iletisim.html'];
 const current=location.pathname.split('/').pop()||'index.html',i=pages.indexOf(current);if(i<0)return;
 let start=null;
 function blocked(el){for(let n=el;n&&n!==document.body;n=n.parentElement){if(n.matches('input,textarea,select,button,a,video,iframe,[contenteditable],.menu,.android-menu-toggle'))return true;const css=getComputedStyle(n);if(/auto|scroll/.test(css.overflowX)&&n.scrollWidth>n.clientWidth+8)return true}return false}
 document.addEventListener('touchstart',e=>{start=null;if(e.touches.length!==1||blocked(e.target))return;const t=e.touches[0];if(t.clientX<24||t.clientX>innerWidth-24)return;start={x:t.clientX,y:t.clientY,time:Date.now()}},{passive:true});
 document.addEventListener('touchcancel',()=>start=null,{passive:true});
 document.addEventListener('touchend',e=>{if(!start)return;const p=start;start=null;const t=e.changedTouches[0],dx=t.clientX-p.x,dy=t.clientY-p.y;if(Date.now()-p.time>1000||Math.abs(dx)<85||Math.abs(dx)<Math.abs(dy)*1.8)return;const next=pages[i+(dx<0?1:-1)];if(next)location.assign(next==='index.html'?'./':next)},{passive:true});
})();

// Mobile navigation order, independent of cached markup.
document.addEventListener('DOMContentLoaded',function(){if(!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return;document.querySelectorAll('.header .menu').forEach(function(menu){var k=menu.querySelector('a[href="kurumsal.html"]'),m=menu.querySelector('a[href="malzeme-listesi.html"]');if(k&&m)m.after(k);});});

// Android only: keep the final three navigation links on one row.
(function(){if(!/Android/i.test(navigator.userAgent)||window.KumtasNativeBridge||new URLSearchParams(location.search).has('yakutapk')||/\bwv\b/i.test(navigator.userAgent))return;const style=document.createElement('style');style.textContent='html.kumtas-android-web body .header .navwrap .menu.android-menu-open{grid-template-columns:repeat(6,minmax(0,1fr))!important}html.kumtas-android-web body .header .navwrap .menu a{grid-column:span 3}html.kumtas-android-web body .header .navwrap .menu a[href="malzeme-listesi.html"],html.kumtas-android-web body .header .navwrap .menu a[href="kurumsal.html"],html.kumtas-android-web body .header .navwrap .menu a[href="iletisim.html"]:not(.nav-cta){grid-column:span 2;font-size:clamp(12px,3.5vw,16px)!important}html.kumtas-android-web body .header .navwrap .menu a[href="imar-plani.html"]{grid-column:1/-1}html.kumtas-android-web body .header .navwrap .menu .nav-cta{grid-column:1/-1!important}';document.head.appendChild(style);})();
