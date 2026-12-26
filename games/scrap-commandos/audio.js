'use strict';
// Music plays only from the MP3 files in AUDIO_MANIFEST. Sound effects use your clips, or are computer-made if none are listed.
// EDIT HERE to change sounds. Paths are inside assets/audio/. A list gives random variations.
// A file that is not there is skipped: music and effects then use the built-in computer-made sound.
const AUDIO_MANIFEST={
 music:{menu:'Deployment_Ready.mp3',m1_jungle:'Jungle_Infiltration.mp3',m2_desert:'Dune_Run.mp3',m3_factory:'Anvil_Loop.mp3',m4_fortress:'Crimson_Dusk_Assault.mp3',
  boss_usman_heli:'Rotor_Pursuit.mp3',boss_desert:'Dune_Demon.mp3',boss_factory:'Molten_Mech_Arena.mp3',boss_finale_bug_usman:'Fortress_Breaker.mp3',epilogue_credits:'epilogue_credits.mp3'},
 // add your own clips as 'sfx/name.mp3', for example rifle:['sfx/rifle1.mp3','sfx/rifle2.mp3']
 sfx:{rifle:[],hmg:[],shot:[],smg:[],flame:[],rpg:[],boom:[],reload:[],pickup:[],knife:[],hurt:[],hit:[],ping:[],pin:[],alert:[],pain:[],whistle:[],surrender:[],warn:[],win:[],lose:[]}};
