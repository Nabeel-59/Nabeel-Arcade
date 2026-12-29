'use strict';
/* Arcade main menu drawn over the menu artwork. Uses the game's own mission, hero, audio and control code. */
(()=>{
const menuEl=document.getElementById('menu'),css=document.createElement('style');
css.textContent=`#menu{padding:0;background:#000;justify-content:center}#menu>*:not(#mm){display:none!important}
#mm{position:relative;width:min(100vw,calc(100dvh * 16 / 9));aspect-ratio:16/9;background:url(assets/menu_bg.webp) center/cover;container-type:size}
#mm button{position:absolute;left:8.9%;width:19.4%;height:8.2%;min-height:0;padding:0;border-radius:.5cqw;border:.25cqw solid #2b2f33;background:linear-gradient(#8b9196,#565d64);color:#f2f2ee;font:900 4.2cqh/1 Impact,'Arial Black',sans-serif;letter-spacing:.06em;text-shadow:0 .4cqh 0 #000;box-shadow:inset 0 0 0 .2cqw #ffffff33,0 .6cqh 0 #000a;transition:transform .1s,filter .1s}
#mm button.sel{background:linear-gradient(#ffc24a,#b96a12);border-color:#ffe39a;color:#fff6d5;box-shadow:0 0 2.5cqw #ffb02e,inset 0 0 0 .2cqw #fff6;transform:scale(1.04)}
#mm button.sel::before,#mm button.sel::after{content:'▶';position:absolute;top:50%;translate:0 -50%;left:-14%;color:#ffb52e;font-size:4cqh}#mm button.sel::after{content:'◀';left:auto;right:-14%}
#mmo{position:fixed;inset:0;z-index:40;background:#080604e8;display:flex;align-items:center;justify-content:center;padding:10px}
#mmo .box{width:min(760px,100%);max-height:96dvh;overflow:auto;padding:14px;border:3px solid #d9a62e;border-radius:12px;background:#1a150e;text-align:center;font:14px/1.5 monospace;color:#f4ead0}
#mmo h2{color:#ffc93c;margin-bottom:8px}#mmo .cards{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}#mmo .cards button{flex:1 1 140px;max-width:180px;padding:8px}#mmo button{margin:3px}
#mmo .sel{background:#e0a92e;color:#1b1200;box-shadow:0 0 14px #ffb02e}#mmo img{display:block;margin:0 auto;height:clamp(60px,24vh,130px)}#mmo input[type=range]{width:min(260px,60vw);vertical-align:middle}`;
document.head.append(css);
const el=(t,p,text,fn)=>{const e=document.createElement(t);if(text)e.textContent=text;if(fn)e.onclick=fn;p.append(e);return e};
const sfx=n=>{try{Sound.play(n)}catch(e){}};
const stored=+load('hero',1);hero=stored>=0&&stored<4?stored:1;menu();reset();
const mm=el('div',menuEl);mm.id='mm';
let sel=0,over=null;
const paint=()=>items.forEach((b,i)=>b.classList.toggle('sel',i===sel));
function close(){if(over)over.remove();over=null}
function open(title,build){close();over=el('div',document.body);over.id='mmo';const box=el('div',over);box.className='box';el('h2',box,title);build(box);el('button',box,'BACK',()=>{sfx('ping');close()});const f=box.querySelector('.sel')||box.querySelector('button');if(f)f.focus()}
function start(){close();document.getElementById('play').click()}
function missions(){open('SELECT MISSION',box=>{const cards=el('div',box);cards.className='cards';
 MISSIONS.forEach((m,i)=>{const b=el('button',cards,'MISSION '+(i+1)+' — '+m.name+(i>unlocked?' 🔒':''),()=>{sfx('pickup');mi=i;menu();start()});b.disabled=i>unlocked;if(i===mi)b.className='sel'});
 const d=el('div',box,'Difficulty: ');for(const k in DIFF){const b=el('button',d,k.toUpperCase(),()=>{diff=k;sfx('ping');menu();missions()});if(k===diff)b.className='sel'}
 el('p',box,'Finish a mission to unlock the next one.')})}
const OUTFIT=['Red plaid jacket','Brown blazer and shalwar kameez','Dark jacket and maroon shirt','Sweater vest and tie'];
function heroes(){let pick=hero;open('SELECT HERO',box=>{const cards=el('div',box);cards.className='cards';
 const mark=()=>[...cards.children].forEach((c,i)=>c.classList.toggle('sel',i===pick));
 HEROES.forEach((h,i)=>{const b=el('button',cards,'',()=>{pick=i;sfx('ping');mark()});const img=el('img',b);img.src='assets/hero'+i+'.webp';img.alt='';el('div',b,h[0]);el('small',b,h[1]+' • '+OUTFIT[i])});mark();
 el('button',box,'SELECT',()=>{hero=pick;save('hero',pick);menu();reset();sfx('pickup');close()}).className='go'})}
function controls(){const b=[...document.querySelectorAll('#paused button')].find(x=>x.textContent==='CONTROLS');if(b)b.click()}
function audio(){open('AUDIO',box=>{
 const mute=[...menuEl.querySelectorAll('button')].find(x=>/MUTE/.test(x.textContent));
 if(mute){const b=el('button',box,mute.textContent,()=>{mute.click();b.textContent=mute.textContent})}
 for(const n of['SFX','MUSIC','DIALOGUE']){const src=menuEl.querySelector('input[data-v="'+n+'"]');if(!src)continue;const l=el('p',box,n+' volume '),r=el('input',l);Object.assign(r,{type:'range',min:0,max:1,step:.05,value:src.value});
  r.oninput=()=>{src.value=r.value;src.dispatchEvent(new Event('input'));if(n==='SFX')window.VOL=+r.value};r.onchange=()=>sfx('ping')}})}
function credits(){open('THE FOUR: OPERATION MAYHEM',box=>{for(const t of['Developed by Nabeel Studio (Muhammad Nabeel)','Story and design: the Valdoria storyline and Project TITAN, by Nabeel Studio','Heroes: Zubair, Nabeel, Zaka Ullah, Daniyal','Villains: Usman and Commander Bug'])el('p',box,t)})}
const exitArcade=()=>{if(/[?&]hub=1/.test(location.search))parent.postMessage({arcade:'exit-game'},'*');else location.href='../../'};
const items=[['PLAY',start],['MISSIONS',missions],['HEROES',heroes],['CONTROLS',controls],['AUDIO',audio],['CREDITS',credits],['EXIT ARCADE',exitArcade]].map(([name,fn],i)=>{
 const b=el('button',mm,name,()=>{sel=i;paint();sfx('pickup');fn()});b.type='button';b.style.top=(39.2+i*8.75)+'%';b.onpointerenter=()=>{if(sel!==i){sel=i;paint();sfx('ping')}};return b});
paint();
addEventListener('keydown',e=>{
 if(menuEl.hidden||document.querySelector('.ov'))return;                 // game running, or the controls panel owns the keys
 const intro=document.getElementById('open'),eat=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if(intro){eat();intro.remove();return}
 if(over){const list=[...over.querySelectorAll('button:not(:disabled),input')],i=list.indexOf(document.activeElement);
  if(e.code==='Escape'){eat();close()}
  else if(['ArrowDown','KeyS','ArrowUp','KeyW'].includes(e.code)){eat();const d=/Down|KeyS/.test(e.code)?1:-1;list[(i+d+list.length)%list.length].focus();sfx('ping')}
  return}
 if(['ArrowDown','KeyS','ArrowUp','KeyW'].includes(e.code)){eat();sel=(sel+(/Down|KeyS/.test(e.code)?1:6))%7;paint();sfx('ping')}
 else if(e.code==='Enter'||e.code==='Space'||e.code==='NumpadEnter'){eat();if(!e.repeat)items[sel].click()}
},true);
})();
