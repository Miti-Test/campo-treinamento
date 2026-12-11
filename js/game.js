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

/* =================== configurações =================== */
const KEY='campoTreino.v1';
const DEF_LAYOUT={stick:[.15,.72],fire:[.85,.70],scope:[.69,.72],jump:[.945,.88],skill:[.945,.5],grenade:[.73,.5],fly:[.84,.37],reload:[.75,.9],swap:[.945,.27]};
const BASE={stick:150,fire:96,scope:62,jump:64,skill:64,grenade:62,fly:62,reload:58,swap:58};
const copyL=()=>JSON.parse(JSON.stringify(DEF_LAYOUT));
let S={sens:1,size:1,alpha:.8,invert:false,quality:'alta',sound:true,prim:'rifle',name:'',bots:5,layout:copyL()};
try{const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);S=Object.assign(S,o);S.layout=Object.assign(copyL(),o.layout||{})}}catch(e){}
if(!S.name)S.name='Jogador'+Math.floor(rnd(10,99));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const ctlEls=[...document.querySelectorAll('.ctl')];
const ctl=id=>document.querySelector('.ctl[data-id='+id+']');
let editing=false;
function applyLayout(){
  const W=innerWidth,H=innerHeight,f=clamp(Math.min(W,H)/420,.72,1.15);
  for(const el of ctlEls){
    const id=el.dataset.id,[x,y]=S.layout[id]||DEF_LAYOUT[id],s=Math.round(BASE[id]*S.size*f);
    el.style.width=el.style.height=s+'px';el.style.left=x*W+'px';el.style.top=y*H+'px';
    el.style.fontSize=Math.max(9,Math.round(s*.14))+'px';
  }
  document.documentElement.style.setProperty('--ca',S.alpha);
}

/* =================== áudio =================== */
let AC=null,noiseBuf=null;
function initAudio(){try{if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();noiseBuf=AC.createBuffer(1,AC.sampleRate*.6,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}AC.resume()}catch(e){AC=null}}
function noise(dur,vol,type,freq){if(!AC||!S.sound)return;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=noiseBuf;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(AC.destination);s.start(t);s.stop(t+dur)}
function tone(f1,f2,dur,vol,type){if(!AC||!S.sound)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur)}
const sfx={rifle:v=>noise(.07,.22*v,'bandpass',1700),shotgun:v=>{noise(.22,.4*v,'lowpass',900);noise(.06,.2*v,'bandpass',2000)},sniper:v=>{noise(.35,.45*v,'bandpass',1200);tone(600,90,.3,.08*v,'sawtooth')},
  hit:()=>tone(1100,700,.05,.06,'square'),head:()=>tone(1700,1300,.09,.09,'square'),boom:v=>{noise(.55,.6*v,'lowpass',380);tone(120,40,.5,.3*v,'sine')},
  reload:()=>{tone(500,300,.06,.08,'square');setTimeout(()=>tone(700,900,.06,.08,'square'),800)},pick:()=>tone(600,1300,.16,.12,'sine'),
  hurt:()=>tone(180,90,.15,.12,'sawtooth'),swing:()=>noise(.16,.18,'highpass',2600),skill:()=>tone(300,1500,.45,.12,'triangle'),die:()=>tone(300,60,.3,.08,'sawtooth'),empty:()=>tone(1500,1400,.03,.05,'square'),zoom:()=>tone(900,1200,.05,.05,'sine')};

/* =================== armas =================== */
const WEAP={
  rifle:{name:'Metralhadora',desc:'Automática, 30 balas. Boa em qualquer distância.',dmg:14,head:2,rate:.1,mag:30,res:60,reload:1.5,spread:.012,pellets:1,range:90,stats:[.35,.95,.7]},
  shotgun:{name:'Escopeta 12',desc:'9 bagos por tiro. Devastadora de perto, fraca de longe.',dmg:12,head:1.5,rate:.85,mag:6,res:18,reload:2,spread:.075,pellets:9,range:40,fall:[7,20],stats:[.95,.25,.25]},
  sniper:{name:'Sniper',desc:'Use a mira. Tiro na cabeça elimina na hora.',dmg:95,head:99,rate:1.25,mag:5,res:15,reload:2.3,spread:.05,zoomSpread:.0015,pellets:1,range:160,scope:true,stats:[1,.12,1]}
};
const WEP_ICON={rifle:'<svg viewBox="0 0 120 30" fill="currentColor"><rect x="4" y="10" width="70" height="9" rx="2"/><rect x="74" y="12" width="40" height="4"/><rect x="34" y="18" width="9" height="11" rx="2"/><rect x="50" y="18" width="7" height="9"/><rect x="0" y="9" width="10" height="14" rx="2"/></svg>',
  shotgun:'<svg viewBox="0 0 120 30" fill="currentColor"><rect x="0" y="10" width="26" height="12" rx="3"/><rect x="24" y="10" width="60" height="8" rx="2"/><rect x="36" y="17" width="30" height="6" rx="2" opacity=".7"/><rect x="84" y="11" width="32" height="6"/></svg>',
  sniper:'<svg viewBox="0 0 120 30" fill="currentColor"><rect x="0" y="12" width="18" height="11" rx="3"/><rect x="16" y="13" width="52" height="7" rx="2"/><rect x="68" y="15" width="50" height="3"/><rect x="28" y="4" width="30" height="7" rx="3"/><rect x="40" y="19" width="6" height="10"/></svg>'};

/* =================== three.js =================== */
const renderer=new T.WebGLRenderer({antialias:S.quality==='alta',powerPreference:'high-performance'});
document.body.prepend(renderer.domElement);
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(66,1,.08,250);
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

/* =================== mundo e colisão =================== */
const STEP=.45,HEIGHT=1.8;
let world=new T.Group();scene.add(world);
let boxes=[],BOUNDS={x:30.8,z:30.8},SPAWNS=[],PICKS=[],GATES=[],NAV=null,mapName='';
const edgeMat=new T.LineBasicMaterial({color:0x39e6ff,transparent:true,opacity:.5});
const geoCache=new Map();
function boxGeo(w,h,d){const k=w+'|'+h+'|'+d;let g=geoCache.get(k);if(!g){g=new T.BoxGeometry(w,h,d);geoCache.set(k,g)}return g}
function box(x,y0,z,w,h,d,mat,opt){
  opt=opt||{};
  if(!opt.nomesh){const m=new T.Mesh(boxGeo(w,h,d),mat);m.position.set(x,y0+h/2,z);world.add(m);
    if(opt.edges){const e=new T.LineSegments(new T.EdgesGeometry(m.geometry),opt.edgeMat||edgeMat);m.add(e)}}
  if(!opt.nocol)boxes.push({minX:x-w/2,maxX:x+w/2,minY:y0,maxY:y0+h,minZ:z-d/2,maxZ:z+d/2});
}
function clearWorld(){scene.remove(world);world.traverse(o=>{if(o.isLineSegments)o.geometry.dispose()});world=new T.Group();scene.add(world);boxes=[];SPAWNS=[];PICKS=[];GATES=[];NAV=null}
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

