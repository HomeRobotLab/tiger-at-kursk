'use strict';
/* What hits leave behind on a vehicle. Each mark is cut to fit the real plates it lands on, so a scar bends round a
   corner, turns with the turret and stays there for the rest of the battle. Also side skirts, fuel drums and other
   fittings that can be knocked off, and the pieces that fly away.
   Kinds: 0 bullet chip, 1 gouge from a glancing shell, 2 dent from a shell the armour stopped, 3 clean shell hole,
   4 blast scorch, 5 rocket or shaped charge. */
const dmgM=pbr({transparent:true,roughness:.8,metalness:.1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,depthWrite:false},{key:'dmg',vd:'attribute vec4 aM;varying vec4 vM;',b:'vM=aM;',
 fd:`varying vec4 vM;float gM=0.,gR=.8;float nq(vec2 u){return texture2D(uNoise,u+vM.w*3.7).g;}
 float hgt(vec2 u){float r=length(u),k=vM.z;if(k<.5)return -(1.-smoothstep(.1,.42,r))*.5+smoothstep(.3,.46,r)*(1.-smoothstep(.46,.66,r))*.28;
  if(k<1.5){float e=abs(u.y)/(.34*(1.-.55*abs(u.x)));return -(1.-smoothstep(0.,.8,e))*.7*smoothstep(1.,.7,abs(u.x))+smoothstep(.7,1.,e)*(1.-smoothstep(1.,1.5,e))*.3;}
  if(k<2.5)return -(1.-smoothstep(.05,.44,r))*.9+smoothstep(.34,.48,r)*(1.-smoothstep(.48,.7,r))*.42;
  if(k<3.5){float a=atan(u.y,u.x),q=.36+.03*sin(a*5.+vM.w*30.);return -(1.-smoothstep(q*.7,q,r))*1.2+smoothstep(q*.9,q*1.12,r)*(1.-smoothstep(q*1.12,q*1.6,r))*.55;}
  if(k<4.5)return nq(u*1.3)*.1;return -(1.-smoothstep(.05,.13,r))*.9+smoothstep(.12,.17,r)*(1.-smoothstep(.17,.28,r))*.4;}`,
 c:`{vec2 u=vM.xy;float k=vM.z,r=length(u),an=atan(u.y,u.x),n=nq(u*.23),n2=nq(u*.7+.4);float A=0.;vec3 C=vec3(.2);const vec3 steel=vec3(.5,.49,.47),rust=vec3(.16,.075,.04),prim=vec3(.115,.055,.038);
  if(k<.5){float e=r+(n-.5)*.5;A=1.-smoothstep(.55,.72,e);C=mix(steel,prim,smoothstep(.28,.5,e));gM=1.-smoothstep(.25,.45,e);C*=.55+.5*smoothstep(0.,.3,r);}
  else if(k<1.5){float e=abs(u.y)/(.4*(1.-.5*abs(u.x)))+(n2-.5)*.9,x=abs(u.x)+(n-.5)*.3;A=(1.-smoothstep(.95,1.3,e))*(1.-smoothstep(.8,1.,x));float s=.75+.5*nq(vec2(u.x*.05,u.y*1.4));C=mix(steel*s,prim*.8,smoothstep(.55,.95,e));gM=1.-smoothstep(.5,.9,e);}
  else if(k<2.5){float e=r+(n-.5)*.3;float fl=1.-smoothstep(.62,.78,e+.12*sin(an*7.+n*6.));A=max(fl,.55*(1.-smoothstep(.7,1.,r)));C=mix(steel*(.7+.5*n2),prim*.85,smoothstep(.46,.62,e));C=mix(C,vec3(.045,.04,.038),smoothstep(.68,.8,e));C=mix(C*.35,C,smoothstep(.02,.2,r));gM=1.-smoothstep(.44,.56,e);}
  else if(k<3.5){float q=.36+.03*sin(an*5.+vM.w*30.),ry=.5+.5*nq(vec2(an*.35,.3));float so=(1.-smoothstep(.45,1.,r/(.62+.5*ry)));A=max(so*.85,1.-smoothstep(q*1.3,q*1.75,r+(n-.5)*.12));C=mix(steel*.9,vec3(.2,.13,.16),smoothstep(q*1.1,q*1.35,r));C=mix(C,vec3(.03,.026,.024),smoothstep(q*1.35,q*1.6,r));C=mix(vec3(.004,.0035,.003),C,smoothstep(q*.82,q,r));gM=smoothstep(q*.85,q,r)*(1.-smoothstep(q*1.15,q*1.4,r));}
  else if(k<4.5){float ry=nq(vec2(an*.28,.1))*.6+nq(vec2(an*.9,r*.15))*.4;float e=r*(1.25-.6*ry);A=(1.-smoothstep(.38,1.02,e+(n-.5)*.3))*.97*(.78+.4*n2);C=mix(vec3(.022,.02,.018),vec3(.085,.07,.055),smoothstep(.2,.8,e));float sp=smoothstep(.69,.73,nq(u*1.9));C=mix(C,steel*.7,sp*step(r,.8));A=max(A,sp*(1.-smoothstep(.6,.95,r))*.9);gM=sp*.8;}
  else{float ry=.35+.9*nq(vec2(an*.5,.2));A=max((1.-smoothstep(.1,1.,r/(.45+.6*ry)))*.92,1.-smoothstep(.22,.3,r));C=mix(vec3(.025,.021,.019),vec3(.1,.07,.05),smoothstep(.3,.9,r));C=mix(steel*.8,C,smoothstep(.15,.22,r));C=mix(vec3(.004),C,smoothstep(.1,.14,r));gM=smoothstep(.11,.14,r)*(1.-smoothstep(.17,.23,r));}
  diffuseColor=vec4(mix(C,C*rust*3.,.18),A);if(A<.02)discard;gR=mix(.9,.36,gM);}`,
 r:'roughnessFactor=gR;',m:'metalnessFactor=gM*.8;',
 n:`{vec2 u=vM.xy;vec3 px=dFdx(vWP),py=dFdy(vWP);vec2 ux=dFdx(u),uy=dFdy(u);float dt=ux.x*uy.y-ux.y*uy.x;if(abs(dt)>1e-9&&vM.z!=4.){vec3 T=(px*uy.y-py*ux.y)/dt,B=(py*ux.x-px*uy.x)/dt;float e=.05,h=hgt(u),gx=(hgt(u+vec2(e,0.))-h)/e,gy=(hgt(u+vec2(0.,e))-h)/e;vec3 wn=normalize(vWN)-(normalize(T)*gx+normalize(B)*gy)*.42;normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}}`});
