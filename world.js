'use strict';
/* World: renderer, light, steppe terrain, crops, trees, village, particles and film look.
   Units are metres, -Z is north, +X is east. The playable map is 3200 m square. */
const T3=THREE, V=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z);
const {sin,cos,abs,min,max,hypot,atan2,floor,sqrt,PI,sign,exp,round}=Math, TAU=PI*2, D2R=PI/180;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const wrap=a=>atan2(sin(a),cos(a)), seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const isTouch=matchMedia('(pointer:coarse)').matches;

const gl=new T3.WebGLRenderer({canvas:document.getElementById('game'),antialias:false,powerPreference:'high-performance'});
gl.autoClear=false;gl.toneMapping=T3.NoToneMapping;gl.shadowMap.enabled=true;gl.shadowMap.type=T3.PCFSoftShadowMap;
const scene=new T3.Scene(), cam=new T3.PerspectiveCamera(55,1,.15,14000);
const sun=new T3.DirectionalLight(0xffffff,6);scene.add(sun,sun.target);sun.castShadow=true;const SM=isTouch?2048:4096;sun.shadow.mapSize.set(SM,SM);sun.shadow.bias=-.00025;sun.shadow.normalBias=.06;

/* ---------- noise ---------- */
const NS=256;const noise=(()=>{const d=new Uint8Array(NS*NS*4),r=seeded(7),lat=Array.from({length:3},()=>Float32Array.from({length:16384},()=>r()));
 const vn=(l,x,y,p)=>{const X=floor(x),Y=floor(y),f=x-X,g=y-Y,u=f*f*(3-2*f),v=g*g*(3-2*g),a=(i,j)=>lat[l][((Y+j)%p)*128+((X+i)%p)];return lerp(lerp(a(0,0),a(1,0),u),lerp(a(0,1),a(1,1),u),v)};
 for(let y=0;y<NS;y++)for(let x=0;x<NS;x++){const i=(y*NS+x)*4;let a=0,b=0,c=0,w=.5;for(let o=0;o<5;o++){const p=4<<o;a+=w*vn(0,x/NS*p,y/NS*p,p);if(o<4)b+=w*vn(1,x/NS*p*2,y/NS*p*2,p*2);c+=w*abs(vn(2,x/NS*p,y/NS*p,p)*2-1);w/=2}d[i]=a*255;d[i+1]=b*265;d[i+2]=255-c*330;d[i+3]=r()*255}
 const t=new T3.DataTexture(d,NS,NS,T3.RGBAFormat);t.wrapS=t.wrapT=T3.RepeatWrapping;t.magFilter=T3.LinearFilter;t.minFilter=T3.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;t.raw=d;return t})();
const nz=(x,y,c=0)=>{x=((x%1)+1)%1*NS;y=((y%1)+1)%1*NS;const X=floor(x),Y=floor(y),f=x-X,g=y-Y,a=(i,j)=>noise.raw[(((Y+j)%NS)*NS+(X+i)%NS)*4+c]/255;return lerp(lerp(a(0,0),a(1,0),f),lerp(a(0,1),a(1,1),f),g)};

/* ---------- map data ---------- */
const HN=801,HC=4,HO=1600,HB=new Float32Array(HN*HN),HM=new Float32Array(HN*HN),TY=new Uint8Array(HN*HN*4);
const hHalf=new Uint16Array(HN*HN),hTex=new T3.DataTexture(hHalf,HN,HN,T3.RedFormat,T3.HalfFloatType);hTex.magFilter=hTex.minFilter=T3.LinearFilter;
const tyTex=new T3.DataTexture(TY,HN,HN,T3.RGBAFormat);tyTex.magFilter=tyTex.minFilter=T3.LinearFilter;
// Trample map: a 384 m window around the player that records track marks (R) and shell scorch (G).
const KN=512,KL=384,kD=new Uint8Array(KN*KN*4),kTex=new T3.DataTexture(kD,KN,KN,T3.RGBAFormat);kTex.wrapS=kTex.wrapT=T3.RepeatWrapping;kTex.magFilter=kTex.minFilter=T3.LinearFilter;
const UN={uSun:{value:V(0,1,0)},uSunC:{value:V(1,1,1)},uZen:{value:V()},uHor:{value:V()},uFog:{value:2e-4},uT:{value:0},uOver:{value:0},uWet:{value:0},uNoise:{value:noise},uH:{value:hTex},uTy:{value:tyTex},uK:{value:kTex},uEye:{value:V()},uKC:{value:V()},uCt:{value:null},uHo:{value:Array.from({length:24},()=>new T3.Vector4())},uCity:{value:0},uHull:{value:new T3.Vector4(1e5,1e5,1,0)}};
const COMMON=`
uniform vec3 uSun,uSunC,uZen,uHor,uEye,uKC;uniform float uFog,uT,uOver,uWet;uniform sampler2D uNoise,uH,uTy,uK,uCt;uniform float uCity;
vec3 skyCol(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-y*3.6));float m=max(dot(d,uSun),0.),h=exp(-y*3.);return c+uSunC*(pow(m,5.)*.2*h+pow(m,40.)*.2+pow(m,350.)*.4)*(1.-uOver*.93);}
vec3 haze(vec3 c,vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);v/=max(d,.001);float f=1.-exp(-pow(d*uFog,1.2));return mix(c,skyCol(vec3(v.x,max(v.y,.012),v.z)),f);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 mapUV(vec2 p){return (p+1600.)/3204.+.5/801.;}
vec2 tramp(vec2 p){vec2 k=texture2D(uK,p/384.).rg;return k*step(max(abs(p.x-uKC.x),abs(p.y-uKC.z)),186.);}
`;
function pbr(o,k={}){const m=new T3.MeshStandardMaterial(o);m.onBeforeCompile=s=>{Object.assign(s.uniforms,UN);
  let v=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vWP,vWN,vOP;${k.vd||''}`).replace('#include <project_vertex>',`#include <project_vertex>
   {vec4 w=vec4(transformed,1.);vec3 wn=objectNormal;
   #ifdef USE_INSTANCING
   w=instanceMatrix*w;wn=mat3(instanceMatrix)*wn;
   #endif
   vWP=(modelMatrix*w).xyz;vWN=normalize(mat3(modelMatrix)*wn);vOP=position;}`);if(k.b)v=v.replace('#include <begin_vertex>','#include <begin_vertex>\n'+k.b);if(k.nv)v=v.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+k.nv);s.vertexShader=v;
  let f=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWP,vWN,vOP;${COMMON}${k.fd||''}`).replace('#include <opaque_fragment>','outgoingLight=haze(outgoingLight,vWP);\n#include <opaque_fragment>');
  for(const[a,b]of[['color_fragment',k.c],['roughnessmap_fragment',k.r],['metalnessmap_fragment',k.m],['emissivemap_fragment',k.e],['normal_fragment_maps',k.n]])if(b)f=f.replace(`#include <${a}>`,`#include <${a}>\n${b}`);s.fragmentShader=f};m.customProgramCacheKey=()=>k.key||'p';return m}
const shader=(v,f,o={})=>new T3.ShaderMaterial({uniforms:{...UN,...(o.u||{})},vertexShader:v,fragmentShader:COMMON+f,...o.m});

/* ---------- sky and light ---------- */
const SKYF=env=>`varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);
 ${env?'if(d.y<0.)c=mix(uHor*.4,vec3(.17,.14,.075)*(uHor+.15),smoothstep(0.,-.25,d.y));':`float m=dot(d,uSun);c+=uSunC*smoothstep(.99988,.99996,m)*26.*(1.-uOver);
 if(d.y>.005){vec2 p=d.xz/(d.y+.12);vec2 w=vec2(uT*.0009,uT*.0004);float a=texture2D(uNoise,p*.06+w).r,b=texture2D(uNoise,p*.19+w*1.7).g,e=texture2D(uNoise,p*.5+w*2.).r,n=a*.58+b*.3+e*.14;
  float lo=mix(.47,.2,uOver),k=smoothstep(lo,lo+.12,n);float a2=texture2D(uNoise,p*.06+w+uSun.xz*.02).r*.58+b*.3+e*.14;float sh=clamp(.5+(n-a2)*5.-(n-lo)*1.6,0.,1.);
  vec3 cl=mix(uHor*.5+uZen*.35,uHor*.55+uSunC*(.85+.5*pow(max(m,0.),8.)),sh);cl=mix(cl,(uHor*.62+uZen*.3)*(.62+.6*(1.-n)),uOver);c=mix(c,cl,k*smoothstep(.0,.16,d.y)*mix(.85,.97,uOver));}`}
 gl_FragColor=vec4(c,1.);}`;