/* ----- arena de treinamento ----- */
function buildArena(){
  clearWorld();mapName='arena';BOUNDS={x:30.8,z:30.8};amb.intensity=0;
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

/* ----- prédio de 3 andares (mata-mata) ----- */
function subtract(rects,h){const out=[];for(const r of rects){
  if(h.x2<=r.x1||h.x1>=r.x2||h.z2<=r.z1||h.z1>=r.z2){out.push(r);continue}
  if(h.x1>r.x1)out.push({x1:r.x1,x2:h.x1,z1:r.z1,z2:r.z2});
  if(h.x2<r.x2)out.push({x1:h.x2,x2:r.x2,z1:r.z1,z2:r.z2});
  const xa=Math.max(r.x1,h.x1),xb=Math.min(r.x2,h.x2);
  if(h.z1>r.z1)out.push({x1:xa,x2:xb,z1:r.z1,z2:h.z1});
  if(h.z2<r.z2)out.push({x1:xa,x2:xb,z1:h.z2,z2:r.z2});
}return out}
function buildTower(){
  clearWorld();mapName='tower';BOUNDS={x:19.25,z:14.25};amb.intensity=.55;
  scene.background=new T.Color(0x86b4c6);scene.fog=new T.Fog(0x86b4c6,45,140);
  const floorMat=[M(0x2b4245,{roughness:.9}),M(0x3a3446,{roughness:.9}),M(0x4a3d2c,{roughness:.9})];
  const wallMat=M(0x5d6b72,{roughness:.85}),inMat=M(0x46545a,{roughness:.85}),crate=M(0x6a5232,{roughness:.8}),metal=M(0x39444c,{metalness:.5,roughness:.45});
  const neon=[Basic(0x39e6ff),Basic(0xff5ad1),Basic(0xffbf3c)];
  // chão externo e grama
  box(0,-1,0,160,1,160,M(0x55684e,{roughness:1}));
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2,r=rnd(40,70),h=rnd(8,26);box(Math.cos(a)*r,0,Math.sin(a)*r,rnd(6,12),h,rnd(6,12),M(0x6f8794,{roughness:.9}),{nocol:true})}
  // pisos
  const IN={x1:-19.6,x2:19.6,z1:-14.6,z2:14.6};
  const ATR={x1:-4,x2:4,z1:-3,z2:3};
  const holes=[[{x1:-17.2,x2:-9.5,z1:-14.6,z2:-12.6},{x1:9.5,x2:17.2,z1:12.6,z2:14.6},ATR],[{x1:-17.2,x2:-9.5,z1:-12.6,z2:-10.6},{x1:9.5,x2:17.2,z1:10.6,z2:12.6},ATR]];
  // piso do térreo (decorativo, a colisão é o chão externo)
  box(0,-.98,0,39.2,1,29.2,floorMat[0],{nocol:true});
  for(let f=1;f<3;f++){let rs=[IN];for(const h of holes[f-1])rs=subtract(rs,h);for(const r of rs)box((r.x1+r.x2)/2,f*4-.3,(r.z1+r.z2)/2,r.x2-r.x1,.3,r.z2-r.z1,floorMat[f])}
  box(0,11.7,0,40.4,.3,30.4,wallMat); // teto
  // paredes externas com janelas
  const WIN=[[-14,-11],[-1.5,1.5],[11,14]];
  for(let f=0;f<3;f++){
    const y=f*4;
    for(const s of [-1,1]){
      box(s*19.8,y,0,.4,4,30,wallMat);
      let x=-20;for(const [a,b] of WIN){box((x+a)/2,y,s*14.8,a-x,4,.4,wallMat);box((a+b)/2,y,s*14.8,b-a,1,.4,wallMat);box((a+b)/2,y+2.6,s*14.8,b-a,1.4,.4,wallMat);x=b}
      box((x+20)/2,y,s*14.8,20-x,4,.4,wallMat);
      box(0,y+3.4,s*14.55,39,.08,.08,neon[f],{nocol:true});box(s*19.55,y+3.4,0,.08,.08,29,neon[f],{nocol:true});
    }
  }
  // escadas em zigue-zague (SO e NE)
  const stairs=(x0,z1,z2,dir,y0,mat)=>{for(let i=0;i<14;i++){const xa=x0+dir*i*.55,xb=x0+dir*(i+1)*.55,h=(i+1)*4/14;box((xa+xb)/2,y0,(z1+z2)/2,.55,h,z2-z1,mat)}};
  stairs(-17.2,-14.6,-12.6,1,0,metal);stairs(17.2,12.6,14.6,-1,0,metal);
  stairs(-9.5,-12.6,-10.6,-1,4,metal);stairs(9.5,10.6,12.6,1,4,metal);
  // corrimões
  box(-13.35,4,-12.6,7.7,1,.1,metal);box(13.35,4,12.6,7.7,1,.1,metal);
  box(-13.35,8,-10.6,7.7,1,.1,metal);box(13.35,8,10.6,7.7,1,.1,metal);
  // átrio central com grades
  for(const y of [4,8]){box(0,y,-3.05,8.2,1,.1,metal);box(0,y,3.05,8.2,1,.1,metal);box(-4.05,y,0,.1,1,6.2,metal);box(4.05,y,0,.1,1,6.2,metal)}
  // paredes internas [x,z,w,d] e caixas [x,z,w,d,h] por andar
  const INW=[[[-6,-11.3,.3,6.6],[-6,-3,.3,4],[6,11.3,.3,6.6],[6,3,.3,4],[-15.3,5,8.6,.3],[15.3,-5,8.6,.3]],
             [[-10,-2,.3,9],[10,2,.3,9],[0,-9,8,.3],[0,9,8,.3]],
             [[-8,6,.3,6],[8,-6,.3,6],[-14,-4,6,.3],[14,4,6,.3]]];
  const CR=[[[0,-9,1.6,1.6,1.2],[0,9,1.6,1.6,1.2],[-13,10,1.4,1.4,1.4],[13,-10,1.4,1.4,1.4],[-2.5,0,1.2,1.2,1],[2.5,0,1.2,1.2,1]],
            [[-15,8,1.4,1.4,1.2],[15,-8,1.4,1.4,1.2],[-6,10,1.2,1.2,1],[6,-10,1.2,1.2,1]],
            [[-12,10,1.4,1.4,1.2],[12,-10,1.4,1.4,1.2],[0,-8,2,1,1.2],[0,8,2,1,1.2]]];
  for(let f=0;f<3;f++){
    for(const [x,z,w,d] of INW[f])box(x,f*4,z,w,3.7,d,inMat);
    for(const [x,z,w,d,h] of CR[f])box(x,f*4,z,w,h,d,crate,{edges:true,edgeMat:new T.LineBasicMaterial({color:[0x39e6ff,0xff5ad1,0xffbf3c][f],transparent:true,opacity:.5})});
  }
  SPAWNS=[[-15,-8,0],[-3,-12,0],[3,12,0],[15,8,0],[-14,12,0],[14,-12,0],
          [-15,0,4],[15,0,4],[-6,-6,4],[6,6,4],[0,-12,4],[0,12,4],
          [-17,-8,8],[17,8,8],[-4,-10,8],[4,10,8],[-12,2,8],[12,-2,8]].map(([x,z,y])=>({x,y,z}));
  for(const [x,y,z] of [[-18,0,-1],[18,0,1],[18,4,-1],[-18,8,1]])addPick(x,y,z,20);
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
  NAV={nodes,grid,st,main:best};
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
  while(open.length&&it++<3000){
    let bi=0;for(let i=1;i<open.length;i++)if(fs.get(open[i])<fs.get(open[bi]))bi=i;
    const cur=open[bi];open[bi]=open[open.length-1];open.pop();
    if(cur===g.i){const path=[N[cur]];let k=cur;while(came.has(k)){k=came.get(k);path.unshift(N[k])}return path}
    closed.add(cur);const a=N[cur];
    for(const j of a.nb){if(closed.has(j))continue;const b=N[j],t=gs.get(cur)+Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
      if(t<(gs.has(j)?gs.get(j):1e9)){came.set(j,cur);gs.set(j,t);fs.set(j,t+H(b));if(!open.includes(j))open.push(j)}}
  }
  return null;
}

/* =================== modelos =================== */
const ghostMat=Basic(0x39e6ff,Object.assign({opacity:.32},ADD));
function makeHero(color,ghost){
  const g=new T.Group();
  const mat=(c,o)=>ghost?ghostMat:M(c,o);
  const add=(geo,m,x,y,z,p)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);(p||g).add(me);return me};
  const armor=mat(color),dark=mat(0x22262d),trim=mat(0x707b8c,{metalness:.55,roughness:.4}),visor=ghost?ghostMat:Basic(0x39e6ff),wood=mat(0x6b4a2a);
  const legs=[],arms=[];
  for(const s of [-1,1]){const p=new T.Group();p.position.set(s*.16,.56,0);g.add(p);add(boxGeo(.24,.5,.26),dark,0,-.25,0,p);add(boxGeo(.27,.14,.36),trim,0,-.5,-.04,p);legs.push(p)}
  add(boxGeo(.62,.6,.42),armor,0,.86,0);
  add(boxGeo(.66,.13,.46),trim,0,.6,0);
  add(boxGeo(.42,.42,.22),dark,0,.92,.3);
  add(new T.SphereGeometry(.44,18,14),dark,0,1.52,0);
  add(boxGeo(.56,.17,.12),visor,0,1.52,-.37);
  add(boxGeo(.09,.28,.72),armor,0,1.86,.02);
  for(const s of [-1,1]){const p=new T.Group();p.position.set(s*.41,1.08,0);g.add(p);add(boxGeo(.2,.5,.2),armor,0,-.22,0,p);add(boxGeo(.27,.2,.27),trim,0,0,0,p);arms.push(p)}
  const guns={},tips={};
  const mk=(k,parts,tipY)=>{const gr=new T.Group();arms[1].add(gr);for(const [w,h,d,m,x,y,z] of parts)add(boxGeo(w,h,d),m,x,y,z,gr);const t=new T.Object3D();t.position.set(0,tipY,-.04);gr.add(t);gr.visible=false;guns[k]=gr;tips[k]=t};
  mk('rifle',[[.13,.86,.17,trim,0,-.62,-.04],[.1,.25,.22,dark,0,-.38,.1],[.06,.2,.06,visor,0,-1.1,-.04]],-1.22);
  mk('shotgun',[[.16,.7,.18,dark,0,-.55,-.04],[.14,.3,.2,wood,0,-.62,.08],[.07,.12,.07,trim,0,-.95,-.07]],-1.02);
  mk('sniper',[[.1,1.25,.12,dark,0,-.8,-.02],[.09,.38,.1,trim,0,-.62,-.14],[.13,.22,.22,wood,0,-.32,.06]],-1.45);
  const sword=new T.Group();arms[1].add(sword);
  add(boxGeo(.08,.22,.08),dark,0,-.44,0,sword);add(boxGeo(.3,.05,.13),trim,0,-.56,0,sword);add(boxGeo(.05,1.05,.15),visor,0,-1.1,0,sword);
  sword.visible=false;tips.sword=new T.Object3D();sword.add(tips.sword);
  const jet=add(new T.ConeGeometry(.13,.6,8),ghost?ghostMat:Basic(0x6fe6ff,Object.assign({opacity:.85},ADD)),0,.45,.32);jet.rotation.x=Math.PI;jet.visible=false;
  return {g,legs,arms,guns,tips,sword,jet,armor};
}
function setHeroWeapon(h,prim,cur){for(const k in h.guns)h.guns[k].visible=cur==='prim'&&k===prim;h.sword.visible=cur==='sword'}
const shadowMat=Basic(0x000000,{transparent:true,opacity:.35,depthWrite:false}),shadowGeo=new T.CircleGeometry(.5,20);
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

