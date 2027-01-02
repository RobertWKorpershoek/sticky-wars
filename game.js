// Sticky Wars: data, game rules and DOM UI. Drawing, camera and input: view.js. Sound: sound.js.
const $=id=>document.getElementById(id);
const W=2400,GY=340,PB=90,EB=2310,HOLD=PB+200,VH=420;
let VW=960; // width of the field that is in view; view.js fits it to the screen
// lv: the level (index) that introduces the unit, for you and for the enemy. In that level you can buy it right away,
// later levels ask for the research in need. The order is also the order of the keys 1-7
const UT={
 sword:{n:'Swordsman',lv:0,cost:50,hp:60,dmg:7,rng:24,cd:.7,spd:60,col:'#444',bounty:20},
 archer:{n:'Archer',lv:1,cost:80,hp:40,dmg:6,rng:170,cd:.9,spd:50,col:'#2a6',bounty:25,shot:'arrow'},
 shield:{n:'Shieldbearer',lv:2,cost:100,hp:170,dmg:7,rng:24,cd:.9,spd:50,col:'#444',bounty:35,need:'shield'},
 spear:{n:'Spearman',lv:3,cost:160,hp:140,dmg:16,rng:44,cd:.9,spd:55,col:'#C30A14',bounty:45,need:'spear'},
 mage:{n:'Mage',lv:4,cost:200,hp:55,dmg:30,rng:165,cd:1.8,spd:45,col:'#82c',bounty:60,need:'mage',splash:40,shot:'orb'},
 rider:{n:'Rider',lv:5,cost:150,hp:100,dmg:12,rng:28,cd:.8,spd:105,col:'#444',bounty:45,need:'shield',prey:170},
 monk:{n:'Monk',lv:6,cost:120,hp:50,heal:12,rng:110,cd:1.2,spd:50,col:'#b07d00',bounty:30,need:'monk'},
 // enemy-only units (foe): never in the buy bar. siege: ignores units, only bombards the base (from outside tower range)
 giant:{n:'Giant',hp:400,dmg:30,rng:32,cd:1.8,spd:30,col:'#333',bounty:150,foe:1,sz:1.6,splash:20},
 cat:{n:'Catapult',hp:140,dmg:24,rng:500,cd:4.5,spd:24,col:'#7a5230',bounty:100,foe:1,siege:2.5,shot:'rock'},
 // boss of level 9 (L.boss)
 // His trick is the slam (SLAM): he lifts his club, a red patch shows where it lands. Whoever is on Hold runs out of it.
 // If he hits nobody the club is stuck and he takes double damage until he has pulled it out
 king:{n:'Giant King',hp:3000,dmg:40,rng:40,cd:1.6,spd:26,col:'#333',bounty:500,foe:1,sz:2.3,splash:45}
};
const PU=Object.keys(UT).filter(t=>!UT[t].foe); // same order as the keys 1-7
const T4=['sword','archer','spear','mage'],T5=[...T4,'shield'],T6=[...T5,'rider'];
// Counters: damage multiplier of attacker against target. Spear > rider > archer > spear; rider > mage > shield > archer.
// 'tower' is every tower and the Arrow Rain. A shield stops arrows, not magic
const VS={spear:{rider:2},rider:{archer:2,mage:3,monk:2,cat:3},mage:{shield:1.6,rider:.5},archer:{shield:.4,spear:1.5},tower:{shield:.7}};
const vs=(a,t)=>VS[a]&&VS[a][t]||1;
const SLAM={wait:7,warn:2.4,r:125,dmg:150,stuck:5};
// Nobody explains the counters in the game: you meet every unit on a card with a small real fight (MEET), see the next
// wave coming as a figure, and see sparks when a hit counts extra or a shield stops an arrow.
// MEET: [line, demo fight]. demo: [team, unit, x, hp multiplier] around x=0, played by the normal rules
const MEET={
 archer:['Likes to keep his distance. Literally. Put someone in front of him, because up close he is hopeless.',[[0,'archer',-70,1],[0,'archer',-95,1],[0,'archer',-120,1],[1,'sword',150,.6],[1,'sword',185,.6],[1,'sword',220,.6]]],
 shield:['Not fast and not strong. But arrows? Arrows are what he gets out of bed for.',[[0,'shield',-40,1],[1,'archer',110,.17],[1,'archer',132,.17],[1,'archer',154,.17]]],
 spear:['His spear is longer than your patience. To hit him you have to get past the pointy end first.',[[0,'spear',-80,1],[1,'sword',80,.8],[1,'sword',115,.8],[1,'sword',150,.8]]],
 mage:['One bang, many victims. Hiding behind a shield will not help.',[[0,'mage',-90,1],[0,'mage',-115,1],[1,'shield',95,.55],[1,'shield',108,.55],[1,'shield',121,.55]]],
 rider:['Rides straight through the front row, right at the shooters. Afraid of nothing, except pointy sticks.',[[0,'rider',-150,1.6],[1,'shield',-10,1],[1,'mage',90,.9],[1,'archer',120,.6]]],
 king:['He hits hard. Very hard. But watch what happens when nobody is standing there.',[[1,'king',70,.75],[0,'sword',-40,3],[0,'sword',-60,3],[0,'spear',-75,3],[0,'spear',-90,3]]],
 monk:['Does not fight. Patches up those who do. Prefers to stay a few steps behind the rest.',[[0,'monk',-70,1],[0,'monk',-90,1],[0,'sword',-20,1],[1,'sword',20,1.3]]]
};
// sp: special enemies, {type: every n-th wave}
// Every level after the first has a twist that asks for a different plan (shown in the menu and at the start):
//  deadline: seconds until the enemy main army (army) arrives       siege: {dur,iv,n} enemies every iv s for dur s at the start
//  noInc: no passive income and no Markets; kill gold is bty         survive: win by holding out this many seconds
//  etd: enemy tower damage multiplier                                incM/knM/resM: income, Knowledge and research cost multipliers
//  counter: hitting the enemy base sends an extra wave, cx times the normal size (at most every counter s)
//  boss: {f,t} the Giant King comes when the enemy base drops under f of its HP, or at t s, whichever is first
//  boss2: {f,dt} his brother comes under f, or dt s after the first one
//  rival: the enemy plays the game himself instead of sending waves, see rival.js
//  camps: groups of n enemies asleep at a random spot between a and b. A group wakes up when one of your units comes
//  within WAKE, or when it gets hurt      fog: how far you see past your front unit      night: the fog is dark
// goals: the second and third star; the first is for winning. [kind, value], see GOAL. They pull in different directions,
// so you usually need another plan for each, and they add up over several games
const GOAL={
 waves:[v=>`reach wave ${v}`,v=>G.wave>=v],
 t:[v=>`win within ${fmt(v)}`,v=>G.t<=v],
 tower:[v=>v?`win with at most ${v} Archer Towers`:'win without an Archer Tower',v=>G.b.tower<=v],
 lost:[v=>`lose at most ${v} units`,v=>G.lost<=v],
 razed:[v=>v?`lose at most ${v} buildings`:'do not lose a single building',v=>G.razed<=v],
 base:[v=>`keep your base above ${v}%`,v=>G.pb>=G.pbMax*v/100],
 rush:[v=>`break the base within ${fmt(v)} of your first hit`,v=>G.t-G.hitT<=v],
 nosword:[()=>'do not buy a single Swordsman',()=>!G.bought.sword],
 calls:[v=>`trigger at most ${v} extra waves`,v=>G.cn<=v],
 miss:[v=>`make the Giant King miss ${v} times`,v=>G.miss>=v]};
// how a goal stands during the game: [1 on course, 0 not yet, -1 lost for this game, text for the strip on the field]
const LIVE={
 waves:v=>[G.wave>=v?1:0,`wave ${G.wave}/${v}`],
 t:v=>G.t<=v?[1,fmt(Math.ceil(v-G.t))+' left']:[-1,fmt(v)+' missed'],
 tower:v=>[G.b.tower<=v?1:-1,v?`towers ${G.b.tower}/${v}`:G.b.tower?'tower built':'no tower'],
 lost:v=>[G.lost<=v?1:-1,`lost ${G.lost}/${v}`],
 razed:v=>[G.razed<=v?1:-1,v?`buildings lost ${G.razed}/${v}`:G.razed?'building lost':'no building lost'],
 base:v=>{const p=Math.max(0,Math.floor(100*G.pb/G.pbMax));return[G.pb>=G.pbMax*v/100?1:-1,`base ${p}% (min. ${v}%)`]},
 rush:v=>!G.hitT?[1,`break in ${fmt(v)}`]:G.t-G.hitT<=v?[1,fmt(Math.ceil(v-G.t+G.hitT))+' left']:[-1,'too slow'],
 nosword:()=>[G.bought.sword?-1:1,G.bought.sword?'Swordsman bought':'no Swordsman'],
 calls:v=>[G.cn<=v?1:-1,`triggered ${G.cn}/${v}`],
 miss:v=>[G.miss>=v?1:0,`misses ${G.miss}/${v}`]};
