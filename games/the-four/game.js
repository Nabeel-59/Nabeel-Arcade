(() => {
'use strict';
const $ = id => document.getElementById(id);
const roster = [
 {name:'Zubair',role:'THE STRATEGIST',coat:0x202b35,shirt:0x9b3448,hair:0x171719,skin:0xb97d5c},
 {name:'Muhammad Nabeel',role:'THE LEADER',coat:0x554a3e,shirt:0xf0eee5,hair:0x171514,skin:0xb98263},
 {name:'Zaka Ullah',role:'THE EXPLORER',coat:0x17252a,shirt:0x392a34,hair:0x171513,skin:0xa96f50},
 {name:'Daniyal',role:'THE TECH EXPERT',coat:0x92795c,shirt:0xe9e6dc,hair:0x171719,skin:0xc28a69}
];
let selected=1,scene,camera,renderer,clock,player,world=[],tokens=[],barriers=[],running=false,paused=false,ended=false,score=0,speed=15,spawn=0,tokenSpawn=0,lane=0,velocityY=0,grounded=true,keys={},touchX=0,raf=0;
const lanes=[-3.1,0,3.1];
function mat(color,roughness=.8){return new THREE.MeshStandardMaterial({color,roughness});}
function box(w,h,d,m,x,y,z,parent=scene){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
function makePerson(parent,idx,scale=1){
 const c=roster[idx],g=new THREE.Group();parent.add(g);g.scale.setScalar(scale);
 const skin=mat(c.skin),coat=mat(c.coat),shirt=mat(c.shirt),hair=mat(c.hair),dark=mat(0x17191d);
 const torso=box(.85,1.05,.42,coat,0,1.35,0,g);torso.rotation.z=-.02;
 box(.43,.94,.13,shirt,0,1.39,.23,g);
 const neck=box(.2,.2,.2,skin,0,1.96,0,g);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.34,18,14),skin);head.scale.set(.88,1.12,.86);head.position.set(0,2.3,0);g.add(head);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.345,18,9,0,Math.PI*2,0,Math.PI*.48),hair);cap.scale.set(.9,.9,.9);cap.position.set(0,2.47,-.015);g.add(cap);
 for(const x of [-.115,.115]){const eye=box(.045,.045,.025,dark,x,2.32,.292,g);eye.rotation.z=0;}
 const legs=[];for(const x of [-.23,.23]){const leg=box(.25,.78,.28,dark,x,.43,0,g);legs.push(leg);box(.29,.16,.48,mat(0x25272a),x,.08,.08,g);}
 const arms=[];for(const x of [-.53,.53]){const a=box(.23,.85,.25,coat,x,1.38,0,g);a.rotation.z=x<0?-.12:.12;arms.push(a);}
 g.userData={legs,arms,head};return g;
}
function createWorld(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x9db2bf);scene.fog=new THREE.Fog(0x9db2bf,28,100);
 camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,180);camera.position.set(0,5.4,10);
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;$('game').prepend(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xdcecff,0x59604e,2.1));const sun=new THREE.DirectionalLight(0xffedcf,2.3);sun.position.set(-8,18,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
 const grass=mat(0x536d56),road=mat(0x424a50),line=mat(0xd7d1b5),building=mat(0xc6b9a2),glass=mat(0x47616c,.35),white=mat(0xe4e1d6);
 box(100,.2,160,grass,0,-.22,-55);box(12,.12,160,road,0,-.08,-55);
 for(let x of [-1.8,1.8])for(let z=5;z>-130;z-=9)box(.12,.025,3,line,x,.0,z);
 for(let side of [-1,1]){for(let z=-15;z>-115;z-=24){box(15,8,17,building,side*14,3.9,z);box(15.2,.35,17.2,white,side*14,8,z);for(let wx=-1;wx<=1;wx++)for(let wy=0;wy<2;wy++)box(1.5,1.6,.08,glass,side*14+wx*3.8,3+wy*2.5,z+8.56);}}
 // trees and lamps provide depth along the campus road
 for(let z=0;z>-130;z-=12)for(let side of [-1,1]){const x=side*9;box(.35,2.1,.35,mat(0x624b35),x,1,z);const crown=new THREE.Mesh(new THREE.SphereGeometry(1.45,9,7),mat(0x355b43));crown.position.set(x,3,z);scene.add(crown);}
 // distant campus gate
 box(27,1,1,white,0,7,-125);box(1,7,1,white,-13,3.5,-125);box(1,7,1,white,13,3.5,-125);
 player=makePerson(scene,selected,1);player.position.set(0,0,5);
 for(let i=0;i<3;i++){const o=box(1.5,1.6,1.1,mat(0x9c5544),0,.8,-20-i*25);o.visible=false;barriers.push(o);}
 clock=new THREE.Clock();
}
function spawnBarrier(){const laneIndex=Math.floor(Math.random()*3),type=Math.random()<.55?'low':'high',o=box(type==='low'?1.7:1.25,type==='low'?.8:2.3,1.1,mat(type==='low'?0xd29a43:0x9b5547),lanes[laneIndex],type==='low'?.4:1.15,-95);o.userData={type,lane:laneIndex};barriers.push(o);}
function spawnToken(){const l=Math.floor(Math.random()*3),o=new THREE.Mesh(new THREE.TorusGeometry(.42,.13,8,16),new THREE.MeshStandardMaterial({color:0xffd45d,emissive:0x9c6410,emissiveIntensity:.7,metalness:.6,roughness:.25}));o.position.set(lanes[l],1.35,-95);o.rotation.x=Math.PI/2;scene.add(o);tokens.push(o);}
function clearObjects(){[...barriers,...tokens].forEach(o=>scene.remove(o));barriers=[];tokens=[];}
function begin(){if(!scene)createWorld();$('menu').classList.add('hidden');$('game').classList.remove('hidden');$('over').classList.add('hidden');$('pausePanel').classList.add('hidden');$('hint').classList.remove('hidden');player.visible=true;player.position.set(0,0,5);lane=1;velocityY=0;grounded=true;score=0;speed=15;spawn=1;tokenSpawn=1;ended=false;paused=false;running=true;clearObjects();clock.getDelta();$('score').textContent='0000';if(innerWidth<700)$('touch').classList.remove('hidden');else $('touch').classList.add('hidden');cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);}
function jump(){if(running&&!paused&&grounded){velocityY=8.6;grounded=false;}}
function move(dir){lane=Math.max(0,Math.min(2,lane+dir));}
function endRun(){if(ended)return;ended=true;running=false;const final=Math.min(1000,Math.floor(score));$('finalScore').textContent=final;$('resultText').textContent=final>=250?'Excellent run. Campus legend status rising.':final>=100?'Nice run. Keep practising.':'Good first attempt. Try another run.';$('over').classList.remove('hidden');$('hint').classList.add('hidden');$('touch').classList.add('hidden');try{if(window.parent!==window)window.parent.postMessage({arcade:'score',game:'the-four',difficulty:'normal',score:final},'*');}catch(e){}}
function loop(){raf=requestAnimationFrame(loop);if(!renderer||!scene)return;const dt=Math.min(clock.getDelta(),.04);if(running&&!paused){
 score=Math.min(1000,score+dt*1.35);speed=Math.min(26,15+score*.012);$('score').textContent=String(Math.floor(score)).padStart(4,'0');
 spawn-=dt;tokenSpawn-=dt;if(spawn<=0){spawnBarrier();spawn=Math.max(.75,1.65-score/950);}if(tokenSpawn<=0){spawnToken();tokenSpawn=1.05+Math.random()*.65;}
 player.position.x+=(lanes[lane]-player.position.x)*Math.min(1,dt*13);velocityY-=22*dt;player.position.y+=velocityY*dt;if(player.position.y<=0){player.position.y=0;velocityY=0;grounded=true;}
 const t=clock.elapsedTime;player.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*speed*.7+i*Math.PI)*.55);player.userData.arms.forEach((a,i)=>a.rotation.x=Math.sin(t*speed*.7+i*Math.PI+Math.PI)*.42);
 for(let i=barriers.length-1;i>=0;i--){const o=barriers[i];o.position.z+=speed*dt;if(o.position.z>9){scene.remove(o);barriers.splice(i,1);continue;}if(Math.abs(o.position.z-player.position.z)<.85&&Math.abs(o.position.x-player.position.x)<1.1){const jumped=player.position.y>(o.userData.type==='low'?.85:2.5);if(!jumped){endRun();break;}}}
 for(let i=tokens.length-1;i>=0;i--){const o=tokens[i];o.position.z+=speed*dt;o.rotation.z+=dt*2;if(o.position.z>9){scene.remove(o);tokens.splice(i,1);continue;}if(Math.abs(o.position.z-player.position.z)<1.3&&Math.abs(o.position.x-player.position.x)<1.1){score=Math.min(1000,score+25);scene.remove(o);tokens.splice(i,1);}}
 camera.position.x+=(player.position.x*.32-camera.position.x)*dt*2;camera.position.y=5.2+player.position.y*.18;camera.lookAt(player.position.x*.35,1.15,-2);
 }renderer.render(scene,camera);}