/* =================== lutadores =================== */
const BOTNAMES=['Rex','Luna','Tanque','Zeca','Nina','Faísca','Mano','Bolt','Kira'];
const BOTCOL=[0x8a3a3a,0x3a7a4a,0x6a3a8a,0xa0642a,0x2a5a9a,0x8a8a2a,0x2a8a8a,0x9a3a6a,0x5a5a5a];
let fighters=[];
function makeFighter(kind,id,name,color){
  const h=makeHero(color,false);scene.add(h.g);
  const f={kind,id,name,color,model:h,shadow:blob(1.2),pos:h.g.position,vy:0,yaw:0,pitch:0,ground:true,hp:100,alive:false,prim:'rifle',cur:'prim',mag:30,res:60,reload:0,fireCd:0,
    swing:0,swingHit:false,fuel:100,flying:false,flyIn:false,gCount:3,gRegen:0,skillCd:0,cloneT:0,lastHurt:9,phase:0,moveAmt:0,kills:0,deaths:0,zoom:false,clones:null,deadT:0,label:null,
    bot:null,net:null};
  if(kind!=='local'){f.label=makeLabel(name,kind==='bot'?'#ffd27a':'#7ff3ff');scene.add(f.label)}
  h.g.visible=false;f.shadow.visible=false;
  fighters.push(f);return f;
}
function removeFighter(f){scene.remove(f.model.g,f.shadow);if(f.label)scene.remove(f.label);if(f.clones)for(const c of f.clones)scene.remove(c.g);fighters.splice(fighters.indexOf(f),1)}
function equip(f,prim){f.prim=prim;f.cur='prim';f.mag=WEAP[prim].mag;f.res=WEAP[prim].res;f.reload=0;f.zoom=false;setHeroWeapon(f.model,f.prim,f.cur)}
function spawnFighter(f,sp){
  f.pos.set(sp.x,sp.y+.02,sp.z);f.vy=0;f.hp=100;f.alive=true;f.fuel=100;f.gCount=3;f.gRegen=0;f.cloneT=0;f.lastHurt=9;f.swing=0;f.deadT=0;
  f.yaw=Math.atan2(sp.x,sp.z);f.pitch=-.08;equip(f,f.prim);f.model.g.visible=true;f.model.g.scale.setScalar(1);f.model.g.rotation.x=0;f.shadow.visible=true;
  if(f.bot){f.bot.path=null;f.bot.replan=0}
}
function pickSpawn(f){
  const others=fighters.filter(o=>o!==f&&o.alive);if(!others.length)return pick(SPAWNS);
  const good=[];let fb=null,fbS=-1e9;
  for(const sp of SPAWNS){
    let md=1e9,seen=false;const e=_lo.set(sp.x,sp.y+1.5,sp.z);
    for(const o of others){const d=Math.hypot(sp.x-o.pos.x,(sp.y-o.pos.y)*1.5,sp.z-o.pos.z);if(d<md)md=d;if(d<32&&!seen&&los(e,_ld.set(o.pos.x,o.pos.y+1.5,o.pos.z).clone()))seen=true}
    if(md>=10&&md<=24&&!seen)good.push(sp);
    const sc=Math.min(md,26)-(seen?14:0);if(sc>fbS){fbS=sc;fb=sp}
  }
  return good.length?pick(good):fb;
}
const me=makeFighter('local','me',S.name,0x3d434d);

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
  let t=rayWorld(o,d,WEAP_RANGE),en=null,fi=null,head=false;
  for(const e of enemies){if(e.dead)continue;const k=raySphere(o,d,hitCenter(e,_c),e.D.hitR*1.12);if(k>minT&&k<t){t=k;en=e;fi=null}}
  for(const f of fighters){
    if(f===shooter||!f.alive)continue;
    const p=f.pos;
    let k=raySphere(o,d,_c.set(p.x,p.y+1.52,p.z),.42);if(k>minT&&k<t){t=k;fi=f;head=true;en=null}
    k=raySphere(o,d,_c.set(p.x,p.y+.92,p.z),.5);if(k>minT&&k<t){t=k;fi=f;head=false;en=null}
    k=raySphere(o,d,_c.set(p.x,p.y+.36,p.z),.36);if(k>minT&&k<t){t=k;fi=f;head=false;en=null}
  }
  return {t,e:en,f:fi,head,p:o.clone().addScaledVector(d,t)};
}
let WEAP_RANGE=160;
const camDir=new T.Vector3(),camPos=new T.Vector3(),pivot=new T.Vector3(),tipW=new T.Vector3();
function fighterAim(f,out){ // olhar a partir dos olhos
  const sy=Math.sin(f.yaw),cy=Math.cos(f.yaw),cp=Math.cos(f.pitch);return out.set(-sy*cp,Math.sin(f.pitch),-cy*cp);
}
function shoot(f,origin,dir,minT){
  const W_=WEAP[f.prim];f.mag--;f.fireCd=W_.rate;
  const loud=f.kind==='local'?1:clamp(1-f.pos.distanceTo(me.pos)/45,0,.6);if(loud>0)sfx[f.prim](loud);
  f.model.g.updateMatrixWorld();f.model.tips[f.prim].getWorldPosition(tipW);
  const ends=[];let spread=W_.spread;if(W_.scope&&f.zoom)spread=W_.zoomSpread;if(f.kind==='bot')spread+=f.bot.err;
  const hitsBy=new Map();
  for(let i=0;i<W_.pellets;i++){
    const d=dir.clone().add(new T.Vector3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(spread)).normalize();
    const h=cast(origin,d,minT,f);ends.push(h.p);
    let dmg=W_.dmg;if(W_.fall){const dist=h.p.distanceTo(origin);dmg*=clamp(1-(dist-W_.fall[0])/(W_.fall[1]-W_.fall[0]),.15,1)}
    if(h.f){const prev=hitsBy.get(h.f)||{dmg:0,head:false,p:h.p};prev.dmg+=dmg*(h.head?W_.head:1);prev.head=prev.head||h.head;hitsBy.set(h.f,prev)}
    else if(h.e)damageEnemy(h.e,dmg*(W_.pellets>1?1:1),h.p,d.x,d.z,W_.pellets>1?.25:.6,f);
    else burst(h.p,0xffd27a,W_.pellets>1?1:3,2.5);
  }
  for(const [v,h] of hitsBy){if(W_.head>=99&&h.head)h.dmg=999;damageFighter(v,h.dmg,f,h.head,h.p,f.prim)}
  const col=f.kind==='local'?0xfff2a0:0xffb36b;
  for(const e of ends)tracer(tipW,e,f.prim==='sniper'?0xbff6ff:col,f.prim==='sniper'?.18:0);
  flash.position.copy(tipW);flash.visible=true;flashT=.05;
  if(f.kind==='local'){shake=Math.max(shake,f.prim==='rifle'?.05:.22);$('cross').classList.add('fire');
    if(f.prim==='sniper'&&f.zoom){f.zoom=false}
    if(mode==='mp')netSend({t:'shot',id:me.id,a:v3(tipW),b:ends.map(v3),w:f.prim})}
}
const v3=v=>[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)];
function damageEnemy(e,dmg,p,dx,dz,kb,by){
  if(e.dead)return;e.hp-=dmg;e.flash=.08;burst(p,e.D.blood,4,3.5);if(by===me){sfx.hit();hitT=.12;headT=0}
  const l=Math.hypot(dx,dz)||1,k=e.type==='brute'?.25:1;e.kx+=dx/l*kb*k;e.kz+=dz/l*kb*k;
  if(e.hp<=0){e.dead=.35;if(by===me){me.kills+=e.D.score;feed('Você',e.D.name,false)}sfx.die();burst(hitCenter(e,tmpC).clone(),e.D.blood,10,5);e.bar.visible=false}
}
function damageFighter(v,dmg,by,head,p,w){
  if(!v.alive)return;
  burst(p||_c.set(v.pos.x,v.pos.y+1,v.pos.z).clone(),head?0xff3030:0xff6a4a,head?8:4,3.5);
  if(by===me){if(head)sfx.head();else sfx.hit();hitT=.14;headT=head?.3:0}
  if(v.kind==='remote'){netSend({t:'hit',to:v.id,by:by.id,dmg:Math.round(dmg),hd:head?1:0,w});return}
  v.hp-=dmg;v.lastHurt=0;
  if(v===me){hurtFx=1;sfx.hurt();shake=Math.max(shake,.18)}
  if(v.bot&&by&&by!==v)v.bot.target=by;
  if(v.hp<=0)killFighter(v,by,head,w);
}
function killFighter(v,by,head,w){
  v.hp=0;v.alive=false;v.deaths++;v.deadT=0;v.zoom=false;v.cloneT=0;
  burst(_c.set(v.pos.x,v.pos.y+1,v.pos.z).clone(),0xff5a3a,14,5);
  if(by&&by!==v&&by.kind!=='remote')by.kills++;
  if(by)feed(by===me?'Você':by.name,v===me?'você':v.name,head);
  if(mode==='mp'&&v===me)netSend({t:'kill',v:me.id,vn:me.name,by:by?by.id:'',bn:by?by.name:'',hd:head?1:0});
  if(v===me){killer=by&&by!==me?by:null;killHead=head;setTimeout(()=>{if(!me.alive&&mode!=='training'&&mode)openLoad('dead')},1100)}
  if(mode==='dm'&&by&&by.kills>=20)endMatch();
  if(mode==='training'&&v===me)gameOver();
}
function throwGrenade(f){
  if(f.gCount<=0||!f.alive)return;f.gCount--;
  const d=f===me?camDir:fighterAim(f,new T.Vector3());
  const p=new T.Vector3(f.pos.x,f.pos.y+1.4,f.pos.z),v=d.clone().multiplyScalar(15).add(new T.Vector3(0,4.5,0));
  addGrenade(p,v,f);if(mode==='mp'&&f===me)netSend({t:'gren',id:me.id,p:v3(p),v:v3(v)});
}
function addGrenade(p,v,owner){const m=new T.Mesh(grenGeo,grenMat);m.position.copy(p);scene.add(m);grenades.push({m,v:v.clone(),fuse:1.5,owner})}
function explode(p,owner){
  const b=booms.find(b=>b.life<=0)||booms[0];b.m.position.copy(p);b.life=.45;b.m.visible=true;
  const dist=p.distanceTo(me.pos);sfx.boom(clamp(1.3-dist/40,.1,1));shake=Math.max(shake,clamp(.6-dist/30,0,.5));burst(p,0xff9a2a,16,8);
  if(!owner||owner.kind==='remote')return;
  for(const e of enemies){if(e.dead)continue;const dx=e.pos.x-p.x,dz=e.pos.z-p.z,d=Math.hypot(dx,dz,(e.D.hitY-p.y)*.5);if(d<6)damageEnemy(e,140*(1-d/6.5),hitCenter(e,tmpC).clone(),dx,dz,7,owner)}
  for(const f of fighters){if(f===owner||!f.alive)continue;const c=_lo.set(f.pos.x,f.pos.y+1,f.pos.z),d=c.distanceTo(p);if(d<6&&los(p.clone().add(new T.Vector3(0,.3,0)),c.clone()))damageFighter(f,130*(1-d/6.5),owner,false,c.clone(),'gren')}
}
function startReload(f){
  if(f.cur!=='prim'||f.reload>0||f.mag>=WEAP[f.prim].mag)return;
  if(f.res<=0){if(f===me)sub('Sem balas na reserva! Pegue uma caixa amarela.',1.6);return}
  f.reload=WEAP[f.prim].reload;f.zoom=false;if(f===me)sfx.reload();
}
function swapWeapon(f){if(f.swing>0)return;f.cur=f.cur==='prim'?'sword':'prim';f.reload=0;f.zoom=false;setHeroWeapon(f.model,f.prim,f.cur)}
function useSkill(f){
  if(f.skillCd>0||!f.alive)return;f.skillCd=22;f.cloneT=10;if(f===me){sfx.skill();banner('Clones das sombras!','',1.2)}
  ensureClones(f);for(const c of f.clones){c.g.visible=true;c.g.position.copy(f.pos)}
  if(mode==='mp'&&f===me)netSend({t:'clone',id:me.id});
}
const CLONE_OFF=[[-2.3,-.8],[2.3,-.8],[0,-3]];
function ensureClones(f){if(!f.clones)f.clones=[0,1,2].map(()=>{const h=makeHero(0,true);h.g.visible=false;scene.add(h.g);h.cd=rnd(0,.3);return h})}