const LEVELS=[
 {name:'First skirmish',iv:20,n:1,types:['sword'],hp:1,base:800,gold:100,goals:[['t',195],['tower',0]]},
 {name:'Ambush',iv:19,n:2,types:['sword','archer'],hp:1.3,base:1100,gold:150,goals:[['t',150],['lost',10]],
  deadline:180,army:{n:28,types:['sword','archer'],hpm:2.4},
  tip:'The enemy main army arrives at 3:00 and is nearly unstoppable. Break the base before then.'},
 {name:'Siege',iv:18,n:2,types:['sword','archer','shield'],hp:1.4,base:1400,gold:300,goals:[['t',240],['tower',2]],
  siege:{dur:90,iv:7,n:4,types:['sword','archer']},
  tip:'You start in the middle of an attack: enemies every 7 seconds for 90 seconds. Defend first (towers, units), build later.'},
 {name:'Raiders',iv:18,n:2,types:['sword','archer','spear'],hp:1.1,base:1800,gold:500,goals:[['t',250],['tower',0]],
  noInc:1,bty:1.3,
  tip:'No passive income and no Markets: kills are your only gold. Barracks and Archery Range make free units.'},
 {name:'Hold out',iv:17,n:3,g:1.1,types:T5,hp:1.55,base:1e9,gold:250,goals:[['base',80],['tower',2]],
  survive:360,
  tip:'The enemy base cannot fall: survive for 6 minutes. Keep your base healthy for an extra star.'},
 {name:'Fortress',iv:28,n:5,g:.5,types:T6,hp:2.35,base:3500,gold:250,et:4,etd:1.2,goals:[['t',300],['rush',15]],
  tip:'Four enemy towers and a heavy base, but few waves. Take your time to build an economy, then break through in one go.'},
 {name:'Arms race',iv:16,n:4,g:.42,types:T6,sp:{giant:4},hp:2.25,base:3800,gold:250,goals:[['t',225],['nosword',0]],
  incM:.5,knM:2.5,resM:.5,
  tip:'Little gold, but Knowledge flows and research is half price. Win with technology, not numbers. Watch out for the Giant.'},
 {name:'Counterattack',iv:18,n:4,g:.45,types:T6,sp:{cat:3,giant:6},et:2,hp:2.75,base:4400,gold:300,goals:[['t',285],['calls',3]],
  counter:12,cx:1.8,
  tip:'Every time you hit the enemy base, the enemy sends an extra big wave (at most every 12 s). Break through in one blow. New: the Catapult, which shells your base from beyond your towers.'},
 {name:'Final battle',iv:16,n:4,g:.37,types:T6,sp:{giant:4,cat:4},et:2,hp:2.65,base:5200,gold:400,goals:[['t',345],['miss',2]],
  siege:{dur:45,iv:9,n:3},boss:{f:.4,t:420},
  tip:'First an attack, then the Giant King: he comes when the enemy base drops below 40%, or at 7:00. Too early and you wake him, too late and he comes anyway. Be ready.'},
 {name:'Night',iv:17,n:4,g:.4,types:T6,sp:{giant:5},et:2,hp:3.2,base:4800,gold:400,goals:[['t',225],['lost',50]],
  night:1,fog:190,camps:{n:9,hpm:1.2,at:[[950,1150],[1300,1500],[1650,1850]]},
  tip:'You see no further than your front line. Three camps are asleep out there, somewhere else every time. Try not to wake everybody at once.'},
 {name:'Two crowns',iv:16,n:4,g:.36,types:T6,sp:{giant:5,cat:5},et:3,hp:3.3,base:7000,gold:500,goals:[['t',330],['miss',4]],
  boss:{f:.6,t:330},boss2:{f:.3,dt:75},
  tip:'The Giant King comes when the enemy base drops below 60%, or at 5:30. He has a brother, who comes below 30%, or 75 seconds later. They do not take turns politely.'},
 {name:'The rival',iv:1e9,n:0,types:T6,et:1,hp:1,base:4500,gold:400,goals:[['t',240],['tower',0]],
  rival:{gold:1100,inc:2.7,hpm:2.9,eye:.85,nerve:1.1,guard:.25,watch:1,rain:50},
  tip:'No waves today. This one has gold of his own: he buys, builds, saves up and picks his moment. Whatever he builds, you can break. He has the same plans for yours.'}
];
const KING_LI=8,ENDLESS_FROM=9; // the level where you first meet the king, and the levels to win before Endless opens
// endless mode (after level 9): the enemy base cannot fall, survive as many waves as you can. Record in save.endless
const ENDLESS={name:'Endless',endless:1,el:9,iv:15,n:4,g:.5,types:T6,sp:{giant:4,cat:5},et:4,hp:1.7,base:1e9,gold:350};
// The catapult stops at x<=615; towers stand at x=180/235/290/345 (range 260, with research 364), so only towers 3 and 4 reach it
const WARN={king:'The Giant King!',giant:'A Giant approaches! Slow, but very strong.',cat:'A Catapult! It shells your base from beyond your towers: attack it, or build at least 3 towers and research Towers +40% range.'};
// permanent upgrades: one star is one point, so there are 36. Six ranks each, the next one costs RANK[current rank] points
// (12 for a full upgrade): you cannot have everything, so what you leave out matters too.
// A rank that costs more also does more (WORTH, in first ranks), so going deep is as good a plan as spreading out.
// STEP: what the first rank is worth, in the units the formulas use (see P). The daily challenge gives everybody DCAMP units
const RANK=[1,1,2,2,3,3],WORTH=[0,1,2,3.5,5,7,9],STEP={gold:2,inc:5/3,kn:2,cu:1.4,cb:.8,dmg:2.25,bty:2,hp:2.25};
const META={
 gold:['More starting gold',6],inc:['Passive income',6],kn:['Knowledge production',6],
 cu:['Cheaper units',6],cb:['Cheaper buildings',6],dmg:['Stronger units',6],bty:['Gold per kill',6],
 hp:['Tougher units',6]};
const BLD={
 barracks:{n:'Barracks',cost:220,desc:'Produces Swordsmen'},
 range:{n:'Archery Range',lv:1,cost:300,desc:'Produces Archers'},
 library:{n:'Library',cost:200,desc:'+1.5 Knowledge/s'},
 market:{n:'Market',cost:180,desc:'+3 gold/s'},
 tower:{n:'Archer Tower',cost:150,desc:'Defends the base (max 4)'}
};
const RES={
 eco:{n:'Economy +20%',cost:40,next:'eco2'},mil:{n:'Military +20% HP',cost:50,next:'mil2'},rsc:{n:'Research +30% Knowledge',cost:40},
 def:{n:'Towers +30% dmg',cost:45},spear:{n:'Unlock Spearman',lv:4,cost:60},mage:{n:'Unlock Mage',lv:5,cost:120},
 shield:{n:'Unlock Shield and Rider',lv:3,cost:60},
 monk:{n:'Unlock Monk',lv:7,cost:80},twr:{n:'Towers +40% range',cost:70},
 // second tier: only shown once the research in need is done, so Knowledge keeps a use late in a level.
 // next: once this is done, its button makes way for the next step, in the same place (see resList)
 mil2:{n:'Military II +20% dmg',cost:110,need:'mil'},eco2:{n:'Economy II +20%',cost:100,need:'eco'}
};
// Save data. Older saves only have {pts,done,meta}; missing fields get defaults, unknown fields are kept.
const SKEY='stickywars';
function loadSave(){
 let s=null;try{s=JSON.parse(localStorage.getItem(SKEY))}catch(e){}
 if(!s||typeof s!='object')s={};
 s.pts=Math.max(0,+s.pts||0);s.done=Math.max(0,+s.done||0);
 if(!s.meta||typeof s.meta!='object')s.meta={};
 if(!s.met||typeof s.met!='object')s.met={};
 if(s.ch&&(typeof s.ch!='object'||!/^[srl]$/.test(s.ch.k)||!(s.ch.n>0)||!(s.ch.v>0)||s.ch.k=='l'&&!LEVELS[s.ch.n-1]))delete s.ch; // see challenge.js
 if(!s.ach||typeof s.ach!='object')s.ach={}; // achievements, see achieve.js
 if(!s.coach||typeof s.coach!='object')s.coach={}; // explanations you have seen, see coach.js
 if(!s.best||typeof s.best!='object')s.best={};
 // goals: per level the stars you have, as bits (1 won, 2 and 4 the goals of the level). Every star is one point.
 // Older saves had 1-3 stars for speed. They keep every level; the new goals start open, except a time that
 // was already good enough
 if(!s.goals||typeof s.goals!='object'){s.goals={};
  for(let i=0;i<Math.min(s.done,LEVELS.length);i++){const g=LEVELS[i].goals;
   s.goals[i]=1|(g[0][0]=='t'&&+s.best[i]&&+s.best[i]<=g[0][1]?2:0)}
  delete s.stars}
 // v3: one star is one point, ranks cost 1-1-2-2-3-3. Older saves get a point for every star and choose again; news: say so once
 if(!(s.v>=3)){const had=s.pts>0||Object.keys(s.meta).length>0;s.pts=Object.values(s.goals).reduce((n,g)=>n+(g&1)+(g>>1&1)+(g>>2&1),0);s.meta={};delete s.paid;s.v=3;if(had)s.news=1}
 // difficulty (0 Normaal, 1 Zwaar, 2 Extreem) and per level the hardest difficulty you won it on
 s.diff=[0,1,2].includes(s.diff)?s.diff:0;if(!s.dw||typeof s.dw!='object')s.dw={};
 return s;
}
let save=loadSave();
const store=()=>{try{localStorage.setItem(SKEY,JSON.stringify(save))}catch(e){}};
const M=k=>Math.min(META[k]?META[k][1]:0,+save.meta[k]||0);
const gives=(k,r=M(k))=>WORTH[r]*STEP[k];
const rankCost=k=>RANK[M(k)];
// kill gold is 70% of the unit's bounty value, so winning one fight snowballs less
const BTY=.7;
let G=null,DEMO=null,cam=0,camV=0,speed=1,PZ=false;
// Arrow Rain: damage to every enemy on screen, then a cooldown (seconds)
// phones have no key Q, so the button there says what it does
const TOUCH=!!(typeof matchMedia=='function'&&matchMedia('(pointer:coarse)').matches);
const AB={dmg:32,cd:45,first:15};

