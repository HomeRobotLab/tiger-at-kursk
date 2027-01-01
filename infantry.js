'use strict';
/* How soldiers on both sides think and move, in the city and in open country, and the platoon, flags and orders for
   open-country missions. Loaded before game.js; everything here runs only after that file has started. */

/* ---------- open country: flags, platoon and orders ---------- */
// Named positions for each open-country mission: name, x, z, who holds it at the start (0 yours, 1 theirs, -1 nobody).
const LAND=[[['Left trench',-210,-8,1],['Right trench',235,-6,1],['Road north',45,-300,1]],[['Forward trench',-20,118,1],['Village',40,-60,1],['North road',20,-320,1]],[['Trench',230,-85,1],['Wood edge',-60,-50,1],['Crest',200,-400,1]],[['Left wheat',-210,170,0],['Ridge',0,210,0],['Right wheat',220,180,0]],[['Road bend',40,-230,1],['Crossroads',70,90,1],['Village',90,420,1]],[['Left farm',-250,60,-1],['Hill',0,0,-1],['Right farm',250,40,-1]]];
const FR=()=>mis.city?33:48, MAPR=()=>mis.city?352:900;
const farOf=(g,o,tank)=>cityOn?fdist(tank?g.tf:g.mf,o.x,o.z):hypot(g.x-o.x,g.z-o.z);
function landSetup(m){SQ=[];GO={};FOCUS=null;FF=null;csel='all';corder='adv';for(const f of FLAGS)scene.remove(f.o);FLAGS.length=0;(LAND[MIS.indexOf(m)]||[]).forEach(([n,x,z,own],i)=>addFlag({n,x,z},own,'ABCDE'[i]));for(const f of FLAGS)setFlag(f);
 CD={prem:[1e3,1e3],t:0,res:{t:2,i:3},rt:0,ri:0,dt:0};const[x,z]=m.start,b=m.face?-1:1;squad(0,x-10*b,z+14*b,8,null,me.h);squad(0,x+10*b,z+14*b,8,null,me.h);issue('follow');msgs=[];$('#log').innerHTML='';say('Radio',isTouch?'Platoon is ready. Tap Orders to send them.':'Platoon is ready. Press E for the map, or F to advance together.')}
// Runs every step next to the mission's own rules.
function landRules(dt){if(!CD)return;if((CD.pt=(CD.pt||0)-dt)<0){CD.pt=.3;CD.prem=['t','i'].map(k=>GO[k]&&GO[k].x!==undefined?hypot(GO[k].x-me.x,GO[k].z-me.z):1e3)}flagStep(dt);if(FOCUS&&!FOCUS.alive)FOCUS=null;
 const R=CD.res,h=mis.face||0,bk=(d,w)=>{const a=me.h+PI+rnd(-w,w);return[clamp(me.x+sin(a)*d,-1400,1400),clamp(me.z-cos(a)*d,-1400,1400)]},T=mates();
 if(T.length<3&&R.t>0&&(CD.rt+=dt)>45){CD.rt=0;R.t--;const[x,z]=bk(260,.5),u=T.map(o=>o.fx),fx=[-58,58,-34,34].find(q=>!u.includes(q))??80,o=addVeh('p4',x,z,me.h,0,'mate',String(724+R.t%5));o.fx=fx;o.fz=20;o.num=724+R.t%5;say('Radio','Another Panzer IV is moving up to you.')}
 if(lads().length<8&&R.i>0&&(CD.ri+=dt)>32){CD.ri=0;R.i--;const[x,z]=bk(120,.6);squad(0,x,z,8,null,me.h);say('Radio','A fresh squad is coming up behind you.')}}