/* =================== física do lutador =================== */
function moveFighter(f,vx,vz,jump,fly,dt){
  const py=f.pos.y;
  f.pos.x+=vx*dt;f.pos.z+=vz*dt;
  pushOut(f.pos,.42,f.pos.y);
  f.pos.x=clamp(f.pos.x,-BOUNDS.x,BOUNDS.x);f.pos.z=clamp(f.pos.z,-BOUNDS.z,BOUNDS.z);
  f.flying=fly&&f.fuel>0;
  if(f.flying){f.vy=Math.min(f.vy+40*dt,7);f.fuel=Math.max(0,f.fuel-26*dt)}else f.vy-=24*dt;
  if(jump&&f.ground){f.vy=9.5;f.ground=false}
  const wasG=f.ground;
  f.pos.y+=f.vy*dt;
  const c=ceilAt(f.pos.x,f.pos.z,py,.3);
  if(f.pos.y+HEIGHT>c){f.pos.y=Math.max(py,c-HEIGHT);f.vy=Math.min(f.vy,0)}
  if(mapName==='arena'&&f.pos.y>15){f.pos.y=15;f.vy=Math.min(f.vy,0)}
  const g=groundAt(f.pos.x,f.pos.z,Math.max(py,f.pos.y),.28);
  if(f.pos.y<=g){f.pos.y=g;f.vy=0;f.ground=true}
  else if(wasG&&f.vy<=0&&f.pos.y-g<.55){f.pos.y=g;f.vy=0;f.ground=true}
  else f.ground=false;
  if(f.ground&&!f.flying)f.fuel=Math.min(100,f.fuel+22*dt);
  f.moveAmt=Math.min(1,Math.hypot(vx,vz)/6);f.phase+=dt*f.moveAmt*11;
  if(f.pos.y<-8){const sp=pick(SPAWNS);f.pos.set(sp.x,sp.y,sp.z);f.vy=0}
}
function weaponTick(f,dt,wantFire,origin,dir,minT){
  f.fireCd-=dt;
  if(f.reload>0){f.reload-=dt;if(f.reload<=0){const n=Math.min(WEAP[f.prim].mag-f.mag,f.res);f.mag+=n;f.res-=n}}
  if(wantFire&&f.alive){
    if(f.cur==='prim'){if(f.reload<=0&&f.fireCd<=0){if(f.mag>0)shoot(f,origin,dir,minT);else if(f.res>0)startReload(f);else if(f===me){sfx.empty();f.fireCd=.3;sub('Sem balas! Pegue uma caixa amarela ou use a espada.',1.6)}}}
    else if(f.swing<=0){f.swing=.42;f.swingHit=false;if(f===me||f.kind==='bot')sfx.swing()}
  }
  if(f.swing>0){
    f.swing-=dt;const pr=1-f.swing/.42;
    if(!f.swingHit&&pr>.4&&f.kind!=='remote'){f.swingHit=true;
      const fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw);
      for(const e of enemies){if(e.dead)continue;const dx=e.pos.x-f.pos.x,dz=e.pos.z-f.pos.z,d=Math.hypot(dx,dz);if(d<3.2+e.D.r*.5&&(dx*fx+dz*fz)/(d||1)>.25&&Math.abs(f.pos.y-e.pos.y)<2.5)damageEnemy(e,50,hitCenter(e,tmpC).clone(),dx,dz,5,f)}
      for(const o of fighters){if(o===f||!o.alive)continue;const dx=o.pos.x-f.pos.x,dz=o.pos.z-f.pos.z,d=Math.hypot(dx,dz);if(d<3&&(dx*fx+dz*fz)/(d||1)>.25&&Math.abs(f.pos.y-o.pos.y)<1.6)damageFighter(o,50,f,false,_c.set(o.pos.x,o.pos.y+1,o.pos.z).clone(),'sword')}
    }
  }
  if(f.gCount<3){f.gRegen+=dt;if(f.gRegen>=10){f.gRegen=0;f.gCount++}}
  f.skillCd=Math.max(0,f.skillCd-dt);f.lastHurt+=dt;
  if(f.alive&&f.lastHurt>4&&f.hp<100)f.hp=Math.min(100,f.hp+8*dt);
}

/* =================== estado do jogo =================== */
let mode=null,paused=false,time=0,matchT=0,shake=0,hurtFx=0,hitT=0,headT=0,killer=null,killHead=false;
const press={fire:false,fly:false},stick={x:0,y:0},keys=new Set();

