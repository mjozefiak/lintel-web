(function(){
'use strict';
var d=document, root=d.documentElement, W=window;
var $=function(s,c){return (c||d).querySelector(s)}, $$=function(s,c){return [].slice.call((c||d).querySelectorAll(s))};
var rmq=W.matchMedia('(prefers-reduced-motion: reduce)');
var hoverOK=W.matchMedia('(hover: hover) and (pointer: fine)').matches;
var forcedOff=/[?&]motion=off\b/.test(location.search);

/* ======================= theme: system | light | dark ======================= */
var TKEY='lintel-theme';
function theme(){return root.getAttribute('data-theme')||'system'}
function applyTheme(m){
  if(m==='light'||m==='dark')root.setAttribute('data-theme',m);else{root.removeAttribute('data-theme');m='system'}
  try{m==='system'?localStorage.removeItem(TKEY):localStorage.setItem(TKEY,m)}catch(e){}
  $$('[data-theme-set]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-theme-set')===m))});
  $$('[data-theme-cycle]').forEach(function(b){b.setAttribute('aria-label','Theme: '+m+'. Change theme')});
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
  $$('[data-motion-toggle]').forEach(function(b){b.setAttribute('aria-pressed',String(m==='paused'));b.setAttribute('aria-label',m==='paused'?'Play motion':'Pause motion')});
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
  $$('details.mmenu[open]').forEach(function(x){if(!x.contains(e.target))x.removeAttribute('open')});
});
d.addEventListener('keydown',function(e){if(e.key==='Escape')$$('details.mmenu[open]').forEach(function(x){x.removeAttribute('open');x.querySelector('summary').focus()})});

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

/* ======================= mascot adapter ======================= */
/* Contract (NOTES.md): the host owns #mascot-slot. It writes data-state and --lx/--ly (-1..1) on it.
   A replacement module renders inside the slot and may also implement setState/lookAt/poke/destroy. */
var Mascot=(function(){
  var slot=$('#mascot-slot'), impl=null, lastState=slot.getAttribute('data-state');
  var STATES=['idle','listening','thinking','acting','done','sleeping','error'];
  function setState(s){
    if(STATES.indexOf(s)<0||s===lastState)return; lastState=s; slot.setAttribute('data-state',s);
    if(impl&&impl.setState)try{impl.setState(s)}catch(e){}
  }
  function look(x,y){
    x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));
    slot.style.setProperty('--lx',x.toFixed(3));slot.style.setProperty('--ly',y.toFixed(3));
    if(impl&&impl.lookAt)try{impl.lookAt(x,y)}catch(e){}
  }
  function poke(){slot.classList.remove('poke');void slot.offsetWidth;slot.classList.add('poke');setTimeout(function(){slot.classList.remove('poke')},360);if(impl&&impl.poke)try{impl.poke()}catch(e){}}
  /* Loaded only when #mascot=a|b|c|d is in the URL, so the default load makes one request and logs nothing.
     1) docs/redesign/mascot-v2/<concept>/<name>.js (the mascot-v2 runtime: mount(el, opts), lookAt(el|{x,y}|null), pause/resume)
     2) fallback: docs/redesign/mascot-v2/index.js exporting mount(slot, {variant,state,motion}) (generic contract, NOTES.md §6) */
  var V2={a:'a-hum/hum',b:'b-mochi/mochi',c:'c-notch/notch',d:'d-porter/porter'}, links=[];
  function css(href){return new Promise(function(res){var l=d.createElement('link');l.rel='stylesheet';l.href=href;l.onload=l.onerror=res;d.head.appendChild(l);links.push(l)})}
  function unmount(){if(impl&&impl.destroy)try{impl.destroy()}catch(e){}impl=null;links.forEach(function(l){l.remove()});links=[];slot.classList.remove('ext','v2');slot.removeAttribute('data-variant')}
  function mountModule(variant){
    var base=new URL('../../mascot-v2/',location.href).href;
    unmount();
    var v2=Promise.all([css(base+'core.css'),css(base+V2[variant]+'.css')]).then(function(){return import(base+V2[variant]+'.js')}).then(function(mod){
      if(!mod||typeof mod.mount!=='function')throw 0;
      if(motion()==='off')return import(base+'core.js').then(function(c){if(c.setMotion)c.setMotion('reduce');return mod});
      return mod;
    }).then(function(mod){var api=mod.mount(slot,{state:lastState,follow:true,poke:false,sleepAfter:0});api.v2=true;slot.classList.add('v2');return api});
    return v2.catch(function(){
      links.forEach(function(l){l.remove()});links=[];
      return import(base+'index.js').then(function(mod){if(!mod||typeof mod.mount!=='function')throw 0;return Promise.resolve(mod.mount(slot,{variant:variant,state:lastState,motion:motion()}))});
    }).then(function(api){
      impl=api||{};slot.classList.add('ext');slot.setAttribute('data-variant',variant);
      if(impl.setState)try{impl.setState(lastState)}catch(e){}
      if(motion()==='paused'&&impl.pause)impl.pause();
    }).catch(function(){unmount()});
  }
  function lookEl(el){if(impl&&impl.v2&&impl.lookAt){try{impl.lookAt(el||null)}catch(e){}return true}return false}
  function pause(on){if(!impl)return;try{on?impl.pause&&impl.pause():impl.resume&&impl.resume()}catch(e){}}
  function fromHash(){
    var m=/(?:^#|&)mascot=([a-d])\b/.exec(location.hash);
    if(m){if(m[1]!==slot.getAttribute('data-variant'))mountModule(m[1])}
    else if(impl||links.length)unmount();
  }
  W.addEventListener('hashchange',fromHash);fromHash();
  return {slot:slot,setState:setState,look:look,poke:poke,lookEl:lookEl,pause:pause,state:function(){return lastState}};
})();
W.LintelMascot=Mascot;

