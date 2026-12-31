// Sticky Wars: the rival (level field rival). No waves: the enemy plays the game himself. He has gold and income like you,
// buys units, builds Markets, Barracks and towers, saves up at home and marches when he thinks he can win.
// What he builds can be broken, and that costs him real income. The same goes for what you build.
// Both camps grow outward from the base, one place (slot) per building. New towers go to the edge, and an army on Hold
// stands just outside the edge (line). A building that was broken costs half to build again.
// All his choices are in rivalThink().
// L.rival: {gold, inc: income multiplier, hpm: HP multiplier of his units, eye: chance that he buys what beats your army
//  instead of just something, nerve: how much stronger than you he wants to be before he marches (lower is bolder)}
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
const rivalNew=c=>({gold:c.gold,b:[],bt:{barracks:0,range:0},w:0,a:0,since:0,think:0,went:0,foeX:1e9,mf:0,tw:[0],ruin:{},lost:0,built:0});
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
 for(const k of RPLAN)if(have[k]-->0)continue;else if(k!='tower'||G.etcd.length<4)return k;return null}
function rivalPick(){
 const can=RAGE.filter(([,t])=>G.t>=t).map(a=>a[0]);
 if(rnd()<G.L.rival.eye){const n={};for(const u of G.u)if(!u.team){const k=RBEATS[u.t];if(can.includes(k))n[k]=(n[k]||0)+1}
  for(const k in n)n[k]/=1+G.u.filter(u=>u.team&&u.t==k).length;
  const k=Object.keys(n).sort((a,b)=>n[b]-n[a])[0];if(k)return k}
 return can[Math.floor(rnd()*can.length)]}
function rivalThink(){
 const R=G.R,C=G.L.rival,mine=worth(1),home=worth(1,u=>!u.go),yours=worth(0),near=worth(0,u=>u.x>EB-900),n=rArmy(),danger=near>home*.8&&near>150;
 // spend: a small guard first, then the plan, and everything on units when you are at his door
 const guard=Math.min(14,3+G.t/18),want=danger||n<guard?null:rivalWant();
 if(want)rivalBuild(want);
 else if(n<CAP-2){R.next=R.next||rivalPick();for(let i=0;i<4&&R.gold>=UT[R.next].cost&&rArmy()<CAP;i++){R.gold-=UT[R.next].cost;rSpawn(R.next);R.next=rivalPick()}}
 else{const k=R.w<=R.a?'w':'a',c=Math.round(150*Math.pow(1.8,R[k]));if(R.gold>=c){R.gold-=c;R[k]++}}
 const away=G.u.filter(u=>u.team&&u.go);
 if(away.length){ // turn back when it goes wrong, unless your base is nearly down
  if(worth(1,u=>u.go)<R.went*.3&&yours>worth(1,u=>u.go)*1.5&&G.pb>G.pbMax*.3){for(const u of away)u.go=0;R.since=0}
  // you are at his door while his men are out: everybody who is not at your base yet comes back
  else if(near>home*1.2&&near>400)for(const u of away)if(u.x>PB+900)u.go=0;
  return}
 // march (never in the first minute): strong enough, or tired of waiting. He gets less patient, so sitting still does not keep him away
 const need=(yours+G.b.tower*130)*Math.max(.55,C.nerve-R.since/150);
 if(G.t>60&&R.since>12&&!danger&&n>=7&&(home>=need&&home>=450||n>=CAP-3)){const go=G.u.filter(u=>u.team&&u.hp>0).sort((a,b)=>a.x-b.x),stay=n>=CAP-3?.15:C.guard||0;go.splice(Math.ceil(go.length*(1-stay)));for(const u of go)u.go=1;R.went=worth(1,u=>u.go);R.since=0;G.wave++;say(G.wave==1?'He is coming!':['Here he comes again!','He has been saving up. Here he comes!','He is on his way!'][G.wave%3],2.5);sfx('spell')}
}
function rivalStep(dt){
 const R=G.R;R.gold+=rIncome()*dt;R.since+=dt;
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
 if(team){G.R.lost++;G.R.b=G.R.b.filter(o=>o!=b)}else{G.own=G.own.filter(o=>o!=b);G.b[b.k]--;G.razed++}G.px.push({x:b.x,y:GY+8,k:.4});sfx('boom',b.x);
 if(!team)say(`Your ${BLD[b.k].n} is gone! Building it again costs half.`,2.5);
 else if(!G.msg)say(b.k=='market'?'His Market is gone. He will feel that.':`His ${BLD[b.k].n} is gone.`,2)}
// both camps: the same buildings, yours in gold and his in ink
function drawCamps(){
 ctx.font='700 14px '+HEAD;ctx.textAlign='center';ctx.lineWidth=2;
 for(const team of[0,1])for(const b of campOf(team)){ctx.strokeStyle=INK;ctx.fillStyle=b.fl>0?(team?'#E8A200':RED):team?'#3B352D':GOLD;ctx.fillRect(b.x-13,GY-28,26,28);ctx.strokeRect(b.x-13,GY-28,26,28);ctx.fillStyle=team?PAPER:INK;ctx.fillText(RB[b.k].s,b.x,GY-9);
  if(b.hp<b.max){ctx.fillStyle='#fff';ctx.fillRect(b.x-14,GY-38,28,5);ctx.fillStyle=team?INK:RED;ctx.fillRect(b.x-13,GY-37,26*Math.max(0,b.hp/b.max),3)}}}
