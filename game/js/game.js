(async()=>{
await Promise.race([document.fonts.load('40px "Bowlby One"'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
const T=THREE,$=i=>document.getElementById(i),V=(x,y,z)=>new T.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),PI=Math.PI;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true,powerPreference:'high-performance'});
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.25;
let dpr=Math.min(devicePixelRatio||1,1.75);
const S=new T.Scene();S.background=new T.Color('#2a2058');S.fog=new T.Fog('#2a2058',120,300);
const cam=new T.PerspectiveCamera(55,1,.3,360);
const lights=s=>{s.add(new T.HemisphereLight('#cfd4ff','#a8552a',1.5));const d=new T.DirectionalLight('#fff1d0',2.9);d.position.set(18,38,14);s.add(d,d.target);return d};
const sun=lights(S);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:100});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;

/* --- merge coloured parts into one mesh --- */
const CHROME=new Set(['#e8ebf2','#dfe2ea','#e4e6ec','#c9ced9','#b9bcc4','#d5d8e0','#e9ebf0','#c2c7d2']); // these trim colours are polished metal
class Kit{constructor(L){if(L){this.L=new Kit();this.X=new Kit()}this.p=[];this.n=[];this.c=[]}
 add(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){if(this.X&&CHROME.has(col)){this.X.add(g,col,x,y,z,rx,ry,rz,sx,sy,sz);return this}g=g.index?g.toNonIndexed():g.clone();g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)));
  const c=new T.Color(col),k=g.attributes.position;for(const v of k.array)this.p.push(v);for(const v of g.attributes.normal.array)this.n.push(v);for(let i=0;i<k.count;i++)this.c.push(c.r,c.g,c.b);return this}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));return g}
 mesh(m){const o=new T.Mesh(this.geo(),m||paint);o.castShadow=true;return o}}
const paint=new T.MeshPhongMaterial({vertexColors:true,shininess:90,specular:'#556'}),matte=new T.MeshLambertMaterial({vertexColors:true});
const Box=(x,y,z)=>new T.BoxGeometry(x,y,z),Cyl=(a,b,h,n=14)=>new T.CylinderGeometry(a,b,h,n),Sph=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b),Cone=(r,h,n=8)=>new T.ConeGeometry(r,h,n),Tor=(r,t,a=8,b=22,q=PI*2)=>new T.TorusGeometry(r,t,a,b,q);
// side silhouette [z,y] pulled out to width w
const Side=(pts,w,bev=.12,soft=false)=>{const s=new T.Shape();if(soft){s.moveTo(...pts[0]);s.splineThru(pts.slice(1).concat([pts[0]]).map(p=>new T.Vector2(...p)))}else{pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath()}
 const g=new T.ExtrudeGeometry(s,{depth:w-bev*2,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:10});g.translate(0,0,-(w/2-bev));g.rotateY(-PI/2);return g};
const both=f=>{f(1);f(-1)};

/* --- arena shape --- */
const AX=92,AZ=62,CR=38; // rounded rectangle
const edge=(x,z)=>{const qx=Math.abs(x)-AX+CR,qz=Math.abs(z)-AZ+CR;return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-CR};
const loop=(off,N)=>{ // evenly spaced points on the outline
 const a=AX-CR,b=AZ-CR,r=CR+off,arc=r*PI/2,P=4*(a+b)+4*arc,o=[];
 for(let i=0;i<N;i++){let d=i/N*P,k=0,x,z,nx,nz;const segs=[2*b,arc,2*a,arc,2*b,arc,2*a,arc];while(d>segs[k]){d-=segs[k];k++}
  const q=k>>1,cs=[[1,1],[-1,1],[-1,-1],[1,-1]][q];
  if(k%2){const t=q*PI/2+d/r;nx=Math.cos(t);nz=Math.sin(t);x=cs[0]*a+nx*r;z=cs[1]*b+nz*r}
  else{const t=q*PI/2;nx=Math.round(Math.cos(t));nz=Math.round(Math.sin(t));x=cs[0]*a+nx*r;z=cs[1]*b+nz*r;const L=segs[k];x-=-nz*(L-d);z-=nx*(L-d)}
  o.push([x,z,nx,nz])}return{o,P}};
// x z turn height flat ramp halfWidth side kind
// Five straight lanes run the length of the floor, with nothing parked in any run-up or landing:
//   z 0       tabletop with the fire hoop, also jumpable from the sides
//   z 24, -24 trick lines, one each way: kicker, then 8-pack, then backflip wall
//   z -47     crush line: low ramps rolling straight onto a row of cars
//   z 47      bus jump
// no kind = tabletop, sloped both ways. 'kick' = short, steep launch ramp. 'pack' = 8-pack, buried tyres that throw the nose up. 'wall' = backflip ramp against containers
const hills=[
 [0,0,PI/2,4.2,4,11.5,6.2,3.500],[0,0,0,4.2,4,11.5,6.2,3.500],
 [42,24,-PI/2,3.6,.7,6.5,3.9,1.8,'kick'],[-42,-24,PI/2,3.6,.7,6.5,3.9,1.8,'kick'],
 [-26,24,-PI/2,1.05,1,4.2,4.8,1.5,'pack'],[26,-24,PI/2,1.05,1,4.2,4.8,1.5,'pack'],
 [-86.5,24,-PI/2,4.2,3.6,8.5,4.8,1.1,'wall'],[86.5,-24,PI/2,4.2,3.6,8.5,4.8,1.1,'wall'],
 [-19,-47,PI/2,1.7,.8,5.6,4.8,2.2],[19,-47,PI/2,1.7,.8,5.6,4.8,2.2],
 [-21,47,PI/2,3.5,1.6,8,5,2.6],[21,47,PI/2,3.5,1.6,8,5,2.6]
].map(([x,z,a,H,f,r,w,s,kind])=>({x,z,a,c:Math.cos(a),s:Math.sin(a),H,f,r,w,sd:s,kind,b:{kick:2.6,pack:1.8,wall:.5}[kind]}));
let bare=false;const PACK=[-1.9,.25]; // where the two rows of buried tyres sit along an 8-pack
const along=(m,x,z)=>(x-m.x)*m.s+(z-m.z)*m.c,across=(m,x,z)=>(x-m.x)*m.c-(z-m.z)*m.s;
const berm=(x,z)=>{const ex=Math.abs(x)-AX+CR,ez=Math.abs(z)-AZ+CR;if(ex<0||ez<0)return 0;const q=cl((edge(x,z)+8)/7.5);return 1.7*q*q*(3-2*q)*cl(Math.min(ex,ez)/9)}; // banked corners
const terr=(x,z)=>{let h=berm(x,z);for(const m of hills){const dx=x-m.x,dz=z-m.z,su=dx*m.s+dz*m.c,u=Math.abs(su),v=Math.abs(dx*m.c-dz*m.s);
  if(m.kind){if(su<-m.r||su>m.f+m.b||v>m.w+m.sd)continue;let q=su<0?((su+m.r)/m.r)**(m.kind=='wall'?2.7:m.kind=='kick'?1.7:1.35):su<m.f?1:1-(su-m.f)/m.b,y=m.H*q;if(m.kind=='pack'&&!bare)for(const p of PACK)y+=.42*Math.exp(-(((su-p)/.5)**2));const e=cl((m.w+m.sd-v)/m.sd);h=Math.max(h,y*e*e*(3-2*e));continue}
  if(u>m.f+m.r||v>m.w+m.sd)continue;
  let q=cl((m.f+m.r-u)/m.r);q=(q<.45?q*q/.9:q-.225)/.775;const e=cl((m.w+m.sd-v)/m.sd);h=Math.max(h,m.H*q*e*e*(3-2*e))}return h};

/* --- ground: packed clay with a height texture, plus a live map that every tyre presses into --- */
const markRT=new T.WebGLRenderTarget(2048,1463,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter});
const MQ=96,mP=new Float32Array(MQ*12),mD=new Float32Array(MQ*24),mG=new T.BufferGeometry();let mN=0,mClear=true;mG.setAttribute('position',new T.BufferAttribute(new Float32Array(MQ*18),3));mG.setAttribute('d',new T.BufferAttribute(mD,4));
const mS=new T.Scene(),mM=new T.Mesh(mG,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
 vertexShader:'attribute vec4 d;varying vec4 v;void main(){v=d;gl_Position=vec4(position.x/105.,-position.z/75.,0.,1.);}',
 // v: across -1..1, distance rolled, strength, slip. 0.3 is untouched dirt, higher is pressed in, lower is pushed up
 fragmentShader:'varying vec4 v;void main(){float a=abs(v.x);float lug=smoothstep(.36,.5,abs(fract(v.y*1.75+a*.62)-.5)*2.*.72+.12);float tread=mix(.5+lug*.42,.86,v.w);float m=a<.8?tread:mix(tread,.06,smoothstep(.8,.9,a));float al=v.z*(1.-smoothstep(.92,1.,a));gl_FragColor=vec4(m,m,m,al);}'}));mM.frustumCulled=false;mS.add(mM);
function stamp(w,x,z,str,slip){const l=w.lm,dx=x-(l?l.x:x),dz=z-(l?l.z:z),d=Math.hypot(dx,dz);if(l&&d<.28)return;if(!l||d>3||mN>=MQ){w.lm={x,z,D:l?l.D:0};return}
 const px=-dz/d*.78,pz=dx/d*.78,L=[l.x+(l.ax??px),l.z+(l.az??pz),l.x-(l.ax??px),l.z-(l.az??pz)],N=[x+px,z+pz,x-px,z-pz],D2=l.D+d,p=mG.attributes.position.array,o=mN*18,q=mN*24;
 [[L[0],L[1],-1,l.D],[N[0],N[1],-1,D2],[N[2],N[3],1,D2],[L[0],L[1],-1,l.D],[N[2],N[3],1,D2],[L[2],L[3],1,l.D]].forEach((c,i)=>{p[o+i*3]=c[0];p[o+i*3+1]=0;p[o+i*3+2]=c[1];mD[q+i*4]=c[2];mD[q+i*4+1]=c[3];mD[q+i*4+2]=str;mD[q+i*4+3]=slip});mN++;w.lm={x,z,D:D2,ax:px,az:pz}}
function drawMarks(){if(!mN&&!mClear)return;gl.setRenderTarget(markRT);if(mClear){gl.setClearColor(new T.Color().setRGB(.3,.3,.3,T.LinearSRGBColorSpace),1);gl.clear();gl.setClearColor(0,0);mClear=false}
 mG.setDrawRange(0,mN*6);mG.attributes.position.needsUpdate=mG.attributes.d.needsUpdate=true;gl.autoClear=false;if(mN)gl.render(mS,cam);gl.autoClear=true;gl.setRenderTarget(null);mN=0}
{const n=512,H=new Float32Array(n*n);let amp=1;for(const f of[4,9,19,41,90]){const g=new Float32Array(f*f).map(()=>R());for(let y=0;y<n;y++){const Y=y/n*f,j=Y|0,v=Y-j,sv=v*v*(3-2*v);for(let x=0;x<n;x++){const X=x/n*f,i=X|0,u=X-i,su=u*u*(3-2*u),a=g[j*f+i],b=g[j*f+(i+1)%f],c=g[(j+1)%f*f+i],d=g[(j+1)%f*f+(i+1)%f];let q=(a+(b-a)*su)*(1-sv)+(c+(d-c)*su)*sv;if(f>30)q=1-Math.abs(q*2-1);H[y*n+x]+=q*amp}}amp*=.62}
 for(let k=0;k<1500;k++){const cx=R(n)|0,cy=R(n)|0,rr=R(1.2,k%9?3.5:8),h=R(.2,.75);for(let y=-rr|0;y<=rr;y++)for(let x=-rr|0;x<=rr;x++){const q=1-(x*x+y*y)/(rr*rr);if(q>0)H[((cy+y+n)%n)*n+(cx+x+n)%n]+=h*Math.sqrt(q)}}
 let lo=9,hi=-9;for(const v of H){lo=Math.min(lo,v);hi=Math.max(hi,v)}const D=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){D[i*4]=D[i*4+1]=D[i*4+2]=(H[i]-lo)/(hi-lo)*255;D[i*4+3]=255}
 const tx=new T.DataTexture(D,n,n);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.generateMipmaps=true;tx.anisotropy=8;tx.needsUpdate=true;
 const g=new T.PlaneGeometry(210,150,330,236);g.rotateX(-PI/2);const p=g.attributes.position,c=[];const A=new T.Color('#70452a'),B=new T.Color('#97633d'),C=new T.Color('#b98559'),k=new T.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);bare=true;const h=terr(x,z);bare=false;p.setY(i,h);const q=.5+.25*Math.sin(x*.11+Math.sin(z*.17)*2)+.25*Math.sin(z*.19+Math.sin(x*.09)*3);k.copy(A).lerp(B,cl(q));if(h>.1)k.lerp(C,cl(.2+h*.13));c.push(k.r,k.g,k.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
 const mt=new T.MeshLambertMaterial({vertexColors:true});mt.onBeforeCompile=q=>{q.uniforms.uD={value:tx};q.uniforms.uM={value:markRT.texture};
  q.vertexShader='varying vec2 vW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;');
  q.fragmentShader=`varying vec2 vW;uniform sampler2D uD,uM;
float dh(vec2 p){return texture2D(uD,p*.085).r*.62+texture2D(uD,p.yx*.27+.37).r*.38;}
float mk(vec2 p){return texture2D(uM,vec2(p.x/210.+.5,.5-p.y/150.)).r;}
`+q.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float H0=dh(vW),M0=mk(vW);float press=clamp((M0-.3)/.6,0.,1.),loose=clamp((.3-M0)/.25,0.,1.);
diffuseColor.rgb*=.62+H0*.82;diffuseColor.rgb*=1.-press*.46;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+.02,loose);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
float fd=1./(1.+dot(vViewPosition,vViewPosition)*.0009);vec2 e=vec2(.07,0.);
vec2 gb=vec2(dh(vW+e)-H0,dh(vW+e.yx)-H0)*3.4*(1.-press*.6)-vec2(mk(vW+e)-mk(vW-e),mk(vW+e.yx)-mk(vW-e.yx))*1.5;
normal=normalize(normal-(viewMatrix*vec4(gb.x,0.,gb.y,0.)).xyz*fd);`)};
 const m=new T.Mesh(g,mt);m.receiveShadow=true;S.add(m)}

/* --- wall, stands, crowd --- */
const crowdU={t:{value:0},h:{value:.2}};
{const N=176,k=new Kit(),pos=[],col=[],quad=(a,b,c,d,q)=>{pos.push(...a,...b,...c,...a,...c,...d);const e=new T.Color(q);for(let i=0;i<6;i++)col.push(e.r,e.g,e.b)};
 const band=(o0,y0,o1,y1,f)=>{const a=loop(o0,N).o,b=loop(o1,N).o;for(let i=0;i<N;i++){const j=(i+1)%N;quad([a[i][0],y0,a[i][1]],[a[j][0],y0,a[j][1]],[b[j][0],y1,b[j][1]],[b[i][0],y1,b[i][1]],f(i))}};
 const wall=['#ff4b2b','#ff4b2b','#ff4b2b','#ffc91f','#ffc91f','#ffc91f','#22a7e0','#22a7e0','#22a7e0'];
 band(0,0,0,2.4,i=>wall[i%9]);band(0,2.4,1,2.4,()=>'#fff3d6');
 let off=1,y=2.4;const rows=[];
 const deck=(n,a,b)=>{for(let r=0;r<n;r++){band(off,y,off+1.7,y,i=>i%11==0?'#e8d9b8':a);rows.push([off+.95,y]);off+=1.7;band(off,y,off,y+1.05,i=>i%11==0?'#e8d9b8':b);y+=1.05}};
 deck(11,'#4b3d8f','#3a2e75');band(off,y,off,y+3,i=>i%4<2?'#ffc91f':'#ff4b2b');y+=3;deck(8,'#54459d','#40337f');band(off,y,off+1,y+11,()=>'#1c1540');
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
 S.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:'#1a1238'})));
 // people: body takes the instance colour, head and arms carry skin
 const P=new Kit().add(Box(.72,.95,.45),'#fff',0,.55,0).add(Box(.44,.46,.42),'#e0a070',0,1.3,0).add(Box(.16,.8,.18),'#e0a070',.47,1.15,0,0,0,-.25).add(Box(.16,.8,.18),'#e0a070',-.47,1.15,0,0,0,.25).geo();
 const isB=[],pc=P.attributes.color;for(let i=0;i<pc.count;i++)isB.push(i<36?1:i<72?0:2);P.setAttribute('part',new T.Float32BufferAttribute(isB,1));
 const mat=new T.MeshLambertMaterial({vertexColors:true,emissive:'#221a40'});
 mat.onBeforeCompile=s=>{s.uniforms.uT=crowdU.t;s.uniforms.uH=crowdU.h;
  s.vertexShader='attribute float part;attribute float ph;uniform float uT;uniform float uH;\n'+s.vertexShader
  .replace('#include <color_vertex>','vColor=part==1.0?instanceColor:color*mix(.45,1.15,fract(ph*7.31));')
  .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ex=smoothstep(ph*.8-.15,ph*.8+.25,uH);float jump=abs(sin(uT*(4.+ph*4.)+ph*40.));transformed.y+=jump*ex*.75;if(part==2.)transformed.y+=ex*.75-.45*(1.-ex);transformed.x+=sin(uT*2.+ph*30.)*.07;')};
 const secs=Array.from({length:10},()=>[]),shirts=['#ff4b2b','#ffc91f','#22a7e0','#ffffff','#7ed348','#ff7ab8','#ff8c1a','#8d6bff','#26c6a4'].map(c=>new T.Color(c));
 rows.forEach(([o,yy])=>{const P0=loop(o,8).P,n=Math.floor(P0/(yy>16?2.3:1.95));loop(o,n).o.forEach((p,i)=>{if(Math.floor(i/n*N)%11==0||Math.random()<.08)return;secs[Math.floor((Math.atan2(p[1],p[0])+PI)/(2*PI)*9.999)].push([...p,yy])})});
 const D=new T.Object3D();secs.forEach(a=>{const g=P.clone(),m=new T.InstancedMesh(g,mat,a.length);const ph=new Float32Array(a.length);a.forEach((p,i)=>{D.position.set(p[0],p[4],p[1]);D.rotation.y=Math.atan2(-p[2],-p[3]);D.scale.setScalar(R(.85,1.2));D.updateMatrix();m.setMatrixAt(i,D.matrix);m.setColorAt(i,shirts[R(9)|0]);ph[i]=Math.random()});g.setAttribute('ph',new T.InstancedBufferAttribute(ph,1));m.computeBoundingSphere();S.add(m)});
 // light towers
 const L=new Kit(),beam=new T.MeshBasicMaterial({color:'#fff4c8',transparent:true,opacity:.055,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
 for(const[x,z]of[[1,1],[1,-1],[-1,1],[-1,-1],[0,1],[0,-1]]){const X=x*89,Z=z*(x?75:89),h=44;for(let i=0;i<8;i++)L.add(Sph(1.25,8,6),'#fffbe0',X+(i%4-1.5)*3*(x?-z*x*.7:1),h+(i>>2)*3,Z+(i%4-1.5)*3*(x?.7:0));
  const c=new T.Mesh(new T.ConeGeometry(15,62,20,1,true),beam);c.position.set(X*.68,h/2,Z*.62);c.quaternion.setFromUnitVectors(V(0,1,0),V(X*.72,h,Z*.75).normalize());S.add(c)}
 S.add(new T.Mesh(L.geo(),new T.MeshBasicMaterial({vertexColors:true,fog:false})))}
const boardC=document.createElement('canvas');boardC.width=512;boardC.height=224;const boardT=new T.CanvasTexture(boardC);boardT.colorSpace=T.SRGBColorSpace;
{const m=new T.MeshBasicMaterial({map:boardT,fog:false,toneMapped:false}),f=new T.MeshLambertMaterial({color:'#17112f'});for(const[x,z,a]of[[0,-92,0],[0,92,PI],[122,0,-PI/2],[-122,0,PI/2]]){const g=new T.Group();const s=new T.Mesh(new T.PlaneGeometry(32,14),m);s.position.z=.6;g.add(s,new T.Mesh(Box(34,16,1),f));g.position.set(x,31,z);g.rotation.y=a;S.add(g)}}
function board(a,b=''){const x=boardC.getContext('2d');x.fillStyle='#ff4b2b';x.fillRect(0,0,512,224);x.fillStyle='#ffc91f';x.beginPath();for(let i=0;i<24;i++){const t=i*PI/12,r=i%2?90:250;x.lineTo(256+Math.cos(t)*r*1.2,112+Math.sin(t)*r*.6)}x.fill();x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 const w=(t,s,y,c)=>{x.font=`${s}px "Bowlby One",Impact,sans-serif`;while(x.measureText(t).width>470&&s>20)x.font=`${s-=4}px "Bowlby One",Impact,sans-serif`;x.lineWidth=14;x.strokeStyle='#221a45';x.strokeText(t,256,y);x.fillStyle=c;x.fillText(t,256,y)};w(a,78,b?82:112,'#fff');if(b)w(b,62,166,'#ffe98a');boardT.needsUpdate=true}

/* --- materials that reflect the arena --- */
{const e=new T.Scene();e.background=new T.Color('#4a4852');const fl=new T.Mesh(Box(60,.1,60),new T.MeshBasicMaterial({color:'#8a4a22'}));fl.position.y=-6;e.add(fl);for(let i=0;i<8;i++){const a=i*PI/4,l=new T.Mesh(Box(7,2.2,.2),new T.MeshBasicMaterial({color:new T.Color(9,8.6,7.6)}));l.position.set(Math.cos(a)*22,12,Math.sin(a)*22);l.lookAt(0,0,0);e.add(l);const b=new T.Mesh(Box(16,5,.2),new T.MeshBasicMaterial({color:i%2?'#a39a9a':'#7c7f8c'}));b.position.set(Math.cos(a)*24,2,Math.sin(a)*24);b.lookAt(0,2,0);e.add(b)}
 const g=new T.PMREMGenerator(gl);S.environment=g.fromScene(e,.03).texture;g.dispose()}
const shiny=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:.13,envMapIntensity:1.5}),metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.65,roughness:.36}),rubber=new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.93,envMapIntensity:.5});
Kit.prototype.tube=function(a,b,r,col,n=8){const A=V(...a),d=V(...b).sub(A),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));A.addScaledVector(d,.5);return this.add(Cyl(r,r,d.length(),n),col,A.x,A.y,A.z,e.x,e.y,e.z)};

/* --- fibreglass shells: cross sections swept from tail to nose, with wheel arches cut out --- */
const ip=(K,z)=>{if(typeof K=='number')return K;if(z<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(z<=K[i][0]){const a=K[i-1],b=K[i];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])}return K[K.length-1][1]};
function loft(o){const n=o.n||120,ms=o.m||[11,7,9],vs=[];for(let i=0;i<=ms[0];i++)vs.push(.5*i/ms[0]);for(let i=1;i<=ms[1];i++)vs.push(.5+.25*i/ms[1]);for(let i=1;i<=ms[2];i++)vs.push(.75+.25*i/ms[2]);
 const M=vs.length,p=[],uv=[],ix=[],L=o.z1-o.z0;
 [-1,1].forEach((s,si)=>{const b0=p.length/3;for(let i=0;i<=n;i++){const z=o.z0+L*i/n,be=ip(o.belt,z),yr=ip(o.top,z),xr=ip(o.xr,z);let W=ip(o.W,z),yb=0,fl=0;
   for(const c of o.arch){const d=Math.abs(z-c);if(d<o.ra)yb=Math.max(yb,o.ay+Math.sqrt(o.ra*o.ra-d*d));fl=Math.max(fl,Math.exp(-(((z-c)/(o.ra*.95))**4)))}
   for(const v of vs){let x,y,tv=v;if(v<=.5){const t=v*2;y=yb+(be-yb)*t;const q=y/be;x=W*(1-.09*(1-q)**2)+(o.fl||0)*fl*Math.sin(Math.min(1,q*1.15)*PI)**.6-(q>.62&&q<.7?.02:0);tv=.5*q}
    else if(v<=.75){const t=(v-.5)*4;x=W+(xr-W)*(t<.25?t*1.6:.4+(t-.25)*.8);y=be+(yr-be)*(t<.25?t*.45:.1125+(t-.25)*1.1833)}
    else{const t=(v-.75)*4;x=xr*(1-t);y=yr+(o.crown||.07)*(1-(1-t)**2);if(o.bed&&z>o.bed[0]&&z<o.bed[1]&&t>.1)y-=.42;if(o.bulge&&z>o.bulge[0]&&z<o.bulge[1]&&t>.45)y+=.09*Math.min(1,(t-.45)*6)*Math.min(1,(o.bulge[1]-z)*3)}
    p.push(s*x,y,z);uv.push(i/n,(si?0:.5)+tv*.499)}}
  for(let i=0;i<n;i++)for(let j=0;j<M-1;j++){const a=b0+i*M+j,b=a+1,c=a+M,d=c+1;s>0?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d)}
  for(const e of[0,n]){const c0=p.length/3;let cy=0;for(let j=0;j<M;j++){const k=(b0+e*M+j)*3;p.push(p[k],p[k+1],p[k+2]);uv.push(.003,.5);cy=Math.max(cy,p[k+1])}let c1=c0,ez=o.z0+L*e/n;if(e&&o.nose){c1=p.length/3;for(let j=0;j<M;j++){const k=(c0+j)*3;p.push(p[k]*.93,cy*.5+(p[k+1]-cy*.5)*.88,ez+.1);uv.push(.003,.5)}for(let j=0;j<M-1;j++){const a=c0+j,b=c1+j;s>0?ix.push(a,a+1,b,b,a+1,b+1):ix.push(a,b,a+1,b,b+1,a+1)}ez+=.1}const k=p.length/3;p.push(0,e&&o.nose?cy*.06:0,ez);uv.push(.003,.5);for(let j=0;j<M-1;j++)(s>0)==(e>0)?ix.push(k,c1+j,c1+j+1):ix.push(k,c1+j+1,c1+j)}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}

/* --- paint jobs: one half of the sheet per side so lettering reads correctly on both --- */
const SZ=1536;function sheet(o,cap,draw,size=SZ,rough=.34,mt=.12){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d'),H=size/2,k=size/1024;
 // surface sheet: red is height (panel gaps, rivets), green is roughness (glossy glass, matte mud), blue is metal
 const c2=document.createElement('canvas');c2.width=c2.height=size/2;const y=c2.getContext('2d');y.fillStyle=`rgb(150,${rough*255|0},${mt*255|0})`;y.fillRect(0,0,size,size);
 for(const s of[0,1]){x.save();x.beginPath();x.rect(0,s*H,size,H);x.clip();x.translate(0,s*H);x.scale(k,k);y.save();y.beginPath();y.rect(0,s*H/2,size,H/2);y.clip();y.translate(0,s*H/2);y.scale(k/2,k/2);
  const Z=z=>(z-o.z0)/(o.z1-o.z0)*1024,Y=v=>(1-v)*512;
  const path=(q,p)=>{q.beginPath();p.forEach(([z,v],i)=>i?q.lineTo(Z(z),Y(v)):q.moveTo(Z(z),Y(v)))};
  const A={x,y,Z,Y,s,dot(z,v){x.fillStyle='#0005';x.beginPath();x.arc(Z(z),Y(v),3,0,7);x.fill();y.fillStyle='rgb(215,110,60)';y.beginPath();y.arc(Z(z),Y(v),3.4,0,7);y.fill()},poly(p,c){x.fillStyle=c;x.beginPath();p.forEach(([z,v],i)=>i?x.lineTo(Z(z),Y(v)):x.moveTo(Z(z),Y(v)));x.closePath();x.fill()},line(p,c='#0009',w=2.5){x.strokeStyle=c;x.lineWidth=w;x.lineJoin='round';x.beginPath();p.forEach(([z,v],i)=>i?x.lineTo(Z(z),Y(v)):x.moveTo(Z(z),Y(v)));x.stroke();y.strokeStyle='rgb(70,150,10)';y.lineWidth=Math.max(4,w*1.5);path(y,p);y.stroke()},
   glass(p){A.poly(p,'#0a0f18');path(y,p);y.closePath();y.fillStyle='rgb(112,12,0)';y.fill();y.strokeStyle='rgb(60,190,0)';y.lineWidth=7;y.stroke();x.save();x.clip();const g=x.createLinearGradient(0,60,0,260);g.addColorStop(0,'#31445e');g.addColorStop(1,'#0a0f18');x.fillStyle=g;x.fill();x.fillStyle='#ffffff16';for(let i=0;i<3;i++){const a=Z(p[0][0])+i*95;x.beginPath();x.moveTo(a,260);x.lineTo(a+60,0);x.lineTo(a+95,0);x.lineTo(a+35,260);x.fill()}x.restore();A.line([...p,p[0]],'#050505',5)},
   text(t,z,v,px,c,e,sl=-.18){x.save();x.translate(Z(z),Y(v));if(s)x.scale(-1,1);x.transform(1,0,sl,1.4,0,0);x.font=`${px}px "Bowlby One",Impact,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=px*.3;x.strokeStyle=e;x.strokeText(t,0,0);x.fillStyle=c;x.fillText(t,0,0);x.restore()}};
  draw(A);x.restore();y.restore()}
 x.fillStyle=cap;x.fillRect(0,H-6*k,8*k,12*k);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.surf=new T.CanvasTexture(c2);t.surf.anisotropy=4;return t}