const orderLine=()=>{const l=q=>{const o=GO[q];return!o?'':o.k==='follow'?'following you':o.k==='hold'?'holding':`${o.k==='adv'?'advancing with you to':'attacking'} ${o.f?o.f.L:'your mark'}`};return`Tanks (${mates().length}) ${l('t')}. Infantry (${lads().length}) ${l('i')}.`};
// Your tanks in open country: keep formation, hold, or go for the objective in line abreast, stopping to fire.
function landTank(o,dt,T,D_){const a=o.ai,O=GO.t,S=o.sp,c=cos(me.h),s=sin(me.h);let gx,gz,go=1,near_=16;if(!O||O.k==='follow'){gx=me.x+o.fx*c-o.fz*s;gz=me.z+o.fx*s+o.fz*c}else if(O.k==='hold'){const h=o.hold||(o.hold=[o.x,o.z]);gx=h[0];gz=h[1]}else{if(O.dir===undefined)O.dir=atan2(O.x-me.x,-(O.z-me.z));const q=O.dir,k=.62;gx=O.x+(o.fx*cos(q)-o.fz*sin(q))*k;gz=O.z+(o.fx*sin(q)+o.fz*cos(q))*k;const r=hypot(gx-o.x,gz-o.z);if(O.k==='adv'&&CD.prem[0]>70&&r<CD.prem[0]-(abs(me.v)>2.5?75:15))go=0}
 const d=hypot(gx-o.x,gz-o.z),ready=T&&a.los&&o.rel<1.3&&D_<850;a.cool=(a.cool||0)-dt;if(ready&&!(a.stop>0)&&a.cool<=0)a.stop=3.4;let th=0,tn=0;
 if(a.stop>0){a.stop-=dt;if(a.stop<=0||o.rel>1.6){a.stop=0;a.cool=2.6}}else if(go&&d>near_){let y=wrap(atan2(gx-o.x,-(gz-o.z))-o.h),sl=1;const[fx,fz]=fwd(o.h);for(const e of VE)if(e!==o){const X=e.x-o.x,Z=e.z-o.z,f=X*fx+Z*fz,r=-X*fz+Z*fx;if(f>1&&f<20&&abs(r)<5){y+=(r>0?-1:1)*.7*(1-f/22);sl=.6}}tn=clamp(y*2.2,-1,1);th=(abs(y)>1.2?.1:clamp(d/30,.4,1))*sl}
 if(!th&&!tn)tn=T&&a.los?clamp(wrap(o.want-o.h)*1.2,-.6,.6):(!O||O.k==='follow')?clamp(wrap(me.h-o.h),-.6,.6):0;hullMG(o,dt);drive(o,th,tn,dt)}

/* ---------- squads ---------- */
// Infantry that arrives in open country comes as squads with a job: attack whoever is nearest, or defend a place.
function landMen(x,z,mode,n){for(let i=0;i<n;i+=8){const k=min(8,n-i),X=x+rnd(-38,38),Z=z+rnd(-18,18),q=squad(1,X,Z,k,mode==='hold'?{k:'atk',x:X,z:Z}:null,PI);q.atk=mode!=='hold';q.fl_=rnd()<.5?-1:1;if(!q.atk)for(const s of q.men)s.gr=1;if(q.atk&&i===0)q.wh=1}}
let sqT=0;function squadStep(dt){if((sqT-=dt)>0)return;sqT=.5;for(let i=SQ.length-1;i>=0;i--)if(SQ[i].side&&SQ[i].n&&!SQ[i].men.some(s=>!s.dead))SQ.splice(i,1);
 for(const q of SQ){const A=q.men.filter(s=>!s.dead&&s.mode==='sq');if(!A.length)continue;let c=0;for(const s of A)if(s.sup>.3||(s.tg&&dist(s,s.tg)<190))c++;if(c)q.ct=tm+5;const lost=(q.was||A.length)-A.length;if(lost>0)q.lt=(q.lt||0)+lost;else q.lt=max(0,(q.lt||0)-.05);q.was=A.length;
  // Too many losses at once: the rest pull back to cover, get their breath and go again.
  if(!q.bd&&q.n>4&&A.length<=q.n*.45&&q.lt>1.5){q.bd=1;q.bk=tm+rnd(9,15);const t=threat(A[0]);if(!q.side)say('Infantry',`Squad ${q.id} is falling back!`,10);for(const s of A)if(t)backOff(s,t,q.bk-tm)}
  if(q.side&&!cityOn&&q.atk&&(q.oT=(q.oT||0)-.5)<0){q.oT=rnd(4,7);const p=A[0];let b=null,w=1e9;for(const o of VE)if(!o.side&&o.alive){const d=dist(o,p)*(o===me?1.1:1.3);if(d<w){w=d;b=o}}for(const u of SQ)if(!u.side){const m=u.men.find(s=>!s.dead);if(m&&dist(m,p)*.8<w){w=dist(m,p)*.8;b=m}}for(const f of FLAGS)if(f.own===0){const d=hypot(f.x-p.x,f.z-p.z)*.9;if(d<w){w=d;b=f}}if(b&&(!q.ord||hypot(q.ord.x-b.x,q.ord.z-b.z)>30)){q.ord={k:'atk',x:b.x,z:b.z};for(const s of A)s.slot=null}}
  if(q.wh&&q.ct>tm){q.wh=0;snd('whistle',A[0],1)}if(!q.side&&q.ct>tm&&A.filter(s=>s.sup>1.2).length>=max(3,A.length*.6))say('Infantry',`Squad ${q.id} is pinned down!`,24)}}
