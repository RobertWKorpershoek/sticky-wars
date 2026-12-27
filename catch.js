// Sticky Wars: catching (a side quest). Who beats a Giant down but not out, can tie him up and haul him home; then he is
// yours for good. Nothing in a level needs it, and who ignores him plays exactly the same level. It costs no gold but four
// of your own men, who leave the fight. G.ct is the catch that is going on: {u: the Giant, men, st, pow, x0}.
// st 'wait': the men follow behind your front while the rest beats him down (never below CATCH.weak, see hit());
// 'go': he is dizzy, your army leaves him alone (u.mark) and the men run in, but he goes on swinging;
// 'haul': tied up. The player pulls by tapping; without taps he walks back, and the enemy sends riders after the men.
const CATCH={from:6,weak:.4,men:4,need:3,army:8,tap:.17,decay:.42,pull:14,back:12,riders:8,home:PB+190};
const canCatch=()=>!!G&&!G.over&&!G.demo&&G.li>=CATCH.from&&!G.L.daily&&!save.caught.giant;
// what you may buy besides the normal units; one Giant at a time
const pets=()=>save.caught.giant&&G.li>=CATCH.from&&!G.L.daily?['giant']:[];
const petOut=t=>UT[t].foe&&G.u.some(u=>!u.team&&u.t==t&&u.hp>0);
const inView=u=>u.x>cam+20&&u.x<cam+VW-20&&u.x<sight();
const prey=()=>{let b=null;for(const u of G.u)if(u.team&&u.t=='giant'&&u.hp>0&&inView(u)&&(!b||u.hp/u.max<b.hp/b.max))b=u;return b};
const hands=()=>G.u.filter(u=>!u.team&&u.hp>0&&!UT[u.t].foe&&!UT[u.t].heal);
function sendMen(u=prey()){
 if(!canCatch()||G.ct||!u||hands().length<CATCH.army)return;
 const men=hands().sort((a,b)=>Math.abs(a.x-u.x)-Math.abs(b.x-u.x)).slice(0,CATCH.men);for(const m of men){m.was=m.t;m.t='rope'}
 G.ct={u,men,st:'wait',pow:0,x0:0};sfx('build');say('Four men grab the ropes. Beat him down, but not out!',4);refresh();
}
const backToWork=c=>{for(const m of c.men)if(m.hp>0){m.t=m.was;m.cd=.5}};
function catchFail(c,s){G.ct=null;const u=c.u;u.mark=u.tied=0;u.hp=Math.min(u.max,u.hp+u.max*.2);backToWork(c);sfx('boom',u.x);say(s,3.5)}
function pull(){const c=G&&G.ct;if(c&&c.st=='haul'&&!PZ){c.pow=Math.min(1,c.pow+CATCH.tap);c.tug=.12}}
function catchStep(dt){
 const c=G.ct;if(!c)return;const u=c.u;c.men=c.men.filter(m=>m.hp>0);
 if(c.st!='haul'&&c.men.length<CATCH.need)return catchFail(c,'Too few men left for the ropes. Try again!');
 if(!c.men.length)return catchFail(c,'No one left on the ropes. He is loose!');
 if(c.st=='wait'){
  if(u.hp<=u.max*CATCH.weak+1){c.st='go';u.mark=1;say('He is dizzy! In with the ropes!',2.5)}
  else{const to=Math.max(PB+30,Math.min(u.x-95,G.mf-45));c.men.forEach((m,i)=>run(m,to-i*13-m.x,UT.rope.spd,dt));return}}
 if(c.st=='go'){
  let near=0;c.men.forEach((m,i)=>{const dx=u.x-30-i*13-m.x;run(m,dx,UT.rope.spd,dt);if(Math.abs(dx)<14)near++});
  if(near<c.men.length)return;
  c.st='haul';c.x0=u.x;c.pow=.6;c.look=1;u.tied=1;sfx('hit',u.x);say('Pull! They are coming to get him back!',3.5);
  for(let i=0;i<CATCH.riders;i++)G.sq.push({at:i*.6,t:'rider',hpm:G.L.hp*(1+G.wave*.05)});
  return}
 c.pow=Math.max(0,c.pow-CATCH.decay*dt);c.tug=Math.max(0,(c.tug||0)-dt);
 const v=CATCH.pull*c.men.length*c.pow-CATCH.back;u.x-=v*dt;u.ph+=dt*9;u.ma=.6;
 if(u.x>c.x0+70)return catchFail(c,'He was stronger. He is loose!');
 c.men.forEach((m,i)=>run(m,u.x-34-i*15-m.x,UT.rope.spd,dt));
 // the camera goes along until the player looks somewhere else
 if(c.look){const to=Math.max(0,Math.min(W-VW,u.x-VW*.5));cam+=(to-cam)*Math.min(1,dt*3)}
 if(u.x<=CATCH.home)caught(c);
}
function run(m,dx,v,dt){const s=Math.min(Math.abs(dx),v*dt);if(s>.05){m.x+=Math.sign(dx)*s;m.ph+=v*dt*.12;m.ma=1}else m.ma*=.8}
function caught(c){
 G.ct=null;save.caught.giant=1;store();c.u.gone=1;backToWork(c);prune(G.u,u=>!u.gone);
 sfx('win');ui();DEMO={t:'giant',g:null};
 $('ov').className='end';$('ovin').className='in win meet';
 $('ovin').innerHTML=`<div class="hd"><span>Caught!</span><h1>The Giant is yours</h1></div><canvas id="demo" aria-label="Your Giant in action"></canvas>
 <p>${MEET.giant[0]}</p><p class="tip"><b>For good.</b> He sits by the fire in your Army camp, and you can buy him under Units from level ${CATCH.from+1}. One at a time: he does not share his lunch.</p><p class="acts"><button class="main" onclick="ready()">Back to the fight</button></p>`;
 $('ov').style.display='block';
}
// a small label that walks along above his head, only when you can see him; and the button to pull, always in the same place
function catchBtn(){
 const b=$('catch'),p=$('pull'),c=G.ct,h=!!c&&c.st=='haul'&&!G.over;if(p.hidden==h)p.hidden=!h;
 const u=!h&&canCatch()?c?inView(c.u)&&c.u:prey():null;if(b.hidden==!!u)b.hidden=!u;if(!u)return;
 const few=!c&&hands().length<CATCH.army,t=c?c.st=='wait'?'beat him down':'ropes!':few?`${CATCH.army} units to catch`:'Catch him!';
 const s=b.firstElementChild;if(s.textContent!=t)s.textContent=t;if(b.disabled!=(!!c||few))b.disabled=!!c||few;
 const w=cv.clientWidth,k=w/VW,x=Math.max(b.offsetWidth/2+4,Math.min(w-b.offsetWidth/2-4,(u.x-cam)*k));
 b.style.transform=`translate(${Math.round(x-b.offsetWidth/2)}px,${Math.round((GY+10+u.y-78)*k-34)}px)`;
}
// ropes from every man to the Giant, and around him once he is tied; above him how hard you pull
function ropes(){
 const c=G.ct;if(!c)return;ctx.save();ctx.strokeStyle='#A9743D';ctx.lineWidth=2.2;ctx.lineCap='round';const y=GY+10+c.u.y,s=UT.giant.sz,H=c.st=='haul';
 for(const m of c.men){const x=m.x+9,h=GY+10+m.y-20;ctx.beginPath();
  if(!H){const t=G.t*9+m.y;ctx.ellipse(m.x+4,h-22+Math.sin(t)*1.5,9,3.5,0,0,7);ctx.moveTo(x,h);ctx.lineTo(m.x+4+9*Math.cos(t),h-22+3.5*Math.sin(t))}
  else{ctx.moveTo(x,h);ctx.quadraticCurveTo((x+c.u.x)/2,h+14*(1-c.pow),c.u.x,y-17*s)}ctx.stroke()}
 if(H){ctx.lineWidth=2.6;ctx.beginPath();for(const k of[13,17,21]){ctx.moveTo(c.u.x-6,y-k*s);ctx.lineTo(c.u.x+6,y-(k-1.5)*s)}ctx.stroke();
  const bw=70,bx=c.u.x-bw/2,by=y-88,hold=CATCH.back/(CATCH.pull*c.men.length);ctx.lineWidth=2;ctx.strokeStyle=INK;ctx.fillStyle='#fff';ctx.fillRect(bx,by,bw,9);ctx.fillStyle=c.pow>hold?GOLD:RED;ctx.fillRect(bx,by,bw*c.pow,9);ctx.strokeRect(bx,by,bw,9);
  ctx.beginPath();ctx.moveTo(bx+bw*Math.min(1,hold),by-3);ctx.lineTo(bx+bw*Math.min(1,hold),by+12);ctx.stroke()}
 ctx.restore();
}
// Army camp: who you caught sits by the fire, the others are still a shadow. Hidden until you have met a Giant
const ZOO=[['giant',120,.95],['king',270,.72],['cat',430,1.25]];
const zooOpen=()=>save.done>=CATCH.from||save.caught.giant;
function drawZoo(t){
 const c=$('zoo');if(!c||!c.clientWidth)return;const w=c.clientWidth,d=Math.min(3,window.devicePixelRatio||1),bw=Math.round(w*d),z=bw/540,bh=Math.round(112*z);
 if(c.width!=bw||c.height!=bh){c.width=bw;c.height=bh}
 const rc=ctx,sl=G.L;ctx=c.getContext('2d');G.L={...sl,usz:1};ctx.setTransform(z,0,0,z,0,0);ctx.fillStyle=PAPER;ctx.fillRect(0,0,540,112);ground(540,84,2.2);
 const fire=x=>{pen(4,WOOD2);path([[x-11,84],[x+11,79]],null,0);path([[x-11,79],[x+11,84]],null,0);for(const [f,q] of[['#E8641B',1],[GOLD,.55]]){const h=26*q+Math.sin(t*11+q+x)*2;ctx.beginPath();ctx.moveTo(x-8*q,80);ctx.quadraticCurveTo(x-8*q,80-h*.7,x,80-h);ctx.quadraticCurveTo(x+8*q,80-h*.7,x+8*q,80);ctx.closePath();ctx.fillStyle=f;ctx.fill()}};
 for(const [k,x,q] of ZOO){const own=save.caught[k];ctx.globalAlpha=own?1:.16;
  unit({t:k,team:own?0:1,x,y:84-GY-10,ph:0,ma:0,at:own?Math.max(0,Math.sin(t*1.7))*.5:0,fl:0},q);ctx.globalAlpha=1;
  if(own)fire(x+48);else{ctx.fillStyle=INK;ctx.font='700 20px '+HEAD;ctx.textAlign='center';ctx.fillText('?',x+(k=='cat'?0:34),50)}
  ctx.fillStyle=INK;ctx.font='700 13px '+HEAD;ctx.textAlign='center';ctx.fillText(own?UT[k].n:'not caught yet',x,103)}
 ctx=rc;G.L=sl;
}
