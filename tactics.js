'use strict';
/* How crews and squads on both sides fight, after the field manuals of 1943.
   Tanks: section by section (one fires while one moves), hull-down positions, angled armour, backing off a crest to load,
   smoke to break contact. Soviet tanks pin the front and send the rest round the flanks. Anti-tank guns hold their fire for
   a close or a side shot, then the whole battery fires on one target. Infantry: machine gun as the base of fire, the rest
   move; men advance behind tanks; rocket teams stalk the sides. */
// Angle between where a tank points and where somebody stands: 0 is its front, PI its rear.
const aspect=(e,o)=>abs(wrap(atan2(o.x-e.x,-(o.z-e.z))-e.h));
// Lower is a better target. The Soviets pile onto one tank; the Germans share targets out and take the biggest danger first.
function prize(o,e){let n=0;for(const m of VE)if(m!==o&&m!==me&&m.side===o.side&&m.alive&&m.ai.tg===e&&m.ai.los)n++;if(o.side)return .9**min(n,3)*(aspect(e,o)>.85?.7:1);return(1+.3*min(n,2))*(e.ai.tg===o?.75:1)*(e.k==='su152'?.8:1)*(e.sp.gun?.9:1)}
const hiddenGun=e=>e.sp.gun&&e.side&&!e.op;

/* ---------- ambush ---------- */
function wake(o,t){if(o.op)return;o.op=tm+.01;for(const g of VE)if(g!==o&&g.side===o.side&&g.alive&&!g.op&&(g.sp.gun||g.mode==='hold')&&dist(g,o)<320){g.op=tm+rnd(.4,2);if(t&&dist(g,t)<900){g.ai.tg=t;g.ai.on=max(g.ai.on,.8)}}}
// Dug-in guns and tanks wait until the shot is good, or until they have been found.
function mayFire(o,t,d){if(!o.side||!(o.sp.gun||o.mode==='hold'||(cityOn&&o.post&&o.ord===o.po0)))return true;if(o.op)return tm>=o.op;if(d<(cityOn?115:o.sp.gun?o.sp.cal<60?520:400:480)||(aspect(t,o)>.8&&d<(cityOn?190:680))||o.hurt||o.ai.on>16){wake(o,t);return true}return false}

/* ---------- ground ---------- */
// Is a tank at x,z covered up to the hull by the ground in front of it, with its turret clear?
function crest(x,z,y,t,ht){const d=hypot(t.x-x,t.z-z),ux=(t.x-x)/d,uz=(t.z-z)/d,ey=t.y+2.3;let low=0;for(let q=5;q<min(90,d*.8);q+=5){const g=gd(x+ux*q,z+uz*q),k=q/d;if(g>lerp(y+ht,ey,k))return 0;if(g>lerp(y+1.25,ey,k))low=1}return low?2:1}
function hullDown(o,t,cx,cz,R){let b=null,w=-1e9;for(let i=0;i<14;i++){const a=rnd(TAU),r=i?sqrt(rnd())*R:0,x=clamp(cx+cos(a)*r,-1440,1440),z=clamp(cz+sin(a)*r,-1440,1440),y=gd(x,z);if(inHut(x,y+1,z,2)||VE.some(e=>e!==o&&hypot(e.x-x,e.z-z)<9))continue;const k=crest(x,z,y,t,o.sp.ht-.3);if(!k||!los(x,y+o.sp.ht-.2,z,t.x,t.y+2.2,t.z))continue;const g=(k===2?12:0)+(y-gd(cx,cz))*.3-hypot(x-o.x,z-o.z)*.09+rnd(2);if(g>w){w=g;b=[x,z,k===2]}}return b}

