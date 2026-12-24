'use strict';
const $=id=>document.getElementById(id),X=$('c').getContext('2d'),FLOOR=400,END=17000;
const IMG={};'hero0 hero1 hero2 hero3 kneel run gren gun jeep veyron crate barrel radio disk bags gen heli jet para bomb boom bg0 bg1 bg2 bg3 w_hmg w_shot w_flame w_rpg w_dual i_ammo i_nade i_med i_tags i_disk'.split(' ').forEach(n=>{IMG[n]=new Image();IMG[n].src='assets/'+n+'.webp'});
'0 1 2 3'.split(' ').forEach(h=>'run0 run1 run2 run3 idle jump crouch up r0 r1 r2 r3 fall kneel down cheer'.split(' ').forEach(p=>{if(p!=='kneel'||h==='2'){const n='a'+h+'_'+p;IMG[n]=new Image();IMG[n].src='assets/'+n+'.webp'}}));
function pose(p,x,y,flip,size=122){const i=IMG['a'+hero+'_'+p],ref=IMG['a'+hero+(hero===2&&/^(r|fall|kneel|down|cheer)/.test(p)?'_r3':'_idle')];if(i.height&&ref.height)sprite('a'+hero+'_'+p,x,y,size*i.height/ref.height,flip)}
const art=n=>IMG[n];
'run shoot reload gren hit down'.split(' ').forEach(n=>{IMG['e_'+n]=new Image();IMG['e_'+n].src='assets/e_'+n+'.webp'});'idle fire reload taunt stagger down'.split(' ').forEach(n=>{IMG['v_'+n]=new Image();IMG['v_'+n].src='assets/v_'+n+'.webp'});
const soldier=f=>f.type==='run'||f.type==='kneel'||f.type==='gren'||f.type==='para'&&f.y>=FLOOR;
const HEROES=[['Zubair','HEAVY MG',6,1,0,'hmg'],['Nabeel','SHOTGUN',20,1,1,'shot'],['Zaka Ullah','SMG',7,1,0,'smg'],['Daniyal','RIFLE',13,2,0,'rifle']];
const WEAPONS={hmg:['HEAVY MG',6,1],shot:['SHOTGUN',20,1],smg:['SMG',7,1],rifle:['RIFLE',13,2],flame:['FLAMETHROWER',4,1],rpg:['ROCKETS',28,9],dual:['DUAL SMG',4,1]};
const AMMO={hmg:[50,150,1.8],shot:[6,24,1.6],smg:[30,90,1.2],rifle:[30,90,1.2],flame:[100,100,2],rpg:[1,6,2.2],dual:[40,120,1.4]};
function equip(w){g.weapon=w;g.mag=AMMO[w][0];g.res=w===HEROES[hero][5]?Infinity:AMMO[w][1];g.rl=0}
function reload(){if(state==='play'&&!g.rl&&g.mag<AMMO[g.weapon][0]&&g.res>0){g.rl=Math.round(AMMO[g.weapon][2]*60);beep(300,.1,.05,'triangle')}}
const ZONES=[['Jungle Landing','Patrol Camp','Research Outpost','River Bridge','Canyon','Radio Relay'],['Desert Dunes','Convoy Wreckage','Watchtower Gauntlet','Sandbag Trenches','Bunker Gate','Bunker Core'],['Loading Yard','Steel Catwalks','Smelter Foundry','Conveyor Trap','Turbine Hall','Assembly Bay'],['Wall Breach','Artillery Courtyard','Command Corridors','Elevator Bridge','Reactor Defense','Control Room']];
const DIFF={easy:{dmg:7,rate:1.4},normal:{dmg:11,rate:1},hard:{dmg:16,rate:.7}};
const MISSIONS=[
{name:'Lost Jungle',item:'radio',label:'RELAY DATA',boss:['heli',200],intro:[['Prologue: The Secret That Never Died','Valdoria, 2026. Towers have gone silent and checkpoints have been taken over. Project TITAN, built to power the whole country, was never truly abandoned.'],['Mission 1: Lost Jungle','Zubair, Nabeel, Zaka Ullah and Daniyal reach an old research station where a relay is suddenly active.']],outro:[['Dr. Voss, hidden recording','"TITAN was never destroyed." Four facilities are still operational. Dominion forces close in, and the team escapes with the data.']]},
{name:'Desert Storm',item:'disk',label:'ACTIVATION KEY',boss:['jeep',260],intro:[['Mission 2: Desert Storm','Beneath an abandoned military settlement lies a secret Dominion bunker.']],outro:[['The plan','Commander Veyron means to take over the country. Dr. Voss opposed him and disappeared. The team has the activation key, but Veyron has identified them.']]},
{name:'Iron Factory',item:'gen',label:'SHUTDOWN RESEARCH',boss:['gen',300],intro:[['Mission 3: Iron Factory','This is where TITAN parts are built. Daniyal warns that it is unstable and has been turned into a weapon.']],outro:[['Dr. Voss, final research','There is a way to shut TITAN down safely. Veyron is preparing the final activation at his fortress.']]},
{name:'Final Fortress',item:'disk',label:'CONTROL ACCESS',boss:['veyron',380],intro:[['Mission 4: Final Fortress','Zubair finds the safest route. Zaka finds another entrance. Daniyal will take the controls. Nabeel: "We finish this together."']],outro:[['Shutdown complete','TITAN goes dark, the Dominion network collapses and Valdoria is saved.'],['Epilogue','Daniyal finds an encrypted folder: PROJECT TITAN, PHASE TWO. And another: PROJECT PHANTOM.'],['...','"TITAN was never the final objective." THE FOUR WILL RETURN.']]}];
const SIZE={kneel:80,run:105,gren:105,gun:110,jeep:135,veyron:130,barrel:74,crate:70,heli:100,jet:70,para:110,gen:140};
const POINTS={kneel:100,run:100,gren:150,gun:250,para:150,heli:400,jet:300,barrel:50,crate:50};
let hero=0,diff='normal',mi=0,state='menu',g,key={},music=true,unlocked=0,ac,note=0;
const load=(k,d)=>{try{return localStorage.getItem('four.'+k)||d}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem('four.'+k,v)}catch(e){}};
music=load('music','on')==='on';unlocked=+load('unlocked',0);
function beep(f,d,v,t){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),a=ac.createGain();o.type=t||'square';o.frequency.value=f;a.gain.setValueAtTime(v,ac.currentTime);a.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(a);a.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
setInterval(()=>{if(music&&state==='play')beep([98,98,147,98,117,117,175,131][note++%8]*(1+mi*.06),.17,.05,'sawtooth')},200);
const foe=(type,x,hp,y=FLOOR)=>({type,x,y,hp,max:hp,cd:50+Math.random()*60,dir:-1});
function reset(score=0,from=90){const e=[],types=['run','kneel','gren','run','para','gun','heli','kneel','jet','run','barrel'];
 for(let x=Math.max(620,from+500),i=0;x<END-500;x+=230-mi*14,i++){const t=types[(i*(mi%2?3:1)+mi)%11];e.push(foe(t,x,{gun:6,heli:14,jet:6,para:2,barrel:1}[t]||2,t==='para'?-20:t==='heli'?130:t==='jet'?80:FLOOR))}
 const[b,hp]=MISSIONS[mi].boss,boss=foe(b,END+430,hp,b==='heli'?190:FLOOR);boss.boss=true;if(b==='heli')boss.y=345;e.push(boss);
 const guns=['hmg','shot','flame','rpg','dual'],items=['med','ammo','nade','tags','disk','med'],drops=[];
 for(let x=700,i=0;x<END;x+=520,i++)drops.push({x,n:i%2?'i_'+items[(i>>1)%6]:'w_'+guns[((i>>1)+mi)%5]});
 g={x:from,y:FLOOR,vy:0,face:1,cam:Math.max(0,from-280),hp:100,safe:90,cd:0,bcd:0,bombs:10,score,start:score,t:0,foes:e,shots:[],bad:[],fx:[],corpses:[],term:{x:END/2+200},drops:drops.filter(d=>d.x>from),weapon:HEROES[hero][5],zone:-1,cp:from>90?from:0,kills:0,found:0,dying:0,crates:[850,2400,3700,5200,6800,7900,9300,10800,12100,13500,15000,16400].filter(x=>x>from).map(x=>foe('crate',x,3)),item:{x:END-250},has:false,msg:'',mt:0,win:0,lock:false,talked:false,confront:false}
 if(from>90){g.zone=from/(END/6)|0}equip(HEROES[hero][5])}
