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
const DEF_LAYOUT={stick:[.15,.72],fire:[.85,.70],scope:[.69,.72],jump:[.945,.88],skill:[.945,.5],grenade:[.73,.5],reload:[.75,.9],swap:[.945,.27]};
const BASE={stick:150,fire:96,scope:62,jump:70,skill:64,grenade:62,reload:58,swap:58};
const DEF_CFG={mode:'tdm',map:'praia',limit:30,time:600,size:3,bots:5,fill:1,inf:true,gren:true,fly:true};
const copy=o=>JSON.parse(JSON.stringify(o));
let S={sens:1,size:1,alpha:.8,invert:false,quality:'alta',sound:true,prim:'rifle',name:'',char:'ninja',layout:copy(DEF_LAYOUT),hud:{},cfg:copy(DEF_CFG)};
try{const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);S=Object.assign(S,o);S.layout=Object.assign(copy(DEF_LAYOUT),o.layout||{});S.cfg=Object.assign(copy(DEF_CFG),o.cfg||{});S.hud=o.hud||{}}}catch(e){}
if(!S.name)S.name='Jogador'+Math.floor(rnd(10,99));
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
function initAudio(){try{if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();noiseBuf=AC.createBuffer(1,AC.sampleRate*.6,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}AC.resume()}catch(e){AC=null}}
function noise(dur,vol,type,freq){if(!AC||!S.sound||vol<=0)return;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=noiseBuf;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(AC.destination);s.start(t);s.stop(t+dur)}
function tone(f1,f2,dur,vol,type){if(!AC||!S.sound||vol<=0)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur)}
const sfx={rifle:v=>noise(.07,.22*v,'bandpass',1700),shotgun:v=>{noise(.22,.4*v,'lowpass',900);noise(.06,.2*v,'bandpass',2000)},sniper:v=>{noise(.35,.45*v,'bandpass',1200);tone(600,90,.3,.08*v,'sawtooth')},
  hit:()=>tone(1100,700,.05,.06,'square'),head:()=>tone(1700,1300,.09,.09,'square'),boom:v=>{noise(.55,.6*v,'lowpass',380);tone(120,40,.5,.3*v,'sine')},
  reload:()=>{tone(500,300,.06,.08,'square');setTimeout(()=>tone(700,900,.06,.08,'square'),800)},pick:()=>tone(600,1300,.16,.12,'sine'),
  hurt:()=>tone(180,90,.15,.12,'sawtooth'),swing:()=>noise(.16,.18,'highpass',2600),skill:()=>tone(300,1500,.45,.12,'triangle'),die:()=>tone(300,60,.3,.08,'sawtooth'),empty:()=>tone(1500,1400,.03,.05,'square'),zoom:()=>tone(900,1200,.05,.05,'sine'),
  jet:()=>noise(.12,.05,'lowpass',500),pin:()=>tone(1800,2200,.04,.05,'square')};

/* =================== armas =================== */
const WEAP={
  rifle:{name:'Metralhadora',desc:'Automática, 30 balas. Tem mira de aproximação.',dmg:14,head:2,rate:.1,mag:30,res:60,reload:1.5,spread:.013,pellets:1,range:90,ads:true,stats:[.35,.95,.7]},
  shotgun:{name:'Escopeta 12',desc:'9 bagos por tiro. Devastadora de perto, fraca de longe.',dmg:12,head:1.5,rate:.85,mag:6,res:18,reload:2,spread:.075,pellets:9,range:40,fall:[7,20],stats:[.95,.25,.25]},
  sniper:{name:'Sniper',desc:'Use a mira. Tiro na cabeça elimina na hora.',dmg:95,head:99,rate:1.25,mag:5,res:15,reload:2.3,spread:.05,zoomSpread:.0015,pellets:1,range:160,scope:true,stats:[1,.12,1]}
};
const WEP_ICON={rifle:'<svg viewBox="0 0 120 30" fill="currentColor"><rect x="4" y="10" width="70" height="9" rx="2"/><rect x="74" y="12" width="40" height="4"/><rect x="34" y="18" width="9" height="11" rx="2"/><rect x="50" y="18" width="7" height="9"/><rect x="0" y="9" width="10" height="14" rx="2"/></svg>',
  shotgun:'<svg viewBox="0 0 120 30" fill="currentColor"><rect x="0" y="10" width="26" height="12" rx="3"/><rect x="24" y="10" width="60" height="8" rx="2"/><rect x="36" y="17" width="30" height="6" rx="2" opacity=".7"/><rect x="84" y="11" width="32" height="6"/></svg>',
  sniper:'<svg viewBox="0 0 120 30" fill="currentColor"><rect x="0" y="12" width="18" height="11" rx="3"/><rect x="16" y="13" width="52" height="7" rx="2"/><rect x="68" y="15" width="50" height="3"/><rect x="28" y="4" width="30" height="7" rx="3"/><rect x="40" y="19" width="6" height="10"/></svg>'};

/* =================== three.js =================== */
const renderer=new T.WebGLRenderer({antialias:S.quality==='alta',powerPreference:'high-performance'});
renderer.outputEncoding=T.sRGBEncoding;
document.body.prepend(renderer.domElement);
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(66,1,.08,260);
let fov=66;
function resize(){renderer.setPixelRatio(S.quality==='alta'?Math.min(devicePixelRatio,2):1);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();applyLayout()}
addEventListener('resize',resize);
const hemi=new T.HemisphereLight(0xa9e8ff,0x2a2010,1.1);scene.add(hemi);
const sun=new T.DirectionalLight(0xffe2b8,.85);sun.position.set(12,24,8);scene.add(sun);
const amb=new T.AmbientLight(0xffffff,0);scene.add(amb);
const M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.25},o||{}));
const Basic=(c,o)=>new T.MeshBasicMaterial(Object.assign({color:c},o||{}));
const ADD={transparent:true,blending:T.AdditiveBlending,depthWrite:false};
const UP=new T.Vector3(0,1,0);
const TEAMC=[0xff5a4a,0x4aa8ff],TEAMN=['Vermelho','Azul'],TEAMCSS=['#ff6b5b','#5bb8ff'];