const SKYV='varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const dome=new T3.Mesh(new T3.SphereGeometry(1,48,32),shader(SKYV,SKYF(0),{m:{side:T3.BackSide,depthWrite:false,depthTest:false}}));dome.scale.setScalar(12000);dome.renderOrder=-10;dome.frustumCulled=false;scene.add(dome);
const envScene=new T3.Scene();envScene.add(new T3.Mesh(new T3.SphereGeometry(40,32,24),shader(SKYV,SKYF(1),{m:{side:T3.BackSide}})));
const pmrem=new T3.PMREMGenerator(gl);let envRT=null;
const TIMES={dawn:{el:13,az:72,sc:[1,.74,.46],si:5.6,zen:[.1,.2,.4],hor:[.68,.6,.5],fog:2.5e-4,over:0,ex:.86},noon:{el:47,az:150,sc:[1,.93,.8],si:6.4,zen:[.1,.24,.5],hor:[.6,.62,.6],fog:2.1e-4,over:.12,ex:.78},rain:{el:42,az:200,sc:[.8,.85,.9],si:1.1,zen:[.3,.34,.38],hor:[.48,.51,.53],fog:3.9e-4,over:1,ex:.95,wet:1},dusk:{el:8,az:262,sc:[1,.54,.24],si:5.4,zen:[.1,.17,.34],hor:[.74,.5,.34],fog:2.6e-4,over:.05,ex:.92}};
let time=TIMES.dawn;
function setTime(k){time=TIMES[k];const e=time.el*D2R,a=time.az*D2R;UN.uSun.value.set(cos(e)*sin(a),sin(e),-cos(e)*cos(a));UN.uSunC.value.fromArray(time.sc);UN.uZen.value.fromArray(time.zen);UN.uHor.value.fromArray(time.hor);UN.uFog.value=time.fog;UN.uOver.value=time.over;UN.uWet.value=time.wet||0;sun.color.setRGB(...time.sc);sun.intensity=time.si;const n=pmrem.fromScene(envScene,0,1,100);envRT?.dispose();envRT=n;scene.environment=n.texture;rain.visible=!!time.wet}
function aimSun(x,y,z,R){const s=sun.shadow.camera,t=2*R/SM,S=UN.uSun.value;if(s.right!==R){Object.assign(s,{left:-R,right:R,top:R,bottom:-R,near:10,far:1400});s.updateProjectionMatrix()}x=round(x/t/8)*t*8;z=round(z/t/8)*t*8;sun.target.position.set(x,y,z);sun.position.set(x+S.x*700,y+S.y*700,z+S.z*700)}

/* ---------- terrain ---------- */
let MP={seed:1,balka:0,flat:[]};
function hfun(x,z){const s=MP.seed*.137;let h=(nz(x/3900+s,z/3900+s*1.7)-.47)*74+(nz(x/1050+s*2,z/1050)-.47)*17+(nz(x/210,z/210+s,1)-.45)*2.3;
 if(MP.balka){const c=MP.balka+150*sin(z*.0031+MP.seed)+60*sin(z*.0083),d=abs(x-c);h-=8.5*smooth(95,12,d)}
 h+=smooth(1700,6000,hypot(x,z))*(nz(x/5200+.2,z/5200+.6)-.35)*130;if(MP.city)h=lerp(h*.35,0,smooth(640,430,max(abs(x),abs(z))));for(const[fx,fz,r,fh]of MP.flat){const d=hypot(x-fx,z-fz);if(d<r*2)h=lerp(h,fh,smooth(r*2,r*.6,d))}return h}
function grid(A,x,z){x=clamp((x+HO)/HC,0,HN-1.001);z=clamp((z+HO)/HC,0,HN-1.001);const i=floor(x),j=floor(z),f=x-i,g=z-j,k=j*HN+i;return lerp(lerp(A[k],A[k+1],f),lerp(A[k+HN],A[k+HN+1],f),g)}
const gh=(x,z)=>abs(x)<HO&&abs(z)<HO?grid(HB,x,z):hfun(x,z);
const terrC=(far)=>`{vec2 p=vWP.xz;float a=texture2D(uNoise,p*.0009).r,b=texture2D(uNoise,p*.011).g,cc=texture2D(uNoise,p*.07).r,dd=texture2D(uNoise,p*.43).g,ee=texture2D(uNoise,p*1.9).r;float D=length(vWP-cameraPosition),nr=exp(-D*.018),md=exp(-D*.0035);
 vec3 gr=mix(vec3(.105,.108,.036),vec3(.225,.185,.085),smoothstep(.3,.68,a*.6+b*.45));gr*=.72+.55*mix(.5,cc,md);vec3 wh=mix(vec3(.4,.285,.11),vec3(.5,.37,.16),b)*(.72+.5*mix(.5,cc,md));
 vec3 sf=mix(vec3(.06,.085,.022),vec3(.3,.2,.02),smoothstep(.55,.72,mix(.56,dd,md)));vec3 di=mix(vec3(.085,.064,.045),vec3(.2,.155,.105),smoothstep(.25,.75,b*.5+cc*.5))*(.7+.55*mix(.5,dd,nr));
 ${far?`vec2 fq=mat2(.92,.39,-.39,.92)*p/vec2(420.,260.);vec2 fi=floor(fq),ff=abs(fract(fq)-.5);float h=h21(fi);vec3 c=h<.42?wh:h<.55?sf:h<.68?di*1.1:gr;c=mix(c,vec3(.035,.05,.02),smoothstep(.48,.492,max(ff.x,ff.y))*step(.4,h21(fi+3.)));c=mix(c,vec3(.03,.045,.018),smoothstep(.56,.6,texture2D(uNoise,p*.00043).g*.7+b*.3));`:
 `vec4 t=texture2D(uTy,mapUV(p+(vec2(b,cc)-.5)*7.));vec3 c=mix(gr,wh,smoothstep(.3,.7,t.r));c=mix(c,sf,smoothstep(.3,.7,t.a));c=mix(c,di,smoothstep(.25,.75,t.g+(dd-.5)*.5*step(.05,t.g)));
 c=mix(c,vec3(.05,.042,.034)*(.6+dd),smoothstep(.3,.8,t.b+(cc-.5)*.5*step(.05,t.b)));
 vec2 k=tramp(p);c=mix(c,vec3(.11,.082,.055)*(.55+.8*dd),k.r*.85);c=mix(c,vec3(.03,.025,.021)*(.6+dd),smoothstep(.2,.8,k.g+(dd-.5)*.35*step(.03,k.g)));
 c*=.8+.4*mix(.5,ee,nr);tB=max(max(k.r,t.g),t.b);
 if(uCity>.5&&max(abs(p.x),abs(p.y))<414.){vec4 q=texture2D(uCt,(p+416.)/832.);vec2 s=p*vec2(6.2,8.5);s.x+=.5*mod(floor(s.y),2.);s+=(vec2(cc,dd)-.5)*.5;vec2 f=abs(fract(s)-.5);float j=smoothstep(.34,.49,max(f.x,f.y)),tn=h21(floor(s));
  vec3 st=mix(vec3(.105,.1,.094),vec3(.2,.188,.17),mix(.5,tn,nr))*(.62+.7*b)*(.75+.5*cc);st=mix(st,vec3(.035,.03,.026),j*nr*.85);st=mix(st,vec3(.19,.155,.115),smoothstep(.42,.75,cc*.55+a*.5)*.55);
  float rl=min(min(abs(abs(p.x-3.)-.76),abs(abs(p.x+3.)-.76)),9.);if(abs(p.x)<5.&&abs(p.y)<400.)st=mix(st,rl<.035?vec3(.3,.29,.28):st*.55,smoothstep(.1,.06,rl));
  vec3 rb=mix(vec3(.2,.15,.115),vec3(.3,.24,.19),dd)*(.55+.75*ee);rb=mix(rb,vec3(.24,.1,.065),step(.58,dd*.6+ee*.45)*.6);vec3 pk=mix(gr*.9,di,smoothstep(.35,.7,cc*.6+b*.4));
  vec3 cty=mix(di*.95,st,q.r);cty=mix(cty,pk,q.b);cty=mix(cty,rb,smoothstep(.25,.7,q.g+(cc-.5)*.6*step(.04,q.g)));cty=mix(cty,vec3(.04,.034,.03)*(.6+dd),smoothstep(.3,.8,t.b+(cc-.5)*.5*step(.05,t.b)));cty=mix(cty,cty*.55,k.r*.5);cty=mix(cty,vec3(.03,.026,.022)*(.6+dd),smoothstep(.2,.8,k.g+(dd-.5)*.35*step(.03,k.g)));c=cty;tB=q.r*(1.-q.g)*1.6;tS=q.r*(1.-q.g)*nr;tU=(fract(s)-.5);}`}
 c*=1.-.32*uWet;diffuseColor.rgb=c;}`;
