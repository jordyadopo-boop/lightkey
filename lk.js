/* LightKey — module commun : thème, stockage, mots, clavier, son, coquille de jeu */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const KEY='frappe.v1';
const PRESETS={
  aube:{n:'Ciel d\'automne',bg:'#2b1622',bg2:'#4a2433',surf:'#3a1c2a',text:'#fff6f0',muted:'#e6c3b8',acc:'#ffc9a8',acc2:'#ff9ec0',danger:'#ff5a5a'},
  blanc:{n:'Blanc néon',bg:'#000000',bg2:'#0c0c0e',surf:'#0a0a0c',text:'#f5f7fa',muted:'#8a8f99',acc:'#ffffff',acc2:'#c9d2dc',danger:'#ff2a4f'},
  or:{n:'Or néon',bg:'#000000',bg2:'#0e0a02',surf:'#0c0904',text:'#fff6e0',muted:'#9c8f72',acc:'#ffc93c',acc2:'#ffe7a3',danger:'#ff2a4f'},
  neon:{n:'Néon cyan',bg:'#000000',bg2:'#04021a',surf:'#07071a',text:'#eaf6ff',muted:'#7f8bb0',acc:'#00f0ff',acc2:'#ff2bd6',danger:'#ff2a4f'},
  synth:{n:'Synthwave',bg:'#000000',bg2:'#1a0322',surf:'#12051a',text:'#fff0fb',muted:'#b08aa8',acc:'#ff2bd6',acc2:'#ffb02e',danger:'#ff3355'},
  matrix:{n:'Matrice',bg:'#000000',bg2:'#011508',surf:'#04110a',text:'#e8ffee',muted:'#6fa883',acc:'#39ff88',acc2:'#c6ff3d',danger:'#ff3b5c'},
  ultra:{n:'Ultraviolet',bg:'#000000',bg2:'#0e0428',surf:'#0c0720',text:'#f3edff',muted:'#9a8cc4',acc:'#9d5cff',acc2:'#00e5ff',danger:'#ff3d7f'},
  plasma:{n:'Plasma',bg:'#000000',bg2:'#1c0414',surf:'#140613',text:'#fff0f7',muted:'#b38aa2',acc:'#ff3d9a',acc2:'#7b5cff',danger:'#ff4b2b'},
  arctic:{n:'Arctique',bg:'#000000',bg2:'#011524',surf:'#05101c',text:'#eefbff',muted:'#7ea3b8',acc:'#7df9ff',acc2:'#3d8bff',danger:'#ff3b6b'},
  solaire:{n:'Or quantique',bg:'#000000',bg2:'#171003',surf:'#120d04',text:'#fff8e8',muted:'#b3a07a',acc:'#ffd23d',acc2:'#00f0ff',danger:'#ff3b3b'},
  rouge:{n:'Laser rouge',bg:'#000000',bg2:'#1a0303',surf:'#130606',text:'#ffeeee',muted:'#b38a8a',acc:'#ff2a3d',acc2:'#ff9a2e',danger:'#ffe03d'},
};
const DEF={preset:'aube',colors:null,surface:'translucide',alpha:55,blur:14,field:60,scale:100,speed:100,adapt:true,accents:true,kb:true,sound:true,src:'fr',mode:'survie',layout:'azerty',
  shooter:'tourelle',courseDur:60,courseSrc:'fr',reflexSet:'home',memSrc:'mots',nivMode:'test',nivSrc:'fr'};
const GDEF={course:{best:0,bestAcc:0,games:0},reflexe:{best:{},games:0},memoire:{best:0,games:0},niveau:{best:0,bestInf:0,games:0},avion:{best:0,games:0},tothelight:{best:0,games:0}};
let store={settings:{...DEF},bgimg:null,records:{score:0,wpm:0,lvl:0,games:0},history:[],keys:{},games:JSON.parse(JSON.stringify(GDEF)),log:[]};
try{const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);store={...store,...o,settings:{...DEF,...(o.settings||{})},games:{...JSON.parse(JSON.stringify(GDEF)),...(o.games||{})}}}}catch(e){}
const S=store.settings;
if(!PRESETS[S.preset]||!store.v4){if(!S.colors)S.preset='aube';store.v3=store.v4=1}
if(!store.v4){store.log=(store.history||[]).map(h=>({...h,game:'laser'}));store.v4=1}
function save(){try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){try{localStorage.setItem(KEY,JSON.stringify({...store,bgimg:null}))}catch(_){}}}
function logGame(e){store.log.push({d:Date.now(),...e});if(store.log.length>5000)store.log.shift();save()}