// fresh state of a level
const levelOf=li=>li<LEVELS.length?LEVELS[li]:li==LEVELS.length?ENDLESS:li>=DUEL_LI?DUELS[li-DUEL_LI]:li==DAILY_LI?makeDaily(DAY||dayNo()):makeSurvive(DAY||dayNo());
// upgrades that count in this game: the daily challenge gives everybody the same ones
const P=k=>G&&G.L.fix?DCAMP:gives(k),rnd=()=>G.rng?G.rng():Math.random();
function fresh(li){
 const L=levelOf(li),g={li,L,t:0,diff:save.diff,rng:L.daily?seeded(L.daily*40503+11):null,gold:L.gold+(L.fix?DCAMP:gives('gold'))*40,kn:0,u:[],eb:L.base,ebMax:L.base,pb:1000,pbMax:1000,
  mode:{},sm:{w:0,a:0},b:{barracks:0,range:0,library:0,market:0,tower:0},bt:{barracks:0,range:0},reach:null,
  r:{},wt:L.siege?L.siege.dur+10:30,st:L.siege?3:0,wave:0,warn:0,boss:0,ccd:0,sq:[],tcd:[0,0,0,0],etcd:Array(L.et??1).fill(0),over:false,by:{},kb:{},cn:0,hitT:0,miss:0,bought:{},slam:null,bossT:0,woke:0,R:null,own:[],tw:[],ruin:{},razed:0,keep:[0,0],nx:'',bag:[],mf:0,front:0,kills:0,lost:0,seen:{},
  pr:[],ft:[],dd:[],px:[],bx:[],msg:null,pbf:0,ebf:0,ab:AB.first,rain:0,rx:0,tip:0,tipT:0};
 for(const t of PU)g.mode[t]='attack';if(L.rival)g.R=rivalNew(L.rival);
 return g;
}
function start(li){
 achNew=[]; if(coach)coachEnd(); camp=null; G=fresh(li);const L=G.L;CAP=L.cap||50;if(L.rain)G.ab=L.rain;DEMO=null;
 if(L.camps)L.camps.at.forEach(([a,b],i)=>pitch(i+1,a+rnd()*(b-a)));
 pickNext();cam=0;camV=0;PZ=false;$('ov').style.display='none';ui();labels();
 if(L.tip)say(L.tip,8);
 if(L.endless&&!L.daily)say('Endless: the enemy base cannot fall. Survive as many waves as you can. Record: '+(+save.endless||0)+' waves.',6);
}
const cm=(k,v)=>v*(1-(k=='cb'?.1:.05)*P(k));
const ucost=t=>Math.round(cm('cu',UT[t].cost)*(G.L.uc||1));
// Barracks and Archery Range get 60% dearer with every one you own (they make free units, so stacking them was the
// fastest way through every level); Markets 45% (stacking ten or more of them won every level, also on Extreem;
// now the first 3-4 pay back fast and every next one is a real choice against an army now); towers +25%, the rest +30%
const PROD={barracks:1.6,range:1.6,market:1.45};
const bcost=k=>Math.round(cm('cb',BLD[k].cost)*(k=='tower'?1+.25*G.b.tower:PROD[k]?Math.pow(PROD[k],G.b[k]):1+.3*G.b[k])*(G.ruin[k]?.5:1));
// army limit: you can't buy units, and Barracks/Range pause, while you have CAP units on the field
let CAP=50;const army=()=>{let n=0;for(const u of G.u)if(u.team==0&&u.hp>0)n++;return n};
const met=t=>UT[t].lv<=G.li&&(!G.L.only||G.L.only.includes(t)); // introduced in this level or earlier; other units stay out of sight
const locked=t=>!met(t)||!G.L.fix&&UT[t].lv!=G.li&&UT[t].need&&!G.r[UT[t].need];
const bldOpen=k=>(BLD[k].lv||0)<=G.li&&!(k=='tower'&&G.L.noTower)&&!(G.L.only&&(k=='barracks'&&!met('sword')||k=='range'&&!met('archer')));
const UNLOCK=['spear','mage','shield','monk']; // the daily challenge and the duels start with every unit unlocked
const resOpen=k=>!(G.L.fix&&UNLOCK.includes(k))&&!(G.L.noTower&&(k=='def'||k=='twr'))&&(RES[k].lv||0)<=G.li&&(!RES[k].need||G.r[RES[k].need]);
const resList=()=>{const up=k=>G.r[k]&&RES[k].next&&resOpen(RES[k].next)?RES[k].next:k,steps=Object.values(RES).map(r=>r.next);return Object.keys(RES).filter(k=>!steps.includes(k)&&resOpen(k)).map(up)};
const resName=k=>k=='shield'&&G.li<=UT.rider.lv?'Unlock Shieldbearer':RES[k].n;
const armor=()=>G.r.mil?1.2:1;
const towerRange=()=>260*(G.r.twr?1.4:1);
// difficulty: enemy HP and damage (units and towers). Stars and points are the same on every difficulty;
// the menu shows the hardest difficulty you won each level on
const DIFF=[{n:'Normal',hp:1,dmg:1},{n:'Hard',hp:1.25,dmg:1.1},{n:'Extreme',hp:1.55,dmg:1.25}];
// a game keeps the difficulty it started with (G.diff); the menu sets the one for the next game (save.diff)
const dif=()=>G&&G.L.fix?DIFF[0]:DIFF[G?G.diff:save.diff]||DIFF[0];
function setDiff(d){save.diff=d;if(G&&!G.t&&!G.u.length)G.diff=d;store();showMenu()}
// Smith: spend gold on quality when your army is at the limit. Every purchase +10% damage (w) or HP (a) for your
// units in this level, and costs 80% more than the one before (150, 270, 486 ...). Resets every level
const smCost=k=>Math.round(150*Math.pow(1.8,G.sm[k])),SMN={w:'Smith: weapons +10%',a:'Smith: armour +10%'};
function buySm(k){const c=smCost(k);if(G.gold<c)return;G.gold-=c;G.sm[k]++;
 if(k=='a')for(const u of G.u)if(u.team==0){const f=(1+.1*G.sm.a)/(1+.1*(G.sm.a-1));u.hp*=f;u.max*=f}
 sfx('build');refresh()}
function spawn(team,t,hpm=1){
 const d=UT[t],hp=d.hp*hpm*(team?dif().hp:(1+.08*P('hp'))*armor()*(1+.1*G.sm.a)*(G.L.uh||1));
 G.u.push({team,t,x:team?EB-30:PB+30,hp,max:hp,cd:0,y:Math.random()*30,dm:hpm,ph:0,ma:0,at:0,fl:0});
 if(team&&d.foe&&!G.seen[t]){G.seen[t]=1;say(WARN[t]+(t!='king'?'':G.L.endless?' Beat him, or he walks right into your base.':' Beat him and break the base.'))}
}
// Night: a camp of sleeping enemies (u.zz: number of the camp, u.zl: the one you hear snoring)
const WAKE=130;
function pitch(id,x){const c=G.L.camps;for(let i=0;i<c.n;i++){spawn(1,G.L.types[Math.floor(rnd()*G.L.types.length)],G.L.hp*c.hpm);const u=G.u[G.u.length-1];u.x=x+i*14;u.zz=id;u.zl=i==0}}
function wake(id){for(const u of G.u)if(u.zz==id)u.zz=0;G.woke++;say(['','You woke up a camp!','Another camp is awake!','Everybody is awake now.'][G.woke]||'',2.5)}
function sleepers(){for(const u of G.u)if(u.zz&&u.hp>0&&G.u.some(o=>!o.team&&o.hp>0&&Math.abs(o.x-u.x)<WAKE))wake(u.zz)}
const elv=()=>G.L.el??G.li; // enemies get 5% stronger per level
function dmgOf(u){let m=u.team==0?(1+.08*P('dmg'))*milM()*(1+.1*G.sm.w)*(G.L.ud||1):(1+elv()*.05)*dif().dmg*(G.R?1+.1*G.R.w:1);return UT[u.t].dmg*m}
const milM=()=>1+(G.r.mil2?.2:0),ecoM=()=>1+(G.r.eco?.2:0)+(G.r.eco2?.2:0);
function income(){return G.L.noInc?0:(7+3*G.b.market)*(1+.15*P('inc'))*ecoM()*(G.L.incM||1)}
function kincome(){return(.4+1.5*G.b.library)*(1+.15*P('kn'))*(G.r.rsc?1.3:1)*(G.L.knM||1)}
const rcost=k=>Math.round(RES[k].cost*(G.L.resM||1));
// in-place filter: no new arrays per frame
function prune(a,f){let j=0;for(let i=0;i<a.length;i++)if(f(a[i]))a[j++]=a[i];a.length=j}
const alive=u=>u.hp>0,queued=s=>s.at>0,live=o=>o.k>0,flying=p=>!p.done;