const terrN=`{float D=length(vWP-cameraPosition);float k=exp(-D*.03);if(k>.02){vec2 e=vec2(.06,0.);float s=1.9;float h0=texture2D(uNoise,vWP.xz*.43).g+texture2D(uNoise,vWP.xz*s).r*.4;float hx=texture2D(uNoise,(vWP.xz+e.xy)*.43).g+texture2D(uNoise,(vWP.xz+e.xy)*s).r*.4,hz=texture2D(uNoise,(vWP.xz+e.yx)*.43).g+texture2D(uNoise,(vWP.xz+e.yx)*s).r*.4;vec3 wn=normalize(normalize(vWN)+vec3(h0-hx,0.,h0-hz)*(1.6+2.2*tB)*k+vec3(tU.x,0.,tU.y)*tS*.75);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}}`;
const terrM=pbr({roughness:.96},{key:'terr',fd:'float tB=0.,tS=0.;vec2 tU=vec2(0.);',c:terrC(0),n:terrN,r:'roughnessFactor=mix(.96,.5,uWet*smoothstep(.3,.8,tB));roughnessFactor=mix(roughnessFactor,.62,tS*.6);'}),farM=pbr({roughness:1},{key:'far',c:terrC(1)});
const CH=32,CS=100,chunks=[];
function chunkGeo(ci,cj,step){const n=25/step,N=n+3,P=new Float32Array(N*N*3),Nn=new Float32Array(N*N*3),I=[];const at=(i,j)=>HM[clamp(j,0,HN-1)*HN+clamp(i,0,HN-1)];
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=clamp(i-1,0,n)*step+ci*25,b=clamp(j-1,0,n)*step+cj*25,k=(j*N+i)*3,sk=i===0||j===0||i===N-1||j===N-1;P[k]=a*HC-HO;P[k+1]=at(a,b)-(sk?5:0);P[k+2]=b*HC-HO;const nx=at(a-1,b)-at(a+1,b),nq=at(a,b-1)-at(a,b+1),l=hypot(nx,8,nq);Nn[k]=nx/l;Nn[k+1]=8/l;Nn[k+2]=nq/l;if(i<N-1&&j<N-1){const q=j*N+i;I.push(q,q+N,q+1,q+1,q+N,q+N+1)}}
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(P,3));g.setAttribute('normal',new T3.BufferAttribute(Nn,3));g.setIndex(I);g.computeBoundingSphere();return g}
const land=new T3.Group();scene.add(land);let farMesh=null;
function buildTerrain(){for(const c of chunks){c.a?.dispose();c.b.dispose();land.remove(c.m)}chunks.length=0;for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){const b=chunkGeo(i,j,5),m=new T3.Mesh(b,terrM);m.receiveShadow=true;land.add(m);chunks.push({i,j,a:null,b,m,x:i*CS-HO+50,z:j*CS-HO+50})}
 if(farMesh){farMesh.geometry.dispose();scene.remove(farMesh)}const n=120,g=new T3.PlaneGeometry(1,1,n,n),p=g.attributes.position,L=[];for(let i=0;i<=n;i++){const u=i/n*2-1,a=abs(u);L.push(sign(u)*(a<.4?a/.4*1600:1600+((a-.4)/.6)**2.1*9400))}
 for(let i=0;i<p.count;i++){const x=L[i%(n+1)],z=L[floor(i/(n+1))],inr=abs(x)<1590&&abs(z)<1590;p.setXYZ(i,x,hfun(x,z)-(inr?60:0),z)}g.computeVertexNormals();farMesh=new T3.Mesh(g,farM);farMesh.frustumCulled=false;scene.add(farMesh)}
function lodTerrain(){const c=cam.position;for(const k of chunks){const d=hypot(k.x-c.x,k.z-c.z);if(d<(isTouch?330:560)){if(!k.a)k.a=chunkGeo(k.i,k.j,1);k.m.geometry=k.a}else k.m.geometry=k.b}}
// Paint the trample map. Cells that leave the window are cleared as the window moves.
let kx=null,kz=null,kDirty=false;
function stamp(x,z,r,g,a){if(max(abs(x-UN.uKC.value.x),abs(z-UN.uKC.value.z))>184)return;const c=KN/KL,R=r*c,X=x*c,Z=z*c;for(let j=floor(Z-R);j<=Z+R;j++)for(let i=floor(X-R);i<=X+R;i++){const d=hypot(i+.5-X,j+.5-Z)/R;if(d>1)continue;const k=((((j%KN)+KN)%KN)*KN+((i%KN)+KN)%KN)*4+g;kD[k]=max(kD[k],255*a*min(1,(1-d)*1.8))}kDirty=true}
function moveTramp(x,z){const c=KN/KL,X=floor(x*c),Z=floor(z*c);if(kx===null){kD.fill(0);kx=X;kz=Z;kDirty=true}const clr=(row,i)=>{i=((i%KN)+KN)%KN;if(row)kD.fill(0,i*KN*4,(i+1)*KN*4);else for(let j=0;j<KN;j++){const k=(j*KN+i)*4;kD[k]=kD[k+1]=0}kDirty=true};
 if(abs(X-kx)>200||abs(Z-kz)>200){kD.fill(0);kx=X;kz=Z}while(kx!==X){const s=sign(X-kx);clr(0,kx+s*KN/2);kx+=s}while(kz!==Z){const s=sign(Z-kz);clr(1,kz+s*KN/2);kz+=s}if(kDirty){kTex.needsUpdate=true;kDirty=false}}

/* ---------- grass, wheat and sunflowers ---------- */
function tuftGeo(blades,spread,n,L,seed){const r=seeded(seed),P=[],A=[],I=[];for(let b=0;b<blades;b++){const a=r()*TAU,d=sqrt(r())*spread,x=cos(a)*d,z=sin(a)*d,f=r()*TAU,w=.5+r()*.5,h=.65+r()*.35,ben=.15+r()*.4,q=P.length/3,rr=r();for(const[k,s]of[[0,-1],[0,1],[.5,-1],[.5,1],[.86,-1],[.86,1],[1,0]]){P.push(x,k*h,z);A.push(cos(f)*s*w,sin(f)*s*w,ben*k*k,rr)}I.push(q,q+1,q+2,q+1,q+3,q+2,q+2,q+3,q+4,q+3,q+5,q+4,q+4,q+5,q+6)}
 const g=new T3.InstancedBufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('normal',new T3.Float32BufferAttribute(P.map((v,i)=>i%3===1?1:0),3));g.setAttribute('aB',new T3.Float32BufferAttribute(A,4));g.setIndex(I);const O=new Float32Array(n*4);for(let i=0;i<n;i++){O[i*4]=r()*L;O[i*4+1]=r()*L;O[i*4+2]=r();O[i*4+3]=r()}g.setAttribute('aO',new T3.InstancedBufferAttribute(O,4));g.instanceCount=n;return g}
