'use strict';
/* Every sound is made in code. Each one is placed to the left or right of you, arrives late when it is far away,
   loses its sharpness with distance, and echoes: short slaps between houses, a long roll over open country. */
let AC=null,out,nb,eng={},muted=false,dst=null,wetB=null,echo={},sndN=0,sndT=0;
const VOX=[];
function audio(ctx){if(AC&&!ctx){AC.resume?.().catch(()=>{});return}try{AC=ctx||new(window.AudioContext||window.webkitAudioContext)();out=AC.createDynamicsCompressor();out.threshold.value=-16;out.ratio.value=5;out.attack.value=.002;out.release.value=.18;const mg=AC.createGain();mg.gain.value=muted?0:.8;/* soft limit, so a close shell never crackles */const sh=AC.createWaveShaper(),cv=new Float32Array(1025);for(let i=0;i<1025;i++){const x=(i/512-1)*2.2,y=Math.abs(x);cv[i]=Math.sign(x)*(y<.6?y:.6+.38*Math.tanh((y-.6)/.38))}sh.curve=cv;const pre=AC.createGain();pre.gain.value=1/2.2;out.connect(mg).connect(pre).connect(sh).connect(AC.destination);eng.master=mg;dst=out;
 nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const loop=(type,f,q,g,to=out)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const a=AC.createGain();a.gain.value=g;s.connect(b).connect(a).connect(to);s.start(0,Math.random());return{f:b.frequency,g:a.gain}};
 // Echo: two delay lines that feed back through a dull filter.
 wetB=AC.createGain();const wl=AC.createBiquadFilter(),fb=AC.createGain(),d1=AC.createDelay(2),d2=AC.createDelay(2),wg=AC.createGain();wl.type='lowpass';wl.frequency.value=1500;fb.gain.value=.3;wg.gain.value=.5;const p1=AC.createStereoPanner(),p2=AC.createStereoPanner();p1.pan.value=-.6;p2.pan.value=.6;wetB.connect(wl);wl.connect(d1);wl.connect(d2);d1.connect(p1).connect(wg);d2.connect(p2).connect(wg);d1.connect(fb);d2.connect(fb);fb.connect(wl);wg.connect(out);Object.assign(echo,{a:d1.delayTime,b:d2.delayTime,fb:fb.gain,lp:wl.frequency,g:wg.gain});
 const o=AC.createOscillator(),o2=AC.createOscillator(),lp=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o2.type='square';lp.type='lowpass';lp.frequency.value=170;g.gain.value=0;o.connect(lp);o2.connect(lp);lp.connect(g).connect(out);o.start();o2.start();Object.assign(eng,{o:o.frequency,o2:o2.frequency,g:g.gain,lp:lp.frequency,ex:loop('bandpass',90,1.2,0),tr:loop('bandpass',1700,2.5,0),clk:loop('bandpass',420,3,0),wind:loop('lowpass',420,.3,.02),rain:loop('highpass',2600,.2,0),tur:loop('bandpass',620,9,0),fire:loop('bandpass',520,.5,0)});
 // Three spare voices for the nearest other tanks: engine note plus track noise.
 VOX.length=0;for(let i=0;i<3;i++){const P=AC.createStereoPanner();P.connect(out);const e=AC.createOscillator(),l=AC.createBiquadFilter(),G=AC.createGain();e.type='sawtooth';l.type='lowpass';l.frequency.value=230;G.gain.value=0;e.connect(l).connect(G).connect(P);e.start();VOX.push({p:P.pan,f:e.frequency,g:G.gain,l:l.frequency,t:loop('bandpass',1150,1.6,0,P),r:loop('bandpass',140,1.4,0,P)})}}catch(e){AC=null}}
