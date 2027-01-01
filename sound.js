'use strict';
/* Every sound is made in code. Each one is placed to the left or right of you, arrives late when it is far away,
   loses its sharpness with distance, and echoes: short slaps between houses, a long roll over open country. */
let AC=null,out,nb,pk,eng={},muted=false,dst=null,wetB=null,echo={},sndN=0,sndT=0;
const VOX=[],BANK={},LIVE=[];
// A room: smooth decaying noise, darker as it fades. Short and close in the city, long and soft over open country.
function roomIR(city){const sr=AC.sampleRate,len=city?1.1:2.6,n=sr*len|0,B=AC.createBuffer(2,n,sr);for(let c=0;c<2;c++){const d=B.getChannelData(c);let y=0,z=0;for(let i=0;i<n;i++){const t=i/sr,k=Math.exp(-t*(city?5.2:2.3)),w=(city?.34:.2)*Math.exp(-t*(city?2.2:1.5))+.02;y+=((Math.random()*2-1)-y)*w;z+=(y-z)*min(1,w*2.4);d[i]=z*k*min(1,t/(city?.012:.05))}if(city)for(const[t,g]of c?[[.071,.5],[.163,.3],[.29,.17]]:[[.053,.5],[.137,.34],[.248,.2]]){const o=t*sr|0;for(let i=0;i<220;i++)d[o+i]+=g*Math.exp(-i/50)*(Math.random()*.6-.3)}}return B}
function setRoom(city){echo.city=city;echo.v.buffer=echo[city?'c':'o']||(echo[city?'c':'o']=roomIR(city))}
function audio(ctx){if(AC&&!ctx){AC.resume?.().catch(()=>{});return}try{AC=ctx||new(window.AudioContext||window.webkitAudioContext)({latencyHint:'balanced'});
 // Mix: gentle levelling, a little less hiss at the top, then a limiter so a close shell never breaks up.
 out=AC.createDynamicsCompressor();out.threshold.value=-20;out.knee.value=18;out.ratio.value=3;out.attack.value=.006;out.release.value=.28;const sf=AC.createBiquadFilter(),mg=AC.createGain(),lm=AC.createDynamicsCompressor(),sh=AC.createWaveShaper(),lo=AC.createBiquadFilter();sf.type='highshelf';sf.frequency.value=4200;sf.gain.value=-5;lo.type='highpass';lo.frequency.value=28;mg.gain.value=muted?0:.8;lm.threshold.value=-5;lm.knee.value=3;lm.ratio.value=20;lm.attack.value=.001;lm.release.value=.12;const cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1)*3,y=Math.abs(x);cv[i]=Math.sign(x)*(y<.7?y:.7+.28*Math.tanh((y-.7)/.28))}sh.curve=cv;sh.oversample='2x';const pre=AC.createGain();pre.gain.value=1/3;out.connect(lo).connect(sf).connect(mg).connect(lm).connect(pre).connect(sh).connect(AC.destination);eng.master=mg;dst=out;
 // White noise for cracks, and deeper, smoother noise for everything that rumbles, roars or hisses on.
 const sr=AC.sampleRate,N=sr*5|0;nb=AC.createBuffer(1,N,sr);pk=AC.createBuffer(1,N,sr);{const d=nb.getChannelData(0),q=pk.getChannelData(0);let b0=0,b1=0,b2=0,b3=0,b4=0;for(let i=0;i<N;i++){const w=d[i]=Math.random()*2-1;b0=.997*b0+w*.0296;b1=.985*b1+w*.0325;b2=.95*b2+w*.048;b3=.85*b3+w*.0931;b4=.6*b4+w*.1;q[i]=(b0+b1+b2+b3+b4+w*.05)*1.5}const f=2e3;for(const e of[d,q])for(let i=0;i<f;i++){const k=i/f;e[i]=e[i]*k+e[N-f+i]*(1-k)}}
 const loop=(type,f,q,g,to=out)=>{const s=AC.createBufferSource();s.buffer=pk;s.loop=true;s.loopEnd=(N-2e3)/sr;const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const a=AC.createGain();a.gain.value=g;s.connect(b).connect(a).connect(to);s.start(0,Math.random()*3);return{f:b.frequency,g:a.gain}};
 wetB=AC.createGain();echo.v=AC.createConvolver();echo.v.normalize=true;echo.gn=AC.createGain();echo.gn.gain.value=.9;echo.o=echo.c=null;wetB.connect(echo.v).connect(echo.gn).connect(out);setRoom(typeof cityOn!=='undefined'&&cityOn);
 const o=AC.createOscillator(),o2=AC.createOscillator(),lp=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o2.type='triangle';lp.type='lowpass';lp.frequency.value=170;g.gain.value=0;o.connect(lp);o2.connect(lp);lp.connect(g).connect(out);o.start();o2.start();Object.assign(eng,{o:o.frequency,o2:o2.frequency,g:g.gain,lp:lp.frequency,aP:loop('bandpass',150,1.1,0),ex:loop('bandpass',90,1,0),tr:loop('bandpass',760,1.1,0),clk:loop('bandpass',300,2,0),wind:loop('lowpass',300,.3,.02),rain:loop('bandpass',2100,.3,0),tur:loop('bandpass',480,6,0),fire:loop('lowpass',360,.3,0)});
 // Three spare voices for the nearest other tanks: engine note plus track noise.
 airVox();VOX.length=0;for(let i=0;i<3;i++){const P=AC.createStereoPanner();P.connect(out);const e=AC.createOscillator(),l=AC.createBiquadFilter(),G=AC.createGain();e.type='sawtooth';l.type='lowpass';l.frequency.value=230;G.gain.value=0;e.connect(l).connect(G).connect(P);e.start();VOX.push({p:P.pan,f:e.frequency,g:G.gain,l:l.frequency,t:loop('bandpass',620,1,0,P),r:loop('bandpass',130,1.2,0,P)})}if(!ctx)bake()}catch(e){console.warn('sound',e);AC=null}}