function show(s){state=s;key={};for(const id of['menu','story','paused','over'])$(id).hidden=id!==s;$('hud').hidden=s!=='play'}
let pages=[],after,typer;
function tell(p,fn){pages=p.slice();after=fn;show('story');turn()}
let walk=0;
const HERO_LINES=['I have watched your patrols. I know where you are weak.','We came here together, and we finish this together.','You guard the front door. I always find another way.','Your systems are old. I can read every signal you send.'];
const FOE_LINES=[['helicopter','Four students against a gunship? Nothing leaves this jungle.'],['jeep','You took something of ours. The desert will keep you.'],['gen','You should never have seen what we build here.'],['veyron','TITAN will bring order to Valdoria. My order. You are too late.']];
function confront(){g.confront=true;const[img,line]=FOE_LINES[mi],boss=mi===3?'Commander Veyron':'Dominion Commander',face='assets/'+(mi===3?'veyron':mi===0?'heli':img)+'.webp';
 tell([[boss,line,face],[HEROES[hero][0],HERO_LINES[hero]],[boss,mi===3?'Then come and take it from me.':'Open fire!',face]],()=>{g.confront=false;g.cam=Math.max(g.cam,END-230);g.x=Math.max(g.x,g.cam+120);show('play')})}
function turn(){clearInterval(typer);if(!pages.length)return after();walk=0;const[t,x,face]=pages.shift();$('face').src=face||'assets/hero'+hero+'.webp';let n=0;$('stitle').textContent=t;$('stext').textContent='';typer=setInterval(()=>{$('stext').textContent=x.slice(0,++n);if(n>=x.length)clearInterval(typer)},18)}
const boom=(x,y,r)=>{g.fx.push({x,y,r,t:20});beep(60,.3,.1,'sawtooth')},say=s=>{g.msg=s;g.mt=200};
function size(f){const i=art(f.type),h=f.boss?SIZE[f.type]*(f.type==='heli'?1.6:1.25):SIZE[f.type];return[h*(i.width/i.height||1),h]}
const hit=(x,y,f)=>{const[w,h]=size(f);return Math.abs(x-f.x)<w*.38&&y>f.y-h&&y<f.y+4};
const seen=f=>!f.dead&&f.x<g.cam+830&&f.x>g.cam-80;
function damage(f,n){if(f.dead)return;f.hp-=n;if(soldier(f))f.flash=12;if(f.type==='veyron'&&n>=4)f.flash=30;if(f.hp>0)return;f.dead=true;if(soldier(f)||f.type==='veyron')g.corpses.push({x:f.x,y:f.y,dir:f.dir,v:f.type==='veyron',t:f.boss?90:50});if(f.type!=='barrel'&&f.type!=='crate')g.kills++;const[,h]=size(f);g.score+=f.boss?3000:POINTS[f.type];boom(f.x,f.y-h/2,f.boss?110:f.type==='barrel'?75:38);
 if(f.type==='barrel')for(const o of g.foes)if(seen(o)&&Math.abs(o.x-f.x)<110)damage(o,4);
 if(f.type==='crate'){g.hp=Math.min(100,g.hp+35);g.bombs+=4;say('Supplies: health and bombs')}
 if(f.boss)g.win=90}
