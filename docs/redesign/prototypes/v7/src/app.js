(function(){
'use strict';
var d=document, root=d.documentElement, W=window;
var $=function(s,c){return (c||d).querySelector(s)}, $$=function(s,c){return [].slice.call((c||d).querySelectorAll(s))};
var rmq=W.matchMedia('(prefers-reduced-motion: reduce)');
var hoverOK=W.matchMedia('(hover: hover) and (pointer: fine)').matches;
var forcedOff=/[?&]motion=off\b/.test(location.search);

/* Header buttons whose accessible name depends on state and language (data-aria-<state>-<lang>, src/nav.mjs). */
function relabel(){
  var l=root.getAttribute('data-nl')==='pl'?'pl':'en';
  $$('[data-theme-cycle]').forEach(function(b){b.setAttribute('aria-label',b.getAttribute('data-aria-'+theme()+'-'+l))});
  $$('[data-motion-toggle]').forEach(function(b){b.setAttribute('aria-label',b.getAttribute('data-aria-'+(motion()==='paused'?'paused':'on')+'-'+l))});
}

/* ======================= theme: system | light | dark ======================= */
var TKEY='lintel-theme';
function theme(){return root.getAttribute('data-theme')||'system'}
function applyTheme(m){
  if(m==='light'||m==='dark')root.setAttribute('data-theme',m);else{root.removeAttribute('data-theme');m='system'}
  try{m==='system'?localStorage.removeItem(TKEY):localStorage.setItem(TKEY,m)}catch(e){}
  $$('[data-theme-set]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-theme-set')===m))});
  relabel();
  var c=m==='light'?'#F6F3ED':m==='dark'?'#161310':null;
  $$('meta[name=theme-color]').forEach(function(x){if(!x.dataset.orig)x.dataset.orig=x.content;x.content=c||x.dataset.orig});
}
applyTheme(theme());

/* ======================= motion: on | paused | off ======================= */
/* off = reduced motion or ?motion=off (final states, nothing scheduled). paused = visitor pressed Pause. */
var MKEY='lintel-motion', listeners=[];
function motion(){return root.getAttribute('data-motion')||'on'}
function live(){return motion()==='on'}
function setMotion(m,store){
  if(motion()==='off')return;
  root.setAttribute('data-motion',m);
  if(store){try{m==='paused'?localStorage.setItem(MKEY,'paused'):localStorage.removeItem(MKEY)}catch(e){}}
  $$('[data-motion-toggle]').forEach(function(b){b.setAttribute('aria-pressed',String(m==='paused'))});
  relabel();
  $$('[data-motion-set]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-motion-set')===m))});
  listeners.forEach(function(f){f(m)});
}
function onMotion(f){listeners.push(f)}
if(rmq.matches||forcedOff){root.setAttribute('data-motion','off')}
else{var stored=null;try{stored=localStorage.getItem(MKEY)}catch(e){}setMotion(stored==='paused'?'paused':'on')}
rmq.addEventListener&&rmq.addEventListener('change',function(e){if(e.matches){root.setAttribute('data-motion','off');listeners.forEach(function(f){f('off')})}});

d.addEventListener('click',function(e){
  var t=e.target.closest('[data-theme-set]');if(t){applyTheme(t.getAttribute('data-theme-set'));return}
  t=e.target.closest('[data-theme-cycle]');if(t){var o=['system','light','dark'];applyTheme(o[(o.indexOf(theme())+1)%3]);return}
  t=e.target.closest('[data-motion-toggle]');if(t){setMotion(motion()==='paused'?'on':'paused',true);return}
  t=e.target.closest('[data-motion-set]');if(t){setMotion(t.getAttribute('data-motion-set'),true);return}
});

/* ======================= nav (Phase 3f): mega-menu, mobile menu, EN/PL toggle ======================= */
/* Disclosure pattern (not role=menu): buttons with aria-expanded/aria-controls open plain link lists.
   Click or Enter/Space toggles; hover opens only on a fine pointer (never hover-only); Escape closes and
   returns focus; arrows move between top items and inside a panel; Tab is native. Links are placeholders
   (href="#", targets in data-href-en/-pl, the current one in title). */
