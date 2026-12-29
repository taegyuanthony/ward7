'use strict';
(()=>{
const $=i=>document.getElementById(i),rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot,pick=a=>a[Math.floor(Math.random()*a.length)];
const angd=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d};
const COL=[0xb8862f,0x3d6f9e,0x9b3f4a,0x5c8a52],CSS=['#e0b050','#7db4e8','#e88a96','#9bd08c'];
const DIFF=[{n:'쉬움',ch:3.45,wa:1.3,see:11,key:-1,grace:55,life:3},{n:'보통',ch:3.95,wa:1.6,see:14,key:0,grace:40,life:2},{n:'악몽',ch:4.3,wa:2,see:17,key:2,grace:15,life:1}];
const opt=Object.assign({sens:1,vol:.8,bri:1,name:''},(()=>{try{return JSON.parse(localStorage.ward7||'{}')}catch{return{}}})());
const saveOpt=()=>{try{localStorage.ward7=JSON.stringify(opt)}catch{}};

// ───────── 렌더러 ─────────
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x010202,.105);scene.background=new THREE.Color(0x010101);
const cam=new THREE.PerspectiveCamera(74,1,.05,70);cam.rotation.order='YXZ';scene.add(cam);
scene.add(new THREE.HemisphereLight(0x52606a,0x1a1510,.13));
const torch=new THREE.SpotLight(0xffe9c4,2.3,24,.52,.75,1.6);torch.castShadow=true;torch.shadow.mapSize.set(matchMedia('(pointer:coarse)').matches?512:1024,matchMedia('(pointer:coarse)').matches?512:1024);torch.shadow.camera.near=.15;torch.shadow.bias=-.002;scene.add(torch,torch.target);
const pool=[0,1,2].map(()=>{const l=new THREE.PointLight(0xffffff,0,9,1.6);scene.add(l);return l});
const faceL=new THREE.PointLight(0xffd8c0,0,3,1.4);cam.add(faceL);faceL.position.set(.15,.35,-.1);
const RT=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
const pu={t:{value:RT.texture},k:{value:0},fear:{value:0},red:{value:0},stat:{value:0},bri:{value:1}};
const pscene=new THREE.Scene(),pcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
pscene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:pu,depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`varying vec2 u;uniform sampler2D t;uniform float k,fear,red,stat,bri;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 c=u-.5;float r=dot(c,c);vec2 q=.5+c*(1.+r*.09-.03);
q.x+=sin(q.y*9.+k*1.7)*.004*fear;q.y+=cos(q.x*8.+k*1.3)*.004*fear;
float b=step(.965-stat*.25,h(vec2(floor(q.y*70.),floor(k*18.))));q.x+=b*stat*(h(vec2(floor(k*30.),floor(q.y*70.)))-.5)*.09;
float a=(.0012+.006*fear+.008*stat)*(1.+r*5.);
vec3 o=vec3(texture2D(t,q+vec2(a,0.)).r,texture2D(t,q).g,texture2D(t,q-vec2(a,0.)).b);
float g=dot(o,vec3(.3,.5,.2));o=mix(o,vec3(g),.18+fear*.4);o*=bri;o=o/(1.+o*.35);
o=pow(max(o,0.),vec3(1./2.2));o*=1.-smoothstep(.12,.62-fear*.18,r)*(.85+fear*.15);
o+=(h(u*vec2(913.,517.)+fract(k))-.5)*(.045+.05*fear+.22*stat);o=mix(o,vec3(.42,0.,0.)*(.4+o),red);gl_FragColor=vec4(o,1.);}`})));
const TOUCH=matchMedia('(pointer:coarse)').matches||/[?&]touch/.test(location.search);if(TOUCH)document.documentElement.classList.add('touch');
function size(){const d=TOUCH?Math.min(devicePixelRatio||1,2):1,w=(innerWidth||1280)*d|0,h=(innerHeight||720)*d|0;R.setPixelRatio(1);R.setSize(w,h,false);const s=Math.min(1,(TOUCH?600:900)/h);RT.setSize(w*s|0,h*s|0);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();

// ───────── 상태 ─────────
let G=null,mode='title',me=0,isHost=true,peer=null,conns=new Map(),hostConn=null,roster=[],locked=false,now=0,lobbyDiff=1;
const keys={},SLOTS=6,stick={on:false,x:0,y:0,run:false};
function clearWorld(){if(!G)return;scene.remove(G.root);G.root.traverse(o=>{o.geometry?.dispose()});for(const p of G.pl)if(p.spot)scene.remove(p.spot,p.spot.target);for(const c of [...cam.children])if(c!==faceL)cam.remove(c);G=null}
function newGame(seed,diff,ps){clearWorld();const nk=cl(4+ps.length+DIFF[diff].key,4,9),m=genMap(seed,nk),root=buildWorld(m);scene.add(root);
  G={m,root,diff:DIFF[diff],t:0,put:0,rage:false,ended:false,pl:[],mon:{x:0,z:0,yaw:0,st:'sleep',tgt:-1,anim:0,sx:0,sz:0},
    L:{yaw:0,pitch:0,vx:0,vz:0,bat:100,sta:100,san:100,fl:true,cr:false,tired:false,h:1.62,bob:0,stepD:0,hold:0,holdT:null,lock:0,hid:-1,shake:0,stat:0,red:0,fear:0,heart:0,lives:DIFF[diff].life,catchT:0,spec:0,sel:0},
    dir:{next:14,big:-99,app:null,first:true},over:null};
  m.boxes.forEach(b=>{});
  const [fx,fz]=farTile(m,m.start.x,m.start.z);G.mon.x=fx;G.mon.z=fz;
  G.mon.g=makeGhoul(0);G.mon.g.visible=false;root.add(G.mon.g);G.gh=makeGhoul(1);G.gh.visible=false;root.add(G.gh);
  G.head=makeHead(0);G.head.visible=false;G.head.scale.setScalar(1);cam.add(G.head);
  for(const q of m.manne){q.g=makeManne();q.g.position.set(q.x,0,q.z);q.yaw=rnd(0,6);q.g.rotation.y=q.yaw;q.moved=0;root.add(q.g)}
  ps.forEach((p,i)=>{const o={id:p.id,name:p.name,ci:i,x:m.start.x+(i-(ps.length-1)/2)*.9,z:m.start.z,yaw:0,pitch:0,fl:true,cr:false,mv:0,st:'alive',hid:-1,bleed:0,lives:DIFF[diff].life,an:0,inv:[]};
    if(p.id!==me){o.g=makeHuman(COL[i]);root.add(o.g);const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='bold 36px sans-serif';x.textAlign='center';x.fillStyle=CSS[i];x.fillText(p.name,128,44);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,opacity:.75,fog:true}));sp.scale.set(.9,.22,1);sp.position.y=2.02;o.g.add(sp);
      o.spot=new THREE.SpotLight(0xffe2b8,1.6,18,.45,.7,1.5);scene.add(o.spot,o.spot.target);o.tx=o.x;o.tz=o.z}
    G.pl.push(o)});
  G.me=G.pl.find(p=>p.id===me);G.L.x=G.me.x;G.L.z=G.me.z}
function farTile(m,x,z){let b=null,bd=-1;for(let i=0;i<30;i++){const tx=Math.floor(Math.random()*W),ty=Math.floor(Math.random()*D),cx=(tx+.5)*T,cz=(ty+.5)*T,d=hyp(cx-x,cz-z)+Math.random()*6;if(m.room[tx][ty]!==m.lobby.id&&d>bd){bd=d;b=[cx,cz]}}return b}
const P=id=>G?.pl.find(p=>p.id===id);