const PLT=new WeakMap();
// The plates of a model as a flat list: nine coordinates, a normal and a bounding box for each triangle.
function plates(g){let P=PLT.get(g);if(P)return P;const a=g.attributes.position.array,c=g.attributes.color?.array,L=[];const A=V(),B=V(),C=V(),N=V();for(let i=0;i<a.length;i+=9){if(c&&c[i]===WEAR[0])continue;A.fromArray(a,i);B.fromArray(a,i+3);C.fromArray(a,i+6);N.subVectors(B,A).cross(vB.subVectors(C,A));const ar=N.length()/2;if(ar<1e-5)continue;N.divideScalar(ar*2);L.push(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z,N.x,N.y,N.z,min(A.x,B.x,C.x),min(A.y,B.y,C.y),min(A.z,B.z,C.z),max(A.x,B.x,C.x),max(A.y,B.y,C.y),max(A.z,B.z,C.z))}P=new Float32Array(L);PLT.set(g,P);return P}
const rO=V(),rD=V(),rI=new T3.Matrix4(),hN=V(),hP=V();
// First plate of this mesh met by a ray, in the mesh's own space. Returns the distance, and fills hP and hN.
function castOn(P,o,d,lim){let b=lim,k=-1;for(let i=0;i<P.length;i+=18){const nx=P[i+9],ny=P[i+10],nz=P[i+11],q=nx*d.x+ny*d.y+nz*d.z;if(q>-1e-4)continue;const t=((P[i]-o.x)*nx+(P[i+1]-o.y)*ny+(P[i+2]-o.z)*nz)/q;if(t<0||t>=b)continue;const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,e=.002;if(x<P[i+12]-e||y<P[i+13]-e||z<P[i+14]-e||x>P[i+15]+e||y>P[i+16]+e||z>P[i+17]+e)continue;let in_=1;for(let j=0;j<3&&in_;j++){const a=i+j*3,c=i+((j+1)%3)*3,ex=P[c]-P[a],ey=P[c+1]-P[a+1],ez=P[c+2]-P[a+2],rx=x-P[a],ry=y-P[a+1],rz=z-P[a+2];if((ey*rz-ez*ry)*nx+(ez*rx-ex*rz)*ny+(ex*ry-ey*rx)*nz<-1e-7)in_=0}if(in_){b=t;k=i}}
 if(k<0)return null;hN.set(P[k+9],P[k+10],P[k+11]);hP.copy(o).addScaledVector(d,b);return b}