// Every start is eased in over a thousandth of a second, which keeps it sharp without a click.
function nz_(t,len,type,f0,f1,v,q=.7,at=0){const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain(),hi=type==='highpass'||(type==='bandpass'&&f0>1500);s.buffer=hi?nb:pk;s.loop=true;b.type=hi&&type==='highpass'?'bandpass':type;b.Q.value=hi&&type==='highpass'?.45:q;if(hi){f0*=.72;f1*=.72;v*=.8}else if(type==='lowpass')v*=1.25;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(max(20,f1),t+len);at=max(at,.0011);len=max(len,.006);g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(max(2e-4,v),t+at);g.gain.exponentialRampToValueAtTime(1e-4,t+at+len);s.connect(b).connect(g).connect(dst);s.start(t,Math.random()*3);s.stop(t+at+len+.005)}
function tone(t,len,f0,f1,v,type='sine',at=0){const o=AC.createOscillator(),g=AC.createGain();o.type=type==='square'?'triangle':type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(max(15,f1),t+len);at=max(at,.0015);g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(max(2e-4,v),t+at);g.gain.exponentialRampToValueAtTime(1e-4,t+at+len);o.connect(g).connect(dst);o.start(t);o.stop(t+at+len+.005)}
/* Each sound is made once, in a few versions, when the game starts. In battle only the finished recordings are played,
   so a street full of rifles costs next to nothing and never breaks up. */
