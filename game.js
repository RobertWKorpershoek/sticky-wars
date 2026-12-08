
const $=id=>document.getElementById(id),cv=$('c'),ctx=cv.getContext('2d');
const W=2400,GY=340,PB=90,EB=2310,HOLD=PB+200;
const UT={
 sword:{n:'Swordsman',cost:50,hp:60,dmg:7,rng:24,cd:.7,spd:60,col:'#444',bounty:20},
 archer:{n:'Archer',cost:80,hp:40,dmg:6,rng:170,cd:.9,spd:50,col:'#2a6',bounty:25},
 spear:{n:'Spearman',cost:160,hp:140,dmg:16,rng:44,cd:.9,spd:55,col:'#C30A14',bounty:45,need:'spear'},
 mage:{n:'Mage',cost:260,hp:55,dmg:30,rng:165,cd:1.8,spd:45,col:'#82c',bounty:60,need:'mage',splash:40}
};
const LEVELS=[
 {iv:20,n:1,types:['sword'],hp:1,base:800,gold:100,time:'~3 min'},
 {iv:19,n:2,types:['sword','archer'],hp:1.1,base:1100,gold:100,time:'~4 min'},
 {iv:18,n:2,types:['sword','archer'],hp:1.2,base:1400,gold:150,time:'~5 min'},
 {iv:18,n:2,types:['sword','archer','spear'],hp:1.15,base:1800,gold:250,time:'~6 min'},
 {iv:17,n:3,g:.45,types:['sword','archer','spear','mage'],hp:1.1,base:2400,gold:300,time:'~8 min'},
 {iv:16,n:4,g:.5,types:['sword','archer','spear','mage'],hp:1.2,base:3200,gold:350,time:'~10 min'}
];
const META={
 gold:['Meer startgeld (+60)',5],inc:['Passief inkomen (+15%)',5],kn:['Knowledge-productie (+15%)',5],
 cu:['Goedkopere units (-5%)',5],cb:['Goedkopere gebouwen (-5%)',5],dmg:['Sterkere units (+8%)',5],bty:['Geld per kill (+12%)',5]};
const BLD={
 barracks:{n:'Barracks',cost:220,desc:'Produceert Swordsmen'},
 range:{n:'Archery Range',cost:300,desc:'Produceert Archers'},
 library:{n:'Library',cost:200,desc:'+1.5 Knowledge/s'},
 market:{n:'Market',cost:180,desc:'+3 goud/s'},
 tower:{n:'Archer Tower',cost:150,desc:'Verdedigt de basis (max 4)'}
};
const RES={
 eco:{n:'Economie +20%',cost:40},mil:{n:'Militair +20% dmg',cost:50},rsc:{n:'Research +30% Knowledge',cost:40},
 def:{n:'Torens +30% dmg',cost:45},spear:{n:'Ontgrendel Spearman',cost:60},mage:{n:'Ontgrendel Mage',cost:120}
};
let save=JSON.parse(localStorage.getItem('stickywars')||'null')||{pts:0,done:0,meta:{}};
const store=()=>localStorage.setItem('stickywars',JSON.stringify(save));
const M=k=>save.meta[k]||0;
let G=null,cam=0,keys={},mx=-1,speed=1;

function start(li){
 const L=LEVELS[li];
 G={li,L,t:0,gold:L.gold+M('gold')*60,kn:0,u:[],eb:L.base,ebMax:L.base,pb:1000,pbMax:1000,
  mode:{sword:'attack',archer:'attack',spear:'attack',mage:'attack'},
  b:{barracks:0,range:0,library:0,market:0,tower:0},bt:{barracks:0,range:0},
  r:{},wt:30,wave:0,fx:[],sq:[],tcd:[0,0,0,0],over:false};
 cam=0;$('ov').style.display='none';ui();
}
const cm=(k,v)=>v*(1-.05*M(k));
const ucost=t=>Math.round(cm('cu',UT[t].cost));
const bcost=k=>Math.round(cm('cb',BLD[k].cost)*(k=='tower'?1+.25*G.b.tower:1+.3*G.b[k]));
function spawn(team,t,hpm=1){
 const d=UT[t];const hp=d.hp*hpm;
 G.u.push({team,t,x:team?EB-30:PB+30,hp,max:hp,cd:0,y:Math.random()*30,dm:hpm});
}
function dmgOf(u){let m=u.team==0?(1+.08*M('dmg'))*(G.r.mil?1.2:1):1+(G.li*.05);return UT[u.t].dmg*m}
function income(){return(6+3*G.b.market)*(1+.15*M('inc'))*(G.r.eco?1.2:1)}
function kincome(){return(.4+1.5*G.b.library)*(1+.15*M('kn'))*(G.r.rsc?1.3:1)}