const DCAP=isTouch?1500:3600;
function dmgOf(mesh){if(mesh.userData.d)return mesh.userData.d;const g=new T3.BufferGeometry(),A=(k,n)=>{const a=new T3.BufferAttribute(new Float32Array(DCAP*n),n);a.setUsage(T3.DynamicDrawUsage);g.setAttribute(k,a);return a};const d={p:A('position',3),n:A('normal',3),m:A('aM',4),i:0,top:0,L:[]};d.o=new T3.Mesh(g,dmgM);d.o.frustumCulled=false;d.o.receiveShadow=true;d.o.userData.dmg=1;g.setDrawRange(0,0);mesh.parent.add(d.o);d.o.position.copy(mesh.position);d.o.rotation.copy(mesh.rotation);return mesh.userData.d=d}
const dX=V(),dY=V();
// Cut every plate near the point down to the square of the mark and lay the pieces a hair above the steel.
function cutMark(mesh,p,n,along,w,h,kind,tag=-1,only){const d=dmgOf(mesh),P=only||plates(mesh.geometry),R=max(w,h)*1.05,sd=rnd();dX.copy(along).addScaledVector(n,-along.dot(n));if(dX.lengthSq()<1e-4)dX.set(n.y,n.z,n.x).cross(n);dX.normalize();dY.crossVectors(n,dX);const V_=[];
 for(let i=0;i<P.length;i+=18){if(P[i+12]>p.x+R||P[i+15]<p.x-R||P[i+13]>p.y+R||P[i+16]<p.y-R||P[i+14]>p.z+R||P[i+17]<p.z-R)continue;if(kind===4&&max(P[i+15]-P[i+12],P[i+16]-P[i+13],P[i+17]-P[i+14])<.16)continue;const f=P[i+9]*n.x+P[i+10]*n.y+P[i+11]*n.z;if(f<(kind===4?.05:.3))continue;let q=[];for(let j=0;j<9;j+=3){const x=P[i+j]-p.x,y=P[i+j+1]-p.y,z=P[i+j+2]-p.z;q.push([(x*dX.x+y*dX.y+z*dX.z)/w,(x*dY.x+y*dY.y+z*dY.z)/h,x*n.x+y*n.y+z*n.z])}const dep=max(.05,R*.55);
  for(const[a,s,l]of[[0,1,1],[0,-1,1],[1,1,1],[1,-1,1],[2,1,dep],[2,-1,dep]]){const o=[];for(let j=0;j<q.length;j++){const A=q[j],B=q[(j+1)%q.length],u=l-A[a]*s,v=l-B[a]*s;if(u>=0)o.push(A);if(u*v<0){const t=u/(u-v);o.push([lerp(A[0],B[0],t),lerp(A[1],B[1],t),lerp(A[2],B[2],t)])}}q=o;if(q.length<3)break}
  for(let j=1;j<q.length-1;j++)for(const v of[q[0],q[j],q[j+1]])V_.push(v[0],v[1],v[2],P[i+9],P[i+10],P[i+11])}
 const c=V_.length/6;if(!c||c>DCAP*.6)return;if(d.i+c>DCAP){for(let j=d.i;j<d.top;j++)d.p.setXYZ(j,0,0,0);d.i=0}const s=d.i,lift=.0035+(d.q=(d.q||0)+1)%8*.0006;for(let j=0;j<c;j++){const k=j*6,a=V_[k]*w,b=V_[k+1]*h,e=V_[k+2];const nx=V_[k+3],ny=V_[k+4],nz=V_[k+5];d.p.setXYZ(s+j,p.x+dX.x*a+dY.x*b+n.x*e+nx*lift,p.y+dX.y*a+dY.y*b+n.y*e+ny*lift,p.z+dX.z*a+dY.z*b+n.z*e+nz*lift);d.n.setXYZ(s+j,nx,ny,nz);d.m.setXYZW(s+j,V_[k],V_[k+1],kind,sd)}
 d.i+=c;d.top=max(d.top,d.i);if(tag>=0)d.L.push([tag,s,c]);d.p.needsUpdate=d.n.needsUpdate=d.m.needsUpdate=true;d.o.geometry.setDrawRange(0,d.top)}
