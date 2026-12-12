'use strict';
{
const T=THREE;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
if(!isTouch)document.body.classList.add('desk');else $('keyhelp').style.display='none';
document.body.classList.add('inmenu');
const QS=new URLSearchParams(location.search);
const SKILLS=false; // habilidade de clones guardada (desligada por enquanto)

/* =================== configurações =================== */
const KEY='campoTreino.v1';
const DEF_LAYOUT={streak:[.5,.62],gswap:[.665,.36],stick:[.15,.72],fire:[.85,.70],scope:[.69,.72],jump:[.945,.88],skill:[.945,.5],grenade:[.73,.5],reload:[.75,.9],swap:[.945,.27],action:[.6,.5],crouch:[.865,.95],prone:[.635,.93]};
const BASE={streak:58,gswap:44,stick:150,fire:96,scope:62,jump:70,skill:64,grenade:62,reload:58,swap:58,action:66,crouch:54,prone:50};
const MODEN={bomba:'Plante a bomba',tdm:'Mata-mata em equipe',dm:'Todos contra todos',zombi:'Zumbis 3×3',ctf:'Capturar a bandeira',dom:'Domínio',rei:'Caça ao rei',infec:'Infecção',coop:'Sobrevivência'};
const MODED={bomba:'Ataque leva a bomba até o local A ou B. Defesa impede ou desarma. Sem renascer na rodada. Compra de armas a cada rodada. 5 rodadas vencem.',tdm:'Dois times. Cada abate vale um ponto. Tem loja de armas.',dm:'Cada um por si. Tem loja de armas.',zombi:'Humanos contra zumbis em rodadas. Vence quem ganhar 3.',ctf:'Roube a bandeira do outro time e leve para a sua base. 3 capturas vencem.',dom:'Domine os pontos A, B e C. Cada ponto dá 1 ponto por segundo. 150 vencem.',rei:'Cada time tem um rei com mais vida. Derrube o rei inimigo para vencer a rodada.',infec:'Todos começam humanos. Um vira zumbi e quem ele pegar também vira.',coop:'Você e seus amigos contra ondas de zumbis e feras.'};
const MODES=['tdm','dm','bomba','zombi','ctf','dom','rei','infec','coop'];
const MAPS=['praia','predio','navio','neve','shopping','lua','represa','fazenda','metro','castelo','custom'],BIGMAP={navio:1,neve:1,shopping:1,lua:1,represa:1,fazenda:1,metro:1,castelo:1};
const DEF_CFG={diff:'medio',side:0,mode:'tdm',map:'praia',limit:30,time:600,size:3,bots:5,fill:1,inf:true,gren:true,fly:true};
const copy=o=>JSON.parse(JSON.stringify(o));
let S={custom:null,tint:'',gskin:'',music:true,voice:true,assist:false,fpv:false,main:'rifle',sec:'pistol',ztype:'normal',mmRot:false,autoFull:true,sens:1,size:1,alpha:.8,invert:false,quality:'alta',sound:true,prim:'rifle',mel:'sword',thr:'gren',name:'',char:'ninja',layout:copy(DEF_LAYOUT),hud:{},cfg:copy(DEF_CFG)};
try{const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);S=Object.assign(S,o);S.layout=Object.assign(copy(DEF_LAYOUT),o.layout||{});S.cfg=Object.assign(copy(DEF_CFG),o.cfg||{});S.hud=o.hud||{}}}catch(e){}
if(!S.name)S.name='Jogador'+Math.floor(rnd(10,99));
const XPX0='0'.repeat(225).split('');for(let i=4;i<11;i++){if(i<6||i>8){XPX0[7*15+i]='1';XPX0[i*15+7]='1'}}
const XDEF={style:'cruz',color:'#ffffff',size:9,thick:2,gap:6,outline:true,dot:false,dyn:true,alpha:1,red:true,px:XPX0.join('')};
S.cross=Object.assign({},XDEF,S.cross||{});if(typeof S.cross.px!=='string'||S.cross.px.length!==225)S.cross.px=XDEF.px;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const ctlEls=[...document.querySelectorAll('.ctl')];
const hmEls=[...document.querySelectorAll('.hm')];
const ctl=id=>document.querySelector('.ctl[data-id='+id+']');
let editing=false;
function applyLayout(){
  const W=innerWidth,H=innerHeight,f=clamp(Math.min(W,H)/420,.72,1.15);
  for(const el of ctlEls){
    const id=el.dataset.id,[x,y]=S.layout[id]||DEF_LAYOUT[id],s=Math.round(BASE[id]*S.size*f);
    el.style.width=el.style.height=s+'px';el.style.left=x*W+'px';el.style.top=y*H+'px';
    el.style.fontSize=Math.max(9,Math.round(s*.14))+'px';
  }
  for(const el of hmEls){const p=S.hud[el.dataset.hid];if(p){el.classList.add('moved');el.style.left=p[0]*W+'px';el.style.top=p[1]*H+'px'}else{el.classList.remove('moved');el.style.left=el.style.top=''}}
  document.documentElement.style.setProperty('--ca',S.alpha);
}

/* =================== áudio =================== */
let AC=null,noiseBuf=null;
function initAudio(){setTimeout(()=>musicOn(!mode),50);try{if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();noiseBuf=AC.createBuffer(1,AC.sampleRate*.6,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}AC.resume()}catch(e){AC=null}}
function noise(dur,vol,type,freq,pan){if(!AC||!S.sound||vol<=0)return;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=noiseBuf;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);let out=g;if(pan&&AC.createStereoPanner){const pn=AC.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,pan));g.connect(pn);out=pn}s.connect(f).connect(g);out.connect(AC.destination);s.start(t);s.stop(t+dur)}
function tone(f1,f2,dur,vol,type){if(!AC||!S.sound||vol<=0)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur)}
const sfx={rifle:v=>noise(.07,.22*v,'bandpass',1700),shotgun:v=>{noise(.22,.4*v,'lowpass',900);noise(.06,.2*v,'bandpass',2000)},sniper:v=>{noise(.35,.45*v,'bandpass',1200);tone(600,90,.3,.08*v,'sawtooth')},
  hit:()=>tone(1100,700,.05,.06,'square'),head:()=>tone(1700,1300,.09,.09,'square'),boom:v=>{noise(.55,.6*v,'lowpass',380);tone(120,40,.5,.3*v,'sine')},
  reload:()=>{tone(500,300,.06,.08,'square');setTimeout(()=>tone(700,900,.06,.08,'square'),800)},pick:()=>tone(600,1300,.16,.12,'sine'),
  hurt:()=>tone(180,90,.15,.12,'sawtooth'),swing:()=>noise(.16,.18,'highpass',2600),skill:()=>tone(300,1500,.45,.12,'triangle'),die:()=>tone(300,60,.3,.08,'sawtooth'),empty:()=>tone(1500,1400,.03,.05,'square'),zoom:()=>tone(900,1200,.05,.05,'sine'),
  bow:v=>{noise(.08,.12*v,'bandpass',500);tone(220,140,.12,.05*v,'triangle')},flame:v=>noise(.09,.1*v,'lowpass',420),
  jet:()=>noise(.12,.05,'lowpass',500),pin:()=>tone(1800,2200,.04,.05,'square')};

// ---- narrador (voz do navegador) ----
let lastSay='',lastSayT=0;
function say(t){if(!S.voice||!S.sound||!window.speechSynthesis)return;const n=performance.now();if(t===lastSay&&n-lastSayT<2500)return;lastSay=t;lastSayT=n;
  try{const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';u.rate=1.08;u.pitch=.95;u.volume=.9;const v=speechSynthesis.getVoices().find(v=>/pt[-_]BR/i.test(v.lang));if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
// ---- música do menu (feita na hora, sem arquivo) ----
const MUS={t:null,step:0};
function musicOn(on){
  if(on&&S.music&&S.sound&&AC&&!MUS.t){MUS.t=setInterval(musicStep,150)}
  else if((!on||!S.music||!S.sound)&&MUS.t){clearInterval(MUS.t);MUS.t=null}
}
function musicStep(){
  if(!AC||AC.state!=='running')return;const st=MUS.step++,bar=Math.floor(st/16)%4,b=st%16;
  const roots=[57,53,48,55],r=roots[bar],chord=[0,3,7,12,7,3,0,7];
  const hz=m=>440*Math.pow(2,(m-69)/12);
  if(b%4===0)tone(hz(r-12),hz(r-12)*.99,.28,.035,'triangle');
  if(b%2===0)tone(hz(r+12+chord[(b/2)%8]),hz(r+12+chord[(b/2)%8]),.12,.012,'square');
  if(b%8===4)noise(.05,.02,'highpass',5000);
}

/* =================== armas =================== */
const WEAP={
  rifle:{name:'Fuzil AK',desc:'Automático, 30 balas. Tem mira.',model:'AK',len:1.0,dmg:15,head:2,rate:.1,mag:30,res:90,reload:1.6,spread:.013,pellets:1,range:90,ads:true,snd:'rifle',stats:[.38,.9,.7]},
  smg:{name:'Submetralhadora',desc:'Muito rápida. Perde força de longe.',model:'SMG',len:.8,dmg:10,head:1.8,rate:.065,mag:35,res:105,reload:1.4,spread:.02,pellets:1,range:60,fall:[18,45],ads:true,snd:'rifle',stats:[.25,1,.45]},
  pistol:{name:'Pistola',desc:'Leve e precisa. Recarrega rápido.',model:'Pistol',len:.55,dmg:22,head:2,rate:.22,mag:12,res:48,reload:1.1,spread:.01,pellets:1,range:70,ads:true,snd:'rifle',stats:[.4,.7,.55]},
  revolver:{name:'Revólver',desc:'6 tiros fortes e lentos.',model:'Revolver',len:.7,dmg:48,head:2,rate:.6,mag:6,res:24,reload:2,spread:.007,pellets:1,range:90,ads:true,snd:'sniper',stats:[.7,.3,.7]},
  revolver_s:{name:'Revólver curto',desc:'Mais rápido que o revólver.',model:'Revolver_Small',len:.5,dmg:32,head:2,rate:.38,mag:6,res:30,reload:1.6,spread:.013,pellets:1,range:60,ads:true,snd:'sniper',stats:[.55,.45,.5]},
  shotgun:{name:'Escopeta 12',desc:'9 bagos. Devastadora de perto.',model:'Shotgun',len:1.05,dmg:12,head:1.5,rate:.85,mag:6,res:18,reload:2,spread:.075,pellets:9,range:40,fall:[7,20],snd:'shotgun',stats:[.95,.25,.25]},
  cannon:{name:'Canhão curto',desc:'2 disparos enormes de perto.',model:'ShortCannon',len:.85,dmg:20,head:1.3,rate:.7,mag:2,res:12,reload:1.8,spread:.09,pellets:7,range:30,fall:[5,14],snd:'shotgun',stats:[1,.35,.15]},
  sniper:{name:'Sniper',desc:'Use a mira. Tiro na cabeça elimina na hora.',model:'Sniper',len:1.35,dmg:95,head:99,rate:1.25,mag:5,res:15,reload:2.3,spread:.05,zoomSpread:.0015,pellets:1,range:160,scope:true,snd:'sniper',stats:[1,.12,1]},
  dmr:{name:'Rifle de precisão',desc:'10 tiros com mira. Bom na cabeça.',model:'Sniper_2',len:1.2,dmg:50,head:2.2,rate:.5,mag:10,res:30,reload:2,spread:.035,zoomSpread:.003,pellets:1,range:140,scope:true,snd:'sniper',stats:[.65,.45,.9]},
  glauncher:{name:'Lança-granadas',desc:'Granadas que explodem ao bater.',model:'GrenadeLauncher',len:.85,proj:'gren',dmg:105,blast:4.5,rate:.9,mag:6,res:18,reload:2.4,spread:.01,pellets:1,range:60,snd:'shotgun',stats:[.85,.35,.55]},
  bow:{name:'Arco',desc:'Flecha silenciosa e forte. Cai com a distância.',proc:'bow',model:'',len:.9,proj:'arrow',spd:46,grav:9,dmg:75,head:2,rate:.75,mag:1,res:14,reload:.55,spread:.004,pellets:1,range:70,snd:'bow',stats:[.8,.3,.6]},
  crossbow:{name:'Besta',desc:'Dardo rápido e certeiro. Tem mira.',proc:'crossbow',model:'',len:.9,proj:'arrow',spd:70,grav:4,dmg:90,head:2,rate:1.1,mag:1,res:12,reload:1.3,spread:.003,pellets:1,range:110,ads:true,snd:'bow',stats:[.9,.2,.85]},
  flame:{name:'Lança-chamas',desc:'Fogo contínuo de perto. Queima o inimigo.',model:'GrenadeLauncher',len:.85,flame:true,dmg:6,head:1,rate:.07,mag:80,res:160,reload:2.2,spread:.09,pellets:2,range:9,snd:'flame',stats:[.7,1,.1]},
  dual:{name:'Pistolas duplas',desc:'Uma em cada mão. Muitas balas, menos precisão.',model:'Pistol',len:.55,dmg:19,head:2,rate:.12,mag:24,res:96,reload:1.8,spread:.022,pellets:1,range:55,snd:'rifle',stats:[.35,.9,.45]},
  rocket:{name:'Lança-foguetes',desc:'1 foguete por vez. Explosão enorme.',model:'RocketLauncher',len:.95,proj:'rocket',dmg:140,blast:5,rate:1,mag:1,res:6,reload:2.2,spread:.004,pellets:1,range:120,snd:'shotgun',stats:[1,.15,.85]}
};
const MELEE={
  sword:{name:'Espada de energia',desc:'Golpe largo, brilha no escuro.',dmg:50,rate:.42,reach:3,stats:[.6,.6,.6]},
  knife1:{name:'Faca',desc:'O golpe mais rápido.',model:'Knife_1',len:.75,dmg:40,rate:.3,reach:2.4,stats:[.45,.9,.35]},
  knife2:{name:'Facão',desc:'Equilíbrio entre força e velocidade.',model:'Knife_2',len:.85,dmg:55,rate:.45,reach:2.7,stats:[.6,.6,.45]},
  claw:{name:'Unhada',desc:'Ataque do zumbi.',hidden:true,dmg:24,rate:.55,reach:2.6,stats:[.5,.6,.4]},
  shovel:{name:'Pá',desc:'Lenta, mas derruba forte.',model:'Shovel',len:1.15,dmg:70,rate:.7,reach:3.2,stats:[.85,.3,.7]}
};
const THROW={
  gren:{name:'Granada',desc:'Explode depois de 1,5 s.',model:'Grenade',stats:[.9,.4,.6]},
  fire:{name:'Granada de fogo',desc:'Deixa fogo no chão por 4 s.',model:'FireGrenade',stats:[.6,.4,.6]},
  smoke:{name:'Fumaça',desc:'Nuvem que esconde por 12 s. Ninguém enxerga através.',model:'Grenade',tint:0xa8b0b5,stats:[0,.9,.6]},
  flash:{name:'Flash',desc:'Cega quem estiver perto e olhando para ela.',model:'Grenade',tint:0xffffff,stats:[0,.8,.6]},
  sticky:{name:'Adesiva',desc:'Gruda onde bater, até no inimigo, e explode.',model:'Grenade',tint:0x7dff6b,stats:[.85,.35,.5]}
};
const NADES=Object.keys(THROW),NADE_MAX={gren:2,fire:1,smoke:1,flash:1,sticky:1};
const SHIELD={name:'Escudo',desc:'Agachado protege a frente. Em pé fica do lado. Você usa a pistola.',price:1000,stats:[.15,.9,.2]};
const GUNS='toonshooter/guns/';
const swingDur=f=>(MELEE[f.mel]||MELEE.sword).rate;
const BOT_GUNS=['rifle','rifle','smg','smg','shield','revolver','shotgun','cannon','sniper','dmr','glauncher','rocket','crossbow','flame'];
const STANCE_SPD=[1,.5,.25],STANCE_SPR=[1,.7,.5],STANCE_EYE=[1.6,1.15,.55];
const WCATS=[['pist','Pistolas'],['fuzil','Fuzis'],['snip','Snipers'],['d12','12'],['expl','Explosivos'],['esp','Especiais']];
{const WM={pistol:['pist',0],revolver_s:['pist',300],revolver:['pist',550],smg:['fuzil',800],rifle:['fuzil',1250],sniper:['snip',2000],dmr:['snip',1500],shotgun:['d12',900],cannon:['d12',1100],glauncher:['expl',2200],rocket:['expl',2800],bow:['esp',700],crossbow:['esp',1400],flame:['esp',1800],dual:['pist',600]};
 for(const k in WEAP){const m=WM[k]||['fuzil',1000];WEAP[k].cat=m[0];WEAP[k].price=m[1]}}
const MONEY0=800;
if(!WEAP[S.prim])S.prim='rifle';if(!MELEE[S.mel])S.mel='sword';if(!THROW[S.thr])S.thr='gren';
// arma principal, pistola e corpo a corpo (versões antigas guardavam só uma arma)
if(S.main!=='shield'&&(!WEAP[S.main]||WEAP[S.main].cat==='pist'))S.main=WEAP[S.prim]&&WEAP[S.prim].cat!=='pist'?S.prim:'rifle';
if(!WEAP[S.sec]||WEAP[S.sec].cat!=='pist')S.sec=WEAP[S.prim]&&WEAP[S.prim].cat==='pist'?S.prim:'pistol';
const WEP_ICON={rifle:'<svg viewBox="0 0 120 30" fill="currentColor"><rect x="4" y="10" width="70" height="9" rx="2"/><rect x="74" y="12" width="40" height="4"/><rect x="34" y="18" width="9" height="11" rx="2"/><rect x="50" y="18" width="7" height="9"/><rect x="0" y="9" width="10" height="14" rx="2"/></svg>',
  shotgun:'<svg viewBox="0 0 120 30" fill="currentColor"><rect x="0" y="10" width="26" height="12" rx="3"/><rect x="24" y="10" width="60" height="8" rx="2"/><rect x="36" y="17" width="30" height="6" rx="2" opacity=".7"/><rect x="84" y="11" width="32" height="6"/></svg>',
  sniper:'<svg viewBox="0 0 120 30" fill="currentColor"><rect x="0" y="12" width="18" height="11" rx="3"/><rect x="16" y="13" width="52" height="7" rx="2"/><rect x="68" y="15" width="50" height="3"/><rect x="28" y="4" width="30" height="7" rx="3"/><rect x="40" y="19" width="6" height="10"/></svg>'};

/* =================== three.js =================== */
const renderer=new T.WebGLRenderer({antialias:S.quality==='alta',powerPreference:'high-performance'});
renderer.outputEncoding=T.sRGBEncoding;renderer.localClippingEnabled=true;
document.body.prepend(renderer.domElement);
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(66,1,.08,260);scene.add(camera);
let fov=66;
function resize(){renderer.setPixelRatio(S.quality==='alta'?Math.min(devicePixelRatio,2):S.quality==='eco'?.6:1);camera.far=S.quality==='eco'?110:260;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();applyLayout()}
addEventListener('resize',resize);
const hemi=new T.HemisphereLight(0xa9e8ff,0x2a2010,1.1);scene.add(hemi);
const sun=new T.DirectionalLight(0xffe2b8,.85);sun.position.set(12,24,8);scene.add(sun);
const amb=new T.AmbientLight(0xffffff,0);scene.add(amb);
const M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.25},o||{}));
const Basic=(c,o)=>new T.MeshBasicMaterial(Object.assign({color:c},o||{}));
const ADD={transparent:true,blending:T.AdditiveBlending,depthWrite:false};
const UP=new T.Vector3(0,1,0);
let TEAMC=[0xff5a4a,0x4aa8ff],TEAMN=['Vermelho','Azul'],TEAMCSS=['#ff6b5b','#5bb8ff'];
function teamStyle(z){TEAMC=z?[0x4aa8ff,0x6ddc4a]:[0xff5a4a,0x4aa8ff];TEAMN=z?['Humanos','Zumbis']:['Vermelho','Azul'];TEAMCSS=z?['#5bb8ff','#7dff6b']:['#ff6b5b','#5bb8ff']}

/* =================== mundo e colisão =================== */
const STEP=.45,HEIGHT=1.8;
let world=new T.Group();scene.add(world);
let INTER=[];
let boxes=[],BOUNDS={x:30.8,z:30.8},SPAWNS=[],TSPAWNS=[[],[]],PICKS=[],GATES=[],NAV=null,mapName='';
const edgeMat=new T.LineBasicMaterial({color:0x39e6ff,transparent:true,opacity:.5});
const geoCache=new Map();
function boxGeo(w,h,d){const k=w+'|'+h+'|'+d;let g=geoCache.get(k);if(!g){g=new T.BoxGeometry(w,h,d);geoCache.set(k,g)}return g}
function box(x,y0,z,w,h,d,mat,opt){
  opt=opt||{};
  let m=null;
  if(!opt.nomesh){m=new T.Mesh(boxGeo(w,h,d),mat);m.position.set(x,y0+h/2,z);if(opt.ry)m.rotation.y=opt.ry;world.add(m);
    if(opt.edges){const e=new T.LineSegments(new T.EdgesGeometry(m.geometry),opt.edgeMat||edgeMat);m.add(e)}}
  if(!opt.nocol){const sw=opt.ry&&Math.abs(Math.sin(opt.ry))>.7;const hw=(sw?d:w)/2,hd=(sw?w:d)/2;boxes.push({minX:x-hw,maxX:x+hw,minY:y0,maxY:y0+h,minZ:z-hd,maxZ:z+hd})}
  return m;
}
function clearWorld(){scene.remove(world);world.traverse(o=>{if(o.isLineSegments)o.geometry.dispose()});world=new T.Group();scene.add(world);boxes=[];SPAWNS=[];TSPAWNS=[[],[]];PICKS=[];GATES=[];NAV=null;INTER=[];ICE=[];WATER=[];GRAV=1;VEH.length=0;WATERM=null;evReset()}
function groundAt(x,z,y,r){let h=-100;for(const b of boxes){if(b.maxY<=y+STEP&&b.maxY>h&&x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ)h=b.maxY}return h}
function ceilAt(x,z,y,r){let h=1e9;for(const b of boxes){if(b.minY>y+1.2&&b.minY<h&&x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ)h=b.minY}return h}
function blockedAt(x,z,y,r){for(const b of boxes){if(b.maxY>y+STEP&&b.minY<y+1.7){const cx=clamp(x,b.minX,b.maxX),cz=clamp(z,b.minZ,b.maxZ);if((x-cx)**2+(z-cz)**2<r*r)return true}}return false}
function pushOut(p,r,y){
  for(const b of boxes){
    if(b.maxY<=y+STEP||b.minY>=y+1.75)continue;
    const cx=clamp(p.x,b.minX,b.maxX),cz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;
    if(d2>=r*r)continue;
    if(d2>1e-6){const d=Math.sqrt(d2);p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}
    else{const o=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=o.indexOf(Math.min(...o));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r}
  }
}
function rayBox(o,d,b){
  let tmin=0,tmax=1e9;const mn=[b.minX,b.minY,b.minZ],mx=[b.maxX,b.maxY,b.maxZ],oo=[o.x,o.y,o.z],dd=[d.x,d.y,d.z];
  for(let i=0;i<3;i++){
    if(Math.abs(dd[i])<1e-8){if(oo[i]<mn[i]||oo[i]>mx[i])return -1}
    else{let t1=(mn[i]-oo[i])/dd[i],t2=(mx[i]-oo[i])/dd[i];if(t1>t2){const k=t1;t1=t2;t2=k}if(t1>tmin)tmin=t1;if(t2<tmax)tmax=t2;if(tmin>tmax)return -1}
  }
  return tmin>0?tmin:-1;
}
function rayWorld(o,d,max){let t=max;for(const b of boxes){const k=rayBox(o,d,b);if(k>0&&k<t)t=k}return t}
const _lo=new T.Vector3(),_ld=new T.Vector3();
function los(a,b){_ld.copy(b).sub(a);const L=_ld.length();if(L<.01)return true;_ld.divideScalar(L);return rayWorld(a,_ld,L)>=L-.05}
function raySphere(o,d,c,r){const ox=o.x-c.x,oy=o.y-c.y,oz=o.z-c.z,b=ox*d.x+oy*d.y+oz*d.z,h=b*b-(ox*ox+oy*oy+oz*oz-r*r);return h<0?-1:-b-Math.sqrt(h)}
function cyl(x,y0,z,r,h,mat,seg){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,seg||12),mat);m.position.set(x,y0+h/2,z);world.add(m);return m}
function labelTex(text,color,size){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.font='bold '+(size||200)+'px "Chakra Petch", sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=color;x.fillText(text,128,140);const t=new T.CanvasTexture(c);return t}
function floorLetter(ch,x,y,z,s){const m=new T.Mesh(new T.PlaneGeometry(s,s),new T.MeshBasicMaterial({map:labelTex(ch,'rgba(255,255,255,.55)'),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y+.03,z);world.add(m)}

/* ----- arena de treinamento ----- */
function buildArena(){
  clearWorld();mapName='arena';BOUNDS={x:30.8,z:30.8};amb.intensity=0;hemi.intensity=1.1;
  scene.background=new T.Color(0x0a171c);scene.fog=new T.Fog(0x0a171c,34,85);
  box(0,-1,0,66,1,66,M(0x1a2b2d,{roughness:.85}));
  const grid=new T.GridHelper(64,32,0x24d9c4,0x1d4a4a);grid.position.y=.01;grid.material.transparent=true;grid.material.opacity=.35;world.add(grid);
  const ring=new T.Mesh(new T.RingGeometry(3.2,3.5,48),Basic(0x39e6ff,{transparent:true,opacity:.5}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;world.add(ring);
  const wall=M(0x22343a);
  for(const s of [-1,1]){box(0,0,s*32.5,66,5,1,wall);box(s*32.5,0,0,1,5,66,wall)}
  for(const [x,z,w,d,h] of [[-8,-8,2.4,2.4,2],[8,-8,2.4,2.4,2],[-8,8,2.4,2.4,2],[8,8,2.4,2.4,2],[0,-15,6,1.2,1.3],[0,15,6,1.2,1.3],[-15,0,1.2,6,1.3],[15,0,1.2,6,1.3],[-20,-20,2,2,5],[20,-20,2,2,5],[-20,20,2,2,5],[20,20,2,2,5]])box(x,0,z,w,h,d,M(h>4?0x2a3a44:0x34474c),{edges:true});
  const strip=Basic(0x39e6ff);
  for(const s of [-1,1]){box(0,4.34,s*31.95,66,.12,.2,strip,{nocol:true});box(s*31.95,4.34,0,.2,.12,66,strip,{nocol:true})}
  GATES=[[0,-31],[31,0],[0,31],[-31,0]].map(([x,z])=>{
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=Math.atan2(-x,-z);world.add(g);
    const frame=M(0x3a2a10,{emissive:0xff8a1c,emissiveIntensity:.6});
    for(const s of [-1,1]){const p=new T.Mesh(boxGeo(.6,4.6,.6),frame);p.position.set(s*2.4,2.3,0);g.add(p)}
    const top=new T.Mesh(boxGeo(5.4,.6,.6),frame);top.position.y=4.6;g.add(top);
    const pl=new T.Mesh(new T.PlaneGeometry(4.2,4.3),Basic(0xff5a1e,Object.assign({opacity:.5,side:T.DoubleSide},ADD)));pl.position.set(0,2.15,.1);g.add(pl);
    const glow=new T.Mesh(new T.CircleGeometry(2.6,32),Basic(0xff6a1e,Object.assign({opacity:.25},ADD)));glow.rotation.x=-Math.PI/2;glow.position.set(0,.03,1.6);g.add(glow);
    return {x,z,pl,pulse:0};
  });
  for(const [x,z] of [[5,-25],[25,5],[-5,25],[-25,-5]])addPick(x,0,z,15);
  SPAWNS=[{x:0,y:0,z:0}];
}
function addPick(x,y,z,respawn,kind){
  const g=new T.Group();g.position.set(x,y,z);world.add(g);
  const crate=new T.Group();crate.position.y=.75;g.add(crate);const hp=kind==='hp';
  if(hp){crate.add(new T.Mesh(boxGeo(.7,.7,.7),M(0xf4f4f4,{emissive:0x3a3a3a,emissiveIntensity:.4})));const cr=M(0x2fd65a,{emissive:0x1aa63a,emissiveIntensity:.6});crate.add(new T.Mesh(boxGeo(.74,.18,.5),cr));crate.add(new T.Mesh(boxGeo(.74,.5,.18),cr));crate.add(new T.Mesh(boxGeo(.18,.5,.74),cr));crate.add(new T.Mesh(boxGeo(.5,.18,.74),cr))}
  else{crate.add(new T.Mesh(boxGeo(.8,.5,.55),M(0xffb400,{emissive:0xff9a00,emissiveIntensity:.45})));crate.add(new T.Mesh(boxGeo(.84,.12,.58),M(0x3a2a00)))}
  const r=new T.Mesh(new T.RingGeometry(1.1,1.35,40),Basic(hp?0x3dff6a:0xffbf3c,{transparent:true,opacity:.7}));r.rotation.x=-Math.PI/2;r.position.y=.03;g.add(r);
  PICKS.push({x,y,z,crate,r,active:true,t:0,respawn,kind:kind||'ammo'});
}

/* ----- prédio de escritório (3 andares) ----- */
function subtract(rects,h){const out=[];for(const r of rects){
  if(h.x2<=r.x1||h.x1>=r.x2||h.z2<=r.z1||h.z1>=r.z2){out.push(r);continue}
  if(h.x1>r.x1)out.push({x1:r.x1,x2:h.x1,z1:r.z1,z2:r.z2});
  if(h.x2<r.x2)out.push({x1:h.x2,x2:r.x2,z1:r.z1,z2:r.z2});
  const xa=Math.max(r.x1,h.x1),xb=Math.min(r.x2,h.x2);
  if(h.z1>r.z1)out.push({x1:xa,x2:xb,z1:r.z1,z2:h.z1});
  if(h.z2<r.z2)out.push({x1:xa,x2:xb,z1:h.z2,z2:r.z2});
}return out}
/* ----- modelos baixados (props) ----- */
const FUR='kenney/furniture/',ENV='toonshooter/env/';
const propSrc=new Map();
function loadProp(file){
  let pr=propSrc.get(file);
  if(!pr){pr=new Promise(res=>{const L=T.GLTFLoader?new T.GLTFLoader():null;if(!L)return res(null);
    L.load('models/'+file,g=>{g.scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.map)o.material.map.encoding=T.sRGBEncoding});res({scene:g.scene,bb:new T.Box3().setFromObject(g.scene)})},undefined,()=>res(null))});propSrc.set(file,pr)}
  return pr;
}
function prop(file,x,y,z,o){
  o=o||{};const g=new T.Group();g.position.set(x,y,z);g.rotation.y=o.ry||0;const par=o.parent||world;par.add(g);const w=world;
  loadProp(file).then(src=>{if(!src||(!o.keep&&world!==w))return;const m=src.scene.clone(true),sz=src.bb.getSize(new T.Vector3()),c=src.bb.getCenter(new T.Vector3());
    let sx,sy,sc;if(o.fit){sx=o.fit[0]/sz.x;sy=o.fit[1]/sz.y;sc=o.fit[2]/sz.z}else{const k=o.s||(o.w?o.w/sz.x:o.h?o.h/sz.y:o.d?o.d/sz.z:1);sx=sy=sc=k}
    m.scale.set(sx,sy,sc);if(!o.raw)m.position.set(-c.x*sx,-src.bb.min.y*sy,-c.z*sc);g.add(m);if(o.onload)o.onload(m,g,src,sx)});
  return g;
}
// caixa com colisão + modelo por cima
function propBox(file,x,y0,z,w,h,d,o){o=o||{};box(x,y0,z,w,h,d,null,{nomesh:true,ry:o.ry});return prop(file,x,y0,z,Object.assign({fit:o.uniform?null:[w,h,d],h:o.uniform?h:null},o))}
const sw90=ry=>Math.abs(Math.sin(ry||0))>.7;
function desk(x,y,z,ry){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry||0;world.add(g);
  prop(FUR+'desk.glb',0,0,0,{fit:[1.7,.88,.9],parent:g});
  prop(FUR+'computerScreen.glb',-.25,.88,-.2,{w:.85,parent:g});
  prop(FUR+'computerKeyboard.glb',.15,.88,.12,{w:.62,parent:g});
  prop(FUR+'chairDesk.glb',0,0,.85,{h:1.35,parent:g,ry:Math.PI});
  const s=sw90(ry);boxes.push({minX:x-(s?.45:.88),maxX:x+(s?.45:.88),minY:y,maxY:y+.88,minZ:z-(s?.88:.45),maxZ:z+(s?.88:.45)});
}
function plant(x,y,z){prop(FUR+'pottedPlant.glb',x,y,z,{h:1.5});boxes.push({minX:x-.3,maxX:x+.3,minY:y,maxY:y+1.3,minZ:z-.3,maxZ:z+.3})}

/* ----- coisas interativas (botão Ação) ----- */
function addInter(o){o.i=INTER.length;o.open=false;o.t=0;o.k=0;INTER.push(o);if(o.col)boxes.push(o.col);return o}
function useInter(it,remote){
  if(!it||it.open)return;it.open=true;it.t=it.dur;
  const i=boxes.indexOf(it.col);if(i>=0)boxes.splice(i,1);
  if(it.x!=null){const d=Math.hypot(it.x-me.pos.x,it.z-me.pos.z);if(d<25)tone(220,140,.35,.12*clamp(1-d/25,.1,1),'triangle')}
  if(mode==='mp'&&!remote)netSend({t:'use',i:it.i});
}
function interTick(dt){
  for(const it of INTER){
    if(it.open){it.t-=dt;if(it.t<=0){const c=it.col;let busy=false;
      for(const f of fighters)if(f.alive&&f.pos.x+.5>c.minX&&f.pos.x-.5<c.maxX&&f.pos.z+.5>c.minZ&&f.pos.z-.5<c.maxZ&&f.pos.y<c.maxY+.3&&f.pos.y+1.8>c.minY)busy=true;
      if(busy)it.t=.5;else{it.open=false;boxes.push(c)}}}
    const tk=it.open?1:0;it.k+=(tk-it.k)*Math.min(1,dt*5);if(it.anim)it.anim(it.k);
  }
}
function nearInter(f,r){let best=null,bd=r||1.9;for(const it of INTER){if(it.open)continue;const d=Math.hypot(it.x-f.pos.x,it.z-f.pos.z);if(d<bd&&Math.abs(f.pos.y-it.y)<1.2){bd=d;best=it}}return best}
// porta secreta que gira (estante / geladeira); dobradiça em (hx,hz)
function secretDoor(file,x,y,z,len,h,axis,label,o){
  o=o||{};const alongZ=axis==='z';
  const col=alongZ?{minX:x-.3,maxX:x+.3,minY:y,maxY:y+h,minZ:z-len/2,maxZ:z+len/2}:{minX:x-len/2,maxX:x+len/2,minY:y,maxY:y+h,minZ:z-.3,maxZ:z+.3};
  const hinge=new T.Group();hinge.position.set(alongZ?x:x-len/2,y,alongZ?z-len/2:z);world.add(hinge);
  prop(file,alongZ?0:len/2,0,alongZ?len/2:0,{fit:o.fit||[len,h,.7],ry:alongZ?(o.face||1)*Math.PI/2:(o.face<0?Math.PI:0),parent:hinge});
  const sign=o.swing||1;
  return addInter({x,y,z,label,col,dur:o.dur||6,kind:'door',anim:k=>{hinge.rotation.y=sign*k*Math.PI/2}});
}
// alçapão: tapete + tábuas sobre um buraco no piso
function trapdoor(x,y,z){
  const col={minX:x-.8,maxX:x+.8,minY:y-.3,maxY:y,minZ:z-.8,maxZ:z+.8};
  const lid=new T.Group();lid.position.set(x-.8,y,z);world.add(lid);
  prop(ENV+'WoodPlanks.gltf',.4,-.12,0,{fit:[.8,.12,1.6],parent:lid});prop(ENV+'WoodPlanks.gltf',1.2,-.12,0,{fit:[.8,.12,1.6],parent:lid});
  const rug=prop(FUR+'rugSquare.glb',x,y+.005,z,{fit:[2,.02,2]});
  const under=new T.Mesh(boxGeo(1.6,.02,1.6),Basic(0x000000));under.position.set(x,y-.31,z);world.add(under);
  return addInter({x,y,z,label:'Abrir',col,dur:8,kind:'trap',anim:k=>{lid.rotation.z=k*1.75;rug.position.x=x+k*1.9;rug.position.y=y+.005+k*.01}});
}
function buildTower(){
  clearWorld();mapName='predio';BOUNDS={x:24.6,z:19.6};amb.intensity=.55;hemi.intensity=1.1;
  scene.background=new T.Color(0x86b4c6);scene.fog=new T.Fog(0x86b4c6,45,140);
  const floorMat=[M(0x6f7c80,{roughness:.9}),M(0x5c6a78,{roughness:.9}),M(0x7a6e62,{roughness:.9})];
  const wallMat=M(0xc9ced2,{roughness:.85}),inMat=M(0xa9b3b9,{roughness:.85}),glassMat=M(0x8fd3ff,{transparent:true,opacity:.35,roughness:.1}),crate=M(0x6a5232,{roughness:.8}),metal=M(0x39444c,{metalness:.5,roughness:.45});
  const neon=[Basic(0x39e6ff),Basic(0xff5ad1),Basic(0xffbf3c)];
  box(0,-1,0,160,1,160,M(0x55684e,{roughness:1}));
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2,r=rnd(40,70),h=rnd(8,26);box(Math.cos(a)*r,0,Math.sin(a)*r,rnd(6,12),h,rnd(6,12),M(0x6f8794,{roughness:.9}),{nocol:true})}
  const IN={x1:-19.6,x2:19.6,z1:-14.6,z2:14.6},ATR={x1:-4,x2:4,z1:-3,z2:3};
  const holes=[[{x1:-17.2,x2:-9.5,z1:-14.6,z2:-12.6},{x1:9.5,x2:17.2,z1:12.6,z2:14.6},ATR,{x1:-15.3,x2:-13.7,z1:-7.8,z2:-6.2}],[{x1:-17.2,x2:-9.5,z1:-12.6,z2:-10.6},{x1:9.5,x2:17.2,z1:10.6,z2:12.6},ATR,{x1:11.2,x2:12.8,z1:-8.8,z2:-7.2}]];
  box(0,-.98,0,39.2,1,29.2,floorMat[0],{nocol:true});
  for(let f=1;f<3;f++){let rs=[IN];for(const h of holes[f-1])rs=subtract(rs,h);for(const r of rs)box((r.x1+r.x2)/2,f*4-.3,(r.z1+r.z2)/2,r.x2-r.x1,.3,r.z2-r.z1,floorMat[f])}
  box(0,11.7,0,40.4,.3,30.4,wallMat);
  const WIN=[[-14,-11],[-1.5,1.5],[11,14]];
  for(let f=0;f<3;f++){
    const y=f*4;
    for(const s of [-1,1]){
      if(f===0&&s===1){box(19.8,0,-12.75,.4,4,4.5,wallMat);box(19.8,0,3.25,.4,4,23.5,wallMat);box(19.8,3,-9.5,.4,1,2,wallMat)} // porta lateral
      else box(s*19.8,y,0,.4,4,30,wallMat);
      let x=-20;for(const [a,b] of WIN){
        if(f===0&&s===-1&&a===11){box((x+7.5)/2,y,-14.8,7.5-x,4,.4,wallMat);box(10.25,y,-14.8,1.5,4,.4,wallMat);box(8.5,3,-14.8,2,1,.4,wallMat)} // porta dos fundos
        else box((x+a)/2,y,s*14.8,a-x,4,.4,wallMat);
        box((a+b)/2,y,s*14.8,b-a,1,.4,wallMat);box((a+b)/2,y+2.6,s*14.8,b-a,1.4,.4,wallMat);box((a+b)/2,y+1,s*14.8,b-a,1.6,.06,glassMat);x=b}
      box((x+20)/2,y,s*14.8,20-x,4,.4,wallMat);
      box(0,y+3.4,s*14.55,39,.08,.08,neon[f],{nocol:true});box(s*19.55,y+3.4,0,.08,.08,29,neon[f],{nocol:true});
    }
  }
  const stairs=(x0,z1,z2,dir,y0)=>{for(let i=0;i<14;i++){const xa=x0+dir*i*.55,xb=x0+dir*(i+1)*.55,h=(i+1)*4/14;box((xa+xb)/2,y0,(z1+z2)/2,.55,h,z2-z1,metal)}};
  stairs(-17.2,-14.6,-12.6,1,0);stairs(17.2,12.6,14.6,-1,0);stairs(-9.5,-12.6,-10.6,-1,4);stairs(9.5,10.6,12.6,1,4);
  box(-13.35,4,-12.6,7.7,1,.1,metal);box(13.35,4,12.6,7.7,1,.1,metal);box(-13.35,8,-10.6,7.7,1,.1,metal);box(13.35,8,10.6,7.7,1,.1,metal);
  for(const y of [4,8]){box(0,y,-3.05,8.2,1,.1,metal);box(0,y,3.05,8.2,1,.1,metal);box(-4.05,y,0,.1,1,6.2,metal);box(4.05,y,0,.1,1,6.2,metal)}
  const INW=[[[-6,-11.3,.3,6.6],[-6,-3,.3,4],[6,11.3,.3,6.6],[6,3,.3,4],[-15.3,5,8.6,.3],[15.3,-5,8.6,.3]],
             [[-10,-2,.3,9],[10,2,.3,9],[0,-9,8,.3],[0,9,8,.3]],
             [[-8,6,.3,6],[8,-6,.3,6],[-14,-4,6,.3],[14,4,6,.3]]];
  const CR=[[[0,-9,1.6,1.6,1.2],[0,9,1.6,1.6,1.2],[-2.5,0,1.2,1.2,1],[2.5,0,1.2,1.2,1]],
            [[-15,8,1.4,1.4,1.2],[15,-8,1.4,1.4,1.2]],
            [[0,-8,2,1,1.2],[0,8,2,1,1.2]]];
  const DESKS=[[[-12,-7,0],[12,7,Math.PI],[-13,10,0],[13,-10,Math.PI],[-2,11.5,0],[2,-11.5,Math.PI]],
               [[-15,-3,Math.PI/2],[15,3,-Math.PI/2],[-6,-12,0],[6,12,Math.PI],[-6,10,0],[6,-10,Math.PI]],
               [[-14,6,0],[14,-6,Math.PI],[12,-10,Math.PI],[4,-11.5,0],[-4,11.5,Math.PI]]];
  for(let f=0;f<3;f++){
    for(const [x,z,w,d] of INW[f])box(x,f*4,z,w,3.7,d,inMat);
    for(const [x,z,w,d,h] of CR[f])propBox(ENV+'Crate.gltf',x,f*4,z,w,h,d);
    for(const [x,z,r] of DESKS[f])desk(x,f*4,z,r);
    for(const [x,z] of [[-18.9,-1],[18.9,1]])plant(x,f*4,z+(f===1?-.3:0));
  }
  // ---- passagens secretas ----
  const W0=inMat;
  box(-6,0,-7.625,.3,3.7,.75,W0);box(-6,0,-5.375,.3,3.7,.75,W0);box(-6,3.2,-6.5,.3,.5,1.5,W0);
  secretDoor(FUR+'bookcaseClosedDoors.glb',-6,0,-6.5,1.5,3.2,'z','Girar',{fit:[1.5,3.2,.55],face:-1,swing:1});
  box(6,0,5.375,.3,3.7,.75,W0);box(6,0,7.625,.3,3.7,.75,W0);box(6,3.2,6.5,.3,.5,1.5,W0);
  secretDoor(FUR+'bookcaseClosedDoors.glb',6,0,6.5,1.5,3.2,'z','Girar',{fit:[1.5,3.2,.55],face:1,swing:-1});
  trapdoor(-14.5,4,-7);trapdoor(12,8,-8);
  // copa do 2º andar com a geladeira-passagem
  box(-8,8,12.5,.3,3.7,4.2,W0);box(-8,10.5,9.7,.3,1.2,1.4,W0);
  secretDoor(FUR+'kitchenFridgeLarge.glb',-8,8,9.7,1.4,2.5,'z','Abrir',{fit:[1.4,2.5,.9],face:-1,swing:-1,dur:6});
  box(-10.65,8,14.05,3.15,1.1,1.05,null,{nomesh:true});
  prop(FUR+'kitchenCabinet.glb',-9.6,8,14.05,{fit:[1.05,1.1,1.05],ry:Math.PI});prop(FUR+'kitchenSink.glb',-10.65,8,14.05,{fit:[1.05,1.2,1.05],ry:Math.PI});prop(FUR+'kitchenCabinet.glb',-11.7,8,14.05,{fit:[1.05,1.1,1.05],ry:Math.PI});
  prop(FUR+'kitchenCoffeeMachine.glb',-9.6,9.1,14.1,{w:.45,ry:Math.PI});prop(FUR+'kitchenMicrowave.glb',-11.7,9.1,14.1,{w:.7,ry:Math.PI});
  propBox(FUR+'table.glb',-12.5,8,10,1.6,.9,1.1);prop(FUR+'chair.glb',-12.5,8,11.1,{h:1.4,ry:Math.PI});prop(FUR+'chair.glb',-12.5,8,8.9,{h:1.4});
  prop(FUR+'trashcan.glb',-8.6,8,13.9,{h:.9});
  // ---- área externa: túnel de contêiner ligando os fundos à porta lateral ----
  const brick=M(0x9a6b52,{roughness:.95});
  box(6.8,0,-17.25,.4,4,4.5,brick);box(15.55,0,-19.5,17.9,4,.4,brick);box(24.5,0,-13.55,.4,4,11.9,brick);box(22.35,0,-7.6,4.7,4,.4,brick);
  box(15.4,0,-15.8,10.8,4,.4,brick);box(20.8,0,-13.4,.4,4,4.8,brick);
  prop(ENV+'Container_Long.gltf',15.5,0,-17.65,{fit:[5.6,2.8,2.65],onload:m=>{const pl=[new T.Plane(new T.Vector3(-1,0,0),18.1),new T.Plane(new T.Vector3(1,0,0),-12.9)];
    m.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.clippingPlanes=pl;o.material.side=T.DoubleSide}})}});
  box(15.5,0,-16.35,5.6,2.8,.1,null,{nomesh:true});box(15.5,0,-18.95,5.6,2.8,.1,null,{nomesh:true});box(15.5,2.75,-17.65,5.6,.1,2.7,null,{nomesh:true});
  prop(ENV+'Debris_Pile.gltf',8.6,0,-17.4,{fit:[2.6,.2,3]});
  propBox(ENV+'SackTrench_Small.gltf',11.2,0,-18.25,2.1,1.1,.9,{ry:Math.PI/2});
  propBox(ENV+'SackTrench_Small.gltf',22.8,0,-9.7,2.1,1.1,.9,{ry:Math.PI/2});
  propBox(ENV+'ExplodingBarrel.gltf',23.7,0,-13.5,.8,1.05,.8);prop(ENV+'TrafficCone.gltf',21.4,0,-18.6,{h:.7});prop(ENV+'Debris_Tires.gltf',23.6,0,-18.4,{h:.9});
  prop(ENV+'StreetLight.gltf',7.3,0,-19,{h:5.5,ry:-Math.PI/2});
  for(const [f_,x,z,o] of [['Tank.gltf',-26,-6,{h:2.6,ry:.6}],['TrashContainer.gltf',-23,16.5,{h:2}],['Tree_1.gltf',-27,12,{h:6}],['Tree_2.gltf',27,10,{h:6.5}],['Tree_3.gltf',-8,-24,{h:6}],['Tree_4.gltf',4,24,{h:6}],['Debris_BrokenCar.gltf',27,-2,{h:1.9,ry:.3}],['Container_Small.gltf',-26,-17,{h:2.8,ry:.2}],['WaterTank_Platform.gltf',25,20,{h:5}],['StreetLight.gltf',-22,0,{h:5.5}],['StreetLight.gltf',0,22,{h:5.5,ry:Math.PI/2}]])prop(ENV+f_,x,0,z,o);
  propBox(ENV+'CardboardBoxes_1.gltf',-18.6,0,8,1.4,.75,1.05,{ry:Math.PI/2});propBox(ENV+'CardboardBoxes_2.gltf',5,4,-13.6,1.4,.8,1.1);propBox(ENV+'CardboardBoxes_3.gltf',-5,8,13.6,1.4,.8,1.1);
  prop(FUR+'loungeSofa.glb',-9,0,13.7,{w:2.4,ry:Math.PI});box(-9,0,13.7,2.4,.9,1,null,{nomesh:true});
  prop(FUR+'lampSquareFloor.glb',-18.9,4,6,{h:2});prop(FUR+'coatRackStanding.glb',18.8,4,-12.5,{h:1.9});
  SPAWNS=[[-15,-8,0],[-3,-12,0],[3,12,0],[15,8,0],[-14,12.6,0],[14,-12.6,0],
          [-15,0,4],[15,0,4],[-6,-6,4],[6,6,4],[0,-12,4],[0,12,4],
          [-17,-8,8],[17,8,8],[-4,-10,8],[4,10,8],[-12,2,8],[12,-2,8]].map(([x,z,y])=>({x,y,z}));
  TSPAWNS=[SPAWNS.filter(s=>s.x<0),SPAWNS.filter(s=>s.x>0)];
  if(!G.inf)for(const [x,y,z] of [[-18,0,-3],[18,0,3],[18,4,-3],[-18,8,3]])addPick(x,y,z,20);
  buildNavInter();
}

/* ----- praia (mapa original de 3 rotas) ----- */
function palm(x,z,h,col){
  const trunk=M(0x8a6a44,{roughness:.9}),leaf=M(0x3a9a4a,{roughness:.8,side:T.DoubleSide});
  const g=new T.Group();g.position.set(x,0,z);world.add(g);
  let px=0,pz=0;const lean=rnd(-.25,.25),n=6;
  for(let i=0;i<n;i++){const s=new T.Mesh(new T.CylinderGeometry(.18-i*.012,.22-i*.012,h/n,8),trunk);px+=lean*.12;s.position.set(px,(i+.5)*h/n,pz);g.add(s)}
  for(let i=0;i<7;i++){const l=new T.Mesh(new T.ConeGeometry(.5,2.6,4,1,true),leaf);l.position.set(px,h,pz);l.rotation.set(1.9,i/7*Math.PI*2,0,'YXZ');l.scale.set(1,1,.25);g.add(l)}
  if(col!==false)boxes.push({minX:x-.25,maxX:x+.25,minY:0,maxY:h,minZ:z-.25,maxZ:z+.25});
}
function buildBeach(){
  clearWorld();mapName='praia';BOUNDS={x:31,z:20.5};amb.intensity=.3;hemi.intensity=1.05;
  scene.background=new T.Color(0x9fd8f0);scene.fog=new T.Fog(0x9fd8f0,60,170);
  const sand=M(0xeed9a2,{roughness:1}),sandDark=M(0xd9bf84,{roughness:1}),stone=M(0xdcc196,{roughness:.9}),stone2=M(0xc9a777,{roughness:.9}),
    wood=M(0x8a5a32,{roughness:.8}),teal=M(0x2f9f93,{roughness:.7}),white=M(0xf3efe6,{roughness:.8}),crate=M(0x9a6a3a,{roughness:.8});
  // chão, mar e areia de fora
  box(0,-1,0,70,1,50,sand);
  const sea=new T.Mesh(new T.PlaneGeometry(400,400),M(0x2bb3c8,{roughness:.2,metalness:.1,transparent:true,opacity:.92}));sea.rotation.x=-Math.PI/2;sea.position.y=-.35;world.add(sea);
  const beachOut=new T.Mesh(new T.PlaneGeometry(90,64),sandDark);beachOut.rotation.x=-Math.PI/2;beachOut.position.y=-.3;world.add(beachOut);
  // paredões externos (falésias)
  for(const s of [-1,1]){box(0,0,s*21.6,66,6,1.2,stone2);box(s*32.1,0,0,1.2,44.4,1.2,stone2,{nomesh:true});box(s*32.1,0,0,1.2,6,44.4,stone2)}
  for(let i=0;i<16;i++){const x=-30+i*4,s=i%2?1:-1;box(x,6,s*21.6,rnd(2,4),rnd(.5,1.5),1.2,stone,{nocol:true})}
  // divisórias entre as 3 rotas
  const H=4.2;
  for(const s of [-1,1]){box(s*13.5,0,-7,15,H,1.2,stone);box(s*13.5,0,7,15,H,1.2,stone)}
  box(-3.75,0,-7,4.5,H,1.2,stone);box(3.75,0,-7,4.5,H,1.2,stone);       // porta do meio para o A (x -1.5..1.5)
  box(-2,0,7,8,H,1.2,stone);box(5.5,0,7,1,H,1.2,stone);                   // porta do meio para o B (x 2..5)
  box(0,H-.05,-7,3,.6,1.2,stone2,{nocol:true});box(3.5,H-.05,7,3,.6,1.2,stone2,{nocol:true});
  // gargalos nas rotas
  box(-14,0,-17.5,1.2,H,6.8,stone);box(14,0,-9.5,1.2,H,3.8,stone);
  box(-14,0,9.5,1.2,H,3.8,stone);box(14,0,17.5,1.2,H,6.8,stone);
  // A: pirâmide em degraus
  box(1,0,-14.5,8,.9,5.6,stone2);box(1,.9,-14.5,5.6,.9,3.8,stone);box(1,1.8,-14.5,3.2,.9,2.2,stone2);box(1,2.7,-14.5,1.2,.5,1.2,white);
  box(-6,0,-18.5,1.4,3,1.4,stone);box(8,0,-10.5,1.4,3,1.4,stone);propBox(ENV+'Barrier_Single.gltf',-5,0,-10,2.0,1.1,1.2);propBox(ENV+'Crate.gltf',8.5,0,-18,1.6,1.6,1.6);
  floorLetter('A',-3,0,-12,3);
  // B: cabana de madeira e caixas
  box(-1,0,18.7,7,3.2,.3,wood);box(-4.35,0,16,.3,3.2,5.4,wood);box(2.35,0,17.5,.3,3.2,2.4,wood);
  box(-1,3.2,16,7.4,.25,5.8,teal);box(-1,3.45,16,5.5,.5,4,teal,{nocol:true});
  propBox(ENV+'Crate.gltf',-2.5,0,13,1.6,1.6,1.6);propBox(ENV+'Crate.gltf',5,0,15,1.4,1.1,1.4);propBox(ENV+'Barrier_Single.gltf',7,0,11.5,2.4,1.1,1.0);
  for(const [x,z] of [[0.5,17.4],[1.3,17.8]]){cyl(x,0,z,.35,1,M(0x3a6a8a),10);boxes.push({minX:x-.35,maxX:x+.35,minY:0,maxY:1,minZ:z-.35,maxZ:z+.35})}
  floorLetter('B',3,0,12.5,3);
  // meio: arco e poço
  box(-2.6,0,0,1.2,4,1.2,stone);box(2.6,0,0,1.2,4,1.2,stone);box(0,3.3,0,6.4,.8,1.4,stone2);
  cyl(-7,0,-2.5,.9,.9,stone2,14);boxes.push({minX:-7.8,maxX:-6.2,minY:0,maxY:.9,minZ:-3.3,maxZ:-1.7});
  propBox(ENV+'Barrier_Single.gltf',7,0,2.5,2.0,1.1,1.0);box(-9,0,3.5,1,1.1,2.2,stone);box(9,0,-3.5,1,1.1,2.2,stone);
  // tampas nas rotas
  box(-20,0,-13,1.2,1.1,2.2,stone);propBox(ENV+'Barrier_Single.gltf',20,0,-15,2.2,1.1,1.2);propBox(ENV+'Barrier_Single.gltf',-20,0,14,2.2,1.1,1.2);box(20,0,13,1.2,1.1,2.2,stone);
  box(-9,0,-15,1,2.2,1,stone);box(10,0,15,1,2.2,1,stone);
  // bases dos times
  for(const s of [-1,1]){
    propBox(ENV+'SackTrench_Small.gltf',s*24.5,0,-3,2.4,1.1,1,{ry:Math.PI/2});propBox(ENV+'SackTrench_Small.gltf',s*24.5,0,3,2.4,1.1,1,{ry:Math.PI/2});
    const flag=new T.Mesh(boxGeo(.1,1,1.4),Basic(TEAMC[s<0?0:1]));flag.position.set(s*30.6,4.3,0);world.add(flag);cyl(s*30.6,0,0,.08,5,white,6);
    const pad=new T.Mesh(new T.PlaneGeometry(5,14),Basic(TEAMC[s<0?0:1],{transparent:true,opacity:.18,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.set(s*28.3,.02,0);world.add(pad);
  }
  // objetos baixados
  propBox(ENV+'ExplodingBarrel.gltf',-12,0,-19.6,.8,1.05,.8);propBox(ENV+'ExplodingBarrel.gltf',12.5,0,19.6,.8,1.05,.8);
  prop(ENV+'Pallet.gltf',-18,0,-18.5,{w:1.8});prop(ENV+'Pallet.gltf',18,0,18.6,{w:1.8,ry:.4});prop(ENV+'TrafficCone.gltf',-1.5,0,6,{h:.7});prop(ENV+'TrafficCone.gltf',1.6,0,-6,{h:.7});
  propBox(ENV+'CardboardBoxes_4.gltf',-27,0,17.5,1.4,.8,1.1);propBox(ENV+'CardboardBoxes_2.gltf',27,0,-17.5,1.4,.8,1.1);
  prop(FUR+'loungeChairRelax.glb',-27.5,0,-16.5,{h:1,ry:.5});prop(FUR+'loungeChairRelax.glb',27.5,0,16.5,{h:1,ry:Math.PI+.5});
  prop(ENV+'Debris_Papers_1.gltf',-6,0,2,{w:1.5});prop(ENV+'Debris_Papers_2.gltf',6,0,-2,{w:1.5});
  // palmeiras e guarda-sóis
  for(const [x,z,h] of [[-29,-18,6],[-26,18.5,5.5],[29,18,6.2],[26,-18.5,5.4],[-17,-3,5],[17,3,5.2],[-4,-19.5,5.8],[4,19.5,5.6],[-22,9,4.8],[22,-9,4.9]])palm(x,z,h);
  for(const [x,z,c] of [[-26,-15,0xff6a5a],[26,15,0x4aa8ff]]){cyl(x,0,z,.05,2.6,white,6);const u=new T.Mesh(new T.ConeGeometry(1.4,.6,10),M(c));u.position.set(x,2.7,z);world.add(u)}
  for(let i=0;i<5;i++){const b=new T.Mesh(boxGeo(3,.6,1.2),M([0xff7a5a,0x4aa8ff,0xffd35a][i%3]));b.position.set(-40+i*20,-.2,(i%2?1:-1)*rnd(30,40));b.rotation.y=rnd(0,3);world.add(b)}
  TSPAWNS=[[[-28,-12],[-28,-4],[-28,4],[-28,12],[-25.5,-8],[-25.5,8]].map(([x,z])=>({x,y:0,z})),[[28,12],[28,4],[28,-4],[28,-12],[25.5,8],[25.5,-8]].map(([x,z])=>({x,y:0,z}))];
  SPAWNS=TSPAWNS[0].concat(TSPAWNS[1],[[-10,-12],[11,-15],[-8,12],[10,11],[-11,0],[11,0],[0,-3.5],[0,3.5]].map(([x,z])=>({x,y:0,z})));
  if(!G.inf)for(const [x,z] of [[-18,-14],[18,14],[0,-3.2],[0,3.2]])addPick(x,0,z,20);
  buildNav();
}

/* ----- utilidades para os mapas grandes ----- */
function wallX(x1,x2,z,y,h,t,mat,gaps){ // parede ao longo de x com vãos [a,b,altura]
  const O=mat?undefined:{nomesh:true};
  gaps=(gaps||[]).slice().sort((a,b)=>a[0]-b[0]);let x=x1;
  for(const g of gaps){if(g[0]>x+.01)box((x+g[0])/2,y,z,g[0]-x,h,t,mat,O);const top=g[2]||2.6;if(top<h)box((g[0]+g[1])/2,y+top,z,g[1]-g[0],h-top,t,mat,O);x=g[1]}
  if(x2>x+.01)box((x+x2)/2,y,z,x2-x,h,t,mat,O);
}
function wallZ(z1,z2,x,y,h,t,mat,gaps){
  const O=mat?undefined:{nomesh:true};
  gaps=(gaps||[]).slice().sort((a,b)=>a[0]-b[0]);let z=z1;
  for(const g of gaps){if(g[0]>z+.01)box(x,y,(z+g[0])/2,t,h,g[0]-z,mat,O);const top=g[2]||2.6;if(top<h)box(x,y+top,(g[0]+g[1])/2,t,h-top,g[1]-g[0],mat,O);z=g[1]}
  if(z2>z+.01)box(x,y,(z+z2)/2,t,h,z2-z,mat,O);
}
function slab(x1,x2,z1,z2,top,th,mat,holes){let rs=[{x1,x2,z1,z2}];for(const hh of holes||[])rs=subtract(rs,hh);for(const r of rs)box((r.x1+r.x2)/2,top-th,(r.z1+r.z2)/2,r.x2-r.x1,th,r.z2-r.z1,mat)}
// escada de blocos: começa em (x,z), anda "run" por degrau na direção dir do eixo e sobe "rise" por degrau
function steps(x,z,axis,dir,base,top0,n,rise,run,width,mat){
  for(let i=0;i<n;i++){const c=(i+.5)*run*dir,top=top0+(i+1)*rise;
    if(axis==='x')box(x+c,base,z,run,top-base,width,mat);else box(x,base,z+c,width,top-base,run,mat)}
}
function cylCol(x,y0,z,r,h,mat,seg){cyl(x,y0,z,r,h,mat,seg);boxes.push({minX:x-r*.85,maxX:x+r*.85,minY:y0,maxY:y0+h,minZ:z-r*.85,maxZ:z+r*.85})}
const ctnEdge=new T.LineBasicMaterial({color:0x1a1a1a,transparent:true,opacity:.55});
const CTN=[0xc0392b,0x2e86c1,0x27ae60,0xd68910,0x7d3c98,0x16a085,0xb9770e,0x34495e];
let ctnI=0;
function container(x,y,z,rx,col){ // contêiner 6 x 2.6 x 2.5 (rx = deitado ao longo de z)
  const mat=M(col!=null?col:CTN[(ctnI++)%CTN.length],{roughness:.7,metalness:.35});
  const m=box(x,y,z,rx?2.5:6,2.6,rx?6:2.5,mat,{edges:true,edgeMat:ctnEdge});
  for(let i=-2;i<=2;i++){const r=new T.Mesh(boxGeo(rx?2.56:.08,2.3,rx?.08:2.56),mat);r.position.set(rx?0:i*1.1,0,rx?i*1.1:0);m.add(r)}
  return m;
}
function pine(x,z,h){
  const g=new T.Group();g.position.set(x,0,z);world.add(g);
  const tr=new T.Mesh(new T.CylinderGeometry(.18,.25,h*.35,7),M(0x5a3d26,{roughness:.9}));tr.position.y=h*.175;g.add(tr);
  for(let i=0;i<3;i++){const c=new T.Mesh(new T.ConeGeometry(h*(.32-i*.07),h*.4,8),M(0x2f5d3a,{roughness:.9}));c.position.y=h*(.38+i*.2);g.add(c);
    const s=new T.Mesh(new T.ConeGeometry(h*(.2-i*.05),h*.14,8),M(0xf4f8fb,{roughness:1}));s.position.y=h*(.5+i*.2);g.add(s)}
  boxes.push({minX:x-.3,maxX:x+.3,minY:0,maxY:h,minZ:z-.3,maxZ:z+.3});
}

/* ----- navio cargueiro (mapa grande) ----- */
function buildShip(){
  clearWorld();mapName='navio';BOUNDS={x:46,z:31};amb.intensity=.3;hemi.intensity=1.05;ctnI=0;
  scene.background=new T.Color(0x8fc4dc);scene.fog=new T.Fog(0x8fc4dc,70,190);
  const hull=M(0x7a2a24,{roughness:.7}),hullDark=M(0x3b3f45,{roughness:.6,metalness:.4}),deck=M(0x4a5550,{roughness:.9}),
    rust=M(0x8a5a3a,{roughness:.9}),white=M(0xe8ecef,{roughness:.7}),yellow=M(0xf2b632,{roughness:.6}),concrete=M(0x77746d,{roughness:.95}),
    holdM=M(0x4c5752,{roughness:.9}),glass=M(0x8fd3ff,{transparent:true,opacity:.35,roughness:.1}),inv=null;
  const sea=new T.Mesh(new T.PlaneGeometry(500,500),M(0x2a7fa0,{roughness:.25,metalness:.1}));sea.rotation.x=-Math.PI/2;sea.position.y=-1.2;world.add(sea);
  // --- cais (z 15.5..31) ---
  box(0,-1,23.25,92,1,15.5,concrete);
  box(0,-1.2,15.7,92,1.2,.4,yellow,{nocol:true});
  for(let x=-44;x<=44;x+=6)cyl(x,0,15.9,.25,.5,hullDark,8);
  wallX(-46,46,31,0,1.2,.4,M(0x5c6670,{metalness:.5}));box(0,0,31,92,6,.4,inv,{nomesh:true});
  wallZ(15.5,31,-46,0,6,.4,inv,[]);wallZ(15.5,31,46,0,6,.4,inv,[]);
  // pilhas de contêineres no cais (corredores)
  for(const [x,z,rx,y] of [[-40,27,0,0],[-40,27,0,2.6],[-33,20,1,0],[-28,27.5,0,0],[-20,22,0,0],[-20,22,0,2.6],[-12,27.5,0,0],
                           [-4,21,1,0],[10,27.5,0,0],[10,27.5,0,2.6],[17,21,0,0],[26,27.5,0,0],[33,20,1,0],[40,27,0,0],[40,27,0,2.6]])container(x,y,z,rx);
  propBox(ENV+'Crate.gltf',-24.5,0,22,1.4,1.3,1.4);propBox(ENV+'Crate.gltf',-14.5,0,20.5,1.4,1.3,1.4);propBox(ENV+'Crate.gltf',4,0,25,1.4,1.3,1.4);
  propBox(ENV+'Pallet.gltf',22,0,18.5,1.8,.4,1.4);propBox(ENV+'ExplodingBarrel.gltf',-36,0,18.2,.8,1.05,.8);propBox(ENV+'ExplodingBarrel.gltf',36,0,24.5,.8,1.05,.8);
  propBox(ENV+'Barrier_Single.gltf',0,0,29,2.2,1.1,1);propBox(ENV+'SackTrench_Small.gltf',-8,0,18.5,2.2,1.1,1);propBox(ENV+'SackTrench_Small.gltf',28,0,18.5,2.2,1.1,1);
  prop(ENV+'StreetLight.gltf',-30,0,30,{h:6,ry:Math.PI});prop(ENV+'StreetLight.gltf',30,0,30,{h:6,ry:Math.PI});
  // guindaste do cais (pórtico)
  for(const [x,z] of [[-5,17.2],[5,17.2],[-5,29.5],[5,29.5]])box(x,0,z,.9,14,.9,yellow);
  box(0,14,17.2,11,1,1,yellow,{nocol:true});box(0,14,29.5,11,1,1,yellow,{nocol:true});
  box(-5,14,23.35,1,1,13.3,yellow,{nocol:true});box(5,14,23.35,1,1,13.3,yellow,{nocol:true});
  box(0,15,10,2,1.2,42,yellow,{nocol:true});box(0,13.2,25,3,1.8,3,white,{nocol:true});
  for(const x of [-.6,.6])box(x,8.6,0,.06,6.4,.06,hullDark,{nocol:true});
  const hang=container(0,6,0,0,0xd35400);boxes.pop();
  // --- casco ---
  const X1=-38,X2=34,ZH=15;
  box((X1+X2)/2,-3,-ZH-.25,X2-X1,7.1,.5,hull);wallX(X1,X2,ZH+.25,-3,7.1,.5,hull,[[-27.3,-24.7,9],[16.7,19.3,9]]);
  box(X2+.25,-3,0,.5,7.1,ZH*2+1,hull);
  // proa em ponta (visual) + parede de colisão
  const prow=new T.Mesh(new T.CylinderGeometry(ZH+.5,ZH+.5,7.1,3,1,false,Math.PI,Math.PI),hull);prow.scale.set(.42,1,1);prow.position.set(X1,.55,0);world.add(prow);
  box(X1-.25,0,0,.5,6,ZH*2+1,inv,{nomesh:true});box(X1-3,0,0,6,6,1,inv,{nomesh:true});
  box(0,0,-ZH-.25,X2-X1+10,6,.5,inv,{nomesh:true});
  // faixa clara do casco e grade
  box((X1+X2)/2,2.7,-ZH-.25,X2-X1,.25,.56,white,{nocol:true});
  // --- convés (y=3) com o porão aberto no meio ---
  const HOLD={x1:-14,x2:14,z1:-7,z2:7};
  slab(X1,X2,-ZH,ZH,3,.3,deck,[HOLD]);
  box(0,-1,0,28,1,14,holdM);
  // paredes do porão (do chão do porão até o convés)
  box(0,0,-7.15,28,2.7,.3,holdM);box(0,0,7.15,28,2.7,.3,holdM);box(-14.15,0,0,.3,2.7,14.6,holdM);box(14.15,0,0,.3,2.7,14.6,holdM);
  for(const z of [-7.25,7.25])box(0,3,z,28,.5,.12,yellow,{nocol:true});
  // escadas para descer no porão
  steps(-14,-5.25,'x',1,0,3,9,-.3,.55,2.4,rust);
  steps(14,5.25,'x',-1,0,3,9,-.3,.55,2.4,rust);
  // porão: contêineres e caixas (dá pra subir de caixa em caixa)
  for(const [x,z,rx] of [[-5,-4.5,0],[5,4.5,0],[7,-3.6,0]])container(x,0,z,rx);
  container(-6,0,5.7,0,0x5d6d7e);
  propBox(ENV+'Crate.gltf',0,0,0,1.4,1.3,1.4);propBox(ENV+'Crate.gltf',-1.2,0,-2.2,1.3,1.3,1.3);
  propBox(ENV+'Crate.gltf',-6,0,3.4,1.3,1.3,1.3);propBox(ENV+'Crate.gltf',10.5,0,-2,1.3,1.3,1.3);
  // grade do convés: água (alta, invisível) e cais (com 2 passarelas)
  box((X1+X2)/2,3,-ZH+.1,X2-X1,1.1,.12,hullDark,{nocol:true});
  wallX(X1,X2,ZH-.1,3,1.1,.12,hullDark,[[-27.5,-24.5,9],[16.5,19.5,9]]);
  // passarelas do cais até o convés
  for(const gx of [-26,18]){
    steps(gx,21.3,'z',-1,0,0,10,.3,.55,2.6,M(0x6b6f74,{metalness:.5}));
    box(gx,2.7,15.65,2.6,.3,1.5,deck);
    for(const s of [-1,1])box(gx+s*1.35,0,18.6,.08,4.1,6.2,hullDark,{nocol:true});
  }
  // --- convés: contêineres de cada lado do porão ---
  for(const [x,z,rx,y] of [[-30,10.5,0,3],[-21,-11.5,0,3],[-21,-11.5,0,5.6],[-9,11.5,0,3],[-8,-11.5,0,3],[2,11.5,0,3],[2,11.5,0,5.6],[6,-11.5,0,3],[16,-12,0,3],[24,11.5,1,3]])container(x,y,z,rx);
  propBox(ENV+'Crate.gltf',-27,3,-11.5,1.4,1.3,1.4);propBox(ENV+'Crate.gltf',12,3,9.5,1.3,1.3,1.3);propBox(ENV+'Crate.gltf',-16,3,-9,1.3,1.3,1.3);
  propBox(ENV+'Crate.gltf',-13.2,3,-12.4,1.4,1.3,1.4);propBox(ENV+'Crate.gltf',3.8,3,9.2,1.3,1.3,1.3);
  // proa: guinchos e cobertura
  for(const [x,z] of [[-33,-6],[-33,6]]){cylCol(x,3,z,.9,1.2,hullDark,12)}
  box(-35.5,3,0,1,1.1,4,rust);propBox(ENV+'SackTrench_Small.gltf',-29,3,-3,2.2,1.1,1);propBox(ENV+'SackTrench_Small.gltf',-29,3,3,2.2,1.1,1);
  cyl(-37.5,3,0,.12,7,white,6);
  // tampas laterais no convés
  box(-20,3,6,1,1.2,2.4,rust);box(20,3,-6,1,1.2,2.4,rust);box(-20,3,-6,1,1.2,2.4,rust);box(18,3,6,1,1.2,2.4,rust);
  // --- ponte de comando (popa) x 24..34, z -8..8 ---
  const BX1=24,BX2=34,bw=M(0xf0f0ea,{roughness:.8});
  // térreo (convés 3 até 6.3)
  wallX(BX1,BX2,-8,3,3.3,.3,bw,[[30,32]]);wallX(BX1,BX2,8,3,3.3,.3,bw,[[29,31]]);
  wallZ(-8,8,BX1,3,3.3,.3,bw,[[-1.3,1.3]]);wallZ(-8,8,BX2,3,3.3,.3,bw,[]);
  box(29,3,-3,3,1,1.2,rust);box(28,3,3.5,1.2,1,1.2,rust);
  // 1º andar (6.6) com varanda ao norte
  slab(BX1,BX2,-8,11,6.6,.3,deck);
  wallX(BX1,BX2,-8,6.6,3.3,.3,bw,[[27,29]]);wallX(BX1,BX2,8,6.6,3.3,.3,bw,[[32.1,33.9]]);
  wallZ(-8,8,BX1,6.6,3.3,.3,bw,[[-5,-2,2.3],[2,5,2.3]]);wallZ(-8,8,BX2,6.6,3.3,.3,bw,[]);
  box(BX1,7.6,-3.5,.06,1.3,3,glass,{nocol:true});box(BX1,7.6,3.5,.06,1.3,3,glass,{nocol:true});
  box(BX1,6.6,-3.5,.3,1,3,bw);box(BX1,6.6,3.5,.3,1,3,bw);
  box(29,6.6,0,3,1,1,hullDark);
  wallX(BX1,BX2,11,6.6,1.1,.12,hullDark,[]);wallZ(8,11,BX1,6.6,1.1,.12,hullDark,[]);
  // escada externa: convés -> 1º andar (lado sul, z -10..-8)
  steps(22,-9,'x',1,3,3,12,.3,.55,2,rust);
  wallX(22,28.6,-10.05,3,4.5,.1,hullDark,[]);
  // escada: varanda -> teto (lado norte, z 8.5..10.5)
  steps(BX2-.6,9.5,'x',-1,6.6,6.6,12,.3,.55,2,rust);
  // teto (10.2)
  slab(BX1,BX2,-8,8.5,10.2,.3,bw);
  wallX(BX1,BX2,-8,10.2,1.1,.12,hullDark,[]);wallZ(-8,8.5,BX1,10.2,1.1,.12,hullDark,[]);wallZ(-8,8.5,BX2,10.2,1.1,.12,hullDark,[]);
  cyl(31,10.2,-4,.7,2.6,M(0x333a40),10);box(30,12.8,-4,.2,4,.2,white,{nocol:true});box(30,15,-4,3,.1,.1,white,{nocol:true});
  // chaminé
  box(31,10.2,4,3,4,2.4,hull);box(31,14.2,4,3.1,.6,2.5,hullDark,{nocol:true});
  // botes salva-vidas
  for(const z of [-13.6,13.6]){const b=new T.Mesh(new T.CylinderGeometry(.9,.9,5,10),M(0xff6a2a));b.rotation.z=Math.PI/2;b.scale.set(1,1,.7);b.position.set(29,5.2,z);world.add(b)}
  // --- spawns ---
  TSPAWNS=[[[-34,0,-10],[-34,0,10],[-33,0,-2],[-33,0,2],[-30,0,-8],[-30,0,8]].map(([x,y,z])=>({x,y:3,z})),
           [[21,0,-3],[21,0,3],[31,0,-12],[31,0,12.5],[27,0,0],[30,0,0]].map(([x,y,z])=>({x,y:3,z}))];
  SPAWNS=TSPAWNS[0].concat(TSPAWNS[1],[[-38,0,22],[-14,0,24],[0,0,20],[22,0,24],[38,0,20],[0,0,-1.5],[-10,3,-10],[10,3,10],[29,6.6,9.5],[-24,0,18]].map(([x,y,z])=>({x,y,z})));
  if(!G.inf)for(const [x,y,z] of [[-30,0,22],[30,0,22],[0,0,3],[-10,3,9.5],[10,3,-9.5],[29,10.2,0]])addPick(x,y,z,20);
  buildNav();
}

/* ----- base na neve (mapa grande) ----- */
let ICE=[],GRAV=1,WATERM=null;const VEH=[];
function cabin(x,z,w,d,doors,wood,roof){
  // doors: lista de [lado, posição] (lado: 'n','s','l','o')
  const g=(side)=>doors.filter(q=>q[0]===side).map(q=>[q[1]-.8,q[1]+.8]);
  wallX(x-w/2,x+w/2,z-d/2,0,3,.25,wood,g('s').map(([a,b])=>[x+a,x+b]));
  wallX(x-w/2,x+w/2,z+d/2,0,3,.25,wood,g('n').map(([a,b])=>[x+a,x+b]));
  wallZ(z-d/2,z+d/2,x-w/2,0,3,.25,wood,g('o').map(([a,b])=>[z+a,z+b]));
  wallZ(z-d/2,z+d/2,x+w/2,0,3,.25,wood,g('l').map(([a,b])=>[z+a,z+b]));
  box(x,3,z,w+.6,.25,d+.6,roof);box(x,3.25,z,w+.2,.35,d-1.2,M(0xf4f8fb,{roughness:1}),{nocol:true});
}
function buildSnow(){
  clearWorld();mapName='neve';BOUNDS={x:46,z:34};amb.intensity=.45;hemi.intensity=1.15;ICE=[{x1:-12,x2:12,z1:-8,z2:8}];
  scene.background=new T.Color(0xcfdde8);scene.fog=new T.Fog(0xcfdde8,40,150);
  const snow=M(0xeef3f7,{roughness:1}),snow2=M(0xdfe8ef,{roughness:1}),rock=M(0x8a949c,{roughness:.95}),wood=M(0x7a4e2e,{roughness:.85}),
    roof=M(0x5a3a2a,{roughness:.9}),metal=M(0x59636b,{metalness:.5,roughness:.45}),red=M(0xc0392b,{roughness:.7}),concrete=M(0xa4aaae,{roughness:.95}),
    ice=M(0xbfe6f5,{roughness:.05,metalness:.2,transparent:true,opacity:.92}),iceB=M(0xd8f2fb,{roughness:.1,transparent:true,opacity:.85});
  box(0,-1,0,96,1,72,snow);
  const out=new T.Mesh(new T.PlaneGeometry(400,400),snow2);out.rotation.x=-Math.PI/2;out.position.y=-.05;world.add(out);
  // montanhas ao fundo
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r=rnd(80,110),h=rnd(18,40);const m=new T.Mesh(new T.ConeGeometry(rnd(14,24),h,6),rock);m.position.set(Math.cos(a)*r,h/2-1,Math.sin(a)*r);world.add(m);
    const c=new T.Mesh(new T.ConeGeometry(h*.22,h*.3,6),snow);c.position.set(m.position.x,h*.86-1,m.position.z);world.add(c)}
  // bordas: rochas e cerca
  box(0,0,-34.3,93,4,.6,rock);box(0,0,34.3,93,4,.6,rock);box(-46.3,0,0,.6,4,69,rock);box(46.3,0,0,.6,4,69,rock);
  for(let i=0;i<22;i++){const x=-44+i*4.2;for(const s of [-1,1])box(x,3.5,s*34.3,rnd(2,4),rnd(.6,1.6),.8,snow,{nocol:true})}
  // lago congelado (escorrega!)
  const lake=new T.Mesh(new T.CircleGeometry(1,40),ice);lake.rotation.x=-Math.PI/2;lake.scale.set(13.5,9.5,1);lake.position.set(0,.02,0);world.add(lake);
  for(const [x,z,w,d,h] of [[-6,-3,1.6,1.2,1.1],[5,3.5,1.4,1.6,1.2],[0,-6.5,2,1,1],[-3,5,1.2,1.2,1.4],[8,-4,1.2,1.4,1.1]])box(x,0,z,w,h,d,iceB);
  // torre de rádio (0,25): escada até a plataforma (6)
  steps(-12.5,25,'x',1,0,0,20,.3,.5,2,metal);
  box(0,5.7,25,5,.3,5,metal);
  wallX(-2.5,2.5,27.5,6,1.1,.12,metal,[]);wallX(-2.5,2.5,22.5,6,1.1,.12,metal,[]);wallZ(22.5,27.5,2.5,6,1.1,.12,metal,[]);wallZ(22.5,27.5,-2.5,6,1.1,.12,metal,[[24,26,9]]);
  for(const [x,z] of [[-2.2,22.8],[2.2,22.8],[-2.2,27.2],[2.2,27.2]])box(x,0,z,.35,5.7,.35,red);
  for(const y of [1.9,3.8])for(const s of [-1,1]){box(0,y,25+s*2.2,4.4,.15,.15,red,{nocol:true});box(s*2.2,y,25,.15,.15,4.4,red,{nocol:true})}
  const mast=new T.Mesh(new T.CylinderGeometry(.08,.25,16,6),red);mast.position.set(0,14,25);world.add(mast);
  for(let i=0;i<4;i++){const d=new T.Mesh(new T.ConeGeometry(.9-i*.15,.5,10,1,true),M(0xf0f0f0,{side:T.DoubleSide}));d.rotation.z=Math.PI/2;d.position.set(.4,9+i*3,25);world.add(d)}
  box(4,0,25,2.4,1.8,2,concrete);box(-4.5,0,29,2,1.2,1.4,metal);
  // hangar (0,-25): aberto dos lados, passarela no fundo
  const hw=M(0x6d7b85,{metalness:.35,roughness:.6});
  wallX(-11,11,-31,0,6,.4,hw,[]);wallX(-11,11,-19,0,6,.4,hw,[[-4.5,4.5,4.5]]);
  wallZ(-31,-19,-11,0,6,.4,hw,[[-27.5,-22.5,3.2]]);wallZ(-31,-19,11,0,6,.4,hw,[[-27.5,-22.5,3.2]]);
  box(0,6,-25,23,.4,12.8,M(0x4a555c,{metalness:.4}));
  box(0,3.2,-29.6,21.4,.3,2.4,metal);wallX(-10.8,10.8,-28.4,3.5,1.1,.1,metal,[[-6.5,-4.5,9]]);
  steps(-10.5,-27.4,'x',1,0,0,11,.3,.55,1.8,metal);
  box(-5.5,0,-24.5,4.5,2,2.6,M(0xe67e22,{roughness:.6}));box(-5.5,2,-24.5,2.2,1,2.4,M(0xe67e22),{nocol:true});
  box(6,0,-23.5,2.6,1.3,4,metal);propBox(ENV+'Crate.gltf',3,0,-28,1.4,1.3,1.4);propBox(ENV+'Crate.gltf',8.5,0,-29.5,1.3,1.3,1.3);
  propBox(ENV+'GasTank.gltf',-8.5,0,-21,1.2,1.6,1.2);
  // cabanas
  cabin(-24,-15,8,6,[['n',-1.5],['l',0]],wood,roof);
  cabin(24,15,8,6,[['s',1.5],['o',0]],wood,roof);
  cabin(-22,17,7,6,[['s',0],['l',1]],wood,roof);
  cabin(22,-17,7,6,[['n',0],['o',-1]],wood,roof);
  cabin(-21,-27,6,5,[['n',0],['l',0]],wood,roof);
  cabin(21,27,6,5,[['s',0],['o',0]],wood,roof);
  for(const [x,z,r] of [[-24,-13.6,0],[24,13.6,Math.PI],[-22,15.6,0],[22,-15.6,Math.PI]])prop(FUR+'bedSingle.glb',x+1.8,0,z,{h:.7,ry:r});
  propBox(ENV+'Crate.gltf',-26.5,0,-16.5,1.3,1.3,1.3);propBox(ENV+'Crate.gltf',26.5,0,16.5,1.3,1.3,1.3);
  // bases dos times
  for(const s of [-1,1]){
    const bx=s*40;
    box(bx-s*5,0,-9,.6,2.2,6,concrete);box(bx-s*5,0,9,.6,2.2,6,concrete);
    box(bx,0,-14,10,2.2,.6,concrete);box(bx,0,14,10,2.2,.6,concrete);
    propBox(ENV+'SackTrench_Small.gltf',bx-s*7,0,0,2.4,1.1,1,{ry:Math.PI/2});
    // torre de vigia com escada
    box(bx+s*3,2.4,-11,4,.3,4,wood);for(const [a,b] of [[-1.8,-1.8],[1.8,-1.8],[-1.8,1.8],[1.8,1.8]])box(bx+s*3+a,0,-11+b,.3,2.4,.3,wood);
    steps(bx+s*3,-4.05,'z',-1,0,0,9,.3,.55,1.6,wood);
    wallX(bx+s*3-2,bx+s*3+2,-13,2.7,1,.12,wood,[]);
    const flag=new T.Mesh(boxGeo(.1,1,1.4),Basic(TEAMC[s<0?0:1]));flag.position.set(bx+s*4.5,4.6,0);world.add(flag);cyl(bx+s*4.5,0,0,.08,5.2,M(0xffffff),6);
    const pad=new T.Mesh(new T.PlaneGeometry(7,18),Basic(TEAMC[s<0?0:1],{transparent:true,opacity:.18,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.set(bx+s*1.5,.02,0);world.add(pad);
    propBox(ENV+'GasTank.gltf',bx+s*3,0,11,1.2,1.6,1.2);
  }
  addVehicle('jipe',-30,0,-8,Math.PI/2);addVehicle('jipe',30,0,8,-Math.PI/2);addVehicle('jipe',0,0,-14,0);
  // montes de neve e pedras (cobertura)
  for(const [x,z,w,d,h] of [[-30,0,2.4,4,1.2],[30,0,2.4,4,1.2],[-18,4,3,1.6,1.1],[18,-4,3,1.6,1.1],[-16,-8,1.6,2.6,1.3],[16,8,1.6,2.6,1.3],
                            [-32,-24,4,2,1.6],[32,24,4,2,1.6],[-34,24,2.6,2.6,2],[34,-24,2.6,2.6,2],[-6,14,3,1.4,1.1],[6,-14,3,1.4,1.1],[0,15,1.4,1.4,1.4],[-14,28,3,1.6,1.4],[14,-29,3,1.6,1.4]])box(x,0,z,w,h,d,(x*z)%2?snow2:rock);
  for(const [x,z] of [[-10,12],[10,-12],[-28,8],[28,-8]]){cylCol(x,0,z,.8,2.2,red,12);box(x,2.2,z,1.7,.2,1.7,snow,{nocol:true})}
  for(const [x,z,h] of [[-38,-28,6],[-40,24,7],[38,28,6.5],[40,-24,7],[-30,30,5.5],[30,-30,5.8],[-17,-30,6],[18,31,6.2],[-30,-12,5],[30,12,5],[-26,-29,5.4],[26,29,5.6],[8,30,5],[-8,-31,5],[-44,20,6],[44,-20,6]])pine(x,z,h);
  // boneco de neve
  for(const [x,z] of [[-14,-14],[14,14]]){const a=new T.Mesh(new T.SphereGeometry(.6,12,10),snow);a.position.set(x,.55,z);world.add(a);const b=new T.Mesh(new T.SphereGeometry(.42,12,10),snow);b.position.set(x,1.35,z);world.add(b);const c=new T.Mesh(new T.SphereGeometry(.28,12,10),snow);c.position.set(x,1.95,z);world.add(c);boxes.push({minX:x-.5,maxX:x+.5,minY:0,maxY:2.2,minZ:z-.5,maxZ:z+.5})}
  TSPAWNS=[[[-39,-10],[-39,-5],[-39,0],[-39,5],[-39,10],[-37,-3],[-37,3]].map(([x,z])=>({x,y:0,z})),[[39,10],[39,5],[39,0],[39,-5],[39,-10],[37,3],[37,-3]].map(([x,z])=>({x,y:0,z}))];
  SPAWNS=TSPAWNS[0].concat(TSPAWNS[1],[[-24,-15],[24,15],[-22,17],[22,-17],[0,-25],[-6,25],[0,0],[-30,-30],[30,30],[-21,-27],[21,27],[-30,20],[30,-20]].map(([x,z])=>({x,y:0,z})));
  if(!G.inf)for(const [x,y,z] of [[-24,0,-15],[24,0,15],[0,6,25],[0,3.5,-29.6],[-18,0,0],[18,0,0]])addPick(x,y,z,20);
  buildNav();
}

/* ----- shopping abandonado (mapa grande, 2 andares) ----- */
function buildMall(){
  clearWorld();mapName='shopping';BOUNDS={x:44,z:26};amb.intensity=.4;hemi.intensity=.75;
  scene.background=new T.Color(0x3a3f47);scene.fog=new T.Fog(0x3a3f47,40,120);
  const tile=M(0x7d776d,{roughness:.85}),tile2=M(0x6a655c,{roughness:.85}),wallM=M(0xd9d4c8,{roughness:.9}),shopW=M(0xc4bdb0,{roughness:.9}),
    dark=M(0x3c4248,{roughness:.6,metalness:.3}),glass=M(0x9fd9ff,{transparent:true,opacity:.28,roughness:.1}),metal=M(0x8c959c,{metalness:.6,roughness:.35}),
    green=M(0x3f7a4a,{roughness:.9}),dirt=M(0x5a4a3a,{roughness:1}),water=M(0x4fb4d0,{roughness:.1,transparent:true,opacity:.85}),ceil=M(0x6b6f73,{roughness:1});
  const F2=4.5,H=6.5,X=44,Z=26;
  const SHOPC=[0xff6b5b,0x5bb8ff,0xffd35a,0x7dff6b,0xff5ad1,0x39e6ff,0xffa24a,0xb18cff];
  // pisos
  box(0,-1,0,X*2,1,Z*2,tile);
  for(let x=-40;x<40;x+=8)box(x+4,-.98,0,4,.02,12,tile2,{nocol:true});
  const VOID={x1:-22,x2:22,z1:-6,z2:6},VW={x1:-44,x2:-38,z1:-6,z2:6},VE={x1:38,x2:44,z1:-6,z2:6};
  slab(-X,X,-Z,Z,F2,.3,tile,[VOID,VW,VE]);
  box(0,11,0,X*2,.3,Z*2,ceil);
  // claraboia quebrada
  box(0,11.3,0,40,.1,10,glass,{nocol:true});
  // paredes externas
  for(const y of [0,F2]){wallX(-X,X,-Z,y,y?H:F2-.3,.4,wallM,[]);wallX(-X,X,Z,y,y?H:F2-.3,.4,wallM,[]);wallZ(-Z,Z,-X,y,y?H:F2-.3,.4,wallM,[]);wallZ(-Z,Z,X,y,y?H:F2-.3,.4,wallM,[])}
  // entradas (portas de vidro quebradas, visual)
  for(const s of [-1,1]){box(s*43.7,0,0,.1,3,6,glass,{nocol:true});box(s*43.7,3,0,.2,.3,6.4,dark,{nocol:true})}
  // lojas: 8 de cada lado em cada andar, x -36..36 (9 de largura), z 14..23; corredor de serviço z 23..26
  const SX=[-36,-27,-18,-9,0,9,18,27,36];
  let si=0;
  for(const y of [0,F2]){
    const h=y?H:F2-.3;
    for(const s of [-1,1]){
      const zf=s*14,zb=s*23;
      // frente das lojas: vitrine + porta larga no meio de cada loja
      const fronts=[];for(let i=0;i<8;i++){const c=(SX[i]+SX[i+1])/2;fronts.push([c-2,c+2,3])}
      wallX(-36,36,zf,y,h,.3,shopW,fronts);
      for(let i=0;i<8;i++){const c=(SX[i]+SX[i+1])/2;
        box(c,y+3.1,zf-s*.2,4.4,.7,.1,Basic(SHOPC[(si++)%8]),{nocol:true});
      }
      // fundos com porta para o corredor de serviço (lojas alternadas)
      const backs=[];for(let i=0;i<8;i++){if((i+(s>0?1:0)+(y?1:0))%2)continue;const c=(SX[i]+SX[i+1])/2;backs.push([c+1.5,c+3.1])}
      wallX(-36,36,zb,y,h,.3,shopW,backs);
      // paredes entre lojas, com passagem lateral em algumas
      for(let i=0;i<=8;i++){const x=SX[i];const pass=(i>0&&i<8&&(i+(y?1:0))%2===0)?[[s>0?19:-21,s>0?21:-19]]:[];
        wallZ(Math.min(zf,zb),Math.max(zf,zb),x,y,h,.3,shopW,pass.map(([a,b])=>[Math.min(a,b),Math.max(a,b)]))}
      // corredor de serviço liga aos pátios das pontas
      wallZ(Math.min(zb,s*26),Math.max(zb,s*26),-36,y,h,.3,shopW,[[Math.min(s*24,s*25.6),Math.max(s*24,s*25.6)]]);
      wallZ(Math.min(zb,s*26),Math.max(zb,s*26),36,y,h,.3,shopW,[[Math.min(s*24,s*25.6),Math.max(s*24,s*25.6)]]);
      // conteúdo das lojas
      for(let i=0;i<8;i++){const c=(SX[i]+SX[i+1])/2,k=(i*3+(s>0?1:0)+(y?5:0))%5,zc=s*18.5;
        if(k===0){box(c-2.5,y,zc,1,1.1,4,dark);box(c+2.5,y,zc,1,1.1,4,dark)}           // balcões
        else if(k===1){for(const dx of [-2.5,0,2.5])box(c+dx,y,zc+s*1,.8,1.8,3,metal)} // prateleiras
        else if(k===2){propBox(ENV+'Crate.gltf',c-1.5,y,zc,1.4,1.3,1.4);propBox(ENV+'CardboardBoxes_3.gltf',c+2,y,zc+s*2,1.4,.8,1.1);box(c-2,y,s*22,3,1.1,.8,dark)}
        else if(k===3){propBox(FUR+'loungeSofa.glb',c,y,zc,2.4,.9,1)}
        else{box(c,y,zc,2.4,1,1.2,metal);box(c-3,y,zc+s*2,1,2,1,shopW)}
      }
    }
    // pátios das pontas (x 36..44): divisória baixa e cobertura
    for(const s of [-1,1]){box(s*40,y,-10,1,1.1,3,metal);box(s*40,y,10,1,1.1,3,metal)}
  }
  // corrimões de vidro em volta dos vãos do 2º andar (pode pular!)
  for(const V of [VOID,VW,VE]){
    wallX(V.x1,V.x2,V.z1,F2,1.1,.12,glass,V===VOID?[[-14,-12,9]]:V===VW?[[-44,-42,9]]:[]);wallX(V.x1,V.x2,V.z2,F2,1.1,.12,glass,V===VOID?[[12,14,9]]:V===VE?[[42,44,9]]:[]);
    if(V!==VW)wallZ(V.z1,V.z2,V.x1,F2,1.1,.12,glass,[]);if(V!==VE)wallZ(V.z1,V.z2,V.x2,F2,1.1,.12,glass,[]);
  }
  // escadas rolantes (atrio) e escadas das pontas
  const esc=(x,z0,dir,base)=>{steps(x,z0,'z',dir,0,0,15,.3,.5,2,metal);
    for(const dx of [-1.15,1.15]){const p=new T.Mesh(boxGeo(.25,1,7.8),dark);p.position.set(x+dx,2.6,z0+dir*3.75);p.rotation.x=-dir*Math.atan2(4.5,7.5);world.add(p)}};
  esc(-13,1.5,-1);esc(13,-1.5,1);
  steps(-43,1.5,'z',-1,0,0,15,.3,.5,2,dark);steps(43,-1.5,'z',1,0,0,15,.3,.5,2,dark);
  // praça central: fonte, canteiros e bancos
  cylCol(0,0,0,3,.7,tile2,20);const wt=new T.Mesh(new T.CylinderGeometry(2.7,2.7,.1,20),water);wt.position.set(0,.65,0);world.add(wt);cylCol(0,.7,0,.5,1.6,tile2,10);
  for(const [x,z] of [[-8,-3],[8,3],[-18,3],[18,-3]]){box(x,0,z,3,.7,1.4,dirt);const t=new T.Mesh(new T.SphereGeometry(1,10,8),green);t.position.set(x,1.4,z);world.add(t)}
  for(const [x,z] of [[-5,4],[5,-4],[-23,-10],[23,10],[-23,10],[23,-10]])propBox(FUR+'bench.glb',x,0,z,2,.6,.7);
  // corredores (z 6..14): quiosques e cobertura
  for(const [x,z] of [[-28,-10],[28,10],[-8,-10],[8,10]])box(x,0,z,3,1.2,1.6,metal);
  for(const [x,z] of [[-28,10],[28,-10],[-16,10],[16,-10]])box(x,F2,z,3,1.2,1.6,metal);
  propBox(ENV+'Barrier_Single.gltf',-30,F2,-8,2.2,1.1,1);propBox(ENV+'Barrier_Single.gltf',30,F2,8,2.2,1.1,1);
  propBox(ENV+'Debris_Pile.gltf',0,F2,-10,2.4,.6,2.4);propBox(ENV+'TrashContainer.gltf',-34,0,-12,2,1.6,1.2);propBox(ENV+'TrashContainer.gltf',34,0,12,2,1.6,1.2);
  for(const [x,z,y] of [[-20,-10,0],[20,10,0],[-4,10,F2],[4,-10,F2],[-40,-18,0],[40,18,F2]])prop(FUR+'pottedPlant.glb',x,y,z,{h:1.5});
  // luzes no teto
  for(let x=-36;x<=36;x+=12)for(const z of [-10,10]){box(x,10.85,z,3,.12,.5,Basic(0xfff3c4),{nocol:true});box(x,F2-.42,z,3,.12,.5,Basic(0xfff3c4),{nocol:true})}
  for(const s of [-1,1]){const fl=new T.Mesh(boxGeo(.1,1,1.4),Basic(TEAMC[s<0?0:1]));fl.position.set(s*43.5,6.5,-8);world.add(fl)}
  TSPAWNS=[[[-41,0,-12],[-41,0,-8],[-41,0,8],[-41,0,12],[-39,0,-16],[-39,0,16],[-41,F2,-12],[-41,F2,12]].map(([x,y,z])=>({x,y,z})),
           [[41,0,12],[41,0,8],[41,0,-8],[41,0,-12],[39,0,16],[39,0,-16],[41,F2,12],[41,F2,-12]].map(([x,y,z])=>({x,y,z}))];
  SPAWNS=TSPAWNS[0].slice(0,6).concat(TSPAWNS[1].slice(0,6),[[-31.5,0,-18],[31.5,0,18],[-4.5,0,-18],[4.5,0,18],[-22.5,F2,18],[22.5,F2,-18],[0,F2,-10],[0,F2,10],[-30,0,0],[30,0,0],[-13.5,0,-24.6],[13.5,F2,24.6]].map(([x,y,z])=>({x,y,z})));
  if(!G.inf)for(const [x,y,z] of [[-22.5,0,18],[22.5,0,-18],[0,F2,-10],[0,F2,10],[-41,F2,-9],[40,0,0]])addPick(x,y,z,20);
  buildNav();
}

/* ----- base lunar (mapa grande, feito para a bomba) ----- */
function rock(x,z,s,mat,y){
  const m=new T.Mesh(new T.DodecahedronGeometry(s,0),mat);m.position.set(x,(y||0)+s*.55,z);m.rotation.set(rnd(0,3),rnd(0,3),rnd(0,3));m.scale.y=.75;world.add(m);
  boxes.push({minX:x-s*.75,maxX:x+s*.75,minY:y||0,maxY:(y||0)+s*1.05,minZ:z-s*.75,maxZ:z+s*.75});
}
function buildMoon(){
  clearWorld();mapName='lua';BOUNDS={x:46,z:32};GRAV=.55;amb.intensity=.35;hemi.intensity=.8;
  scene.background=new T.Color(0x03040a);scene.fog=new T.Fog(0x03040a,90,260);
  const reg=M(0x8d8d92,{roughness:1}),reg2=M(0x6f7075,{roughness:1}),hull=M(0xe6e9ee,{roughness:.6,metalness:.3}),hullD=M(0xa9b0ba,{roughness:.6,metalness:.35}),
    dark=M(0x2b3038,{metalness:.5,roughness:.4}),gold=M(0xd9a441,{metalness:.7,roughness:.3}),glass=M(0x8fd3ff,{transparent:true,opacity:.3,roughness:.1}),
    blue=Basic(0x39e6ff),orange=M(0xff7a2a,{roughness:.6}),panel=M(0x1d3a6b,{metalness:.6,roughness:.25});
  box(0,-1,0,96,1,68,reg);
  const out=new T.Mesh(new T.PlaneGeometry(600,600),reg2);out.rotation.x=-Math.PI/2;out.position.y=-.06;world.add(out);
  // céu: estrelas e a Terra
  {const g=new T.BufferGeometry(),n=700,a=new Float32Array(n*3);for(let i=0;i<n;i++){const u=rnd(0,6.28),v=rnd(.05,1.5),r=280;a[i*3]=Math.cos(u)*Math.cos(v)*r;a[i*3+1]=Math.sin(v)*r;a[i*3+2]=Math.sin(u)*Math.cos(v)*r}
   g.setAttribute('position',new T.BufferAttribute(a,3));world.add(new T.Points(g,new T.PointsMaterial({color:0xffffff,size:1.3,sizeAttenuation:false,fog:false})))}
  {const e=new T.Mesh(new T.SphereGeometry(22,28,20),new T.MeshBasicMaterial({color:0x3a7bd5,fog:false}));e.position.set(-150,95,-190);world.add(e);
   const c=new T.Mesh(new T.SphereGeometry(22.3,28,20,0,2.2,.6,1.4),new T.MeshBasicMaterial({color:0x5fbf5a,fog:false}));c.position.copy(e.position);world.add(c)}
  // bordas: paredões de rocha
  box(0,0,-32.4,93,5,.8,reg2);box(0,0,32.4,93,5,.8,reg2);box(-46.4,0,0,.8,5,65,reg2);box(46.4,0,0,.8,5,65,reg2);
  for(let i=0;i<24;i++){const x=-45+i*3.9;for(const sd of [-1,1]){const m=new T.Mesh(new T.DodecahedronGeometry(rnd(1.5,3),0),reg2);m.position.set(x,rnd(2,4),sd*33.5);world.add(m)}}
  for(let i=0;i<16;i++){const z=-30+i*4;for(const sd of [-1,1]){const m=new T.Mesh(new T.DodecahedronGeometry(rnd(1.5,3),0),reg2);m.position.set(sd*47.5,rnd(2,4),z);world.add(m)}}
  // crateras (bordas baixas) e pedras
  const crater=(cx,cz,R,gaps)=>{const d=new T.Mesh(new T.CircleGeometry(R,30),M(0x6a6b70,{roughness:1}));d.rotation.x=-Math.PI/2;d.position.set(cx,.02,cz);world.add(d);
    for(let i=0;i<16;i++){const a=i/16*Math.PI*2;if(gaps.some(g=>Math.abs(Math.atan2(Math.sin(a-g),Math.cos(a-g)))<.5))continue;box(cx+Math.cos(a)*R,0,cz+Math.sin(a)*R,1.9,1,1.9,reg2,{ry:a})}};
  crater(-14,-20,6.5,[0,Math.PI,Math.PI/2]);crater(4,-24,4,[Math.PI/2,-Math.PI/2]);crater(-26,6,3.5,[0,Math.PI]);
  for(const [x,z,s] of [[-30,-24,1.4],[-22,-12,1.1],[-4,-14,1.3],[8,-14,1],[14,-26,1.2],[-34,22,1.3],[-6,26,1.4],[6,14,1.1],[12,26,1.2],[-20,0,1],[16,8,1.1],[16,-8,1.1],[30,-4,1],[30,4,1],[-36,-18,1.2],[40,-26,1.3],[40,26,1.3]])rock(x,z,s,reg2);
  // pouso do ataque (oeste)
  for(const [x,z] of [[-41.5,-3],[-36.5,-3],[-41.5,3],[-36.5,3]])box(x,0,z,.4,2.3,.4,gold);
  box(-39,2.3,0,4.6,2.2,4.6,gold);box(-39,4.5,0,3,1.4,3,hull,{nocol:true});cyl(-39,5.9,0,.6,.6,dark,10);
  for(const [x,z] of [[-43,-9],[-35,9],[-35,-9],[-43,9]])propBox(ENV+'Crate.gltf',x,0,z,1.4,1.3,1.4);
  // habitat da defesa (leste)
  wallX(34,44,-9,0,4,.4,hull,[[37,40]]);wallX(34,44,9,0,4,.4,hull,[[37,40]]);wallZ(-9,9,34,0,4,.4,hull,[[-1.6,1.6]]);
  box(39,4,0,10.4,.4,18.4,hullD);{const d=new T.Mesh(new T.SphereGeometry(4.5,20,10,0,Math.PI*2,0,Math.PI/2),glass);d.position.set(39,4.4,0);world.add(d)}
  box(41,0,-4,2,1.1,1,dark);box(41,0,4,2,1.1,1,dark);box(43.2,0,0,1,2.2,3,dark);
  // laboratório (local A, nordeste)
  wallX(18,32,-29,0,4,.4,hull,[]);wallX(18,32,-17,0,4,.4,hull,[[21,24],[28,31]]);wallZ(-29,-17,18,0,4,.4,hull,[[-25,-22]]);wallZ(-29,-17,32,0,4,.4,hull,[[-23,-20]]);
  slab(18,32,-29,-17,4.3,.3,hullD,[{x1:23,x2:27,z1:-25,z2:-21}]);box(25,4.3,-23,4,.05,4,glass,{nocol:true});
  for(const [x,z] of [[21,-27],[29,-27]])box(x,0,z,3,1,1.2,hullD);
  for(const x of [20,22.5])box(x,0,-19.2,.9,2.2,.8,dark);box(30,0,-19.2,.9,2.2,.8,dark);
  cylCol(25,0,-23,1.2,2.4,dark,14);{const r=new T.Mesh(new T.TorusGeometry(1.4,.12,8,24),blue);r.rotation.x=Math.PI/2;r.position.set(25,1.6,-23);world.add(r)}
  propBox(ENV+'Crate.gltf',20,0,-24,1.3,1.3,1.3);propBox(ENV+'Crate.gltf',30,0,-24,1.3,1.3,1.3);
  // plataforma de lançamento (local B, sudeste)
  box(25,0,21,14,.9,12,dark);
  for(const [o,h] of [[.45,.6],[1.35,.3]]){for(let x=18.5;x<32;x+=1.5)box(x,0,15-o,1.5,h,.9,dark);for(let z=15.5;z<27;z+=1.5){box(18-o,0,z,.9,h,1.5,dark);box(32+o,0,z,.9,h,1.5,dark)}}
  box(27,.9,22.5,2.4,12,2.4,null,{nomesh:true});cyl(27,.9,22.5,1.3,9,hull,18);{const n=new T.Mesh(new T.ConeGeometry(1.3,3,18),orange);n.position.set(27,11.4,22.5);world.add(n)}
  for(let i=0;i<4;i++){const a=i*Math.PI/2;box(27+Math.cos(a)*1.6,.9,22.5+Math.sin(a)*1.6,.2,2.2,1.2,orange,{nocol:true,ry:a})}
  box(30.4,.9,22.5,1.2,10,1.2,dark);box(29.2,7,22.5,1.4,.2,.4,dark,{nocol:true});
  cylCol(20.5,.9,17.5,1,2.2,hullD,12);cylCol(21.5,.9,25,1,2.2,hullD,12);propBox(ENV+'Crate.gltf',24,.9,17,1.3,1.3,1.3);box(23,.9,25.5,2.4,1.1,1,dark);
  // corredor central (módulo)
  wallX(-8,14,-3.5,0,3.6,.3,hull,[[-2,0],[8,10]]);wallX(-8,14,3.5,0,3.6,.3,hull,[[2,4]]);wallZ(-3.5,3.5,-8,0,3.6,.3,hull,[[-1.5,1.5]]);wallZ(-3.5,3.5,14,0,3.6,.3,hull,[[-1.5,1.5]]);
  box(3,3.6,0,22.6,.3,7.6,hullD);box(3,3.9,0,22.2,.5,3,hull,{nocol:true});
  for(const [x,z] of [[-4,-2.2],[5,2.2],[11,-2.2]])box(x,0,z,1.6,1.1,.9,dark);box(1,0,-2.6,.8,2.2,.6,hullD);
  for(let x=-6;x<14;x+=4)box(x,3.2,0,1.2,.08,.25,blue,{nocol:true});
  // garagem do jipe lunar (sul)
  wallX(-16,-4,12,0,3.6,.3,hull,[[-11,-8]]);wallX(-16,-4,24,0,3.6,.3,hull,[]);wallZ(12,24,-16,0,3.6,.3,hull,[[16,19]]);wallZ(12,24,-4,0,3.6,.3,hull,[[16,19]]);
  box(-10,3.6,18,12.6,.3,12.6,hullD);
  addVehicle('rover',-10,0,17.5,Math.PI/2);addVehicle('rover',30,0,-11,0);
  propBox(ENV+'Crate.gltf',-14,0,14,1.3,1.3,1.3);propBox(ENV+'Crate.gltf',-6,0,22,1.3,1.3,1.3);
  // painéis solares (sul-oeste)
  for(let i=0;i<4;i++){const z=13+i*4.5;box(-27,0,z,7,1.1,.5,dark);const pn=new T.Mesh(boxGeo(7,.08,1.8),panel);pn.position.set(-27,1.6,z);pn.rotation.x=-.5;world.add(pn)}
  // antena e cobertura no norte
  for(const [x,z] of [[-5,-28],[-3,-28],[-5,-26],[-3,-26]])box(x,0,z,.3,7,.3,hullD);{const d=new T.Mesh(new T.SphereGeometry(2.2,16,8,0,Math.PI*2,0,Math.PI/2.5),hull);d.position.set(-4,8.4,-27);d.rotation.x=-2.2;world.add(d)}
  box(-30,0,-14,4,1.2,1,dark);box(-12,0,-30,1,1.2,3,dark);box(10,0,-20,1,1.2,3,dark);box(34,0,-14,3,1.2,1,dark);box(34,0,14,3,1.2,1,dark);box(12,0,18,1,1.2,3,dark);
  for(const [x,z] of [[-20,-6],[-20,10],[0,10],[0,-10],[24,0],[-34,-28],[-34,28]])propBox(ENV+'Crate.gltf',x,0,z,1.3,1.3,1.3);
  // luzes azuis no chão das bases
  for(const s_ of [-1,1]){const pad=new T.Mesh(new T.PlaneGeometry(8,20),Basic(TEAMC[s_<0?0:1],{transparent:true,opacity:.15,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.set(s_*39,.03,0);world.add(pad)}
  TSPAWNS=[[[-43,-6],[-43,0],[-43,6],[-35,-6],[-35,6],[-39,-7],[-39,7]].map(([x,z])=>({x,y:0,z})),
           [[37,-5],[37,5],[41,-6],[41,6],[36,-1.5],[38,-13],[38,13]].map(([x,z])=>({x,y:0,z}))];
  SPAWNS=TSPAWNS[0].concat(TSPAWNS[1],[[-14,-20],[-26,-26],[0,-18],[-13,15.5],[-27,24],[3,0],[22,-12],[22,10],[8,-28],[8,28],[-30,0],[12,0]].map(([x,z])=>({x,y:0,z})));
  if(!G.inf)for(const [x,y,z] of [[-14,0,-20],[3,0,1.5],[-10,0,14],[25,0,-19],[24,.9,19],[38,0,-14]])addPick(x,y,z,20);
  buildNav();
}

/* ----- represa (mapa grande, feito para a bomba) ----- */
let WATER=[];
function buildDam(){
  clearWorld();mapName='represa';BOUNDS={x:46,z:32};amb.intensity=.3;hemi.intensity=1.05;WATER=[{x1:-4,x2:4,z1:-32,z2:32}];
  scene.background=new T.Color(0xa8d4ea);scene.fog=new T.Fog(0xa8d4ea,70,190);
  const grass=M(0x6f9a4e,{roughness:1}),conc=M(0xb4b1a8,{roughness:.9}),conc2=M(0x8f8c84,{roughness:.9}),dirt=M(0x8a7350,{roughness:1}),
    metal=M(0x5f6b74,{metalness:.5,roughness:.45}),rust=M(0x8a5a3a,{roughness:.9}),yel=M(0xf2b632,{roughness:.6}),brick=M(0xa65b42,{roughness:.9}),
    roof=M(0x4a5560,{roughness:.8}),water=M(0x3a8fb0,{roughness:.15,metalness:.1,transparent:true,opacity:.85}),glass=M(0x8fd3ff,{transparent:true,opacity:.35,roughness:.1});
  const Y=2;
  // margens (y=2) e leito do rio (y=0)
  box(-25,0,0,42,Y,64,grass);box(25,0,0,42,Y,64,grass);box(0,-1,0,8,1,64,dirt);
  for(const sd of [-1,1])box(sd*4.2,0,0,.4,Y+.02,64,conc,{nocol:true});
  {const w=new T.Mesh(new T.PlaneGeometry(8,64),water);w.rotation.x=-Math.PI/2;w.position.set(0,.55,0);world.add(w);WATERM=w}
  addVehicle('bote',0,.4,-26,0);addVehicle('bote',0,.4,26,Math.PI);
  const out=new T.Mesh(new T.PlaneGeometry(500,500),grass);out.rotation.x=-Math.PI/2;out.position.y=Y-.05;world.add(out);
  // a represa ao norte (muro alto) e o lago lá em cima
  box(0,0,-32.6,93,14,1.2,conc2);box(0,14,-32.6,93,.6,2,conc,{nocol:true});
  {const l=new T.Mesh(new T.PlaneGeometry(400,120),water);l.rotation.x=-Math.PI/2;l.position.set(0,13.5,-95);world.add(l)}
  {const f=new T.Mesh(new T.PlaneGeometry(7,13.5),M(0xdff4ff,{transparent:true,opacity:.8,roughness:.2}));f.position.set(0,7,-31.9);world.add(f)}
  // bordas sul, leste e oeste
  box(0,0,32.4,93,4,.8,conc2);box(-46.4,0,0,.8,6,65,conc2);box(46.4,0,0,.8,6,65,conc2);
  for(let i=0;i<10;i++)pine(-44+i*9.5,33.5,rnd(5,7));
  // escadas para descer no rio
  for(const [z,sd] of [[-9,-1],[-6,1],[9,1],[12,-1]])steps(sd*4,z,'x',-sd,0,Y,6,-.3,.55,2.2,conc);
  // pontes (por baixo dá para passar abaixado... não: dá para passar em pé, é alta)
  for(const z of [-20,16]){box(0,1.82,z,8.6,.2,3,metal);for(const sd of [-1,1])box(0,2.02,z+sd*1.45,8.6,1,.1,yel,{nocol:false})}
  // comporta no meio (passarela por cima)
  box(0,1.82,2,8.6,.2,2.4,conc);for(const sd of [-1,1]){box(sd*3.2,0,2,1,6,2.4,conc2,{nocol:true});box(sd*3.2,1.82,2,1,.2,2.4,conc2,{nocol:true})}box(0,5.4,2,7.4,.6,2.4,conc2,{nocol:true});
  // vila dos trabalhadores (oeste, ataque)
  const house=(x,z,w,d,doors)=>{const g=q=>doors.filter(a=>a[0]===q).map(a=>[a[1]-.85,a[1]+.85]);
    wallX(x-w/2,x+w/2,z-d/2,Y,3,.25,brick,g('s').map(([a,b])=>[x+a,x+b]));wallX(x-w/2,x+w/2,z+d/2,Y,3,.25,brick,g('n').map(([a,b])=>[x+a,x+b]));
    wallZ(z-d/2,z+d/2,x-w/2,Y,3,.25,brick,g('o').map(([a,b])=>[z+a,z+b]));wallZ(z-d/2,z+d/2,x+w/2,Y,3,.25,brick,g('l').map(([a,b])=>[z+a,z+b]));
    box(x,Y+3,z,w+.6,.25,d+.6,roof)};
  house(-30,-18,8,6,[['l',0],['s',-1.5]]);house(-30,18,8,6,[['l',0],['n',1.5]]);house(-18,-24,6,6,[['s',0],['l',1]]);house(-18,24,6,6,[['n',0],['l',-1]]);house(-20,0,6,8,[['o',0],['l',2],['l',-2]]);
  for(const [x,z,r] of [[-12,-12,0],[-12,12,0]]){box(x,Y,z,2.4,1.8,5,rust);box(x,Y+1.8,z+1.5,2.2,1,2,glass,{nocol:true})}
  for(const [x,z] of [[-36,-10],[-36,10],[-26,-6],[-26,8],[-10,-26],[-10,26],[-14,0]])propBox(ENV+'Crate.gltf',x,Y,z,1.3,1.3,1.3);
  for(const [x,z] of [[-40,-24],[-40,24],[-8,-4],[-8,6]])propBox(ENV+'ExplodingBarrel.gltf',x,Y,z,.8,1.05,.8);
  // galpão do meio-leste
  wallX(8,16,-6,Y,4,.3,metal,[[10.5,13.5]]);wallX(8,16,6,Y,4,.3,metal,[[10.5,13.5]]);wallZ(-6,6,8,Y,4,.3,metal,[[-1.5,1.5]]);wallZ(-6,6,16,Y,4,.3,metal,[[-1.5,1.5]]);
  box(12,Y+4,0,8.6,.3,12.6,roof);box(10,Y,-3,2.4,1.1,1.2,rust);box(14,Y,3,2.4,1.1,1.2,rust);propBox(ENV+'Crate.gltf',12,Y,0,1.3,1.3,1.3);
  // casa de turbinas (local A, nordeste)
  wallX(14,30,-29,Y,5,.4,conc,[]);wallX(14,30,-16,Y,5,.4,conc,[[17,20],[25,28]]);wallZ(-29,-16,14,Y,5,.4,conc,[[-24,-21]]);wallZ(-29,-16,30,Y,5,.4,conc,[[-22,-19]]);
  box(22,Y+5,-22.5,16.8,.4,13.8,roof);
  for(const x of [18,22,26]){cylCol(x,Y,-25.5,1.3,2.4,metal,16);cyl(x,Y+2.4,-25.5,.6,1,yel,12)}
  box(16,Y,-18,1,1.4,2,metal);box(28,Y,-18,1,1.4,2,metal);box(22,Y,-20,2.6,1.1,.8,rust);
  // subestação (local B, sudeste)
  wallX(16,32,28,Y,1.2,.2,metal,[]);wallZ(12,28,32,Y,1.2,.2,metal,[[18,21]]);wallX(16,32,12,Y,1.2,.2,metal,[[19,23],[27,30]]);wallZ(12,28,16,Y,1.2,.2,metal,[[17,21],[23,26]]);
  for(const [x,z] of [[20,16],[25,16],[20,24]]){box(x,Y,z,2.4,2.6,2,metal);for(const dx of [-.6,0,.6])cyl(x+dx,Y+2.6,z,.12,.7,M(0xd8d0c0),8)}
  for(const [x,z] of [[27,24],[30,24],[27,27],[30,27]])box(x,Y,z,.35,7,.35,metal);box(28.5,Y+7,25.5,3.6,.3,3.6,metal,{nocol:true});
  // torre de controle (2 andares) no canto da subestação
  wallX(33,38,20,Y,7,.3,conc,[[34,35.6]]);wallX(33,38,28,Y,7,.3,conc,[]);wallZ(20,28,38,Y,7,.3,conc,[]);wallZ(20,28,33,Y,3.4,.3,conc,[[22,24]]);
  wallZ(20,28,33,Y+3.5,3.5,.3,conc,[[22,26,2.4]]);
  slab(33,38,20,28,Y+3.5,.3,conc,[{x1:36,x2:38,z1:20.4,z2:27.3}]);steps(37,20.6,'z',1,Y,Y,11,.3,.6,1.8,metal);
  box(35.5,Y+7,24,5.6,.3,8.6,roof);
  // defesa (leste)
  for(const [x,z] of [[36,-10],[36,10],[42,-14],[42,14]])propBox(ENV+'SackTrench_Small.gltf',x,Y,z,2.4,1.1,1,{ry:Math.PI/2});
  for(const [x,z] of [[24,-8],[24,8],[32,0],[8,-18],[8,18],[30,-12],[30,12]])propBox(ENV+'Crate.gltf',x,Y,z,1.3,1.3,1.3);
  for(const [x,z] of [[42,-28],[44,22],[-44,-28],[-44,28],[20,30],[-24,30]])pine(x,z,rnd(5,7));
  for(const s_ of [-1,1]){const pad=new T.Mesh(new T.PlaneGeometry(8,20),Basic(TEAMC[s_<0?0:1],{transparent:true,opacity:.18,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.set(s_*40,Y+.03,0);world.add(pad)}
  TSPAWNS=[[[-42,-6],[-42,0],[-42,6],[-38,-8],[-38,8],[-40,-3],[-40,3]].map(([x,z])=>({x,y:Y,z})),
           [[40,-6],[40,0],[40,6],[43,-9],[43,9],[38,-3],[38,3]].map(([x,z])=>({x,y:Y,z}))];
  SPAWNS=TSPAWNS[0].concat(TSPAWNS[1],[[-30,-18],[-30,18],[-18,-24],[-18,24],[12,0],[22,-22],[22,20],[0,-12],[0,10],[-26,0],[28,-4],[10,-26]].map(([x,z])=>({x,y:x>-4&&x<4?0:Y,z})));
  if(!G.inf)for(const [x,y,z] of [[-20,Y,0],[12,Y,-2],[0,0,-14],[22,Y,-18],[23,Y,20],[35.5,Y+3.5,26]])addPick(x,y,z,20);
  buildNav();
}

/* ----- fazenda (mapa grande) ----- */
function buildFarm(){
  clearWorld();mapName='fazenda';BOUNDS={x:46,z:32};amb.intensity=.3;hemi.intensity=1.1;
  scene.background=new T.Color(0xa9dcf2);scene.fog=new T.Fog(0xa9dcf2,70,190);
  const grass=M(0x7fae4e,{roughness:1}),dirt=M(0x9a7a50,{roughness:1}),red=M(0xb5322a,{roughness:.85}),white=M(0xf0ece2,{roughness:.8}),wood=M(0x8a5a32,{roughness:.85}),
    hay=M(0xe0c060,{roughness:1}),metal=M(0xb8bcc0,{metalness:.5,roughness:.4}),corn=M(0x8fb03a,{roughness:1}),cornT=M(0xd9c24a,{roughness:1}),roofM=M(0x6a3a2a,{roughness:.9}),
    water=M(0x3a8fb0,{roughness:.15,transparent:true,opacity:.85});
  box(0,-1,0,96,1,68,grass);{const o=new T.Mesh(new T.PlaneGeometry(500,500),grass);o.rotation.x=-Math.PI/2;o.position.y=-.05;world.add(o)}
  {const r=new T.Mesh(new T.PlaneGeometry(92,4),dirt);r.rotation.x=-Math.PI/2;r.position.set(0,.02,0);world.add(r)}
  // cerca da borda
  for(const sd of [-1,1]){box(0,0,sd*32.3,93,1.4,.4,wood);box(sd*46.3,0,0,.4,1.4,65,wood);box(0,0,sd*32.6,93,4,.2,null,{nomesh:true});box(sd*46.6,0,0,.2,4,65,null,{nomesh:true})}
  for(let i=0;i<14;i++)pine(-44+i*6.8,35.5,rnd(6,8));for(let i=0;i<14;i++)pine(-44+i*6.8,-35.5,rnd(6,8));
  // celeiro vermelho (local A, nordeste) com mezanino
  wallX(16,32,-28,0,6,.4,red,[]);wallX(16,32,-14,0,6,.4,red,[[22,26,4.5]]);wallZ(-28,-14,16,0,6,.4,red,[[-24,-18,4.5]]);wallZ(-28,-14,32,0,6,.4,red,[[-22,-19.5]]);
  for(const [a,b] of [[16,16.4],[31.6,32]])box((a+b)/2,6,-21,.4,1.6,14,red,{nocol:true});
  slab(16,32,-28,-14,6.3,.3,roofM);{for(const sd of [-1,1]){const r=new T.Mesh(boxGeo(16.6,.25,8.2),roofM);r.position.set(24,7.6,-21+sd*3.6);r.rotation.x=sd*.42;world.add(r)}}
  slab(27,32,-27.6,-14.4,3.3,.3,wood);
  steps(22,-27,'x',1,0,0,10,.3,.5,1.6,wood);
  for(const [x,z,h] of [[19,-25,1.1],[19,-23.8,1.1],[19,-25,2.2],[21,-17,1.1],[22.2,-17,1.1],[29,-24,1.1],[29,-18,1.1],[24,-24,1.1]])box(x,h===2.2?1.1:0,z,1.2,1.1,1.2,hay);
  box(24,0,-21,3,1.2,1.4,wood);
  // silos e pátio dos grãos (local B, sudeste)
  for(const [x,z] of [[20,26],[27,27],[31,17]]){cylCol(x,0,z,2.2,9,metal,18);const c=new T.Mesh(new T.ConeGeometry(2.4,1.6,18),metal);c.position.set(x,9.8,z);world.add(c)}
  for(const [x,z] of [[18,16],[24,15]])box(x,0,z,3,1,1,wood);box(23,0,22,1.2,1.1,4,hay);box(28,0,21,2.2,1.6,1.6,M(0x3a5a8a));
  wallX(15,34,12,0,1.1,.25,wood,[[18,21],[26,29]]);wallZ(12,30,15,0,1.1,.25,wood,[[17,20],[23,26]]);
  // casa da fazenda (defesa, leste)
  wallX(36,44,-6,0,3.4,.3,white,[[38,40]]);wallX(36,44,6,0,3.4,.3,white,[[38,40]]);wallZ(-6,6,36,0,3.4,.3,white,[[-1.5,1.5]]);
  box(40,3.4,0,8.8,.3,12.8,roofM);{const r=new T.Mesh(new T.ConeGeometry(7.2,2.4,4),roofM);r.rotation.y=Math.PI/4;r.scale.set(.85,1,1.25);r.position.set(40,4.9,0);world.add(r)}
  box(42,0,-3,2,1,1,wood);box(42,0,3,1,1,2,wood);
  // milharal no meio (corredores entre as fileiras)
  for(let z=-10;z<=10;z+=2.2){for(let x=-12;x<10;x+=7.5){const len=rnd(4.5,6);box(x+len/2,0,z,len,2.2,.5,corn,{edges:false});const t=new T.Mesh(boxGeo(len,.25,.6),cornT);t.position.set(x+len/2,2.3,z);world.add(t)}}
  // açude com deque (noroeste)
  WATER=[{x1:-24,x2:-10,z1:-28,z2:-18}];{const w=new T.Mesh(new T.PlaneGeometry(14,10),water);w.rotation.x=-Math.PI/2;w.position.set(-17,.08,-23);world.add(w)}
  box(-17,0,-18,3,.3,4,wood);
  // moinho de vento
  cylCol(-32,0,-20,1.6,8,white,10);const blades=new T.Group();blades.position.set(-32,8,-18.2);world.add(blades);for(let i=0;i<4;i++){const b=new T.Mesh(boxGeo(.5,5,.08),wood);b.position.y=2.5;const h=new T.Group();h.rotation.z=i*Math.PI/2;h.add(b);blades.add(h)}
  (function spin(){if(blades.parent&&world.children.includes(blades)){blades.rotation.z+=.01;requestAnimationFrame(spin)}})();
  // galinheiro e fardos (sudoeste)
  wallX(-30,-22,14,0,2.4,.25,wood,[[-27,-25.5]]);wallX(-30,-22,20,0,2.4,.25,wood,[]);wallZ(14,20,-30,0,2.4,.25,wood,[]);wallZ(14,20,-22,0,2.4,.25,wood,[[16,18]]);box(-26,2.4,17,8.4,.2,6.4,roofM);
  for(const [x,z] of [[-14,16],[-12,22],[-8,26],[-18,26],[4,20],[6,-20],[-4,-22],[2,26],[10,-26]]){cylCol(x,0,z,1,1.4,hay,12)}
  // trator e caminhão
  box(-6,0,-26,3,2,2,M(0x3a8a3a));cyl(-7,0,-25,1,.5,M(0x222),12);
  addVehicle('jipe',-38,0,-14,Math.PI/2);
  // bases
  for(const [x,z] of [[-36,-4],[-36,4]])propBox(ENV+'SackTrench_Small.gltf',x,0,z,2.4,1.1,1,{ry:Math.PI/2});
  for(const [x,z] of [[-40,-10],[-40,10],[34,-12],[34,12],[12,0],[-20,0]])propBox(ENV+'Crate.gltf',x,0,z,1.3,1.3,1.3);
  for(const s_ of [-1,1]){const pad=new T.Mesh(new T.PlaneGeometry(8,20),Basic(TEAMC[s_<0?0:1],{transparent:true,opacity:.18,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.set(s_*40,.03,0);world.add(pad)}
  TSPAWNS=[[[-42,-6],[-42,0],[-42,6],[-38,-8],[-38,8],[-40,-3],[-40,3]].map(([x,z])=>({x,y:0,z})),[[38,-2],[38,2],[42,-8.5],[42,8.5],[34,-8],[34,8],[44,0]].map(([x,z])=>({x,y:0,z}))];
  SPAWNS=TSPAWNS[0].concat(TSPAWNS[1],[[-17,-14],[-26,24],[0,-15],[0,15],[24,-21],[24,19],[-10,0],[8,0],[-30,-28],[30,-8],[12,28],[-36,22]].map(([x,z])=>({x,y:0,z})));
  if(!G.inf)for(const [x,y,z] of [[-17,0,-14],[0,0,0],[24,0,-19],[22,0,18],[-26,0,10],[30,3.3,-21]])addPick(x,y,z,20);
  buildNav();
}

/* ----- metrô (mapa grande, dois níveis) ----- */
function buildMetro(){
  clearWorld();mapName='metro';BOUNDS={x:44,z:26};amb.intensity=.45;hemi.intensity=.7;
  scene.background=new T.Color(0x1c2228);scene.fog=new T.Fog(0x1c2228,40,110);
  const tile=M(0x9aa0a6,{roughness:.8}),tile2=M(0x6c737a,{roughness:.85}),wallM=M(0xd8d2c0,{roughness:.9}),yel=M(0xf2c230,{roughness:.6}),dark=M(0x2b3038,{metalness:.4,roughness:.5}),
    train=M(0xdfe4ea,{metalness:.4,roughness:.35}),stripe=M(0x2e86c1,{roughness:.5}),rail=M(0x7a7a7a,{metalness:.7,roughness:.3}),glass=M(0x8fd3ff,{transparent:true,opacity:.35,roughness:.1}),green=M(0x2e8b57,{roughness:.6});
  const P=1.2,C=5.4,X=44,Z=26;
  box(0,-1,0,X*2,1,Z*2,M(0x4a4038,{roughness:1}));
  // plataformas
  box(0,0,-9,X*2,P,10,tile);box(0,0,9,X*2,P,10,tile);for(const sd of [-1,1])box(0,P-.02,sd*4.3,X*2,.03,.4,yel,{nocol:true});
  for(const z of [-2.2,-.8,.8,2.2])box(0,0,z,X*2,.12,.12,rail,{nocol:true});
  // degraus do trilho para a plataforma
  for(const x of [-36,-6,26])for(const sd of [-1,1])steps(x,sd*4,'z',-sd,0,P,3,-.3,.45,2.4,tile2);
  // mezanino (nível de cima) nas laterais, com chão sólido por baixo
  box(0,0,-20,X*2,C,12,tile2);box(0,0,20,X*2,C,12,tile2);
  // escadas da plataforma para o mezanino
  for(const [x,sd] of [[-26,-1],[14,-1],[-16,1],[24,1]]){steps(x,sd*7,'z',sd,P,P,14,.3,.5,2.6,tile2);box(x-1.4,P,sd*10,.15,4.4,7,yel,{nocol:true});box(x+1.4,P,sd*10,.15,4.4,7,yel,{nocol:true})}
  // passarela sobre os trilhos
  box(0,C-.3,0,8,.3,28,tile);for(const sd of [-1,1])box(sd*4,C,0,.15,1.1,28,glass);
  // trens parados
  const car=(x0,len)=>{const z1=-1.6,z2=1.6,doors=[[x0+2,x0+3.6],[x0+len/2-.8,x0+len/2+.8],[x0+len-3.6,x0+len-2]];
    wallX(x0,x0+len,z1,0,3.2,.15,train,doors.map(d=>[d[0],d[1],2.4]));wallX(x0,x0+len,z2,0,3.2,.15,train,doors.map(d=>[d[0],d[1],2.4]));wallZ(z1,z2,x0,0,3.2,.15,train,[]);wallZ(z1,z2,x0+len,0,3.2,.15,train,[]);
    box(x0+len/2,3.2,0,len,.25,3.4,train);for(const sd of [-1,1])box(x0+len/2,1.7,sd*1.66,len,.35,.04,stripe,{nocol:true});
    for(let i=0;i<3;i++)box(x0+3+i*(len-6)/2,0,0,1.6,.5,.9,dark)};
  car(-22,14);car(8,14);
  // colunas
  for(let x=-40;x<=40;x+=10)for(const sd of [-1,1])cylCol(x,P,sd*12.6,.55,C-P,wallM,12);
  for(const [x,sd] of [[-36,-1],[-12,-1],[2,-1],[30,-1],[-34,1],[-4,1],[10,1],[36,1]]){box(x,P,sd*8.6,2.4,.5,.6,green);box(x,P+.5,sd*8.6,2.4,.12,.6,dark,{nocol:true})}
  // mezanino norte: bancos e quiosques; sul: bilheteria (local B)
  for(const x of [-34,-18,4,20,34])box(x,C,-21,2.6,1.2,1.4,dark);
  for(const x of [-28,-10,28])box(x,C,-24,1,2.2,3,green);
  box(30,C,22,6,2.4,2,wallM);box(30,C+2.4,22,6.4,.2,2.4,yel,{nocol:true});for(const x of [22,24,26])box(x,C,17,.3,1.1,1.6,rail);
  for(const x of [-30,-22,-6,6,16])box(x,C,20,1.2,1.1,3,dark);
  // paredes, teto e luzes
  for(const sd of [-1,1]){box(0,0,sd*26.3,X*2+1,12,.6,wallM);box(sd*44.3,0,0,.6,12,Z*2,wallM)}
  box(0,11.5,0,X*2,.4,Z*2,M(0x3a4048,{roughness:1}));
  for(let x=-40;x<=40;x+=8){box(x,10.9,-9,4,.1,.4,Basic(0xfff3c4),{nocol:true});box(x,10.9,9,4,.1,.4,Basic(0xfff3c4),{nocol:true});box(x,10.9,-20,3,.1,.3,Basic(0xfff3c4),{nocol:true});box(x,10.9,20,3,.1,.3,Basic(0xfff3c4),{nocol:true})}
  for(const sd of [-1,1]){const sg=new T.Mesh(boxGeo(6,1,.1),Basic(0x1e5aa8));sg.position.set(sd*30,8.5,-26);world.add(sg)}
  for(const s_ of [-1,1]){const pad=new T.Mesh(new T.PlaneGeometry(8,10),Basic(TEAMC[s_<0?0:1],{transparent:true,opacity:.2,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.set(s_*39,C+.03,-20);world.add(pad);const p2=pad.clone();p2.position.z=20;world.add(p2)}
  TSPAWNS=[[[-41,C,-20],[-41,C,20],[-38,C,-22],[-38,C,22],[-41,P,-9],[-41,P,9],[-38,C,-18]].map(([x,y,z])=>({x,y,z})),[[41,C,-20],[41,C,20],[38,C,-22],[38,C,22],[41,P,-9],[41,P,9],[38,C,18]].map(([x,y,z])=>({x,y,z}))];
  SPAWNS=TSPAWNS[0].concat(TSPAWNS[1],[[-15,0,0],[15,0,0],[0,C,-20],[0,C,20],[-20,P,-9],[20,P,9],[0,P,-9],[0,P,9],[-30,0,0],[30,0,0]].map(([x,y,z])=>({x,y,z})));
  if(!G.inf)for(const [x,y,z] of [[-30,0,0],[30,0,0],[0,C,-22],[0,C,22],[-10,P,-12],[10,P,12]])addPick(x,y,z,20);
  buildNav();
}

/* ----- castelo (mapa grande) ----- */
function buildCastle(){
  clearWorld();mapName='castelo';BOUNDS={x:46,z:32};amb.intensity=.3;hemi.intensity=1;
  scene.background=new T.Color(0x9fb8d0);scene.fog=new T.Fog(0x9fb8d0,60,180);
  const grass=M(0x6f9a4e,{roughness:1}),stone=M(0x9a958c,{roughness:.95}),stone2=M(0x7d786f,{roughness:.95}),wood=M(0x7a4e2e,{roughness:.85}),roofM=M(0x3a4a6a,{roughness:.8}),
    path=M(0xb3a27a,{roughness:1}),water=M(0x3a7fa0,{roughness:.15,transparent:true,opacity:.85}),banner1=Basic(TEAMC[0]),banner2=Basic(TEAMC[1]);
  box(0,-1,0,96,1,68,grass);{const o=new T.Mesh(new T.PlaneGeometry(500,500),grass);o.rotation.x=-Math.PI/2;o.position.y=-.05;world.add(o)}
  for(const sd of [-1,1]){box(0,0,sd*32.4,93,5,.8,stone2);box(sd*46.4,0,0,.8,5,65,stone2)}
  for(let i=0;i<20;i++){pine(-44+i*4.6,34.5,rnd(6,9));pine(-44+i*4.6,-34.5,rnd(6,9))}
  // fosso em volta do castelo (água rasa, deixa lento)
  const MX=24,MZ=20;WATER=[{x1:-MX,x2:MX,z1:-MZ,z2:-MZ+3.6},{x1:-MX,x2:MX,z1:MZ-3.6,z2:MZ},{x1:-MX,x2:-MX+3.6,z1:-MZ,z2:MZ},{x1:MX-3.6,x2:MX,z1:-MZ,z2:MZ}];
  for(const r of WATER){const w=new T.Mesh(new T.PlaneGeometry(r.x2-r.x1,r.z2-r.z1),water);w.rotation.x=-Math.PI/2;w.position.set((r.x1+r.x2)/2,.06,(r.z1+r.z2)/2);world.add(w)}
  // muralhas com caminho em cima (y=5)
  const W1=19.6,Z1=15.6,H=5;
  wallX(-W1,W1,-Z1,0,H,1.2,stone,[[-8.5,-6,2.6]]);wallX(-W1,W1,Z1,0,H,1.2,stone,[[5,9,3.2]]);wallZ(-Z1,Z1,-W1,0,H,1.2,stone,[[-2,2,3.6]]);wallZ(-Z1,Z1,W1,0,H,1.2,stone,[[-2,2,3.6]]);
  for(const [x1,x2,z] of [[-W1,W1,-Z1],[-W1,W1,Z1]])for(let x=x1+.6;x<x2;x+=1.6)box(x,H,z+(z<0?-.4:.4),.7,.8,.4,stone,{nocol:true});
  for(const [z1,z2,x] of [[-Z1,Z1,-W1],[-Z1,Z1,W1]])for(let z=z1+.6;z<z2;z+=1.6)box(x+(x<0?-.4:.4),H,z,.4,.8,.7,stone,{nocol:true});
  for(const sd of [-1,1]){box(0,H,sd*(Z1+.9),2*W1+2.4,1.1,.3,stone);box(sd*(W1+.9),H,0,.3,1.1,2*Z1+2.4,stone)}
  // torres nos cantos
  for(const [x,z] of [[-W1,-Z1],[W1,-Z1],[-W1,Z1],[W1,Z1]]){box(x,0,z,4,7,4,stone2);const r=new T.Mesh(new T.ConeGeometry(3,3,4),roofM);r.rotation.y=Math.PI/4;r.position.set(x,8.5,z);world.add(r)}
  // escadas para subir na muralha (por dentro)
  steps(-W1+2,-Z1+1.4,'x',1,0,0,16,.3,.5,1.6,stone2);steps(W1-2,Z1-1.4,'x',-1,0,0,16,.3,.5,1.6,stone2);
  steps(W1-1.4,-Z1+2,'z',1,0,0,16,.3,.5,1.6,stone2);steps(-W1+1.4,Z1-2,'z',-1,0,0,16,.3,.5,1.6,stone2);
  // pontes sobre o fosso
  for(const [x,z,w,d] of [[-MX+1.8,0,4.4,5],[MX-1.8,0,4.4,5],[-7.2,-MZ+1.8,4,4.4],[7,MZ-1.8,5,4.4]]){box(x,0,z,w,.25,d,wood)}
  // torre do meio (3 andares)
  const KX=5,KZ=5;wallX(-KX,KX,-KZ,0,12,.6,stone2,[[-1.2,1.2,3]]);wallX(-KX,KX,KZ,0,12,.6,stone2,[[-1.2,1.2,3]]);wallZ(-KZ,KZ,-KX,0,12,.6,stone2,[[-1.2,1.2,3]]);wallZ(-KZ,KZ,KX,0,12,.6,stone2,[]);
  slab(-KX,KX,-KZ,KZ,4,.3,wood,[{x1:2,x2:4.7,z1:-4.7,z2:2}]);steps(3.35,1.6,'z',-1,0,0,13,.3,.5,2.3,stone2);
  for(const [x,z] of [[-3,-3],[-3,3]])box(x,4,z,1.6,1,1.2,wood);box(0,0,0,2,1.1,1.2,wood);box(-3.5,0,-3.5,1,2,1,wood);
  for(const [x,z] of [[0,-5.3],[0,5.3],[-5.3,0]]){const w=new T.Mesh(boxGeo(1,1.4,.1),Basic(0x1a1a20));w.position.set(x,6,z);if(Math.abs(x)>1)w.rotation.y=Math.PI/2;world.add(w)}
  {const r=new T.Mesh(new T.ConeGeometry(7.4,4,4),roofM);r.rotation.y=Math.PI/4;r.position.set(0,14,0);world.add(r)}
  // pátio: poço, barracas, arsenal (local B no nordeste)
  cylCol(-11,0,8,1.2,1,stone,14);
  for(const [x,z,c] of [[-12,-9,0xc0392b],[-6,10,0x2e86c1],[8,10,0x27ae60]]){box(x,0,z,3,1,1.4,wood);const t=new T.Mesh(new T.ConeGeometry(2.2,1.2,4),M(c));t.rotation.y=Math.PI/4;t.position.set(x,2.6,z);world.add(t);for(const sd of [-1,1])box(x+sd*1.3,0,z,.15,2.1,.15,wood,{nocol:true})}
  wallX(10,17.8,-8,0,3.2,.3,stone2,[[12.5,14.5]]);wallZ(-14.4,-8,10,0,3.2,.3,stone2,[[-12,-10]]);box(14,3.2,-11.2,8.2,.25,6.8,roofM);
  for(const [x,z] of [[16,-13],[12,-13.4]])box(x,0,z,1.6,1.4,.8,wood);box(16.6,0,-9.6,.8,1.8,1.4,wood);
  // bandeiras
  for(const [x,z,m] of [[-W1-.7,-6,banner1],[-W1-.7,6,banner1],[W1+.7,-6,banner2],[W1+.7,6,banner2]]){const b=new T.Mesh(boxGeo(.05,2.4,1.4),m);b.position.set(x,3.4,z);world.add(b)}
  // vila do ataque (oeste) e acampamento da defesa (leste, dentro do castelo)
  const hut=(x,z)=>{wallX(x-3,x+3,z-2.5,0,2.6,.25,wood,[[x-.8,x+.8]]);wallX(x-3,x+3,z+2.5,0,2.6,.25,wood,[]);wallZ(z-2.5,z+2.5,x-3,0,2.6,.25,wood,[]);wallZ(z-2.5,z+2.5,x+3,0,2.6,.25,wood,[[z-.8,z+.8]]);box(x,2.6,z,6.6,.25,5.6,roofM)};
  hut(-34,-18);hut(-34,18);hut(-28,-26);hut(-28,26);
  for(const [x,z] of [[-30,-6],[-30,6],[-38,0],[30,-26],[30,26],[36,-10],[36,10]])propBox(ENV+'Crate.gltf',x,0,z,1.3,1.3,1.3);
  for(const [x,z] of [[30,0],[38,-22],[38,22],[-26,0]])box(x,0,z,1.2,1.2,3,stone2);
  {const p_=new T.Mesh(new T.PlaneGeometry(92,3),path);p_.rotation.x=-Math.PI/2;p_.position.set(0,.03,0);world.add(p_)}
  TSPAWNS=[[[-42,-6],[-42,0],[-42,6],[-38,-8],[-38,8],[-40,-3],[-40,3]].map(([x,z])=>({x,y:0,z})),[[15,-3],[15,3],[16,10],[12,-4],[12,4],[16,6],[8,-12]].map(([x,z])=>({x,y:0,z}))];
  SPAWNS=[[-42,0],[-38,-8],[-38,8],[40,0],[38,-12],[38,12],[0,-26],[0,26],[-12,-9],[8,10],[-8,0],[14,-11],[-28,-12],[-28,12],[30,-18],[30,18]].map(([x,z])=>({x,y:0,z})).concat([{x:0,y:4,z:-3},{x:-10,y:5,z:-Z1-.9+.9}]);
  if(!G.inf)for(const [x,y,z] of [[-11,0,10],[0,4,2],[14,0,-12],[-30,0,0],[30,0,0],[0,0,-26]])addPick(x,y,z,20);
  buildNav();
}

/* ----- mapa feito no editor ----- */
const EDN=40,EDC=1.5,EDH={1:4,2:1.2,3:1.4,4:2.4};
const edPos=i=>({x:-30+(i%EDN+.5)*EDC,y:0,z:-30+(Math.floor(i/EDN)+.5)*EDC});
function cleanCustom(c){
  if(!c||typeof c.g!=='string'||!/^[0-4]{1600}$/.test(c.g))return null;
  return {name:str(c.name,20)||'Meu mapa',g:c.g,sp:Array.isArray(c.sp)?c.sp.slice(0,16).filter(Array.isArray).map(q=>[num(q[0],0,1599)|0,q[1]==='b'?'b':'r']):[],a:Number.isFinite(+c.a)?num(c.a,-1,1599)|0:-1,b:Number.isFinite(+c.b)?num(c.b,-1,1599)|0:-1};
}
function buildCustom(c){
  clearWorld();mapName='custom';BOUNDS={x:30,z:30};amb.intensity=.4;hemi.intensity=1.05;
  scene.background=new T.Color(0x9ec9e0);scene.fog=new T.Fog(0x9ec9e0,60,170);
  c=cleanCustom(c)||{g:'0'.repeat(1600),sp:[],a:-1,b:-1};
  const mats={1:M(0xc9ced2,{roughness:.85}),2:M(0x8fa3a8,{roughness:.85}),4:M(0x5f86a8,{roughness:.8})},edge=new T.LineBasicMaterial({color:0x22313a,transparent:true,opacity:.5});
  box(0,-1,0,64,1,64,M(0x7a8f6a,{roughness:1}));
  {const gh=new T.GridHelper(60,40,0x5d7050,0x5d7050);gh.position.y=.01;gh.material.transparent=true;gh.material.opacity=.35;world.add(gh)}
  const out=new T.Mesh(new T.PlaneGeometry(400,400),M(0x6a7f5a,{roughness:1}));out.rotation.x=-Math.PI/2;out.position.y=-.05;world.add(out);
  for(const sd of [-1,1]){box(0,0,sd*30.4,61.6,5,.8,mats[1]);box(sd*30.4,0,0,.8,5,60,mats[1])}
  const g=c.g.split('').map(Number);
  for(let z=0;z<EDN;z++){let x=0;while(x<EDN){const t=g[z*EDN+x];if(!t){x++;continue}let e=x;while(e+1<EDN&&g[z*EDN+e+1]===t)e++;
    const w=(e-x+1)*EDC,cx=-30+x*EDC+w/2,cz=-30+(z+.5)*EDC;
    if(t===3){for(let k=x;k<=e;k++)propBox(ENV+'Crate.gltf',-30+(k+.5)*EDC,0,cz,1.4,1.4,1.4)}else box(cx,0,cz,w,EDH[t],EDC,mats[t],{edges:true,edgeMat:edge});x=e+1}}
  const free=i=>g[i]===0;
  let red=c.sp.filter(q=>q[1]==='r'&&free(q[0])).map(q=>edPos(q[0])),blue=c.sp.filter(q=>q[1]==='b'&&free(q[0])).map(q=>edPos(q[0]));
  if(!red.length)red=[-6,-3,0,3,6].map(z=>({x:-26,y:0,z}));if(!blue.length)blue=[-6,-3,0,3,6].map(z=>({x:26,y:0,z}));
  TSPAWNS=[red,blue];const extra=[];for(const [x,z] of [[-14,-14],[14,14],[-14,14],[14,-14],[0,-20],[0,20],[0,0]]){const i=Math.floor((z+30)/EDC)*EDN+Math.floor((x+30)/EDC);if(free(i))extra.push({x,y:0,z})}
  SPAWNS=red.concat(blue,extra);
  const cen=L=>({x:L.reduce((a,q)=>a+q.x,0)/L.length,y:0,z:L.reduce((a,q)=>a+q.z,0)/L.length});
  const A=c.a>=0?edPos(c.a):{x:10,y:0,z:-12},B=c.b>=0?edPos(c.b):{x:10,y:0,z:12};
  MAPOBJ.custom={flags:[cen(red),cen(blue)],dom:[Object.assign({n:'A'},A),{x:0,y:0,z:0,n:'B'},Object.assign({n:'C'},B)],sites:[Object.assign({n:'A',r:4},A),Object.assign({n:'B',r:4},B)]};
  for(const q of [A,B]){const r=new T.Mesh(new T.RingGeometry(1.2,1.5,24),Basic(0xffbf3c,{transparent:true,opacity:.4,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.set(q.x,.04,q.z);world.add(r)}
  if(!G.inf)for(const q of extra.slice(0,4))addPick(q.x,0,q.z,20);
  buildNav();
}

/* ----- veículos (jipe, jipe lunar, bote) ----- */
function addVehicle(kind,x,y,z,yaw){
  const g=new T.Group(),boat=kind==='bote';
  if(boat){const hull=new T.Mesh(boxGeo(1.9,.6,4.2),M(0xd8d2c4,{roughness:.6}));hull.position.y=.2;g.add(hull);const tip=new T.Mesh(new T.ConeGeometry(.95,1.2,4),M(0xd8d2c4));tip.rotation.set(-Math.PI/2,Math.PI/4,0);tip.scale.set(1,1,.45);tip.position.set(0,.25,-2.6);g.add(tip);
    const st=new T.Mesh(boxGeo(1.7,.15,.9),M(0x3a6a8a));st.position.set(0,.55,.6);g.add(st);const mo=new T.Mesh(boxGeo(.5,.7,.5),M(0x2b2f36));mo.position.set(0,.6,2.2);g.add(mo)}
  else{const col=kind==='rover'?0xff7a2a:0x4a6a3a,body=new T.Mesh(boxGeo(2.1,.8,3.8),M(col,{roughness:.6}));body.position.y=.85;g.add(body);
    const cab=new T.Mesh(boxGeo(1.9,.6,1.6),M(0x8fd3ff,{transparent:true,opacity:.45,roughness:.1}));cab.position.set(0,1.55,.2);g.add(cab);
    const bar=new T.Mesh(boxGeo(2,.12,.12),M(0x2b2f36,{metalness:.5}));bar.position.set(0,1.9,.2);g.add(bar);
    g.userData.wh=[];for(const [wx,wz] of [[-1.1,-1.2],[1.1,-1.2],[-1.1,1.2],[1.1,1.2]]){const w=new T.Mesh(new T.CylinderGeometry(.45,.45,.35,12),M(0x1d1f24,{roughness:.9}));w.rotation.z=Math.PI/2;w.position.set(wx,.45,wz);g.add(w);g.userData.wh.push(w)}
    const lt=new T.Mesh(boxGeo(1.6,.12,.05),Basic(0xfff3c4));lt.position.set(0,.95,-1.92);g.add(lt)}
  g.position.set(x,y,z);g.rotation.y=yaw||0;world.add(g);
  const v={i:VEH.length,kind,g,boat,x,y,z,yaw:yaw||0,spd:0,drv:'',pas:'',home:{x,y,z,yaw:yaw||0},nt:{x,y,z,yaw:yaw||0},last:0,net:0};VEH.push(v);return v;
}
const VNAME={jipe:'jipe',rover:'jipe lunar',bote:'bote'};
function nearVeh(f){let b=null,bd=3.2;for(const v of VEH){const d=Math.hypot(v.x-f.pos.x,v.z-f.pos.z);if(d<bd&&Math.abs(v.y-f.pos.y)<2.5&&(!v.drv||!v.pas)){bd=d;b=v}}return b}
function vehLabel(f){if(f.veh)return 'Sair';const v=nearVeh(f);if(!v)return null;return !v.drv?'Dirigir':'Entrar'}
function seatPos(v,seat){const sy=Math.sin(v.yaw),cy=Math.cos(v.yaw),off=seat==='d'?{x:-.45,z:.1}:{x:.45,z:.9};return {x:v.x+cy*off.x+sy*off.z,y:v.y+(v.boat?.5:.75),z:v.z-sy*off.x+cy*off.z}}
function enterVeh(f,v){if(f.zombie||f.veh)return;const seat=!v.drv?'d':!v.pas?'p':null;if(!seat)return;if(seat==='d')v.drv=f.id;else v.pas=f.id;f.veh=v;f.seat=seat;f.stance=1;f.zoom=false;
  if(f===me){sub(seat==='d'?'Use o controle para dirigir. Ação para sair.':'Você está na garupa: pode atirar!',2);if(seat==='d')me.yaw=v.yaw}vehNet(v)}
function exitVeh(f){const v=f.veh;if(!v)return;if(v.drv===f.id)v.drv='';if(v.pas===f.id)v.pas='';f.veh=null;f.seat='';f.stance=0;
  const sy=Math.sin(v.yaw),cy=Math.cos(v.yaw);let x=v.x-cy*2,z=v.z+sy*2;let y=groundAt(x,z,v.y+1.5,.3);if(y<-50||blockedAt(x,z,y,.4)){x=v.x+cy*2;z=v.z-sy*2;y=groundAt(x,z,v.y+1.5,.3)}if(y<-50)y=v.y;f.pos.set(x,y+.02,z);f.vy=0;vehNet(v)}
function vehMove(v,dt,thr,steer){
  const maxF=v.boat?11:v.kind==='rover'?12:15,acc=v.boat?7:10;
  v.spd+=thr*acc*dt;v.spd*=Math.pow(v.boat?.55:.5,dt);v.spd=clamp(v.spd,-6,maxF);if(!thr&&Math.abs(v.spd)<.3)v.spd=0;
  if(Math.abs(v.spd)>.4)v.yaw-=steer*dt*1.9*Math.sign(v.spd)*Math.min(1,Math.abs(v.spd)/4);
  const fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw),nx=v.x+fx*v.spd*dt,nz=v.z+fz*v.spd*dt;
  if(v.boat){const W_=WATER[0];if(W_&&nx>W_.x1+1&&nx<W_.x2-1&&nz>W_.z1+2&&nz<W_.z2-2&&!blockedAt(nx,nz,.2,.9)){v.x=nx;v.z=nz}else v.spd*=-.3;v.y=WATERM?WATERM.position.y:.55}
  else{const g=groundAt(nx,nz,v.y+.5,.9);if(g>-50&&g<=v.y+.5&&!blockedAt(nx,nz,g,1.1)){v.x=nx;v.z=nz;v.y+=(g-v.y)*Math.min(1,dt*12)}else{v.spd*=-.35}}
  v.x=clamp(v.x,-BOUNDS.x+1,BOUNDS.x-1);v.z=clamp(v.z,-BOUNDS.z+1,BOUNDS.z-1);
  // atropelar
  const drv=fighterById(v.drv);if(Math.abs(v.spd)>6&&drv)for(const f of fighters){if(!f.alive||f.veh||!enemyOf(drv,f))continue;if(Math.hypot(f.pos.x-v.x,f.pos.z-v.z)<1.9&&Math.abs(f.pos.y-v.y)<1.5&&(f.runT||0)<time){f.runT=time+1;damageFighter(f,70,drv,false,new T.Vector3(f.pos.x,f.pos.y+1,f.pos.z),'veh')}}
}
function vehTick(dt){
  for(const v of VEH){
    const mine=v.drv===me.id||(!v.drv&&isAuthority()&&v.spd!==0);
    if(!mine&&v.drv&&time-v.last<1.5){v.x+=(v.nt.x-v.x)*Math.min(1,dt*10);v.y+=(v.nt.y-v.y)*Math.min(1,dt*10);v.z+=(v.nt.z-v.z)*Math.min(1,dt*10);let dy=v.nt.yaw-v.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));v.yaw+=dy*Math.min(1,dt*10)}
    else if(v.drv!==me.id&&!v.drv)vehMove(v,dt,0,0);
    for(const id of [v.drv,v.pas]){if(!id)continue;const f=fighterById(id);if(!f||!f.alive){if(v.drv===id)v.drv='';if(v.pas===id)v.pas='';if(f){f.veh=null;f.stance=0}continue}if(f.kind!=='remote'){const sp=seatPos(v,v.drv===id?'d':'p');f.pos.set(sp.x,sp.y,sp.z);f.veh=v;f.vy=0;f.ground=true}}
    v.g.position.set(v.x,v.y,v.z);v.g.rotation.y=v.yaw;if(v.g.userData.wh)for(const w of v.g.userData.wh)w.rotation.x+=v.spd*dt*2;
    if(v.boat&&Math.abs(v.spd)>2&&Math.random()<dt*20)burst(new T.Vector3(v.x+Math.sin(v.yaw)*2,v.y+.2,v.z+Math.cos(v.yaw)*2),0xdff4ff,1,2);
    if(mode==='mp'&&(v.drv===me.id||(!v.drv&&NET.host&&v.spd))){v.net-=dt;if(v.net<=0)vehNet(v)}
  }
}
function vehNet(v){v.net=1/15;if(mode==='mp')netSend({t:'veh',i:v.i,x:+v.x.toFixed(2),y:+v.y.toFixed(2),z:+v.z.toFixed(2),yw:+v.yaw.toFixed(3),sp:+v.spd.toFixed(2),d:v.drv,p:v.pas})}

/* ----- eventos dos mapas ----- */
const MAPEV={fazenda:'tempestade',metro:'apagao',castelo:'tempestade',neve:'nevasca',shopping:'apagao',predio:'apagao',lua:'meteoros',represa:'comporta',navio:'tempestade',praia:'tempestade'};
const EVN={nevasca:['Nevasca!','A neve fecha a visão por um tempo'],apagao:['Apagão!','As luzes apagaram'],meteoros:['Chuva de meteoros!','Saia do lugar marcado de vermelho'],comporta:['A comporta abriu!','O rio subiu e fica mais lento'],tempestade:['Tempestade!','Chuva forte e relâmpagos']};
const EV={k:'',t:0,next:70,pts:null,met:0,f0:null};
const ENVF={id:'env',name:'Meteoro',team:-2,kind:'env',pos:new T.Vector3()};
function evReset(){if(EV.k)evEnd();EV.next=rnd(60,90)}
function evStart(k){
  if(EV.k)evEnd();EV.k=k;EV.t=k==='meteoros'?18:24;EV.f0={near:scene.fog?scene.fog.near:0,far:scene.fog?scene.fog.far:0,fc:scene.fog?scene.fog.color.getHex():0,bg:scene.background.getHex(),hemi:hemi.intensity,amb:amb.intensity};
  banner(EVN[k][0],EVN[k][1],3);say(EVN[k][0]);
  if(k==='nevasca'||k==='tempestade'){const n=k==='nevasca'?900:700,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=rnd(-25,25);a[i*3+1]=rnd(0,18);a[i*3+2]=rnd(-25,25)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));EV.pts=new T.Points(g,new T.PointsMaterial({color:k==='nevasca'?0xffffff:0x9fc4e0,size:k==='nevasca'?.16:.07,transparent:true,opacity:.85}));scene.add(EV.pts)}
}
function evEnd(){
  const f0=EV.f0;if(f0){if(scene.fog){scene.fog.near=f0.near;scene.fog.far=f0.far;scene.fog.color.setHex(f0.fc)}scene.background.setHex(f0.bg);hemi.intensity=f0.hemi;amb.intensity=f0.amb}
  if(EV.pts){scene.remove(EV.pts);EV.pts.geometry.dispose();EV.pts=null}
  if(EV.k==='comporta'&&WATERM)WATERM.position.y=.55;
  EV.k='';EV.f0=null;
}
function evTick(dt){
  if(!mode||mode==='training'||LOBBY||G.mode==='coop')return;const k=MAPEV[mapName];if(!k)return;
  if(isAuthority()&&!EV.k&&prepT<=0&&!matchOver){EV.next-=dt;if(EV.next<=0){EV.next=rnd(80,120);evStart(k);if(mode==='mp')broadcast({t:'ev',k,on:1})}}
  if(!EV.k)return;EV.t-=dt;const f0=EV.f0,k_=Math.min(1,(EV.k==='meteoros'?18:24)-EV.t,EV.t)/1;
  const ramp=clamp(Math.min(((EV.k==='meteoros'?18:24)-EV.t)/2,EV.t/2),0,1);
  if(EV.k==='nevasca'&&scene.fog){scene.fog.far=f0.far+(26-f0.far)*ramp;scene.fog.near=f0.near+(4-f0.near)*ramp;scene.fog.color.setHex(0xe8eef4);scene.background.setHex(0xe8eef4)}
  if(EV.k==='tempestade'&&scene.fog){scene.fog.far=f0.far+(55-f0.far)*ramp;scene.fog.color.setHex(0x4a5864);scene.background.setHex(0x4a5864);hemi.intensity=f0.hemi*(1-.5*ramp);if(Math.random()<dt*.25){hemi.intensity=2.5;setTimeout(()=>noise(1.2,.35,'lowpass',160),300)}}
  if(EV.k==='apagao'){hemi.intensity=f0.hemi*(1-.85*ramp);amb.intensity=f0.amb*(1-.9*ramp);if(scene.fog){scene.fog.color.setHex(0x0a0c10)}scene.background.setHex(ramp>.5?0x0a0c10:f0.bg)}
  if(EV.k==='comporta'&&WATERM){WATERM.position.y=.55+.8*ramp}
  if(EV.pts){const a=EV.pts.geometry.attributes.position.array,sp=EV.k==='nevasca'?3:22,cx=camera.position.x,cz=camera.position.z;
    for(let i=0;i<a.length;i+=3){a[i+1]-=sp*dt;if(EV.k==='nevasca')a[i]+=dt*2.5;if(a[i+1]<camera.position.y-8){a[i+1]=camera.position.y+12;a[i]=cx+rnd(-25,25);a[i+2]=cz+rnd(-25,25)}}
    EV.pts.geometry.attributes.position.needsUpdate=true}
  if(EV.k==='meteoros'&&isAuthority()&&NAV){EV.met-=dt;if(EV.met<=0){EV.met=rnd(.5,1.1);const n=pick(NAV.mainNodes);if(!SPAWNS.some(q=>Math.hypot(q.x-n.x,q.z-n.z)<7)){meteor({x:n.x,y:n.y,z:n.z},true);if(mode==='mp')broadcast({t:'met',p:[n.x,n.y,n.z]})}}}
  if(EV.t<=0&&(isAuthority()||EV.t<-4)){evEnd();if(isAuthority()&&mode==='mp')broadcast({t:'ev',on:0})}
}
function meteor(p,auth){
  const ring=new T.Mesh(new T.RingGeometry(2.6,3.1,32),Basic(0xff3a2a,{transparent:true,opacity:.75,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(p.x,p.y+.07,p.z);scene.add(ring);
  const m=new T.Mesh(new T.SphereGeometry(.6,10,8),Basic(0xffb04a));m.position.set(p.x+8,p.y+40,p.z-6);scene.add(m);const t0=performance.now();
  const fall=()=>{const k=(performance.now()-t0)/1300;if(k<1&&mode){m.position.set(p.x+8*(1-k),p.y+40*(1-k),p.z-6*(1-k));burst(m.position.clone(),0xff7a1a,1,1);requestAnimationFrame(fall)}
    else{scene.remove(m);scene.remove(ring);if(mode)explode(new T.Vector3(p.x,p.y+.3,p.z),auth?ENVF:null,{dmg:90,r:3.2})}};requestAnimationFrame(fall);
}

/* ----- navegação dos bots ----- */
function buildNavInter(){
  const doors=INTER.filter(i=>i.kind==='door');
  for(const d of doors){const i=boxes.indexOf(d.col);if(i>=0)boxes.splice(i,1)}
  buildNav();
  for(const d of doors)boxes.push(d.col);
  for(const n of NAV.nodes)for(const d of doors){const c=d.col;if(n.x>c.minX-.6&&n.x<c.maxX+.6&&n.z>c.minZ-.6&&n.z<c.maxZ+.6&&Math.abs(n.y-d.y)<.5)n.gate=d}
  for(const t of INTER.filter(i=>i.kind==='trap')){
    const up=nearestNode({x:t.x,y:t.y,z:t.z}),dn=nearestNode({x:t.x,y:t.y-4,z:t.z});
    if(up&&dn&&up.y>dn.y+2){up.drop=dn.i;up.trap=t}
  }
}
function canWalk(a,b){
  const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.3);let h=a.y;
  for(let i=1;i<=n;i++){const x=a.x+dx*i/n,z=a.z+dz*i/n,g=groundAt(x,z,h,.12);if(g<h-.35||blockedAt(x,z,g,.3))return false;h=g}
  return Math.abs(h-b.y)<.35;
}
function autoHealth(n){
  // caixas de vida em pontos fixos do mapa (iguais em todos os aparelhos)
  if(!NAV)return;const L=NAV.mainNodes.filter(q=>!blockedAt(q.x,q.z,q.y,1.1)&&!SPAWNS.some(sp=>Math.hypot(sp.x-q.x,sp.z-q.z)<6&&Math.abs(sp.y-q.y)<2));if(!L.length)return;
  for(let i=0;i<n;i++){const q=L[Math.floor((i+.5)/n*L.length)];addPick(q.x,q.y,q.z,25,'hp')}
}
function buildNav(){
  const st=1.0,OFF=.17,nodes=[],grid=new Map();
  const nx=Math.floor(2*BOUNDS.x/st),nz=Math.floor(2*BOUNDS.z/st);
  for(let ix=0;ix<=nx;ix++)for(let iz=0;iz<=nz;iz++){
    const x=-BOUNDS.x+OFF+ix*st,z=-BOUNDS.z+OFF+iz*st,tops=new Set();
    for(const b of boxes)if(x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ&&b.maxY>-.5&&b.maxY<11)tops.add(Math.round(b.maxY*1000)/1000);
    for(const y of tops){if(blockedAt(x,z,y,.3))continue;const n={x,y,z,ix,iz,nb:[],i:nodes.length,c:-1};nodes.push(n);const k=ix+','+iz;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(n)}
  }
  for(const n of nodes)for(const [dx,dz] of [[1,0],[0,1],[1,1],[1,-1]]){const l=grid.get((n.ix+dx)+','+(n.iz+dz));if(!l)continue;for(const m of l){if(Math.abs(m.y-n.y)>1.1)continue;if(canWalk(n,m)&&canWalk(m,n)){n.nb.push(m.i);m.nb.push(n.i)}}}
  let best=-1,bestN=0,c=0;
  for(const n of nodes){if(n.c>=0)continue;const q=[n];n.c=c;let k=0;while(q.length){const a=q.pop();k++;for(const j of a.nb){const m=nodes[j];if(m.c<0){m.c=c;q.push(m)}}}if(k>bestN){bestN=k;best=c}c++}
  NAV={nodes,grid,st,main:best,mainNodes:nodes.filter(n=>n.c===best)};
}
function nearestNode(p){
  if(!NAV)return null;const ix=Math.round((p.x+BOUNDS.x-.17)/NAV.st),iz=Math.round((p.z+BOUNDS.z-.17)/NAV.st);let best=null,bd=1e9;
  for(let r=0;r<=3&&!best;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const l=NAV.grid.get((ix+a)+','+(iz+b));if(!l)continue;for(const n of l){if(n.c!==NAV.main)continue;const d=(n.x-p.x)**2+(n.z-p.z)**2+((n.y-p.y)*3)**2;if(d<bd){bd=d;best=n}}}
  return best;
}
function astar(s,g){
  if(!s||!g)return null;if(s===g)return [g];
  const N=NAV.nodes,came=new Map(),gs=new Map([[s.i,0]]),closed=new Set();
  const H=n=>Math.hypot(n.x-g.x,(n.y-g.y)*2,n.z-g.z);
  const hp=[[H(s),s.i]];
  const push=e=>{hp.push(e);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(hp[p][0]<=hp[i][0])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p}};
  const pop=()=>{const top=hp[0],last=hp.pop();if(hp.length){hp[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hp.length&&hp[l][0]<hp[m][0])m=l;if(r<hp.length&&hp[r][0]<hp[m][0])m=r;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];i=m}}return top};
  let it=0;
  while(hp.length&&it++<12000){
    const cur=pop()[1];if(closed.has(cur))continue;
    if(cur===g.i){const path=[N[cur]];let k=cur;while(came.has(k)){k=came.get(k);path.unshift(N[k])}return path}
    closed.add(cur);const a=N[cur];
    const nbs=a.drop!=null?a.nb.concat([a.drop]):a.nb;
    for(const j of nbs){if(closed.has(j))continue;const b=N[j],t=gs.get(cur)+Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
      if(t<(gs.has(j)?gs.get(j):1e9)){came.set(j,cur);gs.set(j,t);push([t+H(b),j])}}
  }
  return null;
}

/* =================== personagens =================== */
const QB={armR:'UpperArmR',armL:'UpperArmL',lowR:'LowerArmR',lowL:'LowerArmL'};
const TS_A={idle:'Idle',walk:'Walk',run:'Run',jump:'Jump',death:'Death',duck:'Duck',atk:'Punch',throw:'Punch'};
const KB={armR:'arm-right',armL:'arm-left'},KA={idle:'idle',walk:'walk',run:'sprint',jump:'jump',death:'die',duck:'crouch',atk:'attack-melee-right',throw:'pick-up'};
const TS_GUNS=['AK','GrenadeLauncher','Knife_1','Knife_2','Pistol','Revolver','Revolver_Small','RocketLauncher','ShortCannon','Shotgun','Shovel','SMG','Sniper','Sniper_2'];
const ts=(name,f)=>({name,kind:'gltf',file:'models/toonshooter/characters/'+f+'.gltf',height:1.95,turn:Math.PI,bones:QB,anim:TS_A,hide:TS_GUNS});
const kn=(name,f)=>({name,kind:'gltf',file:'models/kenney/mini-characters/character-'+f+'.glb',height:1.85,turn:Math.PI,bones:KB,anim:KA,armDown:true});
const CHARS={
  ninja:{name:'Ninja',kind:'proc',color:0x3d434d},
  soldado:ts('Soldado','Character_Soldier'),
  mercenario:ts('Mercenário','Character_Enemy'),
  hazmat:ts('Hazmat','Character_Hazmat'),
  recruta:kn('Recruta','soldier'),
  cavaleiro:kn('Cavaleiro','knight'),
  alien:kn('Alien','alien'),
  zumbi:kn('Zumbi','zombie'),
  robozinho:kn('Robozinho','robot'),
  operario:kn('Operário','worker'),
  ana:kn('Ana','female-a'),
  leo:kn('Léo','male-b'),
  agente:{name:'Agente',kind:'proc',color:0x6a2a2a,visor:0xffbf3c},
  robo:{name:'Robô',kind:'gltf',file:'models/robot.glb',height:1.95,turn:Math.PI,bones:QB,anim:{idle:'Idle',walk:'Walking',run:'Running',jump:'Jump',death:'Death'}}
};
const CHAR_IDS=Object.keys(CHARS);
if(!CHARS[S.char])S.char='ninja';
const gltfLoader=T.GLTFLoader?new T.GLTFLoader():null;
function ensureChar(id){
  const C=CHARS[id];if(!C||C.kind!=='gltf'||!gltfLoader||C.loading)return;C.loading=true;
  gltfLoader.load(C.file,g=>{C.src=g;const bb=new T.Box3().setFromObject(g.scene);C.scale=C.height/Math.max(.01,bb.max.y-bb.min.y);C.minY=bb.min.y;
    if(C.armDown){g.scene.updateMatrixWorld(true);C.axes={};const q=new T.Quaternion();for(const k in C.bones){const b=g.scene.getObjectByName(C.bones[k]);if(b){b.getWorldQuaternion(q);const wp=b.getWorldPosition(new T.Vector3());C.axes[k]=new T.Vector3(Math.sign(wp.x)||1,0,0).applyQuaternion(q.invert()).normalize()}}}
    if(C.hide)for(const n of C.hide){const o=g.scene.getObjectByName(n);if(o)o.visible=false}
    g.scene.traverse(o=>{if(o.isMesh){o.frustumCulled=false;if(o.material&&o.material.map)o.material.map.encoding=T.sRGBEncoding}});
    for(const f of fighters)if(f.char===id&&f.model.type!=='gltf')rebuildModel(f);
  },undefined,()=>{C.failed=true});
}
const ghostMat=Basic(0x39e6ff,Object.assign({opacity:.32},ADD));
function weaponParts(arm,mat){
  const {trim,dark,visor}=mat,add=(geo,m,x,y,z,p)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);p.add(me);return me};
  const sword=new T.Group();arm.add(sword);
  add(boxGeo(.08,.22,.08),dark,0,-.44,0,sword);add(boxGeo(.3,.05,.13),trim,0,-.56,0,sword);add(boxGeo(.05,1.05,.15),visor,0,-1.1,0,sword);
  sword.visible=false;
  return {guns:{},tips:{sword:new T.Object3D()},sword,melee:{},arm};
}
// a arma do pacote tem o cano para -X e o topo para +Y; no braço o "para frente" é -Y
const GUN_Q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,-1),new T.Vector3(-1,0,0)));
function procGun(kind){
  const g=new T.Group(),wood=M(0x7a4e2e,{roughness:.8}),dark=M(0x2b2f36,{metalness:.5}),str=Basic(0xe8e0c8);
  if(kind==='bow'){const R=.42,arc=2.3,t=new T.Mesh(new T.TorusGeometry(R,.022,6,18,arc),wood);t.rotation.z=Math.PI-arc/2;t.position.x=R*.75;g.add(t);
    const sx=R*.75-R*Math.cos(arc/2),sy=R*Math.sin(arc/2);const s_=new T.Mesh(boxGeo(.008,sy*2,.008),str);s_.position.x=R*.75+sx*0;s_.position.x=R*.75-R*Math.cos(arc/2);g.add(s_);
    const ar=new T.Mesh(boxGeo(.7,.012,.012),M(0x9a7a4a));ar.position.x=-.05;g.add(ar);const tp=new T.Mesh(new T.ConeGeometry(.025,.07,6),dark);tp.rotation.z=Math.PI/2;tp.position.x=-.43;g.add(tp)}
  else{const st=new T.Mesh(boxGeo(.62,.07,.06),wood);g.add(st);const lb=new T.Mesh(boxGeo(.05,.04,.66),dark);lb.position.x=-.24;g.add(lb);
    const s1=new T.Mesh(boxGeo(.008,.008,.6),str);s1.position.x=-.12;g.add(s1);const bo=new T.Mesh(boxGeo(.36,.015,.015),M(0x9a9a9a));bo.position.set(-.2,.045,0);g.add(bo);
    const gr=new T.Mesh(boxGeo(.06,.14,.05),wood);gr.position.set(.12,-.09,0);g.add(gr);const sc=new T.Mesh(new T.CylinderGeometry(.025,.025,.16,8),dark);sc.rotation.z=Math.PI/2;sc.position.set(.02,.08,0);g.add(sc)}
  return g;
}
function ensureGun(h,k){
  if(h.guns[k])return h.guns[k];const W_=WEAP[k];
  const g=new T.Group();g.position.set(0,-.5,-.05);g.quaternion.copy(GUN_Q);g.visible=false;h.arm.add(g);
  const tip=new T.Object3D();tip.position.set(-W_.len*.8,.05,0);g.add(tip);h.guns[k]=g;h.tips[k]=tip;
  if(W_.proc){g.add(procGun(W_.proc));tip.position.set(-.45,.02,0);skinGun(g,h.gskin);return g}
  if(k==='dual'&&!h.dualL){const gl=new T.Group();gl.position.set(0,-.5,-.05);gl.quaternion.copy(GUN_Q);gl.visible=false;h.arms[0].add(gl);h.dualL=gl;prop(GUNS+'Pistol.gltf',0,0,0,{parent:gl,raw:true,keep:true,w:W_.len,onload:()=>skinGun(gl,h.gskin)})}
  prop(GUNS+W_.model+'.gltf',0,0,0,{parent:g,raw:true,keep:true,w:W_.len,onload:(m,_g,src,sc)=>{tip.position.set(src.bb.min.x*sc,(src.bb.max.y*.35)*sc,0);skinGun(g,h.gskin);if(W_.flame)m.traverse(o=>{if(o.isMesh&&!o.userData.c0){o.material=o.material.clone();o.material.color.lerp(new T.Color(0xd04a1a),.45)}});
    if(W_.cat==='fuzil'){const rd=new T.Group();const bx=new T.Mesh(boxGeo(.13,.075,.07),M(0x22262d,{metalness:.6}));const gl=new T.Mesh(boxGeo(.015,.05,.05),Basic(0xff3030));gl.position.x=-.07;rd.add(bx,gl);rd.position.set((src.bb.min.x*.45+src.bb.max.x*.55)*sc,src.bb.max.y*sc+.03,0);g.add(rd)}}});
  return g;
}
function ensureMelee(h,k){
  if(h.melee[k])return h.melee[k];const M_=MELEE[k];
  const g=new T.Group();g.position.set(0,-.48,0);g.rotation.x=Math.PI;g.visible=false;h.arm.add(g);h.melee[k]=g;
  prop(GUNS+M_.model+'.gltf',0,0,0,{parent:g,raw:true,keep:true,h:M_.len});
  return g;
}
function makeProc(C,ghost){
  const g=new T.Group(),body=new T.Group();g.add(body);g.rotation.order='YXZ';
  const mat=(c,o)=>ghost?ghostMat:M(c,o);
  const add=(geo,m,x,y,z,p)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);(p||body).add(me);return me};
  const armor=mat(C.color),dark=mat(0x22262d),trim=mat(0x707b8c,{metalness:.55,roughness:.4}),visor=ghost?ghostMat:Basic(C.visor||0x39e6ff),wood=mat(0x6b4a2a);
  const legs=[],arms=[];
  for(const s of [-1,1]){const p=new T.Group();p.position.set(s*.16,.56,0);body.add(p);add(boxGeo(.24,.5,.26),dark,0,-.25,0,p);add(boxGeo(.27,.14,.36),trim,0,-.5,-.04,p);legs.push(p)}
  add(boxGeo(.62,.6,.42),armor,0,.86,0);add(boxGeo(.66,.13,.46),trim,0,.6,0);add(boxGeo(.42,.42,.22),dark,0,.92,.3);
  add(new T.SphereGeometry(.47,18,14),dark,0,1.55,0);add(boxGeo(.6,.18,.12),visor,0,1.55,-.4);add(boxGeo(.09,.3,.76),armor,0,1.92,.02);
  for(const s of [-1,1]){const p=new T.Group();p.position.set(s*.41,1.08,0);body.add(p);add(boxGeo(.2,.5,.2),armor,0,-.22,0,p);add(boxGeo(.27,.2,.27),trim,0,0,0,p);arms.push(p)}
  const W_=weaponParts(arms[1],{trim,dark,visor,wood});
  const jet=add(new T.ConeGeometry(.13,.6,8),ghost?ghostMat:Basic(0x6fe6ff,Object.assign({opacity:.85},ADD)),0,.45,.32);jet.rotation.x=Math.PI;jet.visible=false;
  return Object.assign({type:'proc',g,body,legs,arms,jet,armor},W_);
}
function makeGltf(C){
  const g=new T.Group(),body=new T.Group(),inner=T.SkeletonUtils.clone(C.src.scene);g.add(body);g.rotation.order='YXZ';inner.scale.setScalar(C.scale);inner.position.y=-C.minY*C.scale;inner.rotation.y=C.turn||0;body.add(inner);
  const mixer=new T.AnimationMixer(inner),acts={};
  for(const k in C.anim){const clip=C.src.animations.find(a=>a.name===C.anim[k]);if(clip){const a=mixer.clipAction(clip);if(k==='death'||k==='jump'||k==='atk'||k==='throw'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}acts[k]=a}}
  const bones={};for(const k in C.bones)bones[k]=inner.getObjectByName(C.bones[k]);
  const arms=[0,1].map(i=>{const p=new T.Group();p.position.set(i?.36:-.36,1.08,-.05);body.add(p);return p});
  const dark=M(0x22262d),trim=M(0x707b8c,{metalness:.55,roughness:.4}),visor=Basic(0x39e6ff),wood=M(0x6b4a2a);
  const W_=weaponParts(arms[1],{trim,dark,visor,wood});
  const jet=new T.Mesh(new T.ConeGeometry(.13,.6,8),Basic(0x6fe6ff,Object.assign({opacity:.85},ADD)));jet.position.set(0,.55,.32);jet.rotation.x=Math.PI;jet.visible=false;body.add(jet);
  if(acts.idle)acts.idle.play();
  return Object.assign({type:'gltf',axes:C.axes||{},g,body,inner,mixer,acts,cur:'idle',bones,legs:null,arms,jet,armor:null},W_);
}
function makeModel(charId){const C=CHARS[charId]||CHARS.ninja;ensureChar(charId);if(C.kind==='gltf'&&C.src)return makeGltf(C);return makeProc(C.kind==='proc'?C:CHARS.ninja,false)}
function ensureShield(h){
  if(h.shieldM)return h.shieldM;const g=new T.Group();
  const pl=new T.Mesh(boxGeo(.74,1.08,.06),M(0x2a3a48,{metalness:.55,roughness:.35,transparent:true,opacity:.9}));
  const win=new T.Mesh(boxGeo(.46,.15,.075),Basic(0x9fe8ff,{transparent:true,opacity:.65}));win.position.y=.3;
  const r1=new T.Mesh(boxGeo(.8,.07,.09),M(0xffbf3c,{metalness:.4}));r1.position.y=.54;const r2=r1.clone();r2.position.y=-.54;
  const st=new T.Mesh(boxGeo(.36,.05,.08),Basic(0xffffff));st.position.set(0,-.05,-.035);
  g.add(pl,win,r1,r2,st);g.visible=false;g.position.set(-.52,1,-.05);g.rotation.y=Math.PI/2;h.g.add(g);h.shieldM=g;return g;
}
function setHeroWeapon(h,prim,cur,mel,shield){
  if(shield)ensureShield(h);if(h.shieldM)h.shieldM.visible=!!shield;
  mel=MELEE[mel]?mel:'sword';if(cur==='prim')ensureGun(h,prim);else if(mel!=='sword'&&MELEE[mel].model)ensureMelee(h,mel);
  for(const k in h.guns)h.guns[k].visible=cur==='prim'&&k===prim;if(h.dualL)h.dualL.visible=cur==='prim'&&prim==='dual';for(const k in h.melee)h.melee[k].visible=cur==='sword'&&k===mel;h.sword.visible=cur==='sword'&&mel==='sword';
}
function rebuildModel(f){
  const old=f.model,vis=old.g.visible,pos=old.g.position.clone();scene.remove(old.g);
  f.model=makeModel(f.char);f.model.g.position.copy(pos);f.pos=f.model.g.position;f.model.g.visible=vis;scene.add(f.model.g);f.model.gskin=f.gskin||'';setHeroWeapon(f.model,f.prim,f.cur,f.mel,f.shield);applySkin(f);if(f.zombie)f.model.g.scale.setScalar(zt(f).sc);
}
const shadowMat=Basic(0x000000,{transparent:true,opacity:.35,depthWrite:false}),shadowGeo=new T.CircleGeometry(.5,20),ringGeo=new T.RingGeometry(.55,.7,28);
const bubbleGeo=new T.SphereGeometry(1.15,20,14);
function blob(s){const m=new T.Mesh(shadowGeo,shadowMat);m.rotation.x=-Math.PI/2;m.scale.setScalar(s);scene.add(m);return m}
function makeLabel(text,color){
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.font='bold 32px "Chakra Petch", sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(text,128,34);x.fillStyle=color;x.fillText(text,128,34);
  const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(1.9,.48,1);return s;
}

/* ---- cores de roupa e de arma ---- */
const TINTS=['','#e74c3c','#3498db','#2ecc71','#f1c40f','#9b59b6','#ff7ac8','#1abc9c','#ecf0f1','#2c2f36'];
const GSKINS={'':'Original',ouro:'Ouro',camo:'Camuflada',neon:'Neon',gelo:'Gelo',rosa:'Rosa',noite:'Noite'};
function ownMat(o){if(!o.userData.c0){o.material=o.material.clone();o.userData.c0=o.material.color.clone();o.userData.e0=o.material.emissive?o.material.emissive.clone():null;o.userData.m0=o.material.metalness;o.userData.r0=o.material.roughness}}
function skinGun(g,sk){if(!g)return;g.traverse(o=>{if(!o.isMesh||!o.material||o.material.isMeshBasicMaterial)return;ownMat(o);const m=o.material,c0=o.userData.c0;
  m.color.copy(c0);if(m.emissive&&o.userData.e0)m.emissive.copy(o.userData.e0);if(o.userData.m0!=null)m.metalness=o.userData.m0;if(o.userData.r0!=null)m.roughness=o.userData.r0;
  if(sk==='ouro'){m.color.lerp(new T.Color(0xffc93a),.75);m.metalness=.85;m.roughness=.25}
  else if(sk==='camo'){const l=c0.r+c0.g+c0.b;m.color.set(l>1.4?0x8a8a5a:l>.7?0x5a6b3a:0x3a3a2a)}
  else if(sk==='neon'){m.color.lerp(new T.Color(0x14202a),.7);if(m.emissive)m.emissive.set(0x1aa7c8)}
  else if(sk==='gelo'){m.color.lerp(new T.Color(0xcfefff),.7);m.metalness=.3;m.roughness=.15}
  else if(sk==='rosa'){m.color.lerp(new T.Color(0xff6ab8),.65)}
  else if(sk==='noite'){m.color.multiplyScalar(.35)}})}
function applySkin(f){
  const h=f.model;if(!h)return;h.gskin=f.gskin||'';for(const k in h.guns)skinGun(h.guns[k],h.gskin);if(h.dualL)skinGun(h.dualL,h.gskin);
  const tc=f.tint&&!f.zombie?new T.Color(f.tint):null;
  if(h.inner)h.inner.traverse(o=>{if(!o.isMesh||!o.material)return;if(!tc&&!o.userData.c0)return;ownMat(o);o.material.color.copy(o.userData.c0);if(tc)o.material.color.lerp(tc,.55)});
  if(h.armor){if(!h.armor.userData.c0)h.armor.userData.c0=h.armor.color.clone();h.armor.color.copy(h.armor.userData.c0);if(tc)h.armor.color.lerp(tc,.7)}
}

/* =================== efeitos =================== */
const trGeo=new T.CylinderGeometry(.03,.03,1,5,1,true);
const tracers=[...Array(50)].map(()=>{const m=new T.Mesh(trGeo,Basic(0xfff2a0,Object.assign({opacity:1},ADD)));m.visible=false;scene.add(m);return {m,life:0,max:.07}});
function tracer(a,b,color,life){
  const t=tracers.find(t=>t.life<=0)||tracers[0],d=b.clone().sub(a),L=d.length()||.01;
  t.m.position.copy(a).addScaledVector(d,.5);t.m.scale.set(life?2.2:1,L,life?2.2:1);t.m.quaternion.setFromUnitVectors(UP,d.divideScalar(L));
  t.m.material.color.setHex(color);t.m.visible=true;t.life=t.max=life||.07;
}
const pGeo=new T.BoxGeometry(.1,.1,.1);
const parts=[...Array(140)].map(()=>{const m=new T.Mesh(pGeo,Basic(0xffffff));m.visible=false;scene.add(m);return {m,life:0,v:new T.Vector3()}});
function burst(p,color,n,sp){if(S.quality==='eco')n=Math.ceil(n/2);for(let i=0;i<n;i++){const q=parts.find(q=>q.life<=0);if(!q)return;q.m.position.copy(p);q.m.material.color.setHex(color);q.v.set(rnd(-1,1),rnd(.2,1.4),rnd(-1,1)).multiplyScalar(sp||4);q.life=rnd(.25,.5);q.m.visible=true}}
const booms=[...Array(6)].map(()=>{const m=new T.Mesh(new T.SphereGeometry(1,20,14),Basic(0xff8a2a,Object.assign({opacity:1},ADD)));m.visible=false;scene.add(m);return {m,life:0}});
const flash=new T.Mesh(new T.SphereGeometry(.17,8,6),Basic(0xffe27a,Object.assign({opacity:1},ADD)));flash.visible=false;scene.add(flash);let flashT=0;
const grenades=[];const grenGeo=new T.SphereGeometry(.15,10,8),grenMat=M(0x3d5a2a,{emissive:0xff3a1a,emissiveIntensity:.5});
const trail=new T.Mesh(new T.RingGeometry(1.4,2.6,24,1,0,Math.PI*.9),Basic(0x39e6ff,Object.assign({opacity:0,side:T.DoubleSide},ADD)));scene.add(trail);
// rastro da granada
const AIMN=70,aimGeo=new T.BufferGeometry();aimGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(AIMN*3),3));
const aimLine=new T.Line(aimGeo,new T.LineBasicMaterial({color:0xff3030,transparent:true,opacity:.9,depthTest:false}));aimLine.renderOrder=20;aimLine.visible=false;aimLine.frustumCulled=false;scene.add(aimLine);
const aimDotGeo=new T.SphereGeometry(.07,6,4),aimDotMat=Basic(0xff2a2a,{transparent:true,opacity:.95,depthTest:false});
const aimDots=[...Array(AIMN)].map(()=>{const m=new T.Mesh(aimDotGeo,aimDotMat);m.renderOrder=21;m.visible=false;scene.add(m);return m});
const aimRing=new T.Mesh(new T.RingGeometry(.9,1.15,32),Basic(0xff3030,{transparent:true,opacity:.7,depthTest:false,side:T.DoubleSide}));aimRing.rotation.x=-Math.PI/2;aimRing.renderOrder=20;aimRing.visible=false;scene.add(aimRing);

/* =================== regras da partida =================== */
let G={mode:'training',inf:false,gren:true,fly:true,limit:0,time:0};
let TS=[0,0];
const noNadeRegen=()=>G.mode==='bomba';
const shopMode=()=>mode!=='training'&&(G.mode==='tdm'||G.mode==='dm'||G.mode==='bomba');
function owns(f,k){return !shopMode()||!f.owned||f.owned.has(k)}
const priceOf=k=>k==='shield'?SHIELD.price:WEAP[k]?WEAP[k].price:0;
function botGun(f){if(!shopMode())return pick(BOT_GUNS);const c=BOT_GUNS.filter(k=>owns(f,k)||priceOf(k)<=f.money);const k=c.length?pick(c):'';if(k&&!owns(f,k)){f.money-=priceOf(k);f.owned.add(k)}return k}
const teamMode=()=>['tdm','bomba','zombi','ctf','dom','rei','infec','coop'].includes(G.mode);
const roundMode=()=>['zombi','rei','infec','bomba'].includes(G.mode);
const sideMode=()=>teamMode()&&G.mode!=='infec'&&G.mode!=='coop';
const roundT=()=>G.mode==='rei'?180:G.mode==='infec'?150:G.mode==='bomba'?115:ROUND_T;
const zmode=()=>G.mode==='zombi';
const zombieTeam=t=>(G.mode==='zombi'||G.mode==='infec')&&t===1;
const enemyOf=(a,b)=>a!==b&&(!teamMode()||a.team!==b.team);

/* =================== lutadores =================== */
const BOTNAMES=['Rex','Luna','Tanque','Zeca','Nina','Faísca','Mano','Bolt','Kira','Pipoca','Trovão','Mel'];
let fighters=[];
function makeFighter(kind,id,name,charId){
  const h=makeModel(charId);scene.add(h.g);
  const f={kind,id,name,char:charId,model:h,shadow:blob(1.2),pos:h.g.position,vy:0,yaw:0,pitch:0,ground:true,hp:100,alive:false,prim:'rifle',cur:'prim',mag:30,res:60,reload:0,fireCd:0,
    swing:0,swingHit:false,fuel:100,flying:false,nades:{},gRegen:0,main:'rifle',sec:'pistol',slot:'main',ammo:{},shield:false,blind:0,skillCd:0,cloneT:0,lastHurt:9,phase:0,moveAmt:0,kills:0,deaths:0,zoom:false,clones:null,deadT:0,label:null,
    team:-1,protect:0,maxHp:100,bleedBy:null,char0:null,roundDead:false,stance:0,eye:1.6,mel:'sword',thr:'gren',bleed:0,infect:0,stun:0,dashT:0,dashCd:0,rockCd:0,jumpV:9.5,zombie:false,act:0,ring:null,bubble:null,bot:null,net:null,lastSpread:1};
  f.ring=new T.Mesh(ringGeo,Basic(0xffffff,{transparent:true,opacity:.8,depthWrite:false}));f.ring.rotation.x=-Math.PI/2;f.ring.visible=false;scene.add(f.ring);
  f.bubble=new T.Mesh(bubbleGeo,Basic(0x9ff3ff,Object.assign({opacity:.18},ADD)));f.bubble.visible=false;scene.add(f.bubble);
  if(kind!=='local'){f.label=makeLabel(name,kind==='bot'?'#ffd27a':'#7ff3ff');scene.add(f.label)}
  h.g.visible=false;f.shadow.visible=false;
  fighters.push(f);return f;
}
const ZT={normal:{name:'Normal',desc:'Equilibrado. Pedra que atordoa.',hp:200,spd:1,dmg:1,jump:13.5,sc:1,dashCd:5},
  tanque:{name:'Tanque',desc:'Lento, muita vida, unhada forte.',hp:340,spd:.78,dmg:1.6,jump:11,sc:1.3,dashCd:6},
  corredor:{name:'Corredor',desc:'Muito rápido, pouca vida.',hp:130,spd:1.35,dmg:.8,jump:16,sc:.88,dashCd:3},
  cuspidor:{name:'Cuspidor',desc:'Cospe ácido de longe.',hp:170,spd:.95,dmg:.9,jump:13.5,sc:1,dashCd:5}};
const ZT_IDS=Object.keys(ZT);
const zt=f=>ZT[f.zt]||ZT.normal;
function setZombie(f,z){
  if(z){const Z=zt(f);f.zombie=true;f.maxHp=Z.hp;f.hp=Z.hp;f.jumpV=Z.jump;f.mel='claw';f.cur='sword';f.slot='mel';f.shield=false;f.zoom=false;f.reload=0;
    if(f.char!=='zumbi'){f.char0=f.char;f.char='zumbi';rebuildModel(f)}f.model.g.scale.setScalar(Z.sc)}
  else{f.zombie=false;f.maxHp=100;f.jumpV=9.5;f.model.g.scale.setScalar(1);if(f.mel==='claw')f.mel=f===me?S.mel:'sword';if(f.char==='zumbi'&&f.char0){f.char=f.char0;f.char0=null;rebuildModel(f)}}
  setHeroWeapon(f.model,f.prim,f.cur,f.mel,f.shield);
}
function setTeam(f,t){f.team=t;if(f.label){scene.remove(f.label);f.label=makeLabel(f.name,t>=0&&teamMode()?TEAMCSS[t]:(f.kind==='bot'?'#ffd27a':'#7ff3ff'));scene.add(f.label)}}
function removeFighter(f){scene.remove(f.model.g,f.shadow,f.ring,f.bubble);if(f.label)scene.remove(f.label);if(f.clones)for(const c of f.clones)scene.remove(c.g);const i=fighters.indexOf(f);if(i>=0)fighters.splice(i,1)}
// três armas: principal (ou escudo), pistola e corpo a corpo
const mainGun=f=>f.main&&f.main!=='shield'?f.main:f.sec;
const slotOrder=f=>!f.main||f.main==='shield'?['main','mel']:['main','sec','mel'];
function gunAmmo(f,k){if(!f.ammo[k]){const W_=WEAP[k];f.ammo[k]={mag:W_.mag,res:G.inf?Infinity:W_.res}}return f.ammo[k]}
function selectSlot(f,s){
  if(f.zombie)return;
  if(f.cur==='prim'&&f.ammo[f.prim]){f.ammo[f.prim].mag=f.mag;f.ammo[f.prim].res=f.res}
  f.slot=s;f.reload=0;f.zoom=false;f.zLv=0;f.qs=false;f.qsShot=0;
  if(s==='mel'){f.cur='sword';f.shield=false}
  else{f.cur='prim';const k=s==='main'?mainGun(f):f.sec;f.prim=WEAP[k]?k:'pistol';const a=gunAmmo(f,f.prim);f.mag=a.mag;f.res=a.res;f.shield=s==='main'&&f.main==='shield'}
  setHeroWeapon(f.model,f.prim,f.cur,f.mel,f.shield);
}
function equip(f){
  if(f.main&&f.main!=='shield'&&!WEAP[f.main])f.main='rifle';
  if(WEAP[f.main]&&WEAP[f.main].cat==='pist'){f.sec=f.main;f.main=''}
  if(!WEAP[f.sec]||WEAP[f.sec].cat!=='pist')f.sec='pistol';
  f.ammo={};f.cur='';selectSlot(f,'main');
}
function spawnFighter(f,sp){
  f.pos.set(sp.x,sp.y+.02,sp.z);f.vy=0;f.hp=100;f.alive=true;f.fuel=100;f.nades=!G.gren?{}:bombMode()?Object.assign({},f.nadesKeep||{}):Object.assign({},NADE_MAX);f.gRegen=0;f.blind=0;if(!f.nades[f.thr])f.thr='gren';f.cloneT=0;f.lastHurt=9;f.swing=0;f.deadT=0;f.protect=mode==='training'?0:5;f.stance=0;f.eye=1.6;f.bleed=0;f.infect=0;f.stun=0;f.act=0;f.dashT=0;f.dashCd=0;f.rockCd=0;f.roundDead=false;
  const cx=mapName==='praia'?0:0;f.yaw=Math.atan2(sp.x-cx,sp.z);f.pitch=-.08;equip(f);f.model.g.visible=true;f.model.g.scale.setScalar(1);f.model.g.rotation.x=0;f.shadow.visible=true;
  if(f.model.type==='gltf'){for(const k in f.model.acts)f.model.acts[k].stop();f.model.cur='';}
  if(zombieTeam(f.team)&&f.kind!=='remote')setZombie(f,true);else if(f.zombie)setZombie(f,false);
  if(f.bot){f.bot.path=null;f.bot.replan=0}
}
function pickSpawn(f){
  const ti=bombMode()&&f.team>=0?(f.team===atkTeam()?0:1):f.team;
  const pool=teamMode()&&f.team>=0&&TSPAWNS[ti].length?TSPAWNS[ti]:SPAWNS;
  const others=fighters.filter(o=>o!==f&&o.alive&&enemyOf(f,o));if(!others.length)return pick(pool);
  const good=[];let fb=null,fbS=-1e9;
  for(const sp of pool){
    let md=1e9,seen=false;const e=new T.Vector3(sp.x,sp.y+1.5,sp.z);
    for(const o of others){const d=Math.hypot(sp.x-o.pos.x,(sp.y-o.pos.y)*1.5,sp.z-o.pos.z);if(d<md)md=d;if(d<32&&!seen&&los(e,new T.Vector3(o.pos.x,o.pos.y+1.5,o.pos.z)))seen=true}
    if(md>=10&&(teamMode()||md<=24)&&!seen)good.push(sp);
    const sc=Math.min(md,26)-(seen?14:0);if(sc>fbS){fbS=sc;fb=sp}
  }
  return good.length?pick(good):fb;
}
const me=makeFighter('local','me',S.name,S.char);me.tint=S.tint;me.gskin=S.gskin;

/* =================== inimigos do treinamento =================== */
const TYPES={
  zombie:{name:'Zumbi',hp:60,speed:2.4,r:.5,dmg:10,rate:1,reach:1.3,hitY:1.15,hitR:.75,blood:0x9be35a,score:1},
  beast:{name:'Fera',hp:40,speed:4.9,r:.65,dmg:7,rate:.7,reach:1.5,hitY:.8,hitR:.8,blood:0xff7a2a,score:1},
  brute:{name:'Brutamonte',hp:450,speed:1.8,r:.95,dmg:25,rate:1.4,reach:2.3,hitY:2.05,hitR:1.35,blood:0xc77dff,score:5}
};
function makeZombie(col,headCol,sc){
  const g=new T.Group(),mats=[];const m=c=>{const x=M(c);mats.push(x);return x};
  const add=(geo,mt,x,y,z,p)=>{const me=new T.Mesh(geo,mt);me.position.set(x,y,z);(p||g).add(me);return me};
  const eye=Basic(0xff2a2a),legs=[],arms=[];
  add(boxGeo(.72,.76,.46),m(col),0,1.0,0);add(new T.SphereGeometry(.46,14,10),m(headCol),0,1.7,-.05);
  for(const s of [-1,1])add(boxGeo(.11,.07,.05),eye,s*.16,1.74,-.48);
  const legM=m(0x3a3f2c),armM=m(headCol);
  for(const s of [-1,1]){const p=new T.Group();p.position.set(s*.18,.62,0);g.add(p);add(boxGeo(.25,.62,.27),legM,0,-.31,0,p);legs.push(p)}
  for(const s of [-1,1]){const p=new T.Group();p.position.set(s*.46,1.3,0);g.add(p);add(boxGeo(.2,.64,.2),armM,0,-.3,0,p);p.rotation.x=1.35;arms.push(p)}
  g.scale.setScalar(sc);return {g,mats,legs,arms};
}
function makeBeast(){
  const g=new T.Group(),mats=[];const m=c=>{const x=M(c);mats.push(x);return x};
  const add=(geo,mt,x,y,z,p)=>{const me=new T.Mesh(geo,mt);me.position.set(x,y,z);(p||g).add(me);return me};
  const body=m(0x8c2d1c),dark=m(0x3d140c),legs=[];
  add(boxGeo(.75,.58,1.3),body,0,.75,0);add(boxGeo(.58,.48,.58),body,0,.9,-.82);add(boxGeo(.5,.14,.4),dark,0,.66,-.92);
  for(const s of [-1,1])add(boxGeo(.1,.07,.05),Basic(0xffe14a),s*.15,.98,-1.12);
  for(let i=0;i<3;i++){const c=add(new T.ConeGeometry(.12,.38,6),dark,0,1.15,-.35+i*.35);c.rotation.x=-.4}
  for(const [x,z] of [[-.28,-.45],[.28,-.45],[-.28,.45],[.28,.45]]){const p=new T.Group();p.position.set(x,.5,z);g.add(p);add(boxGeo(.18,.5,.2),dark,0,-.25,0,p);legs.push(p)}
  return {g,mats,legs,arms:[]};
}
const barGeo=new T.PlaneGeometry(1,.11);
const enemies=[];
const W={n:0,left:0,timer:0,pause:2.5};
let enemySeq=0;
function spawnEnemy(type,gate,at){
  const D=TYPES[type],mdl=type==='beast'?makeBeast():type==='brute'?makeZombie(0x55306e,0x8d5bb5,1.8):makeZombie(0x4f6e33,0x7fb24a,1);
  gate=gate||{x:0,z:31};const lat=rnd(-1.6,1.6),nx=-gate.x/31,nz=-gate.z/31;
  if(at)mdl.g.position.set(at.x,0,at.z);else mdl.g.position.set(gate.x+nx*1.8+nz*lat,0,gate.z+nz*1.8-nx*lat);scene.add(mdl.g);
  const bar=new T.Group(),bg=new T.Mesh(barGeo,Basic(0x000000,{transparent:true,opacity:.6,depthTest:false})),fg=new T.Mesh(barGeo,Basic(0xff4d4d,{depthTest:false}));
  bg.renderOrder=10;fg.renderOrder=11;fg.position.z=.001;bar.add(bg,fg);bar.visible=false;scene.add(bar);
  const mul=1+.12*(W.n-1);
  const e=Object.assign({type,D,bar,fg,shadow:blob(D.r*2.1),hp:D.hp*mul,max:D.hp*mul,atk:.5,phase:rnd(0,6),kx:0,kz:0,dead:0,flash:0},mdl);
  e.pos=mdl.g.position;e.id=at&&at.id?at.id:++enemySeq;e.np=e.pos.clone();enemies.push(e);gate.pulse=1;
  if(type==='brute')banner('Brutamonte!','',1.6);
}
function removeEnemy(e){scene.remove(e.g,e.bar,e.shadow);enemies.splice(enemies.indexOf(e),1)}
const tmpC=new T.Vector3();
const hitCenter=(e,out)=>out.set(e.pos.x,e.D.hitY,e.pos.z);

/* =================== tiro e dano =================== */
const _c=new T.Vector3();
function cast(o,d,minT,shooter){
  let t=rayWorld(o,d,170),en=null,fi=null,head=false;
  for(const e of enemies){if(e.dead)continue;const k=raySphere(o,d,hitCenter(e,_c),e.D.hitR*1.12);if(k>minT&&k<t){t=k;en=e;fi=null}}
  for(const f of fighters){
    if(f===shooter||!f.alive)continue;
    for(const [hx,hy,hz,r,hd] of hitParts(f)){const k=raySphere(o,d,_c.set(hx,hy,hz),r);if(k>minT&&k<t){t=k;fi=f;head=hd;en=null}}
  }
  return {t,e:en,f:fi,head,p:o.clone().addScaledVector(d,t)};
}
function hitParts(f){
  const p=f.pos;
  if(f.stance===2){const fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw);return [[p.x+fx*1.45,p.y+.38,p.z+fz*1.45,.4,true],[p.x+fx*.85,p.y+.3,p.z+fz*.85,.42,false],[p.x+fx*.25,p.y+.25,p.z+fz*.25,.32,false]]}
  if(f.stance===1)return [[p.x,p.y+1.18,p.z,.43,true],[p.x,p.y+.7,p.z,.48,false],[p.x,p.y+.28,p.z,.34,false]];
  return [[p.x,p.y+1.55,p.z,.45,true],[p.x,p.y+.92,p.z,.5,false],[p.x,p.y+.36,p.z,.36,false]];
}
const camDir=new T.Vector3(),camPos=new T.Vector3(),pivot=new T.Vector3(),tipW=new T.Vector3();
function fighterAim(f,out){const sy=Math.sin(f.yaw),cy=Math.cos(f.yaw),cp=Math.cos(f.pitch);return out.set(-sy*cp,Math.sin(f.pitch),-cy*cp)}
function spreadMul(f){let m=.45+1.75*Math.min(1,f.moveAmt||0);if(f.flying)m=2.6;else if(!f.ground)m=3;m*=STANCE_SPR[f.stance||0];if(f.zoom&&WEAP[f.prim].ads)m*=.5;return m}
function shoot(f,origin,dir,minT){
  const W_=WEAP[f.prim];f.mag--;f.fireCd=W_.rate;f.protect=0;hearShot(f);
  const loud=f.kind==='local'?1:clamp(1-f.pos.distanceTo(me.pos)/45,0,.6);if(loud>0)sfx[W_.snd](loud);
  ensureGun(f.model,f.prim);f.model.g.updateMatrixWorld(true);f.model.tips[f.prim].getWorldPosition(tipW);
  if(W_.proj){
    const aim=cast(origin,dir,minT,f).p,v=aim.sub(tipW);if(v.lengthSq()<.01)v.copy(dir);v.normalize().add(new T.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(W_.spread+(f.bot?f.bot.err*.5:0))).normalize();
    v.multiplyScalar(W_.spd||(W_.proj==='rocket'?30:26));if(W_.proj==='gren')v.y+=2.5;
    addProj(tipW.clone(),v,f,f.prim);flash.position.copy(tipW);flash.visible=true;flashT=.06;
    if(f===me){shake=Math.max(shake,.3);$('cross').classList.add('fire')}
    if(mode==='mp'&&f.kind!=='remote')netSend({t:'proj',id:f.id,k:f.prim,p:v3(tipW),v:v3(v)});
    return;
  }
  const ends=[];let spread=W_.spread*spreadMul(f);if(W_.scope&&f.zoom)spread=W_.zoomSpread*(f.ground&&!f.flying?1+Math.min(1,f.moveAmt||0)*30:45);if(f.kind==='bot')spread+=f.bot.err;
  const hitsBy=new Map();
  for(let i=0;i<W_.pellets;i++){
    const d=dir.clone().add(new T.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(spread)).normalize();
    const h=cast(origin,d,minT,f);
    if(W_.flame&&h.t>W_.range){ends.push(origin.clone().addScaledVector(d,W_.range));continue}
    ends.push(h.p);
    let dmg=W_.dmg;if(W_.fall){const dist=h.p.distanceTo(origin);dmg*=clamp(1-(dist-W_.fall[0])/(W_.fall[1]-W_.fall[0]),.15,1)}
    if(h.f){const prev=hitsBy.get(h.f)||{dmg:0,head:false,p:h.p};prev.dmg+=dmg*(h.head?W_.head:1);prev.head=prev.head||h.head;hitsBy.set(h.f,prev)}
    else if(h.e)damageEnemy(h.e,dmg,h.p,d.x,d.z,W_.pellets>1?.25:.6,f);
    else burst(h.p,0xffd27a,W_.pellets>1?1:3,2.5);
  }
  for(const [v,h] of hitsBy){if(W_.head>=99&&h.head)h.dmg=999;damageFighter(v,h.dmg,f,h.head,h.p,f.prim)}
  const col=f.kind==='local'?0xfff2a0:0xffb36b;
  if(W_.flame)flameFx(tipW,ends);else{for(const e of ends)tracer(tipW,e,W_.scope?0xbff6ff:col,W_.scope?.18:0);recShot(tipW,ends,W_.scope?0xbff6ff:col)}
  flash.position.copy(tipW);flash.visible=true;flashT=.05;
  if(f===me){shake=Math.max(shake,W_.rate<.15?.05:.22);$('cross').classList.add('fire');}
  if(mode==='mp'&&f.kind!=='remote')netSend({t:'shot',id:f.id,a:v3(tipW),b:ends.map(v3),w:f.prim});
}
const v3=v=>[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)];
function flameFx(a,ends){for(const e of ends){for(let i=1;i<=4;i++){const k=i/4+rnd(-.08,.08);burst(a.clone().lerp(e,k).add(new T.Vector3(rnd(-.3,.3),rnd(-.2,.3),rnd(-.3,.3))),pick([0xff7a1a,0xffc23a,0xff3a1a]),1,1.2)}}}
function damageEnemy(e,dmg,p,dx,dz,kb,by){
  if(e.dead)return;
  if(G.mode==='coop'&&mode==='mp'&&!NET.host){if(by===me&&p)dmgNum(p,dmg,false);e.flash=.08;if(p)burst(p,e.D.blood,4,3.5);if(by===me){sfx.hit();hitT=.12}
    netSend({t:'eh',id:e.id,d:Math.round(dmg),x:+(dx||0).toFixed(2),z:+(dz||0).toFixed(2),k:+(kb||0).toFixed(1),b:by?by.id:''});return}if(by===me&&p)dmgNum(p,dmg,false);e.hp-=dmg;e.flash=.08;burst(p,e.D.blood,4,3.5);if(by===me){sfx.hit();hitT=.12;headT=0}
  const l=Math.hypot(dx,dz)||1,k=e.type==='brute'?.25:1;e.kx+=dx/l*kb*k;e.kz+=dz/l*kb*k;
  if(e.hp<=0){e.dead=.35;if(by===me){me.kills+=e.D.score;feed('Você',e.D.name,false)}else if(by&&by.kind==='remote'&&mode==='mp')broadcast({t:'ek',to:by.id,s:e.D.score,n:e.D.name});sfx.die();burst(hitCenter(e,tmpC).clone(),e.D.blood,10,5);e.bar.visible=false}
}
function dmgNum(p,dmg,head){
  const v=_c.copy(p).project(camera);if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)return;
  const el=document.createElement('div');el.className='dmgn'+(head?' hd':'');el.textContent=Math.round(dmg);
  el.style.left=((v.x+1)/2*innerWidth+rnd(-14,14))+'px';el.style.top=((1-v.y)/2*innerHeight-10)+'px';$('hud').append(el);setTimeout(()=>el.remove(),850);
}
const NOSHIELD=['gren','fire','rocket','glauncher','acid','bleed'];
function shieldBlocks(v,by,w){
  if(!v.shield||!v.alive||!by||!by.pos||by===v||NOSHIELD.includes(w))return false;
  const dx=by.pos.x-v.pos.x,dz=by.pos.z-v.pos.z,d=Math.hypot(dx,dz)||1,sy=Math.sin(v.yaw),cy=Math.cos(v.yaw);
  if(v.stance>=1)return (-dx*sy-dz*cy)/d>.3;   // agachado: protege a frente
  return (-dx*cy+dz*sy)/d>.4;                  // em pé: protege o lado esquerdo
}
function shieldHit(v,p,by){
  const h=v.model;let at=p;if(h.shieldM){h.g.updateMatrixWorld(true);at=h.shieldM.getWorldPosition(new T.Vector3())}
  burst(at||_c.set(v.pos.x,v.pos.y+1,v.pos.z).clone(),0xffe9a0,5,4);
  if(v===me||by===me)tone(2600,1900,.06,.07,'square');if(by===me){sub('Bloqueado pelo escudo',.6)}
}
function damageFighter(v,dmg,by,head,p,w){
  if(!v.alive)return;
  if(by&&!enemyOf(by,v))return;
  if(shieldBlocks(v,by,w)){shieldHit(v,p,by);return}
  if(v.protect>0&&v.kind!=='remote'){if(by===me)sub('Modo anjo: ele acabou de renascer',1);return}
  if(by===me&&dmg>=1)dmgNum(p||new T.Vector3(v.pos.x,v.pos.y+1.4,v.pos.z),dmg,head);
  burst(p||_c.set(v.pos.x,v.pos.y+1,v.pos.z).clone(),head?0xff3030:0xff6a4a,head?8:4,3.5);
  if(by===me){if(head)sfx.head();else sfx.hit();hitT=.14;headT=head?.3:0}
  if(v.kind==='remote'){netSend({t:'hit',to:v.id,by:by?by.id:'',dmg:Math.round(dmg),hd:head?1:0,w});return}
  applyDamage(v,dmg,by,head,w);
}
function applyDamage(v,dmg,by,head,w){
  if(!v.alive||v.protect>0)return;
  if(shieldBlocks(v,by,w)){shieldHit(v,null,by);return}
  v.hp-=dmg;v.lastHurt=0;
  if(w==='claw'&&!v.zombie){v.bleed=4;v.infect=10;v.bleedBy=by}
  if(w==='rock'&&!v.zombie){v.stun=2.5;v.zoom=false}
  if(w==='flame'&&!v.zombie){v.bleed=Math.max(v.bleed||0,1.6);v.bleedBy=by}
  if(w==='acid'&&!v.zombie){v.infect=Math.max(v.infect||0,6);v.bleed=Math.max(v.bleed||0,1.5);v.bleedBy=by}
  if(v===me){hurtFx=1;sfx.hurt();shake=Math.max(shake,.18)}
  if(v.bot&&by&&by!==v){v.bot.target=by;if(by.pos)v.bot.seen={x:by.pos.x,y:by.pos.y,z:by.pos.z,t:time}}
  if(v.hp<=0)killFighter(v,by,head,w);
}
function killFighter(v,by,head,w){
  if(v.veh)exitVeh(v);
  if(G.mode==='infec'&&v.team===0&&by&&by.zombie&&v.kind!=='remote'&&ZR.phase==='play'){setTeam(v,1);if(v===me)banner('Você foi infectado!','Agora você é zumbi',2.5)}
  v.hp=0;v.alive=false;v.deaths++;if(shopMode()&&!bombMode())v.money=(v.money||0)+150;if(bombMode()&&v.owned){v.owned=new Set(['pistol']);v.nadesKeep=null}v.roundDead=true;v.deadT=0;v.zoom=false;v.cloneT=0;v.protect=0;
  burst(_c.set(v.pos.x,v.pos.y+1,v.pos.z).clone(),0xff5a3a,14,5);
  onKill(v.id,v.name,v.team,by?by.id:'',by?by.name:'',by?by.team:-1,head);
  if(mode==='mp')netSend({t:'kill',v:v.id,vn:v.name,vt:v.team,by:by?by.id:'',bn:by?by.name:'',bt:by?by.team:-1,hd:head?1:0});
  if(v===me){killer=by&&by!==me?by.name:null;killHead=head;KCAM.f=by&&by!==me&&by.pos?by:null;KCAM.t=KCAM.f?2.2:0;if(mode==='training')gameOver();else setTimeout(()=>{if(!me.alive&&mode&&!overlayOpen()&&!matchOver)openLoad(noRespawn()||G.mode==='coop'?'wait':'dead')},KCAM.f?2300:1100)}
}
const ZR={n:1,phase:'play',t:0,atk:0,bsite:'A'};
const KCAM={f:null,t:0};
let prepT=0,LOBBY=false;const PREP_T=10;
const ROUND_T=120;
function aliveCount(t){return fighters.filter(f=>f.team===t&&f.alive).length}
function zTick(dt){
  if(!roundMode()||matchOver||LOBBY)return;
  if(ZR.phase==='play'){
    if(prepT>0)return;
    matchT=Math.max(0,matchT-dt);
    if(!isAuthority())return;
    if(ZR.t<3){ZR.t+=dt;return}
    let w=null;
    if(G.mode==='zombi'){const h=aliveCount(0),z=aliveCount(1);if(h===0)w=1;else if(z===0)w=0;else if(matchT<=0)w=0}
    else if(G.mode==='infec'){const h=fighters.filter(f=>f.team===0).length;if(ZR.zero&&h===0)w=1;else if(matchT<=0)w=0}
    else if(G.mode==='rei'){if(ZR.kd!=null)w=1-ZR.kd;else if(matchT<=0)w=-1}
    else if(bombMode()){const at=atkTeam(),df=1-at,a=aliveCount(at),d=aliveCount(df);
      if(BOMB.st==='def')w=df;else if(BOMB.st==='boom')w=at;
      else if(BOMB.st==='plant'){if(d===0)w=at}
      else if(a===0)w=df;else if(d===0)w=at;else if(matchT<=0)w=df}
    if(w!=null)endRound(w);
  }else{ZR.t-=dt;if(ZR.t<=0&&isAuthority()){const need=bombMode()?BOMB_WIN:3;if(TS[0]>=need||TS[1]>=need||(bombMode()&&ZR.n>=BOMB_HALF*2+1))endMatch();else newRound()}}
}
function endRound(w,remote){
  ZR.phase='wait';ZR.t=4;if(!remote&&w>=0)TS[w]++;
  let big=w<0?'Empate! Ninguém derrubou o rei':w===me.team?'Seu time venceu a rodada!':(TEAMN[w]+(G.mode==='rei'?' venceu a rodada':' venceram a rodada'));
  if(bombMode()){const at=atkTeam(),why=BOMB.st==='boom'?'A bomba explodiu!':BOMB.st==='def'?'Bomba desarmada!':w===at?'O ataque eliminou a defesa':matchT<=0&&BOMB.st!=='plant'?'O tempo acabou':'A defesa eliminou o ataque';
    big=why+' '+(w===me.team?'Seu time venceu!':'Seu time perdeu');
    for(const f of fighters)if(f.kind!=='remote')f.money=Math.min(16000,(f.money||0)+(f.team===w?3000:1900))}
  banner(big,TEAMN[0]+' '+TS[0]+' × '+TS[1]+' '+TEAMN[1],3.5);say(w<0?'Empate':w===me.team?'Rodada vencida':'Rodada perdida');
  if(mode==='mp'&&NET.host)broadcast({t:'rnd',s:TS,w});
}
function newRound(remote){
  ZR.n++;ZR.phase='play';ZR.t=0;ZR.kd=null;ZR.zero=false;ZR.kings=null;matchT=roundT();
  if(mode==='mp'&&NET.host)broadcast({t:'rs',n:ZR.n});
  for(const g of grenades)scene.remove(g.m);grenades.length=0;clearSmokes();for(const q of projs)scene.remove(q.m);projs.length=0;for(const F of fires)scene.remove(F.m);fires.length=0;
  for(const f of fighters)if(f.kind!=='remote'){if(G.mode==='infec'&&f.team!==0)setTeam(f,0);if(!f.zombie)f.maxHp=100}
  let swap=false;
  if(bombMode()){bombReset();
    for(const f of fighters)if(f.kind!=='remote')f.nadesKeep=f.alive&&f.nades?Object.assign({},f.nades):null;
    if(ZR.n===BOMB_HALF+1){swap=true;ZR.atk=1-ZR.atk;for(const f of fighters)if(f.kind!=='remote'){f.money=MONEY0;f.owned=new Set(['pistol']);f.nadesKeep=null}}
    if(!remote)for(const b of fighters)if(b.kind==='bot'){b.main=botGun(b);botNades(b)}}
  if(!remote)for(const b of fighters)if(b.kind==='bot')spawnFighter(b,pickSpawn(b));
  if(me.joined){me.roundDead=false;spawnMe()}
  startPrep();
  if(bombMode()){bombStart();banner(swap?'Troca de lado!':'Rodada '+ZR.n,'Você está na '+(me.team===atkTeam()?'equipe de ATAQUE':'equipe de DEFESA')+' · compre suas armas',3)}
  else banner('Rodada '+ZR.n,'Preparação: '+PREP_T+' segundos',2.5);
}
function roundText(){
  if(G.mode==='zombi')return 'Rodada '+ZR.n+' · vivos: '+aliveCount(0)+' humanos × '+aliveCount(1)+' zumbis';
  if(G.mode==='infec'){const h=fighters.filter(f=>f.team===0).length,z=fighters.filter(f=>f.team===1).length;return 'Rodada '+ZR.n+' · humanos: '+h+' · zumbis: '+z+(ZR.zero?'':' · o zumbi aparece depois da preparação')}
  if(bombMode())return 'Rodada '+ZR.n+' · você: '+(me.team===atkTeam()?'Ataque':'Defesa')+' · vivos '+aliveCount(atkTeam())+' ataque × '+aliveCount(1-atkTeam())+' defesa';
  if(G.mode==='rei'){const k=ZR.kings||[],n=t=>{const f=fighterById(k[t]);return f?(f===me?'você':f.name):'?'};return 'Rodada '+ZR.n+' · Rei '+TEAMN[0]+': '+n(0)+' · Rei '+TEAMN[1]+': '+n(1)}
  return '';
}
/* ---------- plante a bomba ---------- */
const BOMB_T=40,PLANT_T=3,DEFUSE_T=7,BOMB_WIN=5,BOMB_HALF=4;
const BOMB={st:'none',by:'',x:0,y:0,z:0,site:'',t:0,pp:0,dp:0,dBy:'',m:null,beep:0};
let SITES=[],bombNetT=0;
const bombMode=()=>G.mode==='bomba';
const noRespawn=()=>zmode()||bombMode();
const atkTeam=()=>ZR.atk||0;
const NADE_PRICE={gren:300,fire:500,smoke:300,flash:200,sticky:400};
function botNades(b){if(!b.nadesKeep)b.nadesKeep={};for(const k of ['gren','smoke','flash']){if((b.money||0)>=NADE_PRICE[k]+700&&Math.random()<.5&&(b.nadesKeep[k]|0)<NADE_MAX[k]){b.nadesKeep[k]=(b.nadesKeep[k]|0)+1;b.money-=NADE_PRICE[k]}}}
function siteAt(p){for(const s_ of SITES)if(Math.hypot(p.x-s_.x,p.z-s_.z)<s_.r&&Math.abs(p.y-s_.y)<2.5)return s_;return null}
function bombMesh(){
  if(BOMB.m)return BOMB.m;const g=new T.Group();
  const b=new T.Mesh(boxGeo(.5,.22,.34),M(0x4a5236,{roughness:.8}));b.position.y=.11;
  for(const z of [-.1,0,.1]){const t=new T.Mesh(new T.CylinderGeometry(.045,.045,.46,8),M(0xb0392b));t.rotation.z=Math.PI/2;t.position.set(0,.25,z);g.add(t)}
  const sc=new T.Mesh(boxGeo(.2,.02,.12),Basic(0x123a12));sc.position.set(-.1,.29,0);
  const led=new T.Mesh(new T.SphereGeometry(.05,8,6),Basic(0xff2020));led.position.set(.17,.3,0);
  g.add(b,sc,led);g.userData.led=led;g.visible=false;scene.add(g);BOMB.m=g;return g;
}
function bombReset(){Object.assign(BOMB,{st:'none',by:'',site:'',t:0,pp:0,dp:0,dBy:''});if(BOMB.m)BOMB.m.visible=false}
function bombSetup(){
  SITES=[];bombReset();if(!bombMode())return;const O=MAPOBJ[mapName];if(!O||!O.sites)return;
  SITES=O.sites.map(q=>{const h=snapPt(q);const ring=new T.Mesh(new T.RingGeometry(q.r-.35,q.r,56),Basic(0xff5a3a,{transparent:true,opacity:.55,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(h.x,h.y+.05,h.z);world.add(ring);
    floorLetter(q.n,h.x,h.y,h.z,3);return {n:q.n,x:h.x,y:h.y,z:h.z,r:q.r}});
  bombMesh();
}
function bombTell(){if(BOMB.st==='carry'&&BOMB.by===me.id)banner('Você está com a bomba!','Leve até o local A ou B e segure o botão Plantar',3.5)}
function bombStart(){
  if(!bombMode()||!isAuthority())return;bombReset();ZR.bsite=pick(['A','B']);
  const at=fighters.filter(f=>f.team===atkTeam()&&f.alive),c=at.length?pick(at):null;
  if(c){BOMB.st='carry';BOMB.by=c.id}else{const sp=TSPAWNS[0][0]||{x:0,y:0,z:0};Object.assign(BOMB,{st:'drop',x:sp.x,y:sp.y,z:sp.z})}
  bombNet();bombTell();
}
function bombNet(){bombNetT=.25;if(mode==='mp'&&NET.host)broadcast({t:'bomb',b:[BOMB.st,BOMB.by,+BOMB.x.toFixed(2),+BOMB.y.toFixed(2),+BOMB.z.toFixed(2),BOMB.site,+BOMB.t.toFixed(1),+BOMB.pp.toFixed(2),+BOMB.dp.toFixed(2),BOMB.dBy],atk:atkTeam(),bs:ZR.bsite})}
const holding=f=>f===me?!!press.act:f.kind==='remote'?!!f.bHold:!!(f.bot&&f.bot.hold);
function bombAction(f){
  if(!bombMode()||!f.alive||ZR.phase!=='play'||prepT>0)return null;
  if(f.team===atkTeam()&&BOMB.st==='carry'&&BOMB.by===f.id&&siteAt(f.pos))return 'Plantar';
  if(f.team!==atkTeam()&&BOMB.st==='plant'&&Math.hypot(f.pos.x-BOMB.x,f.pos.z-BOMB.z)<1.8&&Math.abs(f.pos.y-BOMB.y)<2)return 'Desarmar';
  return null;
}
function bombBoom(auth){
  const p=new T.Vector3(BOMB.x,BOMB.y+.5,BOMB.z);
  for(let i=0;i<5;i++)setTimeout(()=>{const b=booms.find(q=>q.life<=0)||booms[0];b.m.position.copy(p).add(new T.Vector3(rnd(-3,3),rnd(0,3),rnd(-3,3)));b.life=.45;b.m.visible=true},i*90);
  sfx.boom(1);shake=Math.max(shake,.8);burst(p,0xff9a2a,30,12);if(BOMB.m)BOMB.m.visible=false;
  if(!auth)return;for(const f of fighters){if(!f.alive)continue;const d=Math.hypot(f.pos.x-p.x,f.pos.z-p.z,(f.pos.y-p.y)*.6);if(d<16)damageFighter(f,d<10?500:500*(1-(d-10)/6),null,false,null,'bomb')}
}
function bombTick(dt){
  if(!bombMode()||!mode||LOBBY)return;const B_=BOMB,auth=isAuthority();
  if(auth&&ZR.phase==='play'&&prepT<=0&&!matchOver){
    if(B_.st==='carry'){const c=fighterById(B_.by);
      if(!c||!c.alive||c.team!==atkTeam()){if(c){B_.x=c.pos.x;B_.y=groundAt(c.pos.x,c.pos.z,c.pos.y+.5,.1);B_.z=c.pos.z}B_.st='drop';B_.by='';B_.pp=0;objEvent('A bomba caiu no chão!');bombNet()}
      else{B_.x=c.pos.x;B_.y=c.pos.y;B_.z=c.pos.z;const q=siteAt(c.pos);
        if(q&&holding(c)&&(c.moveAmt||0)<.3&&c.ground){B_.pp+=dt/PLANT_T;
          if(B_.pp>=1){B_.st='plant';B_.site=q.n;B_.t=BOMB_T;B_.pp=0;B_.y=groundAt(c.pos.x,c.pos.z,c.pos.y+.5,.1);
            if(c.kind!=='remote')c.money=(c.money||0)+300;else if(mode==='mp')broadcast({t:'bonus',to:c.id,m:300});
            objEvent((c===me?'Você plantou':c.name+' plantou')+' a bomba no local '+q.n+'!');bombNet()}}
        else B_.pp=0}}
    else if(B_.st==='drop'){for(const f of fighters){if(!f.alive||f.team!==atkTeam())continue;if(Math.hypot(f.pos.x-B_.x,f.pos.z-B_.z)<1.5&&Math.abs(f.pos.y-B_.y)<2){B_.st='carry';B_.by=f.id;objEvent((f===me?'Você pegou':f.name+' pegou')+' a bomba');bombNet();bombTell();break}}}
    else if(B_.st==='plant'){B_.t-=dt;
      let df=null;for(const f of fighters){if(!f.alive||f.team===atkTeam()||!holding(f))continue;if(Math.hypot(f.pos.x-B_.x,f.pos.z-B_.z)<1.8&&Math.abs(f.pos.y-B_.y)<2){df=f;break}}
      if(df){if(B_.dBy!==df.id){B_.dBy=df.id;B_.dp=0}B_.dp+=dt/DEFUSE_T;if(B_.dp>=1){B_.st='def';objEvent((df===me?'Você desarmou':df.name+' desarmou')+' a bomba!');bombNet()}}
      else{B_.dp=0;B_.dBy=''}
      if(B_.st==='plant'&&B_.t<=0){B_.st='boom';bombNet();bombBoom(true)}}
    bombNetT-=dt;if(bombNetT<=0)bombNet();
  }else if(!auth&&B_.st==='plant')B_.t=Math.max(0,B_.t-dt);
  const m=bombMesh();m.visible=B_.st==='drop'||B_.st==='plant'||B_.st==='def'||B_.st==='carry';
  if(B_.st==='carry'){const c=fighterById(B_.by);if(c&&c.alive&&c.model.g.visible){const sy=Math.sin(c.yaw),cy=Math.cos(c.yaw);m.position.set(c.pos.x+sy*.33,c.pos.y+(c.stance===2?.45:.95),c.pos.z+cy*.33);m.rotation.set(Math.PI/2,c.yaw,0,'YXZ')}else m.visible=false}
  else{m.position.set(B_.x,B_.y,B_.z);m.rotation.set(0,0,0)}
  const led=m.userData.led;
  if(B_.st==='plant'){B_.beep-=dt;const iv=clamp(B_.t/BOMB_T,.07,1)*1.1;if(B_.beep<=0){B_.beep=iv;const d=m.position.distanceTo(me.pos);tone(1900,1900,.08,clamp(.13-d/320,.01,.13),'square');led.visible=true}else if(B_.beep<iv-.12)led.visible=false}
  else led.visible=B_.st!=='def';
  // texto do objetivo
  const who=id=>{const f=fighterById(id);return f===me?'você':f?f.name:'?'};
  let t_=(me.team===atkTeam()?'ATAQUE':'DEFESA')+' · vivos '+aliveCount(atkTeam())+'×'+aliveCount(1-atkTeam())+' · ';
  if(B_.st==='carry')t_+='Bomba com '+who(B_.by)+(B_.pp>0?' · plantando '+Math.round(B_.pp*100)+'%':'');
  else if(B_.st==='drop')t_+='Bomba no chão';
  else if(B_.st==='plant')t_+='Bomba no local '+B_.site+' · '+Math.ceil(B_.t)+' s'+(B_.dp>0?' · desarmando '+Math.round(B_.dp*100)+'%':'');
  else if(B_.st==='def')t_+='Bomba desarmada';else if(B_.st==='boom')t_+='A bomba explodiu';else t_+='Locais A e B';
  txt('objHud',t_);
  document.body.classList.toggle('bombplant',B_.st==='plant');
}
/* ---------- rei ---------- */
const isKing=f=>G.mode==='rei'&&ZR.kings&&ZR.kings[f.team]===f.id;
function chooseKings(){
  if(!isAuthority())return;ZR.kings=[0,1].map(t=>{const c=fighters.filter(f=>f.team===t&&f.alive);return c.length?pick(c).id:''});
  applyKings();if(mode==='mp')broadcast({t:'king',k:ZR.kings});
}
function applyKings(){
  for(const f of fighters){if(f.kind==='remote')continue;if(isKing(f)){f.maxHp=250;f.hp=250;if(f===me)banner('Você é o rei!','Seu time precisa te proteger. Se você cair, o time perde a rodada.',3)}}
  if(ZR.kings&&!ZR.kings.includes(me.id)){const mk=fighterById(ZR.kings[me.team]);if(mk)sub('Proteja o rei: '+mk.name,2.5)}
}
/* ---------- infecção ---------- */
function infectStart(){
  if(!isAuthority()||G.mode!=='infec')return;const c=fighters.filter(f=>f.alive&&f.team===0);if(!c.length)return;
  const z=pick(c);ZR.zero=true;banner('O zumbi apareceu!',(z===me?'Você':z.name)+' foi infectado. Fuja ou atire!',3);
  if(mode==='mp')broadcast({t:'zero',id:z.id});infectFighter(z);
}
function infectFighter(f){if(f.kind==='remote'){broadcast({t:'team',id:f.id,tm:1,z:1});setTeam(f,1);return}setTeam(f,1);if(f.alive){setZombie(f,true);f.protect=0}}
/* ---------- bandeira e domínio ---------- */
const MAPOBJ={
  praia:{flags:[{x:-28.5,y:0,z:0},{x:28.5,y:0,z:0}],dom:[{x:-3,y:0,z:-12,n:'A'},{x:0,y:0,z:3.5,n:'B'},{x:3,y:0,z:12.5,n:'C'}],sites:[{n:'A',x:23,y:0,z:-13,r:4},{n:'B',x:23,y:0,z:13,r:4}]},
  predio:{flags:[{x:-15,y:0,z:-8},{x:15,y:0,z:8}],dom:[{x:-3,y:0,z:-12,n:'A'},{x:0,y:0,z:0,n:'B'},{x:4,y:8,z:10,n:'C'}],sites:[{n:'A',x:14,y:0,z:8,r:4},{n:'B',x:12,y:4,z:-6,r:4}]},
  navio:{flags:[{x:-34,y:3,z:0},{x:21,y:3,z:0}],dom:[{x:-22,y:0,z:24,n:'A'},{x:0,y:0,z:-1.5,n:'B'},{x:10,y:3,z:-8.5,n:'C'}],sites:[{n:'A',x:18,y:0,z:24,r:4.5},{n:'B',x:11,y:3,z:-9,r:3.5}]},
  neve:{flags:[{x:-42,y:0,z:0},{x:42,y:0,z:0}],dom:[{x:0,y:0,z:-25,n:'A'},{x:0,y:0,z:0,n:'B'},{x:0,y:6,z:25,n:'C'}],sites:[{n:'A',x:22,y:0,z:-17,r:4.5},{n:'B',x:24,y:0,z:15,r:4.5}]},
  shopping:{flags:[{x:-40,y:0,z:0},{x:40,y:0,z:0}],dom:[{x:-30,y:0,z:0,n:'A'},{x:0,y:4.5,z:10,n:'B'},{x:30,y:0,z:0,n:'C'}],sites:[{n:'A',x:25,y:0,z:-10,r:4.5},{n:'B',x:18,y:4.5,z:10,r:4.5}]},
  lua:{flags:[{x:-40,y:0,z:0},{x:40,y:0,z:0}],dom:[{x:24,y:0,z:-20,n:'A'},{x:3,y:0,z:1.5,n:'B'},{x:23,y:.9,z:20,n:'C'}],sites:[{n:'A',x:24,y:0,z:-20,r:4.5},{n:'B',x:23,y:.9,z:20,r:4.5}]},
  fazenda:{flags:[{x:-40,y:0,z:0},{x:40,y:0,z:0}],dom:[{x:24,y:0,z:-21,n:'A'},{x:-1,y:0,z:1,n:'B'},{x:24,y:0,z:19,n:'C'}],sites:[{n:'A',x:24,y:0,z:-21,r:4.5},{n:'B',x:24,y:0,z:19,r:4.5}]},
  metro:{flags:[{x:-40,y:5.4,z:-20},{x:40,y:5.4,z:-20}],dom:[{x:30,y:1.2,z:-9,n:'A'},{x:0,y:5.4,z:0,n:'B'},{x:28,y:5.4,z:18,n:'C'}],sites:[{n:'A',x:30,y:1.2,z:-9,r:4},{n:'B',x:28,y:5.4,z:18,r:4}]},
  castelo:{flags:[{x:-40,y:0,z:0},{x:14,y:0,z:0}],dom:[{x:-1.5,y:0,z:1.5,n:'A'},{x:-11,y:0,z:-2,n:'B'},{x:14,y:0,z:-11,n:'C'}],sites:[{n:'A',x:-1.5,y:0,z:1.5,r:3.5},{n:'B',x:14,y:0,z:-11,r:3.5}]},
  represa:{flags:[{x:-40,y:2,z:0},{x:40,y:2,z:0}],dom:[{x:22,y:2,z:-19,n:'A'},{x:0,y:0,z:-6,n:'B'},{x:23,y:2,z:19,n:'C'}],sites:[{n:'A',x:22,y:2,z:-19,r:4.5},{n:'B',x:23,y:2,z:19,r:4.5}]}
};
let CF=[],DP=[],objNetT=0,domT=0;
function snapPt(p){const n=nearestNode(p);return n?{x:n.x,y:n.y,z:n.z}:{x:p.x,y:p.y,z:p.z}}
function objSetup(){
  CF=[];DP=[];const O=MAPOBJ[mapName];$('objHud').textContent='';cache.objHud='';document.body.classList.toggle('objmode',G.mode==='ctf'||G.mode==='dom'||G.mode==='bomba');bombSetup();
  if(!O)return;
  if(G.mode==='ctf')CF=[0,1].map(t=>{const h=snapPt(O.flags[t]);const g=new T.Group();const pole=new T.Mesh(new T.CylinderGeometry(.06,.06,2.6,6),M(0xf3efe6));pole.position.y=1.3;
    const cl=new T.Mesh(boxGeo(.08,.8,1.2),Basic(TEAMC[t]));cl.position.set(0,2.15,.62);g.add(pole,cl);world.add(g);
    const ring=new T.Mesh(new T.RingGeometry(1.7,2.1,40),Basic(TEAMC[t],{transparent:true,opacity:.55,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(h.x,h.y+.04,h.z);world.add(ring);
    return {t,st:'base',x:h.x,y:h.y,z:h.z,by:'',dt:0,home:h,g}});
  if(G.mode==='dom')DP=O.dom.map(p=>{const h=snapPt(p);const ring=new T.Mesh(new T.RingGeometry(3.4,3.9,48),Basic(0xffffff,{transparent:true,opacity:.6,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(h.x,h.y+.05,h.z);world.add(ring);
    const beam=new T.Mesh(new T.CylinderGeometry(.12,.12,6,8),Basic(0xffffff,{transparent:true,opacity:.35,depthWrite:false}));beam.position.set(h.x,h.y+3,h.z);world.add(beam);
    floorLetter(p.n,h.x,h.y,h.z,2.4);return {n:p.n,x:h.x,y:h.y,z:h.z,r:3.7,own:-1,p:0,ring,beam}});
}
function objReset(){for(const F of CF){F.st='base';F.by='';Object.assign(F,{x:F.home.x,y:F.home.y,z:F.home.z})}for(const P of DP){P.own=-1;P.p=0}}
function objEvent(m){feed(m,'',false,true);sub(m,2.2);announce(m);if(mode==='mp'&&NET.host)broadcast({t:'oev',m})}
function announce(m){const r=[[/plant/,'Bomba plantada'],[/desarm/,'Bomba desarmada'],[/caiu no chão/,'A bomba caiu'],[/capturou a bandeira/,'Bandeira capturada'],[/pegou a bandeira|pegou a bandeira/,'Bandeira roubada'],[/devolveu/,'Bandeira devolvida'],[/dominado/,'Ponto dominado'],[/rei .* caiu/,'O rei caiu']];for(const [re,t] of r)if(re.test(m)){say(t);return}}
const carrierOf=f=>CF.find(F=>F.st==='carry'&&F.by===f.id);
function objTick(dt){
  if(!mode||LOBBY)return;
  if(CF.length){
    if(isAuthority()&&!matchOver&&prepT<=0){
      for(const F of CF){
        if(F.st==='carry'){const c=fighterById(F.by);
          if(!c||!c.alive){F.st='drop';F.dt=20;if(c){F.x=c.pos.x;F.y=c.pos.y;F.z=c.pos.z}objEvent('A bandeira '+(F.t?'azul':'vermelha')+' caiu!');objNetT=0}
          else{F.x=c.pos.x;F.y=c.pos.y;F.z=c.pos.z;const home=CF[c.team];
            if(home.st==='base'&&Math.hypot(c.pos.x-home.home.x,c.pos.z-home.home.z)<2.3&&Math.abs(c.pos.y-home.home.y)<2){TS[c.team]++;F.st='base';F.by='';Object.assign(F,{x:F.home.x,y:F.home.y,z:F.home.z});objEvent((c===me?'Você':c.name)+' capturou a bandeira! '+TEAMN[0]+' '+TS[0]+' × '+TS[1]+' '+TEAMN[1]);objNetT=0;if(TS[c.team]>=G.limit)endMatch()}}}
        else{
          if(F.st==='drop'){F.dt-=dt;if(F.dt<=0){F.st='base';Object.assign(F,{x:F.home.x,y:F.home.y,z:F.home.z});objEvent('A bandeira '+(F.t?'azul':'vermelha')+' voltou para a base');objNetT=0}}
          for(const f of fighters){if(!f.alive||Math.hypot(f.pos.x-F.x,f.pos.z-F.z)>1.6||Math.abs(f.pos.y-F.y)>2)continue;
            if(f.team!==F.t&&!carrierOf(f)){F.st='carry';F.by=f.id;objEvent((f===me?'Você pegou':f.name+' pegou')+' a bandeira '+(F.t?'azul':'vermelha')+'!');objNetT=0;break}
            if(f.team===F.t&&F.st==='drop'){F.st='base';Object.assign(F,{x:F.home.x,y:F.home.y,z:F.home.z});objEvent((f===me?'Você':f.name)+' devolveu a bandeira');objNetT=0;break}}
        }
      }
    }
    for(const F of CF){let x=F.x,y=F.y,z=F.z,s_=1;if(F.st==='carry'){const c=fighterById(F.by);if(c){x=c.pos.x;y=c.pos.y+1.2;z=c.pos.z;s_=.6}}F.g.position.set(x,y,z);F.g.scale.setScalar(s_);F.g.rotation.y+=dt*.8}
    const mine=CF[me.team<0?0:me.team],th=CF[me.team===1?0:1],stx=F=>F.st==='base'?'na base':F.st==='drop'?'caída':'com '+((fighterById(F.by)===me)?'você':(fighterById(F.by)||{}).name);
    txt('objHud','Sua bandeira: '+stx(mine)+' · Inimiga: '+stx(th)+' · '+G.limit+' capturas vencem');
  }
  if(DP.length){
    if(isAuthority()&&!matchOver&&prepT<=0){
      for(const P of DP){const n=[0,0];for(const f of fighters)if(f.alive&&f.team>=0&&Math.hypot(f.pos.x-P.x,f.pos.z-P.z)<P.r&&Math.abs(f.pos.y-P.y)<2.5)n[f.team]++;
        const sp=dt/4;if(n[0]&&!n[1])P.p=Math.max(-1,P.p-sp*Math.min(2,n[0]));else if(n[1]&&!n[0])P.p=Math.min(1,P.p+sp*Math.min(2,n[1]));
        const no=P.p<=-1?0:P.p>=1?1:(P.own===0&&P.p<0)||(P.own===1&&P.p>0)?P.own:-1;
        if(no!==P.own){P.own=no;objNetT=0;if(no>=0)objEvent('Ponto '+P.n+' dominado pelo '+TEAMN[no]);else objEvent('Ponto '+P.n+' está neutro')}}
      domT+=dt;if(domT>=1){domT=0;for(const P of DP)if(P.own>=0)TS[P.own]++;if(TS[0]>=G.limit||TS[1]>=G.limit)endMatch()}
    }
    for(const P of DP){const c=P.own<0?0xffffff:TEAMC[P.own];P.ring.material.color.setHex(c);P.beam.material.color.setHex(c);P.beam.material.opacity=.25+Math.abs(P.p)*.25}
    const key=DP.map(P=>P.own+':'+Math.round(P.p*10)).join();if(cache.dom!==key){cache.dom=key;const el=$('objHud');el.textContent='';for(const P of DP){const sp=document.createElement('span');sp.className='dp'+(P.own===0?' tR':P.own===1?' tB':'');sp.textContent=P.n;sp.style.setProperty('--p',Math.abs(P.p));el.append(sp)}const t=document.createElement('small');t.textContent=G.limit+' pontos vencem';el.append(t)}
  }
  if(G.mode==='rei')for(const f of fighters){const k=isKing(f)&&f.alive;if(k&&(!f.crown||f.crown.parent!==f.model.g)){f.crown=new T.Mesh(new T.CylinderGeometry(.32,.26,.28,7,1,true),M(0xffd23a,{metalness:.7,roughness:.3,side:T.DoubleSide,emissive:0x6a4a00}));f.crown.position.y=2.25;f.model.g.add(f.crown)}if(f.crown)f.crown.visible=k}
  if(mode==='mp'&&NET.host&&(CF.length||DP.length)){objNetT-=dt;if(objNetT<=0){objNetT=.5;broadcast({t:'obj',cf:CF.map(F=>[F.st,+F.x.toFixed(2),+F.y.toFixed(2),+F.z.toFixed(2),F.by]),dp:DP.map(P=>[P.own,+P.p.toFixed(2)])})}}
}
function botObj(f){
  if(G.mode==='ctf'&&CF.length&&f.team>=0){const mine=CF[f.team],th=CF[1-f.team];
    if(th.st==='carry'&&th.by===f.id)return mine.home;
    if(mine.st==='drop')return mine;if(mine.st==='carry'){const c=fighterById(mine.by);if(c&&f.bot.role!==2)return c.pos}
    if(f.bot.role==null)f.bot.role=fighters.filter(o=>o.bot&&o.team===f.team).indexOf(f)%2===0?1:2;
    if(f.bot.role===1){if(th.st==='carry'){const c=fighterById(th.by);return c?c.pos:th}return th}
    return {x:mine.home.x+rnd(-4,4),y:mine.home.y,z:mine.home.z+rnd(-4,4)}}
  if(G.mode==='dom'&&DP.length&&f.team>=0){const B=f.bot;let P=B.dp!=null?DP[B.dp]:null;
    if(!P||(P.own===f.team&&Math.random()<.3)){const c=DP.filter(q=>q.own!==f.team);const L=c.length?c:DP;P=L.reduce((a,q)=>Math.hypot(q.x-f.pos.x,q.z-f.pos.z)+rnd(0,12)<Math.hypot(a.x-f.pos.x,a.z-f.pos.z)?q:a,L[0]);B.dp=DP.indexOf(P)}
    return {x:P.x+rnd(-2,2),y:P.y,z:P.z+rnd(-2,2)}}
  if(bombMode()&&f.team>=0&&SITES.length){const B_=BOMB,site=SITES.find(q=>q.n===(B_.site||ZR.bsite))||SITES[0];
    if(f.team===atkTeam()){
      if(B_.st==='carry'&&B_.by===f.id)return site;
      if(B_.st==='drop'){const near=fighters.filter(o=>o.alive&&o.team===f.team).sort((a,b)=>Math.hypot(a.pos.x-B_.x,a.pos.z-B_.z)-Math.hypot(b.pos.x-B_.x,b.pos.z-B_.z))[0];if(near===f)return {x:B_.x,y:B_.y,z:B_.z}}
      if(B_.st==='plant')return {x:B_.x+rnd(-6,6),y:B_.y,z:B_.z+rnd(-6,6)};
      if(B_.st==='carry'){const c=fighterById(B_.by);if(c&&Math.random()<.5)return {x:c.pos.x+rnd(-3,3),y:c.pos.y,z:c.pos.z+rnd(-3,3)}}
      return {x:site.x+rnd(-4,4),y:site.y,z:site.z+rnd(-4,4)}}
    if(B_.st==='plant')return {x:B_.x,y:B_.y,z:B_.z};
    if(f.bot.role==null)f.bot.role=fighters.filter(o=>o.bot&&o.team===f.team).indexOf(f)%2;
    if(aliveCount(atkTeam())<=1||matchT<45){const t_=fighters.filter(o=>o.alive&&o.team===atkTeam())[0];if(t_&&(f.bot.role===1||matchT<30))return {x:t_.pos.x,y:t_.pos.y,z:t_.pos.z}}
    const q=SITES[f.bot.role%SITES.length];return {x:q.x+rnd(-5,5),y:q.y,z:q.z+rnd(-5,5)}}
  if(G.mode==='rei'&&isKing(f)){const sp=TSPAWNS[f.team]&&TSPAWNS[f.team][0];if(sp)return {x:sp.x+rnd(-3,3),y:sp.y,z:sp.z+rnd(-3,3)}}
  return null;
}
function onKill(vid,vname,vteam,bid,bname,bteam,head){
  const k=fighters.find(f=>f.id===bid&&f.kind!=='remote');
  if(k===me&&bid!==vid){me.streak=(me.streak||0)+1;if(streakOk()){if(me.streak===3)grantReward('radar');else if(me.streak===5)grantReward('air');else if(me.streak===8)grantReward('air')}const n_=performance.now();me.multi=n_-(me.lastK||0)<4000?(me.multi||1)+1:1;me.lastK=n_;if(me.multi===2)say('Abate duplo!');else if(me.multi===3)say('Abate triplo!');else if(me.multi>=4)say('Imparável!')}
  if(v_isMe(vid))me.streak=0;
  if(k&&bid!==vid){k.kills++;if(shopMode()){const g=300+(head?100:0);k.money=(k.money||0)+g;if(k===me)sub('+$'+g+(head?' (tiro na cabeça)':''),1.2)}}
  if(G.mode==='tdm'&&bteam>=0&&bteam!==vteam&&isAuthority())TS[bteam]++;
  if(G.mode==='rei'&&isAuthority()&&ZR.phase==='play'&&ZR.kings&&ZR.kings[vteam]===vid&&ZR.kd==null){ZR.kd=vteam;objEvent('O rei '+(vteam?'azul':'vermelho')+' caiu!')}
  if(bid)feed(bid===me.id?'Você':bname,vid===me.id?'você':vname,head,false,bteam,vteam);recKill(bid===me.id?'Você':bname||'?',vid===me.id?'você':vname,head,bid===me.id&&vid!==me.id);
  if(bid===me.id&&head)headT=.3;
  checkEnd();
}
const v_isMe=id=>id===me.id;
const streakOk=()=>mode!=='training'&&!['bomba','coop','zombi'].includes(G.mode)&&!me.zombie;
const REWN={radar:'Radar',air:'Ataque aéreo'};
function grantReward(r){me.rewards=me.rewards||[];me.rewards.push(r);banner(REWN[r]+' liberado!',me.streak+' abates seguidos · toque no botão para usar',2.5);say(REWN[r]+' liberado');sfx.pick()}
function useReward(){
  if(!me.rewards||!me.rewards.length||!me.alive)return;const r=me.rewards.shift();
  if(r==='radar'){me.radarT=30;banner('Radar ligado','Inimigos aparecem no mapa por 30 s',2);say('Radar ligado')}
  else if(r==='air'){const h=cast(camPos,camDir,1,me);let p=h.p;if(h.t>90)p=camPos.clone().addScaledVector(camDir,90);p.y=groundAt(p.x,p.z,p.y+.5,.1);airStrike(p,me);if(mode==='mp')netSend({t:'air',id:me.id,p:v3(p)});say('Ataque aéreo a caminho')}
}
function airStrike(p,owner){
  const ring=new T.Mesh(new T.RingGeometry(5.3,6,40),Basic(0xff3a2a,{transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(p.x,p.y+.08,p.z);scene.add(ring);
  tone(900,500,.9,.05,'sawtooth');setTimeout(()=>tone(900,500,.9,.05,'sawtooth'),900);
  const plane=new T.Group();const fu=new T.Mesh(boxGeo(1,.6,4),M(0x5a6470,{metalness:.5}));const wi=new T.Mesh(boxGeo(6,.12,1.2),M(0x5a6470,{metalness:.5}));plane.add(fu,wi);plane.position.set(p.x-60,p.y+24,p.z);plane.rotation.y=Math.PI/2;scene.add(plane);
  const t0=performance.now(),fly=()=>{const k=(performance.now()-t0)/2600;plane.position.x=p.x-60+120*k;if(k<1&&mode)requestAnimationFrame(fly);else scene.remove(plane)};requestAnimationFrame(fly);
  for(let i=0;i<6;i++)setTimeout(()=>{if(!mode)return;const q=new T.Vector3(p.x+rnd(-5,5),p.y+.4,p.z+rnd(-5,5));explode(q,owner,{dmg:120,r:5.5});if(i===5)scene.remove(ring)},1300+i*160);
}
const isAuthority=()=>mode==='local'||(mode==='mp'&&NET.host);
function checkEnd(){
  if(!isAuthority()||matchOver)return;
  if(G.mode!=='tdm'&&G.mode!=='dm')return;
  if(teamMode()){if(G.limit&&(TS[0]>=G.limit||TS[1]>=G.limit))endMatch()}
  else if(G.limit&&fighters.some(f=>f.kills>=G.limit))endMatch();
}
function throwRock(f,dir){
  const acid=f.zt==='cuspidor';
  if(prepT>0||LOBBY||!f.zombie||f.rockCd>0||!f.alive)return;f.rockCd=4;f.act=.6;f.actName='throw';f.protect=0;
  const p=new T.Vector3(f.pos.x,f.pos.y+f.eye,f.pos.z),v=grenadeVel(dir||fighterAim(f,new T.Vector3())).multiplyScalar(1.3);
  const k=acid?'acid':'rock';if(acid){v.multiplyScalar(1.25);f.rockCd=2.5}addProj(p,v,f,k);if(mode==='mp')netSend({t:'proj',id:f.id,k,p:v3(p),v:v3(v)});
}
function throwGrenade(f,dir){
  if(prepT>0||LOBBY)return;
  if(f.zombie)return throwRock(f,dir);
  if(nadeN(f)<=0||!f.alive||!G.gren||f.stun>0)return;const k=THROW[f.thr]?f.thr:'gren';f.nades[k]--;f.protect=0;
  const p=new T.Vector3(f.pos.x,f.pos.y+f.eye-.2,f.pos.z),v=grenadeVel(dir||fighterAim(f,new T.Vector3()));
  addGrenade(p,v,f,k);if(mode==='mp')netSend({t:'gren',id:f.id,p:v3(p),v:v3(v),k});
  if(!f.nades[k])cycleNade(f,true);
}
const nadeN=f=>(f.nades&&f.nades[f.thr])|0;
function cycleNade(f,quiet){
  if(f.zombie||!f.nades)return;const i0=Math.max(0,NADES.indexOf(f.thr));
  for(let i=1;i<=NADES.length;i++){const k=NADES[(i0+i)%NADES.length];if(f.nades[k]>0){f.thr=k;if(f===me&&!quiet){sfx.pin();sub(THROW[k].name+' · '+f.nades[k],1)}return}}
}
/* ---- fumaça e flash ---- */
const smokes=[];let smokeTex=null;const _sv=new T.Vector3();
function smokeTexture(){if(smokeTex)return smokeTex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const gr=x.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.55,'rgba(255,255,255,.75)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);smokeTex=new T.CanvasTexture(c);return smokeTex}
const SMOKE_T=13;
function addSmoke(p){
  const g=groundAt(p.x,p.z,p.y+.5,.1),S_={p:new T.Vector3(p.x,g,p.z),t:SMOKE_T,sp:[]};
  for(let i=0;i<30;i++){const m=new T.Sprite(new T.SpriteMaterial({map:smokeTexture(),color:i%3?0x9aa3a8:0x848d92,transparent:true,opacity:0,depthWrite:false}));const a=rnd(0,6.28),r=Math.sqrt(Math.random())*3.4;
    m.position.set(p.x+Math.cos(a)*r,g+rnd(.4,3.6),p.z+Math.sin(a)*r);m.userData.s=rnd(4.5,6.5);m.scale.setScalar(.5);scene.add(m);S_.sp.push(m)}
  smokes.push(S_);noise(1.2,.25*clamp(1.2-p.distanceTo(me.pos)/40,.1,1),'lowpass',600);
}
function smokeTick(dt){
  for(let i=smokes.length-1;i>=0;i--){const s=smokes[i];s.t-=dt;const age=SMOKE_T-s.t,k=Math.min(1,age/1.2),fade=Math.min(1,s.t/2);
    for(const m of s.sp){m.scale.setScalar(m.userData.s*(.3+.7*k));m.material.opacity=fade*Math.min(1,age*2);m.position.y+=dt*.05}
    if(s.t<=0){for(const m of s.sp){scene.remove(m);m.material.dispose()}smokes.splice(i,1)}}
}
function clearSmokes(){for(const s of smokes)for(const m of s.sp){scene.remove(m);m.material.dispose()}smokes.length=0}
function smokeBlock(a,b){
  for(const s of smokes){if(s.t<1.2||SMOKE_T-s.t<.6)continue;const c=_sv.set(s.p.x,s.p.y+1.6,s.p.z);
    const abx=b.x-a.x,aby=b.y-a.y,abz=b.z-a.z,L2=abx*abx+aby*aby+abz*abz||1;const t=clamp(((c.x-a.x)*abx+(c.y-a.y)*aby+(c.z-a.z)*abz)/L2,0,1);
    const dx=a.x+abx*t-c.x,dy=(a.y+aby*t-c.y)*1.3,dz=a.z+abz*t-c.z;if(dx*dx+dy*dy+dz*dz<3.7*3.7)return true}
  return false;
}
const seeLos=(a,b)=>los(a,b)&&!smokeBlock(a,b);
let flashFx=0;
function flashBang(p,owner){
  burst(p,0xffffff,14,7);const dist=p.distanceTo(me.pos);noise(.45,.6*clamp(1.2-dist/40,.1,1),'highpass',2200);
  const fp=p.clone();fp.y+=.25;
  for(const f of fighters){
    if(!f.alive||(f!==me&&!(f.kind==='bot'&&isAuthority())))continue;
    const e=new T.Vector3(f.pos.x,f.pos.y+f.eye,f.pos.z),d=e.distanceTo(fp);if(d>24||!seeLos(e,fp))continue;
    const dir=fp.clone().sub(e).normalize(),look=f===me?camDir:fighterAim(f,new T.Vector3()),dot=look.dot(dir);
    let k=(1-d/24)*(dot>.55?1:dot>.1?.45:.12);if(d<3)k=Math.max(k,.6);const tt=k*5;
    if(tt>.3){f.blind=Math.max(f.blind||0,tt);if(f===me){flashFx=Math.max(flashFx,tt);tone(3200,3100,Math.min(3,tt),.04,'sine');sub('Você está cego!',1.2)}}
  }
}
const grenadeVel=d=>d.clone().multiplyScalar(15).add(new T.Vector3(0,4.5,0));
function grenMesh(k){const g=new T.Group();g.add(new T.Mesh(grenGeo,grenMat));if(THROW[k].tint!=null){const b=new T.Mesh(new T.TorusGeometry(.14,.04,6,14),Basic(THROW[k].tint));b.rotation.x=Math.PI/2;g.add(b)}const pr=prop(GUNS+THROW[k].model+'.gltf',0,-.2,0,{parent:g,keep:true,h:.42,onload:()=>{g.children[0].visible=false}});return g}
function addGrenade(p,v,owner,k){k=THROW[k]?k:'gren';const m=grenMesh(k);m.position.copy(p);scene.add(m);grenades.push({m,v:v.clone(),fuse:k==='smoke'?1.6:k==='flash'?1.4:1.5,owner,k,stuck:null})}
const projs=[],fires=[],rockGeo=new T.DodecahedronGeometry(.2),rockMat=M(0x8a8178,{roughness:1}),acidMat=Basic(0x8dff3a);
function addProj(p,v,owner,k){
  let m;if(k==='rocket'){m=new T.Group();const b=new T.Mesh(new T.CylinderGeometry(.09,.09,.6,8),M(0x5a6b3a));b.rotation.x=Math.PI/2;m.add(b);const c=new T.Mesh(new T.ConeGeometry(.09,.25,8),M(0xd04a2a));c.rotation.x=-Math.PI/2;c.position.z=-.42;m.add(c);
    const fl=new T.Mesh(new T.ConeGeometry(.08,.4,8),Basic(0xffb04a,Object.assign({opacity:.9},ADD)));fl.rotation.x=Math.PI/2;fl.position.z=.5;m.add(fl)}
  else if(k==='rock'){m=new T.Mesh(rockGeo,rockMat)}
  else if(k==='acid'){m=new T.Mesh(rockGeo,acidMat);m.scale.setScalar(1.2)}
  else if(WEAP[k]&&WEAP[k].proj==='arrow'){m=new T.Group();const sh=new T.Mesh(new T.CylinderGeometry(.015,.015,.75,5),M(0x9a7a4a));sh.rotation.x=Math.PI/2;m.add(sh);const tp=new T.Mesh(new T.ConeGeometry(.03,.1,6),M(0x30343a,{metalness:.6}));tp.rotation.x=-Math.PI/2;tp.position.z=-.42;m.add(tp);const fe=new T.Mesh(boxGeo(.06,.002,.14),Basic(0xff5a4a));fe.position.z=.32;m.add(fe)}
  else m=grenMesh('gren');
  m.position.copy(p);scene.add(m);projs.push({m,v:v.clone(),owner,k,life:k==='rocket'?4:3.5,arrow:!!(WEAP[k]&&WEAP[k].proj==='arrow')});
}
function projTick(dt){
  for(let i=projs.length-1;i>=0;i--){
    const q=projs[i],W_=WEAP[q.k];if(q.stuckT!=null){q.stuckT-=dt;if(q.stuckT<=0){scene.remove(q.m);projs.splice(i,1)}continue}if(q.arrow)q.v.y-=W_.grav*GRAV*dt;else if(q.k==='rock')q.v.y-=20*GRAV*dt;else if(q.k==='acid')q.v.y-=12*GRAV*dt;else if(q.k!=='rocket')q.v.y-=14*GRAV*dt;
    const prev=q.m.position.clone(),step=q.v.length()*dt,dir=q.v.clone().normalize();
    let hitT=rayWorld(prev,dir,step),hit=hitT<step,hitF=null,hitH=false,hitE=null;q.life-=dt;const mg=q.arrow?.08:.35;
    for(const f of fighters){if(!f.alive||f===q.owner||(q.owner&&q.owner.team!=null&&!enemyOf(q.owner,f)&&q.owner.kind!=='remote'))continue;for(const hp of hitParts(f)){_c.set(hp[0],hp[1],hp[2]);const kk=raySphere(prev,dir,_c,hp[3]+mg);if((kk>-hp[3]&&kk<step)||_c.distanceTo(prev)<hp[3]+mg){if(kk<hitT||hitF===f){hit=true;hitT=Math.max(0,Math.min(hitT,kk));if(hitF!==f){hitF=f;hitH=false}if(hp[4])hitH=true}}}}
    for(const e of enemies){if(!e.dead&&hitCenter(e,_c).distanceTo(prev)<e.D.hitR+.3){hit=true;hitT=0;hitE=e}}
    if(q.arrow&&(hit||q.life<=0)){const own=q.owner&&q.owner.kind!=='remote';
      if(hitF){if(own)damageFighter(hitF,W_.dmg*(hitH?W_.head:1),q.owner,hitH,prev.clone(),q.k);scene.remove(q.m);projs.splice(i,1)}
      else if(hitE){if(own)damageEnemy(hitE,W_.dmg,prev.clone(),dir.x,dir.z,.8,q.owner);scene.remove(q.m);projs.splice(i,1)}
      else{q.m.position.copy(prev).addScaledVector(dir,Math.max(0,hitT-.25));q.stuckT=q.life<=0?0:5;burst(q.m.position.clone(),0xd9c9a0,2,1.5)}continue}
    if(q.k==='acid'&&(hit||q.life<=0)){burst(prev.clone(),0x8dff3a,10,3);if(hitF&&q.owner&&q.owner.kind!=='remote')damageFighter(hitF,18,q.owner,false,prev.clone(),'acid');scene.remove(q.m);projs.splice(i,1);continue}
    if(q.k==='rock'&&(hit||q.life<=0)){burst(prev.clone(),0x8a8178,6,3);if(hitF&&q.owner&&q.owner.kind!=='remote')damageFighter(hitF,15,q.owner,false,prev.clone(),'rock');scene.remove(q.m);projs.splice(i,1);continue}
    if(hit||q.life<=0){const at=prev.addScaledVector(dir,Math.max(0,hitT-.1));explode(at,q.owner,{dmg:W_.dmg,r:W_.blast});scene.remove(q.m);projs.splice(i,1);continue}
    q.m.position.addScaledVector(q.v,dt);
    if(q.k==='rocket'||q.arrow){q.m.lookAt(q.m.position.clone().sub(q.v));if(q.k==='rocket'&&Math.random()<dt*30)burst(q.m.position.clone(),0x999999,1,1)}else q.m.rotation.x+=dt*9;
  }
  for(let i=fires.length-1;i>=0;i--){
    const F=fires[i];F.t-=dt;F.tick-=dt;F.m.material.opacity=.35+Math.sin(time*20+i)*.12;F.m.scale.setScalar(1+Math.sin(time*7)*.05);
    if(Math.random()<dt*25)burst(new T.Vector3(F.p.x+rnd(-2.5,2.5),F.p.y+.2,F.p.z+rnd(-2.5,2.5)),pick([0xff7a1a,0xffc23a,0xff3a1a]),1,2.5);
    if(F.tick<=0){F.tick=.5;if(F.owner&&F.owner.kind!=='remote')for(const f of fighters){if(!f.alive||!enemyOf(F.owner,f))continue;if(Math.hypot(f.pos.x-F.p.x,f.pos.z-F.p.z)<3.2&&Math.abs(f.pos.y-F.p.y)<2)damageFighter(f,11,F.owner,false,null,'fire')}
      if(F.owner&&F.owner.kind!=='remote')for(const e of enemies){if(!e.dead&&Math.hypot(e.pos.x-F.p.x,e.pos.z-F.p.z)<3.2)damageEnemy(e,15,hitCenter(e,tmpC).clone(),0,0,0,F.owner)}}
    if(F.t<=0){scene.remove(F.m);fires.splice(i,1)}
  }
}
function addFire(p,owner){const g=groundAt(p.x,p.z,p.y+.5,.1);const m=new T.Mesh(new T.CircleGeometry(3.2,28),Basic(0xff6a1a,Object.assign({opacity:.4,side:T.DoubleSide},ADD)));m.rotation.x=-Math.PI/2;m.position.set(p.x,g+.06,p.z);scene.add(m);fires.push({p:new T.Vector3(p.x,g,p.z),t:4,tick:.2,owner,m})}
function stepGrenade(p,v,dt){
  v.y-=20*GRAV*dt;const prev=p.clone();p.addScaledVector(v,dt);let hit=false;
  for(const b of boxes){if(p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ&&p.y>b.minY&&p.y<b.maxY){hit=true;
    if(prev.y>=b.maxY){p.y=b.maxY+.01;v.y*=-.4;v.x*=.7;v.z*=.7}
    else if(prev.y<=b.minY){p.y=b.minY-.01;v.y=-Math.abs(v.y)*.3}
    else{p.x=prev.x;p.z=prev.z;v.x*=-.5;v.z*=-.5}}}
  return hit;
}
function explode(p,owner,o){const R=o&&o.r||6,D=o&&o.dmg||130;recBoom(p);
  const b=booms.find(b=>b.life<=0)||booms[0];b.m.position.copy(p);b.life=.45;b.m.visible=true;
  const dist=p.distanceTo(me.pos);sfx.boom(clamp(1.3-dist/40,.1,1));shake=Math.max(shake,clamp(.6-dist/30,0,.5));burst(p,0xff9a2a,16,8);
  if(!owner||owner.kind==='remote')return;
  for(const e of enemies){if(e.dead)continue;const dx=e.pos.x-p.x,dz=e.pos.z-p.z,d=Math.hypot(dx,dz,(e.D.hitY-p.y)*.5);if(d<R)damageEnemy(e,D*1.08*(1-d/(R+.5)),hitCenter(e,tmpC).clone(),dx,dz,7,owner)}
  for(const f of fighters){if(f===owner||!f.alive)continue;const c=new T.Vector3(f.pos.x,f.pos.y+(f.stance===2?.35:1),f.pos.z),d=c.distanceTo(p);if(d<R&&los(p.clone().add(new T.Vector3(0,.3,0)),c))damageFighter(f,D*(1-d/(R+.5)),owner,false,c,'gren')}
}
function startReload(f){
  if(f.cur!=='prim'||f.reload>0||f.mag>=WEAP[f.prim].mag)return;
  if(f.res<=0){if(f===me)sub('Sem balas na reserva! Pegue uma caixa amarela.',1.6);return}
  f.reload=WEAP[f.prim].reload;f.zoom=false;if(f===me)sfx.reload();
}
function swapWeapon(f,to){
  if(f.swing>0||f.zombie)return;const o=slotOrder(f);
  let s=to||o[(o.indexOf(f.slot)+1)%o.length];if(!o.includes(s))s='main';
  if(to&&s===f.slot)return;selectSlot(f,s);if(f===me)tone(700,500,.05,.05,'square');
}
function dash(f){if(!f.zombie||f.dashCd>0||!f.alive||f.stun>0)return;f.dashCd=zt(f).dashCd;f.dashT=.25;f.protect=0;f.stance=0;if(f===me)tone(200,600,.2,.1,'sawtooth')}
function useSkill(f){
  if(!SKILLS||f.skillCd>0||!f.alive)return;f.skillCd=22;f.cloneT=10;if(f===me){sfx.skill();banner('Clones das sombras!','',1.2)}
  ensureClones(f);for(const c of f.clones){c.g.visible=true;c.g.position.copy(f.pos)}
  if(mode==='mp'&&f===me)netSend({t:'clone',id:me.id});
}
const CLONE_OFF=[[-2.3,-.8],[2.3,-.8],[0,-3]];
function ensureClones(f){if(!f.clones)f.clones=[0,1,2].map(()=>{const h=makeProc(CHARS.ninja,true);h.g.visible=false;scene.add(h.g);h.cd=rnd(0,.3);return h})}

/* =================== física do lutador =================== */
function tryMantle(f){
  if(f.mantle||f.stance===2)return false;const fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw);
  for(const d of [.55,.85]){const px=f.pos.x+fx*d,pz=f.pos.z+fz*d,top=groundAt(px,pz,f.pos.y+2.35,.15),h=top-f.pos.y;
    if(h>.55&&h<=2.8&&!blockedAt(px,pz,top,.32)&&ceilAt(px,pz,top,.3)-top>1.75){f.mantle={t:0,dur:.32+h*.07,x0:f.pos.x,y0:f.pos.y,z0:f.pos.z,x1:px+fx*.2,y1:top+.02,z1:pz+fz*.2};f.vy=0;f.stance=0;if(f===me)noise(.12,.08,'lowpass',500);return true}}
  return false;
}
function moveFighter(f,vx,vz,jump,fly,dt){
  if(f.mantle){const M_=f.mantle;M_.t+=dt;const k=Math.min(1,M_.t/M_.dur),ky=Math.min(1,k*1.7),kx=k*k*(3-2*k);
    f.pos.set(M_.x0+(M_.x1-M_.x0)*kx,M_.y0+(M_.y1-M_.y0)*ky,M_.z0+(M_.z1-M_.z0)*kx);f.moveAmt=.4;f.ground=false;
    if(k>=1){f.mantle=null;f.ground=true;f.vy=0}return}
  const py=f.pos.y;
  if(f.dashT>0){f.dashT-=dt;vx=-Math.sin(f.yaw)*22;vz=-Math.cos(f.yaw)*22;if(Math.random()<dt*40)burst(_c.set(f.pos.x,f.pos.y+.5,f.pos.z).clone(),0x7dff6b,1,1)}
  if(ICE.length&&f.ground&&f.pos.y<.3&&ICE.some(r=>f.pos.x>r.x1&&f.pos.x<r.x2&&f.pos.z>r.z1&&f.pos.z<r.z2)){
    const k=1-Math.exp(-dt*1.6);f.ivx=(f.ivx||0)+(vx-(f.ivx||0))*k;f.ivz=(f.ivz||0)+(vz-(f.ivz||0))*k;vx=f.ivx;vz=f.ivz}
  else{f.ivx=vx;f.ivz=vz}
  f.lvx=vx;f.lvz=vz;
  if(WATER.length&&f.pos.y<(WATERM?WATERM.position.y+.35:.9)&&WATER.some(r=>f.pos.x>r.x1&&f.pos.x<r.x2&&f.pos.z>r.z1&&f.pos.z<r.z2)){const wk=WATERM&&WATERM.position.y>.9?.42:.6;vx*=wk;vz*=wk;if(f.moveAmt>.3&&Math.random()<dt*8)burst(_c.set(f.pos.x,.6,f.pos.z).clone(),0xbfe8ff,1,1.5)}
  f.pos.x+=vx*dt;f.pos.z+=vz*dt;
  pushOut(f.pos,.42,f.pos.y);
  for(const v of VEH){if(f.veh===v)continue;const dx=f.pos.x-v.x,dz=f.pos.z-v.z,d=Math.hypot(dx,dz);if(d<1.7&&d>.01&&Math.abs(f.pos.y-v.y)<1.6){f.pos.x=v.x+dx/d*1.7;f.pos.z=v.z+dz/d*1.7}}
  f.pos.x=clamp(f.pos.x,-BOUNDS.x,BOUNDS.x);f.pos.z=clamp(f.pos.z,-BOUNDS.z,BOUNDS.z);
  const wasFly=f.flying;
  f.flying=fly&&G.fly&&!f.zombie&&f.fuel>0&&!f.ground;
  if(f.flying){f.vy=Math.min(f.vy+42*dt,6.5);f.fuel=Math.max(0,f.fuel-20*dt)}else f.vy-=24*GRAV*dt;
  if(f.flying&&f===me&&Math.random()<dt*8)sfx.jet();
  if(jump&&f.ground){f.vy=f.jumpV||9.5;f.ground=false}
  const wasG=f.ground;
  f.pos.y+=f.vy*dt;
  const c=ceilAt(f.pos.x,f.pos.z,py,.3);
  if(f.pos.y+HEIGHT>c){f.pos.y=Math.max(py,c-HEIGHT);f.vy=Math.min(f.vy,0)}
  if(f.pos.y>16){f.pos.y=16;f.vy=Math.min(f.vy,0)}
  const g=groundAt(f.pos.x,f.pos.z,Math.max(py,f.pos.y),.28);
  if(f.pos.y<=g){f.pos.y=g;f.vy=0;f.ground=true}
  else if(wasG&&f.vy<=0&&f.pos.y-g<.55){f.pos.y=g;f.vy=0;f.ground=true}
  else f.ground=false;
  if(f.ground)f.fuel=Math.min(100,f.fuel+35*dt);
  f.moveAmt=Math.min(1,Math.hypot(vx,vz)/6);f.phase+=dt*Math.max(f.moveAmt,f.stance&&Math.hypot(vx,vz)>.3?.5:0)*11;
  f.eye+=(STANCE_EYE[f.stance||0]-f.eye)*Math.min(1,dt*10);
  if(f.pos.y<-8){const sp=pick(SPAWNS);f.pos.set(sp.x,sp.y,sp.z);f.vy=0}
}
function weaponTick(f,dt,wantFire,origin,dir,minT){
  f.fireCd-=dt;
  if(f.reload>0){f.reload-=dt;if(f.reload<=0){const n=Math.min(WEAP[f.prim].mag-f.mag,f.res);f.mag+=n;f.res-=n}}
  if(wantFire&&f.alive&&f.stun<=0){
    if(f.cur==='prim'){if(f.reload<=0&&f.fireCd<=0){if(f.mag>0)shoot(f,origin,dir,minT);else if(f.res>0)startReload(f);else if(f===me){sfx.empty();f.fireCd=.3;sub('Sem balas! Pegue uma caixa amarela ou use a espada.',1.6)}}}
    else if(f.swing<=0){f.swing=swingDur(f);f.swingHit=false;f.protect=0;if(f.zombie){f.act=.45;f.actName='atk'}if(f===me||f.kind==='bot')sfx.swing()}
  }
  if(f.swing>0){
    f.swing-=dt;const pr=1-f.swing/swingDur(f),MW=MELEE[f.mel]||MELEE.sword;
    if(!f.swingHit&&pr>.4&&f.kind!=='remote'){f.swingHit=true;
      const fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw);
      for(const e of enemies){if(e.dead)continue;const dx=e.pos.x-f.pos.x,dz=e.pos.z-f.pos.z,d=Math.hypot(dx,dz);if(d<MW.reach+.2+e.D.r*.5&&(dx*fx+dz*fz)/(d||1)>.25&&Math.abs(f.pos.y-e.pos.y)<2.5)damageEnemy(e,MW.dmg,hitCenter(e,tmpC).clone(),dx,dz,5,f)}
      for(const o of fighters){if(!enemyOf(f,o)||!o.alive)continue;const dx=o.pos.x-f.pos.x,dz=o.pos.z-f.pos.z,d=Math.hypot(dx,dz);if(d<MW.reach&&(dx*fx+dz*fz)/(d||1)>.25&&Math.abs(f.pos.y-o.pos.y)<1.6)damageFighter(o,MW.dmg*(f.mel==='claw'?zt(f).dmg:1),f,false,new T.Vector3(o.pos.x,o.pos.y+1,o.pos.z),f.mel)}
    }
  }
  if(G.gren&&!f.zombie&&f.nades&&!noNadeRegen()){const miss=NADES.find(k=>(f.nades[k]|0)<NADE_MAX[k]);
    if(miss){f.gRegen+=dt;if(f.gRegen>=12){f.gRegen=0;const k=(f.nades.gren|0)<NADE_MAX.gren?'gren':miss;f.nades[k]=(f.nades[k]|0)+1;if(!nadeN(f))f.thr=k}}else f.gRegen=0}
  if(f.blind>0)f.blind=Math.max(0,f.blind-dt);
  f.dashCd=Math.max(0,f.dashCd-dt);f.rockCd=Math.max(0,f.rockCd-dt);f.stun=Math.max(0,f.stun-dt);f.infect=Math.max(0,f.infect-dt);if(f.act>0)f.act-=dt;
  if(f.bleed>0&&f.alive&&f.kind!=='remote'){f.bleed-=dt;f.hp-=6*dt;if(Math.random()<dt*6)burst(_c.set(f.pos.x,f.pos.y+.9,f.pos.z).clone(),0xc0201a,1,1.5);if(f.hp<=0)killFighter(f,f.bleedBy,false,'claw')}
  f.skillCd=Math.max(0,f.skillCd-dt);f.lastHurt+=dt;if(f.radarT>0)f.radarT-=dt;
  if(f.protect>0)f.protect=Math.max(0,f.protect-dt);
  if(f.alive&&f.lastHurt>4&&f.hp<f.maxHp&&f.infect<=0&&f.bleed<=0)f.hp=Math.min(f.maxHp,f.hp+8*dt);
}

/* =================== estado do jogo =================== */
let mode=null,paused=false,time=0,matchT=0,matchOver=false,shake=0,hurtFx=0,hitT=0,headT=0,killer=null,killHead=false;
const press={fire:false,fly:false,gren:false,act:false},stick={x:0,y:0},keys=new Set();

/* =================== bots =================== */
const BOTD={facil:{err:[.07,.095],react:[.6,1.05],head:.05,turn:4,slow:3,smart:0,nade:0},
  medio:{err:[.03,.055],react:[.35,.7],head:.15,turn:6,slow:2.2,smart:1,nade:.25},
  dificil:{err:[.012,.025],react:[.16,.32],head:.32,turn:9,slow:1.35,smart:2,nade:.6}};
const BD=()=>BOTD[G.diff]||BOTD.medio;
// os bots ouvem tiros de inimigos por perto
function hearShot(f){if(!f.pos)return;for(const o of fighters){if(!o.bot||!o.alive||!enemyOf(o,f))continue;if(o.pos.distanceTo(f.pos)<34){o.bot.seen={x:f.pos.x,y:f.pos.y,z:f.pos.z,t:time};if(!o.bot.vis)o.bot.target=f}}}
// mira de granada: testa ângulos e escolhe o que cai mais perto do alvo
function botNadeDir(f,tp){
  const p0=new T.Vector3(f.pos.x,f.pos.y+f.eye-.2,f.pos.z),yaw=Math.atan2(tp.x-p0.x,tp.z-p0.z);let best=null,bd=1e9;
  for(let a=-.25;a<=1.05;a+=.1){const d=new T.Vector3(Math.sin(yaw)*Math.cos(a),Math.sin(a),Math.cos(yaw)*Math.cos(a)),p=p0.clone(),v=grenadeVel(d);
    for(let k=0;k<45;k++)stepGrenade(p,v,1/30);const e=Math.hypot(p.x-tp.x,p.z-tp.z)+Math.abs(p.y-tp.y)*.5;if(e<bd){bd=e;best=d}}
  return bd<4.5?best:null;
}
function botThrow(f,k,tp){if(!f.nades||!(f.nades[k]>0)||!G.gren)return false;const d=botNadeDir(f,tp);if(!d)return false;const keep=f.thr;f.thr=k;throwGrenade(f,d);if(f.nades[keep]>0)f.thr=keep;f.bot.nadeCd=rnd(7,12);return true}
// esconderijo: um ponto perto que o alvo não enxerga
function botCover(f,t){
  if(!NAV)return null;const eye=new T.Vector3(t.pos.x,t.pos.y+1.5,t.pos.z);let best=null,bd=1e9;
  for(let i=0;i<22;i++){const a=rnd(0,6.28),r=rnd(3,13),n=nearestNode({x:f.pos.x+Math.cos(a)*r,y:f.pos.y,z:f.pos.z+Math.sin(a)*r});if(!n)continue;
    if(los(_e2.set(n.x,n.y+1.3,n.z),eye))continue;const d=Math.hypot(n.x-f.pos.x,n.z-f.pos.z)-Math.hypot(n.x-t.pos.x,n.z-t.pos.z)*.3;if(d<bd){bd=d;best=n}}
  return best;
}
function botLeader(f){
  if(!teamMode()||f.team<0||f.zombie)return null;
  if(me.alive&&me.team===f.team&&me.joined)return me;
  return fighters.find(o=>o!==f&&o.alive&&o.team===f.team&&o.kind!=='remote')||null;
}
let botSeq=0;
function addBot(team){
  const i=botSeq++,f=makeFighter('bot','bot'+i+'-'+Math.floor(rnd(100,999)),'Bot '+BOTNAMES[i%BOTNAMES.length],pick(CHAR_IDS));
  f.money=MONEY0;f.owned=new Set(['pistol']);f.zt=pick(ZT_IDS);f.main=shopMode()?'':pick(BOT_GUNS);f.sec=pick(['pistol','pistol','revolver_s']);if(shopMode())f.sec='pistol';f.mel=pick(['sword','knife1','knife2','shovel']);f.thr='gren';
  f.bot=botBrain();
  setTeam(f,team);return f;
}
const _e1=new T.Vector3(),_e2=new T.Vector3(),_bd=new T.Vector3();
function pathStep(f,B,dt,turn){
  let vx=0,vz=0;const sp=6;
    if(B.path&&B.pi<B.path.length){
      const n=B.path[B.pi],prev=B.path[B.pi-1];let dx=n.x-f.pos.x,dz=n.z-f.pos.z,d=Math.hypot(dx,dz);
      if(n.gate&&!n.gate.open&&Math.hypot(n.gate.x-f.pos.x,n.gate.z-f.pos.z)<2.2)useInter(n.gate);
      const drop=prev&&prev.drop===n.i&&f.pos.y>n.y+1;
      if(drop){const t=prev.trap;if(!t.open&&Math.hypot(t.x-f.pos.x,t.z-f.pos.z)<1.6)useInter(t);dx=t.x-f.pos.x;dz=t.z-f.pos.z;d=Math.max(.5,Math.hypot(dx,dz))}
      if(!drop&&d<.45)B.pi++;else if(drop&&d<.5){}else{vx=dx/d*sp;vz=dz/d*sp;if(turn){const wy=Math.atan2(-dx,-dz);let dy=wy-f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));f.yaw+=clamp(dy,-7*dt,7*dt);f.pitch*=.9}}
    }
  
  return {vx,vz};
}
function botTick(f,dt){
  const B=f.bot;if(LOBBY)return;
  if(prepT>0&&f.alive){moveFighter(f,0,0,false,false,dt);return}
  if(!f.alive){if(matchOver||noRespawn())return;B.respawn-=dt;if(B.respawn<=0){f.main=botGun(f);spawnFighter(f,pickSpawn(f));B.respawn=rnd(2.5,4)}return}
  B.think-=dt;
  if(B.think<=0){
    B.think=.25;
    _e1.set(f.pos.x,f.pos.y+1.5,f.pos.z);let best=null,bd=1e9,vis=false;
    for(const o of fighters){if(!enemyOf(f,o)||!o.alive)continue;const d=o.pos.distanceTo(f.pos);_e2.set(o.pos.x,o.pos.y+1.4,o.pos.z);const v=d<60&&f.blind<=0&&seeLos(_e1,_e2);const sc=d-(v?40:0)-(o===B.target?6:0)+(o.protect>0?30:0)-(isKing(o)||carrierOf(o)?15:0);if(sc<bd){bd=sc;best=o;vis=v}}
    if(vis&&(!B.vis||best!==B.target)){B.react=rnd(...BD().react);B.aimHead=Math.random()<(f.prim==='sniper'?Math.min(.7,BD().head*2.3):BD().head)}
    B.target=best;B.vis=vis;if(vis&&best)B.seen={x:best.pos.x,y:best.pos.y,z:best.pos.z,t:time};
  }
  const carry=!!(CF.length&&carrierOf(f));if(carry!==!!B.wasCarry){B.wasCarry=carry;B.objT=0;B.path=null;B.replan=0}
  B.objT=(B.objT||0)-dt;if(B.objT<=0){B.objT=3;B.obj=botObj(f)}
  const t=B.target;let vx=0,vz=0,fire=false,jump=false;const sp=6;
  if(t&&t.alive&&B.vis){
    const tx=t.pos.x-f.pos.x,tz=t.pos.z-f.pos.z,d=Math.hypot(tx,tz)||.01;
    const aimY=t.pos.y+(B.aimHead?1.55:1.0),eyeY=f.pos.y+1.5;
    const wantYaw=Math.atan2(-tx,-tz),wantPitch=Math.atan2(aimY-eyeY,d);
    let dy=wantYaw-f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const tr=BD().turn;f.yaw+=clamp(dy,-tr*dt,tr*dt);f.pitch+=clamp(wantPitch-f.pitch,-tr*.7*dt,tr*.7*dt);
    B.strafeT-=dt;if(B.strafeT<=0){B.strafe=Math.random()<.5?-1:1;B.strafeT=rnd(.8,2)}
    const WB=WEAP[f.prim],pref=f.zombie?0:WB.pellets>1?5:WB.scope?22:WB.proj?14:12;
    const fx=tx/d,fz=tz/d,rx=-fz,rz=fx;let fw=d>pref+3?1:d<pref-3?-.6:0;
    vx=(fx*fw+rx*B.strafe*.8)*sp*.8;vz=(fz*fw+rz*B.strafe*.8)*sp*.8;
    B.react-=dt;
    if(f.zombie){const zs=zt(f).spd;vx=fx*sp*1.3*zs;vz=fz*sp*1.3*zs;if(d<1.6){vx*=.2;vz*=.2}
      if(B.react<=0&&Math.abs(dy)<.5&&d<2.6&&t.protect<=0)fire=true;
      if(B.react<=0&&d>4&&d<12&&f.dashCd<=0&&Math.abs(dy)<.15&&Math.random()<dt*2)dash(f);
      if(B.react<=0&&d>7&&d<24&&f.rockCd<=0&&Math.abs(dy)<.2&&Math.random()<dt*.8){const a=fighterAim(f,new T.Vector3());a.y=Math.sin(clamp(Math.atan2(t.pos.y-f.pos.y,d)+d*.012,-.5,.9));throwRock(f,a)}
      if(t.pos.y>f.pos.y+1.2&&d<5)jump=true}
    else if(B.react<=0&&Math.abs(dy)<.12&&d<WEAP[f.prim].range*.7&&t.protect<=0)fire=true;
    if(!f.zombie&&f.cur==='prim'&&f.mag===0&&f.reload<=0){f.res=Math.max(f.res,WEAP[f.prim].mag);startReload(f)}
    const push=!f.zombie&&B.obj&&(carry||(G.mode==='ctf'&&B.role===1)||(G.mode==='dom'&&Math.hypot(B.obj.x-f.pos.x,B.obj.z-f.pos.z)>3.5)||(bombMode()&&((BOMB.st==='carry'&&BOMB.by===f.id)||(f.team!==atkTeam()&&BOMB.st==='plant'))));
    // pouca vida: procura um lugar que o inimigo não vê (bots médio e difícil)
    const sm=BD().smart,critical=push&&(carry||(bombMode()&&BOMB.by===f.id));
    if(sm&&!f.zombie&&!critical&&f.hp<35&&f.lastHurt<2&&B.retreatT<=0&&!isKing(t)){B.cover=botCover(f,t);if(B.cover){B.retreatT=sm>1?5:3.5;B.path=astar(nearestNode(f.pos),B.cover)||[];B.pi=1}}
    if(B.retreatT>0){B.retreatT-=dt;if(f.hp>65||!B.path||B.pi>=B.path.length)B.retreatT=0;const m=pathStep(f,B,dt,false);vx=m.vx*1.1;vz=m.vz*1.1}
    else if(push&&(d>6||carry)&&NAV){B.replan-=dt;if(B.replan<=0||!B.path){B.replan=1.5;B.path=astar(nearestNode(f.pos),nearestNode(B.obj))||[];B.pi=1}const m=pathStep(f,B,dt,false);vx=m.vx;vz=m.vz}
    else{B.path=null;B.replan=0}
    // fumaça para plantar com mais segurança
    if(bombMode()&&bombAction(f)==='Plantar'&&B.nadeCd<=0&&sm&&d>8)botThrow(f,'smoke',{x:(f.pos.x+t.pos.x)/2,y:t.pos.y,z:(f.pos.z+t.pos.z)/2});
  }else{
    B.replan-=dt;const sm=BD().smart;
    // granada em quem se escondeu
    const sn=B.seen&&time-B.seen.t<4?B.seen:null;
    if(sm&&sn&&!f.zombie&&B.nadeCd<=0&&Math.random()<dt*BD().nade*2){const dd=Math.hypot(sn.x-f.pos.x,sn.z-f.pos.z);if(dd>7&&dd<24)botThrow(f,f.nades&&f.nades.gren>0?'gren':'sticky',sn)}
    if(B.replan<=0&&NAV){const ob=B.obj;B.replan=ob?2.5:1.5;let goal=null;
      // procura caixa de vida quando está machucado
      if(sm&&f.hp<55&&!f.zombie&&!(bombMode()&&BOMB.by===f.id)){let bk=null,bdk=30;for(const k of PICKS)if(k.active&&k.kind==='hp'){const dk=Math.hypot(k.x-f.pos.x,k.z-f.pos.z);if(dk<bdk){bdk=dk;bk=k}}if(bk)goal=nearestNode(bk)}
      if(!goal&&ob)goal=nearestNode(ob);
      if(!goal&&f.zombie&&t)goal=nearestNode(t.pos);
      if(!goal&&B.seen&&time-B.seen.t<(sm?9:5))goal=nearestNode(B.seen);
      if(!goal&&!sm&&t)goal=nearestNode(t.pos);
      if(!goal&&sm&&B.follow){const L=botLeader(f);if(L&&L.pos.distanceTo(f.pos)>6)goal=nearestNode({x:L.pos.x+rnd(-4,4),y:L.pos.y,z:L.pos.z+rnd(-4,4)})}
      if(!goal)goal=pick(NAV.mainNodes);
      B.path=astar(nearestNode(f.pos),goal)||[];B.pi=1}
    const m=pathStep(f,B,dt,true);vx=m.vx;vz=m.vz;
    // recarrega quando está seguro
    if(!f.zombie&&f.cur==='prim'&&f.reload<=0&&f.mag<WEAP[f.prim].mag*.4){f.res=Math.max(f.res,WEAP[f.prim].mag);startReload(f)}
  }
  B.hold=false;
  if(bombMode()&&f.alive){const ba=bombAction(f),far=!B.vis||!t||t.pos.distanceTo(f.pos)>14;
    if(ba==='Plantar'&&(far||BOMB.pp>.5))B.hold=true;
    if(ba==='Desarmar'&&(far||BOMB.t<DEFUSE_T+1||BOMB.dp>.4))B.hold=true;
    if(B.hold){vx=0;vz=0;fire=false;jump=false;f.stance=0}}
  B.stuckT+=dt;if(B.stuckT>.6&&!B.hold){if((vx||vz)&&f.pos.distanceTo(B.last)<.25){jump=true;B.replan=0}B.last.copy(f.pos);B.stuckT=0}
  if(f.stance){vx*=STANCE_SPD[f.stance];vz*=STANCE_SPD[f.stance]}
  if(f.shield){vx*=.82;vz*=.82}
  if(f.zombie&&!B.vis){vx*=1.2*zt(f).spd;vz*=1.2*zt(f).spd}
  moveFighter(f,vx,vz,jump,false,dt);
  _e1.set(f.pos.x,f.pos.y+f.eye-.1,f.pos.z);
  if(fire&&f.cur==='prim'&&WEAP[f.prim].scope)f.zoom=true;
  if(B.vis&&t&&t.alive&&!f.zombie){if(B.stanceT===undefined||B.stanceT<=0){B.stanceT=rnd(2,4);f.stance=f.shield?(Math.random()<.75?1:0):WEAP[f.prim].scope&&Math.random()<.5?2:Math.random()<.35?1:0}B.stanceT-=dt}else{f.stance=0;B.stanceT=0}
  weaponTick(f,dt,fire,_e1.clone(),fighterAim(f,_bd).clone(),.5);
  if(!f.zombie&&f.fireCd>=WEAP[f.prim].rate-dt*1.01&&!B.slow){f.fireCd*=BD().slow;B.slow=true}else if(f.fireCd<=0)B.slow=false;
  if(B.nadeCd>0)B.nadeCd-=dt;
}

/* =================== atualização =================== */
function updateLocal(dt){
  if(!me.alive)return;
  if(prepT>0||LOBBY){moveFighter(me,0,0,false,false,dt);weaponTick(me,dt,false,camPos.clone(),camDir.clone(),1.5);return}
  let mx=stick.x,my=-stick.y;
  if(keys.has('KeyW')||keys.has('ArrowUp'))my+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))my-=1;
  if(keys.has('KeyD')||keys.has('ArrowRight'))mx+=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))mx-=1;
  if(press.act&&bombAction(me)){mx=0;my=0}
  const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}
  if(ml>.15&&me.protect>0)me.protect=0;
  const sy=Math.sin(me.yaw),cy=Math.cos(me.yaw),sp=(me.zombie?8.2*zt(me).spd:me.cur==='sword'?8:7)*(me.zoom?(WEAP[me.prim].scope?.45:.65):1)*STANCE_SPD[me.stance]*(me.shield?.82:1);
  if(me.veh){const v=me.veh;if(me.seat==='d'){vehMove(v,dt,my,mx);const sp_=seatPos(v,'d');me.pos.set(sp_.x,sp_.y,sp_.z);me.moveAmt=0;weaponTick(me,dt,false,camPos.clone(),camDir.clone(),1.5);return}
    const sp_=seatPos(v,'p');me.pos.set(sp_.x,sp_.y,sp_.z);me.moveAmt=Math.min(1,Math.abs(v.spd)/12);weaponTick(me,dt,press.fire,camPos.clone(),camDir.clone(),1.5);return}
  let mvx=(-sy*my+cy*mx)*sp,mvz=(-cy*my-sy*mx)*sp;
  if(me.slide){me.slide.t-=dt;const k=clamp(me.slide.t/.75,0,1),v=4+10*k;mvx=me.slide.dx*v;mvz=me.slide.dz*v;if(Math.random()<dt*20)burst(_c.set(me.pos.x,me.pos.y+.1,me.pos.z).clone(),0xcfc3a0,1,1.2);if(me.slide.t<=0||!me.ground)me.slide=null}
  moveFighter(me,mvx,mvz,false,press.fly||keys.has('KeyF'),dt);
  let fire=press.fire;const Wq=WEAP[me.prim];
  if(me.cur==='prim'&&Wq.scope&&!me.zombie){
    if(press.fire){fire=false;if(!me.qs){me.qs=true;me.qsPrev=me.zoom?(me.zLv||1):0;if(!me.zoom&&me.reload<=0){me.zoom=true;me.zLv=1;sfx.zoom()}}}
    else if(me.qs){me.qs=false;me.qsShot=.6;me.qsMag=me.mag}
    if(me.qsShot>0){me.qsShot-=dt;fire=me.mag>0&&me.reload<=0;
      if(me.mag!==me.qsMag||me.qsShot<=0||!fire){me.qsShot=0;fire=me.mag!==me.qsMag?false:fire;if(me.qsPrev===0)me.qsOff=.28}}
    if(me.qsOff>0){me.qsOff-=dt;if(me.qsOff<=0&&!me.qs){me.zoom=false;me.zLv=0}}
  }else{me.qs=false;me.qsShot=0}
  if(S.assist&&(press.fire||me.zoom)&&!me.zombie&&me.cur==='prim')aimAssist(dt);
  weaponTick(me,dt,fire,camPos.clone(),camDir.clone(),me.zoom?.3:1.5);
}
// mira assistida leve: puxa um pouco a mira para o inimigo que já está quase na mira
function aimAssist(dt){
  let best=null,ba=.085;
  for(const o of fighters){if(!enemyOf(me,o)||!o.alive||o.protect>0)continue;
    _e2.set(o.pos.x,o.pos.y+(o.stance===2?.4:o.stance===1?.9:1.15),o.pos.z);const v=_e2.clone().sub(camPos),d=v.length();if(d>70||d<1)continue;v.divideScalar(d);
    const a=Math.acos(clamp(v.dot(camDir),-1,1));if(a<ba&&seeLos(camPos,_e2)){ba=a;best=_e2.clone()}}
  for(const e of enemies){if(e.dead)continue;hitCenter(e,_e2);const v=_e2.clone().sub(camPos),d=v.length();if(d>60)continue;v.divideScalar(d);const a=Math.acos(clamp(v.dot(camDir),-1,1));if(a<ba){ba=a;best=_e2.clone()}}
  if(!best)return;const dx=best.x-me.pos.x,dz=best.z-me.pos.z,wy=Math.atan2(-dx,-dz),eyeY=me.pos.y+me.eye,wp=Math.atan2(best.y-eyeY,Math.hypot(dx,dz));
  let dy=wy-me.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const k=Math.min(1,dt*3.2);me.yaw+=dy*k;me.pitch+=(wp-me.pitch)*k*.6;
}
function coopTarget(e){let b=null,bd=1e9;for(const f of fighters){if(!f.alive||f.kind==='bot')continue;const d=Math.hypot(f.pos.x-e.pos.x,f.pos.z-e.pos.z);if(d<bd){bd=d;b=f}}return b}
function updateTraining(dt){
  const coop=G.mode==='coop'&&mode!=='training',auth=!coop||isAuthority();
  if(coop&&(LOBBY||prepT>0||matchOver))return;
  for(let i=enemies.length-1;i>=0;i--){
    const e=enemies[i];
    if(!auth&&!e.dead){const px=e.pos.x,pz=e.pos.z;e.pos.lerp(e.np,Math.min(1,dt*10));let dy=(e.nry||0)-e.g.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));e.g.rotation.y+=dy*Math.min(1,dt*10);
      const mv=Math.hypot(e.pos.x-px,e.pos.z-pz)/Math.max(dt,1e-3);e.phase+=dt*mv*2.6;const sw=Math.sin(e.phase)*.6;
      if(e.legs.length===4){e.legs[0].rotation.x=e.legs[3].rotation.x=sw;e.legs[1].rotation.x=e.legs[2].rotation.x=-sw}else{e.legs[0].rotation.x=sw;e.legs[1].rotation.x=-sw;e.arms[0].rotation.x=1.35+sw*.25;e.arms[1].rotation.x=1.35-sw*.25}
      if(e.flash>0){e.flash-=dt;for(const m of e.mats)m.emissive.setHex(e.flash>0?0xffffff:0)}
      e.bar.visible=e.hp<e.max;if(e.bar.visible){const h=e.D.hitY+e.D.hitR+.35;e.bar.position.set(e.pos.x,h,e.pos.z);e.bar.quaternion.copy(camera.quaternion);const f=Math.max(0,e.hp/e.max);e.fg.scale.x=f;e.fg.position.x=-(1-f)/2}
      e.shadow.position.set(e.pos.x,.02,e.pos.z);continue}
    const tg=coop?(coopTarget(e)||{pos:e.pos,alive:false}):me;
    if(e.dead){e.dead-=dt;e.g.scale.setScalar((e.type==='brute'?1.8:1)*Math.max(.01,e.dead/.35));e.g.rotation.x=-(1-e.dead/.35)*1.2;if(e.dead<=0)removeEnemy(e);continue}
    const dx=tg.pos.x-e.pos.x,dz=tg.pos.z-e.pos.z,d=Math.hypot(dx,dz)||.01;
    let vx=0,vz=0;
    if(d>e.D.reach&&tg.alive){vx=dx/d*e.D.speed;vz=dz/d*e.D.speed;
      const ax=e.pos.x+dx/d*(e.D.r+.6),az=e.pos.z+dz/d*(e.D.r+.6);
      if(blockedAt(ax,az,0,e.D.r*.8)){if(!e.side)e.side=Math.random()<.5?-1:1;e.detour=.9}
      if(e.detour>0){e.detour-=dt;const s=e.side,nx=-dz/d*s,nz=dx/d*s;vx=nx*e.D.speed;vz=nz*e.D.speed}else e.side=0}
    for(const o of enemies){if(o===e||o.dead)continue;const ox=e.pos.x-o.pos.x,oz=e.pos.z-o.pos.z,od=Math.hypot(ox,oz),rr=e.D.r+o.D.r;if(od<rr&&od>1e-3){vx+=ox/od*(rr-od)*6;vz+=oz/od*(rr-od)*6}}
    e.pos.x+=(vx+e.kx)*dt;e.pos.z+=(vz+e.kz)*dt;e.kx*=Math.pow(.02,dt);e.kz*=Math.pow(.02,dt);
    pushOut(e.pos,e.D.r,0);e.pos.x=clamp(e.pos.x,-31,31);e.pos.z=clamp(e.pos.z,-31,31);
    e.g.rotation.y=Math.atan2(-dx,-dz);
    e.phase+=dt*e.D.speed*2.6;const sw=Math.sin(e.phase)*.6;
    if(e.legs.length===4){e.legs[0].rotation.x=e.legs[3].rotation.x=sw;e.legs[1].rotation.x=e.legs[2].rotation.x=-sw}
    else{e.legs[0].rotation.x=sw;e.legs[1].rotation.x=-sw;e.arms[0].rotation.x=1.35+sw*.25;e.arms[1].rotation.x=1.35-sw*.25}
    e.atk-=dt;
    if(tg.alive&&d<e.D.reach+.35&&tg.pos.y<1.9&&e.atk<=0){e.atk=e.D.rate;if(tg===me)applyDamage(me,e.D.dmg,null,false);else damageFighter(tg,e.D.dmg,null,false,null,'enemy');if(e.arms.length)e.arms[0].rotation.x=e.arms[1].rotation.x=2}
    if(e.flash>0){e.flash-=dt;for(const m of e.mats)m.emissive.setHex(e.flash>0?0xffffff:0)}
    e.bar.visible=e.hp<e.max;
    if(e.bar.visible){const h=e.D.hitY+e.D.hitR+.35;e.bar.position.set(e.pos.x,h,e.pos.z);e.bar.quaternion.copy(camera.quaternion);const f=Math.max(0,e.hp/e.max);e.fg.scale.x=f;e.fg.position.x=-(1-f)/2;e.bar.scale.setScalar(e.type==='brute'?1.6:1)}
    e.shadow.position.set(e.pos.x,.02,e.pos.z);
  }
  if(!auth)return;
  if(coop){const hs=fighters.filter(f=>f.kind!=='bot'&&(f===me?me.joined:true));if(hs.length&&hs.every(f=>!f.alive)&&W.n>0){endMatch();return}}
  const nP=coop?Math.max(1,humans().length):1;
  if(W.pause>0){W.pause-=dt;if(W.pause<=0){W.n++;W.left=Math.round((5+W.n*3)*(1+.5*(nP-1)));W.timer=0;banner('Onda '+W.n,'',1.8);if(coop){if(mode==='mp')broadcast({t:'wv',n:W.n});if(!me.alive&&me.joined)respawnMe()}}}
  else{
    W.timer-=dt;const alive=enemies.filter(e=>!e.dead).length;
    if(W.left>0&&W.timer<=0&&alive<24){
      const type=(W.n%3===0&&W.left===1)?'brute':Math.random()<Math.min(.45,(W.n-1)*.13)?'beast':'zombie';
      spawnEnemy(type,pick(GATES));W.left--;W.timer=Math.max(.35,1.5-W.n*.1);
    }
    if(W.left===0&&alive===0){W.pause=5;banner('Onda '+W.n+' concluída','Próxima onda em 5 segundos',2.5)}
  }
}
function updateClones(f,dt){
  if(f.cloneT<=0)return;
  f.cloneT-=dt;ensureClones(f);ghostMat.opacity=.32*Math.min(1,f.cloneT);
  const sy=Math.sin(f.yaw),cy=Math.cos(f.yaw);
  for(let i=0;i<3;i++){
    const c=f.clones[i],[ox,oz]=CLONE_OFF[i];c.g.visible=f.alive;
    _e1.set(f.pos.x+cy*ox+sy*oz,f.pos.y,f.pos.z-sy*ox+cy*oz);c.g.position.lerp(_e1,Math.min(1,dt*6));
    c.legs[0].rotation.x=Math.sin(f.phase)*.6;c.legs[1].rotation.x=-Math.sin(f.phase)*.6;setHeroWeapon(c,'rifle','prim');
    if(f.kind==='remote'){c.g.rotation.y=f.yaw;c.arms[1].rotation.x=c.arms[0].rotation.x=Math.PI/2;continue}
    let best=null,bd=22;_e2.set(c.g.position.x,c.g.position.y+1.4,c.g.position.z);
    for(const e of enemies){if(e.dead)continue;const d=c.g.position.distanceTo(e.pos);if(d<bd){bd=d;best={pos:e.pos,e}}}
    for(const o of fighters){if(!enemyOf(f,o)||!o.alive)continue;const d=c.g.position.distanceTo(o.pos);if(d<bd&&los(_e2,new T.Vector3(o.pos.x,o.pos.y+1.2,o.pos.z))){bd=d;best={pos:o.pos,f:o}}}
    c.cd-=dt;
    if(best){
      const dx=best.pos.x-c.g.position.x,dz=best.pos.z-c.g.position.z;c.g.rotation.y=Math.atan2(-dx,-dz);
      c.arms[1].rotation.x=c.arms[0].rotation.x=Math.PI/2;c.arms[0].rotation.z=.45;
      if(c.cd<=0){c.cd=.32;c.g.updateMatrixWorld();c.tips.rifle.getWorldPosition(tipW);
        const hp=best.e?hitCenter(best.e,tmpC).clone():new T.Vector3(best.pos.x,best.pos.y+1,best.pos.z);
        tracer(tipW,hp,0x39e6ff);
        if(best.e)damageEnemy(best.e,9,hp,dx,dz,.3,f);else damageFighter(best.f,9,f,false,hp,'clone');
        if(mode==='mp')netSend({t:'shot',id:f.id,a:v3(tipW),b:[v3(hp)],w:'clone'});
      }
    }else c.g.rotation.y=f.yaw;
  }
  if(f.cloneT<=0)for(const c of f.clones){c.g.visible=false;burst(c.g.position.clone().setY(c.g.position.y+1),0x39e6ff,6,3)}
}
function update(dt){
  time+=dt;
  if(prepT>0){prepT-=dt;if(prepT<=0)endPrep()}
  if(roundMode()||LOBBY||prepT>0){}
  else if(isAuthority()&&G.time&&!matchOver){matchT-=dt;if(matchT<=0){matchT=0;endMatch()}}
  else if(mode==='mp'&&!NET.host&&G.time)matchT=Math.max(0,matchT-dt);
  updateLocal(dt);
  if(!me.alive)me.deadT+=dt;
  for(const f of fighters)if(f.kind==='bot')botTick(f,dt);
  if(mode==='mp')netTick(dt);
  interTick(dt);projTick(dt);zTick(dt);objTick(dt);bombTick(dt);vehTick(dt);evTick(dt);
  if(mode==='training'||(G.mode==='coop'&&mode))updateTraining(dt);
  recTick();
  for(const f of fighters)updateClones(f,dt);
  for(let i=grenades.length-1;i>=0;i--){
    const g=grenades[i];
    if(g.stuck){if(g.stuck.f){const f=g.stuck.f;g.m.position.set(f.pos.x+g.stuck.x,f.pos.y+g.stuck.y,f.pos.z+g.stuck.z)}}
    else{const hit=stepGrenade(g.m.position,g.v,dt);g.m.rotation.x+=dt*8;
      if(g.k==='sticky'){if(hit){g.stuck={};g.v.set(0,0,0)}
        else for(const f of fighters){if(!f.alive||f===g.owner)continue;for(const hp of hitParts(f)){if(_c.set(hp[0],hp[1],hp[2]).distanceTo(g.m.position)<hp[3]+.2){g.stuck={f,x:g.m.position.x-f.pos.x,y:g.m.position.y-f.pos.y,z:g.m.position.z-f.pos.z};if(f===me)sub('Uma adesiva grudou em você!',1.2);break}}if(g.stuck)break}}}
    g.fuse-=dt;
    if(g.fuse<=0){const p=g.m.position.clone();
      if(g.k==='fire'){explode(p,g.owner,{dmg:35,r:3.5});addFire(p,g.owner)}
      else if(g.k==='smoke')addSmoke(p);
      else if(g.k==='flash')flashBang(p,g.owner);
      else explode(p,g.owner);
      scene.remove(g.m);grenades.splice(i,1)}
  }
  smokeTick(dt);
  for(const k of PICKS){
    if(k.active){for(const f of fighters){if(!f.alive||f.kind==='remote')continue;if(Math.hypot(f.pos.x-k.x,f.pos.z-k.z)<1.6&&Math.abs(f.pos.y-k.y)<1.5){if(k.kind==='hp'){if(f.hp>=f.maxHp)continue;k.active=false;k.t=k.respawn;const h=Math.min(f.maxHp-f.hp,50);f.hp+=h;f.bleed=0;if(f===me){sfx.pick();sub('+'+Math.round(h)+' de vida',1.2)}break}k.active=false;k.t=k.respawn;f.res+=WEAP[f.prim].mag;if(f===me){sfx.pick();sub('+'+WEAP[f.prim].mag+' balas',1.2)}break}}}
    else{k.t-=dt;if(k.t<=0)k.active=true}
  }
}

/* =================== rede (multiplayer) =================== */
const NET={peer:null,host:false,code:'',conns:new Map(),hostConn:null,sendT:0,tmT:0,ok:false,roster:[],lost:null,lastHost:0,piT:0,rosT:0,oldId:''};
const PEER_PREFIX='arenamini-v1-';
function peerOpts(){
  const o={debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]}};
  const ph=QS.get('peer');if(ph){const [h,p]=ph.split(':');Object.assign(o,{host:h,port:+p||9000,path:'/',secure:false})}
  return o;
}
const genCode=()=>[...Array(4)].map(()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random()*24)]).join('');
function mpStatus(t){$('mpStatus').textContent=t;$('setupNote').textContent=t}
function netClose(){
  try{if(NET.peer)NET.peer.destroy()}catch(e){}
  NET.peer=null;NET.conns.clear();NET.hostConn=null;NET.ok=false;NET.lost=null;NET.roster=[];NET.oldId='';me.ping=0;
  for(const f of fighters.slice())if(f.kind==='remote')removeFighter(f);
}
function netHost(cfg,tries){
  netClose();const code=genCode();mpStatus('Criando sala…');
  let peer;try{peer=new Peer(PEER_PREFIX+code,peerOpts())}catch(e){mpStatus('Não deu para iniciar a conexão neste navegador.');return}
  NET.peer=peer;NET.host=true;NET.code=code;
  peer.on('open',id=>{if(NET.peer!==peer)return;NET.ok=true;me.id=id;startMatch('mp',cfg)});
  hostListen(peer);
  peer.on('error',e=>{if(NET.peer!==peer)return;if(e.type==='unavailable-id'&&(tries||0)<3){netHost(cfg,(tries||0)+1);return}netFail(e)});
  peer.on('disconnected',()=>{try{if(NET.peer===peer&&!peer.destroyed)peer.reconnect()}catch(_){}});
}
const NOREL=new Set(['pi']);
function hostListen(peer){
  peer.on('connection',c=>{
    c.on('open',()=>{NET.conns.set(c.peer,c);try{if(NET.oldId)c.send({t:'ren',from:NET.oldId,to:me.id});c.send({t:'cfg',cfg:G,ts:TS,mt:matchT,over:matchOver?1:0,lob:LOBBY?1:0,pp:+prepT.toFixed(1),rn:ZR.n});if(bombMode())bombNet()}catch(e){}NET.rosT=0});
    c.on('data',d=>{onNet(d,c.peer);if(d&&!NOREL.has(d.t))relay(d,c.peer)});
    c.on('close',()=>{NET.conns.delete(c.peer);dropRemote(c.peer);broadcast({t:'leave',id:c.peer});balanceBots();NET.rosT=0});
    c.on('error',()=>{});
  });
}
// ---- convite por link ----
function inviteUrl(){const u=new URL(location.href);u.search='';u.hash='';const q=new URLSearchParams();q.set('sala',NET.code);const ph=QS.get('peer');if(ph)q.set('peer',ph);return u.origin+u.pathname+'?'+q.toString()}
async function shareInvite(){
  const url=inviteUrl(),text='Entra na minha sala no Arena Mini! Código '+NET.code;
  try{if(navigator.share){await navigator.share({title:'Arena Mini',text,url});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+' '+url);sub('Link copiado! Cole no WhatsApp para seus amigos.',2.5);$('lobNote').textContent='Link copiado! Cole no WhatsApp.'}catch(e){prompt('Copie o link da sala:',url)}
}
// ---- caiu a conexão: reconectar ou virar o anfitrião ----
function botBrain(){return {seen:null,cover:null,retreatT:0,nadeCd:rnd(3,8),follow:Math.random()<.65,path:null,pi:0,replan:0,target:null,think:0,vis:false,strafe:1,strafeT:0,react:0,err:rnd(...BD().err),stuckT:0,last:new T.Vector3(),respawn:rnd(.5,2.5),aimHead:false,slow:false}}
function bindHost(c,peer){
  NET.hostConn=c;NET.lastHost=time;
  c.on('data',d=>onNet(d));
  c.on('close',()=>{if(NET.peer===peer&&NET.hostConn===c&&mode==='mp')netLost()});
}
function netLost(){
  if(mode!=='mp'||NET.host||NET.lost)return;
  NET.lost={t0:time,next:.3,tries:0,busy:false};NET.ok=false;
  banner('A conexão com a sala caiu','Tentando reconectar…',3);feed('Conexão caiu,','tentando voltar…',false,true);
}
function lostTick(dt){
  const L=NET.lost;if(!L)return;
  if(time-L.t0>35){NET.lost=null;toMenu();openMP();mpStatus('Não consegui voltar para a sala. Ela pode ter sido fechada.');return}
  L.next-=dt;if(L.next>0||L.busy)return;L.next=2;
  const idx=NET.roster.indexOf(me.id),myTurn=idx>=0&&(time-L.t0)>=idx*6;
  if(myTurn&&L.tries%2===0)tryClaim();else tryRejoin();L.tries++;
}
function tryRejoin(){
  const L=NET.lost;L.busy=true;const done=()=>{if(NET.lost===L)L.busy=false};
  const go=peer=>{let c;try{c=peer.connect(PEER_PREFIX+NET.code,{serialization:'json'})}catch(e){done();return}
    const to=setTimeout(()=>{try{c.close()}catch(_){}done()},4500);
    c.on('open',()=>{clearTimeout(to);if(NET.lost!==L){try{c.close()}catch(_){}return}NET.lost=null;NET.ok=true;bindHost(c,peer);banner('Reconectado!','',1.5)});
    c.on('error',()=>{clearTimeout(to);done()})};
  const peer=NET.peer;
  if(peer&&!peer.destroyed){if(peer.disconnected){try{peer.reconnect()}catch(_){}setTimeout(()=>go(peer),1200)}else go(peer);return}
  let np;try{np=new Peer(peerOpts())}catch(e){done();return}
  NET.peer=np;np.on('open',id=>{me.id=id;go(np)});np.on('error',()=>done());
}
function tryClaim(){
  const L=NET.lost;L.busy=true;let np;
  try{np=new Peer(PEER_PREFIX+NET.code,peerOpts())}catch(e){L.busy=false;return}
  np.on('error',()=>{try{np.destroy()}catch(_){}if(NET.lost===L)L.busy=false});
  np.on('open',()=>{if(NET.lost!==L){try{np.destroy()}catch(_){}return}const old=NET.peer;try{if(old&&old!==np)old.destroy()}catch(_){}becomeHost(np)});
}
function becomeHost(peer){
  const oldId=me.id;NET.lost=null;NET.peer=peer;NET.host=true;NET.hostConn=null;NET.conns.clear();NET.ok=true;NET.oldId=oldId;me.id=peer.id;me.ping=0;
  const prev=remoteOf(PEER_PREFIX+NET.code);if(prev){feed(prev.name,'saiu da sala',false,true);removeFighter(prev)}
  for(const f of fighters){if(f.kind!=='remote'||!f.net||!f.net.bot)continue;
    f.kind='bot';f.net=null;f.bot=botBrain();f.money=f.money||MONEY0;f.owned=f.owned||new Set(['pistol']);
    f.main=WEAP[f.prim]&&WEAP[f.prim].cat!=='pist'?f.prim:f.shield?'shield':'';f.sec=WEAP[f.prim]&&WEAP[f.prim].cat==='pist'?f.prim:'pistol';f.thr='gren';f.nades=f.nades||{};f.ammo={};f.slot='main';
    f.mag=WEAP[f.prim].mag;f.res=G.inf?Infinity:WEAP[f.prim].res;if(!f.alive&&!noRespawn())f.bot.respawn=rnd(1,3)}
  if(G.mode==='coop'){W.left=0;if(W.pause<=0&&!enemies.some(e=>!e.dead))W.pause=3}
  hostListen(peer);NET.rosT=0;
  banner('Você agora é o anfitrião','O anfitrião saiu e a partida continua',3.5);
}
function netJoin(code){
  netClose();code=code.toUpperCase().replace(/[^A-Z]/g,'');if(code.length!==4){mpStatus('O código tem 4 letras.');return}
  mpStatus('Procurando a sala '+code+'…');
  let peer;try{peer=new Peer(peerOpts())}catch(e){mpStatus('Não deu para iniciar a conexão neste navegador.');return}
  NET.peer=peer;NET.host=false;NET.code=code;
  const to=setTimeout(()=>{if(NET.peer===peer&&!NET.ok){mpStatus('Não consegui conectar. Confira o código ou tente com os dois no mesmo Wi-Fi.');netClose()}},15000);
  peer.on('open',id=>{
    me.id=id;const c=peer.connect(PEER_PREFIX+code,{serialization:'json'});
    c.on('open',()=>{clearTimeout(to);NET.ok=true;mpStatus('Conectado! Carregando a sala…');bindHost(c,peer)});
  });
  peer.on('error',e=>{if(NET.peer!==peer||NET.lost)return;clearTimeout(to);if(e.type==='peer-unavailable'){mpStatus('Sala '+code+' não encontrada.');netClose()}else netFail(e)});
  peer.on('disconnected',()=>{try{if(NET.peer===peer&&!peer.destroyed)peer.reconnect()}catch(_){}});
}
function netFail(e){
  const msg=e&&(e.type==='network'||e.type==='server-error')?'Sem conexão com o servidor de salas. Verifique a internet.':'Erro de conexão ('+(e&&e.type||'desconhecido')+').';
  if(mode==='mp'){toMenu();openMP()}mpStatus(msg);netClose();
}
function broadcast(m){for(const c of NET.conns.values())if(c.open)try{c.send(m)}catch(e){}}
function relay(m,except){for(const [id,c] of NET.conns)if(id!==except&&c.open)try{c.send(m)}catch(e){}}
function netSend(m){if(!NET.peer)return;if(NET.host)broadcast(m);else if(NET.hostConn&&NET.hostConn.open)try{NET.hostConn.send(m)}catch(e){}}
const str=(v,n)=>String(v==null?'':v).slice(0,n||24);
const num=(v,a,b)=>{v=+v;return Number.isFinite(v)?clamp(v,a,b):0};
const arr3=a=>Array.isArray(a)&&a.length===3?new T.Vector3(num(a[0],-500,500),num(a[1],-500,500),num(a[2],-500,500)):null;
function remoteOf(id){return fighters.find(f=>f.kind==='remote'&&f.id===id)}
function fighterById(id){return fighters.find(f=>f.id===id)}
function dropRemote(id){const f=remoteOf(id);if(f){feed(f.name,'saiu da sala',false,true);removeFighter(f)}}
function cleanCfg(c){const o=copy(DEF_CFG);if(!c||typeof c!=='object')return o;o.mode=MODES.includes(c.mode)?c.mode:'tdm';o.side=c.side==1?1:0;o.map=MAPS.includes(c.map)?c.map:'praia';o.limit=num(c.limit,0,999)|0;o.time=num(c.time,0,3600)|0;o.size=num(c.size,1,6)|0||3;o.bots=num(c.bots,0,9)|0;o.fill=c.fill?1:0;o.inf=!!c.inf;o.gren=!!c.gren;o.fly=!!c.fly;o.diff=['facil','medio','dificil'].includes(c.diff)?c.diff:'medio';if(o.map==='custom'){o.cm=cleanCustom(c.cm);if(!o.cm)o.map='praia'}return o}
function stateOf(f){return {t:'st',id:f.id,n:f.name,ch:f.char,tm:f.team,x:+f.pos.x.toFixed(2),y:+f.pos.y.toFixed(2),z:+f.pos.z.toFixed(2),yw:+f.yaw.toFixed(3),pt:+f.pitch.toFixed(3),
  w:f.prim,cu:f.cur,hp:Math.round(f.hp),al:f.alive?1:0,fl:f.flying?1:0,sw:f.swing>0?1:0,k:f.kills,dd:f.deaths,pr:f.protect>0?1:0,b:f.kind==='bot'?1:0,sn:f.stance,rl:f.reload>0?1:0,ml:f.mel,zt:f.zt||'',sh:f.shield?1:0,tn:f.tint||'',gk:f.gskin||'',pg:f===me?Math.round(me.ping||0):0}}
function onNet(d,from){
  if(!d||typeof d!=='object'||typeof d.t!=='string')return;
  try{
  if(!NET.host&&from===undefined)NET.lastHost=time;
  if(d.t==='pi'){if(NET.host&&from){const c=NET.conns.get(from);if(c&&c.open)try{c.send({t:'po',ts:d.ts})}catch(_){}}return}
  if(d.t==='po'){const r=performance.now()-num(d.ts,0,1e12);if(r>=0&&r<10000)me.ping=me.ping?me.ping*.6+r*.4:r;return}
  if(d.t==='ros'){if(!NET.host&&Array.isArray(d.l))NET.roster=d.l.slice(0,16).map(x=>str(x,64));return}
  if(d.t==='ren'){if(!NET.host){const to=str(d.to,64),fr=str(d.from,64);const old=remoteOf(to);if(old){feed(old.name,'saiu da sala',false,true);removeFighter(old)}const f=remoteOf(fr);if(f){f.id=to;feed(f.name,'agora é o anfitrião',false,true)}}return}
  if(d.t==='cfg'){
    if(NET.host)return;
    const c=cleanCfg(d.cfg);
    if(mode!=='mp'){lobbyJoin=!!d.lob;startMatch('mp',c);if(!d.lob&&d.pp)prepT=num(d.pp,0,PREP_T);if(d.rn)ZR.n=num(d.rn,1,99)|0}else{G=Object.assign(G,c)}
    if(Array.isArray(d.ts))TS=[num(d.ts[0],0,9999)|0,num(d.ts[1],0,9999)|0];matchT=num(d.mt,0,3600);
    return;
  }
  if(mode!=='mp')return;
  if(d.t==='st'){
    const id=str(d.id,64);if(!id||id===me.id)return;if(fighters.some(f=>f.id===id&&f.kind!=='remote'))return;
    let f=remoteOf(id);const ch=CHARS[d.ch]?d.ch:'ninja';
    if(!f){f=makeFighter('remote',id,str(d.n,14)||'Jogador',ch);f.net={t:new T.Vector3(),last:0,bot:!!d.b};f.pos.set(num(d.x,-200,200),num(d.y,-50,50),num(d.z,-200,200));if(!d.b)feed(f.name,'entrou na sala',false,true);
      if(NET.host&&!d.b){assignTeam(f);balanceBots()}}
    if(f.char!==ch){f.char=ch;rebuildModel(f)}
    const tm=num(d.tm,-1,1)|0;if((!NET.host||G.mode==='infec')&&tm!==f.team)setTeam(f,tm);else if(NET.host&&f.team<0)assignTeam(f);
    {const z=zombieTeam(f.team);const t=ZT[d.zt]?d.zt:'normal';if(z!==f.zombie||t!==f.zt){f.zt=t;f.zombie=z;f.model.g.scale.setScalar(z?ZT[t].sc:1)}f.maxHp=z?ZT[t].hp:100}
    f.net.t.set(num(d.x,-200,200),num(d.y,-50,50),num(d.z,-200,200));f.net.yaw=num(d.yw,-1e4,1e4);f.pitch=num(d.pt,-2,2);f.net.last=time;
    const prim=WEAP[d.w]?d.w:'rifle',cur=d.cu==='sword'?'sword':'prim';const mel=MELEE[d.ml]?d.ml:'sword',sn=num(d.sn,0,2)|0;f.stance=sn;const sh=!!d.sh&&cur==='prim';if(prim!==f.prim||cur!==f.cur||mel!==f.mel||sh!==f.shield){f.prim=prim;f.cur=cur;f.mel=mel;f.shield=sh;setHeroWeapon(f.model,prim,cur,mel,sh)}
    if(d.rl&&f.reload<=0)f.reload=WEAP[prim].reload;else if(!d.rl)f.reload=0;
    {const tn=/^#[0-9a-f]{6}$/i.test(d.tn)?d.tn:'',gk=GSKINS[d.gk]!=null?d.gk:'';if(tn!==(f.tint||'')||gk!==(f.gskin||'')){f.tint=tn;f.gskin=gk;applySkin(f)}}
    f.ping=num(d.pg,0,9999)|0;f.hp=num(d.hp,0,300);f.flying=!!d.fl;if(d.sw&&f.swing<=0)f.swing=swingDur(f);f.kills=num(d.k,0,9999)|0;f.deaths=num(d.dd,0,9999)|0;f.protect=d.pr?1:0;
    const al=!!d.al;if(al&&!f.alive){f.pos.copy(f.net.t)}f.alive=al;f.model.g.visible=al;f.shadow.visible=al;
  }else if(d.t==='team'){
    if(str(d.id,64)===me.id){const t=num(d.tm,0,1)|0;if(t!==me.team){setTeam(me,t);if(LOBBY){renderLobby(true);return}if(G.mode==='infec'){if(me.alive)setZombie(me,t===1);if(t===1&&d.z)banner('Você é o zumbi!','Infecte todos os humanos',3);return}if(me.alive)spawnFighter(me,pickSpawn(me));if(!me.alive&&$('load').classList.contains('show'))openLoad('start')}}
  }else if(d.t==='shot'){
    const a=arr3(d.a);if(!a||!Array.isArray(d.b))return;
    if(WEAP[d.w]&&WEAP[d.w].flame){flameFx(a,d.b.slice(0,6).map(arr3).filter(Boolean));sfx.flame(clamp(1-a.distanceTo(me.pos)/30,.05,.6));return}
    {const bs=d.b.slice(0,12).map(arr3).filter(Boolean);recShot(a,bs,0xffb36b)}
    for(const b of d.b.slice(0,12)){const v=arr3(b);if(v)tracer(a,v,d.w==='clone'?0x39e6ff:(WEAP[d.w]&&WEAP[d.w].scope)?0xbff6ff:0xffb36b,(WEAP[d.w]&&WEAP[d.w].scope)?.18:0)}
    const w=WEAP[d.w]?d.w:null;if(w)sfx[WEAP[w].snd](clamp(1-a.distanceTo(me.pos)/45,.05,.6));
  }else if(d.t==='hit'){
    const to=str(d.to,64),target=fighters.find(f=>f.id===to&&f.kind!=='remote');if(!target||!target.alive)return;
    const by=fighterById(str(d.by,64))||null;if(by&&!enemyOf(by,target))return;
    applyDamage(target,num(d.dmg,0,999),by,!!d.hd,str(d.w,10));
  }else if(d.t==='kill'){
    const v=remoteOf(str(d.v,64));if(v){v.alive=false;v.model.g.visible=false;v.shadow.visible=false}
    onKill(str(d.v,64),str(d.vn,14),num(d.vt,-1,1)|0,str(d.by,64),str(d.bn,14),num(d.bt,-1,1)|0,!!d.hd);
  }else if(d.t==='tm'){
    if(NET.host)return;if(Array.isArray(d.s))TS=[num(d.s[0],0,9999)|0,num(d.s[1],0,9999)|0];matchT=num(d.mt,0,3600);if(d.pp!=null&&!LOBBY){const pp=num(d.pp,0,PREP_T);if(pp>0)prepT=pp;else if(prepT>0&&prepT<1.2)prepT=.01}
  }else if(d.t==='end'){if(!NET.host)endMatch(true)}
  else if(d.t==='restart'){if(!NET.host)restartMatch()}
  else if(d.t==='rnd'){if(!NET.host&&Array.isArray(d.s)){TS=[num(d.s[0],0,9)|0,num(d.s[1],0,9)|0];endRound(Math.round(num(d.w,-1,1)),true)}}
  else if(d.t==='king'){if(!NET.host&&Array.isArray(d.k)){ZR.kings=[str(d.k[0],64),str(d.k[1],64)];applyKings()}}
  else if(d.t==='zero'){if(!NET.host){ZR.zero=true;const z=fighterById(str(d.id,64));banner('O zumbi apareceu!',(z===me?'Você':z?z.name:'Alguém')+' foi infectado',3)}}
  else if(d.t==='oev'){if(!NET.host){const m=str(d.m,90);feed(m,'',false,true);sub(m,2.2);announce(m)}}
  else if(d.t==='obj'){if(!NET.host){if(Array.isArray(d.cf))d.cf.forEach((a,i)=>{const F=CF[i];if(F&&Array.isArray(a)){F.st=['base','drop','carry'].includes(a[0])?a[0]:'base';F.x=num(a[1],-300,300);F.y=num(a[2],-50,50);F.z=num(a[3],-300,300);F.by=str(a[4],64)}});if(Array.isArray(d.dp))d.dp.forEach((a,i)=>{const P=DP[i];if(P&&Array.isArray(a)){P.own=Math.round(num(a[0],-1,1));P.p=num(a[1],-1,1)}})}}
  else if(d.t==='rs'){if(!NET.host)newRound(true)}
  else if(d.t==='gren'){const p=arr3(d.p),v=arr3(d.v);if(p&&v)addGrenade(p,v,remoteOf(str(d.id,64))||{kind:'remote'},THROW[d.k]?d.k:'gren')}
  else if(d.t==='proj'){const p=arr3(d.p),v=arr3(d.v),k=d.k==='rock'?'rock':d.k==='acid'?'acid':WEAP[d.k]&&WEAP[d.k].proj?d.k:null;if(p&&v&&k)addProj(p,v,remoteOf(str(d.id,64))||{kind:'remote'},k)}
  else if(d.t==='clone'){const f=remoteOf(str(d.id,64));if(f){f.cloneT=10;ensureClones(f)}}
  else if(d.t==='leave'){dropRemote(str(d.id,64))}
  else if(d.t==='en'){if(!NET.host&&G.mode==='coop'&&Array.isArray(d.l)){W.n=num(d.w,0,999)|0;const seen=new Set();
    for(const a of d.l.slice(0,60)){if(!Array.isArray(a))continue;const id=num(a[0],0,1e9)|0,ty=TYPES[a[1]]?a[1]:'zombie';seen.add(id);let e=enemies.find(q=>q.id===id);
      if(!e){if(a[7])continue;spawnEnemy(ty,null,{x:num(a[2],-60,60),z:num(a[3],-60,60),id});e=enemies[enemies.length-1]}
      e.np.set(num(a[2],-60,60),0,num(a[3],-60,60));e.nry=num(a[4],-10,10);e.hp=num(a[5],0,1e5);e.max=num(a[6],1,1e5);if(a[7]&&!e.dead){e.dead=.35;e.bar.visible=false;sfx.die();burst(hitCenter(e,tmpC).clone(),e.D.blood,10,5)}}
    for(const e of enemies)if(!seen.has(e.id)&&!e.dead){e.dead=.35;e.bar.visible=false}}}
  else if(d.t==='eh'){if(NET.host&&G.mode==='coop'){const e=enemies.find(q=>q.id===(num(d.id,0,1e9)|0));if(e)damageEnemy(e,num(d.d,0,999),hitCenter(e,tmpC).clone(),num(d.x,-5,5),num(d.z,-5,5),num(d.k,0,20),remoteOf(str(from,64))||null)}}
  else if(d.t==='ek'){if(str(d.to,64)===me.id){me.kills+=num(d.s,0,50)|0;feed('Você',str(d.n,20),false)}}
  else if(d.t==='wv'){if(!NET.host&&G.mode==='coop'){W.n=num(d.n,0,999)|0;banner('Onda '+W.n,'',1.8);if(!me.alive&&me.joined)respawnMe()}}
  else if(d.t==='bomb'){if(!NET.host&&Array.isArray(d.b)){const a=d.b,prev=BOMB.st,pby=BOMB.by;BOMB.st=['none','carry','drop','plant','def','boom'].includes(a[0])?a[0]:'none';BOMB.by=str(a[1],64);
      BOMB.x=num(a[2],-300,300);BOMB.y=num(a[3],-50,50);BOMB.z=num(a[4],-300,300);BOMB.site=a[5]==='B'?'B':a[5]==='A'?'A':'';BOMB.t=num(a[6],0,99);BOMB.pp=num(a[7],0,1);BOMB.dp=num(a[8],0,1);BOMB.dBy=str(a[9],64);
      ZR.atk=num(d.atk,0,1)|0;ZR.bsite=d.bs==='B'?'B':'A';if(BOMB.st==='boom'&&prev!=='boom')bombBoom(false);if(BOMB.st==='carry'&&BOMB.by===me.id&&pby!==me.id)bombTell()}}
  else if(d.t==='bh'){if(NET.host){const f=remoteOf(str(from,64));if(f)f.bHold=!!d.on}}
  else if(d.t==='air'){const q=arr3(d.p);if(q)airStrike(q,remoteOf(str(d.id,64))||{kind:'remote'})}
  else if(d.t==='veh'){const v=VEH[num(d.i,0,99)|0];if(v&&v.drv!==me.id){v.nt={x:num(d.x,-300,300),y:num(d.y,-50,50),z:num(d.z,-300,300),yaw:num(d.yw,-1e4,1e4)};v.spd=num(d.sp,-20,20);v.last=time;
      const dr=str(d.d,64),pa=str(d.p,64);if(dr!==me.id)v.drv=dr;if(pa!==me.id)v.pas=pa;if(!dr){v.x=v.nt.x;v.y=v.nt.y;v.z=v.nt.z;v.yaw=v.nt.yaw}
      if(me.veh===v&&me.seat==='p'&&v.pas!==me.id&&pa){}}}
  else if(d.t==='ev'){if(!NET.host){if(d.on&&EVN[d.k])evStart(d.k);else if(!d.on)evEnd()}}
  else if(d.t==='met'){if(!NET.host&&Array.isArray(d.p))meteor({x:num(d.p[0],-300,300),y:num(d.p[1],-50,50),z:num(d.p[2],-300,300)},false)}
  else if(d.t==='bonus'){if(str(d.to,64)===me.id){me.money=(me.money||0)+(num(d.m,0,1000)|0)}}
  else if(d.t==='chat'){const f=fighterById(str(d.id,64));if(f&&f!==me)chatSay(num(d.m,0,CHATS.length-1)|0,f)}
  else if(d.t==='go'){if(!NET.host&&LOBBY)beginPlay()}
  else if(d.t==='side'){if(NET.host&&LOBBY&&sideMode()){const f=remoteOf(str(from,64));if(f){setTeam(f,num(d.tm,0,1)|0);broadcast({t:'team',id:f.id,tm:f.team})}}}
  else if(d.t==='use'){const it=INTER[num(d.i,0,999)|0];if(it)useInter(it,true)}
  }catch(e){console.warn(e)}
}
function humans(){return fighters.filter(f=>f.kind!=='bot'&&!(f.net&&f.net.bot))}
function assignTeam(f){
  if(!teamMode()){f.team=-1;return}
  if(!sideMode()){setTeam(f,0);if(f.kind==='remote')broadcast({t:'team',id:f.id,tm:0});return}
  const h=humans().filter(x=>x!==f),c=[h.filter(x=>x.team===0).length,h.filter(x=>x.team===1).length];if(zmode()&&f.kind==='remote'&&!f.zombie){}
  setTeam(f,c[0]<=c[1]?0:1);if(f.kind==='remote')broadcast({t:'team',id:f.id,tm:f.team});
}
function balanceBots(){
  if(!isAuthority()||LOBBY)return;
  const bots=fighters.filter(f=>f.kind==='bot');
  if(G.mode==='infec'||G.mode==='coop'){
    const want=G.mode==='coop'?0:(G.fill||mode==='local'?Math.max(0,G.size*2-humans().length):0);let have=bots.slice();
    while(have.length>want){const b=have.pop();removeFighter(b);if(mode==='mp')broadcast({t:'leave',id:b.id})}
    while(have.length<want){const b=addBot(0);have.push(b);b.bot.respawn=rnd(.2,1.5)}
  }else if(teamMode()){
    for(const t of [0,1]){
      const want=G.fill||mode==='local'?Math.max(0,G.size-humans().filter(f=>f.team===t).length):0;
      let have=bots.filter(b=>b.team===t);
      while(have.length>want){const b=have.pop();removeFighter(b);if(mode==='mp')broadcast({t:'leave',id:b.id})}
      while(have.length<want){const b=addBot(t);have.push(b);b.bot.respawn=rnd(.2,1.5)}
    }
  }else{
    const want=mode==='local'||G.fill?G.bots:0;let have=bots.slice();
    while(have.length>want){const b=have.pop();removeFighter(b);if(mode==='mp')broadcast({t:'leave',id:b.id})}
    while(have.length<want){const b=addBot(-1);have.push(b);b.bot.respawn=rnd(.2,1.5)}
  }
}
function netTick(dt){
  if(!NET.host){lostTick(dt);if(NET.ok&&!NET.lost&&NET.hostConn&&time-NET.lastHost>7)netLost();
    NET.piT-=dt;if(NET.piT<=0&&NET.ok){NET.piT=2;netSend({t:'pi',ts:Math.round(performance.now())})}}
  else{NET.rosT-=dt;if(NET.rosT<=0){NET.rosT=2;broadcast({t:'ros',l:[...NET.conns.keys()]})}}
  NET.sendT-=dt;
  if(NET.sendT<=0){NET.sendT=1/15;
    netSend(stateOf(me));
    if(NET.host)for(const b of fighters)if(b.kind==='bot')broadcast(stateOf(b));
  }
  if(NET.host&&G.mode==='coop'){NET.enT=(NET.enT||0)-dt;if(NET.enT<=0){NET.enT=.1;broadcast({t:'en',w:W.n,l:enemies.map(e=>[e.id,e.type,+e.pos.x.toFixed(2),+e.pos.z.toFixed(2),+e.g.rotation.y.toFixed(2),Math.round(e.hp),Math.round(e.max),e.dead?1:0])})}}
  if(NET.host){NET.tmT-=dt;if(NET.tmT<=0){NET.tmT=1;broadcast({t:'tm',s:TS,mt:Math.round(matchT),pp:+prepT.toFixed(1)})}}
  for(const f of fighters.slice()){
    if(f.kind!=='remote')continue;
    if(time-f.net.last>12){removeFighter(f);continue}
    const before=f.pos.clone();f.pos.lerp(f.net.t,Math.min(1,dt*12));
    let dy=f.net.yaw-f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));f.yaw+=dy*Math.min(1,dt*12);
    const mv=Math.hypot(f.pos.x-before.x,f.pos.z-before.z)/Math.max(dt,1e-3);f.moveAmt=Math.min(1,mv/6);f.phase+=dt*f.moveAmt*11;
    f.ground=!f.flying&&Math.abs(f.net.t.y-f.pos.y)<.3;
    if(f.swing>0)f.swing-=dt;if(f.reload>0)f.reload-=dt;
  }
}

/* =================== visual por quadro =================== */
const _q=new T.Quaternion(),_q2=new T.Quaternion(),_v=new T.Vector3(),_v2=new T.Vector3(),YAX=new T.Vector3(0,1,0),NYAX=new T.Vector3(0,-1,0);
function aimBone(bone,dirWorld,ax){
  if(!bone||!bone.parent)return;
  bone.parent.getWorldQuaternion(_q2);_q.setFromUnitVectors(ax||YAX,dirWorld);bone.quaternion.copy(_q2.invert().multiply(_q));
}
const _cr=new T.Vector3();
function stepSound(f,dt){
  if(!AC||!S.sound||!f.alive||!f.ground||f.flying||(f.moveAmt||0)<.3||!mode)return;
  f.stepT=(f.stepT||0)-dt*(.6+f.moveAmt);if(f.stepT>0)return;f.stepT=.42;
  const d=f===me?0:f.pos.distanceTo(me.pos);if(d>26)return;
  let vol=f===me?.035:.11*(1-d/26);if(f.stance)vol*=.25;if(f.zombie)vol*=1.3;
  let pan=0;if(f!==me){_cr.set(1,0,0).applyQuaternion(camera.quaternion);_c.set(f.pos.x-camera.position.x,0,f.pos.z-camera.position.z).normalize();pan=_c.dot(_cr)*.85}
  const soft=mapName==='neve'||mapName==='praia'||mapName==='lua';noise(.06,vol,'lowpass',soft?380:700+Math.random()*200,pan);
}
function poseHero(f,dt){
  const h=f.model;stepSound(f,dt);
  if(f.label){f.label.visible=f.alive&&h.g.visible;f.label.position.set(f.pos.x,f.pos.y+2.4,f.pos.z)}
  f.ring.visible=teamMode()&&f.alive&&f.team>=0;if(f.ring.visible){f.ring.material.color.setHex(TEAMC[f.team]);f.ring.position.set(f.pos.x,f.shadow.position.y+.01,f.pos.z)}
  f.bubble.visible=f.alive&&f.protect>0&&h.g.visible;if(f.bubble.visible){f.bubble.position.set(f.pos.x,f.pos.y+1,f.pos.z);f.bubble.material.opacity=.12+Math.sin(time*8)*.06}
  if(h.type==='gltf'&&h.mixer){
    let want='idle';if(!f.alive)want='death';else if(f.act>0&&h.acts[f.actName])want=f.actName;else if(!f.ground)want='jump';else if(f.stance===1&&h.acts.duck)want='duck';else if(f.stance===2)want=f.moveAmt>.04?'walk':'idle';else if(f.moveAmt>.55)want='run';else if(f.moveAmt>.08)want='walk';
    if(want!==h.cur&&h.acts[want]){const a=h.acts[want],p=h.acts[h.cur];a.reset();a.play();if(p)a.crossFadeFrom(p,.15,false);h.cur=want}
    if(h.acts.walk)h.acts.walk.timeScale=f.stance===2?.5:1;
    if(h.cur==='duck'&&h.acts.duck){const a=h.acts.duck;if(f.moveAmt>.04)a.timeScale=1;else{a.timeScale=0;if(a.time<.3)a.time=.3}}
    h.mixer.update(dt);
  }
  if(h.body){const pr=f.alive&&f.stance===2?1:0,cr=f.alive&&f.stance===1&&h.type==='proc'?1:0;
    h.body.rotation.x+=((pr?-Math.PI/2:0)-h.body.rotation.x)*Math.min(1,dt*10);h.body.position.y+=((pr?.32:0)-h.body.position.y)*Math.min(1,dt*10);
    const sy=cr?.74:1;h.body.scale.y+=(sy-h.body.scale.y)*Math.min(1,dt*10)}
  if(!h.g.visible)return;
  h.g.rotation.y=f.yaw;
  const walk=Math.sin(f.phase)*.7*Math.max(.15,f.moveAmt);
  if(h.legs){if(f.ground){h.legs[0].rotation.x=walk;h.legs[1].rotation.x=-walk}else{h.legs[0].rotation.x=-.6;h.legs[1].rotation.x=.3}}
  const aimUp=f.pitch*.9+(f.stance===2?Math.PI/2:0);
  if(f.zombie){const sw_=f.swing>0?Math.sin((1-f.swing/swingDur(f))*Math.PI):0;h.arms[1].rotation.set(Math.PI/2+aimUp-sw_*1.4,0,-sw_*.5);h.arms[0].rotation.set(Math.PI/2+aimUp-.1+walk*.2,0,.2)}
  else if(f.cur==='prim'){h.arms[1].rotation.set(Math.PI/2+aimUp,0,0);if(f.prim==='dual')h.arms[0].rotation.set(Math.PI/2+aimUp,0,-.05);else h.arms[0].rotation.set(Math.PI/2-.15+aimUp,0,.5);
    if(f.reload>0){const R=WEAP[f.prim].reload,k=clamp(1-f.reload/R,0,1),sn=Math.sin(k*Math.PI);h.arms[1].rotation.x-=sn*.55;h.arms[1].rotation.z+=sn*.7;h.arms[0].rotation.x=(Math.PI/2-.15+aimUp)*(1-sn*.95);h.arms[0].rotation.z=.5+sn*.35;
      if(!h.mag){h.mag=new T.Mesh(boxGeo(.13,.32,.18),M(0x2b2f36,{metalness:.5}));h.mag.position.set(0,-.52,0);h.arms[0].add(h.mag)}h.mag.visible=k>.2&&k<.85}
    else if(h.mag)h.mag.visible=false}
  else{
    h.arms[0].rotation.set(walk*.5,0,.1);
    if(f.swing>0){const pr=1-f.swing/swingDur(f);const a=pr<.25?2.4+2*pr:2.9-2.5*Math.min(1,(pr-.25)/.35);h.arms[1].rotation.set(a,0,-.5+pr*.8)}
    else h.arms[1].rotation.set(.9-walk*.3,0,-.2);
    if(h.mag)h.mag.visible=false;
  }
  if(h.type==='gltf'&&h.bones&&f.alive){
    h.g.updateMatrixWorld(true);
    for(const [i,bn,lb] of [[1,'armR','lowR'],[0,'armL','lowL']]){
      if(i===0&&f.cur!=='prim'&&f.reload<=0)continue;
      const arm=h.arms[i];arm.getWorldQuaternion(_q);_v.set(0,-1,0).applyQuaternion(_q);
      aimBone(h.bones[bn],_v,h.axes[bn]);if(h.bones[bn])h.bones[bn].updateMatrixWorld(true);aimBone(h.bones[lb],_v,h.axes[lb]);
    }
  }
  if(h.shieldM&&h.shieldM.visible){const fr=f.stance>=1,k=Math.min(1,dt*12),sm=h.shieldM;
    const tx=fr?0:-.52,ty=f.stance===2?.42:fr?.66:1,tz=f.stance===2?-1.15:fr?-.62:-.05,ry=fr?0:Math.PI/2;
    sm.position.x+=(tx-sm.position.x)*k;sm.position.y+=(ty-sm.position.y)*k;sm.position.z+=(tz-sm.position.z)*k;sm.rotation.y+=(ry-sm.rotation.y)*k}
  h.jet.visible=f.flying;if(f.flying)h.jet.scale.y=.8+Math.random()*.5;
  f.shadow.position.set(f.pos.x,groundAt(f.pos.x,f.pos.z,f.pos.y,.1)+.02,f.pos.z);f.shadow.scale.setScalar(1.2/(1+Math.max(0,f.pos.y-f.shadow.position.y)*.08));
}
// arma na mão na visão em primeira pessoa
const FPV={g:null,k:'',kick:0};
function fpvTick(dt,on){
  if(!FPV.g){FPV.g=new T.Group();camera.add(FPV.g)}
  const k=on?(me.cur==='prim'?'g:'+me.prim:'m:'+me.mel):'';
  if(k!==FPV.k){FPV.k=k;while(FPV.g.children.length)FPV.g.remove(FPV.g.children[0]);
    if(on&&me.cur==='prim'){const W_=WEAP[me.prim];const holder=new T.Group();holder.rotation.y=-Math.PI/2;FPV.g.add(holder);if(W_.proc)holder.add(procGun(W_.proc));else prop(GUNS+W_.model+'.gltf',0,0,0,{parent:holder,raw:true,keep:true,w:W_.len*.9,onload:()=>skinGun(holder,S.gskin)});
      if(me.prim==='dual'){const h2=new T.Group();h2.rotation.y=-Math.PI/2;h2.position.x=-.52;FPV.g.add(h2);prop(GUNS+'Pistol.gltf',0,0,0,{parent:h2,raw:true,keep:true,w:W_.len*.9,onload:()=>skinGun(h2,S.gskin)})}}
    else if(on){const M_=MELEE[me.mel]||MELEE.sword;if(M_.model){const holder=new T.Group();holder.rotation.set(-.4,0,.3);FPV.g.add(holder);prop(GUNS+M_.model+'.gltf',0,0,0,{parent:holder,raw:true,keep:true,h:M_.len})}
      else{const b=new T.Mesh(boxGeo(.05,.9,.12),Basic(0x39e6ff));b.position.y=.4;b.rotation.x=-.3;FPV.g.add(b)}}}
  FPV.g.visible=on&&!(me.zoom&&WEAP[me.prim].scope);
  if(!on)return;
  FPV.kick=Math.max(0,FPV.kick-dt*6);if(press.fire&&me.cur==='prim'&&me.fireCd>WEAP[me.prim].rate-.05)FPV.kick=Math.min(1,FPV.kick+.5);
  const bob=Math.sin(me.phase)*.012*Math.min(1,me.moveAmt||0),ads=me.zoom&&WEAP[me.prim].ads,rl=me.reload>0?.18:0;
  FPV.g.position.set(ads?0:.26,(ads?-.25:-.27)+bob-rl,(ads?-.5:-.5)+FPV.kick*.06);FPV.g.rotation.x=FPV.kick*.08+rl*1.5;
}
function aimTrajectory(){
  const show=press.gren&&me.alive&&mode&&(me.zombie?me.rockCd<=0:nadeN(me)>0);aimLine.visible=aimRing.visible=!!show;if(!show){if(aimDots[0].visible)for(const d of aimDots)d.visible=false;return}
  const p=new T.Vector3(me.pos.x,me.pos.y+me.eye-.2,me.pos.z),v=grenadeVel(camDir).multiplyScalar(me.zombie?1.3:1),arr=aimGeo.attributes.position.array;let n=0,last=p.clone();
  for(let i=0;i<AIMN;i++){arr[i*3]=p.x;arr[i*3+1]=p.y;arr[i*3+2]=p.z;last.copy(p);n=i;for(let k=0;k<2;k++)stepGrenade(p,v,1/60);if(i*2/60>1.5)break}
  for(let i=n+1;i<AIMN;i++){arr[i*3]=last.x;arr[i*3+1]=last.y;arr[i*3+2]=last.z}
  for(let i=0;i<AIMN;i++){const d=aimDots[i];d.visible=i<=n&&i%2===0&&i>2;if(d.visible)d.position.set(arr[i*3],arr[i*3+1],arr[i*3+2])}
  aimGeo.attributes.position.needsUpdate=true;aimRing.position.set(last.x,groundAt(last.x,last.z,last.y+.5,.1)+.05,last.z);
}
function visuals(dt,t){
  for(const f of fighters){
    if(!f.alive&&f.model.g.visible&&f.kind!=='remote'&&f.model.type!=='gltf'){const k=f.model.g.scale.x-dt*3;if(k<=.05){f.model.g.visible=false;f.shadow.visible=false}else{f.model.g.scale.setScalar(k);f.model.g.rotation.x=-(1-k)*1.2}}
    if(!f.alive&&f.model.type==='gltf'&&f.model.g.visible){f.deadT+=dt*(f===me?0:1);if(f.deadT>1.6&&f.kind!=='remote'){f.model.g.visible=false;f.shadow.visible=false}}
    poseHero(f,dt);
  }
  const fp=!!(mode&&S.fpv&&me.alive&&!KCAM.t);fpvTick(dt,fp);
  if(mode){me.model.g.visible=(me.alive||(me.model.type==='gltf'&&me.deadT<1.6))&&!(me.zoom&&WEAP[me.prim].scope&&fov<40)&&!fp}
  else{me.model.g.visible=true;me.pos.set(0,0,0);me.yaw=Math.PI+.35+Math.sin(t*.6)*.3;me.pitch=0;me.alive=true;me.ground=true;me.moveAmt=0}
  if(me.swing>0&&me.alive){const pr=1-me.swing/swingDur(me);trail.material.opacity=pr>.25&&pr<.8?.55*(1-Math.abs(pr-.5)*2.2):0;trail.position.set(me.pos.x,me.pos.y+1.05,me.pos.z);trail.rotation.set(-Math.PI/2,0,me.yaw+Math.PI*.05+(1-pr)*.6)}
  else trail.material.opacity=0;
  // câmera
  const ads=me.zoom&&WEAP[me.prim].ads,scope=me.zoom&&WEAP[me.prim].scope;
  const wantFov=scope?(me.zLv===2?11:28):ads?(WEAP[me.prim].cat==='fuzil'?44:48):66;fov+=(wantFov-fov)*Math.min(1,dt*14);if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}
  document.body.classList.toggle('zoom',!!(scope&&fov<40));
  if(mode){
    const sy=Math.sin(me.yaw),cy=Math.cos(me.yaw),cp=Math.cos(me.pitch);
    camDir.set(-sy*cp,Math.sin(me.pitch),-cy*cp);
    const side=fp?0:scope?.25:ads?1.15:.8;
    pivot.set(me.pos.x+cy*side-(fp?sy*.12:0),me.pos.y+me.eye+(fp?.05:0),me.pos.z-sy*side-(fp?cy*.12:0));
    let dist=fp?0:scope?.6:ads?2.2:4.1;const back=camDir.clone().negate();
    const k=rayWorld(pivot,back,dist+.3);if(k<dist+.2)dist=Math.max(.3,k-.25);
    camPos.copy(pivot).addScaledVector(back,dist);camPos.y+=scope||fp?0:.25;
    const ce=rayWorld(pivot,_ld.set(0,1,0),3);if(camPos.y>pivot.y+ce-.15)camPos.y=pivot.y+ce-.15;
    camera.position.copy(camPos);
    if(shake>0){camera.position.x+=rnd(-1,1)*shake*.3;camera.position.y+=rnd(-1,1)*shake*.3;shake=Math.max(0,shake-dt*1.6)}
    camera.lookAt(pivot.x+camDir.x*20,pivot.y+camDir.y*20,pivot.z+camDir.z*20);
    camDir.set(pivot.x+camDir.x*20-camPos.x,pivot.y+camDir.y*20-camPos.y,pivot.z+camDir.z*20-camPos.z).normalize();
    if(!me.alive&&KCAM.t>0&&KCAM.f){
      // câmera da morte: mostra quem te eliminou
      KCAM.t-=dt;const k=KCAM.f,tp=new T.Vector3(k.pos.x,k.pos.y+1.2,k.pos.z),dv=tp.clone().sub(me.pos);dv.y=0;const L=dv.length()||1;dv.divideScalar(L);
      const cp=new T.Vector3(me.pos.x-dv.x*2.5,me.pos.y+2.4,me.pos.z-dv.z*2.5);const hit=rayWorld(new T.Vector3(me.pos.x,me.pos.y+1.6,me.pos.z),cp.clone().sub(new T.Vector3(me.pos.x,me.pos.y+1.6,me.pos.z)).normalize(),3);
      if(hit<3)cp.set(me.pos.x,me.pos.y+1.8,me.pos.z);
      camera.position.lerp(cp,Math.min(1,dt*5));camera.lookAt(tp);
      txt('kcam','Quem te pegou: '+k.name+(killHead?' · tiro na cabeça':''));
    }else txt('kcam','');
  }else{
    const wide=innerWidth>=760,th=Math.tan(fov*Math.PI/360)*camera.aspect;camera.position.set(0,1.45,4.6);camera.lookAt(wide?-4.6*.6*th:0,1.05,0);
  }
  aimTrajectory();
  // mira
  let tgt=false;
  if(mode&&me.alive){for(const e of enemies){if(!e.dead){const k=raySphere(camPos,camDir,hitCenter(e,tmpC),e.D.hitR*1.12);if(k>1.5&&k<70){tgt=true;break}}}
    if(!tgt)for(const f of fighters){if(!enemyOf(me,f)||!f.alive)continue;const k=raySphere(camPos,camDir,_c.set(f.pos.x,f.pos.y+1.1,f.pos.z),.7);if(k>1&&k<100&&k<rayWorld(camPos,camDir,k+.1)+.5){tgt=true;break}}}
  const c=$('cross');c.classList.toggle('tgt',tgt);if(!press.fire)c.classList.remove('fire');
  {const sm=spreadMul(me)*(WEAP[me.prim].spread/.013),ex=S.cross.dyn?Math.round(clamp((sm-.45)*7,0,28)+(c.classList.contains('fire')?3:0)):0,k=ex+'|'+tgt;if(k!==cache.xk){cache.xk=k;drawCross($('crossc'),S.cross,ex,tgt,1)}}
  document.body.classList.toggle('reddot',!!(mode&&me.alive&&me.zoom&&me.cur==='prim'&&WEAP[me.prim].cat==='fuzil'&&WEAP[me.prim].ads));
  for(const tr of tracers)if(tr.life>0){tr.life-=dt;tr.m.material.opacity=Math.max(0,tr.life/tr.max);if(tr.life<=0)tr.m.visible=false}
  for(const q of parts)if(q.life>0){q.life-=dt;q.v.y-=14*dt;q.m.position.addScaledVector(q.v,dt);if(q.life<=0)q.m.visible=false}
  for(const b of booms)if(b.life>0){b.life-=dt;const k=1-b.life/.45;b.m.scale.setScalar(.5+k*5.5);b.m.material.opacity=Math.max(0,1-k);if(b.life<=0)b.m.visible=false}
  if(flashT>0){flashT-=dt;if(flashT<=0)flash.visible=false}
  for(const g of GATES){g.pulse=Math.max(0,g.pulse-dt*1.5);g.pl.material.opacity=.32+Math.sin(t*3+g.x)*.1+g.pulse*.5}
  for(const k of PICKS){k.crate.visible=k.active;k.crate.rotation.y=t*1.6;k.crate.position.y=.75+Math.sin(t*3+k.x)*.12;k.r.material.opacity=k.active?.75:.15}
  hurtFx=Math.max(0,hurtFx-dt*2.2);flashFx=Math.max(0,flashFx-dt);hitT=Math.max(0,hitT-dt);headT=Math.max(0,headT-dt);
  if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').style.opacity=0}
  if(subT>0){subT-=dt;if(subT<=0)$('sub').textContent=''}
}

/* =================== mira personalizável =================== */
function drawCross(cv,c,extra,tgt,scale){
  const dpr=Math.min(devicePixelRatio||1,2),css=cv.clientWidth||120;if(cv.width!==Math.round(css*dpr)){cv.width=cv.height=Math.round(css*dpr)}
  const x=cv.getContext('2d'),W=cv.width;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,W);
  const k=dpr*(scale||1);x.setTransform(k,0,0,k,W/2,W/2);x.globalAlpha=clamp(+c.alpha||1,.1,1);
  const col=tgt&&c.red?'#ff4d4d':c.color,t=clamp(+c.thick,1,8),L=clamp(+c.size,1,40),g=clamp(+c.gap,0,40)+(extra||0),o=c.outline;
  const rect=(x0,y0,w,h)=>{if(o){x.fillStyle='rgba(0,0,0,.85)';x.fillRect(x0-1,y0-1,w+2,h+2)}x.fillStyle=col;x.fillRect(x0,y0,w,h)};
  const ring=r=>{x.beginPath();x.arc(0,0,r,0,Math.PI*2);if(o){x.strokeStyle='rgba(0,0,0,.85)';x.lineWidth=t+2;x.stroke()}x.strokeStyle=col;x.lineWidth=t;x.stroke()};
  const st=c.style;
  if(st==='cruz'||st==='cruzcirc'||st==='T'){
    if(st!=='T')rect(-t/2,-g-L,t,L);rect(-t/2,g,t,L);rect(-g-L,-t/2,L,t);rect(g,-t/2,L,t);
    if(st==='cruzcirc')ring(g+L+t*1.5);
  }else if(st==='circulo')ring(Math.max(2,g+L/2));
  else if(st==='ponto')rect(-t,-t,t*2,t*2);
  else if(st==='custom'){const cell=clamp(Math.round(L/4),1,5),sp=extra?Math.round(extra/3):0;
    for(let i=0;i<225;i++){if(c.px[i]!=='1')continue;const gx=i%15-7,gy=Math.floor(i/15)-7;const ox=Math.sign(gx)*sp,oy=Math.sign(gy)*sp;rect((gx-.5)*cell+ox,(gy-.5)*cell+oy,cell,cell)}}
  if(c.dot&&st!=='ponto')rect(-t/2,-t/2,t,t);
}

/* =================== replay da melhor jogada =================== */
const REC={fr:[],shots:[],booms:[],kills:[],next:0};
const RP={on:false,t:0,t0:0,t1:0,fi:0,si:0,bi:0,ki:0,save:null,ang:0};
function recReset(){REC.fr.length=0;REC.shots.length=0;REC.booms.length=0;REC.kills.length=0;REC.next=0}
function recTick(){
  if(!mode||mode==='training'||RP.on||LOBBY)return;if(time<REC.next)return;REC.next=time+1/15;
  REC.fr.push({t:time,f:fighters.map(f=>[f,+f.pos.x.toFixed(2),+f.pos.y.toFixed(2),+f.pos.z.toFixed(2),f.yaw,f.pitch,f.alive?1:0,f.stance,f.cur,f.prim,f.moveAmt||0,f.shield?1:0,f.mel])});
  if(REC.fr.length>15*600)REC.fr.shift();
}
function recShot(a,ends,col){if(!mode||RP.on||mode==='training')return;REC.shots.push({t:time,a:a.clone(),b:ends.map(e=>e.clone()),c:col});if(REC.shots.length>6000)REC.shots.shift()}
function recBoom(p){if(!mode||RP.on||mode==='training')return;REC.booms.push({t:time,p:p.clone()});if(REC.booms.length>600)REC.booms.shift()}
function recKill(a,b,head,mine){if(!mode||RP.on)return;REC.kills.push({t:time,a,b,head,mine})}
function bestWindow(){
  if(REC.fr.length<20)return null;const end=REC.fr[REC.fr.length-1].t,start=REC.fr[0].t;
  const K=REC.kills.filter(k=>k.mine).map(k=>k.t);let best=null,bn=0;
  for(const t of K){const n=K.filter(x=>x<=t&&x>=t-7).length;if(n>=bn){bn=n;best=t}}
  if(best==null)return {t0:Math.max(start,end-9),t1:end,n:0};
  const first=K.filter(x=>x<=best&&x>=best-7)[0];return {t0:Math.max(start,first-2.5),t1:Math.min(end,best+2),n:bn};
}
function startReplay(){
  const w=bestWindow();if(!w){sub('Não tem nada gravado ainda',1.5);return}
  RP.on=true;RP.t=w.t0;RP.t0=w.t0;RP.t1=w.t1;RP.fi=0;RP.ang=0;RP.si=REC.shots.findIndex(q=>q.t>=w.t0);RP.bi=REC.booms.findIndex(q=>q.t>=w.t0);RP.ki=REC.kills.findIndex(q=>q.t>=w.t0);
  RP.save=fighters.map(f=>({f,pos:f.pos.clone(),yaw:f.yaw,pitch:f.pitch,alive:f.alive,vis:f.model.g.visible,stance:f.stance,cur:f.cur,prim:f.prim,shield:f.shield,mel:f.mel}));
  hideAll();document.body.classList.add('replay');$('rpTitle').textContent=w.n>1?'Melhor jogada · '+w.n+' abates':w.n===1?'Melhor jogada':'Últimos segundos';$('feed').textContent='';say('Melhor jogada');
}
function stopReplay(){
  if(!RP.on)return;RP.on=false;document.body.classList.remove('replay');
  for(const s_ of RP.save||[]){const f=s_.f;f.pos.copy(s_.pos);f.yaw=s_.yaw;f.pitch=s_.pitch;f.alive=s_.alive;f.model.g.visible=s_.vis;f.stance=s_.stance;f.cur=s_.cur;f.prim=s_.prim;f.shield=s_.shield;f.mel=s_.mel;setHeroWeapon(f.model,f.prim,f.cur,f.mel,f.shield)}
  RP.save=null;if(matchOver)show('end');
}
function replayTick(dt){
  RP.t+=dt*.85;if(RP.t>=RP.t1){stopReplay();return}
  const F=REC.fr;while(RP.fi<F.length-2&&F[RP.fi+1].t<=RP.t)RP.fi++;
  const A=F[RP.fi],B=F[Math.min(F.length-1,RP.fi+1)];const k=B.t>A.t?clamp((RP.t-A.t)/(B.t-A.t),0,1):0;
  const bm=new Map(B.f.map(r=>[r[0],r]));
  for(const f of fighters){f.model.g.visible=false;f.shadow.visible=false}
  for(const r of A.f){const f=r[0];if(!fighters.includes(f))continue;const q=bm.get(f)||r;
    f.pos.set(r[1]+(q[1]-r[1])*k,r[2]+(q[2]-r[2])*k,r[3]+(q[3]-r[3])*k);let dy=q[4]-r[4];dy=Math.atan2(Math.sin(dy),Math.cos(dy));f.yaw=r[4]+dy*k;f.pitch=r[5];
    f.alive=!!r[6];f.model.g.visible=!!r[6];f.shadow.visible=!!r[6];f.stance=r[7];f.moveAmt=r[10];f.phase+=dt*f.moveAmt*11;f.ground=true;f.flying=false;f.reload=0;f.swing=0;
    if(f.cur!==r[8]||f.prim!==r[9]||f.shield!==!!r[11]||f.mel!==r[12]){f.cur=r[8];f.prim=r[9];f.shield=!!r[11];f.mel=r[12];setHeroWeapon(f.model,f.prim,f.cur,f.mel,f.shield)}
    f.model.g.scale.setScalar(f.zombie?zt(f).sc:1);f.model.g.rotation.x=0}
  while(RP.si>=0&&RP.si<REC.shots.length&&REC.shots[RP.si].t<=RP.t){const q=REC.shots[RP.si++];for(const e of q.b)tracer(q.a,e,q.c,0)}
  while(RP.bi>=0&&RP.bi<REC.booms.length&&REC.booms[RP.bi].t<=RP.t){const q=REC.booms[RP.bi++];const b=booms.find(x=>x.life<=0)||booms[0];b.m.position.copy(q.p);b.life=.45;b.m.visible=true;burst(q.p,0xff9a2a,14,7);sfx.boom(.5)}
  while(RP.ki>=0&&RP.ki<REC.kills.length&&REC.kills[RP.ki].t<=RP.t){const q=REC.kills[RP.ki++];feed(q.a,q.b,q.head);if(q.mine)sfx.head()}
  // câmera de cinema atrás de você
  RP.ang+=dt*.18;const sy=Math.sin(me.yaw+.5*Math.sin(RP.ang)),cy=Math.cos(me.yaw+.5*Math.sin(RP.ang));
  const tgt=new T.Vector3(me.pos.x,me.pos.y+1.3,me.pos.z),cp=new T.Vector3(me.pos.x+sy*5,me.pos.y+3,me.pos.z+cy*5);
  const dir=cp.clone().sub(tgt),L=dir.length();dir.divideScalar(L);const hit=rayWorld(tgt,dir,L);if(hit<L)cp.copy(tgt).addScaledVector(dir,Math.max(.6,hit-.3));
  camera.position.lerp(cp,Math.min(1,dt*6));camera.lookAt(tgt);txt('rpTime',Math.max(0,Math.ceil(RP.t1-RP.t))+' s');
}

/* =================== HUD =================== */
const cache={};function txt(id,v){if(cache[id]!==v){cache[id]=v;$(id).textContent=v}}
let msgT=0,subT=0;
function banner(a,b,d){$('msg').textContent=a;$('msg').style.opacity=1;msgT=d||2;if(b)sub(b,d)}
function sub(t,d){$('sub').textContent=t;subT=d||1.5}
function feed(a,b,head,info,ta,tb){
  const f=$('feed'),el=document.createElement('div');
  if(info){el.textContent=a+' '+b}else{const x=document.createElement('span');x.textContent=a;if(teamMode()&&ta>=0)x.className=ta?'teamB':'teamR';const y=document.createElement('b');y.textContent=b;if(teamMode()&&tb>=0)y.className=tb?'teamB':'teamR';el.append(x,' eliminou ',y);if(head){const h=document.createElement('i');h.textContent=' · na cabeça';el.append(h)}}
  f.prepend(el);while(f.children.length>4)f.lastChild.remove();setTimeout(()=>el.remove(),3500);
}
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
function hud(){
  if(!mode)return;
  {const show_=me.zombie&&(prepT>0||(!me.alive&&$('load').classList.contains('show')));document.body.classList.toggle('zpick',!!show_);
   if(show_&&cache.zp!==S.ztype){cache.zp=S.ztype;for(const b of $('zpick').querySelectorAll('button'))b.classList.toggle('sel',b.dataset.z===S.ztype)}}
  document.body.classList.toggle('mpmode',mode==='mp');
  if(mode==='mp'){const pg=NET.host?0:Math.round(me.ping||0),k=NET.lost?'lost':pg;if(cache.pg!==k){cache.pg=k;const el=$('ping');el.textContent=NET.lost?'reconectando…':NET.host?'anfitrião':pg+' ms';el.className=NET.lost?'bad':NET.host||pg<90?'ok':pg<170?'mid':'bad'}}
  txt('money',shopMode()?'$ '+(me.money||0):'');
  drawMini();
  if(LOBBY)renderLobby();
  txt('prepTxt',prepT>0?'Preparação '+Math.ceil(prepT):'');document.body.classList.toggle('prep',prepT>0);
  if(prepT>0&&loadKind==='prep'&&$('load').classList.contains('show'))txt('loadTitle','Preparação · '+Math.ceil(prepT));
  $('hpf').style.transform='scaleX('+(me.hp/me.maxHp)+')';txt('hpt',String(Math.ceil(me.hp)));
  $('fuf').style.transform='scaleX('+(me.fuel/100)+')';
  if(mode==='training'||G.mode==='coop'){txt('t1','Onda '+Math.max(1,W.n));txt('t2',fmt(time));txt('t3',me.kills+(me.kills===1?' abate':' abates'))}
  else{
    if(roundMode()){txt('t1',TEAMN[0]+' '+TS[0]+' × '+TS[1]+' '+TEAMN[1]);txt('round',roundText())}
    else if(teamMode()){const mt=me.team===1?1:0;txt('t1',TEAMN[mt]+' '+TS[mt]+' × '+TS[1-mt]);}
    else txt('t1',mode==='mp'?'Sala '+NET.code:'Todos contra todos');
    txt('t2',roundMode()?fmt(matchT):G.time?fmt(matchT):(mode==='mp'?'Sala '+NET.code:'sem tempo'));
    txt('t3','Você '+me.kills+(G.limit&&!teamMode()?'/'+G.limit:''));
    const list=fighters.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths).slice(0,teamMode()?6:4);
    const key=list.map(f=>f.id+f.kills+f.team+(mode==='mp'?Math.round((f===me?me.ping:f.ping||0)/20):'')).join()+TS.join();
    if(cache.board!==key){cache.board=key;const b=$('board');b.textContent='';list.forEach((f,i)=>{const r=document.createElement('div');r.className=(f===me?'me ':'')+(teamMode()&&f.team>=0?(f.team?'tB':'tR'):'');const a=document.createElement('span');a.textContent=(i+1)+'. '+(f===me?'Você':f.name);const k=document.createElement('span');k.textContent=f.kills;if(mode==='mp'&&f.kind!=='bot'&&!(f.net&&f.net.bot)){const pg=document.createElement('small');const v=f===me?(NET.host?0:Math.round(me.ping||0)):(f.ping||0);pg.textContent=v?v+'ms':'';pg.className='pg';a.append(pg)}r.append(a,k);b.append(r)})}
  }
  if(me.cur==='prim'){const Wp=WEAP[me.prim];txt('wname',me.reload>0?'Recarregando…':(me.shield?'Escudo + ':'')+Wp.name);txt('ammo',String(me.mag));txt('res',me.res===Infinity?' / ∞':' / '+me.res)}
  else{txt('wname',me.zombie?(me.stun>0?'Atordoado':'Zumbi '+zt(me).name):(MELEE[me.mel]||MELEE.sword).name);txt('ammo','∞');txt('res','')}
  $('ammo').classList.toggle('low',me.cur==='prim'&&me.mag<=Math.ceil(WEAP[me.prim].mag/6));
  txt('gcount',me.zombie?(me.rockCd>0?String(Math.ceil(me.rockCd)):'✓'):String(nadeN(me)));
  txt('grenLbl',me.zombie?(me.zt==='cuspidor'?'Ácido':'Pedra'):(THROW[me.thr]||THROW.gren).name);ctl('gswap').hidden=me.zombie||!G.gren;
  {const k=slotOrder(me).join()+me.slot+me.main+me.sec+me.mel+me.zombie;if(cache.slots!==k){cache.slots=k;renderSlots()}}
  $('flashfx').style.opacity=Math.min(1,flashFx/1.4);txt('skLbl',me.zombie?'Dash':'Clones');txt('skcd',me.zombie&&me.dashCd>0?String(Math.ceil(me.dashCd)):'');
  ctl('reload').hidden=me.zombie;ctl('swap').hidden=me.zombie;
  $('infect').style.opacity=me.alive&&me.infect>0?(.45+Math.sin(time*4)*.15):0;document.body.classList.toggle('stun',me.alive&&me.stun>0);
  ctl('grenade').style.setProperty('--p',me.zombie?me.rockCd/(me.zt==='cuspidor'?2.5:4):nadeN(me)===0?1-me.gRegen/12:0);ctl('grenade').hidden=!G.gren&&!me.zombie;
  {const rw=me.rewards&&me.rewards[0];ctl('streak').hidden=!rw||!me.alive;if(rw)txt('stkLbl',REWN[rw]);txt('radarTxt',me.radarT>0?'Radar '+Math.ceil(me.radarT)+' s':'')}
  ctl('crouch').classList.toggle('on',me.stance===1);ctl('prone').classList.toggle('on',me.stance===2);
  const sk=ctl('skill');sk.hidden=!SKILLS&&!me.zombie;
  const ba=bombAction(me)||(me.alive?vehLabel(me):null),it=me.alive&&!ba?nearInter(me):null,ac=ctl('action');ac.classList.toggle('hide',!it&&!ba);if(ba||it)txt('actLbl',ba||it.label);
  ac.style.setProperty('--p',ba==='Plantar'?BOMB.pp:ba==='Desarmar'&&BOMB.dBy===me.id?BOMB.dp:0);ac.classList.toggle('bomb',ba==='Plantar'||ba==='Desarmar');
  const sc=ctl('scope');sc.classList.toggle('hide',!(me.cur==='prim'&&(WEAP[me.prim].scope||WEAP[me.prim].ads)));sc.classList.toggle('on',me.zoom);txt('scLbl',WEAP[me.prim].scope?(me.zoom?(me.zLv===2?'Zoom 2':'Zoom 1'):'Mira'):'Mira');
  $('hurt').style.opacity=hurtFx*.9;
  document.body.classList.toggle('angel',me.alive&&me.protect>0);
  const c=$('cross');c.classList.toggle('hit',hitT>0);c.classList.toggle('head',headT>0);c.classList.toggle('sword',me.cur==='sword');
}

/* =================== telas e fluxo =================== */
/* ---------- minimapa ---------- */
const MM={c:null,key:'',cv:null,sc:8,big:false,vis:new Map(),visT:0,bt:0};
function mmStatic(){
  const k=mapName+'|'+boxes.length;if(MM.key===k&&MM.cv)return;if(MM.key.split('|')[0]===mapName&&MM.cv&&time-MM.bt<3)return;
  MM.key=k;MM.bt=time;const sc=MM.sc,Wd=Math.ceil(BOUNDS.x*2*sc),Hd=Math.ceil(BOUNDS.z*2*sc);
  const cv=MM.cv||document.createElement('canvas');cv.width=Wd;cv.height=Hd;MM.cv=cv;const c=cv.getContext('2d');
  c.clearRect(0,0,Wd,Hd);c.fillStyle={fazenda:'rgba(127,174,78,.3)',metro:'rgba(120,125,130,.3)',castelo:'rgba(111,154,78,.3)',custom:'rgba(122,143,106,.3)',praia:'rgba(232,214,160,.35)',neve:'rgba(235,242,248,.3)',navio:'rgba(110,140,160,.3)',lua:'rgba(160,160,170,.3)',represa:'rgba(120,170,100,.3)'}[mapName]||'rgba(170,180,190,.28)';c.fillRect(0,0,Wd,Hd);
  const list=boxes.filter(b=>!(b.maxY-b.minY<.5&&b.minY>.3)&&b.maxY>.25).sort((a,b)=>a.maxY-b.maxY);
  for(const b of list){const tall=b.maxY-b.minY>1.6;c.fillStyle=tall?'rgba(225,240,245,.92)':'rgba(140,160,168,.85)';
    c.fillRect((b.minX+BOUNDS.x)*sc,(b.minZ+BOUNDS.z)*sc,Math.max(1,(b.maxX-b.minX)*sc),Math.max(1,(b.maxZ-b.minZ)*sc))}
  c.strokeStyle='rgba(255,210,90,.7)';c.lineWidth=2;c.strokeRect(1,1,Wd-2,Hd-2);
}
function mmVisible(){
  // quem está na visão do boneco: aliados sempre, inimigos só se estiverem no campo de visão e sem parede no meio
  if(time-MM.visT<.2)return;MM.visT=time;MM.vis.clear();if(!me.alive)return;
  const eye=new T.Vector3(me.pos.x,me.pos.y+me.eye,me.pos.z),fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw);
  const see=(p,h)=>{const dx=p.x-me.pos.x,dz=p.z-me.pos.z,d=Math.hypot(dx,dz);if(d>70)return false;if(d>2.5&&(dx*fx+dz*fz)/d<Math.cos(1))return false;return seeLos(eye,new T.Vector3(p.x,p.y+h,p.z))};
  for(const f of fighters){if(f===me||!f.alive)continue;const ally=teamMode()&&f.team===me.team;if(ally||me.radarT>0||see(f.pos,1.3))MM.vis.set(f,ally?1:2)}
  for(const e of enemies){if(!e.dead&&see(e.pos,1))MM.vis.set(e,2)}
}
function drawMini(){
  const cvs=$('mmc');if(!cvs)return;const el=$('mm');
  if(mode==='training'&&mapName==='arena'||!mode){el.style.display='none';return}el.style.display='';
  mmStatic();mmVisible();
  const r=cvs.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),W_=Math.round(r.width*dpr),H_=Math.round(r.height*dpr);if(!W_)return;
  if(cvs.width!==W_||cvs.height!==H_){cvs.width=W_;cvs.height=H_}
  const c=cvs.getContext('2d'),sc=MM.sc;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W_,H_);
  c.save();
  let k,rot=0;
  if(MM.big){k=Math.min(W_/(BOUNDS.x*2),H_/(BOUNDS.z*2))*.96;c.translate(W_/2,H_/2);c.scale(k,k)}
  else{k=W_/(MM.far?64:26);c.beginPath();c.arc(W_/2,H_/2,W_/2-1,0,Math.PI*2);c.clip();c.fillStyle='rgba(6,16,20,.6)';c.fillRect(0,0,W_,H_);
    c.translate(W_/2,H_/2);if(S.mmRot)rot=me.yaw;c.rotate(rot);c.scale(k,k);c.translate(-me.pos.x,-me.pos.z)}
  if(MM.cv)c.drawImage(MM.cv,-BOUNDS.x,-BOUNDS.z,BOUNDS.x*2,BOUNDS.z*2);
  const dot=(p,col,rad)=>{c.beginPath();c.arc(p.x,p.z,rad,0,Math.PI*2);c.fillStyle=col;c.fill();c.lineWidth=.25;c.strokeStyle='#000';c.stroke()};
  const rd=MM.big?.9:.75;
  for(const P of DP){c.beginPath();c.arc(P.x,P.z,MM.big?2.2:1.8,0,Math.PI*2);c.fillStyle=P.own<0?'rgba(255,255,255,.55)':P.own?'rgba(91,184,255,.8)':'rgba(255,107,91,.8)';c.fill();c.save();c.translate(P.x,P.z);c.rotate(-rot);c.fillStyle='#000';c.font='bold 2.2px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(P.n,0,.1);c.restore()}
  for(const F of CF){let x=F.x,z=F.z;if(F.st==='carry'){const cf=fighterById(F.by);if(cf){x=cf.pos.x;z=cf.pos.z}}c.fillStyle=F.t?'#5bb8ff':'#ff6b5b';c.fillRect(x-.9,z-1.6,1.8,1.2);c.fillStyle='#fff';c.fillRect(x-.9,z-1.6,.25,2.6)}
  for(const q of SITES){c.beginPath();c.arc(q.x,q.z,q.r,0,Math.PI*2);c.fillStyle='rgba(255,90,58,.25)';c.fill();c.save();c.translate(q.x,q.z);c.rotate(-rot);c.fillStyle='#ffb0a0';c.font='bold 3.4px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(q.n,0,.1);c.restore()}
  if(bombMode()&&BOMB.st!=='none'&&(me.team===atkTeam()||BOMB.st==='plant'||BOMB.st==='def')){let x=BOMB.x,z=BOMB.z;if(BOMB.st==='carry'){const cf=fighterById(BOMB.by);if(cf){x=cf.pos.x;z=cf.pos.z}}c.fillStyle=BOMB.st==='plant'&&Math.sin(time*10)>0?'#fff':'#ff3a2a';c.fillRect(x-.9,z-.6,1.8,1.2)}
  for(const [f,t] of MM.vis){const col=t===1?'#4fe3ff':'#ff4a3a';dot(f.pos,f.zombie&&t===2?'#7dff6a':col,rd)}
  // eu: seta
  if(me.alive||me.deadT<2){c.save();c.translate(me.pos.x,me.pos.z);c.rotate(-me.yaw);const a=MM.big?1.6:1.3;
    c.beginPath();c.moveTo(0,-a*1.2);c.lineTo(a*.8,a*.8);c.lineTo(0,a*.35);c.lineTo(-a*.8,a*.8);c.closePath();c.fillStyle='#ffd23a';c.fill();c.lineWidth=.3;c.strokeStyle='#000';c.stroke();c.restore()}
  c.restore();
  // norte
  c.save();c.translate(W_/2,H_/2);const R=MM.big?0:W_/2-9*dpr;const na=MM.big?0:-rot;
  if(!MM.big){c.rotate(na);c.font='bold '+(10*dpr)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffd23a';c.strokeStyle='#000';c.lineWidth=3;c.strokeText('N',0,-R);c.fillText('N',0,-R)}
  c.restore();
}
function toggleBigMap(){MM.big=!MM.big;$('mm').classList.toggle('big',MM.big);document.body.classList.toggle('bigmap',MM.big)}
const CHATS=['Vem comigo!','Cuidado!','Boa!','Preciso de ajuda!','Vou pela esquerda','Vou pela direita','Obrigado!','Bandeira! / Objetivo!'];
function chatSay(i,f){const m=CHATS[i];if(!m)return;const who=f===me?'Você':f.name;const el=document.createElement('div');el.className='chatln'+(teamMode()&&f.team>=0?(f.team?' tB':' tR'):'');el.textContent=who+': '+m;const fd=$('feed');fd.prepend(el);while(fd.children.length>5)fd.lastChild.remove();setTimeout(()=>el.remove(),4500);
  if(f!==me){f.chatT=3;f.chatMsg=m}sfx.pin()}
function openChat(open){$('chatMenu').classList.toggle('show',open)}
const OVS=['menu','setup','mp','load','cfg','end','lobby','xed','mapEd'];
function show(id){setTimeout(()=>musicOn(!mode||id==='menu'),0);for(const o of OVS)$(o).classList.toggle('show',o===id);document.body.classList.toggle('inmenu',!mode||id==='menu');document.body.classList.add('ovopen')}
function hideAll(){musicOn(false);for(const o of OVS)$(o).classList.remove('show');document.body.classList.toggle('inmenu',!mode);document.body.classList.remove('ovopen')}
const overlayOpen=()=>OVS.some(o=>$(o).classList.contains('show'));
function lockMouse(){if(isTouch)return;try{const r=renderer.domElement.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function unlock(){try{if(document.pointerLockElement)document.exitPointerLock()}catch(e){}}
function clearInput(){press.fire=press.fly=press.gren=press.act=false;stick.x=stick.y=0;$('knob').style.transform='';for(const el of ctlEls)el.classList.remove('on');keys.clear();me.zoom=false;for(const p of ptr.values())if(p.kind!=='drag')ptr.clear()}
function resetCommon(){
  while(enemies.length)removeEnemy(enemies[0]);
  for(const g of grenades)scene.remove(g.m);grenades.length=0;clearSmokes();flashFx=0;
  for(const f of fighters.slice())if(f!==me)removeFighter(f);
  me.kills=me.deaths=0;me.streak=0;me.rewards=[];me.radarT=0;me.money=MONEY0;me.owned=new Set(['pistol']);me.alive=false;me.model.g.visible=false;me.cloneT=0;me.skillCd=0;me.protect=0;me.team=-1;if(me.clones)for(const c of me.clones)c.g.visible=false;
  time=0;recReset();$('feed').textContent='';cache.board='';$('board').textContent='';TS=[0,0];matchOver=false;botSeq=0;
  Object.assign(W,{n:0,left:0,timer:0,pause:2.5});
}
function startTraining(){
  if(mode==='mp')netClose();
  clearInput();resetCommon();mode='training';paused=false;G={mode:'training',inf:false,gren:true,fly:true,limit:0,time:0};
  me.name=S.name;me.id='me';buildArena();$('board').style.display='none';openLoad('start');
}
function startMatch(m,cfg){
  if(mode==='mp'&&m!=='mp')netClose();
  clearInput();resetCommon();mode=m;paused=false;G=Object.assign({},cleanCfg(cfg));teamStyle(G.mode==='zombi'||G.mode==='infec');me.joined=false;
  if(roundMode()){G.time=0;G.limit=0}ZR.n=1;ZR.phase='play';ZR.t=0;ZR.kd=null;ZR.zero=false;ZR.kings=null;
  if(G.mode==='ctf')G.limit=3;if(G.mode==='dom')G.limit=150;
  me.name=S.name;if(m==='local')me.id='me';
  if(G.mode==='coop')buildArena();else if(G.map==='custom')buildCustom(G.cm||S.custom);else ({predio:buildTower,navio:buildShip,neve:buildSnow,shopping:buildMall,lua:buildMoon,represa:buildDam,fazenda:buildFarm,metro:buildMetro,castelo:buildCastle}[G.map]||buildBeach)();
  autoHealth(BIGMAP[G.map]?9:G.map==='praia'?4:5);
  ZR.atk=0;ZR.bsite='A';
  objSetup();
  matchT=roundMode()?roundT():(G.time||0);$('board').style.display='';document.body.classList.toggle('zmode',roundMode());document.body.classList.toggle('bmode',G.mode==='bomba');
  if(teamMode()){if(m==='local'||NET.host)setTeam(me,zmode()||bombMode()?G.side:0);}else setTeam(me,-1);
  if(m==='mp'&&(NET.host||lobbyJoin)){LOBBY=true;openLobby();return}
  if(m==='mp'){openLoad('start');return}
  beginPlay();
}
let lobbyJoin=false;
function spawnMe(){me.joined=true;me.zt=ZT[S.ztype]?S.ztype:'normal';me.main=owns(me,S.main)?S.main:'';me.sec=owns(me,S.sec)?S.sec:'pistol';me.mel=S.mel;me.thr=S.thr;me.stance=0;spawnFighter(me,mapName==='arena'?{x:G.mode==='coop'?rnd(-4,4):0,y:0,z:G.mode==='coop'?rnd(-4,4):0}:pickSpawn(me));me.protect=0}
function beginPlay(){
  LOBBY=false;balanceBots();
  if(bombMode())for(const b of fighters)if(b.kind==='bot'){b.main=botGun(b);botNades(b)}
  for(const b of fighters)if(b.kind==='bot')spawnFighter(b,pickSpawn(b));
  me.roundDead=false;spawnMe();startPrep();
  banner(roundMode()?'Rodada 1':'Prepare-se!',bombMode()?'Você está na '+(me.team===atkTeam()?'equipe de ATAQUE':'equipe de DEFESA')+' · compre suas armas':'Preparação: '+PREP_T+' segundos',3);
  if(bombMode())bombStart();
}
function startPrep(){
  prepT=PREP_T;if(G.mode==='rei')setTimeout(chooseKings,50);for(const f of fighters)if(f.alive)f.protect=0;
  if(me.alive&&!me.zombie)openLoad('prep');else{hideAll();paused=false;last=performance.now();lockMouse()}
}
function endPrep(){
  prepT=0;if(G.mode==='infec'&&ZR.phase==='play')infectStart();if($('load').classList.contains('show')&&loadKind==='prep'){hideAll();paused=false;last=performance.now();lockMouse()}
  banner('Valendo!','',1.2);sfx.zoom();say('Valendo!');
}
function goNow(){if(!NET.host||!LOBBY)return;const r=lobbyReady();if(!r.ok)return;broadcast({t:'go'});beginPlay()}
function lobbyReady(){
  const h=humans();
  if(sideMode()){const a=h.filter(f=>f.team===0).length,b=h.filter(f=>f.team===1).length;return {ok:a>=1&&b>=1,msg:'Precisa de pelo menos 1 jogador em cada lado.'}}
  return {ok:h.length>=2,msg:'Precisa de pelo menos 2 jogadores.'};
}
function charImg(f){return 'img/char_'+((zombieTeam(f.team))?'zumbi':(CHARS[f.char]?f.char:'ninja'))+'.png'}
function openLobby(){clearInput();unlock();show('lobby');renderLobby()}
let lobbyKey='';
function renderLobby(force){
  if(!$('lobby').classList.contains('show'))return;
  const h=humans(),r=lobbyReady();
  const key=h.map(f=>f.id+f.team+f.char+f.name).join()+r.ok+NET.host+(force?Math.random():'');if(key===lobbyKey)return;lobbyKey=key;
  $('lobTitle').textContent='Sala '+NET.code+' · '+MODEN[G.mode];
  $('lobSub').textContent=NET.host?'Passe o código '+NET.code+' para seus amigos. Quando todos entrarem, toque em Começar.':'Aguardando o anfitrião começar a partida…';
  const box_=$('lobTeams');box_.textContent='';
  const cols=sideMode()?[0,1]:[-1];
  for(const t of cols){
    const col=document.createElement('div');col.className='lobcol'+(t===0?' tR':t===1?' tB':'');
    const hd=document.createElement('div');hd.className='lobhd';
    if(zmode()){const im=document.createElement('img');im.src=t===1?'img/char_zumbi.png':'img/char_'+(CHARS[S.char]&&S.char!=='zumbi'?S.char:'soldado')+'.png';im.alt='';hd.append(im)}
    const nm=document.createElement('b');nm.textContent=t<0?'Jogadores':TEAMN[t];hd.append(nm);col.append(hd);
    for(const f of h.filter(x=>t<0||x.team===t)){
      const row=document.createElement('div');row.className='lobp'+(f===me?' me':'');
      const im=document.createElement('img');im.src=charImg(f);im.alt='';
      const n=document.createElement('span');n.textContent=(f===me?S.name+' (você)':f.name)+((f===me&&NET.host)||(f.kind==='remote'&&f.id===PEER_PREFIX+NET.code)?' ★':'');
      row.append(im,n);col.append(row);
    }
    if(t>=0&&me.team!==t){const b=document.createElement('button');b.className='btn g';b.type='button';b.textContent='Ir para '+TEAMN[t];b.addEventListener('click',()=>pickSide(t));col.append(b)}
    box_.append(col);
  }
  $('lobInvite').style.display=NET.code?'':'none';
  const go=$('lobGo');go.style.display=NET.host?'':'none';go.disabled=!r.ok;$('lobNote').textContent=r.ok?(NET.host?'Tudo pronto!':''):r.msg;
}
function pickSide(t){
  if(!sideMode()||!LOBBY)return;
  if(NET.host){setTeam(me,t)}else{setTeam(me,t);netSend({t:'side',tm:t})}
  renderLobby(true);
}
function restartMatch(){
  if(G.mode==='coop'){while(enemies.length)removeEnemy(enemies[0]);Object.assign(W,{n:0,left:0,timer:0,pause:2.5})}
  matchOver=false;TS=[0,0];ZR.n=1;ZR.phase='play';ZR.t=0;ZR.kd=null;ZR.zero=false;ZR.kings=null;if(roundMode())matchT=roundT();objReset();if(G.mode==='infec')for(const f of fighters)if(f.kind!=='remote')setTeam(f,0);for(const f of fighters){if(f.kind!=='remote'){f.kills=0;f.deaths=0;f.money=MONEY0;f.owned=new Set(['pistol']);if(f.bot)f.main=shopMode()?'':f.main}}
  if(G.time)matchT=G.time;if(bombMode()){ZR.atk=0;bombReset();for(const f of fighters)if(f.kind!=='remote'){f.nadesKeep=null;f.owned=new Set(['pistol'])}}
  for(const f of fighters)if(f.kind==='bot')spawnFighter(f,pickSpawn(f));
  if(NET.host)broadcast({t:'restart'});
  me.roundDead=false;spawnMe();startPrep();if(bombMode())bombStart();
}
function respawnMe(){
  if(noRespawn()&&me.roundDead&&ZR.phase==='play')return;
  spawnMe();if(mapName==='arena')me.yaw=0;else if(mode!=='training')me.protect=5;
  hideAll();paused=false;last=performance.now();lockMouse();
}
let loadTimer=null;
let loadKind='';
function openLoad(kind){
  const noW=mode!=='training'&&(me.zombie||zombieTeam(me.team));
  if(kind==='start'&&noW){respawnMe();if(me.alive)return;kind='wait'}
  loadKind=kind;
  clearInput();unlock();$('weps').style.display=noW?'none':'';
  $('loadTitle').textContent=kind==='dead'?'Você foi eliminado':'Escolha sua arma';
  let sub_='';if(kind==='dead')sub_=killer?'Por '+killer+(killHead?' · tiro na cabeça':''):'';else if(kind==='wait')sub_=(killer?'Por '+killer+' · ':'')+(G.mode==='coop'?'Você volta na próxima onda, se alguém do time sobreviver.':'Você volta na próxima rodada.');else if(mode==='mp')sub_='Sala '+NET.code+' · passe o código para seus amigos'+(teamMode()&&me.team>=0?' · você está no time '+TEAMN[me.team]:'');else if(teamMode())sub_='Você está no time '+TEAMN[me.team<0?0:me.team]+(zmode()?' · vence quem ganhar 3 rodadas':'');
  $('loadSub').textContent=sub_;
  const go=$('loadGo');go.textContent=kind==='dead'?'Renascer':mode==='training'?'Começar':'Entrar na partida';
  clearInterval(loadTimer);
  if(kind==='wait'){$('loadTitle').textContent=G.mode==='coop'?'Você caiu!':'Você foi eliminado';go.disabled=true;go.textContent=G.mode==='coop'?'Aguarde a próxima onda':'Aguarde a próxima rodada';if(noW)$('loadSub').textContent=sub_+' Zumbi: unhada, pedra (G) e dash (V).'}
  else if(kind==='prep'){$('loadTitle').textContent='Preparação · '+Math.ceil(prepT);$('loadSub').textContent='Escolha sua arma. A partida começa quando o tempo acabar.';go.disabled=false;go.textContent='Pronto'}
  else if(kind==='dead'){let n=2;go.disabled=true;go.textContent='Renascer em '+n;loadTimer=setInterval(()=>{n--;if(n<=0){clearInterval(loadTimer);go.disabled=false;go.textContent='Renascer'}else go.textContent='Renascer em '+n},1000)}
  else go.disabled=false;
  renderWeps();show('load');
}
let wepTab='';
const LTABS=[['fuzil','Fuzis'],['snip','Snipers'],['d12','12'],['expl','Explosivos'],['esp','Especiais'],['esc','Escudo'],['pist','Pistolas'],['mel','Corpo a corpo'],['thr','Granadas']];
const SVG_SHIELD='<svg viewBox="0 0 60 40" fill="currentColor"><rect x="14" y="2" width="32" height="36" rx="5"/><rect x="20" y="8" width="20" height="5" rx="2" fill="#9fe8ff"/></svg>';
function wepImg(k){if(k==='shield'){const d=document.createElement('span');d.className='wsvg';d.innerHTML=SVG_SHIELD;return d}const im=document.createElement('img');im.src='img/w_'+k+'.png';im.alt='';im.loading='lazy';return im}
function renderWeps(){
  const box_=$('weps');box_.textContent='';const shop=shopMode();
  if(!wepTab)wepTab=S.main==='shield'?'esc':WEAP[S.main]?WEAP[S.main].cat:'fuzil';
  const tabs=document.createElement('div');tabs.className='seg wtabs';
  for(const [k,l] of LTABS){const b=document.createElement('button');b.type='button';b.textContent=l;if(wepTab===k)b.className='sel';b.addEventListener('click',()=>{wepTab=k;renderWeps()});tabs.append(b)}
  const grid=document.createElement('div');grid.className='wgrid';
  const isG=WCATS.some(c=>c[0]===wepTab),key=wepTab==='pist'?'sec':isG||wepTab==='esc'?'main':wepTab;
  const T_=wepTab==='esc'?{shield:SHIELD}:isG?WEAP:wepTab==='mel'?MELEE:THROW;
  const labels=wepTab==='thr'?['Dano','Área','Alcance']:wepTab==='mel'?['Dano','Velocidade','Alcance']:wepTab==='esc'?['Dano','Proteção','Alcance']:['Dano','Cadência','Alcance'];
  const hint=document.createElement('p');hint.className='whint';
  hint.textContent=key==='thr'&&bombMode()?'Compre granadas para esta rodada. Elas ficam com você se sobreviver.':key==='main'?'Arma principal (slot 1). O escudo usa a sua pistola.':key==='sec'?'Pistola (slot 2). Sempre com você.':key==='mel'?'Corpo a corpo (slot 3).':'Você leva todas as granadas. Escolha qual vem primeiro; troque no botão ao lado da granada.';
  for(const k of Object.keys(T_)){
    if(T_[k].hidden||(isG&&T_[k].cat!==wepTab))continue;
    const w=T_[k],sel=S[key]===k,b=document.createElement('button');b.className='wep'+(sel?' sel':'');b.type='button';
    const hd=document.createElement('div');hd.className='whd';const n=document.createElement('b');n.textContent=w.name;hd.append(n,wepImg(k));const ds=document.createElement('small');ds.textContent=w.desc;b.append(hd,ds);
    const price=key==='main'||key==='sec'?priceOf(k):0;
    if(price!=null&&(key==='main'||key==='sec')&&shop){const pr=document.createElement('em');pr.className='price'+(owns(me,k)?' own':price>me.money?' poor':'');pr.textContent=owns(me,k)?'Sua':'$ '+price;b.append(pr)}
    if(key==='thr'&&NADE_MAX[k]){const c=document.createElement('em');const have=(me.nades&&me.nades[k])|0;if(bombMode()){c.className='price'+(have>=NADE_MAX[k]?' own':NADE_PRICE[k]>me.money?' poor':'');c.textContent=(have?have+'/'+NADE_MAX[k]+' · ':'')+'$ '+NADE_PRICE[k]}else{c.className='price own';c.textContent='× '+NADE_MAX[k]}b.append(c)}
    labels.forEach((l,i)=>{const r=document.createElement('div');r.className='st';const s_=document.createElement('span');s_.textContent=l;const bar=document.createElement('i');bar.style.setProperty('--v',Math.round(w.stats[i]*100)+'%');r.append(s_,bar);b.append(r)});
    b.addEventListener('click',()=>{
      if(key==='thr'&&bombMode()){const have=(me.nades&&me.nades[k])|0;if(have>=NADE_MAX[k]){sub('Você já tem o máximo dessa granada',1.2);return}if(me.money<NADE_PRICE[k]){sub('Falta $ '+(NADE_PRICE[k]-me.money)+' para comprar',1.4);b.classList.add('no');setTimeout(()=>b.classList.remove('no'),400);return}me.money-=NADE_PRICE[k];me.nades[k]=have+1;me.thr=k;sfx.pick();S.thr=k;save();renderWeps();return}
      if((key==='main'||key==='sec')&&shop&&!owns(me,k)){if(me.money<price){sub('Falta $ '+(price-me.money)+' para comprar',1.4);b.classList.add('no');setTimeout(()=>b.classList.remove('no'),400);return}me.money-=price;me.owned.add(k);sfx.pick()}
      S[key]=k;save();
      if(key==='mel'){me.mel=k;setHeroWeapon(me.model,me.prim,me.cur,me.mel,me.shield)}
      else if(key==='thr'){if(me.nades&&me.nades[k]>0||!me.alive)me.thr=k}
      else if(prepT>0&&me.alive&&!me.zombie){me.main=owns(me,S.main)?S.main:'';me.sec=owns(me,S.sec)?S.sec:'pistol';equip(me)}
      renderWeps()});
    grid.append(b);
  }
  const cur=document.createElement('p');cur.className='wsum';
  const mn=owns(me,S.main)?S.main:'',sc=owns(me,S.sec)?S.sec:'pistol';
  cur.textContent=(shop?'Dinheiro: $ '+me.money+' · ':'')+'Levando: '+(mn==='shield'?'Escudo':mn?WEAP[mn].name:'(sem principal)')+' · '+WEAP[sc].name+' · '+MELEE[S.mel].name+' · granada: '+THROW[S.thr].name;
  box_.append(tabs,hint,grid,cur);
}
function renderSlots(){
  const el=$('slots');el.textContent='';if(me.zombie||!mode)return;
  for(const s of slotOrder(me)){const b=document.createElement('button');b.type='button';b.className='slot'+(me.slot===s?' sel':'');
    b.textContent=s==='mel'?(MELEE[me.mel]||MELEE.sword).name:s==='sec'?WEAP[me.sec].name:me.main==='shield'?'Escudo':WEAP[mainGun(me)].name;
    b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(canPlay())swapWeapon(me,s)});el.append(b)}
}
function toMenu(){if(RP.on)stopReplay();
  if(mode==='mp')netClose();
  clearInput();resetCommon();mode=null;paused=false;unlock();document.body.classList.remove('zmode');LOBBY=false;prepT=0;lobbyJoin=false;if(MM.big)toggleBigMap();if(me.zombie)setZombie(me,false);
  if(me.char!==S.char){me.char=S.char;rebuildModel(me)}
  buildArena();me.main=S.main;me.sec=S.sec;equip(me);show('menu');
}
function endMatch(remote){
  if(matchOver&&!remote)return;matchOver=true;
  if(NET.host&&mode==='mp')broadcast({t:'end'});
  clearInput();unlock();
  const list=fighters.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
  if(G.mode==='coop')$('endTitle').textContent='Fim! Vocês chegaram à onda '+W.n;
  else if(teamMode()){const w=TS[0]===TS[1]?-1:TS[0]>TS[1]?0:1;$('endTitle').textContent=w<0?'Empate!':(w===me.team?'Seu time venceu!':(zmode()?TEAMN[w]+' venceram!':'Time '+TEAMN[w]+' venceu'));}
  else $('endTitle').textContent=list[0]===me?'Você venceu!':((list[0]?list[0].name:'?')+' venceu');
  const t=document.createElement('table');t.className='res';
  if(teamMode()&&G.mode!=='coop'){const r=t.insertRow();r.insertCell().textContent=TEAMN[0]+' '+TS[0]+' × '+TS[1]+' '+TEAMN[1];r.insertCell().textContent=''}
  list.forEach((f,i)=>{const r=t.insertRow();if(f===me)r.className='me';const c0=r.insertCell();c0.textContent=(i+1)+'. '+(f===me?'Você':f.name);if(teamMode()&&f.team>=0)c0.className=f.team?'teamB':'teamR';r.insertCell().textContent=f.kills+' abates · '+f.deaths+' mortes'});
  $('endBody').textContent='';$('endBody').append(t);{const ti=$('endTitle').textContent;say(/Seu time venceu|Você venceu/.test(ti)?'Vitória!':/Empate/.test(ti)?'Empate':/Fim!/.test(ti)?'Fim de jogo':'Derrota')}
  $('endReplay').style.display=REC.fr.length>20?'':'none';
  const again=$('endAgain');again.disabled=mode==='mp'&&!NET.host;again.textContent=mode==='mp'&&!NET.host?'Aguardando o anfitrião…':'Jogar de novo';
  if(mode!=='mp')paused=true;
  show('end');
}
function gameOver(){
  paused=true;clearInput();unlock();
  $('endTitle').textContent='Você caiu!';
  const p=document.createElement('p');p.textContent='Onda '+W.n+' · '+me.kills+' abates · '+fmt(time);
  $('endBody').textContent='';$('endBody').append(p);$('endAgain').disabled=false;$('endAgain').textContent='Jogar de novo';setTimeout(()=>show('end'),900);
}
function openCfg(){if(mode&&mode!=='mp')paused=true;clearInput();unlock();syncCfg();show('cfg');$('cfgMenu').style.display=mode?'':'none';$('mpInvite').style.display=mode==='mp'&&NET.code?'':'none'}
function closeCfg(){if(!mode){show('menu');return}if(matchOver){show('end');return}if(!me.alive&&mode!=='training'){openLoad(me.deaths?'dead':'start');return}hideAll();paused=false;last=performance.now();lockMouse()}
function openMP(){show('mp');mpStatus('')}
function goFull(){try{const el=document.documentElement,r=(el.requestFullscreen||el.webkitRequestFullscreen||function(){}).call(el);if(r&&r.catch)r.catch(()=>{})}catch(e){}
  try{const r=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');if(r&&r.catch)r.catch(()=>{})}catch(e){}}
// só pede tela cheia se ainda não estiver nela (o aviso do navegador aparece a cada pedido) e se a opção estiver ligada
const inFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)||matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: standalone)').matches;
const startGesture=()=>{initAudio();if(isTouch&&S.autoFull&&!inFull())goFull()};
// tela de configurar partida
let setupHost=false;
function openSetup(host){
  setupHost=host;$('setupTitle').textContent=host?'Criar sala':'Partida contra bots';$('setupGo').textContent=host?'Criar sala':'Começar';$('oFillW').style.display=host?'':'none';
  $('setupNote').textContent=host?'Depois de criar, passe o código da sala para seus amigos.':'';syncSetup();show('setup');
}
function syncSetup(){
  const c=S.cfg;
  for(const b of $('oMode').children)b.classList.toggle('sel',b.dataset.v===c.mode);
  for(const b of $('oMap').children)b.classList.toggle('sel',b.dataset.v===c.map);
  for(const b of $('oDiff').children)b.classList.toggle('sel',b.dataset.v===(c.diff||'medio'));
  const s=$('oSize');s.textContent='';
  const z=c.mode==='zombi',bm=c.mode==='bomba',kl=c.mode==='tdm'||c.mode==='dm',tm=kl||c.mode==='ctf'||c.mode==='dom';$('oSideW').style.display=z||bm?'':'none';
  {const bs=$('oSide').children;bs[0].lastChild.textContent=bm?'Ataque':'Humanos';bs[1].lastChild.textContent=bm?'Defesa':'Zumbis';bs[1].querySelector('img').src=bm?'img/char_agente.png':'img/char_zumbi.png'}$('oLimitW').style.display=kl?'':'none';if($('oTimeW'))$('oTimeW').style.display=tm?'':'none';
  for(const b of $('oMode').children)b.style.display=b.dataset.v==='coop'&&!setupHost?'none':'';if(c.mode==='coop'&&!setupHost){c.mode='tdm'}
  $('modeDesc').textContent=MODED[c.mode]||'';for(const b of $('oSide').children)b.classList.toggle('sel',+b.dataset.v===(c.side||0));$('oSideImg').src='img/char_'+(S.char!=='zumbi'&&CHARS[S.char]?S.char:'soldado')+'.png';
  if(c.mode==='coop'){$('oSizeL').textContent='Jogadores';const o=document.createElement('option');o.value=c.size;o.textContent='Só amigos';s.append(o);s.value=c.size}
  else if(c.mode!=='dm'){$('oSizeL').textContent='Jogadores por time';for(const n of [1,2,3,4,5]){const o=document.createElement('option');o.value=n;o.textContent=n+' × '+n;s.append(o)}s.value=c.size}
  else{$('oSizeL').textContent='Bots';for(const n of [0,1,2,3,5,7]){const o=document.createElement('option');o.value=n;o.textContent=n;s.append(o)}s.value=c.bots}
  $('oLimit').value=String(c.limit);$('oTime').value=String(c.time);$('oFill').value=c.fill?'1':'0';
  $('oInf').checked=c.inf;$('oGren').checked=c.gren;$('oFly').checked=c.fly;
}
for(const [id,k] of [['oMode','mode'],['oMap','map'],['oDiff','diff']])$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.cfg[k]=b.dataset.v;save();syncSetup()});
$('oSide').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.cfg.side=+b.dataset.v;save();syncSetup()});
$('oSize').addEventListener('change',e=>{if(S.cfg.mode!=='dm')S.cfg.size=+e.target.value;else S.cfg.bots=+e.target.value;save()});
$('oLimit').addEventListener('change',e=>{S.cfg.limit=+e.target.value;save()});
$('oTime').addEventListener('change',e=>{S.cfg.time=+e.target.value;save()});
$('oFill').addEventListener('change',e=>{S.cfg.fill=+e.target.value;save()});
for(const [id,k] of [['oInf','inf'],['oGren','gren'],['oFly','fly']])$(id).addEventListener('change',e=>{S.cfg[k]=e.target.checked;save()});
$('setupGo').addEventListener('click',()=>{initAudio();const cfg=copy(S.cfg);if(cfg.map==='custom'){if(!S.custom){$('setupNote').textContent='Você ainda não fez um mapa. Abra o Editor de mapas no menu.';return}cfg.cm=S.custom}if(setupHost)netHost(cfg,0);else startMatch('local',cfg)});
$('setupBack').addEventListener('click',()=>{if(setupHost)openMP();else show('menu')});
// personagem
function setChar(d){const i=(CHAR_IDS.indexOf(S.char)+d+CHAR_IDS.length)%CHAR_IDS.length;S.char=CHAR_IDS[i];save();$('chName').textContent=CHARS[S.char].name;me.char=S.char;rebuildModel(me)}
{const tb=$('tintSel');for(const c of TINTS){const b=document.createElement('button');b.type='button';b.dataset.c=c;b.style.background=c||'linear-gradient(135deg,#888 50%,#444 50%)';b.title=c?'Cor':'Original';b.setAttribute('aria-label',c?'Cor '+c:'Cor original');
   b.addEventListener('click',()=>{S.tint=c;save();me.tint=c;applySkin(me);syncSkin()});tb.append(b)}
 const gb=$('gskSel');for(const k in GSKINS){const b=document.createElement('button');b.type='button';b.dataset.k=k;b.textContent=GSKINS[k];b.addEventListener('click',()=>{S.gskin=k;save();me.gskin=k;applySkin(me);syncSkin()});gb.append(b)}}
function syncSkin(){for(const b of $('tintSel').children)b.classList.toggle('sel',b.dataset.c===(S.tint||''));for(const b of $('gskSel').children)b.classList.toggle('sel',b.dataset.k===(S.gskin||''))}
syncSkin();
$('chPrev').addEventListener('click',()=>setChar(-1));$('chNext').addEventListener('click',()=>setChar(1));$('chName').textContent=CHARS[S.char].name;
$('pname').value=S.name;
$('pname').addEventListener('input',e=>{S.name=e.target.value.trim().slice(0,14)||'Jogador';me.name=S.name;save()});
$('mTrain').addEventListener('click',()=>{startGesture();startTraining()});
$('mBots').addEventListener('click',()=>{startGesture();openSetup(false)});
$('mMP').addEventListener('click',()=>{startGesture();openMP()});
$('mCfg').addEventListener('click',openCfg);
$('mpBack').addEventListener('click',()=>{netClose();show('menu')});
$('mpHost').addEventListener('click',()=>{initAudio();openSetup(true)});
$('mpJoin').addEventListener('click',()=>{initAudio();netJoin($('mpCode').value)});
$('mpCode').addEventListener('keydown',e=>{if(e.key==='Enter')netJoin($('mpCode').value)});
$('loadGo').addEventListener('click',()=>{initAudio();if(!me.alive)respawnMe();else{hideAll();paused=false;lockMouse()}});
$('loadMenu').addEventListener('click',toMenu);
for(const k of ZT_IDS){const b=document.createElement('button');b.type='button';b.dataset.z=k;const n=document.createElement('b');n.textContent=ZT[k].name;const d=document.createElement('small');d.textContent=ZT[k].desc;b.append(n,d);
  b.addEventListener('click',()=>{S.ztype=k;save();cache.zp='';if(me.zombie&&me.alive&&prepT>0){me.zt=k;setZombie(me,true)}});$('zpick').append(b)}
$('chatBtn').addEventListener('click',e=>{e.stopPropagation();openChat(!$('chatMenu').classList.contains('show'))});
CHATS.forEach((m,i)=>{const b=document.createElement('button');b.type='button';b.textContent=(i+1)+'. '+m;b.addEventListener('click',e=>{e.stopPropagation();openChat(false);if(mode==='mp'){netSend({t:'chat',id:me.id,m:i});chatSay(i,me)}});$('chatMenu').append(b)});
$('lobGo').addEventListener('click',()=>{initAudio();goNow()});
$('lobInvite').addEventListener('click',shareInvite);
$('mpInvite').addEventListener('click',shareInvite);
$('lobLeave').addEventListener('click',toMenu);
$('endAgain').addEventListener('click',()=>{if(RP.on)stopReplay();if(mode==='training')startTraining();else if(mode==='local')startMatch('local',G);else if(mode==='mp'&&NET.host)restartMatch()});
$('endMenu').addEventListener('click',toMenu);
$('endReplay').addEventListener('click',()=>{if(mode)startReplay()});
$('rpExit').addEventListener('click',stopReplay);
$('gear').addEventListener('click',()=>{if(!editing)openCfg()});
$('cfgBack').addEventListener('click',closeCfg);
$('cfgMenu').addEventListener('click',toMenu);
$('cfgFull').addEventListener('click',goFull);
$('cfgReset').addEventListener('click',()=>{Object.assign(S,{sens:1,size:1,alpha:.8,invert:false,layout:copy(DEF_LAYOUT),hud:{}});save();syncCfg();applyLayout()});
$('cfgEdit').addEventListener('click',()=>{editing=true;document.body.classList.add('editing');$('cfg').classList.remove('show');document.body.classList.remove('ovopen')});
$('editDone').addEventListener('click',()=>{editing=false;document.body.classList.remove('editing');save();applyLayout();show('cfg')});
$('editReset').addEventListener('click',()=>{S.layout=copy(DEF_LAYOUT);S.hud={};applyLayout()});
// editor da mira
const XCOLS=['#ffffff','#39e6ff','#7dff6b','#ffe14a','#ffbf3c','#ff4d4d','#ff5ad1','#b18cff','#000000'];
function xPreview(){const cv=$('xprev');drawCross(cv,S.cross,0,false,2.2);cache.xk=''}
function syncX(){
  const c=S.cross;for(const b of $('xStyle').children)b.classList.toggle('sel',b.dataset.v===c.style);
  for(const b of $('xCols').querySelectorAll('button'))b.classList.toggle('sel',b.dataset.c===c.color);$('xColor').value=/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#ffffff';
  for(const [id,k] of [['xSize','size'],['xThick','thick'],['xGap','gap'],['xAlpha','alpha']]){$(id).value=c[k];$(id+'O').textContent=k==='alpha'?Math.round(c[k]*100)+'%':c[k]}
  for(const [id,k] of [['xOutline','outline'],['xDot','dot'],['xDyn','dyn'],['xRed','red']])$(id).checked=!!c[k];
  $('xGridW').style.display=c.style==='custom'?'':'none';
  const cells=$('xGrid').children;for(let i=0;i<225;i++)cells[i].classList.toggle('on',c.px[i]==='1');
  xPreview();
}
function openX(){show('xed');syncX()}
{const gr=$('xGrid');for(let i=0;i<225;i++){const b=document.createElement('i');b.dataset.i=i;gr.append(b)}
  let paint=null;const at=e=>{const el=document.elementFromPoint(e.clientX,e.clientY);return el&&el.parentNode===gr?+el.dataset.i:-1};
  const setPx=(i,v)=>{if(i<0)return;const a=S.cross.px.split('');a[i]=v;S.cross.px=a.join('');gr.children[i].classList.toggle('on',v==='1');xPreview()};
  gr.addEventListener('pointerdown',e=>{e.preventDefault();const i=at(e);if(i<0)return;paint=S.cross.px[i]==='1'?'0':'1';setPx(i,paint);try{gr.setPointerCapture(e.pointerId)}catch(_){}});
  gr.addEventListener('pointermove',e=>{if(paint)setPx(at(e),paint)});
  const up=()=>{if(paint){paint=null;save()}};gr.addEventListener('pointerup',up);gr.addEventListener('pointercancel',up);
  const cb=$('xCols');for(const c of XCOLS){const b=document.createElement('button');b.type='button';b.dataset.c=c;b.style.background=c;b.setAttribute('aria-label','Cor '+c);b.addEventListener('click',()=>{S.cross.color=c;save();syncX()});cb.append(b)}
  $('xColor').addEventListener('input',e=>{S.cross.color=e.target.value;save();syncX()});
  $('xStyle').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.cross.style=b.dataset.v;save();syncX()});
  for(const [id,k] of [['xSize','size'],['xThick','thick'],['xGap','gap'],['xAlpha','alpha']])$(id).addEventListener('input',e=>{S.cross[k]=+e.target.value;save();syncX()});
  for(const [id,k] of [['xOutline','outline'],['xDot','dot'],['xDyn','dyn'],['xRed','red']])$(id).addEventListener('change',e=>{S.cross[k]=e.target.checked;save();syncX()});
  $('xClear').addEventListener('click',()=>{S.cross.px='0'.repeat(225);save();syncX()});
  $('xReset').addEventListener('click',()=>{S.cross=Object.assign({},XDEF);save();syncX()});
  $('xBack').addEventListener('click',()=>{cache.xk='';show('cfg')});
  $('cfgCross').addEventListener('click',openX);
}
// ---------- editor de mapas ----------
const ED={tool:'1',cells:null,sp:[],a:-1,b:-1,name:'Meu mapa',paint:null};
const EDT=[['1','Parede','#c9ced2'],['2','Muro baixo','#8fa3a8'],['3','Caixa','#b07a42'],['4','Plataforma','#5f86a8'],['0','Apagar','#3a3f44'],['r','Nasce vermelho','#ff6b5b'],['b','Nasce azul','#5bb8ff'],['A','Local A','#ffbf3c'],['B','Local B','#ffbf3c']];
function edLoad(){const c=cleanCustom(S.custom);ED.cells=(c?c.g:'0'.repeat(1600)).split('').map(Number);ED.sp=c?c.sp:[];ED.a=c?c.a:-1;ED.b=c?c.b:-1;ED.name=c?c.name:'Meu mapa';$('edName').value=ED.name}
function edSave(){S.custom={name:ED.name,g:ED.cells.join(''),sp:ED.sp,a:ED.a,b:ED.b};save()}
function openEditor(){edLoad();show('mapEd');edTools();requestAnimationFrame(edDraw)}
function edTools(){const el=$('edTools');el.textContent='';for(const [k,l,c] of EDT){const b=document.createElement('button');b.type='button';b.className=ED.tool===k?'sel':'';const sw=document.createElement('i');sw.style.background=c;b.append(sw,l);b.addEventListener('click',()=>{ED.tool=k;edTools()});el.append(b)}}
function edDraw(){
  const cv=$('edCanvas'),wrap=cv.parentNode,sz=Math.floor(Math.min(wrap.clientWidth,wrap.clientHeight))||300,dpr=Math.min(2,devicePixelRatio||1);
  cv.style.width=cv.style.height=sz+'px';if(cv.width!==sz*dpr){cv.width=cv.height=sz*dpr}
  const x=cv.getContext('2d'),c=cv.width/EDN;x.fillStyle='#5f7350';x.fillRect(0,0,cv.width,cv.width);
  const col={1:'#c9ced2',2:'#8fa3a8',3:'#b07a42',4:'#5f86a8'};
  for(let i=0;i<EDN*EDN;i++){const t=ED.cells[i];if(!t)continue;x.fillStyle=col[t];x.fillRect((i%EDN)*c,Math.floor(i/EDN)*c,c,c);if(t===3){x.strokeStyle='#5a3a1a';x.lineWidth=1;x.strokeRect((i%EDN)*c+1,Math.floor(i/EDN)*c+1,c-2,c-2)}}
  x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=1;for(let i=0;i<=EDN;i++){x.beginPath();x.moveTo(i*c,0);x.lineTo(i*c,cv.width);x.stroke();x.beginPath();x.moveTo(0,i*c);x.lineTo(cv.width,i*c);x.stroke()}
  for(const [i,t] of ED.sp){x.fillStyle=t==='b'?'#5bb8ff':'#ff6b5b';x.beginPath();x.arc((i%EDN+.5)*c,(Math.floor(i/EDN)+.5)*c,c*.42,0,7);x.fill()}
  for(const [i,n] of [[ED.a,'A'],[ED.b,'B']]){if(i<0)continue;x.fillStyle='#ffbf3c';x.font='bold '+Math.round(c*1.6)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(n,(i%EDN+.5)*c,(Math.floor(i/EDN)+.5)*c)}
  x.strokeStyle='rgba(255,255,255,.35)';x.setLineDash([4,4]);x.beginPath();x.moveTo(cv.width/2,0);x.lineTo(cv.width/2,cv.width);x.stroke();x.setLineDash([]);
  $('edInfo').textContent='Vermelho: '+ED.sp.filter(q=>q[1]==='r').length+' · Azul: '+ED.sp.filter(q=>q[1]==='b').length+' lugares de nascer'+(ED.a<0?' · falta o local A':'')+(ED.b<0?' · falta o local B':'');
}
function edCell(e){const cv=$('edCanvas'),r=cv.getBoundingClientRect();const cx=Math.floor((e.clientX-r.left)/r.width*EDN),cz=Math.floor((e.clientY-r.top)/r.height*EDN);return cx<0||cz<0||cx>=EDN||cz>=EDN?-1:cz*EDN+cx}
function edApply(i,first){
  if(i<0)return;const t=ED.tool;
  if(/^[0-4]$/.test(t)){ED.cells[i]=+t;if(+t>0){ED.sp=ED.sp.filter(q=>q[0]!==i);if(ED.a===i)ED.a=-1;if(ED.b===i)ED.b=-1}}
  else if(t==='r'||t==='b'){if(!first)return;const k=ED.sp.findIndex(q=>q[0]===i);if(k>=0)ED.sp.splice(k,1);else{if(ED.sp.filter(q=>q[1]===t).length>=8){sub('No máximo 8 lugares por time',1.2);return}ED.cells[i]=0;ED.sp.push([i,t])}}
  else if(t==='A'||t==='B'){if(!first)return;ED.cells[i]=0;if(t==='A')ED.a=i;else ED.b=i}
  edDraw();
}
function edExample(){
  ED.cells=Array(1600).fill(0);ED.sp=[];const set=(x,z,t)=>{if(x>=0&&z>=0&&x<EDN&&z<EDN){ED.cells[z*EDN+x]=t;ED.cells[z*EDN+(EDN-1-x)]=t}};
  for(let k=0;k<9;k++){const x=4+Math.floor(Math.random()*15),z=2+Math.floor(Math.random()*36),len=2+Math.floor(Math.random()*6),t=pick([1,1,2,2,3,4]),vert=Math.random()<.5;for(let j=0;j<len;j++)set(vert?x:x+j,vert?z+j:z,t)}
  for(let z=14;z<26;z+=2)ED.sp.push([z*EDN+1,'r'],[z*EDN+EDN-2,'b']);for(const q of ED.sp)ED.cells[q[0]]=0;
  ED.a=8*EDN+28;ED.b=31*EDN+28;ED.cells[ED.a]=0;ED.cells[ED.b]=0;edDraw();
}
{const cv=$('edCanvas');
 cv.addEventListener('pointerdown',e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}ED.paint=true;edApply(edCell(e),true)});
 cv.addEventListener('pointermove',e=>{if(ED.paint)edApply(edCell(e),false)});
 const up=()=>{ED.paint=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 $('edName').addEventListener('input',e=>{ED.name=e.target.value.trim().slice(0,20)||'Meu mapa'});
 $('edClear').addEventListener('click',()=>{ED.cells=Array(1600).fill(0);ED.sp=[];ED.a=ED.b=-1;edDraw()});
 $('edExample').addEventListener('click',edExample);
 $('edSave').addEventListener('click',()=>{edSave();sub('Mapa salvo! Escolha "Meu mapa" ao criar uma partida.',2.2);$('edInfo').textContent='Mapa salvo!'});
 $('edPlay').addEventListener('click',()=>{edSave();initAudio();const cfg=Object.assign(copy(S.cfg),{map:'custom',cm:S.custom});if(cfg.mode==='coop')cfg.mode='tdm';startMatch('local',cfg)});
 $('edBack').addEventListener('click',()=>show('menu'));
 $('mEditor').addEventListener('click',()=>{startGesture();openEditor()});
 addEventListener('resize',()=>{if($('mapEd').classList.contains('show'))edDraw()});
}
function syncCfg(){
  $('sSens').value=S.sens;$('sSize').value=S.size;$('sAlpha').value=S.alpha;$('sInv').checked=S.invert;$('sSnd').checked=S.sound;$('sQ').value=S.quality;$('sMap').value=S.mmRot?'girar':'norte';$('sFull').checked=S.autoFull!==false;$('sMusic').checked=!!S.music;$('sVoice').checked=!!S.voice;$('sAssist').checked=!!S.assist;$('sFpv').checked=!!S.fpv;
  $('oSens').textContent=(+S.sens).toFixed(2);$('oSize2').textContent=Math.round(S.size*100)+'%';$('oAlpha').textContent=Math.round(S.alpha*100)+'%';
}
for(const [id,k] of [['sSens','sens'],['sSize','size'],['sAlpha','alpha']])$(id).addEventListener('input',e=>{S[k]=+e.target.value;save();syncCfg();applyLayout()});
$('sInv').addEventListener('change',e=>{S.invert=e.target.checked;save()});
$('sSnd').addEventListener('change',e=>{S.sound=e.target.checked;save()});
$('sQ').addEventListener('change',e=>{S.quality=e.target.value;save();resize()});
$('sMap').addEventListener('change',e=>{S.mmRot=e.target.value==='girar';save()});
$('sFull').addEventListener('change',e=>{S.autoFull=e.target.checked;save()});
$('sMusic').addEventListener('change',e=>{S.music=e.target.checked;save();musicOn(!mode)});
$('sVoice').addEventListener('change',e=>{S.voice=e.target.checked;save();if(S.voice)say('Narrador ligado')});
$('sAssist').addEventListener('change',e=>{S.assist=e.target.checked;save()});
$('sFpv').addEventListener('change',e=>{S.fpv=e.target.checked;save()});
$('camBtn').addEventListener('click',e=>{e.stopPropagation();S.fpv=!S.fpv;save();sub(S.fpv?'Primeira pessoa':'Terceira pessoa',1)});
// minimapa: tocar = mais perto/mais longe na bolinha; segurar = mapa inteiro; tocar no mapa inteiro = fechar
$('mm').addEventListener('pointerdown',e=>{if(editing||!mode)return;e.preventDefault();e.stopPropagation();try{$('mm').setPointerCapture(e.pointerId)}catch(_){}
  if(MM.big){toggleBigMap();MM.hold=null;return}
  clearTimeout(MM.hold);MM.hold=setTimeout(()=>{MM.hold=null;toggleBigMap()},450)});
$('mm').addEventListener('pointerup',e=>{if(editing||!mode)return;e.stopPropagation();if(MM.hold){clearTimeout(MM.hold);MM.hold=null;MM.far=!MM.far}});
$('mm').addEventListener('pointercancel',()=>{clearTimeout(MM.hold);MM.hold=null});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode&&!overlayOpen())openCfg()});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode&&!isTouch&&!overlayOpen()&&me.alive)openCfg()});

/* =================== entrada =================== */
const ptr=new Map();
const canPlay=()=>mode&&!paused&&me.alive&&!overlayOpen()&&!editing;
function look(dx,dy,k){const z=me.zoom?fov/66:1;me.yaw-=dx*k*S.sens*z;me.pitch=clamp(me.pitch-(S.invert?-dy:dy)*k*S.sens*z,-1.05,1.1)}
function toggleZoom(){if(me.cur==='prim'&&(WEAP[me.prim].scope||WEAP[me.prim].ads)&&me.reload<=0){me.qsOff=0;if(WEAP[me.prim].scope){if(!me.zoom){me.zoom=true;me.zLv=1}else if(me.zLv!==2)me.zLv=2;else{me.zoom=false;me.zLv=0}}else me.zoom=!me.zoom;sfx.zoom()}}
function act(a,down){
  if(a==='action'&&bombMode()&&mode){const v=!!(down&&canPlay());if(v!==!!press.act){press.act=v;if(mode==='mp'&&!NET.host)netSend({t:'bh',on:v?1:0})}if(!down||bombAction(me))return}
  if(a==='fire'){press.fire=down;if(down)me.protect=0;return}
  if(a==='jump'){if(down){if(!canPlay())return;if(me.slide)return;if(!me.zombie&&tryMantle(me))return;if(me.stance){me.stance=0;return}if(me.ground){me.vy=me.jumpV||9.5;me.ground=false}else if(G.fly&&!me.zombie&&me.fuel>0)press.fly=true}else press.fly=false;return}
  if(a==='crouch'&&down&&canPlay()&&me.ground&&me.stance===0&&!me.zombie&&!me.slide&&(me.moveAmt||0)>.72){const l=Math.hypot(me.lvx||0,me.lvz||0)||1;me.slide={t:.75,dx:(me.lvx||0)/l,dz:(me.lvz||0)/l};me.stance=1;noise(.35,.1,'lowpass',900);return}
  if(a==='crouch'||a==='prone'){if(down&&canPlay()){const t=a==='crouch'?1:2;me.stance=me.stance===t?0:t;if(me.stance)me.zoom=me.zoom&&true}return}
  if(a==='grenade'){if(down){if(canPlay()&&(me.zombie?me.rockCd<=0:(G.gren&&nadeN(me)>0&&me.stun<=0))){press.gren=true;sfx.pin()}}else if(press.gren){press.gren=false;if(canPlay())throwGrenade(me,camDir.clone())}return}
  if(down&&canPlay()){if(a==='action'){if(me.veh){exitVeh(me);return}const vv=nearVeh(me);if(vv&&!nearInter(me,1.2)){enterVeh(me,vv);return}const it=nearInter(me);if(it)useInter(it)}else if(a==='reload')startReload(me);else if(a==='swap')swapWeapon(me);else if(a==='gswap')cycleNade(me);else if(a==='streak')useReward();else if(a==='skill'&&me.zombie)dash(me);else if(a==='skill')useSkill(me);else if(a==='scope')toggleZoom()}
}
function setStick(p,x,y){const r=p.el.getBoundingClientRect(),R=r.width/2;let dx=(x-r.left-R)/R,dy=(y-r.top-R)/R;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}stick.x=dx;stick.y=dy;$('knob').style.transform='translate('+dx*R*.55+'px,'+dy*R*.55+'px)'}
$('look').addEventListener('pointerdown',e=>{
  if(editing||!canPlay())return;
  if(e.pointerType==='mouse'&&!isTouch){lockMouse();return}
  try{e.target.setPointerCapture(e.pointerId)}catch(_){}ptr.set(e.pointerId,{kind:'look',x:e.clientX,y:e.clientY});
});
for(const el of ctlEls){
  el.addEventListener('pointerdown',e=>{
    e.preventDefault();e.stopPropagation();try{el.setPointerCapture(e.pointerId)}catch(_){}
    const id=el.dataset.id;
    if(editing){ptr.set(e.pointerId,{kind:'drag',el,id});return}
    if(!canPlay())return;initAudio();
    if(id==='stick'){const p={kind:'stick',el};ptr.set(e.pointerId,p);setStick(p,e.clientX,e.clientY);return}
    ptr.set(e.pointerId,{kind:'btn',el,id,x:e.clientX,y:e.clientY});el.classList.add('on');act(id,true);
  });
}
for(const el of hmEls){
  el.addEventListener('pointerdown',e=>{
    if(!editing)return;e.preventDefault();e.stopPropagation();try{el.setPointerCapture(e.pointerId)}catch(_){}
    const r=el.getBoundingClientRect();ptr.set(e.pointerId,{kind:'hdrag',el,id:el.dataset.hid,ox:e.clientX-(r.left+r.width/2),oy:e.clientY-(r.top+r.height/2)});
  });
}
addEventListener('pointermove',e=>{
  const p=ptr.get(e.pointerId);if(!p)return;
  if(p.kind==='look'||(p.kind==='btn'&&(p.id==='fire'||p.id==='grenade'))){look(e.clientX-p.x,e.clientY-p.y,.0058);p.x=e.clientX;p.y=e.clientY}
  else if(p.kind==='stick')setStick(p,e.clientX,e.clientY);
  else if(p.kind==='drag'){const x=clamp(e.clientX/innerWidth,.03,.97),y=clamp(e.clientY/innerHeight,.05,.95);S.layout[p.id]=[x,y];p.el.style.left=x*innerWidth+'px';p.el.style.top=y*innerHeight+'px'}
  else if(p.kind==='hdrag'){const x=clamp((e.clientX-p.ox)/innerWidth,.02,.98),y=clamp((e.clientY-p.oy)/innerHeight,.03,.97);S.hud[p.id]=[x,y];p.el.classList.add('moved');p.el.style.left=x*innerWidth+'px';p.el.style.top=y*innerHeight+'px'}
});
function endPtr(e){const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);
  if(p.kind==='stick'){stick.x=stick.y=0;$('knob').style.transform=''}
  else if(p.kind==='btn'){p.el.classList.remove('on');act(p.id,false)}
  else if(p.kind==='drag'||p.kind==='hdrag')save();
}
addEventListener('pointerup',endPtr);addEventListener('pointercancel',endPtr);
document.addEventListener('mousemove',e=>{if(document.pointerLockElement&&canPlay())look(e.movementX,e.movementY,.0024)});
document.addEventListener('mousedown',e=>{if(document.pointerLockElement&&canPlay()){if(e.button===0){press.fire=true;me.protect=0}else if(e.button===2)toggleZoom()}});
document.addEventListener('mouseup',e=>{if(e.button===0)press.fire=false});
document.addEventListener('contextmenu',e=>e.preventDefault());
let lastSpace=0;
addEventListener('keydown',e=>{if(mode==='mp'&&$('chatMenu').classList.contains('show')&&/^Digit[1-8]$/.test(e.code)){const i=+e.code.slice(5)-1;openChat(false);netSend({t:'chat',id:me.id,m:i});chatSay(i,me);return}if(e.code==='KeyT'&&mode==='mp'&&canPlay()){openChat(!$('chatMenu').classList.contains('show'));return}if(e.code==='KeyM'&&mode&&canPlay()){toggleBigMap();return}
  if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||!canPlay())return;
  keys.add(e.code);if(e.repeat)return;if(e.code==='KeyP'){S.fpv=!S.fpv;save();sub(S.fpv?'Primeira pessoa':'Terceira pessoa',1)}
  const map={Space:'jump',KeyR:'reload',KeyQ:'swap',KeyG:'grenade',KeyE:'action',KeyV:'skill',KeyZ:'scope',KeyC:'crouch',KeyX:'prone',KeyK:'streak'};
  if(map[e.code]){e.preventDefault();act(map[e.code],true)}
  if(e.code==='Digit1')swapWeapon(me,'main');if(e.code==='Digit2')swapWeapon(me,'sec');if(e.code==='Digit3')swapWeapon(me,'mel');if(e.code==='Digit4'||e.code==='KeyB')cycleNade(me);
});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyE')act('action',false);if(e.code==='Space')act('jump',false);if(e.code==='KeyG')act('grenade',false)});
addEventListener('blur',clearInput);

/* =================== laço principal =================== */
let last=performance.now();
let lastF=0;
function loop(now){
  if(S.quality==='eco'&&now-lastF<31){requestAnimationFrame(loop);return}lastF=now;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(RP.on){replayTick(dt);for(const f of fighters)poseHero(f,dt);for(const tr of tracers)if(tr.life>0){tr.life-=dt;tr.m.material.opacity=Math.max(0,tr.life/tr.max);if(tr.life<=0)tr.m.visible=false}for(const q of parts)if(q.life>0){q.life-=dt;q.v.y-=14*dt;q.m.position.addScaledVector(q.v,dt);if(q.life<=0)q.m.visible=false}for(const b of booms)if(b.life>0){b.life-=dt;const kk=1-b.life/.45;b.m.scale.setScalar(.5+kk*5.5);b.m.material.opacity=Math.max(0,1-kk);if(b.life<=0)b.m.visible=false}renderer.render(scene,camera);requestAnimationFrame(loop);return}
  if(mode&&(!paused||mode==='mp'))update(dt);
  visuals(dt,now/1000);hud();
  renderer.render(scene,camera);
  requestAnimationFrame(loop);
}
resize();buildArena();me.main=S.main;me.sec=S.sec;equip(me);applySkin(me);syncCfg();show('menu');requestAnimationFrame(loop);
{const sala=(QS.get('sala')||'').toUpperCase().replace(/[^A-Z]/g,'');if(sala.length===4){show('mp');$('mpCode').value=sala;mpStatus('Convite para a sala '+sala+'. Escolha seu nome no menu se quiser e toque em Entrar.');}}
window.__eq=equip;window.__game={VEH,EV,evStart,get grenades(){return grenades},BOMB,get SITES(){return SITES},get prepT(){return prepT},get mode(){return mode},me,fighters,get nav(){return NAV},SPAWNS:()=>SPAWNS,boxes:()=>boxes,groundAt,startMatch,WEAP,NET,get TS(){return TS},CHARS,get G(){return G},enemies,W,get INTER(){return INTER},useInter,nearInter,nearestNode,astar,applyDamage,get projs(){return projs},get CF(){return CF},get DP(){return DP},ZR,botObj,kit:{makeModel,setHeroWeapon,loadProp,ensureChar,CHARS,CHAR_IDS,WEAP,MELEE,THROW,GUNS}};
}