function hurt(k=1){if(g.safe>0)return;g.safe=55;if(k>1)g.knock=24;g.hp-=DIFF[diff].dmg*k;beep(140,.2,.1);if(g.hp<=0){g.hp=0;g.dying=80}}
function finish(win){const last=mi===3,cp=g.cp;const done=()=>{show('over');const s=Math.min(30000,g.score);const o=$('over');o.style.backgroundImage="linear-gradient(#0002,#000c),url(assets/"+(win?'win':'lose')+".webp)";o.classList.remove('pop');void o.offsetWidth;o.classList.add('pop');const po=$('pose');po.src='assets/a'+hero+'_'+(win?'cheer':'down')+'.webp';po.className=win?'cheer':'';
 const best=Math.max(s,+load('best.'+diff,0));save('best.'+diff,best);$('otext').textContent='Score '+s+' • Best '+best+' • Enemies '+g.kills+' • Items '+g.found;$('again').textContent=win?(last?'PLAY AGAIN':'NEXT MISSION'):(cp?'RETRY FROM CHECKPOINT':'RETRY MISSION');g.next=win?(last?0:mi+1):mi;g.carry=win&&!last?g.score:0;g.won=win;if(window.parent!==window)parent.postMessage({arcade:'score',game:'scrap-commandos',difficulty:diff,score:s},'*')};
 if(!win)return done();g.score+=Math.round(g.hp)*10;unlocked=Math.max(unlocked,Math.min(3,mi+1));save('unlocked',unlocked);tell(MISSIONS[mi].outro,done)}