// The enemy a man worries about most: a close tank, else whoever he is shooting at, else the nearest one in sight.
function threat(s){let b=null,q=130;for(const o of VE)if(o.alive&&o.side!==s.side&&o.sp.fam){const d=dist(o,s);if(d<q){q=d;b=o}}if(b&&q<55)return b;if(s.tg)return s.tg;return b||near(s)}
const freeAt=(x,z)=>cityOn?!ctop(x,z)&&NB[0][ni(x,z)]<255:!inHut(x,gh(x,z)+1,z,.4);
// A spot nearby that the threat cannot see or shoot into: a corner, a wreck, a friendly tank, a hut, a fold in the ground.
function coverFrom(s,t,rad=14,away=0){const ty=t.y+(t.sp?2.4:1.4),C=[];const behind=(o,w)=>{const a=atan2(o.x-t.x,-(o.z-t.z));C.push([o.x+sin(a)*w+rnd(-1,1),o.z-cos(a)*w+rnd(-1,1),1])};for(const o of VE)if(o!==t&&hypot(o.x-s.x,o.z-s.z)<rad+6&&(!o.alive||o.side===s.side)&&abs(o.v)<1)behind(o,4.1);if(cityOn){for(const p of props2)if(!p.flat&&p.k==='bags'&&hypot(p.x-s.x,p.z-s.z)<rad)behind(p,1)}else for(const h of huts)if(hypot(h.x-s.x,h.z-s.z)<rad+10)behind(h,h.w+1.2);
 for(let i=0;i<11;i++){const a=rnd(TAU),r=rnd(2.5,rad);C.push([s.x+cos(a)*r,s.z+sin(a)*r,0])}let b=null,q=-1e9;const d0=hypot(s.x-t.x,s.z-t.z);for(const[x,z,k]of C){if(!freeAt(x,z)||(cityOn&&!clrLine(s.x,s.z,x,z,0)))continue;const y=gd(x,z),hid=k||!los(t.x,ty,t.z,x,y+1,z),g=(hid?16:0)+(hid&&!k&&!cityOn?-2:0)+(gh(s.x,s.z)-gh(x,z))*1.2-hypot(x-s.x,z-s.z)*.55+(hypot(x-t.x,z-t.z)-d0)*(.12+away)+rnd(3);if(SO.some(m=>m!==s&&!m.dead&&abs(m.x-x)<1&&abs(m.z-z)<1))continue;if(g>q){q=g;b=[x,z,hid]}}return b}