const grassM=(L,wd,ht,in_)=>pbr({roughness:.9,side:T3.DoubleSide},{key:'grass'+L,vd:`attribute vec4 aO,aB;uniform sampler2D uH,uTy,uK,uNoise;uniform vec3 uEye,uKC;uniform float uT;uniform vec4 uHull;varying vec4 vG;vec2 mUV(vec2 p){return (p+1600.)/3204.+.5/801.;}`,
 b:`{float L=${L.toFixed(1)};vec2 o=aO.xy+floor((uEye.xz-aO.xy)/L+.5)*L;vec2 dv=o-uEye.xz;float dist=length(dv);vec4 t=texture2D(uTy,mUV(o+(vec2(texture2D(uNoise,o*.011).g,texture2D(uNoise,o*.07).r)-.5)*7.));
  vec2 k=texture2D(uK,o/384.).rg*step(max(abs(o.x-uKC.x),abs(o.y-uKC.z)),186.);float wheat=step(.5,t.r),sf=step(.5,t.a)*(1.-wheat);float bare=max(t.g,t.b);float n=texture2D(uNoise,o*.013).r;
  float H=mix(mix(.3+.55*n*n*2.,1.02,wheat),1.35,sf)*(.75+.5*aO.z)*${ht.toFixed(2)};float keep=step(bare+aO.w*.35,.62)*step(aO.w,mix(.35+.9*n,1.,max(wheat,sf)));keep*=1.-smoothstep(L*.42,L*.5,dist)*1.;${in_?`keep*=smoothstep(${(in_*.8).toFixed(1)},${in_.toFixed(1)},dist);`:''}
  float cr=clamp(k.r*1.3+k.g*1.5,0.,1.);H*=mix(1.,.13,cr);vec2 hl=o-uHull.xy;hl=vec2(hl.x*uHull.z-hl.y*uHull.w,hl.x*uHull.w+hl.y*uHull.z);if(abs(hl.x)<1.95&&abs(hl.y)<3.35)H*=.12;
  float ca=cos(aO.z*40.),sa=sin(aO.z*40.);vec2 q=mat2(ca,sa,-sa,ca)*position.xz;float y=position.y;float hd=wheat*smoothstep(.7,.86,y)*(1.-step(.99,y));float w=${wd.toFixed(4)}*(1.-y*.55)*(1.+hd*2.6+sf*(${in_?'1.2+9.*step(.8,y)':'2.6'}));
  vec2 sd=mat2(ca,sa,-sa,ca)*aB.xy;vec2 bd=vec2(cos(aB.w*6.28+aO.z*40.),sin(aB.w*6.28+aO.z*40.))*aB.z*(1.-sf*.6);vec2 wi=(vec2(texture2D(uNoise,o*.006+uT*vec2(.021,.012)).r,texture2D(uNoise,o*.02+uT*.05).g)-.42)*y*y*(.75+cr*0.);float gy=texture2D(uH,mUV(o)).r;
  transformed=vec3(o.x+q.x+sd.x*w+(bd.x+wi.x)*H*.9,gy-.04+y*H,o.y+q.y+sd.y*w+(bd.y+wi.y*.6)*H*.9);if(keep<.5)transformed=vec3(0.,-999.,0.);vG=vec4(${in_?'y':'y*mix(1.,.7,sf)'},wheat+2.*sf,aO.w*.6+aB.w*.4,n);}`,
 fd:'varying vec4 vG;',c:`{float y=vG.x;vec3 g=mix(vec3(.11,.125,.035),vec3(.3,.25,.11),smoothstep(.25,.75,vG.w*.6+vG.z*.5));vec3 w=mix(vec3(.34,.27,.1),vec3(.62,.45,.2),y*.7+vG.z*.3);vec3 s=mix(vec3(.05,.08,.02),y>.93?vec3(.1,.055,.02):vec3(.72,.43,.02),smoothstep(.74,.8,y)*step(vG.z,.8));vec3 c=vG.y>1.5?s:vG.y>.5?w:g;diffuseColor.rgb=c*(.32+.78*y)*(1.-.3*uWet);}`,
 n:'normal=normalize((viewMatrix*vec4(normalize(vec3(uSun.x*.35,1.,uSun.z*.35)),0.)).xyz);',e:`{vec3 v=normalize(vWP-cameraPosition);totalEmissiveRadiance+=diffuseColor.rgb*uSunC*pow(max(dot(v,uSun),0.),3.)*.9*vG.x*(1.-uOver);}`});
const grass=[[tuftGeo(7,.34,isTouch?9000:26000,64,3),grassM(64,.012,1,0)],[tuftGeo(6,.8,isTouch?8000:24000,210,5),grassM(210,.034,1,28)]].map(([g,m])=>{const o=new T3.Mesh(g,m);m.onBeforeCompile=(f=>s=>{f(s)})(m.onBeforeCompile);o.frustumCulled=false;o.receiveShadow=true;scene.add(o);return o});

// Sunflower heads close to the camera: round discs turned toward the morning sun.
const heads=(()=>{const n=isTouch?1500:5200,g=new T3.InstancedBufferGeometry(),r=seeded(9),O=new Float32Array(n*4);g.setAttribute('position',new T3.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setAttribute('normal',new T3.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);for(let i=0;i<n;i++){O[i*4]=r()*70;O[i*4+1]=r()*70;O[i*4+2]=r();O[i*4+3]=r()}g.setAttribute('aO',new T3.InstancedBufferAttribute(O,4));g.instanceCount=n;
 const m=new T3.Mesh(g,pbr({roughness:.85,side:T3.DoubleSide},{key:'heads',vd:'attribute vec4 aO;uniform sampler2D uH,uTy,uK,uNoise;uniform vec3 uEye,uKC;uniform vec4 uHull;varying vec3 vQ;vec2 mUV(vec2 p){return (p+1600.)/3204.+.5/801.;}',
  b:`{vec2 o=aO.xy+floor((uEye.xz-aO.xy)/70.+.5)*70.;float di=length(o-uEye.xz);vec4 t=texture2D(uTy,mUV(o+(vec2(texture2D(uNoise,o*.011).g,texture2D(uNoise,o*.07).r)-.5)*7.));vec2 k=texture2D(uK,o/384.).rg*step(max(abs(o.x-uKC.x),abs(o.y-uKC.z)),186.);vec2 hl=o-uHull.xy;hl=vec2(hl.x*uHull.z-hl.y*uHull.w,hl.x*uHull.w+hl.y*uHull.z);
   float on=step(.5,t.a)*step(t.r,.5)*step(k.r+k.g,.25)*step(di,34.)*(1.-step(abs(hl.x),2.)*step(abs(hl.y),3.4));float s=.1+.06*aO.w,yw=1.3+(aO.z-.5)*1.5,c=cos(yw),q=sin(yw);vec2 v=position.xy*s;vec3 a=vec3(c,0.,q),u=vec3(q*.5,.8,-c*.5);transformed=vec3(o.x,texture2D(uH,mUV(o)).r+1.02+.4*aO.z,o.y)+a*v.x+u*v.y;if(on<.5)transformed=vec3(0.,-999.,0.);vQ=vec3(position.xy,aO.w);}`,
  fd:'varying vec3 vQ;',c:'{float r=length(vQ.xy),a=atan(vQ.y,vQ.x);float pe=.78+.2*abs(sin(a*8.+vQ.z*9.));if(r>pe)discard;diffuseColor.rgb=r<.42?mix(vec3(.05,.028,.012),vec3(.14,.08,.03),r*2.):mix(vec3(.6,.3,.01),vec3(.85,.56,.03),r);}',n:'normal=normalize((viewMatrix*vec4(normalize(vec3(uSun.x*.6,.8,uSun.z*.6)),0.)).xyz);'}));m.frustumCulled=false;m.receiveShadow=true;scene.add(m);return m})();

/* ---------- trees ---------- */
const leafT=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),r=seeded(8);for(let i=0;i<260;i++){const a=r()*TAU,d=sqrt(r())*104,s=9+r()*11;x.save();x.translate(128+cos(a)*d,128+sin(a)*d);x.rotate(r()*TAU);const v=110+r()*120;x.fillStyle=`rgb(${v*.95},${v},${v*.72})`;x.beginPath();x.moveTo(-s,0);x.quadraticCurveTo(0,-s*.62,s,0);x.quadraticCurveTo(0,s*.62,-s,0);x.fill();x.restore()}const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;return t})();
function crown(seed,n,R,H,y0){const r=seeded(seed),P=[],N=[],U=[],I=[];const lobe=Array.from({length:7},(_,i)=>{const a=i*2.4+r(),h=(i/6-.5)*1.25;return[cos(a)*R*.5*(1-abs(h)*.6),y0+h*H*.85,sin(a)*R*.5*(1-abs(h)*.6),.5+r()*.28-max(0,h)*.18]});for(let i=0;i<n;i++){const u=r()*2-1,a=r()*TAU,k=.72+.28*sqrt(r()),s=sqrt(1-u*u),d=V(s*cos(a),u,s*sin(a)),B=lobe[i%7],p=V(B[0]+d.x*R*k*B[3],B[1]+d.y*H*k*B[3]*.8,B[2]+d.z*R*k*B[3]),sz=(.8+r()*.8)*R*.3,ax=V(r()-.5,r()-.5,r()-.5).normalize(),b1=d.clone().add(ax).cross(V(.3,1,.2)).normalize(),b2=b1.clone().cross(d.clone().add(ax.multiplyScalar(.8))).normalize(),q=P.length/3,nn=d.clone().multiplyScalar(1).add(V(0,.35,0)).normalize();for(const[e,f]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(p.x+(b1.x*e+b2.x*f)*sz,p.y+(b1.y*e+b2.y*f)*sz,p.z+(b1.z*e+b2.z*f)*sz);N.push(nn.x,nn.y,nn.z);U.push(e/2+.5,f/2+.5)}I.push(q,q+1,q+2,q,q+2,q+3)}
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('normal',new T3.Float32BufferAttribute(N,3));g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));g.setIndex(I);return g}
const leafM=pbr({map:leafT,alphaTest:.45,side:T3.DoubleSide,roughness:.85},{key:'leaf',c:'diffuseColor.rgb*=.5+.8*smoothstep(0.,7.,vOP.y+length(vOP.xz)*.6);',n:'normal=normalize((viewMatrix*vec4(normalize(vWN),0.)).xyz);',e:'{vec3 v=normalize(vWP-cameraPosition);totalEmissiveRadiance+=diffuseColor.rgb*uSunC*pow(max(dot(v,uSun),0.),3.)*.7*(1.-uOver);}'}),barkM=pbr({color:new T3.Color(.13,.1,.075),roughness:1},{key:'bark',c:'diffuseColor.rgb*=.6+.8*texture2D(uNoise,vec2(vOP.x+vOP.z,vOP.y*.2)).g;'});
const TREES=[{g:crown(11,isTouch?84:154,2.9,3.3,5.6),t:[.2,.1,4.8]},{g:crown(23,isTouch?70:126,1.9,4.6,6.6),t:[.17,.08,5.4]},{g:crown(37,isTouch?42:70,1.5,1.15,1.15),t:[.07,.05,.9]}].map(o=>{const tr=new T3.CylinderGeometry(o.t[1],o.t[0],o.t[2],7).translate(0,o.t[2]/2,0),n=900,a=new T3.InstancedMesh(o.g,leafM,n),b=new T3.InstancedMesh(tr,barkM,n);for(const m of[a,b]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;scene.add(m)}return{a,b}});
let trees=[];const M4=new T3.Matrix4(),Q0=new T3.Quaternion(),Q9=new T3.Quaternion(),P0=V(),S0=V(),AX=V();
function setTree(t){Q0.setFromAxisAngle(AX.set(0,1,0),t.r);if(t.fall>0){Q9.setFromAxisAngle(AX.set(cos(t.dir),0,-sin(t.dir)),-t.fall*1.5);Q0.premultiply(Q9)}M4.compose(P0.set(t.x,t.y,t.z),Q0,S0.set(t.s,t.s*t.h,t.s));const k=TREES[t.k];k.a.setMatrixAt(t.i,M4);k.b.setMatrixAt(t.i,M4);k.a.instanceMatrix.needsUpdate=k.b.instanceMatrix.needsUpdate=true}
const tcol=new T3.Color();function addTree(x,z,k,r,s=1){const K=TREES[k];if(K.a.count>=900)return;const t={x,z,y:gh(x,z)-.1,k,i:K.a.count++,r:r()*TAU,s:s*(.75+r()*.6),h:.85+r()*.35,fall:0,dir:0};K.b.count=K.a.count;setTree(t);const g=.8+r()*.4;K.a.setColorAt(t.i,tcol.setRGB((.2+r()*.1)*g,.27*g,.1*g));trees.push(t)}