/* =================== bots =================== */
function addBot(i){
  const f=makeFighter('bot','bot'+i,'Bot '+BOTNAMES[i%BOTNAMES.length],BOTCOL[i%BOTCOL.length]);
  f.prim=pick(['rifle','rifle','shotgun','sniper']);
  f.bot={path:null,pi:0,replan:0,target:null,think:0,vis:false,strafe:1,strafeT:0,react:0,err:rnd(.03,.055),stuckT:0,last:new T.Vector3(),respawn:rnd(.5,2.5),pref:0,aimHead:false};
  return f;
}
const _e1=new T.Vector3(),_e2=new T.Vector3(),_bd=new T.Vector3();
function botTick(f,dt){
  const B=f.bot;
  if(!f.alive){B.respawn-=dt;if(B.respawn<=0){f.prim=pick(['rifle','rifle','shotgun','sniper']);spawnFighter(f,pickSpawn(f));B.respawn=rnd(2.5,4)}return}
  B.think-=dt;
  if(B.think<=0){
    B.think=.25;
    _e1.set(f.pos.x,f.pos.y+1.5,f.pos.z);let best=null,bd=1e9,vis=false;
    for(const o of fighters){if(o===f||!o.alive)continue;const d=o.pos.distanceTo(f.pos);_e2.set(o.pos.x,o.pos.y+1.4,o.pos.z);const v=d<60&&los(_e1,_e2);const sc=d-(v?40:0)-(o===B.target?6:0);if(sc<bd){bd=sc;best=o;vis=v}}
    if(vis&&(!B.vis||best!==B.target)){B.react=rnd(.35,.7);B.aimHead=Math.random()<(f.prim==='sniper'?.35:.15)}
    B.target=best;B.vis=vis;
  }
  const t=B.target;let vx=0,vz=0,fire=false,jump=false;const sp=6;
  if(t&&t.alive&&B.vis){
    const tx=t.pos.x-f.pos.x,tz=t.pos.z-f.pos.z,d=Math.hypot(tx,tz)||.01;
    const aimY=t.pos.y+(B.aimHead?1.52:1.0),eyeY=f.pos.y+1.5;
    const wantYaw=Math.atan2(-tx,-tz),wantPitch=Math.atan2(aimY-eyeY,d);
    let dy=wantYaw-f.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));f.yaw+=clamp(dy,-6*dt,6*dt);f.pitch+=clamp(wantPitch-f.pitch,-4*dt,4*dt);
    B.strafeT-=dt;if(B.strafeT<=0){B.strafe=Math.random()<.5?-1:1;B.strafeT=rnd(.8,2)}
    const pref=f.prim==='shotgun'?5:f.prim==='sniper'?22:12;
    const fx=tx/d,fz=tz/d,rx=-fz,rz=fx;let fw=d>pref+3?1:d<pref-3?-.6:0;
    vx=(fx*fw+rx*B.strafe*.8)*sp*.8;vz=(fz*fw+rz*B.strafe*.8)*sp*.8;
    B.react-=dt;
    if(B.react<=0&&Math.abs(dy)<.12&&d<WEAP[f.prim].range*.7){fire=true}
    if(f.cur==='prim'&&f.mag===0&&f.reload<=0){f.res=Math.max(f.res,WEAP[f.prim].mag);startReload(f)}
    B.path=null;B.replan=0;
  }else{
    B.replan-=dt;
    if(B.replan<=0){B.replan=1.5;const goal=t?nearestNode(t.pos):pick(NAV.nodes.filter(n=>n.c===NAV.main));B.path=astar(nearestNode(f.pos),goal)||[];B.pi=1}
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
  if(f.fireCd>0&&f.fireCd>=WEAP[f.prim].rate-dt*1.01&&!f._slow){f.fireCd*=2.2;f._slow=true}else if(f.fireCd<=0)f._slow=false;
}

/* =================== atualização =================== */
function updateLocal(dt){
  if(!me.alive)return;
  let mx=stick.x,my=-stick.y;
  if(keys.has('KeyW')||keys.has('ArrowUp'))my+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))my-=1;
  if(keys.has('KeyD')||keys.has('ArrowRight'))mx+=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))mx-=1;
  const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}
  const sy=Math.sin(me.yaw),cy=Math.cos(me.yaw),sp=(me.cur==='sword'?8:7)*(me.zoom?.45:1);
  moveFighter(me,(-sy*my+cy*mx)*sp,(-cy*my-sy*mx)*sp,false,press.fly||keys.has('KeyF'),dt);
  weaponTick(me,dt,press.fire,camPos.clone(),camDir.clone(),me.zoom?.3:1.5);
}
function updateTraining(dt){
  for(let i=enemies.length-1;i>=0;i--){
    const e=enemies[i];
    if(e.dead){e.dead-=dt;e.g.scale.setScalar((e.type==='brute'?1.8:1)*Math.max(.01,e.dead/.35));e.g.rotation.x=-(1-e.dead/.35)*1.2;if(e.dead<=0)removeEnemy(e);continue}
    const dx=me.pos.x-e.pos.x,dz=me.pos.z-e.pos.z,d=Math.hypot(dx,dz)||.01;
    let vx=0,vz=0;
    if(d>e.D.reach){vx=dx/d*e.D.speed;vz=dz/d*e.D.speed}
    for(const o of enemies){if(o===e||o.dead)continue;const ox=e.pos.x-o.pos.x,oz=e.pos.z-o.pos.z,od=Math.hypot(ox,oz),rr=e.D.r+o.D.r;if(od<rr&&od>1e-3){vx+=ox/od*(rr-od)*6;vz+=oz/od*(rr-od)*6}}
    e.pos.x+=(vx+e.kx)*dt;e.pos.z+=(vz+e.kz)*dt;e.kx*=Math.pow(.02,dt);e.kz*=Math.pow(.02,dt);
    pushOut(e.pos,e.D.r,0);e.pos.x=clamp(e.pos.x,-31,31);e.pos.z=clamp(e.pos.z,-31,31);
    e.g.rotation.y=Math.atan2(-dx,-dz);
    e.phase+=dt*e.D.speed*2.6;const sw=Math.sin(e.phase)*.6;
    if(e.legs.length===4){e.legs[0].rotation.x=e.legs[3].rotation.x=sw;e.legs[1].rotation.x=e.legs[2].rotation.x=-sw}
    else{e.legs[0].rotation.x=sw;e.legs[1].rotation.x=-sw;e.arms[0].rotation.x=1.35+sw*.25;e.arms[1].rotation.x=1.35-sw*.25}
    e.atk-=dt;
    if(me.alive&&d<e.D.reach+.35&&me.pos.y<1.9&&e.atk<=0){e.atk=e.D.rate;damageFighter(me,e.D.dmg,null,false,null);if(e.arms.length)e.arms[0].rotation.x=e.arms[1].rotation.x=2}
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
    for(const o of fighters){if(o===f||!o.alive)continue;const d=c.g.position.distanceTo(o.pos);if(d<bd&&los(_e2,_lo.set(o.pos.x,o.pos.y+1.2,o.pos.z).clone())){bd=d;best={pos:o.pos,f:o}}}
    c.cd-=dt;
    if(best){
      const dx=best.pos.x-c.g.position.x,dz=best.pos.z-c.g.position.z;c.g.rotation.y=Math.atan2(-dx,-dz);
      c.arms[1].rotation.x=c.arms[0].rotation.x=Math.PI/2;c.arms[0].rotation.z=.45;
      if(c.cd<=0){c.cd=.32;c.g.updateMatrixWorld();c.tips.rifle.getWorldPosition(tipW);
        const hp=best.e?hitCenter(best.e,tmpC).clone():new T.Vector3(best.pos.x,best.pos.y+1,best.pos.z);
        tracer(tipW,hp,0x39e6ff);
        if(best.e)damageEnemy(best.e,9,hp,dx,dz,.3,f);else damageFighter(best.f,9,f,false,hp,'clone');
        if(mode==='mp')netSend({t:'shot',id:me.id,a:v3(tipW),b:[v3(hp)],w:'clone'});
      }
    }else c.g.rotation.y=f.yaw;
  }
  if(f.cloneT<=0)for(const c of f.clones){c.g.visible=false;burst(c.g.position.clone().setY(c.g.position.y+1),0x39e6ff,6,3)}
}
function update(dt){
  time+=dt;
  if(mode==='dm'){matchT-=dt;if(matchT<=0){matchT=0;endMatch();return}}
  updateLocal(dt);
  if(!me.alive)me.deadT+=dt;
  for(const f of fighters)if(f.kind==='bot')botTick(f,dt);
  if(mode==='mp')netTick(dt);
  if(mode==='training')updateTraining(dt);
  for(const f of fighters)if(f.kind!=='remote')updateClones(f,dt);else updateClones(f,dt);
  for(let i=grenades.length-1;i>=0;i--){
    const g=grenades[i];g.v.y-=20*dt;const p=g.m.position,prev=p.clone();p.addScaledVector(g.v,dt);
    for(const b of boxes){if(p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ&&p.y>b.minY&&p.y<b.maxY){
      if(prev.y>=b.maxY){p.y=b.maxY+.01;g.v.y*=-.4;g.v.x*=.7;g.v.z*=.7}
      else if(prev.y<=b.minY){p.y=b.minY-.01;g.v.y=-Math.abs(g.v.y)*.3}
      else{p.x=prev.x;p.z=prev.z;g.v.x*=-.5;g.v.z*=-.5}}}
    g.m.rotation.x+=dt*8;g.fuse-=dt;
    if(g.fuse<=0){explode(p.clone(),g.owner);scene.remove(g.m);grenades.splice(i,1)}
  }
  for(const k of PICKS){
    if(k.active){for(const f of fighters){if(!f.alive||f.kind==='remote')continue;if(Math.hypot(f.pos.x-k.x,f.pos.z-k.z)<1.6&&Math.abs(f.pos.y-k.y)<1.5){k.active=false;k.t=k.respawn;f.res+=WEAP[f.prim].mag;if(f===me){sfx.pick();sub('+'+WEAP[f.prim].mag+' balas',1.2)}break}}}
    else{k.t-=dt;if(k.t<=0)k.active=true}
  }
}