const LEN={fallp:3.6,flak:.7,ack:1.1,puff:1.2,gun:2.1,he:2.7,boom:1.9,nade:.8,raze:5,tree:1.6,far:2.8,farmg:1.9,howl:2.7,smoke:3,bombf:2.9,incoming:1.6,rocket:1.3,mortar:.7,whoosh:1.2,belt:1.7,breech:1.3,whistle:1.3,clang:.7,hit:1.1,rifle:.6,ptrd:.5,ric:.7,glass:1,rubble:2.2,crash:1.6,stone:.4,load:.5,hatch:.5,alarm:.5,radio:.4,bird:1,cricket:.4,match:.5,ping:.4,whiz:.4,point:.3},ONE=['load','breech','hatch','belt','smoke','alarm','point','bombf','click','whistle','raze'];
async function bake(){const C=AC,sr=C.sampleRate,Ks=['gun','he','mg','rifle','dp','pps','mp','nade','boom','rocket','mortar','stone','dirt','ric','incoming',...Object.keys(SND)];for(const k of new Set(Ks)){if(BANK[k])continue;const n=ONE.includes(k)?1:['mg','dp','rifle','stone','ric','pps','mp'].includes(k)?5:3,l=LEN[k]||.35;try{const O=new OfflineAudioContext(1,Math.ceil((l*n+.05)*sr),sr),G_=O.createGain(),w=O.createWaveShaper(),cv=new Float32Array(1025);for(let i=0;i<1025;i++){const x=(i/512-1)*4;cv[i]=Math.tanh(x*.85)/.85}w.curve=cv;w.oversample='2x';G_.gain.value=.25;G_.connect(w).connect(O.destination);const a=AC,d=dst;AC=O;dst=G_;try{for(let i=0;i<n;i++)SND[k][2](i*l+.004,1,1,10)}finally{AC=a;dst=d}const b=await O.startRendering(),q=b.getChannelData(0),e=sr*.01|0;/* fade each version's end so nothing is cut off */for(let i=1;i<=n;i++){const z=min(q.length,i*l*sr|0);for(let j=0;j<e;j++)q[z-1-j]*=j/e}BANK[k]={b,n,l}}catch(e){BANK[k]=null;return}}BANK.ok=1}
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
 flak:[90,.5,(t,a,f)=>{nz_(t,.016,'highpass',2400,1400,a*.6*f);nz_(t,.16,'bandpass',800*f+150,180,a*1.1,.6);nz_(t+.01,.45,'lowpass',520*f+60,60,a*.7);tone(t,.13,130,42,a*.8)}],
 ack:[130,.6,(t,a,f)=>{nz_(t,.02,'highpass',2200,1200,a*.7*f);nz_(t,.26,'bandpass',560*f+110,120,a*1.2,.55);nz_(t+.01,.85,'lowpass',620*f+60,50,a);tone(t,.3,112,32,a)}],
 fallp:[320,.35,(t,a)=>{for(const[q,v]of[[1,1],[1.98,.45],[3.02,.2]])tone(t,3.3,250*q,92*q,a*.2*v,'sawtooth',.15);nz_(t,3.2,'bandpass',620,260,a*.35,.8,.2)}],
 puff:[240,.35,(t,a,f)=>{nz_(t,.09,'bandpass',620*f+100,180,a*.7,.6);nz_(t,.9,'lowpass',420*f+60,50,a*.8);tone(t,.2,95,38,a*.5)}],
 ptrd:[95,.6,(t,a,f)=>{nz_(t,.02,'highpass',2600,1600,a*f);nz_(t,.3,'bandpass',900*f+120,160,a*1.1,.6);tone(t,.25,120,32,a*.8)}],
 crack:[1e4,0,(t,a)=>{nz_(t,.016,'highpass',4200,3000,a*.5);nz_(t+.012,.1,'bandpass',2600,1100,a*.12,3)}],
 ric:[45,.3,(t,a)=>{const q=rnd(1500,2900);tone(t,rnd(.3,.6),q,q*rnd(.35,.6),a*.14,'triangle');nz_(t,.03,'highpass',3000,2000,a*.3)}],
 dirt:[26,0,(t,a)=>nz_(t,.08,'lowpass',1100,200,a*1)], stone:[30,.15,(t,a)=>{nz_(t,.05,'bandpass',1400,520,a*.8,.9);tone(t,.04,210,90,a*.3);if(Math.random()<.5)nz_(t+rnd(.08,.3),.03,'bandpass',2200,1400,a*.12,2)}],
 clang:[60,.4,(t,a)=>{for(const q of[523,811,1370,2210])tone(t,.55,q*rnd(.95,1.05),q*.9,a*.16,'triangle');nz_(t,.12,'bandpass',2600,1200,a*.7)}], ping:[50,.15,(t,a)=>tone(t,.3,rnd(2200,3600),rnd(900,1500),a*.12,'triangle')],
 hit:[60,.4,(t,a)=>{nz_(t,.5,'lowpass',2600,90,a*1.4);tone(t,.5,130,35,a);for(const q of[310,690])tone(t,.8,q,q*.8,a*.2,'triangle')}],
 whiz:[1e4,0,(t,a)=>nz_(t,.28,'bandpass',3200,700,a*.35,3)],
 // inside and around your own tank
 load:[1e4,0,(t)=>{nz_(t,.07,'bandpass',900,500,.25);nz_(t+.22,.1,'bandpass',500,260,.4);tone(t+.24,.12,320,180,.12,'square')}],
 breech:[1e4,0,(t)=>{nz_(t+.28,.05,'bandpass',1500,700,.3,1.5);tone(t+.28,.09,410,240,.1,'square');for(const[k,v]of[[.62,.13],[.78,.07],[.9,.04]])for(const q of[1180,1930,2870])tone(t+k,.22,q*rnd(.97,1.03),q*.97,v*.5,'triangle')}],
 hatch:[1e4,0,(t)=>{nz_(t,.09,'bandpass',620,240,.5,1.1);for(const q of[210,388,690])tone(t,.34,q*rnd(.97,1.03),q*.94,.12,'triangle');nz_(t+.16,.05,'bandpass',1500,900,.2,2)}], rocket:[95,.45,(t,a,f)=>{nz_(t,.06,'highpass',2400*f+300,1200,a*.9);nz_(t,.75,'bandpass',1500*f+200,380,a*1.2,.6);nz_(t+.05,1.1,'lowpass',700*f+80,120,a*.7);tone(t,.2,110,40,a*.7)}],
 mortar:[75,.35,(t,a,f)=>{tone(t,.16,190,62,a*1.1);nz_(t,.05,'bandpass',900,420,a*.9,1);nz_(t+.02,.5,'lowpass',520,80,a*.7)}],
 incoming:[75,.1,(t,a)=>{tone(t,1.45,1750,560,a*.16,'sine',.5);nz_(t,1.45,'bandpass',2300,800,a*.22,5,.7)}],
 bombf:[260,.15,(t,a)=>{tone(t,2.7,1900,430,a*.17,'sine',.35);tone(t,2.7,1925,436,a*.07,'triangle',.35);nz_(t,2.6,'bandpass',2100,520,a*.2,6,.4)}],
 alarm:[1e4,0,t=>{for(const k of[0,.16,.32])tone(t+k,.1,900,880,.1,'square')}],
 whoosh:[40,.1,(t,a)=>nz_(t,.9,'bandpass',300,900,a*.9,.6,.12)], match:[9,0,(t,a)=>nz_(t,.35,'highpass',3000,2200,a*.4,.5,.05)], tick:[13,0,(t,a)=>{nz_(t,.03,'bandpass',1900,1100,a*.8,2);tone(t,.05,900,500,a*.2,'triangle')}],
 point:[1e4,0,t=>{tone(t,.09,880,880,.07);tone(t+.07,.14,1320,1320,.07)}],
 belt:[1e4,0,(t)=>{for(const k of[0,.5,1.1,1.5])nz_(t+k,.05,'bandpass',rnd(900,1900),700,.42,2)}], click:[1e4,0,t=>nz_(t,.03,'highpass',2500,1800,.12)],
 squeak:[22,0,(t,a)=>{const q=rnd(900,1700);tone(t,rnd(.07,.2),q,q*rnd(.85,1.25),a*.1,'triangle',.02)}],
 smoke:[1e4,.2,(t)=>{for(let i=0;i<6;i++){nz_(t+i*.07,.09,'lowpass',900,150,.5);tone(t+i*.07,.08,170,70,.25)}nz_(t+.5,2.2,'bandpass',900,700,.09,.5,.4)}],
 radio:[1e4,0,(t)=>{tone(t,.03,640,420,.05);nz_(t+.01,.05,'bandpass',900,700,.05,1.2)}],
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
 pop:[30,0,(t,a)=>nz_(t,.045,'bandpass',rnd(380,900),240,a*.9,1.4)],
 // the wider battle
 far:[1e4,0,(t,a)=>{nz_(t,2.6,'lowpass',150,36,a*.7,.7,.12);tone(t,1.4,44,20,a*.5,'sine',.08)}],
 farmg:[1e4,0,(t,a)=>{const n=floor(rnd(5,14)),g=rnd(.07,.11);for(let i=0;i<n;i++)nz_(t+i*g,.06,'bandpass',520,260,a*.3,1)}],
 howl:[1e4,.1,(t,a)=>{for(let i=0;i<6;i++)tone(t+i*.21,1.3,380,210,a*.06,'sawtooth',.25)}],
 bird:[1e4,0,(t,a)=>{const q=rnd(2600,4300),n=floor(rnd(2,6));for(let i=0;i<n;i++)tone(t+i*rnd(.09,.16),.07,q*rnd(.9,1.1),q*rnd(.85,1.25),a*.045,'sine',.015)}],
 cricket:[1e4,0,(t,a)=>{for(let i=0;i<5;i++)tone(t+i*.055,.035,4300,4250,a*.012,'triangle',.01)}]};
