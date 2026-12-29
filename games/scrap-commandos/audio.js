'use strict';
// Music streams from the OGG files in AUDIO_MANIFEST. Sound effects use your clips, or are computer-made if none are listed.
// EDIT HERE to change sounds. Paths are inside assets/audio/. A list gives random variations.
// A file that is not there is skipped: music and effects then use the built-in computer-made sound.
const AUDIO_MANIFEST={
 music:{menu:'Opertion Mayhem Intro Song.ogg',m1_jungle:'Operation Mayhem Jungle Raid song.ogg',m2_desert:'Operation Mayhem Sand Raid.ogg',m3_factory:'Operation Mayhem Factory Raid.ogg',m4_fortress:'Operation Mayhem Castle Besieged.ogg',
  boss_usman_heli:'Operation Mayhem Boss Helicopter.ogg',boss_desert:'Operation Mayhem Boss Tank.ogg',boss_factory:'Operation Mayhem Boss Titan.ogg',boss_finale_bug_usman:'Operation Mayhem Boss Bug and Usman.ogg',epilogue_credits:'Operation Mayhem Ending Song.ogg'},
 // combat effects in assets/audio/. Two names in a list = random variation.
 sfx:{rifle:'gun_m16.mp3',hmg:'gun_hmg.mp3',shot:'gun_shotgun.mp3',smg:'gun_smg.mp3',flame:'gun_flame.mp3',rpg:'gun_rpg.mp3',boom:'explosion.mp3',knife:'knife_slash.mp3',reload:'reload.mp3',rotor:'boss_heli_rotor.mp3',
  alert:['soldier_alert.mp3','soldier_alert2.mp3'],hurt:['soldier_hurt.mp3','soldier_hurt2.mp3'],death:'soldier_death.mp3',whistle:'officer_whistle.mp3',surrender:['soldier_panic.mp3','soldier_panic2.mp3'],
  pickup:'sfx/pickup.mp3',pin:'sfx/pin.mp3'},
 // hero and villain lines in assets/audio/voices/
 voices:{zubair_start:'voices/voice_zubair_start.mp3',
  zubair_boss:'voices/voice_zubair_boss.mp3',
  nabeel_start:'voices/voice_nabeel_start.mp3',
  nabeel_boss:'voices/voice_nabeel_boss.mp3',
  zaka_start:'voices/voice_zaka_start.mp3',
  zaka_win:'voices/voice_zaka_win.mp3',
  daniyal_start:'voices/voice_daniyal_start.mp3',
  daniyal_lowhp:'voices/voice_daniyal_lowhp.mp3',
  usman_m1_intro:'voices/voice_usman_m1_intro.mp3',
  usman_m1_flee:'voices/voice_usman_m1_flee.mp3',
  usman_finale:'voices/voice_usman_finale.mp3',
  bug_intro:'voices/voice_bug_intro.mp3',
  bug_phase2:'voices/voice_bug_phase2.mp3',
  bug_defeat:'voices/voice_bug_defeat.mp3'}};
