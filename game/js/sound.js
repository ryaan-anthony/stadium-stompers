/* ---------- SOUND: everything is synthesised here, no audio files ---------- */
const Snd=(()=>{
 let ac,master,verb,sfx,ready=false,muted=false,eng=[],engGain,engLP,whine,whineG,murG,cheerG,skidG,noiseB,buf={},ctx0,job;
 const SR=22050,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
 const mk=(n,ch=1)=>ac.createBuffer(ch,n,SR);
 // Big V8: 8 exhaust pulses per two crank turns, uneven left/right banks give the lumpy rumble
 function engineLoop(rpm){
  const cyc=120/rpm,cycles=Math.round(1.6/cyc),n=Math.round(cycles*cyc*SR),b=mk(n),d=b.getChannelData(0);
  const bank=[0,1,1,0,1,0,0,1],cg=[1,.82,1.1,.9,.75,1.05,.95,.88],idle=rpm<1200;
  for(let c=0;c<cycles;c++)for(let k=0;k<8;k++){
   const t0=(c+(k+rnd(-.05,.05)*(idle?2:1)+(bank[k]?.1:0))/8)*cyc*SR,a=cg[k]*rnd(.75,1.15)*(idle&&Math.random()<.07?.35:1);
   const len=Math.min(n,Math.floor(SR*.055)),L=bank[k];let lp=0;
   const f1=(L?84:96)*6.283/SR,f2=(L?205:238)*6.283/SR,f3=(L?520:610)*6.283/SR,f4=(L?1180:1420)*6.283/SR;
   for(let i=0;i<len;i++){const s=i/SR;lp+=(rnd(-1,1)-lp)*.5;
    d[(Math.floor(t0)+i+n)%n]+=a*(1.1*Math.sin(f1*i)*Math.exp(-s*48)+.8*Math.sin(f2*i)*Math.exp(-s*75)+.5*Math.sin(f3*i)*Math.exp(-s*130)+.25*Math.sin(f4*i)*Math.exp(-s*220)+lp*.9*Math.exp(-s*170));}
  }
  let m=0;for(let i=0;i<n;i++){d[i]=Math.tanh(d[i]*1.1);m+=d[i]*d[i]}m=.3/Math.sqrt(m/n);for(let i=0;i<n;i++)d[i]*=m;
  return b;
 }
 // one human vowel as a wavetable, then hundreds of overlapping people
 function vowel(F){const N=512,t=new Float32Array(N);for(let h=1;h<=22;h++){const f=h*230;let a=0;F.forEach(([c,w,g])=>a+=g*Math.exp(-(((f-c)/w)**2)));a=a/Math.sqrt(h)+.02/h;const p=rnd(6.28);for(let i=0;i<N;i++)t[i]+=a*Math.sin(6.283*h*i/N+p)}return t}
 let AH,OH,EH;
 function people(sec,count,kind){
  const n=Math.floor(sec*SR),b=mk(n,2),L=b.getChannelData(0),R=b.getChannelData(1),loop=kind=='murmur'||kind=='cheer';
  for(let v=0;v<count;v++){
   const kid=Math.random()<.45,base=kid?rnd(300,520):rnd(130,290),pan=Math.random(),dist=rnd(.25,1);
   let t0,dur,f0,f1,tab;
   if(kind=='murmur'){t0=rnd(sec);dur=rnd(.15,.5);f0=base*.8;f1=f0*rnd(.8,1.15);tab=[AH,OH,EH][v%3]}
   else if(kind=='cheer'){t0=rnd(sec);dur=rnd(.5,1.7);f0=base*rnd(1,1.35);f1=f0*rnd(.8,1.3);tab=[AH,EH,AH][v%3]}
   else if(kind=='ooh'){t0=rnd(.16);dur=rnd(.9,1.5);f0=base*.85;f1=base*1.45;tab=OH}
   else if(kind=='aww'){t0=rnd(.15);dur=rnd(.8,1.2);f0=base*1.15;f1=base*.7;tab=OH}
   else{t0=rnd(.12);dur=rnd(.8,1.9);f0=base*1.05;f1=base*1.4;tab=v%3?AH:EH}
   const m=Math.floor(dur*SR),s0=Math.floor(t0*SR),vr=rnd(4,7),vd=rnd(.01,.035);let ph=rnd(512),br=0;
   for(let i=0;i<m;i++){const j=s0+i;if(j>=n&&!loop)break;const q=i/m,env=Math.min(1,q*7)*(1-q)**.8;
    const f=f0+(f1-f0)*(kind=='ooh'?Math.sin(q*2.6):q);ph=(ph+f*(1+vd*Math.sin(i/SR*vr*6.283))*512/SR)%512;
    br+=(rnd(-1,1)-br)*.35;const s=(tab[ph|0]*.8+br*.32)*env*dist;L[j%n]+=s*(1-pan*.8);R[j%n]+=s*(.2+pan*.8)}
  }
  const claps=kind=='cheer'?sec*160:kind=='yeah'?sec*70:kind=='murmur'?sec*3:0;
  for(let c=0;c<claps;c++){const s0=Math.floor(rnd(n)),a=rnd(.3,1.5),p=Math.random(),k=rnd(.35,.8);let l=0,h=0;for(let i=0;i<500;i++){const x=rnd(-1,1);l+=(x-l)*k;h+=(l-h)*.12;const s=(l-h)*a*Math.exp(-i/80);L[(s0+i)%n]+=s*(1-p);R[(s0+i)%n]+=s*p}}
  if(kind=='cheer'||kind=='yeah')for(let w=0;w<sec*1.3;w++){const s0=Math.floor(rnd(n*.8)),m=Math.floor(rnd(.3,.7)*SR),f=rnd(1900,2700),p=Math.random();let ph=0;for(let i=0;i<m;i++){const q=i/m;ph+=6.283*(f*(q<.5?1+q*.5:1.25-(q-.5)*.9))/SR;const s=Math.sin(ph)*.55*Math.sin(q*3.14);L[(s0+i)%n]+=s*(1-p);R[(s0+i)%n]+=s*p}}
  let m=0;for(let i=0;i<n;i++)m+=L[i]*L[i]+R[i]*R[i];m=.17/Math.sqrt(m/n/2);for(let i=0;i<n;i++){L[i]=Math.tanh(L[i]*m);R[i]=Math.tanh(R[i]*m)}
  return b;
 }
 function crunch(){const n=Math.floor(SR*.9),b=mk(n),d=b.getChannelData(0);
  for(let g=0;g<26;g++){const s0=Math.floor(rnd()**2*n*.55),a=rnd(.3,1)*(1-s0/n),fs=[rnd(170,420),rnd(500,1100),rnd(1200,2600),rnd(2600,5200)],dec=rnd(18,60);let l=0;
   for(let i=0;i<5000&&s0+i<n;i++){const s=i/SR;l+=(rnd(-1,1)-l)*.6;d[s0+i]+=a*(l*Math.exp(-s*70)*1.5+Math.exp(-s*dec)*(Math.sin(fs[0]*6.283*s)*.6+Math.sin(fs[1]*6.283*s)*.4+Math.sin(fs[2]*6.283*s)*.28+Math.sin(fs[3]*6.283*s)*.12))}}
  for(let i=0;i<n;i++){const s=i/SR;d[i]=Math.tanh((d[i]+Math.sin(6.283*(70*s-30*s*s))*1.8*Math.exp(-s*14))*.7)*.8}return b}
 function boom(){const n=Math.floor(SR*1.5),b=mk(n),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){const s=i/SR;l+=(rnd(-1,1)-l)*(.55*Math.exp(-s*5)+.03);d[i]=Math.tanh((l*3.2*Math.exp(-s*3.4)+Math.sin(6.283*52*s*(1-s*.2))*1.2*Math.exp(-s*6))*1.4)*.8}return b}
 const loopSrc=(b,to)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.connect(to);s.start(0,rnd(b.duration));return s};
 const gain=(v,to)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g};
 const nap=()=>new Promise(r=>setTimeout(r,0));
 async function build(ctx){ // ctx lets tests render offline
  ac=ctx;master=ac.createDynamicsCompressor();master.threshold.value=-14;master.ratio.value=5;master.attack.value=.004;master.release.value=.18;
  const out=gain(muted?0:.7,ac.destination);master.connect(out);Snd.out=out;
  verb=ac.createConvolver();const IR=ac.sampleRate,ir=ac.createBuffer(2,IR*1.7|0,IR);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){l+=(rnd(-1,1)-l)*.5;d[i]=l*Math.exp(-i/IR*3.6)*.5}}
  verb.buffer=ir;verb.connect(gain(.55,master));sfx=gain(1,master);sfx.connect(verb);
  AH=vowel([[850,230,1],[1250,250,.7],[2800,500,.25]]);OH=vowel([[450,150,1],[800,180,.6],[2600,400,.08]]);EH=vowel([[600,180,1],[1900,320,.6],[2700,400,.3]]);
  // engine
  engGain=gain(0,master);engGain.connect(gain(.35,verb));engLP=ac.createBiquadFilter();engLP.type='lowpass';engLP.frequency.value=900;engLP.Q.value=.8;
  const ws=ac.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;cv[i]=Math.tanh(x*2.6)}ws.curve=cv;
  const mid=ac.createBiquadFilter();mid.type='peaking';mid.frequency.value=320;mid.gain.value=5;mid.Q.value=.7;ws.connect(engLP);engLP.connect(mid);mid.connect(engGain);
  for(const r of[800,1500,2700,4600]){const g=gain(0,ws);eng.push({r,g,s:loopSrc(engineLoop(r),g)});await nap()}
  whine=ac.createOscillator();whine.type='sawtooth';const wf=ac.createBiquadFilter();wf.type='bandpass';wf.Q.value=3;wf.frequency.value=1500;whineG=gain(0,engGain);whine.connect(wf);wf.connect(whineG);whine.start();
  await nap();
  murG=gain(0,master);loopSrc(people(5,230,'murmur'),murG);await nap();
  cheerG=gain(0,master);loopSrc(people(5.3,190,'cheer'),cheerG);await nap();
  for(const k of['ooh','yeah','aww']){buf[k]=people(k=='yeah'?2:1.7,90,k);await nap()}
  noiseB=mk(SR*2);const nd=noiseB.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=rnd(-1,1);
  buf.crunch=[crunch(),crunch(),crunch()];buf.boom=boom();
  const sf=ac.createBiquadFilter();sf.type='bandpass';sf.frequency.value=750;sf.Q.value=.6;skidG=gain(0,master);sf.connect(skidG);loopSrc(noiseB,sf);
  ready=true;
 }
 const ST=(p,v,t=.06)=>p.setTargetAtTime(v,ac.currentTime,t);
 function play(b,v=1,rate=1){if(!ready)return;const s=ac.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(gain(v,sfx));s.start()}
 function tone(type,pts,v,dur,filt,at=0){if(!ready)return;const o=ac.createOscillator(),g=gain(0,sfx),t=ac.currentTime+at;o.type=type;pts.forEach(([s,f],i)=>i?o.frequency.linearRampToValueAtTime(f,t+s):o.frequency.setValueAtTime(f,t));
  let d=g;if(filt){d=ac.createBiquadFilter();d.type='lowpass';d.frequency.value=filt;d.connect(g)}o.connect(d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);g.gain.setValueAtTime(v,t+dur*.6);g.gain.linearRampToValueAtTime(0,t+dur);o.start(t);o.stop(t+dur+.05)}
 function noise(v,dur,f0,f1,q=.8){if(!ready)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=gain(0,sfx),t=ac.currentTime;s.buffer=noiseB;s.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);s.connect(f);f.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.03);g.gain.linearRampToValueAtTime(0,t+dur);s.start(t);s.stop(t+dur)}
 const mode_=()=>document.getElementById('start').className.indexOf('on')<0;
 return{build,play:(k,v,r)=>{const b=buf[k];if(b)play(Array.isArray(b)?b[Math.random()*b.length|0]:b,v,r)},tone,noise,
  prep(){const C=window.AudioContext||window.webkitAudioContext;if(C&&!ctx0){ctx0=new C();job=build(ctx0)}},async start(){Snd.prep();if(ctx0){ctx0.resume();await job}},
  suspend(h){if(ctx0&&mode_())h?ctx0.suspend():ctx0.resume()},
  mute(){muted=!muted;if(Snd.out)ST(Snd.out.gain,muted?0:.7,.02);return muted},
  // rpm 0..1, load 0..1
  update(rpm,load,hype,skid,pitch,on){if(!ready)return;const r=800+rpm*4300;
   eng.forEach((e,i)=>{const lo=eng[i-1]?.r,hi=eng[i+1]?.r;let g=1;if(r<e.r&&lo)g=Math.max(0,(r-lo)/(e.r-lo));if(r>e.r&&hi)g=Math.max(0,(hi-r)/(hi-e.r));ST(e.g.gain,Math.sin(g*1.571)*1.15,.03);ST(e.s.playbackRate,r/e.r*pitch,.03)});
   ST(engLP.frequency,700+load*3600+rpm*1400,.05);ST(engGain.gain,on*(.34+load*.36+rpm*.14),.05);
   ST(whine.frequency,r/60*13*pitch,.03);ST(whineG.gain,.02+load*rpm*.2,.06);
   ST(murG.gain,.5*(1-hype*.5),.3);ST(cheerG.gain,.06+hype*hype*.85,.35);ST(skidG.gain,skid*.22,.06)}
 }})();