var Nav=(function(){
  var hdr=$('#site-nav'), foot=$('#site-foot');if(!hdr)return {};
  var trigs=$$('.nav-trig',hdr), tops=$$('.nav-links>li>.nav-trig,.nav-links>li>.nav-a',hdr), scrim=$('[data-scrim]',hdr);
  var open=null, by=null, ht=0, lang='en';
  var mbtn=$('#mnav-btn'), mp=$('#mnav'), small=W.matchMedia('(max-width: 959px)');
  function panelOf(b){return d.getElementById(b.getAttribute('aria-controls'))}
  function links(p){return $$('a.mi',p)}
  function show(b,how){
    clearTimeout(ht);
    if(open===b){if(how==='click')by='click';return}
    if(open)hide(false);
    var p=panelOf(b);p.hidden=false;scrim.hidden=false;b.setAttribute('aria-expanded','true');
    void p.offsetWidth;p.classList.add('is-in');scrim.classList.add('is-in'); /* reflow, then fade (opacity/transform only) */
    open=b;by=how;
  }
  function hide(focus){
    clearTimeout(ht);if(!open)return;var b=open,p=panelOf(b);
    p.classList.remove('is-in');scrim.classList.remove('is-in');p.hidden=true;scrim.hidden=true;b.setAttribute('aria-expanded','false');
    open=null;by=null;if(focus)b.focus();
  }
  trigs.forEach(function(b){
    b.addEventListener('click',function(){if(open===b&&by!=='hover')hide(false);else show(b,'click')});
    if(hoverOK){
      var li=b.parentNode;
      li.addEventListener('mouseenter',function(){clearTimeout(ht);if(open&&open!==b)show(b,by==='click'?'click':'hover');else if(!open)ht=setTimeout(function(){show(b,'hover')},110)});
    }
  });
  if(hoverOK){
    hdr.addEventListener('mouseleave',function(){clearTimeout(ht);if(by==='hover')ht=setTimeout(function(){if(by==='hover')hide(false)},240)});
    hdr.addEventListener('mouseenter',function(){if(by==='hover')clearTimeout(ht)});
  }
  /* the scrim is visual only (pointer-events:none): a click outside closes the panel via the document handler */
  /* the panel's status line shows the target of the hovered or focused link */
  $$('[data-mega]',hdr).forEach(function(p){
    var out=$('.mega-path',p);
    function upd(e){var a=e.target.closest&&e.target.closest('a[data-ph]');if(a)out.textContent=a.title}
    p.addEventListener('pointerover',upd);p.addEventListener('focusin',upd);
  });
  hdr.addEventListener('focusout',function(){setTimeout(function(){if(open&&!hdr.contains(d.activeElement))hide(false)},0)});
  hdr.addEventListener('keydown',function(e){
    var k=e.key, t=e.target;
    if(k==='Escape'){
      if(open){e.preventDefault();hide(true);return}
      if(!mp.hidden){e.preventDefault();mClose(true);return}
      return;
    }
    var ti=tops.indexOf(t);
    if(ti>-1){
      var n=null;
      if(k==='ArrowRight')n=tops[(ti+1)%tops.length];
      else if(k==='ArrowLeft')n=tops[(ti-1+tops.length)%tops.length];
      else if(k==='Home')n=tops[0];else if(k==='End')n=tops[tops.length-1];
      if(n){e.preventDefault();n.focus();if(open){if(n.classList.contains('nav-trig'))show(n,'click');else hide(false)}return}
      if(t.classList.contains('nav-trig')&&(k==='ArrowDown'||k==='ArrowUp')){
        e.preventDefault();show(t,'click');var l=links(panelOf(t));(k==='ArrowDown'?l[0]:l[l.length-1]).focus();
      }
      return;
    }
    var p=t.closest&&t.closest('[data-mega]');if(!p||!t.matches('a.mi'))return;
    /* Left/Right move between the columns (same row); the full-width hub row above them is reached with Up/Down */
    var all=links(p), i=all.indexOf(t), cols=$$('.mcol',p).map(function(c){return links(c)}).filter(function(c){return c.length});
    var ci=-1, ri=0;cols.forEach(function(c,j){var x=c.indexOf(t);if(x>-1){ci=j;ri=x}});
    if(ci<0&&(k==='ArrowRight'||k==='ArrowLeft')){e.preventDefault();(k==='ArrowRight'?cols[0][0]:cols[cols.length-1][0]).focus();return}
    var go=null;
    if(k==='ArrowDown')go=all[i+1]||all[0];
    else if(k==='ArrowUp'){if(i===0){e.preventDefault();open.focus();return}go=all[i-1]}
    else if(k==='ArrowRight'){var c=cols[(ci+1)%cols.length];go=c[Math.min(ri,c.length-1)]}
    else if(k==='ArrowLeft'){var c2=cols[(ci-1+cols.length)%cols.length];go=c2[Math.min(ri,c2.length-1)]}
    else if(k==='Home')go=all[0];else if(k==='End')go=all[all.length-1];
    if(go){e.preventDefault();go.focus()}
  });

  /* mobile: a full-screen panel under the bar; the page behind is inert and does not scroll, the panel does */
  function setInert(on){[$('main'),foot,$('.skip')].forEach(function(x){if(x){if(on)x.setAttribute('inert','');else x.removeAttribute('inert')}})}
  function mLabel(){mbtn.setAttribute('aria-label',mbtn.getAttribute(mp.hidden?'data-aria-'+lang:'data-aria-x'+lang))}
  function mOpen(){hide(false);mp.hidden=false;mbtn.setAttribute('aria-expanded','true');root.classList.add('menu-open');setInert(true);mLabel()}
  function mClose(focus){if(mp.hidden)return;mp.hidden=true;mbtn.setAttribute('aria-expanded','false');root.classList.remove('menu-open');setInert(false);mLabel();if(focus)mbtn.focus()}
  mbtn.addEventListener('click',function(){if(mp.hidden)mOpen();else mClose(false)});
  $$('.acc-b',mp).forEach(function(b){b.addEventListener('click',function(){var on=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(on));panelOf(b).hidden=!on})});
  var onSmall=function(){if(!small.matches)mClose(false);else hide(false)};
  if(small.addEventListener)small.addEventListener('change',onSmall);else small.addListener(onSmall);

  d.addEventListener('click',function(e){
    if(open&&!hdr.contains(e.target))hide(false);
    var a=e.target.closest&&e.target.closest('a[data-ph]');
    if(a){e.preventDefault();hide(false);mClose(false)} /* prototype placeholders: nothing to open yet */
    var lt=e.target.closest&&e.target.closest('[data-lang-toggle]');if(lt)setLang(lang==='pl'?'en':'pl',true);
  });

  /* EN/PL: swaps the chrome text, aria-labels and link targets; the page body stays English (prototype) */
  function setLang(l,store){
    lang=l;
    $$('[data-en]').forEach(function(x){x.textContent=x.getAttribute('data-'+l)});
    $$('[data-aria-en]').forEach(function(x){if(x!==mbtn)x.setAttribute('aria-label',x.getAttribute('data-aria-'+l))});
    $$('a[data-ph]').forEach(function(a){a.title=a.getAttribute('data-href-'+l)});
    $$('[data-mega]',hdr).forEach(function(p){var a=$('a[data-ph]',p);$('.mega-path',p).textContent=a?a.title:''});
    [hdr,foot].concat($$('main [data-en]')).forEach(function(x){if(x)x.setAttribute('lang',l)});
    if(l==='pl')root.setAttribute('data-nl','pl');else root.removeAttribute('data-nl');
    mLabel();relabel();
    if(store&&W.history&&history.replaceState){var u=new URL(location.href);if(l==='pl')u.searchParams.set('lang','pl');else u.searchParams.delete('lang');history.replaceState(null,'',u.pathname+u.search+u.hash)}
  }
  if(root.getAttribute('data-nl')==='pl')setLang('pl');
  return {show:show,hide:hide,mOpen:mOpen,mClose:mClose,setLang:setLang,lang:function(){return lang}};
})();
W.LintelNav=Nav;