// every wave has a main type (60%), chosen one wave ahead and shown to the player. The types come from a shuffled bag:
// the order differs every game, but every type comes once per round, so no game is lost to a streak of strong waves.
// The first two waves are always of the lightest types
function pickNext(){
 const T=G.L.types;
 if(!G.bag.length){G.bag=[...T];for(let i=T.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[G.bag[i],G.bag[j]]=[G.bag[j],G.bag[i]]}
  if(G.bag[0]==G.nx&&T.length>1)G.bag.push(G.bag.shift());
  if(!G.nx&&T.length>2){const l=T.filter(t=>UT[t].bounty<=35),f=G.bag.filter(t=>l.includes(t)).slice(0,2);G.bag=[...f,...G.bag.filter(t=>!f.includes(t))]}}
 G.nx=G.bag.shift();
}
// Endless: the record is kept at every new wave, so it also counts when you stop early or the phone closes the app
function record(){if(G.wave>(+save.endless||0)){G.rec=true;save.endless=G.wave;store()}}
function wave(x=1){
 G.wave++;G.wt=G.L.iv;if(G.L.surv)survived();else if(G.L.endless)record();
 const n=Math.floor((G.L.n+G.wave*(G.L.g||.7))*x),hpm=G.L.hp*(1+G.wave*.05)*(G.L.esc?1+(G.wave/G.L.esc)**2:1);
 for(let i=0;i<n;i++)G.sq.push({at:i*.5,t:i<Math.ceil(n*.6)?G.nx:G.L.types[Math.floor(rnd()*G.L.types.length)],hpm});
 pickNext();
 let k=n;const sp=G.L.sp||{};
 for(const t in sp)if(G.wave%sp[t]==0)for(let i=0;i<1+Math.floor(G.wave/(4*sp[t]));i++)if(t!='king')G.sq.push({at:.5*k++,t,hpm});
 if(sp.king&&G.wave%sp.king==0&&!G.u.some(u=>u.t=='king'))G.sq.push({at:.5*k++,t:'king',hpm:hpm*.16}); // one at a time: there is one G.slam
}
function update(dt){
 if(!G||G.over)return;
 G.t+=dt;G.gold+=income()*dt;G.kn+=kincome()*dt;
 G.ab=Math.max(0,G.ab-dt);tips(dt);G.rain=Math.max(0,G.rain-dt);
 if(G.R)rivalStep(dt);else if((G.wt-=dt)<=0)wave();
 twists(dt);achStep();
 for(const s of G.sq)if((s.at-=dt)<=0)spawn(1,s.t,s.hpm);prune(G.sq,queued);
 for(const k of['barracks','range']){const c=G.b[k];if(c){G.bt[k]=Math.min(7,G.bt[k]+dt*c);if(G.bt[k]>=7&&army()<CAP){G.bt[k]=0;spawn(0,k=='barracks'?'sword':'archer')}}}
 let f=-1e9,m=-1e9,e=1e9;for(const u of G.u){const d=UT[u.t];if(u.team){if(u.x<e)e=u.x}else{if(!d.heal&&u.x>f)f=u.x;if(!d.heal&&!d.shot&&!d.prey&&u.x>m)m=u.x}}
 G.front=f;G.mf=m;G.foeX=e; // front unit, front fighter (not a Rider, he runs ahead), nearest enemy
 for(const u of G.u)if(u.hp>0)act(u,dt);
 towers(dt);etowers(dt);shots(dt);
 for(const u of G.u)if(u.hp<=0)G.dd.push({x:u.x,y:u.y,t:u.t,team:u.team,k:.8});
 prune(G.u,alive);if(G.slam&&G.slam.u.hp<=0)G.slam=null;
 for(const u of G.u)u.x=Math.max(PB-10,Math.min(EB+10,u.x));
 if(G.eb<=0&&!G.L.endless&&!G.L.survive)end(true);else if(G.pb<=0)end(false);
 for(const o of G.ft)o.k-=dt;prune(G.ft,live);
 for(const o of G.dd)o.k-=dt;prune(G.dd,live);
 for(const o of G.px)o.k-=dt;prune(G.px,live);
 for(const o of G.bx)o.k-=dt;prune(G.bx,live);
 if(G.msg&&(G.msg.k-=dt)<=0)G.msg=null;
 if(G.reach&&(G.reach.k-=dt)<=0)G.reach=null;
 G.pbf-=dt;G.ebf-=dt;
}
function twists(dt){
 const L=G.L;G.ccd-=dt;if(L.camps)sleepers();
 if(L.siege&&G.t<L.siege.dur&&(G.st-=dt)<=0){G.st=L.siege.iv;const st=L.siege.types||L.types;
  for(let i=0;i<L.siege.n;i++)G.sq.push({at:i*.5,t:st[Math.floor(rnd()*st.length)],hpm:L.hp})}
 if(L.deadline){const left=L.deadline-G.t;
  if(G.warn==0&&left<=60){G.warn=1;say('1 minute until the enemy main army arrives!',3)}
  else if(G.warn==1&&left<=15){G.warn=2;say('The main army is coming!',3)}
  else if(G.warn==2&&left<=0){G.warn=3;say('The enemy main army is here!',3);
   const a=L.army;for(let i=0;i<a.n;i++)G.sq.push({at:i*.35,t:a.types[i%a.types.length],hpm:L.hp*a.hpm})}}
 if(L.boss&&!G.boss){const left=L.boss.t-G.t;
  if(G.warn==0&&left<=60){G.warn=1;say('The Giant King comes in 1 minute.',3)}
  if(G.eb<G.ebMax*L.boss.f||left<=0){G.boss=1;G.bossT=G.t;spawn(1,'king',L.hp);wave();say('The Giant King is coming!',3.5)}}
 else if(L.boss2&&G.boss==1&&(G.eb<G.ebMax*L.boss2.f||G.t-G.bossT>=L.boss2.dt)){G.boss=2;spawn(1,'king',L.hp);wave();say('His brother is here. Same crown, same club.',3.5)}
 if(L.survive&&G.t>=L.survive&&G.pb>0)end(true);
}
// what the HUD shows about the level twist (empty when there is nothing to count down)
function twistTxt(){
 const L=G.L;
 if(L.siege&&G.t<L.siege.dur)return'siege '+fmt(L.siege.dur-G.t);
 if(L.deadline&&G.t<L.deadline)return'main army '+fmt(L.deadline-G.t);
 if(L.survive)return'hold '+fmt(Math.max(0,L.survive-G.t));
 if(L.boss&&!G.boss)return'king '+fmt(Math.max(0,L.boss.t-G.t));
 if(L.boss2&&G.boss==1)return'brother '+fmt(Math.max(0,L.boss2.dt-G.t+G.bossT));
 return'';
}
// Hold is a formation: fighters in front, riders beside them, shooters behind, monks at the back. Everybody goes for an
// enemy that comes within ZONE of the line, shooters and monks stay behind the front fighter, and all return afterwards
const RANK_X={sword:4,shield:12,spear:-8,rider:-40,archer:-82,mage:-106,monk:-146},ZONE=190;
const post=u=>line(u.team)+RANK_X[u.t]-(u.y%9); // y differs per unit, so a rank does not stand on one spot
// the rival's units at home do the same, seen in the mirror
function holdMove(u,d,tgt,near,dt){
 const R=u.team?G.R:null,m=x=>R?mirror(x):x,far=line(u.team)+ZONE,mf=R?R.mf:G.mf,tx=tgt?m(tgt.x):0,x=m(u.x);
 const back=d.heal||d.shot,on=(R?R.foeX:G.foeX)<far;let to=post(u);
 if(on&&d.heal)to=Math.max(to,mf-90);
 else if(on&&tgt&&tx<far){if(back)to=Math.max(to,mf-(u.t=='mage'?56:38));else if(near)return;else to=tx-(d.rng-4)*Math.sign(tx-x||1)}
 const dx=to-x,st=d.spd*(G.L.spd||1)*dt;if(Math.abs(dx)>3)u.x+=(R?-1:1)*Math.sign(dx)*Math.min(st,Math.abs(dx));
}
// the slam of the Giant King; true while he is busy with it
function slam(u,dt){
 if(u.st>0){u.st-=dt;u.fl=Math.max(0,u.fl-dt);return true}
 if(u.sl>0){
  if((u.sl-=dt)>0)return true;
  const S=G.slam;G.slam=null;u.sc=SLAM.wait;let n=0;
  for(const o of G.u)if(!o.team&&o.hp>0&&o.x>S.a&&o.x<S.b){n++;hit(o,SLAM.dmg);o.x-=35}
  G.px.push({x:(S.a+S.b)/2,y:GY+20,k:.4});sfx('boom',u.x);
  if(n<=1){G.miss++;u.st=SLAM.stuck;if(!G.demo)say(G.miss==1?'Missed! His club is stuck. Now!':'Missed!',2)}else u.st=.7;
  return true}
 // one club at a time (there is one G.slam): a second king waits for his turn
 if((u.sc=(u.sc??2)-dt)<=0&&!G.slam&&G.u.some(o=>!o.team&&o.hp>0&&u.x-o.x<SLAM.r-25&&o.x<u.x+20)){
  // below half his HP he is angry and faster
  u.sl=u.hp<u.max*.5?SLAM.warn*.85:SLAM.warn;G.slam={a:u.x-SLAM.r,b:u.x+25,T:u.sl,u};sfx('spell',u.x);return true}
 return false}