var M=Mascot.slot, lastPointer=0, lastInput=performance.now();
function gazeAt(el){
  if(!el||performance.now()-lastPointer<2500)return;
  if(Mascot.lookEl(el))return;
  var a=M.getBoundingClientRect(),b=el.getBoundingClientRect();
  var dx=(b.left+b.width/2)-(a.left+a.width/2), dy=(b.top+b.height/2)-(a.top+a.height/2);
  Mascot.look(dx/260,dy/220);
}
function gazeHome(){if(performance.now()-lastPointer>2500){if(!Mascot.lookEl(null))Mascot.look(0,0)}}
onMotion(function(m){Mascot.pause(m!=='on'||!pageVisible)});

/* layer 1: pointer tracking, rAF-throttled, only with a fine pointer and motion allowed */
if(hoverOK){
  var px=0,py=0,raf=0;
  W.addEventListener('pointermove',function(e){
    px=e.clientX;py=e.clientY;lastPointer=lastInput=performance.now();wake();
    if(motion()==='off'||raf)return;
    raf=requestAnimationFrame(function(){raf=0;var a=M.getBoundingClientRect();Mascot.look((px-(a.left+a.width/2))/320,(py-(a.top+a.height/2))/260)});
  },{passive:true});
}
M.addEventListener('click',function(){Mascot.poke()});
M.addEventListener('pointerenter',function(){if(motion()!=='off')Mascot.poke()});

/* blink scheduler */
(function blinkLoop(){
  var wait=2400+Math.random()*3600;
  setTimeout(function(){
    var s=Mascot.state();
    if(live()&&pageVisible&&s!=='done'&&s!=='sleeping'){M.classList.add('blink');setTimeout(function(){M.classList.remove('blink')},140);
      if(Math.random()<.2)setTimeout(function(){M.classList.add('blink');setTimeout(function(){M.classList.remove('blink')},120)},260)}
    blinkLoop();
  },wait);
})();

/* sleep after 20 s without input while docked; any input wakes it */
var asleep=false, beforeSleep='idle';
function wake(){if(asleep){asleep=false;Mascot.setState(beforeSleep==='sleeping'?'idle':beforeSleep);Mascot.poke()}}
['scroll','keydown','pointerdown','touchstart'].forEach(function(ev){W.addEventListener(ev,function(){lastInput=performance.now();wake()},{passive:true})});
setInterval(function(){
  if(!live()||asleep||!M.classList.contains('docked'))return;
  if(performance.now()-lastInput>20000){beforeSleep=Mascot.state();asleep=true;Mascot.setState('sleeping')}
},1000);

/* docking: the slot leaves the hero for the corner once the hero is out of view */
var heroCol=$('.stage-col'), docked=false;
function setDock(on){
  if(on===docked)return;docked=on;
  M.classList.add('swap');
  requestAnimationFrame(function(){
    M.classList.toggle('docked',on);M.classList.remove('enter');
    requestAnimationFrame(function(){M.classList.remove('swap');if(on&&motion()!=='off')M.classList.add('enter')});
  });
  if(on){sectionState()}else if(!asleep){Hero.mood()}
}
watch(heroCol,function(vis){setDock(!vis)},{threshold:0});

