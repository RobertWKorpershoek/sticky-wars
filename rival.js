// Sticky Wars: the rival (level field rival). No waves: the enemy plays the game himself. He has gold and income like you,
// buys units, builds Markets, Barracks and towers, saves up at home and marches when he thinks he can win.
// What he builds can be broken, and that costs him real income. The same goes for what you build.
// Both camps grow outward from the base, one place (slot) per building. New towers go to the edge, and an army on Hold
// stands just outside the edge (line). A building that was broken costs half to build again.
// All his choices are in rivalThink().
// L.rival: {gold, inc: income multiplier, hpm: HP multiplier of his units, eye: chance that he buys what beats your army
//  instead of just something, watch: how big his army at home must be next to yours before he spends on buildings, nerve: how much stronger than you he wants to be before he marches (lower is bolder)}
const RB={market:{cost:180,hp:260,x:1.45,s:'M'},barracks:{cost:220,hp:340,x:1.6,s:'B'},range:{cost:300,hp:300,x:1.6,s:'R'},library:{cost:200,hp:260,x:1.3,s:'L'}};
// what he wants to own, in this order; tower is one more enemy tower (max 4)
const RPLAN=['market','barracks','market','tower','range','market','market','tower','barracks','market','tower'];
const RBEATS={sword:'mage',archer:'shield',spear:'archer',mage:'rider',shield:'mage',rider:'spear',monk:'rider'};
const RAGE=[['sword',0],['archer',0],['shield',45],['spear',75],['mage',120],['rider',120]]; // from which second he can buy what
const mirror=x=>PB+EB-x,slotX=(team,i)=>team?mirror(PB+130+i*38):PB+130+i*38;
const campOf=team=>team?G.R.b:G.own,towersOf=team=>team?G.R.tw:G.tw;
const usedSlots=team=>[...campOf(team).map(b=>b.i),...towersOf(team)];
function freeSlot(team,edge){const s=usedSlots(team);if(edge)return Math.max(-1,...s)+1;let i=0;while(s.includes(i))i++;return i}
// where an army on Hold stands, seen from its own side
const line=team=>G.R?Math.max(HOLD,slotX(0,Math.max(0,...usedSlots(team)))+55):HOLD;
const WALL=1.6; // HP multiplier of your own buildings
function addWall(team,k){if(k=='tower'){towersOf(team).push(freeSlot(team,1));return}
 const i=freeSlot(team),hp=RB[k].hp*(team?G.L.rival.hpm:WALL);campOf(team).push({k,i,x:slotX(team,i),hp,max:hp,fl:0});const r=team?G.R.ruin:G.ruin;if(r[k])r[k]--}
const rivalNew=c=>({gold:c.gold,b:[],bt:{barracks:0,range:0},w:0,a:0,since:0,out:0,raid:null,think:0,went:0,foeX:1e9,mf:0,tw:[0],ruin:{},ab:70,rain:null,lost:0,built:0});
const rCount=k=>k=='tower'?G.etcd.length:G.R.b.filter(b=>b.k==k).length;
const rCost=k=>Math.round(k=='tower'?150*(1+.25*G.etcd.length):RB[k].cost*Math.pow(RB[k].x,rCount(k))*(G.R.ruin[k]?.5:1));
const rIncome=()=>(7+3*rCount('market'))*G.L.rival.inc;
// what an army is worth: its price, counted by the health that is left
const worth=(team,f=()=>true)=>{let n=0;for(const u of G.u)if(u.team==team&&u.hp>0&&f(u))n+=UT[u.t].cost*(.4+.6*u.hp/u.max);return n};
const rArmy=()=>{let n=0;for(const u of G.u)if(u.team&&u.hp>0)n++;return n};
const rSpawn=t=>{spawn(1,t,G.L.rival.hpm*(1+.1*G.R.a));G.u[G.u.length-1].go=0};
function rivalBuild(k){
 const c=rCost(k);if(G.R.gold<c)return false;G.R.gold-=c;G.R.built++;
 if(k=='tower')G.etcd.push(0);addWall(1,k);return true}
// the first thing in the plan that he does not have (any more)
function rivalWant(){const have={tower:rCount('tower')-(G.L.et??1),market:rCount('market'),barracks:rCount('barracks'),range:rCount('range')};
 for(const k of G.L.rival.plan||RPLAN)if(have[k]-->0)continue;else if(k!='tower'||G.etcd.length<4)return k;return null}
