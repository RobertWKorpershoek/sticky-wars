// Headless runner: evaluates the game scripts (same list and order as index.html) in a vm with a stubbed DOM.
// No rendering, input or sound happens here: requestAnimationFrame does nothing and there is no AudioContext.
const vm=require('vm'),fs=require('fs');
const files=[...fs.readFileSync(__dirname+'/index.html','utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
const scripts=files.map(f=>new vm.Script(fs.readFileSync(__dirname+'/'+f,'utf8'),{filename:f}));
const noop=()=>{};
function make(meta,setTimeout){
 const ctx0=new Proxy({},{get:()=>noop,set:()=>true});
 // element stub: known props have sensible values, unknown props read as no-op functions, writes are stored
 const els={};
 const el=()=>new Proxy({style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},
  clientWidth:960,clientHeight:420,width:960,height:420,getContext:()=>ctx0,
  getBoundingClientRect:()=>({left:0,top:0,width:960,height:420})},
  {get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>(t[k]=v,true)});
 const c={console,Math,JSON,performance,
  document:{addEventListener(){},getElementById:id=>els[id]||(els[id]=el()),querySelectorAll:()=>[]},
  localStorage:{getItem:k=>k=='stickywars'?JSON.stringify({v:3,pts:0,done:9,meta}):null,setItem(){},removeItem(){},clear(){}},
  setTimeout,requestAnimationFrame(){},confirm:()=>true,addEventListener(){},removeEventListener(){},devicePixelRatio:1};
 c.location={hash:'',pathname:'/',search:''};c.window=c;vm.createContext(c);for(const s of scripts)s.runInContext(c);
 return c;
}
function run(li,strat,meta,maxT=1200,pre=''){
 let q=[],now=0;
 const c=make(meta,(f,ms)=>q.push([now+ms/1000,f]));
 vm.runInContext(`${pre};start(${li});speed=1;`,c);
 const step=()=>{ // bot
  vm.runInContext('{'+strat+'}',c);
 };
 let t=0;
 while(t<maxT){
  now=t;q=q.filter(([at,f])=>{if(at<=t){f();return false}return true});
  if(Math.round(t*20)%20==0)step();
  vm.runInContext('update(0.05)',c);t+=.05;
  if(process.env.DBG&&Math.round(t*20)%200==0)console.log(Math.round(t),vm.runInContext('JSON.stringify([G.pb|0,G.eb|0,G.gold|0,G.wave,G.u.map(u=>(u.team?"e":"p")+u.t.slice(0,2)+(u.x|0)+":"+(u.hp|0)).join(" ")])',c));
  if(vm.runInContext('G.over',c))break;
 }
 return vm.runInContext('({win:!!G.win,stars:G.stars||0,now:G.now||0,miss:G.miss,cn:G.cn,rush:Math.round(G.t-G.hitT),t:Math.round(G.t),pb:Math.round(G.pb),eb:Math.round(G.eb),gold:Math.round(G.gold),b:G.b,wave:G.wave,razed:G.razed,his:G.R?G.R.lost:0,kills:G.kills,lost:G.lost,why:G.win||G.L.endless?null:lossWhy()})',c);
}
run.levels=()=>vm.runInContext('LEVELS.length',make({},noop));
module.exports=run;