/* section moods while docked */
var sections=$$('[data-mstate]'), activeSection=null, owners={};
function sectionState(){
  if(!docked||asleep)return;
  var s=activeSection; if(!s)return;
  if(owners[s.id]&&owners[s.id]())return; /* a running demo drives the mascot */
  Mascot.setState(s.getAttribute('data-mstate'));
  if(s.id==='download')gazeAt($('#dl-btn'));else gazeHome();
}
if('IntersectionObserver' in W){
  var vis={};
  var sio=new IntersectionObserver(function(es){
    es.forEach(function(en){vis[en.target.id]=en.isIntersecting?en.intersectionRatio:0});
    var best=null,br=0;sections.forEach(function(s){if((vis[s.id]||0)>br){br=vis[s.id];best=s}});
    if(best&&best!==activeSection){activeSection=best;sectionState()}
  },{threshold:[0,.15,.3,.5,.7]});
  sections.forEach(function(s){sio.observe(s)});
}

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
    if(docked)return;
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
    if(!docked){Mascot.setState('done');Mascot.poke();if(left()>0&&!byUser)setTimeout(function(){if(stage.getAttribute('data-phase')!=='done')Mascot.setState('acting')},700)}
    if(left()===0){phase('done');if(!docked)Mascot.setState('done')}
  }
  function build(){
    var S=[], t=function(ms,f){S.push([ms,f])};
    t(0,function(){
      lines.forEach(function(l){l.classList.add('h');l.classList.remove('src')});
      cards.forEach(function(c){c.classList.add('h');c.classList.remove('ok');setInert(c,true)});
      ptr.classList.remove('on');fly.className='fly';phase('rec');cnt('listen');if(!docked)Mascot.setState('listening');gazeAt($('#lines'));
    });
    lines.forEach(function(l,i){t(i?950:500,function(){l.classList.remove('h');gazeAt(l)})});
    t(900,function(){phase('think');if(!docked)Mascot.setState('thinking');cnt('write')});
    t(1500,function(){phase('act');if(!docked)Mascot.setState('acting');cnt('find')});
    ['mail','cal','jira'].forEach(function(id){
      t(250,function(){var l=line(id);l.classList.add('src');gazeAt(l);moveFly(l,card(id),CHIP[id])});
      t(650,function(){var c=card(id);c.classList.remove('h');setInert(c,false);gazeAt(c);cnt(cards.filter(function(x){return !x.classList.contains('h')}).length)});
      t(350,function(){line(id).classList.remove('src')});
    });
    t(500,function(){phase('ready');if(!docked)Mascot.setState('idle');upd();gazeAt($('.approve',card('mail')))});
    ['mail','cal','jira'].forEach(function(id,i){
      t(i?650:700,function(){var b=$('.approve',card(id));pointTo(b);gazeAt(b)});
      t(800,function(){ptr.classList.add('click');setTimeout(function(){ptr.classList.remove('click')},140);approve(card(id))});
    });
    t(600,function(){ptr.classList.remove('on');phase('done');if(!docked)Mascot.setState('done');gazeHome()});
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
      if(docked&&!asleep&&activeSection&&activeSection.id==='how'){Mascot.setState(cur.getAttribute('data-ms'));gazeAt(cur)}
    }});
  },{rootMargin:'-45% 0px -45% 0px'});
  steps.forEach(function(s){io.observe(s)});
  owners.how=function(){if(!cur)return false;Mascot.setState(cur.getAttribute('data-ms'));return true};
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
  function mood(s){if(docked&&!asleep&&activeSection&&activeSection.id==='dictation')Mascot.setState(s)}
  function finalState(){seq.stop();typed.concat(heard).forEach(function(c){c.classList.remove('h')});heardBox.classList.remove('raw');talk.setAttribute('aria-pressed','false');box.classList.remove('typing');ph('done')}
  function reveal(arr,per,step,S){for(var i=0;i<arr.length;i+=per){(function(a){S.push([step,function(){a.forEach(function(c){c.classList.remove('h')})}])})(arr.slice(i,i+per))}}
  function listenSteps(){
    var S=[[0,function(){typed.concat(heard).forEach(function(c){c.classList.add('h')});heardBox.classList.add('raw');box.classList.add('typing');talk.setAttribute('aria-pressed','true');ph('listen');mood('listening');gazeAt(heardBox)}]];
    reveal(heard,2,42,S);return S;
  }
  function finishSteps(){
    var S=[[350,function(){heard.forEach(function(c){c.classList.remove('h')});talk.setAttribute('aria-pressed','false');ph('tidy');mood('thinking')}],
           [450,function(){heardBox.classList.remove('raw')}],
           [800,function(){ph('type');mood('acting');gazeAt($('#dtext'))}]];
    reveal(typed,3,28,S);
    S.push([300,function(){box.classList.remove('typing');ph('done');mood('done')}]);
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
  owners.dictation=function(){return seq.running&&!seq.paused};
})();