/* ---------- drills shared by both sides ---------- */
function steer(o,gx,gz,v=1){const y0=wrap(atan2(gx-o.x,-(gz-o.z))-o.h),[fx,fz]=fwd(o.h);let y=y0,sl=1;for(const e of VE)if(e!==o&&!e.flat){const X=e.x-o.x,Z=e.z-o.z,f=X*fx+Z*fz,r=-X*fz+Z*fx;if(f>1&&f<20&&abs(r)<5){y+=(r>0?-1:1)*.7*(1-f/22);sl=.6}}return[(abs(y)>1.2?.1:v)*sl,clamp(y*2.3,-1,1)]}
// Halted and facing danger: turn the hull about thirty degrees off, so shells meet the front plate at a slant.
function slant(o,t){if(o.sp.fixed)return clamp(wrap(o.want-o.h)*3,-1,1);if(!t||o.want===undefined)return 0;const k=o.k==='tiger'||o.k==='kv'?.5:.12;if(!o.sl||rnd()<.002)o.sl=wrap(o.want-o.h)>0?-1:1;const d=wrap(o.want+o.sl*k-o.h);return abs(d)<.06?0:clamp(d*1.4,-.6,.6)}
// After a shot, back out of sight to load if there is cover straight behind, then come up again.
function duckAway(o,t){const a=o.ai,S=o.sp;if(!S.fam||S.fixed||a.dk||o===me||o.broke[0]||o.broke[1]||o.rel<3||!t.sp.fam||rnd()<.15)return;const[fx,fz]=fwd(o.h);for(const r of[6,9,12]){const x=o.x-fx*r,z=o.z-fz*r;if(cityOn?ctop(x,z)>.9:inHut(x,gd(x,z)+1,z,2))return;if(VE.some(e=>e!==o&&hypot(e.x-x,e.z-z)<6)||SO.some(s=>!s.dead&&s.side===o.side&&hypot(s.x-x,s.z-z)<3))return;const y=gd(x,z);if(cityOn?!cityLos(t.x,t.y+2.2,t.z,x,y+1.9,z):!crest(x,z,y,t,S.ht-.4)){a.dk={k:0,r:r+1,x:o.x,z:o.z,t:9};return}}}
function ducking(o,dt){const k=o.ai.dk;if(!k)return null;k.t-=dt;const d=hypot(o.x-k.x,o.z-k.z);if(k.t<0||o.broke[0]||o.broke[1]){o.ai.dk=null;return null}if(k.k===0){if(d>k.r){k.k=1;k.t=12}return[-1,0]}if(k.k===1){if(o.rel<1.6){k.k=2;k.t=4}return[0,0]}if(d<1.2||o.ai.los){o.ai.dk=null;return null}return[.8,0]}
// A damaged tank throws smoke between itself and the enemy and pulls out of the fight.
function breakOff(o,t){if(o.smk||o===me||!o.sp.fam||o.k==='su152')return;o.smk=1;const a=atan2(t.x-o.x,-(t.z-o.z));for(const q of[-.5,0,.5]){const r=cityOn?15:22,x=o.x+sin(a+q)*r,z=o.z-cos(a+q)*r;if(cityOn&&ctop(x,z)>1)continue;SC.push({x,z,y:gd(x,z),r:0,t:17,e:0})}snd('smoke',o);if(!o.side)say('Panzer leader',`${o.sp.name} ${o.num||''} is hit. Smoke out, pulling back!`,10);o.pull=tm+rnd(14,22)}
function pullBack(o,t){const c=o.ai;if(!c.pb||hypot(c.pb[0]-o.x,c.pb[1]-o.z)<10){const a=atan2(o.x-t.x,-(o.z-t.z))+rnd(-.5,.5);c.pb=[clamp(o.x+sin(a)*70,-1430,1430),clamp(o.z-cos(a)*70,-1430,1430)]}const w=wrap(atan2(c.pb[0]-o.x,-(c.pb[1]-o.z))-o.h);/* keep the thick front toward the enemy */if(abs(w)>1.7&&dist(o,t)<500)return[-1,clamp(-wrap(w-PI)*1.6,-.7,.7)];return steer(o,...c.pb)}