const Sound=(()=>{let A,sfx,mus,white,brown,track=null,flameN=null,pan=1;
const get=(k,d)=>{try{return+(localStorage.getItem(k)??d)}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let sv=get('mayhemVol',.85),mv=get('mayhemMusicVol',.6),mute=get('mayhemMute',0);
const levels=()=>{if(!A)return;sfx.gain.value=mute?0:sv;mus.gain.value=mute?0:mv*.6};
function init(){if(!A){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();const comp=A.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=8;comp.attack.value=.003;comp.release.value=.2;comp.connect(A.destination);sfx=A.createGain();mus=A.createGain();duckG=A.createGain();sfx.connect(comp);mus.connect(duckG);duckG.connect(A.destination);levels();loadSfx();
 white=A.createBuffer(1,A.sampleRate*2,A.sampleRate);brown=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const w=white.getChannelData(0),b=brown.getChannelData(0);let l=0;for(let i=0;i<w.length;i++){w[i]=Math.random()*2-1;l=(l+.02*w[i])/1.02;b[i]=l*3.5}build()}
 if(A.state==='suspended')A.resume()}
for(const e of['pointerdown','keydown','touchstart'])addEventListener(e,init,{capture:true,passive:true});
// file loading: missing or broken files resolve to null
const samples={},cache=new Map();let duckG;
const load=(path,dec)=>fetch('assets/audio/'+path).then(x=>x.ok?x.arrayBuffer():Promise.reject()).then(x=>(dec||A).decodeAudioData(x)).catch(()=>null);
function loadSfx(){for(const[k,v]of Object.entries(AUDIO_MANIFEST.sfx))Promise.all([].concat(v).filter(Boolean).map(f=>load(f))).then(a=>{a=a.filter(Boolean);if(a.length)samples[k]=a})}
let duckUntil=0;
function duck(sec=.45){duckUntil=performance.now()+sec*1000}
function sample(k,t){const l=samples[k];if(!l)return false;const s=A.createBufferSource();s.buffer=l[Math.random()*l.length|0];s.playbackRate.value=.94+Math.random()*.12;s.connect(sfx);s.start(t);return true}
function voice(f,f2,d,v,t,band){const o=A.createOscillator(),q=A.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);q.type='bandpass';q.frequency.value=band;q.Q.value=4;o.connect(q);q.connect(env(t,d,v,sfx));o.start(t);o.stop(t+d+.02)}
const env=(t,d,v,to)=>{const g=A.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(to);return g};
function tone(f,f2,d,v,type='triangle',t=A.currentTime,to=sfx){const o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(env(t,d,v,to));o.start(t);o.stop(t+d+.02)}
function noise(d,v,type,f,f2,t=A.currentTime,to=sfx){const s=A.createBufferSource(),q=A.createBiquadFilter();s.buffer=white;s.loop=true;q.type=type;q.frequency.setValueAtTime(f,t);if(f2)q.frequency.exponentialRampToValueAtTime(f2,t+d);s.connect(q);q.connect(env(t,d,v,to));s.start(t,Math.random());s.stop(t+d+.02)}
const chord=(fs,d,v,type,t,to)=>fs.forEach(f=>tone(f,0,d,v,type,t,to));
// Gunshots are computed sample by sample: sharp crack + gritty body + low thump + moving metal, then a little room echo
const BUF={};let verb;
function make(sec,fn){const n=A.sampleRate*sec|0,b=A.createBuffer(1,n,A.sampleRate),d=b.getChannelData(0);let peak=0;for(let i=0;i<n;i++){d[i]=fn(i/A.sampleRate);peak=Math.max(peak,Math.abs(d[i]))}for(let i=0;i<n;i++)d[i]*=.9/(peak||1)*Math.min(1,(n-i)/400);return b}
const rnd=()=>Math.random()*2-1,dec=(t,d)=>t<0?0:Math.exp(-t/d),lp=f=>{let y=0;const k=1-Math.exp(-6.283*f/A.sampleRate);return x=>y+=k*(x-y)};
function gunshot(o){const body=lp(o.body),low=lp(300),air=lp(2500);let ph=0;return make(o.len,t=>{const w=rnd();ph+=6.283*(o.f1+(o.f0-o.f1)*dec(t,.03))/A.sampleRate;
 let y=(w-air(w))*dec(t,o.crack)*o.ck+body(w)*dec(t,o.bd)*o.bk+Math.sin(ph)*dec(t,o.td)*o.tk+low(w)*dec(t,o.len/4)*o.tail;y=Math.tanh(y*o.drive);
 for(const[at,hz,v]of o.mech){const u=t-at;if(u>0)y+=(rnd()*.6+Math.sin(6.283*hz*u)+Math.sin(6.283*hz*1.47*u))*dec(u,.008)*v}return y})}
function build(){verb=A.createConvolver();const ir=A.createBuffer(2,A.sampleRate*.7|0,A.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c),f=lp(2200);for(let i=0;i<d.length;i++)d[i]=f(rnd())*dec(i/A.sampleRate,.14)}verb.buffer=ir;const wet=A.createGain();wet.gain.value=.35;verb.connect(wet);wet.connect(sfx);
 BUF.rifle=gunshot({len:.28,crack:.006,ck:1.4,body:2400,bd:.028,bk:1.6,f0:420,f1:110,td:.035,tk:.8,tail:1,drive:2.4,mech:[[.055,2600,.12],[.085,3400,.08]]});
 BUF.hmg=gunshot({len:.36,crack:.01,ck:.8,body:1100,bd:.055,bk:2.4,f0:240,f1:55,td:.085,tk:1.3,tail:1.6,drive:3.6,mech:[[.045,900,.28],[.075,520,.2]]});
 BUF.shot=gunshot({len:.85,crack:.022,ck:1,body:800,bd:.12,bk:2.8,f0:170,f1:38,td:.2,tk:1.6,tail:2.6,drive:4,mech:[[.34,1300,.45],[.355,800,.3],[.5,1900,.5],[.515,1100,.3]]});
 BUF.smg=gunshot({len:.13,crack:.004,ck:1.8,body:4200,bd:.012,bk:1,f0:700,f1:260,td:.014,tk:.5,tail:.3,drive:1.8,mech:[[.028,4200,.14]]});
 const hiss=lp(3200),h2=lp(600);BUF.rpg=make(1.3,t=>{const w=rnd();return Math.tanh(3*(Math.sin(6.283*(60*t+4*(1-dec(t,.05))))*dec(t,.13)*1.5+h2(w)*dec(t,.2)*3))+(hiss(w)-h2(w))*Math.min(1,t*7)*dec(t-.25,.4)*1.4*(1+.3*Math.sin(t*90))+Math.sin(6.283*(500*t+420*t*t))*dec(t-.2,.3)*Math.min(1,t*5)*.12});
 const r=lp(900),r2=lp(120);let pop=0;BUF.boom=make(1.8,t=>{const w=rnd();if(Math.random()<.0009*dec(t,.5))pop=1;pop*=.992;return Math.tanh(3.5*(r2(w)*dec(t,.55)*9+r(w)*dec(t,.2)*2.5+Math.sin(6.283*(38*t+2*(1-dec(t,.1))))*dec(t,.35)))+w*pop*dec(t,.6)*.5+w*dec(t,.008)});
 const a=lp(700),b=lp(90);let c=0;BUF.flame=make(2,t=>{const w=rnd();if(Math.random()<.0012)c=rnd();c*=.985;return(a(w)-b(w))*(1.6+.5*Math.sin(t*44)+.3*Math.sin(t*19))+c*.5+w*.05})}
function shoot(n,t,v,echo,to=sfx){const s=A.createBufferSource(),g=A.createGain();s.buffer=BUF[n];s.playbackRate.value=.95+Math.random()*.1;g.gain.value=v;s.connect(g);g.connect(to);if(echo){const e=A.createGain();e.gain.value=echo;g.connect(e);e.connect(verb)}s.start(t)}
const GUN={rifle:t=>shoot('rifle',t,.6,.5),hmg:t=>shoot('hmg',t,.75,.35),shot:t=>shoot('shot',t,.9,.8),
 smg(t){pan=-pan;let to=sfx;if(A.createStereoPanner){to=A.createStereoPanner();to.pan.value=pan*.5;to.connect(sfx)}shoot('smg',t,.5,.12,to)},rpg:t=>shoot('rpg',t,.85,.5)};
GUN.dual=GUN.smg;
const FX={boom(t){tone(110,25,.55,.9,'sine',t);noise(.55,.8,'lowpass',1200,80,t)},
 knife(t){noise(.16,.35,'highpass',2000,7000,t);chord([2400,3600],.2,.07,'sine',t);tone(160,60,.09,.5,'sine',t+.09)},
 reload(t){noise(.04,.4,'bandpass',1500,0,t);tone(400,200,.05,.2,'square',t);noise(.05,.45,'bandpass',2600,0,t+.22)},
 pickup(t){[523,659,784].forEach((f,i)=>tone(f,0,.14,.22,'square',t+i*.08))},
 alert(t){const f=170+Math.random()*60;voice(f,f*1.5,.12,1.1,t,800);voice(f*1.5,f*1.1,.2,1.1,t+.13,1100)},pain(t){const f=190+Math.random()*80;voice(f,f*.5,.22,1.2,t,700)},
 whistle(t){for(const d of[0,.22])for(let i=0;i<6;i++)tone(i%2?2750:2450,0,.035,.16,'sine',t+d+i*.028)},surrender(t){[330,300,340,230].forEach((f,i)=>voice(f,f*.85,.2,1,t+i*.19,900))},
 hurt(t){tone(220,70,.14,.45,'sawtooth',t)},hit(t){tone(130,55,.07,.35,'sine',t);noise(.04,.15,'lowpass',900,0,t)},
 ping(t){tone(1760,0,.09,.14,'square',t);tone(2350,0,.12,.12,'square',t+.09)},pin(t){tone(2800,2100,.05,.15,'sine',t);tone(1900,1500,.07,.1,'sine',t+.1)},
 win(t){[[523,0],[659,.14],[784,.28],[1047,.42]].forEach(([f,d])=>tone(f,0,.22,.25,'square',t+d));chord([523,659,784,1047],.9,.12,'sawtooth',t+.62)},
 lose(t){[392,370,349,262].forEach((f,i)=>tone(f,f*.94,i<3?.28:1,.25,'sawtooth',t+i*.26))},
 warn(t){for(let i=0;i<3;i++){tone(330,660,.28,.3,'sawtooth',t+i*.34);tone(333,666,.28,.2,'square',t+i*.34)}}};
const play=(n,delay=0)=>{if(!A)return;const t=A.currentTime+delay;if(n==='boom'||n==='warn')duck();if(!sample(n==='dual'?'smg':n,t))(GUN[n]||FX[n])?.(t)};
// music streams straight from the MP3, so it needs no decoding and also works when the game is opened from a folder
const KEY={menu:'menu',credits:'epilogue_credits',m0:'m1_jungle',m1:'m2_desert',m2:'m3_factory',m3:'m4_fortress',b0:'boss_usman_heli',b1:'boss_desert',b2:'boss_factory',b3:'boss_finale_bug_usman'};
const players=[];
function music_(name,fade=.8){if(track?.name===name||(!name&&!track))return;
 if(track){track.to=0;track.rate=1/(fade*25);track=null}
 const path=name&&AUDIO_MANIFEST.music[KEY[name]];if(!name)return;
 const el=new Audio();el.loop=true;el.preload='auto';el.volume=0;if(path)el.src='assets/audio/'+path;
 el.addEventListener('ended',()=>{el.currentTime=0;el.play().catch(()=>{})});
 el.addEventListener('error',()=>console.warn('Music file not loaded: assets/audio/'+path));
 track={name,el,level:0,to:1,rate:1/20,wait:name[0]==='b'?performance.now()+1100:0};players.push(track)}
setInterval(()=>{const now=performance.now(),base=mute||document.hidden?0:Math.min(1,mv*.6)*(now<duckUntil?.55:1)*(typeof state!=='undefined'&&state==='paused'?.4:1);
 for(let i=players.length-1;i>=0;i--){const p=players[i];if(now<p.wait&&p.to)continue;
  p.level=p.to?Math.min(1,p.level+p.rate):Math.max(0,p.level-p.rate);
  if(!p.to&&!p.level){p.el.pause();p.el.removeAttribute('src');players.splice(i,1);continue}
  p.el.volume=p.level*base;
  if(document.hidden){if(!p.el.paused)p.el.pause()}else if(p.el.paused&&p.el.getAttribute('src')&&now>(p.retry||0)){p.retry=now+500;p.el.play().catch(()=>{})}}},40);
function flame(on){if(on&&!flameN){const s=A.createBufferSource(),q=A.createBiquadFilter(),l=A.createOscillator(),d=A.createGain(),g=A.createGain();s.buffer=BUF.flame;s.loop=true;q.type='lowpass';q.frequency.value=2400;q.Q.value=.6;l.frequency.value=7;d.gain.value=110;l.connect(d);d.connect(q.frequency);g.gain.setValueAtTime(0,A.currentTime);g.gain.linearRampToValueAtTime(.9,A.currentTime+.08);s.connect(q);q.connect(g);g.connect(sfx);s.start();l.start();flameN={s,l,g}}
 else if(!on&&flameN){const{s,l,g}=flameN,t=A.currentTime;g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.3);s.stop(t+.35);l.stop(t+.35);flameN=null}}