/* =================== mundo e colisão =================== */
const STEP=.45,HEIGHT=1.8;
let world=new T.Group();scene.add(world);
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
function clearWorld(){scene.remove(world);world.traverse(o=>{if(o.isLineSegments)o.geometry.dispose()});world=new T.Group();scene.add(world);boxes=[];SPAWNS=[];TSPAWNS=[[],[]];PICKS=[];GATES=[];NAV=null}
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
function addPick(x,y,z,respawn){
  const g=new T.Group();g.position.set(x,y,z);world.add(g);
  const crate=new T.Group();crate.position.y=.75;g.add(crate);
  crate.add(new T.Mesh(boxGeo(.8,.5,.55),M(0xffb400,{emissive:0xff9a00,emissiveIntensity:.45})));
  crate.add(new T.Mesh(boxGeo(.84,.12,.58),M(0x3a2a00)));
  const r=new T.Mesh(new T.RingGeometry(1.1,1.35,40),Basic(0xffbf3c,{transparent:true,opacity:.7}));r.rotation.x=-Math.PI/2;r.position.y=.03;g.add(r);
  PICKS.push({x,y,z,crate,r,active:true,t:0,respawn});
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
const OFFICE={desk:M(0xb08a5a,{roughness:.7}),leg:M(0x3a3f46,{metalness:.5}),mon:M(0x1d2228),screen:Basic(0x6fd8ff),chair:M(0x2b2f6a,{roughness:.8}),plant:M(0x3f8f4a,{roughness:.9}),pot:M(0x9a5a3a)};
function desk(x,y,z,ry){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry||0;world.add(g);
  const add=(w,h,d,m,px,py,pz)=>{const me=new T.Mesh(boxGeo(w,h,d),m);me.position.set(px,py,pz);g.add(me);return me};
  add(1.7,.07,.85,OFFICE.desk,0,.74,0);for(const [a,b] of [[-.78,-.36],[.78,-.36],[-.78,.36],[.78,.36]])add(.06,.72,.06,OFFICE.leg,a,.36,b);
  add(.62,.4,.05,OFFICE.mon,-.2,1.03,-.2);add(.56,.33,.01,OFFICE.screen,-.2,1.04,-.17);add(.08,.2,.08,OFFICE.leg,-.2,.84,-.24);add(.4,.03,.14,OFFICE.mon,.35,.79,.05);
  add(.5,.08,.5,OFFICE.chair,0,.46,.75);add(.5,.55,.07,OFFICE.chair,0,.78,.98);add(.07,.42,.07,OFFICE.leg,0,.22,.75);
  const s=Math.abs(Math.sin(ry||0))>.7;boxes.push({minX:x-(s?.45:.88),maxX:x+(s?.45:.88),minY:y,maxY:y+.78,minZ:z-(s?.88:.45),maxZ:z+(s?.88:.45)});
}
function plant(x,y,z){cyl(x,y,z,.28,.45,OFFICE.pot,10);const m=new T.Mesh(new T.SphereGeometry(.45,10,8),OFFICE.plant);m.position.set(x,y+.85,z);m.scale.y=1.3;world.add(m);boxes.push({minX:x-.3,maxX:x+.3,minY:y,maxY:y+1.3,minZ:z-.3,maxZ:z+.3})}
function buildTower(){
  clearWorld();mapName='predio';BOUNDS={x:19.25,z:14.25};amb.intensity=.55;hemi.intensity=1.1;
  scene.background=new T.Color(0x86b4c6);scene.fog=new T.Fog(0x86b4c6,45,140);
  const floorMat=[M(0x6f7c80,{roughness:.9}),M(0x5c6a78,{roughness:.9}),M(0x7a6e62,{roughness:.9})];
  const wallMat=M(0xc9ced2,{roughness:.85}),inMat=M(0xa9b3b9,{roughness:.85}),glassMat=M(0x8fd3ff,{transparent:true,opacity:.35,roughness:.1}),crate=M(0x6a5232,{roughness:.8}),metal=M(0x39444c,{metalness:.5,roughness:.45});
  const neon=[Basic(0x39e6ff),Basic(0xff5ad1),Basic(0xffbf3c)];
  box(0,-1,0,160,1,160,M(0x55684e,{roughness:1}));
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2,r=rnd(40,70),h=rnd(8,26);box(Math.cos(a)*r,0,Math.sin(a)*r,rnd(6,12),h,rnd(6,12),M(0x6f8794,{roughness:.9}),{nocol:true})}
  const IN={x1:-19.6,x2:19.6,z1:-14.6,z2:14.6},ATR={x1:-4,x2:4,z1:-3,z2:3};
  const holes=[[{x1:-17.2,x2:-9.5,z1:-14.6,z2:-12.6},{x1:9.5,x2:17.2,z1:12.6,z2:14.6},ATR],[{x1:-17.2,x2:-9.5,z1:-12.6,z2:-10.6},{x1:9.5,x2:17.2,z1:10.6,z2:12.6},ATR]];
  box(0,-.98,0,39.2,1,29.2,floorMat[0],{nocol:true});
  for(let f=1;f<3;f++){let rs=[IN];for(const h of holes[f-1])rs=subtract(rs,h);for(const r of rs)box((r.x1+r.x2)/2,f*4-.3,(r.z1+r.z2)/2,r.x2-r.x1,.3,r.z2-r.z1,floorMat[f])}
  box(0,11.7,0,40.4,.3,30.4,wallMat);
  const WIN=[[-14,-11],[-1.5,1.5],[11,14]];
  for(let f=0;f<3;f++){
    const y=f*4;
    for(const s of [-1,1]){
      box(s*19.8,y,0,.4,4,30,wallMat);
      let x=-20;for(const [a,b] of WIN){box((x+a)/2,y,s*14.8,a-x,4,.4,wallMat);box((a+b)/2,y,s*14.8,b-a,1,.4,wallMat);box((a+b)/2,y+2.6,s*14.8,b-a,1.4,.4,wallMat);box((a+b)/2,y+1,s*14.8,b-a,1.6,.06,glassMat,{nocol:true});x=b}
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
               [[-14,6,0],[14,-6,Math.PI],[-12,10,0],[12,-10,Math.PI],[4,-11.5,0],[-4,11.5,Math.PI]]];
  for(let f=0;f<3;f++){
    for(const [x,z,w,d] of INW[f])box(x,f*4,z,w,3.7,d,inMat);
    for(const [x,z,w,d,h] of CR[f])box(x,f*4,z,w,h,d,crate,{edges:true,edgeMat:new T.LineBasicMaterial({color:[0x39e6ff,0xff5ad1,0xffbf3c][f],transparent:true,opacity:.5})});
    for(const [x,z,r] of DESKS[f])desk(x,f*4,z,r);
    for(const [x,z] of [[-18.9,-1],[18.9,1]])plant(x,f*4,z+(f===1?-.3:0));
  }
  SPAWNS=[[-15,-8,0],[-3,-12,0],[3,12,0],[15,8,0],[-14,12.6,0],[14,-12.6,0],
          [-15,0,4],[15,0,4],[-6,-6,4],[6,6,4],[0,-12,4],[0,12,4],
          [-17,-8,8],[17,8,8],[-4,-10,8],[4,10,8],[-12,2,8],[12,-2,8]].map(([x,z,y])=>({x,y,z}));
  TSPAWNS=[SPAWNS.filter(s=>s.x<0),SPAWNS.filter(s=>s.x>0)];
  if(!G.inf)for(const [x,y,z] of [[-18,0,-3],[18,0,3],[18,4,-3],[-18,8,3]])addPick(x,y,z,20);
  buildNav();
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
  box(-6,0,-18.5,1.4,3,1.4,stone);box(8,0,-10.5,1.4,3,1.4,stone);box(-5,0,-10,2,1.1,1.2,crate,{edges:true});box(8.5,0,-18,1.6,1.6,1.6,crate,{edges:true});
  floorLetter('A',-3,0,-12,3);
  // B: cabana de madeira e caixas
  box(-1,0,18.7,7,3.2,.3,wood);box(-4.35,0,16,.3,3.2,5.4,wood);box(2.35,0,17.5,.3,3.2,2.4,wood);
  box(-1,3.2,16,7.4,.25,5.8,teal);box(-1,3.45,16,5.5,.5,4,teal,{nocol:true});
  box(-2.5,0,13,1.6,1.6,1.6,crate,{edges:true});box(5,0,15,1.4,1.1,1.4,crate,{edges:true});box(7,0,11.5,2.4,1.1,1,crate,{edges:true});
  for(const [x,z] of [[0.5,17.4],[1.3,17.8]]){cyl(x,0,z,.35,1,M(0x3a6a8a),10);boxes.push({minX:x-.35,maxX:x+.35,minY:0,maxY:1,minZ:z-.35,maxZ:z+.35})}
  floorLetter('B',3,0,12.5,3);
  // meio: arco e poço
  box(-2.6,0,0,1.2,4,1.2,stone);box(2.6,0,0,1.2,4,1.2,stone);box(0,3.3,0,6.4,.8,1.4,stone2);
  cyl(-7,0,-2.5,.9,.9,stone2,14);boxes.push({minX:-7.8,maxX:-6.2,minY:0,maxY:.9,minZ:-3.3,maxZ:-1.7});
  box(7,0,2.5,2,1.1,1,crate,{edges:true});box(-9,0,3.5,1,1.1,2.2,stone);box(9,0,-3.5,1,1.1,2.2,stone);
  // tampas nas rotas
  box(-20,0,-13,1.2,1.1,2.2,stone);box(20,0,-15,2.2,1.1,1.2,crate,{edges:true});box(-20,0,14,2.2,1.1,1.2,crate,{edges:true});box(20,0,13,1.2,1.1,2.2,stone);
  box(-9,0,-15,1,2.2,1,stone);box(10,0,15,1,2.2,1,stone);
  // bases dos times
  for(const s of [-1,1]){
    box(s*24.5,0,-3,1,1.1,2.4,stone);box(s*24.5,0,3,1,1.1,2.4,stone);
    const flag=new T.Mesh(boxGeo(.1,1,1.4),Basic(TEAMC[s<0?0:1]));flag.position.set(s*30.6,4.3,0);world.add(flag);cyl(s*30.6,0,0,.08,5,white,6);
    const pad=new T.Mesh(new T.PlaneGeometry(5,14),Basic(TEAMC[s<0?0:1],{transparent:true,opacity:.18,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.set(s*28.3,.02,0);world.add(pad);
  }
  // palmeiras e guarda-sóis
  for(const [x,z,h] of [[-29,-18,6],[-26,18.5,5.5],[29,18,6.2],[26,-18.5,5.4],[-17,-3,5],[17,3,5.2],[-4,-19.5,5.8],[4,19.5,5.6],[-22,9,4.8],[22,-9,4.9]])palm(x,z,h);
  for(const [x,z,c] of [[-26,-15,0xff6a5a],[26,15,0x4aa8ff]]){cyl(x,0,z,.05,2.6,white,6);const u=new T.Mesh(new T.ConeGeometry(1.4,.6,10),M(c));u.position.set(x,2.7,z);world.add(u)}
  for(let i=0;i<5;i++){const b=new T.Mesh(boxGeo(3,.6,1.2),M([0xff7a5a,0x4aa8ff,0xffd35a][i%3]));b.position.set(-40+i*20,-.2,(i%2?1:-1)*rnd(30,40));b.rotation.y=rnd(0,3);world.add(b)}
  TSPAWNS=[[[-28,-12],[-28,-4],[-28,4],[-28,12],[-25.5,-8],[-25.5,8]].map(([x,z])=>({x,y:0,z})),[[28,12],[28,4],[28,-4],[28,-12],[25.5,8],[25.5,-8]].map(([x,z])=>({x,y:0,z}))];
  SPAWNS=TSPAWNS[0].concat(TSPAWNS[1],[[-10,-12],[11,-15],[-8,12],[10,11],[-11,0],[11,0],[0,-3.5],[0,3.5]].map(([x,z])=>({x,y:0,z})));
  if(!G.inf)for(const [x,z] of [[-18,-14],[18,14],[0,-3.2],[0,3.2]])addPick(x,0,z,20);
  buildNav();
}

/* ----- navegação dos bots ----- */
function canWalk(a,b){
  const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.3);let h=a.y;
  for(let i=1;i<=n;i++){const x=a.x+dx*i/n,z=a.z+dz*i/n,g=groundAt(x,z,h,.12);if(g<h-.35||blockedAt(x,z,g,.3))return false;h=g}
  return Math.abs(h-b.y)<.35;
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
  const N=NAV.nodes,open=[s.i],came=new Map(),gs=new Map([[s.i,0]]),fs=new Map(),closed=new Set();
  const H=n=>Math.hypot(n.x-g.x,(n.y-g.y)*2,n.z-g.z);fs.set(s.i,H(s));let it=0;
  while(open.length&&it++<3500){
    let bi=0;for(let i=1;i<open.length;i++)if(fs.get(open[i])<fs.get(open[bi]))bi=i;
    const cur=open[bi];open[bi]=open[open.length-1];open.pop();
    if(cur===g.i){const path=[N[cur]];let k=cur;while(came.has(k)){k=came.get(k);path.unshift(N[k])}return path}
    closed.add(cur);const a=N[cur];
    for(const j of a.nb){if(closed.has(j))continue;const b=N[j],t=gs.get(cur)+Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
      if(t<(gs.has(j)?gs.get(j):1e9)){came.set(j,cur);gs.set(j,t);fs.set(j,t+H(b));if(!open.includes(j))open.push(j)}}
  }
  return null;
}

/* =================== personagens =================== */
const QB={armR:'UpperArmR',armL:'UpperArmL',lowR:'LowerArmR',lowL:'LowerArmL'};
const TS_A={idle:'Idle',walk:'Walk',run:'Run',jump:'Jump',death:'Death'};
const KB={armR:'arm-right',armL:'arm-left'},KA={idle:'idle',walk:'walk',run:'sprint',jump:'jump',death:'die'};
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
  const {trim,dark,visor,wood}=mat,add=(geo,m,x,y,z,p)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);p.add(me);return me};
  const guns={},tips={};
  const mk=(k,parts,tipY)=>{const gr=new T.Group();arm.add(gr);for(const [w,h,d,m,x,y,z] of parts)add(boxGeo(w,h,d),m,x,y,z,gr);const t=new T.Object3D();t.position.set(0,tipY,-.04);gr.add(t);gr.visible=false;guns[k]=gr;tips[k]=t};
  mk('rifle',[[.13,.86,.17,trim,0,-.62,-.04],[.1,.25,.22,dark,0,-.38,.1],[.06,.2,.06,visor,0,-1.1,-.04]],-1.22);
  mk('shotgun',[[.16,.7,.18,dark,0,-.55,-.04],[.14,.3,.2,wood,0,-.62,.08],[.07,.12,.07,trim,0,-.95,-.07]],-1.02);
  mk('sniper',[[.1,1.25,.12,dark,0,-.8,-.02],[.09,.38,.1,trim,0,-.62,-.14],[.13,.22,.22,wood,0,-.32,.06]],-1.45);
  const sword=new T.Group();arm.add(sword);
  add(boxGeo(.08,.22,.08),dark,0,-.44,0,sword);add(boxGeo(.3,.05,.13),trim,0,-.56,0,sword);add(boxGeo(.05,1.05,.15),visor,0,-1.1,0,sword);
  sword.visible=false;tips.sword=new T.Object3D();sword.add(tips.sword);
  return {guns,tips,sword};
}
function makeProc(C,ghost){
  const g=new T.Group();
  const mat=(c,o)=>ghost?ghostMat:M(c,o);
  const add=(geo,m,x,y,z,p)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);(p||g).add(me);return me};
  const armor=mat(C.color),dark=mat(0x22262d),trim=mat(0x707b8c,{metalness:.55,roughness:.4}),visor=ghost?ghostMat:Basic(C.visor||0x39e6ff),wood=mat(0x6b4a2a);
  const legs=[],arms=[];
  for(const s of [-1,1]){const p=new T.Group();p.position.set(s*.16,.56,0);g.add(p);add(boxGeo(.24,.5,.26),dark,0,-.25,0,p);add(boxGeo(.27,.14,.36),trim,0,-.5,-.04,p);legs.push(p)}
  add(boxGeo(.62,.6,.42),armor,0,.86,0);add(boxGeo(.66,.13,.46),trim,0,.6,0);add(boxGeo(.42,.42,.22),dark,0,.92,.3);
  add(new T.SphereGeometry(.47,18,14),dark,0,1.55,0);add(boxGeo(.6,.18,.12),visor,0,1.55,-.4);add(boxGeo(.09,.3,.76),armor,0,1.92,.02);
  for(const s of [-1,1]){const p=new T.Group();p.position.set(s*.41,1.08,0);g.add(p);add(boxGeo(.2,.5,.2),armor,0,-.22,0,p);add(boxGeo(.27,.2,.27),trim,0,0,0,p);arms.push(p)}
  const W_=weaponParts(arms[1],{trim,dark,visor,wood});
  const jet=add(new T.ConeGeometry(.13,.6,8),ghost?ghostMat:Basic(0x6fe6ff,Object.assign({opacity:.85},ADD)),0,.45,.32);jet.rotation.x=Math.PI;jet.visible=false;
  return Object.assign({type:'proc',g,legs,arms,jet,armor},W_);
}
function makeGltf(C){
  const g=new T.Group(),inner=T.SkeletonUtils.clone(C.src.scene);inner.scale.setScalar(C.scale);inner.position.y=-C.minY*C.scale;inner.rotation.y=C.turn||0;g.add(inner);
  const mixer=new T.AnimationMixer(inner),acts={};
  for(const k in C.anim){const clip=C.src.animations.find(a=>a.name===C.anim[k]);if(clip){const a=mixer.clipAction(clip);if(k==='death'||k==='jump'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}acts[k]=a}}
  const bones={};for(const k in C.bones)bones[k]=inner.getObjectByName(C.bones[k]);
  const arms=[0,1].map(i=>{const p=new T.Group();p.position.set(i?.36:-.36,1.08,-.05);g.add(p);return p});
  const dark=M(0x22262d),trim=M(0x707b8c,{metalness:.55,roughness:.4}),visor=Basic(0x39e6ff),wood=M(0x6b4a2a);
  const W_=weaponParts(arms[1],{trim,dark,visor,wood});
  const jet=new T.Mesh(new T.ConeGeometry(.13,.6,8),Basic(0x6fe6ff,Object.assign({opacity:.85},ADD)));jet.position.set(0,.55,.32);jet.rotation.x=Math.PI;jet.visible=false;g.add(jet);
  if(acts.idle)acts.idle.play();
  return Object.assign({type:'gltf',axes:C.axes||{},g,inner,mixer,acts,cur:'idle',bones,legs:null,arms,jet,armor:null},W_);
}
function makeModel(charId){const C=CHARS[charId]||CHARS.ninja;ensureChar(charId);if(C.kind==='gltf'&&C.src)return makeGltf(C);return makeProc(C.kind==='proc'?C:CHARS.ninja,false)}
function setHeroWeapon(h,prim,cur){for(const k in h.guns)h.guns[k].visible=cur==='prim'&&k===prim;h.sword.visible=cur==='sword'}
function rebuildModel(f){
  const old=f.model,vis=old.g.visible,pos=old.g.position.clone();scene.remove(old.g);
  f.model=makeModel(f.char);f.model.g.position.copy(pos);f.pos=f.model.g.position;f.model.g.visible=vis;scene.add(f.model.g);setHeroWeapon(f.model,f.prim,f.cur);
}
const shadowMat=Basic(0x000000,{transparent:true,opacity:.35,depthWrite:false}),shadowGeo=new T.CircleGeometry(.5,20),ringGeo=new T.RingGeometry(.55,.7,28);
const bubbleGeo=new T.SphereGeometry(1.15,20,14);
function blob(s){const m=new T.Mesh(shadowGeo,shadowMat);m.rotation.x=-Math.PI/2;m.scale.setScalar(s);scene.add(m);return m}
function makeLabel(text,color){
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.font='bold 32px "Chakra Petch", sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(text,128,34);x.fillStyle=color;x.fillText(text,128,34);
  const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(1.9,.48,1);return s;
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
function burst(p,color,n,sp){for(let i=0;i<n;i++){const q=parts.find(q=>q.life<=0);if(!q)return;q.m.position.copy(p);q.m.material.color.setHex(color);q.v.set(rnd(-1,1),rnd(.2,1.4),rnd(-1,1)).multiplyScalar(sp||4);q.life=rnd(.25,.5);q.m.visible=true}}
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
const teamMode=()=>G.mode==='tdm';
const enemyOf=(a,b)=>a!==b&&(!teamMode()||a.team!==b.team);

/* =================== lutadores =================== */
const BOTNAMES=['Rex','Luna','Tanque','Zeca','Nina','Faísca','Mano','Bolt','Kira','Pipoca','Trovão','Mel'];
let fighters=[];
function makeFighter(kind,id,name,charId){
  const h=makeModel(charId);scene.add(h.g);
  const f={kind,id,name,char:charId,model:h,shadow:blob(1.2),pos:h.g.position,vy:0,yaw:0,pitch:0,ground:true,hp:100,alive:false,prim:'rifle',cur:'prim',mag:30,res:60,reload:0,fireCd:0,
    swing:0,swingHit:false,fuel:100,flying:false,gCount:3,gRegen:0,skillCd:0,cloneT:0,lastHurt:9,phase:0,moveAmt:0,kills:0,deaths:0,zoom:false,clones:null,deadT:0,label:null,
    team:-1,protect:0,ring:null,bubble:null,bot:null,net:null,lastSpread:1};
  f.ring=new T.Mesh(ringGeo,Basic(0xffffff,{transparent:true,opacity:.8,depthWrite:false}));f.ring.rotation.x=-Math.PI/2;f.ring.visible=false;scene.add(f.ring);
  f.bubble=new T.Mesh(bubbleGeo,Basic(0x9ff3ff,Object.assign({opacity:.18},ADD)));f.bubble.visible=false;scene.add(f.bubble);
  if(kind!=='local'){f.label=makeLabel(name,kind==='bot'?'#ffd27a':'#7ff3ff');scene.add(f.label)}
  h.g.visible=false;f.shadow.visible=false;
  fighters.push(f);return f;
}
function setTeam(f,t){f.team=t;if(f.label){scene.remove(f.label);f.label=makeLabel(f.name,t>=0&&teamMode()?TEAMCSS[t]:(f.kind==='bot'?'#ffd27a':'#7ff3ff'));scene.add(f.label)}}
function removeFighter(f){scene.remove(f.model.g,f.shadow,f.ring,f.bubble);if(f.label)scene.remove(f.label);if(f.clones)for(const c of f.clones)scene.remove(c.g);const i=fighters.indexOf(f);if(i>=0)fighters.splice(i,1)}
function equip(f,prim){f.prim=prim;f.cur='prim';f.mag=WEAP[prim].mag;f.res=G.inf?Infinity:WEAP[prim].res;f.reload=0;f.zoom=false;setHeroWeapon(f.model,f.prim,f.cur)}
function spawnFighter(f,sp){
  f.pos.set(sp.x,sp.y+.02,sp.z);f.vy=0;f.hp=100;f.alive=true;f.fuel=100;f.gCount=3;f.gRegen=0;f.cloneT=0;f.lastHurt=9;f.swing=0;f.deadT=0;f.protect=mode==='training'?0:5;
  const cx=mapName==='praia'?0:0;f.yaw=Math.atan2(sp.x-cx,sp.z);f.pitch=-.08;equip(f,f.prim);f.model.g.visible=true;f.model.g.scale.setScalar(1);f.model.g.rotation.x=0;f.shadow.visible=true;
  if(f.model.type==='gltf'){for(const k in f.model.acts)f.model.acts[k].stop();f.model.cur='';}
  if(f.bot){f.bot.path=null;f.bot.replan=0}
}
function pickSpawn(f){
  const pool=teamMode()&&f.team>=0&&TSPAWNS[f.team].length?TSPAWNS[f.team]:SPAWNS;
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
const me=makeFighter('local','me',S.name,S.char);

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
function spawnEnemy(type,gate){
  const D=TYPES[type],mdl=type==='beast'?makeBeast():type==='brute'?makeZombie(0x55306e,0x8d5bb5,1.8):makeZombie(0x4f6e33,0x7fb24a,1);
  const lat=rnd(-1.6,1.6),nx=-gate.x/31,nz=-gate.z/31;
  mdl.g.position.set(gate.x+nx*1.8+nz*lat,0,gate.z+nz*1.8-nx*lat);scene.add(mdl.g);
  const bar=new T.Group(),bg=new T.Mesh(barGeo,Basic(0x000000,{transparent:true,opacity:.6,depthTest:false})),fg=new T.Mesh(barGeo,Basic(0xff4d4d,{depthTest:false}));
  bg.renderOrder=10;fg.renderOrder=11;fg.position.z=.001;bar.add(bg,fg);bar.visible=false;scene.add(bar);
  const mul=1+.12*(W.n-1);
  const e=Object.assign({type,D,bar,fg,shadow:blob(D.r*2.1),hp:D.hp*mul,max:D.hp*mul,atk:.5,phase:rnd(0,6),kx:0,kz:0,dead:0,flash:0},mdl);
  e.pos=mdl.g.position;enemies.push(e);gate.pulse=1;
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
    const p=f.pos;
    let k=raySphere(o,d,_c.set(p.x,p.y+1.55,p.z),.45);if(k>minT&&k<t){t=k;fi=f;head=true;en=null}
    k=raySphere(o,d,_c.set(p.x,p.y+.92,p.z),.5);if(k>minT&&k<t){t=k;fi=f;head=false;en=null}
    k=raySphere(o,d,_c.set(p.x,p.y+.36,p.z),.36);if(k>minT&&k<t){t=k;fi=f;head=false;en=null}
  }
  return {t,e:en,f:fi,head,p:o.clone().addScaledVector(d,t)};
}
const camDir=new T.Vector3(),camPos=new T.Vector3(),pivot=new T.Vector3(),tipW=new T.Vector3();
function fighterAim(f,out){const sy=Math.sin(f.yaw),cy=Math.cos(f.yaw),cp=Math.cos(f.pitch);return out.set(-sy*cp,Math.sin(f.pitch),-cy*cp)}
function spreadMul(f){let m=1;if(!f.ground)m=1.8;else if(f.moveAmt<.12)m=.45;if(f.zoom&&WEAP[f.prim].ads)m*=.5;return m}
function shoot(f,origin,dir,minT){
  const W_=WEAP[f.prim];f.mag--;f.fireCd=W_.rate;f.protect=0;
  const loud=f.kind==='local'?1:clamp(1-f.pos.distanceTo(me.pos)/45,0,.6);if(loud>0)sfx[f.prim](loud);
  f.model.g.updateMatrixWorld();f.model.tips[f.prim].getWorldPosition(tipW);
  const ends=[];let spread=W_.spread*spreadMul(f);if(W_.scope&&f.zoom)spread=W_.zoomSpread;if(f.kind==='bot')spread+=f.bot.err;
  const hitsBy=new Map();
  for(let i=0;i<W_.pellets;i++){
    const d=dir.clone().add(new T.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(spread)).normalize();
    const h=cast(origin,d,minT,f);ends.push(h.p);
    let dmg=W_.dmg;if(W_.fall){const dist=h.p.distanceTo(origin);dmg*=clamp(1-(dist-W_.fall[0])/(W_.fall[1]-W_.fall[0]),.15,1)}
    if(h.f){const prev=hitsBy.get(h.f)||{dmg:0,head:false,p:h.p};prev.dmg+=dmg*(h.head?W_.head:1);prev.head=prev.head||h.head;hitsBy.set(h.f,prev)}
    else if(h.e)damageEnemy(h.e,dmg,h.p,d.x,d.z,W_.pellets>1?.25:.6,f);
    else burst(h.p,0xffd27a,W_.pellets>1?1:3,2.5);
  }
  for(const [v,h] of hitsBy){if(W_.head>=99&&h.head)h.dmg=999;damageFighter(v,h.dmg,f,h.head,h.p,f.prim)}
  const col=f.kind==='local'?0xfff2a0:0xffb36b;
  for(const e of ends)tracer(tipW,e,f.prim==='sniper'?0xbff6ff:col,f.prim==='sniper'?.18:0);
  flash.position.copy(tipW);flash.visible=true;flashT=.05;
  if(f===me){shake=Math.max(shake,f.prim==='rifle'?.05:.22);$('cross').classList.add('fire');if(f.prim==='sniper'&&f.zoom)f.zoom=false}
  if(mode==='mp'&&f.kind!=='remote')netSend({t:'shot',id:f.id,a:v3(tipW),b:ends.map(v3),w:f.prim});
}
const v3=v=>[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)];
function damageEnemy(e,dmg,p,dx,dz,kb,by){
  if(e.dead)return;e.hp-=dmg;e.flash=.08;burst(p,e.D.blood,4,3.5);if(by===me){sfx.hit();hitT=.12;headT=0}
  const l=Math.hypot(dx,dz)||1,k=e.type==='brute'?.25:1;e.kx+=dx/l*kb*k;e.kz+=dz/l*kb*k;
  if(e.hp<=0){e.dead=.35;if(by===me){me.kills+=e.D.score;feed('Você',e.D.name,false)}sfx.die();burst(hitCenter(e,tmpC).clone(),e.D.blood,10,5);e.bar.visible=false}
}
function damageFighter(v,dmg,by,head,p,w){
  if(!v.alive)return;
  if(by&&!enemyOf(by,v))return;
  if(v.protect>0&&v.kind!=='remote'){if(by===me)sub('Modo anjo: ele acabou de renascer',1);return}
  burst(p||_c.set(v.pos.x,v.pos.y+1,v.pos.z).clone(),head?0xff3030:0xff6a4a,head?8:4,3.5);
  if(by===me){if(head)sfx.head();else sfx.hit();hitT=.14;headT=head?.3:0}
  if(v.kind==='remote'){netSend({t:'hit',to:v.id,by:by?by.id:'',dmg:Math.round(dmg),hd:head?1:0,w});return}
  applyDamage(v,dmg,by,head,w);
}
function applyDamage(v,dmg,by,head,w){
  if(!v.alive||v.protect>0)return;
  v.hp-=dmg;v.lastHurt=0;
  if(v===me){hurtFx=1;sfx.hurt();shake=Math.max(shake,.18)}
  if(v.bot&&by&&by!==v)v.bot.target=by;
  if(v.hp<=0)killFighter(v,by,head,w);
}
function killFighter(v,by,head,w){
  v.hp=0;v.alive=false;v.deaths++;v.deadT=0;v.zoom=false;v.cloneT=0;v.protect=0;
  burst(_c.set(v.pos.x,v.pos.y+1,v.pos.z).clone(),0xff5a3a,14,5);
  onKill(v.id,v.name,v.team,by?by.id:'',by?by.name:'',by?by.team:-1,head);
  if(mode==='mp')netSend({t:'kill',v:v.id,vn:v.name,vt:v.team,by:by?by.id:'',bn:by?by.name:'',bt:by?by.team:-1,hd:head?1:0});
  if(v===me){killer=by&&by!==me?by.name:null;killHead=head;if(mode==='training')gameOver();else setTimeout(()=>{if(!me.alive&&mode&&!overlayOpen())openLoad('dead')},1100)}
}
function onKill(vid,vname,vteam,bid,bname,bteam,head){
  const k=fighters.find(f=>f.id===bid&&f.kind!=='remote');
  if(k&&bid!==vid)k.kills++;
  if(teamMode()&&bteam>=0&&bteam!==vteam&&isAuthority())TS[bteam]++;
  if(bid)feed(bid===me.id?'Você':bname,vid===me.id?'você':vname,head,false,bteam,vteam);
  if(bid===me.id&&head)headT=.3;
  checkEnd();
}
const isAuthority=()=>mode==='local'||(mode==='mp'&&NET.host);
function checkEnd(){
  if(!isAuthority()||matchOver)return;
  if(teamMode()){if(G.limit&&(TS[0]>=G.limit||TS[1]>=G.limit))endMatch()}
  else if(G.limit&&fighters.some(f=>f.kills>=G.limit))endMatch();
}
function throwGrenade(f,dir){
  if(f.gCount<=0||!f.alive||!G.gren)return;f.gCount--;f.protect=0;
  const p=new T.Vector3(f.pos.x,f.pos.y+1.4,f.pos.z),v=grenadeVel(dir||fighterAim(f,new T.Vector3()));
  addGrenade(p,v,f);if(mode==='mp')netSend({t:'gren',id:f.id,p:v3(p),v:v3(v)});
}
const grenadeVel=d=>d.clone().multiplyScalar(15).add(new T.Vector3(0,4.5,0));
function addGrenade(p,v,owner){const m=new T.Mesh(grenGeo,grenMat);m.position.copy(p);scene.add(m);grenades.push({m,v:v.clone(),fuse:1.5,owner})}
function stepGrenade(p,v,dt){
  v.y-=20*dt;const prev=p.clone();p.addScaledVector(v,dt);let hit=false;
  for(const b of boxes){if(p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ&&p.y>b.minY&&p.y<b.maxY){hit=true;
    if(prev.y>=b.maxY){p.y=b.maxY+.01;v.y*=-.4;v.x*=.7;v.z*=.7}
    else if(prev.y<=b.minY){p.y=b.minY-.01;v.y=-Math.abs(v.y)*.3}
    else{p.x=prev.x;p.z=prev.z;v.x*=-.5;v.z*=-.5}}}
  return hit;
}
function explode(p,owner){
  const b=booms.find(b=>b.life<=0)||booms[0];b.m.position.copy(p);b.life=.45;b.m.visible=true;
  const dist=p.distanceTo(me.pos);sfx.boom(clamp(1.3-dist/40,.1,1));shake=Math.max(shake,clamp(.6-dist/30,0,.5));burst(p,0xff9a2a,16,8);
  if(!owner||owner.kind==='remote')return;
  for(const e of enemies){if(e.dead)continue;const dx=e.pos.x-p.x,dz=e.pos.z-p.z,d=Math.hypot(dx,dz,(e.D.hitY-p.y)*.5);if(d<6)damageEnemy(e,140*(1-d/6.5),hitCenter(e,tmpC).clone(),dx,dz,7,owner)}
  for(const f of fighters){if(f===owner||!f.alive)continue;const c=new T.Vector3(f.pos.x,f.pos.y+1,f.pos.z),d=c.distanceTo(p);if(d<6&&los(p.clone().add(new T.Vector3(0,.3,0)),c))damageFighter(f,130*(1-d/6.5),owner,false,c,'gren')}
}
function startReload(f){
  if(f.cur!=='prim'||f.reload>0||f.mag>=WEAP[f.prim].mag)return;
  if(f.res<=0){if(f===me)sub('Sem balas na reserva! Pegue uma caixa amarela.',1.6);return}
  f.reload=WEAP[f.prim].reload;f.zoom=false;if(f===me)sfx.reload();
}
function swapWeapon(f){if(f.swing>0)return;f.cur=f.cur==='prim'?'sword':'prim';f.reload=0;f.zoom=false;setHeroWeapon(f.model,f.prim,f.cur)}
function useSkill(f){
  if(!SKILLS||f.skillCd>0||!f.alive)return;f.skillCd=22;f.cloneT=10;if(f===me){sfx.skill();banner('Clones das sombras!','',1.2)}
  ensureClones(f);for(const c of f.clones){c.g.visible=true;c.g.position.copy(f.pos)}
  if(mode==='mp'&&f===me)netSend({t:'clone',id:me.id});
}
const CLONE_OFF=[[-2.3,-.8],[2.3,-.8],[0,-3]];
function ensureClones(f){if(!f.clones)f.clones=[0,1,2].map(()=>{const h=makeProc(CHARS.ninja,true);h.g.visible=false;scene.add(h.g);h.cd=rnd(0,.3);return h})}