const shot=(x,y,vx,vy,p)=>g.shots.push({x,y,vx,vy,p});
function step(){if(state!=='play')return;g.t++;if(g.dying){if(--g.dying===0)finish(false);return}for(const k of['safe','cd','bcd','mt','knock'])if(g[k]>0)g[k]--;if(g.win&&--g.win===0)return finish(true);
 const z=Math.min(5,g.x/(END/6)|0);if(z>g.zone){const amb=g.zone>=0;g.zone=z;say((amb?'AMBUSH! ':'')+'ZONE '+(z+1)+': '+ZONES[mi][z]);
  if(amb){g.lock=true;for(let i=0;i<8+mi;i++){const t=['run','para','kneel','gren','run','gun','run'][i%7],o=foe(t,g.cam+480+i*48,t==='gun'?6:2,t==='para'?-20-i*30:FLOOR);o.x=g.cam+470+(i%7)*48;o.w=true;g.foes.splice(g.foes.length-1,0,o)}}}
 if(g.lock&&!g.foes.some(f=>f.w&&!f.dead&&f.x>g.cam-80)){g.lock=false;say('Clear! Move forward')}
 if(!g.talked&&g.x>END-300){g.talked=true;return confront()}
 const cpt=Math.floor(g.x/(END/3))*(END/3);if(cpt>g.cp&&cpt<END){g.cp=cpt;g.hp=Math.min(100,g.hp+40);say('CHECKPOINT: radio terminal secured')}
 for(const d of g.drops)if(d.y<FLOOR)d.y=Math.min(FLOOR,d.y+2.2);
 for(const d of g.drops)if(!d.done&&!(d.y<FLOOR-30)&&Math.abs(d.x-g.x)<34&&g.y>FLOOR-60){d.done=true;g.score+=100;beep(880,.2,.07,'triangle');if(d.n[0]==='w'){equip(d.n.slice(2));say(WEAPONS[g.weapon][0])}else{g.found++;if(d.n==='i_med')g.hp=Math.min(100,g.hp+45);if(d.n==='i_nade')g.bombs+=5;if(d.n==='i_ammo'){g.mag=AMMO[g.weapon][0];g.rl=0;if(g.res!==Infinity)g.res+=AMMO[g.weapon][0]*2}if(d.n==='i_tags')g.score+=500;say({i_med:'Medkit',i_ammo:'Ammo box',i_nade:'Grenades',i_tags:'Golden dog tags +500',i_disk:'Intel disk'}[d.n])}}
 if(g.term&&Math.abs(g.x-g.term.x)<50){if(!g.near){g.near=true;say('TERMINAL: press NADE / E to hack')}if(key.bomb){g.term=null;key={};g.hp=Math.min(100,g.hp+30);g.bombs+=4;g.score+=1000;g.found++;g.bcd=30;
   return tell([['Commander Veyron (radio)','You are reading files that are not yours. My soldiers are already on their way.','assets/v_taunt.webp'],[HEROES[hero][0],['Then we read faster. I have their positions.','Let them come. Nobody gets left behind.','They will not find us. I know another route.','Too late. The data is already copied.'][hero]]],()=>show('play'))}}
 const low=key.down&&g.y>=FLOOR,move=low?0:(key.right?1:0)-(key.left?1:0);if(move){g.face=move;g.x+=move*4}g.x=Math.max(g.cam+30,Math.min(g.x,END+240));if(g.lock)g.x=Math.min(g.x,g.cam+770);else g.cam=Math.max(g.cam,Math.min(g.x-280,END-180));
 if(key.jump&&g.y>=FLOOR){g.vy=-14;beep(380,.07,.04)}g.vy+=.7;g.y=Math.min(FLOOR,g.y+g.vy);if(g.y>=FLOOR)g.vy=0;
 const w=g.weapon,[,rate,power]=WEAPONS[w],spread=w==='shot';
 if(g.rl&&--g.rl===0){const n=Math.min(AMMO[g.weapon][0]-g.mag,g.res);g.mag+=n;g.res-=n}
 if(!g.rl&&g.mag<=0){if(g.res>0)reload();else{equip(HEROES[hero][5]);say('NO AMMO: back to your default gun')}}
 if(key.fire&&!g.cd&&!g.rl&&g.mag>0){g.mag--;const up=key.up,ax=up?(move?.7*move:0):g.face,ay=up?(move?-.7:-1):0;for(const s of spread?[-.18,0,.18]:[0])shot(g.x+ax*(up?30:8),g.y-(up?105:low?38:62),(ax-ay*s)*13,(ay+ax*s+(w==='flame'?(Math.random()-.5)*.2:0))*13,power),Object.assign(g.shots[g.shots.length-1],{life:w==='flame'?18:999,flame:w==='flame',rocket:w==='rpg'});g.cd=rate;beep(spread?120:230,.05,.04)}
 if(key.bomb&&!g.bcd&&g.bombs){g.bombs--;g.bcd=30;g.shots.push({x:g.x,y:g.y-80,vx:g.face*6,vy:-8,p:8,bomb:true})}
 for(const s of g.shots){if(s.bomb)s.vy+=.5;if(--s.life<0)s.done=true;s.x+=s.vx;s.y+=s.vy;for(const f of g.foes.concat(g.crates))if(!s.done&&seen(f)&&hit(s.x,s.y,f)){s.done=true;if(s.rocket){boom(s.x,s.y,55);for(const o of g.foes.concat(g.crates))if(seen(o)&&o!==f&&Math.abs(o.x-s.x)<80&&Math.abs(o.y-s.y)<150)damage(o,4)}if(!s.bomb)damage(f,s.p)}
  if(s.bomb&&(s.done||s.y>FLOOR-6)){s.done=true;boom(s.x,s.y,70);for(const f of g.foes.concat(g.crates))if(seen(f)&&Math.abs(f.x-s.x)<90&&Math.abs(f.y-s.y)<170)damage(f,8)}}
 for(const f of g.foes){if(!seen(f)||f.type==='barrel')continue;const d=g.x<f.x?-1:1,far=Math.abs(f.x-g.x);f.dir=d;f.cd-=1/DIFF[diff].rate;
  const aim=(x,y,v,k)=>{const a=Math.atan2(g.y-50-y,g.x-x);g.bad.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,k})};
  if(f.type==='run'&&far>130)f.x+=d*1.7;
  if(f.type==='para'){if(f.y<FLOOR)f.y=Math.min(FLOOR,f.y+1.4);else if(far>130)f.x+=d*1.3}
  if(f.type==='jet'){f.dir=-1;f.x-=4.5;if(g.t%34===0)g.bad.push({x:f.x,y:f.y,vx:-1,vy:1,fall:true})}
  else if(f.type==='heli'){f.x+=Math.max(-1.6,Math.min(1.6,g.x+d*-220-f.x));if(f.boss)f.x=Math.max(g.cam+160,Math.min(g.cam+660,f.x))}
  if(f.boss){const ph=f.hp>f.max*.66?1:f.hp>f.max*.33?2:3;if(!f.dropped&&f.hp<=f.max/2){f.dropped=true;g.drops.push({x:g.cam+240,y:-30,n:'i_med'},{x:g.cam+430,y:-110,n:'i_ammo'});say('AIR DROP INCOMING!');beep(700,.5,.08,'triangle')}
   if(ph!==f.ph){if(f.ph)f.taunt=50;if(f.ph)say('BOSS PHASE '+ph+(ph===3?': OVERDRIVE!':''));f.ph=ph}
   if(f.cd<=0){f.shot=20;f.cd=[80,62,46][ph-1];f.n=(f.n||0)+1;for(let i=-1;i<ph-1;i++)aim(f.x+d*50,f.y-(f.type==='heli'?40:80),4+ph*.6+i*.7);
    if(mi===1||mi===3)g.bad.push({x:f.x,y:f.y-110,vx:(g.x-f.x)/55,vy:-8,fall:true});
    if(mi===2)for(let i=0;i<6;i++)g.bad.push({x:f.x+d*40,y:f.y-60,vx:d*(3+i*.8),vy:(i-3)*.25});
    if(ph>1){g.bad.push({x:g.x+Math.random()*160-80,y:-10,vx:0,vy:2,fall:true});if(f.n%4===0){const t=mi===0||mi===3?'para':'run',o=foe(t,g.cam+100+Math.random()*500,2,t==='para'?-20:FLOOR);g.foes.splice(g.foes.length-1,0,o)}}}}
  if(f.cd<=0&&f.type!=='jet'&&!f.boss){f.shot=16;f.cd=f.boss?55:110;if(f.type==='gren')g.bad.push({x:f.x,y:f.y-90,vx:(g.x-f.x)/60,vy:-9,fall:true});else if(f.boss){for(let i=0;i<3;i++)aim(f.x+d*40,f.y-(f.type==='heli'?30:80),4+i);if(Math.random()<.5)g.bad.push({x:g.x,y:-10,vx:0,vy:2,fall:true})}else aim(f.x+d*30,f.y-60,f.type==='gun'?7:4.5)}
  const[w]=size(f);if(f.type!=='heli'&&!low&&Math.abs(g.x-f.x)<w*.3&&g.y>f.y-60&&f.y>g.y-60)hurt()}
 for(const b of g.bad){if(b.fall)b.vy+=.22;b.x+=b.vx;b.y+=b.vy;if(Math.abs(b.x-g.x)<18&&b.y>g.y-(low?48:100)&&b.y<g.y){b.done=true;hurt(b.fall?1.5:1)}if(b.y>FLOOR){b.done=true;if(b.fall){boom(b.x,FLOOR,45);if(Math.abs(b.x-g.x)<55&&g.y>FLOOR-50)hurt(1.5)}}}
 if(!g.has&&Math.abs(g.x-g.item.x)<40){g.has=true;g.score+=500;say(MISSIONS[mi].label+' recovered');beep(900,.3,.08,'triangle')}
 g.shots=g.shots.filter(s=>!s.done&&s.y>-20&&s.x>g.cam-30&&s.x<g.cam+830);g.bad=g.bad.filter(b=>!b.done&&b.x>g.cam-40&&b.y>-40);g.fx=g.fx.filter(f=>--f.t>0)}
