'use strict';
// 모든 소리는 WebAudio로 실시간 합성한다 (음원 파일 없음)
const Snd=(()=>{
let C,M,rev,nb,vol=.8,breath=null,drone=null;
const rnd=(a,b)=>a+Math.random()*(b-a);
function init(){
  if(C){C.resume();return}
  C=new(window.AudioContext||window.webkitAudioContext)();
  const cp=C.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=8;cp.connect(C.destination);
  M=C.createGain();M.gain.value=vol;M.connect(cp);
  nb=C.createBuffer(1,C.sampleRate*3,C.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ir=C.createBuffer(2,C.sampleRate*2.6,C.sampleRate);
  for(let c=0;c<2;c++){const a=ir.getChannelData(c);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3)}
  rev=C.createConvolver();rev.buffer=ir;const rg=C.createGain();rg.gain.value=.45;rev.connect(rg);rg.connect(M);
}
// 위치가 있으면 3D 음향, 없으면 머릿속에서 나는 소리
function out(p,muffle){
  const g=C.createGain();
  if(p){const n=C.createPanner();n.panningModel='HRTF';n.distanceModel='exponential';n.refDistance=2.2;n.rolloffFactor=1.35;
    n.positionX.value=p[0];n.positionY.value=p[1]??1.4;n.positionZ.value=p[2];
    if(muffle){const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=650;g.connect(f);f.connect(n)}else g.connect(n);
    n.connect(M);n.connect(rev);g.pan=n}
  else{g.connect(M);const s=C.createGain();s.gain.value=.4;g.connect(s);s.connect(rev)}
  return g}
function env(v,t,a,d){const g=C.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);return g}
function noise(o,v,a,d,type,f,q=1,f2,w=0){const t=C.currentTime+w,s=C.createBufferSource();s.buffer=nb;s.loop=true;
  const b=C.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+a+d);b.Q.value=q;
  const e=env(v,t,a,d);s.connect(b);b.connect(e);e.connect(o);s.start(t,Math.random()*2);s.stop(t+a+d+.05)}
function tone(o,v,a,d,type,f,f2,w=0){const t=C.currentTime+w,s=C.createOscillator();s.type=type;s.frequency.setValueAtTime(f,t);if(f2)s.frequency.exponentialRampToValueAtTime(f2,t+a+d);
  const e=env(v,t,a,d);s.connect(e);e.connect(o);s.start(t);s.stop(t+a+d+.05)}