function rush(s,k,x,z,v,t,stay=0){s.rx={k,x,z,v,t,stay};s.wt=0}
function backOff(s,t,T){const c=coverFrom(s,t,26,.5);if(c)rush(s,'back',c[0],c[1],5.8,8,T)}
// Reflexes, a few times a second: jump clear of tanks and grenades, deal with a close tank, get out of fire.
function sense(s){const q=s.sq,R=s.rx;if(R&&R.k==='dodge')return;const esc=(ax,az,d,k,v,t)=>{for(const g of[0,.6,-.6,1.2,-1.2]){const a=atan2(ax,-az)+g,x=s.x+sin(a)*d,z=s.z-cos(a)*d;if(freeAt(x,z)){rush(s,k,x,z,v,t,k==='dodge'?.7:0);return true}}};
 for(const g of GR){const px=g.x+g.v.x*g.t,pz=g.z+g.v.z*g.t;if(g.by!==s&&g.t<1&&hypot(px-s.x,pz-s.z)<6)return esc(s.x-px||.1,s.z-pz,7,'dodge',6.3,1.6)}
 for(const o of VE)if(o.alive&&o.sp.fam&&abs(o.v)>1.2&&abs(o.x-s.x)<24&&abs(o.z-s.z)<24){const[a,b]=fwd(o.h),w=sign(o.v),dx=s.x-o.x,dz=s.z-o.z,f=(dx*a+dz*b)*w,r=-dx*b+dz*a;if(f>0&&f<(o.side===s.side?3.5+abs(o.v)*.8:5+abs(o.v)*1.25)&&abs(r)<(o.side===s.side?2.3:2.9)){const k=r>=0?1:-1;if(esc(-b*k,a*k,4.6,'dodge',6.3,1.5)||esc(b*k,-a*k,7.5,'dodge',6.3,1.9))return}}
 if((s.tk=(s.tk||0)-.22)<0){s.tk=rnd(.5,.9);const rad=cityOn?32:58;let e=null,d=rad;for(const o of VE)if(o.alive&&o.side!==s.side&&o.sp.fam){const w=dist(o,s);if(w<d&&los(o.x,o.y+2.4,o.z,s.x,s.y+1,s.z)){d=w;e=o}}
  if(e&&(!R||R.k==='cover')){const hunters=q.men.filter(m=>!m.dead&&m.rx&&m.rx.k==='hunt').length;if(s.gr&&s.cd<3&&hunters<2&&s.sup<1.2&&(d<16||abs(wrap(atan2(s.x-e.x,-(s.z-e.z))-e.h))>.6)){const[a,b]=fwd(e.h),dx=s.x-e.x,dz=s.z-e.z,k=-dx*b+dz*a>=0?1:-1;for(const[u,v]of[[-7,11],[-1,13],[-12,5]]){const x=e.x+a*u-b*k*v,z=e.z+b*u+a*k*v;if(freeAt(x,z)&&(!cityOn||clrLine(s.x,s.z,x,z,0))){if(!s.side&&!hunters)say('Infantry',`Going after that ${e.sp.name}!`,25);return rush(s,'hunt',x,z,5.9,6)}}}
   if(!R&&s.arm!=='ptrd'&&(s.cvT||0)<tm){s.cvT=tm+rnd(6,10);const c=coverFrom(s,e,18,.25);if(c&&c[2]){if(!s.side&&d<rad*.8)say('Infantry',`${e.sp.name}! Get into cover!`,30);return rush(s,'cover',c[0],c[1],5.8,5,rnd(3,7))}}}}
 if(!R&&s.sup>1.1&&(s.cvT||0)<tm){s.cvT=tm+rnd(4.5,9);if(rnd()<.7){const t=threat(s),c=t&&coverFrom(s,t,12);if(c&&c[2])return rush(s,'cover',c[0],c[1],6,3.5,rnd(2.5,6))}}}