function act(u,dt){
 if(u.zz)return;const d=UT[u.t],dir=u.team?-1:1,rng=d.rng,ox=u.x;u.cd-=dt;
 if(u.t=='king'&&slam(u,dt)){u.ma*=.8;if(u.fl>0)u.fl-=dt;return}
 // run for it: a group on Hold leaves the red patch
 if(G.slam&&!u.team&&G.mode[u.t]=='hold'&&u.x>G.slam.a-12&&u.x<G.slam.b+12){u.x-=d.spd*1.3*(G.L.spd||1)*dt;u.ph+=d.spd*(G.L.spd||1)*dt*.16;u.ma+=(1-u.ma)*Math.min(1,dt*8);if(u.fl>0)u.fl-=dt;return}
 let tgt=null,best=1e9,pat=null,lo=1,pr=null,pd=d.prey||0;
 for(const o of G.u){if(o.hp<=0)continue;
  if(o.team!=u.team){const dist=Math.abs(o.x-u.x);if(dist<best){best=dist;tgt=o}if(dist<pd&&vs(u.t,o.t)>1){pd=dist;pr=o}}
  else if(d.heal&&o.hp<o.max&&o!=u&&Math.abs(o.x-u.x)<=rng){const r=o.hp/o.max;if(r<lo){lo=r;pat=o}}}
 // a rider breaks through to its prey behind the front line
 if(pr&&(u.team||G.mode[u.t]!='hold'||pr.x<line(0)+ZONE)){tgt=pr;best=pd}else pr=null;
 // an enemy rider who has finished off his prey turns back to the fight; he only goes for the base when nobody is near
 let back=false;if(u.team&&u.t=='rider'&&!pr&&tgt&&tgt.x>u.x&&best<320){pr=tgt;back=true}
 const bx=u.team?PB:EB,baseD=Math.abs(bx-u.x);
 const near=!d.siege&&tgt&&best<=rng,inR=near,baseIn=baseD<=rng+25&&!back;
 const hold=u.team==0?G.mode[u.t]=='hold':!!G.R&&!u.go,wall=G.R&&!near&&!pr&&!(u.team&&!u.go)?rivalWall(u,rng):null;
 if(d.heal){if(u.cd<=0&&pat){u.cd=d.cd;u.at=1;pat.hp=Math.min(pat.max,pat.hp+d.heal);G.ft.push({x:pat.x,y:pat.y,s:'+',c:'#1a9c3a',k:.7});sfx('heal',u.x)}}
 else if(u.cd<=0&&(inR||baseIn||wall)){
  u.cd=d.cd;u.at=1;const dm=dmgOf(u);
  if(d.siege)shoot(u,bx,null,dm,1);
  else if(inR){{const m=vs(u.t,tgt.t);hit(tgt,dm*m,d.shot,u.t);if(G.L.leech)u.hp=Math.min(u.max,u.hp+dm*m*G.L.leech);spark(tgt,m)}if(d.splash)for(const o of G.u)if(o!=tgt&&o.team!=u.team&&Math.abs(o.x-tgt.x)<d.splash)hit(o,dm*.6*vs(u.t,o.t),d.shot,u.t);
   if(d.shot)shoot(u,tgt.x,tgt);sfx(d.shot=='orb'?'spell':d.shot?'arrow':'hit',u.x)}
  else if(wall){hitWall(wall,dm,1-u.team);if(d.shot)shoot(u,wall.x,null,0);sfx(d.shot=='orb'?'spell':d.shot?'arrow':'hit',u.x)}
  else{if(u.team)pbHit(dm,u.t);else ebHit(dm);if(d.shot)shoot(u,bx,null,0,1);else baseHit(u.team);sfx(d.shot=='orb'?'spell':d.shot?'arrow':'hit',u.x)}
 }
 // monks only advance behind the front line
 const stop=near||baseIn||(wall&&!d.heal)||(d.heal&&u.team==0&&G.front<u.x+30);
 if(hold)holdMove(u,d,tgt,near,dt);
 else if(!stop)u.x+=(pr?Math.sign(pr.x-u.x):dir)*d.spd*(G.L.spd||1)*dt*(u.team==1?.9:1);
 // animation state: walk phase, walk amount, attack swing, hit flash
 const mv=u.x!=ox;if(mv)u.ph+=d.spd*(G.L.spd||1)*dt*.12;u.ma+=((mv?1:0)-u.ma)*Math.min(1,dt*8);
 if(u.at>0)u.at=Math.max(0,u.at-dt*(d.siege?1.2:4));if(u.fl>0)u.fl-=dt;
}
function towers(dt){
 const R=towerRange();
 for(let i=0;i<G.b.tower;i++){G.tcd[i]-=dt;if(G.tcd[i]<=0){
  const tx=ptx(i);let tg=null,bd=1e9;
  for(const o of G.u)if(o.team==1&&o.hp>0){const dd=Math.abs(o.x-tx);if(dd<R&&dd<bd){bd=dd;tg=o}}
  if(tg){G.tcd[i]=.8;spark(tg,vs('tower',tg.t));hit(tg,vs('tower',tg.t)*9*(G.r.def?1.3:1)*(1+.08*P('dmg')),1);G.pr.push({k:'arrow',x0:tx,y0:GY-82,x1:tg.x,y1:bodyY(tg),t:0,T:Math.max(.1,bd/760),arc:bd*.08,tg,team:0});sfx('arrow',tx)}}}
}
// enemy towers (L.et, default 1): stand in front of the enemy base, so an early rush on the base gets shot at.
// In endless mode they hit harder every wave, so camping at the enemy base stops working
const ETR=220,etx=i=>G.R?slotX(1,G.R.tw[i]??i):EB-90-i*55,ptx=i=>G.R?slotX(0,G.tw[i]??i):PB+90+i*55;
function etowers(dt){
 for(let i=0;i<G.etcd.length;i++){G.etcd[i]-=dt;if(G.etcd[i]<=0){
  const tx=etx(i);let tg=null,bd=1e9;
  for(const o of G.u)if(o.team==0&&o.hp>0){const dd=Math.abs(o.x-tx);if(dd<ETR&&dd<bd){bd=dd;tg=o}}
  if(tg){G.etcd[i]=.8;spark(tg,vs('tower',tg.t));hit(tg,vs('tower',tg.t)*9*(1+elv()*.05)*dif().dmg*(G.L.etd||1)*(G.L.endless?1+.15*G.wave:1),1);G.pr.push({k:'arrow',x0:tx,y0:GY-82,x1:tg.x,y1:bodyY(tg),t:0,T:Math.max(.1,bd/760),arc:bd*.08,tg,team:1});sfx('arrow',tx)}}}
}
const bodyY=u=>GY+10+u.y-16*(UT[u.t].sz||1);
// projectiles: arrows and orbs are only visual (their damage is instant), catapult rocks damage the base on impact
function shoot(u,x1,tg,dm,base){
 const d=UT[u.t],k=d.shot,x0=u.x+(u.team?-1:1)*10*(d.sz||1),y0=GY+10+u.y-(k=='rock'?30:18);
 const y1=tg?bodyY(tg):GY-50,dist=Math.abs(x1-x0);
 G.pr.push({k,x0,y0,x1,y1,t:0,T:k=='rock'?1:Math.max(.08,dist/(k=='orb'?520:760)),arc:k=='rock'?140:k=='arrow'?dist*.1:dist*.03,
  tg,team:u.team,dm,base,sg:d.siege||1,sp:d.splash||0});
}
function shots(dt){
 for(const p of G.pr){if((p.t+=dt)<p.T)continue;p.done=1;
  if(p.base)baseHit(p.team);
  if(p.dm){if(p.team)pbHit(p.dm*p.sg,'cat');else ebHit(p.dm*p.sg);G.px.push({x:p.x1,y:p.y1+20,k:.4});sfx('boom',p.x1)}
  else{if(p.tg)p.tg.fl=.12;if(p.sp)for(const o of G.u)if(o.team!=p.team&&Math.abs(o.x-p.x1)<p.sp)o.fl=.12}
 }
 prune(G.pr,flying);
}
// damage to the enemy base; in a counter level the first hit after the cooldown sends an extra wave
function ebHit(dm){if(!G.hitT)G.hitT=G.t;G.eb-=dm;if(G.L.counter&&G.ccd<=0&&!G.over){G.ccd=G.L.counter;G.cn++;wave(G.L.cx||1);say('Counterattack! The enemy sends an extra wave.',2.5)}}
// damage to your base, counted per enemy type so the defeat screen can tell what broke it
function pbHit(dm,t){G.pb-=dm;G.by[t]=(G.by[t]||0)+dm}
function baseHit(team){if(team)G.pbf=.12;else G.ebf=.12}
// what you see of the counters: a red burst when a hit counts extra, a clink on a shield that stops an arrow
function spark(o,m){if(m!=1&&G.bx.length<12)G.bx.push({x:o.x,y:o.y-(m>1?18:16),b:m>1,k:.3})}
function hit(o,dm,ranged,by){
 if(o.st>0)dm*=2;if(G.L.dm)dm*=G.L.dm;
 o.hp-=dm;if(!ranged)o.fl=.12;if(o.zz)wake(o.zz);
 if(o.hp<=0&&!o.dead){o.dead=1;
  if(o.team==1){const g=UT[o.t].bounty*(G.L.bty||BTY)*(1+.1*P('bty'))*ecoM();G.gold+=g;G.kills++;G.ft.push({x:o.x,y:o.y,s:'+'+Math.round(g),c:'#9a6b00',k:1})}
  else{G.lost++;if(G.R)G.R.gold+=UT[o.t].bounty*BTY;if(by&&vs(by,o.t)>1)G.kb[by]=(G.kb[by]||0)+1}}
}
function cast(){
 if(!G||G.over||G.ab>0)return;
 G.ab=G.L.rain||AB.cd;G.rain=.9;G.rx=cam+VW/2-480;const dm=AB.dmg*(1+.08*P('dmg')),k0=G.kills;G.casts=(G.casts||0)+1;
 for(const o of G.u)if(o.team==1&&o.hp>0&&o.x>=G.rx-20&&o.x<=G.rx+980){hit(o,dm*vs('tower',o.t),1);o.fl=.12}
 if(G.kills-k0>=8)ach('rain');
 sfx('arrow',cam+VW/2);refresh();
}
function say(s,k=4){G.msg={s,k,lines:null}}
// first steps: tips in level 1 until you have won it once. Each tip shows when its condition holds, in order,
// at least 7 s after the previous one, and only when no other message is on screen
const TIPS=[
 [()=>G.t>1,'Welcome! Gold comes in by itself. Buy a Market first (Build): +3 gold per second, it soon pays for itself.'],
 [()=>G.b.market>0||G.t>25,'Now buy units (Units): a Swordsman is cheap and fights up close.'],
 [()=>G.t>60,'An Archer Tower (Build) defends your base by itself. You can build up to 4.'],
 [()=>G.kn>=40,'You have enough Knowledge for research (Research). Economy +20% is a good first pick; a Library gives more Knowledge.'],
 [()=>G.u.filter(u=>!u.team).length>=8,'That is a proper army! Put everyone on Attack and break the enemy base.']];