/* ---------- thème ---------- */
const hexRgb=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255]};
const rgba=(h,a)=>{const[r,g,b]=hexRgb(h);return`rgba(${r},${g},${b},${a})`};
const colors=()=>S.colors||PRESETS[S.preset]||PRESETS.aube;
const root=document.documentElement;
function applyTheme(){
  const c=colors(),r=root.style;
  r.setProperty('--bg',c.bg);r.setProperty('--bg2',c.bg2);r.setProperty('--surf-rgb',hexRgb(c.surf).join(','));
  r.setProperty('--text',c.text);r.setProperty('--muted',c.muted);r.setProperty('--accent',c.acc);r.setProperty('--accent2',c.acc2);r.setProperty('--danger',c.danger);
  const[mr,mg,mb]=hexRgb(c.muted);r.setProperty('--line',`rgba(${mr},${mg},${mb},.24)`);
  let a=S.alpha/100,b=S.blur;if(S.surface==='opaque'){a=1;b=0}if(S.surface==='transparent'){a=0;b=0}
  r.setProperty('--alpha',a);r.setProperty('--blur',b+'px');
  const sky=!S.colors&&S.preset==='aube';root.classList.toggle('sky',sky);
  r.setProperty('--bgimg',store.bgimg?`url(${store.bgimg})`:sky?'url(assets/sky.jpg)':'none');
  r.setProperty('--veil',sky||store.bgimg?'rgba(43,22,34,.42)':'transparent');
  return c;
}

/* ---------- son ---------- */
let ac=null;
function beep(f,d=.05,type='square',v=.04){if(!S.sound)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}

