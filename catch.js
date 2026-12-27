// Sticky Wars: catching (a side quest). A weakened Giant can be tied up and hauled to your base; then he is yours for
// good and you can buy him. Nothing in a level needs it. G.ct is the catch that is going on: {u: the Giant, men, st}.
// st 'wait': the men follow behind your front while your army beats him down (never below CATCH.weak, see hit());
// 'go': he is weak, your army leaves him alone (u.mark) and the men run in, but he goes on swinging; 'haul': tied up. The men can be killed: with fewer than 3 the ropes never get tight, and without any he breaks loose.
const CATCH={from:6,cost:150,weak:.4,men:4,need:3,pull:7};
const canCatch=()=>!!G&&!G.over&&!G.demo&&G.li>=CATCH.from&&!G.L.daily&&!save.caught.giant;
// what you may buy besides the normal units; one Giant at a time
const pets=()=>save.caught.giant&&G.li>=CATCH.from&&!G.L.daily?['giant']:[];
const petOut=t=>UT[t].foe&&G.u.some(u=>!u.team&&u.t==t&&u.hp>0);
const prey=()=>{let b=null;for(const u of G.u)if(u.team&&u.t=='giant'&&u.hp>0&&(!b||u.hp/u.max<b.hp/b.max))b=u;return b};
function sendMen(){
 const u=prey();if(!canCatch()||G.ct||!u||G.gold<CATCH.cost)return;
 G.gold-=CATCH.cost;const men=[];
 for(let i=0;i<CATCH.men;i++){spawn(0,'rope');const m=G.u[G.u.length-1];m.x=PB+30-i*16;m.y=4+i*7;men.push(m)}
 G.ct={u,men,st:'wait'};sfx('build');say('Rope men are coming. Beat him down first!',4);refresh();
}
function catchStep(dt){
 const c=G.ct;if(!c)return;const u=c.u;c.men=c.men.filter(m=>m.hp>0);
 if(c.st!='haul'&&c.men.length<CATCH.need||!c.men.length){
  G.ct=null;u.mark=0;u.tied=0;u.hp=Math.min(u.max,u.hp+u.max*.15);for(const m of c.men)m.home=1;
  say(c.st!='haul'?'Too few men left for the ropes. Weaken him and try again.':'He broke loose! Weaken him and try again.',3.5);return}
 if(c.st=='wait'){
  if(u.hp<=u.max*CATCH.weak+1){c.st='go';u.mark=1;say('He is dizzy! Your army holds back, the ropes go in.',3)}
  else{const to=Math.max(PB+30,Math.min(u.x-95,G.mf-45));c.men.forEach((m,i)=>run(m,to-i*13-m.x,UT.rope.spd,dt));return}}
 if(c.st=='go'){
  let near=0;c.men.forEach((m,i)=>{const to=u.x-30-i*13,dx=to-m.x;run(m,dx,UT.rope.spd,dt);if(Math.abs(dx)<14)near++});
  if(near>=c.men.length){c.st='haul';u.tied=1;sfx('hit',u.x);say('Got him! Now get him home.',3)}
  return}
 u.x-=CATCH.pull*c.men.length*dt;u.ph+=dt*9;u.ma=.6;
 c.men.forEach((m,i)=>run(m,u.x-34-i*15-m.x,UT.rope.spd,dt));
 if(u.x<=PB+45)caught(c);
}
function run(m,dx,v,dt){const s=Math.min(Math.abs(dx),v*dt);if(s>.05){m.x+=Math.sign(dx)*s;m.ph+=v*dt*.12;m.ma=1}else m.ma*=.8}
function caught(c){
 G.ct=null;save.caught.giant=1;store();for(const m of[...c.men,c.u])m.gone=1;prune(G.u,u=>!u.gone);
 sfx('win');ui();DEMO={t:'giant',g:null};
 $('ov').className='end';$('ovin').className='in win meet';
 $('ovin').innerHTML=`<div class="hd"><span>Caught!</span><h1>The Giant is yours</h1></div><canvas id="demo" aria-label="Your Giant in action"></canvas>
 <p>${MEET.giant[0]}</p><p class="tip"><b>For good.</b> From now on you can buy him under Units, from level ${CATCH.from+1}. One at a time: he does not share his lunch.</p><p class="acts"><button class="main" onclick="ready()">Back to the fight</button></p>`;
 $('ov').style.display='block';
}
// the button on the field: it says itself what still has to happen
function catchBtn(){
 const b=$('catch'),u=canCatch()?G.ct?G.ct.u:prey():null;if(b.hidden==!!u)b.hidden=!u;if(!u)return;
 const c=G.ct,t=c?{wait:'Beat him down first',go:'Ropes are going in!',haul:'Protect the rope men!'}[c.st]:`Catch the Giant (${CATCH.cost}g)`;
 if(b.textContent!=t)b.textContent=t;const off=!!c||G.gold<CATCH.cost;if(b.disabled!=off)b.disabled=off;
}
// ropes from every man to the Giant, and around him once he is tied
function ropes(){
 const c=G.ct;if(!c)return;ctx.save();ctx.strokeStyle='#A9743D';ctx.lineWidth=2.2;ctx.lineCap='round';const y=GY+10+c.u.y,s=UT.giant.sz;
 for(const m of c.men){const x=m.x+9,h=GY+10+m.y-20;ctx.beginPath();
  if(c.st!='haul'){const t=G.t*9+m.y;ctx.ellipse(m.x+4,h-22+Math.sin(t)*1.5,9,3.5,0,0,7);ctx.moveTo(x,h);ctx.lineTo(m.x+4+9*Math.cos(t),h-22+3.5*Math.sin(t))}
  else{ctx.moveTo(x,h);ctx.quadraticCurveTo((x+c.u.x)/2,h+5,c.u.x,y-17*s)}ctx.stroke()}
 if(c.st=='haul'){ctx.lineWidth=2.6;ctx.beginPath();for(const k of[13,17,21]){ctx.moveTo(c.u.x-6,y-k*s);ctx.lineTo(c.u.x+6,y-(k-1.5)*s)}ctx.stroke()}
 ctx.restore();
}