/* ======================= tiny pausable sequence ======================= */
function Seq(){this.q=[];this.i=0;this.t=null;this.due=0;this.left=0;this.paused=false;this.running=false;this.onend=null}
Seq.prototype.start=function(steps){this.stop();this.q=steps;this.i=0;this.running=true;this._arm(steps.length?steps[0][0]:0)};
Seq.prototype._arm=function(ms){var s=this;s.due=performance.now()+ms;s.t=setTimeout(function(){s.t=null;var st=s.q[s.i++];st[1]();if(!s.running)return;if(s.i<s.q.length)s._arm(s.q[s.i][0]);else{s.running=false;if(s.onend)s.onend()}},ms)};
Seq.prototype.pause=function(){if(!this.running||this.paused)return;clearTimeout(this.t);this.t=null;this.left=Math.max(0,this.due-performance.now());this.paused=true};
Seq.prototype.resume=function(){if(!this.paused)return;this.paused=false;if(this.running)this._arm(this.left)};
Seq.prototype.stop=function(){clearTimeout(this.t);this.t=null;this.paused=false;this.running=false};

/* visibility helper: callback(true|false) when an element enters/leaves the viewport */
function watch(el,cb,opt){if(!el||!('IntersectionObserver' in W))return;new IntersectionObserver(function(es){es.forEach(function(en){cb(en.isIntersecting,en)})},opt||{threshold:.25}).observe(el)}
var pageVisible=!d.hidden;d.addEventListener('visibilitychange',function(){pageVisible=!d.hidden;listeners.forEach(function(f){f(motion())})});

/* ======================= mascot: Hum ======================= */
/* One Hum (#hum), prerendered in the hero seat (mascot-v2 layer 0: CSS only). boot() mounts the mascot-v2
   runtime on it after load + idle (layer 1: pointer follow, voice level, poke). The page drives it with
   setState / lookEl / setLevel / pause; Journey (below) decides which seat it sits in. */
var Mascot=(function(){
  var el=$('#hum'), svg=$('svg.mx',el), impl=null, lastState=el.getAttribute('data-state'), held=false, looking=false;
  var STATES=['idle','listening','thinking','acting','done','sleeping','error'];
  function setState(s){
    if(STATES.indexOf(s)<0||s===lastState)return; lastState=s; el.setAttribute('data-state',s);
    if(impl)impl.setState(s);else if(svg)svg.setAttribute('data-state',s);
  }
  function lookEl(t){looking=!!t;if(impl)impl.lookAt(t||null)}
  function poke(){if(impl&&motion()!=='off')impl.poke()}
  function setLevel(v){if(impl)impl.setLevel(v)}
  function pause(on){held=on;if(impl){on?impl.pause():impl.resume()}}
  function mount(){
    if(impl||!svg)return;
    if(motion()==='off')LintelMods.core.setMotion('reduce');
    impl=LintelMods.hum.mount(svg,{state:lastState,follow:true,poke:false,sleepAfter:0});
    if(held)impl.pause();
  }
  return {el:el,setState:setState,lookEl:lookEl,poke:poke,setLevel:setLevel,pause:pause,mount:mount,looking:function(){return looking},state:function(){return lastState},api:function(){return impl}};
})();
W.LintelMascot=Mascot;

var lastPointer=0;
/* demo gaze: look at an element unless the visitor moved the pointer in the last 2.5 s (then Hum follows the pointer) */
function gazeAt(el){if(!el||performance.now()-lastPointer<2500)return;Mascot.lookEl(el)}
function gazeHome(){if(performance.now()-lastPointer>2500)Mascot.lookEl(null)}
function syncMascotPause(){Mascot.pause(motion()!=='on'||!pageVisible)}
onMotion(syncMascotPause);
if(hoverOK)W.addEventListener('pointermove',function(){lastPointer=performance.now();if(Mascot.looking())Mascot.lookEl(null)},{passive:true});
Mascot.el.addEventListener('click',function(){Mascot.poke()});
Mascot.el.addEventListener('pointerenter',function(){Mascot.poke()});

