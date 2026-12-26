'use strict';
// All sound and music, made with the Web Audio API (no audio files)
const Sound=(()=>{let A,sfx,mus,white,brown,track=null,flameN=null,pan=1;
const get=(k,d)=>{try{return+(localStorage.getItem(k)??d)}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let sv=get('mayhemVol',.9),mv=get('mayhemMusicVol',.6),mute=get('mayhemMute',0);
const levels=()=>{if(!A)return;sfx.gain.value=mute?0:sv;mus.gain.value=mute?0:mv*.6};
function init(){if(!A){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();const out=A.createDynamicsCompressor();out.connect(A.destination);sfx=A.createGain();mus=A.createGain();sfx.connect(out);mus.connect(out);levels();
 white=A.createBuffer(1,A.sampleRate*2,A.sampleRate);brown=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const w=white.getChannelData(0),b=brown.getChannelData(0);let l=0;for(let i=0;i<w.length;i++){w[i]=Math.random()*2-1;l=(l+.02*w[i])/1.02;b[i]=l*3.5}}
 if(A.state==='suspended')A.resume()}
for(const e of['pointerdown','keydown','touchstart'])addEventListener(e,init,{capture:true,passive:true});
const env=(t,d,v,to)=>{const g=A.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(to);return g};
function tone(f,f2,d,v,type='triangle',t=A.currentTime,to=sfx){const o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(env(t,d,v,to));o.start(t);o.stop(t+d+.02)}
function noise(d,v,type,f,f2,t=A.currentTime,to=sfx){const s=A.createBufferSource(),q=A.createBiquadFilter();s.buffer=white;s.loop=true;q.type=type;q.frequency.setValueAtTime(f,t);if(f2)q.frequency.exponentialRampToValueAtTime(f2,t+d);s.connect(q);q.connect(env(t,d,v,to));s.start(t,Math.random());s.stop(t+d+.02)}
const chord=(fs,d,v,type,t,to)=>fs.forEach(f=>tone(f,0,d,v,type,t,to));
const GUN={rifle(t){tone(900,120,.07,.35,'triangle',t);noise(.06,.3,'highpass',1800,0,t);tone(3200,2600,.04,.05,'sine',t+.11)},
 hmg(t){tone(550,80,.09,.45,'square',t);noise(.11,.4,'lowpass',2600,400,t);tone(1900,900,.05,.08,'square',t)},
 shot(t){tone(180,40,.22,.8,'sine',t);noise(.22,.7,'bandpass',900,200,t);noise(.03,.3,'highpass',2500,0,t+.12);noise(.04,.3,'highpass',1800,0,t+.19)},
 smg(t){pan=-pan;let to=sfx;if(A.createStereoPanner){to=A.createStereoPanner();to.pan.value=pan*.4;to.connect(sfx)}tone(1400,300,.045,.25,'square',t,to);noise(.035,.2,'highpass',2500,0,t,to)},
 rpg(t){tone(160,45,.25,.8,'sine',t);noise(.35,.4,'bandpass',400,3500,t);tone(500,1500,.35,.1,'sine',t+.03)}};
GUN.dual=GUN.smg;
const FX={boom(t){tone(110,25,.55,.9,'sine',t);noise(.55,.8,'lowpass',1200,80,t)},
 knife(t){noise(.16,.35,'highpass',2000,7000,t);chord([2400,3600],.2,.07,'sine',t);tone(160,60,.09,.5,'sine',t+.09)},
 reload(t){noise(.04,.4,'bandpass',1500,0,t);tone(400,200,.05,.2,'square',t);noise(.05,.45,'bandpass',2600,0,t+.22)},
 pickup(t){[523,659,784].forEach((f,i)=>tone(f,0,.14,.22,'square',t+i*.08))},
 hurt(t){tone(220,70,.14,.45,'sawtooth',t)},hit(t){tone(130,55,.07,.35,'sine',t);noise(.04,.15,'lowpass',900,0,t)},
 ping(t){tone(1760,0,.09,.14,'square',t);tone(2350,0,.12,.12,'square',t+.09)},pin(t){tone(2800,2100,.05,.15,'sine',t);tone(1900,1500,.07,.1,'sine',t+.1)},
 win(t){[[523,0],[659,.14],[784,.28],[1047,.42]].forEach(([f,d])=>tone(f,0,.22,.25,'square',t+d));chord([523,659,784,1047],.9,.12,'sawtooth',t+.62)},
 lose(t){[392,370,349,262].forEach((f,i)=>tone(f,f*.94,i<3?.28:1,.25,'sawtooth',t+i*.26))},
 warn(t){for(let i=0;i<3;i++){tone(330,660,.28,.3,'sawtooth',t+i*.34);tone(333,666,.28,.2,'square',t+i*.34)}}};
const play=(n,delay=0)=>{if(A)(GUN[n]||FX[n])?.(A.currentTime+delay)};
// music: one 16th note at a time; hz() takes semitones from the D below middle C
const hz=n=>146.83*2**(n/12),has=(s,...a)=>a.includes(s);
const kick=(t,to,v=.7)=>tone(150,45,.14,v,'sine',t,to),snare=(t,to,v=.3)=>noise(.11,v,'bandpass',1800,0,t,to),hat=(t,to,v=.08)=>noise(.035,v,'highpass',7000,0,t,to);
const note=(n,d,v,type,t,to)=>tone(hz(n),0,d,v,type,t,to);
const SONGS={
 m0:[118,(s,bar,t,o)=>{if(has(s,0,3,6,10,12))tone(s%2?190:140,s%2?110:80,.16,.35,'sine',t,o);if(s%2)hat(t,o,.04);if(has(s,0,7,10))note([-12,-12,-5,-7][bar%4],.25,.4,'triangle',t,o);
   const r=[0,3,5,7,10,7,5,3];if(has(s,0,2,3,6,8,11,14))note(r[(s+bar)%8]+12,.13,.18,'triangle',t,o);if(bar%4===3&&has(s,0,8))note(s?19:22,.7,.09,'sine',t,o)}],
 m1:[128,(s,bar,t,o)=>{if(has(s,0,6,8,14))tone(110,60,.16,.45,'sine',t,o);if(has(s,4,11,12))snare(t,o,.18);hat(t,o,s%2?.04:.07);if(s===0)note(-12,1.7,.13,'sawtooth',t,o);
   const sc=[0,1,4,5,7,8,10,12],m=[0,1,2,1,4,3,2,1,4,5,4,2,1,2,1,0];if(s%2===0)note(sc[m[(s/2+bar*8)%16]]+12,.14,.1,'sawtooth',t,o)}],
 m2:[132,(s,bar,t,o)=>{if(s%4===0)kick(t,o);if(s%8===4){chord([523,787,1320],.18,.07,'square',t,o);noise(.12,.25,'highpass',3000,0,t,o)}if(s%2)hat(t,o,.05);
   if(s%2===0)note([-10,-10,2,-10,-10,3,-10,5][s/2],.12,.2,'square',t,o);if(bar%2)note([2,5,9,14][s%4]+(s>7?2:0),.09,.07,'sawtooth',t,o)}],
 m3:[140,(s,bar,t,o)=>{if(s%4===0)kick(t,o,.6);if(has(s,2,4,6,7,10,12,14,15))snare(t,o,.13);const root=[-2,-2,-6,-4][bar%4];note(root-12+(s%4===2?12:0),.09,.22,'sawtooth',t,o);
   if(s===0||s===10)chord([root,root+3,root+7].map(n=>hz(n+12)),s?.3:.8,.07,'sawtooth',t,o);if(bar%4>1&&s%4===0)note(root+19+s/4*(bar%4===3?2:1),.35,.08,'square',t,o)}],
 boss:[152,(s,bar,t,o)=>{if(s%4===0||s===14)kick(t,o,.8);if(s%8===4)snare(t,o,.4);if(s%2)hat(t,o);if(s%2===0)note([-12,0,-12,0,-11,1,-9,-11][s/2],.11,.25,'sawtooth',t,o);
   if(has(s,0,3,6,11))note([12,13,18,13][(bar+s)%4],.2,.1,'square',t,o);if(bar%4===3&&s===0)tone(400,1200,1.5,.07,'sawtooth',t,o)}]};
function music_(name,fade=.8){if(!A||track?.name===name||(!name&&!track))return;const now=A.currentTime;if(track){const g=track.g;g.gain.cancelScheduledValues(now);g.gain.setValueAtTime(g.gain.value,now);g.gain.linearRampToValueAtTime(0,now+fade);setTimeout(()=>g.disconnect(),fade*1000+2000);track=null}
 if(!name)return;const g=A.createGain(),start=now+(name==='boss'?1.1:0);g.gain.setValueAtTime(0,now);g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(1,start+.8);g.connect(mus);track={name,g,step:0,next:start+.05}}
setInterval(()=>{if(!track||A.state!=='running')return;const[bpm,fn]=SONGS[track.name],len=15/bpm;if(track.next<A.currentTime)track.next=A.currentTime+.05;while(track.next<A.currentTime+.15){fn(track.step%16,track.step/16|0,track.next,track.g);track.step++;track.next+=len}},30);
function flame(on){if(on&&!flameN){const s=A.createBufferSource(),q=A.createBiquadFilter(),l=A.createOscillator(),d=A.createGain(),g=A.createGain();s.buffer=brown;s.loop=true;q.type='bandpass';q.frequency.value=420;q.Q.value=.6;l.frequency.value=7;d.gain.value=110;l.connect(d);d.connect(q.frequency);g.gain.setValueAtTime(0,A.currentTime);g.gain.linearRampToValueAtTime(.9,A.currentTime+.08);s.connect(q);q.connect(g);g.connect(sfx);s.start();l.start();flameN={s,l,g}}
 else if(!on&&flameN){const{s,l,g}=flameN,t=A.currentTime;g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.3);s.stop(t+.35);l.stop(t+.35);flameN=null}}
// watch the game and react to what changed since the last frame
let p={},boss=false,was='',won=false,hurtAt=0,hitAt=0;
function watch(){requestAnimationFrame(watch);if(!A||typeof g==='undefined')return;const live=state==='play';
 if(state==='over'&&was!=='over'){music_(null,.3);play(won?'win':'lose')}was=state;
 flame(live&&!!g&&g.weapon==='flame'&&!!key.fire&&g.mag>0&&!g.rl);
 if(!g){music_(null);return}
 const alive=!!(g.talked||g.confront)&&g.foes.some(f=>f.boss&&!f.dead),n={g,w:g.weapon,mag:g.mag,rl:g.rl,bombs:g.bombs,kn:g.kn,hp:g.hp,found:g.found,aim:g.foes.filter(f=>f.aim>0).length,hit:g.foes.filter(f=>f.flash>0).length};
 if(alive&&!boss){play('warn');music_('boss',.5)}else if(!alive&&boss&&p.g===g&&live){music_(null,.1);play('boom');play('win',.3)}
 boss=alive;
 if(!music||state==='over'||state==='menu'||state==='paused')music_(null);else if(!alive)music_('m'+mi);else music_('boss',.5);
 if(live&&p.g===g){const t=performance.now();
  if(n.w===p.w&&n.mag<p.mag&&n.w!=='flame')play(n.w);
  if(n.w!==p.w||n.found>p.found)play('pickup');
  if(n.rl&&!p.rl)play('reload');if(n.bombs<p.bombs)play('pin');if(n.kn>p.kn)play('knife');
  if(n.hp<p.hp&&t-hurtAt>250){hurtAt=t;play('hurt')}if(n.hit>p.hit&&t-hitAt>90){hitAt=t;play('hit')}if(n.aim>p.aim)play('ping')}
 p=n}
addEventListener('load',()=>{const ex=Vfx.explode;Vfx.explode=(...a)=>{ex(...a);play('boom')};const fin=finish;finish=w=>{won=w;fin(w)};
 // small cues still sent by the game's own beep()
 beep=(f,d,v,type)=>{if(A&&state==='play')tone(f,0,d,Math.min(.2,v*2),type||'square')};
 for(const id of['menu','paused']){const host=document.getElementById(id);if(!host)continue;const row=document.createElement('div');row.style.cssText='display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center;font:700 12px monospace;color:#ffd34d;margin:4px';
  const b=document.createElement('button'),label=()=>b.textContent=mute?'🔇 UNMUTE':'🔊 MUTE';b.style.cssText='padding:6px 10px;font:inherit;background:#222a18;color:inherit;border:2px solid #d9b45a;border-radius:7px';b.onclick=()=>{mute=mute?0:1;put('mayhemMute',mute);label();init();levels();b.blur()};label();row.append(b);
  for(const[name,val,set]of[['SFX',()=>sv,v=>{sv=v;put('mayhemVol',v)}],['MUSIC',()=>mv,v=>{mv=v;put('mayhemMusicVol',v)}]]){const l=document.createElement('label'),r=document.createElement('input');r.type='range';r.min=0;r.max=1;r.step=.05;r.value=val();r.style.width='90px';r.oninput=()=>{set(+r.value);init();levels();document.querySelectorAll('[data-v="'+name+'"]').forEach(x=>x.value=r.value)};r.dataset.v=name;l.append(name+' ',r);row.append(l)}
  host.append(row)}
 watch()});
return{play,get state(){return A?.state},get track(){return track?.name||null}}})();