const Sound=(()=>{let dlg,shoutEnd=0,talking=null,queue=[],duckNow=1,rotorSrc=null,said=0,A,sfx,mus,white,brown,track=null,flameN=null,pan=1;
const get=(k,d)=>{try{return+(localStorage.getItem(k)??d)}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let sv=get('mayhemSfx2',.35),mv=get('mayhemMusic2',.8),mute=get('mayhemMute',0),dv=get('mayhemDlg2',.55);
const levels=()=>{if(A){sfx.gain.value=mute?0:sv;dlg.gain.value=mute?0:dv;mus.gain.value=mute?0:mv*.6}for(const el of directPlayers){const g=el._mayhemGroup||'sfx';el.volume=mute?0:(g==='dialogue'?dv:g==='music'?mv:sv)}};
function init(){if(!A){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();const comp=A.createDynamicsCompressor();comp.threshold.value=-8;comp.ratio.value=4;comp.attack.value=.003;comp.release.value=.2;comp.connect(A.destination);sfx=A.createGain();dlg=A.createGain();dlg.connect(A.destination);mus=A.createGain();duckG=A.createGain();sfx.connect(comp);mus.connect(duckG);duckG.connect(A.destination);levels();loadSfx();
 white=A.createBuffer(1,A.sampleRate*2,A.sampleRate);brown=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const w=white.getChannelData(0),b=brown.getChannelData(0);let l=0;for(let i=0;i<w.length;i++){w[i]=Math.random()*2-1;l=(l+.02*w[i])/1.02;b[i]=l*3.5}build()}
 if(A.state==='suspended')A.resume()}
for(const e of['pointerdown','pointerup','touchend','mousedown','click','keydown','touchstart'])addEventListener(e,init,{capture:true,passive:true});
// file loading: missing or broken files resolve to null
const samples={},cache=new Map(),fileSamples={},fileVoices={},directPlayers=new Set();let duckG;
const fileMode=location.protocol==='file:';
// file:// pages cannot fetch() audio because of browser origin restrictions. Use native
// HTMLAudio elements for every effect and voice in that mode instead.
const directAudio=(path,volume,loop=false,group='sfx')=>{const el=new Audio();el.src='assets/audio/'+path;el.preload='auto';el.loop=loop;el.volume=Math.max(0,Math.min(1,volume));el._mayhemGroup=group;directPlayers.add(el);el.addEventListener('ended',()=>{if(!loop)directPlayers.delete(el)});el.addEventListener('error',()=>directPlayers.delete(el));el.play().catch(()=>{});return el};
const directSfx=(k)=>{const files=fileSamples[k]||[].concat(AUDIO_MANIFEST.sfx[k]||[]).filter(Boolean);if(!files.length)return false;const path=files[Math.random()*files.length|0];directAudio(path,mute?0:sv,false,'sfx');return true};
if(fileMode){for(const[k,v]of Object.entries(AUDIO_MANIFEST.sfx))fileSamples[k]=[].concat(v).filter(Boolean);for(const[k,v]of Object.entries(AUDIO_MANIFEST.voices))fileVoices[k]=v;}
const load=(path,dec)=>fetch('assets/audio/'+path).then(x=>x.ok?x.arrayBuffer():Promise.reject()).then(x=>(dec||A).decodeAudioData(x)).catch(()=>null);
const lines={};
function loadSfx(){for(const[k,f]of Object.entries(AUDIO_MANIFEST.voices))load(f).then(b=>{if(b){level(b,.22);lines[k]=b}});
 for(const[k,v]of Object.entries(AUDIO_MANIFEST.sfx))Promise.all([].concat(v).filter(Boolean).map(f=>load(f))).then(a=>{a=a.filter(Boolean);a.forEach(b=>level(b,.22));if(a.length)samples[k]=a})}
let duckUntil=0;
function duck(sec=.45){duckUntil=performance.now()+sec*1000}
function level(b,target){const d=b.getChannelData(0),n=b.sampleRate*.05|0;let max=0;for(let i=0;i<d.length;i+=n){let e=0;const end=Math.min(d.length,i+n);for(let j=i;j<end;j++)e+=d[j]*d[j];max=Math.max(max,Math.sqrt(e/n))}let peak=0;for(const v of d)peak=Math.max(peak,Math.abs(v));b.norm=Math.min(2,target/(max||target),.95/(peak||1))}
function out(buf,to){const g=A.createGain();g.gain.value=buf.norm||1;g.connect(to);return g}
function sample(k,t){const l=samples[k];if(!l)return false;const s=A.createBufferSource();s.buffer=l[Math.random()*l.length|0];s.playbackRate.value=.94+Math.random()*.12;s.connect(out(s.buffer,sfx));s.start(t);return true}
function voice(f,f2,d,v,t,band){const o=A.createOscillator(),q=A.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);q.type='bandpass';q.frequency.value=band;q.Q.value=4;o.connect(q);q.connect(env(t,d,v,sfx));o.start(t);o.stop(t+d+.02)}
const env=(t,d,v,to)=>{const g=A.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(to);return g};
function tone(f,f2,d,v,type='triangle',t=A.currentTime,to=sfx){const o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(env(t,d,v,to));o.start(t);o.stop(t+d+.02)}
function noise(d,v,type,f,f2,t=A.currentTime,to=sfx){const s=A.createBufferSource(),q=A.createBiquadFilter();s.buffer=white;s.loop=true;q.type=type;q.frequency.setValueAtTime(f,t);if(f2)q.frequency.exponentialRampToValueAtTime(f2,t+d);s.connect(q);q.connect(env(t,d,v,to));s.start(t,Math.random());s.stop(t+d+.02)}
const chord=(fs,d,v,type,t,to)=>fs.forEach(f=>tone(f,0,d,v,type,t,to));
// Short, soft menu-navigation cue; generated with Web Audio (no extra file needed).
function menuClick(){if(!A)return;const t=A.currentTime;tone(740,520,.055,.12,'sine',t);tone(1040,760,.07,.08,'sine',t+.035)}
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
const play=(n,delay=0)=>{if(fileMode){if(n==='dual')n='smg';if(delay>0){setTimeout(()=>directSfx(n),delay*1000);return}directSfx(n);return}if(!A)return;const t=A.currentTime+delay;if(n==='boom'||n==='warn')duck();const k=n==='dual'?'smg':n,l=samples[k];
 if(['alert','hurt','death','surrender'].includes(k)&&talking)return;
 if(!l){if(fileSamples[k]){setTimeout(()=>directSfx(k),Math.max(0,delay*1000));return}return}
 if(['alert','hurt','death','surrender'].includes(k)){if(performance.now()<shoutEnd)return;shoutEnd=performance.now()+l[0].duration*1000}sample(k,t)};
// music streams straight from the OGG files, so it needs no decoding and also works when the game is opened from a folder
const KEY={menu:'menu',credits:'epilogue_credits',m0:'m1_jungle',m1:'m2_desert',m2:'m3_factory',m3:'m4_fortress',b0:'boss_usman_heli',b1:'boss_desert',b2:'boss_factory',b3:'boss_finale_bug_usman'};
const players=[];
function music_(name,fade=.8){if(track?.name===name||(!name&&!track))return;
 if(track){track.to=0;track.rate=1/(fade*25);track=null}
 const path=name&&AUDIO_MANIFEST.music[KEY[name]];if(!name)return;
 const el=new Audio();el.loop=true;el.preload='auto';el.volume=0;if(path)el.src='assets/audio/'+path;
 el.addEventListener('ended',()=>{el.currentTime=0;el.play().catch(()=>{})});
 el.addEventListener('error',()=>console.warn('Music file not loaded: assets/audio/'+path));
 track={name,el,level:0,to:1,rate:1/20,wait:name[0]==='b'?performance.now()+1100:0};players.push(track)}
setInterval(()=>{duckNow+=((talking?.3:1)-duckNow)*.18;const now=performance.now(),base=mute||document.hidden?0:Math.min(1,mv)*(typeof state!=='undefined'&&state==='paused'?.4:1);
 for(let i=players.length-1;i>=0;i--){const p=players[i];if(now<p.wait&&p.to)continue;
  p.level=p.to?Math.min(1,p.level+p.rate):Math.max(0,p.level-p.rate);
  if(!p.to&&!p.level){p.el.pause();p.el.removeAttribute('src');players.splice(i,1);continue}
  p.el.volume=p.level*base*duckNow;
  if(document.hidden){if(!p.el.paused)p.el.pause()}else if(p.el.paused&&p.el.getAttribute('src')&&now>(p.retry||0)){p.retry=now+500;p.el.play().catch(()=>{})}}},40);
function flame(on){if(on&&!flameN){const s=A.createBufferSource(),q=A.createBiquadFilter(),l=A.createOscillator(),d=A.createGain(),g=A.createGain();s.buffer=samples.flame?.[0]||BUF.flame;s.loop=true;q.type='lowpass';q.frequency.value=samples.flame?20000:2400;q.Q.value=.6;l.frequency.value=7;d.gain.value=110;l.connect(d);d.connect(q.frequency);g.gain.setValueAtTime(0,A.currentTime);g.gain.linearRampToValueAtTime(.9,A.currentTime+.08);s.connect(q);q.connect(g);g.connect(sfx);s.start();l.start();flameN={s,l,g}}
 else if(!on&&flameN){const{s,l,g}=flameN,t=A.currentTime;g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.3);s.stop(t+.35);l.stop(t+.35);flameN=null}}
// watch the game and react to what changed since the last frame
let p={},boss=false,was='',won=false,hurtAt=0,hitAt=0,shoutAt=0,painAt=0;
// soldiers: one shout at a time
function say(k,delay){const t=performance.now();if(t-said>1400){said=t;play(k,delay)}}
// heroes and villains: lines wait their turn
function voice_(k){if(!A||(!lines[k]&&!fileVoices[k])||queue.length>3)return;queue.push(k);nextLine()}
function nextLine(){if(talking||!queue.length)return;const k=queue.shift(),buf=lines[k];
 if(buf){const s=A.createBufferSource();s.buffer=buf;s.connect(out(s.buffer,dlg));talking=s;s.onended=()=>{if(talking===s){talking=null;nextLine()}};s.start();return}
 const path=fileVoices[k];if(!path){nextLine();return}const el=new Audio('assets/audio/'+path);el.preload='auto';el.volume=mute?0:dv;el._mayhemGroup='dialogue';directPlayers.add(el);talking=el;el.onended=()=>{if(talking===el){talking=null;directPlayers.delete(el);nextLine()}};el.onerror=()=>{directPlayers.delete(el);if(talking===el){talking=null;nextLine()}};el.play().catch(()=>{if(talking===el){talking=null;nextLine()}})}
function hush(){queue=[];const s=talking;talking=null;if(s?.stop)s.stop();else if(s){s.pause();s.currentTime=0;directPlayers.delete(s)}}
function rotor(on){if(on&&!rotorSrc&&samples.rotor){const s=A.createBufferSource(),g=A.createGain();s.buffer=samples.rotor[0];s.loop=true;g.gain.setValueAtTime(0,A.currentTime);g.gain.linearRampToValueAtTime(.8,A.currentTime+.5);s.connect(g);g.connect(sfx);s.start();rotorSrc={s,g}}
 else if(!on&&rotorSrc){const{s,g}=rotorSrc,t=A.currentTime;g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.4);s.stop(t+.45);rotorSrc=null}}