function tips(dt){
 if(G.li!=0||save.done>0||G.tip>=TIPS.length)return;
 G.tipT-=dt;if(G.tipT>0||G.msg)return;
 if(TIPS[G.tip][0]()){say(TIPS[G.tip][1],7);G.tip++;G.tipT=8}
}
const bits=n=>(n&1)+(n>>1&1)+(n>>2&1);
const goalsMet=()=>1|(G.L.goals[0]&&GOAL[G.L.goals[0][0]][1](G.L.goals[0][1])?2:0)|(GOAL[G.L.goals[1][0]][1](G.L.goals[1][1])?4:0);
const goalTxt=(li,k)=>k?GOAL[LEVELS[li].goals[k-1][0]][0](LEVELS[li].goals[k-1][1]):'win the level';
// the three stars of a level as a list; now: bits earned in the game that just ended
const goalList=(li,now=0)=>`<ul class="goals">${[0,1,2].map(k=>{const b=1<<k,has=(save.goals[li]||0)&b;return`<li class="${has?'on':''}${now&b?' now':''}"><i>${has?'★':'☆'}</i>${goalTxt(li,k)}</li>`}).join('')}</ul>`;
const starTxt=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function end(win){
 G.over=true;G.win=win;let pts=0;
 if(G.L.daily)dailyDone(win);if(G.L.duel)duelDone(win);
 if(win&&!G.L.fix){const old=save.goals[G.li]|0,now=goalsMet(),all=old|now;G.now=now;G.fresh=bits(all)-bits(old);G.stars=bits(now);
  pts=G.fresh;save.goals[G.li]=all;if(G.diff>(+save.dw[G.li]||0))save.dw[G.li]=G.diff;
  save.pts+=pts;save.done=Math.max(save.done,G.li+1);
  const b=+save.best[G.li];if(!b||G.t<b)save.best[G.li]=Math.round(G.t);store()}
 if(win)achWin();chEnd(win);
 sfx(win?'win':'lose');
 // the end screen waits a moment for the banner, but must not replace a menu the player opened meanwhile
 const g=G;setTimeout(()=>{if(G==g&&$('ov').style.display!='block'){showEnd(win,pts);chCard();achCard()}},1100);
}
// why you lost: [what happened, one thing to try]. The first cause that fits wins, the most specific ones come first
const HINT={
 rider:['Riders rode straight through your line and finished off your shooters.','They fear nothing, except pointy sticks.'],
 mage:['Mages blew your Shieldbearers over.','Mages do not like visitors. Who could reach them fast enough?'],
 spear:['Spearmen skewered your Riders.','You will not win that up close. From a distance you might.'],
 archer:['Your Spearmen never made it through the arrows.','Let someone walk in front who does not mind arrows.']};