/* ======================= the sound band (src/bands/band2s) ======================= */
/* Prerendered as the singing frame; html[data-sb=calm] (shell.html, motion on) shows it calm until it is mounted.
   It sings only while Hum sits in it: Journey calls Band.sing(). Its level opens Hum's mouth. */
var Band=(function(){
  var el=$('#pix1>.sb'), ctl=null;
  el.addEventListener('band:level',function(e){if(Journey.at('band'))Mascot.setLevel(e.detail.level)});
  return {
    mount:function(){if(!ctl){ctl=LintelMods.band2s.mount(el,{lang:'en',calm:root.getAttribute('data-sb')==='calm'});root.removeAttribute('data-sb')}},
    sing:function(on){if(ctl)ctl.sing(on)},
    api:function(){return ctl}
  };
})();
W.LintelBand=Band;

/* ======================= Hum's journey: hero -> band -> corner (back to top) ======================= */
/* Where Hum belongs follows from the scroll position (want(), with hysteresis). A change is a hop: Hum is moved to
   the new seat in the DOM, then animated from where it was on screen to identity (FLIP), so it stays glued to the
   seat while the page scrolls. WAAPI on transform only, no fill, no inline styles. Motion paused or off: it just
   changes seats. The band starts to sing when Hum lands, not when it takes off. */