function update(dt){
 if(!G||G.over)return;
 G.t+=dt;G.gold+=income()*dt;G.kn+=kincome()*dt;
 G.wt-=dt;
 if(G.wt<=0){G.wave++;G.wt=G.L.iv;const n=Math.floor(G.L.n+G.wave*(G.L.g||.7));
  for(let i=0;i<n;i++)G.sq.push({at:i*.5,t:G.L.types[Math.floor(Math.random()*G.L.types.length)],hpm:G.L.hp*(1+G.wave*.05)});}
 for(const s of G.sq)if((s.at-=dt)<=0)spawn(1,s.t,s.hpm);G.sq=G.sq.filter(s=>s.at>0);
 for(const k of['barracks','range']){const c=G.b[k];if(c){G.bt[k]+=dt*c;if(G.bt[k]>=7){G.bt[k]=0;spawn(0,k=='barracks'?'sword':'archer');}}}
 for(const u of G.u){
  const d=UT[u.t];u.cd-=dt;
  const dir=u.team?-1:1,rng=d.rng;
  let tgt=null,best=1e9;
  for(const o of G.u)if(o.team!=u.team&&o.hp>0){const dist=Math.abs(o.x-u.x);if(dist<best){best=dist;tgt=o}}
  const bx=u.team?PB:EB;let baseD=Math.abs(bx-u.x);
  let inR=tgt&&best<=rng,baseIn=baseD<=rng+25;
  const hold=u.team==0&&G.mode[u.t]=='hold';
  if(u.cd<=0&&(inR||baseIn)){
   u.cd=d.cd;const dm=dmgOf(u);
   if(inR){hit(tgt,dm,u);if(d.splash)for(const o of G.u)if(o!=tgt&&o.team!=u.team&&Math.abs(o.x-tgt.x)<d.splash)hit(o,dm*.6,u);
    G.fx.push({x1:u.x,x2:tgt.x,y:GY-20-u.y*.3,t:.12,r:d.rng>60});}
   else{if(u.team)G.pb-=dm;else G.eb-=dm;G.fx.push({x1:u.x,x2:bx,y:GY-20,t:.12,r:d.rng>60});}
  }
   if(hold){if(!inR&&u.x>HOLD)u.x-=d.spd*dt;else if(!inR&&u.x<HOLD-20)u.x+=d.spd*dt}
   else if(!(inR||baseIn))u.x+=dir*d.spd*dt*(u.team==1?.9:1);
 }
 // towers
 for(let i=0;i<G.b.tower;i++){G.tcd[i]-=dt;if(G.tcd[i]<=0){
  const tx=PB+90+i*55;let tg=null,bd=1e9;
  for(const o of G.u)if(o.team==1&&o.hp>0){const dd=Math.abs(o.x-tx);if(dd<260&&dd<bd){bd=dd;tg=o}}
  if(tg){G.tcd[i]=.8;hit(tg,9*(G.r.def?1.3:1)*(1+.08*M('dmg')),null);G.fx.push({x1:tx,x2:tg.x,y:GY-50,t:.1,r:1})}}}
 G.u=G.u.filter(u=>u.hp>0);
 for(const u of G.u)u.x=Math.max(PB-10,Math.min(EB+10,u.x));
 if(G.eb<=0)end(true);else if(G.pb<=0)end(false);
 for(const f of G.fx)f.t-=dt;G.fx=G.fx.filter(f=>f.t>0);
}
function hit(o,dm,src){o.hp-=dm;if(o.hp<=0&&o.team==1&&!o.dead){o.dead=1;G.gold+=UT[o.t].bounty*(1+.12*M('bty'))*(G.r.eco?1.2:1);}}
function end(win){
 G.over=true;let pts=0;
 if(win){pts=3+G.li*2;save.pts+=pts;save.done=Math.max(save.done,G.li+1);store();}
 $('ov').style.display='block';
 $('ovin').innerHTML=`<h1>${win?'Overwinning!':'Nederlaag'}</h1><p>${win?`Je ontvangt <b>${pts} upgradepunten</b>.`:'Je basis is vernietigd. Pas je strategie aan (bijv. via respec) en probeer opnieuw.'}</p>
 <button onclick="start(${G.li})">Opnieuw</button> <button onclick="showMenu()">Menu / upgrades</button>
 ${win&&G.li+1<LEVELS.length?`<button onclick="start(${G.li+1})">Volgend level</button>`:''}`;
}
function showMenu(){
 $('ov').style.display='block';
 let h=`<h1>Sticky Wars</h1><h2>Levels</h2>`;
 LEVELS.forEach((L,i)=>{h+=`<div class="row"><span>Level ${i+1} (${L.time}, vijand-basis ${L.base} HP)</span><button ${i>save.done?'disabled':''} onclick="start(${i})">Start</button></div>`});
 h+=`<h2 style="margin-top:16px">Permanente upgrades (punten: ${save.pts})</h2>`;
 for(const k in META)h+=`<div class="row"><span>${META[k][0]} — ${M(k)}/${META[k][1]}</span><button ${save.pts<1||M(k)>=META[k][1]?'disabled':''} onclick="up('${k}')">+ (1 punt)</button></div>`;
 h+=`<p><button onclick="respec()">Respec (alle punten terug, gratis)</button> <button onclick="if(confirm('Alle voortgang wissen?')){localStorage.removeItem('stickywars');save={pts:0,done:0,meta:{}};showMenu()}">Reset</button> ${G&&!G.over?'<button onclick="$(\'ov\').style.display=\'none\'">Verder spelen</button>':''}</p>`;
 $('ovin').innerHTML=h;
}
function up(k){save.pts--;save.meta[k]=M(k)+1;store();showMenu()}
function respec(){for(const k in save.meta)save.pts+=save.meta[k];save.meta={};store();showMenu()}