function sprite(n,x,y,h,flip,tilt=0){const i=art(n);if(!i.width)return;const w=h*i.width/i.height;X.save();X.translate(x,y);if(flip)X.scale(-1,1);X.rotate(tilt);X.drawImage(i,-w/2,-h,w,h);X.restore()}
const box=(x,y,w,h,c)=>{X.fillStyle=c;X.fillRect(x,y,w,h)},txt=(s,x,y,n,c='#fff')=>{X.font='900 '+n+'px ui-monospace,monospace';X.fillStyle='#000';X.fillText(s,x+2,y+2);X.fillStyle=c;X.fillText(s,x,y)},dot=(x,y,r,c)=>{X.fillStyle=c;X.beginPath();X.arc(x,y,r,0,7);X.fill()};
const warn=f=>{if(f.cd<22&&g.t%8<5)txt('!',f.x-6,f.y-200,34,'#ff3b2b')};
function tank(f){const x=f.x,y=f.y,d=f.dir;box(x-105,y-38,210,38,'#20241a');for(let i=0;i<6;i++){dot(x-85+i*34,y-18,15,'#555c46');dot(x-85+i*34,y-18,6,'#1a1d14')}box(x-95,y-78,190,42,'#56643a');box(x-95,y-78,190,7,'#7d8c52');box(x-45,y-122,95,46,'#4a5732');box(x-45,y-122,95,7,'#77854f');box(d<0?x-140:x+45,y-106,95,14,'#2b3320');box(d<0?x-146:x+134,y-110,12,22,'#14170e');box(x-20,y-136,34,14,'#333d24');box(x+22,y-106,14,14,f.ph>2?'#ff5a2b':'#c9a63a');warn(f)}
function crane(f){const x=f.x,y=f.y,d=f.dir,sw=Math.sin(g.t/30)*26;box(x-70,y-34,140,34,'#3a3330');for(let i=0;i<7;i++)box(x-70+i*20,y-34,10,8,'#d9a62e');box(x-22,y-170,44,138,'#6d5a3c');for(let i=0;i<5;i++)box(x-22,y-160+i*26,44,5,'#2e2619');box(d<0?x-130:x,y-182,130,18,'#d9a62e');const hx=x+d*112+sw;box(hx-2,y-164,4,50,'#bbb');box(hx-18,y-114,36,28,'#8a4a22');box(x-34,y-118,68,44,'#2b2f36');dot(x,y-96,f.ph>2?18+Math.sin(g.t/6)*3:11,f.ph>2?'#6fe6ff':'#ff5a2b');warn(f)}
function draw(){if(state==='story'){const b=IMG['bg'+mi];box(0,0,800,450,'#111');if(b.width){X.drawImage(b,0,b.height*.3,b.width,b.width*9/16,0,0,800,450)}box(0,0,800,450,'#0005');walk=Math.min(walk+4,200);pose(walk<200?'run'+((walk/24|0)%4):'idle',walk-40,300,false,190);if(g.confront){const v=['heli','jeep','gen','veyron'][mi];sprite(v,800-walk*.9,300,mi===0?120:190,v!=='gen'&&v!=='jeep'?true:true)}return}
 const c=g.cam,bg=IMG['bg'+mi],W=253;box(0,0,800,450,'#111');
 if(bg.width)for(let i=Math.floor(c*.4/W);i*W-c*.4<800;i++){const x=i*W-c*.4;X.save();if(i&1){X.translate(x+W,0);X.scale(-1,1);X.drawImage(bg,0,0,W+1,450)}else X.drawImage(bg,x,0,W+1,450);X.restore()}
 box(0,0,800,450,'#0003');box(0,FLOOR,800,50,['#4a3a1e','#b08a4c','#2e2a2a','#2b3440'][mi]);box(0,FLOOR,800,6,['#6e8a35','#d8b56c','#8a4a22','#5d6d80'][mi]);for(let x=-(c%60);x<800;x+=60)box(x,FLOOR+20,24,6,'#0004');
 X.save();X.translate(-c,0);if(g.term){sprite('radio',g.term.x,FLOOR+2,80);txt('HACK',g.term.x-20,FLOOR-92,15,g.t%30<20?'#6fe6ff':'#fff')}
 if(mi===3&&c<END/6)for(const lx of[c+200,c+600]){X.fillStyle='#fff6b018';X.beginPath();X.moveTo(lx,0);const e=lx+Math.sin(g.t/60+lx)*170;X.lineTo(e-60,FLOOR);X.lineTo(e+60,FLOOR);X.fill()}
 for(const x of[360,1300,2250,3150])sprite('bags',x,FLOOR+4,48);
 for(const d of g.drops)if(!d.done&&d.x<c+860){dot(d.x,(d.y===undefined?FLOOR:d.y)-24,26+Math.sin(g.t/8)*3,'#ffd34d33');const dy=d.y===undefined?FLOOR:d.y;if(dy<FLOOR)sprite('para',d.x,dy-30,70);sprite(d.n,d.x,dy-6+Math.sin(g.t/14)*3,42)}
 for(const f of g.crates)if(!f.dead)sprite('crate',f.x,FLOOR,70);
 if(!g.has){sprite(MISSIONS[mi].item,g.item.x,FLOOR-8+Math.sin(g.t/12)*4,60);txt('TAKE',g.item.x-22,FLOOR-80,16,'#ffd34d')}
 for(const k of g.corpses){const m=k.t>(k.v?60:34),n=(k.v?'v_':'e_')+(m?(k.v?'stagger':'hit'):'down'),i=IMG[n];if(i.height){sprite(n,k.x,k.y+2,i.height*(k.v?.6:.47),k.dir<0)}if(state==='play')k.t--}g.corpses=g.corpses.filter(k=>k.t>0);
 for(const f of g.foes){if(f.dead||f.x>c+950)continue;if(f.flash>0)f.flash--;if(f.shot>0)f.shot--;if(f.taunt>0)f.taunt--;
  if(soldier(f)||f.type==='veyron'){const v=f.type==='veyron',n=v?'v_'+(f.flash?'stagger':f.taunt?'taunt':f.shot?'fire':f.cd<22?'reload':'idle'):'e_'+(f.flash?'hit':f.type==='gren'?'gren':f.type==='kneel'?(f.shot||f.cd>30?'shoot':'reload'):f.shot?'shoot':'run'),i=IMG[n];
   if(i.height){const bob=n==='e_run'?Math.abs(Math.sin(f.x/10))*5:0;sprite(n,f.x,f.y+2-bob,i.height*(v?.6:.47),f.dir<0,n==='e_run'?Math.sin(f.x/10)*.05:0);continue}}
  if(f.boss&&(f.type==='jeep'||f.type==='gen')){(f.type==='jeep'?tank:crane)(f);continue}const[,h]=size(f),walk=(f.type==='run'||f.type==='para'&&f.y>=FLOOR)?Math.abs(Math.sin(f.x/10))*4:0;
  sprite(f.type==='para'&&f.y>=FLOOR?'run':f.type,f.x,f.y-walk,f.type==='para'&&f.y>=FLOOR?105:h,f.type!=='barrel'&&f.dir<0)}
 const run=(key.left||key.right)&&g.y>=FLOOR,low=key.down&&g.y>=FLOOR;
 if(g.dying||g.knock||g.safe%10<6){const p=g.dying?(g.dying>52?'fall':g.dying>30&&hero===2?'kneel':'down'):g.knock?'fall':g.y<FLOOR?'jump':g.rl&&!run?'r'+Math.min(3,(1-g.rl/(AMMO[g.weapon][2]*60))*4|0):low?'crouch':key.up?'up':run?'run'+((g.t/6|0)%4):'idle';pose(p,g.x,g.y+2,g.face<0)}
 for(const s of g.shots){if(s.bomb)dot(s.x,s.y,7,'#243d18');else if(s.flame){dot(s.x,s.y,14-s.life/2,'#ff7a1acc');dot(s.x,s.y,6,'#ffe45c')}else if(s.rocket){dot(s.x,s.y,7,'#6b7a3a');dot(s.x-s.vx,s.y-s.vy,6,'#ff8a1a')}else{dot(s.x,s.y,4,'#ffd34d');dot(s.x-s.vx*.6,s.y-s.vy*.6,2,'#ff8a1a')}}
 for(const b of g.bad){if(b.fall){sprite('bomb',b.x,b.y+10,22);if(b.y<FLOOR-60&&g.t%12<8)box(b.x-20,FLOOR+2,40,5,'#ff2b2b')}else dot(b.x,b.y,5,'#ff5533')}
 for(const f of g.fx)sprite('boom',f.x,f.y+f.r*(1-f.t/28),f.r*2*(1-f.t/28),false);X.restore();
 box(8,8,64,64,'#d9a62e');box(11,11,58,58,'#1c2412');const i=IMG['hero'+hero];if(i.width)X.drawImage(i,i.width*.3,0,i.width*.42,i.width*.42,11,11,58,58);
 txt(HEROES[hero][0]+' · '+WEAPONS[g.weapon][0],80,24,14);const wi=IMG['w_'+g.weapon]||IMG.w_hmg;if(wi.width&&g.weapon!=='rifle'&&g.weapon!=='smg')X.drawImage(wi,292,48,34,34*wi.height/wi.width);box(80,31,204,18,'#d9a62e');box(82,33,200,14,'#300');box(82,33,g.hp*2,14,g.hp>35?'#4cd137':'#ff4b2b');for(let x=102;x<282;x+=20)box(x,33,2,14,'#0007');
 txt((g.rl?'RELOADING':'AMMO '+g.mag+'/'+(g.res===Infinity?'∞':g.res||'EMPTY'))+'  BOMB '+g.bombs+'  SCORE '+g.score,80,68,15,'#ffd34d');if(g.rl){box(g.x-g.cam-30,g.y-138,60,7,'#000');box(g.x-g.cam-29,g.y-137,58*(1-g.rl/(AMMO[g.weapon][2]*60)),5,'#ffd34d')}box(310,8,46,46,'#000a');if(g.has)sprite(MISSIONS[mi].item,333,50,38);txt(g.has?MISSIONS[mi].label:'FIND: '+MISSIONS[mi].label,364,36,13);
 if(g.mt){box(150,88,500,30,'#000b');txt(g.msg,170,109,15)}
 const b=g.foes[g.foes.length-1];if(seen(b)){txt('BOSS',150,436,16,'#ff6b5b');box(200,422,404,18,'#000');box(202,424,400*Math.max(0,b.hp)/b.max,14,'#ff3b2b')}
 if(g.t<120)txt('MISSION '+(mi+1)+': '+MISSIONS[mi].name.toUpperCase(),190,200,26,'#ffd34d')}