const grime=({x,y},n=1)=>{for(let i=0;i<620*n;i++){const Yy=512-Math.abs(R()*R()*R())*330,X=R(1024),a=R(1,7),b=R(1,4),q=R(3);x.fillStyle=`rgba(${112+R(36)|0},${74+R(20)|0},${44+R(14)|0},${R(.2,.8)})`;x.beginPath();x.ellipse(X,Yy,a,b,q,0,7);x.fill();y.fillStyle='rgb(172,240,0)';y.beginPath();y.ellipse(X,Yy,a,b,q,0,7);y.fill()}
 const g=x.createLinearGradient(0,400,0,512);g.addColorStop(0,'#84583600');g.addColorStop(1,'#845836b8');x.fillStyle=g;x.fillRect(0,400,1024,112);const h=y.createLinearGradient(0,400,0,512);h.addColorStop(0,'rgba(150,235,0,0)');h.addColorStop(1,'rgba(150,235,0,.85)');y.fillStyle=h;y.fillRect(0,400,1024,112)};
// light and shade that a real body picks up: darker under the shoulder and along the rockers, plus fine paint grain
const shade=({x})=>{const g=x.createLinearGradient(0,0,0,512);[[0,'#ffffff1c'],[.22,'#ffffff00'],[.47,'#00000030'],[.5,'#ffffff40'],[.54,'#ffffff10'],[.7,'#00000010'],[.78,'#00000038'],[.82,'#0000000a'],[1,'#00000070']].forEach(([p,c])=>g.addColorStop(p,c));x.fillStyle=g;x.fillRect(0,0,1024,512);for(let i=0;i<2600;i++){x.fillStyle=i%2?'#ffffff0c':'#0000000e';x.fillRect(R(1024),R(512),1.5,1.5)}};
const decals=(A,z,v,list)=>list.forEach(([t,bg,fg],i)=>{const{x}=A,X=A.Z(z+i*.62)*1,w=84,h=25;x.fillStyle=bg;x.beginPath();x.roundRect(X-w/2,A.Y(v)-h/2,w,h,5);x.fill();x.save();x.translate(X,A.Y(v)+1);if(A.s)x.scale(-1,1);x.fillStyle=fg;x.font='800 13px Lexend,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,0,0,w-8);x.restore()});
const flames=(A,cols,z1,reach,v0,v1)=>{const{x,Z,Y}=A;cols.forEach((c,k)=>{x.fillStyle=c;const n=6;x.beginPath();x.moveTo(1030,Y(v1)-30+k*12);x.lineTo(1030,Y(v0)+30-k*12);for(let i=0;i<=n;i++){const v=v0+(v1-v0)*i/n,y=Y(v),h=(Y(v0)-Y(v1))/n,L=(reach*(i%2?.62:1)*(1-k*.17)),b=Z(z1)-20+k*24,t=b-L*156;
  x.bezierCurveTo(b-30,y+h*.45-k*3,b-L*60,y+h*.5-k*4,t,y-h*.1);x.bezierCurveTo(b-L*70,y-h*.05,b-L*40,y-h*.4+k*4,b+10,y-h*.45+k*3)}x.closePath();x.fill()})};
const cab=(A,o)=>{const{c0,c1,ws,rw}=o;A.glass([[c0+.08,.535],[c1-.02,.535],[c1-.55,.73],[c0+.1,.73]]);if(o.split)A.poly([[o.split-.05,.5],[o.split+.05,.5],[o.split+.02,.76],[o.split-.06,.76]],o.pil);
 A.glass([[ws[0],.775],[ws[1],.76],[ws[1],1.02],[ws[0],1.02]]);if(rw)A.glass([[rw[0],.77],[rw[1],.78],[rw[1],1.02],[rw[0],1.02]]);
 for(const d of o.doors)A.line([[d[1],.74],[d[1],.12],[d[0]+.08,.1],[d[0],.2],[d[0],.74]]);for(const d of o.doors)A.poly([[d[0]+.12,.43],[d[0]+.42,.43],[d[0]+.42,.455],[d[0]+.12,.455]],'#111');
 A.line([[ws[1]+.1,.5],[o.z1-.12,.5]],'#0008',3);A.line([[ws[1]+.12,.76],[ws[1]+.12,1]],'#0007',3);A.line([[o.z0,.5],[c0,.5]],'#0006',3);
 if(o.bed)A.poly([[o.bed[0]-.02,.775],[o.bed[1]+.02,.775],[o.bed[1]+.02,1.01],[o.bed[0]-.02,1.01]],'#17171a');A.poly([[o.z0,.2],[o.z0+.1,.2],[o.z0+.1,.42],[o.z0,.42]],'#c40d12');A.line([[o.ws[1]+.25,.04],[o.ws[1]+.25,.5]],'#0008')};

/* --- running gear --- */
const WR=1.12,LX=1.72,LZ=2.3,MY=.55,LMAX=1.57,BASE=.36; // tyre radius, half track, half wheelbase, shock mount, full droop, body height
const wheelGeo=(rim,rs=0)=>{const k=new Kit(),d='#1d1c1f',pf=[[.5,-.52],[.62,-.62],[.9,-.66],[1.0,-.58],[1.05,-.42],[1.06,0],[1.05,.42],[1.0,.58],[.9,.66],[.62,.62],[.5,.52]].map(p=>new T.Vector2(...p));
 k.add(new T.LatheGeometry(pf,40),d,0,0,0,0,0,PI/2);
 for(let i=0;i<17;i++)both(s=>{const a=(i+(s>0?.5:0))/17*2*PI,c=Math.cos(a),n=Math.sin(a);k.add(Box(.72,.14,.17),'#38322f',s*.3,c*1.06,n*1.06,a,s*.62,0);const b=a+s*0+.17;k.add(Box(.13,.3,.17),'#38322f',s*.63,Math.cos(b)*.96,Math.sin(b)*.96,b,0,s*.32)});
 both(s=>{const r=[[.0,.34],[.2,.34],[.24,.2],[.36,.17],[.47,.42],[.52,.5],[.56,.56]].map(p=>new T.Vector2(p[0],p[1]));const g=new T.LatheGeometry(r,28);k.add(g,rim,0,0,0,0,0,-s*PI/2);k.add(Tor(.535,.045,6,30),'#d9dbe0',s*.57,0,0,0,PI/2);
  for(let i=0;i<20;i++){const a=i*PI/10;k.add(Cyl(.022,.022,.05,5),'#444',s*.61,Math.cos(a)*.535,Math.sin(a)*.535,0,0,PI/2)}
  for(let i=0;i<10;i++){const a=i*PI/5;k.add(Cyl(.055,.055,.03,8),'#0c0c0e',s*.215,Math.cos(a)*.31,Math.sin(a)*.31,0,0,PI/2)}
  if(rs==1)for(let i=0;i<8;i++){const a=i*PI/4;k.add(Box(.07,.3,.1),rim,s*.4,Math.cos(a)*.33,Math.sin(a)*.33,a,0,s*.25)}else if(rs==2)for(let i=0;i<6;i++){const a=i*PI/3;k.add(Box(.06,.34,.2),rim,s*.36,Math.cos(a)*.34,Math.sin(a)*.34,a,0,s*.3)}else if(rs==3)for(let i=0;i<16;i++){const a=i*PI/8;k.tube([s*.3,Math.cos(a)*.17,Math.sin(a)*.17],[s*.5,Math.cos(a+.3)*.5,Math.sin(a+.3)*.5],.016,rim,5)}
  k.add(Cyl(.2,.24,.22,16),'#8f929b',s*.38,0,0,0,0,-s*PI/2);for(let i=0;i<8;i++){const a=i*PI/4;k.add(Cyl(.022,.022,.03,6),'#ddd',s*.5,Math.cos(a)*.14,Math.sin(a)*.14,0,0,PI/2)}});return k.geo()};
function chassis(col,o,suit){const k=new Kit(),r=.062;
 // roll cage, seat and driver: hidden until the shell comes off
 const zb=o.ws[0]-.12,zc=zb-1.05,za=o.ws[1]-.05,yb=ip(o.top,zb)+BASE-.17,yc=ip(o.top,zc)+BASE-.17,cw=.68;
 both(s=>{const x=s*cw;k.tube([x,.62,za],[x,1.3,za-.08],r,col).tube([x,1.3,za-.08],[x,yb,zb],r,col).tube([x,yb,zb],[x,yc,zc],r,col).tube([x,yc,zc],[x,.62,zc-.12],r,col).tube([x,1.25,za-.08],[x,1.2,zc-.08],r*.8,col).tube([x,yc,zc],[s*.55,.66,zc-1.3],r*.85,col).tube([x,.64,za],[s*.5,.7,2.6],r*.8,col)});
 for(const[y,z]of[[yb,zb],[yc,zc],[1.3,za-.08],[1.2,zc-.08]])k.tube([-cw,y,z],[cw,y,z],r,col);k.tube([-cw,yc,zc],[cw,1.2,zc-.08],r*.8,col);
 const sz=zc+.32;k.add(Box(.52,.12,.5),'#1b1c20',0,.78,sz).add(Box(.52,.8,.12),'#1b1c20',0,1.15,sz-.27,-.12).add(Box(.46,.56,.3),suit,0,1.1,sz-.06).add(Sph(.2,16,12),'#f4f4f6',0,1.55,sz).add(Box(.3,.12,.1),'#111',0,1.56,sz+.16).add(Tor(.17,.025,6,16),'#222',0,1.12,sz+.5,-.5);
 both(s=>k.tube([s*.24,1.28,sz],[s*.15,1.12,sz+.48],.065,suit).tube([s*.12,.88,sz+.1],[s*.14,.8,sz+.62],.085,suit));
 k.add(Cyl(.3,.3,.8,14),'#c81a1a',0,.88,-2.05,0,0,PI/2).add(Box(.9,.5,.1),'#a9adb8',0,.95,2.55);
both(s=>{const x=s*.52;k.tube([x,-.12,-2.5],[x,-.12,2.5],r,col).tube([x,.62,-2.7],[x,.62,2.7],r,col).tube([x,-.12,2.5],[x,.62,2.7],r,col).tube([x,-.12,-2.5],[x,.62,-2.7],r,col);
  [-1.7,-.85,0,.85,1.7].forEach((z,i)=>{k.tube([x,-.12,z],[x,.62,z],r*.85,col);if(i<4)k.tube([x,i%2?-.12:.62,z],[x,i%2?.62:-.12,z+.85],r*.75,col)});
  for(const z of[-LZ-.32,-LZ+.32,LZ-.32,LZ+.32])k.tube([x,.62,z],[s*.86,1.02,z],r*.9,col);k.tube([s*.86,1.02,-LZ-.35],[s*.86,1.02,-LZ+.35],r,col).tube([s*.86,1.02,LZ-.35],[s*.86,1.02,LZ+.35],r,col);
  for(let i=0;i<4;i++){const z=-.55+i*.27;k.tube([s*.38,.32,z],[s*1.2,.12,z-.12],.055,'#b9a48c').tube([s*1.2,.12,z-.12],[s*1.62,.34,z-.3],.06,'#cfc6bb').add(Cyl(.045,.045,.02,8),'#111',s*1.63,.35,z-.305,0,0,PI/2)}});
 for(const z of[-2.5,-1.7,-.85,.85,1.7,2.5])k.tube([-.52,-.12,z],[.52,-.12,z],r*.8,col).tube([-.52,.62,z],[.52,.62,z],r*.8,col);
 k.add(Box(.62,.5,1.15),'#c9ccd4',0,.22,-.15).add(Box(.42,.34,.95),'#9a9da6',0,.62,-.15).add(Cyl(.26,.26,1,14),'#33343a',0,-.05,-1.1,PI/2).add(Box(.95,.03,3.6),'#8b8e96',0,-.2,0).add(Cyl(.3,.3,.9,14),'#c9ccd4',0,.3,-1.9,0,0,PI/2);
 return k.mesh(metal)}
function axle(z){const k=new Kit(),c='#5b5d66';k.tube([-1.25,0,0],[1.25,0,0],.15,c,12).add(Sph(.36,14,10),'#74767f',0,0,0,0,0,0,1,1,1.05);both(s=>k.add(Cyl(.27,.27,.2,14),'#8b8e97',s*1.06,0,0,0,0,PI/2).tube([s*.5,-.02,z>0?-.32:.32],[s*1.2,-.02,z>0?-.32:.32],.045,'#ddd'));k.tube([-.9,.2,0],[.9,.2,0],.06,c);return k.mesh(metal)}
const barG=Cyl(1,1,1,10),chrome=new T.MeshStandardMaterial({color:'#e8eaf0',metalness:.95,roughness:.16}),dk=new T.MeshStandardMaterial({color:'#6b6e78',metalness:.7,roughness:.4}),UP=V(0,1,0),bA=V(0,0,0),bB=V(0,0,0);
const bar=(m,r)=>{const o=new T.Mesh(barG,m);o.castShadow=true;o.r=r;return o};
const setBar=(o,ax,ay,az,bx,by,bz)=>{bA.set(ax,ay,az);bB.set(bx-ax,by-ay,bz-az);const l=bB.length();o.position.copy(bA).addScaledVector(bB,.5);o.scale.set(o.r,l,o.r);o.quaternion.setFromUnitVectors(UP,bB.multiplyScalar(1/l))};
const nose=(k,z,y,w,{c='#0e0f12',sl='#aab',st='sq',bars='h'}={})=>{k.add(Box(w,.36,.06),c,0,y,z+.01);if(bars=='v')for(let i=0;i<8;i++)k.add(Box(.05,.32,.05),sl,-w/2+.08+i*(w-.16)/7,y,z+.035);else for(let i=0;i<5;i++)k.add(Box(w-.06,.018,.05),sl,0,y-.14+i*.07,z+.035);
 both(s=>{const X=s*(w/2+.21);if(st=='sq'){k.L.add(Box(.3,.2,.06),'#fff3cf',X,y+.03,z+.03);k.add(Box(.38,.28,.05),'#c9ccd4',X,y+.03,z).add(Box(.02,.2,.07),'#888',X,y+.03,z+.035).add(Box(.3,.07,.06),'#ff9a1a',X,y-.17,z)}
  else for(const e of st=='quad'?[-.12,.12]:[0]){const q=st=='quad'?.105:.16;k.add(Tor(q+.015,.028,8,20),'#dfe2ea',X+e,y+.02,z+.03).add(Cyl(q+.01,q*.7,.1,18),'#777c88',X+e,y+.02,z-.02,PI/2);k.L.add(Sph(q,16,10),'#fff3cf',X+e,y+.02,z,0,0,0,1,1,.42)}if(st!='sq')k.add(Box(.2,.06,.05),'#ff9a1a',X,y-.24,z)});
 k.tube([-.85,-.08,z+.02],[.85,-.08,z+.02],.065,'#3a3c44');both(s=>k.add(Tor(.07,.025,6,12),'#d3121a',s*.5,-.08,z+.14,0,PI/2))};
const blower=(k,y,z)=>{k.add(Box(.7,.66,1.15),'#7d808a',0,y-.33,z).add(Box(.98,.2,.9),'#c8141c',0,y-.12,z);k.add(Box(.62,.3,.95),'#d5d8e0',0,y+.13,z);for(let i=0;i<7;i++)k.add(Box(.66,.24,.03),'#a4a8b2',0,y+.14,z-.4+i*.133);k.add(Box(.6,.12,.7),'#9a9da6',0,y+.34,z).add(Side([[-.35,0],[.3,0],[.42,.1],[.42,.36],[-.1,.36],[-.35,.16]],.7,.03),'#d5d8e0',0,y+.4,z);for(let i=-1;i<2;i++)k.add(Cyl(.095,.095,.04,14),'#c8141c',i*.215,y+.63,z+.44,PI/2);k.add(Cyl(.17,.17,.1,14),'#333',0,y+.05,z+.55,PI/2)};
const AR={nose:1,arch:[-LZ,LZ],ra:1.3,ay:-.72};
/* --- the fleet: ten original show trucks, each with its own body, paint, trim and horn --- */
const grad=(x,cs)=>{const g=x.createLinearGradient(0,0,0,512);cs.forEach(([p,c])=>g.addColorStop(p,c));x.fillStyle=g;x.fillRect(0,0,1024,512)};
const honk=(fs,d,v=.2,at=0)=>fs.forEach(f=>Snd.tone('sawtooth',[[0,f*.97],[.05,f]],v,d,2300,at));
const TR=[
{name:'Five Alarm',act:'Siren blast',orn:'Light bar',cap:'#ffae22',tail:['#e01b14', '#7c0808', '#fff', '#2a0303'],rim:'#e9b53a',suit:'#c8141c',ch:'#e8e8ea',shock:'#f2c230',max:24,acc:10,pitch:.92,col:'#e8261c',
 o:{...AR,z0:-3.4,z1:3.25,W:[[-3.4,1.2],[-2.8,1.29],[2.3,1.29],[2.9,1.22],[3.25,1.02]],belt:[[-3.4,1.08],[1,1.12],[3.25,.96]],top:[[-3.4,1.12],[-1.62,1.14],[-1.5,1.2],[-1.3,1.96],[-.9,2.04],[.2,2.02],[1.15,1.24],[3,1.08],[3.25,.92]],xr:[[-1.62,1.22],[-1.3,1.02],[.3,1],[1.2,1.12],[3.25,.95]],bed:[-3.28,-1.66],bulge:[1.3,3],fl:.09,c0:-1.45,c1:1.02,ws:[.22,1.12],rw:[-1.5,-1.32],split:-.35,pil:'#a80f0c',doors:[[-1.45,-.35],[-.33,.92]]},
 art(A){const{x}=A;const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#c8120e');g.addColorStop(.55,'#e01b14');g.addColorStop(1,'#6e0607');x.fillStyle=g;x.fillRect(0,0,1024,512);flames(A,['#ff7a12','#ffb01e','#ffe45c'],3.1,3.4,.04,.49);flames(A,['#ff7a12','#ffc02a'],3.15,1.5,.56,.97);cab(A,this.o);A.poly([[-3.3,.05],[1,.05],[1,.075],[-3.3,.075]],'#fff');A.text('Five Alarm',-1.55,.3,66,'#fff','#2a0303')},
 kit(K){const k=K.roof,LM=K.roof.L;nose(K.nose,3.35,.5,1.15);blower(K.eng,1.2,1.95);k.add(Box(1.5,.14,.34),'#22242a',0,2.14,-.25);both(s=>LM.add(Box(.6,.2,.3),s>0?'#ff2a1e':'#2f7dff',s*.42,2.3,-.25));for(const s of[-1,0,1])k.add(Box(.05,.1,.05),'#222',s*.6,2.08,-.25)},
 go(){for(let i=0;i<4;i++)Snd.tone('triangle',[[0,620],[.22,1250],[.45,620]],.4,.46,3800,i*.42)}},
{name:'Brain Freeze',act:'Ice blast',mist:1,orn:'Roof horns',cap:'#ff84bf',tail:['#ff84bf', '#5fdcc6', '#fff', '#b3145f'],ta(x){x.fillStyle='#fff8ee';for(let i=0;i<9;i++){x.beginPath();x.arc(28+i*57,0,34,0,PI);x.fill()}},rearGlass:1,rim:'#f4f4f6',suit:'#ff5fae',ch:'#ff5fae',shock:'#35d6bd',max:22,acc:9.4,pitch:1.04,col:'#ff7ab8',
 o:{...AR,z0:-3.3,z1:3.15,W:[[-3.3,1.26],[-3,1.31],[2.2,1.3],[2.8,1.22],[3.15,1]],belt:[[-3.3,1.16],[1.3,1.16],[3.15,.96]],top:[[-3.3,2.18],[-3.05,2.36],[-.5,2.42],[.75,2.36],[1.85,1.3],[2.95,1.08],[3.15,.92]],xr:[[-3.3,1.1],[.8,1.1],[1.85,1.12],[3.15,.92]],crown:.1,fl:.08,c0:.35,c1:1.72,ws:[.85,1.8],doors:[[.35,1.6]]},
 art(A){const{x,Z,Y}=A;x.fillStyle='#ff84bf';x.fillRect(0,0,1024,512);x.fillStyle='#5fdcc6';x.fillRect(0,Y(.2),1024,300);x.strokeStyle='#36b8a2';x.lineWidth=3;for(let i=-20;i<60;i++){x.beginPath();x.moveTo(i*28,512);x.lineTo(i*28+100,Y(.2));x.moveTo(i*28+100,512);x.lineTo(i*28,Y(.2));x.stroke()}x.fillStyle='#fff';x.fillRect(0,Y(.215),1024,8);
  x.fillStyle='#fff8ee';x.beginPath();x.moveTo(0,0);x.lineTo(1024,0);x.lineTo(1024,130);let q=1024;const rr=[150,60,190,90,130,50,170,80,210,70,140,100,180,60];rr.forEach((h,i)=>{const w=1024/14;x.bezierCurveTo(q,130+h,q-w*.62,130+h,q-w*.62,140);x.quadraticCurveTo(q-w*.8,118,q-w,130);q-=w});x.lineTo(0,0);x.fill();for(let i=0;i<150;i++){x.save();x.translate(R(1024),R(130));x.rotate(R(3));x.fillStyle=['#ff3d7f','#23b6e8','#ffc91f','#5bc93e','#8a5bff'][i%5];x.fillRect(-9,-2.5,18,5);x.restore()}
  cab(A,this.o);A.line([[-3.2,.5],[.3,.5]],'#0003',2);A.text('Brain',-1.75,.56,86,'#fff','#b3145f');A.text('Freeze',-1.45,.36,86,'#d8fbff','#b3145f')},
 kit(K){const k=K.roof,LM=K.roof.L;nose(K.nose,3.25,.5,1.1,{c:'#7a1244',sl:'#ffd3e8',st:'rd'});k.add(Box(1.3,.12,.5),'#f4f4f6',0,2.5,-1.6);both(s=>k.add(Cyl(.09,.09,.6,10),'#eee',s*.7,2.62,.3,PI/2).add(Cone(.17,.3,14),'#eee',s*.7,2.62,.68,-PI/2))},
 go(){[784,988,1175,988,1319,1175,988,1568].forEach((f,i)=>{Snd.tone('sine',[[0,f]],.32,.3,0,i*.14);Snd.tone('triangle',[[0,f*2]],.1,.18,0,i*.14)});Snd.noise(.6,1.2,3200,1500,.5)}},
{name:'Snapjaw',act:'Croc roar',rs:2,orn:'Light rack',cap:'#4c9c2c',tail:['#3f9426', '#9cc84a', '#ffe23a', '#0b2406'],ta(x){for(let q=0;q<11;q++)for(let i=0;i<24;i++){x.strokeStyle='#0d2a0888';x.lineWidth=2;x.beginPath();x.ellipse(i*22+(q%2)*11,q*19,11,11,0,0,7);x.stroke()}},rim:'#2b2d31',suit:'#2f8a2a',ch:'#ff7a14',shock:'#b6ec2f',max:25,acc:10.6,pitch:.84,col:'#4da62b',
 o:{...AR,z0:-3.35,z1:3.3,W:[[-3.35,1.26],[3,1.27],[3.3,1.16]],belt:[[-3.35,1.1],[3.3,1.04]],top:[[-3.35,1.14],[-1.02,1.15],[-.92,1.2],[-.8,1.95],[-.5,2.02],[.32,2],[1.02,1.24],[3.2,1.13],[3.3,1.05]],xr:[[-1,1.22],[-.8,1.07],[.35,1.05],[1,1.18],[3.3,1.12]],bed:[-3.22,-1.06],bulge:[1.2,3.15],crown:.04,fl:.06,c0:-.9,c1:.92,ws:[.33,1],rw:[-.93,-.82],doors:[[-.72,.82]]},
 art(A){const{x,Z,Y}=A;const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#1f5a16');g.addColorStop(.5,'#3f9426');g.addColorStop(.8,'#86bf3c');g.addColorStop(1,'#dbe08a');x.fillStyle=g;x.fillRect(0,0,1024,512);
  for(let r=0;r<24;r++)for(let i=0;i<44;i++){const X=i*24+(r%2)*12,yy=r*19;x.strokeStyle='#0d2a08'+(r<18?'99':'44');x.lineWidth=2.4;x.fillStyle=R()<.5?'#ffffff14':'#00000018';x.beginPath();x.ellipse(X,yy,12,11,0,0,7);x.fill();x.stroke()}
  A.poly([[1.05,.06],[3.4,.02],[3.4,.42],[2.6,.36],[1.6,.3]],'#4a0710');for(let i=0;i<9;i++){const z=1.25+i*.235,t=.3+i*.013;A.poly([[z,t+.02],[z+.2,t+.03],[z+.11,t-.13]],'#fff');A.poly([[z+.05,.05],[z+.24,.045],[z+.15,.17]],'#f3f0dc')}A.line([[1.05,.08],[1.6,.31],[2.6,.37],[3.4,.43]],'#0d2a08',7);
  x.save();x.translate(Z(1.75),Y(.44));x.scale(1,.8);x.fillStyle='#0d2a08';x.beginPath();x.ellipse(0,0,46,34,0,0,7);x.fill();x.fillStyle='#ffd21a';x.beginPath();x.ellipse(0,0,36,25,0,0,7);x.fill();x.fillStyle='#111';x.beginPath();x.ellipse(0,0,8,24,0,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(10,-9,6,0,7);x.fill();x.restore();
  cab(A,this.o);A.text('Snapjaw',-2,.31,70,'#ffe23a','#0b2406')},
 kit(K){const k=K.roof,LM=K.roof.L;nose(K.nose,3.4,.72,1.35,{c:'#2a0409',sl:'#7a1a22'});K.nose.add(Box(1.75,.42,.04),'#5a0a12',0,.31,3.4);for(let i=0;i<9;i++)K.nose.add(Cone(.075,.24,6),'#fbf7e2',-.72+i*.18,.43,3.45,PI);for(let i=0;i<8;i++)K.nose.add(Cone(.075,.2,6),'#fbf7e2',-.63+i*.18,.19,3.45);blower(K.eng,1.25,1.8);
  for(let i=0;i<5;i++)k.add(Cone(.16,.34,4),'#1d4d13',0,2.2-Math.abs(i-2)*.01,-.62+i*.2,-.35,.78);both(s=>k.tube([s*1.05,1.1,-1.15],[s*.95,2.15,-1.15],.06,'#ff7a14').tube([s*.95,2.15,-1.15],[s*1.1,1.1,-2.4],.05,'#ff7a14'));k.tube([-.95,2.15,-1.15],[.95,2.15,-1.15],.06,'#ff7a14');for(let i=0;i<4;i++)LM.add(Cyl(.13,.13,.02,14),'#fff6d8',-.6+i*.4,2.32,-1.02,PI/2),k.add(Cyl(.15,.12,.14,14),'#222',-.6+i*.4,2.32,-1.1,PI/2).add(Cyl(.05,.05,.02,14),'#fff8d8',-.6+i*.4,2.32,-1.02,PI/2)},
 go(){Snd.tone('sawtooth',[[0,70],[.25,125],[.8,95],[1.3,48]],.75,1.35,900);Snd.tone('square',[[0,47],[.3,78],[1.3,34]],.45,1.35,700);Snd.noise(.9,1.3,900,280,1.2)}},
{name:'Moonshot',act:'Rocket boost',jet:1,mt:.5,rough:.26,rs:1,orn:'Rocket pods',cap:'#ff6a1a',tail:['#f4f6fb', '#aab0c0', '#0f2452', '#fff'],rim:'#d8dbe2',suit:'#1f3f8a',ch:'#ff6a1a',shock:'#2f6bff',max:26,acc:11.4,pitch:1.1,col:'#eef0f5',
 o:{...AR,z0:-3.35,z1:3.4,W:[[-3.35,1.2],[-2.6,1.3],[1.8,1.28],[2.8,1.12],[3.4,.74]],belt:[[-3.35,1.12],[.5,1.02],[3.4,.66]],top:[[-3.35,1.3],[-2.5,1.34],[-.75,1.86],[-.2,1.92],[.3,1.86],[1.5,1.08],[2.6,.92],[3.4,.62]],xr:[[-3.35,1.05],[-1,.9],[.3,.86],[1.5,1.02],[2.8,.88],[3.4,.6]],crown:.09,fl:.13,c0:-1.15,c1:1.3,ws:[.38,1.42],rw:[-2,-.95],doors:[[-.6,.95]]},
 art(A){const{x,Z,Y}=A;const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#fbfcff');g.addColorStop(.6,'#dfe3ec');g.addColorStop(1,'#9aa1b2');x.fillStyle=g;x.fillRect(0,0,1024,512);x.strokeStyle='#8890a355';x.lineWidth=1.5;for(let i=1;i<16;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,512);x.stroke();for(let j=0;j<18;j++){x.fillStyle='#7b839633';x.fillRect(i*64+4,j*28,3,3)}}
  A.poly([[-3.4,.02],[.4,.02],[2.2,.3],[3.5,.42],[3.5,.34],[2.4,.2],[1,-.02],[-3.4,-.02]],'#0f2452');A.poly([[-3.4,.1],[.1,.1],[2,.36],[3.5,.47],[3.5,.42],[2.2,.3],[.4,.02],[-3.4,.02]],'#ff6a1a');A.poly([[1.5,.88],[3.5,.8],[3.5,1],[1.5,1]],'#ff6a1a');A.poly([[-3.4,.86],[-2,.86],[-2,1],[-3.4,1]],'#0f2452');
  cab(A,this.o);A.text('Moonshot',-1.55,.3,64,'#0f2452','#fff');x.fillStyle='#ff6a1a';x.beginPath();x.arc(Z(1.62),Y(.4),24,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(Z(1.62)+(A.s?-9:9),Y(.4)-5,20,0,7);x.fill()},
 kit(K){const k=K.roof,LM=K.roof.L;both(s=>K.nose.L.add(Box(.42,.09,.05),'#fff6d8',s*.42,.42,3.52,0,s*.2)&&k.add(Cyl(.33,.3,2,20),'#c9ced9',s*.56,1.72,-2.2,PI/2).add(Tor(.32,.05,8,22),'#8d93a1',s*.56,1.72,-1.2).add(Cyl(.22,.22,.1,16),'#15161a',s*.56,1.72,-1.22,PI/2).add(Cyl(.24,.34,.5,20),'#6d5a4c',s*.56,1.72,-3.4,PI/2).add(Cyl(.2,.2,.02,16),'#ff9a3a',s*.56,1.72,-3.6,PI/2).add(Tor(.335,.03,6,22),'#ff6a1a',s*.56,1.72,-2.6).tube([s*.56,1.45,-1.7],[s*.56,1.2,-1.7],.06,'#444').add(Box(.05,.62,.8),'#ff6a1a',s*1.12,1.6,-2.9,-.2));K.wing.add(Box(2.3,.06,.62),'#0f2452',0,1.95,-3,.12);K.nose.add(Box(.9,.14,.05),'#0e0f12',0,.2,3.5)},
 go(){Snd.noise(1,1.6,300,1500,.6);Snd.play('firework',.55,.7);P.boost=1.1}},
{name:'Bumble Rumble',act:'Buzz off',orn:'Exhaust stacks',cap:'#ffc01a',tail:['#ffc81a', '#d88f00', '#fff', '#17161a'],ta(x){x.fillStyle='#17161a';for(let i=0;i<4;i++){x.beginPath();x.moveTo(i*150-40,200);x.lineTo(i*150+30,200);x.lineTo(i*150+100,0);x.lineTo(i*150+30,0);x.fill()}},rim:'#f0b81a',suit:'#f0b81a',ch:'#1c1c1f',shock:'#f0b81a',max:23.5,acc:10,pitch:1.15,col:'#ffc81a',
 o:{...AR,z0:-3.3,z1:3.2,W:[[-3.3,1.08],[-1.3,1.12],[.6,1.12],[1.6,1.06],[2.9,.98],[3.2,.8]],belt:[[-3.3,1.06],[.8,1.14],[2.8,1.06],[3.2,.9]],top:[[-3.3,1.1],[-1.32,1.12],[-1.22,1.2],[-1.08,1.75],[-.75,2.05],[-.2,2.13],[.2,2.05],[.85,1.5],[1.6,1.46],[2.6,1.38],[2.95,1.22],[3.2,.95]],xr:[[-1.3,1.04],[-1,.9],[.2,.88],[.85,.82],[2.6,.62],[3.2,.5]],bed:[-3.18,-1.36],crown:.12,fl:.3,c0:-1.18,c1:.78,ws:[.22,.84],rw:[-1.2,-1],doors:[[-1.05,.66]]},
 art(A){const{x,Z,Y}=A;const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#ffcf2e');g.addColorStop(.6,'#ffbe0b');g.addColorStop(1,'#c67f00');x.fillStyle=g;x.fillRect(0,0,1024,512);x.strokeStyle='#e08e0066';x.lineWidth=4;for(let r=0;r<13;r++)for(let i=0;i<20;i++){const X=560+i*45+(r%2)*22.5,y=r*39;x.beginPath();for(let a=0;a<6;a++)x.lineTo(X+Math.cos(a*PI/3+.52)*24,y+Math.sin(a*PI/3+.52)*24);x.closePath();x.stroke()}
  for(let i=0;i<4;i++){const z=-3.35+i*.86;A.poly([[z,-.02],[z+.42-i*.04,-.02],[z+1-i*.05,.62],[z+1.05-i*.05,1.02],[z+.62,1.02],[z+.55,.62]],'#17161a')}cab(A,this.o);x.fillStyle='#17161a';x.fillRect(Z(-2.95),Y(.415),Z(-.95)-Z(-2.95),88);A.text('Bumble',-1.95,.36,56,'#ffd83a','#17161a');A.text('Rumble',-1.95,.27,56,'#fff','#17161a')},
 kit(K){const k=K.roof,LM=K.roof.L;for(let i=0;i<9;i++)K.nose.add(Box(.05,.55,.06),'#e9ebf0',-.4+i*.1,.62,3.33);K.nose.add(Box(.95,.66,.03),'#17161a',0,.62,3.29).add(Tor(.42,.04,6,20,PI),'#e9ebf0',0,.72,3.32,0,0,0,1.15,.7,1);both(s=>K.nose.add(Sph(.25,16,12),'#e9ebf0',s*1.02,.86,2.86,0,0,0,1,1,1.2).add(Cyl(.23,.23,.03,18),'#e9ebf0',s*1.02,.86,3.13,PI/2)&&K.roof.tube([s*.95,1.2,-1.5],[s*.95,2.5,-1.6],.085,'#e4e6ec',12));both(s=>K.nose.L.add(Cyl(.19,.19,.04,18),'#fff6d8',s*1.02,.86,3.16,PI/2));blower(K.eng,1.55,1.7)},
 go(){Snd.tone('sawtooth',[[0,190],[.5,265],[1,215],[1.5,240]],.5,1.5,1700);Snd.tone('sawtooth',[[0,193],[.5,259],[1.5,236]],.4,1.5,1700);for(let i=0;i<5;i++)setTimeout(()=>Snd.play('backfire',.4,.9+R()*.4),i*170)}},{name:'Class Clown',act:'School bell',orn:'Stop sign',cap:'#f2a900',tail:['#f7b500','#c98400','#17161a','#ffd75a'],rim:'#c8141c',ch:'#17161a',shock:'#c8141c',suit:'#2456a8',max:22.5,acc:9.6,pitch:.88,col:'#f2a900',rough:.42,
 o:{...AR,z0:-3.75,z1:3.3,n:120,W:[[-3.75,1.26],[-3.5,1.33],[1.1,1.33],[1.6,1.2],[2.9,1.16],[3.3,1.02]],belt:[[-3.75,1.3],[1.2,1.3],[3.3,1.14]],top:[[-3.75,2.3],[-3.5,2.6],[.8,2.66],[1.05,2.52],[1.5,1.5],[1.75,1.44],[3.05,1.34],[3.3,1.16]],xr:[[-3.75,1.08],[1,1.1],[1.6,.98],[3.3,.86]],crown:.15,fl:.16,c0:-3.6,c1:1.2,ws:[1.08,1.52],doors:[[.42,1.12]]},
 art(A){const{x,Y}=A;grad(x,[[0,'#ffc22e'],[.5,'#f7b108'],[1,'#a87400']]);for(let i=0;i<5;i++)A.glass([[-3.5+i*.78,.53],[-2.86+i*.78,.53],[-2.86+i*.78,.715],[-3.5+i*.78,.715]]);A.glass([[.5,.3],[.76,.3],[.76,.7],[.5,.7]]);A.glass([[.8,.3],[1.06,.3],[1.06,.7],[.8,.7]]);A.glass([[1.1,.775],[1.52,.76],[1.52,1.02],[1.1,1.02]]);
  for(const v of[.1,.27,.44])A.poly([[-3.8,v],[1.2,v],[1.2,v+.022],[-3.8,v+.022]],'#17161a');A.poly([[-3.8,.735],[1.1,.735],[1.1,.8],[-3.8,.8]],'#ffd04a');A.line([[.44,.05],[.44,.72],[1.1,.72],[1.1,.05]]);A.line([[1.66,.5],[3.2,.5]]);A.line([[1.66,.76],[1.66,1]]);for(let i=0;i<20;i++)A.dot(-3.7+i*.25,.755);A.text('Class Clown',-1.6,.36,50,'#17161a','#ffd75a',0)},
 kit(K){const k=K.roof;nose(K.nose,3.4,.55,.95,{st:'rd',c:'#17161a',sl:'#f7b108'});blower(K.eng,1.42,2.2);both(s=>K.roof.L.add(Cyl(.11,.11,.06,14),s>0?'#ff3a22':'#ffb02a',s*.62,2.62,1.02,PI/2)&&K.roof.L.add(Cyl(.11,.11,.06,14),'#ff3a22',s*.62,2.5,-3.76,PI/2)&&k.add(Box(.5,.3,.16),'#17161a',s*.62,2.62,.92));
  k.add(new T.CylinderGeometry(.36,.36,.05,8),'#d3121a',1.72,1.45,.2,PI/2,PI/8,0).add(new T.CylinderGeometry(.3,.3,.055,8),'#fff',1.72,1.45,.2,PI/2,PI/8,0).add(new T.CylinderGeometry(.27,.27,.06,8),'#d3121a',1.72,1.45,.2,PI/2,PI/8,0).tube([1.3,1.45,.2],[1.5,1.45,.2],.04,'#222');for(const z of[-2.6,-.6])k.add(Box(.8,.09,.8),'#e3a200',0,2.83,z)},
 go(){for(let i=0;i<9;i++)Snd.tone('triangle',[[0,1870]],.22,.09,0,i*.09);honk([370,466],.35,.22,.9);honk([370,466],.5,.22,1.32)}}
,{name:'Night Haul',act:'Air horn',orn:'Smoke stacks',cap:'#101a3a',tail:['#16265c','#0a1130','#ffd23c','#0a1130'],rim:'#e2e5ec',rs:1,ch:'#c9ced9',shock:'#ffd23c',suit:'#16265c',max:23.5,acc:10.8,pitch:.76,col:'#1c2f73',rough:.24,
 o:{...AR,z0:-1.6,z1:3.35,W:[[-1.6,1.2],[.9,1.22],[1.3,1.1],[2.9,1.08],[3.35,1]],belt:[[-1.6,1.38],[1,1.38],[3.35,1.3]],top:[[-1.6,2.8],[-1.4,3.02],[-.15,3.05],[.25,2.9],[.72,1.9],[1,1.82],[3.1,1.66],[3.35,1.5]],xr:[[-1.6,1.08],[.3,1.05],[.8,.8],[3.35,.7]],crown:.1,fl:.36,c0:-.42,c1:.8,ws:[.24,.76],doors:[[-.42,.62]]},
 art(A){const{x}=A;grad(x,[[0,'#24408f'],[.45,'#1c2f73'],[1,'#070c22']]);A.poly([[-1.7,.02],[.6,.05],[3.4,.3],[3.4,.4],[.6,.17],[-1.7,.14]],'#ffd23c');A.poly([[-1.7,.17],[.6,.2],[3.4,.43],[3.4,.45],[.6,.23],[-1.7,.2]],'#fff');for(let i=0;i<90;i++){x.fillStyle=`rgba(255,255,255,${R(.2,.9)})`;x.beginPath();x.arc(R(1024),R(300),R(.8,2.6),0,7);x.fill()}x.fillStyle='#ffe9a0';x.beginPath();x.arc(A.Z(-1.02),A.Y(.68),34,0,7);x.fill();x.fillStyle='#213b86';x.beginPath();x.arc(A.Z(-1.02)+(A.s?-13:13),A.Y(.68)-8,30,0,7);x.fill();
  A.glass([[-.3,.53],[.74,.53],[.42,.72],[-.3,.72]]);A.glass([[.27,.775],[.78,.76],[.78,1.02],[.27,1.02]]);A.poly([[.5,.76],[.53,.76],[.53,1.02],[.5,1.02]],'#d9dde6');A.line([[-.42,.05],[-.42,.74],[.72,.74],[.72,.05]]);A.line([[1.1,.5],[3.2,.5]]);A.line([[1,.76],[1,1]]);A.poly([[-.3,.42],[-.02,.42],[-.02,.45],[-.3,.45]],'#e6e9f0');A.text('Night',2,.68,60,'#fff','#070c22');A.text('Haul',2.35,.55,60,'#ffd23c','#070c22')},
 kit(K){const k=K.roof,n=K.nose,c='#e8ebf2';n.add(Box(1.06,1.15,.1),c,0,.82,3.44).add(Box(.92,1.02,.06),'#0b0c10',0,.82,3.49);for(let i=0;i<9;i++)n.add(Box(.035,1,.06),c,-.4+i*.1,.82,3.52);n.add(Box(2.5,.46,.12),c,0,.02,3.5).add(Box(.5,.2,.05),'#222',0,.02,3.57);both(s=>{n.add(Sph(.24,16,12),c,s*1.02,.86,3.2,0,0,0,1,1,1.1);n.L.add(Cyl(.18,.18,.05,18),'#fff6d8',s*1.02,.86,3.46,PI/2);n.L.add(Cyl(.05,.05,.05,10),'#ffa52a',s*1.02,.02,3.57,PI/2);
   k.tube([s*1.16,.5,-1.32],[s*1.16,2.1,-1.32],.15,'#c2c7d2',14).tube([s*1.16,2.1,-1.32],[s*1.16,3.5,-1.32],.105,c,14).tube([s*1.16,3.5,-1.32],[s*1.16,3.72,-1.5],.105,c,14);for(let i=0;i<5;i++)k.add(Tor(.155,.012,5,14),'#8a909e',s*1.16,.9+i*.25,-1.32,PI/2);
   K.cab.add(Cyl(.34,.34,1.35,20),c,s*1.12,-.05,-.62,PI/2).add(Tor(.345,.02,5,20),'#777',s*1.12,-.05,-.3).add(Tor(.345,.02,5,20),'#777',s*1.12,-.05,-.95);K.cab.add(Cyl(.07,.1,.7,12),c,s*.5,3.16,-.2,PI/2).add(Cone(.15,.22,14),c,s*.5,3.16,.2,-PI/2)});
  for(let i=0;i<5;i++)K.cab.L.add(Box(.13,.07,.1),'#ffa52a',-.6+i*.3,3.12,-.02);K.cab.add(Box(1.85,.05,.36),c,0,2.62,.52,.42);K.eng.add(Box(1.5,.12,1.9),'#25272d',0,.62,-2.35).add(Cyl(.5,.5,.12,20),'#3a3c44',0,.74,-2.3).add(Box(.16,.05,.5),'#111',0,.82,-2.55);both(s=>K.eng.L.add(Box(.3,.14,.05),'#ff2a1e',s*.55,.6,-3.32)&&K.eng.tube([s*.6,.62,-1.4],[s*.6,.62,-3.3],.08,'#16265c'))},
 go(){honk([233,277,349,415],1.3,.17);honk([116.5],1.3,.2)}}
,{name:'Boot Camp',act:'Bugle call',orn:'Roof rack',cap:'#4d5733',tail:['#5b6640','#39422a','#f0ead0','#22281a'],rim:'#2a2d24',rs:2,ch:'#2c2f28',shock:'#d98a24',suit:'#4d5733',max:24,acc:10.6,pitch:.95,col:'#5b6640',rough:.72,cc:0,
 o:{...AR,z0:-3.15,z1:3.12,W:[[-3.15,1.27],[2.9,1.27],[3.12,1.2]],belt:[[-3.15,1.22],[3.12,1.18]],top:[[-3.15,2.08],[-3.02,2.2],[.48,2.24],[.7,2.18],[1,1.42],[1.2,1.38],[2.95,1.33],[3.12,1.22]],xr:[[-3.15,1.16],[.7,1.16],[1.1,1.2],[3.12,1.14]],crown:.03,fl:.05,c0:-3,c1:.98,ws:[.72,1.02],doors:[[-1.5,-.35],[-.3,.85]]},
 art(A){const{x}=A;grad(x,[[0,'#6b7549'],[1,'#454e30']]);for(let i=0;i<46;i++){x.fillStyle=['#39422a','#8a7f55','#2a2f20','#6d5b38'][i%4];x.beginPath();const X=R(1024),y=R(512);for(let a=0;a<9;a++){const q=R(22,62);x.lineTo(X+Math.cos(a*.7)*q*1.5,y+Math.sin(a*.7)*q*.7)}x.closePath();x.fill()}
  for(const[a,b]of[[-2.9,-1.62],[-1.4,-.42],[-.22,.8]])A.glass([[a,.54],[b,.54],[b-(b>.5?.12:0),.71],[a,.71]]);A.glass([[.74,.775],[1,.765],[1,1.02],[.74,1.02]]);A.poly([[.72,.99],[1.02,.99],[1.02,1.02],[.72,1.02]],'#22281a');A.line([[-1.52,.72],[-1.52,.12]]);A.line([[-.36,.72],[-.36,.06],[.86,.06],[.92,.72]]);A.line([[1.15,.5],[3,.5]]);A.line([[1.15,.77],[1.15,1]]);for(const z of[-1.3,-.12])A.poly([[z,.44],[z+.26,.44],[z+.26,.465],[z,.465]],'#1a1d14');
  for(let i=0;i<12;i++)A.dot(-3+i*.36,.1);x.fillStyle='#f0ead0';x.beginPath();for(let i=0;i<10;i++){const a=i*PI/5-PI/2,q=i%2?13:33;x.lineTo(A.Z(.25)+Math.cos(a)*q,A.Y(.28)+Math.sin(a)*q*.8)}x.fill();x.beginPath();for(let i=0;i<10;i++){const a=i*PI/5,q=i%2?26:66;x.lineTo(A.Z(2.1)+Math.cos(a)*q,A.Y(1)+Math.sin(a)*q)}x.fill();A.text('Boot Camp',-2.05,.3,48,'#f0ead0','#22281a',0)},
 kit(K){const k=K.roof,d='#22241e';nose(K.nose,3.22,.68,1.05,{st:'rd',c:'#22281a',sl:'#5b6640',bars:'v'});K.nose.tube([-1.15,.05,3.42],[1.15,.05,3.42],.09,d).tube([-.7,.05,3.42],[-.7,1,3.4],.05,d).tube([.7,.05,3.42],[.7,1,3.4],.05,d).tube([-.7,1,3.4],[.7,1,3.4],.05,d);
  both(s=>{k.tube([s*1.02,2.42,-2.9],[s*1.02,2.42,.35],.035,d);for(let i=0;i<5;i++)k.tube([s*1.02,2.2,-2.8+i*.78],[s*1.02,2.42,-2.8+i*.78],.03,d)});for(let i=0;i<8;i++)k.tube([-1.02,2.42,-2.9+i*.464],[1.02,2.42,-2.9+i*.464],.026,d);
  for(let i=0;i<3;i++)k.add(Box(.2,.52,.42),['#5b6640','#8f2f22','#5b6640'][i],-.72+i*.26,2.72,-2.4).add(Box(.21,.06,.3),'#1a1d14',-.72+i*.26,2.98,-2.4);k.add(Box(.95,.36,.75),'#6d5b38',.35,2.64,-1.5).add(Box(.97,.05,.77),'#4a3d25',.35,2.72,-1.5).add(Cyl(.17,.17,1.6,12),'#8a7f55',0,2.6,-.75,0,0,PI/2);
  for(let i=0;i<5;i++)K.roof.L.add(Box(.26,.15,.06),'#fff6d8',-.7+i*.35,2.4,.6)&&k.add(Box(.3,.19,.1),d,-.7+i*.35,2.4,.54);k.tube([-1.36,1.2,1.5],[-1.36,2.5,.75],.06,d).add(Box(.14,.2,.14),d,-1.36,2.56,.78);
  K.tail.add(Tor(.42,.2,8,22),'#1c1b1e',.35,1.35,-3.35).add(Cyl(.3,.3,.16,16),'#4d5733',.35,1.35,-3.35,PI/2)},
 go(){[392,523,659,784,659,784].forEach((f,i)=>Snd.tone('sawtooth',[[0,f*.96],[.03,f]],.3,i==5?.5:.15,2600,[0,.17,.34,.51,.75,.92][i]))}}
,{name:'Live Wire',act:'Lightning strike',orn:'Hood scoop trim',cap:'#0a3f9e',tail:['#1260d8','#062562','#fff','#062562'],rim:'#dfe3ea',rs:1,ch:'#f4f5f8',shock:'#38c8ff',suit:'#f4f5f8',max:26.5,acc:11.6,pitch:1.04,col:'#1260d8',rough:.2,
 o:{...AR,z0:-3.55,z1:3.4,n:120,W:[[-3.55,1.12],[-3,1.26],[-2,1.33],[-.6,1.25],[1,1.24],[2.3,1.29],[3.1,1.2],[3.4,1.08]],belt:[[-3.55,1.02],[-1.8,1.12],[-.6,.98],[1,.98],[3.4,.88]],top:[[-3.55,1.08],[-3.4,1.16],[-2.15,1.18],[-1.02,1.68],[-.5,1.78],[.05,1.74],[1.02,1.08],[3.1,.99],[3.4,.86]],xr:[[-3.55,1.02],[-2.1,1.1],[-1,.9],[.05,.88],[1.05,1.08],[3.4,.96]],crown:.07,bulge:[1.2,3],fl:.14,c0:-1.35,c1:.95,ws:[.08,1],rw:[-2.05,-1.06],pil:'#0f55c4',doors:[[-.75,.82]]},
 art(A){const{x,Z,Y}=A;grad(x,[[0,'#2b86ff'],[.4,'#1260d8'],[1,'#04173f']]);const bolt=(z0,v0,z1,w,c)=>{x.fillStyle=c;const a=[],b=[],n=9;for(let i=0;i<=n;i++){const q=i/n,z=z0+(z1-z0)*q,v=v0+(i%2?.1:-.06)*(1-q*.5);a.push([z,v+w*(1-q)]);b.unshift([z+.06,v-w*(1-q)])}A.poly(a.concat(b),c)};bolt(3.3,.27,-3.2,.085,'#7fe0ff');bolt(3.3,.27,-3.2,.045,'#fff');bolt(2.2,.36,-1.6,.03,'#bdf1ff');
  A.poly([[-3.6,.88],[3.5,.88],[3.5,.95],[-3.6,.95]],'#fff');cab(A,this.o);A.line([[-2.3,.5],[-2.3,.8]]);A.poly([[-.95,.6],[-.9,.6],[-.88,.7],[-.95,.7]],'#0f55c4');A.text('Live Wire',-.05,.27,52,'#fff','#04173f')},
 kit(K){const n=K.nose;nose(n,3.5,.52,1.1,{st:'quad',c:'#08090c',sl:'#3a3f4c'});n.add(Box(2.15,.12,.12),'#e8ebf2',0,.2,3.52);blower(K.eng,1.08,1.9);K.wing.add(Box(2.5,.06,.6),'#f4f5f8',0,1.75,-3.2,.1);both(s=>K.wing.add(Box(.06,.62,.5),'#0f55c4',s*1.0,1.44,-3.2).add(Box(.05,.3,.75),'#f4f5f8',s*1.26,1.78,-3.2));both(s=>K.roof.add(Box(.05,.05,1.7),'#e8ebf2',s*.52,1.2,1.9).add(Cyl(.03,.03,.12,8),'#e8ebf2',s*.9,1.07,2.95))},
 go(){for(let i=0;i<7;i++)Snd.noise(.5,.07,R(2500,6000),R(400,1200),.7);Snd.play('firework',.5,1.35);Snd.tone('sawtooth',[[0,90],[.06,1300],[.12,70],[.5,55]],.3,.6,4200);P.boost=.5}}
,{name:'Rust Bucket',act:'Ahooga',orn:'Milk cans',cap:'#6b3a22',tail:['#7b4a2c','#3f2413','#f3e2b8','#24140a'],rim:'#8b2a1c',rs:3,ch:'#5d6068',shock:'#6d7178',suit:'#3b5c86',max:23,acc:10.2,pitch:.8,col:'#8a5230',rough:.86,cc:0,
 o:{...AR,z0:-3.05,z1:2.95,W:[[-3.05,1.14],[-1.3,1.14],[-1.15,1.02],[.5,1],[.75,.74],[2.95,.6]],belt:[[-3.05,.98],[-1.2,1],[-1.1,1.2],[.5,1.2],[2.95,1.14]],top:[[-3.05,1.02],[-1.2,1.04],[-1.12,1.3],[-1.02,1.9],[-.78,2.16],[-.2,2.26],[.12,2.2],[.32,2.05],[.5,1.5],[.7,1.46],[2.75,1.36],[2.95,1.24]],xr:[[-3.05,1.08],[-1.15,1.02],[-1,.84],[.3,.82],[.6,.56],[2.95,.44]],bed:[-2.95,-1.24],crown:.14,fl:.62,c0:-1.12,c1:.52,ws:[.3,.54],rw:[-1.12,-.98],pil:'#5a3420',doors:[[-.85,.42]]},
 art(A){const{x,Z,Y}=A;grad(x,[[0,'#5f7f80'],[.5,'#4d6a6c'],[1,'#33474a']]);for(let i=0;i<420;i++){const y=R()**.6*512;x.fillStyle=['#7a4022','#8f5328','#5e2f18','#a3652f','#6b3a1e'][i%5]+['55','88','bb'][R(3)|0];x.beginPath();x.ellipse(R(1024),y,R(3,34),R(2,17),R(3),0,7);x.fill()}for(let i=0;i<60;i++){const X=R(1024),y=R(120,400);x.strokeStyle='#5e2f1866';x.lineWidth=R(1,4);x.beginPath();x.moveTo(X,y);x.lineTo(X+R(-4,4),y+R(20,90));x.stroke()}
  A.poly([[-3.1,.1],[-1.25,.1],[-1.25,.5],[-3.1,.5]],'#7a5836');for(let i=0;i<6;i++)A.line([[-3.1,.12+i*.07],[-1.25,.12+i*.07]],'#2c1a0c',3);for(let i=0;i<70;i++){x.strokeStyle=`rgba(${R()<.5?'60,38,18':'150,112,70'},.35)`;x.lineWidth=1.3;const y=Y(R(.1,.5)),X=Z(R(-3.05,-1.7));x.beginPath();x.moveTo(X,y);x.lineTo(X+R(20,70),y);x.stroke()}
  A.glass([[-.78,.55],[.34,.55],[.2,.71],[-.7,.71]]);A.glass([[.32,.78],[.53,.77],[.53,1.02],[.32,1.02]]);A.glass([[-1.12,.8],[-1,.8],[-1,1.02],[-1.12,1.02]]);A.poly([[-3,.775],[-1.2,.775],[-1.2,1.01],[-3,1.01]],'#3b2813');A.line([[-.88,.72],[-.88,.05],[.42,.05],[.44,.72]]);for(let i=0;i<9;i++)A.line([[1+i*.17,.3],[1.06+i*.17,.46]],'#0008',4);A.line([[.75,.55],[2.9,.55]]);A.text('Rust',-.22,.38,46,'#f3e2b8','#24140a',0);A.text('Bucket',-.22,.24,46,'#f3e2b8','#24140a',0)},
 kit(K){const n=K.nose,c='#b9bcc4';n.add(Box(.86,1.12,.1),c,0,.68,3.02).add(Box(.72,.98,.06),'#0d0c0b',0,.66,3.07);for(let i=0;i<9;i++)n.add(Box(.022,.96,.05),c,-.32+i*.08,.66,3.1);n.add(Tor(.36,.05,6,16,PI),c,0,1.22,3.03).add(Cone(.05,.2,8),c,0,1.68,3.03);n.tube([-1.2,.3,2.95],[1.2,.3,2.95],.05,'#5a3420');both(s=>{n.add(Sph(.25,18,14),c,s*.78,.95,2.86,0,0,0,1,1,.95).tube([s*.78,.75,2.86],[s*.78,.3,2.92],.04,c);n.L.add(Cyl(.2,.2,.04,18),'#ffe9b0',s*.78,.95,3.08,PI/2)});blower(K.eng,1.5,1.55);
  [[-.5,-2.5],[.05,-2.55],[.55,-2.4],[-.3,-1.85],[.35,-1.8]].forEach(([x,z],i)=>K.roof.add(Cyl(.23,.23,.62,16),'#a7abb5',x,.98,z).add(Cyl(.13,.22,.2,16),'#a7abb5',x,1.38,z).add(Cyl(.15,.15,.09,16),'#c3c7d0',x,1.52,z).add(Tor(.235,.018,5,16),'#767a84',x,1.18,z,PI/2));K.cab.add(Box(.9,.05,.3),'#5a3420',0,2.2,.44,.3)},
 go(){for(const t of[0,.75])Snd.tone('sawtooth',[[0,160],[.18,560],[.34,540],[.52,170]],.42,.56,1900,t);for(let i=0;i<4;i++)setTimeout(()=>Snd.play('backfire',.35,.8+R()*.3),i*260+200)}}
];
const tmpV=V(0,0,0);function assemble(t){const g=t.g=new T.Group();t.o.pil??=t.col;t.g.add(chassis(t.ch,t.o,t.suit));t.body=new T.Group();t.body.position.y=BASE;
 const map=sheet(t.o,t.cap,A=>{t.art(A);shade(A);decals(A,-.62,.075,[['Muddog Oil','#fff','#111'],['Big Lug','#ffd21a','#111'],['Clodhopper','#c8141c','#fff']]);grime(A,1)},SZ,t.rough??.3,t.mt??.12);const skin=new T.MeshPhysicalMaterial({map,roughnessMap:map.surf,metalnessMap:map.surf,bumpMap:map.surf,bumpScale:2.2,metalness:1,roughness:1,clearcoat:t.cc??.7,clearcoatRoughnessMap:map.surf,clearcoatRoughness:.35,envMapIntensity:1.05,side:T.DoubleSide});
 // cut the fibreglass into the panels that can come off
 const G0=loft(t.o),gp=G0.attributes.position,gu=G0.attributes.uv,ix=G0.index.array,o=t.o,cutZ=o.ws[1]+.12,sets={hood:[],fl:[],fr:[],nose:[],bed:[],cab:[]};
 for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],z=(gp.getZ(a)+gp.getZ(b)+gp.getZ(c))/3,x=gp.getX(a)+gp.getX(b)+gp.getX(c),v=((gu.getY(a)+gu.getY(b)+gu.getY(c))/3%.5)/.499;sets[z>o.z1-.12?'nose':z>cutZ?(v>.6?'hood':x>0?'fl':'fr'):o.bed&&z<o.c0-.08?'bed':'cab'].push(a,b,c)}
 const part=(key,label,weak)=>{const p={key,label,weak,g:new T.Group(),dmg:0,off:false,lo:V(9,9,9),hi:V(-9,-9,-9)};if(sets[key]?.length){const g=new T.BufferGeometry();for(const n in G0.attributes)g.setAttribute(n,G0.attributes[n]);g.setIndex(sets[key]);for(const i of sets[key]){tmpV.fromBufferAttribute(gp,i);p.lo.min(tmpV);p.hi.max(tmpV)}g.boundingSphere=new T.Sphere(V(0,1,0),5);const m=new T.Mesh(g,skin);m.castShadow=true;p.g.add(m)}t.body.add(p.g);t.parts.push(p);return p};
 const grow=(p,g)=>{g.computeBoundingBox();p.lo.min(g.boundingBox.min);p.hi.max(g.boundingBox.max)};
 t.parts=[];const Q={hood:part('hood','Hood',1),nose:part('nose','Front end',.5),fl:part('fl','Fender',.55),fr:part('fr','Fender',.55),roof:part('roof',t.orn,1),wing:part('wing','Wing',1.1),tail:part('tail','Tailgate',.75),bed:part('bed','Truck bed',.32),cab:part('cab','Shell',0)};
 const K={};for(const n of['nose','roof','wing','tail','eng','fl','fr','bed','cab','hood'])K[n]=new Kit(1);t.kit(K);const k=K.tail;
 // black flares round the wheel cut-outs, wipers and hood pins
 {const skinX=(z,q)=>{let fl=0;for(const c of o.arch)fl=Math.max(fl,Math.exp(-(((z-c)/(o.ra*.95))**4)));return ip(o.W,z)*(1-.09*(1-q)**2)+(o.fl||0)*fl*Math.sin(Math.min(1,q*1.15)*PI)**.6};
  const a0=Math.asin(-o.ay/o.ra);both(e=>{for(const z of o.arch){const w=z>0?(e>0?K.fl:K.fr):o.bed?K.bed:K.cab;let b=null;for(let i=0;i<=16;i++){const a=a0+(PI-2*a0)*i/16,Z=z+Math.cos(a)*o.ra,Y=o.ay+Math.sin(a)*o.ra;if(Z<o.z0+.02||Z>o.z1){b=null;continue}const q=[e*(skinX(Z,Math.max(.02,Y/ip(o.belt,Z)))+.005),Math.max(.01,Y),Z];if(b)w.tube(b,q,.042,'#141416',6);b=q}}});const wz=o.ws[1]+.02,wy=ip(o.top,wz)+(o.crown||.07)+.03;for(const e of[-.5,.12])K.cab.tube([e,wy,wz+.03],[e+.5,wy+.26,wz-.2],.014,'#0c0c0e',5);both(e=>K.hood.add(Cyl(.035,.035,.05,8),'#dfe2ea',e*ip(o.xr,o.z1-.4)*.8,ip(o.top,o.z1-.4)+.05,o.z1-.4))}
 // painted tailgate: the side the driver sees most
 {const c=document.createElement('canvas');c.width=512;c.height=200;const x=c.getContext('2d'),[a,b,n,e]=t.tail,g=x.createLinearGradient(0,0,0,200);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,512,200);
  t.ta?.(x);
  x.strokeStyle='#0008';x.lineWidth=4;x.strokeRect(62,16,388,150);x.fillStyle='#d3121a';for(const X of[10,466]){x.fillRect(X,34,36,82);x.fillStyle='#ffb0a0';x.fillRect(X+6,42,24,8);x.fillStyle='#fff3e0';x.fillRect(X,118,36,20);x.fillStyle='#d3121a'}
  x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';let z=74;do x.font=`${z-=2}px "Bowlby One",Impact,sans-serif`;while(x.measureText(t.name).width>355);x.lineWidth=14;x.strokeStyle=e;x.strokeText(t.name,256,92);x.fillStyle=n;x.fillText(t.name,256,92);
  for(let i=0;i<160;i++){x.fillStyle=`rgba(125,70,32,${R(.2,.6)})`;x.beginPath();x.arc(R(512),200-R()*R()*150,R(1,5),0,7);x.fill()}
  const T_=new T.CanvasTexture(c);T_.colorSpace=T.SRGBColorSpace;T_.anisotropy=8;const w=ip(t.o.W,t.o.z0)*2,h=Math.min(1.05,ip(t.o.belt,t.o.z0))*.94,m=new T.Mesh(new T.PlaneGeometry(w*.98,h),new T.MeshStandardMaterial({map:T_,metalness:.1,roughness:.35}));m.rotation.y=PI;m.position.set(0,h/2+.04,t.o.z0-.02);Q.tail.g.add(m);
  if(t.rearGlass)k.add(Box(1.5,.75,.04),'#121a26',0,1.7,t.o.z0-.01);k.tube([-.95,-.02,t.o.z0-.12],[.95,-.02,t.o.z0-.12],.07,'#d5d8e0')}
 const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});for(const n in K){if(K[n].p.length){const m=K[n].mesh(metal);n=='eng'?t.body.add(m):(Q[n].g.add(m),grow(Q[n],m.geometry))}if(K[n].X.p.length){const m=K[n].X.mesh(shiny);n=='eng'?t.body.add(m):(Q[n].g.add(m),grow(Q[n],m.geometry))}if(K[n].L.p.length){const l=K[n].L.mesh(glow);l.castShadow=false;(Q[n]?.g||t.body).add(l)}}
 t.parts=t.parts.filter(p=>p.g.children.length);for(const p of t.parts){p.c=p.lo.clone().add(p.hi).multiplyScalar(.5);p.h=p.hi.clone().sub(p.lo).multiplyScalar(.5)}t.wear=0;g.add(t.body);const wg=wheelGeo(t.rim,t.rs),sm=new T.MeshStandardMaterial({color:t.shock,metalness:.5,roughness:.35});
 const tyre=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.72,envMapIntensity:.7,side:T.DoubleSide});
 t.ax=[1,-1].map(z=>{const a=new T.Group();a.add(axle(z));g.add(a);a.w=[1,-1].map(s=>{const h=new T.Group(),m=new T.Mesh(wg,tyre);m.castShadow=true;h.add(m);h.position.x=s*LX;h.m=m;a.add(h);return h});
  a.sh=[];both(s=>both(d=>{const A=bar(sm,.115),B=bar(chrome,.055);g.add(A,B);a.sh.push([s,d,A,B])}));a.lk=[];both(s=>{const A=bar(dk,.06),B=bar(dk,.05);g.add(A,B);a.lk.push([s,A,B])});a.ds=bar(dk,.08);g.add(a.ds);return a});return t}