const LASTP={};function snd(k,p,v=1){if(!AC||(AC.state!=='running'&&!AC.off))return;const S=SND[k],t0=AC.off??AC.currentTime;let d=0,pan=0;if(p){const c=cam.position,x=p.x-c.x,z=p.z-c.z;d=hypot(x,(p.y||0)-c.y,z);const m=cam.matrixWorld.elements;pan=d>1?clamp((x*m[0]+z*m[2])/max(d,9),-1,1)*.75:0}
 const a=v/(1+(d/S[0])**(d>S[0]?1.25:1)),f=clamp(1-d/1100,.1,1);if(a<.02)return;
 // The same sound again within a few thousandths of a second only adds mush, and there is a limit to voices: the quietest gives way.
 const L=LASTP[k];if(L&&t0>=L[0]&&t0-L[0]<.028&&a<L[1]*1.5)return;LASTP[k]=[t0,a];for(let i=LIVE.length-1;i>=0;i--)if(LIVE[i].e<t0||LIVE[i].e>t0+20)LIVE.splice(i,1);if(LIVE.length>=26){let q=LIVE[0];for(const o of LIVE)if(o.a<q.a)q=o;if(q.a>=a)return;LIVE.splice(LIVE.indexOf(q),1);try{q.g.gain.setTargetAtTime(0,t0,.02);q.s.stop(t0+.12)}catch(e){}}
 const B=BANK[k],g=AC.createGain(),P=AC.createStereoPanner();P.pan.value=pan;g.connect(P).connect(out);if(S[1]){const w=AC.createGain();w.gain.value=S[1];g.connect(w).connect(wetB)}const t=t0+min(d/343,3);
 if(!B){if(AC.off||LIVE.length<8){dst=g;S[2](t,a,f,d);dst=out;LIVE.push({e:t+1,a,g,s:{stop(){}}})}return}
 const s=AC.createBufferSource(),lp=AC.createBiquadFilter(),i=Math.random()*B.n|0,r=rnd(.95,1.05);s.buffer=B.b;s.playbackRate.value=r;lp.type='lowpass';lp.Q.value=.3;lp.frequency.value=min(16000,420+15500*Math.exp(-d/(cityOn?95:150)));g.gain.value=a;s.connect(lp).connect(g);s.start(t,i*B.l,B.l);LIVE.push({e:t+B.l/r,a,g,s})}