/* =================== rede (multiplayer) =================== */
const NET={peer:null,host:false,code:'',conns:new Map(),hostConn:null,sendT:0,ok:false};
const PEER_PREFIX='arenamini-v1-';
function peerOpts(){
  const o={debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]}};
  const ph=QS.get('peer');if(ph){const [h,p]=ph.split(':');Object.assign(o,{host:h,port:+p||9000,path:'/',secure:false})}
  return o;
}
const genCode=()=>[...Array(4)].map(()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random()*24)]).join('');
function mpStatus(t){$('mpStatus').textContent=t}
function netClose(){
  try{if(NET.peer)NET.peer.destroy()}catch(e){}
  NET.peer=null;NET.conns.clear();NET.hostConn=null;NET.ok=false;
  for(const f of fighters.slice())if(f.kind==='remote')removeFighter(f);
}
function netHost(tries){
  netClose();const code=genCode();mpStatus('Criando sala…');
  let peer;try{peer=new Peer(PEER_PREFIX+code,peerOpts())}catch(e){mpStatus('Não deu para iniciar a conexão neste navegador.');return}
  NET.peer=peer;NET.host=true;NET.code=code;
  peer.on('open',id=>{if(NET.peer!==peer)return;NET.ok=true;me.id=id;startMode('mp');banner('Sala '+code,'Passe o código para seus amigos',4)});
  peer.on('connection',c=>{
    c.on('open',()=>{NET.conns.set(c.peer,c)});
    c.on('data',d=>{onNet(d,c.peer);relay(d,c.peer)});
    c.on('close',()=>{NET.conns.delete(c.peer);dropRemote(c.peer);broadcast({t:'leave',id:c.peer})});
    c.on('error',()=>{});
  });
  peer.on('error',e=>{if(NET.peer!==peer)return;if(e.type==='unavailable-id'&&(tries||0)<3){netHost((tries||0)+1);return}netFail(e)});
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
    c.on('open',()=>{clearTimeout(to);NET.ok=true;startMode('mp')});
    c.on('data',d=>onNet(d));
    c.on('close',()=>{if(mode==='mp'&&NET.peer===peer){toMenu();openMP();mpStatus('A sala foi fechada ou a conexão caiu.')}});
  });
  peer.on('error',e=>{if(NET.peer!==peer)return;clearTimeout(to);if(e.type==='peer-unavailable'){mpStatus('Sala '+code+' não encontrada.');netClose()}else netFail(e)});
}
function netFail(e){
  const msg=e&&e.type==='network'||e&&e.type==='server-error'?'Sem conexão com o servidor de salas. Verifique a internet.':'Erro de conexão ('+(e&&e.type||'desconhecido')+').';
  if(mode==='mp'){toMenu();openMP()}mpStatus(msg);netClose();
}
function broadcast(m){for(const c of NET.conns.values())if(c.open)try{c.send(m)}catch(e){}}
function relay(m,except){for(const [id,c] of NET.conns)if(id!==except&&c.open)try{c.send(m)}catch(e){}}
function netSend(m){if(!NET.peer)return;if(NET.host)broadcast(m);else if(NET.hostConn&&NET.hostConn.open)try{NET.hostConn.send(m)}catch(e){}}
const str=(v,n)=>String(v==null?'':v).slice(0,n||24);
const num=(v,a,b)=>{v=+v;return Number.isFinite(v)?clamp(v,a,b):0};
const arr3=a=>Array.isArray(a)&&a.length===3?new T.Vector3(num(a[0],-500,500),num(a[1],-500,500),num(a[2],-500,500)):null;
function remoteOf(id){return fighters.find(f=>f.kind==='remote'&&f.id===id)}
function dropRemote(id){const f=remoteOf(id);if(f){feed(f.name,'saiu da sala',false,true);removeFighter(f)}}
function onNet(d,from){
  if(!d||typeof d!=='object'||typeof d.t!=='string'||mode!=='mp')return;
  try{
  if(d.t==='st'){
    const id=str(d.id,64);if(!id||id===me.id)return;let f=remoteOf(id);
    if(!f){const col=parseInt(str(d.c,8),16);f=makeFighter('remote',id,str(d.n,14)||'Jogador',Number.isFinite(col)?col:0x777777);f.net={t:new T.Vector3(),last:0};f.pos.set(num(d.x,-200,200),num(d.y,-50,50),num(d.z,-200,200));feed(f.name,'entrou na sala',false,true)}
    f.net.t.set(num(d.x,-200,200),num(d.y,-50,50),num(d.z,-200,200));f.net.yaw=num(d.yw,-1e4,1e4);f.pitch=num(d.pt,-2,2);f.net.last=time;
    const prim=WEAP[d.w]?d.w:'rifle',cur=d.cu==='sword'?'sword':'prim';if(prim!==f.prim||cur!==f.cur){f.prim=prim;f.cur=cur;setHeroWeapon(f.model,prim,cur)}
    f.hp=num(d.hp,0,100);f.flying=!!d.fl;if(d.sw&&f.swing<=0)f.swing=.42;f.kills=num(d.k,0,9999)|0;f.deaths=num(d.dd,0,9999)|0;
    const al=!!d.al;if(al&&!f.alive){f.pos.copy(f.net.t)}f.alive=al;f.model.g.visible=al;f.shadow.visible=al;
  }else if(d.t==='shot'){
    const a=arr3(d.a);if(!a||!Array.isArray(d.b))return;
    for(const b of d.b.slice(0,12)){const v=arr3(b);if(v)tracer(a,v,d.w==='clone'?0x39e6ff:d.w==='sniper'?0xbff6ff:0xffb36b,d.w==='sniper'?.18:0)}
    const w=WEAP[d.w]?d.w:null;if(w)sfx[w](clamp(1-a.distanceTo(me.pos)/45,.05,.6));
  }else if(d.t==='hit'){
    if(d.to!==me.id||!me.alive)return;const by=remoteOf(str(d.by,64));
    me.hp-=num(d.dmg,0,999);me.lastHurt=0;hurtFx=1;sfx.hurt();shake=Math.max(shake,.18);
    if(me.hp<=0)killFighter(me,by||null,!!d.hd,str(d.w,10));
  }else if(d.t==='kill'){
    const by=str(d.by,64),vid=str(d.v,64);
    if(by===me.id)me.kills++;
    const v=remoteOf(vid);if(v){v.alive=false;v.model.g.visible=false;v.shadow.visible=false}
    feed(by===me.id?'Você':str(d.bn,14)||'?',vid===me.id?'você':str(d.vn,14),!!d.hd);
    if(by===me.id){headT=d.hd?.3:0}
  }else if(d.t==='gren'){
    const p=arr3(d.p),v=arr3(d.v);if(p&&v)addGrenade(p,v,remoteOf(str(d.id,64))||{kind:'remote'});
  }else if(d.t==='clone'){
    const f=remoteOf(str(d.id,64));if(f){f.cloneT=10;ensureClones(f)}
  }else if(d.t==='leave'){dropRemote(str(d.id,64))}
  }catch(e){}
}
function netTick(dt){
  NET.sendT-=dt;
  if(NET.sendT<=0){NET.sendT=1/15;
    netSend({t:'st',id:me.id,n:me.name,c:me.color.toString(16),x:+me.pos.x.toFixed(2),y:+me.pos.y.toFixed(2),z:+me.pos.z.toFixed(2),yw:+me.yaw.toFixed(3),pt:+me.pitch.toFixed(3),
      w:me.prim,cu:me.cur,hp:Math.round(me.hp),al:me.alive?1:0,fl:me.flying?1:0,sw:me.swing>0?1:0,k:me.kills,dd:me.deaths});
  }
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
function poseHero(f,dt){
  const h=f.model;if(f.label){f.label.visible=f.alive&&h.g.visible;f.label.position.set(f.pos.x,f.pos.y+2.35,f.pos.z)}
  if(!h.g.visible)return;
  h.g.rotation.y=f.yaw;
  const walk=Math.sin(f.phase)*.7*Math.max(.15,f.moveAmt);
  if(f.ground){h.legs[0].rotation.x=walk;h.legs[1].rotation.x=-walk}else{h.legs[0].rotation.x=-.6;h.legs[1].rotation.x=.3}
  const aimUp=f.pitch*.9;
  if(f.cur==='prim'){h.arms[1].rotation.set(Math.PI/2+aimUp,0,0);h.arms[0].rotation.set(Math.PI/2-.15+aimUp,0,.5)}
  else{
    h.arms[0].rotation.set(walk*.5,0,.1);
    if(f.swing>0){const pr=1-f.swing/.42;const a=pr<.25?2.4+2*pr:2.9-2.5*Math.min(1,(pr-.25)/.35);h.arms[1].rotation.set(a,0,-.5+pr*.8)}
    else h.arms[1].rotation.set(.9-walk*.3,0,-.2);
  }
  h.jet.visible=f.flying;if(f.flying)h.jet.scale.y=.8+Math.random()*.5;
  f.shadow.position.set(f.pos.x,groundAt(f.pos.x,f.pos.z,f.pos.y,.1)+.02,f.pos.z);f.shadow.scale.setScalar(1.2/(1+Math.max(0,f.pos.y-f.shadow.position.y)*.08));
}
function visuals(dt,t){
  for(const f of fighters){
    if(!f.alive&&f.model.g.visible&&f.kind!=='remote'){f.deadT+=0;const k=f.model.g.scale.x-dt*3;if(k<=.05){f.model.g.visible=false;f.shadow.visible=false}else{f.model.g.scale.setScalar(k);f.model.g.rotation.x=-(1-k)*1.2}}
    poseHero(f,dt);
  }
  me.model.g.visible=me.alive&&!(me.zoom&&fov<40)&&mode!=null;
  if(me.swing>0&&me.alive){const pr=1-me.swing/.42;trail.material.opacity=pr>.25&&pr<.8?.55*(1-Math.abs(pr-.5)*2.2):0;trail.position.set(me.pos.x,me.pos.y+1.05,me.pos.z);trail.rotation.set(-Math.PI/2,0,me.yaw+Math.PI*.05+(1-pr)*.6)}
  else trail.material.opacity=0;
  // câmera
  const wantFov=me.zoom?20:66;fov+=(wantFov-fov)*Math.min(1,dt*14);if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}
  document.body.classList.toggle('zoom',me.zoom&&fov<40);
  if(mode){
    const sy=Math.sin(me.yaw),cy=Math.cos(me.yaw),cp=Math.cos(me.pitch);
    camDir.set(-sy*cp,Math.sin(me.pitch),-cy*cp);
    const side=me.zoom?.25:.8;
    pivot.set(me.pos.x+cy*side,me.pos.y+1.6,me.pos.z-sy*side);
    let dist=me.zoom?.6:4.1;const back=camDir.clone().negate();
    const k=rayWorld(pivot,back,dist+.3);if(k<dist+.2)dist=Math.max(.3,k-.25);
    camPos.copy(pivot).addScaledVector(back,dist);camPos.y+=me.zoom?0:.25;
    const ce=rayWorld(pivot,_ld.set(0,1,0),3);if(camPos.y>pivot.y+ce-.15)camPos.y=pivot.y+ce-.15;
    camera.position.copy(camPos);
    if(shake>0){camera.position.x+=rnd(-1,1)*shake*.3;camera.position.y+=rnd(-1,1)*shake*.3;shake=Math.max(0,shake-dt*1.6)}
    camera.lookAt(pivot.x+camDir.x*20,pivot.y+camDir.y*20,pivot.z+camDir.z*20);
    camDir.set(pivot.x+camDir.x*20-camPos.x,pivot.y+camDir.y*20-camPos.y,pivot.z+camDir.z*20-camPos.z).normalize();
  }else{
    const a=t*.08;camera.position.set(Math.sin(a)*22,9,Math.cos(a)*22);camera.lookAt(0,1,0);
  }
  // mira
  let tgt=false;
  if(mode&&me.alive){for(const e of enemies){if(!e.dead){const k=raySphere(camPos,camDir,hitCenter(e,tmpC),e.D.hitR*1.12);if(k>1.5&&k<70){tgt=true;break}}}
    if(!tgt)for(const f of fighters){if(f===me||!f.alive)continue;const k=raySphere(camPos,camDir,_c.set(f.pos.x,f.pos.y+1.1,f.pos.z),.7);if(k>1&&k<100&&k<rayWorld(camPos,camDir,k+.1)+.5){tgt=true;break}}}
  const c=$('cross');c.classList.toggle('tgt',tgt);if(!press.fire)c.classList.remove('fire');
  c.classList.toggle('wide',me.prim==='shotgun'||(me.prim==='sniper'&&!me.zoom));
  // efeitos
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
function feed(a,b,head,info){
  const f=$('feed'),el=document.createElement('div');
  if(info){el.textContent=a+' '+b}else{const x=document.createElement('span');x.textContent=a;const y=document.createElement('b');y.textContent=b;el.append(x,' eliminou ',y);if(head){const h=document.createElement('i');h.textContent=' · na cabeça';el.append(h)}}
  f.prepend(el);while(f.children.length>4)f.lastChild.remove();setTimeout(()=>el.remove(),3500);
}
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
function hud(){
  if(!mode)return;
  $('hpf').style.transform='scaleX('+(me.hp/100)+')';txt('hpt',String(Math.ceil(me.hp)));
  $('fuf').style.transform='scaleX('+(me.fuel/100)+')';
  if(mode==='training'){txt('t1','Onda '+Math.max(1,W.n));txt('t2',fmt(time));txt('t3',me.kills+(me.kills===1?' abate':' abates'))}
  else if(mode==='dm'){txt('t1','Mata-mata');txt('t2',fmt(matchT));txt('t3','Você '+me.kills+'/20')}
  else{txt('t1','Sala '+NET.code);txt('t2',fighters.length+(fighters.length===1?' jogador':' jogadores'));txt('t3','Você '+me.kills)}
  if(mode!=='training'){
    const list=fighters.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths).slice(0,4);
    const key=list.map(f=>f.id+f.kills).join();
    if(cache.board!==key){cache.board=key;const b=$('board');b.textContent='';list.forEach((f,i)=>{const r=document.createElement('div');if(f===me)r.className='me';const a=document.createElement('span');a.textContent=(i+1)+'. '+(f===me?'Você':f.name);const k=document.createElement('span');k.textContent=f.kills;r.append(a,k);b.append(r)})}
  }
  if(me.cur==='prim'){const Wp=WEAP[me.prim];txt('wname',me.reload>0?'Recarregando…':Wp.name);txt('ammo',String(me.mag));txt('res',' / '+me.res)}
  else{txt('wname','Espada de energia');txt('ammo','∞');txt('res','')}
  $('ammo').classList.toggle('low',me.cur==='prim'&&me.mag<=Math.ceil(WEAP[me.prim].mag/6));
  txt('gcount',String(me.gCount));
  ctl('grenade').style.setProperty('--p',me.gCount===0?1-me.gRegen/10:0);
  ctl('skill').style.setProperty('--p',me.skillCd/22);txt('skcd',me.skillCd>0?String(Math.ceil(me.skillCd)):'');
  ctl('scope').classList.toggle('hide',!(me.prim==='sniper'&&me.cur==='prim'));ctl('scope').classList.toggle('on',me.zoom);
  $('hurt').style.opacity=hurtFx*.9;
  const c=$('cross');c.classList.toggle('hit',hitT>0);c.classList.toggle('head',headT>0);c.classList.toggle('sword',me.cur==='sword');
}