function rivalPick(){
 const mk=G.L.rival.monks;let can=(G.L.rival.units||RAGE).filter(([,t])=>G.t>=t).map(a=>a[0]);
 // Monks only as helpers, one per so many men
 if(mk&&can.includes('monk')){if(rArmy()>=(G.u.filter(u=>u.team&&u.t=='monk').length+1)*mk)return'monk';can=can.filter(t=>t!='monk')}
 const fan=G.L.rival.fan;if(fan&&can.includes(fan[0])&&rnd()<fan[1])return fan[0]; // his favourite
 if(rnd()<G.L.rival.eye){const n={};for(const u of G.u)if(!u.team){const k=RBEATS[u.t];if(can.includes(k))n[k]=(n[k]||0)+1}
  for(const k in n)n[k]/=1+G.u.filter(u=>u.team&&u.t==k).length;
  const k=Object.keys(n).sort((a,b)=>n[b]-n[a])[0];if(k)return k}
 return can[Math.floor(rnd()*can.length)]}
function rivalThink(){
 const R=G.R,C=G.L.rival,mine=worth(1),home=worth(1,u=>!u.go),yours=worth(0),near=worth(0,u=>u.x>EB-900),n=rArmy(),danger=near>home*.8&&near>150;
 // spend: a small guard first, then the plan, and everything on units when you are at his door
 // he looks at your army too: is it bigger than what he has at home, then building can wait
 const guard=Math.min(14,3+G.t/18)*(C.men??1),want=danger||n<guard||home<yours*(C.watch||0)?null:rivalWant();
 if(want)rivalBuild(want);
 else if(n<CAP-2){R.next=R.next||rivalPick();for(let i=0;i<4&&R.gold>=UT[R.next].cost&&rArmy()<CAP;i++){R.gold-=UT[R.next].cost;rSpawn(R.next);R.next=rivalPick()}}
 else{const k=R.w<=R.a?'w':'a',c=Math.round(150*Math.pow(1.8,R[k]));if(R.gold>=c){R.gold-=c;R[k]++}}
 const away=G.u.filter(u=>u.team&&u.go);
 if(away.length){
  // a raid is over as soon as something of yours is broken
  if(R.raid!=null&&G.razed>R.raid){R.raid=null;for(const u of away)u.go=0;say('He got what he came for.',2);return} // turn back when it goes wrong, unless your base is nearly down
  if(worth(1,u=>u.go)<R.went*.3&&yours>worth(1,u=>u.go)*1.5&&G.pb>G.pbMax*.3){for(const u of away)u.go=0;R.since=0}
  // you are at his door while his men are out: everybody who is not at your base yet comes back
  else if(near>home*1.2&&near>400)for(const u of away)if(u.x>PB+900)u.go=0;
  return}
 R.raid=null;R.out+=.5;
 if(C.raid&&G.t>C.raid&&R.out>=C.raid&&!danger&&G.own.length){const q=G.u.filter(u=>u.team&&u.hp>0&&u.t=='rider');
  if(q.length>=3){for(const u of q)u.go=1;R.out=0;R.raid=G.razed;R.went=worth(1,u=>u.go);say('Riders! They are after your buildings.',2.5);sfx('spell');return}}
 // march (never before C.first, normally a minute): strong enough, or tired of waiting. He gets less patient, so sitting still does not keep him away
 const need=(yours+G.b.tower*130)*Math.max(Math.min(.55,C.nerve),C.nerve-R.since/(C.calm||150));
 if(G.t>(C.first||60)&&R.since>12&&!danger&&n>=(C.first<60?4:7)&&(home>=need&&home>=(C.min||450)||n>=CAP-3)){const go=G.u.filter(u=>u.team&&u.hp>0).sort((a,b)=>a.x-b.x),stay=n>=CAP-3?.15:C.guard||0;go.splice(Math.ceil(go.length*(1-stay)));for(const u of go)u.go=1;R.went=worth(1,u=>u.go);R.since=0;G.wave++;say(G.wave==1?'He is coming!':['Here he comes again!','He has been saving up. Here he comes!','He is on his way!'][G.wave%3],2.5);sfx('spell')}
}
// his own Arrow Rain (L.rival.rain: damage), on the thickest crowd of yours. The arrows hang in the air for RFALL seconds
const RFALL=1.1,RWIDE=300;
function rivalRain(dt){
 const R=G.R,C=G.L.rival;if(!C.rain)return;
 if(R.rain){if((R.rain.k-=dt)>0)return;const x=R.rain.x;R.rain=null;
  for(const u of G.u)if(!u.team&&u.hp>0&&Math.abs(u.x-x)<RWIDE){hit(u,C.rain*vs('tower',u.t)*dif().dmg,1);u.fl=.12}sfx('arrow',x);return}
 if((R.ab-=dt)>0)return;R.ab=1;let n=0,x=0;
 for(const u of G.u)if(!u.team){let c=0;for(const o of G.u)if(!o.team&&Math.abs(o.x-u.x)<RWIDE)c++;if(c>n){n=c;x=u.x}}
 if(n>=10){R.ab=AB.cd;R.rain={x,k:RFALL};say('Arrows! He has them too.',1.6);sfx('arrow',x)}}
