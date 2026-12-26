// Verify, step 3: compares the balance of the working copy with a git ref (default origin/master), same bots, same upgrades.
// Usage: node .claude/skills/verify/balance.js [ref]     env: N=runs per level (default 20), BOTS=idle,smart,eco,spam, META=prof|half
// Prints both tables. Exit code 1 when idle wins anything, or smart wins a level in less than 15% of the runs (only judged from N=10).
// Differences of 30 points or more get a mark: with N=20 a smaller difference can be chance.
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const ROOT=path.resolve(__dirname,'../../..'),ref=process.argv[2]||'origin/master',N=+(process.env.N||20);
const bots=(process.env.BOTS||'idle,smart,eco,spam').split(','),meta=process.env.META||'prof';
const git=a=>cp.execFileSync('git',a,{cwd:ROOT,maxBuffer:1e8});
const old=fs.mkdtempSync(path.join(os.tmpdir(),'sticky-balans-'));
for(const f of git(['ls-tree','--name-only',ref]).toString().split('\n').filter(f=>/\.(js|html)$/.test(f)))fs.writeFileSync(path.join(old,f),git(['show',`${ref}:${f}`]));
// one process per half of the runs, so two cores are used without depending on the worker settings of sim2.js
const runner=`const s=require(process.argv[1]+'/sim2.js'),[bots,meta,n]=JSON.parse(process.argv[2]),o={};
 for(const b of bots){if(!(b in s.bots))continue;o[b]=[];for(let l=0;l<s.run.levels();l++){let w=0,t=0;for(let i=0;i<n;i++){const r=s.run(l,s.bots[b],s.profile(l,meta=='half'?.5:1));if(r.win){w++;t+=r.t}}o[b].push([w,t])}}
 console.log(JSON.stringify(o))`;
const part=(dir,n)=>new Promise((ok,no)=>cp.execFile(process.execPath,['-e',runner,dir,JSON.stringify([bots,meta,n])],{maxBuffer:1e8},(e,out)=>e?no(e):ok(JSON.parse(out))));
async function table(dir){
 const [a,b]=await Promise.all([part(dir,Math.ceil(N/2)),part(dir,Math.floor(N/2))]),o={};
 for(const k in a)o[k]=a[k].map(([w,t],i)=>{const W=w+b[k][i][0],T=t+b[k][i][1];return{p:Math.round(100*W/N),m:W?(T/W/60).toFixed(1):'-'}});
 return o}
(async()=>{
 const a=await table(old),b=await table(ROOT);let bad=0;fs.rmSync(old,{recursive:true,force:true});
 console.log(`N=${N}, upgrades ${meta}: ${ref} -> werkkopie (winst%, minuten)`);
 for(const k in b)console.log(k.padEnd(6)+b[k].map((x,i)=>{const o=(a[k]||[])[i];return`L${i+1} ${o?o.p+'%':'nieuw'}->${x.p}% ${o?o.m:'-'}->${x.m}m${o&&Math.abs(o.p-x.p)>=30?' !!':''}`}).join(' | '));
 (b.idle||[]).forEach((x,i)=>{if(x.p){bad++;console.log(`FOUT level ${i+1}: niets doen wint ${x.p}%`)}});
 if(N>=10)(b.smart||[]).forEach((x,i)=>{if(x.p<15){bad++;console.log(`FOUT level ${i+1}: smart wint maar ${x.p}%`)}});
 console.log(bad?'Balans niet in orde':'Geen harde balansfouten');process.exit(bad?1:0);
})().catch(e=>{console.error('FOUT balansvergelijking afgebroken: '+e.message);process.exit(1)});