/* =================== física do lutador =================== */
function moveFighter(f,vx,vz,jump,fly,dt){
  const py=f.pos.y;
  f.pos.x+=vx*dt;f.pos.z+=vz*dt;
  pushOut(f.pos,.42,f.pos.y);
  f.pos.x=clamp(f.pos.x,-BOUNDS.x,BOUNDS.x);f.pos.z=clamp(f.pos.z,-BOUNDS.z,BOUNDS.z);
  const wasFly=f.flying;
  f.flying=fly&&G.fly&&f.fuel>0&&!f.ground;
  if(f.flying){f.vy=Math.min(f.vy+42*dt,6.5);f.fuel=Math.max(0,f.fuel-20*dt)}else f.vy-=24*dt;
  if(f.flying&&f===me&&Math.random()<dt*8)sfx.jet();
  if(jump&&f.ground){f.vy=9.5;f.ground=false}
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
  f.moveAmt=Math.min(1,Math.hypot(vx,vz)/6);f.phase+=dt*f.moveAmt*11;
  if(f.pos.y<-8){const sp=pick(SPAWNS);f.pos.set(sp.x,sp.y,sp.z);f.vy=0}
}
function weaponTick(f,dt,wantFire,origin,dir,minT){
  f.fireCd-=dt;
  if(f.reload>0){f.reload-=dt;if(f.reload<=0){const n=Math.min(WEAP[f.prim].mag-f.mag,f.res);f.mag+=n;f.res-=n}}
  if(wantFire&&f.alive){
    if(f.cur==='prim'){if(f.reload<=0&&f.fireCd<=0){if(f.mag>0)shoot(f,origin,dir,minT);else if(f.res>0)startReload(f);else if(f===me){sfx.empty();f.fireCd=.3;sub('Sem balas! Pegue uma caixa amarela ou use a espada.',1.6)}}}
    else if(f.swing<=0){f.swing=.42;f.swingHit=false;f.protect=0;if(f===me||f.kind==='bot')sfx.swing()}
  }
  if(f.swing>0){
    f.swing-=dt;const pr=1-f.swing/.42;
    if(!f.swingHit&&pr>.4&&f.kind!=='remote'){f.swingHit=true;
      const fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw);
      for(const e of enemies){if(e.dead)continue;const dx=e.pos.x-f.pos.x,dz=e.pos.z-f.pos.z,d=Math.hypot(dx,dz);if(d<3.2+e.D.r*.5&&(dx*fx+dz*fz)/(d||1)>.25&&Math.abs(f.pos.y-e.pos.y)<2.5)damageEnemy(e,50,hitCenter(e,tmpC).clone(),dx,dz,5,f)}
      for(const o of fighters){if(!enemyOf(f,o)||!o.alive)continue;const dx=o.pos.x-f.pos.x,dz=o.pos.z-f.pos.z,d=Math.hypot(dx,dz);if(d<3&&(dx*fx+dz*fz)/(d||1)>.25&&Math.abs(f.pos.y-o.pos.y)<1.6)damageFighter(o,50,f,false,new T.Vector3(o.pos.x,o.pos.y+1,o.pos.z),'sword')}
    }
  }
  if(f.gCount<3){f.gRegen+=dt;if(f.gRegen>=10){f.gRegen=0;f.gCount++}}
  f.skillCd=Math.max(0,f.skillCd-dt);f.lastHurt+=dt;
  if(f.protect>0)f.protect=Math.max(0,f.protect-dt);
  if(f.alive&&f.lastHurt>4&&f.hp<100)f.hp=Math.min(100,f.hp+8*dt);
}

