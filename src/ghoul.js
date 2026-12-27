'use strict';
// 그것: 거리장(SDF)으로 뼈와 살을 빚은 뒤 표면을 뽑아 이음새 없는 몸을 만든다
const Flesh=(()=>{
const mx=Math.max,mn=Math.min,H3=Math.hypot;
const sm=(a,b,k)=>{const h=mx(k-Math.abs(a-b),0)/k;return mn(a,b)-h*h*k*.25},cut=(a,b,k)=>-sm(-a,b,k);
const ell=(x,y,z,cx,cy,cz,a,b,c)=>{const X=x-cx,Y=y-cy,Z=z-cz,k=H3(X/a,Y/b,Z/c),q=H3(X/(a*a),Y/(b*b),Z/(c*c));return q<1e-9?-mn(a,b,c):k*(k-1)/q};
const cap=(x,y,z,A,B,r,s=r)=>{const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2],t=mx(0,mn(1,(px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz)));return H3(px-dx*t,py-dy*t,pz-dz*t)-(r+(s-r)*t)};
// Surface Nets
function mesh(f,a,b,h,paint){const n=[0,1,2].map(i=>Math.ceil((b[i]-a[i])/h)+1),[nx,ny,nz]=n,V=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[id(i,j,k)]=f(a[0]+i*h,a[1]+j*h,a[2]+k*h);
  const I=new Int32Array(V.length).fill(-1),P=[],N=[],C=[],T=[],c=[0,0,0];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let sx=0,sy=0,sz=0,q=0,m=0;const v=[];for(let e=0;e<8;e++){const w=V[id(i+(e&1),j+(e>>1&1),k+(e>>2))];v.push(w);if(w<0)m|=1<<e}
    if(!m||m===255)continue;for(let e=0;e<8;e++)for(const d of[1,2,4])if(!(e&d)&&(v[e]<0)!==(v[e|d]<0)){const t=v[e]/(v[e]-v[e|d]);sx+=(e&1)+(d===1?t:0);sy+=(e>>1&1)+(d===2?t:0);sz+=(e>>2)+(d===4?t:0);q++}
    I[id(i,j,k)]=P.length/3;const x=a[0]+(i+sx/q)*h,y=a[1]+(j+sy/q)*h,z=a[2]+(k+sz/q)*h,E=h*.6;P.push(x,y,z);
    const gx=f(x+E,y,z)-f(x-E,y,z),gy=f(x,y+E,z)-f(x,y-E,z),gz=f(x,y,z+E)-f(x,y,z-E),l=H3(gx,gy,gz)||1;N.push(gx/l,gy/l,gz/l);C.push(...(paint?paint(x,y,z):[1,1,1]))}
  const quad=(p,q,r,s,fl)=>{if(p<0||q<0||r<0||s<0)return;fl?T.push(p,q,r,p,r,s):T.push(p,r,q,p,s,r)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=V[id(i,j,k)]<0;
    if(o!==V[id(i+1,j,k)]<0)quad(I[id(i,j-1,k-1)],I[id(i,j,k-1)],I[id(i,j,k)],I[id(i,j-1,k)],o);
    if(o!==V[id(i,j+1,k)]<0)quad(I[id(i-1,j,k-1)],I[id(i-1,j,k)],I[id(i,j,k)],I[id(i,j,k-1)],o);
    if(o!==V[id(i,j,k+1)]<0)quad(I[id(i-1,j-1,k)],I[id(i,j-1,k)],I[id(i,j,k)],I[id(i-1,j,k)],o)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(T);return g}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*mx(0,mn(1,t))),SK=[.74,.69,.63],DK=[.17,.09,.09],BL=[.2,.018,.012],GR=[.045,.004,.004];
const nz1=x=>{const s=Math.sin(x*127.1)*43758.5;return s-Math.floor(s)};
// 부위별 형태. 원점은 관절
const torso=(x,y,z)=>{const X=Math.abs(x);let d=ell(X,y,z,0,-.4,0,.135,.1,.085);d=sm(d,cap(x,y,z*1.15,[0,-.38,0],[0,-.1,-.01],.068,.08),.07);
  let r=ell(X,y,z,0,.03,-.005,.15,.2,.105);r+=.0065*Math.sin(y*118-X*22+z*20)*mx(0,mn(1,(.15-Math.abs(y))*14))*mn(1,X*22);d=sm(d,r,.05);
  d=sm(d,cap(X,y,z,[.015,.185,.082],[.18,.2,.01],.012,.013),.014);d=sm(d,cap(X,y,z,[.09,.17,-.02],[.2,.165,0],.05,.042),.05);
  d=cut(d,ell(X,y,z,.075,.215,.05,.05,.018,.03),.02);d=cut(d,ell(X,y,z,0,-.15,.1,.07,.07,.035),.05);
  d=sm(d,cap(x,y,z,[0,.15,-.02],[0,.4,.035],.046,.039),.05);d=sm(d,cap(X,y,z,[.012,.18,.07],[.04,.35,.03],.007,.008),.014);
  for(let i=0;i<9;i++)d=sm(d,H3(x,y+.42-i*.075,z+.093-Math.abs(i-4)*.003)-.011,.018);return d};