var Journey=(function(){
  var hum=Mascot.el, sq=$('.hum-sq',hum), btn=$('#totop'), brand=$('#site-nav .brand');
  var seats={hero:$('#mascot-slot'),band:$('#band-seat'),corner:$('#corner-seat')};
  var NAV=64, place='hero', air=false, going=false, anims=[], raf=0, booted=false, goT=0;

  function want(){
    var vh=W.innerHeight, y=W.scrollY, r=seats.band.getBoundingClientRect(), c=r.top+r.height/2, h=seats.hero.getBoundingClientRect();
    if(going){ /* back to top was pressed: wait in the corner until the hero seat is in view, then hop straight there */
      return (h.top>56&&h.bottom<vh)||y<2?'hero':place;
    }
    if(c<(place==='corner'?190:130))return 'corner';                  /* the band is leaving under the nav */
    /* leave the hero when the band seat is in view, or a little earlier if Hum is about to slide under the nav, so the
       take-off is always visible. Never on load: the visitor has to scroll first. */
    if(place==='hero')return y>16&&(c<vh-60||(h.top<NAV+28&&c<vh+30))?'band':'hero';
    return y<6||c>vh+60||(h.top>NAV+70&&c>vh-10)?'hero':'band';
  }

  /* ballistic path: up by `up` px (no more than the room above, so the peak stays on screen), then fall to the seat.
     p = 0..1 of the flight. drop: Hum was hidden under the nav, so it just falls out from under it */
  function keyframes(dx,dy,s0,ground,room,drop){
    var up=Math.min(Math.max(44,Math.min(96,40+Math.abs(dx)*.06+Math.abs(dy)*.08)),Math.max(14,room)), top=dy>0?up:up-dy; /* dy>0: the seat is below */
    var a=drop?dy*.5:Math.pow(Math.sqrt(top)+Math.sqrt(top+dy),2), b=drop?dy*.5:-2*Math.sqrt(a*top), dist=Math.sqrt(dx*dx+dy*dy);
    var T0=ground?170:0, T1=Math.max(460,Math.min(820,420+dist*.5)), T2=380, T=T0+T1+T2, n=16, move=[], i, p, q;
    function at(x,y,s){return 'translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) scale('+s.toFixed(3)+')'}
    move.push({transform:at(-dx,-dy,s0),offset:0});
    for(i=0;i<=n;i++){p=i/n;q=a*p*p+b*p;if(i||ground)move.push({transform:at(dx*(p-1),q-dy,s0+(1-s0)*p),offset:(T0+T1*p)/T})}
    move.push({transform:'none',offset:1});
    var o=function(ms){return ms/T}, tilt=Math.max(-14,Math.min(14,dx*.03));
    var body=[{transform:'none',offset:0,easing:'cubic-bezier(.3,0,.5,1)'}];
    if(ground)body.push({transform:'scale(1.2,.74)',offset:o(T0*.72),easing:'cubic-bezier(.5,0,.8,.6)'}); /* anticipation */
    body.push({transform:'rotate('+tilt+'deg) scale(.86,1.18)',offset:o(T0+T1*.1),easing:'ease-out'},       /* take-off stretch */
      {transform:'rotate('+(tilt*.3).toFixed(1)+'deg) scale(1.03,.98)',offset:o(T0+T1*.45),easing:'ease-in'}, /* hang */
      {transform:'rotate(0deg) scale(.88,1.15)',offset:o(T0+T1*.97),easing:'ease-out'},                       /* fall stretch */
      {transform:'scale(1.26,.68)',offset:o(T0+T1+70),easing:'cubic-bezier(.3,0,.4,1)'},                     /* landing squash */
      {transform:'translateY(-7%) scale(.93,1.1)',offset:o(T0+T1+190),easing:'ease-in-out'},                 /* rebound */
      {transform:'scale(1.06,.94)',offset:o(T0+T1+290),easing:'ease-in-out'},{transform:'none',offset:1});     /* settle */
    return {move:move,body:body,total:T,land:T0+T1};
  }

  function depart(next){
    if(place==='band'||next!=='band'){Band.sing(false);Mascot.setLevel(null)}
    if(next!=='corner'){if(d.activeElement===btn)brand.focus({preventScroll:true});btn.hidden=true} /* never leave focus on a hidden button */
    if(place==='corner'&&going){going=false;clearTimeout(goT)}
  }
  /* Hum starts to sing once it has landed and its seat is fully in view, so the reveal never plays below the fold (phones) */
  function sing(){if(place!=='band'||hum.classList.contains('is-air'))return;var r=seats.band.getBoundingClientRect();if(r.bottom<=W.innerHeight&&r.top>=NAV)Band.sing(true)}
  function arrive(){
    if(place==='band'){Mascot.lookEl(null);Mascot.setLevel(0);Mascot.setState('listening');sing()}
    else if(place==='corner'){Mascot.lookEl(null);Mascot.setState('idle');btn.hidden=false}
    else Hero.mood();
  }
  function settle(){air=false;hum.classList.remove('is-air');root.classList.remove('hum-over');anims.forEach(function(a){a.onfinish=null;a.cancel()});anims=[]}

  function go(next){
    var from=hum.getBoundingClientRect(), wasAir=air, vh=W.innerHeight;
    depart(next);settle();place=next;
    Mascot.setState(next==='band'?'listening':'idle');if(next==='band')Mascot.setLevel(0);
    seats[next].appendChild(hum);
    if(!live()||!hum.animate||d.hidden||(!booted&&(from.bottom<64||from.top>vh))){arrive();return}
    var to=hum.getBoundingClientRect();
    var seen=from.top>NAV-from.height*.6&&from.top<vh;
    var fy=Math.max(NAV-from.height,Math.min(vh,from.top)); /* a start out of sight comes in from the edge: from under the nav or from below */
    if(seen){fy=from.top;if(!$('#site-nav [aria-expanded=true]'))root.classList.add('hum-over')}
    var k=keyframes(to.left+to.width/2-from.left-from.width/2, to.top+to.height/2-fy-from.height/2, from.width/to.width, seen&&!wasAir, Math.min(fy,to.top)-6, !seen&&from.top<NAV&&to.top>fy);
    air=true;hum.classList.add('is-air');
    anims=[hum.animate(k.move,{duration:k.total}),sq.animate(k.body,{duration:k.total}),
      hum.animate([{opacity:1},{opacity:1}],{duration:k.land})]; /* a timer on the same clock: touchdown */
    anims[2].onfinish=function(){hum.classList.remove('is-air');arrive()};
    anims[0].onfinish=settle;
  }
  function check(){raf=0;if(!booted)return;var n=want();if(n!==place)go(n);else sing()}
  function kick(){if(!raf)raf=requestAnimationFrame(check)}

  function toTop(){
    if(place==='corner'){going=true;clearTimeout(goT);goT=setTimeout(function(){going=false;kick()},4000)} /* safety net: the scroll was stopped */
    W.scrollTo({top:0,behavior:live()?'smooth':'auto'});kick();
  }
  function stopGoing(){if(going){going=false;clearTimeout(goT);kick()}} /* the visitor took the scroll over */
  btn.addEventListener('click',toTop);
  $$('[data-totop]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();toTop();brand.focus({preventScroll:true})})});
  ['wheel','touchmove'].forEach(function(ev){W.addEventListener(ev,stopGoing,{passive:true})});
  W.addEventListener('scroll',kick,{passive:true});W.addEventListener('resize',kick);
  onMotion(function(m){if(m!=='on'&&air){var landed=!hum.classList.contains('is-air');settle();if(!landed)arrive()}});

  return {
    boot:function(){var n=want();if(n!==place)go(n);booted=true},
    at:function(p){return place===p&&!hum.classList.contains('is-air')},
    place:function(){return place}, air:function(){return air}
  };
})();
W.LintelJourney=Journey;
/* the hero story moves Hum only while Hum sits in the hero; a visitor's click elsewhere gets a small reaction */
function atHero(){return Journey.at('hero')}

/* ======================= hero story ======================= */
var Hero=(function(){
  var stage=$('#stage'), lines=$$('.ln',stage), cards=$$('.card',stage), fly=$('#fly'), ptr=$('#ptr'), count=$('#act-n'), hint=$('#stage-hint');
  var bPause=$('[data-hero=pause]'), bReplay=$('[data-hero=replay]'), bSkip=$('[data-hero=skip]');
  var seq=new Seq(), inView=true, userPaused=false, userTook=false, started=false, booted=false;
  var CHIP={mail:'Email',cal:'Invite',jira:'Ticket'};
  function card(id){return $('[data-card="'+id+'"]',stage)}
  function line(id){return $('[data-line="'+id+'"]',stage)}
  function setInert(c,on){var b=$('.approve',c);if(on){c.setAttribute('inert','')}else{c.removeAttribute('inert')}b.tabIndex=c.classList.contains('ok')?-1:0}
  function left(){return cards.filter(function(c){return !c.classList.contains('ok')}).length}
  function cnt(v){count.setAttribute('data-v',String(v))}
  function upd(){var n=left();cnt(n?n:'all')}
  function phase(p){stage.setAttribute('data-phase',p)}
  function rel(el){var a=stage.getBoundingClientRect(),b=el.getBoundingClientRect();return {x:b.left-a.left,y:b.top-a.top,w:b.width,h:b.height}}
  function finalState(){
    seq.stop();lines.forEach(function(l){l.classList.remove('h','src')});
    cards.forEach(function(c){c.classList.remove('h');c.classList.toggle('ok',c.getAttribute('data-card')==='mail');setInert(c,false)});
    ptr.classList.remove('on');fly.className='fly';phase('ready');upd();
  }
  function mood(){
    if(!atHero())return;
    var p=stage.getAttribute('data-phase');
    Mascot.setState(p==='rec'?'listening':p==='think'?'thinking':p==='act'?'acting':p==='done'?'done':(left()===0?'done':'idle'));
  }
  function moveFly(fromEl,toEl,label){
    var a=rel(fromEl),b=rel(toEl);
    fly.textContent=label;fly.className='fly';
    fly.style.setProperty('--fx0',(a.x+8)+'px');fly.style.setProperty('--fy0',(a.y-4)+'px');
    fly.style.setProperty('--fx1',(b.x+b.w-120)+'px');fly.style.setProperty('--fy1',(b.y+b.h/2-13)+'px');
    void fly.offsetWidth;fly.classList.add('go');
    setTimeout(function(){fly.classList.add('end')},700);
  }
  function pointTo(el){var r=rel(el);ptr.style.setProperty('--cx',(r.x+r.w*.55)+'px');ptr.style.setProperty('--cy',(r.y+r.h*.6)+'px');ptr.classList.add('on')}
  function approve(c,byUser){
    if(c.classList.contains('ok'))return;
    var b=$('.approve',c);b.classList.add('pressed');setTimeout(function(){b.classList.remove('pressed')},140);
    c.classList.add('ok');setInert(c,false);upd();
    if(atHero()){Mascot.setState('done');Mascot.poke();if(left()>0&&!byUser)setTimeout(function(){if(atHero()&&stage.getAttribute('data-phase')!=='done')Mascot.setState('acting')},700)}
    if(left()===0){phase('done');if(atHero())Mascot.setState('done')}
  }
  function build(){
    var S=[], t=function(ms,f){S.push([ms,f])};
    t(0,function(){
      lines.forEach(function(l){l.classList.add('h');l.classList.remove('src')});
      cards.forEach(function(c){c.classList.add('h');c.classList.remove('ok');setInert(c,true)});
      ptr.classList.remove('on');fly.className='fly';phase('rec');cnt('listen');if(atHero())Mascot.setState('listening');gazeAt($('#lines'));
    });
    lines.forEach(function(l,i){t(i?950:500,function(){l.classList.remove('h');gazeAt(l)})});
    t(900,function(){phase('think');if(atHero())Mascot.setState('thinking');cnt('write')});
    t(1500,function(){phase('act');if(atHero())Mascot.setState('acting');cnt('find')});
    ['mail','cal','jira'].forEach(function(id){
      t(250,function(){var l=line(id);l.classList.add('src');gazeAt(l);moveFly(l,card(id),CHIP[id])});
      t(650,function(){var c=card(id);c.classList.remove('h');setInert(c,false);gazeAt(c);cnt(cards.filter(function(x){return !x.classList.contains('h')}).length)});
      t(350,function(){line(id).classList.remove('src')});
    });
    t(500,function(){phase('ready');if(atHero())Mascot.setState('idle');upd();gazeAt($('.approve',card('mail')))});
    ['mail','cal','jira'].forEach(function(id,i){
      t(i?650:700,function(){var b=$('.approve',card(id));pointTo(b);gazeAt(b)});
      t(800,function(){ptr.classList.add('click');setTimeout(function(){ptr.classList.remove('click')},140);approve(card(id))});
    });
    t(600,function(){ptr.classList.remove('on');phase('done');if(atHero())Mascot.setState('done');gazeHome()});
    t(4200,function(){});
    return S;
  }
  function canRun(){return live()&&inView&&pageVisible&&!userPaused&&!userTook}
  function play(){if(!canRun())return;started=true;seq.start(build())}
  seq.onend=function(){if(canRun())play()};
  function sync(){
    if(motion()==='off'){seq.stop();finalState();return}
    if(!booted)return;
    if(!started){if(canRun())play();return}
    if(canRun()){if(seq.paused)seq.resume();else if(!seq.running)play()}else seq.pause();
    bPause.setAttribute('aria-pressed',String(userPaused||motion()==='paused'));
    $('span',bPause).textContent=(userPaused||motion()==='paused')?'Play':'Pause';
  }
  bPause.addEventListener('click',function(){
    if(motion()==='paused'){setMotion('on',true);userPaused=false}else userPaused=!userPaused;
    if(!userPaused)userTook=false;sync();
  });
  bReplay.addEventListener('click',function(){userTook=false;userPaused=false;if(motion()==='paused')setMotion('on',true);if(motion()==='off'){finalState();return}started=true;seq.start(build());sync()});
  bSkip.addEventListener('click',function(){userTook=true;finalState();mood();hint.textContent='Final state. Press Replay to watch again.'});
  cards.forEach(function(c){$('.approve',c).addEventListener('click',function(){
    if(seq.running){seq.stop();lines.forEach(function(l){l.classList.remove('h','src')});cards.forEach(function(x){x.classList.remove('h');setInert(x,false)});ptr.classList.remove('on');fly.className='fly';phase('ready')}
    userTook=true;approve(c,true);hint.textContent=left()?'Approved. '+left()+' left.':'All three approved. Replay to watch it again.';
  })});
  watch(stage,function(v){inView=v;sync()},{threshold:.2});
  onMotion(sync);
  return {start:function(){booted=true;sync()},mood:mood};
})();

/* ======================= how it works: step follows scroll ======================= */
(function(){
  var grid=$('#how-grid'), steps=$$('.step',grid), cur=null;
  if(!('IntersectionObserver' in W))return;
  var io=new IntersectionObserver(function(es){
    es.forEach(function(en){if(en.isIntersecting){
      cur=en.target;steps.forEach(function(s){s.classList.toggle('cur',s===cur)});
      grid.setAttribute('data-step',cur.getAttribute('data-n'));
    }});
  },{rootMargin:'-45% 0px -45% 0px'});
  steps.forEach(function(s){io.observe(s)});
})();

/* ======================= character-split helper (text stays in the DOM) ======================= */
function splitChars(el){
  var out=[];
  (function walk(n){
    [].slice.call(n.childNodes).forEach(function(c){
      if(c.nodeType===3){var f=d.createDocumentFragment();c.nodeValue.split('').forEach(function(ch){var s=d.createElement('span');s.className='c';s.textContent=ch;f.appendChild(s);out.push(s)});n.replaceChild(f,c)}
      else if(c.nodeType===1)walk(c);
    });
  })(el);
  return out;
}

/* ======================= dictation demo ======================= */
(function(){
  var box=$('#dict'), heardBox=$('#heard'), talk=$('#talk'), steps=$$('#dsteps li'), bPause=$('[data-dict=pause]');
  var typed=splitChars($('#dtext')), heard=splitChars($('#dheard'));
  var seq=new Seq(), inView=false, userPaused=false, holding=false, mine=false;
  function ph(p){box.setAttribute('data-ph',p);var k=p==='done'?'type':p;steps.forEach(function(s){s.classList.toggle('cur',s.getAttribute('data-d')===k)})}
  function finalState(){seq.stop();typed.concat(heard).forEach(function(c){c.classList.remove('h')});heardBox.classList.remove('raw');talk.setAttribute('aria-pressed','false');box.classList.remove('typing');ph('done')}
  function reveal(arr,per,step,S){for(var i=0;i<arr.length;i+=per){(function(a){S.push([step,function(){a.forEach(function(c){c.classList.remove('h')})}])})(arr.slice(i,i+per))}}
  function listenSteps(){
    var S=[[0,function(){typed.concat(heard).forEach(function(c){c.classList.add('h')});heardBox.classList.add('raw');box.classList.add('typing');talk.setAttribute('aria-pressed','true');ph('listen');gazeAt(heardBox)}]];
    reveal(heard,2,42,S);return S;
  }
  function finishSteps(){
    var S=[[350,function(){heard.forEach(function(c){c.classList.remove('h')});talk.setAttribute('aria-pressed','false');ph('tidy')}],
           [450,function(){heardBox.classList.remove('raw')}],
           [800,function(){ph('type');gazeAt($('#dtext'))}]];
    reveal(typed,3,28,S);
    S.push([300,function(){box.classList.remove('typing');ph('done')}]);
    return S;
  }
  function loopSteps(){return listenSteps().concat(finishSteps()).concat([[3600,function(){}]])}
  function canRun(){return live()&&inView&&pageVisible&&!userPaused&&!holding}
  seq.onend=function(){if(mine){mine=false;return}if(canRun())seq.start(loopSteps())};
  function sync(){
    if(motion()==='off'){finalState();return}
    if(canRun()){if(seq.paused)seq.resume();else if(!seq.running)seq.start(loopSteps())}else if(!holding)seq.pause();
    var p=userPaused||motion()==='paused';bPause.setAttribute('aria-pressed',String(p));$('span',bPause).textContent=p?'Play':'Pause';
  }
  /* the visitor holds the button: listen while held, finish on release */
  function down(e){if(e)e.preventDefault();if(holding)return;holding=true;mine=true;seq.start(listenSteps())}
  function up(){if(!holding)return;holding=false;mine=true;if(motion()==='off'){finalState();return}seq.start(finishSteps())}
  talk.addEventListener('pointerdown',down);
  W.addEventListener('pointerup',up);W.addEventListener('pointercancel',up);
  talk.addEventListener('keydown',function(e){if((e.key===' '||e.key==='Enter')&&!e.repeat)down(e)});
  talk.addEventListener('keyup',function(e){if(e.key===' '||e.key==='Enter')up()});
  bPause.addEventListener('click',function(){if(motion()==='paused'){setMotion('on',true);userPaused=false}else userPaused=!userPaused;sync()});
  watch(box,function(v){inView=v;sync()},{threshold:.4});
  onMotion(sync);
})();

/* ======================= notes tabs (from v6c) ======================= */
$$('[role=tablist]').forEach(function(list){
  var tabs=$$('[role=tab]',list);
  function select(t,focus){tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',String(on));x.tabIndex=on?0:-1;d.getElementById(x.getAttribute('aria-controls')).classList.toggle('on',on)});if(focus)t.focus()}
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){select(t);Mascot.poke()});
    t.addEventListener('keydown',function(e){var k=e.key,n=null;if(k==='ArrowRight')n=tabs[(i+1)%tabs.length];if(k==='ArrowLeft')n=tabs[(i-1+tabs.length)%tabs.length];if(n){e.preventDefault();select(n,true)}});
  });
});