/* =================== telas e fluxo =================== */
const OVS=['menu','mp','load','cfg','end'];
function show(id){for(const o of OVS)$(o).classList.toggle('show',o===id);document.body.classList.toggle('inmenu',id==='menu'||id==='mp'||!mode)}
function hideAll(){for(const o of OVS)$(o).classList.remove('show');document.body.classList.toggle('inmenu',!mode)}
function lockMouse(){if(isTouch)return;try{const r=renderer.domElement.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function unlock(){try{if(document.pointerLockElement)document.exitPointerLock()}catch(e){}}
function clearInput(){press.fire=press.fly=false;stick.x=stick.y=0;$('knob').style.transform='';for(const el of ctlEls)el.classList.remove('on');keys.clear();me.zoom=false}
function resetCommon(){
  while(enemies.length)removeEnemy(enemies[0]);
  for(const g of grenades)scene.remove(g.m);grenades.length=0;
  for(const f of fighters.slice())if(f!==me)removeFighter(f);
  me.kills=me.deaths=0;me.alive=false;me.model.g.visible=false;me.cloneT=0;me.skillCd=0;if(me.clones)for(const c of me.clones)c.g.visible=false;
  time=0;$('feed').textContent='';cache.board='';$('board').textContent='';
  Object.assign(W,{n:0,left:0,timer:0,pause:2.5});
}
function startMode(m){
  if(mode==='mp'&&m!=='mp')netClose();
  clearInput();resetCommon();mode=m;paused=false;
  me.name=S.name;
  if(m==='training'){buildArena();me.id='me'}
  else{buildTower();
    if(m==='mp'){me.color=pick(BOTCOL);me.model.armor.color.setHex(me.color)}
    if(m==='dm'){me.id='me';matchT=360;const n=+S.bots||5;for(let i=0;i<n;i++){const b=addBot(i);spawnFighter(b,pickSpawn(b))}}
  }
  $('board').style.display=m==='training'?'none':'';
  openLoad('start');
}
function respawnMe(){
  me.prim=S.prim;
  spawnFighter(me,mapName==='arena'?{x:0,y:0,z:0}:pickSpawn(me));me.yaw=mapName==='arena'?0:me.yaw;
  hideAll();paused=false;last=performance.now();lockMouse();
}
let loadTimer=null;
function openLoad(kind){
  clearInput();unlock();
  $('loadTitle').textContent=kind==='dead'?'Você foi eliminado':'Escolha sua arma';
  $('loadSub').textContent=kind==='dead'?(killer?'Por '+(killer.name||'?')+(killHead?' · tiro na cabeça':''):''):(mode==='mp'?'Sala '+NET.code+' · passe o código para seus amigos':'');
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
  buildArena();show('menu');
}
function endMatch(){
  if(mode!=='dm')return;paused=true;clearInput();unlock();
  const list=fighters.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
  $('endTitle').textContent=list[0]===me?'Você venceu!':(list[0].name+' venceu');
  const t=document.createElement('table');t.className='res';
  list.forEach((f,i)=>{const r=t.insertRow();if(f===me)r.className='me';r.insertCell().textContent=(i+1)+'. '+(f===me?'Você':f.name);r.insertCell().textContent=f.kills+' abates · '+f.deaths+' mortes'});
  $('endBody').textContent='';$('endBody').append(t);show('end');
}
function gameOver(){
  paused=true;clearInput();unlock();
  $('endTitle').textContent='Você caiu!';
  const p=document.createElement('p');p.textContent='Onda '+W.n+' · '+me.kills+' abates · '+fmt(time);
  $('endBody').textContent='';$('endBody').append(p);setTimeout(()=>show('end'),900);
}
function openCfg(){if(mode&&mode!=='mp')paused=true;clearInput();unlock();syncCfg();show('cfg');$('cfgMenu').style.display=mode?'':'none'}
function closeCfg(){if(!mode){show('menu');return}if(!me.alive&&mode!=='training'){openLoad(me.deaths?'dead':'start');return}hideAll();paused=false;last=performance.now();lockMouse()}
function openMP(){show('mp');mpStatus('')}
function goFull(){try{const el=document.documentElement,r=(el.requestFullscreen||el.webkitRequestFullscreen||function(){}).call(el);if(r&&r.catch)r.catch(()=>{})}catch(e){}
  try{const r=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');if(r&&r.catch)r.catch(()=>{})}catch(e){}}
const startGesture=()=>{initAudio();if(isTouch)goFull()};
$('pname').value=S.name;
$('pname').addEventListener('input',e=>{S.name=e.target.value.trim().slice(0,14)||'Jogador';me.name=S.name;save()});
$('botN').value=String(S.bots);$('botN').addEventListener('change',e=>{S.bots=+e.target.value;save()});
$('mTrain').addEventListener('click',()=>{startGesture();startMode('training')});
$('mDM').addEventListener('click',()=>{startGesture();startMode('dm')});
$('mMP').addEventListener('click',()=>{startGesture();openMP()});
$('mCfg').addEventListener('click',openCfg);
$('mpBack').addEventListener('click',()=>{netClose();show('menu')});
$('mpHost').addEventListener('click',()=>{initAudio();netHost(0)});
$('mpJoin').addEventListener('click',()=>{initAudio();netJoin($('mpCode').value)});
$('mpCode').addEventListener('keydown',e=>{if(e.key==='Enter')netJoin($('mpCode').value)});
$('loadGo').addEventListener('click',()=>{initAudio();if(!me.alive)respawnMe();else{hideAll();paused=false;lockMouse()}});
$('loadMenu').addEventListener('click',toMenu);
$('endAgain').addEventListener('click',()=>startMode(mode||'training'));
$('endMenu').addEventListener('click',toMenu);
$('gear').addEventListener('click',openCfg);
$('cfgBack').addEventListener('click',closeCfg);
$('cfgMenu').addEventListener('click',toMenu);
$('cfgFull').addEventListener('click',goFull);
$('cfgReset').addEventListener('click',()=>{Object.assign(S,{sens:1,size:1,alpha:.8,invert:false,layout:copyL()});save();syncCfg();applyLayout()});
$('cfgEdit').addEventListener('click',()=>{editing=true;document.body.classList.add('editing');$('cfg').classList.remove('show')});
$('editDone').addEventListener('click',()=>{editing=false;document.body.classList.remove('editing');save();applyLayout();show('cfg')});
$('editReset').addEventListener('click',()=>{S.layout=copyL();applyLayout()});
function syncCfg(){
  $('sSens').value=S.sens;$('sSize').value=S.size;$('sAlpha').value=S.alpha;$('sInv').checked=S.invert;$('sSnd').checked=S.sound;$('sQ').value=S.quality;
  $('oSens').textContent=(+S.sens).toFixed(2);$('oSize').textContent=Math.round(S.size*100)+'%';$('oAlpha').textContent=Math.round(S.alpha*100)+'%';
}
for(const [id,k] of [['sSens','sens'],['sSize','size'],['sAlpha','alpha']])$(id).addEventListener('input',e=>{S[k]=+e.target.value;save();syncCfg();applyLayout()});
$('sInv').addEventListener('change',e=>{S.invert=e.target.checked;save()});
$('sSnd').addEventListener('change',e=>{S.sound=e.target.checked;save()});
$('sQ').addEventListener('change',e=>{S.quality=e.target.value;save();resize()});
const overlayOpen=()=>OVS.some(o=>$(o).classList.contains('show'));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode&&!overlayOpen())openCfg()});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode&&!isTouch&&!overlayOpen()&&me.alive)openCfg()});

