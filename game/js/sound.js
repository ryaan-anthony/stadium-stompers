/* ---------- SOUND: real crowds, crashes and fireworks, and a big-block V8, mixed live. Sources and licences: sounds/CREDITS.md
   Engine uses exhaust responses from engine-sim, Copyright 2022 AngeTheGreat (Ange Yaghi), MIT licence ---------- */
const Snd=(()=>{
 // one-shots with several takes play a random one; loops carry their start and length in seconds
 const TAKES={cheer:4,whoop:4,crush:4,crash:2,panel:3,clank:3,firework:5,land:2,ooh:1,glass:1,backfire:1};
 const LOOPS={"crowd-roar": [0.25, 18.4], "crowd-murmur": [0.25, 8.59998], "v8-800": [0.25, 5.23077], "v8-1500": [0.25, 2.32], "v8-2300": [0.25, 2.29565], "v8-3300": [0.25, 2.29091], "v8-4500": [0.25, 2.29333], "v8-5800": [0.25, 2.29655]};
 // how loud each kind of sound sits under the engine, which always leads
 const LEVEL={crush:.5,crash:.58,panel:.42,clank:.4,glass:.3,land:.13,firework:.85,backfire:.6,ooh:1,cheer:1.75,whoop:1.7};
 const VOL=.8;
 const STEP={800:0,1500:.00891,2300:.008,3300:.00728,4500:.02592,5800:.01811},TRIM={800:.62,1500:1.15,2300:1.2,3300:.92,4500:1,5800:1.4};
 const V8=[800,1500,2300,3300,4500,5800];
 let ac,ctx0,job,master,verb,sfx,out,ready=false,muted=false,buf={},eng=[],engGain,engLP,engSh,whine,whineG,murG,roarG,skidG,noiseB,bed,rasp,body,roar,sub,subG,lastCheer=-9,lastWhoop=-9,exc=0,lastT=0;
 const rnd=(a,b)=>a+Math.random()*(b-a),gain=(v,to)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g},ST=(p,v,t=.06)=>p.setTargetAtTime(v,ac.currentTime,t);
 const read=async n=>{const u=window.INLINE?.['sounds/'+n+'.mp3']||'sounds/'+n+'.mp3';let d;if(u.startsWith('data:')){const b=atob(u.slice(u.indexOf(',')+1));d=new Uint8Array(b.length);for(let i=0;i<b.length;i++)d[i]=b.charCodeAt(i);d=d.buffer}else{const r=await fetch(u);if(!r.ok)throw Error(u);d=await r.arrayBuffer()}
  return new Promise((ok,no)=>{const p=ac.decodeAudioData(d,ok,no);p?.then?.(ok,no)})};
 const loop=(n,to)=>{const s=ac.createBufferSource(),[a,l]=LOOPS[n];s.buffer=buf[n];s.loop=true;s.loopStart=a;s.loopEnd=a+l;s.connect(to);s.start(0,a+Math.random()*l);return s};
 async function build(c){
  ac=c;master=ac.createDynamicsCompressor();master.threshold.value=-13;master.ratio.value=4;master.attack.value=.004;master.release.value=.2;out=gain(muted?0:VOL,ac.destination);
  const safe=ac.createWaveShaper(),sc=new Float32Array(2048);for(let i=0;i<2048;i++){const x=(i/1023.5-1)*2,a=Math.abs(x);sc[i]=(a<.85?x:Math.sign(x)*(.85+.34*Math.tanh((a-.85)/.34)))}safe.curve=sc;const pre=gain(.5,safe);master.connect(gain(.82,pre));safe.connect(out); // rounds off peaks so a phone speaker never crackles
  const n=ac.sampleRate*1.8|0,ir=ac.createBuffer(2,n,ac.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let l=0;for(let i=0;i<n;i++){l+=(rnd(-1,1)-l)*.42;d[i]=l*Math.exp(-i/ac.sampleRate*3.4)*.4}}
  verb=ac.createConvolver();verb.buffer=ir;verb.connect(gain(.5,master));sfx=gain(1.35,master);sfx.connect(gain(.45,verb));
  bed=gain(1,master);const names=[...Object.keys(LOOPS)];for(const k in TAKES)for(let i=1;i<=TAKES[k];i++)names.push(TAKES[k]>1?k+'-'+i:k);
  await Promise.all(names.map(async n=>{try{buf[n]=await read(n)}catch(e){console.warn('Sound missing:',n)}}));
  // the engine skips the compressor, so every stab of throttle keeps its full punch
  engGain=gain(0,pre);engGain.connect(gain(.07,verb));engSh=ac.createBiquadFilter();engSh.type='peaking';engSh.frequency.value=210;engSh.Q.value=.7;engSh.gain.value=5.5;engSh.connect(engGain);
  const shape=(k,b)=>{const w=ac.createWaveShaper(),c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;c[i]=Math.tanh(x*k+b)-Math.tanh(b)}w.curve=c;w.oversample='2x';return w},filter=(t,f,q=.7,g=0)=>{const n=ac.createBiquadFilter();n.type=t;n.frequency.value=f;n.Q.value=q;n.gain.value=g;return n};
  const grit=shape(1.7,.12);engLP=filter('lowpass',900,.8);engLP.connect(engSh);grit.connect(engLP);
  // rasp: a little edge on top. Too much of it sounds like a tin can on a phone
  const hp=filter('highpass',700),clip=shape(4,.2),top=filter('lowpass',2600);rasp=gain(0,engGain);grit.connect(hp);hp.connect(clip);clip.connect(top);top.connect(rasp);
  // body: overdriving the deep notes makes overtones a phone speaker can actually play, so it still sounds huge
  const deep=filter('lowpass',210),over=shape(7,.35),lo=filter('highpass',170),hi=filter('lowpass',520);body=gain(0,engGain);grit.connect(deep);deep.connect(over);over.connect(lo);lo.connect(hi);hi.connect(body);
  // roar: rushing exhaust, pumped by each firing pulse, which turns a buzz into a roar
  const rn=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),rd=rn.getChannelData(0);for(let i=0;i<rd.length;i++)rd[i]=rnd(-1,1);const air=ac.createBufferSource();air.buffer=rn;air.loop=true;
  const ab=filter('bandpass',430,.55),ac2=filter('lowpass',1500),pump=gain(.35,ac.createGain()),rect=ac.createWaveShaper(),smooth=filter('lowpass',170);rect.curve=new Float32Array([1,.5,0,.5,1]);grit.connect(rect);rect.connect(smooth);smooth.connect(gain(1.5,pump.gain));
  roar=gain(0,engGain);air.connect(ab);ab.connect(ac2);ac2.connect(pump);pump.disconnect();pump.connect(roar);air.start();
  // every engine note starts at the point where its bass lines up with the note below, and they all keep the same pace, so overlapping notes add up and never cancel
  const t0=ac.currentTime+.02;for(const r of V8)if(buf['v8-'+r]){const g=gain(0,grit),s=ac.createBufferSource(),[a,l]=LOOPS['v8-'+r];s.buffer=buf['v8-'+r];s.loop=true;s.loopStart=a;s.loopEnd=a+l;s.playbackRate.value=800/r;s.connect(g);s.start(t0,a+STEP[r]);eng.push({r,g,s})}
  // supercharger: two gear-driven rotors, slightly out of tune with each other, screaming over the top
  whineG=gain(0,pre);whine=[1,1.013,2.004].map((m,i)=>{const o=ac.createOscillator();o.type=i<2?'sawtooth':'triangle';const f=filter('bandpass',2000,5);o.connect(f);f.connect(gain([.6,.5,.35][i],whineG));o.start();return{o,f,m}});
  // chest thump for headphones and speakers that can play it
  sub=ac.createOscillator();sub.type='sine';subG=gain(0,pre);sub.connect(subG);sub.start();
  murG=gain(0,bed);roarG=gain(0,bed);if(buf['crowd-murmur'])loop('crowd-murmur',murG);if(buf['crowd-roar'])loop('crowd-roar',roarG);
  noiseB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const nd=noiseB.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=rnd(-1,1);
  const sf=ac.createBiquadFilter(),ns=ac.createBufferSource();sf.type='bandpass';sf.frequency.value=620;sf.Q.value=.5;skidG=gain(0,master);ns.buffer=noiseB;ns.loop=true;ns.connect(sf);sf.connect(skidG);ns.start();
  ready=true}
 // pan is -1 (left) to 1 (right); at is a delay in seconds
 function play(k,v=1,rate=1,pan=0,at=0){if(!ready)return;
  const n=TAKES[k]>1?k+'-'+(1+Math.random()*TAKES[k]|0):k,b=buf[n];if(!b)return;const s=ac.createBufferSource(),g=gain(v*(LEVEL[k]??1),k=='cheer'||k=='whoop'||k=='ooh'?bed:sfx);s.buffer=b;s.playbackRate.value=rate*rnd(.97,1.03);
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
  mute(){muted=!muted;if(out)ST(out.gain,muted?0:VOL,.02);return muted},
  // rpm, load, hype and skid run 0..1
  update(rpm,load,hype,skid,pitch,on){if(!ready)return;const w0=ac.currentTime,r=(800+rpm*5100)*(1+.012*Math.sin(w0*5.1)+.009*Math.sin(w0*12.7+1)+.006*Math.sin(w0*23.3)),p=Math.min(1,load*Math.min(1,rpm*1.25));
   eng.forEach((e,i)=>{const lo=eng[i-1]?.r,hi=eng[i+1]?.r;let g=1;if(r<e.r&&lo)g=Math.max(0,(r-lo)/(e.r-lo));if(r>e.r&&hi)g=Math.max(0,(hi-r)/(hi-e.r));ST(e.g.gain,g*TRIM[e.r],.02);ST(e.s.playbackRate,r/e.r*pitch,.02)});
   ST(engLP.frequency,800+load*1500+rpm*900,.03);ST(engGain.gain,on*(.25+(1-load)*Math.max(0,.16-rpm)*2.4+load*(.22+rpm*.15)),load>.5?.02:.07);ST(rasp.gain,.02+p*.09,.03);ST(body.gain,.16+p*.58,.03);ST(roar.gain,.1+p*1.5,.03);
   for(const w of whine){const f=Math.min(9000,r/60*31*w.m*pitch);ST(w.o.frequency,f,.025);ST(w.f.frequency,f,.025)}ST(whineG.gain,on*(.002+load*(.012+rpm*.026)),load>.5?.03:.12);
   ST(sub.frequency,Math.max(34,Math.min(72,r/60*1.05)),.04);ST(subG.gain,on*(.02+p*.4),.03);
   // the crowd reacts to what just happened, then takes several seconds to settle; at full throttle the engine buries it
   const t=ac.currentTime;exc*=Math.exp(-(t-lastT)/4.5);lastT=t;const lift=Math.min(1,hype**1.6*.75+exc*.5);ST(bed.gain,1-.5*p*on,p>.5?.05:.16);
   ST(murG.gain,.8*(1-lift*.6),.4);ST(roarG.gain,.06+lift*1.7,exc>.5?.25:.8);ST(skidG.gain,skid*.16,.06)}
 }})();
