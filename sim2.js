// Balance check: runs bots over all levels N times and prints win rate and average time of the wins.
// Usage: node sim2.js [metaJSON | prof | half]
//  prof: per level the upgrades a player has with three stars on every earlier level (L1 0 points ... L12 33);
//  half: the same with half those points (a player who spent badly or replays nothing)
// env: N=runs per level (default 10), LV=only this level index, DBG=1 trace per 10 s (runs serially), J=worker threads,
//      PRE=JS run before each level starts, for what-if tests (e.g. PRE="LEVELS[6].base=3500")
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const run=require('./simlib.js');
const base=`
 const my=G.u.filter(u=>u.team==0).length;
 const order=ORDER;
 let want=null;for(const [k,n] of order)if(bldOpen(k)&&G.b[k]<n){want=k;break}
 if(want&&G.gold>=bcost(want))buyB(want);
 EXTRA
 const saving=want&&my>=2||SAVE;
 if(!saving)for(const t of UNITS)while(G.gold>=ucost(t)&&army()<CAP)buyU(t);
 const m=(my>=6+G.wave*1.5||ATTACK)?'attack':'hold';for(const t in G.mode)G.mode[t]=m;`;
const o1="[['market',1],['tower',1],['market',2],['tower',2],['barracks',1],['tower',3],['tower',4]]";
const o2="[['market',1],['library',1],['tower',1],['market',2],['tower',2],['barracks',1],['range',1],['tower',3],['tower',4]]";
// tech bot extras: about one Monnik per 6 units, attack a Katapult that shells the hold line
const monk=`const monks=G.u.filter(u=>u.team==0&&u.t=='monk').length,needMonk=G.r.monk&&monks<Math.floor(my/6);
 if(needMonk&&G.gold>=ucost('monk'))buyU('monk');`;
// research in a fixed order (same as the old threshold chain: eco, def, mil, spear); tower range early only against catapults
const res=`
 const cl=!!(G.L.sp&&G.L.sp.cat);
 for(const k of['eco','def','mil','spear',...(cl?['twr']:[]),'monk','mage','twr','mil2','eco2'])if(!G.r[k]&&resOpen(k)){if(G.kn>=rcost(k))buyR(k);break}`;
