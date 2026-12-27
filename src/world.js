'use strict';
// 시드 하나로 모든 플레이어가 똑같은 병동을 만든다
const T=3,W=17,D=13,H=2.9;
function RNG(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const NOTES=[
'근무 일지 — 11월 3일\n\n복도에서 뛰지 말 것.\n그것은 앞을 잘 못 본다.\n대신 아주 잘 듣는다.',
'근무 일지 — 11월 9일\n\n불빛이 깜빡이면 가까이 있다는 뜻이다.\n손전등을 끄고, 앉아서, 숨을 참아라.',
'환자 메모\n\n간호사 선생님이 매일 밤 침대 수를 센다.\n오늘은 하나가 남는다고 했다.\n내 침대를 보고 있었다.',
'근무 일지 — 11월 14일\n\n사물함은 안전하다.\n들어가는 걸 들키지만 않는다면.',
'벽에서 떼어낸 쪽지\n\n마네킹에게서 눈을 떼지 마.\n한 명씩 볼 때마다 자리가 달라.',
'마지막 일지\n\n열쇠를 전부 모으면 그것도 안다.\n그때부터는 숨지 말고 뛰어라.'];
function genMap(seed,nKeys){
  const R=RNG(seed),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),shuf=a=>{for(let i=a.length-1;i>0;i--){const j=ri(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
  const room=Array.from({length:W},()=>Array(D).fill(0)),rooms=[null];
  const add=(x,y,w,h)=>{const r={id:rooms.length,x,y,w,h};rooms.push(r);for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)room[i][j]=r.id;return r};
  const split=(x,y,w,h)=>{
    if(w<=4&&h<=3&&(w*h<=6||(w<4&&R()<.6))){add(x,y,w,h);return}
    if(w>=h&&w>=4){const c=w===4?2:ri(2,w-2);split(x,y,c,h);split(x+c,y,w-c,h)}
    else if(h>=4){const c=ri(2,h-2);split(x,y,w,c);split(x,y+c,w,h-c)}
    else add(x,y,w,h)};
  split(0,0,4,3);split(5,0,7,3);split(13,0,4,3);split(0,4,4,5);split(5,4,7,5);split(13,4,4,5);split(0,10,4,3);split(13,10,4,3);
  split(5,10,2,3);const lobby=add(7,10,3,3);split(10,10,2,3);
  // 벽: V[x][y]는 (x-1,y)|(x,y), Z[x][y]는 (x,y-1)|(x,y).  0 열림, 1 벽, 2 문
  const at=(x,y)=>x<0||y<0||x>=W||y>=D?-1:room[x][y];
  const V=[],Z=[],pairs={};
  for(let x=0;x<=W;x++){V[x]=[];for(let y=0;y<D;y++){const a=at(x-1,y),b=at(x,y);V[x][y]=a===b?0:1;if(a!==b&&a>=0&&b>=0)(pairs[Math.min(a,b)+'_'+Math.max(a,b)]??=[]).push([0,x,y])}}
  for(let x=0;x<W;x++){Z[x]=[];for(let y=0;y<=D;y++){const a=at(x,y-1),b=at(x,y);Z[x][y]=a===b?0:1;if(a!==b&&a>=0&&b>=0)(pairs[Math.min(a,b)+'_'+Math.max(a,b)]??=[]).push([1,x,y])}}
  const doors=[],par=rooms.map((_,i)=>i),find=a=>par[a]===a?a:par[a]=find(par[a]);
  const mk=(e,a,b)=>{const [o,x,y]=e;(o?Z:V)[x][y]=2;doors.push({id:doors.length,o,tx:x,ty:y,x:o?(x+.5)*T:x*T,z:o?y*T:(y+.5)*T,a,b,open:false,ang:0})};
  const ks=shuf(Object.keys(pairs)),ord=[...ks.filter(k=>k.startsWith('0_')),...ks.filter(k=>!k.startsWith('0_'))];
  for(const k of ord){const [a,b]=k.split('_').map(Number),es=shuf(pairs[k].slice());
    if(find(a)!==find(b)){par[find(a)]=find(b);mk(es[0],a,b)}
    else if(b!==lobby.id&&a!==lobby.id&&R()<.4)mk(es[0],a,b);
    if(a===0&&b!==lobby.id&&es.length>3&&R()<.6)mk(es.find(e=>Math.abs(e[1]-es[0][1])+Math.abs(e[2]-es[0][2])>1)||es[1],a,b)}
  // 벽 충돌 상자
  const boxes=[],w2=.1;const B=(x0,z0,x1,z1,o)=>{const b=Object.assign({x0,z0,x1,z1,tall:true},o);boxes.push(b);return b};
  const segs=[];
  const wall=(o,x,y,v)=>{const cx=o?(x+.5)*T:x*T,cz=o?y*T:(y+.5)*T;
    if(v===1){segs.push({o,x:cx,z:cz,l:T,k:0});o?B(cx-T/2,cz-w2,cx+T/2,cz+w2):B(cx-w2,cz-T/2,cx+w2,cz+T/2)}
    else if(v===2){for(const s of[-1,1]){const c=s*1.05;segs.push({o,x:cx+(o?c:0),z:cz+(o?0:c),l:.9,k:1});o?B(cx+c-.45,cz-w2,cx+c+.45,cz+w2):B(cx-w2,cz+c-.45,cx+w2,cz+c+.45)}segs.push({o,x:cx,z:cz,l:1.2,k:2})}};
  for(let x=0;x<=W;x++)for(let y=0;y<D;y++)wall(0,x,y,V[x][y]);
  for(let x=0;x<W;x++)for(let y=0;y<=D;y++)wall(1,x,y,Z[x][y]);
  for(const d of doors)d.box=d.o?B(d.x-.6,d.z-.06,d.x+.6,d.z+.06,{door:d}):B(d.x-.06,d.z-.6,d.x+.06,d.z+.6,{door:d});
  // 가구: 문이 없는 벽에만 붙이므로 타일 중앙 통로는 항상 비어 있다
  const DEF={bed:[2,.95,.62,0],desk:[1.4,.7,.78,1],cabinet:[1,.5,1.0,1],shelf:[1.4,.45,1.9,0],locker:[.85,.6,2.05,0],cart:[.8,.5,.85,1],chair:[.5,.5,.47,0]};
  const SET=[['bed','bed','bed','cabinet','cart'],['desk','desk','cabinet','chair','shelf','locker'],['shelf','shelf','cabinet','locker','cart']];
  const furn=[],lockers=[],conts=[];
  const put=(k,x,y,d)=>{const [w,dp,h,s]=DEF[k],cx=(x+.5)*T+d[0]*(1.38-dp/2),cz=(y+.5)*T+d[1]*(1.38-dp/2);
    const f={k,x:cx,z:cz,fx:-d[0],fz:-d[1],h,w,dp,room:room[x][y],tx:x,ty:y,rot:Math.atan2(-d[0],-d[1])},hx=(d[0]?dp:w)/2,hz=(d[0]?w:dp)/2;
    f.box=B(cx-hx,cz-hz,cx+hx,cz+hz,{tall:h>1.5,furn:true});furn.push(f);
    if(k==='locker'){f.id=lockers.length;lockers.push(f)}if(s){f.id=conts.length;f.open=false;f.has=null;conts.push(f)}return f};
  const sides=(x,y)=>[[[-1,0],V[x][y]],[[1,0],V[x+1][y]],[[0,-1],Z[x][y]],[[0,1],Z[x][y+1]]].filter(s=>s[1]===1).map(s=>s[0]);
  const manne=[];
  for(const r of rooms){if(!r||r===lobby)continue;r.type=ri(0,2);
    for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.h;y++){const s=sides(x,y);if(!s.length||R()>.8){if(R()<.35)manne.push({x:(x+.5)*T+.5,z:(y+.5)*T+.5,room:r.id});continue}
      const set=SET[r.type];put(set[ri(0,set.length-1)],x,y,s[ri(0,s.length-1)])}}
  for(let x=0;x<W;x++)for(let y=0;y<D;y++)if(!room[x][y]&&R()<.13){const s=sides(x,y);if(s.length)put(R()<.75?'locker':'chair',x,y,s[0])}
  shuf(manne);manne.length=Math.min(manne.length,4);
  // 아이템
  const items=[],topOf=f=>({x:f.x+f.fx*.05,y:f.h+.04,z:f.z+f.fz*.05});
  const free=furn.filter(f=>f.k!=='locker'&&f.k!=='shelf'&&f.room!==0);shuf(free);const used=new Set();
  const floorIn=r=>({x:(r.x+ri(0,r.w-1)+.5)*T+(R()-.5)*.8,y:.05,z:(r.y+ri(0,r.h-1)+.5)*T+(R()-.5)*.8});
  const place=(k,r,hide,n)=>{const c=hide&&conts.find(c=>c.room===r.id&&!c.has);const it={id:items.length,k,taken:false,n};items.push(it);
    if(c){c.has=it.id;it.in=c.id;it.x=c.x;it.z=c.z;it.y=c.h;return}
    const f=free.find(f=>f.room===r.id&&!used.has(f));if(f){used.add(f);Object.assign(it,topOf(f))}else Object.assign(it,floorIn(r))};
  const pool=()=>shuf(rooms.filter(r=>r&&r!==lobby));let q=pool();
  const next=()=>{if(!q.length)q=pool();return q.pop()};
  for(let i=0;i<nKeys;i++)place('key',next(),R()<.6);
  for(let i=0;i<7;i++)place('bat',next(),R()<.5);
  for(let i=0;i<4;i++)place('pill',next(),R()<.5);
  for(let i=0;i<NOTES.length;i++)place('note',next(),false,i);
  for(const c of conts)if(c.has===null&&R()<.16)c.scare=true;
  const lamps=[];const L=(x,y,p)=>lamps.push({x:(x+.5)*T,z:(y+.5)*T,mode:R()<p?(R()<.55?1:2):0,out:0,v:0,s:R()*99});
  for(let x=0;x<W;x+=2){L(x,3,.42);L(x,9,.42)}for(const y of[1,6,11]){L(4,y,.42);L(12,y,.42)}
  for(const r of rooms)if(r)L(r.x+(r.w>>1),r.y+(r.h>>1),r===lobby?1:.25);
  return{seed,room,rooms,lobby,V,Z,doors,segs,boxes,furn,lockers,conts,items,lamps,manne,exit:{x:8.5*T,z:13*T,open:false},start:{x:8.5*T,z:11.6*T},nKeys};
}
// 선분이 상자에 막히는지. r만큼 부풀려 검사
function segHit(x0,z0,x1,z1,b,r){let a=0,c=1;const dx=x1-x0,dz=z1-z0;
  for(const [p,d,l,h] of[[x0,dx,b.x0-r,b.x1+r],[z0,dz,b.z0-r,b.z1+r]]){if(Math.abs(d)<1e-9){if(p<l||p>h)return false}else{let t=(l-p)/d,u=(h-p)/d;if(t>u)[t,u]=[u,t];a=Math.max(a,t);c=Math.min(c,u);if(a>c)return false}}return true}
const los=(m,x0,z0,x1,z1)=>!m.boxes.some(b=>b.tall&&!(b.door&&b.door.open)&&!b.lockerSkip&&segHit(x0,z0,x1,z1,b,0));
const clearLine=(m,x0,z0,x1,z1,r)=>!m.boxes.some(b=>!b.door&&segHit(x0,z0,x1,z1,b,r));
const tile=(x,z)=>[Math.max(0,Math.min(W-1,Math.floor(x/T))),Math.max(0,Math.min(D-1,Math.floor(z/T)))];
function pathTo(m,ax,az,bx,bz){const [sx,sy]=tile(ax,az),[ex,ey]=tile(bx,bz),from=new Int16Array(W*D).fill(-1),q=[sx+sy*W];from[q[0]]=q[0];
  for(let i=0;i<q.length;i++){const c=q[i],x=c%W,y=(c/W)|0;if(x===ex&&y===ey)break;
    const go=(nx,ny,e)=>{const n=nx+ny*W;if(e!==1&&from[n]<0){from[n]=c;q.push(n)}};
    if(x>0)go(x-1,y,m.V[x][y]);if(x<W-1)go(x+1,y,m.V[x+1][y]);if(y>0)go(x,y-1,m.Z[x][y]);if(y<D-1)go(x,y+1,m.Z[x][y+1])}
  const p=[];let c=ex+ey*W;while(from[c]!==c){if(from[c]<0)return[];p.push(c);c=from[c]}p.push(c);return p.reverse().map(c=>({x:(c%W+.5)*T,z:((c/W|0)+.5)*T}))}

// ───────── 그래픽 ─────────
const Tex=(()=>{
  const mk=(w,h,f,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');f(g,w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t};
  const r=Math.random;
  const grime=(g,w,h,n,c)=>{for(let i=0;i<n;i++){const x=r()*w,y=r()*h,s=10+r()*w*.2,q=g.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,c+(r()*.3)+')');q.addColorStop(1,c+'0)');g.fillStyle=q;g.fillRect(x-s,y-s,s*2,s*2)}};
  const speck=(g,w,h,n)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${r()<.5?'0,0,0':'255,250,220'},${r()*.09})`;g.fillRect(r()*w,r()*h,1+r()*3,1+r()*3)}};
  const drips=(g,w,y,n,c)=>{for(let i=0;i<n;i++){const x=r()*w,l=30+r()*200,q=g.createLinearGradient(0,y,0,y+l);q.addColorStop(0,c+(.15+r()*.4)+')');q.addColorStop(1,c+'0)');g.fillStyle=q;g.fillRect(x,y,2+r()*7,l)}};
  return{
  wall:mk(512,512,(g,w,h)=>{g.fillStyle='#a8a48f';g.fillRect(0,0,w,h);g.fillStyle='#4d6b62';g.fillRect(0,h*.52,w,h);g.fillStyle='#2f403a';g.fillRect(0,h*.515,w,7);g.fillStyle='#28302c';g.fillRect(0,h*.95,w,h);
    grime(g,w,h,26,'rgba(42,34,18,');drips(g,w,0,24,'rgba(40,30,14,');speck(g,w,h,5000);
    for(let i=0;i<7;i++){g.fillStyle=r()<.5?'#8b8672':'#6e6a5c';g.beginPath();const x=r()*w,y=r()*h*.9;for(let a=0;a<6.3;a+=.5){const s=6+r()*24;g.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s)}g.fill()}
    g.strokeStyle='#1d1a14aa';for(let i=0;i<4;i++){g.beginPath();let x=r()*w,y=r()*h;g.moveTo(x,y);for(let j=0;j<11;j++){x+=(r()-.5)*36;y+=r()*24;g.lineTo(x,y)}g.stroke()}}),
  floor:mk(512,512,(g,w,h)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=(i+j)%2?108:78;const k=v+r()*16;g.fillStyle=`rgb(${k},${k*.98|0},${k*.86|0})`;g.fillRect(i*128,j*128,128,128);g.strokeStyle='#1a1813';g.lineWidth=3;g.strokeRect(i*128,j*128,128,128)}grime(g,w,h,34,'rgba(22,16,8,');speck(g,w,h,5000)},W*T/4,D*T/4),
  ceil:mk(256,256,(g,w,h)=>{g.fillStyle='#77756a';g.fillRect(0,0,w,h);g.strokeStyle='#33322c';g.lineWidth=5;g.strokeRect(0,0,w,h);grime(g,w,h,10,'rgba(50,34,12,');speck(g,w,h,2200)},W*T/1.5,D*T/1.5),
  door:mk(256,512,(g,w,h)=>{g.fillStyle='#5b5240';g.fillRect(0,0,w,h);g.fillStyle='#161a19';g.fillRect(w*.32,h*.14,w*.36,h*.24);g.strokeStyle='#2c261c';g.lineWidth=8;g.strokeRect(0,0,w,h);g.strokeRect(w*.32,h*.14,w*.36,h*.24);g.fillStyle='#6d6b62';g.fillRect(0,h*.86,w,h*.14);grime(g,w,h,16,'rgba(24,14,4,');drips(g,w,h*.38,9,'rgba(60,8,4,');speck(g,w,h,1800)}),
  metal:mk(256,256,(g,w,h)=>{g.fillStyle='#7d8580';g.fillRect(0,0,w,h);grime(g,w,h,16,'rgba(74,38,14,');drips(g,w,0,12,'rgba(70,34,12,');speck(g,w,h,1800)}),
  wood:mk(256,256,(g,w,h)=>{g.fillStyle='#5c4630';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){g.fillStyle=`rgba(20,12,4,${r()*.25})`;g.fillRect(0,r()*h,w,1+r()*4)}grime(g,w,h,8,'rgba(10,6,2,')}),
  cloth:mk(256,256,(g,w,h)=>{g.fillStyle='#a39f8c';g.fillRect(0,0,w,h);grime(g,w,h,18,'rgba(72,52,24,');grime(g,w,h,5,'rgba(86,10,4,');speck(g,w,h,2000)}),
  gown:mk(256,512,(g,w,h)=>{g.fillStyle='#97968a';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=20){g.fillStyle='rgba(50,48,44,.14)';g.fillRect(x+r()*8,0,5,h)}grime(g,w,h,20,'rgba(46,34,20,');grime(g,w,h,10,'rgba(82,6,3,');drips(g,w,0,26,'rgba(76,4,2,');drips(g,w,h*.4,20,'rgba(60,4,2,')}),
  face:v=>mk(512,512,(g,w,h)=>{const c=w/2;g.fillStyle=v?'#8f8b80':'#b0a798';g.fillRect(0,0,w,h);grime(g,w,h,34,'rgba(52,40,42,');
    g.lineWidth=1.4;for(let i=0;i<42;i++){g.strokeStyle=`rgba(${r()<.5?'52,38,72':'92,22,20'},.38)`;g.beginPath();let x=c+(r()-.5)*380,y=r()*h;g.moveTo(x,y);for(let j=0;j<8;j++){x+=(r()-.5)*32;y+=(r()-.4)*28;g.lineTo(x,y)}g.stroke()}
    for(const s of[-1,1]){const x=c+s*92,y=212;let q=g.createRadialGradient(x,y,14,x,y,98);q.addColorStop(0,'#000');q.addColorStop(.55,'#0a0202f5');q.addColorStop(1,'#2a0a0800');g.fillStyle=q;g.beginPath();g.ellipse(x,y+6,88,98,s*.25,0,7);g.fill();
      g.fillStyle='#d9d4c4';g.beginPath();g.arc(x-s*4,y,v?9:17,0,7);g.fill();if(!v){g.fillStyle='#000';g.beginPath();g.arc(x-s*4,y,5,0,7);g.fill()}
      const e=g.createLinearGradient(0,y,0,470);e.addColorStop(0,'#120102');e.addColorStop(1,'#30030200');g.strokeStyle=e;for(let i=0;i<6;i++){g.lineWidth=3+r()*7;g.beginPath();const a=x+(r()-.5)*66;g.moveTo(a,y+36);g.lineTo(a+(r()-.5)*14,y+130+r()*130);g.stroke()}}
    g.fillStyle='#120606';g.beginPath();g.ellipse(c-12,300,6,14,.2,0,7);g.ellipse(c+12,300,6,14,-.2,0,7);g.fill();
    const mw=v?66:112,mh=v?82:62,my=400;let q=g.createRadialGradient(c,my,20,c,my,mw*1.5);q.addColorStop(0,'#1c0202');q.addColorStop(1,'#1c020200');g.fillStyle=q;g.fillRect(c-190,280,380,232);
    g.fillStyle='#050000';g.beginPath();g.ellipse(c,my,mw,mh,0,0,7);g.fill();
    if(!v)for(const s of[-1,1])for(let i=-7;i<=7;i++){const x=c+i*14,yy=my+s*mh*Math.sqrt(Math.max(0,1-(i*14/mw)**2));g.fillStyle=['#a89a72','#8c7d54','#b8ab86'][(i+9)%3];g.beginPath();g.moveTo(x-6,yy);g.lineTo(x+6,yy);g.lineTo(x+(r()-.5)*5,yy-s*(20+r()*20));g.fill()}}),
  sign:s=>mk(128,64,(g)=>{g.fillStyle='#c8c4ae';g.fillRect(0,0,128,64);g.fillStyle='#26352f';g.font='bold 44px sans-serif';g.textAlign='center';g.fillText(s,64,48)})
}})();
const Mat=(()=>{const P=(t,o)=>new THREE.MeshPhongMaterial(Object.assign({map:t,bumpMap:t,bumpScale:.02,shininess:12,specular:0x0b0b0b},o));
  return{wall:P(Tex.wall),floor:P(Tex.floor,{shininess:60,specular:0x26261f}),ceil:P(Tex.ceil),door:P(Tex.door),metal:P(Tex.metal,{color:0x8c8c88,shininess:34,specular:0x0c0c0c}),wood:P(Tex.wood),cloth:P(Tex.cloth),
  gown:P(Tex.gown,{side:2,color:0x8d8a80,specular:0x030303}),skin:P(Tex.cloth,{color:0x847c74,shininess:26,specular:0x080808}),hair:new THREE.MeshPhongMaterial({color:0x030304,shininess:30,specular:0x050505,side:2}),dark:new THREE.MeshPhongMaterial({color:0x101111}),
  plaster:new THREE.MeshPhongMaterial({color:0x8f8a80,shininess:20,specular:0x0c0c0c}),brass:new THREE.MeshPhongMaterial({color:0xc99a33,emissive:0x4a3205,specular:0xffe9a0,shininess:80}),
  red:new THREE.MeshPhongMaterial({color:0xa81c14,emissive:0x300402}),green:new THREE.MeshPhongMaterial({color:0x49684a,emissive:0x0c1a0c}),paper:new THREE.MeshPhongMaterial({color:0xd8cfae,emissive:0x1f1c12}),pill:new THREE.MeshPhongMaterial({color:0xd9d9d0,emissive:0x1c1c1a})}})();
const box=(w,h,d,m,x=0,y=0,z=0)=>{const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;return a};
const cyl=(a,b,h,m,x=0,y=0,z=0,n=8,open=false)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(a,b,h,n,1,open),m);c.position.set(x,y,z);c.castShadow=true;return c};
class Baker{ // 움직이지 않는 물체를 재질별로 한 덩어리로 합친다
  constructor(){this.m=new Map()}
  add(o){o.updateMatrixWorld(true);o.traverse(c=>{if(!c.isMesh)return;const g=c.geometry.toNonIndexed();g.applyMatrix4(c.matrixWorld);if(!this.m.has(c.material))this.m.set(c.material,[]);this.m.get(c.material).push(g);c.geometry.dispose()})}
  done(root){for(const [mat,gs] of this.m){const g=new THREE.BufferGeometry();for(const [k,n] of[['position',3],['normal',3],['uv',2]]){let l=0;for(const q of gs)l+=q.attributes[k].array.length;const a=new Float32Array(l);l=0;for(const q of gs){a.set(q.attributes[k].array,l);l+=q.attributes[k].array.length}g.setAttribute(k,new THREE.BufferAttribute(a,n))}
    const s=new THREE.Mesh(g,mat);s.castShadow=s.receiveShadow=true;root.add(s)}}
}
function furnMesh(f){const g=new THREE.Group(),{w,dp:d,h}=f,M=Mat;
  if(f.k==='bed'){g.add(box(w,.08,d,M.metal,0,.36,0),box(w-.1,.18,d-.06,M.cloth,0,.49,0),box(.42,.1,d*.7,M.cloth,-w/2+.32,.62,0),box(.05,.95,d,M.metal,-w/2,.5,0),box(.05,.75,d,M.metal,w/2,.4,0),box(1.1,.34,.02,M.cloth,.3,.42,d/2-.01))}
  if(f.k==='desk'){g.add(box(w,.05,d,M.wood,0,h-.025,0),box(.05,h,d,M.wood,-w/2+.03,h/2,0),box(.05,h,d,M.wood,w/2-.03,h/2,0),box(w,.45,.03,M.wood,0,.5,-d/2+.03))}
  if(f.k==='cabinet'||f.k==='cart'){g.add(box(w,h,d-.03,M.metal,0,h/2,-.015))}
  if(f.k==='shelf'){for(const y of[.1,.7,1.3,1.88])g.add(box(w,.04,d,M.wood,0,y,0));g.add(box(.05,h,d,M.wood,-w/2,h/2,0),box(.05,h,d,M.wood,w/2,h/2,0),box(w,h,.02,M.wood,0,h/2,-d/2));let s=f.x*13.7;for(const y of[.12,.72,1.32])for(let i=0;i<3;i++){s=Math.sin(s*91.7)*43;const u=Math.abs(s%1);if(u>.35)g.add(box(.16+u*.16,.2+u*.2,.24,u>.7?M.cloth:M.metal,-.45+i*.45,y+.1+u*.1,0))}}
  if(f.k==='locker'){g.add(box(w,h,d,M.metal,0,h/2,0),box(.02,h-.1,.01,M.dark,0,h/2,d/2+.004));for(const s of[-1,1])for(let i=0;i<5;i++)g.add(box(.24,.018,.012,M.dark,s*.21,1.75-i*.06,d/2+.004))}
  if(f.k==='chair'){g.add(box(.45,.05,.45,M.wood,0,.45,0),box(.45,.5,.04,M.wood,0,.75,-.2));for(const a of[-1,1])for(const b of[-1,1])g.add(box(.04,.45,.04,M.metal,a*.19,.22,b*.19))}
  g.position.set(f.x,0,f.z);g.rotation.y=f.rot;return g}
function itemMesh(k){const g=new THREE.Group(),M=Mat;
  if(k==='key'){const t=new THREE.Mesh(new THREE.TorusGeometry(.055,.014,6,14),M.brass);t.rotation.x=Math.PI/2;t.position.x=-.09;g.add(t,box(.17,.018,.02,M.brass,.04,0,0),box(.02,.018,.05,M.brass,.1,0,.03),box(.02,.018,.04,M.brass,.065,0,.025),box(.1,.01,.06,M.red,-.2,0,.02))}
  if(k==='bat')g.add(cyl(.035,.035,.13,M.green,0,.05,0),cyl(.035,.035,.13,M.green,.08,.05,0));
  if(k==='pill')g.add(cyl(.045,.045,.1,M.pill,0,.04,0,12),cyl(.048,.048,.03,M.red,0,.1,0,12));
  if(k==='note'){const p=box(.24,.008,.32,M.paper);p.rotation.y=.4;g.add(p)}
  g.traverse(o=>o.castShadow=false);return g}
function buildWorld(m){const root=new THREE.Group(),b=new Baker(),M=Mat;
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(W*T,D*T),M.floor);fl.rotation.x=-Math.PI/2;fl.position.set(W*T/2,0,D*T/2);fl.receiveShadow=true;root.add(fl);
  const ce=new THREE.Mesh(new THREE.PlaneGeometry(W*T,D*T),M.ceil);ce.rotation.x=Math.PI/2;ce.position.set(W*T/2,H,D*T/2);root.add(ce);
  for(const s of m.segs){const h=s.k===2?H-2.1:H,q=box(s.l,h,.2,M.wall,0,0,0);if(s.k){const uv=q.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*s.l/T+.1,s.k===2?.73+uv.getY(i)*.27:uv.getY(i))}
    q.position.set(s.x,s.k===2?2.1+h/2:H/2,s.z);if(!s.o)q.rotation.y=Math.PI/2;b.add(q)}
  for(let x=0;x<=W;x++)for(let y=0;y<=D;y++)if(m.V[x]?.[y]||m.V[x]?.[y-1]||m.Z[x]?.[y]||m.Z[x-1]?.[y]){const p=box(.24,H,.24,M.wall,x*T,H/2,y*T);const uv=p.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.08);b.add(p)}
  for(const d of m.doors){for(const s of[-1,1]){const p=box(.07,2.14,.26,M.dark,d.x+(d.o?s*.61:0),1.07,d.z+(d.o?0:s*.61));if(!d.o)p.rotation.y=Math.PI/2;b.add(p)}
    const g=new THREE.Group();g.position.set(d.x-(d.o?.58:0),0,d.z-(d.o?0:-.58));g.rotation.y=d.o?0:Math.PI/2;const leaf=box(1.16,2.08,.06,M.door,.58,1.04,0),k1=box(.12,.03,.14,M.metal,1.03,1.0,0);const pv=new THREE.Group();pv.add(leaf,k1);g.add(pv);root.add(g);d.mesh=pv;
    const r=d.b;if(d.a===0){const t=Tex.sign(r===m.lobby.id?'정문':'7'+String(r).padStart(2,'0')),mt=new THREE.MeshPhongMaterial({map:t});const c=m.rooms[r],into=d.o?(c.y*T>=d.z-.1?-1:1):(c.x*T>=d.x-.1?-1:1);
      const s=new THREE.Mesh(new THREE.PlaneGeometry(.4,.2),mt);s.position.set(d.x+(d.o?.95:into*.112),1.65,d.z+(d.o?into*.112:.95));s.rotation.y=d.o?(into>0?0:Math.PI):into*Math.PI/2;root.add(s)}}
  for(const f of m.furn){b.add(furnMesh(f));
    if(f.id!==undefined&&f.k!=='locker'){const dr=new THREE.Group();const dh=f.k==='desk'?.16:f.h*.34;dr.add(box(f.w*(f.k==='desk'?.5:.88),dh,.03,f.k==='desk'?M.wood:M.metal,0,0,0),box(.16,.025,.04,M.dark,0,0,.03),box(f.w*.44,dh*.6,f.dp*.7,M.dark,0,-.01,-f.dp*.36));dr.position.set(f.x+f.fx*(f.dp/2),f.h-dh/2-.07,f.z+f.fz*(f.dp/2));dr.rotation.y=f.rot;root.add(dr);f.mesh=dr;f.base=dr.position.clone()}}
  for(const l of m.lamps){const mt=new THREE.MeshBasicMaterial({color:0x222222});const t=box(1.2,.05,.2,mt,l.x,H-.08,l.z);t.castShadow=t.receiveShadow=false;b.add(box(1.3,.04,.32,M.metal,l.x,H-.03,l.z));root.add(t);l.mat=mt}
  for(const i of m.items){i.mesh=itemMesh(i.k);i.mesh.position.set(i.x,i.y,i.z);i.mesh.rotation.y=i.id*1.7;i.mesh.visible=i.in===undefined;root.add(i.mesh)}
  // 정문
  const e=m.exit;const eg=new THREE.Group();eg.position.set(e.x,0,e.z-.14);for(const s of[-1,1]){eg.add(box(1.02,2.3,.08,M.metal,s*.52,1.15,0),box(.06,.7,.07,M.dark,s*.12,1.1,-.06))}eg.add(box(2.3,.12,.14,M.dark,0,2.36,0));e.lights=[];
  for(let i=0;i<m.nKeys;i++){const mt=new THREE.MeshBasicMaterial({color:0xff2010});const q=box(.07,.07,.04,mt,((m.nKeys-1)/2-i)*.16,2.55,.0);eg.add(q);e.lights.push(mt)}
  root.add(eg);e.mesh=eg;e.glow=new THREE.Mesh(new THREE.PlaneGeometry(2.1,2.3),new THREE.MeshBasicMaterial({color:0xcfe4ff}));e.glow.position.set(e.x,1.15,e.z-.12);e.glow.rotation.y=Math.PI;e.glow.visible=false;root.add(e.glow);
  b.done(root);return root}
// 그것
function makeGhoul(v=0){const g=new THREE.Group(),M=Mat,body=new THREE.Group();g.add(body);
  const limb=(l1,l2,r1,hand)=>{const p=new THREE.Group();p.add(cyl(r1,r1*.75,l1,M.skin,0,-l1/2,0));const e=new THREE.Group();e.position.y=-l1;e.add(cyl(r1*.8,r1*.55,l2,M.skin,0,-l2/2,0));p.add(e);p.low=e;
    if(hand)for(let i=0;i<4;i++){const f=cyl(.013,.003,.3,M.skin,(i-1.5)*.026,-l2-.13,.02,5);f.rotation.z=(i-1.5)*.12;f.rotation.x=-.15;e.add(f)}else e.add(box(.09,.05,.24,M.skin,0,-l2,.07));return p};
  const lL=limb(.52,.5,.062),lR=limb(.52,.5,.062);lL.position.set(-.11,1.05,0);lR.position.set(.11,1.05,0);
  const pts=[[.34,.42],[.27,.7],[.2,1.0],[.17,1.2],[.21,1.45],[.2,1.6],[.07,1.7]].map(p=>new THREE.Vector2(p[0],p[1]));
  const gw=new THREE.Mesh(new THREE.LatheGeometry(pts,18),M.gown);const gp=gw.geometry.attributes.position;for(let i=0;i<gp.count;i++){const a=Math.atan2(gp.getZ(i),gp.getX(i)),y=gp.getY(i);if(y<.5)gp.setY(i,y+Math.abs(Math.sin(a*4.5))*.18);gp.setZ(i,gp.getZ(i)*.72)}gw.geometry.computeVertexNormals();gw.castShadow=true;
  const aL=limb(.52,.56,.043,1),aR=limb(.52,.56,.043,1);aL.position.set(-.23,1.55,0);aR.position.set(.23,1.55,0);
  const head=makeHead(v);head.position.set(0,1.86,.05);body.add(gw,aL,aR,head,cyl(.045,.055,.2,M.skin,0,1.72,.01));g.add(lL,lR);
  g.parts={lL,lR,aL,aR,head,body};return g}
function makeHead(v){const h=new THREE.Group(),geo=new THREE.SphereGeometry(1,40,32),p=geo.attributes.position,uv=geo.attributes.uv,b=(x,y,cx,cy,s)=>Math.exp(-((x-cx)**2+(y-cy)**2)/s);
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv.setXY(i,.5+x*.5,.5+y*.5);
    if(z>0){z-=(b(x,y,-.36,.17,.045)+b(x,y,.36,.17,.045))*.34;z-=b(x,y,0,-.56,.05)*.36;z+=b(x,y,0,-.08,.012)*.17;z+=(b(x,y,-.5,-.12,.03)+b(x,y,.5,-.12,.03))*.1}
    if(y<-.2)x*=1-(-y-.2)*.35;p.setXYZ(i,x*.125,y*.185,z*.135)}
  geo.computeVertexNormals();const t=Tex.face(v),f=new THREE.Mesh(geo,new THREE.MeshPhongMaterial({map:t,color:0xa8a29a,bumpMap:t,bumpScale:.004,shininess:30,specular:0x0e0c0a}));f.castShadow=true;h.add(f);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(1,20,14,0,Math.PI*2,0,1.5),Mat.hair);cap.scale.set(.139,.2,.152);cap.position.set(0,.03,-.014);cap.rotation.x=-.3;h.add(cap);
  for(let i=0;i<54;i++){const a=Math.PI*(-.2+1.4*(i/53)),l=.42+Math.random()*.34,s=new THREE.Mesh(new THREE.PlaneGeometry(.034,l,1,5),Mat.hair),q=s.geometry.attributes.position;for(let k=0;k<q.count;k++)q.setZ(k,Math.sin(q.getY(k)*7+i)*.012);s.position.set(Math.cos(a)*.127,.06-l/2+.03,.0-Math.sin(a)*.13);s.rotation.y=-a+Math.PI/2+Math.random()*.4;s.rotation.z=(Math.random()-.5)*.1;h.add(s)}
  for(const x of[-.1,-.085,-.07,-.03,.045,.075,.09,.102]){const l=.38,s=new THREE.Mesh(new THREE.PlaneGeometry(.006,l),Mat.hair);s.position.set(x,-.03,.138-Math.abs(x)*.3);s.rotation.z=(Math.random()-.5)*.14;h.add(s)}
  h.face=f;return h}
function makeHuman(col){const g=new THREE.Group(),m=new THREE.MeshPhongMaterial({color:col}),pants=new THREE.MeshPhongMaterial({color:0x24262b}),skin=new THREE.MeshPhongMaterial({color:0xb98d70});
  const L=(x,y,w,l,mt)=>{const p=new THREE.Group();p.position.set(x,y,0);p.add(cyl(w,w*.8,l,mt,0,-l/2,0));g.add(p);return p};
  const lL=L(-.1,.85,.085,.85,pants),lR=L(.1,.85,.085,.85,pants),aL=L(-.26,1.42,.06,.6,m),aR=L(.26,1.42,.06,.6,m);const t=cyl(.22,.18,.62,m,0,1.14,0,12);t.scale.z=.65;const hd=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),skin);hd.scale.y=1.2;hd.position.y=1.63;hd.castShadow=true;const hr=new THREE.Mesh(new THREE.SphereGeometry(.142,14,10,0,7,0,1.5),Mat.dark);hr.position.set(0,1.665,-.015);
  aR.rotation.x=-1.35;const fl=cyl(.03,.025,.2,Mat.dark,0,-.68,0);aR.add(fl);g.add(t,hd,hr);g.parts={lL,lR,aL,aR,head:hd};return g}
function makeManne(){const g=new THREE.Group(),m=Mat.plaster;const t=cyl(.2,.14,.6,m,0,1.2,0,12);t.scale.z=.65;const hd=new THREE.Mesh(new THREE.SphereGeometry(.12,20,16),m);hd.scale.y=1.3;hd.position.y=1.72;hd.castShadow=true;g.add(t,hd,cyl(.05,.05,.15,m,0,1.55,0),cyl(.08,.05,.9,m,-.09,.45,0),cyl(.08,.05,.9,m,.09,.45,0));
  for(const s of[-1,1]){const a=cyl(.045,.035,.66,m,s*.25,1.18,.03);a.rotation.z=s*.08;g.add(a)}g.head=hd;return g}