/* ---------- Soviet tanks in open country ---------- */
let planT=0;function tankPlan(dt){if((planT-=dt)>0)return;planT=1;const F=VE.filter(o=>o.side&&o.alive&&o.mode==='attack'&&o.sp.fam),N=F.filter(o=>o.role===undefined);
 if(N.length){const b=atan2(N.reduce((s,o)=>s+o.x,0)/N.length-me.x,-(N.reduce((s,o)=>s+o.z,0)/N.length-me.z)),L=N.filter(o=>!o.sp.fixed&&o.k!=='kv').sort((p,q)=>wrap(atan2(p.x-me.x,-(p.z-me.z))-b)-wrap(atan2(q.x-me.x,-(q.z-me.z))-b)),n=L.length,w=n>=3?max(1,floor(n*.36)):n===2||(n&&N.length>n)?1:0;N.forEach((o,i)=>{o.role=0;o.par=i&1;o.born=tm});for(let i=0;i<w;i++){L[i].role=-1;if(n-1-i>i)L[n-1-i].role=1}}
 // Warn about tanks working round the side.
 for(const o of F)if(o.ai.vis&&!o.wn&&dist(o,me)<520&&aspect(me,o)>1&&abs(wrap(atan2(o.x-me.x,-(o.z-me.z))-aimY))>.6){o.wn=1;say('Radio',`${o.sp.name} working round our ${wrap(atan2(o.x-me.x,-(o.z-me.z))-me.h)>0?'right':'left'} side!`,8)}}
function warTank(o,dt,T,D_){const a=o.ai,S=o.sp,F=T||(o.ord?{x:o.ord.x,z:o.ord.z,y:0,h:0,far:1}:null);a.cool=(a.cool||0)-dt;let u=ducking(o,dt);if(u)return u;if(!F)return[0,0];
 if(T&&(o.hurt||o.jam)&&!o.broke[0]&&!o.broke[1]){if(!o.smk&&a.los&&D_<750)breakOff(o,T);if(o.jam||o.pull>tm)return pullBack(o,T)}
 const as=T?aspect(T,o):0,side=as>.95,near_=D_<(S.fixed?800:side?600:o.role?230:o.k==='kv'?600:680);
 if(T&&a.los&&o.rel<1.3&&near_&&!(a.stop>0)&&a.cool<=0)a.stop=S.fixed?6:side?4.4:3.4;
 if(a.stop>0){a.stop-=dt;if(a.stop<=0||o.rel>1.6){a.stop=0;a.cool=side?1.2:2.4}return[0,slant(o,T)]}
 if(o.ord&&(!T||D_>430)&&!o.role){const r=hypot(o.ord.x-o.x,o.ord.z-o.z);return r>18?steer(o,o.ord.x,o.ord.z):[0,T?slant(o,T):0]}
 if((a.gt=(a.gt||0)-dt)<0||!a.gp){a.gt=rnd(1.6,3);a.gp=a.gp||[o.x,o.z];const b=atan2(o.x-F.x,-(o.z-F.z)),D0=hypot(o.x-F.x,o.z-F.z);a.go=1;
  if(o.role){// Wide and fast through dead ground, until he has the side armour in front of him.
   const turn=side?.25:.6;let g=null,w=-1e9;for(const[k,q]of[[turn,.9],[turn,.78],[turn*.6,.7],[turn*1.4,.97]]){const r=max(side?95:150,D0*q),x=F.x+sin(b+o.role*k)*r,z=F.z-cos(b+o.role*k)*r,y=gd(x,z),h=F.far||los(F.x,(F.y||0)+2.6,F.z,x,y+2,z)?0:6,v=h+(D0>300?0:3-abs(r-130)*.02)+rnd(2);if(v>w){w=v;g=[x,z]}}a.gp=g;if(side&&D0<150)a.go=0}
  else{const age=tm-o.born,alone=!VE.some(e=>e!==o&&e.side&&e.alive&&e.role),R=max(S.fixed||o.k==='kv'?260:170,(S.fixed?620:560)-max(0,age-25)*6-(alone?170:0));
   if(D0>R+30){const r=max(R,D0-90),q=(o.par?1:-1)*.07;a.gp=[F.x+sin(b+q)*r,F.z-cos(b+q)*r];
    // By bounds: one half sits and covers while the other half drives.
    if(T&&a.los&&D0<760&&VE.some(e=>e!==o&&e.side&&e.alive&&e.role===0&&e.par!==o.par)&&(floor(tm/7)&1)!==o.par)a.go=0}
   else if(T&&(a.ht||0)<tm){a.ht=tm+14;const h=hullDown(o,T,o.x,o.z,45);if(h&&h[2])a.gp=h;else a.go=0}else if(hypot(a.gp[0]-o.x,a.gp[1]-o.z)<7)a.go=0}}
 if(!a.go)return[0,slant(o,T)];return hypot(a.gp[0]-o.x,a.gp[1]-o.z)<7?[0,slant(o,T)]:steer(o,...a.gp)}