/* ---------- geometry helpers ---------- */
function merge(L){let n=0;const G=L.map(({g,c})=>{if(g.index)g=g.toNonIndexed();if(!g.attributes.normal)g.computeVertexNormals();n+=g.attributes.position.count;return{g,c}});const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;for(const{g,c}of G){P.set(g.attributes.position.array,o);N.set(g.attributes.normal.array,o);for(let i=0;i<g.attributes.position.count*3;i+=3){C[o+i]=c[0];C[o+i+1]=c[1];C[o+i+2]=c[2]}o+=g.attributes.position.count*3}const r=new T3.BufferGeometry();r.setAttribute('position',new T3.BufferAttribute(P,3));r.setAttribute('normal',new T3.BufferAttribute(N,3));r.setAttribute('color',new T3.BufferAttribute(C,3));return r}
const bx=(x0,x1,y0,y1,z0,z1)=>new T3.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
const cyZ=(r0,r1,z0,z1,x=0,y=0,s=18)=>new T3.CylinderGeometry(r1,r0,abs(z1-z0),s).rotateX(-PI/2*sign(z0-z1||1)).translate(x,y,(z0+z1)/2); // r0 at z0, r1 at z1
const cyY=(r0,r1,y0,y1,x=0,z=0,s=18)=>new T3.CylinderGeometry(r1,r0,y1-y0,s).translate(x,(y0+y1)/2,z);
const cyX=(r,x0,x1,y=0,z=0,s=18)=>new T3.CylinderGeometry(r,r,abs(x1-x0),s).rotateZ(PI/2).translate((x0+x1)/2,y,z);
function flat(P){const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.computeVertexNormals();return g}
// Solid between two outlines of equal length; each point is [x,z]. Used for hulls and turrets with sloped plates.
function solid(y0,A,y1,B){const P=[],n=A.length,ar=A.reduce((s,p,i)=>{const q=A[(i+1)%n];return s+p[0]*q[1]-q[0]*p[1]},0);if(ar<0){A=[...A].reverse();B=[...B].reverse()}const y=(Y,p)=>typeof Y==='function'?Y(p):Y;const a=i=>[A[i%n][0],y(y0,A[i%n]),A[i%n][1]],b=i=>[B[i%n][0],y(y1,B[i%n]),B[i%n][1]];for(let i=0;i<n;i++){P.push(...a(i),...b(i),...a(i+1),...a(i+1),...b(i),...b(i+1));if(i>0&&i<n-1){P.push(...b(0),...b(i+1),...b(i));P.push(...a(0),...a(i),...a(i+1))}}return flat(P)}
const rect=(x,z0,z1,x1=x)=>[[-x,z0],[x,z0],[x1,z1],[-x1,z1]];
// Side profile in [z,y], extruded from x0 to x1.
function prof(p,x0,x1){const s=new T3.Shape(p.map(([z,y])=>new T3.Vector2(z,y))),g=new T3.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}),a=g.attributes.position,P=[];for(let i=0;i<a.count;i+=3)for(const k of[0,2,1])P.push(lerp(x0,x1,a.getZ(i+k)),a.getY(i+k),a.getX(i+k));return flat(P)}

/* ---------- buildings ---------- */
const woodM=pbr({vertexColors:true,roughness:.95},{key:'wood',c:`{vec3 o=vOP;float a=texture2D(uNoise,vec2(o.x+o.z,o.y)*.21).r,b=texture2D(uNoise,vec2((o.x+o.z)*.13,o.y*2.6)).g,d=texture2D(uNoise,vec2((o.x+o.z)*2.2,o.y*.3)).r;diffuseColor.rgb*=.5+.5*a+.35*(vColor.b>.11?d:b);}`});
const W1=[.2,.15,.105],W2=[.14,.105,.075],TH=[.31,.25,.14],WH=[.55,.52,.45],BK=[.32,.15,.1],DKW=[.03,.025,.022];
function hut(w,d){const L=[],p=(g,c)=>L.push({g,c}),h=2.5;p(bx(-w/2,w/2,0,h,-d/2,d/2),W2);for(let i=0;i<9;i++){const y=.14+i*.28;p(cyX(.15,-w/2-.3,w/2+.3,y,-d/2,8),W1);p(cyX(.15,-w/2-.3,w/2+.3,y,d/2,8),W1);p(cyZ(.15,.15,-d/2-.3,d/2+.3,-w/2,y+.14,8),W1);p(cyZ(.15,.15,-d/2-.3,d/2+.3,w/2,y+.14,8),W1)}
 const r=.55,rh=h+2.5;p(solid(h-.25,rect(w/2+r,-d/2-r,d/2+r),rh,rect(w/2-.9,-.12,.12)),TH);p(solid(h-.5,rect(w/2+r+.05,-d/2-r-.05,d/2+r+.05),h-.24,rect(w/2+r,-d/2-r,d/2+r)),[.22,.175,.1]);p(bx(.6,1.35,h,rh+.9,-.35,.35),BK);
 for(const x of[-w*.28,w*.05,w*.3])for(const s of[-1,1]){p(bx(x-.5,x+.5,.85,1.95,s*d/2-.19,s*d/2+.19),WH);p(bx(x-.38,x+.38,.97,1.83,s*d/2-.21,s*d/2+.21),DKW);p(bx(x-.03,x+.03,.97,1.83,s*d/2-.22,s*d/2+.22),WH)}p(bx(w/2-.1,w/2+.2,.05,2,-.5,.5),DKW);return merge(L)}