function scrapTruck(t){t.g?.traverse(m=>{if(!m.isMesh)return;m.geometry!=barG&&m.geometry.dispose();for(const n of['map','roughnessMap'])m.material[n]?.dispose();if(m.material!=metal&&m.material!=shiny&&m.material!=chrome&&m.material!=dk)m.material.dispose()});t.g=t.parts=null}

/* --- junk cars and bus: real dents, each tyre pushes the metal down where it rolls --- */
const CO={z0:-2.8,z1:2.8,n:34,m:[4,4,4],arch:[-1.75,1.7],ra:.56,ay:0,W:[[-2.8,.98],[-2.3,1.1],[2.2,1.1],[2.8,.94]],belt:.82,top:[[-2.8,.8],[-2.7,.88],[-1.75,.93],[-1.05,1.5],[-.6,1.58],[.35,1.55],[1.2,.95],[2.6,.8],[2.8,.66]],xr:[[-1.7,1],[-1,.84],[.35,.82],[1.2,1],[2.8,.85]],bed:null,fl:.04,c0:-1.45,c1:1,ws:[.4,1.15],rw:[-1.65,-1.05],split:-.3,pil:'#ddd',doors:[[-1.3,-.32],[-.3,.85]]};
const BO={z0:-6.2,z1:6.2,n:60,m:[4,5,5],arch:[-3.7,3.9],ra:.8,ay:0,W:[[-6.2,1.45],[5.8,1.45],[6.2,1.35]],belt:1.6,top:[[-6.2,2.85],[-5.9,3],[4,3],[4.6,2.9],[5,1.8],[6.2,1.5]],xr:1.3,crown:.16,fl:.03,doors:[]};
const CA={z0:-3.7,z1:3.7,n:40,m:[4,5,5],arch:[-.8],ra:.62,ay:0,W:[[-3.7,1.3],[3.2,1.34],[3.7,1.2]],belt:1.25,top:[[-3.7,2.3],[-3.45,2.55],[3.1,2.6],[3.5,2.4],[3.7,1.7]],xr:1.18,crown:.12,doors:[]};
const HB={z0:-2.2,z1:2.15,n:30,m:[4,4,4],arch:[-1.38,1.32],ra:.54,ay:0,W:[[-2.2,.96],[-1.8,1.04],[1.7,1.04],[2.15,.9]],belt:.88,top:[[-2.2,1.05],[-2.02,1.3],[-1.55,1.62],[.2,1.64],[1.02,1.05],[1.98,.92],[2.15,.74]],xr:[[-2.2,.86],[-1.5,.82],[.2,.8],[1.05,.95],[2.15,.8]],fl:.04,c0:-1.75,c1:.86,ws:[.24,1],rw:[-2.12,-1.6],split:-.55,pil:'#ddd',doors:[[-.5,.72]]};
const PU={z0:-3,z1:2.85,n:36,m:[4,4,4],arch:[-1.95,1.78],ra:.62,ay:0,W:[[-3,1.08],[2.3,1.12],[2.85,.98]],belt:1,top:[[-3,1.02],[-.72,1.04],[-.6,1.6],[-.38,1.82],[.38,1.8],[1.05,1.15],[2.65,1.05],[2.85,.88]],xr:[[-3,1.02],[-.7,1.02],[-.5,.86],[.4,.84],[1.1,1.03],[2.85,.86]],bed:[-2.9,-.78],fl:.05,c0:-.66,c1:.92,ws:[.42,1.04],rw:[-.7,-.42],doors:[[-.5,.8]]};
const SV={z0:-2.7,z1:2.65,n:34,m:[4,5,4],arch:[-1.7,1.62],ra:.66,ay:0,W:[[-2.7,1.1],[2.1,1.14],[2.65,1]],belt:1.08,top:[[-2.7,1.7],[-2.5,1.98],[.25,2.02],[1,1.28],[2.45,1.16],[2.65,.96]],xr:[[-2.7,.96],[.2,.94],[1.05,1.04],[2.65,.88]],fl:.05,c0:-2.4,c1:.9,ws:[.3,.98],rw:[-2.68,-2.52],split:-.5,pil:'#ddd',doors:[[-1.45,-.52],[-.46,.76]]};
const VN={z0:-3.1,z1:2.85,n:36,m:[4,5,5],arch:[-1.95,1.85],ra:.6,ay:0,W:[[-3.1,1.12],[2.2,1.16],[2.85,1]],belt:1.2,top:[[-3.1,2.3],[-2.95,2.5],[.95,2.52],[1.35,2.3],[1.95,1.42],[2.65,1.18],[2.85,.95]],xr:[[-3.1,1.04],[1.2,1.02],[1.95,1.02],[2.85,.84]],crown:.08,fl:.03,c0:.5,c1:1.75,ws:[1.42,1.92],doors:[[.55,1.6]]};
const WG={...CO,top:[[-2.8,1.2],[-2.62,1.48],[-2.3,1.56],[.35,1.55],[1.2,.95],[2.6,.8],[2.8,.66]],xr:[[-2.8,.88],[.35,.82],[1.2,1],[2.8,.85]],c0:-2.5,rw:[-2.8,-2.4],split:-1.4};
const rusty=(A,n=60)=>{const{x,y}=A;for(let i=0;i<n;i++){const X=R(1024),Yy=R(1)**.4*512,a=R(3,26),b=R(2,12),q=R(3);x.fillStyle=`rgba(${104+R(40)|0},${52+R(22)|0},22,${R(.2,.75)})`;x.beginPath();x.ellipse(X,Yy,a,b,q,0,7);x.fill();y.fillStyle='rgb(120,235,0)';y.beginPath();y.ellipse(X,Yy,a,b,q,0,7);y.fill()}for(let i=0;i<14;i++){x.strokeStyle='#ffffff40';x.lineWidth=1.4;const X=R(1024),Yy=R(80,420);x.beginPath();x.moveTo(X,Yy);x.lineTo(X+R(20,90),Yy+R(-8,8));x.stroke()}};
const plain=(o,extra)=>sheet(o,'#dcdcdc',A=>{A.x.fillStyle='#ececec';A.x.fillRect(0,0,1024,512);extra?.(A);cab(A,o);shade(A);rusty(A);grime(A)},768,.42,.25);
const aMap=sheet(CA,'#ece6d6',A=>{const{x,Y}=A;x.fillStyle='#ece6d6';x.fillRect(0,0,1024,512);for(let v=0;v<17;v++)A.line([[-3.8,v*.06],[3.8,v*.06]],'#0002',1.5);A.poly([[-3.7,.2],[3.7,.2],[3.7,.3],[-3.7,.3]],'#d9722b');A.poly([[-3.7,.32],[3.7,.32],[3.7,.36],[-3.7,.36]],'#6b3b1f');for(const z of[-3,1.7])A.glass([[z,.42],[z+1.4,.42],[z+1.4,.68],[z,.68]]);A.line([[-.6,.04],[-.6,.7],[.5,.7],[.5,.04]],'#555',4);A.glass([[-.3,.52],[.2,.52],[.2,.65],[-.3,.65]]);shade(A);rusty(A,26);grime(A)},768,.5,.1);
const bMap=sheet(BO,'#eef0f2',A=>{const{x}=A;x.fillStyle='#eef0f2';x.fillRect(0,0,1024,512);A.poly([[-6.3,.05],[6.3,.05],[6.3,.28],[-6.3,.28]],'#1f6fae');A.poly([[-6.3,.3],[6.3,.3],[6.3,.34],[-6.3,.34]],'#e0462e');for(let i=0;i<9;i++){const z=-5.8+i*1.12;A.glass([[z,.53],[z+1.02,.53],[z+1.02,.72],[z,.72]])}A.glass([[4.65,.77],[5,.77],[5,1.02],[4.65,1.02]]);A.line([[3.2,.05],[3.2,.72],[4.4,.72],[4.4,.05]]);A.text('City Lines',-1.3,.42,34,'#1f6fae','#eef0f2',0);shade(A);rusty(A,30);grime(A)},768,.4,.2);
const vMap=plain(VN,A=>{A.poly([[-3.1,.28],[.4,.28],[.4,.34],[-3.1,.34]],'#c23a2e');A.text('Quick Parcel',-1.4,.52,46,'#c23a2e','#ececec',0);A.line([[-1.6,.05],[-1.6,.73]])});
// kind: shape, ride height, half width, wheel radius, paint sheet, name when flattened
const KINDS={sedan:[CO,.3,1.1,.44,plain(CO)],hatch:[HB,.28,1.04,.42,plain(HB)],wagon:[WG,.3,1.1,.44,plain(WG)],pickup:[PU,.42,1.12,.52,plain(PU)],suv:[SV,.42,1.14,.54,plain(SV)],van:[VN,.38,1.16,.5,vMap,'Van smash'],camper:[CA,.45,1.34,.46,aMap,'Camper crusher'],bus:[BO,.42,1.45,.62,bMap,'Bus buster']};
const addW=(k,zs,x,r)=>{zs.forEach(z=>both(s=>k.add(Cyl(r,r,.3,18),'#17161a',s*x,r-.03,z,0,0,PI/2).add(Cyl(r*.55,r*.55,.36,12),'#8b8e96',s*x,r-.03,z,0,0,PI/2)));return k};
const cars=[],GX=5,GZ=13;function car(x,z,yaw,kind,c='#fff'){const[o,y0,hw,wr,map,nm]=KINDS[kind],geo=loft(o),m=new T.Mesh(geo,new T.MeshStandardMaterial({map,color:c,roughnessMap:map.surf,metalnessMap:map.surf,bumpMap:map.surf,bumpScale:2,metalness:1,roughness:1,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;m.position.y=y0;
 const g=new T.Group(),k=addW(new Kit(),o.arch,hw-.13,wr),L=o.z1,yl=ip(o.belt,L)*.62;both(s=>k.add(Box(.34,.17,.06),'#e8e4d2',s*hw*.62,yl+y0,L+.01).add(Box(.3,.16,.05),'#8f1216',s*hw*.66,yl+y0+.05,o.z0-.02));k.add(Box(hw*1.75,.17,.12),'#2b2c30',0,y0+.1,L+.04).add(Box(hw*1.75,.17,.12),'#2b2c30',0,y0+.12,o.z0-.04).add(Box(hw*.8,.13,.05),'#15161a',0,yl+y0,L+.02);
 g.add(m,k.mesh(rubber));g.position.set(x,terr(x,z),z);g.rotation.y=yaw;S.add(g);
 cars.push({m,o,y0,nm,big:kind=='bus'||kind=='camper'||kind=='van'?kind:0,col:c=='#fff'?'#dfe3e8':c,x,z,c:Math.cos(yaw),s:Math.sin(yaw),L,W:hw,r:new Float32Array(GX*GZ).fill(1),base:geo.attributes.position.array.slice(),back:0,hitT:-9,dirty:0,hits:0})}
const ratio=(c,lx,lz)=>{const a=cl((lx/c.W+1)/2)*(GX-1),b=cl((lz/c.L+1)/2)*(GZ-1),i=Math.min(GX-2,a|0),j=Math.min(GZ-2,b|0),u=a-i,v=b-j,q=c.r,k=j*GX+i;return(q[k]*(1-u)+q[k+1]*u)*(1-v)+(q[k+GX]*(1-u)+q[k+GX+1]*u)*v};
function dent(c){const p=c.m.geometry.attributes.position,b=c.base;for(let i=0;i<p.count;i++){const x=b[i*3],y=b[i*3+1],z=b[i*3+2],r=ratio(c,x,z),d=1-r,n=Math.sin(x*9+z*7.3)*Math.cos(z*11-x*5);p.array[i*3]=x*(1+d*.16)+n*d*.1;p.array[i*3+1]=(y+c.y0)*r-c.y0*r+n*d*.16*(y>.3?1:0);p.array[i*3+2]=z+n*d*.12}p.needsUpdate=true;c.m.geometry.computeVertexNormals();c.dirty=0}
// real-world colours: mostly silver, white, black and faded blues and reds
const CC=['#8e1f26','#b9bec6','#2c4a73','#e6e6e2','#3a3c42','#6b7d5a','#c9b48a','#5b2f3c','#4f7f9c','#b5662a'];
['sedan','suv','hatch','pickup','wagon','sedan','suv','hatch'].forEach((k,i)=>car(-10.5+i*3,-47,i%2?PI:0,k,CC[i])); // crush line
car(-7.2,47,0,'pickup',CC[4]);car(-4,47,0,'van');car(-.6,47,0,'bus');car(2.9,47,0,'camper');car(6.2,47,PI,'sedan',CC[8]);  // bus jump
let onCar=null,oX=0,oZ=0;
const ground=(x,z)=>{const h=terr(x,z);let e=0;onCar=null;for(const c of cars){const dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz>58)continue;const lz=dx*c.s+dz*c.c,lx=dx*c.c-dz*c.s,u=Math.abs(lz),v=Math.abs(lx);if(u>c.L+.95||v>c.W+.95)continue;
 const k=(ip(c.o.top,lz)+c.y0+.05)*ratio(c,lx,lz)*cl((c.L+.95-u)/1.15)*cl((c.W+.95-v)/1.15);if(k>e){e=k;onCar=c;oX=lx;oZ=lz}}return h+e};
const things=[];function thing(kind,x,z,y=0){let m,r=.8,k=new Kit();
 if(kind=='pot'){k.add(Box(1.5,2.7,1.5),'#2f9fe0',0,1.35,0).add(Box(1.62,.2,1.62),'#fff',0,2.75,0).add(Box(1.1,2.1,.06),'#1c7ab5',0,1.2,.76).add(Box(.3,.12,.08),'#fff',.3,1.3,.8);both(s=>k.add(Box(.05,.3,.9),'#14557f',s*.76,2.3,0));m=k.mesh();r=1}
 else if(kind=='bar'){k.add(Cyl(.62,.62,1.5,14),'#ff6a1a',0,.75,0);for(const h of[.35,1.1])k.add(Cyl(.65,.65,.22,14),'#fff',0,h,0);m=k.mesh();r=.7}
 else{const g=Sph(2.5,24,16).toNonIndexed(),c=[],p=g.attributes.position;for(let i=0;i<p.count;i+=3){const a=Math.atan2(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2),p.getX(i)+p.getX(i+1)+p.getX(i+2)),q=new T.Color(['#ff4b2b','#fff','#22a7e0','#fff','#ffc91f','#fff'][Math.floor((a+PI)/(2*PI)*5.999)]);for(let j=0;j<3;j++)c.push(q.r,q.g,q.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));m=new T.Mesh(g,paint);m.castShadow=true;r=2.5;y=2.5}
 m.position.set(x,y,z);S.add(m);things.push({kind,m,r,x,z,y,v:V(0,0,0),w:V(0,0,0),t:0,live:0})}
// things to smash stay out of the lanes, up against the end walls; the beach balls float between lanes
for(let i=0;i<4;i++)thing('pot',87,-4+i*2.7);for(let i=0;i<3;i++)thing('bar',-87,-1.5+i*1.5);thing('bar',-87,-.75,1.5);thing('bar',-87,.75,1.5);thing('bar',-87,0,3);
thing('ball',26,12.5);thing('ball',-26,-12.5);
// what the ramps are built from: half-buried tyres on the 8-packs, shipping containers behind the backflip walls
for(const m of hills){if(m.kind=='pack'){const k=new Kit();for(const u of PACK)for(const v of[-3.6,-1.2,1.2,3.6]){const x=m.x+u*m.s+v*m.c,z=m.z+u*m.c-v*m.s,y=(bare=true,terr(x,z))-.6;bare=false;k.add(Tor(.72,.36,8,20),'#201f22',x,y,z,0,m.a+PI/2,0).add(Cyl(.5,.5,.5,14),'#0f0f11',x,y,z,PI/2,0,m.a+PI/2);for(let i=0;i<14;i++){const a=i/14*2*PI;k.add(Box(.16,.12,.74),'#38322f',x+Math.cos(a)*1.06*m.s,y+Math.sin(a)*1.06,z+Math.cos(a)*1.06*m.c,0,m.a+PI/2,a+PI/2)}}const o=k.mesh(rubber);o.receiveShadow=true;S.add(o)}
 if(m.kind=='wall'){const g=new T.Group(),k=new Kit(),L=6.35,D=m.f,H=m.H+.06;[['#c8481c','#a93a14'],['#1f6fae','#17598e']].forEach(([a,b],i)=>{const X=(i?1:-1)*L/2;k.add(Box(L-.08,H,D),a,X,H/2,D/2);for(let j=0;j<15;j++)for(const z of[0,D])k.add(Box(.2,H-.5,.1),b,X-L/2+.35+j*(L-.7)/14,H/2,z);for(const sx of[-1,1])for(const z of[.1,D-.1])k.add(Box(.2,H+.02,.24),'#3a3c44',X+sx*(L/2-.12),H/2,z);for(const y of[.12,H-.1])for(const z of[.02,D-.02])k.add(Box(L-.1,.22,.16),'#3a3c44',X,y,z);k.add(Box(.08,H-.6,.9),b,X+(i?1:-1)*L/2,H/2,D*.28).add(Box(.08,H-.6,.9),b,X+(i?1:-1)*L/2,H/2,D*.72)});k.add(Box(9.8,.14,.3),'#d5d8e0',0,H+.02,.1);const o=k.mesh(new T.MeshStandardMaterial({vertexColors:true,metalness:.3,roughness:.55}));o.receiveShadow=true;g.add(o);g.position.set(m.x,0,m.z);g.rotation.y=m.a;S.add(g)}}
/* --- ring of fire: a scorched steel hoop on trusses, wrapped in burning tongues that lick upward, with embers, smoke and light on the dirt --- */
const hoop=V(0,8.9,0),fire={t:{value:0},blow:{value:0},hot:{value:1}};
{const m=new T.Mesh(Tor(5,.17,8,56),new T.MeshStandardMaterial({color:'#2b2320',emissive:'#ff3c00',emissiveIntensity:.22,roughness:.8,metalness:.6}));m.rotation.y=PI/2;m.position.copy(hoop);S.add(m);
 const k=new Kit();both(s=>{for(const[a,b]of[[-.28,-.28],[-.28,.28],[.28,-.28],[.28,.28]])k.add(Cyl(.06,.06,9.4,6),'#34363d',a,5.1,s*5.75+b);for(let y=1;y<9.6;y+=.9)for(const a of[-.28,.28]){k.add(Box(.05,.05,.8),'#4a4d56',a,y,s*5.75,(y/.9|0)%2?.85:-.85);k.add(Box(.8,.05,.05),'#4a4d56',0,y,s*5.75+a,0,0,(y/.9|0)%2?.85:-.85)}k.add(Box(.9,.14,.9),'#26272c',0,9.75,s*5.75).add(Box(.16,.16,.9),'#26272c',0,8.9,s*5.35)});S.add(k.mesh(matte));
 const N=54,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(N*4);for(let i=0;i<N;i++)a.set([i/N*2*PI+R(-.05,.05),R(0,40),R(.75,1.25),R(-.14,.14)],i*4);g.setAttribute('q',new T.InstancedBufferAttribute(a,4));g.instanceCount=N;
 // each tongue is a card that turns to face the camera but stays upright; noise eats its edges as it climbs
 const fm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{...fire,c:{value:hoop}},
  vertexShader:`attribute vec4 q;uniform float t,blow,hot;uniform vec3 c;varying vec2 u;varying vec3 k;void main(){float a=q.x,top=max(0.,cos(a));vec3 b=c+vec3(q.w,cos(a)*5.,sin(a)*5.);float n=sin(t*7.+q.y*9.)*.5+sin(t*11.3+q.y*5.)*.5;
   float h=(2.1+1.5*top+.55*n)*q.z*hot,w=(1.5+.25*n)*mix(1.,1.15,hot-1.);u=vec2(position.x*2.,position.y);k=vec3(q.y,q.z,top);vec3 v=normalize(cameraPosition-b);vec3 s=normalize(cross(vec3(0.,1.,0.),v)+1e-4);
   float y=position.y;vec3 p=b+s*position.x*w+vec3(0.,y*h-.28,0.);p+=(vec3(.3*sin(t*2.1+a*2.),0.,.25*sin(t*3.+a*3.))+vec3(blow,0.,0.))*y*y;p+=v*.25;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float t;varying vec2 u;varying vec3 k;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
   void main(){float y=u.y,T=mod(t,200.);vec2 p=vec2(u.x*1.5+k.x*7.,y*2.6-T*(2.6+k.y));float n=ns(p)*.65+ns(p*2.3+3.)*.35;float x=u.x+(n-.5)*1.1*y;float w=mix(.62,.05,pow(y,.85))*smoothstep(-.02,.12,y);float d=1.-smoothstep(w*.25,w+.12,abs(x));float e=d*smoothstep(1.02,.35,y+n*.42);if(e<.02)discard;
   vec3 c=mix(vec3(.75,.07,.0),vec3(1.,.36,.03),smoothstep(.08,.45,e));c=mix(c,vec3(1.,.74,.22),smoothstep(.45,.8,e*(1.15-y*.5)));c=mix(c,vec3(1.,.95,.72),smoothstep(.82,1.,e*(1.2-y*.7)));gl_FragColor=vec4(c*e*.92,e*.6);}`});
 const f=new T.Mesh(g,fm);f.frustumCulled=false;f.renderOrder=3;S.add(f)}
