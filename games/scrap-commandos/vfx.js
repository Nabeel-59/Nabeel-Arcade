'use strict';
// Effects sheet (6 rows x 7) and the soldier sheet (faces left)
const Vfx=(()=>{const R=[[0,0,140,117,0],[142,0,230,154,0],[374,0,256,207,0],[632,0,272,37,0],[906,0,77,79,0],[985,0,73,74,0],[1060,0,152,140,0],[1214,0,179,142,0],[0,209,257,184,0],[259,209,297,222,0],[558,209,342,56,0],[902,209,109,112,0],[1013,209,109,110,0],[1124,209,207,189,0],[1333,209,163,140,0],[0,433,274,216,0],[276,433,249,207,0],[527,433,190,153,0],[719,433,114,115,0],[835,433,116,115,0],[953,433,208,199,0],[1163,433,116,108,0],[1281,433,132,145,0],[1415,433,178,175,0],[0,651,202,88,0],[204,651,59,61,0],[265,651,61,62,0],[328,651,137,133,0],[467,651,135,76,0],[604,651,218,163,0],[824,651,372,141,0],[1198,651,380,210,0],[0,863,300,175,0],[302,863,192,176,0],[496,863,152,207,0],[650,863,189,161,0],[841,863,388,99,0],[1231,863,329,224,0],[0,1089,296,246,0],[298,1089,249,234,0],[549,1089,245,231,0],[796,1089,243,225,0]],E=[[0,0,258,295,138],[260,0,290,284,106],[552,0,277,236,211],[831,0,395,281,266],[1228,0,361,296,290],[0,298,248,296,144],[250,298,358,223,131],[610,298,260,305,130],[872,298,267,293,122],[1141,298,426,302,299],[0,605,349,251,204],[351,605,398,308,245],[751,605,425,238,210],[1178,605,362,216,248],[0,915,332,230,235],[334,915,507,230,329],[843,915,349,230,259],[0,1147,407,237,185],[409,1147,271,290,133],[682,1147,376,290,310],[1060,1147,205,291,50],[1267,1147,251,286,134],[0,1440,216,269,139],[218,1440,323,243,128],[543,1440,362,236,196],[907,1440,322,228,226]],img=new Image(),men=new Image();img.src='assets/sprites/fx_sheet.webp';men.src='assets/sprites/soldiers_sheet.webp';
const ROW={rifle:0,hmg:1,shot:2,smg:3,dual:3,flame:4,rpg:5},list=[];
function pic(n,x,y,w,ang=0,left=false){const r=R[n];if(!img.width)return;const h=w*r[3]/r[2];X.save();X.translate(x,y);X.rotate(ang);X.drawImage(img,r[0],r[1],r[2],r[3],left?-w:-w/2,-h/2,w,h);X.restore()}
function flash(x,y,gun,ang){const r=ROW[gun]??0;if(r===4)return;const n=r===5?35:r*7+1,w=r===2?52:r===5?44:34,f=R[n];if(!img.width)return;X.save();X.translate(x,y);X.rotate(ang);X.drawImage(img,f[0],f[1],f[2],f[3],0,-w*f[3]/f[2]/2,w,w*f[3]/f[2]);X.restore()}
function bullet(s,gun){const r=ROW[gun]??0,a=Math.atan2(s.vy,s.vx);if(s.rocket)pic(36,s.x,s.y,52,a);else if(s.flame||r===4)pic(30,s.x,s.y,44,a);else pic(r===2?17:r*7+3,s.x,s.y,r===1?34:r===2?12:24,a)}
function explode(x,y,r){list.push({k:'boom',x,y,w:Math.max(40,r*2.2),t:g.t})}
function casing(x,y,dir,gun){const r=ROW[gun]??0;if(r>3)return;list.push({k:'case',n:r*7+4,x,y,vx:-dir*(1+Math.random()),vy:-3,t:g.t})}
function world(){if(g.muz>0){const d=g.face,a=key.up?-Math.PI/2+d*Math.PI/4:d>0?0:Math.PI,m=Sheets.muzzle(hero,g.weapon,g.duck?'crouch':key.up?'up':g.y<FLOOR?'jump':'idle');flash(g.x+d*m.dx,g.y-m.dy,g.weapon,a);if(g.muz===5&&g.ct!==g.t){g.ct=g.t;casing(g.x+d*(m.dx-14),g.y-m.dy-2,d,g.weapon)}}
 for(let i=list.length-1;i>=0;i--){const p=list[i],age=g.t-p.t;if(age<0||age>(p.k==='boom'?30:45)){list.splice(i,1);continue}
  if(p.k==='boom')pic(37+Math.min(4,age/6|0),p.x,p.y,p.w);else{const y=Math.min(GROUND_Y,p.y+p.vy*age+.2*age*age);pic(p.n,p.x+p.vx*age,y,9,y<GROUND_Y?age*.3:0)}}
 while(list.length>30)list.shift()}
function soldier(f,n,x,y){const r=E[n],i=men;if(!i.width)return;const k=112/E[0][3];X.save();X.translate(x,y);if(f.x<g.x)X.scale(-1,1);X.drawImage(i,r[0],r[1],r[2],r[3],-r[4]*k,-r[3]*k,r[2]*k,r[3]*k);X.restore()}
function enemy(f){const t=g.t/8|0;let n;
 if(f.type==='gun')n=f.flash?11:f.shot?9:f.aim?10:8;
 else if(f.type==='kneel')n=f.flash?18:f.shot?15:14;
 else{const near=Math.abs(g.x-f.x)<70;n=f.flash?5:near||f.melee>50?(t%2?24:23):f.type==='gren'&&f.shot?4:f.shot?3:f.duck>0?2:f.aim?3:t%2?1:0}
 soldier(f,n,f.x,f.y+2)}
return{pic,flash,bullet,explode,world,enemy,corpse:(k)=>soldier(k,k.t>34?5:6,k.x,k.y+2)}})();