/* ======================= models: radio group drives a settings mock ======================= */
(function(){
  var g=$('#mgrid'), opts=$$('[role=radio]',g), n1=$('#m-name'), n2=$('#m-name2'), n3=$('#m-name3'), ws=$$('[data-w]');
  function pick(o,focus){
    opts.forEach(function(x){var on=x===o;x.setAttribute('aria-checked',String(on));x.tabIndex=on?0:-1});
    var name=o.getAttribute('data-model'), where=o.getAttribute('data-where');
    n1.textContent=name;n2.textContent=name;n3.textContent=name;
    ws.forEach(function(w){w.classList.toggle('on',w.getAttribute('data-w')===where)});
    if(focus)o.focus();
    Mascot.poke();
    gazeAt(o);
  }
  opts.forEach(function(o,i){
    o.addEventListener('click',function(){pick(o)});
    o.addEventListener('keydown',function(e){var k=e.key,n=null;if(k==='ArrowRight'||k==='ArrowDown')n=opts[(i+1)%opts.length];if(k==='ArrowLeft'||k==='ArrowUp')n=opts[(i-1+opts.length)%opts.length];if(n){e.preventDefault();pick(n,true)}});
    o.addEventListener('pointerenter',function(){gazeAt(o)});
  });
})();

/* ======================= integrations: connect toggles, marquee, gaze ======================= */
(function(){
  $$('.igrid .conn').forEach(function(b){b.addEventListener('click',function(){
    var on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));
    var nm=b.closest('.it').querySelector('.nm').textContent;b.setAttribute('aria-label',(on?'Disconnect ':'Connect ')+nm);
    if(on)Mascot.poke();gazeAt(b);
  })});
  $$('.igrid .it,.icalls .it').forEach(function(t){t.addEventListener('pointerenter',function(){gazeAt(t)})});
  /* Marquee: hover pauses it in CSS; off screen, keyboard focus and the button pause it here. The button is hidden
     from view until focused (WCAG 2.2.2); its name stays the same and aria-pressed carries the state. Focus alone
     holds the strip; pressing the button takes over, so "resume" works while it still has focus. */
  var mq=$('#marq'), b=$('[data-marq=pause]'), inView=false, userPaused=false, held=false;
  function sync(){var run=live()&&inView&&pageVisible&&!userPaused&&!held;mq.classList.toggle('loop',motion()!=='off');mq.classList.toggle('stopped',!run);
    b.setAttribute('aria-pressed',String(userPaused||motion()==='paused'));}
  b.addEventListener('focus',function(){held=true;sync()});
  b.addEventListener('blur',function(){held=false;sync()});
  b.addEventListener('click',function(){held=false;if(motion()==='paused'){userPaused=false;setMotion('on',true)}else userPaused=!userPaused;sync()});
  watch(mq,function(v){inView=v;sync()},{threshold:0});onMotion(sync);sync();
})();

