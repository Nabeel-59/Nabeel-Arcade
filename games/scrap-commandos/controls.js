'use strict';
/* PC key bindings and touch button layout, saved on this device. */
(()=>{
const ACT={left:['Move left','KeyA','ArrowLeft'],right:['Move right','KeyD','ArrowRight'],up:['Aim up','KeyW','ArrowUp'],down:['Crouch','KeyS','ArrowDown'],jump:['Jump','Space','KeyZ','KeyK'],fire:['Shoot / knife','KeyJ','KeyX'],reload:['Reload','KeyR'],bomb:['Grenade / interact','KeyE','KeyG','ShiftLeft','ShiftRight']};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('four.'+k))||d}catch(e){return d}},set=(k,v)=>{try{localStorage.setItem('four.'+k,JSON.stringify(v))}catch(e){}};
const defaults=()=>Object.fromEntries(Object.entries(ACT).map(([k,v])=>[k,v.slice(1)]));
let bind={...defaults(),...get('keys',{})},layout=get('touch2',{pos:{},size:1,alpha:.55}),waiting=null,editing=false,drag=null;
const apply=()=>{MAP={};for(const a in bind)for(const c of bind[a])MAP[c]=a};
const css=document.createElement('style');
css.textContent='.ov{position:fixed;inset:0;z-index:50;background:#0a0d07f5;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:6px;padding:10px;overflow:auto}.ov .grid{display:grid;grid-template-columns:auto auto;gap:4px 14px;align-items:center}#bar{position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:60;background:#0a0d07ee;border:2px solid #d9b45a;border-radius:8px;padding:8px;display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center;width:min(92vw,520px);font-size:13px}';
document.head.append(css);
const el=(t,p,text,fn)=>{const e=document.createElement(t);if(text)e.textContent=text;if(fn)e.onclick=fn;p.append(e);return e};
const nice=c=>c.replace(/^Key|^Digit/,'').replace('Arrow','Arrow ');
let panel;
function keys(){if(panel)panel.remove();panel=el('div',document.body);panel.className='ov';el('h2',panel,'CONTROLS');const g=el('div',panel);g.className='grid';
 for(const a in ACT){el('span',g,ACT[a][0]);el('button',g,waiting===a?'Press a key…':bind[a].map(nice).join(' / ')||'Not set',()=>{waiting=a;keys()})}
 const r=el('div',panel);r.className='row';el('button',r,'Reset to defaults',()=>{bind=defaults();set('keys',bind);apply();keys()});el('button',r,'Align touch buttons',()=>{close();edit()});el('button',r,'Back',close).className='go'}
function close(){waiting=null;if(panel)panel.remove();panel=null}
addEventListener('keydown',e=>{if(!panel)return;e.preventDefault();e.stopImmediatePropagation();if(!waiting)return;if(e.code!=='Escape'){for(const a in bind)bind[a]=bind[a].filter(c=>c!==e.code);bind[waiting]=[e.code];set('keys',bind);apply()}waiting=null;keys()},true);
const buttons=()=>[...document.querySelectorAll('#hud [data-k], #rl')];
function place(){for(const b of buttons()){const id=b.dataset.k||b.id,p=layout.pos[id];b.style.opacity=layout.alpha;b.style.scale=layout.size;
 if(p)Object.assign(b.style,{position:'fixed',left:p[0]+'%',top:p[1]+'%',right:'auto',bottom:'auto',translate:'-50% -50%'});else for(const k of['position','left','top','right','bottom','translate'])b.style[k]=''}}
function edit(){editing=true;const hud=document.getElementById('hud'),was=hud.hidden;hud.hidden=false;hud.style.cssText='position:relative;z-index:55';
 const shade=el('div',document.body);shade.className='ov';shade.style.zIndex=1;hud.querySelectorAll('.pad').forEach(p=>p.style.zIndex=56);
 const bar=el('div',document.body);bar.id='bar';el('span',bar,'Drag the buttons');
 for(const[k,n,min,max]of[['size','Size',.7,1.5],['alpha','Opacity',.3,1]]){const l=el('label',bar,n+' '),i=el('input',l);Object.assign(i,{type:'range',min,max,step:.05,value:layout[k]});i.oninput=()=>{layout[k]=+i.value;place()}}
 el('button',bar,'Reset layout',()=>{layout={pos:{},size:1,alpha:.55};place()});
 el('button',bar,'Save',()=>{set('touch2',layout);editing=false;bar.remove();shade.remove();hud.style.cssText='';hud.hidden=was}).className='go'}
document.addEventListener('pointerdown',e=>{const b=editing&&e.target.closest('#hud [data-k], #rl');if(!b)return;e.preventDefault();e.stopPropagation();drag=b},true);
addEventListener('pointermove',e=>{if(!drag)return;layout.pos[drag.dataset.k||drag.id]=[Math.max(4,Math.min(96,e.clientX/innerWidth*100)),Math.max(6,Math.min(94,e.clientY/innerHeight*100))];place()});
addEventListener('pointerup',()=>drag=null);
for(const q of['#menu .row:last-of-type','#paused']){const h=document.querySelector(q);if(h){const b=el('button',h,'CONTROLS',keys);b.type='button'}}
apply();place();
const o=document.getElementById('open');if(o){o.onclick=()=>o.remove();setTimeout(()=>o.remove(),7200)}
})();