function lossWhy(){
 const L=G.L,b=G.b,tot=Object.values(G.by).reduce((a,v)=>a+v,0)||1,share=t=>(G.by[t]||0)/tot;
 if(L.siege&&G.t<L.siege.dur+25)return['Your base fell during the siege.','Buy two towers and some units first, put everyone on Hold, and only then work on your economy.'];
 if(L.deadline&&G.t>=L.deadline)return['The main army arrived before you broke the enemy base.','Build one Market and one Barracks, and attack around 1:40 with everything you have.'];
 if(share('cat')>.35)return[`Catapults did ${Math.round(100*share('cat'))}% of the damage to your base, from beyond your towers.`,'Send your units at them as soon as one approaches, or build 3 towers and research Towers +40% range.'];
 if(L.boss&&G.boss&&(share('king')>.2||G.u.some(u=>u.t=='king'&&u.hp>0)))return G.miss?['The Giant King was too strong for your army.',`Keep the enemy base above ${100*L.boss.f}% until you have about 30 units and Military II. Then push through in one go.`]:['The club of the Giant King kept hitting your whole army.','When he lifts it, you want to be somewhere else.'];
 if(G.woke>=2)return['The camps you woke up came for you together.','Wake one at a time. A single unit is enough for that, and your towers are good at receiving guests.'];
 if(L.rival)return G.razed>=3?['He took your camp apart, building by building.','On Hold your army guards the edge of your camp. The bigger the camp, the further away that edge is.']:G.R.lost<2?['He had time to build whatever he wanted.','His Markets pay for all of it, and they stand in front of his base. Right after a failed attack nobody is home.']:['He picked the moment when your army was small or far away.','He counts your units and towers before he marches. Give him something to count.'];
 if(L.counter&&G.cn>=3)return[`Your attacks triggered ${G.cn} extra waves.`,'Stay on Hold until you have 25 units or more, then break through in one blow.'];
 if(L.survive)return[`You held out for ${fmt(G.t)} of ${fmt(L.survive)}.`,b.tower<4?`You had ${b.tower} of the 4 towers. Build them all and keep your units on Hold.`:'Keep everyone on Hold, and research Towers +30% dmg and the Monk.'];
 // half of your losses to one kind of enemy that beats what you built: a nudge, not the answer
 for(const t in G.kb)if(G.kb[t]>=8&&G.kb[t]>=G.lost*.35&&HINT[t])return HINT[t];
 if(L.noInc&&b.barracks+b.range<2)return['Without income you had too few free units.','Start with a Barracks and an Archery Range: they supply units that cost no gold.'];
 if(b.tower==0)return['Your base had no towers at all.','One or two Archer Towers absorb the first waves while you build up.'];
 if(G.gold>=600)return[`You still had ${Math.floor(G.gold)} gold when your base fell.`,army()>=CAP-5?'Your army was full: spend gold at the Smith.':'Turn gold into units sooner. An army now beats gold for later.'];
 if(L.et>=4)return['The waves broke you before you could break through.','There are few waves here: use the quiet for 4 or 5 Markets and attack with 28 units or more.'];
 if(L.resM&&Object.keys(G.r).length<5)return[`Research you finished: ${Object.keys(G.r).length}.`,'Research is cheap here: build a Library early and get both Military steps and the Spearman.'];
 if(Object.keys(G.r).length<3)return['Your units fell behind those of the enemy.','Build a Library and research Military and Spearman.'];
 if(G.wave>=12)return[`Wave ${G.wave} was too big.`,'The waves keep growing. Attack earlier, right after you beat a wave without heavy losses.'];
 return['The waves came faster than your army grew.','Let your units fight on Hold near your towers and attack only after beating a wave.'];
}
function showEnd(win,pts){
 const last=G.li+1>=LEVELS.length;
 $('ov').className='end';$('ovin').className='in '+(win?'win':'lose');
 if(G.L.fix){G.L.duel?duelEnd(win):dailyEnd(win);$('ov').style.display='block';return}
 if(G.L.endless){$('ovin').innerHTML=`<div class="hd"><h1>The end</h1><span>Endless</span></div>
  <p>You reached <b>wave ${G.wave}</b>. ${G.rec?'<b>New record!</b>':'Your record is wave '+(+save.endless||0)+'.'}</p>
  <div class="stats"><span>Time<b>${fmt(G.t)}</b></span><span>Waves<b>${G.wave}</b></span><span>Killed<b>${G.kills}</b></span><span>Lost<b>${G.lost}</b></span></div>
  <p class="acts"><button class="main" onclick="go(${LEVELS.length})">Again</button><button onclick="showMenu()">Menu</button></p>`;
  $('ov').style.display='block';return}
 const why=win?null:lossWhy(),left=Math.ceil(100*G.eb/G.ebMax),close=!win&&!G.L.survive&&left<=30;
 $('ovin').innerHTML=`<div class="hd"><h1>${win?'Victory!':'Defeat'}</h1><span>Level ${G.li+1}${G.diff?' · '+dif().n:''}</span></div>
 ${win?`<p class="stars" aria-label="${bits(save.goals[G.li])} of 3 stars">${starTxt(bits(save.goals[G.li]))}</p>${goalList(G.li,G.now)}`:''}
 <p>${win?(pts?`${pts==1?'A new star':pts+' new stars'}: <b>${pts} upgrade point${pts==1?'':'s'}</b>.`:bits(save.goals[G.li])<3?'No new star this time. Another goal often needs another plan.':'You have every star of this level.'):why[0]+(close?` The enemy base had only ${left}% left: so close!`:'')}</p>${win?'':`<p class="tip"><b>Try this:</b> ${why[1]}</p>`}
 <div class="stats"><span>Time<b>${fmt(G.t)}</b>${G.L.goals[0][0]=='t'?`<small>goal ${fmt(G.L.goals[0][1])}</small>`:''}</span><span>${G.R?'Attacks':'Waves'}<b>${G.wave}</b></span><span>Killed<b>${G.kills}</b></span><span>Lost<b>${G.lost}</b></span></div>
 ${win&&last?'<p><b>You have finished every level!</b></p>':''}${win&&newIn(G.li+1)=='king'?'<p>Someone is waiting for you in the next level. He wears a crown.</p>':win&&newIn(G.li+1)?'<p>Someone new joins you in the next level.</p>':''}
 <p class="acts">${win&&!last?`<button class="main" onclick="go(${G.li+1})">Next level</button>`:''}${win?`<button onclick="share(levelText(${G.li}),this)">Share</button>`:''}<button onclick="go(${G.li})">Again</button>${save.pts?'<button onclick="showCamp()">Army camp</button>':'<button onclick="showMenu()">Menu</button>'}</p>`;
 $('ov').style.display='block';
}
// the unit that level li introduces and you have not met yet (none in level 1: the tips there do that)
const newIn=li=>[...PU,'king'].find(t=>(t=='king'?KING_LI:UT[t].lv)==li&&MEET[t]&&!save.met[t]);
// every Start button: first meet the new unit (once), then play
function go(li){
 const t=li<LEVELS.length&&li<=save.done?newIn(li):null;start(li);if(!t)return;
 G.msg=null;DEMO={t,g:null};
 $('ov').className='end';$('ovin').className='in win meet';
 $('ovin').innerHTML=`<div class="hd"><span>New in level ${li+1}</span><h1>${UT[t].n}</h1></div><canvas id="demo" aria-label="${UT[t].n} in action"></canvas>
 <p>${MEET[t][0]}</p>${G.L.tip?`<p class="tip"><b>${G.L.name}.</b> ${G.L.tip}</p>`:''}<p class="acts"><button class="main" onclick="ready()">Let's go</button></p>`;
 $('ov').style.display='block';
}
function ready(){if(DEMO){save.met[DEMO.t]=1;store();DEMO=null}$('ov').style.display='none'}
// one step of the demo fight, with the real rules on a state of its own. It starts over when it is decided
function demoStep(dt){
 const D=DEMO,real=G,ds=MEET[D.t][1];
 if(!D.g||D.g.t>(D.t=='king'?14:9)||D.g.done>1.2){const g=D.g=fresh(real.li);g.demo=1;g.done=0;g.L={bty:0};g.R=null;
  G=g;for(const [m,t,x,h] of ds){spawn(m,t);const u=g.u[g.u.length-1];u.x=1200+x;u.hp=u.max=UT[t].hp*h;u.y=6+(g.u.length*7)%18}
  if(D.t=='monk')g.u[2].hp*=.4}
 G=D.g;G.t+=dt;if(D.t=='king')for(const t in G.mode)G.mode[t]=G.slam?'hold':'attack';G.front=Math.max(-1e9,...G.u.filter(u=>!u.team&&!UT[u.t].heal).map(u=>u.x));
 for(const u of G.u)if(u.hp>0)act(u,dt);shots(dt);
 for(const u of G.u)if(u.hp<=0)G.dd.push({x:u.x,y:u.y,t:u.t,team:u.team,k:.8});prune(G.u,alive);
 for(const a of[G.dd,G.px,G.bx,G.ft]){for(const o of a)o.k-=dt;prune(a,live)}
 G.ft.length=0;// decided when a side is gone (the shield that the rider passes does not count)
 if(!G.u.some(u=>u.team&&(D.t!='rider'||u.t!='shield'))||!G.u.some(u=>!u.team))G.done+=dt;
 G=real;
}
function showMenu(){
 for(const id of achSave())save.ach[id]=1;
 DEMO=null;camp=null;
 $('ov').className='';$('ovin').className='in';$('ov').style.display='block';
 let h=`<span class="pts">Upgrade points <b>${save.pts}</b></span><h1><b>STICKY</b> WARS</h1><p class="sub">Build, research and break the enemy base. Every star is one upgrade point, and you need not get all three in one go.</p>
 ${save.news?'<p class="tip"><b>New:</b> one star is now one upgrade point, and every upgrade does more. You have all your points back, so pick again in the Army camp.</p>':''}
 ${chRow()}${campDoor()}${dailyRow()}${duelDoor()}${chPaste()}${achDoor()}
 <h2>Difficulty</h2><div class="dif">${DIFF.map((d,k)=>`<button class="${save.diff==k?'on':''}" aria-pressed="${save.diff==k}" onclick="setDiff(${k})">${d.n}</button>`).join('')}</div><p class="sub">${['As intended.','Enemies have 25% more HP and 10% more damage.','Enemies have 55% more HP and 25% more damage.'][save.diff]}${G&&!G.over&&!G.L.fix&&G.diff!=save.diff?` <b>The game you are in stays on ${dif().n}.</b> No changing horses in mid-battle.`:''}</p>
 <h2>Levels</h2>`;
 LEVELS.forEach((L,i)=>{const b=+save.best[i],lk=i>save.done;
  h+=`<div class="row${lk?' lk':''}"><span><b class="num">${i+1}</b>&nbsp; ${L.name}${i<save.done?` <span class="ok"><span class="st" aria-label="${bits(save.goals[i])} of 3 stars">${starTxt(bits(save.goals[i]))}</span>${+save.dw[i]?' '+DIFF[save.dw[i]].n:''}${b?' best '+fmt(b):''}</span>`:''}<small>${L.survive?'survive '+fmt(L.survive):'base '+L.base+' HP'}${lk?' · locked':''}</small>${L.tip&&!lk?`<small>${L.tip}</small>`:''}${lk?'':goalList(i)}</span><button ${lk?'disabled':''} onclick="go(${i})">Start</button></div>`});
 {const lk=save.done<ENDLESS_FROM,r=+save.endless||0;
  h+=`<div class="row${lk?' lk':''}"><span><b class="num">∞</b>&nbsp; Endless${r?` <span class="ok">record wave ${r}</span>`:''}<small>${lk?'Win level 9 first · locked':'The enemy base cannot fall: survive as many waves as you can'}</small></span><button ${lk?'disabled':''} onclick="go(${LEVELS.length})">Start</button></div>`}
 h+=`<p class="acts"><button onclick="if(confirm('Erase all progress?')){localStorage.removeItem(SKEY);save=loadSave();showMenu()}">Reset</button>${G&&!G.over?'<button class="main" onclick="$(\'ov\').style.display=\'none\'">Resume game</button>':''}</p>`;
 $('ovin').innerHTML=h;drawDoor();
}
// one short line on every button: what it does, never which unit beats which. ANY text here is a function when a number depends on the level
const n1=x=>String(Math.round(x*10)/10),FIELD='also for units on the field';
const SUB={sword:'cheap, fights up close',archer:'shoots from a distance',shield:'slow, takes a beating',spear:'long reach, tough',mage:'hits a whole group',rider:'fast, breaks through',monk:'heals, does not fight',
 barracks:'a free Swordsman every 7 s',range:'a free Archer every 7 s',library:()=>`+${n1(1.5*(1+.15*P('kn'))*(G.r.rsc?1.3:1)*(G.L.knM||1))} Knowledge/s`,
 market:()=>G.L.noInc?'closed in this level':`+${n1(3*(1+.15*P('inc'))*ecoM()*(G.L.incM||1))} gold/s`,tower:'shoots by itself, near your base',
 smw:FIELD,sma:FIELD,eco:'more income and kill gold',eco2:'more income and kill gold',mil:FIELD,mil2:FIELD,rsc:'research goes faster',def:'also towers you have',twr:'also towers you have'};
