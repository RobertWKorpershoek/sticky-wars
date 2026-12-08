// Balance check: runs bots over all levels N times and prints win rate.
// Usage: node sim2.js [metaJSON]   env: N=runs (default 10), LV=only this level index
const run=require('./simlib.js');
const base=`
 const my=G.u.filter(u=>u.team==0).length;
 const order=ORDER;
 let want=null;for(const [k,n] of order)if(G.b[k]<n){want=k;break}
 if(want&&G.gold>=bcost(want))buyB(want);
 const saving=want&&my>=2;
 if(!saving)for(const t of UNITS)while(G.gold>=ucost(t)&&my<80)buyU(t);
 const m=(my>=6+G.wave*1.5)?'attack':'hold';for(const t in G.mode)G.mode[t]=m;`;
const o1="[['market',1],['tower',1],['market',2],['tower',2],['barracks',1],['tower',3],['tower',4]]";
const o2="[['market',1],['library',1],['tower',1],['market',2],['tower',2],['barracks',1],['range',1],['tower',3],['tower',4]]";
const res=`
 if(G.kn>=40&&!G.r.eco)buyR('eco');else if(G.kn>=50&&!G.r.mil)buyR('mil');else if(G.kn>=60&&!G.r.spear)buyR('spear');else if(G.kn>=45&&!G.r.def)buyR('def');else if(G.kn>=120&&!G.r.mage)buyR('mage');`;
const bots={
 idle:'',
 simple:base.replace('ORDER',o1).replace('UNITS',"['sword','archer']"),
 tech:base.replace('ORDER',o2).replace('UNITS',"['mage','spear','archer','sword'].filter(t=>!UT[t].need||G.r[UT[t].need])")+res,
};
const meta=process.argv[2]?JSON.parse(process.argv[2]):{};
const N=+(process.env.N||10);
for(const n in bots){
 const row=[];
 for(let li=+(process.env.LV||0);li<(process.env.LV?+process.env.LV+1:6);li++){
  let w=0,t=0;for(let i=0;i<N;i++){const r=run(li,bots[n],meta);if(r.win){w++;t+=r.t}}
  row.push(`L${li+1} ${Math.round(100*w/N)}%${w?' ~'+Math.round(t/w/60*10)/10+'m':''}`);
 }
 console.log(n.padEnd(7),row.join(' | '));
}