/* ---------- mots ---------- */
const FR="le la les un une des et est en au du dans pour pas sur que qui avec son mais tout plus fait bien elle nous vous ils sont faire dire voir aller venir prendre pouvoir vouloir savoir donner temps jour monde homme femme enfant vie main tête maison ville pays terre ciel mer eau feu air nuit matin soir année moment chose point fois place partie travail clavier touche lettre frappe vitesse précision rythme doigt écran souris mot phrase texte ligne page livre école amour coeur esprit force lumière ombre étoile soleil lune nuage pluie neige vent arbre fleur forêt rivière montagne chemin route voyage train avion voiture porte fenêtre table chaise lampe musique chanson danse fête jeu score niveau record joueur victoire défi rapide lent fort doux grand petit nouveau jeune vieux beau belle noir blanc rouge bleu vert jaune violet rose gris toujours jamais souvent encore déjà ici bientôt demain hier pourquoi comment quand parce rien personne chaque autre même entre après avant pendant depuis contre sous vers chez ensemble simple facile difficile possible important premier dernier seul vrai faux content heureux calme silence espace énergie pensée rêve idée question réponse histoire image couleur forme ordre système réseau donnée code écrire lire compter apprendre comprendre réussir gagner perdre jouer chercher trouver garder laisser porter tenir sentir vivre ouvrir fermer courir marcher sauter tomber monter descendre changer devenir rester partir arriver passer regarder écouter parler penser croire aimer attendre espérer oublier commencer finir continuer essayer château bâtiment hôpital théâtre téléphone ordinateur problème expérience caractère boulangerie anniversaire extraordinaire concentration persévérance discipline régulier entraînement progrès maîtrise";
const EN="the and you that was for are with his they this have from one had word but not what all were when your can said there use each which she how their will other about out many then them these some her would make like him into time has look two more write see number way could people than first water been call who now find long down day did get come made may part over new sound take only little work know place year live back give most very after thing our just name good sentence man think say great where help through much before line right too mean old any same tell boy follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home move try kind hand picture again change off play spell air away animal house point page letter mother answer found study still learn should world high every near add food between own below country plant last school father keep tree never start city earth eyes light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together group often run important until children side feet car mile night walk white sea began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far keyboard practice rhythm accuracy focus";
const CODE="()=>{}|if(x)|else|return|const|let|var|function|arr[i]|obj.key|x===y|a!==b|i++|n--|{...state}|[1,2,3]|fn(a,b)|#include|<stdio.h>|def main():|print()|import os|git commit|npm run dev|x&&y|a||b|!flag|x>=0|i<n|str.split('')|map(x=>x*2)|async|await|try{}|catch(e)|null|undefined|true|false|0xFF|3.14|$var|@media|:root|--gap:8px;|<div>|</div>|SELECT *|WHERE id=1;|echo $PATH|~/home|%d|\\n|a[0][1]|f(x)=2x+1|key:value|user_id|camelCase|snake_case|#ff00aa|50%|$12.99|e-mail@site.fr|https://|a<b>c|x^2|(a+b)*c|{}|[]|<>|;;";
const strip=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'');
const LISTS={fr:FR.split(' '),en:EN.split(' '),code:CODE.split('|')};
const HOME={azerty:'qsdfghjklm',qwerty:'asdfghjkl;'};
const ri=n=>Math.floor(Math.random()*n);
function lenRange(lvl){return[Math.min(2+Math.floor(lvl/4),6),Math.min(4+Math.floor(lvl/2),14)]}
function weakness(ch){const k=store.keys[ch];if(!k)return 0;return(k.m+.2)/(k.h+k.m+2)}
function genOne(src,lvl,exact){
  let[mn,mx]=lenRange(lvl);if(exact){mn=mx=exact}
  if(src==='mix')src=['fr','en','home','num','code','fr'][ri(6)];
  if(src==='home'){const h=HOME[S.layout];const L=exact||mn+ri(Math.max(1,Math.min(mx,7)-mn+1));let s='';for(let i=0;i<L;i++)s+=h[ri(h.length)];return s}
  if(src==='num'){const f=[()=>String(ri(10**(1+ri(Math.min(mx,6))))),()=>ri(24)+'h'+String(ri(60)).padStart(2,'0'),()=>(ri(1000)/10).toFixed(1),()=>ri(31)+1+'/'+(ri(12)+1),()=>String(1900+ri(140)),()=>ri(100)+'%'];return f[ri(f.length)]()}
  const list=LISTS[src]||LISTS.fr;let c=list.filter(w=>w.length>=mn&&w.length<=mx);
  if(!c.length&&exact)return null;if(c.length<8&&!exact)c=list;
  return c[ri(c.length)];
}
function genWord(lvl,avoid=new Set(),src=S.src){
  let best=null,bs=-1;const tries=S.adapt?6:1;
  for(let t=0;t<tries*3&&(!best||t<tries);t++){
    let w=genOne(src,lvl);if(!S.accents)w=strip(w);
    if(avoid.has(w[0])&&t<tries*3-1)continue;
    let sc=Math.random()*.5;if(S.adapt){for(const ch of w)sc+=weakness(ch.toLowerCase());sc/=Math.sqrt(w.length)}
    if(sc>bs){bs=sc;best=w}
  }
  return best;
}
const eq=(a,b)=>a===b||(!S.accents&&strip(a)===strip(b));

/* ---------- clavier ---------- */
const ROWS={azerty:['azertyuiop','qsdfghjklmù','wxcvbn,;:!'],qwerty:['qwertyuiop','asdfghjkl;','zxcvbnm,./']};
const TOP={azerty:'&é"\'(-è_çà',qwerty:'1234567890'};
const DIG={'1':'&','2':'é','3':'"','4':"'",'5':'(','6':'-','7':'è','8':'_','9':'ç','0':'à'};
function buildKbInto(el,map={}){
  el.innerHTML='';
  const row=chars=>{const d=document.createElement('div');d.className='row';for(const ch of chars){const k=document.createElement('div');k.className='key'+(ch===' '?' space':'');k.textContent=ch===' '?'espace':ch;if(HOME[S.layout][3]===ch||HOME[S.layout][6]===ch)k.classList.add('bump');d.appendChild(k);map[ch]=k}el.appendChild(d)};
  row(TOP[S.layout]);ROWS[S.layout].forEach(row);row(' ');
  return map;
}
function keyIn(map,ch){ch=ch.toLowerCase();if(map[ch])return map[ch];const b=strip(ch);if(map[b])return map[b];if(S.layout==='azerty'&&DIG[ch])return map[DIG[ch]];return null}
function makeKb(el){
  const map=buildKbInto(el);let last=null;el.hidden=!S.kb;
  return{next(ch){if(last)last.classList.remove('next');last=ch?keyIn(map,ch):null;if(last)last.classList.add('next')},
    press(ch){const k=keyIn(map,ch);if(!k)return;k.classList.add('press');setTimeout(()=>k.classList.remove('press'),90)}};
}
function recordKey(ch,ok,sess){ch=ch.toLowerCase();if(ch===' ')return;for(const m of [store.keys,sess]){if(!m)continue;const k=m[ch]||(m[ch]={h:0,m:0});ok?k.h++:k.m++}}
function weakList(keys,n=5){return Object.entries(keys).filter(([k,v])=>v.m>0&&k.trim()).map(([k,v])=>[k,v.m/(v.h+v.m),v]).sort((a,b)=>b[1]-a[1]||b[2].m-a[2].m).slice(0,n)}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>Number(n).toLocaleString('fr-FR');