// UI
// ui() rebuilds the buttons (only when the set changes); refresh() only updates state, so clicks are never lost
function ui(){
 let h='';for(const t in UT)h+=`<button id="u-${t}" onclick="buyU('${t}')"></button> `;
 $('buy').innerHTML=h;
 h='';for(const t in UT){if(UT[t].need&&!G.r[UT[t].need])continue;h+=`${UT[t].n}: <button id="ma-${t}" onclick="setMode('${t}','attack')">Attack</button><button id="mh-${t}" onclick="setMode('${t}','hold')">Hold</button> &nbsp;`}
 $('grp').innerHTML=h;
 h='';for(const k in BLD)h+=`<button id="b-${k}" title="${BLD[k].desc}" onclick="buyB('${k}')"></button> `;
 $('bld').innerHTML=h;
 h='';for(const k in RES)h+=`<button id="r-${k}" onclick="buyR('${k}')"></button> `;
 $('res').innerHTML=h;
 refresh();
}
function refresh(){
 for(const t in UT){const d=UT[t],b=$('u-'+t),lock=d.need&&!G.r[d.need];b.disabled=lock||G.gold<ucost(t);b.textContent=`${d.n} (${lock?'🔒':ucost(t)+'g'})`;
  if(!lock){$('ma-'+t).className=G.mode[t]=='attack'?'on':'';$('mh-'+t).className=G.mode[t]=='hold'?'on':''}}
 for(const k in BLD){const b=$('b-'+k),full=k=='tower'&&G.b.tower>=4;b.disabled=full||G.gold<bcost(k);b.textContent=`${BLD[k].n} x${G.b[k]} (${full?'max':bcost(k)+'g'})`}
 for(const k in RES){const b=$('r-'+k),done=G.r[k];b.disabled=done||G.kn<RES[k].cost;b.textContent=`${RES[k].n} (${RES[k].cost}K)${done?' ✓':''}`}
}
function setMode(t,m){G.mode[t]=m;refresh()}
function buyU(t){if(G.gold>=ucost(t)){G.gold-=ucost(t);spawn(0,t);refresh()}}
function buyB(k){const c=bcost(k);if(G.gold>=c&&!(k=='tower'&&G.b.tower>=4)){G.gold-=c;G.b[k]++;refresh()}}
function buyR(k){if(!G.r[k]&&G.kn>=RES[k].cost){G.kn-=RES[k].cost;G.r[k]=1;ui()}}
$('spd').onclick=()=>{speed=speed==1?2:1;$('spd').textContent='Snelheid x'+speed};
$('menu').onclick=showMenu;
onkeydown=e=>keys[e.key.toLowerCase()]=1;onkeyup=e=>keys[e.key.toLowerCase()]=0;
cv.onmousemove=e=>mx=e.offsetX;cv.onmouseleave=()=>mx=-1;

