const vm=require('vm'),fs=require('fs');
const src=fs.readFileSync(__dirname+'/game.js','utf8');
function run(li,strat,meta,maxT=1200){
 let q=[],now=0;
 const el=()=>new Proxy({style:{}},{get:(t,k)=>k in t?t[k]:(()=>{}),set:(t,k,v)=>(t[k]=v,true)});
 const ctx0=new Proxy({},{get:()=>()=>{},set:()=>true});
 const c={console,Math,JSON,performance,
  document:{getElementById:()=>({style:{},getContext:()=>ctx0,set onclick(v){},set onmousemove(v){},set onmouseleave(v){}})},
  localStorage:{getItem:()=>JSON.stringify({pts:0,done:9,meta}),setItem(){},clear(){}},
  setTimeout:(f,ms)=>q.push([now+ms/1000,f]),requestAnimationFrame(){},confirm:()=>true};
 c.window=c;vm.createContext(c);vm.runInContext(src,c);
 vm.runInContext(`start(${li});speed=1;`,c);
 const step=()=>{ // bot
  vm.runInContext('{'+strat+'}',c);
 };
 let t=0;
 while(t<maxT){
  now=t;q=q.filter(([at,f])=>{if(at<=t){f();return false}return true});
  if(Math.round(t*20)%20==0)step();
  vm.runInContext('update(0.05)',c);t+=.05;
  if(process.env.DBG&&Math.round(t*20)%200==0)console.log(Math.round(t),vm.runInContext('JSON.stringify([G.pb|0,G.eb|0,G.gold|0,G.wave,G.u.map(u=>(u.team?"e":"p")+u.t[0]+(u.x|0)+":"+(u.hp|0)).join(" ")])',c));
  if(vm.runInContext('G.over',c))break;
 }
 return vm.runInContext('({win:G.eb<=0,t:Math.round(G.t),pb:Math.round(G.pb),eb:Math.round(G.eb),gold:Math.round(G.gold),b:G.b,wave:G.wave})',c);
}
module.exports=run;

