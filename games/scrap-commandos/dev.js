'use strict';
// Test panel: only appears when the address ends in ?dev
if(/[?&]dev\b/.test(location.search)){let god=false;
 const bar=document.createElement('div');bar.style.cssText='position:fixed;top:56px;right:6px;z-index:99;display:grid;grid-template-columns:auto auto;gap:3px';
 const add=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='font:700 10px monospace;padding:4px 6px;background:#222;color:#ffd34d;border:1px solid #ffd34d';b.onclick=()=>{b.blur();fn(b)};bar.append(b)};
 const boss=i=>{mi=i;reset();show('play');g.x=END-290;g.cam=END-560;g.foes=g.foes.filter(f=>f.boss);g.crates=[];g.drops=g.drops.filter(d=>d.x>END-300);g.zone=5;g.cp=END*2/3};
 [1,2,3,4].forEach(n=>add('BOSS '+n,()=>boss(n-1)));
 add('BUG + TEAM',()=>{boss(3);g.talked=true;g.x=END-100;g.cam=END-230;const u=g.foes[0];u.dead=true;Boss.bug(u)});
 add('GOD: OFF',b=>{god=!god;b.textContent='GOD: '+(god?'ON':'OFF')});
 setInterval(()=>{if(god&&g&&state==='play')g.hp=100},100);
 document.body.append(bar)}