/* =================== entrada =================== */
const ptr=new Map();
const canPlay=()=>mode&&!paused&&me.alive&&!overlayOpen();
function look(dx,dy,k){const z=me.zoom?fov/66:1;me.yaw-=dx*k*S.sens*z;me.pitch=clamp(me.pitch-(S.invert?-dy:dy)*k*S.sens*z,-1.05,1.1)}
function toggleZoom(){if(me.prim==='sniper'&&me.cur==='prim'&&me.reload<=0){me.zoom=!me.zoom;sfx.zoom()}}
function act(a,down){
  if(a==='fire')press.fire=down;else if(a==='fly')press.fly=down;
  else if(down&&canPlay()){if(a==='jump'){if(me.ground){me.vy=9.5;me.ground=false}}else if(a==='reload')startReload(me);else if(a==='swap')swapWeapon(me);else if(a==='grenade')throwGrenade(me);else if(a==='skill')useSkill(me);else if(a==='scope')toggleZoom()}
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
addEventListener('pointermove',e=>{
  const p=ptr.get(e.pointerId);if(!p)return;
  if(p.kind==='look'||(p.kind==='btn'&&p.id==='fire')){look(e.clientX-p.x,e.clientY-p.y,.0058);p.x=e.clientX;p.y=e.clientY}
  else if(p.kind==='stick')setStick(p,e.clientX,e.clientY);
  else if(p.kind==='drag'){const x=clamp(e.clientX/innerWidth,.03,.97),y=clamp(e.clientY/innerHeight,.05,.95);S.layout[p.id]=[x,y];p.el.style.left=x*innerWidth+'px';p.el.style.top=y*innerHeight+'px'}
});
function endPtr(e){const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);
  if(p.kind==='stick'){stick.x=stick.y=0;$('knob').style.transform=''}
  else if(p.kind==='btn'){p.el.classList.remove('on');act(p.id,false)}
  else if(p.kind==='drag')save();
}
addEventListener('pointerup',endPtr);addEventListener('pointercancel',endPtr);
document.addEventListener('mousemove',e=>{if(document.pointerLockElement&&canPlay())look(e.movementX,e.movementY,.0024)});
document.addEventListener('mousedown',e=>{if(document.pointerLockElement&&canPlay()){if(e.button===0)press.fire=true;else if(e.button===2){if(me.prim==='sniper'&&me.cur==='prim')toggleZoom();else throwGrenade(me)}}});
document.addEventListener('mouseup',e=>{if(e.button===0)press.fire=false});
document.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||!canPlay())return;
  keys.add(e.code);if(e.repeat)return;
  const map={Space:'jump',KeyR:'reload',KeyQ:'swap',KeyG:'grenade',KeyE:'skill',KeyZ:'scope'};
  if(map[e.code]){e.preventDefault();act(map[e.code],true)}
  if(e.code==='Digit1'&&me.cur!=='prim')swapWeapon(me);if(e.code==='Digit2'&&me.cur!=='sword')swapWeapon(me);
});
addEventListener('keyup',e=>keys.delete(e.code));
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
resize();buildArena();syncCfg();show('menu');requestAnimationFrame(loop);
window.__game={get mode(){return mode},me,fighters,get nav(){return NAV},SPAWNS:()=>SPAWNS,boxes:()=>boxes,groundAt,startMode,WEAP,NET};
}