// drawn like yours, in ink
function drawRivalRain(){
 const r=G.R&&G.R.rain;if(!r)return;const p=1-r.k/RFALL;ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.beginPath();
 for(let x=r.x-RWIDE;x<r.x+RWIDE;x+=22){const y=-20+p*(GY+10),o=(x*7)%30;ctx.moveTo(x+6,y-o-18);ctx.lineTo(x,y-o)}ctx.stroke()}
// duels: archers on both castles shoot at whoever comes close, so a base does not fall to the first few men
const KEEP={r:230,dmg:16,cd:.4};
function keeps(dt){
 for(const team of[0,1]){if((G.keep[team]-=dt)>0)continue;const x=team?EB:PB;let tg=null,d=KEEP.r;
  for(const o of G.u)if(o.team!=team&&o.hp>0&&Math.abs(o.x-x)<d){d=Math.abs(o.x-x);tg=o}
  if(!tg)continue;G.keep[team]=KEEP.cd;const m=vs('tower',tg.t);spark(tg,m);hit(tg,m*KEEP.dmg,1);
  G.pr.push({k:'arrow',x0:x,y0:GY-130,x1:tg.x,y1:bodyY(tg),t:0,T:Math.max(.1,d/760),arc:d*.08,tg,team});sfx('arrow',x)}}
function rivalStep(dt){
 if(G.L.duel)keeps(dt);
 rivalRain(dt);if(G.over)return;const R=G.R;R.gold+=rIncome()*dt;R.since+=dt;
 for(const k of['barracks','range']){const c=rCount(k);if(c){R.bt[k]=Math.min(7,R.bt[k]+dt*c);if(R.bt[k]>=7&&rArmy()<CAP){R.bt[k]=0;rSpawn(k=='barracks'?'sword':'archer')}}}
 let f=-1e9,m=1e9;for(const u of G.u){const d=UT[u.t];if(!u.team){if(u.x>f)f=u.x}else if(!u.go&&!d.shot&&!d.prey&&u.x<m)m=u.x}
 for(const b of[...R.b,...G.own])if(b.fl>0)b.fl-=dt;
 R.foeX=mirror(f);R.mf=mirror(m);
 if((R.think-=dt)<=0){R.think=.5;rivalThink()}
}
// the building of the other side that a unit runs into, if any
function rivalWall(u,rng){let w=null,d=rng+14;for(const b of campOf(1-u.team)){const q=Math.abs(b.x-u.x);if(b.hp>0&&q<d){d=q;w=b}}return w}
function hitWall(b,dm,team){
 b.hp-=dm;b.fl=.12;if(b.hp>0||b.dead)return;b.dead=1;const r=team?G.R.ruin:G.ruin;r[b.k]=(r[b.k]||0)+1;
 // duels: the rubble is worth half the price at once, for both sides, so whoever falls behind can still turn it around
 if(G.L.duel){const c=RB[b.k].cost*.5;if(team)G.R.gold+=c;else{G.gold+=c;G.ft.push({x:b.x,y:0,s:'+'+c,c:'#9a6b00',k:1})}}
 if(team){G.R.lost++;G.R.b=G.R.b.filter(o=>o!=b)}else{G.own=G.own.filter(o=>o!=b);G.b[b.k]--;G.razed++}G.px.push({x:b.x,y:GY+8,k:.4});sfx('boom',b.x);
 if(!team)say(`Your ${BLD[b.k].n} is gone! Building it again costs half.`,2.5);
 else if(!G.msg)say(b.k=='market'?'His Market is gone. He will feel that.':`His ${BLD[b.k].n} is gone.`,2)}
// both camps: the same buildings, yours in gold and his in ink
function drawCamps(){
 ctx.font='700 14px '+HEAD;ctx.textAlign='center';ctx.lineWidth=2;
 for(const team of[0,1])for(const b of campOf(team)){ctx.strokeStyle=INK;ctx.fillStyle=b.fl>0?(team?'#E8A200':RED):team?'#3B352D':GOLD;ctx.fillRect(b.x-13,GY-28,26,28);ctx.strokeRect(b.x-13,GY-28,26,28);ctx.fillStyle=team?PAPER:INK;ctx.fillText(RB[b.k].s,b.x,GY-9);
  if(b.hp<b.max){ctx.fillStyle='#fff';ctx.fillRect(b.x-14,GY-38,28,5);ctx.fillStyle=team?INK:RED;ctx.fillRect(b.x-13,GY-37,26*Math.max(0,b.hp/b.max),3)}}}
