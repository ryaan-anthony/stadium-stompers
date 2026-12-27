/* ---------- SOUND: real crowds, crashes and fireworks, and a big-block V8, mixed live. Sources and licences: sounds/CREDITS.md
   Engine uses exhaust responses from engine-sim, Copyright 2022 AngeTheGreat (Ange Yaghi), MIT licence ---------- */
const Snd=(()=>{
 // one-shots with several takes play a random one; loops carry their start and length in seconds
 const TAKES={cheer:4,whoop:4,crush:4,crash:2,panel:3,clank:3,firework:5,land:2,ooh:1,glass:1,backfire:1};
 const LOOPS={"crowd-roar": [0.25, 18.4], "crowd-murmur": [0.25, 8.59998], "v8-900": [0.25, 2.26667], "v8-1500": [0.25, 2.32], "v8-2300": [0.25, 2.29565], "v8-3300": [0.25, 2.29091], "v8-4500": [0.25, 2.29333], "v8-5800": [0.25, 2.29655]};
 // how loud each kind of sound sits under the engine, which always leads
 const LEVEL={crush:.5,crash:.58,panel:.42,clank:.4,glass:.3,land:.13,firework:.85,backfire:.6,ooh:1,cheer:1.75,whoop:1.7};
 const V8=[900,1500,2300,3300,4500,5800];
 let ac,ctx0,job,master,verb,sfx,out,ready=false,muted=false,buf={},eng=[],engGain,engLP,engSh,whine,whineG,murG,roarG,skidG,noiseB,lastCheer=-9,lastWhoop=-9,exc=0,lastT=0;
 const rnd=(a,b)=>a+Math.random()*(b-a),gain=(v,to)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g},ST=(p,v,t=.06)=>p.setTargetAtTime(v,ac.currentTime,t);
 const read=async n=>{const u=window.INLINE?.['sounds/'+n+'.mp3']||'sounds/'+n+'.mp3';let d;if(u.startsWith('data:')){const b=atob(u.slice(u.indexOf(',')+1));d=new Uint8Array(b.length);for(let i=0;i<b.length;i++)d[i]=b.charCodeAt(i);d=d.buffer}else{const r=await fetch(u);if(!r.ok)throw Error(u);d=await r.arrayBuffer()}
  return new Promise((ok,no)=>{const p=ac.decodeAudioData(d,ok,no);p?.then?.(ok,no)})};
 const loop=(n,to)=>{const s=ac.createBufferSource(),[a,l]=LOOPS[n];s.buffer=buf[n];s.loop=true;s.loopStart=a;s.loopEnd=a+l;s.connect(to);s.start(0,a+Math.random()*l);return s};
 async function build(c){
  ac=c;master=ac.createDynamicsCompressor();master.threshold.value=-13;master.ratio.value=4;master.attack.value=.004;master.release.value=.2;out=gain(muted?0:.66,ac.destination);
  const safe=ac.createWaveShaper(),sc=new Float32Array(2048);for(let i=0;i<2048;i++){const x=(i/1023.5-1)*2,a=Math.abs(x);sc[i]=(a<.9?x:Math.sign(x)*(.9+.5*Math.tanh((a-.9)/.5)))}safe.curve=sc;const pre=gain(.5,safe);master.connect(pre);safe.connect(out); // rounds off peaks so a phone speaker never crackles
  const n=ac.sampleRate*1.8|0,ir=ac.createBuffer(2,n,ac.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let l=0;for(let i=0;i<n;i++){l+=(rnd(-1,1)-l)*.42;d[i]=l*Math.exp(-i/ac.sampleRate*3.4)*.4}}
  verb=ac.createConvolver();verb.buffer=ir;verb.connect(gain(.5,master));sfx=gain(1.35,master);sfx.connect(gain(.45,verb));
  const names=[...Object.keys(LOOPS)];for(const k in TAKES)for(let i=1;i<=TAKES[k];i++)names.push(TAKES[k]>1?k+'-'+i:k);
  await Promise.all(names.map(async n=>{try{buf[n]=await read(n)}catch(e){console.warn('Sound missing:',n)}}));
  engGain=gain(0,master);engGain.connect(gain(.2,verb));engSh=ac.createBiquadFilter();engSh.type='peaking';engSh.frequency.value=320;engSh.Q.value=.7;engSh.gain.value=5;engSh.connect(engGain);
  const grit=ac.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(x*1.7+.12)-Math.tanh(.12)}grit.curve=cv;grit.oversample='2x';
  engLP=ac.createBiquadFilter();engLP.type='lowpass';engLP.Q.value=.8;engLP.connect(engSh);grit.connect(engLP);
  for(const r of V8)if(buf['v8-'+r]){const g=gain(0,grit);eng.push({r,g,s:loop('v8-'+r,g)})}
  whine=ac.createOscillator();whine.type='sawtooth';const wf=ac.createBiquadFilter();wf.type='bandpass';wf.Q.value=4;wf.frequency.value=1500;whineG=gain(0,engGain);whine.connect(wf);wf.connect(whineG);whine.start();
  murG=gain(0,master);roarG=gain(0,master);if(buf['crowd-murmur'])loop('crowd-murmur',murG);if(buf['crowd-roar'])loop('crowd-roar',roarG);
  noiseB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const nd=noiseB.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=rnd(-1,1);
  const sf=ac.createBiquadFilter(),ns=ac.createBufferSource();sf.type='bandpass';sf.frequency.value=620;sf.Q.value=.5;skidG=gain(0,master);ns.buffer=noiseB;ns.loop=true;ns.connect(sf);sf.connect(skidG);ns.start();
  ready=true}
 // pan is -1 (left) to 1 (right); at is a delay in seconds
 function play(k,v=1,rate=1,pan=0,at=0){if(!ready)return;
  const n=TAKES[k]>1?k+'-'+(1+Math.random()*TAKES[k]|0):k,b=buf[n];if(!b)return;const s=ac.createBufferSource(),g=gain(v*(LEVEL[k]??1),sfx);s.buffer=b;s.playbackRate.value=rate*rnd(.97,1.03);
  if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));s.connect(p);p.connect(g)}else s.connect(g);s.start(ac.currentTime+at)}
 // big moments get a full stadium cheer; ones that follow close behind add a shorter whoop on top
 function cheer(v=1,gasp){if(!ready)return;exc=Math.max(exc,v);const t=ac.currentTime,d=t-lastCheer;if(gasp&&d>4&&t-lastWhoop>2.2){lastWhoop=t;play('ooh',.9);return}if(v>=.6&&d>5){lastCheer=t;play('cheer',.62*v,1,0,.12)}else if(d>2.2&&t-lastWhoop>2.2){lastWhoop=t;play('whoop',.55*v,1,0,.1)}}
 function tone(type,pts,v,dur,filt,at=0){if(!ready)return;const o=ac.createOscillator(),g=gain(0,sfx),t=ac.currentTime+at;o.type=type;pts.forEach(([s,f],i)=>i?o.frequency.linearRampToValueAtTime(f,t+s):o.frequency.setValueAtTime(f,t));
  let d=g;if(filt){d=ac.createBiquadFilter();d.type='lowpass';d.frequency.value=filt;d.connect(g)}o.connect(d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);g.gain.setValueAtTime(v,t+dur*.6);g.gain.linearRampToValueAtTime(0,t+dur);o.start(t);o.stop(t+dur+.05)}
 function noise(v,dur,f0,f1,q=.8){if(!ready)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=gain(0,sfx),t=ac.currentTime;s.buffer=noiseB;s.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);s.connect(f);f.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.03);g.gain.linearRampToValueAtTime(0,t+dur);s.start(t);s.stop(t+dur)}
 const inShow=()=>!document.getElementById('start').classList.contains('on');
 return{build,play,cheer,tone,noise,get loaded(){return Object.keys(buf).length},
  prep(){const C=window.AudioContext||window.webkitAudioContext;if(C&&!ctx0){ctx0=new C();job=build(ctx0)}},
  async start(){Snd.prep();if(ctx0){ctx0.resume();await job}},
  suspend(h){if(ctx0&&inShow())h?ctx0.suspend():ctx0.resume()},
  mute(){muted=!muted;if(out)ST(out.gain,muted?0:.66,.02);return muted},
  // rpm, load, hype and skid run 0..1
  update(rpm,load,hype,skid,pitch,on){if(!ready)return;const r=900+rpm*4700;
   eng.forEach((e,i)=>{const lo=eng[i-1]?.r,hi=eng[i+1]?.r;let g=1;if(r<e.r&&lo)g=Math.max(0,(r-lo)/(e.r-lo));if(r>e.r&&hi)g=Math.max(0,(hi-r)/(hi-e.r));ST(e.g.gain,Math.sin(g*1.571)*1.1,.03);ST(e.s.playbackRate,r/e.r*pitch,.03)});
   ST(engLP.frequency,900+load*3400+rpm*1900,.05);ST(engGain.gain,on*(.4+load*.36+rpm*.06),.05);
   ST(whine.frequency,r/60*13*pitch,.03);ST(whineG.gain,.012+load*rpm*.12,.06);
   // the crowd reacts to what just happened, then takes several seconds to settle
   const t=ac.currentTime;exc*=Math.exp(-(t-lastT)/4.5);lastT=t;const lift=Math.min(1,hype**1.6*.75+exc*.5);
   ST(murG.gain,.8*(1-lift*.6),.4);ST(roarG.gain,.06+lift*1.7,exc>.5?.25:.8);ST(skidG.gain,skid*.16,.06)}
 }})();