function stick(x,y,col,dir,u,t){
 ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();
 ctx.arc(x,y-30,5,0,7);ctx.moveTo(x,y-25);ctx.lineTo(x,y-10);
 const s=Math.sin(G.t*8+x)*5;
 ctx.moveTo(x,y-10);ctx.lineTo(x-4+s,y);ctx.moveTo(x,y-10);ctx.lineTo(x+4-s,y);
 ctx.moveTo(x,y-22);ctx.lineTo(x+dir*10,y-17);ctx.stroke();
 ctx.fillStyle=col;
 if(t=='sword'||t=='spear'){ctx.beginPath();ctx.moveTo(x+dir*10,y-17);ctx.lineTo(x+dir*(t=='spear'?28:18),y-(t=='spear'?24:28));ctx.stroke()}
 if(t=='archer'){ctx.beginPath();ctx.arc(x+dir*10,y-18,8,-1.2,1.2,dir<0);ctx.stroke()}
 if(t=='mage'){ctx.fillStyle='#d4f';ctx.beginPath();ctx.arc(x+dir*14,y-26,4,0,7);ctx.fill()}
 ctx.fillStyle='#d00';ctx.fillRect(x-10,y-42,20*u.hp/u.max,3);
}
function draw(){
 ctx.clearRect(0,0,960,420);
 ctx.save();ctx.translate(-cam,0);
 ctx.fillStyle='#EFECE8';ctx.fillRect(0,0,W,GY);
 ctx.fillStyle='#DFDBD4';ctx.fillRect(0,GY,W,80);
 ctx.fillStyle='#D0CAC0';ctx.fillRect(0,GY,W,3);
 // bases
 ctx.fillStyle='#C30A14';ctx.fillRect(PB-60,GY-110,90,110);ctx.fillStyle='#770300';ctx.fillRect(PB-60,GY-125,90,15);
 ctx.fillStyle='#333';ctx.fillRect(EB-30,GY-130,90,130);ctx.fillStyle='#000';ctx.fillRect(EB-30,GY-145,90,15);
 bar(PB-60,GY-150,90,G.pb/G.pbMax,'#C30A14');bar(EB-30,GY-165,90,G.eb/G.ebMax,'#333');
 // buildings
 let bx=PB+30;const lab={barracks:'B',range:'R',library:'L',market:'M'};
 for(const k in lab)for(let i=0;i<G.b[k];i++){ctx.fillStyle='#9E0211';ctx.fillRect(bx,GY-28,24,28);ctx.fillStyle='#fff';ctx.font='bold 14px sans-serif';ctx.fillText(lab[k],bx+6,GY-9);bx+=28;}
 for(let i=0;i<G.b.tower;i++){const tx=PB+90+i*55;ctx.fillStyle='#770300';ctx.fillRect(tx-8,GY-55,16,55);ctx.fillStyle='#000';ctx.fillRect(tx-12,GY-62,24,8)}
 for(const u of G.u)stick(u.x,GY+10+u.y,UT[u.t].col,u.team?-1:1,u,u.t);
 for(const f of G.fx){ctx.strokeStyle=f.r?'#a60':'#888';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(f.x1,f.y);ctx.lineTo(f.x2,f.y);ctx.stroke()}
 ctx.restore();
 // minimap
 ctx.fillStyle='#fff';ctx.fillRect(10,10,200,14);ctx.strokeStyle='#999';ctx.strokeRect(10,10,200,14);
 for(const u of G.u){ctx.fillStyle=u.team?'#000':'#C30A14';ctx.fillRect(10+u.x/W*200,13,2,8)}
 ctx.strokeStyle='#C30A14';ctx.strokeRect(10+cam/W*200,10,960/W*200,14);
 $('gold').textContent='Goud '+Math.floor(G.gold)+' (+'+income().toFixed(1)+'/s)';
 $('know').textContent='Knowledge '+Math.floor(G.kn)+' (+'+kincome().toFixed(1)+'/s)';
 $('info').textContent='Level '+(G.li+1)+' | Golf '+G.wave+' | volgende in '+Math.ceil(G.wt)+'s';
}
function bar(x,y,w,p,c){ctx.fillStyle='#ccc';ctx.fillRect(x,y,w,6);ctx.fillStyle=c;ctx.fillRect(x,y,w*Math.max(0,p),6)}
let last=performance.now(),uit=0;
function loop(n){
 const dt=Math.min(.05,(n-last)/1000);last=n;
 if(keys.arrowleft||keys.a||(mx>=0&&mx<40))cam-=600*dt;
 if(keys.arrowright||keys.d||(mx>920))cam+=600*dt;
 cam=Math.max(0,Math.min(W-960,cam));
 const paused=$('ov').style.display=='block';
 if(G){if(!paused)for(let i=0;i<speed;i++)update(dt);draw();if((uit+=dt)>.25){uit=0;if(!G.over)refresh()}}
 requestAnimationFrame(loop);
}
start(0);showMenu();requestAnimationFrame(loop);

