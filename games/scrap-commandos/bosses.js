'use strict';
// Boss attack cycles, infantry behaviour and telegraphed hazards. Times are in ticks (60 per second).
const Boss=(()=>{
const KEY={heli:['heli',140],jeep:['tank',185],gen:['mech',225],bug:['bug',128]},HIT={heli:[270,130],jeep:[280,150],gen:[210,200],bug:[90,125]};
const bullet=(x,y,v,k)=>{const a=Math.atan2(g.y-50-y,g.x-x);g.bad.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,k})};
const mark=(x,t,k)=>g.haz.push({x,t,max:t,k});
const near=(x,r)=>Math.abs(g.x-x)<r;
function soldier(f,d,far){
 if(f.type==='para'&&f.y<FLOOR){f.y=Math.min(FLOOR,f.y+1.4);return}
 if(f.melee>0)f.melee--;
 if(g.muz===5&&['hmg','shot','rpg'].includes(g.weapon)&&far<280&&!f.duck&&!f.calm&&Math.random()<.35){f.duck=36;f.calm=150;f.aim=0}
 if(f.calm>0)f.calm--;
 if(f.duck>0){f.duck--;if(f.duck>18)f.x-=d*1.8;return}
 if(far>280){f.aim=0;if(f.type!=='kneel')f.x+=d*(f.type==='gun'?.9:1.7);return}
 if(far<=65){f.x-=d*1.2;f.aim=0;if(far<48&&!f.melee&&Math.abs(g.y-f.y)<60){f.melee=70;f.shot=16;hurt()}return}
 if(far<90)return;
 if(f.aim>0){if(--f.aim===0){f.shot=16;const cover=g.crates.some(c=>!c.dead&&(c.x-g.x)*(c.x-f.x)<0);
   if(f.type==='gren'||cover)g.bad.push({x:f.x,y:f.y-90,vx:(g.x-f.x)/55,vy:-(55*.22/2)+(g.y-f.y+40)/55,fall:true});
   else{bullet(f.x+d*52,f.y-58,f.type==='gun'?6:4.5,f.type==='gun'?'rif':'orb');if(f.type==='gun')f.burst=2}}return}
 if(f.burst>0&&g.t%9===0){f.burst--;f.shot=12;bullet(f.x+d*52,f.y-58,6,'rif')}
 if(f.cd<=0){f.cd=110;f.aim=15}}
function tick(f,d){
 const k=KEY[f.type][0],low=f.hp<f.max/3,far=Math.abs(g.x-f.x),r=DIFF[diff].rate;
 if(!f.dropped&&f.hp<=f.max/2){f.dropped=true;g.drops.push({x:g.cam+240,y:-30,n:'i_med'},{x:g.cam+430,y:-110,n:'i_ammo'});say('AIR DROP INCOMING!')}
 f.frame=k==='tank'&&f.hp<f.max/4||k==='heli'&&low?3:0;
 if(f.wait===undefined){f.wait=90;f.n=0}
 if(f.vent>0){f.vent--;f.frame=3;return}
 if(k==='heli')f.x=Math.max(g.cam+160,Math.min(g.cam+660,f.x+Math.max(-1.6,Math.min(1.6,g.x-d*220-f.x))));
 if(k==='bug'){
  if(f.rush>0){f.rush--;f.frame=2;f.x+=f.rd*5;if(near(f.x,55)&&g.y>FLOOR-70)hurt(1.3);f.x=Math.max(g.cam+60,Math.min(g.cam+750,f.x));return}
  if(far<90&&f.wait<50){f.rush=20;f.rd=d;f.wait=90;return}
  if(far>260)f.x+=d*1.4}
 else if(k!=='heli'&&near(f.x,70)&&g.y>FLOOR-90)hurt();
 if(f.act){f.act.t++;if(ACT[f.act.n](f,d,f.act.t)){f.act=null;f.wait=Math.round((low?45:70)*r*(mi<3?1.6:1));
    if(k==='mech'&&f.n%2===0){f.vent=150;say('TITAN OVERHEAT: hit the glowing core!')}}return}
 if(--f.wait>0)return;
 const list={heli:['gun','rocket'],tank:['mortar','cannon','mortar','ramp'],mech:['flame','claw','crate'],bug:['pistol']}[k];
 f.act={n:list[f.n++%list.length],t:0}}