// ───────── 네트워크: 방장이 판정하고 나머지는 전달받는다 ─────────
const PRE='ward7-v4-',ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cast=(m,ex)=>{for(const [id,c] of conns)if(id!==ex&&c.open)c.send(m)};
const emit=e=>{cast({t:'e',e});onEv(e)};
const act=a=>{if(isHost)hostAct(0,a);else if(hostConn?.open)hostConn.send({t:'a',a})};
const cleanName=s=>String(s??'').replace(/[\u0000-\u001f<>]/g,'').slice(0,10).trim()||'이름없음';
function dropNet(){conns.clear();hostConn=null;if(peer){try{peer.destroy()}catch{}peer=null}}
const PERR={'peer-unavailable':'그 코드의 방이 없습니다. 코드를 다시 확인하세요.','network':'연결 서버에 닿지 않습니다. 인터넷을 확인하세요.','server-error':'연결 서버가 응답하지 않습니다. 잠시 뒤 다시 시도하세요.','browser-incompatible':'이 브라우저는 멀티플레이를 지원하지 않습니다. 크롬이나 엣지를 쓰세요.'};
function host(){dropNet();isHost=true;me=0;$('err').textContent='방을 만드는 중…';const code=Array.from({length:5},()=>pick([...ABC])).join('');roster=[{id:0,name:cleanName(opt.name)}];
  const p=peer=new Peer(PRE+code);
  p.on('open',()=>{if(peer!==p)return;$('err').textContent='';$('code').textContent=code;show('lobby');drawLobby()});
  p.on('error',e=>{if(peer!==p)return;const s=PERR[e.type]||'연결 오류: '+e.type;(mode==='lobby'?$('lerr'):$('err')).textContent=s});
  p.on('disconnected',()=>{if(peer===p&&!p.destroyed)setTimeout(()=>{if(peer===p&&!p.destroyed)try{p.reconnect()}catch{}},1500)});
  p.on('connection',c=>{let id=null;c.on('data',d=>{if(!d||typeof d!=='object')return;
      if(d.t==='hi'&&id===null){if(mode!=='lobby'||roster.length>=4){c.send({t:'no',m:mode!=='lobby'?'이미 게임이 진행 중입니다.':'방이 가득 찼습니다 (4명).'});setTimeout(()=>c.close(),500);return}
        id=1;while(roster.some(r=>r.id===id))id++;conns.set(id,c);roster.push({id,name:cleanName(d.name)});c.send({t:'id',id});sendLobby();return}
      if(id===null)return;
      if(d.t==='p'&&G){const o=P(id);if(o&&o.st==='alive'&&o.hid<0&&[d.x,d.z,d.y,d.i].every(Number.isFinite)){o.tx=cl(d.x,0,W*T);o.tz=cl(d.z,0,D*T);o.yaw=d.y;o.pitch=d.i;o.fl=!!d.f;o.cr=!!d.c;o.mv=cl(d.m|0,0,2)}else if(o){o.yaw=+d.y||0}}
      if(d.t==='a'&&d.a)hostAct(id,d.a)});
    const gone=()=>{if(id===null||!conns.has(id))return;conns.delete(id);roster=roster.filter(r=>r.id!==id);if(G&&mode==='game')emit({k:'left',id,re:scatter(P(id))});sendLobby()};c.on('close',gone);c.on('error',gone);
    c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed')gone()})})}
function join(){const code=$('jc').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==5){$('err').textContent='방 코드 5자리를 입력하세요.';return}
  dropNet();isHost=false;$('err').textContent='연결하는 중…';const p=peer=new Peer();let ok=false;
  const fail=s=>{if(peer!==p)return;dropNet();isHost=true;home();$('err').textContent=s};
  p.on('error',e=>{if(peer===p&&!(ok&&hostConn?.open))fail(PERR[e.type]||'연결 오류: '+e.type)});
  p.on('open',()=>{if(peer!==p)return;const c=hostConn=p.connect(PRE+code,{reliable:true});const to=setTimeout(()=>{if(!ok)fail('방에 연결하지 못했습니다. 코드와 인터넷을 확인하세요.')},15000);
    c.on('open',()=>c.send({t:'hi',name:cleanName(opt.name)}));
    c.on('data',d=>{if(peer!==p)return;if(d.t==='no'){clearTimeout(to);fail(d.m)}
      if(d.t==='id'){ok=true;clearTimeout(to);me=d.id;$('err').textContent='';$('code').textContent=code}
      if(d.t==='l'){roster=d.r;lobbyDiff=d.d;if(mode!=='game'||d.f){if(d.f||mode==='title')show('lobby');drawLobby()}}
      if(d.t==='go')begin(d.seed,d.diff,d.ps);if(d.t==='e'&&G)onEv(d.e);if(d.t==='s'&&G)snap(d)});
    c.on('close',()=>fail('방장과 연결이 끊겼습니다.'))})}
const sendLobby=f=>{cast({t:'l',r:roster,d:lobbyDiff,f});if(mode==='lobby')drawLobby()};
function drawLobby(){$('plist').replaceChildren(...[0,1,2,3].map(i=>{const r=roster[i],l=document.createElement('li'),a=document.createElement('span'),b=document.createElement('i');a.textContent=r?r.name:'빈 자리';if(r)a.style.color=CSS[i];else a.style.opacity=.4;b.textContent=r?(r.id===0?'방장':r.id===me?'나':''):'';l.append(a,b);return l}));$('bstart').disabled=!isHost;$('bstart').textContent=isHost?`시작하기 (${DIFF[lobbyDiff].n})`:'방장이 시작하기를 기다리는 중'}
function startHost(){const seed=Math.random()*2**31|0;cast({t:'go',seed,diff:lobbyDiff,ps:roster});begin(seed,lobbyDiff,roster)}
function snap(d){for(const a of d.p){const o=P(a[0]);if(!o)continue;o.bleed=a[8];if(o.id===me)continue;[,o.tx,o.tz,o.yaw,o.pitch,o.fl,o.cr,o.mv]=a}
  const m=G.mon;[m.tx,m.tz,m.tyaw,m.st,m.tgt]=d.m}

// ───────── 방장: 판정과 그것의 AI ─────────
const alive=()=>G.pl.filter(p=>p.st==='alive');
function near(p,o,r){return hyp((p.tx??p.x)-o.x,(p.tz??p.z)-o.z)<r}
function hostAct(id,a){if(!G||G.ended)return;const p=P(id),m=G.m;if(!p)return;const i=a.i|0;
  if(p.st!=='alive')return;
  if(a.k==='ready'){if(!p.ready)emit({k:'rd',id});return}if(!G.go)return;
  if(a.k==='door'){const d=m.doors[i];if(d&&near(p,d,3.6)){emit({k:'door',i,o:!d.open});noise(p,6,.35)}}
  if(a.k==='take'){const t=m.items[i];if(t&&!t.taken&&t.in===undefined&&near(p,t,3.6)&&(t.k==='note'||p.inv.length<SLOTS))emit({k:'take',i,id})}
  if(a.k==='search'){const c=m.conts[i];if(c&&!c.open&&near(p,c,3.6)){emit({k:'cont',i,id});noise(p,5,.5);if(c.has!==null)emit({k:'show',i:c.has,c:i})}}
  if(a.k==='use'&&p.inv.includes(i)&&['bat','pill'].includes(m.items[i].k))emit({k:'use',i,id});
  if(a.k==='drop'&&p.inv.includes(i))emit({k:'drop',i,id,x:p.tx??p.x,z:p.tz??p.z});
  if(a.k==='put'&&!m.exit.open&&p.inv.includes(i)&&m.items[i].k==='key'&&near(p,m.exit,4.5)){emit({k:'put',i,id});if(G.put>=m.nKeys)emit({k:'open'})}
  if(a.k==='hide'){const l=m.lockers[i];if(p.hid<0&&l&&near(p,l,3.6)&&!G.pl.some(q=>q.hid===i))emit({k:'hide',id,i})}
  if(a.k==='out'&&p.hid>=0)emit({k:'out',id});
  if(a.k==='rev'){const q=P(i);if(q&&q.st==='down'&&near(p,q,3.8))emit({k:'up',id:i,by:id})}
  if(a.k==='esc'&&m.exit.open&&near(p,m.exit,4))emit({k:'esc',id})}
// 쓰러지거나 나간 사람이 갖고 있던 열쇠는 병동 어딘가로 돌아간다
function scatter(p){const o=[];if(p)for(const i of p.inv)if(G.m.items[i].k==='key'){const q=respot(G.m,p.tx??p.x,p.tz??p.z,o);o.push({i,x:q.x,y:q.y,z:q.z})}return o}
// 소리: 가까운 곳에서 크게 날수록 그것이 확인하러 온다
function noise(p,r,ch=1){const M=G.mon;if(M.st==='sleep'||M.st==='chase'||M.st==='rest')return;const x=p.tx??p.x,z=p.tz??p.z;if(!inSafe(G.m,x,z)&&hyp(x-M.x,z-M.z)<r&&Math.random()<ch){M.st='inv';M.goal={x,z};M.wait=0}}
function sees(M,p){if(p.god||p.st!=='alive'||p.hid>=0)return false;const x=p.tx??p.x,z=p.tz??p.z,d=hyp(x-M.x,z-M.z);if(inSafe(G.m,x,z))return false;let r=G.diff.see*(p.fl?1.15:.6)*(p.cr?.6:1);if(d>r)return false;
  if(d>2&&Math.abs(angd(M.yaw,Math.atan2(x-M.x,z-M.z)))>1.15)return false;return los(G.m,M.x,M.z,x,z)}
function roam(M){const a=alive();const t=a.length?pick(a):null;let b=null,bs=1e9;for(let i=0;i<14;i++){const x=Math.floor(Math.random()*W),y=Math.floor(Math.random()*D);if(G.m.room[x][y]===G.m.lobby.id)continue;const q={x:(x+.5)*T,z:(y+.5)*T},s=t?Math.abs(hyp(q.x-(t.tx??t.x),q.z-(t.tz??t.z))-9)+Math.random()*9:Math.random();if(s<bs&&hyp(q.x-M.x,q.z-M.z)>5){bs=s;b=q}}M.goal=b||{x:M.x,z:M.z}}
function mon(dt){const M=G.mon,m=G.m,rage=G.rage,safe=p=>inSafe(m,p.tx??p.x,p.tz??p.z);
  if(M.st==='sleep'){if(G.t>G.diff.grace||G.t>12&&m.items.some(i=>i.k==='key'&&i.taken)){M.st='wander';roam(M);emit({k:'wake'})}return}
  if(M.frz>0){M.frz-=dt;return}
  if(M.st==='rest'){M.rt-=dt;if(M.rt<=0){M.st='wander';roam(M)}else return}
  if(M.pull){M.pull-=dt;if(M.pull<=0)M.pull=0;else return}
  let best=null,bd=99;for(const p of G.pl)if(sees(M,p)){const d=hyp((p.tx??p.x)-M.x,(p.tz??p.z)-M.z);if(d<bd){bd=d;best=p}}
  if(best){M.wait=0;const q={x:best.tx??best.x,z:best.tz??best.z};
    if(M.st!=='chase'){M.sus=(M.sus||0)+dt*(bd<5?4:1.6);M.goal=q;if(M.st==='wander'){M.st='inv'}if(M.sus>.7){M.st='chase';M.tgt=best.id;M.lost=0;emit({k:'spot',id:best.id})}}
    else{M.tgt=best.id;M.lost=0;M.goal=q}}
  else{M.sus=Math.max(0,(M.sus||0)-dt*.5);
    if(M.st==='chase'){M.lost+=dt;const t=P(M.tgt);
      if(t&&t.st==='alive'&&safe(t)&&M.lost>1.2){M.st='wander';M.tgt=-1;M.wait=1.5;roam(M)}
      else if(t&&t.st==='alive'&&t.hid<0&&M.lost<1.6&&!safe(t))M.goal={x:t.tx??t.x,z:t.tz??t.z};
      if(t&&t.hid>=0&&t.seenHide){const l=m.lockers[t.hid];M.goal={x:l.x+l.fx*.8,z:l.z+l.fz*.8};if(hyp(M.goal.x-M.x,M.goal.z-M.z)<.9){caught(t);return}M.lost=0}
      else if(M.lost>6||!t||t.st!=='alive'){M.st='search';M.n=3;M.tgt=-1;M.wait=1}}}
  if(rage&&M.st!=='chase'){M.rg=(M.rg||0)-dt;if(M.rg<=0){M.rg=7;const a=alive().filter(p=>!safe(p));if(a.length){const p=a.reduce((b,p)=>hyp(p.x-M.x,p.z-M.z)<hyp(b.x-M.x,b.z-M.z)?p:b);M.goal={x:p.tx??p.x,z:p.tz??p.z};M.st='inv'}}}
  const sp=M.st==='chase'?G.diff.ch*(rage?1.04:1):M.st==='inv'?2.6*(rage?1.25:1):M.st==='search'?2.1:G.diff.wa;
  if(M.wait>0){M.wait-=dt;M.yaw+=Math.sin(G.t*2.1)*dt*1.3;return}
  if(M.goal){const d=hyp(M.goal.x-M.x,M.goal.z-M.z);
    if(d<.6){if(M.st==='wander'){M.wait=rnd(.5,3);roam(M)}else if(M.st==='inv'){M.st='search';M.n=2;M.wait=1.6}
      else if(M.st==='search'){if(--M.n<=0){M.st='wander';roam(M)}else{const [tx,ty]=tile(M.x,M.z),x=cl(tx+Math.round(rnd(-3,3)),0,W-1),y=cl(ty+Math.round(rnd(-3,3)),0,D-1);M.goal={x:(x+.5)*T,z:(y+.5)*T};M.wait=1.2}}}
    else walk(M,sp,dt)}
  for(const p of G.pl)if(p.st==='alive'&&!p.god&&p.hid<0&&!safe(p)){const x=p.tx??p.x,z=p.tz??p.z;if(hyp(x-M.x,z-M.z)<1.05&&los(m,M.x,M.z,x,z)){caught(p);return}}}
function walk(M,sp,dt){const m=G.m,g=M.goal;let t=null;if(inSafe(m,g.x,g.z)){roam(M);return}
  if(clearLine(m,M.x,M.z,g.x,g.z,.3))t=g;else{const p=pathTo(m,M.x,M.z,g.x,g.z);if(!p.length){roam(M);return}
    if(p.length===1)t=g;else{for(let i=Math.min(p.length-1,5);i>=1;i--)if(clearLine(m,M.x,M.z,p[i].x,p[i].z,.33)){t=p[i];break}t??=hyp(p[0].x-M.x,p[0].z-M.z)>.05?p[0]:p[1]}}
  const dx=t.x-M.x,dz=t.z-M.z,d=hyp(dx,dz)||1,ux=dx/d,uz=dz/d;
  for(const k of m.doors)if(!k.open&&hyp(k.x-M.x,k.z-M.z)<1.6&&segHit(M.x,M.z,M.x+ux*.9,M.z+uz*.9,k.box,.05)){M.dt=(M.dt||0)+dt;if(M.dt>(M.st==='chase'?.75:.5)){M.dt=0;emit({k:'door',i:k.id,o:true,m:1})}return}
  M.dt=0;const s=Math.min(d,sp*dt);M.x+=ux*s;M.z+=uz*s;M.yaw+=angd(M.yaw,Math.atan2(ux,uz))*Math.min(1,dt*9)}
function caught(p){if(p.god||p.st!=='alive')return;const M=G.mon,solo=G.pl.length===1;p.lives--;const st=solo?(p.lives>0?'wake':'dead'):'down';emit({k:'catch',id:p.id,st,l:p.lives,re:scatter(p)});
  [M.x,M.z]=farTile(G.m,p.tx??p.x,p.tz??p.z);M.st='rest';M.rt=solo?13:9;M.tgt=-1;M.sus=0;G.teleT=2}
function hostStep(dt){if(G.ended)return;mon(dt);
  for(const p of G.pl){if(p.st==='alive'&&p.hid<0){p.nt=(p.nt||0)-dt;if(p.nt<=0){p.nt=.45;if(p.mv===2)noise(p,12);else if(p.mv===1&&!p.cr)noise(p,4.2,.5)}}
    if(p.st==='down'){p.bleed-=dt;if(p.bleed<=0)emit({k:'dead',id:p.id})}}
  if(G.pl.some(p=>p.st==='alive'))G.over=null;else if(!G.over)G.over=G.t+(G.pl.some(p=>p.st==='out')?1.5:3.6);
  if(G.over&&G.t>G.over)emit({k:'end',win:G.pl.some(p=>p.st==='out'),t:G.t});
  G.sn=(G.sn||0)-dt;if(G.sn<=0){G.sn=.06;const r=v=>Math.round(v*100)/100;cast({t:'s',p:G.pl.map(p=>[p.id,r(p.tx??p.x),r(p.tz??p.z),r(p.yaw),r(p.pitch),p.fl,p.cr,p.mv,r(p.bleed)]),m:[r(G.mon.x),r(G.mon.z),r(G.mon.yaw),G.mon.st,G.mon.tgt]})}}

// ───────── 이벤트 (모두에게 동일하게 적용) ─────────
const muf=(x,z)=>!los(G.m,G.L.x,G.L.z,x,z);
function onEv(e){const m=G.m,L=G.L,p=P(e.id),mine=e.id===me;
  if(e.k==='door'){const d=m.doors[e.i];d.open=e.o;d.dir=(d.o?L.z<d.z:L.x<d.x)?1:-1;const q=[d.x,1.2,d.z];e.o?(e.m?Snd.slam(q,muf(d.x,d.z)):Snd.creak(q,muf(d.x+.01,d.z))):Snd.slam(q,false);if(e.o&&!e.m&&hyp(d.x-L.x,d.z-L.z)<2.5)doorScare(d)}
  if(e.k==='take'){const t=m.items[e.i];if(t.taken)return;t.taken=true;t.in=undefined;t.mesh.visible=false;if(t.k!=='note'){p.inv.push(e.i);if(mine)G.L.sel=p.inv.length-1}
    if(t.k==='key'){Snd.key([t.x,1,t.z]);const n=m.items.filter(q=>q.k==='key'&&!q.taken).length;msg(mine?`열쇠를 주웠다. 정문까지 가져가서 꽂아야 한다. ${n?`아직 ${n}개가 남아 있다.`:''}`:`${p?.name}: 열쇠를 주웠다.${n?` 아직 ${n}개가 남아 있다.`:''}`,3.5);if(mine)G.dir.next=Math.min(G.dir.next,rnd(1.5,7)),G.dir.want=true;rage()}
    else if(mine){Snd.item();if(t.k==='bat')msg('건전지를 챙겼다.',2);if(t.k==='pill')msg('안정제를 챙겼다.',2);if(t.k==='note'){L.note=true;$('ntxt').textContent=NOTES[t.n];$('note').classList.add('on')}}
    if(t.k==='note'&&!mine)msg(`${p?.name}: 쪽지 발견`,2)}
  // 서랍을 열면 물건이 보이기만 한다. 집을지는 직접 고른다
  if(e.k==='show'){const t=m.items[e.i],c=m.conts[e.c],o=c.dp/2+.12;t.in=undefined;t.slot=c;t.x=c.x+c.fx*o;t.z=c.z+c.fz*o;t.y=c.base.y+(c.k==='desk'?.16:c.h*.34)*.3+.02;t.mesh.rotation.y=c.rot;t.mesh.position.set(t.x,t.y,t.z);t.mesh.visible=true}
  if(e.k==='use'){const t=m.items[e.i];p.inv=p.inv.filter(i=>i!==e.i);if(mine){if(t.k==='bat'){L.bat=Math.min(100,L.bat+45);Snd.item();msg('건전지를 갈아 끼웠다.',2)}else{L.san=Math.min(100,L.san+40);Snd.pill();msg('안정제를 삼켰다. 조금 진정된다.',2.5)}}}
  if(e.k==='drop'){p.inv=p.inv.filter(i=>i!==e.i);lay({i:e.i,x:e.x,y:.05,z:e.z});Snd.item([e.x,.2,e.z]);rage()}
  if(e.k==='put'){const t=m.items[e.i];p.inv=p.inv.filter(i=>i!==e.i);t.put=true;m.exit.lights[G.put].color.setHex(0x30ff60);t.mesh.position.set(m.exit.x+((m.nKeys-1)/2-G.put)*.16,2.16,m.exit.z-.24);t.mesh.rotation.set(Math.PI/2,0,Math.PI/2);t.mesh.visible=true;G.put++;Snd.insert([m.exit.x,1.2,m.exit.z]);const n=m.nKeys-G.put;msg(n?`찰칵. 자물쇠 ${n}개가 남았다.`:'마지막 자물쇠가 풀렸다.',3)}
  if(e.k==='cont'){const c=m.conts[e.i];c.open=true;Snd.search([c.x,c.h,c.z]);if(mine){if(c.scare)setTimeout(()=>G&&pop(.75,14),250);else if(c.has===null)msg('비어 있다.',1.4)}}
  if(e.k==='hide'){p.hid=e.i;const l=m.lockers[e.i];const M=G.mon;p.seenHide=M.st==='chase'&&M.tgt===p.id&&hyp(M.x-l.x,M.z-l.z)<7&&(M.lost||0)<.8;p.tx=p.x=l.x+l.fx*.1;p.tz=p.z=l.z+l.fz*.1;Snd.locker([l.x,1.2,l.z],1);if(mine){L.hid=e.i;L.x=l.x+l.fx*.34;L.z=l.z+l.fz*.34;L.yaw=Math.atan2(-l.fx,-l.fz);L.pitch=0;L.fl=false}}
  if(e.k==='out')leaveLocker(p);
  if(e.k==='rd'){p.ready=true;const a=G.pl.filter(q=>q.st!=='gone');if(!G.go&&G.me.ready&&a.length>1)msg(`다른 사람을 기다리는 중 (${a.filter(q=>q.ready).length}/${a.length})`,120)}
  if(e.k==='go'){G.go=true;msg(`열쇠 ${m.nKeys}개를 찾아 정문에 꽂아라.`,6)}
  if(e.k==='wake'){Snd.slam([G.mon.x,1,G.mon.z],true);setTimeout(()=>Snd.roar([L.x+9,2,L.z-9],true),500);msg('무언가 깨어났다.',4,1)}
  if(e.k==='spot'){if(mine){Snd.sting();L.stat=.8;L.shake=.5;msg('뛰어',1.3,1)}Snd.roar([G.mon.x,1.8,G.mon.z],muf(G.mon.x,G.mon.z))}
  if(e.k==='catch'){if(p.hid>=0)leaveLocker(p);lose(p,e.re);p.lives=e.l;p.st=e.st==='wake'?'alive':e.st;p.bleed=60;closeNote();
    if(mine){L.catchT=2.1;L.after=e.st;pop(1.5,45,true)}else{const s=[p.x,1,p.z];Snd.roar(s,muf(p.x,p.z));msg(`${p.name}이(가) 쓰러졌다. 60초 안에 일으켜야 한다.`,4)}}
  if(e.k==='up'){p.st='alive';p.bleed=0;if(mine){L.san=45;L.sta=60;msg('다시 일어섰다.',2.5)}else msg(`${p.name}을(를) 일으켰다.`,2.5)}
  if(e.k==='dead'){p.st='dead';msg(mine?'당신은 이제 이 병동의 환자다.':`${p.name}의 숨이 멎었다.`,4,mine)}
  if(e.k==='left'&&p){msg(`${p.name}이(가) 나갔다.`,3);p.st='gone';lose(p,e.re);if(p.g)p.g.visible=false;if(p.spot)p.spot.intensity=0}
  if(e.k==='give'){const t={id:e.i,k:e.ik,taken:true,mesh:itemMesh(e.ik)};m.items[e.i]=t;t.mesh.visible=false;G.root.add(t.mesh);if(e.at)lay({i:e.i,...e.at});else p.inv.push(e.i);if(mine){Snd.item();msg(`${NAME[e.ik]}을(를) 받았다.`.replace('열쇠을(를)','열쇠를').replace('건전지을(를)','건전지를').replace('안정제을(를)','안정제를'),2)}rage()}
  if(e.k==='heal'&&mine){L.bat=L.sta=L.san=100;L.tired=false;Snd.pill();msg('몸이 가벼워졌다.',2)}
  if(e.k==='tp'){if(p.hid>=0)leaveLocker(p);p.tx=p.x=e.x;p.tz=p.z=e.z;if(mine){L.x=e.x;L.z=e.z;L.stat=.6}}
  if(e.k==='god'){p.god=e.on;if(mine)msg(e.on?'무적이 켜졌다.':'무적이 꺼졌다.',2)}
  if(e.k==='say')msg(e.s,5,1);
  if(e.k==='fx'&&mine)effect(e.f);
  if(e.k==='open'){m.exit.open=true;for(const t of m.items)if(t.put)t.mesh.visible=false;m.exit.mesh.visible=false;m.exit.glow.visible=true;Snd.open();msg('정문이 열렸다.',3)}
  if(e.k==='esc'){p.inv=[];p.st='out';if(p.g)p.g.visible=false;Snd.open();msg(mine?'밖이다.':`${p.name} 탈출.`,3)}
  if(e.k==='end')finish(e);hud(true)}
// 바닥이나 가구 위에 다시 놓기
function lay(q){const t=G.m.items[q.i];t.taken=false;t.in=undefined;t.slot=null;t.x=q.x;t.y=q.y;t.z=q.z;t.mesh.position.set(q.x,q.y,q.z);t.mesh.visible=true}
function lose(p,re){p.inv=[];for(const q of re||[])lay(q);rage()}
// 열쇠가 전부 사람 손에 들어오면 그것이 날뛴다
function rage(){const on=G.m.items.filter(i=>i.k==='key'&&i.taken).length>=G.m.nKeys;if(on===G.rage)return;G.rage=on;for(const l of G.m.lamps)l.red=on;if(on){Snd.alarm();G.L.stat=1;msg('마지막 열쇠다. 그것이 안다. 정문으로 뛰어.',5,1)}}
function leaveLocker(p){const l=G.m.lockers[p.hid];p.hid=-1;p.seenHide=false;p.tx=p.x=l.x+l.fx*.75;p.tz=p.z=l.z+l.fz*.75;Snd.locker([l.x,1.2,l.z],0);if(p.id===me){G.L.hid=-1;G.L.x=p.x;G.L.z=p.z}}
function finish(e){devOn=false;$('dev').classList.remove('on');G.ended=true;mode='end';document.exitPointerLock?.();if(TOUCH)locked=false;Snd.breath(null,0,true);Snd.drone(-1);const o=G.me.st==='out';$('et').textContent=e.win?(o?'탈출했다':'당신만 남았다'):'7병동에 남았다';
  const out=G.pl.filter(p=>p.st==='out').map(p=>p.name);$('es').textContent=`${Math.floor(e.t/60)}분 ${Math.floor(e.t%60)}초 · 꽂은 열쇠 ${G.put}/${G.m.nKeys}`+(G.pl.length>1?`\n탈출: ${out.join(', ')||'없음'}`:'');
  $('bagain').disabled=!isHost;$('bagain').textContent=isHost?'다시 하기':'방장이 다시 시작하기를 기다리는 중';$('black').style.opacity=.85;closeNote();show('end')}

// ───────── 연출: 환각과 갑툭튀 (각자의 화면에만 보인다) ─────────
function pop(dur,loss,real){const L=G.L;L.pop=dur;L.pop0=dur;L.shake=1;L.stat=1;L.red=real?.7:.25;L.san=Math.max(4,L.san-loss*.6);Snd.scream(real?1:.85);G.dir.big=G.t}
// 개발자 패널에서 보낸 연출
function effect(f){if(G.me.st!=='alive')return;const L=G.L,[a,b]=fwd(),spot=(k,lo,hi)=>{const c=[];for(let r=lo;r<=hi;r+=.5)for(let t=-.5;t<=.5;t+=.1){const y=L.yaw+t,q=[L.x-Math.sin(y)*r,L.z-Math.cos(y)*r];if(los(G.m,L.x,L.z,...q)&&clearLine(G.m,L.x,L.z,...q,.15))c.push(q)}if(!c.length)return false;ghost(...c[c.length-1],k);return true};
  if(f==='pop')pop(.9,14);if(f==='whisper')Snd.whisper([L.x-a*.7,1.5,L.z-b*.7]);if(f==='steps')for(let i=0;i<4;i++)setTimeout(()=>{if(G){const [a,b]=fwd();Snd.step([G.L.x-a*(3.6-i*.7),.1,G.L.z-b*(3.6-i*.7)],.6)}},i*520);
  if(f==='behind'){Snd.whisper([L.x-a*.5,1.5,L.z-b*.5]);ghost(L.x-a*1.35,L.z-b*1.35,'behind')}if(f==='watch')spot('watch',6,13)||pop(.6,8);if(f==='rush')spot('rush',4,13)||pop(.6,8);
  if(f==='dark'){Snd.power();for(const l of G.m.lamps)l.out=8;L.out=4}if(f==='mad'){L.san=8;Snd.moan([L.x-a*6,1.5,L.z-b*6]);msg('무언가 잘못됐다.',2,1)}}
function doorScare(d){const L=G.L,D0=G.dir;if(G.m.lobby.id===d.b||G.t<50||G.t-D0.big<50||Math.random()>.13+(100-L.san)*.002||chased())return;const s=d.o?Math.sign(d.z-L.z):Math.sign(d.x-L.x);if(!s)return;
  ghost(d.x+(d.o?0:s*.75),d.z+(d.o?s*.75:0),'stand');G.dir.app.life=.62;setTimeout(()=>{if(G){Snd.scream(.8);G.L.shake=.9;G.L.stat=.9;G.L.san-=8}},130);D0.big=G.t}
const chased=()=>G.mon.st==='chase'&&(G.mon.tgt===me||hyp(G.mon.x-G.L.x,G.mon.z-G.L.z)<13);
function ghost(x,z,k){const g=G.gh;g.visible=true;g.position.set(x,0,z);G.dir.app={k,life:k==='watch'?9:7,seen:0};g.rotation.y=Math.atan2(G.L.x-x,G.L.z-z)}
function unghost(){G.gh.visible=false;G.dir.app=null}
const fwd=()=>[-Math.sin(G.L.yaw),-Math.cos(G.L.yaw)];
const inView=(x,z,c=.62)=>{const [fx,fz]=fwd(),dx=x-G.L.x,dz=z-G.L.z,d=hyp(dx,dz)||1;return(dx*fx+dz*fz)/d>c&&los(G.m,G.L.x,G.L.z,x,z)};
function director(dt){const L=G.L,D0=G.dir,[fx,fz]=fwd(),A=D0.app;
  if(A){A.life-=dt;const g=G.gh,dx=g.position.x-L.x,dz=g.position.z-L.z,d=hyp(dx,dz);g.rotation.y=Math.atan2(-dx,-dz);
    if(A.k==='watch'){if(inView(g.position.x,g.position.z,.8)){A.seen+=dt;if(!A.hit){A.hit=1;Snd.whisper([g.position.x,1.6,g.position.z]);L.san-=5}}if(A.seen>1.5||d<5.5){L.stat=.7;L.out=.35;Snd.fizz([L.x,2,L.z]);unghost();return}}
    if(A.k==='behind'){if(!A.seen){const w=1.35;const bx=L.x-fx*w,bz=L.z-fz*w;if(hyp(bx-g.position.x,bz-g.position.z)>1.1&&!inView(bx,bz,-.2)&&los(G.m,L.x,L.z,bx,bz))g.position.set(bx,0,bz);
        const dd=hyp(g.position.x-L.x,g.position.z-L.z);if(dd<2.6&&inView(g.position.x,g.position.z,.72)){A.seen=1;A.life=.55;Snd.scream(.95);L.shake=1;L.stat=1;L.red=.3;L.san-=12;D0.big=G.t}}}
    if(A.k==='rush'){const s=dt*(A.seen?9.5:0);if(!A.seen&&inView(g.position.x,g.position.z,.8)){A.seen=.01;Snd.roar([g.position.x,1.6,g.position.z])}if(A.seen){A.seen+=dt;if(A.seen>.5){g.position.x-=dx/d*s;g.position.z-=dz/d*s}if(d<1){Snd.scream(.9);L.shake=1;L.stat=1;L.san-=12;D0.big=G.t;unghost();return}}}
    if(A&&A.life<=0)unghost();return}
  if(L.hid>=0||chased()||G.t<10||inSafe(G.m,L.x,L.z))return;
  D0.next-=dt;if(D0.next>0)return;D0.next=rnd(13,30)*(.45+L.san/170);const big=G.t-D0.big>42&&G.t>45,low=L.san;
  const back=(r)=>[L.x-fx*r+rnd(-.6,.6),1.5,L.z-fz*r+rnd(-.6,.6)];
  const o=['steps','whisper','knock','slam','lights'];if(G.t>25)o.push('watch','watch');if(low<75)o.push('moan','fizz','whisper','moan');if(big)o.push('behind','behind');if(big&&low<70)o.push('rush','rush');if(big&&low<35)o.push('face');
  let k=pick(o);if(big&&D0.want){k='behind';D0.want=false}
  if(k==='steps')for(let i=0;i<4;i++)setTimeout(()=>{if(G){const [a,b]=fwd();Snd.step([G.L.x-a*(3.6-i*.7),.1,G.L.z-b*(3.6-i*.7)],.6)}},i*520);
  if(k==='whisper')Snd.whisper(back(.7));if(k==='moan')Snd.moan(back(7));if(k==='knock'||k==='slam'){const d=pick(G.m.doors);const a=rnd(0,6.3);Snd[k==='slam'?'slam':'knock']([L.x+Math.cos(a)*7,1.3,L.z+Math.sin(a)*7],true)}
  if(k==='lights'){Snd.power();for(const l of G.m.lamps)if(hyp(l.x-L.x,l.z-L.z)<14)l.out=rnd(3,6);L.out=1.1}
  if(k==='fizz')L.out=.9,Snd.fizz([L.x,1,L.z]);if(k==='face')pop(.4,10);
  if(k==='behind'){Snd.whisper(back(.5));const x=L.x-fx*1.35,z=L.z-fz*1.35;if(los(G.m,L.x,L.z,x,z))ghost(x,z,'behind')}
  if(k==='watch'||k==='rush'){const c=[];for(let x=0;x<W;x++)for(let y=0;y<D;y++){const q=[(x+.5)*T,(y+.5)*T],d=hyp(q[0]-L.x,q[1]-L.z);if(d>7.5&&d<15&&!inSafe(G.m,...q)&&los(G.m,L.x,L.z,...q)&&clearLine(G.m,L.x,L.z,...q,.1))c.push(q)}if(c.length)ghost(...pick(c),k);else D0.next=4}}
function mannequins(dt){const L=G.L,[rx,ry]=tile(L.x,L.z);for(const q of G.m.manne){const d=hyp(q.x-L.x,q.z-L.z);if(d>13)continue;const s=inView(q.x,q.z,.45);
    if(s){if(q.moved>1.2&&d<3.2){q.moved=0;Snd.sting();L.san-=7;L.stat=.5}continue}
    if(L.hid>=0||G.m.room[rx][ry]!==q.room)continue;q.yaw=Math.atan2(L.x-q.x,L.z-q.z);q.g.rotation.y=q.yaw;q.g.head.rotation.z=.32;
    if(d>1.35){const u=dt*.95/d,nx=q.x+(L.x-q.x)*u,nz=q.z+(L.z-q.z)*u;if(!G.m.boxes.some(b=>segHit(q.x,q.z,nx,nz,b,.22))){q.x=nx;q.z=nz;q.moved+=dt*.95;q.g.position.set(nx,0,nz)}}}}

// ───────── 내 캐릭터 ─────────
function collide(L){const r=.27;for(let k=0;k<2;k++)for(const b of G.m.boxes){if(b.door&&b.door.open)continue;if(L.x<b.x0-r||L.x>b.x1+r||L.z<b.z0-r||L.z>b.z1+r)continue;
    const cx=cl(L.x,b.x0,b.x1),cz=cl(L.z,b.z0,b.z1),dx=L.x-cx,dz=L.z-cz,d=hyp(dx,dz);if(d>=r)continue;
    if(d>1e-5){L.x=cx+dx/d*r;L.z=cz+dz/d*r}else{const o=[[L.x-b.x0,-1,0],[b.x1-L.x,1,0],[L.z-b.z0,0,-1],[b.z1-L.z,0,1]].sort((a,b)=>a[0]-b[0])[0];L.x+=o[1]*(o[0]+r);L.z+=o[2]*(o[0]+r)}}}
function target(){const L=G.L,m=G.m;if(L.hid>=0)return{a:{k:'out'},s:'나가기',h:0};let b=null,bs=0;const v=new THREE.Vector3();cam.getWorldDirection(v);
  const T0=(x,y,z,r,a,s,h,min=.8)=>{const dx=x-cam.position.x,dy=y-cam.position.y,dz=z-cam.position.z,d=Math.hypot(dx,dy,dz)||1;if(d>r)return;const c=(dx*v.x+dy*v.y+dz*v.z)/d;const sc=c-d*.03;if(c>min&&sc>bs){bs=sc;b={a,s,h,x,z}}};
  for(const d of m.doors){T0(d.x,1.3,d.z,2.1,{k:'door',i:d.id},d.open?'문 닫기':'문 열기',0,.72)}
  for(const c of m.conts)if(!c.open)T0(c.x,Math.min(c.h,.9),c.z,2.2,{k:'search',i:c.id},'서랍 열기',.3,.76);
  for(const l of m.lockers)T0(l.x,1.4,l.z,2.1,{k:'hide',i:l.id},G.pl.some(p=>p.hid===l.id)?'누군가 있다':'숨기',0,.74);
  for(const t of m.items)if(!t.taken&&t.in===undefined)T0(t.x,t.y,t.z,2.4,{k:'take',i:t.id},{key:'열쇠 줍기',bat:'건전지 줍기',pill:'안정제 줍기',note:'쪽지 읽기'}[t.k],0,.88);
  for(const p of G.pl)if(p.st==='down'&&p!==G.me)T0(p.x,.3,p.z,2.6,{k:'rev',i:p.id},p.name+' 일으키기',3.5,.7);
  if(!m.exit.open){const i=G.me.inv[L.sel],h=i!==undefined&&m.items[i].k==='key',a=G.me.inv.some(i=>m.items[i].k==='key');T0(m.exit.x,1.3,m.exit.z,2.8,h?{k:'put',i}:{k:'exit'},h?'길게 눌러 열쇠 꽂기':a?(TOUCH?'아래에서 열쇠를 골라 손에 들어야 한다':'숫자 키로 열쇠를 골라 손에 들어야 한다'):`잠겨 있다. 열쇠 ${m.nKeys-G.put}개를 더 꽂아야 한다`,h?1.2:0,.7)}
  if(b&&b.a.k!=='door'&&b.a.k!=='exit'&&b.a.k!=='put'&&m.boxes.some(q=>q.tall&&!q.furn&&!(q.door&&q.door.open)&&segHit(L.x,L.z,b.x,b.z,q,0)))return null;return b}
function interact(dt){const L=G.L,h=L.can=target(),pr=$('ptxt'),bar=$('hold');if(!h||L.note){pr.textContent=L.note?(TOUCH?'손 버튼으로 덮기':'E 덮기'):'';bar.style.visibility='hidden';L.hold=0;return}
  pr.textContent=(TOUCH||h.a.k==='exit'||keys.KeyE&&h.h?'':'E ')+h.s;const same=JSON.stringify(h.a);if(L.holdT!==same){L.hold=0;L.holdT=same}
  if(h.h&&keys.KeyE&&!L.used){if(L.hold===0)h.a.k==='put'?Snd.rattle([L.x,1,L.z]):h.a.k==='search'&&Snd.search([L.x,1,L.z]);L.hold+=dt;if(L.hold>=h.h){L.used=true;L.hold=0;act(h.a)}}else L.hold=0;
  bar.style.visibility=L.hold>0?'visible':'hidden';bar.firstChild.style.width=L.hold/(h.h||1)*100+'%'}
function pressE(){const L=G.L;if(L.note){closeNote();L.used=true;return}if(G.me.st!=='alive'||L.catchT>0)return;const h=L.can;if(h&&!h.h){L.used=true;if(h.a.k==='exit')Snd.rattle([h.x,1,h.z]);else if(h.a.k==='take'&&G.m.items[h.a.i].k!=='note'&&G.me.inv.length>=SLOTS)msg('손이 가득 찼다. 쓰거나 버려야 한다.',2);else act(h.a)}}
function closeNote(){$('note').classList.remove('on');if(G)G.L.note=false}
function local(dt){const L=G.L,p=G.me,al=p.st==='alive'&&L.catchT<=0;let mv=0;
  if(L.catchT>0){L.catchT-=dt;if(L.catchT<=.5)$('black').style.opacity=1;if(L.catchT<=0){$('black').style.opacity=0;G.head.visible=false;
      if(L.after==='wake'){L.x=G.m.start.x;L.z=G.m.start.z;p.x=L.x;p.z=L.z;L.san=55;L.sta=100;L.yaw=0;msg(p.lives===1?'정문 앞에서 눈을 떴다. 가진 것을 모두 잃었다. 다음은 없다.':`정문 앞에서 눈을 떴다. 가진 것을 모두 잃었다.`,4,1)}
      else if(L.after==='down')msg('쓰러졌다. 동료가 일으켜 주기를 기다려라.',5)}}
  if(al){let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);if(stick.on){f=-stick.y;s=stick.x}const n=hyp(f,s),live=locked&&L.hid<0&&!L.note;
    if(L.sta<=0)L.tired=true;if(L.sta>(G.mon.st==='chase'?12:30))L.tired=false;if(L.cr&&(keys.ShiftLeft||keys.ShiftRight)&&n)L.cr=false;const flee=G.mon.st==='chase'&&G.mon.tgt===me;if(flee&&!L.flee){L.sta=Math.max(L.sta,60);L.tired=false}L.flee=flee;
    const run=live&&n&&(keys.ShiftLeft||keys.ShiftRight||stick.run)&&!L.cr&&!L.tired;
    L.sta=cl(L.sta+(run?(flee?-9:-15):n?9:15)*dt,0,100);const sp=live&&n?(run?4.5:L.cr?1.35:2.6)*(f<0?.88:1):0,[fx,fz]=fwd(),tx=n?(fx*f-fz*s)/n*sp:0,tz=n?(fz*f+fx*s)/n*sp:0,k=Math.min(1,dt*10);
    L.vx+=(tx-L.vx)*k;L.vz+=(tz-L.vz)*k;if(L.hid<0){const ox=L.x,oz=L.z;L.x+=L.vx*dt;L.z+=L.vz*dt;collide(L);const d=hyp(L.x-ox,L.z-oz);L.bob+=d;L.stepD+=d;if(L.stepD>(run?1.5:1.15)){L.stepD=0;Snd.step(null,L.cr?.03:run?.34:.15)}}
    mv=sp>3?2:sp>0?1:0;if(L.fl&&L.hid<0){L.bat=Math.max(0,L.bat-dt*.42)}
    if(G.m.exit.open&&hyp(L.x-G.m.exit.x,L.z-G.m.exit.z)<1.25&&!L.esc){L.esc=true;act({k:'esc'});setTimeout(()=>{if(G)G.L.esc=false},800)}
    // 정신력
    let lit=G.m.lamps.some(l=>l.v>.5&&hyp(l.x-L.x,l.z-L.z)<4),pal=G.pl.some(q=>q!==p&&q.st==='alive'&&hyp(q.x-L.x,q.z-L.z)<6),dark=!lit&&!(L.fl&&L.bat>0);
    L.san+=dt*(-.22+(inSafe(G.m,L.x,L.z)?1.2:lit?.55:0)+(pal?.22:0)-(dark?.55:0));const M=G.mon;if(G.mon.g.visible&&inView(M.x,M.z,.6)&&hyp(M.x-L.x,M.z-L.z)<16)L.san-=dt*5;L.san=cl(L.san,3,100);
    interact(dt)}else{$('ptxt').textContent='';$('hold').style.visibility='hidden'}
  p.x=L.hid>=0?p.x:L.x;p.z=L.hid>=0?p.z:L.z;p.tx=p.x;p.tz=p.z;p.yaw=L.yaw;p.pitch=L.pitch;p.fl=L.fl&&L.bat>0;p.cr=L.cr;p.mv=mv;
  L.send=(L.send||0)-dt;if(!isHost&&L.send<=0&&hostConn?.open){L.send=.06;hostConn.send({t:'p',x:L.x,z:L.z,y:L.yaw,i:L.pitch,f:p.fl,c:p.cr,m:mv})}}

// ───────── 쓰러진 친구 쪽을 가리키는 화살표 ─────────
const AR=new Map();function arrows(){const seen=new Set();if(mode==='game'&&G.L.catchT<=0)for(const p of G.pl){if(p.st!=='down'||p===G.me)continue;seen.add(p.id);let e=AR.get(p.id);if(!e){e=document.createElement('div');e.innerHTML='<svg viewBox="0 0 40 40"><path d="M20 3 36 33 20 25 4 33Z" fill="currentColor" stroke="#000" stroke-width="2"/></svg><span></span>';e.style.color=CSS[p.ci];$('arrows').append(e);AR.set(p.id,e)}
    const dx=p.x-cam.position.x,dz=p.z-cam.position.z,a=-angd(cam.rotation.y,Math.atan2(-dx,-dz)),r=Math.min(innerWidth,innerHeight)*.3;e.style.transform=`translate(${Math.sin(a)*r}px,${-Math.cos(a)*r}px)`;e.firstChild.style.transform=`rotate(${a}rad)`;e.lastChild.textContent=`${p.name} ${Math.round(hyp(dx,dz))}m · ${Math.ceil(p.bleed)}초`}
  for(const [id,e] of AR)if(!seen.has(id)){e.remove();AR.delete(id)}}

// ───────── 개발자 패널 (방장 전용, F2) ─────────
let devOn=false,devWho='all';
const DEV=[['아이템 지급',[['열쇠','give','key'],['건전지','give','bat'],['안정제','give','pill']]],['상태',[['모두 회복','heal'],['살리기','up'],['무적 켜고 끄기','god'],['내 앞으로','here'],['시작방으로','home'],['쓰러뜨리기','kill']]],
  ['무서운 이벤트',[['갑툭튀','fx','pop'],['뒤에 나타나기','fx','behind'],['멀리서 지켜보기','fx','watch'],['달려들기','fx','rush'],['속삭임','fx','whisper'],['뒤쫓는 발소리','fx','steps'],['정전','fx','dark'],['정신력 바닥','fx','mad']]],['괴물',[['이 사람 쫓기','hunt'],['20초 멈추기','freeze'],['60초 치우기','away']]],['게임',[['정문 열기','gate']]]];
function devToggle(on=!devOn){if(on&&(!isHost||mode!=='game'||!G)){if(mode==='game')msg('개발자 패널은 방장만 쓸 수 있다.',2);return}devOn=on;$('dev').classList.toggle('on',on);if(on){$('pause').classList.remove('on');if(TOUCH)setLocked(false);else if(document.pointerLockElement)document.exitPointerLock();$('pause').classList.remove('on');devDraw()}else if(mode==='game')lock()||0}
function devDraw(){const mk=(t,on,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.className=on?'on':'';b.onclick=f;return b};if(devWho!=='all'&&!G.pl.some(p=>p.id===devWho&&p.st!=='gone'))devWho='all';
  $('dwho').replaceChildren(mk('전원',devWho==='all',()=>{devWho='all';devDraw()}),...G.pl.filter(p=>p.st!=='gone').map(p=>{const b=mk(p.name+(p.id===me?' (나)':'')+({down:' · 쓰러짐',dead:' · 사망',out:' · 탈출'}[p.st]||'')+(p.god?' · 무적':''),devWho===p.id,()=>{devWho=p.id;devDraw()});b.style.color=CSS[p.ci];return b}));
  $('dact').replaceChildren(...DEV.map(([h,l])=>{const s=document.createElement('section'),t=document.createElement('h3');t.textContent=h;s.append(t,...l.map(([n,c,x])=>mk(n,false,()=>{const r=dev(c,x);$('dlog').textContent=r?r+': '+n:'지금은 할 수 없습니다: '+n;devDraw()})));return s}))}
function dev(c,x){if(!isHost||!G||G.ended||!G.go)return'';const m=G.m,M=G.mon,ps=G.pl.filter(p=>p.st!=='gone'&&(devWho==='all'||p.id===devWho)),X=p=>p.tx??p.x,Z=p=>p.tz??p.z,did=[];
  if(c==='gate'){if(m.exit.open)return'';emit({k:'open'});return'게임'}
  if(c==='freeze'){M.frz=20;return'괴물'}if(c==='away'){[M.x,M.z]=farTile(m,G.L.x,G.L.z);M.st='rest';M.rt=60;M.frz=0;M.tgt=-1;return'괴물'}
  if(c==='hunt'){const p=ps.find(p=>p.st==='alive'&&!inSafe(m,X(p),Z(p)));if(!p)return'';let b=null,s=1e9;for(let a=0;a<W;a++)for(let d=0;d<D;d++){const q=[(a+.5)*T,(d+.5)*T],h=hyp(q[0]-X(p),q[1]-Z(p));if(h>7&&h<s&&m.room[a][d]!==m.lobby.id){s=h;b=q}}[M.x,M.z]=b;M.frz=M.wait=0;M.st='chase';M.tgt=p.id;M.lost=0;M.goal={x:X(p),z:Z(p)};emit({k:'spot',id:p.id});return p.name}
  for(const p of ps){const al=p.st==='alive';
    if(c==='give'&&al){const full=p.inv.length>=SLOTS;emit({k:'give',id:p.id,ik:x,i:m.items.length,at:full?{x:X(p),y:.05,z:Z(p)}:null})}
    else if(c==='heal'&&al)emit({k:'heal',id:p.id});else if(c==='up'&&(p.st==='down'||p.st==='dead')){p.lives=Math.max(1,p.lives);emit({k:'up',id:p.id,by:me})}
    else if(c==='god'&&al)emit({k:'god',id:p.id,on:!p.god});else if(c==='home'&&al)emit({k:'tp',id:p.id,x:m.start.x,z:m.start.z});
    else if(c==='here'&&al&&p.id!==me){const [a,b]=fwd();let q=[G.L.x+a*1.2,G.L.z+b*1.2];if(!clearLine(m,G.L.x,G.L.z,...q,.28))q=[G.L.x,G.L.z];emit({k:'tp',id:p.id,x:q[0],z:q[1]})}
    else if(c==='kill'&&al&&!p.god)caught(p);else if(c==='fx'&&al)emit({k:'fx',id:p.id,f:x});else continue;did.push(p.name)}
  return did.join(', ')}

// ───────── 소지품과 손에 든 물건 ─────────
const ICON={key:'<svg viewBox="0 0 40 40"><circle cx="13" cy="13" r="7.5" fill="none" stroke="#d9a73c" stroke-width="4"/><path d="M18.5 18.5 33 33m-8-8 4-4m1 9 4-4" stroke="#d9a73c" stroke-width="4" fill="none"/></svg>',bat:'<svg viewBox="0 0 40 40"><rect x="13" y="9" width="14" height="25" rx="2" fill="#5f8a60"/><rect x="17" y="5" width="6" height="4" fill="#bbb"/><path d="M20 15v8m-4-4h8" stroke="#eee" stroke-width="2.4"/></svg>',pill:'<svg viewBox="0 0 40 40"><rect x="11" y="13" width="18" height="22" rx="3" fill="#dcdacb"/><rect x="10" y="6" width="20" height="7" rx="2" fill="#b3261c"/><rect x="11" y="19" width="18" height="8" fill="#7d8f9c"/></svg>'},NAME={key:'열쇠',bat:'건전지',pill:'안정제'};
let sig='';function bar(){const L=G.L,v=G.me.inv,q=v.join()+'|'+L.sel+G.me.st+mode;if(q===sig)return;sig=q;$('inv').innerHTML=Array.from({length:SLOTS},(_,i)=>{const k=v[i]!==undefined?G.m.items[v[i]].k:'';return`<button type="button" tabindex="-1" data-i="${i}" class="${i===L.sel?'on':''}" aria-label="${i+1}번 ${NAME[k]||'빈 칸'}"><b>${i+1}</b>${ICON[k]||''}</button>`}).join('');
  const k=v[L.sel]!==undefined?G.m.items[v[L.sel]].k:'';$('iname').textContent=!k?'':TOUCH?(k==='key'?'열쇠: 정문 앞에서 손 버튼을 길게':NAME[k]+': 한 번 더 누르면 사용'):k==='key'?'열쇠: 정문 앞에서 E 길게':NAME[k]+': 클릭해서 사용'}
function hold(){const L=G.L,i=G.me.st==='alive'&&L.hid<0&&L.catchT<=0?G.me.inv[L.sel]:undefined;if(L.heldId!==i){if(L.held)cam.remove(L.held);L.held=null;L.heldId=i;if(i!==undefined){const k=G.m.items[i].k,h=L.held=itemMesh(k);h.scale.setScalar(k==='key'?.62:.8);h.rotation.set(k==='key'?1.15:.25,k==='key'?-.5:.3,k==='key'?.9:-.15);cam.add(h);L.rise=0}}
  if(L.held){L.rise=Math.min(1,(L.rise||0)+.08);L.held.position.set(.2+Math.sin(L.bob*2.7)*.006,-.29+L.rise*.13+Math.sin(L.bob*5.4)*.006,-.4)}}

// ───────── 화면 갱신 ─────────
let mt=0;function msg(s,d=3,w=0){const e=$('msg');e.textContent=s;e.className='on'+(w?' w':'');clearTimeout(mt);mt=setTimeout(()=>e.className=w?'w':'',d*1000)}
let ht=0;function hud(f){if(!G||!f&&now-ht<.2)return;ht=now;const L=G.L;$('keysh').textContent=`꽂은 열쇠 ${G.put} / ${G.m.nKeys}`;bar();$('bb').style.width=L.bat+'%';$('bs').style.width=L.sta+'%';$('bn').style.width=L.san+'%';$('bn').style.background=L.san<35?'#c22a1e':'';$('bb').style.background=L.bat<20?'#c22a1e':'';
  if(G.pl.length>1)$('team').replaceChildren(...G.pl.filter(p=>p!==G.me||p.st!=='alive').map(p=>{const d=document.createElement('div');d.style.color=CSS[p.ci];d.textContent=p.name+({alive:p.hid>=0?' (숨음)':'',down:` 쓰러짐 ${Math.ceil(p.bleed)}초`,dead:' 사망',out:' 탈출',gone:' 나감'}[p.st]);return d}));else $('team').textContent=''}
function pose(g,t,sp,kind){const q=g.parts;if(kind==='ghoul'){const k=Math.floor(t*13)/13,s=Math.sin(k*(sp>3?11:5.2)),a=sp>.2?(sp>3?.85:.42):0;q.lL.rotation.x=s*a;q.lR.rotation.x=-s*a;q.lL.low.rotation.x=Math.max(0,-s)*a*1.3;q.lR.low.rotation.x=Math.max(0,s)*a*1.3;const r=sp>3?-1.35:-.12;q.aL.rotation.x=r+Math.sin(k*3.1)*.12;q.aR.rotation.x=r-.1+Math.cos(k*2.7)*.12;q.aL.low.rotation.x=q.aR.low.rotation.x=sp>3?-.35:-.18;q.aL.rotation.z=-.07;q.aR.rotation.z=.07;
    q.head.rotation.z=Math.sin(k*1.9)*.2+(Math.sin(k*7.7)>.93?.5:0);q.head.rotation.y=Math.sin(k*1.3)*.14;q.body.rotation.x=sp>3?.2:.07;q.body.rotation.z=Math.sin(k*2.6)*.03}
  else{const s=Math.sin(t*(sp>1?11:7))*(sp?.6:0);q.lL.rotation.x=s;q.lR.rotation.x=-s;q.aL.rotation.x=-s*.8}}
function lamps(dt,x,z){const M=G.mon,near=[];for(const l of G.m.lamps){l.out=Math.max(0,l.out-dt);let v=l.mode===1?1:l.mode===2?(Math.sin(now*17+l.s)+Math.sin(now*7.3+l.s*2)+Math.sin(now*1.9+l.s)>.4?1:.08):0;if(l.red)v=.55+.45*Math.sin(now*4);if(l.out>0)v=0;
    if(v&&M.g.visible&&hyp(M.x-l.x,M.z-l.z)<7)v*=Math.random()<.5?.1:1;l.v=v;l.mat.color.setRGB(...(l.red?[v,v*.06,v*.04]:[v*.85+.03,v*.95+.03,v*.82+.03]));if(v>0||l.mode||l.red)near.push([hyp(l.x-x,l.z-z),l])}
  near.sort((a,b)=>a[0]-b[0]);pool.forEach((p,i)=>{const l=near[i]?.[1];if(!l){p.intensity=0;return}p.position.set(l.x,H-.35,l.z);p.color.setHex(l.red?0xff2010:0xd5ecd2);p.intensity=l.v*.75*cl((13-near[i][0])/4,0,1)})}
function visuals(dt){const L=G.L,m=G.m,M=G.mon,k=Math.min(1,dt*12);
  for(const p of G.pl)if(p!==G.me){if(p.tx!==undefined){const ox=p.x,oz=p.z;p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k;p.sd=(p.sd||0)+hyp(p.x-ox,p.z-oz);if(p.sd>1.2&&p.st==='alive'){p.sd=0;if(!p.cr)Snd.step([p.x,.1,p.z],.4,muf(p.x,p.z))}}
      const on=['alive','down','dead'].includes(p.st);p.g.visible=on&&p.hid<0;p.an+=dt;p.g.position.set(p.x,p.st==='alive'?(p.cr?-.35:0):.2,p.z);p.g.rotation.set(p.st==='alive'?0:-Math.PI/2,p.yaw+Math.PI,0,'YXZ');p.g.parts.head.rotation.x=-p.pitch;pose(p.g,p.an,p.mv,'h');
      const l=p.fl&&p.st==='alive'&&p.hid<0;p.spot.intensity=l?1.6:0;p.spot.position.set(p.x-Math.sin(p.yaw)*.45,1.35,p.z-Math.cos(p.yaw)*.45);p.spot.target.position.set(p.x-Math.sin(p.yaw)*5,1.35+Math.tan(cl(p.pitch,-1.3,1.3))*5,p.z-Math.cos(p.yaw)*5)}
  // 그것
  if(!isHost&&M.tx!==undefined){if(hyp(M.tx-M.x,M.tz-M.z)>4){M.x=M.tx;M.z=M.tz}M.x+=(M.tx-M.x)*k;M.z+=(M.tz-M.z)*k;M.yaw+=angd(M.yaw,M.tyaw||0)*k}
  const vis=M.st!=='sleep'&&M.st!=='rest';M.g.visible=vis;const ms=hyp(M.x-M.sx,M.z-M.sz);M.sp=(M.sp||0)*.85+(ms/Math.max(dt,.001))*.15;M.sx=M.x;M.sz=M.z;M.anim+=dt;M.g.position.set(M.x,0,M.z);M.g.rotation.y=M.yaw;if(M.sp>20)M.sp=0;pose(M.g,M.anim,M.sp,'ghoul');
  const md=hyp(M.x-L.x,M.z-L.z),mm=muf(M.x,M.z);if(vis){M.fd=(M.fd||0)+Math.min(ms,1);if(M.fd>(M.sp>3?1.25:.85)){M.fd=0;Snd.drag([M.x,.1,M.z],mm)}Snd.breath([M.x,1.8,M.z],M.st==='chase'?1.1:.6,mm)}else Snd.breath(null,0,true);
  if(G.gh.visible)pose(G.gh,now,G.dir.app?.k==='rush'&&G.dir.app.seen>.5?6:0,'ghoul');
  for(const d of m.doors){const t=d.open?1.75*(d.o?(d.dir||1):-(d.dir||1)):0;d.ang+=(t-d.ang)*Math.min(1,dt*7);d.mesh.rotation.y=d.ang}
  for(const c of m.conts){const t=c.open?.26:0;c.sl=(c.sl||0)+(t-(c.sl||0))*Math.min(1,dt*8);c.mesh.position.set(c.base.x+c.fx*c.sl,c.base.y,c.base.z+c.fz*c.sl);const i=c.has===null?null:m.items[c.has];if(i&&i.slot===c&&!i.taken)i.mesh.position.set(i.x-c.fx*(.26-c.sl),i.y,i.z-c.fz*(.26-c.sl))}
  // 카메라
  let v=L,py=L.yaw,pp=L.pitch,vx=L.x,vz=L.z,h=L.cr?.95:1.62,roll=0;const st=G.me.st;
  if((st==='dead'||st==='out')&&L.catchT<=0){const a=G.pl.filter(p=>p.st==='alive'&&p!==G.me);if(a.length){const s=a[L.spec%a.length];vx=s.x;vz=s.z;py=s.yaw;pp=s.pitch;h=s.cr?.95:1.62;s.g.visible=false;$('ptxt').textContent=`${s.name}의 시점 · ${TOUCH?'화면을 눌러':'← → 키로'} 전환`}else if(st==='dead'){h=.3;roll=1.2}}
  else if(st==='down'&&L.catchT<=0){h=.28;roll=.9;$('ptxt').textContent=`동료를 기다리는 중 · ${Math.ceil(G.me.bleed)}초`}
  L.h+=(h-L.h)*Math.min(1,dt*9);L.shake=Math.max(0,L.shake-dt*1.1);const sh=L.shake*L.shake*.09,am=st==='alive'?1:0;
  cam.position.set(vx+rnd(-sh,sh),L.h+Math.sin(L.bob*5.4)*.028*am+Math.sin(now*1.4)*.006+rnd(-sh,sh),vz+rnd(-sh,sh));cam.rotation.set(pp+rnd(-sh,sh)*.5,py+rnd(-sh,sh)*.5,roll+Math.sin(L.bob*2.7)*.006*am+Math.sin(now*.6)*.02*L.fear);
  const d=new THREE.Vector3();cam.getWorldDirection(d);Snd.listen(cam.position.x,cam.position.y,cam.position.z,d.x,d.y,d.z);
  // 손전등
  L.out=Math.max(0,(L.out||0)-dt);const fl=vis&&md<7&&Math.random()<.22?.25:1,lowb=L.bat<15&&Math.sin(now*23)*Math.sin(now*3.1)>.4?.3:1;const on=L.fl&&L.bat>0&&st==='alive'&&L.out<=0&&L.hid<0;
  torch.intensity=on?2.5*(.45+.55*Math.min(1,L.bat/35))*fl*lowb:0;const side=new THREE.Vector3(.16,-.18,.05).applyQuaternion(cam.quaternion);torch.position.copy(cam.position).add(side);
  L.td??=d.clone();L.td.lerp(d,Math.min(1,dt*14)).normalize();torch.target.position.copy(cam.position).addScaledVector(L.td,6);
  hold();arrows();
  // 갑툭튀 얼굴
  if(L.pop>0){L.pop-=dt;const q=1-L.pop/L.pop0,z=-.7+Math.min(1,q*5)*.37;G.head.visible=true;G.head.position.set(rnd(-.01,.01),.03+rnd(-.01,.01),z);G.head.rotation.set(rnd(-.06,.06),rnd(-.08,.08),rnd(-.12,.12)+Math.sin(now*31)*.07);G.head.scale.set(1,1+q*.12,1);faceL.intensity=1.25*(Math.random()<.2?.25:1)}else{G.head.visible=false;faceL.intensity=0}
  // 공포 효과
  const prox=vis?cl(1-md/13,0,1)*(mm?.6:1):0,ch=chased()?1:0,f=cl(Math.max(prox*.9,ch*.8,(60-L.san)/75),0,1);L.fear+=(f-L.fear)*Math.min(1,dt*2);L.stat=Math.max(0,L.stat-dt*1.5);L.red=Math.max(0,L.red-dt*.6);
  pu.fear.value=L.fear;pu.stat.value=Math.max(L.stat,prox>.55&&!mm?(prox-.55)*.6:0);pu.red.value=L.red+(st==='down'?.3:0);Snd.drone(Math.max(L.fear,ch));
  if(L.fear>.25&&st==='alive'){L.heart-=dt;if(L.heart<=0){L.heart=1.25-L.fear*.75;Snd.heart(.25+L.fear*.6)}}
  $('slits').style.display=L.hid>=0?'block':'none';lamps(dt,vx,vz);hud()}

// ───────── 타이틀 배경 ─────────
let TG=null;function titleScene(){me=0;newGame(4,1,[{id:0,name:''}]);const m=G.m;for(const l of m.lamps)l.mode=Math.abs(l.z-3.5*T)<.1?1:0;G.m.lamps.forEach((l,i)=>{if(l.mode&&i%3===1)l.mode=2});
  TG={x:1.2*T,z:3.5*T};G.gh.visible=true;G.gh.position.set(TG.x+4.4,0,TG.z+.55)}
function titleFrame(dt){G.mon.st='sleep';G.mon.g.visible=false;cam.position.set(TG.x,1.45+Math.sin(now*.7)*.015,TG.z);cam.rotation.set(.0+Math.sin(now*.5)*.006,-Math.PI/2+Math.sin(now*.23)*.02,Math.sin(now*.3)*.012);const g=G.gh;const cyc=now%11;g.visible=cyc<9.2;g.rotation.y=-Math.PI/2;pose(g,now,0,'ghoul');
  torch.position.set(TG.x,1.2,TG.z);torch.target.position.set(TG.x+6,1.35,TG.z+.7);torch.intensity=cyc>9&&cyc<9.5?0:(Math.random()<.04?.4:1.5);faceL.intensity=0;lamps(dt,TG.x+4,TG.z);pu.fear.value=.2;pu.stat.value=cyc>9&&cyc<9.4?.8:0;pu.red.value=0}

// ───────── 화면 전환 ─────────
function show(s){for(const i of['title','lobby','pause','end','brief'])$(i).classList.toggle('on',i===s);if(['title','lobby','end'].includes(s))mode=s;$('hud').classList.toggle('on',mode==='game');touchUI()}
function home(){devOn=false;$('dev').classList.remove('on');dropNet();isHost=true;me=0;document.exitPointerLock?.();locked=false;stick.run=false;closeNote();$('black').style.opacity=0;$('slits').style.display='none';Snd.drone(-1);Snd.breath(null,0,true);titleScene();show('title')}
function begin(seed,diff,ps){titleOff();newGame(seed,diff,ps);mode='game';$('black').style.opacity=0;$('msg').className='';hud(true);if(ps.length===1&&seen){show('game');ready()}else brief(true)}
// 시작 전 설명. 멀티에서는 모두 준비를 눌러야 시작한다
let seen=false;function brief(play){show(play?'brief':'title');$('brief').classList.add('on');$('bready').textContent=play?'준비 완료':'닫기';const d=play?G.diff:DIFF[+$('diff').value],co=play&&G.pl.length>1;
  $('blife').textContent=co?'잡히면 쓰러진다. 60초 안에 동료가 다가가 E를 길게 눌러 일으켜야 한다.':d.life>1?`혼자일 때는 ${d.life}번 잡히면 끝난다. 함께라면 동료가 일으켜 줄 수 있다.`:'혼자일 때는 한 번 잡히면 끝난다. 함께라면 동료가 일으켜 줄 수 있다.';$('bready').focus()}
function ready(){seen=true;$('brief').classList.remove('on');pauseUI(true);lock();act({k:'ready'})}
function titleOff(){TG=null}
function pauseUI(first){$('bdev').style.display=isHost&&G?.go?'':'none';$('pt').textContent=first?'7병동':G?.pl.length>1?'메뉴 (게임은 계속된다)':'잠시 멈춤';$('pause').classList.add('on')}
function setLocked(v){locked=v;for(const k in keys)keys[k]=false;stick.on=false;if(mode==='game')v?$('pause').classList.remove('on'):devOn||$('brief').classList.contains('on')||pauseUI();touchUI()}
function lock(){Snd.init();if(TOUCH){const d=document.documentElement;try{(d.requestFullscreen||d.webkitRequestFullscreen)?.call(d)?.then?.(()=>screen.orientation?.lock?.('landscape')?.catch?.(()=>{}),()=>{})}catch{}setLocked(true);return}
  try{const r=$('c').requestPointerLock();r?.catch?.(()=>{})}catch{}}
document.addEventListener('pointerlockchange',()=>{if(!TOUCH)setLocked(document.pointerLockElement===$('c'))});
addEventListener('mousemove',e=>{if(!TOUCH)look(e.movementX,e.movementY,.0021)});
function look(dx,dy,k){if(!locked||!G||mode!=='game'||G.L.catchT>0||G.L.note)return;const L=G.L,s=k*opt.sens;L.yaw-=cl(dx,-300,300)*s;L.pitch=cl(L.pitch-cl(dy,-300,300)*s,-1.45,1.45);
  if(L.hid>=0){const l=G.m.lockers[L.hid],b=Math.atan2(-l.fx,-l.fz);L.yaw=b+cl(angd(b,L.yaw),-.6,.6);L.pitch=cl(L.pitch,-.4,.4)}}
addEventListener('mousedown',e=>{if(TOUCH)return;if(locked&&e.button===0)useItem();if(locked&&G&&['dead','out'].includes(G.me.st))G.L.spec++});
addEventListener('keydown',e=>{if(!locked||mode!=='game')return;if(e.code!=='F11'&&e.code!=='F12')e.preventDefault();if(e.repeat)return;keys[e.code]=true;if(e.code==='KeyE')pressE();
  if(['dead','out'].includes(G.me.st)&&(e.code==='ArrowRight'||e.code==='ArrowLeft')){const n=Math.max(1,G.pl.filter(p=>p.st==='alive'&&p!==G.me).length);G.L.spec+=e.code==='ArrowRight'?1:n-1}
  if(e.code==='KeyF')torchKey();if(e.code==='KeyC')crouch();if(e.code==='KeyG')drop();if(e.code==='KeyQ')useItem();
  const d=/^(?:Digit|Numpad)([1-6])$/.exec(e.code);if(d)G.L.sel=d[1]-1});
function torchKey(){if(G.me.st!=='alive'||G.L.hid>=0)return;if(G.L.bat>0)G.L.fl=!G.L.fl;else msg('건전지가 다 됐다. 새 건전지를 골라 써야 한다.',2);Snd.click()}
function crouch(){if(G.me.st==='alive'){G.L.cr=!G.L.cr;stick.run=false;touchUI()}}
const canAct=()=>G&&mode==='game'&&G.go&&G.me.st==='alive'&&G.L.catchT<=0&&!G.L.note;
function useItem(){if(!canAct())return;const i=G.me.inv[G.L.sel];if(i===undefined)return;const k=G.m.items[i].k;if(k==='key')msg('열쇠는 정문에 꽂아야 한다.',2);else if(k==='bat'&&G.L.bat>95)msg('손전등이 아직 가득하다.',2);else act({k:'use',i})}
function drop(){if(!canAct()||G.L.hid>=0)return;const i=G.me.inv[G.L.sel];if(i!==undefined)act({k:'drop',i})}
addEventListener('wheel',e=>{if(locked&&G&&mode==='game')G.L.sel=(G.L.sel+(e.deltaY>0?1:SLOTS-1))%SLOTS},{passive:true});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyE'&&G)G.L.used=false});
addEventListener('beforeunload',e=>{if(mode==='game'&&!G?.ended)e.preventDefault()});
$('name').value=opt.name;$('name').oninput=e=>{opt.name=e.target.value;saveOpt()};
for(const [i,k] of[['osens','sens'],['ovol','vol'],['obri','bri']]){$(i).value=opt[k];$(i).oninput=e=>{opt[k]=+e.target.value;Snd.volume(opt.vol);saveOpt()}}Snd.volume(opt.vol);
$('bsolo').onclick=()=>{Snd.init();dropNet();isHost=true;me=0;roster=[{id:0,name:cleanName(opt.name)}];lobbyDiff=+$('diff').value;startHost()};
$('bhost').onclick=()=>{Snd.init();lobbyDiff=+$('diff').value;host()};$('bjoin').onclick=()=>{Snd.init();join()};$('jc').onkeydown=e=>{if(e.key==='Enter')$('bjoin').click()};
$('bhow').onclick=()=>brief(false);$('bready').onclick=()=>{if(mode==='game')ready();else $('brief').classList.remove('on')};
$('dclose').onclick=()=>devToggle(false);$('bdev').onclick=()=>devToggle(true);$('dsay').onsubmit=e=>{e.preventDefault();const s=$('dtxt').value.trim().slice(0,40);if(s&&isHost&&G&&!G.ended){emit({k:'say',s});$('dtxt').value='';$('dlog').textContent='전원에게 글자를 띄웠습니다.'}};
addEventListener('keydown',e=>{if(e.code==='F2'&&mode==='game'&&G?.go){e.preventDefault();devToggle()}});
$('bstart').onclick=()=>{if(isHost)startHost()};$('bleave').onclick=home;$('bquit').onclick=home;$('bhome').onclick=home;$('bresume').onclick=lock;
$('bagain').onclick=()=>{if(!isHost)return;if(peer){titleScene();$('black').style.opacity=0;show('lobby');sendLobby(true)}else startHost()};

// ───────── 터치 조작 (휴대폰, 태블릿) ─────────
function touchUI(){if(!TOUCH)return;$('touch').classList.toggle('on',mode==='game'&&locked);$('trun').classList.toggle('act',stick.run);$('tcr').classList.toggle('act',!!G?.L.cr)}
$('inv').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||!G)return;e.preventDefault();e.stopPropagation();const i=+b.dataset.i;if(TOUCH&&i===G.L.sel)useItem();G.L.sel=i;bar()});
if(TOUCH){const pad=$('tpad'),nub=$('tnub'),R0=52;let sid=null,ox=0,oy=0,lid=null,lx=0,ly=0;
  pad.addEventListener('pointerdown',e=>{if(sid!==null)return;sid=e.pointerId;pad.setPointerCapture(sid);ox=e.clientX;oy=e.clientY;nub.style.left=ox+'px';nub.style.top=oy+'px';nub.classList.add('on');stick.on=true;stick.x=stick.y=0});
  pad.addEventListener('pointermove',e=>{if(e.pointerId!==sid)return;let x=(e.clientX-ox)/R0,y=(e.clientY-oy)/R0;const l=hyp(x,y);if(l>1){x/=l;y/=l}if(l<.18)x=y=0;stick.x=x;stick.y=y;nub.firstChild.style.transform=`translate(${x*R0}px,${y*R0}px)`});
  const up=e=>{if(e.pointerId!==sid)return;sid=null;stick.on=false;stick.x=stick.y=0;nub.classList.remove('on');nub.firstChild.style.transform=''};pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);
  const v=$('tlook');v.addEventListener('pointerdown',e=>{if(lid!==null)return;lid=e.pointerId;v.setPointerCapture(lid);lx=e.clientX;ly=e.clientY;if(G&&['dead','out'].includes(G.me.st))G.L.spec++});
  v.addEventListener('pointermove',e=>{if(e.pointerId!==lid)return;look(e.clientX-lx,e.clientY-ly,.0052);lx=e.clientX;ly=e.clientY});const lu=e=>{if(e.pointerId===lid)lid=null};v.addEventListener('pointerup',lu);v.addEventListener('pointercancel',lu);
  const btn=(id,f,u)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();if(G&&mode==='game'){f();touchUI()}});if(u)for(const k of['pointerup','pointercancel','pointerleave'])b.addEventListener(k,u)};
  btn('te',()=>{if(!keys.KeyE){keys.KeyE=true;if(G.go)pressE()}},()=>{keys.KeyE=false;if(G)G.L.used=false});btn('tfl',torchKey);btn('tcr',crouch);btn('trun',()=>{stick.run=!stick.run;G.L.cr=false});btn('tdrop',drop);btn('tmenu',()=>setLocked(false));
  addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='game'&&locked)setLocked(false)})}