let run={};
function voices(){if(state==='menu'){if(run.g){hush();run={}}return}
 if(run.g!==g){hush();run={g}}
 const name=['zubair','nabeel','zaka','daniyal'][hero],fight=!!(g.talked||g.confront),once=(k,v)=>{if(!run[k]&&lines[v]){run[k]=1;voice_(v)}};
 if(state==='play'&&g.t<600)once('start',name+'_start');
 if(fight&&g.foes.some(f=>f.boss&&!f.dead)){if(mi===0)once('villain','usman_m1_intro');if(mi===3)once('villain','usman_finale');if(name==='zubair'||name==='nabeel')once('hero',name+'_boss')}
 if(mi===0&&g.corpses?.some(k=>k.flee))once('flee','usman_m1_flee');
 const bug=g.foes.find(f=>f.type==='bug'&&f.boss);
 if(bug){once('bug','bug_intro');if(bug.hp<=bug.max/2&&!bug.dead)once('bug2','bug_phase2');if(bug.dead||bug.hp<=0)once('bugdown','bug_defeat')}
 if(name==='daniyal'&&state==='play'&&g.hp>0&&g.hp<=35)once('low','daniyal_lowhp');
 if(state==='over'&&won&&name==='zaka')once('win','zaka_win')}
function watch(){requestAnimationFrame(watch);if(!A||typeof g==='undefined')return;const live=state==='play';
 if(api.credits){flame(false);music_(music?'credits':null);return}
 if(state==='over'&&was!=='over'){music_(won&&music?'credits':null,.3);}was=state;
 flame(live&&!!g&&g.weapon==='flame'&&!!key.fire&&g.mag>0&&!g.rl);
 rotor(!!g&&(state==='play'||state==='story')&&!!(g.talked||g.confront)&&g.foes.some(f=>f.boss&&f.type==='heli'&&!f.dead));
 if(g)voices();
 if(!g){music_(music?'menu':null);return}
 const alive=!!(g.talked||g.confront)&&g.foes.some(f=>f.boss&&!f.dead),n={g,w:g.weapon,mag:g.mag,rl:g.rl,bombs:g.bombs,kn:g.kn,hp:g.hp,found:g.found,aim:g.foes.filter(f=>f.aim>0).length,hit:g.foes.filter(f=>f.flash>0).length,men:g.foes.filter(f=>!f.boss&&!f.dead&&!['barrel','crate','jet','heli'].includes(f.type)).length};
 if(alive&&!boss){music_('b'+mi,.5)}else if(!alive&&boss&&p.g===g&&live){music_(null,.1);play('boom');if(g.foes.some(f=>!f.boss&&!f.dead))say('surrender',.9)}
 boss=alive;
 if(!music)music_(null);else if(state==='over')music_(won?'credits':null);else if(state==='menu')music_('menu');else if(!alive)music_('m'+mi);else music_('b'+mi,.5);
 if(live&&p.g===g){const t=performance.now();
  if(n.w===p.w&&n.mag<p.mag&&n.w!=='flame')play(n.w);
  if(n.w!==p.w||n.found>p.found)play('pickup');
  if(n.rl&&!p.rl)play('reload');if(n.bombs<p.bombs)play('pin');if(n.kn>p.kn)play('knife');
  if(n.hp<p.hp&&t-hurtAt>250){hurtAt=t;play('hurt')}if(n.hit>p.hit&&t-hitAt>600){hitAt=t;play('hurt')}if(n.aim>p.aim){say('alert',.15)}
  if(n.men<p.men&&t-painAt>500){painAt=t;play('death')}if(n.men>=p.men+3)play('whistle')}
 p=n}