/* ---------- tireurs ---------- */
const SHOOTERS=[
  {id:'tourelle',n:'Tourelle',d:'Rayon instantané',svg:'<path d="M5 19a7 7 0 0 1 14 0z"/><path d="M12 12V3"/><path d="M3 21h18"/>'},
  {id:'vaisseau',n:'Vaisseau',d:'Glisse et tire des traits',svg:'<path d="M12 2l7 18-7-4.5L5 20z"/><path d="M12 15.5V22"/>'},
  {id:'drone',n:'Drone',d:'Boules de plasma',svg:'<circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/><path d="M2 6h6M16 6h6M5 6v3M19 6v3"/>'},
  {id:'foudre',n:'Foudre',d:'Arcs électriques',svg:'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>'},
];
function shooterPicker(el,onChange){
  el.className='shooters';
  el.innerHTML=SHOOTERS.map(s=>`<button type="button" class="shooter" data-s="${s.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${s.svg}</svg>${s.n}<small>${s.d}</small></button>`).join('');
  const sync=()=>el.querySelectorAll('.shooter').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===S.shooter));
  el.querySelectorAll('.shooter').forEach(b=>b.onclick=()=>{S.shooter=b.dataset.s;save();sync();b.blur();onChange&&onChange()});
  sync();
}
function seg(el,opts,get,set){
  el.className='seg';
  el.innerHTML=opts.map(([v,l])=>`<button type="button" data-v="${v}">${l}</button>`).join('');
  const sync=()=>el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(get())));
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>{set(b.dataset.v);save();sync();b.blur()});
  sync();return sync;
}

/* ---------- coquille d'une page de jeu ---------- */
function isFormEl(t){return t&&(t.tagName==='INPUT'||t.tagName==='SELECT'||t.tagName==='TEXTAREA')}
function bgVideo(){if(document.getElementById('bgvid'))return;const d=document.createElement('div');d.id='bgvid';d.setAttribute('aria-hidden','true');
  d.innerHTML='<video autoplay muted loop playsinline preload="auto" poster="assets/sky.jpg"><source src="assets/bg.mp4" type="video/mp4"></video>';
  document.body.prepend(d);root.classList.add('world');const v=d.firstChild;v.muted=true;const pl=v.play();pl&&pl.catch(()=>{})}