const sub=k=>{const s=SUB[k]||'';return`<span></span>${s?`<small>${typeof s=='function'?s():s}</small>`:''}`};
// UI: ui() rebuilds the buttons (only when the set changes); refresh() only updates state, so clicks are never lost
function ui(){
 let h='';PU.forEach((t,i)=>{const d=UT[t];if(met(t))h+=`<button id="u-${t}" title="HP ${d.hp}, ${d.heal?'heals '+d.heal:'damage '+d.dmg}, range ${d.rng} · key ${i+1}" onclick="buyU('${t}')">${sub(t)}</button>`});
 $('buy').innerHTML=h;
 h=`<span class="grp"><span>All units</span><button id="ma-all" onclick="setMode('all','attack')">Attack</button><button id="mh-all" onclick="setMode('all','hold')">Hold</button></span>`;
 for(const t of PU){if(locked(t))continue;h+=`<span class="grp"><span>${UT[t].n}</span><button id="ma-${t}" onclick="setMode('${t}','attack')">Attack</button><button id="mh-${t}" onclick="setMode('${t}','hold')">Hold</button></span>`}
 $('grp').innerHTML=h;
 h='';for(const k in BLD)if(bldOpen(k))h+=`<button id="b-${k}" title="${BLD[k].desc}" onclick="buyB('${k}')">${sub(k)}</button>`;
 for(const k in SMN)h+=`<button id="s-${k}" title="For your units in this level" onclick="buySm('${k}')">${sub('sm'+k)}</button>`;
 $('bld').innerHTML=h;
 h='';for(const k of resList())h+=`<button id="r-${k}" onclick="tapR('${k}')">${RES[k].n.startsWith('Unlock')?'<span></span><small>new under Units</small>':sub(k)}</button>`;
 $('res').innerHTML=h;
 refresh();
}
// only touch the DOM when something changed
function setB(b,txt,dis,cls){const e=b.firstElementChild||b;if(e.textContent!==txt)e.textContent=txt;if(b.disabled!==dis)b.disabled=dis;if(cls!=null&&b.className!==cls)b.className=cls}
function refresh(){
 let all=null;
 const full=army()>=CAP;
 for(const t of PU){if(!met(t))continue;const d=UT[t],lock=locked(t);setB($('u-'+t),`${d.n} (${lock?'🔒':full?'full':ucost(t)+'g'})`,!!lock||full||G.gold<ucost(t));
  if(!lock){setB($('ma-'+t),'Attack',false,G.mode[t]=='attack'?'on':'');setB($('mh-'+t),'Hold',false,G.mode[t]=='hold'?'on':'');all=all==null||all==G.mode[t]?G.mode[t]:'mix'}}
 setB($('ma-all'),'Attack',false,all=='attack'?'on':'');setB($('mh-all'),'Hold',false,all=='hold'?'on':'');
 for(const k in SMN)setB($('s-'+k),`${SMN[k]} x${G.sm[k]} (${smCost(k)}g)`,G.gold<smCost(k));
 for(const k in BLD){if(!bldOpen(k))continue;const full=k=='tower'&&G.b.tower>=4,no=k=='market'&&G.L.noInc;setB($('b-'+k),`${BLD[k].n} x${G.b[k]} (${no?'🔒':full?'max':bcost(k)+'g'})`,no||full||G.gold<bcost(k))}
 for(const k of resList()){const done=!!G.r[k];setB($('r-'+k),`${resName(k)} (${rcost(k)}K)${done?' ✓':''}`,done||G.kn<rcost(k))}
 const ab=$('ab'),cd=Math.ceil(G.ab),abt=cd>0?'🏹 '+cd+'<span class="mt">s</span>':TOUCH?'🏹<span class="mt"> Go!</span>':'🏹 Q';if(ab.dataset.t!==abt){ab.dataset.t=abt;ab.innerHTML=abt}
 if(ab.disabled!==(cd>0||G.over))ab.disabled=cd>0||G.over;ab.classList.toggle('rdy',!ab.disabled);
}
function setMode(t,m){if(t=='all')for(const k in G.mode)G.mode[k]=m;else G.mode[t]=m;refresh()}
// one tap for the whole army, shown while the Giant King is on the field (also key R)
function flee(){if(G&&!G.over)setMode('all',Object.values(G.mode).every(m=>m=='hold')?'attack':'hold')}
function buyU(t){if(!locked(t)&&G.gold>=ucost(t)&&army()<CAP){G.gold-=ucost(t);G.bought[t]=(G.bought[t]||0)+1;spawn(0,t);refresh()}}
function buyB(k){const c=bcost(k);if(G.gold>=c&&bldOpen(k)&&!(k=='tower'&&G.b.tower>=4)&&!(k=='market'&&G.L.noInc)){G.gold-=c;G.b[k]++;if(G.R)addWall(0,k);sfx('build');if(k=='tower')showReach(0);refresh()}}
// how far the towers of a side shoot, on the ground for a few seconds (drawn in view.js)
function showReach(team){G.reach={team,k:4}}
// a double tap must not also buy the next step, which has just appeared under your finger
function tapR(k){const t=performance.now(),n=RES[k].need;if(n&&RES[n].next==k&&t-(G.resAt||0)<500)return;if(!G.r[k]&&G.kn>=rcost(k))G.resAt=t;buyR(k)}
function buyR(k){if(!G.r[k]&&resOpen(k)&&G.kn>=rcost(k)){G.kn-=rcost(k);G.r[k]=1;if(k=='twr'&&G.b.tower)showReach(0);if(k=='mil')for(const u of G.u)if(u.team==0){u.hp*=1.2;u.max*=1.2}sfx('build');const n=resName(k);say(n.startsWith('Unlock ')?n.slice(7)+' unlocked':'Research done: '+n,2.5);ui()}}
// tabs (only visible on small screens; on desktop all panes are shown)
function tab(k){for(const p of['buy','grp','bld','res']){$('p-'+p).classList.toggle('on',p==k);$('t-'+p).classList.toggle('on',p==k)}}
function pause(on){if(!G||G.over)return;PZ=on==null?!PZ:on;labels()}
function fast(){speed=speed==1?2:1;labels()}
function labels(){
 $('pmenu').hidden=!PZ||!G||G.over;
 $('pz').textContent=PZ?'▶':'⏸';$('pz').title=PZ?'Resume (space)':'Pause (space)';$('pz').setAttribute('aria-pressed',String(PZ));
 $('spd').innerHTML=`<span class="long">Speed </span>x${speed}`;
 $('snd').innerHTML=`${muted?'🔇':'🔊'}<span class="long"> Sound ${muted?'off':'on'}</span>`;$('snd').setAttribute('aria-pressed',String(!muted));
}
$('spd').onclick=fast;$('pz').onclick=()=>pause();$('ab').onclick=cast;
$('snd').onclick=()=>{setMute(!muted);labels()};
$('menu').onclick=showMenu;
labels();