// ───────── 루프 ─────────
const paused=()=>G&&G.pl.length===1&&!locked&&!window.W7?.force;
function step(dt){now+=dt;if(!G)return;if(TG&&mode!=='game'){titleFrame(dt);return}
  if(mode==='game'&&isHost&&!G.go){G.wait=(G.wait||0)+dt;if(G.pl.every(p=>p.ready||p.st==='gone')||G.wait>90&&G.me.ready)emit({k:'go'})}
  if(mode==='game'&&G.go&&!paused()){G.t+=dt;if(isHost)hostStep(dt);if(mode==='game'){local(dt);if(G.me.st==='alive'&&G.L.catchT<=0){director(dt);mannequins(dt)}}}if(G&&!paused())visuals(dt)}
function draw(){pu.k.value=now%100;pu.bri.value=opt.bri*1.2;R.setRenderTarget(RT);R.render(scene,cam);R.setRenderTarget(null);R.render(pscene,pcam)}
let last=performance.now();function frame(){requestAnimationFrame(frame);const t=performance.now(),all=Math.min(.2,(t-last)/1000),n=Math.max(1,Math.ceil(all/.05));last=t;for(let i=0;i<n;i++)step(all/n);draw()}
// 방장이 다른 창을 봐도 친구들의 게임이 멈추지 않도록 워커 타이머로 계속 진행한다
try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'])));w.onmessage=()=>{if(document.hidden&&mode==='game'&&G?.pl.length>1){const t=performance.now();let d=Math.min(.5,(t-last)/1000);last=t;while(d>.001){step(Math.min(.05,d));d-=.05}}}}catch{}
window.W7={dev,drop,useItem,look,get G(){return G},step,draw,act,keys,get mode(){return mode},emit,pop,ghost,force:false};
titleScene();show('title');frame();
})();