// Sounds that run all the time: your engine, tracks and turret, other tanks, fires, weather and the distant front.
const AMB={n:0,t:0,b:0,s:0,f:0};
function hum(){if(!AC||!eng.g)return;if((AMB.n=(AMB.n+1)%3))return;const on=st==='play'||st==='lost',t=AC.off??AC.currentTime,v=abs(me.v)/me.sp.spd,l=clamp(v*.6+abs(me.w)*.9+(K.KeyW?.35:0),0,1),S=(p,x,q=.12)=>{if(abs(x-(p.v_??9e9))<.015*abs(x)+2e-4)return;p.v_=x;p.setTargetAtTime(x,t,q)},hot=on&&me.alive,cty=cityOn;
 if(echo.city!==!!cty)setRoom(!!cty);
 S(eng.o,38+l*44);S(eng.o2,19.3+l*22);S(eng.g,hot?.11+.08*l:0);S(eng.lp,150+l*260);S(eng.ex.g,hot?.16+.2*l:0);S(eng.tr.g,on?min(.13,v*.16+abs(me.w)*.07):0);S(eng.clk.g,on?min(.16,v*.2)*(.55+.45*sin(tm*(4+v*30))):0,.02);S(eng.rain.g,on&&time.wet?.05:0);S(eng.wind.g,on?(cty?.03:.055+.025*sin(tm*.37)):0,.6);
 const d=me.lt===undefined?0:abs(wrap(me.ty-me.lt));me.lt=me.ty;S(eng.tur.g,on&&d>.0008?.06:0);if(hot&&abs(me.v)>1.5&&tm>AMB.s){AMB.s=tm+rnd(.25,1.4)/(.4+v);snd('squeak',null,.7)}
 // nearest other tanks
 const c=cam.position,m=cam.matrixWorld.elements,L=on?VE.filter(o=>o!==me&&o.alive&&o.sp.fam).map(o=>[hypot(o.x-c.x,o.z-c.z),o]).sort((a,b)=>a[0]-b[0]):[];VOX.forEach((V_,i)=>{const e=L[i];if(!e||e[0]>420){S(V_.g,0);S(V_.t.g,0);S(V_.r.g,0);return}const[q,o]=e,a=1/(1+(q/26)**1.35),u=abs(o.v)/o.sp.spd,rus=o.side;S(V_.p,clamp(((o.x-c.x)*m[0]+(o.z-c.z)*m[2])/max(q,8),-1,1)*.85);S(V_.f,(rus?33:42)+u*(rus?40:34)+(o.slot||0)*1.7);S(V_.l,rus?330:210);S(V_.g,a*(.1+.12*u));S(V_.r.g,a*(.12+.22*u));S(V_.t.g,a*min(.3,u*.34+abs(o.w)*.12))});
 if(on&&L[0]&&L[0][0]<60&&abs(L[0][1].v)>1.5&&Math.random()<.02)snd('squeak',L[0][1],1);
 {let a=null,b=1100;for(const p of AIR){const q=hypot(p.x-c.x,p.y-c.y,p.z-c.z);if(q<b){b=q;a=p}}S(eng.aP.g,on&&a?min(.9,1.5/(1+(b/120)**1.6)):0,.1);if(a){const r=((c.x-a.x)*(a.vx||0)+(c.z-a.z)*(a.vz||0))/max(b,1);S(eng.aP.f,(a.side?145:165)*(1+.28*r),.1)}}
 airHum(on,S);
 // fires: a steady roar from the nearest, with pops
 let F=null,b=90;if(on){for(const f of FI){const q=hypot(f.x-c.x,f.y-c.y,f.z-c.z);if(q<b){b=q;F=f}}for(const o of VE)if(!o.alive&&o.burn>8){const q=hypot(o.x-c.x,o.z-c.z);if(q<b){b=q;F=o}}for(const h of huts)if(h.burn>0){const q=hypot(h.x-c.x,h.z-c.z);if(q<b){b=q;F=h}}}S(eng.fire.g,F?.3*(.8+.2*sin(tm*1.7)+.12*sin(tm*4.3))/(1+(b/12)**1.5):0,.3);if(F&&b<26&&tm>(AMB.p||0)){AMB.p=tm+rnd(.25,1.1);snd('pop',F,rnd(.15,.4))}if(AMB.p>tm+3)AMB.p=0;
 if(!on||st==='pause')return;if(tm>AMB.t){AMB.t=tm+rnd(2.5,8);const a=rnd(TAU),p={x:me.x+sin(a)*9,y:0,z:me.z-cos(a)*9};const r=Math.random();snd(r<.62?'far':r<.94?'farmg':'howl',p,rnd(.5,1))}
 if(!cty&&!time.wet&&tm>AMB.b){AMB.b=tm+rnd(1.5,6);const a=rnd(TAU);if(AMB.q!==undefined&&tm-AMB.q>7)snd(mis.time==='dusk'?'cricket':'bird',{x:me.x+sin(a)*12,y:3,z:me.z-cos(a)*12},1)}if(AMB.q===undefined||AMB.q>tm||mgOn||me.rel>me.sp.rel-.5)AMB.q=tm}