/* =================== estado do jogo =================== */
let mode=null,paused=false,time=0,matchT=0,matchOver=false,shake=0,hurtFx=0,hitT=0,headT=0,killer=null,killHead=false;
const press={fire:false,fly:false,gren:false},stick={x:0,y:0},keys=new Set();

/* =================== bots =================== */
let botSeq=0;
function addBot(team){
  const i=botSeq++,f=makeFighter('bot','bot'+i+'-'+Math.floor(rnd(100,999)),'Bot '+BOTNAMES[i%BOTNAMES.length],pick(CHAR_IDS));
  f.prim=pick(['rifle','rifle','shotgun','sniper']);
  f.bot={path:null,pi:0,replan:0,target:null,think:0,vis:false,strafe:1,strafeT:0,react:0,err:rnd(.03,.055),stuckT:0,last:new T.Vector3(),respawn:rnd(.5,2.5),aimHead:false,slow:false};
  setTeam(f,team);return f;
}
const _e1=new T.Vector3(),_e2=new T.Vector3(),_bd=new T.Vector3();
function botTick(f,dt){
  const B=f.bot;
  if(!f.alive){if(matchOver)return;B.respawn-=dt;if(B.respawn<=0){f.prim=pick(['rifle','rifle','shotgun','sniper']);spawnFighter(f,pickSpawn(f));B.respawn=rnd(2.5,4)}return}
  B.think-=dt;
  if(B.think<=0){
    B.think=.25;
    _e1.set(f.pos.x,f.pos.y+1.5,f.pos.z);let best=null,bd=1e9,vis=false;
    for(const o of fighters){if(!enemyOf(f,o)||!o.alive)continue;const d=o.pos.distanceTo(f.pos);_e2.set(o.pos.x,o.pos.y+1.4,o.pos.z);const v=d<60&&los(_e1,_e2);const sc=d-(v?40:0)-(o===B.target?6:0)+(o.protect>0?30:0);if(sc<bd){bd=sc;best=o;vis=v}}
    if(vis&&(!B.vis||best!==B.target)){B.react=rnd(.35,.7);B.aimHead=Math.random()<(f.prim==='sniper'?.35:.15)}
    B.target=best;B.vis=vis;
  }
  const t=B.target;let vx=0,vz=0,fire=false,jump=false;const sp=6;
  if(t&&t.alive&&B.vis){
    const tx=t.pos.x-f.pos.x,tz=t.pos.z-f.pos.z,d=Math.hypot(tx,tz)||.01;
    const aimY=t.pos.y+(B.aimHead?1.55:1.0),eyeY=f.pos.y+1.5;
    const wantYaw=Math.atan2(-tx,-tz),wantPitch=Math.atan2(aimY-eyeY,d);
    let dy=wantYaw-f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));f.yaw+=clamp(dy,-6*dt,6*dt);f.pitch+=clamp(wantPitch-f.pitch,-4*dt,4*dt);
    B.strafeT-=dt;if(B.strafeT<=0){B.strafe=Math.random()<.5?-1:1;B.strafeT=rnd(.8,2)}
    const pref=f.prim==='shotgun'?5:f.prim==='sniper'?22:12;
    const fx=tx/d,fz=tz/d,rx=-fz,rz=fx;let fw=d>pref+3?1:d<pref-3?-.6:0;
    vx=(fx*fw+rx*B.strafe*.8)*sp*.8;vz=(fz*fw+rz*B.strafe*.8)*sp*.8;
    B.react-=dt;
    if(B.react<=0&&Math.abs(dy)<.12&&d<WEAP[f.prim].range*.7&&t.protect<=0)fire=true;
    if(f.cur==='prim'&&f.mag===0&&f.reload<=0){f.res=Math.max(f.res,WEAP[f.prim].mag);startReload(f)}
    B.path=null;B.replan=0;
  }else{
    B.replan-=dt;
    if(B.replan<=0&&NAV){B.replan=1.5;const goal=t?nearestNode(t.pos):pick(NAV.mainNodes);B.path=astar(nearestNode(f.pos),goal)||[];B.pi=1}
    if(B.path&&B.pi<B.path.length){
      const n=B.path[B.pi],dx=n.x-f.pos.x,dz=n.z-f.pos.z,d=Math.hypot(dx,dz);
      if(d<.45)B.pi++;else{vx=dx/d*sp;vz=dz/d*sp;const wy=Math.atan2(-dx,-dz);let dy=wy-f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));f.yaw+=clamp(dy,-7*dt,7*dt);f.pitch*=.9}
    }
  }
  B.stuckT+=dt;if(B.stuckT>.6){if((vx||vz)&&f.pos.distanceTo(B.last)<.25){jump=true;B.replan=0}B.last.copy(f.pos);B.stuckT=0}
  moveFighter(f,vx,vz,jump,false,dt);
  _e1.set(f.pos.x,f.pos.y+1.5,f.pos.z);
  if(fire&&f.cur==='prim'&&f.prim==='sniper')f.zoom=true;
  weaponTick(f,dt,fire,_e1.clone(),fighterAim(f,_bd).clone(),.5);
  if(f.fireCd>=WEAP[f.prim].rate-dt*1.01&&!B.slow){f.fireCd*=2.2;B.slow=true}else if(f.fireCd<=0)B.slow=false;
}