function hutRuin(w,d){const L=[],p=(g,c)=>L.push({g,c}),r=seeded(4),B=[.035,.03,.028];for(let i=0;i<3;i++){p(cyX(.15,-w/2-.3,w/2*(r()*1.4-.4),.14+i*.28,-d/2,8),B);p(cyX(.15,-w/2*(r()*1.2-.2),w/2+.3,.14+i*.28,d/2,8),B);p(cyZ(.15,.15,-d/2,d/2*(r()*1.5-.5),-w/2,.28+i*.28,8),B)}for(let i=0;i<14;i++){const g=cyX(.12,-1.8,1.8,0,0,7);g.rotateY(r()*3);g.rotateZ((r()-.5)*.9);g.translate((r()-.5)*w*.8,.4+r()*.5,(r()-.5)*d*.8);p(g,B)}p(bx(.3,1.6,0,1.5,-.9,.9),[.3,.24,.2]);p(bx(.6,1.35,1.5,5.2,-.35,.35),[.22,.12,.09]);return merge(L)}
function mill(){const L=[],p=(g,c)=>L.push({g,c});p(solid(0,rect(2.6,-2.6,2.6),1.2,rect(1,-1,1)),W2);p(solid(1.2,rect(2.1,-2.3,2.3),6.6,rect(1.8,-2,2)),W1);p(solid(6.6,rect(2.1,-2.3,2.3),8.4,rect(.1,-2.2,2.2)),W2);p(cyZ(.14,.14,-3.1,0,0,6.2,10),W2);for(let i=0;i<4;i++){const a=i*PI/2+.5,g=merge([{g:bx(-.07,.07,0,5.2,-.07,.07),c:W2},{g:bx(-.05,.95,1,5.1,-.03,.03),c:[.24,.19,.13]}]);g.rotateZ(a);g.translate(0,6.2,-3);L.push({g,c:W1})}return merge(L)}
const BG={hut0:hut(8,5.6),hut1:hut(6.4,5),ruin:hutRuin(7.5,5.4),mill:mill()};let huts=[];const town=new T3.Group();scene.add(town);
function addHut(x,z,r,k){const m=new T3.Mesh(BG[k],woodM);m.castShadow=m.receiveShadow=true;const y=gh(x,z);m.position.set(x,y-.1,z);m.rotation.y=r;town.add(m);huts.push({x,z,y,r,k,m,w:k==='hut0'?4.3:3.5,d:3,h:k==='ruin'?1:k==='mill'?8:4,hp:k==='ruin'?0:100,burn:k==='ruin'&&rnd()<.5?1e9:0})}
function wreckHut(h,burn=60){if(h.hp<=0)return;h.hp=0;h.h=1;h.m.geometry=BG.ruin;h.burn=burn}
const inHut=(x,y,z,p=0)=>{for(const h of huts){if(h.hp<=0&&p<.5)continue;const dx=x-h.x,dz=z-h.z;if(abs(dx)>7||abs(dz)>7)continue;const c=cos(h.r),s=sin(h.r),a=dx*c-dz*s,b=dx*s+dz*c;if(abs(a)<h.w+p&&abs(b)<h.d+p&&y<h.y+h.h)return h}return null};
// Fences, poles, wire and trench timber share one merged mesh per map.
let props=null,trenchM=null;const earthM=pbr({roughness:1,side:T3.DoubleSide},{key:'earth',c:`{float a=texture2D(uNoise,vWP.xz*.23).r,b=texture2D(uNoise,vWP.xz*1.3+vWP.y).g;float u=smoothstep(.3,.9,vWN.y);diffuseColor.rgb=mix(vec3(.06,.046,.034),vec3(.19,.145,.1),u*a*1.3)*(.6+.7*b)*(1.-.3*uWet);}`});
let trenches=[];
function buildTrenches(T){if(trenchM){trenchM.geometry.dispose();scene.remove(trenchM)}const P=[];trenches=T.map(t=>{const pts=[];for(let i=0;i<t.length-1;i++){const[a,b]=[t[i],t[i+1]],L=hypot(b[0]-a[0],b[1]-a[1]),n=round(L/5);for(let k=0;k<n;k++){const u=k/n,o=(floor(pts.length/2)%2?1:-1)*1.5,nx=-(b[1]-a[1])/L,nq=(b[0]-a[0])/L;pts.push([lerp(a[0],b[0],u)+nx*o,lerp(a[1],b[1],u)+nq*o])}}pts.push(t[t.length-1]);return pts});
 const pr=[[-4.6,-.25],[-2.4,.62],[-1,.45],[-.75,-1.35],[.75,-1.35],[1,.4],[2.4,.55],[4.6,-.25]];for(const t of trenches){const R=t.map((p,i)=>{const a=t[max(0,i-1)],b=t[min(t.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nq=(b[0]-a[0])/l;return pr.map(([o,h],k)=>{const x=p[0]+nx*o,z=p[1]+nq*o;return[x,gh(x,z)+h+(nz(x*.13,z*.13,1)-.5)*(k===1||k===6?.5:.15),z]})});for(let i=0;i<R.length-1;i++)for(let k=0;k<7;k++){const a=R[i][k],b=R[i][k+1],c=R[i+1][k],d=R[i+1][k+1];P.push(...a,...b,...c,...b,...d,...c)}}
 if(!P.length){trenchM=null;return}const g=flat(P),n=g.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)<-.05)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));trenchM=new T3.Mesh(g,earthM);trenchM.castShadow=trenchM.receiveShadow=true;trenchM.frustumCulled=false;scene.add(trenchM)}