/* ======================= launcher: type the query, walk the rows ======================= */
(function(){
  var panel=$('#panel'), q=splitChars($('#lq')), rows=$$('.prow',panel), kd=$('[data-k=down]',panel), ke=$('[data-k=enter]',panel);
  var seq=new Seq(), inView=false;
  function sel(i){rows.forEach(function(r,j){r.classList.toggle('sel',j===i)})}
  function press(k){k.classList.add('down');setTimeout(function(){k.classList.remove('down')},160)}
  function steps(){
    var S=[[0,function(){q.forEach(function(c){c.classList.add('h')});sel(-1);panel.classList.add('typing')}]];
    q.forEach(function(c,i){S.push([i?110:500,function(){c.classList.remove('h')}])});
    S.push([300,function(){sel(0)}]);
    [1,2,3].forEach(function(i){S.push([800,function(){press(kd);sel(i)}])});
    S.push([800,function(){press(kd);sel(0)}]);
    S.push([700,function(){press(ke)}]);
    S.push([2600,function(){}]);
    return S;
  }
  function canRun(){return live()&&inView&&pageVisible}
  seq.onend=function(){if(canRun())seq.start(steps())};
  function sync(){if(motion()==='off'){seq.stop();q.forEach(function(c){c.classList.remove('h')});sel(0);return}
    if(canRun()){if(seq.paused)seq.resume();else if(!seq.running)seq.start(steps())}else seq.pause()}
  watch(panel,function(v){inView=v;sync()},{threshold:.4});onMotion(sync);
  $$('.kbd',panel).forEach(function(k){k.addEventListener('pointerenter',function(){press(k)})});
})();

