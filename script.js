"use strict";
const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d');
const P=(x,y,h)=>({x,y,h,a:0,w:0});
const LEVELS=[
 {name:'Basic Torque',forces:8,time:0,ball:[150,200],goal:[520,710],plats:[P(230,300,170)],
  walls:[[360,560,480,720],[600,560,560,720]],
  tips:['Push RIGHT of the pivot to tip the platform.','Farther from the pivot turns it more.']},
 {name:'Switch Challenge',forces:9,time:0,ball:[120,130],goal:[110,740],plats:[P(220,220,160),P(380,420,180)],
  walls:[[0,540,60,660],[260,540,160,660],[600,330,578,520]],gate:[60,660,160,660],sw:{p:1,s:110,hold:Infinity},
  tips:['Roll onto the yellow switch to unlock the gate,','then tip the lower platform back to the left.']},
 {name:'Master Tower',forces:14,time:60,ball:[100,90],goal:[470,755],plats:[P(200,180,140),P(400,350,140),P(220,520,140)],
  walls:[[300,630,420,710],[600,630,520,710]],gate:[420,710,520,710],sw:{p:1,s:90,hold:12},
  mover:{x:170,y:435,amp:80,r:18},
  tips:['The switch opens the gate for only 12 seconds.','Dodge the sliding orb.']},
 {name:'Switchback',forces:12,time:0,ball:[90,95],goal:[510,745],plats:[P(210,200,150),P(405,405,150),P(190,610,150)],
  walls:[[0,350,115,350],[485,555,600,555]],
  tips:['Use all three platforms to cross the tower.','A short push can be safer than a long one.']},
 {name:'Skyline Sprint',forces:16,time:75,ball:[510,90],goal:[80,745],plats:[P(390,190,150),P(190,390,150),P(390,590,150)],
  walls:[[0,300,105,300],[495,500,600,500]],gate:[80,690,180,690],sw:{p:1,s:-95,hold:8},
  mover:{x:300,y:490,amp:115,r:16},
  tips:['The lower gate stays open for eight seconds.','Touch the switch, then move quickly.']}
];
let lv=0,L,ball,state='ready',forces,clock,gateT,score=0,total=0,best=0,sel=0,dist=100,t=0,rest=0,msg='',muted=false,ac,marks=[];
let levelBest=Array(LEVELS.length).fill(0);
try{muted=localStorage.getItem('torqueTowerMuted')==='true'}catch(error){console.warn('Could not load sound preference:',error)}
try{best=Number(localStorage.getItem('torqueTowerBest'))||0}catch(error){console.warn('Could not load best score:',error)}
try{const saved=JSON.parse(localStorage.getItem('torqueTowerLevelBest')||'[]');if(Array.isArray(saved))levelBest=LEVELS.map((_,i)=>Number.isFinite(saved[i])?Math.max(0,saved[i]):0)}catch(error){console.warn('Could not load level scores:',error)}
try{const theme=localStorage.getItem('torqueTowerTheme');if(theme==='dark'||theme==='light')document.documentElement.dataset.theme=theme}catch(error){console.warn('Could not load theme preference:',error)}
function beep(f,d=.1,type='sine'){if(muted)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();
 const o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.value=f;v.gain.setValueAtTime(.12,ac.currentTime);
 v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(v);v.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function load(i){lv=i;L=LEVELS[i];$('level-select').value=String(i);L.plats.forEach(p=>{p.a=0;p.w=0});ball={x:L.ball[0],y:L.ball[1],vx:0,vy:0,r:14};
 forces=L.forces;clock=L.time;gateT=0;sel=0;t=0;rest=0;marks=[];state='ready';$('announcer').textContent=`Level ${i+1}: ${L.name}. Ready.`;ui()}
function end(s,m){state=s;msg=m;
 $('announcer').textContent=m;
 if(s==='win'){score=1000+forces*100+Math.round(Math.max(0,60-(L.time?L.time-clock:clock)))*10;total+=score;if(score>levelBest[lv]){levelBest[lv]=score;try{localStorage.setItem('torqueTowerLevelBest',JSON.stringify(levelBest))}catch(error){console.warn('Could not save level scores:',error)}}if(total>best){best=total;try{localStorage.setItem('torqueTowerBest',String(best))}catch(error){console.warn('Could not save best score:',error)}}if(lv===LEVELS.length-1)state='victory';beep(660,.15);setTimeout(()=>beep(990,.3),140)}
 else beep(110,.4,'sawtooth');ui()}
function push(i,s){const p=L.plats[i];if(state!=='play'||!p)return false;
 if(forces<1){beep(90);return false}
 s=Math.max(-p.h,Math.min(p.h,s));if(Math.abs(s)<10){beep(200);return false}
 forces--;sel=i;p.w+=s*.012;marks.push({i,s,life:.5});$('announcer').textContent=`Platform ${i+1} pushed.`;beep(220+Math.abs(s)*3,.12,'triangle');ui();return true}
const ends=p=>{const c=Math.cos(p.a)*p.h,s=Math.sin(p.a)*p.h;return[p.x-c,p.y-s,p.x+c,p.y+s]};
function hit(x1,y1,x2,y2,th,p){const dx=x2-x1,dy=y2-y1;
 const lengthSq=dx*dx+dy*dy,u=lengthSq?Math.max(0,Math.min(1,((ball.x-x1)*dx+(ball.y-y1)*dy)/lengthSq)):0;
 const cx=x1+u*dx,cy=y1+u*dy;circle(cx,cy,th,p?-p.w*(cy-p.y):0,p?p.w*(cx-p.x):0)}
function circle(cx,cy,r,sx,sy){let nx=ball.x-cx,ny=ball.y-cy,d=Math.hypot(nx,ny),min=ball.r+r;if(d>=min)return;
 if(!d){nx=1;ny=0}else{nx/=d;ny/=d}ball.x=cx+nx*min;ball.y=cy+ny*min;
 const vn=(ball.vx-sx)*nx+(ball.vy-sy)*ny;if(vn<0){const e=vn<-90?1.3:1;ball.vx-=e*vn*nx;ball.vy-=e*vn*ny;if(vn<-150)beep(150,.05)}}
const moverX=()=>L.mover.x+L.mover.amp*Math.sin(t*1.6);
function step(dt){if(state!=='play')return;t+=dt;
 if(L.time){clock-=dt;if(clock<=0){clock=0;return end('lose','Time ran out.')}}else clock+=dt;
 for(const p of L.plats){p.a+=p.w*dt;p.w*=Math.exp(-5*dt);if(Math.abs(p.a)>.5){p.a=Math.sign(p.a)*.5;p.w=0}}
 if(gateT>0){gateT-=dt;if(gateT<=0){beep(180,.3);ui()}}
 ball.vy+=700*dt;ball.vx*=1-.15*dt;const v=Math.hypot(ball.vx,ball.vy);if(v>600){ball.vx*=600/v;ball.vy*=600/v}
 ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
 for(const p of L.plats)hit(...ends(p),8,p);
 for(const w of L.walls)hit(...w,6);
 if(L.gate&&gateT<=0)hit(...L.gate,6);
 if(L.mover)circle(moverX(),L.mover.y,L.mover.r,L.mover.amp*1.6*Math.cos(t*1.6),0);
 if(ball.x<ball.r){ball.x=ball.r;ball.vx=Math.abs(ball.vx)*.3}
 if(ball.x>600-ball.r){ball.x=600-ball.r;ball.vx=-Math.abs(ball.vx)*.3}
 if(L.sw){const[x,y]=swPos();if(Math.hypot(ball.x-x,ball.y-y)<36){if(gateT<=0){beep(880,.25,'square')}gateT=L.sw.hold}}
 if(Math.hypot(ball.x-L.goal[0],ball.y-L.goal[1])<36)return end('win','Goal reached.');
 if(ball.y>815)return end('lose','The ball fell out of the tower.');
 rest=Math.hypot(ball.vx,ball.vy)<8?rest+dt:0;
 const onGate=L.gate&&gateT<=0&&Math.abs(ball.y-L.gate[1]+20)<6&&ball.x>L.gate[0]&&ball.x<L.gate[2];
 if(rest>2&&onGate)end('lose','The gate was locked.');
 else if(rest>4&&!forces)end('lose','Out of force.')}
function swPos(){const p=L.plats[L.sw.p],s=L.sw.s,c=Math.cos(p.a),n=Math.sin(p.a);return[p.x+c*s+n*20,p.y+n*s-c*20]}
function line(a,col,w){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.stroke()}
function dot(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function text(s,y,z=20,col='#fff'){g.fillStyle=col;g.font=`bold ${z}px system-ui,sans-serif`;g.textAlign='center';g.fillText(s,300,y)}
function draw(){const bg=g.createLinearGradient(0,0,0,800);bg.addColorStop(0,'#27175c');bg.addColorStop(1,'#07243d');g.fillStyle=bg;g.fillRect(0,0,600,800);
 g.globalAlpha=.18;for(let y=40;y<800;y+=95){line([20,y,580,y],'#6ee7ff',1);line([20,y,580,y+95],'#c084fc',1);line([580,y,20,y+95],'#c084fc',1)}g.globalAlpha=1;
 const[gx,gy]=L.goal;dot(gx,gy,30+3*Math.sin(t*4),'#19c98a');dot(gx,gy,17,'#b9ffe1');
 L.walls.forEach(w=>line(w,'#8b7bff',12));
 if(L.gate){g.setLineDash(gateT>0?[3,18]:[]);line(L.gate,gateT>0?'#4ade80':'#ff4d8d',12);g.setLineDash([])}
 L.plats.forEach((p,i)=>{const e=ends(p),col=['#22d3ee','#f472b6','#fb923c'][i];line(e,col,16);
  if(i===sel){line(e,'#fff',3);dot(p.x+Math.cos(p.a)*Math.min(dist,p.h),p.y+Math.sin(p.a)*Math.min(dist,p.h),5,'#fff');dot(p.x-Math.cos(p.a)*Math.min(dist,p.h),p.y-Math.sin(p.a)*Math.min(dist,p.h),5,'#fff')}
  dot(p.x,p.y,12,'#fff');dot(p.x,p.y,5,col)});
 if(L.sw){const[x,y]=swPos();dot(x,y+8,gateT>0?7:11,'#fde047')}
 if(L.mover){dot(moverX(),L.mover.y,L.mover.r,'#ef4444');dot(moverX(),L.mover.y,7,'#fecaca')}
 for(const m of marks){const p=L.plats[m.i];g.globalAlpha=Math.max(0,m.life*2);dot(p.x+Math.cos(p.a)*m.s,p.y+Math.sin(p.a)*m.s,30-m.life*30,'#fff');g.globalAlpha=1}
 dot(ball.x,ball.y,ball.r,'#fde047');dot(ball.x-4,ball.y-4,4,'#fff');
 if(state==='play'){L.tips.forEach((s,i)=>text(s,30+i*24,17));if(L.sw&&gateT>0&&L.time)text(`Gate open ${gateT.toFixed(1)} s`,84,18,'#4ade80')}
 else{g.fillStyle='#07051bcc';g.fillRect(0,250,600,260);
  const h={ready:`Level ${lv+1}: ${L.name}`,pause:'Paused',win:'Level complete',lose:'Game over',victory:'Tower mastered!'}[state];
  text(h,320,40,state==='lose'?'#ff7aa8':'#7df9d0');
  const sub={ready:['Press Start',...L.tips],pause:['Press Pause again to resume'],win:[`Level score ${score}`,'Press Next level'],lose:[msg,'Press Restart level'],victory:[`Final score ${total}`,`All ${LEVELS.length} levels cleared`,'Press Start to play again']}[state];
  sub.forEach((s,i)=>text(s,370+i*34))}}
function ui(){$('hud').textContent='';for(const s of[`Level ${lv+1}/${LEVELS.length}`,`Platform ${sel+1}`,`Reach ${dist}`,`Force ${forces}/${L.forces}`,`${L.time?'Time left':'Time'} ${Math.ceil(clock)} s`,`Score ${total}`,`Level best ${levelBest[lv]}`,`Best ${best}`]){const e=document.createElement('span');e.textContent=s;$('hud').appendChild(e)}
 $('start').disabled=!(state==='ready'||state==='victory');$('pause').disabled=!(state==='play'||state==='pause');$('next').disabled=state!=='win';
 const dark=document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
 $('level-select').disabled=state==='play'||state==='pause';$('pause').textContent=state==='pause'?'Resume':'Pause';$('mute').textContent=muted?'Sound off':'Sound on';$('theme').textContent=dark?'Light theme':'Dark theme'}
function start(){if(state==='victory'){total=0;load(0)}if(state==='ready'){state='play';$('announcer').textContent=`Level ${lv+1} started.`;beep(520);ui()}}
function pause(){if(state==='play'){state='pause';$('announcer').textContent='Game paused.'}else if(state==='pause'){state='play';$('announcer').textContent='Game resumed.'}ui()}
function restart(){if(state==='win'||state==='victory')total-=score;load(lv);start()}
function next(){if(state==='win'){load(lv+1);start()}}
function mute(){muted=!muted;try{localStorage.setItem('torqueTowerMuted',String(muted))}catch(error){console.warn('Could not save sound preference:',error)}ui()}
function theme(){const dark=document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches,next=dark?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('torqueTowerTheme',next)}catch(error){console.warn('Could not save theme preference:',error)}$('theme').textContent=next==='dark'?'Light theme':'Dark theme'}
const acts={start,pause,restart,next,mute,theme};for(const k in acts)$(k).onclick=e=>{acts[k]();e.target.blur()};
document.querySelectorAll('#touch-controls [data-action]').forEach(b=>b.onclick=()=>{
 if(b.dataset.action==='left')push(sel,-dist);
 if(b.dataset.action==='right')push(sel,dist);
 if(b.dataset.action==='farther')dist=Math.min(170,dist+20);
 if(b.dataset.action==='closer')dist=Math.max(20,dist-20);
 if(b.dataset.action==='farther'||b.dataset.action==='closer'){$('announcer').textContent=`Push distance ${dist}.`;ui()}
 b.blur()
});
$('level-select').addEventListener('change',e=>load(Number(e.target.value)));
LEVELS.forEach((level,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=`${i+1}: ${level.name}`;$('level-select').appendChild(option)});
cv.addEventListener('pointerdown',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*600/r.width,y=(e.clientY-r.top)*800/r.height;
 let best=null;L.plats.forEach((p,i)=>{const c=Math.cos(p.a),n=Math.sin(p.a),s=(x-p.x)*c+(y-p.y)*n,o=Math.abs((y-p.y)*c-(x-p.x)*n);
  if(Math.abs(s)<=p.h+20&&o<50&&(!best||o<best.o))best={i,s,o}});
 if(best)push(best.i,best.s)});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.repeat)return;
 if(e.target.closest?.('button,input,textarea,select,[contenteditable="true"]'))return;
 if(k===' '||k.startsWith('arrow'))e.preventDefault();
 if('123'.includes(k)&&L.plats[k-1]){sel=k-1;$('announcer').textContent=`Platform ${sel+1} selected.`;ui()}
 if(k==='arrowleft'||k==='a')push(sel,-dist);if(k==='arrowright'||k==='d')push(sel,dist);
 if(k==='arrowup'||k==='w'){dist=Math.min(170,dist+20);ui()}if(k==='arrowdown'||k==='s'){dist=Math.max(20,dist-20);ui()}
 if(k===' '||k==='escape'){state==='ready'&&k===' '?start():pause()}if(k==='r')restart();if(k==='n')next();if(k==='m')mute()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()});
addEventListener('blur',()=>{if(state==='play')pause()});
let last=0,acc=0,shown='';
function frame(now){acc+=Math.min(.05,(now-last)/1000||0);last=now;
 while(acc>=1/240){step(1/240);acc-=1/240}
 marks.forEach(m=>m.life-=1/60);marks=marks.filter(m=>m.life>0);
 const k=state+Math.ceil(clock);if(k!==shown){shown=k;ui()}draw();requestAnimationFrame(frame)}
load(0);requestAnimationFrame(frame);