const MSZ=[[.047,.047],[.3,.085],[.17,.17],[.2,.2],[1,1],[.42,.42]];
// Mark a vehicle where a flight path meets it. p is near the hit, dir the direction of flight, k scales the mark.
function scarV(o,p,dir,kind,k=1){if(!o.sp.fam&&!o.sp.gun)return;if(hypot(p.x-cam.position.x,p.z-cam.position.z)>(kind?900:170))return;const M=[o.m.root.children[0],o.m.tur.children[0],o.m.gun.children[0]];let b=7,H=null;const l=hypot(dir.x,dir.y,dir.z)||1;
 for(let j=0;j<3;j++){const m=M[j];if(!m||!m.isMesh||!m.geometry.attributes.color)continue;rI.copy(m.matrixWorld).invert();rO.set(p.x-dir.x/l*3.4,p.y-dir.y/l*3.4,p.z-dir.z/l*3.4).applyMatrix4(rI);rD.set(dir.x/l,dir.y/l,dir.z/l).transformDirection(rI);const t=castOn(plates(m.geometry),rO,rD,b);if(t!==null){b=t;H={m,p:hP.clone(),n:hN.clone(),d:rD.clone(),tag:-1}}}
 // fittings that hang on the outside take the mark first
 const Q=o.m.loose;if(Q){const m=Q.m;rI.copy(o.m.root.matrixWorld).invert();const ro=V(p.x-dir.x/l*3.4,p.y-dir.y/l*3.4,p.z-dir.z/l*3.4).applyMatrix4(rI),rd=V(dir.x/l,dir.y/l,dir.z/l).transformDirection(rI);Q.P.forEach((q,i)=>{if(Q.off[i])return;rO.copy(ro).sub(vC.set(q[0],q[1],q[2]));const t=castOn(plates(m.geometry),rO,rd,b);if(t!==null){b=t;H={m:M[0],p:hP.clone().add(vC),n:hN.clone(),d:rd.clone(),tag:i}}})}
 if(!H)return null;const[w,h]=MSZ[kind];let only=null;if(H.tag>=0){const q=Q.P[H.tag],S=plates(Q.m.geometry);only=S.slice();for(let i=0;i<only.length;i+=18){for(let j=0;j<9;j+=3){only[i+j]+=q[0];only[i+j+1]+=q[1];only[i+j+2]+=q[2]}for(const j of[12,15]){only[i+j]+=q[0];only[i+j+1]+=q[1];only[i+j+2]+=q[2]}}}
 if(kind===4){cutMark(M[0],H.m===M[0]?H.p:V().copy(H.p).applyMatrix4(H.m.matrixWorld).applyMatrix4(vMI(M[0])),H.m===M[0]?H.n:V().copy(H.n).transformDirection(H.m.matrixWorld).transformDirection(vMI(M[0])),dX.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).clone(),w*k,h*k,4);if(H.m!==M[0])cutMark(H.m,H.p,H.n,V(rnd(-1,1),rnd(-1,1),rnd(-1,1)),w*k,h*k,4)}
 else cutMark(H.m,H.p,H.n,kind===1?H.d:V(rnd(-1,1),rnd(-1,1),rnd(-1,1)),w*k,h*k,kind,H.tag,only);return H}
const vMI=m=>new T3.Matrix4().copy(m.matrixWorld).invert();
// Splinters from a shell that burst close by.
function splinters(o,p,R){const d=hypot(o.x-p.x,o.z-p.z);if(d>R*1.1)return;const n=round((1-d/R/1.1)*(isTouch?5:13));for(let i=0;i<n;i++){const q={x:o.x+rnd(-1.6,1.6),y:o.y+rnd(.6,2.5),z:o.z+rnd(-2.6,2.6)},dr={x:q.x-p.x,y:q.y-p.y-.3,z:q.z-p.z};scarV(o,q,dr,0,rnd(.7,1.9))}if(d<5.5)scarV(o,{x:o.x,y:o.y+1.2,z:o.z},{x:o.x-p.x,y:.3,z:o.z-p.z},4,rnd(.8,1.15))}