function buildMap(m){MP={seed:m.seed,balka:m.balka||0,flat:[],city:m.city};const r=seeded(m.seed*977+5);cityClear();if(m.city)cityLayout(m);if(m.village)MP.flat.push([m.village[0],m.village[1],130,hfun(m.village[0],m.village[1])]);
 for(let j=0;j<HN;j++)for(let i=0;i<HN;i++)HB[j*HN+i]=hfun(i*HC-HO,j*HC-HO);
 // fields; the player always starts in wheat
 const ca=cos(m.seed),sa=sin(m.seed),cell=new Map(),F=(a,b)=>{const k=a*1000+b;if(!cell.has(k))cell.set(k,r());return cell.get(k)},sU=(m.start[0]*ca-m.start[1]*sa)/250,sV=(m.start[0]*sa+m.start[1]*ca)/170,road=m.road||(()=>1e9);
 cell.set(floor(sU)*1000+floor(sV),.1);
 for(let j=0;j<HN;j++)for(let i=0;i<HN;i++){const x=i*HC-HO,z=j*HC-HO,u=(x*ca-z*sa)/250,v=(x*sa+z*ca)/170,a=floor(u),b=floor(v),h=F(a,b),e=max(abs(u-a-.5)*250,0)>121||abs(v-b-.5)*170>81,k=(j*HN+i)*4;let R=0,G=0,B=0,A=0;if(!e){if(h<.46)R=255;else if(h<.56)A=255;else if(h<.66)G=150}
  const d=abs(x-road(z));if(d<9){R=A=0;if(d<4.5)G=255}if(m.village){const q=hypot(x-m.village[0],z-m.village[1]);if(q<150){R=A=0;G=max(G,90*smooth(150,60,q)+nz(x/60,z/60,1)*130)}}if(m.city&&max(abs(x),abs(z))<420){R=A=0;G=cityGround(x,z)}TY[k]=R;TY[k+1]=G;TY[k+2]=B;TY[k+3]=A}
 HM.set(HB);const dig=(x,z,R,dep,tb)=>{const i0=floor((x-R+HO)/HC),j0=floor((z-R+HO)/HC);for(let j=j0;j<=(z+R+HO)/HC+1;j++)for(let i=i0;i<=(x+R+HO)/HC+1;i++){if(i<0||j<0||i>=HN||j>=HN)continue;const d=hypot(i*HC-HO-x,j*HC-HO-z);if(d<R){const k=j*HN+i,f=smooth(R,R*.2,d);if(dep){HB[k]-=dep*f;HM[k]-=dep*f}TY[k*4+2]=max(TY[k*4+2],255*f*tb);TY[k*4]*=1-f;TY[k*4+3]*=1-f}}};
 if(m.city)for(const[x,z,R,d]of cityPits)dig(x,z,R,d,.55);else for(let i=0;i<(m.craters||60);i++){const a=r()*TAU,d=r()*330,c=m.hot[floor(r()*m.hot.length)];dig(c[0]+cos(a)*d*1.5,c[1]+sin(a)*d,6+r()*5,.7+r()*.9,.8)}
 buildTrenches(m.trench||[]);for(const t of trenches)for(const[x,z]of t){const R=5.5;for(let j=floor((z-R+HO)/HC);j<=(z+R+HO)/HC+1;j++)for(let i=floor((x-R+HO)/HC);i<=(x+R+HO)/HC+1;i++){const d=hypot(i*HC-HO-x,j*HC-HO-z);if(d<R){const k=j*HN+i;HM[k]=min(HM[k],HB[k]-1.7*smooth(R,1.5,d));TY[k*4+1]=max(TY[k*4+1],220);TY[k*4]=TY[k*4+3]=0}}}
 for(let i=0;i<HN*HN;i++)hHalf[i]=T3.DataUtils.toHalfFloat(HM[i]);hTex.needsUpdate=tyTex.needsUpdate=true;
 // trees: windbreaks between fields, scattered bushes, woods and the ravine
 trees=[];for(const k of TREES)k.a.count=k.b.count=0;const ok=(x,z)=>(!m.city||max(abs(x),abs(z))>440)&&abs(x-road(z))>9&&!trenches.some(t=>t.some(p=>hypot(p[0]-x,p[1]-z)<9))&&(!m.village||hypot(x-m.village[0],z-m.village[1])>85)&&hypot(x-m.start[0],z-m.start[1]+(m.face?-60:60))>82;
 for(let b=-9;b<9;b++){if(r()<.25)continue;const a0=floor(r()*9)-6,n=2+floor(r()*3);for(let t=0;t<n*250;t+=5.5+r()*5){const U=a0*250+t,V_=b*170,x=U*ca+V_*sa,z=-U*sa+V_*ca;if(abs(x)<1550&&abs(z)<1550&&r()<.84&&ok(x,z))addTree(x+r()*4,z+r()*4,r()<.25?2:r()<.5?1:0,r)}}
 for(const[wx,wz,wr,n]of m.woods||[])for(let i=0;i<n;i++){const a=r()*TAU,d=sqrt(r())*wr,x=wx+cos(a)*d*1.5,z=wz+sin(a)*d;if(ok(x,z))addTree(x,z,r()<.2?2:r()<.6?0:1,r,1.1)}
 if(m.balka)for(let z=-1300;z<1300;z+=9+r()*16){const c=m.balka+150*sin(z*.0031+m.seed)+60*sin(z*.0083)+(r()-.5)*55;if(ok(c,z))addTree(c,z,r()<.65?2:0,r,.85)}
 for(let i=0;i<130;i++){const x=(r()-.5)*2400,z=(r()-.5)*2400;if(ok(x,z))addTree(x,z,2,r,.8)}if(m.city)cityTrees(r);for(const k of TREES){k.a.instanceMatrix.needsUpdate=k.b.instanceMatrix.needsUpdate=true;if(k.a.instanceColor)k.a.instanceColor.needsUpdate=true}
 // village
 huts=[];town.clear();const L=[],p=(g,c)=>L.push({g,c});const post=(x,z,h,t=.05,c=W2)=>p(bx(x-t,x+t,gh(x,z)-.2,gh(x,z)+h,z-t,z+t),c);
 if(m.village){const[vx,vz]=m.village;for(let i=0;i<22;i++){const s=i%2?1:-1,z=vz-120+floor(i/2)*23+r()*6,x=road(z)<1e8?road(z)+s*(15+r()*7+(r()<.3?22:0)):vx+s*18;addHut(x,z,PI/2+(r()-.5)*.25+(r()<.3?PI/2:0),r()<.24?'ruin':r()<.5?'hut0':'hut1');for(let q=-8;q<9;q+=1.15)if(r()<.86){const fx=x-s*7.5,fz=z+q;p(bx(fx-.03,fx+.03,gh(fx,fz)-.1,gh(fx,fz)+1.05+r()*.15,fz-.06,fz+.06),W1)}if(r()<.7)addTree(x+s*(8+r()*4),z+r()*8,0,r,.8)}addHut(vx+70,vz-70,.4,'mill')}
 if(!m.city)for(let z=-1400;z<1500;z+=46){const x=road(z)+7;if(x<1500)post(x,z,6.2,.09),p(bx(x-.7,x+.7,gh(x,z)+5.5,gh(x,z)+5.62,z-.05,z+.05),W2)}
 // barbed wire in front of the trenches
 for(const t of trenches)for(let i=0;i<t.length-1;i+=1){const[x,z]=t[i];if(nz(x*.01,z*.01)<.4)continue;const X=x,Z=z+30;post(X,Z,1.05,.04);const X2=t[i+1][0],Z2=t[i+1][1]+30;for(const h of[.35,.7,1]){const a=V(X,gh(X,Z)+h,Z),b=V(X2,gh(X2,Z2)+h-.08,Z2),d=a.distanceTo(b),g=new T3.BoxGeometry(.016,.016,d);g.applyMatrix4(new T3.Matrix4().lookAt(a,b,V(0,1,0)).setPosition(a.lerp(b,.5)));p(g,[.09,.07,.06])}}
 if(props){props.geometry.dispose();scene.remove(props);props=null}if(L.length){props=new T3.Mesh(merge(L),woodM);props.castShadow=true;props.receiveShadow=true;props.frustumCulled=false;scene.add(props)}
 buildTerrain();kx=null;if(m.city)cityMesh()}

/* ---------- rain ---------- */
const rain=(()=>{const n=2600,g=new T3.InstancedBufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const o=new Float32Array(n*3);for(let i=0;i<n*3;i++)o[i]=rnd();g.setAttribute('aO',new T3.InstancedBufferAttribute(o,3));g.instanceCount=n;const m=new T3.Mesh(g,shader('attribute vec3 aO;uniform float uT;varying float vA;void main(){vec3 L=vec3(26.,16.,26.);vec3 p=aO*L;p.y-=uT*15.;p.x+=uT*2.;p=p+floor((cameraPosition-p)/L+.5)*L;vec3 d=normalize(p-cameraPosition);vec3 s=normalize(cross(d,vec3(.13,-1.,0.)));p+=s*position.x*.0065+vec3(-.13,1.,0.)*position.y*.55;vA=smoothstep(13.,5.,length(p-cameraPosition))*smoothstep(.8,2.,length(p-cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}','varying float vA;void main(){gl_FragColor=vec4(uHor*1.25,vA*.3);}',{m:{transparent:true,depthWrite:false,side:T3.DoubleSide}}));m.frustumCulled=false;m.renderOrder=12;m.visible=false;scene.add(m);return m})();