const ACT={
 gun(f,d,t){f.alert=t<20;if(t>=20){f.frame=1;if(t%8===4)bullet(f.x+d*125,f.y-18,5,'rif')}return t>=44},
 rocket(f,d,t){f.alert=t<36;if(t>=36){f.frame=2;if(t===36)bullet(f.x+d*65,f.y-20,3.2,'mis')}return t>=56},
 mortar(f,d,t){if(t===1)mark(g.x,70,'ring');if(t>50){f.frame=1}return t>=80},
 cannon(f,d,t){f.alert=t<24;if(t===24)bullet(f.x+d*128,f.y-84,5,'mis');return t>=40},
 ramp(f,d,t){f.frame=2;if(t===30&&g.foes.filter(o=>!o.dead&&!o.boss&&seen(o)).length<3){const o=foe('run',f.x+d*90,2);g.foes.splice(g.foes.length-1,0,o)}if(t%20===1)bullet(f.x+d*128,f.y-84,4.5,'orb');return t>=50},
 pistol(f,d,t){f.alert=t<18;if(t>=18){f.frame=1;if(t%10===8){const m=Sheets.muzzle('bug','smg','idle');bullet(f.x+d*m.dx,f.y-m.dy,5.5,'rif')}}return t>=38},
 flame(f,d,t){if(t===1)f.fd=d;f.alert=t<51;f.tele=t<51;f.jet=t>=51&&t<75;if(t>=51)f.frame=2;
   if(f.jet){const a=(g.x-f.x)*f.fd;if(a>100&&a<520&&g.y>FLOOR-55)hurt(1.2)}return t>=80},
 claw(f,d,t){if(t<54){f.frame=1;f.alert=true}else{f.alert=false;if(t===54){g.shake=12;if(near(f.x+d*110,48)&&g.y>FLOOR-60)hurt(1.5);g.haz.push({x:f.x+d*130,k:'wave',vx:d*4.5,t:100,max:100})}}return t>=80},
 crate(f,d,t){if(t===1){const a=Math.min(g.x,f.x-120);mark(a,60,'arr');mark(a-170<g.cam+40?a+170:a-170,60,'arr')}return t>=85}};
const add=o=>{g.foes.push(o);return o};
function reinforce(){for(const f of g.foes){if(!f.boss||f.dead||f.sent||f.hp>f.max/2||!seen(f))continue;f.sent=true;
  ['run','kneel','gren','run'].forEach((t,i)=>add(foe(t,g.cam+650+i*55,2)));[0,1].forEach(i=>add(foe('para',g.cam+340+i*170,2,-20-i*60)));say('ENEMY REINFORCEMENTS!');beep(500,.4,.08,'sawtooth')}}
function allies(){reinforce();const bug=g.foes.find(f=>f.type==='bug'&&f.boss&&!f.dead);
 if(bug&&!g.allies&&bug.hp<=bug.max*.8){g.allies=[0,1,2,3].filter(h=>h!==hero).map((h,i)=>({h,x:g.cam-40-i*50,t:i*13,dir:1,fire:0}));
  const u=add(foe('usman',g.cam+760,220));u.boss=true;u.cd=60;say('4 v 2: the team is here, and Usman is back!');beep(700,.4,.08,'triangle')}
 for(const f of g.foes)if(f.type==='usman'&&f.boss&&!f.dead&&g.allies)f.x=Math.max(g.cam+60,Math.min(g.cam+760,f.x));
 for(const[i,a]of(g.allies||[]).entries()){const to=g.cam+60+i*65;a.moving=a.x<to;if(a.moving)a.x+=4;if(a.fire)a.fire--;a.t++;
  let t,best=1e9;for(const f of g.foes){const n=Math.abs(f.x-a.x);if(seen(f)&&f.type!=='barrel'&&f.y>0&&n<best){t=f;best=n}}
  if(!t||a.x<g.cam)continue;a.dir=t.x<a.x?-1:1;
  if(a.t%36<19&&a.t%36%9===0){const m=Sheets.muzzle(a.h,HEROES[a.h][5],'idle'),x=a.x+a.dir*m.dx,y=FLOOR-m.dy,an=Math.atan2(t.y-size(t)[1]*.5-y,t.x-x);a.fire=6;g.shots.push({x,y,vx:Math.cos(an)*12,vy:Math.sin(an)*12,p:2,life:999,skin:HEROES[a.h][5]});if(a.t%36===0)beep(200,.04,.02)}}}
