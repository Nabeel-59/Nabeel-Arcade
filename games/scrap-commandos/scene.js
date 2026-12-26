'use strict';
// Scrolling background, drifting particles, contact shadows and dust. Canvas is 800x450, feet stand at y=400.
const Scene=(()=>{
// Each mission is one open 21:9 strip, 450 high. Every second copy is mirrored, so the joins never show.
const cache={},puffs=[];
let last={t:0,x:0,y:400};
function strip(img,m){if(cache[m])return cache[m];const h=450,w=Math.round(h*img.width/img.height),c=document.createElement('canvas');c.width=w*2;c.height=h;
 const x=c.getContext('2d');x.drawImage(img,0,0,w,h);x.translate(w*2,0);x.scale(-1,1);x.drawImage(img,0,0,w,h);return cache[m]=c}
const rnd=n=>{const v=Math.sin(n*91.7)*43758.5;return v-Math.floor(v)};
function oval(X,x,y,rx,ry,col){X.fillStyle=col;X.beginPath();X.ellipse(x,y,rx,ry,0,0,7);X.fill()}
function glow(X,x,y,r,col,a){const g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(1,'rgba('+col+',0)');X.fillStyle=g;X.fillRect(x-r,y-r,r*2,r*2)}
// n drifting particles: vx, vy in pixels per tick
function drift(X,n,t,vx,vy,col,w,h,top=0,span=450){X.fillStyle=col;for(let i=0;i<n;i++){const s=.6+rnd(i+7),x=((rnd(i)*840+t*vx*s)%840+840)%840-20,y=top+((rnd(i+3)*span+t*vy*s)%span+span)%span;X.fillRect(x+Math.sin(t/30+i)*6,y,w*s,h*s)}}
function ground(X,m,g,c){const dt=g.t-last.t,dx=g.x-last.x;
 if(dt<0||dt>30||Math.abs(dx)>60){puffs.length=0;last={t:g.t,x:g.x,y:g.y}}
 else if(dt){const land=last.y<FLOOR-1&&g.y>=FLOOR,run=g.y>=FLOOR&&Math.abs(dx)>1&&g.t%7<dt;
  if(land||run)for(let i=0;i<(land?10:2);i++)puffs.push({x:g.x+(land?(rnd(g.t+i)-.5)*44:-Math.sign(dx)*12),y:FLOOR-2,vx:land?(rnd(i+g.t)-.5)*2:-Math.sign(dx)*rnd(g.t+i),vy:-rnd(i*3+g.t),life:22});
  for(const p of puffs){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}while(puffs.length&&puffs[0].life<=0)puffs.shift();last={t:g.t,x:g.x,y:g.y}}
 const shadow=(x,y,r)=>{const k=Math.max(.35,1-(FLOOR-Math.min(FLOOR,y||FLOOR))/260);oval(X,x-c,FLOOR+2,r*k,r*.22*k,'rgba(0,0,0,0.35)')};
 shadow(g.x,g.y,28);for(const f of g.foes||[])if(!f.dead)shadow(f.x,f.y,f.w?80:28);for(const o of g.crates||[])if(!o.done)shadow(o.x,o.y,26);
 for(const p of puffs)if(p.life>0)if(m===2){X.fillStyle='#ffc04a';X.fillRect(p.x-c,p.y,3,2)}else oval(X,p.x-c,p.y,3+(22-p.life)/4,2+(22-p.life)/6,['rgba(92,64,38,','rgba(226,190,130,','','rgba(150,140,135,'][m]+p.life/34+')')}
return{draw(X,img,m,g){if(!img||!img.width)return;const c=g.cam,bg=strip(img,m),bgWidth=bg.width,bgX=-Math.round(c%bgWidth);
 X.drawImage(bg,bgX,0);X.drawImage(bg,bgX+bgWidth,0);
 const t=g.t;if(m===0)drift(X,9,t,-.5,.8,'#b9a53c',6,3);else if(m===1)drift(X,60,t,-4.5,.25,'#f3d9a399',7,1.5,90,360);else drift(X,35,t,-.6,-.9,m===2?'#ffc04a':'#ff8a2a',2.5,2.5);ground(X,m,g,c)}}
})();
