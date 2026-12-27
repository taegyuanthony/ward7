'use strict';
// 실제 녹음(CC0, sfx/CREDITS.md)을 3D 위치에 맞춰 재생한다
const Snd=(()=>{
let C,M,rev,vol=.8,breath=null,bed=null;const B={},rnd=(a,b)=>a+Math.random()*(b-a);
function init(){
  if(C){C.resume();return}
  C=new(window.AudioContext||window.webkitAudioContext)();C.resume();
  const cp=C.createDynamicsCompressor();cp.threshold.value=-12;cp.ratio.value=6;cp.connect(C.destination);
  M=C.createGain();M.gain.value=vol;M.connect(cp);
  // 긴 복도의 울림
  const n=C.sampleRate*2.2|0,ir=C.createBuffer(2,n,C.sampleRate);for(let c=0;c<2;c++){const a=ir.getChannelData(c);let l=0;for(let i=0;i<n;i++){const k=i/n;l+=((Math.random()*2-1)-l)*(.75-.6*k);a[i]=l*Math.pow(1-k,3.2)}}
  rev=C.createConvolver();rev.buffer=ir;const rg=C.createGain();rg.gain.value=.55;rev.connect(rg);rg.connect(M);
  for(const k in window.SFX||{}){const s=atob(SFX[k]),u=new Uint8Array(s.length);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);C.decodeAudioData(u.buffer,b=>B[k]=b,()=>console.error('소리 해독 실패',k))}
}
function panner(p,ref,roll){const n=C.createPanner();n.panningModel='HRTF';n.distanceModel='exponential';n.refDistance=ref;n.rolloffFactor=roll;setPos(n,p);return n}
const setPos=(n,p)=>{if(n.positionX){n.positionX.value=p[0];n.positionY.value=p[1]??1.4;n.positionZ.value=p[2]}else n.setPosition(p[0],p[1]??1.4,p[2])};
// p가 없으면 머릿속에서 나는 소리. muffle이면 벽 너머
function play(k,p,v=1,{muffle,rate=1,w=0,wet=.6,lp}={}){const b=B[k];if(!b)return;const s=C.createBufferSource();s.buffer=b;s.playbackRate.value=rate*rnd(.94,1.06);const g=C.createGain();g.gain.value=v;s.connect(g);let o=g;
  if(muffle||lp){const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=lp||700;o.connect(f);o=f}
  if(p){const n=panner(p,2.4,1.3);o.connect(n);o=n}
  o.connect(M);const r=C.createGain();r.gain.value=wet;o.connect(r);r.connect(rev);s.start(C.currentTime+w)}
const any=(k,n)=>k+Math.floor(Math.random()*n);
function loop(k,to){const b=B[k];if(!b)return null;
  // 이음새가 안 들리도록 끝부분을 앞부분에 겹쳐 섞는다
  const sr=b.sampleRate,d=b.getChannelData(0),x=Math.min(sr*.9|0,d.length>>2),st=sr*.06|0,n=d.length-x-st*2,o=C.createBuffer(1,n,sr),q=o.getChannelData(0);
  for(let i=0;i<n;i++)q[i]=d[i+st];for(let i=0;i<x;i++){const t=i/x;q[i]=q[i]*Math.sqrt(t)+d[st+n+i]*Math.sqrt(1-t)}
  const s=C.createBufferSource();s.buffer=o;s.loop=true;const g=C.createGain();g.gain.value=0;s.connect(g);g.connect(to);s.start();return g}
const S={
  step:(p,v=.25,m)=>play(any('step',5),p,v*2.2,{muffle:m,wet:.35}),drag:(p,m)=>play(any('wet',3),p,1.2,{muffle:m}),
  creak:(p,m)=>play(any('door',3),p,.75,{muffle:m}),slam:(p,m)=>play(any('slam',3),p,1.1,{muffle:m}),knock:(p,m)=>play('knock',p,1.1,{muffle:m}),
  locker:(p,o)=>play(o?'lockerO':'lockerC',p,.7),rattle:p=>play('rattle',p,.9),insert:p=>play('insert',p,1),search:p=>play('drawer',p,.8,{wet:.3}),
  key:p=>play(any('key',2),p,.8),item:p=>play('item',p,.8,{wet:.25}),pill:p=>play('pill',p,.8,{wet:.25}),click:()=>play('click',null,.5,{wet:.15}),
  heart:v=>play('heart',null,v*1.7,{wet:.05}),whisper:p=>play(any('whisper',2),p,1.4,{wet:.35}),moan:p=>play(any('moan',3),p,1,{muffle:Math.random()<.5,wet:1}),
  sting:()=>play('sting',null,1),scream:(v=1)=>play(any('scream',2),null,1.15*v,{wet:.5}),roar:(p,m)=>play(any('roar',3),p,1.35,{muffle:m,wet:.8}),
  alarm:()=>{play('alarm',null,.35,{wet:.8});play('power',null,.8)},power:()=>play('power',null,.8),fizz:p=>play('fizz',p,.7),open:()=>play('gate',null,1),
  breath(p,v,m){breath??=(()=>{const f=C.createBiquadFilter();f.type='lowpass';const n=panner([0,0,0],1.8,1.5),g=loop('breath',f);if(!g)return null;f.connect(n);n.connect(M);n.connect(rev);return{g,f,n}})();if(!breath)return;
    const t=C.currentTime;breath.g.gain.setTargetAtTime(v*1.5,t,.2);breath.f.frequency.setTargetAtTime(m?550:6000,t,.15);if(p)setPos(breath.n,p)},
  // 배경음: 평소엔 건물의 낮은 울림, 위험하면 불협화음이 올라온다
  drone(k){if(!bed){if(!B.amb0||!B.amb1||!B.tense)return;bed=[loop('amb0',M),loop('amb1',M),loop('tense',M)]}
    const t=C.currentTime,q=Math.max(0,k),on=k<0?0:1;bed[0].gain.setTargetAtTime(on*(.5+q*.25),t,.8);bed[1].gain.setTargetAtTime(on*.3,t,.8);bed[2].gain.setTargetAtTime(on*Math.max(0,q-.2)*.95,t,.7)}
};
const api={init,loaded:()=>Object.keys(B).length,volume(v){vol=v;if(M)M.gain.value=v},
  listen(x,y,z,fx,fy,fz){if(!C)return;const L=C.listener;if(L.positionX){L.positionX.value=x;L.positionY.value=y;L.positionZ.value=z;L.forwardX.value=fx;L.forwardY.value=fy;L.forwardZ.value=fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(x,y,z);L.setOrientation(fx,fy,fz,0,1,0)}}};
for(const k in S)api[k]=(...a)=>{if(C)S[k](...a)};
return api})();