/* =================== atualização =================== */
function updateLocal(dt){
  if(!me.alive)return;
  let mx=stick.x,my=-stick.y;
  if(keys.has('KeyW')||keys.has('ArrowUp'))my+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))my-=1;
  if(keys.has('KeyD')||keys.has('ArrowRight'))mx+=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))mx-=1;
  const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}
  if(ml>.15&&me.protect>0)me.protect=0;
  const sy=Math.sin(me.yaw),cy=Math.cos(me.yaw),sp=(me.cur==='sword'?8:7)*(me.zoom?(me.prim==='sniper'?.45:.65):1);
  moveFighter(me,(-sy*my+cy*mx)*sp,(-cy*my-sy*mx)*sp,false,press.fly||keys.has('KeyF'),dt);
  weaponTick(me,dt,press.fire,camPos.clone(),camDir.clone(),me.zoom?.3:1.5);
}
function updateTraining(dt){
  for(let i=enemies.length-1;i>=0;i--){
    const e=enemies[i];
    if(e.dead){e.dead-=dt;e.g.scale.setScalar((e.type==='brute'?1.8:1)*Math.max(.01,e.dead/.35));e.g.rotation.x=-(1-e.dead/.35)*1.2;if(e.dead<=0)removeEnemy(e);continue}
    const dx=me.pos.x-e.pos.x,dz=me.pos.z-e.pos.z,d=Math.hypot(dx,dz)||.01;
    let vx=0,vz=0;
    if(d>e.D.reach){vx=dx/d*e.D.speed;vz=dz/d*e.D.speed;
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
    if(me.alive&&d<e.D.reach+.35&&me.pos.y<1.9&&e.atk<=0){e.atk=e.D.rate;applyDamage(me,e.D.dmg,null,false);if(e.arms.length)e.arms[0].rotation.x=e.arms[1].rotation.x=2}
    if(e.flash>0){e.flash-=dt;for(const m of e.mats)m.emissive.setHex(e.flash>0?0xffffff:0)}
    e.bar.visible=e.hp<e.max;
    if(e.bar.visible){const h=e.D.hitY+e.D.hitR+.35;e.bar.position.set(e.pos.x,h,e.pos.z);e.bar.quaternion.copy(camera.quaternion);const f=Math.max(0,e.hp/e.max);e.fg.scale.x=f;e.fg.position.x=-(1-f)/2;e.bar.scale.setScalar(e.type==='brute'?1.6:1)}
    e.shadow.position.set(e.pos.x,.02,e.pos.z);
  }
  if(W.pause>0){W.pause-=dt;if(W.pause<=0){W.n++;W.left=5+W.n*3;W.timer=0;banner('Onda '+W.n,'',1.8)}}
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
  if(isAuthority()&&G.time&&!matchOver){matchT-=dt;if(matchT<=0){matchT=0;endMatch()}}
  else if(mode==='mp'&&!NET.host&&G.time)matchT=Math.max(0,matchT-dt);
  updateLocal(dt);
  if(!me.alive)me.deadT+=dt;
  for(const f of fighters)if(f.kind==='bot')botTick(f,dt);
  if(mode==='mp')netTick(dt);
  if(mode==='training')updateTraining(dt);
  for(const f of fighters)updateClones(f,dt);
  for(let i=grenades.length-1;i>=0;i--){
    const g=grenades[i];stepGrenade(g.m.position,g.v,dt);
    g.m.rotation.x+=dt*8;g.fuse-=dt;
    if(g.fuse<=0){explode(g.m.position.clone(),g.owner);scene.remove(g.m);grenades.splice(i,1)}
  }
  for(const k of PICKS){
    if(k.active){for(const f of fighters){if(!f.alive||f.kind==='remote')continue;if(Math.hypot(f.pos.x-k.x,f.pos.z-k.z)<1.6&&Math.abs(f.pos.y-k.y)<1.5){k.active=false;k.t=k.respawn;f.res+=WEAP[f.prim].mag;if(f===me){sfx.pick();sub('+'+WEAP[f.prim].mag+' balas',1.2)}break}}}
    else{k.t-=dt;if(k.t<=0)k.active=true}
  }
}

/* =================== rede (multiplayer) =================== */
const NET={peer:null,host:false,code:'',conns:new Map(),hostConn:null,sendT:0,tmT:0,ok:false};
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
  NET.peer=null;NET.conns.clear();NET.hostConn=null;NET.ok=false;
  for(const f of fighters.slice())if(f.kind==='remote')removeFighter(f);
}
function netHost(cfg,tries){
  netClose();const code=genCode();mpStatus('Criando sala…');
  let peer;try{peer=new Peer(PEER_PREFIX+code,peerOpts())}catch(e){mpStatus('Não deu para iniciar a conexão neste navegador.');return}
  NET.peer=peer;NET.host=true;NET.code=code;
  peer.on('open',id=>{if(NET.peer!==peer)return;NET.ok=true;me.id=id;startMatch('mp',cfg);banner('Sala '+code,'Passe o código para seus amigos',4)});
  peer.on('connection',c=>{
    c.on('open',()=>{NET.conns.set(c.peer,c);try{c.send({t:'cfg',cfg:G,ts:TS,mt:matchT,over:matchOver?1:0})}catch(e){}});
    c.on('data',d=>{onNet(d,c.peer);relay(d,c.peer)});
    c.on('close',()=>{NET.conns.delete(c.peer);dropRemote(c.peer);broadcast({t:'leave',id:c.peer});balanceBots()});
    c.on('error',()=>{});
  });
  peer.on('error',e=>{if(NET.peer!==peer)return;if(e.type==='unavailable-id'&&(tries||0)<3){netHost(cfg,(tries||0)+1);return}netFail(e)});
  peer.on('disconnected',()=>{try{if(NET.peer===peer&&!peer.destroyed)peer.reconnect()}catch(_){}});
}
function netJoin(code){
  netClose();code=code.toUpperCase().replace(/[^A-Z]/g,'');if(code.length!==4){mpStatus('O código tem 4 letras.');return}
  mpStatus('Procurando a sala '+code+'…');
  let peer;try{peer=new Peer(peerOpts())}catch(e){mpStatus('Não deu para iniciar a conexão neste navegador.');return}
  NET.peer=peer;NET.host=false;NET.code=code;
  const to=setTimeout(()=>{if(NET.peer===peer&&!NET.ok){mpStatus('Não consegui conectar. Confira o código ou tente com os dois no mesmo Wi-Fi.');netClose()}},15000);
  peer.on('open',id=>{
    me.id=id;const c=peer.connect(PEER_PREFIX+code,{serialization:'json'});NET.hostConn=c;
    c.on('open',()=>{clearTimeout(to);NET.ok=true;mpStatus('Conectado! Carregando a sala…')});
    c.on('data',d=>onNet(d));
    c.on('close',()=>{if(mode==='mp'&&NET.peer===peer){toMenu();openMP();mpStatus('A sala foi fechada ou a conexão caiu.')}});
  });
  peer.on('error',e=>{if(NET.peer!==peer)return;clearTimeout(to);if(e.type==='peer-unavailable'){mpStatus('Sala '+code+' não encontrada.');netClose()}else netFail(e)});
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
function cleanCfg(c){const o=copy(DEF_CFG);if(!c||typeof c!=='object')return o;o.mode=c.mode==='dm'?'dm':'tdm';o.map=c.map==='predio'?'predio':'praia';o.limit=num(c.limit,0,999)|0;o.time=num(c.time,0,3600)|0;o.size=num(c.size,1,6)|0||3;o.bots=num(c.bots,0,9)|0;o.fill=c.fill?1:0;o.inf=!!c.inf;o.gren=!!c.gren;o.fly=!!c.fly;return o}
function stateOf(f){return {t:'st',id:f.id,n:f.name,ch:f.char,tm:f.team,x:+f.pos.x.toFixed(2),y:+f.pos.y.toFixed(2),z:+f.pos.z.toFixed(2),yw:+f.yaw.toFixed(3),pt:+f.pitch.toFixed(3),
  w:f.prim,cu:f.cur,hp:Math.round(f.hp),al:f.alive?1:0,fl:f.flying?1:0,sw:f.swing>0?1:0,k:f.kills,dd:f.deaths,pr:f.protect>0?1:0,b:f.kind==='bot'?1:0}}
function onNet(d,from){
  if(!d||typeof d!=='object'||typeof d.t!=='string')return;
  try{
  if(d.t==='cfg'){
    if(NET.host)return;
    const c=cleanCfg(d.cfg);
    if(mode!=='mp'){startMatch('mp',c)}else{G=Object.assign(G,c)}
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
    const tm=num(d.tm,-1,1)|0;if(!NET.host&&tm!==f.team)setTeam(f,tm);else if(NET.host&&f.team<0)assignTeam(f);
    f.net.t.set(num(d.x,-200,200),num(d.y,-50,50),num(d.z,-200,200));f.net.yaw=num(d.yw,-1e4,1e4);f.pitch=num(d.pt,-2,2);f.net.last=time;
    const prim=WEAP[d.w]?d.w:'rifle',cur=d.cu==='sword'?'sword':'prim';if(prim!==f.prim||cur!==f.cur){f.prim=prim;f.cur=cur;setHeroWeapon(f.model,prim,cur)}
    f.hp=num(d.hp,0,100);f.flying=!!d.fl;if(d.sw&&f.swing<=0)f.swing=.42;f.kills=num(d.k,0,9999)|0;f.deaths=num(d.dd,0,9999)|0;f.protect=d.pr?1:0;
    const al=!!d.al;if(al&&!f.alive){f.pos.copy(f.net.t)}f.alive=al;f.model.g.visible=al;f.shadow.visible=al;
  }else if(d.t==='team'){
    if(str(d.id,64)===me.id){const t=num(d.tm,0,1)|0;if(t!==me.team){setTeam(me,t);if(me.alive)spawnFighter(me,pickSpawn(me))}}
  }else if(d.t==='shot'){
    const a=arr3(d.a);if(!a||!Array.isArray(d.b))return;
    for(const b of d.b.slice(0,12)){const v=arr3(b);if(v)tracer(a,v,d.w==='clone'?0x39e6ff:d.w==='sniper'?0xbff6ff:0xffb36b,d.w==='sniper'?.18:0)}
    const w=WEAP[d.w]?d.w:null;if(w)sfx[w](clamp(1-a.distanceTo(me.pos)/45,.05,.6));
  }else if(d.t==='hit'){
    const to=str(d.to,64),target=fighters.find(f=>f.id===to&&f.kind!=='remote');if(!target||!target.alive)return;
    const by=fighterById(str(d.by,64))||null;if(by&&!enemyOf(by,target))return;
    applyDamage(target,num(d.dmg,0,999),by,!!d.hd,str(d.w,10));
  }else if(d.t==='kill'){
    const v=remoteOf(str(d.v,64));if(v){v.alive=false;v.model.g.visible=false;v.shadow.visible=false}
    onKill(str(d.v,64),str(d.vn,14),num(d.vt,-1,1)|0,str(d.by,64),str(d.bn,14),num(d.bt,-1,1)|0,!!d.hd);
  }else if(d.t==='tm'){
    if(NET.host)return;if(Array.isArray(d.s))TS=[num(d.s[0],0,9999)|0,num(d.s[1],0,9999)|0];matchT=num(d.mt,0,3600);
  }else if(d.t==='end'){if(!NET.host)endMatch(true)}
  else if(d.t==='restart'){if(!NET.host)restartMatch()}
  else if(d.t==='gren'){const p=arr3(d.p),v=arr3(d.v);if(p&&v)addGrenade(p,v,remoteOf(str(d.id,64))||{kind:'remote'})}
  else if(d.t==='clone'){const f=remoteOf(str(d.id,64));if(f){f.cloneT=10;ensureClones(f)}}
  else if(d.t==='leave'){dropRemote(str(d.id,64))}
  }catch(e){console.warn(e)}
}
function humans(){return fighters.filter(f=>f.kind!=='bot'&&!(f.net&&f.net.bot))}
function assignTeam(f){
  if(!teamMode()){f.team=-1;return}
  const h=humans().filter(x=>x!==f),c=[h.filter(x=>x.team===0).length,h.filter(x=>x.team===1).length];
  setTeam(f,c[0]<=c[1]?0:1);if(f.kind==='remote')broadcast({t:'team',id:f.id,tm:f.team});
}
function balanceBots(){
  if(!isAuthority())return;
  const bots=fighters.filter(f=>f.kind==='bot');
  if(teamMode()){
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
  NET.sendT-=dt;
  if(NET.sendT<=0){NET.sendT=1/15;
    netSend(stateOf(me));
    if(NET.host)for(const b of fighters)if(b.kind==='bot')broadcast(stateOf(b));
  }
  if(NET.host){NET.tmT-=dt;if(NET.tmT<=0){NET.tmT=1;broadcast({t:'tm',s:TS,mt:Math.round(matchT)})}}
  for(const f of fighters.slice()){
    if(f.kind!=='remote')continue;
    if(time-f.net.last>8){removeFighter(f);continue}
    const before=f.pos.clone();f.pos.lerp(f.net.t,Math.min(1,dt*12));
    let dy=f.net.yaw-f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));f.yaw+=dy*Math.min(1,dt*12);
    const mv=Math.hypot(f.pos.x-before.x,f.pos.z-before.z)/Math.max(dt,1e-3);f.moveAmt=Math.min(1,mv/6);f.phase+=dt*f.moveAmt*11;
    f.ground=!f.flying&&Math.abs(f.net.t.y-f.pos.y)<.3;
    if(f.swing>0)f.swing-=dt;
  }
}