// Where his orders want him next, in open country. Squads move in a loose line, and attackers swing round a flank.
function landWay(s,O){const q=s.sq;s.stay=0;if(!O){s.stay=1;return}
 if(O.k==='hold'){const h=s.hold||(s.hold=[s.x,s.z]);s.wp=h;if(hypot(h[0]-s.x,h[1]-s.z)<1.6)s.stay=1;return}
 if(O.k==='follow'){const side=q.id%2?-1:1,b=me.h+PI+side*(.35+.16*(s.n%4)),R=9+floor(s.n/4)*5+(s.n%4)*1.3+(q.id>2?9:0),x=me.x+sin(b)*R,z=me.z-cos(b)*R,d=hypot(me.x-s.x,me.z-s.z);if(hypot(x-s.x,z-s.z)<2.8||(abs(me.v)<.5&&d<R+6&&d>5.5))s.stay=1;else s.wp=[x,z];return}
 if(!s.slot||s.so!==O){s.so=O;const t=near(s);let b=null,w=-1e9;for(let i=0;i<9;i++){const a=rnd(TAU),r=rnd(4,O.f?30:22),x=O.x+cos(a)*r,z=O.z+sin(a)*r;if(!freeAt(x,z))continue;const g=(t&&!los(t.x,t.y+2.3,t.z,x,gh(x,z)+.6,z)?6:0)-gh(x,z)*.3+rnd(4)-hypot(x-s.x,z-s.z)*.06;if(g>w){w=g;b=[x,z]}}s.slot=b||[O.x,O.z]}
 const r=hypot(O.x-s.x,O.z-s.z),d=hypot(s.slot[0]-s.x,s.slot[1]-s.z);if(d<1.5){s.stay=1;return}if(O.k==='adv'&&CD.prem[1]>50&&r<CD.prem[1]-(abs(me.v)>2.5?60:22)){s.stay=1;return}
 if(r<45){s.wp=s.slot;return}if(q.dO!==O){q.dO=O;const a=q.men.find(m=>!m.dead)||s;q.dir=atan2(O.x-a.x,-(O.z-a.z))}const c=cos(q.dir),n=sin(q.dir),w=(s.n-3.5)*5+(q.side?(q.fl_||0)*min(75,r*.45):q.id%2?-15:15);s.wp=[O.x+c*w,O.z+n*w]}
// Returns what his body does: 0 running, 1 kneeling, 2 lying, 3 standing.
function squadMan(s,dt,go){const q=s.sq,O=s.side?q.ord:GO.i,px=s.x,pz=s.z,contact=(q.ct||0)>tm;const walk=(x,z,v)=>{go(x,z,v);if(cityOn?ctop(s.x,s.z)>1.1&&ctop(px,pz)<=1.1:huts.length&&inHut(s.x,s.y+1,s.z,.3)&&!inHut(px,s.y+1,pz,.3)){const ok=cityOn?(a,b)=>ctop(a,b)<=1.1:(a,b)=>!inHut(a,s.y+1,b,.3);if(ok(s.x,pz))s.z=pz;else if(ok(px,s.z))s.x=px;else{s.x=px;s.z=pz}}};
 if((s.sT=(s.sT||rnd(.2))-dt)<0){s.sT=.22;sense(s)}
 if(s.rx){const r=s.rx;r.t-=dt;if(r.at){if(r.t<0)s.rx=null;else return s.sup>.5||r.k==='dodge'?2:r.k==='back'?(s.sup>0?2:1):1}else if(r.t<0)s.rx=null;else if(hypot(r.x-s.x,r.z-s.z)<.8){if(r.stay>0){r.at=1;r.t=r.stay}else s.rx=null}else{walk(r.x,r.z,r.v);return 0}}
 s.wt=(s.wt||0)-dt;if(s.wt<=0){s.wt=rnd(.3,.55);cityOn?cityWay(s,O):landWay(s,O)}
 if(s.bag&&(!s.stay||!s.slot||hypot(s.slot[0]-s.x,s.slot[1]-s.z)>1.6))s.bag_=0;else s.bag_=1;
 if(s.stay||!s.wp){// In position: shift to another spot now and then, so nobody stays where he has been seen.
  if(contact&&(s.ps=(s.ps??rnd(6,14))-dt)<0&&s.sup<1){s.ps=rnd(7,15);if(O&&O.k!=='hold'&&O.k!=='follow'){s.slot=null;s.wt=0}else{const t=threat(s),c=t&&coverFrom(s,t,7);if(c&&(!s.hold||hypot(c[0]-s.hold[0],c[1]-s.hold[1])<12))rush(s,'cover',c[0],c[1],4.9,3,rnd(4,8))}}
  return s.sup>.6?2:contact||s.n%3?1:3}
 if(s.sup>1.3)return 2;
 // Under contact one half of the squad fires while the other half runs.
 if(contact&&(s.n&1)!==(floor((tm+q.id*1.3)/3.4)&1)&&!(O&&O.k==='follow'&&dist(s,me)>34))return s.sup>.2?2:1;
 walk(s.wp[0],s.wp[1],O&&O.k==='follow'&&(abs(me.v)>6||dist(s,me)>30)?6:contact?5.5:4.7);return 0}