const pTor=(x,y,z)=>mix(mix(SK,DK,mx(0,Math.sin(y*118-Math.abs(x)*22))*.32),BL,z>.02&&y>.12&&Math.abs(x+.01)<.045+nz1(Math.floor(x*160))*.03?.75:0);
const uArm=(x,y,z)=>{let d=cap(x,y,z,[0,0,0],[0,-.5,0],.034,.021);d=sm(d,ell(x,y,z,0,-.16,.012,.031,.13,.033),.03);d=sm(d,H3(x,y+.51,z)-.029,.03);return d};
const fing=(()=>{const L=[];for(let i=0;i<4;i++){const s=(i-1.5),a=[s*.017,-.575,.012],b=[s*.03,-.68-(i===1||i===2?.02:0),.035],c=[s*.036,-.79-(i===1||i===2?.035:0),.02],e=[s*.037,-.835-(i===1||i===2?.04:0),-.004];L.push([a,b,c,e])}L.push([[-.03,-.52,.01],[-.062,-.6,.035],[-.07,-.68,.04],[-.068,-.715,.03]]);return L})();
const lArm=(x,y,z)=>{let d=cap(x,y,z,[0,0,0],[0,-.46,0],.027,.015);d=sm(d,ell(x,y,z,0,-.1,0,.03,.12,.029),.03);d=sm(d,H3(x-.011,y+.46,z)-.014,.014);d=sm(d,ell(x,y,z,0,-.53,.004,.033,.055,.013),.02);
  if(y<-.44)for(const [a,b,c,e] of fing){let f=mn(cap(x,y,z,a,b,.0085,.0068),cap(x,y,z,b,c,.0068,.0052));f=sm(f,H3(x-b[0],y-b[1],z-b[2])-.0098,.007);f=mn(f,cap(x,y,z,c,e,.0055,.0012));d=sm(d,f,.008)}return d};
const pArm=(x,y,z)=>mix(mix(SK,DK,(-.5-y)*2.6),BL,y<-.6?.55*nz1(Math.floor(y*50))+.2:0);
const thigh=(x,y,z)=>{let d=cap(x,y,z,[0,0,0],[0,-.5,0],.058,.034);d=sm(d,ell(x,y,z,0,-.52,.008,.04,.045,.042),.03);return d};
const shin=(x,y,z)=>{let d=cap(x,y,z,[0,0,0],[0,-.46,0],.034,.021);d=sm(d,ell(x,y,z,0,-.14,-.022,.033,.12,.034),.03);d=sm(d,cap(x,y,z,[0,-.48,-.03],[0,-.505,.13],.026,.018),.03);for(let i=0;i<5;i++)d=sm(d,cap(x,y,z,[(i-2)*.013,-.505,.12],[(i-2)*.017,-.515,.17-i*.006],.009,.007),.008);return d};
const pLeg=(x,y,z)=>mix(SK,DK,(-.3-y)*2.2);
const head=(x,y,z)=>{const X=Math.abs(x);let d=ell(X,y,z,0,.045,-.018,.075,.092,.096);d=sm(d,ell(X,y,z,0,-.03,.022,.054,.09,.066),.04);
  d=sm(d,cap(X,y,z,[.026,-.012,.076],[.064,-.004,.022],.011,.011),.02);d=sm(d,cap(X,y,z,[0,.032,.084],[.045,.036,.064],.011,.01),.02);
  d=sm(d,cap(X,y,z,[.05,-.03,-.005],[.036,-.125,.018],.015,.013),.03);d=sm(d,cap(X,y,z,[.036,-.125,.018],[0,-.158,.052],.013,.017),.022);
  d=cut(d,ell(X,y,z,.031,.006,.09,.0215,.0175,.03),.013);d=cut(d,ell(X,y,z,.058,-.068,.048,.02,.034,.028),.03);
  d=cut(d,ell(X,y,z,.07,.03,.035,.012,.03,.03),.02);
  d=sm(d,cap(x,y,z,[0,.02,.083],[.002,-.022,.1],.0055,.0085),.012);d=sm(d,H3(X-.0085,y+.026,z-.092)-.0058,.007);d=cut(d,ell(X,y,z,.006,-.031,.1,.0032,.0045,.007),.003);
  d=cut(d,ell(X,y,z,0,-.094,.082,.0285,.046,.052),.009);d=sm(d,cap(X,y,z,[0,-.047,.083],[.024,-.06,.071],.0042,.0036),.006);
  d=sm(d,ell(X,y,z,.079,-.002,-.012,.007,.026,.015),.01);d=sm(d,cap(x,y,z,[0,-.05,-.04],[0,-.215,-.062],.038,.032),.04);
  d=sm(d,cap(X,y,z,[.045,-.05,-.03],[.02,-.2,-.04],.008,.007),.015);return d};