function nz_(t,len,type,f0,f1,v,q=.7,at=0){const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(max(20,f1),t+len);if(at){g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(max(2e-4,v),t+at)}else g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(1e-4,t+len);s.connect(b).connect(g).connect(dst);s.start(t,Math.random()*1.5);s.stop(t+len)}
function tone(t,len,f0,f1,v,type='sine',at=0){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(max(15,f1),t+len);if(at){g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(max(2e-4,v),t+at)}else g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(1e-4,t+len);o.connect(g).connect(dst);o.start(t);o.stop(t+len)}
// Each sound: [how far it carries in metres, how much it echoes, the recipe]. t start, a loudness, f sharpness 0 to 1, d distance.
const SND={
 gun:[170,.75,(t,a,f,d)=>{if(d<220)nz_(t,.022,'highpass',2600,1500,a*1.1*f,.5);nz_(t,.1,'highpass',1400*f,500*f,a*.7*f);nz_(t,.5,'bandpass',420*f+80,90,a*1.3,.5);nz_(t+.02,1.9,'lowpass',1300*f+80,48,a*1.5);tone(t,.7,92,24,a*1.4)}],
 he:[180,.7,(t,a,f,d)=>{nz_(t,.05,'highpass',3200*f+300,900,a*1.1);nz_(t+.015,.34,'bandpass',900*f+120,120,a*1.5,.6);nz_(t+.03,2.3,'lowpass',1100*f+60,38,a*1.7);tone(t,.9,88,19,a*1.5);if(d<130)for(let i=0;i<11;i++)nz_(t+.5+Math.random()*1.7,.04,'bandpass',rnd(900,3200),500,a*rnd(.05,.17),1.5)}],
 boom:[160,.5,(t,a,f)=>{nz_(t,1.7,'lowpass',900*f+40,45,a*1.3);tone(t,.7,70,22,a)}],
 nade:[90,.6,(t,a,f)=>{nz_(t,.05,'highpass',2400*f+200,900,a);nz_(t,.6,'lowpass',1700*f+80,70,a*1.4);tone(t,.3,120,35,a)}],
 // small arms: German guns are quick and crisp, Soviet ones slower and heavier
 mg:[55,.28,(t,a,f)=>{nz_(t,.018,'highpass',3000,2000,a*.6*f);nz_(t,.075,'bandpass',1900*f+200,500,a*.8,.8);tone(t,.05,200,70,a*.45)}],
 dp:[55,.3,(t,a,f)=>{nz_(t,.016,'highpass',2400,1500,a*.5*f);nz_(t,.1,'bandpass',1250*f+180,330,a*.85,.8);tone(t,.07,150,55,a*.5)}],
 mp:[42,.25,(t,a,f)=>{nz_(t,.055,'bandpass',1500*f+200,600,a*.6,1);tone(t,.04,260,110,a*.3)}],
 pps:[42,.25,(t,a,f)=>{nz_(t,.045,'bandpass',2100*f+200,800,a*.62,1);tone(t,.035,300,120,a*.28)}],
 rifle:[70,.5,(t,a,f)=>{nz_(t,.014,'highpass',3600,2200,a*.9*f);nz_(t,.13,'bandpass',2100*f+200,420,a*.6,.7);nz_(t+.03,.42,'lowpass',900*f+80,120,a*.28);tone(t,.06,170,60,a*.3)}],
 ptrd:[95,.6,(t,a,f)=>{nz_(t,.02,'highpass',2600,1600,a*f);nz_(t,.3,'bandpass',900*f+120,160,a*1.1,.6);tone(t,.25,120,32,a*.8)}],
 crack:[1e4,0,(t,a)=>{nz_(t,.016,'highpass',4200,3000,a*.5);nz_(t+.012,.1,'bandpass',2600,1100,a*.12,3)}],
 ric:[45,.3,(t,a)=>{const q=rnd(1500,2900);tone(t,rnd(.3,.6),q,q*rnd(.35,.6),a*.14,'triangle');nz_(t,.03,'highpass',3000,2000,a*.3)}],
 dirt:[26,0,(t,a)=>nz_(t,.08,'lowpass',1100,200,a*1)], stone:[30,.15,(t,a)=>{nz_(t,.035,'bandpass',3100,1500,a*.9,1.2);if(Math.random()<.5)nz_(t+rnd(.08,.3),.03,'bandpass',2200,1400,a*.12,2)}],
 clang:[60,.4,(t,a)=>{for(const q of[523,811,1370,2210])tone(t,.55,q*rnd(.95,1.05),q*.9,a*.16,'triangle');nz_(t,.12,'bandpass',2600,1200,a*.7)}], ping:[50,.15,(t,a)=>tone(t,.3,rnd(2200,3600),rnd(900,1500),a*.12,'triangle')],
 hit:[60,.4,(t,a)=>{nz_(t,.5,'lowpass',2600,90,a*1.4);tone(t,.5,130,35,a);for(const q of[310,690])tone(t,.8,q,q*.8,a*.2,'triangle')}],
 whiz:[1e4,0,(t,a)=>nz_(t,.28,'bandpass',3200,700,a*.35,3)],
 // inside and around your own tank
 load:[1e4,0,(t)=>{nz_(t,.07,'bandpass',900,500,.25);nz_(t+.22,.1,'bandpass',500,260,.4);tone(t+.24,.12,320,180,.12,'square')}],
 breech:[1e4,0,(t)=>{nz_(t+.28,.05,'bandpass',1500,700,.3,1.5);tone(t+.28,.09,410,240,.1,'square');for(const[k,v]of[[.62,.13],[.78,.07],[.9,.04]])for(const q of[1180,1930,2870])tone(t+k,.22,q*rnd(.97,1.03),q*.97,v*.5,'triangle')}],
 belt:[1e4,0,(t)=>{for(const k of[0,.5,1.1,1.5])nz_(t+k,.05,'bandpass',rnd(900,1900),700,.42,2)}], click:[1e4,0,t=>nz_(t,.03,'highpass',2500,1800,.12)],
 squeak:[22,0,(t,a)=>{const q=rnd(900,1700);tone(t,rnd(.07,.2),q,q*rnd(.85,1.25),a*.1,'triangle',.02)}],
 smoke:[1e4,.2,(t)=>{for(let i=0;i<6;i++){nz_(t+i*.07,.09,'lowpass',900,150,.5);tone(t+i*.07,.08,170,70,.25)}nz_(t+.5,2.4,'highpass',2200,3400,.06,.5,.4)}],
 radio:[1e4,0,(t)=>{nz_(t,.035,'bandpass',2400,2000,.28,2);nz_(t+.04,.17,'bandpass',1700,1500,.1,1);nz_(t+.24,.03,'bandpass',2100,1700,.22,2)}],
 // men
 thud:[40,0,(t,a)=>{nz_(t,.07,'lowpass',520,110,a*.8);tone(t,.06,150,60,a*.45)}], fall:[14,0,(t,a)=>{nz_(t,.16,'lowpass',420,90,a*.7);nz_(t+.03,.07,'bandpass',1500,900,a*.12,2)}],
 step:[9,0,(t,a)=>nz_(t,.06,'lowpass',600,200,a*1.1)], boot:[11,.05,(t,a)=>{nz_(t,.03,'bandpass',1500,800,a*.5,1.4);tone(t,.03,140,80,a*.25)}],
 whistle:[120,.35,(t,a)=>{for(const[k,l]of[[0,.28],[.36,.75]])for(const q of[2050,2130])tone(t+k,l,q,q*1.01,a*.1,'sine',.03)}],
 pin:[20,0,(t,a)=>{tone(t,.05,2600,2300,a*.1,'triangle');nz_(t+.1,.12,'bandpass',900,1600,a*.14,1.5)}],
 // buildings and ground
 glass:[38,.25,(t,a)=>{nz_(t,.06,'highpass',4200,3200,a*.5);for(let i=0;i<9;i++){const q=rnd(2600,6200);tone(t+rnd(.02,.55),rnd(.04,.12),q,q*.96,a*rnd(.02,.07),'sine')}}],
 rubble:[60,.25,(t,a)=>{nz_(t,1.2,'lowpass',700,110,a*.6);for(let i=0;i<14;i++)nz_(t+Math.random()*1.4,rnd(.03,.1),'bandpass',rnd(300,1700),200,a*rnd(.1,.35),1.2)}],
 crash:[70,.35,(t,a)=>{nz_(t,.12,'bandpass',900,300,a*1.1,.6);nz_(t+.03,1.1,'lowpass',950,90,a);tone(t,.4,95,35,a*.8);for(let i=0;i<10;i++)nz_(t+.1+Math.random(),rnd(.03,.1),'bandpass',rnd(400,2000),250,a*rnd(.1,.35),1.2)}],
 raze:[190,.6,(t,a,f)=>{nz_(t,.5,'bandpass',500*f+80,120,a,.5);nz_(t+.15,4.2,'lowpass',620*f+70,42,a*1.6,.7,.5);tone(t+.2,2.2,52,20,a*.9,'sine',.3);for(let i=0;i<22;i++)nz_(t+.3+Math.random()*3.2,rnd(.05,.2),'bandpass',rnd(220,1500),150,a*rnd(.08,.3),1)}],
 tree:[45,.1,(t,a)=>{for(let i=0;i<5;i++)nz_(t+i*rnd(.05,.13),.04,'bandpass',rnd(900,2200),600,a*.4,1.5);nz_(t+.7,.7,'highpass',1500,900,a*.22,.5,.25)}],
 pop:[30,0,(t,a)=>nz_(t,.03,'bandpass',rnd(700,2300),500,a*1,2)],
 // the wider battle
 far:[1e4,0,(t,a)=>{nz_(t,2.6,'lowpass',150,36,a*.7,.7,.12);tone(t,1.4,44,20,a*.5,'sine',.08)}],
 farmg:[1e4,0,(t,a)=>{const n=floor(rnd(5,14)),g=rnd(.07,.11);for(let i=0;i<n;i++)nz_(t+i*g,.06,'bandpass',520,260,a*.3,1)}],
 howl:[1e4,.1,(t,a)=>{for(let i=0;i<6;i++)tone(t+i*.21,1.3,380,210,a*.06,'sawtooth',.25)}],
 bird:[1e4,0,(t,a)=>{const q=rnd(2600,4300),n=floor(rnd(2,6));for(let i=0;i<n;i++)tone(t+i*rnd(.09,.16),.07,q*rnd(.9,1.1),q*rnd(.85,1.25),a*.045,'sine',.015)}],
 cricket:[1e4,0,(t,a)=>{for(let i=0;i<5;i++)tone(t+i*.055,.035,4300,4250,a*.012,'triangle',.01)}]};