function hazards(){for(const h of g.haz){h.t--;if(h.k==='wave'){h.x+=h.vx;if(near(h.x,20)&&g.y>FLOOR-28)hurt()}else if(h.t===0){boom(h.x,FLOOR-10,42);if(near(h.x,50)&&g.y>FLOOR-60)hurt(1.5)}}g.haz=g.haz.filter(h=>h.t>0)}
const pic=(n,x,y,w,h,flip)=>{const i=art(n);if(!i.width)return;h=h||w*i.height/i.width;X.save();X.translate(x,y);if(flip)X.scale(-1,1);X.drawImage(i,-w/2,-h/2,w,h);X.restore()};
function under(){const me=hero;for(const a of g.allies||[]){hero=a.h;Sheets.draw(X,a.h,HEROES[a.h][5],a.moving?'run':a.fire?'fire':'idle',a.x-(a.fire>3?a.dir*3:0),FLOOR+2,a.dir<0);if(a.fire){const m=Sheets.muzzle(a.h,HEROES[a.h][5],'idle');Vfx.flash(a.x+a.dir*m.dx,FLOOR-m.dy,HEROES[a.h][5],a.dir<0?Math.PI:0)}}hero=me;
for(const h of g.haz){if(h.k==='wave'){pic('b_fire',h.x,FLOOR-10,48,22,h.vx<0);continue}
  if(g.t%12<9)pic(h.k==='ring'?'b_ring':'b_arr',h.x,h.k==='ring'?FLOOR:FLOOR-34,100);
  if(h.t<24){const y=FLOOR-12-h.t*14;if(h.k==='arr')sprite('crate',h.x,y+20,55);else sprite('bomb',h.x,y+20,34)}}}
function draw(f){const[k,H]=KEY[f.type],flip=g.x>f.x;
 if(f.tele){const d=f.fd;for(let i=0;i<3;i++)pic('b_strip',f.x+d*(170+i*135),FLOOR+3,135,18)}
 if(k==='bug')Sheets.draw(X,'bug','smg',f.vent?'hit':f.rush?(f.rush>10?'dash':'slash'):f.frame===1?'fire':Math.abs(g.x-f.x)>260?'run':'idle',f.x,f.y+2,f.x>g.x,128);else sprite('bs_'+k+(f.frame||0),f.x,f.y+2,H,flip);
 if(f.jet){const d=f.fd;pic('b_fire',f.x+d*320,FLOOR-40,400,44,d<0)}
 if((f.alert||f.tele)&&g.t%10<7)pic('b_exc',f.x,f.y-H-14,16)}
function bug(u){g.bug=true;const o=foe('bug',Math.min(u.x+130,g.cam+720),420);o.boss=true;o.y=FLOOR;g.foes.push(o);key={};tell([['Commander Bug','Stand aside, Usman. TITAN answers to me alone.','assets/bug.webp','bug'],[HEROES[hero][0],'Then we take it from you. Together.']],()=>show('play'))}
return{allies,soldier,tick,hazards,under,draw,bug,has:f=>f.boss&&!!KEY[f.type],size:f=>HIT[f.type],pic}})();