const pHead=(x,y,z)=>{const X=Math.abs(x);let c=SK;c=mix(c,DK,1.25-H3((X-.031)/.03,(y-.004)/.028,(z-.08)/.05));c=mix(c,DK,.8-H3((X-.056)/.03,(y+.065)/.045,(z-.045)/.045));
  const m=H3(x/.033,(y+.094)/.052,(z-.075)/.05);c=mix(c,BL,(1.5-m)*1.3);if(ell(X,y,z,0,-.094,.082,.0285,.046,.052)<.0035&&z<.082)c=mix(c,GR,.95);
  const s=nz1(Math.floor(x*210)),t=nz1(Math.floor(x*340)+9);if(z>.02&&y<-.12&&s>.35)c=mix(c,BL,.85);if(z>.03&&y<-.004&&y>-.05-t*.09&&Math.abs(X-.031)<.013&&t>.35)c=mix(c,GR,.8);
  if(z<.01)c=mix(c,[.02,.012,.012],(-.09-y)*11);
  if(y>.075-mx(0,z)*.12&&z<.075)c=mix(c,[.03,.028,.03],.85);return c};
let G=null;
function build(){if(G)return G;G={torso:mesh(torso,[-.3,-.55,-.17],[.3,.42,.17],.0115,pTor),uArm:mesh(uArm,[-.06,-.57,-.06],[.06,.06,.07],.0085,pArm),lArm:mesh(lArm,[-.1,-.9,-.05],[.09,.05,.07],.0056,pArm),
  thigh:mesh(thigh,[-.08,-.6,-.08],[.08,.08,.08],.01,pLeg),shin:mesh(shin,[-.07,-.56,-.08],[.07,.06,.2],.008,pLeg),head:mesh(head,[-.105,-.28,-.135],[.105,.155,.125],.0034,pHead),
  hair:hair(),teeth:teeth(),gown:gown()};return G}