function setCharacter(i){selected=i;document.querySelectorAll('.character').forEach((el,n)=>el.classList.toggle('active',n===i));}
function buildCards(){const root=$('characters');roster.forEach((c,i)=>{const card=document.createElement('button');card.className='character'+(i===selected?' active':'');card.innerHTML='<div class="portrait"></div><b></b><small></small>';card.querySelector('b').textContent=c.name;card.querySelector('small').textContent=c.role;const mini=document.createElement('canvas');mini.width=180;mini.height=140;card.querySelector('.portrait').append(mini);try{const r=new THREE.WebGLRenderer({canvas:mini,alpha:true,antialias:true});r.setPixelRatio(1);r.setSize(180,140,false);const s=new THREE.Scene();s.add(new THREE.HemisphereLight(0xffffff,0x555555,2));const l=new THREE.DirectionalLight(0xffffff,2);l.position.set(2,4,4);s.add(l);const cam=new THREE.PerspectiveCamera(35,180/140,.1,20);cam.position.set(0,2.15,5.7);const old=scene;scene=s;const p=makePerson(s,i,.85);scene=old;r.render(s,cam);r.dispose();}catch(e){}card.addEventListener('click',()=>setCharacter(i));root.append(card);});}
function pause(){if(!running)return;paused=!paused;$('pausePanel').classList.toggle('hidden',!paused);if(paused)$('touch').classList.add('hidden');else if(innerWidth<700)$('touch').classList.remove('hidden');clock.getDelta();}
function home(){running=false;paused=false;cancelAnimationFrame(raf);$('game').classList.add('hidden');$('menu').classList.remove('hidden');$('over').classList.add('hidden');}
function bind(){ $('start').onclick=begin;$('again').onclick=begin;$('home').onclick=home;$('pause').onclick=pause;$('resume').onclick=pause;$('quit').onclick=home;$('how').onclick=()=>$('help').classList.remove('hidden');$('closeHelp').onclick=$('gotIt').onclick=()=>$('help').classList.add('hidden');$('jump').addEventListener('pointerdown',e=>{e.preventDefault();jump();});
 window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key))e.preventDefault();if(e.repeat)return;keys[e.key.toLowerCase()]=true;if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')move(-1);if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')move(1);if(e.key===' '||e.key==='ArrowUp'||e.key.toLowerCase()==='w')jump();if(e.key.toLowerCase()==='p'||e.key==='Escape')pause();});
 const stick=$('stick');let active=false,startX=0;stick.addEventListener('pointerdown',e=>{active=true;startX=e.clientX;stick.setPointerCapture(e.pointerId);});stick.addEventListener('pointerup',()=>{active=false;stick.querySelector('i').style.transform='translate(0,0)';});stick.addEventListener('pointermove',e=>{if(!active)return;const dx=e.clientX-startX;stick.querySelector('i').style.transform='translate('+Math.max(-28,Math.min(28,dx))+'px,0)';if(Math.abs(dx)>23){move(dx>0?1:-1);startX=e.clientX;}});window.addEventListener('resize',()=>{if(camera&&renderer){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}});}
function init(){try{if(!window.THREE)throw new Error('Three.js unavailable');buildCards();bind();$('boot').classList.add('hidden');$('menu').classList.remove('hidden');}catch(e){$('boot').classList.add('hidden');$('error').classList.remove('hidden');console.error(e);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();