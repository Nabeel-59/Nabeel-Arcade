'use strict';
// Scrolling end credits after the Mission 4 victory. Preview any time with ?credits on the address.
const Credits=(()=>{
const ROLL=[['h1','THE FOUR: OPERATION MAYHEM'],['p','A Nabeel Studio game'],['h2','Created by'],['p','Muhammad Nabeel'],
 ['h2','The Four'],['p','Zubair'],['p','Nabeel'],['p','Zaka Ullah'],['p','Daniyal'],['h2','Villains'],['p','Commander Bug'],['p','Usman'],
 ['h2','Story'],['p','Valdoria, 2026. Four friends crossed the jungle, the desert, the foundry and the fortress to stop Project TITAN.'],
 ['p','TITAN has fallen. But one sealed file survived the fire.'],['h2','Coming next?'],['p','PROJECT PHANTOM'],
 ['h2','Audio'],['p','Soundtrack and audio direction: Nabeel Studio'],['p','Built-in effects made with the Web Audio API'],['h1','Thank you for playing']];
let box;
function show(){if(box)return;Sound.credits=true;box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:120;background:#05070a;color:#f4ead0;font-family:monospace;text-align:center;overflow:hidden';
 const roll=document.createElement('div');roll.style.cssText='position:absolute;left:0;right:0;padding:0 16px';
 for(const[tag,text]of ROLL){const e=document.createElement(tag);e.textContent=text;e.style.cssText=tag==='p'?'margin:8px auto;max-width:520px;font-size:15px':'color:#ffc93c;margin:34px 0 10px';roll.append(e)}
 const back=document.createElement('button');back.textContent='RETURN TO MENU';back.style.cssText='position:absolute;bottom:14px;left:50%;transform:translateX(-50%);padding:10px 18px;font:700 14px monospace;background:#e0a92e;color:#111;border:0;border-radius:8px;box-shadow:0 0 0 14px #05070a';
 back.onclick=()=>{box.remove();box=null;Sound.credits=false;state='menu';menu()};box.append(roll,back);document.body.append(box);
 let y=innerHeight*.75,last=performance.now();const step=t=>{if(!box)return;const end=innerHeight-90-roll.offsetHeight;y=Math.max(Math.min(end,0),y-(t-last)*.035);last=t;roll.style.transform='translateY('+y+'px)';requestAnimationFrame(step)};requestAnimationFrame(step)}
addEventListener('load',()=>{const fin=finish;finish=win=>{const final=win&&mi===3;fin(win);if(final){const wait=setInterval(()=>{if(state==='over'){clearInterval(wait);setTimeout(show,2500)}else if(state==='menu'||state==='play')clearInterval(wait)},200)}};
 if(/[?&]credits\b/.test(location.search))show()});
return{show}})();