// 젖은 머리카락 한 올 한 올
function hair(){const P=[],N=[],T=[],r=Math.random;for(let i=0;i<620;i++){const front=i<34,a=front?(r()-.5)*1.5:Math.PI*(.5+(r()-.5)*1.32)+Math.PI/2,e=front?.95+r()*.35:.35+r()*1.15,ca=Math.cos(e),sx=Math.sin(a)*ca*.079,sz=Math.cos(a)*ca*.1-.016,sy=.045+Math.sin(e)*.096;
    const len=front?.16+r()*.24:.3+r()*.32,w=front?.0013:.0022+r()*.0016,n=9,o=P.length/3,out=H3(sx,sz)||1,wx=r()*6,wv=.006+r()*.01;let x=sx,y=sy,z=sz;
    for(let k=0;k<=n;k++){const t=k/n;P.push(x-w*(1-t*.8)*Math.cos(a),y,z+w*(1-t*.8)*Math.sin(a),x+w*(1-t*.8)*Math.cos(a),y,z-w*(1-t*.8)*Math.sin(a));N.push(sx/out,.25,sz/out,sx/out,.25,sz/out);
      if(k<n){const b=o+k*2;T.push(b,b+1,b+2,b+1,b+3,b+2)}
      const push=t<.3?1-t*2.6:0;x+=sx/out*.021*push+Math.sin(wx+t*7)*wv*.35;z+=sz/out*.024*push+Math.cos(wx*1.7+t*6)*wv*.3;y-=len/n*(t<.12?.35:1);
      // 머리 속으로 파고들지 않게 밀어낸다
      const X=x/.084,Y=(y-.03)/.11,Z=(z+.012)/.108,q=H3(X,Y,Z);if(q<1&&q>.01){x=X/q*.084;z=Z/q*.108-.012}else if(y<-.08&&!front){const u=H3(x,z);if(u<.066){x*=.066/u;z*=.066/u}}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(T);return g}
function teeth(){const L=[];for(const up of[1,-1])for(let i=0;i<11;i++){if(nz1(i*3.3+up)>.86)continue;const a=(i-5)/5*1.12,l=(.011+nz1(i*7.7+up)*.008)*(up>0?1:.85),c=new THREE.ConeGeometry(.0031,l,7,3);c.scale(1,1,.7);c.rotateX(up>0?Math.PI-.12:.12);c.rotateZ((nz1(i*5+up)-.5)*.42);const x=Math.sin(a)*.0235,z=.043+Math.cos(a)*.032;c.translate(x,up>0?-.0585-Math.abs(x)*.22-l/2+.003:-.1335+Math.abs(x)*.5+l/2-.003,z-(up>0?0:.012));L.push(c.toNonIndexed())}
  const g=new THREE.BufferGeometry();for(const [k,n] of[['position',3],['normal',3]]){const a=[];for(const q of L)a.push(...q.attributes[k].array);g.setAttribute(k,new THREE.Float32BufferAttribute(a,n))}return g}
function gown(){const pts=[[.3,-1.0],[.285,-.85],[.25,-.65],[.215,-.42],[.185,-.2],[.182,-.02],[.196,.1],[.186,.17],[.165,.2]].map(p=>new THREE.Vector2(p[0],p[1])),g=new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(44),96).rotateY(Math.PI),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),k=mx(0,.17-y),f=1+k*(.1*Math.sin(a*7+y*3)+.07*Math.sin(a*13-y*5+1)+.05*Math.sin(a*23+y*4))+.018*Math.sin(y*31+a*5)*Math.sin(a*3+1)+.012*Math.sin(y*57-a*9);p.setXYZ(i,x*f,y+Math.sin(a*2+1)*.03*k,z*f*.74)}g.computeVertexNormals();return g}
// 피부: 물체 좌표 노이즈로 핏줄, 얼룩, 모공을 만들어 가까이서도 뭉개지지 않는다
const skin=tint=>{const m=new THREE.MeshStandardMaterial({color:tint,vertexColors:true,roughness:.52,metalness:0});m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vO;
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.1)*.25+ns(p*4.3)*.125+ns(p*8.7)*.06;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
float mo=fb(vO*26.);vec3 wp=vO+.018*vec3(ns(vO*45.),ns(vO*45.+7.),ns(vO*45.+13.));float ve=1.-smoothstep(0.,.05,abs(ns(wp*32.)-.5));
diffuseColor.rgb*=mix(vec3(.5,.42,.46),vec3(1.12,1.08,1.),smoothstep(.25,.62,mo));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.42,.62),ve*.5);diffuseColor.rgb*=.86+.28*ns(vO*420.);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float b=fb(vO*85.)*.0042+ns(vO*520.)*.0006+ve*.0006;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(b)*r1+dFdy(b)*r2);normal=normalize(abs(dt)*normal-gr);}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*(.72+.6*ns(vO*60.));')};return m};
const mats={};
function mat(v){return mats[v]??={skin:skin(v?0x77767a:0x958d84),hair:new THREE.MeshPhongMaterial({color:0x070606,shininess:60,specular:0x1b1a1c,side:2}),teeth:new THREE.MeshPhongMaterial({color:0x7d6c48,shininess:70,specular:0x3a3a30}),
  eye:(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#7f7866';g.fillRect(0,0,128,128);for(let i=0;i<46;i++){g.strokeStyle='rgba(120,14,8,.5)';g.beginPath();const a=Math.random()*7;g.moveTo(32+Math.cos(a)*34,64+Math.sin(a)*60);g.quadraticCurveTo(32+Math.cos(a+.3)*22,64+Math.sin(a+.3)*40,32+Math.cos(a)*11,64+Math.sin(a)*22);g.stroke()}
    const q=g.createRadialGradient(32,64,2,32,64,27);q.addColorStop(0,v?'#d8d6cc':'#000');q.addColorStop(.35,v?'#cfcdc2':'#060505');q.addColorStop(.5,v?'#b7b5aa':'#6f7468');q.addColorStop(1,'#8f8b7c00');g.fillStyle=q;g.save();g.translate(32,64);g.scale(.5,1);g.translate(-32,-64);g.beginPath();g.arc(32,64,27,0,7);g.fill();g.restore();const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return new THREE.MeshPhongMaterial({map:t,shininess:220,specular:0x3a3a3a,emissive:0x0d0b08})})(),
  gown:(()=>{const c=document.createElement('canvas');c.width=512;c.height=1024;const g=c.getContext('2d'),r=Math.random;g.fillStyle='#8a897c';g.fillRect(0,0,512,1024);
    for(let i=0;i<900;i++){g.fillStyle=`rgba(${r()<.5?'30,28,24':'190,188,170'},.06)`;g.fillRect(r()*512,r()*1024,1+r()*2,30+r()*120)}
    for(let y=0;y<1024;y+=46)for(let x=0;x<512;x+=46){g.fillStyle='rgba(50,70,82,.34)';g.fillRect(x+(y/46%2)*23,y,5,5)}
    const bl=(x,y,s,col)=>{const q=g.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,col+')');q.addColorStop(.6,col.replace(/[\d.]+$/,'')+'.45)');q.addColorStop(1,col.replace(/[\d.]+$/,'')+'0)');g.fillStyle=q;g.fillRect(x-s,y-s,s*2,s*2)};
    for(let i=0;i<34;i++)bl(r()*512,300+r()*724,40+r()*110,'rgba(38,28,14,.34');for(let i=0;i<9;i++)bl(80+r()*140,30+r()*210,40+r()*70,'rgba(52,5,3,.75');for(let i=0;i<8;i++)bl(r()*512,500+r()*500,24+r()*60,'rgba(48,6,4,.6');
    for(let i=0;i<38;i++){g.fillStyle=`rgba(44,4,2,${.25+r()*.45})`;g.fillRect(60+r()*170,60+r()*120,2+r()*4,80+r()*330)}
    g.globalCompositeOperation='destination-out';for(let x=0;x<512;x+=5){const l=30+Math.abs(Math.sin(x*.043))*90+r()*66+(r()<.1?130:0);g.fillRect(x,1024-l,6,l)}for(let i=0;i<9;i++){g.beginPath();g.ellipse(r()*512,560+r()*380,4+r()*13,16+r()*48,r()*.6,0,7);g.fill()}
    const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return new THREE.MeshPhongMaterial({map:t,bumpMap:t,bumpScale:.012,alphaTest:.5,side:2,shininess:8,specular:0x0a0a0a,color:v?0x74787e:0x8f8b80})})()}}