let prev=0,acc=0;function loop(t){requestAnimationFrame(loop);acc+=prev?Math.min(t-prev,100):0;prev=t;if(matchMedia('(orientation:portrait) and (pointer:coarse)').matches){acc=0;if(state==='play')show('paused')}while(acc>=1000/60){acc-=1000/60;step()}draw()}
function begin(score=0,story=true,from=90){const go=()=>{reset(score,from);show('play')};if(story)tell(MISSIONS[mi].intro,go);else go()}
function menu(){$('missions').innerHTML='';MISSIONS.forEach((m,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+m.name;b.disabled=i>unlocked;b.className=i===mi?'on':'';b.onclick=()=>{mi=i;reset();menu()};$('missions').append(b)});
 [...$('heroes').children].forEach((b,i)=>b.className=i===hero?'on':'');[...$('diffs').children].forEach(b=>b.className=b.textContent.toLowerCase()===diff?'on':'');document.querySelectorAll('[data-m]').forEach(b=>b.textContent=music?'MUSIC ON':'MUSIC OFF')}
HEROES.forEach(([n,w],i)=>{const b=document.createElement('button');b.innerHTML='<img alt="" src="assets/hero'+i+'.webp">'+n+'<br><small>'+w+'</small>';b.onclick=()=>{hero=i;menu()};$('heroes').append(b)});
for(const k in DIFF){const b=document.createElement('button');b.textContent=k.toUpperCase();b.onclick=()=>{diff=k;menu()};$('diffs').append(b)}
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{music=!music;save('music',music?'on':'off');menu()});
const land=()=>{const r=document.documentElement;if(r.requestFullscreen&&!document.fullscreenElement&&matchMedia('(pointer:coarse)').matches)r.requestFullscreen().then(()=>screen.orientation.lock('landscape')).catch(()=>{})};
const fs=document.querySelector('[data-f]');if(!document.documentElement.requestFullscreen)fs.hidden=true;fs.onclick=()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().then(()=>screen.orientation.lock('landscape')).catch(()=>{})};
$('play').onclick=()=>{land();beep(440,.1,.01);begin()};$('next').onclick=turn;$('skip').onclick=()=>{clearInterval(typer);after()};
$('again').onclick=()=>{const won=g.won,cp=g.cp;mi=g.next;begin(won?g.carry:g.start,won,!won&&cp?cp:90)};$('retry').onclick=()=>begin(g.start,false);$('rl').onclick=reload;$('res').onclick=()=>show('play');$('pz').onclick=()=>show('paused');
document.querySelectorAll('[data-home]').forEach(b=>b.onclick=()=>{reset();show('menu');menu()});
document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key[k]=true};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>key[k]=false;b.oncontextmenu=e=>e.preventDefault()});
const MAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'jump',KeyZ:'jump',KeyK:'jump',KeyJ:'fire',KeyX:'fire',KeyE:'bomb',KeyG:'bomb',ShiftLeft:'bomb',ShiftRight:'bomb',KeyR:'reload'};
$('c').addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&state==='play')key.fire=true});addEventListener('pointerup',e=>{if(e.pointerType==='mouse')key.fire=false});
addEventListener('keydown',e=>{if(state==='play'&&MAP[e.code]){e.preventDefault();key[MAP[e.code]]=true;if(e.code==='KeyR')reload()}if(e.code==='Escape'||e.code==='KeyP'){if(state==='play')show('paused');else if(state==='paused')show('play')}});addEventListener('keyup',e=>{if(MAP[e.code])key[MAP[e.code]]=false});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b)b.blur()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')show('paused')});
reset();menu();requestAnimationFrame(loop);