/* ---------- your tanks in open country ---------- */
// Wedge on the move; on contact, sections leapfrog; halted, they look for a hull-down spot near their place.
function landTank(o,dt,T,D_){const a=o.ai,O=GO.t,c=cos(me.h),s=sin(me.h);let u=ducking(o,dt);a.cool=(a.cool||0)-dt;const out=([th,tn])=>{hullMG(o,dt);drive(o,th,tn,dt)};if(u)return out(u);
 if(T&&(o.hurt||o.jam)&&!o.broke[0]&&!o.broke[1]){if(!o.smk&&a.los&&D_<900)breakOff(o,T);if(o.pull>tm)return out(pullBack(o,T))}
 let gx,gz,go=1,near_=14;if(!O||O.k==='follow'){gx=me.x+o.fx*c-o.fz*s;gz=me.z+o.fx*s+o.fz*c}else if(O.k==='hold'){const h=o.hold||(o.hold=[o.x,o.z]);gx=h[0];gz=h[1]}else{if(O.dir===undefined)O.dir=atan2(O.x-me.x,-(O.z-me.z));const q=O.dir,k=.62;gx=O.x+(o.fx*cos(q)-o.fz*sin(q))*k;gz=O.z+(o.fx*sin(q)+o.fz*cos(q))*k;const r=hypot(gx-o.x,gz-o.z);if(O.k==='adv'&&CD.prem[0]>70&&r<CD.prem[0]-(abs(me.v)>2.5?75:15))go=0;
  if(go&&T&&a.los&&D_<800&&O.k==='atk'&&(floor(tm/8)&1)!==(o.num&1)&&mates().some(m=>(m.num&1)!==(o.num&1)))go=0}
 const ready=T&&a.los&&o.rel<1.3&&D_<900;if(ready&&!(a.stop>0)&&a.cool<=0)a.stop=3.4;if(a.stop>0){a.stop-=dt;if(a.stop<=0||o.rel>1.6){a.stop=0;a.cool=2.6}return out([0,slant(o,T)])}
 let d=hypot(gx-o.x,gz-o.z);const still=abs(me.v)<1;if(T&&(d<50||!go)&&(still||O&&O.k!=='follow')){if((a.ht||0)<tm){a.ht=tm+rnd(12,18);const h=hullDown(o,T,d<50?gx:o.x,d<50?gz:o.z,O&&O.k==='hold'?26:38);a.hd=h&&h[2]?h:null;if(a.hd&&!a.hs){a.hs=1;say('Panzer leader','Taking up hull-down positions.',45)}}if(a.hd){gx=a.hd[0];gz=a.hd[1];d=hypot(gx-o.x,gz-o.z);go=1;near_=5}}
 if(go&&d>near_)return out(steer(o,gx,gz,clamp(d/30,.4,1)));out([0,T&&(a.los||D_<900)?slant(o,T):!O||O.k==='follow'?clamp(wrap(me.h-o.h),-.6,.6):0])}