return{build,mat}})();
function makeHead(v=0){const g=Flesh.build(),m=Flesh.mat(v),h=new THREE.Group(),f=new THREE.Mesh(g.head,m.skin);f.castShadow=true;const hr=new THREE.Mesh(g.hair,m.hair);hr.castShadow=true;h.add(f,hr,new THREE.Mesh(g.teeth,m.teeth));
  for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.0148,24,18),m.eye);e.position.set(s*.0305,.005,.0705);e.rotation.y=-s*.06;h.add(e)}h.shared=true;return h}
function makeGhoul(v=0){const g=new THREE.Group(),b=Flesh.build(),m=Flesh.mat(v),body=new THREE.Group();g.add(body);const M=(q,k=m.skin)=>{const o=new THREE.Mesh(q,k);o.castShadow=o.receiveShadow=true;return o};
  const limb=(a,c,l,x,y,flip)=>{const p=new THREE.Group();p.position.set(x,y,0);const u=M(a),w=new THREE.Group(),d=M(c);w.position.y=-l;if(flip){d.rotation.y=Math.PI*.12}w.add(d);p.add(u,w);p.low=w;return p};
  const lL=limb(b.thigh,b.shin,.52,-.085,1.03),lR=limb(b.thigh,b.shin,.52,.085,1.03),t=new THREE.Group();t.position.y=1.42;t.add(M(b.torso),M(b.gown,m.gown));
  const aL=limb(b.uArm,b.lArm,.51,-.205,1.585),aR=limb(b.uArm,b.lArm,.51,.205,1.585,1);aL.scale.x=1;aR.low.scale.x=-1;const head=makeHead(v);head.position.set(0,1.925,.075);body.add(t,aL,aR,head);g.add(lL,lR);g.parts={lL,lR,aL,aR,head,body};return g}