/* ---------- particles ---------- */
const puff=(()=>{const S=512,d=new Uint8Array(S*S*4);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const q=(x>>8)+(y>>8)*2,u=(x%256)/128-1,v=(y%256)/128-1,r=hypot(u,v),n=nz(u*.34+q*.37,v*.34+q*.21,2)*.62+nz(u*.9+q*.3,v*.9+.4,1)*.38,e=1-r*1.12,al=smooth(0,.55,e*1.35+(n-.55)*1.15*smooth(0,.5,1-e*.6)),i=(y*S+x)*4;d[i]=clamp(n*255,0,255);d[i+1]=d[i+2]=128;d[i+3]=r>.97?0:al*255*smooth(.98,.8,r)}const t=new T3.DataTexture(d,S,S,T3.RGBAFormat);t.magFilter=T3.LinearFilter;t.minFilter=T3.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
const quadG=n=>{const g=new T3.InstancedBufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const A=(k,s)=>{const a=new T3.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(T3.DynamicDrawUsage);g.setAttribute(k,a);return a};return{g,p:A('aP',4),c:A('aC',4),r:A('aR',2)}};
const BILL=`attribute vec4 aP,aC;attribute vec2 aR;varying vec2 vU,vQ;varying vec4 vC;varying vec3 vWP,vN;void main(){float c=cos(aR.x),s=sin(aR.x);vec2 q=mat2(c,s,-s,c)*position.xy;vC=aC;vU=(position.xy*.495+.5+vec2(mod(aR.y,2.),floor(aR.y*.5)))*.5;vQ=position.xy;vec4 v=viewMatrix*vec4(aP.xyz,1.);v.xy+=q*aP.w;vN=(vec4(normalize(vec3(q,.75)),0.)*viewMatrix).xyz;vWP=(vec4(v.xyz-viewMatrix[3].xyz,0.)*viewMatrix).xyz;gl_Position=projectionMatrix*v;}`;
class Pool{constructor(n,f,add){this.n=n;this.i=0;this.a=[];this.q=quadG(n);this.m=new T3.Mesh(this.q.g,shader(BILL,f,{u:{uPuff:{value:puff}},m:{transparent:true,depthWrite:false,blending:add?T3.AdditiveBlending:T3.NormalBlending}}));this.m.frustumCulled=false;this.m.renderOrder=add?8:7;this.sort=!add;scene.add(this.m)}
 add(p,v,l,s0,s1,c,al=1,drag=.8,lift=0){const o=this.a.length<this.n?(this.a[this.a.length]={}):this.a[this.i=(this.i+1)%this.a.length];o.x=p.x;o.y=p.y;o.z=p.z;o.vx=v?v.x:0;o.vy=v?v.y:0;o.vz=v?v.z:0;o.l=o.m=l;o.s0=s0;o.s1=s1;o.c=c;o.al=al;o.d=drag;o.g=lift;o.r=rnd(TAU);o.w=rnd(-.35,.35);o.q=floor(rnd(4))}
 step(dt){for(let i=0;i<this.a.length;i++){const o=this.a[i];o.l-=dt;if(o.l<=0){const e=this.a.pop();if(e!==o){this.a[i]=e;i--}continue}const k=max(0,1-o.d*dt);o.vx*=k;o.vy=o.vy*k+o.g*dt;o.vz*=k;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.r+=o.w*dt}}
 sync(){const{p,c,r}=this.q,A=this.a,C=cam.position;if(this.sort){for(const o of A)o.k=(o.x-C.x)**2+(o.y-C.y)**2+(o.z-C.z)**2;A.sort((a,b)=>b.k-a.k)}for(let i=0;i<A.length;i++){const o=A[i],t=1-o.l/o.m;p.setXYZW(i,o.x,o.y,o.z,lerp(o.s0,o.s1,sqrt(t)));c.setXYZW(i,o.c[0],o.c[1],o.c[2],o.al*(t<.08?t/.08:1-((t-.08)/.92)**1.6));r.setXY(i,o.r,o.q)}this.q.g.instanceCount=A.length;p.needsUpdate=c.needsUpdate=r.needsUpdate=true}
 clear(){this.a.length=0}}
const smokeP=new Pool(isTouch?900:2200,`uniform sampler2D uPuff;varying vec2 vU,vQ;varying vec4 vC;varying vec3 vWP,vN;void main(){vec4 t=texture2D(uPuff,vU);float a=t.a*vC.a;if(a<.004)discard;float l=clamp(.55+.45*dot(normalize(vN),uSun)+(t.r-.55)*.8,0.,1.);vec3 c=vC.rgb*((uHor*.65+uZen*.6)+uSunC*(1.-uOver*.8)*1.35*l);float d=length(vWP-cameraPosition);gl_FragColor=vec4(haze(c,vWP),a*smoothstep(.6,5.,d));}`);
const fireP=new Pool(700,`uniform sampler2D uPuff;varying vec2 vU,vQ;varying vec4 vC;varying vec3 vWP,vN;void main(){vec4 t=texture2D(uPuff,vU);float k=clamp(1.-dot(vQ,vQ),0.,1.);float a=smoothstep(1.-vC.a,1.25-vC.a*.3,t.r*.75+k*.55)*t.a;gl_FragColor=vec4(vC.rgb*a*(.4+k*1.3),1.);}`,1);
const glowP=new Pool(600,`varying vec2 vU,vQ;varying vec4 vC;varying vec3 vWP,vN;void main(){float r=length(vQ);gl_FragColor=vec4(vC.rgb*pow(max(1.-r,0.),2.6)*vC.a,1.);}`,1);

/* ---------- film: bloom, tone curve, sight glass, grain ---------- */
const rt=(s=0)=>new T3.WebGLRenderTarget(4,4,{type:T3.HalfFloatType,samples:s,depthBuffer:!!s,minFilter:T3.LinearFilter,magFilter:T3.LinearFilter}),mainRT=rt(4),b1=rt(),b2=rt(),b3=rt(),b4=rt();
const fsq=new T3.Mesh(new T3.PlaneGeometry(2,2)),fsS=new T3.Scene(),fsC=new T3.Camera();fsq.frustumCulled=false;fsS.add(fsq);
const pass=(f,u)=>new T3.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vU;'+f,depthTest:false,depthWrite:false});
const mPre=pass(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++)c+=min(texture2D(t,vU+(vec2(i,j)-.5)*px).rgb,vec3(14.));c/=16.;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th*2.2+.01,l),1.);}`,{t:{value:null},px:{value:new T3.Vector2()},th:{value:1}});
const mBlur=pass(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vU).rgb*.227;c+=(texture2D(t,vU+px*1.385).rgb+texture2D(t,vU-px*1.385).rgb)*.316;c+=(texture2D(t,vU+px*3.231).rgb+texture2D(t,vU-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:{value:new T3.Vector2()}});
const mOut=pass(`uniform sampler2D t,a,b;uniform float ex,hit,tm,asp,glass,blur_;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=vU;vec3 m=texture2D(t,u).rgb;if(blur_>.001){vec2 d=(u-.5)*blur_*.03;m=(m+texture2D(t,u+d).rgb+texture2D(t,u-d).rgb+texture2D(t,u+d.yx).rgb+texture2D(t,u-d.yx).rgb)/5.;}vec3 c=m+texture2D(a,u).rgb*.3+texture2D(b,u).rgb*.38;vec2 q=(u-.5)*vec2(min(asp,1.5),1.);float r=dot(q,q);c*=ex*(1.-.4*smoothstep(.1,.75,r));
 float l=dot(c,vec3(.3,.6,.1));c=max(mix(vec3(l),c,.9),0.)*vec3(1.03,1.,.94);c=mix(c,c*vec3(.86,1.03,.84),glass);c=mix(c,vec3(.35,.01,.0),hit*smoothstep(.05,.5,r)*.85);c=aces(c*.86);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(vU+tm,vec2(12.9898,78.233)))*43758.5)-.5)*.02;gl_FragColor=vec4(c,1.);}`,{t:{value:null},a:{value:null},b:{value:null},ex:{value:1},hit:{value:0},glass:{value:0},blur_:{value:0},tm:{value:0},asp:{value:1}});
const full=(m,t)=>{fsq.material=m;gl.setRenderTarget(t);gl.render(fsS,fsC)};let RW=2,RH=2;
function resize(w,h,pr){gl.setPixelRatio(1);RW=max(2,round(w*pr));RH=max(2,round(h*pr));gl.setSize(RW,RH,false);mainRT.setSize(RW,RH);const q=(r,k)=>r.setSize(max(1,RW>>k),max(1,RH>>k));q(b1,2);q(b2,2);q(b3,4);q(b4,4);mOut.uniforms.asp.value=w/h}
function renderAll(){UN.uT.value=performance.now()/1000%3600;dome.position.copy(cam.position);gl.setRenderTarget(mainRT);gl.clear();gl.render(scene,cam);const blur=(a,b)=>{mBlur.uniforms.t.value=a.texture;mBlur.uniforms.px.value.set(1/a.width,0);full(mBlur,b);mBlur.uniforms.t.value=b.texture;mBlur.uniforms.px.value.set(0,1/a.height);full(mBlur,a)};
 mPre.uniforms.t.value=mainRT.texture;mPre.uniforms.px.value.set(1/RW,1/RH);mPre.uniforms.th.value=1.3;full(mPre,b1);blur(b1,b2);mPre.uniforms.t.value=b1.texture;mPre.uniforms.px.value.set(1/b1.width,1/b1.height);mPre.uniforms.th.value=.001;full(mPre,b3);blur(b3,b4);
 const u=mOut.uniforms;u.t.value=mainRT.texture;u.a.value=b1.texture;u.b.value=b3.texture;u.ex.value=time.ex;u.tm.value=UN.uT.value%7;full(mOut,null)}