/* ---------- tanks in the streets ---------- */
// Returns steering when a drill takes over from the normal route, else null.
function streetDrill(o,dt,T,D_){const a=o.ai,u=ducking(o,dt);if(u)return u;if(!T)return null;if((o.hurt||o.jam)&&!o.broke[0]&&!o.broke[1]&&!o.smk&&a.los&&D_<260)breakOff(o,T);
 // By bounds down the street: one covers while the other drives.
 const O=o.side?o.ord:GO.t;if(O&&a.los&&D_<230&&a.go&&O.k!=='follow'&&(floor(tm/5)&1)!==(o.slot&1)&&VE.some(m=>m!==o&&m!==me&&m.alive&&m.side===o.side&&m.sp.fam&&((m.slot||0)&1)!==(o.slot&1)&&dist(m,o)<70))return[0,slant(o,T)];return null}

/* ---------- infantry ---------- */
// March close behind a tank that is going the same way, where its hull stops the bullets.
function shield(s,O){const q=s.sq;if(q.shT===undefined||(q.shN||0)<tm){q.shN=tm+1.5;q.shT=null;const m=q.men.find(e=>!e.dead)||s;let w=46;for(const o of VE)if(o.alive&&o.side===s.side&&o.sp.fam&&abs(o.v)>.8){const d=dist(o,m);if(d<w&&abs(wrap(atan2(O.x-o.x,-(O.z-o.z))-o.h))<.9&&hypot(O.x-o.x,O.z-o.z)>40){w=d;q.shT=o}}}
 const o=q.shT;if(!o||!o.alive||o.v<0)return null;const[fx,fz]=fwd(o.h),b=6.5+floor(s.n/3)*2.2,r=((s.n%3)-1)*1.5;return[o.x-fx*b-fz*r,o.z-fz*b+fx*r]}
// Rocket men work toward a tank's side or rear instead of facing its gun.
function stalk(s){let e=null,w=s.sup>1?0:cityOn?95:270;for(const o of VE)if(o.alive&&o.side!==s.side&&o.sp.fam){const d=dist(o,s);if(d<w){w=d;e=o}}if(!e)return false;const R=(cityOn?.42:.68)*RK[s.side?'zook':'schreck'].R;if(w<R*1.25&&(aspect(e,s)>.8||w<45)&&los(s.x,s.y+1.3,s.z,e.x,e.y+1.8,e.z))return false;
 const b=atan2(s.x-e.x,-(s.z-e.z)),k=wrap(b-e.h)>=0?1:-1;let g=null,v=-1e9;for(let i=0;i<8;i++){const a=e.h+k*rnd(1.1,2.5),r=R*rnd(.6,1.1),x=e.x+sin(a)*r,z=e.z-cos(a)*r,d=hypot(x-s.x,z-s.z);if(!freeAt(x,z)||(cityOn&&(d>45||!clrLine(s.x,s.z,x,z,0)))||d>150)continue;const q=-d*.06+(los(x,gd(x,z)+1.2,z,e.x,e.y+1.8,e.z)?5:0)+rnd(2);if(q>v){v=q;g=[x,z]}}if(!g)return false;rush(s,'hunt',g[0],g[1],5.2,13,4);if(!s.side)say('Infantry',`Panzerschreck team is working round that ${e.sp.name}.`,40);return true}
// The machine gunner goes to ground and keeps firing while the others move. Returns true while he should stay.
function gunGroup(s){if(s.arm!=='lmg'||!s.tg||s.sup>1.2)return false;if((s.gT||0)<tm-4)s.gT=tm+rnd(8,13);return s.gT>tm}
// The last rush: the men they face have their heads down, so everyone goes at once.
const assault=s=>s.tg&&!s.tg.sp&&s.tg.sup>.7&&s.sup<.6&&dist(s,s.tg)<48;