function page(o){
  applyTheme();
  document.body.classList.add('game');
  if(o.world!==false)bgVideo();
  const wv=k=>{document.body.classList.toggle('playing',k===1);window.LKWorld&&LKWorld.speed(k)};
  const hud=(o.hud||[]).map(([id,l,cls])=>`<span class="chip ${cls||''}">${l?`<span>${l}</span> `:''}<b id="h_${id}">–</b></span>`).join('');
  document.body.insertAdjacentHTML('afterbegin',`<div class="gpage">
<header class="gbar glass"><a class="btn sm" href="index.html">← Accueil</a><span class="gtitle">${o.title}</span><div class="hud">${hud}</div><button class="btn sm" id="btnPause" type="button">Pause <span class="kbd">Échap</span></button></header>
<main class="gstage glass" id="stage">${o.content||''}
<div class="overlay" id="ovStart"><div class="card glass"><h2>${o.title}</h2><p>${o.intro||''}</p><div class="opts" id="opts">${o.opts||''}</div>
<div class="cta"><button class="btn primary" id="btnStart" type="button">Lancer <span class="kbd">Entrée</span></button><a class="btn" href="index.html">Accueil</a></div></div></div>
<div class="overlay" id="ovPause" hidden><div class="card glass"><h2>Pause</h2><p>Souffle. Reprends quand tu veux.</p>
<div class="cta"><button class="btn primary" id="btnResume" type="button">Continuer <span class="kbd">Échap</span></button><button class="btn" id="btnRestart" type="button">Recommencer</button><button class="btn" id="btnOptions" type="button">Options</button><a class="btn" href="index.html">Accueil</a></div></div></div>
<div class="overlay" id="ovOver" hidden><div class="card glass"><h2 id="overTitle">Fin</h2><div class="sumgrid" id="sum"></div><p class="hint" id="overNote"></p>
<div class="cta"><button class="btn primary" id="btnAgain" type="button">Rejouer <span class="kbd">Entrée</span></button><button class="btn" id="btnOptions2" type="button">Options</button><a class="btn" href="index.html">Accueil</a></div></div></div>
</main>${o.kb!==false?'<div class="vkb" id="vkb"></div>':''}</div>`);
  const kb=o.kb!==false?makeKb($('vkb')):{next(){},press(){}};
  const sh={state:'idle',kb,clock:0,_t:performance.now()};
  const show=id=>['ovStart','ovPause','ovOver'].forEach(x=>$(x).hidden=x!==id);
  const blur=()=>{if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur()};
  sh.now=()=>sh.clock+(sh.state==='play'?performance.now()-sh._t:0);
  sh.start=()=>{sh.clock=0;sh._t=performance.now();sh.state='play';show(null);blur();$('btnPause').disabled=false;wv(1);o.start()};
  sh.pause=()=>{if(sh.state!=='play')return;sh.clock=sh.now();sh.state='pause';show('ovPause');wv(.12);o.pause&&o.pause()};
  sh.resume=()=>{if(sh.state!=='pause')return;sh._t=performance.now();sh.state='play';show(null);blur();wv(1);o.resume&&o.resume()};
  sh.options=()=>{sh.state='idle';show('ovStart');kb.next(null);wv(.35);o.idle&&o.idle()};
  sh.end=(title,items,note)=>{if(sh.state==='over')return;sh.clock=sh.now();sh.state='over';kb.next(null);wv(.25);$('btnPause').disabled=true;
    $('overTitle').textContent=title;$('sum').innerHTML=items.map(([v,k])=>`<div><div class="v">${v}</div><div class="k">${k}</div></div>`).join('');$('overNote').innerHTML=note||'';show('ovOver')};
  $('btnStart').onclick=sh.start;$('btnAgain').onclick=sh.start;$('btnRestart').onclick=sh.start;
  $('btnResume').onclick=sh.resume;$('btnOptions').onclick=sh.options;$('btnOptions2').onclick=sh.options;
  $('btnPause').onclick=()=>sh.state==='play'?sh.pause():sh.resume();$('btnPause').disabled=true;
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||(e.altKey&&e.key.length!==1))return;
    if(isFormEl(e.target))return;
    if(e.key==='Escape'){e.preventDefault();sh.state==='play'?sh.pause():sh.state==='pause'?sh.resume():0;return}
    if(e.key==='Enter'){if(sh.state==='idle'||sh.state==='over'){e.preventDefault();sh.start()}else if(sh.state==='pause'){e.preventDefault();sh.resume()}else if(o.enter){e.preventDefault();o.enter()}return}
    if(sh.state!=='play')return;
    if(e.key==='Backspace'||(e.key.length===1&&!e.isComposing)){e.preventDefault();if(e.key!=='Backspace')kb.press(e.key);o.key(e)}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)sh.pause()});
  return sh;
}

window.LK={$,S,store,save,logGame,PRESETS,DEF,GDEF,colors,applyTheme,hexRgb,rgba,beep,strip,ri,LISTS,HOME,genOne,genWord,eq,
  ROWS,buildKbInto,keyIn,makeKb,recordKey,weakList,weakness,esc,fmt,SHOOTERS,shooterPicker,seg,page};
})();