/* =================== visual por quadro =================== */
const _q=new T.Quaternion(),_q2=new T.Quaternion(),_v=new T.Vector3(),_v2=new T.Vector3(),YAX=new T.Vector3(0,1,0),NYAX=new T.Vector3(0,-1,0);
function aimBone(bone,dirWorld,ax){
  if(!bone||!bone.parent)return;
  bone.parent.getWorldQuaternion(_q2);_q.setFromUnitVectors(ax||YAX,dirWorld);bone.quaternion.copy(_q2.invert().multiply(_q));
}
function poseHero(f,dt){
  const h=f.model;
  if(f.label){f.label.visible=f.alive&&h.g.visible;f.label.position.set(f.pos.x,f.pos.y+2.4,f.pos.z)}
  f.ring.visible=teamMode()&&f.alive&&f.team>=0;if(f.ring.visible){f.ring.material.color.setHex(TEAMC[f.team]);f.ring.position.set(f.pos.x,f.shadow.position.y+.01,f.pos.z)}
  f.bubble.visible=f.alive&&f.protect>0&&h.g.visible;if(f.bubble.visible){f.bubble.position.set(f.pos.x,f.pos.y+1,f.pos.z);f.bubble.material.opacity=.12+Math.sin(time*8)*.06}
  if(h.type==='gltf'&&h.mixer){
    let want='idle';if(!f.alive)want='death';else if(!f.ground)want='jump';else if(f.moveAmt>.55)want='run';else if(f.moveAmt>.08)want='walk';
    if(want!==h.cur&&h.acts[want]){const a=h.acts[want],p=h.acts[h.cur];a.reset();a.play();if(p)a.crossFadeFrom(p,.15,false);h.cur=want}
    h.mixer.update(dt);
  }
  if(!h.g.visible)return;
  h.g.rotation.y=f.yaw;
  const walk=Math.sin(f.phase)*.7*Math.max(.15,f.moveAmt);
  if(h.legs){if(f.ground){h.legs[0].rotation.x=walk;h.legs[1].rotation.x=-walk}else{h.legs[0].rotation.x=-.6;h.legs[1].rotation.x=.3}}
  const aimUp=f.pitch*.9;
  if(f.cur==='prim'){h.arms[1].rotation.set(Math.PI/2+aimUp,0,0);h.arms[0].rotation.set(Math.PI/2-.15+aimUp,0,.5)}
  else{
    h.arms[0].rotation.set(walk*.5,0,.1);
    if(f.swing>0){const pr=1-f.swing/.42;const a=pr<.25?2.4+2*pr:2.9-2.5*Math.min(1,(pr-.25)/.35);h.arms[1].rotation.set(a,0,-.5+pr*.8)}
    else h.arms[1].rotation.set(.9-walk*.3,0,-.2);
  }
  if(h.type==='gltf'&&h.bones&&f.alive){
    h.g.updateMatrixWorld(true);
    for(const [i,bn,lb] of [[1,'armR','lowR'],[0,'armL','lowL']]){
      if(i===0&&f.cur!=='prim')continue;
      const arm=h.arms[i];arm.getWorldQuaternion(_q);_v.set(0,-1,0).applyQuaternion(_q);
      aimBone(h.bones[bn],_v,h.axes[bn]);if(h.bones[bn])h.bones[bn].updateMatrixWorld(true);aimBone(h.bones[lb],_v,h.axes[lb]);
    }
  }
  h.jet.visible=f.flying;if(f.flying)h.jet.scale.y=.8+Math.random()*.5;
  f.shadow.position.set(f.pos.x,groundAt(f.pos.x,f.pos.z,f.pos.y,.1)+.02,f.pos.z);f.shadow.scale.setScalar(1.2/(1+Math.max(0,f.pos.y-f.shadow.position.y)*.08));
}
function aimTrajectory(){
  const show=press.gren&&me.alive&&mode&&me.gCount>0;aimLine.visible=aimRing.visible=!!show;if(!show){if(aimDots[0].visible)for(const d of aimDots)d.visible=false;return}
  const p=new T.Vector3(me.pos.x,me.pos.y+1.4,me.pos.z),v=grenadeVel(camDir),arr=aimGeo.attributes.position.array;let n=0,last=p.clone();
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
  if(mode){me.model.g.visible=(me.alive||(me.model.type==='gltf'&&me.deadT<1.6))&&!(me.zoom&&me.prim==='sniper'&&fov<40)}
  else{me.model.g.visible=true;me.pos.set(0,0,0);me.yaw=Math.PI+.35+Math.sin(t*.6)*.3;me.pitch=0;me.alive=true;me.ground=true;me.moveAmt=0}
  if(me.swing>0&&me.alive){const pr=1-me.swing/.42;trail.material.opacity=pr>.25&&pr<.8?.55*(1-Math.abs(pr-.5)*2.2):0;trail.position.set(me.pos.x,me.pos.y+1.05,me.pos.z);trail.rotation.set(-Math.PI/2,0,me.yaw+Math.PI*.05+(1-pr)*.6)}
  else trail.material.opacity=0;
  // câmera
  const ads=me.zoom&&WEAP[me.prim].ads,scope=me.zoom&&me.prim==='sniper';
  const wantFov=scope?20:ads?48:66;fov+=(wantFov-fov)*Math.min(1,dt*14);if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}
  document.body.classList.toggle('zoom',scope&&fov<40);
  if(mode){
    const sy=Math.sin(me.yaw),cy=Math.cos(me.yaw),cp=Math.cos(me.pitch);
    camDir.set(-sy*cp,Math.sin(me.pitch),-cy*cp);
    const side=scope?.25:ads?1.15:.8;
    pivot.set(me.pos.x+cy*side,me.pos.y+1.6,me.pos.z-sy*side);
    let dist=scope?.6:ads?2.2:4.1;const back=camDir.clone().negate();
    const k=rayWorld(pivot,back,dist+.3);if(k<dist+.2)dist=Math.max(.3,k-.25);
    camPos.copy(pivot).addScaledVector(back,dist);camPos.y+=scope?0:.25;
    const ce=rayWorld(pivot,_ld.set(0,1,0),3);if(camPos.y>pivot.y+ce-.15)camPos.y=pivot.y+ce-.15;
    camera.position.copy(camPos);
    if(shake>0){camera.position.x+=rnd(-1,1)*shake*.3;camera.position.y+=rnd(-1,1)*shake*.3;shake=Math.max(0,shake-dt*1.6)}
    camera.lookAt(pivot.x+camDir.x*20,pivot.y+camDir.y*20,pivot.z+camDir.z*20);
    camDir.set(pivot.x+camDir.x*20-camPos.x,pivot.y+camDir.y*20-camPos.y,pivot.z+camDir.z*20-camPos.z).normalize();
  }else{
    const wide=innerWidth>=760,th=Math.tan(fov*Math.PI/360)*camera.aspect;camera.position.set(0,1.45,4.6);camera.lookAt(wide?-4.6*.6*th:0,1.05,0);
  }
  aimTrajectory();
  // mira
  let tgt=false;
  if(mode&&me.alive){for(const e of enemies){if(!e.dead){const k=raySphere(camPos,camDir,hitCenter(e,tmpC),e.D.hitR*1.12);if(k>1.5&&k<70){tgt=true;break}}}
    if(!tgt)for(const f of fighters){if(!enemyOf(me,f)||!f.alive)continue;const k=raySphere(camPos,camDir,_c.set(f.pos.x,f.pos.y+1.1,f.pos.z),.7);if(k>1&&k<100&&k<rayWorld(camPos,camDir,k+.1)+.5){tgt=true;break}}}
  const c=$('cross');c.classList.toggle('tgt',tgt);if(!press.fire)c.classList.remove('fire');
  const sm=spreadMul(me)*(WEAP[me.prim].spread/.013);const cs=Math.round(clamp(22+sm*16,24,78));if(cs!==cache.cs){cache.cs=cs;c.style.width=c.style.height=cs+'px'}
  for(const tr of tracers)if(tr.life>0){tr.life-=dt;tr.m.material.opacity=Math.max(0,tr.life/tr.max);if(tr.life<=0)tr.m.visible=false}
  for(const q of parts)if(q.life>0){q.life-=dt;q.v.y-=14*dt;q.m.position.addScaledVector(q.v,dt);if(q.life<=0)q.m.visible=false}
  for(const b of booms)if(b.life>0){b.life-=dt;const k=1-b.life/.45;b.m.scale.setScalar(.5+k*5.5);b.m.material.opacity=Math.max(0,1-k);if(b.life<=0)b.m.visible=false}
  if(flashT>0){flashT-=dt;if(flashT<=0)flash.visible=false}
  for(const g of GATES){g.pulse=Math.max(0,g.pulse-dt*1.5);g.pl.material.opacity=.32+Math.sin(t*3+g.x)*.1+g.pulse*.5}
  for(const k of PICKS){k.crate.visible=k.active;k.crate.rotation.y=t*1.6;k.crate.position.y=.75+Math.sin(t*3+k.x)*.12;k.r.material.opacity=k.active?.75:.15}
  hurtFx=Math.max(0,hurtFx-dt*2.2);hitT=Math.max(0,hitT-dt);headT=Math.max(0,headT-dt);
  if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').style.opacity=0}
  if(subT>0){subT-=dt;if(subT<=0)$('sub').textContent=''}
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
  $('hpf').style.transform='scaleX('+(me.hp/100)+')';txt('hpt',String(Math.ceil(me.hp)));
  $('fuf').style.transform='scaleX('+(me.fuel/100)+')';
  if(mode==='training'){txt('t1','Onda '+Math.max(1,W.n));txt('t2',fmt(time));txt('t3',me.kills+(me.kills===1?' abate':' abates'))}
  else{
    if(teamMode()){txt('t1',(me.team===1?'Azul ':'Vermelho ')+TS[me.team===1?1:0]+' × '+TS[me.team===1?0:1]);}
    else txt('t1',mode==='mp'?'Sala '+NET.code:'Todos contra todos');
    txt('t2',G.time?fmt(matchT):(mode==='mp'?'Sala '+NET.code:'sem tempo'));
    txt('t3','Você '+me.kills+(G.limit&&!teamMode()?'/'+G.limit:''));
    const list=fighters.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths).slice(0,teamMode()?6:4);
    const key=list.map(f=>f.id+f.kills+f.team).join()+TS.join();
    if(cache.board!==key){cache.board=key;const b=$('board');b.textContent='';list.forEach((f,i)=>{const r=document.createElement('div');r.className=(f===me?'me ':'')+(teamMode()&&f.team>=0?(f.team?'tB':'tR'):'');const a=document.createElement('span');a.textContent=(i+1)+'. '+(f===me?'Você':f.name);const k=document.createElement('span');k.textContent=f.kills;r.append(a,k);b.append(r)})}
  }
  if(me.cur==='prim'){const Wp=WEAP[me.prim];txt('wname',me.reload>0?'Recarregando…':Wp.name);txt('ammo',String(me.mag));txt('res',me.res===Infinity?' / ∞':' / '+me.res)}
  else{txt('wname','Espada de energia');txt('ammo','∞');txt('res','')}
  $('ammo').classList.toggle('low',me.cur==='prim'&&me.mag<=Math.ceil(WEAP[me.prim].mag/6));
  txt('gcount',String(me.gCount));
  ctl('grenade').style.setProperty('--p',me.gCount===0?1-me.gRegen/10:0);ctl('grenade').hidden=!G.gren;
  const sk=ctl('skill');sk.hidden=!SKILLS;
  const sc=ctl('scope');sc.classList.toggle('hide',!(me.cur==='prim'&&(me.prim==='sniper'||WEAP[me.prim].ads)));sc.classList.toggle('on',me.zoom);
  $('hurt').style.opacity=hurtFx*.9;
  document.body.classList.toggle('angel',me.alive&&me.protect>0);
  const c=$('cross');c.classList.toggle('hit',hitT>0);c.classList.toggle('head',headT>0);c.classList.toggle('sword',me.cur==='sword');
}