function snd(k,p,v=1){if(!AC||(AC.state!=='running'&&!AC.off))return;const S=SND[k],t0=AC.off??AC.currentTime;if(t0-sndT>.1||t0<sndT){sndT=t0;sndN=0}const big=S[0]>=150&&S[0]<1e3;if(++sndN>(big?30:18))return;let d=0,pan=0;if(p){const c=cam.position,x=p.x-c.x,z=p.z-c.z;d=hypot(x,(p.y||0)-c.y,z);const m=cam.matrixWorld.elements;pan=d>1?clamp((x*m[0]+z*m[2])/max(d,9),-1,1)*.8:0}
 const a=v/(1+(d/S[0])**(d>S[0]?1.25:1)),f=clamp(1-d/1100,.1,1);if(a<.012)return;const g=AC.createGain(),P=AC.createStereoPanner();P.pan.value=pan;g.connect(P).connect(out);if(S[1]){const w=AC.createGain();w.gain.value=S[1];g.connect(w).connect(wetB)}dst=g;S[2](t0+min(d/343,3),a,f,d);dst=out}
// Sounds that run all the time: your engine, tracks and turret, other tanks, fires, weather and the distant front.
const AMB={n:0,t:0,b:0,s:0,f:0};
function hum(){if(!AC||!eng.g)return;const on=st==='play'||st==='lost',t=AC.off??AC.currentTime,v=abs(me.v)/me.sp.spd,l=clamp(v*.6+abs(me.w)*.9+(K.KeyW?.35:0),0,1),S=(p,x,q=.12)=>p.setTargetAtTime(x,t,q),hot=on&&me.alive,cty=cityOn;
 S(echo.a,cty?.13:.42);S(echo.b,cty?.21:.71);S(echo.fb,cty?.34:.24);S(echo.lp,cty?1900:650);S(echo.g,cty?.55:.32);
 S(eng.o,38+l*44);S(eng.o2,19.3+l*22);S(eng.g,hot?.11+.08*l:0);S(eng.lp,150+l*260);S(eng.ex.g,hot?.16+.2*l:0);S(eng.tr.g,on?min(.09,v*.11+abs(me.w)*.05):0);S(eng.clk.g,on?min(.16,v*.2)*(.55+.45*sin(tm*(4+v*30))):0,.02);S(eng.rain.g,on&&time.wet?.05:0);S(eng.wind.g,on?(cty?.03:.055+.025*sin(tm*.37)):0,.6);
 const d=me.lt===undefined?0:abs(wrap(me.ty-me.lt));me.lt=me.ty;S(eng.tur.g,on&&d>.0008?.06:0);if(hot&&abs(me.v)>1.5&&tm>AMB.s){AMB.s=tm+rnd(.25,1.4)/(.4+v);snd('squeak',null,.7)}
 // nearest other tanks
 const c=cam.position,m=cam.matrixWorld.elements,L=on?VE.filter(o=>o!==me&&o.alive&&o.sp.fam).map(o=>[hypot(o.x-c.x,o.z-c.z),o]).sort((a,b)=>a[0]-b[0]):[];VOX.forEach((V_,i)=>{const e=L[i];if(!e||e[0]>420){S(V_.g,0);S(V_.t.g,0);S(V_.r.g,0);return}const[q,o]=e,a=1/(1+(q/26)**1.35),u=abs(o.v)/o.sp.spd,rus=o.side;S(V_.p,clamp(((o.x-c.x)*m[0]+(o.z-c.z)*m[2])/max(q,8),-1,1)*.85);S(V_.f,(rus?33:42)+u*(rus?40:34)+(o.slot||0)*1.7);S(V_.l,rus?330:210);S(V_.g,a*(.1+.12*u));S(V_.r.g,a*(.12+.22*u));S(V_.t.g,a*min(.3,u*.34+abs(o.w)*.12))});
 if(on&&L[0]&&L[0][0]<60&&abs(L[0][1].v)>1.5&&Math.random()<.02)snd('squeak',L[0][1],1);
 // fires: a steady roar from the nearest, with pops
 let F=null,b=90;if(on){for(const f of FI){const q=hypot(f.x-c.x,f.y-c.y,f.z-c.z);if(q<b){b=q;F=f}}for(const o of VE)if(!o.alive&&o.burn>8){const q=hypot(o.x-c.x,o.z-c.z);if(q<b){b=q;F=o}}for(const h of huts)if(h.burn>0){const q=hypot(h.x-c.x,h.z-c.z);if(q<b){b=q;F=h}}}S(eng.fire.g,F?.16/(1+(b/14)**1.5):0,.3);if(F&&b<45&&Math.random()<.11)snd('pop',F,.6);
 if(!on||st==='pause')return;if(tm>AMB.t){AMB.t=tm+rnd(2.5,8);const a=rnd(TAU),p={x:me.x+sin(a)*9,y:0,z:me.z-cos(a)*9};const r=Math.random();snd(r<.62?'far':r<.94?'farmg':'howl',p,rnd(.5,1))}
 if(!cty&&!time.wet&&tm>AMB.b){AMB.b=tm+rnd(1.5,6);const a=rnd(TAU);if(AMB.q!==undefined&&tm-AMB.q>7)snd(mis.time==='dusk'?'cricket':'bird',{x:me.x+sin(a)*12,y:3,z:me.z-cos(a)*12},1)}if(AMB.q===undefined||AMB.q>tm||mgOn||me.rel>me.sp.rel-.5)AMB.q=tm}