const S={
  step(p,v=.25,m){const o=out(p,m);noise(o,v,.004,.09,'lowpass',rnd(300,480));noise(o,v*.35,.002,.03,'bandpass',rnd(1500,2300),2)},
  drag(p,m){const o=out(p,m);tone(o,.7,.01,.16,'sine',72,38);noise(o,.55,.05,.32,'bandpass',rnd(320,520),1.5)},
  creak(p,m){const o=out(p,m);const n=9;for(let i=0;i<n;i++)tone(o,.09,.01,.07,'sawtooth',rnd(180,260)+i*22,rnd(260,420),i*.065+Math.random()*.02);noise(o,.12,.1,.5,'bandpass',900,6)},
  slam(p,m){const o=out(p,m);tone(o,1.1,.003,.35,'sine',95,34);noise(o,.8,.002,.2,'lowpass',900)},
  knock(p,m){const o=out(p,m);for(let i=0;i<3;i++){tone(o,.7,.002,.09,'sine',150,80,i*.3);noise(o,.3,.002,.05,'lowpass',1100,1,0,i*.3)}},
  rattle(p){const o=out(p);for(let i=0;i<7;i++)noise(o,.35,.002,.06,'bandpass',rnd(1200,2600),4,0,i*.07)},
  search(p){const o=out(p);for(let i=0;i<3;i++)noise(o,.14,.03,.14,'bandpass',rnd(700,1900),2,0,i*.13)},
  key(p){const o=out(p);[2100,2900,3700,2500].forEach((f,i)=>tone(o,.13,.002,.4,'triangle',f,f*.99,i*.07))},
  item(p){const o=out(p);noise(o,.2,.003,.08,'highpass',1800);tone(o,.1,.003,.1,'square',320,220,.05)},
  click(){const o=out();noise(o,.16,.001,.025,'bandpass',2400,2)},
  heart(v){const o=out();tone(o,v,.008,.13,'sine',62,38);tone(o,v*.75,.008,.15,'sine',55,34,.2)},
  whisper(p){const o=out(p);for(let i=0;i<9;i++)noise(o,rnd(.18,.4),.04,rnd(.06,.16),'bandpass',rnd(1300,4200),rnd(3,9),rnd(1300,4200),i*rnd(.13,.17))},
  giggle(p){const o=out(p);for(let i=0;i<6;i++)tone(o,.12,.02,.1,'triangle',rnd(640,760)+(i%2)*120,480,i*.14)},
  sting(){const o=out();[233,247,466,494,1397].forEach(f=>tone(o,.12,.005,1.6,'sawtooth',f,f*1.03));noise(o,.4,.004,.4,'highpass',900);tone(o,.9,.004,.6,'sine',70,28)},
  scream(v=1){const o=out(),sh=C.createWaveShaper(),k=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;k[i]=Math.tanh(x*7)}sh.curve=k;const g=C.createGain();g.gain.value=.55*v;sh.connect(g);g.connect(o);
    const t=C.currentTime;for(let j=0;j<5;j++){const s=C.createOscillator();s.type='sawtooth';let f=rnd(420,980);s.frequency.setValueAtTime(f*.6,t);for(let i=1;i<26;i++)s.frequency.linearRampToValueAtTime(f*rnd(.8,1.7)*(1-i*.012),t+i*.055);
      const e=env(.22,t,.012,1.45);s.connect(e);e.connect(sh);s.start(t);s.stop(t+1.6)}
    noise(sh,.7,.004,1.3,'bandpass',2300,.8,900);tone(o,1.1*v,.003,.7,'sine',88,26)},
  roar(p,m){const o=out(p,m);for(let i=0;i<4;i++)tone(o,.35,.06,1.1,'sawtooth',rnd(70,190),rnd(45,70));noise(o,.9,.05,1.2,'bandpass',700,1.2,260)},
  alarm(){const o=out();for(let i=0;i<4;i++){tone(o,.14,.05,.7,'square',330,250,i*.95)}tone(o,1,.01,2,'sine',50,25)},
  power(){const o=out();tone(o,.5,.01,1.4,'sawtooth',120,22);noise(o,.4,.002,.2,'lowpass',1200)},
  fizz(p){const o=out(p);for(let i=0;i<4;i++)noise(o,.16,.002,rnd(.02,.07),'highpass',2600,1,0,Math.random()*.3)},
  open(){const o=out();noise(o,.6,.4,2.5,'lowpass',500);tone(o,.5,.2,2.2,'sawtooth',48,38)},
  // 숨소리: 그것의 위치를 계속 따라다니는 루프
  breath(p,v,muf){if(!breath){const g=C.createGain();g.gain.value=0;const f=C.createBiquadFilter();f.type='lowpass';const n=C.createPanner();n.panningModel='HRTF';n.distanceModel='exponential';n.refDistance=1.6;n.rolloffFactor=1.7;
      const s=C.createBufferSource();s.buffer=nb;s.loop=true;const b=C.createBiquadFilter();b.type='bandpass';b.frequency.value=520;b.Q.value=2.2;const l=C.createOscillator();l.frequency.value=.55;const lg=C.createGain();lg.gain.value=.5;const am=C.createGain();am.gain.value=.5;l.connect(lg);lg.connect(am.gain);
      const w=C.createOscillator();w.type='sawtooth';w.frequency.value=43;const wg=C.createGain();wg.gain.value=.3;w.connect(wg);wg.connect(am);
      s.connect(b);b.connect(am);am.connect(g);g.connect(f);f.connect(n);n.connect(M);n.connect(rev);s.start();l.start();w.start();breath={g,f,n}}
    const t=C.currentTime;breath.g.gain.setTargetAtTime(v,t,.2);breath.f.frequency.setTargetAtTime(muf?500:4000,t,.15);if(p){breath.n.positionX.value=p[0];breath.n.positionY.value=1.8;breath.n.positionZ.value=p[2]}},
  // 배경 저음: 긴장도(0~1)에 따라 불협화음이 커진다
  drone(k){if(!drone){const g=C.createGain();g.gain.value=0;g.connect(M);g.connect(rev);const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=160;f.connect(g);
      for(const h of[36.7,38.9,55.3,73.9]){const o=C.createOscillator();o.type='sawtooth';o.frequency.value=h;const q=C.createGain();q.gain.value=.25;o.connect(q);q.connect(f);o.start()}
      const hi=C.createGain();hi.gain.value=0;for(const h of[622,659,698]){const o=C.createOscillator();o.frequency.value=h;const l=C.createOscillator();l.frequency.value=rnd(3,6);const lg=C.createGain();lg.gain.value=9;l.connect(lg);lg.connect(o.frequency);o.connect(hi);o.start();l.start()}hi.connect(M);hi.connect(rev);
      const wd=C.createBufferSource();wd.buffer=nb;wd.loop=true;const wf=C.createBiquadFilter();wf.type='bandpass';wf.frequency.value=240;wf.Q.value=1.5;const wg=C.createGain();wg.gain.value=.05;const wl=C.createOscillator();wl.frequency.value=.07;const wlg=C.createGain();wlg.gain.value=110;wl.connect(wlg);wlg.connect(wf.frequency);wl.start();wd.connect(wf);wf.connect(wg);wg.connect(g);wd.start();drone={g,f,hi}}
    const t=C.currentTime;drone.g.gain.setTargetAtTime(k<0?0:.22+k*.5,t,.6);drone.f.frequency.setTargetAtTime(130+Math.max(0,k)*420,t,.6);drone.hi.gain.setTargetAtTime(Math.max(0,k-.35)*.045,t,.8)}
};
const api={init,get ready(){return!!C},volume(v){vol=v;if(M)M.gain.value=v},
  listen(x,y,z,fx,fy,fz){if(!C)return;const L=C.listener;if(L.positionX){L.positionX.value=x;L.positionY.value=y;L.positionZ.value=z;L.forwardX.value=fx;L.forwardY.value=fy;L.forwardZ.value=fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(x,y,z);L.setOrientation(fx,fy,fz,0,1,0)}}};
for(const k in S)api[k]=(...a)=>{if(C)S[k](...a)};
return api})();