// watch the game and react to what changed since the last frame
let p={},boss=false,was='',won=false,hurtAt=0,hitAt=0,shoutAt=0,painAt=0;
function watch(){requestAnimationFrame(watch);if(!A||typeof g==='undefined')return;const live=state==='play';
 if(api.credits){flame(false);music_(music?'credits':null);return}
 if(state==='over'&&was!=='over'){music_(won&&music?'credits':null,.3);if(!won)play('lose')}was=state;
 flame(live&&!!g&&g.weapon==='flame'&&!!key.fire&&g.mag>0&&!g.rl);
 if(!g){music_(music?'menu':null);return}
 const alive=!!(g.talked||g.confront)&&g.foes.some(f=>f.boss&&!f.dead),n={g,w:g.weapon,mag:g.mag,rl:g.rl,bombs:g.bombs,kn:g.kn,hp:g.hp,found:g.found,aim:g.foes.filter(f=>f.aim>0).length,hit:g.foes.filter(f=>f.flash>0).length,men:g.foes.filter(f=>!f.boss&&!f.dead&&!['barrel','crate','jet','heli'].includes(f.type)).length};
 if(alive&&!boss){play('warn');music_('b'+mi,.5)}else if(!alive&&boss&&p.g===g&&live){music_(null,.1);play('boom');if(g.foes.some(f=>!f.boss&&!f.dead))play('surrender',.9)}
 boss=alive;
 if(!music)music_(null);else if(state==='over')music_(won?'credits':null);else if(state==='menu')music_('menu');else if(!alive)music_('m'+mi);else music_('b'+mi,.5);
 if(live&&p.g===g){const t=performance.now();
  if(n.w===p.w&&n.mag<p.mag&&n.w!=='flame')play(n.w);
  if(n.w!==p.w||n.found>p.found)play('pickup');
  if(n.rl&&!p.rl)play('reload');if(n.bombs<p.bombs)play('pin');if(n.kn>p.kn)play('knife');
  if(n.hp<p.hp&&t-hurtAt>250){hurtAt=t;play('hurt')}if(n.hit>p.hit&&t-hitAt>90){hitAt=t;play('hit')}if(n.aim>p.aim){play('ping');if(t-shoutAt>900){shoutAt=t;play('alert',.15)}}
  if(n.men<p.men&&t-painAt>200){painAt=t;play('pain')}if(n.men>=p.men+3)play('whistle')}
 p=n}