const bots={
 idle:'',
 simple:base.replace('ORDER',o1).replace('UNITS',"['sword','archer'].filter(t=>!locked(t))").replace('EXTRA','').replace('SAVE','false').replace('ATTACK','false'),
 tech:base.replace('ORDER',o2).replace('UNITS',"['mage','spear','archer','sword'].filter(t=>!locked(t))")
  .replace('EXTRA',monk).replace('SAVE','needMonk&&my>=4').replace('ATTACK',"G.u.some(u=>u.team==1&&u.t=='cat'&&u.x<HOLD+450)&&my>=4")+res,
};
// smart: the tech bot, but it reads the level twist and adapts its build order and when it attacks.
// The fixed-tactic tech bot should struggle on several twists; smart should win them with the expected upgrades.
const smart=`
 const ANTI={sword:'mage',archer:'shield',spear:'archer',mage:'rider',shield:'mage',rider:'spear',monk:'rider'}; // what beats what; the game itself never says it
 const L=G.L,my=G.u.filter(u=>u.team==0).length;
 let order=${o2},thr=6+G.wave*1.5,hold=false,push=false;
 if(L.deadline){order=[['market',1],['barracks',1],['tower',1],['library',1]];thr=8;push=G.t>L.deadline-80}
 if(L.siege&&G.t<L.siege.dur){order=[['tower',1],['tower',2],['barracks',1],['tower',3]];hold=true}
 if(L.noInc){order=[['barracks',1],['tower',1],['range',1],['barracks',2],['library',1],['range',2],['barracks',3]];thr=8}
 if(L.survive){order=[['tower',1],['market',1],['tower',2],['library',1],['tower',3],['tower',4],['market',2],['market',3]];hold=true}
 if(L.et>=4){order=[['market',1],['library',1],['tower',1],['market',2],['market',3],['tower',2],['market',4],['market',5],['tower',3]];thr=Math.max(28,thr)}
 if(L.counter)thr=Math.max(26,thr);
 if(L.camps)thr=Math.max(24,thr);
 // the rival: stay home until your army is worth more than his, or when he has just marched and failed
 if(G.R){order=[['market',1],['tower',1],['library',1],['market',2],['barracks',1],['tower',2],['market',3],['range',1]];thr=worth(0)>worth(1)*1.25+G.etcd.length*120&&my>=10||my>=46?0:999}
 if(L.boss)thr=G.boss?thr:(G.eb<G.ebMax*(L.boss.f+.15)?32:thr);
 let want=null;for(const [k,n] of order)if(bldOpen(k)&&G.b[k]<n){want=k;break}
 if(want&&G.gold>=bcost(want))buyB(want);
 const monks=G.u.filter(u=>u.team==0&&u.t=='monk').length,needMonk=G.r.monk&&monks<Math.floor(my/6);
 if(needMonk&&G.gold>=ucost('monk'))buyU('monk');
 const saving=want&&my>=(hold?6:2)||needMonk&&my>=4;
 // buys what beats the enemies on the field plus the announced wave, in proportion to what it already has
 if(!saving){const c={};for(const u of G.u)if(u.team&&ANTI[u.t])c[ANTI[u.t]]=(c[ANTI[u.t]]||0)+1;if(L.types.length>2)c[ANTI[G.nx]]=(c[ANTI[G.nx]]||0)+4;
  for(const t in c)if(locked(t))delete c[t];else c[t]/=1+G.u.filter(u=>!u.team&&u.t==t).length;
  const a=Object.keys(c).sort((x,y)=>c[y]-c[x])[0];
  if(a)while(G.gold>=ucost(a)&&army()<CAP)buyU(a);
  else for(const t of ['mage','spear','archer','sword'].filter(t=>!locked(t)))while(G.gold>=ucost(t)&&army()<CAP)buyU(t)}
 const cat=G.u.some(u=>u.team==1&&u.t=='cat'&&u.x<HOLD+450)&&my>=4;
 const m=G.slam?'hold':!hold&&(my>=thr||push)||cat||G.u.some(u=>u.st>0)?'attack':'hold';for(const t in G.mode)G.mode[t]=m;
 const cl=!!(L.sp&&L.sp.cat);
 for(const k of['eco','def','mil','spear',...(L.types.includes('rider')?['shield']:[]),...(cl?['twr']:[]),'mage','monk',...(L.types.includes('shield')?['shield']:[]),'twr','mil2','eco2'])if(!G.r[k]&&resOpen(k)){if(G.kn>=rcost(k))buyR(k);break}`;
bots.smart=smart;
// eco: Robert's favourite: as many Markets as possible (up to 12, between a few towers), then an army; attacks with a big group
bots.eco=`
 const L=G.L,my=army();
 const order=L.noInc?[['barracks',1],['tower',1],['range',1]]:[['market',2],['tower',1],['market',4],['library',1],['market',6],['tower',2],['market',8],['barracks',1],['market',10],['tower',3],['market',12]];
 let want=null;for(const [k,n] of order)if(bldOpen(k)&&G.b[k]<n){want=k;break}
 if(want&&G.gold>=bcost(want))buyB(want);
 const saving=want&&my>=(G.wave>2?8:3);
 if(!saving)for(const t of ['mage','spear','archer','sword'].filter(t=>!locked(t)))while(G.gold>=ucost(t)&&army()<CAP)buyU(t);
 const m=L.survive?'hold':(my>=Math.min(CAP-5,12+G.wave*1.5)||L.deadline&&G.t>L.deadline-70)?'attack':'hold';for(const t in G.mode)G.mode[t]=m;
 for(const k of['eco','mil','spear','def','monk','mage','mil2','eco2','twr'])if(!G.r[k]&&resOpen(k)){if(G.kn>=rcost(k))buyR(k);break}`;