/* =================== telas e fluxo =================== */
const OVS=['menu','setup','mp','load','cfg','end'];
function show(id){for(const o of OVS)$(o).classList.toggle('show',o===id);document.body.classList.toggle('inmenu',!mode||id==='menu')}
function hideAll(){for(const o of OVS)$(o).classList.remove('show');document.body.classList.toggle('inmenu',!mode)}
const overlayOpen=()=>OVS.some(o=>$(o).classList.contains('show'));
function lockMouse(){if(isTouch)return;try{const r=renderer.domElement.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function unlock(){try{if(document.pointerLockElement)document.exitPointerLock()}catch(e){}}
function clearInput(){press.fire=press.fly=press.gren=false;stick.x=stick.y=0;$('knob').style.transform='';for(const el of ctlEls)el.classList.remove('on');keys.clear();me.zoom=false;for(const p of ptr.values())if(p.kind!=='drag')ptr.clear()}
function resetCommon(){
  while(enemies.length)removeEnemy(enemies[0]);
  for(const g of grenades)scene.remove(g.m);grenades.length=0;
  for(const f of fighters.slice())if(f!==me)removeFighter(f);
  me.kills=me.deaths=0;me.alive=false;me.model.g.visible=false;me.cloneT=0;me.skillCd=0;me.protect=0;me.team=-1;if(me.clones)for(const c of me.clones)c.g.visible=false;
  time=0;$('feed').textContent='';cache.board='';$('board').textContent='';TS=[0,0];matchOver=false;botSeq=0;
  Object.assign(W,{n:0,left:0,timer:0,pause:2.5});
}
function startTraining(){
  if(mode==='mp')netClose();
  clearInput();resetCommon();mode='training';paused=false;G={mode:'training',inf:false,gren:true,fly:true,limit:0,time:0};
  me.name=S.name;me.id='me';buildArena();$('board').style.display='none';openLoad('start');
}
function startMatch(m,cfg){
  if(mode==='mp'&&m!=='mp')netClose();
  clearInput();resetCommon();mode=m;paused=false;G=Object.assign({},cleanCfg(cfg));
  me.name=S.name;if(m==='local')me.id='me';
  if(G.map==='predio')buildTower();else buildBeach();
  matchT=G.time||0;$('board').style.display='';
  if(teamMode()){if(m==='local'||NET.host)setTeam(me,0);}else setTeam(me,-1);
  balanceBots();
  for(const b of fighters)if(b.kind==='bot')spawnFighter(b,pickSpawn(b));
  openLoad('start');
}
function restartMatch(){
  matchOver=false;TS=[0,0];for(const f of fighters){if(f.kind!=='remote'){f.kills=0;f.deaths=0}}
  if(G.time)matchT=G.time;
  for(const f of fighters)if(f.kind==='bot')spawnFighter(f,pickSpawn(f));
  if(NET.host)broadcast({t:'restart'});
  me.alive=false;me.model.g.visible=false;openLoad('start');
}
function respawnMe(){
  me.prim=S.prim;
  spawnFighter(me,mapName==='arena'?{x:0,y:0,z:0}:pickSpawn(me));if(mapName==='arena')me.yaw=0;
  hideAll();paused=false;last=performance.now();lockMouse();
}
let loadTimer=null;
function openLoad(kind){
  clearInput();unlock();
  $('loadTitle').textContent=kind==='dead'?'Você foi eliminado':'Escolha sua arma';
  let sub_='';if(kind==='dead')sub_=killer?'Por '+killer+(killHead?' · tiro na cabeça':''):'';else if(mode==='mp')sub_='Sala '+NET.code+' · passe o código para seus amigos'+(teamMode()&&me.team>=0?' · você está no time '+TEAMN[me.team]:'');else if(teamMode())sub_='Você está no time Vermelho';
  $('loadSub').textContent=sub_;
  const go=$('loadGo');go.textContent=kind==='dead'?'Renascer':mode==='training'?'Começar':'Entrar na partida';
  clearInterval(loadTimer);
  if(kind==='dead'){let n=2;go.disabled=true;go.textContent='Renascer em '+n;loadTimer=setInterval(()=>{n--;if(n<=0){clearInterval(loadTimer);go.disabled=false;go.textContent='Renascer'}else go.textContent='Renascer em '+n},1000)}
  else go.disabled=false;
  renderWeps();show('load');
}
function renderWeps(){
  const box_=$('weps');box_.textContent='';
  for(const k of Object.keys(WEAP)){
    const w=WEAP[k],b=document.createElement('button');b.className='wep'+(S.prim===k?' sel':'');b.type='button';
    const ic=document.createElement('div');ic.innerHTML=WEP_ICON[k];ic.style.color=S.prim===k?'#ffbf3c':'#9bb';
    const n=document.createElement('b');n.textContent=w.name;const ds=document.createElement('small');ds.textContent=w.desc;
    b.append(ic,n,ds);
    ['Dano','Cadência','Alcance'].forEach((l,i)=>{const r=document.createElement('div');r.className='st';const s=document.createElement('span');s.textContent=l;const bar=document.createElement('i');bar.style.setProperty('--v',Math.round(w.stats[i]*100)+'%');r.append(s,bar);b.append(r)});
    b.addEventListener('click',()=>{S.prim=k;save();renderWeps()});
    box_.append(b);
  }
}
function toMenu(){
  if(mode==='mp')netClose();
  clearInput();resetCommon();mode=null;paused=false;unlock();
  if(me.char!==S.char){me.char=S.char;rebuildModel(me)}
  buildArena();equip(me,S.prim);show('menu');
}
function endMatch(remote){
  if(matchOver&&!remote)return;matchOver=true;
  if(NET.host&&mode==='mp')broadcast({t:'end'});
  clearInput();unlock();
  const list=fighters.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
  if(teamMode()){const w=TS[0]===TS[1]?-1:TS[0]>TS[1]?0:1;$('endTitle').textContent=w<0?'Empate!':(w===me.team?'Seu time venceu!':'Time '+TEAMN[w]+' venceu');}
  else $('endTitle').textContent=list[0]===me?'Você venceu!':((list[0]?list[0].name:'?')+' venceu');
  const t=document.createElement('table');t.className='res';
  if(teamMode()){const r=t.insertRow();r.insertCell().textContent='Vermelho '+TS[0]+' × '+TS[1]+' Azul';r.insertCell().textContent=''}
  list.forEach((f,i)=>{const r=t.insertRow();if(f===me)r.className='me';const c0=r.insertCell();c0.textContent=(i+1)+'. '+(f===me?'Você':f.name);if(teamMode()&&f.team>=0)c0.className=f.team?'teamB':'teamR';r.insertCell().textContent=f.kills+' abates · '+f.deaths+' mortes'});
  $('endBody').textContent='';$('endBody').append(t);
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
function openCfg(){if(mode&&mode!=='mp')paused=true;clearInput();unlock();syncCfg();show('cfg');$('cfgMenu').style.display=mode?'':'none'}
function closeCfg(){if(!mode){show('menu');return}if(matchOver){show('end');return}if(!me.alive&&mode!=='training'){openLoad(me.deaths?'dead':'start');return}hideAll();paused=false;last=performance.now();lockMouse()}
function openMP(){show('mp');mpStatus('')}
function goFull(){try{const el=document.documentElement,r=(el.requestFullscreen||el.webkitRequestFullscreen||function(){}).call(el);if(r&&r.catch)r.catch(()=>{})}catch(e){}
  try{const r=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');if(r&&r.catch)r.catch(()=>{})}catch(e){}}
const startGesture=()=>{initAudio();if(isTouch)goFull()};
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
  const s=$('oSize');s.textContent='';
  if(c.mode==='tdm'){$('oSizeL').textContent='Jogadores por time';for(const n of [1,2,3,4,5]){const o=document.createElement('option');o.value=n;o.textContent=n+' × '+n;s.append(o)}s.value=c.size}
  else{$('oSizeL').textContent='Bots';for(const n of [0,1,2,3,5,7]){const o=document.createElement('option');o.value=n;o.textContent=n;s.append(o)}s.value=c.bots}
  $('oLimit').value=String(c.limit);$('oTime').value=String(c.time);$('oFill').value=c.fill?'1':'0';
  $('oInf').checked=c.inf;$('oGren').checked=c.gren;$('oFly').checked=c.fly;
}
for(const [id,k] of [['oMode','mode'],['oMap','map']])$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.cfg[k]=b.dataset.v;save();syncSetup()});
$('oSize').addEventListener('change',e=>{if(S.cfg.mode==='tdm')S.cfg.size=+e.target.value;else S.cfg.bots=+e.target.value;save()});
$('oLimit').addEventListener('change',e=>{S.cfg.limit=+e.target.value;save()});
$('oTime').addEventListener('change',e=>{S.cfg.time=+e.target.value;save()});
$('oFill').addEventListener('change',e=>{S.cfg.fill=+e.target.value;save()});
for(const [id,k] of [['oInf','inf'],['oGren','gren'],['oFly','fly']])$(id).addEventListener('change',e=>{S.cfg[k]=e.target.checked;save()});
$('setupGo').addEventListener('click',()=>{initAudio();if(setupHost)netHost(copy(S.cfg),0);else startMatch('local',copy(S.cfg))});
$('setupBack').addEventListener('click',()=>{if(setupHost)openMP();else show('menu')});
// personagem
function setChar(d){const i=(CHAR_IDS.indexOf(S.char)+d+CHAR_IDS.length)%CHAR_IDS.length;S.char=CHAR_IDS[i];save();$('chName').textContent=CHARS[S.char].name;me.char=S.char;rebuildModel(me)}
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
$('endAgain').addEventListener('click',()=>{if(mode==='training')startTraining();else if(mode==='local')startMatch('local',G);else if(mode==='mp'&&NET.host)restartMatch()});
$('endMenu').addEventListener('click',toMenu);
$('gear').addEventListener('click',()=>{if(!editing)openCfg()});
$('cfgBack').addEventListener('click',closeCfg);
$('cfgMenu').addEventListener('click',toMenu);
$('cfgFull').addEventListener('click',goFull);
$('cfgReset').addEventListener('click',()=>{Object.assign(S,{sens:1,size:1,alpha:.8,invert:false,layout:copy(DEF_LAYOUT),hud:{}});save();syncCfg();applyLayout()});
$('cfgEdit').addEventListener('click',()=>{editing=true;document.body.classList.add('editing');$('cfg').classList.remove('show')});
$('editDone').addEventListener('click',()=>{editing=false;document.body.classList.remove('editing');save();applyLayout();show('cfg')});
$('editReset').addEventListener('click',()=>{S.layout=copy(DEF_LAYOUT);S.hud={};applyLayout()});
function syncCfg(){
  $('sSens').value=S.sens;$('sSize').value=S.size;$('sAlpha').value=S.alpha;$('sInv').checked=S.invert;$('sSnd').checked=S.sound;$('sQ').value=S.quality;
  $('oSens').textContent=(+S.sens).toFixed(2);$('oSize2').textContent=Math.round(S.size*100)+'%';$('oAlpha').textContent=Math.round(S.alpha*100)+'%';
}
for(const [id,k] of [['sSens','sens'],['sSize','size'],['sAlpha','alpha']])$(id).addEventListener('input',e=>{S[k]=+e.target.value;save();syncCfg();applyLayout()});
$('sInv').addEventListener('change',e=>{S.invert=e.target.checked;save()});
$('sSnd').addEventListener('change',e=>{S.sound=e.target.checked;save()});
$('sQ').addEventListener('change',e=>{S.quality=e.target.value;save();resize()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode&&!overlayOpen())openCfg()});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode&&!isTouch&&!overlayOpen()&&me.alive)openCfg()});

