// Sticky Wars: the rivals, a row of duels beside the levels. Every rival has one unit that you do not have yet; beat him and
// it is yours for the next duel. Everybody fights with the same upgrades (rank DCAMP of everything, like the daily challenge)
// and always on Normal, so what you know counts and not what you own. Stars, but no upgrade points.
// save.duel: {won: rivals beaten, g: {index: star bits}, best: {index: fastest win in s}}
// A rival: [name, line about him, his unit, level fields, rival fields (see rival.js)]
//  units: what he can buy and from which second   plan: what he builds, in order   first: earliest march   min: smallest army
//  he marches with (in gold)   men: how many men he keeps at home while he builds (1 is normal)   calm: seconds in which his patience runs out
const DUEL_LI=SURV_LI+1,DUEL_FROM=3;
const DUELISTS=[
 ['The Hothead','He has a bow, a short temper and no plan at all. Expect him early. Expect him often.','archer',
  {base:1800,goals:[['t',180],['base',70]]},
  {gold:450,inc:1.5,hpm:1.45,eye:.2,nerve:.75,guard:0,watch:.5,first:35,min:200,calm:70,units:[['sword',0],['archer',0]],plan:['market','range','market','barracks','market','range']}],
 ['The Worrier','He hides behind shields and towers and hopes that you go away.','shield',
  {base:2200,et:2,goals:[['t',180],['lost',30]]},
  {gold:600,inc:1.6,hpm:1.6,eye:.5,nerve:1.9,guard:.5,watch:1,first:110,min:700,calm:240,units:[['sword',0],['archer',0],['shield',20]],plan:['tower','market','tower','barracks','market','tower','range','market','market']}],
 ['The Miser','Counts his gold twice a day. Has hired hardly anybody, because people cost money.','spear',
  {base:2600,goals:[['t',225],['tower',0]]},
  {gold:400,inc:3,hpm:1.6,eye:.6,nerve:1.3,guard:.3,watch:0,men:.4,first:100,min:900,calm:200,units:[['sword',0],['archer',0],['spear',60]],plan:['market','market','market','market','barracks','market','market','range','tower','market','barracks']}]];
// the units you have when you meet rival i
const duelMen=i=>['sword',...DUELISTS.slice(0,i).map(d=>d[2])];
const DUELS=DUELISTS.map(([name,tip,unit,f,rival],i)=>({name,tip,unit,duel:i+1,fix:1,el:2,iv:1e9,n:0,types:rival.units.map(u=>u[0]),et:1,hp:1,gold:350,only:duelMen(i),rival,...f}));
const duelSave=()=>{let d=save.duel;if(!d||typeof d!='object')d=save.duel={};d.won=Math.max(0,Math.min(99,Math.floor(+d.won||0)));for(const k of['g','best'])if(!d[k]||typeof d[k]!='object')d[k]={};return d};
function duelDone(win){
 if(!win)return;const d=duelSave(),i=G.L.duel-1,old=d.g[i]|0,now=goalsMet();G.now=now;G.first=d.won<=i;G.fresh=bits(old|now)-bits(old);
 d.g[i]=old|now;d.won=Math.max(d.won,i+1);const b=+d.best[i];if(!b||G.t<b)d.best[i]=Math.round(G.t);store()}
const duelGoals=(i,now=0)=>{const g=duelSave().g[i]|0;return`<ul class="goals">${[0,1,2].map(k=>{const b=1<<k,has=g&b,[kind,v]=k?DUELS[i].goals[k-1]:[];return`<li class="${has?'on':''}${now&b?' now':''}"><i>${has?'★':'☆'}</i>${k?GOAL[kind][0](v):'beat him'}</li>`}).join('')}</ul>`};
function duelEnd(win){
 const L=G.L,i=L.duel-1,d=duelSave(),more=i+1<DUELS.length,why=win?null:lossWhy(),gift=win&&G.first;
 $('ovin').innerHTML=`<div class="hd"><h1>${win?'Victory!':'Defeat'}</h1><span>Rival ${i+1} · ${L.name}</span></div>
 ${gift?`<canvas id="demo" aria-label="${UT[L.unit].n} in action"></canvas><p><b>The ${UT[L.unit].n} is yours.</b> ${MEET[L.unit][0]}</p>`:''}
 ${win?`<p class="stars" aria-label="${bits(d.g[i])} of 3 stars">${starTxt(bits(d.g[i]))}</p>${duelGoals(i,G.now)}`:`<p>${why[0]}</p><p class="tip"><b>Try this:</b> ${why[1]}</p>`}
 <div class="stats"><span>Time<b>${fmt(G.t)}</b></span><span>Attacks<b>${G.wave}</b></span><span>Killed<b>${G.kills}</b></span><span>Lost<b>${G.lost}</b></span></div>
 <p class="acts">${win&&more?`<button class="main" onclick="go(${DUEL_LI+i+1})">Next rival</button>`:''}<button onclick="go(${DUEL_LI+i})">Again</button><button onclick="showDuels()">Rivals</button></p>`;
 if(gift)DEMO={t:L.unit,g:null}}
function showDuels(){
 DEMO=null;camp=null;const d=duelSave();
 $('ov').className='';$('ovin').className='in';$('ov').style.display='block';$('ov').scrollTop=0;
 $('ovin').innerHTML=`<div class="chd"><button onclick="showMenu()" aria-label="Back to the menu">‹ Menu</button><h1>Rivals</h1><span class="pts"><b>${Math.min(d.won,DUELS.length)}</b> of ${DUELS.length}</span></div>
 <p class="sub">They have what you have, plus one thing you do not. Beat them and it is yours. Everybody fights with the same upgrades. Stars here are for honour, not for points.</p>
 <p class="sub">Your men: <b>${duelMen(Math.min(d.won,DUELS.length)).map(t=>UT[t].n).join(', ')}</b></p>
 ${DUELS.map((L,i)=>{const lk=i>d.won,b=+d.best[i];return`<div class="row${lk?' lk':''}"><span><b class="num">${i+1}</b>&nbsp; ${lk?'Somebody else':L.name}${b?` <span class="ok">best ${fmt(b)}</span>`:''}<small>${lk?'Beat the one before him first · locked':L.tip}</small>${lk?'':`<small>Has: <b>${UT[L.unit].n}</b>${i<d.won?', and now so do you':''}</small>${duelGoals(i)}`}</span><button ${lk?'disabled':''} onclick="go(${DUEL_LI+i})">Fight</button></div>`}).join('')}
 <p class="acts"><button onclick="showMenu()">Menu</button></p>`}
const duelDoor=()=>{const lk=save.done<DUEL_FROM,d=duelSave(),n=Math.min(d.won,DUELS.length);return`<div class="row${lk?' lk':''}"><span><b class="num">Rivals</b><small>${lk?`Enemies who play the game like you do. Win level ${DUEL_FROM} first · locked`:n?`${n} of ${DUELS.length} beaten`:'Enemies who play the game like you do. Beat them, get their men'}</small></span>${lk?'':'<button onclick="showDuels()">View</button>'}</div>`};