addEventListener('load',()=>{const ex=Vfx.explode;Vfx.explode=(...a)=>{ex(...a);play('boom')};const fin=finish;finish=w=>{won=w;fin(w)};
 // small cues still sent by the game's own beep()
 beep=()=>{};
 for(const id of['menu','paused']){const host=document.getElementById(id);if(!host)continue;const row=document.createElement('div');row.style.cssText='display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center;font:700 12px monospace;color:#ffd34d;margin:4px';
  const b=document.createElement('button'),label=()=>b.textContent=mute?'🔇 UNMUTE':'🔊 MUTE';b.dataset.noMenuClick='1';b.style.cssText='padding:6px 10px;font:inherit;background:#222a18;color:inherit;border:2px solid #d9b45a;border-radius:7px';b.onclick=()=>{mute=mute?0:1;put('mayhemMute',mute);label();init();levels();b.blur()};label();row.append(b);
  for(const[name,val,set]of[['SFX',()=>sv,v=>{sv=v;put('mayhemSfx2',v)}],['MUSIC',()=>mv,v=>{mv=v;put('mayhemMusic2',v)}],['DIALOGUE',()=>dv,v=>{dv=v;put('mayhemDlg2',v)}]]){const l=document.createElement('label'),r=document.createElement('input');r.type='range';r.min=0;r.max=1;r.step=.05;r.value=val();r.style.width='90px';r.oninput=()=>{set(+r.value);init();levels();document.querySelectorAll('[data-v="'+name+'"]').forEach(x=>x.value=r.value)};r.dataset.v=name;l.append(name+' ',r);row.append(l)}
  host.append(row);host.addEventListener('click',e=>{const button=e.target.closest('button');if(!button||!host.contains(button)||button.dataset.noMenuClick==='1')return;init();menuClick()})}
 // version label on the main menu: shows which copy is running and whether the sound files arrived
 const stamp=document.createElement('p'),host=document.getElementById('menu');stamp.style.cssText='position:fixed;right:8px;top:6px;z-index:50;margin:0;font:700 11px monospace;color:#7CFC9A;background:#000c;padding:3px 7px;border-radius:5px;pointer-events:none';
 document.body.append(stamp);
 const test=document.createElement('button');test.textContent='🔊 TEST SOUNDS';test.style.cssText='position:fixed;right:8px;top:30px;z-index:50;font:700 12px monospace;padding:6px 10px;background:#e0a92e;color:#111;border:0;border-radius:6px';document.body.append(test);
 test.onclick=e=>{e.stopPropagation();init();play('rifle',.1);play('boom',.6);play('alert',2);voice_('zubair_start')};const want=[Object.keys(AUDIO_MANIFEST.sfx).length,Object.keys(AUDIO_MANIFEST.voices).length];
 setInterval(()=>{stamp.hidden=test.hidden=!host||host.hidden||typeof state!=='undefined'&&state!=='menu';stamp.textContent='BUILD 13 · '+(!A?'tap to load sounds':A.state!=='running'?'SOUND LOCKED: tap again':mute?'MUTED':'effects '+(fileMode?Object.keys(fileSamples).length:Object.keys(samples).length)+'/'+want[0]+' · voices '+(fileMode?Object.keys(fileVoices).length:Object.keys(lines).length)+'/'+want[1])},500);
 watch()});
const api={get nodes(){return{A,sfx,dlg}},get loaded(){return fileMode?[Object.keys(fileSamples).length,Object.keys(fileVoices).length]:[Object.keys(samples).length,Object.keys(lines).length]},get talking(){return!!talking},get musicLevel(){return duckNow},get levels(){return[sfx?.gain.value,dlg?.gain.value,mv]},credits:false,play,duck,music:music_,buffers:BUF,get state(){return A?.state},get track(){return track?.name||null},get file(){return track?.el.getAttribute('src')||null},get playing(){return !!track&&!track.el.paused},get time(){return track?.el.currentTime||0}};return api})();