addEventListener('load',()=>{const ex=Vfx.explode;Vfx.explode=(...a)=>{ex(...a);play('boom')};const fin=finish;finish=w=>{won=w;fin(w)};
 // small cues still sent by the game's own beep()
 beep=(f,d,v,type)=>{if(A&&state==='play')tone(f,0,d,Math.min(.2,v*2),type||'square')};
 for(const id of['menu','paused']){const host=document.getElementById(id);if(!host)continue;const row=document.createElement('div');row.style.cssText='display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center;font:700 12px monospace;color:#ffd34d;margin:4px';
  const b=document.createElement('button'),label=()=>b.textContent=mute?'🔇 UNMUTE':'🔊 MUTE';b.style.cssText='padding:6px 10px;font:inherit;background:#222a18;color:inherit;border:2px solid #d9b45a;border-radius:7px';b.onclick=()=>{mute=mute?0:1;put('mayhemMute',mute);label();init();levels();b.blur()};label();row.append(b);
  for(const[name,val,set]of[['SFX',()=>sv,v=>{sv=v;put('mayhemVol',v)}],['MUSIC',()=>mv,v=>{mv=v;put('mayhemMusicVol',v)}]]){const l=document.createElement('label'),r=document.createElement('input');r.type='range';r.min=0;r.max=1;r.step=.05;r.value=val();r.style.width='90px';r.oninput=()=>{set(+r.value);init();levels();document.querySelectorAll('[data-v="'+name+'"]').forEach(x=>x.value=r.value)};r.dataset.v=name;l.append(name+' ',r);row.append(l)}
  host.append(row)}
 watch()});
const api={credits:false,play,duck,music:music_,buffers:BUF,get state(){return A?.state},get track(){return track?.name||null},get file(){return track?.el.getAttribute('src')||null},get playing(){return !!track&&!track.el.paused},get time(){return track?.el.currentTime||0}};return api})();