const fireL=new T.PointLight('#ff7a22',0,34,1.6);fireL.position.set(0,8.4,0);S.add(fireL);

/* --- particles --- */
const NP=800,pp=new Float32Array(NP*3),pc=new Float32Array(NP*4),ps=new Float32Array(NP),pd=Array.from({length:NP},()=>({l:0}));let pi=0;
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('col',new T.BufferAttribute(pc,4));pg.setAttribute('size',new T.BufferAttribute(ps,1));const pk=new Float32Array(NP*2);pg.setAttribute('kd',new T.BufferAttribute(pk,2));const pufT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<70;i++){const a=R(6.28),d=R()**.7*38,q=R(8,24),X=64+Math.cos(a)*d,Y=64+Math.sin(a)*d,g=x.createRadialGradient(X,Y,0,X,Y,q),v=150+(64-Y)*1.1+R(-26,26)|0;g.addColorStop(0,`rgba(${v},${v},${v},.24)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=g;x.fillRect(0,0,128,128)}return new T.CanvasTexture(c)})();
const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:600},t:{value:pufT}},vertexShader:'attribute vec2 kd;varying vec2 w;attribute vec4 col;attribute float size;uniform float k;varying vec4 c;void main(){c=col;w=kd;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(260.,size*k/-p.z);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform sampler2D t;varying vec2 w;varying vec4 c;void main(){if(w.x>.5){vec2 q=gl_PointCoord-.5;float s=sin(w.y),o=cos(w.y);vec4 x=texture2D(t,mat2(o,s,-s,o)*q+.5);if(x.a<.02)discard;gl_FragColor=vec4(c.rgb*(.45+x.r*1.05),x.a*c.a);return;}float d=length(gl_PointCoord-.5)*2.;float a=c.a*(1.-smoothstep(.35,1.,d));if(a<.01)discard;gl_FragColor=vec4(c.rgb,a);}'});
const pts=new T.Points(pg,pm);pts.frustumCulled=false;S.add(pts);const cT=new T.Color();
function puff(x,y,z,vx,vy,vz,s,l,col,a=.7,g=0,gr=1.5){const d=pd[pi];cT.set(col);Object.assign(d,{x,y,z,vx,vy,vz,s,l,L:l,a,g,gr,r:cT.r,G:cT.g,b:cT.b,k:0});pi=(pi+1)%NP;return d}
const dusty=(...a)=>{const d=puff(...a);d.k=1;d.ro=R(6.28);d.rv=R(-.7,.7)};
const NC=420,chunks=new T.InstancedMesh(new T.IcosahedronGeometry(.62,0),new T.MeshLambertMaterial({flatShading:true}),NC),cd=Array.from({length:NC},()=>({l:0,p:V(0,-50,0),v:V(0,0,0),r:V(0,0,0),w:V(0,0,0)}));let ci=0;chunks.frustumCulled=false;const O=new T.Object3D();for(let i=0;i<NC;i++){chunks.setColorAt(i,cT.set('#fff'));O.scale.setScalar(0);O.updateMatrix();chunks.setMatrixAt(i,O.matrix)}S.add(chunks);
function chunk(x,y,z,v,s,col,l=1.6,flat=0){const d=cd[ci];d.p.set(x,y,z);d.v.set(R(-v,v),R(v*.5,v*1.6),R(-v,v));d.w.set(R(-9,9),R(-9,9),R(-9,9));d.s=s;d.l=l;d.f=flat;chunks.setColorAt(ci,cT.set(col));chunks.instanceColor.needsUpdate=true;ci=(ci+1)%NC}
const confetti=n=>{for(let i=0;i<n;i++)chunk(P.x+R(-14,14),P.y+R(10,18),P.z+R(-14,14),4,.32,['#ff4b2b','#ffc91f','#22a7e0','#fff','#7ed348','#ff7ab8'][i%6],4.5,1)};
/* --- fireworks: a shell climbs on a spark trail, breaks, and its stars slow down, droop, trail and burn out. All the motion runs on the graphics chip --- */
const SN=12,SP=1000,SV_=SN*SP,sA=n=>new T.BufferAttribute(new Float32Array(SV_*n),n),shG=new T.BufferGeometry(),shells=[];
{for(const[k,n]of[['position',3],['vel',4],['tm',4],['tint',3]])shG.setAttribute(k,sA(n));}
const shU={t:{value:0},px:pm.uniforms.k},shM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:shU,
 // vel: direction, drag. tm: birth, life, how far behind the star this spark of its trail is, kind (0 star, 1 gold willow, 2 crackle, 3 rising shell)
 vertexShader:`attribute vec4 vel,tm;attribute vec3 tint;uniform float t,px;varying vec4 c;void main(){float a=t-tm.x-tm.z,L=tm.y,u=a/L;if(a<0.||u>=1.||tm.y<=0.){gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=0.;c=vec4(0.);return;}
  float k=vel.w,g=tm.w>.5&&tm.w<1.5?3.2:4.6,e=(1.-exp(-k*a))/k;vec3 p=position+vel.xyz*e;p.y-=g*(a-e)/k;float r=fract(sin(dot(vel.xyz,vec3(12.9,78.2,37.7)))*4375.5);float tr=tm.w>3.5?1.:1.-tm.z/(tm.w>2.5?.55:tm.w>.5&&tm.w<1.5?.8:.34);
  float f=pow(1.-u,1.3)*tr*tr;if(tm.w<.5)f*=u>.55?.45+.55*step(.4,fract(a*(9.+r*7.)+r)):1.;if(tm.w>1.5&&tm.w<2.5)f*=u<.45?.6:2.2*step(.72,fract(a*(13.+r*11.)+r));
  vec3 q=mix(vec3(1.,.96,.86),tint,smoothstep(.0,.13,a+tm.z*2.));q=mix(q,vec3(1.,.42,.12),smoothstep(.55,1.,u)*.7);c=vec4(q,f);vec4 m=modelViewMatrix*vec4(p,1.);if(tm.w>3.5){c=vec4(mix(vec3(1.),tint,.35),(1.-u)*(1.-u)*.8);gl_PointSize=min(15.*(.6+.6*u)*px/-m.z,300.);}else gl_PointSize=clamp((tm.z<.001?2.1:1.25)*(1.-.35*u)*px/-m.z,2.,44.);gl_Position=projectionMatrix*m;}`,
 fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)*(1.-smoothstep(.8,1.,d));gl_FragColor=vec4(c.rgb*1.9+pow(a,2.)*.9,1.)*(a*min(1.,c.a*1.35));}'});
const shP=new T.Points(shG,shM);shP.frustumCulled=false;shP.renderOrder=4;S.add(shP);
const GLOW=['#ff3b30','#ffb52b','#4fa3ff','#57e36a','#ff62b8','#b98cff','#fff2cc'],flash=new T.HemisphereLight('#fff','#fff',0);S.add(flash);let shN=0,shT=true;
// x y z is where it breaks. kind: peony, two-colour, willow, crackle or ring
function launch(x,y,z,kind=R(5)|0){const b=(shN++%SN)*SP,[A,B,C,D]=['position','vel','tm','tint'].map(k=>shG.attributes[k]),rise=R(.75,1),t0=shU.t.value,tb=t0+rise,c1=new T.Color(GLOW[R(7)|0]),c2=new T.Color(GLOW[R(7)|0]);if(kind==2)c1.set('#ffb648');if(kind==3)c1.set('#ffe6b0');let n=0;
 const add=(px,py,pz,vx,vy,vz,k,born,life,lag,type,c)=>{if(n>=SP)return;const i=b+n++;A.setXYZ(i,px,py,pz);B.setXYZW(i,vx,vy,vz,k);C.setXYZW(i,born,life,lag,type);D.setXYZ(i,c.r,c.g,c.b)};
 // the climb: solve for a launch speed that arrives at the break point
 const k=.9,e=(1-Math.exp(-k*rise))/k,H=y-2,vy=(H+4.6*(rise-e)/k)/e,sway=R(-3,3);for(let i=0;i<40;i++)add(x-sway,2,z,sway/e+(i?R(-.35,.35):0),vy,i?R(-.35,.35):0,k,t0,rise+.02,i/40*.5,3,new T.Color('#ffc46a'));
 const stars=kind==2?70:kind==4?58:104,TR_=kind==2?13:9,tx=-camYaw+R(-.6,.6),ty=R(.95,1.57),pw=R(23,30);
 for(let i=0;i<stars;i++){let u=1-2*(i+.5)/stars,a=i*2.39996+R(-.1,.1),q=Math.sqrt(1-u*u),dx=Math.cos(a)*q,dy=u,dz=Math.sin(a)*q,sp=pw*R(.9,1.06),c=c1,type=0,dr=1.7,life=R(1.35,1.9);
  if(kind==1&&i%3==0){sp*=.52;c=c2}else if(kind==2){sp*=.8;dr=1.15;life=R(2.2,2.9);type=1}else if(kind==3){type=2;life=R(1.5,2)}else if(kind==4){const w=i/stars*6.2832;dx=Math.cos(w);dy=Math.sin(w)*Math.sin(ty);dz=Math.sin(w)*Math.cos(ty);const X=dx;dx=X*Math.cos(tx)-dz*Math.sin(tx);dz=X*Math.sin(tx)+dz*Math.cos(tx);sp=pw*1.05}
  for(let j=0;j<TR_;j++)add(x,y,z,dx*sp,dy*sp,dz*sp,dr,tb,life,j*(kind==2?.058:.034),type,c)}
 add(x,y,z,0,0,0,1,tb,.32,0,4,c1);while(n<SP){C.setXYZW(b+n,0,0,0,0);n++}for(const q of[A,B,C,D]){const w=q.itemSize,same=shT;q.updateRange.offset=same?0:b*w;q.updateRange.count=same?-1:SP*w;q.needsUpdate=true}shT=true; // send only this shell's slice to the graphics chip, or everything if another is still waiting for a frame
 shells.push({x,y,z,t:tb,c:c1});return rise}
// aim for open air inside the picture, over the far side of the floor; the closing shot turns slowly, so lead it a little
function firework(){const w=Math.min(.62,Math.atan(Math.tan(cam.fov*PI/360)*cam.aspect)*.85),a=camYaw+(mode=='end'?.42:0)+R(-w,w),d=R(52,82);let x=P.x+Math.sin(a)*d,z=P.z+Math.cos(a)*d;const e=edge(x,z);if(e>2){const L=Math.hypot(x,z);x-=x/L*(e-2);z-=z/L*(e-2)}const y=R(15,24),rise=launch(x,y,z),p=side(x,z);Snd.noise(.1,rise,900,2600,2.5);Snd.play('firework',R(.6,1),R(.82,1.15),p,rise+Math.hypot(x-cam.position.x,z-cam.position.z)/340)}
function sparkle(dt){shU.t.value+=dt;flash.intensity*=Math.exp(-dt*7);for(let i=shells.length;i--;){const q=shells[i];if(shU.t.value<q.t)continue;shells.splice(i,1);flash.color.copy(q.c).lerp(cT.set('#fff'),.45);flash.groundColor.copy(flash.color);flash.intensity=calm?.15:.85;for(let k=0;k<5;k++)dusty(q.x+R(-3,3),q.y+R(-3,3),q.z+R(-3,3),R(-.6,.6),R(-.2,.4),R(-.6,.6),R(4,7),R(2.2,3.4),'#8f86a8',.13)}}

/* --- game state --- */
for(const t of TR){t.max*=1.05;t.acc*=1.05} // a touch quicker across the board
const P={tip:0,tipT:0,tipMax:0,tipS:0,tipCd:0,lean:0,gone:0,gasp:0,crook:0,edgeT:0,gas:false,blip:0,foot:0,load:0,gear:1,bt:0,bon:true,seq:0,cut:0,cap:9.6,capT:0,pk:0,wallF:0,x:-34,y:1.74,z:0,vx:0,vy:0,vz:0,yaw:PI/2,up:1,air:0,thr:0,rpm:0,act:0,cd:0,don:0,donA:0,slip:0,fT:0,rot:0,flips:0,inv:0,sav:0,stuck:0,rev:0,wT:0,wD:0,boost:0,tum:0,head:0,scr:-9,wallT:-9,hurtT:-9,wallH:-9,over:0,told:0,vm:24};
const fx={jet:0,scoops:0,glide:0,shake:0,pyro:0};
let cur=0,mode='start',score=0,shown=0,hype=0,quiet=0,time=120,best=0,camYaw=PI/2,seen={},wild=false,combo=0,comboT=0,clock=0;
try{best=+localStorage.getItem('stompers-best')||0}catch{}
const header=v=>both(e=>{for(let i=0;i<3;i++){tA.set(e*1.7,.45,-.75+i*.3).applyQuaternion(PQ);puff(P.x+tA.x,P.y+tA.y,P.z+tA.z,P.vx+ax.x*e*4,P.vy+R(4,7),P.vz+ax.z*e*4,.55*v,R(.12,.25),i%2?'#ffd27a':'#ff7a1e',.95,0,1.3)}});
const side=(x,z)=>{const dx=x-cam.position.x,dz=z-cam.position.z,d=Math.hypot(dx,dz)||1;return cl(-(dx*Math.cos(camYaw)-dz*Math.sin(camYaw))/d,-.8,.8)}; // where a sound sits between the left and right ear
function wow(name,pts,gain,quietPop){if(mode!='play')return;const s=seen[name]||0,k=1/(1+s*.55);seen[name]=s+1;
 const mult=1+Math.floor(hype/25);const n=Math.round(pts*mult*k/10)*10;score+=n;hype=cl(hype+gain*k*.6,0,100);quiet=0;
 if(!quietPop){pop(name,n);board(name.toUpperCase()+'!','+'+n);Snd.cheer(cl(gain*k/30+hype/260,.25,1),gain*k>=14&&Math.random()<.22)}
 if(hype>=96&&!wild){wild=true;fx.pyro=4;pop('Crowd goes wild!',0);board('CROWD GOES','WILD!');confetti(120);Snd.cheer(1);[0,.28,.56].forEach(t=>[311,392,466].forEach(f=>Snd.tone('sawtooth',[[0,f]],.17,t==.56?.8:.2,2600,t)))}}
function pop(a,n){const e=document.createElement('div');e.className='pop';e.textContent=a+' ';if(n){const b=document.createElement('b');b.textContent='+'+n;e.append(b)}const h=$('pops');while(h.children.length>1)h.firstChild.remove();[...h.children].forEach(c=>c.remove());h.append(e);setTimeout(()=>e.remove(),1150)}
const choose=i=>{if(mode!='play')swap(i)}; // trucks can only be picked between rounds
function swap(i,silent){if(i==cur&&TR[i].g)return;const was=TR[cur];if(was.g)S.remove(was.g);cur=i;if(!TR[i].g)assemble(TR[i]);S.add(TR[i].g);if(was!=TR[i]&&was.g)scrapTruck(was);$('name').textContent=TR[i].name;[...$('pick').children].forEach((b,j)=>b.setAttribute('aria-pressed',j==i));
 if(silent)return;for(let j=0;j<26;j++){const a=R(6.28);puff(P.x+Math.cos(a)*2,P.y+R(3),P.z+Math.sin(a)*2,Math.cos(a)*6,R(1,5),Math.sin(a)*6,2.2,R(.4,.9),j%2?'#fff':TR[i].col,.8)}
 if(mode=='end')reset(P.x,P.z,P.yaw);P.act=0;PV.y+=1.2;P.rpm=1;Snd.play('backfire',.6,.8);}

function action(){if(mode!='play'||P.over)return;const t=TR[cur];
 if(P.air>.12){if(!P.fT){const T_=fly();P.rpm=1;header(1);if(T_>.78&&P.up>.5){for(let i=0;i<9&&fly()<1.42;i++)PV.y+=.45;P.fT=fly();P.fA=clock;P.rot=0}else PW.addScaledVector(ax,-.7)}return}
 if(P.cd>0)return;P.act=1.4;P.cd=2.4;t.go();ctl.wh=1.5;const f=PV.dot(fw);if(f<9)PV.addScaledVector(fw,2.5);wow(t.act,100,9)}

/* --- touch: newest finger wins; touch the truck to do its trick, hold it to spin --- */
// two ways to drive: 'thumb' is a pad that never moves, low in the middle of the screen behind the truck; 'point' goes where the finger is
let drive='thumb';try{drive=localStorage.getItem('stompers-drive')||'thumb'}catch{}
let RING=64;const fingers=new Map(),pad={x:0,y:0};let leadF=null;
const padAt=()=>{const g=$('ring');g.hidden=false;const b=g.getBoundingClientRect();pad.x=b.left+b.width/2;pad.y=b.top+b.height/2;RING=b.width/2-4};
const onPad=(x,y)=>Math.hypot(x-pad.x,y-pad.y)<RING*1.7||Math.abs(x-pad.x)<RING*1.7&&y>pad.y;
const thumb={down(e){padAt();const on=leadF==null&&onPad(e.clientX,e.clientY);fingers.set(e.pointerId,{x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,t:clock,moved:false});if(on)leadF=e.pointerId},
 move(e){const f=fingers.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;if(Math.hypot(f.x-f.x0,f.y-f.y0)>14)f.moved=true;if(leadF==null&&onPad(f.x,f.y))leadF=e.pointerId},
 up(e){const f=fingers.get(e.pointerId);if(!f)return;fingers.delete(e.pointerId);if(leadF===e.pointerId)leadF=null;if(e.type=='pointerup'&&!f.moved&&clock-f.t<.24)action()},
 clear(){fingers.clear();leadF=null},
 // left/right of the pad's centre is how hard to steer; low on the pad brakes then backs up, low and to a side spins donuts
 read(){const f=fingers.get(leadF);if(!f)return null;const dx=f.x-pad.x,dy=f.y-pad.y,q=cl((Math.abs(dx)-11)/(RING-11));return{f,s:Math.sign(dx)*q**1.55,pull:dy>RING*.6,side:dx,dy}}};
const ptr={id:null,x:0,y:0,on:false,truck:false,t:0,held:false};const old=new Map(),keys={};
const scr=()=>{const v=V(P.x,P.y+1.6,P.z).project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]};
const truckPx=()=>{const d=cam.position.distanceTo(V(P.x,P.y,P.z));return Math.max(52,3.1*innerHeight/(2*Math.tan(cam.fov*PI/360)*d))};
const C=$('c');
C.addEventListener('pointerdown',e=>{e.preventDefault();if(mode!='play'||P.over)return;if(drive=='thumb')return thumb.down(e);if(ptr.on)old.set(ptr.id,[ptr.x,ptr.y]);const[sx,sy]=scr();Object.assign(ptr,{ax:null,id:e.pointerId,x:e.clientX,y:e.clientY,on:true,t:clock,held:false,truck:Math.hypot(e.clientX-sx,e.clientY-sy)<truckPx()*.72});if(ptr.truck&&P.air>.12){action();ptr.truck=false;ptr.done=true}else ptr.done=false});
addEventListener('pointermove',e=>{if(drive=='thumb')return thumb.move(e);if(e.pointerId===ptr.id&&ptr.on){ptr.x=e.clientX;ptr.y=e.clientY;if(ptr.truck||ptr.done){const[sx,sy]=scr();if(Math.hypot(ptr.x-sx,ptr.y-sy)>truckPx()*1.05){ptr.truck=false;ptr.done=false;ptr.ax=null}}}
 else if(old.has(e.pointerId)&&!ptr.on){const o=old.get(e.pointerId);if(Math.hypot(e.clientX-o[0],e.clientY-o[1])>18){old.delete(e.pointerId);Object.assign(ptr,{ax:null,id:e.pointerId,x:e.clientX,y:e.clientY,on:true,truck:false,done:false})}}});
const up=e=>{if(drive=='thumb')return thumb.up(e);old.delete(e.pointerId);if(e.pointerId!==ptr.id)return;if(ptr.truck&&!ptr.held&&e.type=='pointerup')action();ptr.on=false;ptr.truck=false;ptr.id=null};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(e.repeat)return;keys[e.key]=1;if(e.key==' '&&mode=='play'){e.preventDefault();action()}if(e.key>='1'&&e.key<='5')choose(+e.key-1)});addEventListener('keyup',e=>keys[e.key]=0);
for(const n of['contextmenu','gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault());

/* --- breakage: knocks add up on each panel until it lets go; enough of them and the whole shell comes off --- */
const junk=[];
function drop(t,ps,kick){const lo=V(9,9,9),hi=V(-9,-9,-9);for(const p of ps){lo.min(p.lo);hi.max(p.hi);p.off=true;p.g.visible=false}const c=lo.clone().add(hi).multiplyScalar(.5),h=hi.sub(lo).multiplyScalar(.5),g=new T.Group(),q=new T.Group();q.position.copy(c).negate();for(const p of ps)for(const m of p.g.children){const n=m.clone();q.add(n)}g.add(q);
 const at=c.clone();at.y+=BASE;const rel=at.applyQuaternion(PQ);g.position.copy(PP).add(rel);g.quaternion.copy(PQ);S.add(g);const big=ps.length>2,out=V(c.x,0,c.z).applyQuaternion(PQ).normalize();
 h.x=Math.max(h.x,.08);h.y=Math.max(h.y,.08);h.z=Math.max(h.z,.08);
 junk.push({g,h,big,p:g.position,q:g.quaternion,v:V(PV.x*.85+out.x*R(1,4)*kick,Math.max(PV.y,0)*.5+R(3,5.5)*kick,PV.z*.85+out.z*R(1,4)*kick),w:V(R(-5,5),R(-3,3),R(-5,5)).multiplyScalar(big?.35:1),I:V(Math.max(.25,(h.y*h.y+h.z*h.z)/3),Math.max(.25,(h.x*h.x+h.z*h.z)/3),Math.max(.25,(h.x*h.x+h.y*h.y)/3)),rest:0,t:clock+.5});
 if(junk.length>16)S.remove(junk.shift().g);big?Snd.play('crash',1,.9):Snd.play('panel',.9,R(.9,1.15));for(let i=0;i<(big?22:9);i++)chunk(g.position.x+R(-1,1),g.position.y,g.position.z+R(-1,1),5,R(.06,.24),i%3?t.col:'#ddd')}
function hurt(sev,at,shell=0){const t=TR[cur];if(sev<=0)return;t.wear+=sev*shell;const left=t.parts.filter(p=>!p.off);if(!left.length)return;
 if(t.wear>=1){drop(t,left,1.25);wow('Shell ripped off',500,36);fx.shake=.35;return}
 let n=0;for(const p of left){if(!p.weak)continue;let k=R(.25,1);if(at){const d=Math.hypot(at[0]-p.c.x,(at[1]-p.c.y)*.7,at[2]-p.c.z);k=1.25*Math.exp(-(d*d)/4.5)}p.dmg+=sev*p.weak*k;if(p.dmg>=1&&n<2){n++;drop(t,[p],1);wow(p.key=='hood'?'Hood flew off':p.label+' lost',140,15)}}}
function fixUp(){for(const t of TR){if(!t.parts)continue;t.wear=0;for(const p of t.parts){p.off=false;p.dmg=0;p.g.visible=true}}while(junk.length)S.remove(junk.pop().g);
 for(const c of cars)if(c.hits){c.r.fill(1);c.hits=0;c.hitT=-9;dent(c)}for(const o of things){o.live=0;o.m.position.set(o.x,o.y,o.z);o.m.rotation.set(0,0,0);o.v.set(0,0,0)}}
const jA=V(0,0,0),jF=V(0,0,0),jT=V(0,0,0),jQ=new T.Quaternion();
function scrap(dt){const sp=Math.hypot(P.vx,P.vz);for(const o of junk){const dx=o.p.x-P.x,dz=o.p.z-P.z,D=Math.hypot(dx,dz)||1;
  if(clock>o.t&&D<2.3+Math.min(1.6,Math.max(o.h.x,o.h.z)*.6)&&sp>3&&Math.abs(o.p.y-P.y)<2.6){o.t=clock+.5;o.rest=0;const k=o.big?.45:.8;o.v.set(P.vx*k+dx/D*sp*.3,R(2,4.5)*k+sp*.08,P.vz*k+dz/D*sp*.3);o.w.set(R(-5,5),R(-3,3),R(-5,5)).multiplyScalar(k);Snd.play('clank',.45,R(.8,1.2),side(o.p.x,o.p.z))}
  if(o.rest>.7)continue;const h=dt/2;for(let n=0;n<2;n++){jF.set(0,-G,0);jT.set(0,0,0);let c=0;for(let i=0;i<8;i++){jA.set(i&1?o.h.x:-o.h.x,i&2?o.h.y:-o.h.y,i&4?o.h.z:-o.h.z).applyQuaternion(o.q);const d=terr(o.p.x+jA.x,o.p.z+jA.z)-(o.p.y+jA.y);if(d>0){c++;const vx=o.v.x+o.w.y*jA.z-o.w.z*jA.y,vy=o.v.y+o.w.z*jA.x-o.w.x*jA.z,vz=o.v.z+o.w.x*jA.y-o.w.y*jA.x,N=cl(60*Math.min(d,.5)-4*vy,0,30),m=Math.hypot(vx,vz),f=.5*N/(m+.5),fx_=-vx*f,fz=-vz*f;jF.x+=fx_;jF.y+=N;jF.z+=fz;jT.x+=jA.y*fz-jA.z*N;jT.y+=jA.z*fx_-jA.x*fz;jT.z+=jA.x*N-jA.y*fx_}}
   jQ.copy(o.q).conjugate();jT.applyQuaternion(jQ);jT.x/=o.I.x;jT.y/=o.I.y;jT.z/=o.I.z;jT.applyQuaternion(o.q);o.v.addScaledVector(jF,h);o.w.addScaledVector(jT,h);const k=1-(c?1.6:.35)*h;o.v.multiplyScalar(k);o.w.multiplyScalar(k);if(o.w.lengthSq()>120)o.w.setLength(11);o.p.addScaledVector(o.v,h);jQ.set(o.w.x*h/2,o.w.y*h/2,o.w.z*h/2,0).multiply(o.q);o.q.set(o.q.x+jQ.x,o.q.y+jQ.y,o.q.z+jQ.z,o.q.w+jQ.w).normalize();
   const e=edge(o.p.x,o.p.z)+.8;if(e>0){const L=Math.hypot(o.p.x,o.p.z);o.p.x-=o.p.x/L*e;o.p.z-=o.p.z/L*e;o.v.x*=-.4;o.v.z*=-.4}}
  o.rest=o.v.lengthSq()<.12&&o.w.lengthSq()<.2?o.rest+dt:0}}

/* --- physics: a rigid body on four long-travel shocks, with tyres that grip, slip and spin --- */
const G=12.8,PP=V(-34,1.74,0),PV=V(0,0,0),PW=V(0,0,0),PQ=new T.Quaternion().setFromAxisAngle(UP,PI/2),ax=V(1,0,0),up_=V(0,1,0),fw=V(0,0,1),fF=V(0,0,0),tQ=V(0,0,0),tA=V(0,0,0),tB=V(0,0,0),nn=V(0,1,0),dq=new T.Quaternion();
const IP=4.6,IY=5.3,IR=2.4,KS=7.2;
const WH=[[1,1],[-1,1],[1,-1],[-1,-1]].map(([a,b])=>({a,b,L:1.17,vL:1.17,om:0,spin:0,on:false,N:0,slip:0,gx:0,gy:0,gz:0}));
const HARD=[[1,2.25,-.8],[-1,2.25,-.8],[1,2.25,.4],[-1,2.25,.4],[1.2,.55,3.1],[-1.2,.55,3.1],[1.1,1.3,2.9],[-1.1,1.3,2.9],[1.2,.55,-3.2],[-1.2,.55,-3.2],[1.2,1.45,-3.2],[-1.2,1.45,-3.2]];
const LATH=.87,LOOSE=.03,RIGHT=12; // side grip acts near the roll centre, so a sideways landing slides before it trips
const ctl={dig:1,a:0,st:0,yr:0,brake:0,donut:false,wh:0,go:0};
/* --- tipping: a crooked landing or a clipped ramp throws the truck up on two wheels. Past the balance point it goes over; gas pulls it back a
   little, steering into the lean pulls it back a lot, and steering the wrong way finishes it off --- */
const TIP={edge:1.15,balance:.82,fall:6.2,gas:1.3,steer:4.2,wrong:.3};
function tipUp(side,sev,own){if(P.tip||P.gone||P.over||mode!='play'||P.fT>0||clock<P.tipCd)return;P.tip=side;P.tipT=0;P.tipMax=0;ctl.wh=0;
 const w=-PW.dot(fw)*side,lean=Math.atan2(-side*ax.y,up_.y),need=Math.sqrt(2*TIP.fall*(1-Math.cos(Math.max(0,TIP.balance-lean)))); // the push that just reaches the balance point
 PW.addScaledVector(fw,-side*((own?Math.min(w,need*1.25+.25):need*(.86+.42*Math.min(1.2,Math.max(0,sev))))-w))}
function tipping(on){const s_=P.tip,th=Math.atan2(-s_*ax.y,up_.y),w=-PW.dot(fw)*s_;P.lean=th;P.tipMax=Math.max(P.tipMax,th);
 return -s_*(TIP.fall*Math.sin(th-TIP.balance)*(on?1:.35)-(on?1:.4)*(TIP.gas*(ctl.go?1:0)+TIP.steer*P.tipS*s_*(P.tipS*s_<0?TIP.wrong:1))-w*.25)}
const force=(fx_,fy,fz,rx,ry,rz)=>{fF.x+=fx_;fF.y+=fy;fF.z+=fz;tQ.x+=ry*fz-rz*fy;tQ.y+=rz*fx_-rx*fz;tQ.z+=rx*fy-ry*fx_};
const axes=()=>{ax.set(1,0,0).applyQuaternion(PQ);up_.set(0,1,0).applyQuaternion(PQ);fw.set(0,0,1).applyQuaternion(PQ)};
let bodyHit=0,hitV=0,hitL=null,wallV=0,wallL=null;const SIDE=[];both(a=>both(b=>{SIDE.push([a*2.36,.0,b*LZ],[a*2.36,-1.75,b*LZ])}));
function sub(dt){axes();fF.set(0,-G,0);tQ.set(0,0,0);let on=0;
 for(const w of WH){const mx=ax.x*w.a*LX+up_.x*MY+fw.x*w.b*LZ,my=ax.y*w.a*LX+up_.y*MY+fw.y*w.b*LZ,mz=ax.z*w.a*LX+up_.z*MY+fw.z*w.b*LZ;w.on=false;w.N=0;w.slip*=.9;let tL=LMAX;
  const st=w.b>0?ctl.st:-ctl.st*.4,cs=Math.cos(st),sn=Math.sin(st);let dx=fw.x*cs+ax.x*sn,dy=fw.y*cs+ax.y*sn,dz=fw.z*cs+ax.z*sn;
  if(up_.y>.25){const hx=PP.x+mx-up_.x*w.L,hz=PP.z+mz-up_.z*w.L;let need=-9,car_=null,cx=0,cz=0,off=0;
   for(const a of[-.78,-.4,0,.4,.78]){const h=ground(hx+dx*a*WR,hz+dz*a*WR)+WR*Math.sqrt(1-a*a);if(h>need){need=h;car_=onCar;cx=oX;cz=oZ;off=a}}
   const L=(PP.y+my-need)/up_.y;
   if(L<LMAX){on++;w.on=true;tL=Math.max(.5,L);const e=.45,gx=(ground(hx+e,hz)-ground(hx-e,hz))/(2*e),gz=(ground(hx,hz+e)-ground(hx,hz-e))/(2*e),gc=car_?.45:1;nn.set(-cl(gx,-1.2,1.2)*gc,1,-cl(gz,-1.2,1.2)*gc).normalize();
    const rx=mx-up_.x*L-nn.x*WR,ry=my-up_.y*L-nn.y*WR,rz=mz-up_.z*L-nn.z*WR,vx=PV.x+PW.y*rz-PW.z*ry,vy=PV.y+PW.z*rx-PW.x*rz,vz=PV.z+PW.x*ry-PW.y*rx,vn=vx*nn.x+vy*nn.y+vz*nn.z,c=LMAX-L;
    let N=KS*c*(1+.35*c*c)-(vn<0?2.1:3.5)*vn;if(c>.95)N+=60*(c-.95)-(vn<0?5*vn:0);N=cl(N,0,28);w.N=N;force(nn.x*N,nn.y*N,nn.z*N,rx,ry,rz);
    // tyre: slip along and across the contact patch share one grip budget
    let d=dx*nn.x+dy*nn.y+dz*nn.z;dx-=nn.x*d;dy-=nn.y*d;dz-=nn.z*d;d=Math.hypot(dx,dy,dz)||1;dx/=d;dy/=d;dz/=d;const lx=nn.y*dz-nn.z*dy,ly=nn.z*dx-nn.x*dz,lz=nn.x*dy-nn.y*dx;
    const vf=vx*dx+vy*dy+vz*dz,vl=vx*lx+vy*ly+vz*lz,sl=w.om*WR-vf,s=Math.hypot(sl,vl),mu=ctl.donut?.62:(w.b<0?1.16:1.06)*ctl.dig*(1-LOOSE*cl((Math.abs(vl)-4)/5)),g=mu*N*(s/(s+.9))*(s>7?.86:1)/(s||1),Fl=sl*g,Fs=-vl*g;
    force(dx*Fl,dy*Fl,dz*Fl,rx,ry+(WR*.35),rz);force(lx*Fs,ly*Fs,lz*Fs,rx,ry+LATH,rz);w.om-=Fl*WR/.17*dt;w.slip=Math.max(w.slip,cl((s-2)/9));w.gx=PP.x+rx;w.gy=PP.y+ry;w.gz=PP.z+rz;
    if(car_&&N>1.5)press(car_,cx,cz,N*dt,-vn)}}
  w.om+=ctl.a*WR/4/.17*dt*(Math.abs(w.om*WR)>P.vm*1.45&&ctl.a*w.om>0?0:1);if(!w.on&&!ctl.go)w.om*=1-.9*dt;if(ctl.brake)w.om*=1-Math.min(1,ctl.brake*dt);w.spin+=w.om*dt;
  w.L+=cl(tL-w.L,-40*dt,7*dt)}
 // bodywork, roof and bumpers against dirt and cars
 let bh=0;for(const h of up_.y<.6?HARD.concat(SIDE):HARD){const y=h[1]+BASE,rx=ax.x*h[0]+up_.x*y+fw.x*h[2],ry=ax.y*h[0]+up_.y*y+fw.y*h[2],rz=ax.z*h[0]+up_.z*y+fw.z*h[2],g=ground(PP.x+rx,PP.z+rz),d=g-(PP.y+ry);if(d>0){const vx=PV.x+PW.y*rz-PW.z*ry,vy=PV.y+PW.z*rx-PW.x*rz,vz=PV.z+PW.x*ry-PW.y*rx,N=cl(34*Math.min(d,.6)-7.5*vy,0,20),m=Math.hypot(vx,vz),f=.75*N/(m+.8);bh=1;force(-vx*f,N,-vz*f,rx,ry,rz);bodyHit=Math.max(bodyHit,-vy,.1);if(-vy>hitV){hitV=-vy;hitL=h}}}
 // arena wall
 for(const a of[1,-1])for(const b of[1,-1]){const rx=ax.x*a*2.2+fw.x*b*3,ry=0,rz=ax.z*a*2.2+fw.z*b*3,X=PP.x+rx,Z=PP.z+rz,d=edge(X,Z);if(d>0){const e=.1,nx=(edge(X+e,Z)-edge(X-e,Z))/(2*e),nz=(edge(X,Z+e)-edge(X,Z-e))/(2*e),vx=PV.x+PW.y*rz,vz=PV.z-PW.y*rx,vn=vx*nx+vz*nz,N=cl(90*d+4*vn,0,70);force(-nx*N-vx*.4,0,-nz*N-vz*.4,rx,ry,rz);if(vn>wallV){wallV=vn;wallL=[a*1.1,.7,b*3]}if(vn>6&&clock-P.wallT>.5){P.wallT=clock;Snd.play(vn>13?'crash':'panel',cl(vn/16,.4,1),.8);fx.shake=.3;dust(10)}}}
 const wx=PW.dot(ax),wy=PW.dot(up_),wz=PW.dot(fw);let ta=tQ.dot(ax)/IP,tu=tQ.dot(up_)/IY,tf=tQ.dot(fw)/IR;
 if(bh){const k=up_.y<.5?3.2:1;ta-=wx*k;tu-=wy*k;tf-=wz*k}
 if(on>1){tu+=(ctl.yr-wy)*(ctl.donut?5:4.6);tf-=wz*1.7;
  // shocks and axle links hold the chassis to the slope of the dirt instead of letting it see-saw
  const fr=WH[0].on||WH[1].on,re=WH[2].on||WH[3].on;if(!(ctl.wh>0)){if(fr&&re){const hf=(WH[0].gy+WH[1].gy)/2,hr=(WH[2].gy+WH[3].gy)/2,sg=Math.atan2(hf-hr,2*LZ),p=Math.asin(cl(fw.y,-1,1));if(WH[0].on&&WH[1].on&&WH[2].on&&WH[3].on)ta-=cl(sg-p,-.5,.5)*16;ta-=wx*5}else ta-=wx*5.5}if(!P.gone)tf-=cl(ax.y,-.6,.6)*RIGHT}else if(on==1&&up_.y>.35&&!P.gone)tf-=cl(ax.y,-.8,.8)*RIGHT*.6;
 if(ctl.wh>0&&on){const p=Math.asin(cl(fw.y,-1,1));ta-=cl(((ctl.wa?.98:.72)-p)*15+wx*4.5,-3,ctl.wa?(ctl.wh>2.1?30:15):11)}
 else if(!on&&!bh&&P.air>.05){const fl=P.fT>0;let k=7,d=4; // light driver correction in the air
  if(fl){const left=P.fT;if(P.rot<5.1){const need=-(2*PI-P.rot)/Math.max(.2,left-.52);ta+=cl((cl(need,-7.5,7.5)-wx)*12,-40,40);k=0;d=0}else{k=16;d=5.5}}
  if(k){tA.set(-PV.x*.012,1,-PV.z*.012);const vh=Math.hypot(PV.x,PV.z)||1;tA.x-=PV.x/vh*cl(PV.y/14,-.4,.35);tA.z-=PV.z/vh*cl(PV.y/14,-.4,.35);tA.normalize();tB.crossVectors(up_,tA);ta+=tB.dot(ax)*k-wx*d;{const q=fl||Math.abs(ax.y)>.58?0:P.crook;tf+=tB.dot(fw)*k*(1-.7*q)-wz*d*(1-.6*q)}tu-=wy*1.2;if(vh>5)tu+=cl((fw.z*PV.x-fw.x*PV.z)/vh,-.7,.7)*3}}
 if(P.tip)tf=tipping(on);
 PW.addScaledVector(ax,ta*dt).addScaledVector(up_,tu*dt).addScaledVector(fw,tf*dt);if(PW.lengthSq()>81)PW.setLength(9);
 PV.addScaledVector(fF,dt);if(PV.y>P.cap&&!(P.fT>0))PV.y-=(PV.y-P.cap)*Math.min(1,dt*26);PV.x*=1-.02*dt;PV.z*=1-.02*dt;PP.addScaledVector(PV,dt);
 dq.set(PW.x*dt/2,PW.y*dt/2,PW.z*dt/2,0).multiply(PQ);PQ.set(PQ.x+dq.x,PQ.y+dq.y,PQ.z+dq.z,PQ.w+dq.w).normalize();
 const fl=ground(PP.x,PP.z)+.35;if(PP.y<fl){PP.y=fl;PV.y=Math.max(0,PV.y)}return on}
// kickers may throw the truck higher than anything else, 8-packs lift the nose, and backflip walls send it over
function ramps(dt){P.capT-=dt;P.pk-=dt;P.cap=P.capT>0?12.2:P.pk>2.2?2.6:9.6;const nx=PP.x+fw.x*LZ,nz=PP.z+fw.z*LZ;for(const m of hills){if(!m.kind||P.over)continue;const u=along(m,nx,nz);if(u<-m.r||u>m.f+1||Math.abs(across(m,nx,nz))>m.w+.6)continue;const dot=fw.x*m.s+fw.z*m.c,v=PV.x*m.s+PV.z*m.c;if(dot<.45||v<4)continue;
  if(m.kind=='kick')P.capT=.6;
  else if(m.kind=='pack'){if(u>-2.2&&P.pk<=0&&(WH[0].on||WH[1].on)){P.pk=3.2;ctl.wh=2.6;ctl.wa=1;P.act=Math.max(P.act,.5)}}
  else if(u>-1.9&&!P.fT&&v>5.5&&fw.y>.3&&Math.abs(ax.y)<.45){const p=Math.asin(cl(fw.y,-1,1));PV.x-=m.s*(v+3.4);PV.z-=m.c*(v+3.4);PV.y=10.4;PW.set(0,0,0);P.fT=fly();P.fA=clock;P.rot=p;P.wallF=1;P.rpm=1;header(1);dust(14)}}}
const fly=()=>{let x=PP.x,y=PP.y,z=PP.z,v=PV.y,t=0;while(t<4){t+=.04;v-=G*.04;y+=v*.04;x+=PV.x*.04;z+=PV.z*.04;const q=edge(x,z)>-3;if(y<(q?0:terr(x,z))+1.95)break}return t};
function reset(x,z,yaw,vx=0,vz=0){PP.set(x,terr(x,z)+1.8,z);PV.set(vx,0,vz);PW.set(0,0,0);PQ.setFromAxisAngle(UP,yaw);const f=vx*Math.sin(yaw)+vz*Math.cos(yaw);for(const w of WH){w.L=1.17;w.om=f/WR}Object.assign(P,{tip:0,tipT:0,tipMax:0,tipS:0,tipCd:0,lean:0,gone:0,gasp:0,crook:0,edgeT:0,gear:1,bt:0,bon:true,blip:0,gas:false,cut:0,cap:9.6,capT:0,pk:0,wallF:0,air:0,fT:0,rot:0,inv:0,sav:0,stuck:0,rev:0,wT:0,tum:0,over:0,told:0,act:0,cd:0,boost:0});ctl.wh=0;for(const w of WH)w.lm=null;sync()}
function sync(){axes();P.x=PP.x;P.y=PP.y;P.z=PP.z;P.vx=PV.x;P.vy=PV.y;P.vz=PV.z;if(up_.y>.4&&!P.fT)P.yaw=Math.atan2(fw.x,fw.z);P.up=up_.y}
/* --- the driver's right foot: one long roar on the gas, stabs of throttle through turns and a few blips when it lifts, through a two-speed gearbox --- */
// first gear launches, second is direct drive; the gear is held in the air so it never shifts on landing
const PARKED=[[0,3.2],[1,.16],[0,.2],[1,.4],[0,4.6],[1,.3]];
let buzzT=0;const buzz=(ms,gap=.12)=>{if(calm||clock-buzzT<gap)return;buzzT=clock;try{navigator.vibrate?.(ms)}catch{}}; // phones that can shake, do
function pedal(dt,t,playing,go,gnd,donut,err){const ws=Math.abs(WH[2].om+WH[3].om)/2*WR/t.max,was=P.foot;P.bt-=dt;P.cut-=dt;
 if(gnd&&playing){if(P.gear==1&&ws>.5){P.gear=2;P.cut=.12;Snd.play('backfire',.55,.75);header(.5);buzz(30)}else if(P.gear==2&&ws<.27)P.gear=1}
 let foot=0;const turn=Math.abs(err)>.3;
 if(P.gas&&!go&&playing&&P.rpm>.4){P.blip=5;P.bt=.13}P.gas=go;if(go)P.blip=0;
 if(!playing){if(P.bt<=0){P.seq=(P.seq+1)%PARKED.length;P.bt=PARKED[P.seq][1]}foot=PARKED[P.seq][0]*(P.over?0:1)}
 else if(P.fT>0||ctl.wh>0||donut||P.boost>0||P.tip&&go)foot=1;                                       // stunts: flat to the floor
 else if(go&&turn&&gnd&&ws>.2){if(P.bt<=0){P.bon=!P.bon;P.bt=P.bon?R(.26,.46):R(.13,.22)}foot=P.bon?1:.12}
 else if(go){P.bt=.3;P.bon=true;foot=!gnd||ws<.6||fw.y>.1?1:.86}                          // one steady roar, wide open for launches, ramps and jumps
 else if(P.blip>0){if(P.bt<=0){P.blip--;P.bt=P.blip%2?R(.13,.2):R(.1,.15)}foot=P.blip%2?0:P.blip>0?.9:0}
 if(P.cut>0)foot=0;P.foot=foot;P.load+=(foot-P.load)*cl(dt*(foot>P.load?26:17));
 const drive=P.gear==1?ws/.54:ws*.93,rt=!gnd?(foot>.5?1.04:Math.max(.22,drive*.45)):foot>.5?Math.max(drive,P.gear==1?.66:.62)+P.slip*.12:Math.max(0,drive*.46);
 P.rpm+=(cl(rt,0,1.05)-P.rpm)*cl(dt*(rt>P.rpm?(gnd?9.5:14):go?3.6:6));
 if(foot>.5&&!(was>.5)){if(playing)buzz(P.rpm<.4?45:30);if(Math.random()<.3)header(.45)}
 if(foot<.5&&was>.5&&P.rpm>.5){if(!go||Math.random()<.3)Snd.play('backfire',R(.2,.5),R(.85,1.25),0,R(.03,.1));if(!go&&Math.random()<.4)Snd.play('backfire',R(.15,.3),1.3,0,R(.14,.24));if(!go||Math.random()<.4)header(.8)}
 if(foot&&P.load>.9&&P.rpm>.8&&playing)buzz(16,.085)}
function step(dt){clock+=dt;const t=TR[cur],playing=mode=='play'&&!P.over;P.vm=t.max;
 let want=null,go=0,donut=false;
 const spd=Math.hypot(PV.x,PV.z);
 if(playing){if(ptr.on&&ptr.truck){if(clock-ptr.t>.45&&P.air<.3){ptr.held=true;if(P.spinning||spd<5){donut=true}else{go=1;want=P.yaw}}}
  else if(ptr.on&&!ptr.done){
   // a touch picks a direction in the arena, not on the screen, so the camera can swing behind the truck while the finger stays put
   if(ptr.ax==null||Math.hypot(ptr.x-ptr.ax,ptr.y-ptr.ay)>24){const[sx,sy]=scr();ptr.ax=ptr.x;ptr.ay=ptr.y;P.head=camYaw-Math.atan2(ptr.x-sx,sy-ptr.y)}want=P.head;go=1}P.spinning=donut;
  const th=P.th=drive=='thumb'?thumb.read():null;P.pull=false;P.dn=1;if(th){go=1;if(th.pull&&Math.abs(th.side)>24&&(P.spun||spd<9)&&P.air<.3){donut=true;P.dn=th.side>0?-1:1}else P.pull=th.pull;want=P.yaw-th.s*.79}P.spun=donut;
  const kx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),ky=(keys.ArrowUp||keys.w?1:0)-(keys.ArrowDown||keys.s?1:0);if(kx||ky){want=ky<0&&!kx?P.yaw-3:P.yaw-kx*1.1;go=1}
  if(keys.Shift){donut=P.air<.3;P.dn=1}}
 const f=PV.dot(fw),gnd=P.air<.1;let err=want===null?0:Math.atan2(Math.sin(want-P.yaw),Math.cos(want-P.yaw));
 // turn in slowly, power out: the target speed drops with how sharp the turn is
 let vt=t.max*.92*(1-.7*cl((Math.abs(err)-.15)/1.1));if(P.boost>0){vt+=9;P.boost-=dt}
 if(go&&!P.pull&&spd<1.6&&Math.abs(PW.y)<.45&&gnd)P.stuck+=dt;else P.stuck=Math.max(0,P.stuck-dt);if(P.stuck>.8&&P.rev<=0){P.rev=1.1;P.stuck=0}P.rev-=dt;const back=(P.rev>0||P.pull)&&go;
 let a=0,br=0;if(donut){a=9.5}else if(back){a=cl((-8-f)*2.5,-9,9)}else if(go){a=cl((vt-f)*2.2,-7,(t.acc+(P.boost>0?7:0))*(1+2.6*(1-cl((f-7)/12))));if(ctl.wh>0)a=Math.max(a,t.acc)}else{a=cl(-f*1.1,-3.5,3.5);br=Math.abs(f)<1.5?6:.8}
 if(!gnd)a=go||P.fT>0?10:-2;// low-end torque: paddle tyres dig in hardest from a standstill, easing off by about 60% of top speed
 ctl.dig=go&&!donut&&!back&&Math.abs(err)<.6?1+1.1*(1-cl((f-7)/12)):1;
 ctl.a=a;ctl.brake=br;ctl.go=go||donut?1:0;ctl.donut=donut;ctl.wh=Math.max(0,ctl.wh-dt);if(!ctl.wh)ctl.wa=0;
 const ts=donut?.5*P.dn:cl(err*1.2-PW.y*.22,-.54,.54)*(back?-1:1)*(1-.45*cl((Math.abs(f)-10)/16));ctl.st+=(ts-ctl.st)*cl(dt*6);ctl.yr=donut?3.9*P.dn:go?cl(err*2.25,-1.82,1.82):0;
 if(donut){const k=1-1.6*dt;PV.x*=k;PV.z*=k;P.donA+=Math.max(0,PW.y*P.dn)*dt;if(P.donA>2*PI){P.donA-=2*PI;P.don++;wow(P.don>2?'Mega donut':'Donut',80+P.don*20,9)}}else{P.don=0;P.donA=0}
 ramps(dt);
 const vy0=PV.y,rl0=ax.y,lt0=PV.dot(ax),wz0=PW.dot(fw),air0=P.air;let on=0;bodyHit=0;hitV=wallV=0;P.tipS=go?cl(err/.42,-1,1):0;
 for(let i=0;i<4;i++)on=Math.max(on,sub(dt/4));
 sync();tilt(dt,on,rl0,lt0,wz0,air0,vy0);if(P.fT>0){P.fT-=dt;P.rot+=-PW.dot(ax)*dt}
 if(on||bodyHit){if(P.air>.3&&!(P.fT>0&&clock-P.fA<.4))land(vy0,on);if(on&&!(P.fT>0&&clock-P.fA<.4)){P.air=0;P.fT=0;P.rot=0;P.wallF=0}else if(on)P.air+=dt;else{P.fT=0;P.rot=0;P.wallF=0}}else P.air+=dt;
 if(P.up>.8)P.tum=Math.max(0,P.tum-dt);if(bodyHit>3.2&&clock-P.scr>1.1&&P.tum<1.5){P.scr=clock;P.tum++;Snd.play(bodyHit>6?'crash':'panel',cl(bodyHit/9,.35,1)/P.tum**.5,R(.85,1.05));fx.shake=.18;dust(10);for(let i=0;i<6;i++)chunk(P.x+R(-2,2),P.y+1,P.z+R(-2,2),6,R(.12,.4),i%2?t.col:'#888')}
 // panels: hits hurt what they land on, and roof hits work the whole shell loose
 if(hitV>3&&clock-P.hurtT>.22){P.hurtT=clock;hurt((hitV-2)/9,hitL,P.up<.3?.9:hitV>7?.12:.03)}if(wallV>6&&clock-P.wallH>.6){P.wallH=clock;hurt((wallV-3)/11,wallL,.1)}
 // tipped over: rock back onto the wheels and it's a save, stay down and the round is over
 const down=P.up<.4||(P.up<.75&&on<2&&bodyHit>0&&PV.lengthSq()<2);
 if(down){if(bodyHit||P.inv>0)P.inv+=dt;if(playing&&!P.told&&P.inv>.3){P.told=1;Snd.play('ooh',.9)}if(playing&&P.inv>1.3&&(PV.length()<2||P.inv>3.2))wipeout()}else if(P.up>.8&&on>1){if(playing&&P.told)wow('Great save',300,24);P.inv=0;P.told=0}
 const fr=WH[0].on||WH[1].on,re=WH[2].on&&WH[3].on;if(playing&&re&&!fr&&fw.y>.3){P.wT+=dt;if(P.wT>.7&&!P.wD){P.wD=1;wow('Wheelie',160,14)}if(P.wT>1.7&&P.wD==1){P.wD=2;wow('Sky wheelie',260,16)}}else if(fr){P.wT=0;P.wD=0}
 if(!on&&Math.abs(P.x)<1.6&&!P.hp&&Math.hypot(P.y+1-hoop.y,P.z)<4.8&&P.air>.1){P.hp=1;wow('Ring of fire',350,22);const v=Math.sign(P.vx);fire.blow.value=v*3.4;fire.hot.value=1.75;for(let i=0;i<46;i++){const a=R(6.28);puff(0,hoop.y+Math.cos(a)*5,Math.sin(a)*5,v*R(3,14),R(-1,5),R(-3,3),R(.1,.26),R(.6,1.5),i%2?'#ffc25a':'#ff7a22',1,3,0)}Snd.noise(.8,.7,250,900)}if(Math.abs(P.x)>14)P.hp=0;
 // two-speed gearbox feel: revs climb, drop at the shift, and scream when the tyres leave the dirt
 P.thr=ctl.go||P.fT>0||ctl.wh>0?1:0;pedal(dt,t,playing,go&&!back&&!P.pull,gnd,donut,err);
 P.slip=gnd?cl((WH[0].slip+WH[1].slip+WH[2].slip+WH[3].slip)/3):0;
 P.cd-=dt;P.act=Math.max(0,P.act-dt);for(const k in fx)fx[k]=Math.max(0,fx[k]-dt);if(P.act>.3&&Math.random()<.5)header(1);
 // clods, dust and ruts from each tyre
 for(const w of WH){if(!w.on)continue;const s=w.slip,sp=Math.hypot(P.vx,P.vz);const back_=Math.sign(w.om)||1;
  if(sp>4||s>.2){const vx=-fw.x*back_,vz=-fw.z*back_;
   if(Math.random()<.08+s*.42+sp*.004)dusty(w.gx,w.gy+.35,w.gz,vx*s*6+P.vx*.25+R(-1,1),R(.4,1.4)+s*1.6,vz*s*6+P.vz*.25+R(-1,1),R(1.3,2.2)+s*1.2,R(.9,2.1),R()<.5?'#b98a63':'#cda17a',.3+s*.3,0,2.8);
   // roost: a fan of clods thrown up and back by a spinning tyre
   const nC=s>.12?(s*3.2+R())|0:Math.random()<sp*.006?1:0;for(let i=0;i<nC;i++){const q=R(.4,1),k=ci;chunk(w.gx+R(-.5,.5),w.gy+.15,w.gz+R(-.5,.5),1,R(.05,.13)+(R()<.12?.13:0),['#4d2d1a','#6a4027','#83532f'][R(3)|0],1.3);cd[k].v.set(vx*(4+s*13)*q+P.vx*.35+R(-1.5,1.5),(2.2+s*7)*q,vz*(4+s*13)*q+P.vz*.35+R(-1.5,1.5))}}}
 for(const w of WH){if(w.on&&w.gy-terr(w.gx,w.gz)<.4)stamp(w,w.gx,w.gz,cl(.34+w.N*.045+w.slip*.4,0,.95),w.slip);else w.lm=null}
 if(P.act){if(t.mist&&Math.random()<.9)both(e=>puff(P.x+ax.x*e*1.3,P.y+.4,P.z+ax.z*e*1.3,ax.x*e*R(6,11),R(2,6),ax.z*e*R(6,11),1.2,R(.5,.9),'#ffffff',.5,0,2.4));
  if(t.jet)both(e=>{tA.set(e*.56,1.72+BASE,-3.8).applyQuaternion(PQ);puff(P.x+tA.x,P.y+tA.y,P.z+tA.z,P.vx-fw.x*16,P.vy-fw.y*16,P.vz-fw.z*16,.75,.22,Math.random()<.5?'#ffd98a':'#ff8a2e',.9,0,1.2)})}
 // the ring breathes, throws embers and trails dark smoke
 fire.t.value+=dt;fire.blow.value*=1-1.7*dt;fire.hot.value+=(1-fire.hot.value)*dt*1.6;fireL.intensity=(95+22*Math.sin(clock*13)+16*Math.sin(clock*23.7)+10*Math.sin(clock*41))*fire.hot.value;
 if(Math.random()<.2){const a=R(6.28);puff(R(-.2,.2),hoop.y+Math.cos(a)*5,Math.sin(a)*5,R(-.8,.8),R(2.5,5),R(-.8,.8),R(.1,.2),R(.7,1.5),Math.random()<.6?'#ffb648':'#ff6a1e',1,-.6,0)}
 if(Math.random()<.07){const a=R(-1.1,1.1);dusty(R(-.3,.3),hoop.y+Math.cos(a)*5+2.4,Math.sin(a)*5,R(.2,.8),R(2,3.2),R(-.3,.3),R(1.1,1.8),R(1.4,2.2),'#1c1720',.3)}
 if(fx.pyro&&shells.length<4&&Math.random()<.05)firework();sparkle(dt);
 for(const c of cars){if(c.dirty&&clock-(c.dt||0)>.05){c.dt=clock;dent(c)}if(c.hits&&(c.back-=dt)<0&&Math.hypot(P.x-c.x,P.z-c.z)>18){c.r.fill(1);c.hits=0;c.hitT=-9;dent(c);for(let i=0;i<8;i++)puff(c.x+R(-2,2),1,c.z+R(-2,2),0,2,0,2.5,.7,'#fff',.6)}}
 stuff(dt);scrap(dt);
 for(let i=0;i<NP;i++){const q=pd[i];if(q.l<=0){if(ps[i]){ps[i]=0;pc[i*4+3]=0}continue}q.l-=dt;q.vy-=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(!q.g){q.vx*=.97;q.vz*=.97}const u=1-q.l/q.L;pp[i*3]=q.x;pp[i*3+1]=q.y;pp[i*3+2]=q.z;ps[i]=Math.max(.05,q.s*(1+u*q.gr));pc[i*4]=q.r;pc[i*4+1]=q.G;pc[i*4+2]=q.b;pc[i*4+3]=q.a*(q.k?Math.min(1,u*9)*(1-u)**1.4:1-u*u);pk[i*2]=q.k;if(q.k)pk[i*2+1]=(q.ro+=q.rv*dt)}
 for(const q of cd)if(q.l>0){q.l-=dt;if(q.f){q.v.y=Math.max(-3.5,q.v.y-9*dt);q.v.x*=.98;q.v.z*=.98}else q.v.y-=20*dt;q.p.addScaledVector(q.v,dt);q.r.addScaledVector(q.w,dt);const h=q.f?0:terr(q.p.x,q.p.z);if(q.p.y<h+.1){q.p.y=h+.1;q.v.y*=-.35;q.v.x*=.7;q.v.z*=.7;q.w.multiplyScalar(.6)}}
 // the crowd slowly calms down
 if(playing){quiet+=dt;hype=cl(hype-(quiet>2.5?4.5:1.2)*dt,6,100);if(hype<70)wild=false;for(const k in seen)seen[k]=Math.max(0,seen[k]-dt*.07);if(comboT>0&&(comboT-=dt)<=0)combo=0;
  const b4=Math.ceil(time);time-=dt;if(time<10&&Math.ceil(time)<b4)Snd.tone('square',[[0,660]],.12,.12,1800);if(time<=0)finish()}
 crowdU.h.value+=((mode=='end'?.95:mode=='start'?.35:hype/100)-crowdU.h.value)*cl(dt*2.5);crowdU.t.value=clock}
function chunkBall(){const c=['#ff6fae','#fff0c9','#8a5134','#7fe3cf'][R(4)|0];for(let i=0;i<2;i++)puff(P.x,P.y+6,P.z,R(-7,7)+P.vx,R(8,15),R(-7,7)+P.vz,1.5,1.7,c,1,17,0)}
function dust(n){for(let i=0;i<n;i++){const a=R(6.28),e=R(.4,1);dusty(P.x+Math.cos(a)*2.2,terr(P.x,P.z)+.3,P.z+Math.sin(a)*2.4,Math.cos(a)*7*e,R(.5,2.2),Math.sin(a)*7*e,R(2,3.4),R(1,2.2),i%3?'#b98a63':'#d0a37b',.5,0,2)}}
function tilt(dt,on,roll,lat,wz,air,vy){
 if(!on&&air<=0)P.crook=cl(Math.abs(roll)*1.5+Math.abs(wz)*.3+Math.abs(lat)*.015-.12); // a crooked take-off stays crooked in the air
 if(P.gone&&P.up>.9&&on>2)P.gone=0;
 if(!P.tip){
  // touching down: low side, sideways slide and a hard drop all add up
  if(on&&air>.3&&vy<-2&&P.up>.3&&!(P.fT>0)){const b=-roll*1.55+lat*.05,B=Math.abs(b)+cl((-vy-8)/5)*.12+R(-.1,.1);if(B>TIP.edge)tipUp(Math.sign(b),(B-TIP.edge)/.55)}
  // running along the side of a ramp or over the end of a car with one side in the air
  const L=WH[0].on||WH[2].on,Q=WH[1].on||WH[3].on;P.edgeT=L!=Q&&Math.abs(ax.y)>.56&&Math.hypot(P.vx,P.vz)>8?P.edgeT+dt:0;if(P.edgeT>.2){P.edgeT=0;tipUp(-Math.sign(ax.y),cl((Math.abs(ax.y)-.6)*2))}
  // already going over for any other reason: slow it to a teeter so there is always a moment to save it
  if(on&&L!=Q&&!P.gone&&!(P.fT>0)&&P.up>.35){const d=-Math.sign(ax.y),w=-PW.dot(fw)*d;if(Math.abs(ax.y)>.62&&w>.15)tipUp(d,0,true)}
  return}
 P.tipT+=dt;if(P.lean>.5&&!P.gasp){P.gasp=1;Snd.play('ooh',.9);buzz(60,0)}
 if(P.lean>1.22||P.up<.2){P.tip=0;P.gone=1;P.gasp=0;P.tipCd=clock+1}
 else if(P.tipT>.25&&P.lean<.13&&on>1){P.tip=0;P.gasp=0;P.tipCd=clock+2.2;if(P.tipMax>.56){P.told=0;fx.shake=.2;dust(12);Snd.play('land',.8,.9);wow(P.tipMax>.95?'Epic save':'Save',P.tipMax>.95?600:400,P.tipMax>.95?30:24)}}}
function land(v,on){const a=P.air,im=-v;if(im>8)hurt((im-7.5)/9,null,.09);if(im>3){dust(Math.min(30,im*2.4|0));for(let i=0;i<10;i++)chunk(P.x+R(-2,2),P.y-1.2,P.z+R(-2,2),4,R(.12,.34),'#5a3520');if(im>8){Snd.play('land',cl(im/14,.4,1),.85);buzz(45,0)}fx.shake=cl(im/26,0,.4)}
 if(on&&P.up>.45){if(P.rot>4.4){P.flips++;wow(P.wallF?'Wall flip':P.rot>10?'Double backflip':'Backflip',P.wallF?650:500,30)}else if(a>.75)wow(a>1.9?'Mega air':a>1.3?'Huge air':'Big air',a*150,9+a*7)}}
function press(c,lx,lz,j,v){const sx=c.W*2/(GX-1),sz=c.L*2/(GZ-1);for(let b=0;b<GZ;b++)for(let a=0;a<GX;a++){const d=Math.hypot(-c.W+a*sx-lx,(-c.L+b*sz-lz)*.9);if(d<1.05){const k=b*GX+a,n=Math.max(c.big?.34:.38,c.r[k]-j*(c.big?.8:1.25)*(1.15-d));if(n<c.r[k]){c.r[k]=n;c.dirty=1}}}
 c.back=16;if(!c.hits){c.hits=1;{const q=side(c.x,c.z);Snd.play('crush',c.big?1.1:.95,c.big?.72:R(.88,1.15),q);if(c.big)Snd.play('glass',.6,.9,q,.05)}fx.shake=.18;for(let i=0;i<(c.big?18:12);i++)chunk(c.x+R(-1.2,1.2),1.5,c.z+R(-1.5,1.5),5,R(.08,.32),[c.col,'#b9e4ff','#999'][i%3]);
  combo++;comboT=2;if(c.nm)wow(c.nm,{bus:300,camper:220,van:160}[c.big],c.big=='bus'?20:14);else wow(combo>1?'Car crush x'+combo:'Car crush',90+combo*30,7+combo*2)}else if(v>2.5&&clock-c.hitT>.4)Snd.play('panel',.4,R(.7,1),side(c.x,c.z));if(v>2.5)c.hitT=clock}
function stuff(dt){const sp=Math.hypot(P.vx,P.vz);for(const o of things){const m=o.m;const dx=m.position.x-P.x,dz=m.position.z-P.z,D=Math.hypot(dx,dz);
  if(D<o.r+2.5&&Math.abs(m.position.y-P.y)<o.r+2&&clock-o.t>.25&&sp>2){o.t=clock;const f=o.live;o.live=1;o.v.set(dx/D*sp*.5+P.vx*.75,R(5,8)+sp*.3,dz/D*sp*.5+P.vz*.75);o.w.set(R(-7,7),R(-4,4),R(-7,7));
   if(o.kind=='ball'){o.v.multiplyScalar(1.1);Snd.tone('sine',[[0,190],[.18,85]],.9,.25);PV.multiplyScalar(.96);if(clock-(o.sc||-9)>2){o.sc=clock;wow('Boing',80,7)}}
   else{PV.multiplyScalar(.985);if(!f){o.back=14;Snd.play(o.kind=='pot'?'panel':'clank',.8,o.kind=='pot'?.75:.7,side(m.position.x,m.position.z));for(let i=0;i<7;i++)chunk(m.position.x,m.position.y+1,m.position.z,6,R(.15,.4),o.kind=='pot'?'#2f9fe0':'#ff6a1a');if(o.kind=='pot'){for(let i=0;i<12;i++)puff(m.position.x,1,m.position.z,R(-3,3),R(9,15),R(-3,3),.8,1.2,'#6fc7ff',.9,17);combo++;comboT=1.6;wow('Potty smash',110,11)}else wow('Smash',50,4)}}}
  if(o.live){o.v.y-=(o.kind=='ball'?13:22)*dt;m.position.addScaledVector(o.v,dt);m.rotation.x+=o.w.x*dt;m.rotation.z+=o.w.z*dt;const bot=o.kind=='ball'?o.r:.5,h=ground(m.position.x,m.position.z)+bot;
   if(m.position.y<h){m.position.y=h;if(o.v.y<-3)o.v.y*=o.kind=='ball'?-.72:-.35;else o.v.y=0;const q=o.kind=='ball'?.985:.8;o.v.x*=q;o.v.z*=q;o.w.multiplyScalar(o.kind=='ball'?.98:.7)}
   const e=edge(m.position.x,m.position.z)+o.r;if(e>0&&m.position.y<14){const L=Math.hypot(m.position.x,m.position.z);m.position.x-=m.position.x/L*e;m.position.z-=m.position.z/L*e;o.v.x*=-.6;o.v.z*=-.6}
   if(o.kind!='ball'&&(o.back-=dt)<0&&Math.hypot(P.x-o.x,P.z-o.z)>16){o.live=0;m.position.set(o.x,o.y,o.z);m.rotation.set(0,0,0);o.v.set(0,0,0)}}}}

/* --- draw --- */
const look=V(0,0,0),cp=V(-60,8,0);let hudT=0;
function pose(){const t=TR[cur],g=t.g;g.position.copy(PP);g.quaternion.copy(PQ);
 t.body.position.set(Math.sin(clock*43)*.004*(1+P.rpm*2),BASE+Math.sin(clock*57)*.008*(1+P.rpm*1.5),0);
 t.ax.forEach((a,i)=>{const L=WH[i*2],R_=WH[i*2+1],z=(i?-1:1)*LZ;for(const w of[L,R_])w.vL+=(w.L-w.vL)*.6;const yl=MY-L.vL,yr=MY-R_.vL,y=(yl+yr)/2,rz=Math.atan2(yl-yr,2*LX);a.position.set(0,y,z);a.rotation.z=rz;
  a.w.forEach((h,j)=>{h.rotation.y=i?-ctl.st*.4:ctl.st;h.m.rotation.x=WH[i*2+j].spin});
  for(const[s,d,A,B]of a.sh){const by=y+s*rz*.98+.12,bz=z+d*.2,tx=s*.84,ty=1.02,tz=z+d*.33,bx=s*.98,l=Math.hypot(tx-bx,ty-by,tz-bz),k=Math.min(.86,.72/l);setBar(A,tx,ty,tz,tx+(bx-tx)*k,ty+(by-ty)*k,tz+(bz-tz)*k);setBar(B,tx+(bx-tx)*k*.9,ty+(by-ty)*k*.9,tz+(bz-tz)*k*.9,bx,by,bz)}
  const q=Math.sign(z);for(const[s,A,B]of a.lk){setBar(A,s*.5,-.14,q*.45,s*.92,y+s*rz*.92-.16,z);setBar(B,s*.45,.3,q*.7,s*.42,y+.3,z)}setBar(a.ds,0,.05,q*.5,0,y+.02,z-q*.3)})}
const lead={x:0,z:0};function camera(dt){const port=innerHeight>innerWidth;if(mode=='play'||mode=='end'){let y=mode=='end'?camYaw+dt*.35:camYaw;if(mode=='play'&&!ptr.held&&!P.spun&&!keys.Shift){const vh=Math.hypot(P.vx,P.vz),yw=P.fT||P.up<.4?camYaw:P.rev>0||P.pull&&PV.dot(fw)<0?camYaw:P.yaw,e=Math.atan2(Math.sin(yw-camYaw),Math.cos(yw-camYaw));y+=e*cl(dt*(1.7+vh*.1));const sd=(1-Math.cos(yw-y))/2;lead.x+=(P.vx*.42*sd-lead.x)*cl(dt*2.5);lead.z+=(P.vz*.42*sd-lead.z)*cl(dt*2.5)}camYaw=y;
  const D=(port?18:drive=='thumb'?14.6:13.2)+Math.min(5,P.air*3.5),H=(port?7.8:5);let x=P.x+lead.x-Math.sin(y)*D,z=P.z+lead.z-Math.cos(y)*D,h=P.y*.75+H;const e=edge(x,z)+1;if(e>0){const k=cl(e/D);x+=Math.sin(y)*e*.9;z+=Math.cos(y)*e*.9;h+=e*.4}h=Math.max(h,terr(x,z)+3);
  const q=1-Math.exp(-dt*9);cp.x+=(x-cp.x)*q;cp.z+=(z-cp.z)*q;cp.y+=(h-cp.y)*(1-Math.exp(-dt*5));look.lerp(V(P.x+lead.x+Math.sin(y)*5,P.y*.85+(port?1:2),P.z+lead.z+Math.cos(y)*5),1-Math.exp(-dt*12))}
 else{const a=clock*.22+2.5,D=port?14.5:12.5;cp.set(P.x+Math.sin(a)*D,3.2,P.z+Math.cos(a)*D);look.set(P.x,port?1.6:.7,P.z)}
 cam.position.copy(cp);if(!calm&&mode=='play'&&P.load*P.rpm>.55){const q=(P.load*P.rpm-.55)*.05;cam.position.y+=Math.sin(clock*88)*q;cam.position.x+=Math.sin(clock*71)*q*.7}if(fx.shake&&!calm){cam.position.y+=Math.sin(clock*70)*fx.shake*.8;cam.position.x+=Math.sin(clock*57)*fx.shake*.5}cam.lookAt(look);
 sun.position.set(P.x+16,40,P.z+12);sun.target.position.set(P.x,0,P.z)}
function hud(dt){const th=mode=='play'&&P.th,rg=$('ring');rg.hidden=mode!='play'||drive!='thumb'||!!P.over;{const x=th?th.side:0,y=th?th.dy:0,k=Math.min(1,(RING-14)/(Math.hypot(x,y)||1));$('knob').style.transform=`translate(${x*k}px,${y*k}px)`;rg.classList.toggle('held',!!th);rg.classList.toggle('brake',!!th&&th.pull);rg.classList.toggle('sl',P.tip>0&&P.lean>.3);rg.classList.toggle('sr',P.tip<0&&P.lean>.3);
  let lost=false;if(!th)for(const f of fingers.values())if(clock-f.t>.35)lost=true;rg.classList.toggle('here',lost)}
 shown+=(score-shown)*cl(dt*9);$('score').textContent=Math.round(shown).toLocaleString('en-US');$('fill').style.width=hype+'%';$('fill').style.background=hype>75?'#ff4b2b':hype>45?'#ff9a1f':'#ffc91f';$('meter').setAttribute('aria-valuenow',Math.round(hype));const m='x'+(1+Math.floor(hype/25));if($('mult').textContent!=m){$('mult').textContent=m;$('mult').style.transform='scale(1.3)';setTimeout(()=>$('mult').style.transform='',150)}const s=Math.max(0,Math.ceil(time));$('time').textContent=(s/60|0)+':'+String(s%60).padStart(2,'0')}
function draw(dt){if(lifted!==(mode!='start'&&drive=='thumb'&&innerWidth>innerHeight))lift();drawMarks();pose();camera(dt);for(let i=0;i<NC;i++){const q=cd[i];if(q.l>-1){if(q.l<=0){q.l=-2;O.scale.setScalar(0)}else{O.position.copy(q.p);O.rotation.set(q.r.x,q.r.y,q.r.z);const k=q.s*cl(q.l*3);O.scale.set(k*1.2,q.f?k*.12:k*.75,k)}O.updateMatrix();chunks.setMatrixAt(i,O.matrix)}}chunks.instanceMatrix.needsUpdate=true;for(const a of['position','col','size','kd'])pg.attributes[a].needsUpdate=true;hud(dt);
 Snd.update(P.rpm,P.load,crowdU.h.value,P.slip,TR[cur].pitch,mode=='play'?1:.6);gl.render(S,cam);shT=false}
// on a sideways phone the picture slides up during a round, so the truck drives above the thumb pad and not underneath it
let lifted=null;function lift(){const w=innerWidth,h=innerHeight,on=mode!='start'&&drive=='thumb'&&w>h,k=on?Math.round(Math.min(74,h*.17)):0;lifted=on;cam.setViewOffset(w,h,0,k,w,h)}
function size(){const w=innerWidth,h=innerHeight;gl.setPixelRatio(dpr);gl.setSize(w,h,false);cam.aspect=w/h;cam.fov=h>w?64:55;lift();pm.uniforms.k.value=h*dpr/(2*Math.tan(cam.fov*PI/360))}
addEventListener('resize',size);
let last=0,acc=0,slow=0,n=0,jam=0;function frame(t){requestAnimationFrame(frame);if(document.hidden||window.__hold)return;const raw=(t-last)/1000,dt=Math.min(.07,raw||.016);last=t;acc+=dt;while(acc>=1/60){step(1/60);acc-=1/60}draw(dt);
 // a device that can barely keep up drops resolution after a handful of pictures; milder slowness is judged over 90
 if(raw>.09&&raw<3){if(++jam>=4&&dpr>.5){dpr=Math.max(.5,dpr*.6);size();jam=0}}else jam=0;
 if(raw<.2){slow+=raw;if(++n==90){if(slow/90>.026&&dpr>.8){dpr=Math.max(.8,dpr*.8);size()}slow=n=0}}}
document.addEventListener('visibilitychange',()=>{Snd.suspend(document.hidden);last=performance.now()});

function begin(){try{localStorage.setItem('stompers-truck',TR[cur].name)}catch{}$('start').classList.remove('on');$('end').classList.remove('on');$('hud').hidden=false;fixUp();reset(-55,0,PI/2);camYaw=PI/2;cp.set(-69,6,0);look.set(-49,3,0);lead.x=lead.z=0;score=shown=0;hype=18;time=120;seen={};wild=false;mode='play';$('pick').hidden=true;mClear=true;ptr.on=false;thumb.clear();board("LET'S GO!");pop('Go!',0);Snd.start().then(()=>{if(clock<9e9)Snd.cheer(.9)}).catch(()=>{})}
function wipeout(){P.over=1;ptr.on=false;thumb.clear();P.thr=0;const c=TR[cur];wow('Big crash',300,30);pop('Wipeout!',0);board('WIPEOUT!');Snd.cheer(1);setTimeout(()=>{if(mode=='play'&&P.over)finish(true)},1900)}
function finish(crash){mode='end';$('pick').hidden=false;$('why').textContent=crash?'Wipeout!':'What a show!';ptr.on=false;thumb.clear();const top=score>best;if(top){best=score;try{localStorage.setItem('stompers-best',best)}catch{}}const n=score>=20000?3:score>=7000?2:1;
 $('cups').innerHTML=[1,2,3].map(i=>`<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="${i<=n?'#ffc91f':'#ffffff30'}"><path d="M12 6h24v12c0 9-5 14-12 14S12 27 12 18z"/><path d="M21 30h6v7h-6zM14 37h20v6H14z"/></g><path d="M12 10H5c0 9 3 13 8 13M36 10h7c0 9-3 13-8 13" fill="none" stroke="${i<=n?'#ffc91f':'#ffffff30'}" stroke-width="3.500"/></svg>`).join('');
 $('final').textContent=score.toLocaleString('en-US');$('best').textContent=top?'New best show!':'Best show: '+best.toLocaleString('en-US');$('end').classList.add('on');$('hud').hidden=true;board('WHAT A','SHOW!');confetti(140);fx.pyro=9;Snd.cheer(1)}
$('go').onclick=begin;$('again').onclick=begin;$('snd').onclick=()=>$('snd').classList.toggle('off',Snd.mute());

/* --- truck buttons use real pictures of the trucks --- */
const slug=t=>t.name.toLowerCase().replace(/ /g,'-'),pic=u=>window.INLINE?.[u]||u;
$('pick').innerHTML=TR.map(t=>`<button aria-label="${t.name}" aria-pressed="false"><img alt="" draggable="false" src="${pic('img/'+slug(t)+'.webp')}"></button>`).join('');
[...$('pick').children].forEach((b,i)=>b.onclick=()=>choose(i));
// draws one truck on its own; tools/pictures.mjs uses it to make the picker images
function portrait(i,w=320,h=240,fov=25){swap(i,true);const t=TR[i],s=new T.Scene(),c=new T.PerspectiveCamera(fov,w/h,1,60);lights(s);s.environment=S.environment;gl.setPixelRatio(1);gl.setSize(w,h,false);gl.setClearColor(0,0);S.remove(t.g);s.add(t.g);t.g.position.set(0,0,0);t.g.quaternion.identity();t.ax.forEach((a,k)=>a.position.set(0,-.62,(k?-1:1)*LZ));c.position.set(9.6,3.7,12.4);c.lookAt(0,.95,0);gl.render(s,c);gl.render(s,c);const u=$('c').toDataURL('image/webp',.86);S.add(t.g);size();return[slug(t),u]}
const setDrive=d=>{drive=d;thumb.clear();ptr.on=false;for(const b of $('drive').children)b.setAttribute('aria-pressed',b.value==d);try{localStorage.setItem('stompers-drive',d)}catch{}};for(const b of $('drive').children)b.onclick=()=>setDrive(b.value);setDrive(drive);
size();mode='start';{let i=0;try{i=Math.max(0,TR.findIndex(t=>t.name==localStorage.getItem('stompers-truck')))}catch{}cur=i;swap(i,true)}reset(-46,0,PI/2);for(let i=0;i<90;i++)step(1/60);board('STADIUM','STOMPERS');document.fonts?.ready.then(()=>board('STADIUM','STOMPERS'));
$('start').classList.add('on');$('load').remove();
window.__g={TIP,pad:(x,y)=>{if(x===null)return thumb.clear();if(!fingers.has('t')){fingers.set('t',{x0:0,y0:0,t:clock,moved:true});leadF='t'}Object.assign(fingers.get('t'),{x:pad.x+x,y:pad.y+y})},tipUp,fire,shells,launch,portrait,setDrive,thumb,fingers,TR,junk,hurt,things,S,cam,P,camera,terr,ground,markRT,PP,PV,PQ,PW,WH,ctl,reset,fly,step,draw,begin,action,choose,swap,ptr,keys,cars,fx,get s(){return{score,hype,time,mode,camYaw}},set hype(v){hype=v},set time(v){time=v},gl};
requestAnimationFrame(frame);setTimeout(()=>Snd.prep(),700);
})();