/* =================== entrada =================== */
const ptr=new Map();
const canPlay=()=>mode&&!paused&&me.alive&&!overlayOpen()&&!editing;
function look(dx,dy,k){const z=me.zoom?fov/66:1;me.yaw-=dx*k*S.sens*z;me.pitch=clamp(me.pitch-(S.invert?-dy:dy)*k*S.sens*z,-1.05,1.1)}
function toggleZoom(){if(me.cur==='prim'&&(me.prim==='sniper'||WEAP[me.prim].ads)&&me.reload<=0){me.zoom=!me.zoom;sfx.zoom()}}
function act(a,down){
  if(a==='fire'){press.fire=down;if(down)me.protect=0;return}
  if(a==='jump'){if(down){if(!canPlay())return;if(me.ground){me.vy=9.5;me.ground=false}else if(G.fly&&me.fuel>0)press.fly=true}else press.fly=false;return}
  if(a==='grenade'){if(down){if(canPlay()&&G.gren&&me.gCount>0){press.gren=true;sfx.pin()}}else if(press.gren){press.gren=false;if(canPlay())throwGrenade(me,camDir.clone())}return}
  if(down&&canPlay()){if(a==='reload')startReload(me);else if(a==='swap')swapWeapon(me);else if(a==='skill')useSkill(me);else if(a==='scope')toggleZoom()}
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
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||!canPlay())return;
  keys.add(e.code);if(e.repeat)return;
  const map={Space:'jump',KeyR:'reload',KeyQ:'swap',KeyG:'grenade',KeyE:'skill',KeyZ:'scope'};
  if(map[e.code]){e.preventDefault();act(map[e.code],true)}
  if(e.code==='Digit1'&&me.cur!=='prim')swapWeapon(me);if(e.code==='Digit2'&&me.cur!=='sword')swapWeapon(me);
});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')act('jump',false);if(e.code==='KeyG')act('grenade',false)});
addEventListener('blur',clearInput);

/* =================== laço principal =================== */
let last=performance.now();
function loop(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(mode&&(!paused||mode==='mp'))update(dt);
  visuals(dt,now/1000);hud();
  renderer.render(scene,camera);
  requestAnimationFrame(loop);
}
resize();buildArena();equip(me,S.prim);syncCfg();show('menu');requestAnimationFrame(loop);
window.__game={get mode(){return mode},me,fighters,get nav(){return NAV},SPAWNS:()=>SPAWNS,boxes:()=>boxes,groundAt,startMatch,WEAP,NET,get TS(){return TS},CHARS,get G(){return G},enemies,W};
}