// spam: what a player found works everywhere: a couple of Markets, then as many Barracks and Archery Ranges as it
// can afford, units from what is left, and attack with a big army. Should not beat smart
bots.spam=`
 const L=G.L,my=G.u.filter(u=>u.team==0).length;
 if(G.b.market<2&&!L.noInc){if(G.gold>=bcost('market'))buyB('market')}
 else if(G.b.tower<1){if(G.gold>=bcost('tower'))buyB('tower')}
 else{const k=!bldOpen('range')||bcost('barracks')<=bcost('range')?'barracks':'range';if(G.gold>=bcost(k))buyB(k);
  if(G.gold>bcost(k)+150)for(const t of['spear','archer','sword'].filter(t=>!locked(t)))while(G.gold>=ucost(t)+bcost(k)&&army()<CAP)buyU(t)}
 const m=my>=(L.survive?999:14+G.wave)?'attack':'hold';for(const t in G.mode)G.mode[t]=m;
 for(const k of['eco','mil','spear','def','mil2'])if(!G.r[k]&&resOpen(k)){if(G.kn>=rcost(k))buyR(k);break}`;
// every bot (except idle and simple) buys from the Smid once its army is close to the limit
const SMID=`\n if(army()>=CAP-3){const k=G.sm.w<=G.sm.a?'w':'a';if(G.gold>=smCost(k))buySm(k)}`;
for(const n of['tech','smart','eco','spam'])bots[n]+=SMID;
// the eco bot builds a Market only while it pays back within 45 s, like a player who looks at the price
bots.eco=bots.eco.replace("let want=null;for(const [k,n] of order)if(bldOpen(k)&&G.b[k]<n){want=k;break}","let want=null;for(const [k,n] of order)if(bldOpen(k)&&G.b[k]<n&&!(k=='market'&&bcost('market')/(3*(1+.15*P('inc'))*ecoM())>45)){want=k;break}");
// spend a point for every star of all earlier levels round-robin; ranks cost 1-1-2-2-3-3
const RANK=[1,1,2,2,3,3],ORD=['dmg','hp','bty','inc','cu','gold','kn','cb'];
function profile(li,f){let p=Math.floor(3*li*f);const m={};let go=true;
 while(go){go=false;for(const k of ORD){const r=m[k]||0;if(r<6&&p>=RANK[r]){p-=RANK[r];m[k]=r+1;go=true}}}return m}
const metaFor=(meta,li)=>meta=='prof'?profile(li,1):meta=='half'?profile(li,.5):meta;
function runJob(j,meta){let w=0,t=0;for(let i=0;i<j.k;i++){const r=run(j.li,bots[j.n],metaFor(meta,j.li),1200,process.env.PRE||'');if(r.win){w++;t+=r.t}}return{w,t}}
module.exports={bots,run,profile};
if(isMainThread&&require.main===module){
 const a=process.argv[2],meta=a=='prof'||a=='half'?a:a?JSON.parse(a):{};
 const N=+(process.env.N||10),LV=process.env.LV;
 const levels=LV?[+LV]:[...Array(run.levels()).keys()];
 const out={},key=(n,li)=>n+'|'+li;
 const print=()=>{for(const n in bots)console.log(n.padEnd(7),levels.map(li=>{const r=out[key(n,li)];
  return`L${li+1} ${Math.round(100*r.w/N)}%${r.w?' ~'+Math.round(r.t/r.w/60*10)/10+'m':''}`}).join(' | '))};
 const jobs=[],size=Math.max(1,Math.ceil(N/4));
 for(const n in bots)for(const li of levels){out[key(n,li)]={w:0,t:0};for(let k=N;k>0;k-=size)jobs.push({n,li,k:Math.min(size,k)})}
 const add=(j,r)=>{const o=out[key(j.n,j.li)];o.w+=r.w;o.t+=r.t};
 const J=Math.min(jobs.length,+(process.env.J||Math.max(1,require('os').cpus().length-1)));
 if(process.env.DBG||J<=1){for(const j of jobs)add(j,runJob(j,meta));print()}
 else{let next=0,done=0;
  for(let i=0;i<J;i++){const w=new Worker(__filename,{workerData:{meta}});
   const give=()=>{if(next<jobs.length)w.postMessage(jobs[next++]);else w.terminate()};
   w.on('message',m=>{add(m.j,m.r);if(++done==jobs.length)print();give()});
   w.on('error',e=>{console.error(e);process.exit(1)});
   give()}}
}else if(require.main===module)parentPort.on('message',j=>parentPort.postMessage({j,r:runJob(j,workerData.meta)}));
