'use strict';
// Layered background, ambient effects, contact shadows and dust. Canvas is 800x450, feet stand at y=400.
const Scene=(()=>{
// per mission: painted foot line, sky split, ground split (fractions of image height)
const CFG=[[.87,.22,.815],[.855,.2,.8],[.87,.2,.81],[.85,.2,.775]],cache={},puffs=[];
let last={t:0,x:0,y:400};
function band(img,w,h,top,bot,fade){const c=document.createElement('canvas'),y0=Math.max(0,top-fade);c.width=w*2;c.height=bot-y0;const x=c.getContext('2d');
 x.drawImage(img,0,-y0,w,h);x.save();x.translate(w*2,0);x.scale(-1,1);x.drawImage(img,0,-y0,w,h);x.restore();
 if(top){const g=x.createLinearGradient(0,0,0,fade);g.addColorStop(0,'#0000');g.addColorStop(1,'#000');x.globalCompositeOperation='destination-in';x.fillStyle=g;x.fillRect(0,0,w*2,c.height)}
 return{c,y:y0}}
function layers(img,m){if(cache[m])return cache[m];const[f,a,b]=CFG[m],h=Math.round(400/f),w=Math.round(h*img.width/img.height),s=Math.round(a*h),q=Math.round(b*h);
 return cache[m]={w,h,a,list:[[band(img,w,h,0,s+4,0),.15],[band(img,w,h,s,q+4,34),.55],[band(img,w,h,q,450,16),1]]}}
const rnd=n=>{const v=Math.sin(n*91.7)*43758.5;return v-Math.floor(v)};
function oval(X,x,y,rx,ry,col){X.fillStyle=col;X.beginPath();X.ellipse(x,y,rx,ry,0,0,7);X.fill()}
function glow(X,x,y,r,col,a){const g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(1,'rgba('+col+',0)');X.fillStyle=g;X.fillRect(x-r,y-r,r*2,r*2)}
// call fn at a point of the painting, in every visible (mirrored) copy, moving with its layer
function at(L,c,u,v,fn){const f=v<L.a?.15:.55;for(let k=Math.floor(c*f/L.w)-1;k*L.w-c*f<900;k++){const x=k*L.w+(k&1?1-u:u)*L.w-c*f;if(x>-150&&x<950)fn(x,v*L.h)}}
function smoke(X,x,y,t,col,seed){for(let i=0;i<6;i++){const p=(t/260+i/6+seed)%1;oval(X,x+p*34+Math.sin(p*9+i)*5,y-p*80,4+p*15,4+p*11,'rgba('+col+','+.3*(1-p)+')')}}
// n drifting particles: vx, vy in pixels per tick
function drift(X,n,t,vx,vy,col,w,h,top=0,span=450){X.fillStyle=col;for(let i=0;i<n;i++){const s=.6+rnd(i+7),x=((rnd(i)*840+t*vx*s)%840+840)%840-20,y=top+((rnd(i+3)*span+t*vy*s)%span+span)%span;X.fillRect(x+Math.sin(t/30+i)*6,y,w*s,h*s)}}
const AMBIENT=[
(X,L,c,t)=>{for(let i=0;i<5;i++)oval(X,((i*230+t*.25-c*.3)%1150+1150)%1150-170,245+i%3*28,130,13,'#cfe0d81c');
 X.save();X.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const x=150+i*260+Math.sin(t/110+i*2)*30;X.fillStyle='#fff2b00d';X.beginPath();X.moveTo(x,0);X.lineTo(x+40,0);X.lineTo(x-70,390);X.lineTo(x-160,390);X.fill()}X.restore();
 for(const[u,v]of[[.24,.72],[.58,.73]])at(L,c,u,v,(x,y)=>{for(let i=0;i<6;i++){X.fillStyle='#dff6ff55';X.fillRect(x+Math.sin(t/20+i*2)*28-6,y-18+i*7,9+i%3*4,1.5)}});
 at(L,c,.64,.13,(x,y)=>smoke(X,x,y,t,'70,60,60',0));drift(X,9,t,-.5,.8,'#b9a53c',6,3)},
(X,L,c,t)=>{const sh=L.list[1][0],off=c*.55%sh.c.width;for(let y=150;y<205;y+=3)for(const d of[0,sh.c.width])X.drawImage(sh.c,0,y-sh.y,sh.c.width,3,d-off+Math.sin(t/9+y/7)*1.4,y,sh.c.width,3);
 for(const[u,v]of[[.39,.38],[.6,.37],[.83,.37]])at(L,c,u,v,(x,y)=>smoke(X,x,y,t,'110,100,90',u));drift(X,70,t,-4.5,.25,'#f3d9a399',7,1.5,90,360);drift(X,14,t,-7,.4,'#fff0c466',18,1.5,250,190)},
(X,L,c,t)=>{X.save();X.globalCompositeOperation='lighter';for(const[u,v]of[[.285,.62],[.345,.64],[.74,.58]])at(L,c,u,v,(x,y)=>{glow(X,x,y,80,'255,130,20',.22+.1*Math.sin(t/14+u*20));for(let i=0;i<9;i++){const p=(t/90+rnd(i+u*9))%1;X.fillStyle='rgba(255,'+(200-p*120|0)+',60,'+(1-p)+')';X.fillRect(x+(rnd(i)-.5)*60+Math.sin(p*8+i)*8,y-p*120,2.5,2.5)}});
 for(const u of[.046,.27,.437,.62,.77,.96])at(L,c,u,.175,(x,y)=>glow(X,x,y,34,'255,220,140',rnd((t/5|0)+u*50)>.92?.05:.28));X.restore();
 for(const[u,v,d]of[[.53,.43,1],[.49,.66,-1]])at(L,c,u,v,(x,y)=>{for(let i=0;i<6;i++){const p=(t/70+i/6+u)%1;oval(X,x+d*p*60,y-p*p*24,3+p*13,3+p*9,'rgba(230,230,230,'+.35*(1-p)+')')}})},
(X,L,c,t)=>{X.save();X.globalCompositeOperation='lighter';for(const[u,v,base]of[[.1,.22,.7],[.455,.29,-.7],[.64,.17,.5],[.76,.33,1.9]])at(L,c,u,v,(x,y)=>{const a=-1.57+base+Math.sin(t/130+u*9)*.35;X.fillStyle='#ffe9a81c';X.beginPath();X.moveTo(x,y);X.lineTo(x+Math.cos(a-.07)*330,y+Math.sin(a-.07)*330);X.lineTo(x+Math.cos(a+.07)*330,y+Math.sin(a+.07)*330);X.fill()});
 for(const[u,v]of[[.035,.19],[.47,.17],[.552,.065]])at(L,c,u,v,(x,y)=>{if(t%60<28){glow(X,x,y,16,'255,30,20',.8);oval(X,x,y,2.5,2.5,'#ff5040')}});X.restore();
 for(const u of[.38,.67])at(L,c,u,.25,(x,y)=>smoke(X,x,y,t,'40,30,35',u));drift(X,40,t,-.7,-.9,'#ff8a2a',2.5,2.5)}];
function ground(X,m,g,c){const dt=g.t-last.t,dx=g.x-last.x;
 if(dt<0||dt>30||Math.abs(dx)>60){puffs.length=0;last={t:g.t,x:g.x,y:g.y}}
 else if(dt){const land=last.y<FLOOR-1&&g.y>=FLOOR,run=g.y>=FLOOR&&Math.abs(dx)>1&&g.t%7<dt;
  if(land||run)for(let i=0;i<(land?10:2);i++)puffs.push({x:g.x+(land?(rnd(g.t+i)-.5)*44:-Math.sign(dx)*12),y:FLOOR-2,vx:land?(rnd(i+g.t)-.5)*2:-Math.sign(dx)*rnd(g.t+i),vy:-rnd(i*3+g.t),life:22});
  for(const p of puffs){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}while(puffs.length&&puffs[0].life<=0)puffs.shift();last={t:g.t,x:g.x,y:g.y}}
 const shadow=(x,y,r)=>{const k=Math.max(.35,1-(FLOOR-Math.min(FLOOR,y||FLOOR))/260);oval(X,x-c,FLOOR+2,r*k,r*.22*k,'rgba(0,0,0,'+.42*k+')')};
 shadow(g.x,g.y,28);for(const f of g.foes||[])if(!f.dead)shadow(f.x,f.y,f.w?80:28);for(const o of g.crates||[])if(!o.done)shadow(o.x,o.y,26);
 for(const p of puffs)if(p.life>0)if(m===2){X.fillStyle='#ffc04a';X.fillRect(p.x-c,p.y,3,2)}else oval(X,p.x-c,p.y,3+(22-p.life)/4,2+(22-p.life)/6,['rgba(92,64,38,','rgba(226,190,130,','','rgba(150,140,135,'][m]+p.life/34+')')}
return{draw(X,img,m,g){if(!img||!img.width)return;const c=g.cam,H=560,W=Math.round(H*img.width/img.height),top=400-Math.round(H*.86);
 X.drawImage(img,-Math.min(1,Math.max(0,c/(END-180)))*(W-800),top,W,H);
 if(m===3){// flat concrete courtyard with a curb edge, cut from the clear floor in the painting
  const x0=img.width*.45,sw=img.width*.49,y0=img.height*.87,sh=img.height-y0,dw=sw*H/img.height,dh=sh*H/img.height;
  for(let k=Math.floor(c/dw);k*dw-c<800;k++){X.save();X.translate(k*dw-c+(k&1?dw:0),0);if(k&1)X.scale(-1,1);X.drawImage(img,x0,y0,sw,sh,0,404,dw+1,dh);X.restore()}
  X.fillStyle='#b9b09c';X.fillRect(0,402,800,3);X.fillStyle='#0008';X.fillRect(0,405,800,3)}
 else{const sy=img.height*(400-top-8)/H,sh=img.height-sy,dh=sh*H/img.height;for(let k=Math.floor(c/W);k*W-c<800;k++){X.save();X.translate(k*W-c+(k&1?W:0),0);if(k&1)X.scale(-1,1);X.drawImage(img,0,sy,img.width,sh,0,392,W,dh);X.restore()}
 }
 const t=g.t;if(m===0)drift(X,9,t,-.5,.8,'#b9a53c',6,3);else if(m===1)drift(X,60,t,-4.5,.25,'#f3d9a399',7,1.5,90,360);else drift(X,35,t,-.6,-.9,m===2?'#ffc04a':'#ff8a2a',2.5,2.5);ground(X,m,g,c)}}
})();