/* ---------- fittings that come off ---------- */
const looseM={};
function fit_(root,geo,mat,P){const m=new T3.InstancedMesh(geo,mat,P.length);P.forEach((q,i)=>m.setMatrixAt(i,M4.makeTranslation(q[0],q[1],q[2])));m.castShadow=m.receiveShadow=true;root.add(m);return{m,P,off:P.map(()=>0)}}
const DEB=[];
function fling(geo,mat,x,y,z,ry,v,flat=.05){if(DEB.length>26){const d=DEB.shift();scene.remove(d.m)}const m=new T3.Mesh(geo,mat);geo.boundingBox||geo.computeBoundingBox();const c=geo.boundingBox.getCenter(V());const g=new T3.Group();m.position.copy(c).negate();g.add(m);m.castShadow=m.receiveShadow=true;g.position.set(x,y,z);g.rotation.set(0,ry,0);scene.add(g);DEB.push({m:g,v,w:[rnd(-7,7),rnd(-5,5),rnd(-7,7)],flat,t:0})}
function stepDeb(dt){for(const d of DEB){if(d.end)continue;const p=d.m.position;d.t+=dt;d.v.y-=G*dt;p.x+=d.v.x*dt;p.y+=d.v.y*dt;p.z+=d.v.z*dt;d.m.rotation.x+=d.w[0]*dt;d.m.rotation.y+=d.w[1]*dt;d.m.rotation.z+=d.w[2]*dt;const g=gd(p.x,p.z)+d.flat;if(p.y<g){p.y=g;if(abs(d.v.y)>2.5){snd('clang',p,.35);d.v.y*=-.28;d.v.x*=.5;d.v.z*=.5;d.w=d.w.map(q=>q*.5);dirtHit({x:p.x,y:g,z:p.z},1)}else{d.end=1;d.m.rotation.x=rnd(-.08,.08);d.m.rotation.z=PI/2*(d.flat<.1?1:0)+rnd(-.08,.08)}}}}
const clearDeb=()=>{for(const d of DEB.splice(0))scene.remove(d.m)};
// Knock off whatever hangs within r metres of a hit. Returns how many pieces went.
function knock(o,p,r,push=5){const Q=o.m.loose;if(!Q)return 0;rI.copy(o.m.root.matrixWorld).invert();const l=vA.set(p.x,p.y,p.z).applyMatrix4(rI).clone();let n=0;Q.P.forEach((q,i)=>{if(Q.off[i]||hypot(q[0]-l.x,q[1]-l.y,q[2]+(q[3]||0)-l.z)>r)return;Q.off[i]=1;n++;Q.m.setMatrixAt(i,M4.makeScale(0,0,0));Q.m.instanceMatrix.needsUpdate=true;const d=o.m.root.children[0].userData.d;if(d)for(const e of d.L)if(e[0]===i){for(let j=0;j<e[2];j++)d.p.setXYZ(e[1]+j,0,0,0);d.p.needsUpdate=true}
  const w=vB.set(q[0],q[1],q[2]+(q[3]||0)).applyMatrix4(o.m.root.matrixWorld),[fx,fz]=fwd(o.h),s=sign(q[0]);fling(Q.m.geometry,Q.m.material,w.x,w.y,w.z,-o.h,V(-fz*s*rnd(.4,1)*push+rnd(-1.5,1.5),rnd(2,push),fx*s*rnd(.4,1)*push+rnd(-1.5,1.5)),Q.flat);if(Q.fuel)o.fuel=rnd(9,18)});if(n)snd('crash',o,.5);return n}

/* ---------- hatches ---------- */
// Lids hinge open when the commander is up and shut when he drops down.
function lids(o,dt){const L=o.m.lids;if(!L)return;let up;if(o===me){up=hatch&&me.alive}else{const a=o.ai;if((a.ht=(a.ht||0)-dt)<0){a.ht=rnd(.5,1);a.hot=a.hot&&a.hot>tm?a.hot:0;if(o.alive&&(a.los&&a.tg&&dist(o,a.tg)<260||SO.some(s=>s.side!==o.side&&!s.dead&&abs(s.x-o.x)<130&&abs(s.z-o.z)<130&&s.mode!=='flee'&&s.mode!=='hurt')))a.hot=tm+rnd(6,11)}up=o.alive&&!a.hot}
 if(!o.alive)up=o.lid>.5;if(o.lid===undefined)o.lid=up?1:0;const w=o.lid;o.lid=clamp(w+(up?dt*2.1:-dt*2.6),0,1);if(o===me&&w>0&&o.lid===0&&st==='play')snd('hatch');const e=o.lid*o.lid*(3-2*o.lid);for(const[g,a]of L)g.rotation.z=a*e;if(o.m.man){const y=o.m.manY??(o.m.manY=o.m.man.position.y);o.m.man.position.y=y-(1-smooth(.35,1,o.lid))*.75;if(o!==me)o.m.man.visible=o.alive&&o.lid>.3}}