/* ======================= notes tabs (from v6c) ======================= */
$$('[role=tablist]').forEach(function(list){
  var tabs=$$('[role=tab]',list);
  function select(t,focus){tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',String(on));x.tabIndex=on?0:-1;d.getElementById(x.getAttribute('aria-controls')).classList.toggle('on',on)});if(focus)t.focus()}
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){select(t);Mascot.setState('thinking')});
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
    if(motion()!=='off'){Mascot.setState('thinking');setTimeout(function(){Mascot.setState('done')},700)}else Mascot.setState('done');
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
  $$('#igrid .conn').forEach(function(b){b.addEventListener('click',function(){
    var on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));
    var nm=b.closest('.it').querySelector('.nm').textContent;b.setAttribute('aria-label',(on?'Disconnect ':'Connect ')+nm);
    Mascot.setState(on?'done':'idle');if(on)Mascot.poke();gazeAt(b);
  })});
  $$('#igrid .it').forEach(function(t){t.addEventListener('pointerenter',function(){gazeAt(t)})});
  var mq=$('#marq'), b=$('[data-marq=pause]'), inView=false, userPaused=false;
  function sync(){var run=live()&&inView&&pageVisible&&!userPaused;mq.classList.toggle('loop',motion()!=='off');mq.classList.toggle('stopped',!run);
    var p=userPaused||motion()==='paused';b.setAttribute('aria-pressed',String(p));$('span',b).textContent=p?'Play':'Pause';
    $('.marq-track',mq).style.animationPlayState=run?'running':'paused';}
  b.addEventListener('click',function(){if(motion()==='paused'){setMotion('on',true);userPaused=false}else userPaused=!userPaused;sync()});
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

/* ======================= pixel bands ======================= */
function Pix(band,seed){
  var grid=$('.pix-grid',band), cells=[], cols=0, rows=5, hot=[], rnd=seed;
  function r(){rnd=(rnd*16807)%2147483647;return (rnd-1)/2147483646}
  function build(){
    var w=band.clientWidth;cols=Math.max(8,Math.floor((w+4)/20));rnd=seed;
    var f=d.createDocumentFragment();cells=[];
    for(var i=0;i<cols*rows;i++){var c=d.createElement('i'),x=r();
      if(x<.03)c.className='l4';else if(x<.08)c.className='l3';else if(x<.17)c.className='l2';else if(x<.33)c.className='l1';
      if(r()<.12)c.className+=' tw d'+Math.floor(r()*8);
      f.appendChild(c);cells.push(c)}
    grid.textContent='';grid.appendChild(f);
  }
  function at(cx,cy){return (cx<0||cy<0||cx>=cols||cy>=rows)?null:cells[cy*cols+cx]}
  function trail(){
    if(!live())return;var y=Math.floor(r()*rows),x=0;
    (function step(){if(x>=cols||!live())return;var c=at(x,y);if(c){c.classList.add('trail');setTimeout(function(){c.classList.remove('trail')},650)}
      x++;var m=r();y=Math.max(0,Math.min(rows-1,y+(m<.3?-1:m>.7?1:0)));setTimeout(step,28)})();
  }
  build();
  var rt;W.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(build,200)});
  if(hoverOK)band.addEventListener('pointermove',function(e){
    if(motion()==='off')return;
    var g=grid.getBoundingClientRect();var gx=Math.floor((e.clientX-g.left)/20),gy=Math.floor((e.clientY-g.top)/20);
    hot.forEach(function(c){c.classList.remove('hot')});hot=[];
    for(var dy=-1;dy<=1;dy++)for(var dx=-2;dx<=2;dx++){if(Math.abs(dx)+Math.abs(dy)>2)continue;var c=at(gx+dx,gy+dy);if(c){c.classList.add('hot');hot.push(c)}}
  });
  band.addEventListener('pointerleave',function(){hot.forEach(function(c){c.classList.remove('hot')});hot=[]});
  watch(band,function(v){if(v)trail()},{threshold:.6});
}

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
  Pix($('#pix1'),7);Pix($('#pix2'),11);
  if(motion()==='off'){Mascot.setState('done');return}
  setTimeout(function(){Hero.start()},900);
}
var ric=W.requestIdleCallback||function(f){return setTimeout(f,200)};
if(d.readyState==='complete')ric(boot,{timeout:1500});else W.addEventListener('load',function(){ric(boot,{timeout:1500})});
})();