/* ======================= eyebrow cursors and the reveal fallback ======================= */
(function(){
  var eb=$$('.eyebrow:not(.pix-label)');
  if('IntersectionObserver' in W){
    var io=new IntersectionObserver(function(es){es.forEach(function(en){en.target.classList.toggle('in',en.isIntersecting)})},{threshold:1});
    eb.forEach(function(e){io.observe(e)});
  }
  var scrollTL=W.CSS&&CSS.supports&&CSS.supports('animation-timeline: view()');
  if(!scrollTL&&motion()!=='off'&&'IntersectionObserver' in W){
    root.classList.add('io');
    var rio=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');rio.unobserve(en.target)}})},{rootMargin:'0px 0px -8% 0px'});
    $$('.rv,.rv-l,.rv-s').forEach(function(e){rio.observe(e)});
  }
})();

/* ======================= start after load + idle (never before LCP) ======================= */
function boot(){
  Mascot.mount();Band.mount();syncMascotPause();Journey.boot();
  if(motion()==='off')return;
  setTimeout(function(){Hero.start()},900);
}
var ric=W.requestIdleCallback||function(f){return setTimeout(f,200)};
if(d.readyState==='complete')ric(boot,{timeout:1500});else W.addEventListener('load',function(){ric(boot,{timeout:1500})});
})();