// Men in a trench duck, move a few steps along it and come up somewhere else.
function trenchMan(s,dt,go){const P=trenches.flat();if(s.tq===undefined){let b=0,w=1e9;P.forEach((p,i)=>{const d=hypot(p[0]-s.x,p[1]-s.z);if(d<w){w=d;b=i}});s.tq=b;s.mt=rnd(4,12)}s.mt-=dt*(s.sup>1?2.5:1);if(s.mt<0&&!s.tp){const k=s.tq+(rnd()<.5?-1:1)*(rnd()<.4?2:1),a=P[s.tq],b=P[k],m=P[(k+s.tq)>>1];if(b&&hypot(b[0]-a[0],b[1]-a[1])<16&&m&&hypot(m[0]-a[0],m[1]-a[1])<9&&!SO.some(o=>o!==s&&!o.dead&&hypot(o.x-b[0],o.z-b[1])<1.5)){s.tp=[b[0],b[1],k]}s.mt=rnd(6,15)}
 if(s.tp){if(hypot(s.tp[0]-s.x,s.tp[1]-s.z)<.5){s.tq=s.tp[2];s.tp=null}else{go(s.tp[0],s.tp[1],2.6);return 1}}return 0}

/* ---------- map of the open country ---------- */
let landC=null;function landMap(){if(landC&&landC.m===mis)return landC;const N=500,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),I=x.createImageData(N,N),H_=new Float32Array((N+1)*(N+1)),k=2000/N;for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)H_[j*(N+1)+i]=gh(i*k-1000,j*k-1000);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const h=H_[j*(N+1)+i],r=H_[j*(N+1)+i+1],b=H_[(j+1)*(N+1)+i],s=clamp(1+((h-r)+(h-b))*.09,.8,1.16),L=floor(h/4)!==floor(r/4)||floor(h/4)!==floor(b/4)?.84:1,p=(j*N+i)*4;I.data[p]=203*s*L;I.data[p+1]=189*s*L;I.data[p+2]=149*s*L;I.data[p+3]=255}x.putImageData(I,0,0);const t=v=>(v+1000)/k;
 x.fillStyle='rgba(92,112,62,.6)';for(const[a,b,r,q]of mis.woods||[]){x.beginPath();x.ellipse(t(a),t(b),r/k,q/k,0,0,TAU);x.fill()}x.strokeStyle='#8a6f45';x.lineWidth=2.4;if(mis.road){x.beginPath();for(let z=-1000;z<=1000;z+=20)x.lineTo(t(mis.road(z)),t(z));x.stroke()}x.strokeStyle='#4a3a22';x.lineWidth=2;for(const T of trenches){x.beginPath();for(const[a,b]of T)x.lineTo(t(a),t(b));x.stroke()}x.fillStyle='#4f4430';for(const h of huts){x.save();x.translate(t(h.x),t(h.z));x.rotate(-h.r);x.fillRect(-2.2,-1.6,4.4,3.2);x.restore()}c.m=mis;return landC=c}
