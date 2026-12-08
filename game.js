
const $=id=>document.getElementById(id),cv=$('c'),ctx=cv.getContext('2d');
const W=2400,GY=300,PB=90,EB=2310,HOLD=PB+200,VH=380;let VW=1100;
const UT={
 sword:{n:'Swordsman',cost:50,hp:60,dmg:7,rng:24,cd:.7,spd:60,col:'#16130F',bounty:20},
 archer:{n:'Archer',cost:80,hp:40,dmg:6,rng:170,cd:.9,spd:50,col:'#16130F',bounty:25},
 spear:{n:'Spearman',cost:160,hp:140,dmg:16,rng:44,cd:.9,spd:55,col:'#16130F',bounty:45,need:'spear'},
 mage:{n:'Mage',cost:260,hp:55,dmg:30,rng:165,cd:1.8,spd:45,col:'#16130F',bounty:60,need:'mage',splash:40}
};
const LEVELS=[
 {name:'Eerste schermutseling',iv:20,n:1,types:['sword'],hp:1,base:800,gold:100,time:'~3 min'},
 {name:'Pijlen in de lucht',iv:19,n:2,types:['sword','archer'],hp:1.1,base:1100,gold:100,time:'~4 min'},
 {name:'Het lange front',iv:18,n:2,types:['sword','archer'],hp:1.2,base:1400,gold:150,time:'~5 min'},
 {name:'Speren omhoog',iv:18,n:2,types:['sword','archer','spear'],hp:1.15,base:1800,gold:250,time:'~6 min'},
 {name:'Magiërs',iv:17,n:3,g:.45,types:['sword','archer','spear','mage'],hp:1.1,base:2400,gold:300,time:'~8 min'},
 {name:'De laatste burcht',iv:16,n:4,g:.5,types:['sword','archer','spear','mage'],hp:1.2,base:3200,gold:350,time:'~10 min'}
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
let G=null,cam=0,keys={},mx=-1,speed=1,PZ=false;

function start(li){
 const L=LEVELS[li];
 G={li,L,t:0,gold:L.gold+M('gold')*60,kn:0,u:[],eb:L.base,ebMax:L.base,pb:1000,pbMax:1000,
  mode:{sword:'attack',archer:'attack',spear:'attack',mage:'attack'},
  b:{barracks:0,range:0,library:0,market:0,tower:0},bt:{barracks:0,range:0},
  r:{},wt:30,wave:0,fx:[],sq:[],tcd:[0,0,0,0],over:false,ft:[],gh:[],ab:15,rain:0};
 cam=0;PZ=false;$('ov').style.display='none';ui();
}
const cm=(k,v)=>v*(1-.05*M(k));
const ucost=t=>Math.round(cm('cu',UT[t].cost));
const bcost=k=>Math.round(cm('cb',BLD[k].cost)*(k=='tower'?1+.25*G.b.tower:1+.3*G.b[k]));
function spawn(team,t,hpm=1){
 const d=UT[t];const hp=d.hp*hpm;
 G.u.push({team,t,x:team?EB-30:PB+30,hp,max:hp,cd:0,y:Math.random()*30,dm:hpm,at:0,fl:0,mv:0});
}
function dmgOf(u){let m=u.team==0?(1+.08*M('dmg'))*(G.r.mil?1.2:1):1+(G.li*.05);return UT[u.t].dmg*m}
function income(){return(6+3*G.b.market)*(1+.15*M('inc'))*(G.r.eco?1.2:1)}
function kincome(){return(.4+1.5*G.b.library)*(1+.15*M('kn'))*(G.r.rsc?1.3:1)}

function update(dt){
 if(!G||G.over)return;
 G.t+=dt;G.gold+=income()*dt;G.kn+=kincome()*dt;
 G.wt-=dt;G.ab=Math.max(0,G.ab-dt);G.rain=Math.max(0,G.rain-dt);
 if(G.wt<=0){G.wave++;G.wt=G.L.iv;const n=Math.floor(G.L.n+G.wave*(G.L.g||.7));
  for(let i=0;i<n;i++)G.sq.push({at:i*.5,t:G.L.types[Math.floor(Math.random()*G.L.types.length)],hpm:G.L.hp*(1+G.wave*.05)});}
 for(const s of G.sq)if((s.at-=dt)<=0)spawn(1,s.t,s.hpm);G.sq=G.sq.filter(s=>s.at>0);
 for(const k of['barracks','range']){const c=G.b[k];if(c){G.bt[k]+=dt*c;if(G.bt[k]>=7){G.bt[k]=0;spawn(0,k=='barracks'?'sword':'archer');}}}
 for(const u of G.u){
  const d=UT[u.t];u.cd-=dt;u.at=Math.max(0,u.at-dt);u.fl=Math.max(0,u.fl-dt);u.mv=0;
  const dir=u.team?-1:1,rng=d.rng;
  let tgt=null,best=1e9;
  for(const o of G.u)if(o.team!=u.team&&o.hp>0){const dist=Math.abs(o.x-u.x);if(dist<best){best=dist;tgt=o}}
  const bx=u.team?PB:EB;let baseD=Math.abs(bx-u.x);
  let inR=tgt&&best<=rng,baseIn=baseD<=rng+25;
  const hold=u.team==0&&G.mode[u.t]=='hold';
  if(u.cd<=0&&(inR||baseIn)){
   u.cd=d.cd;u.at=.25;const dm=dmgOf(u);
   if(inR){hit(tgt,dm,u);if(d.splash)for(const o of G.u)if(o!=tgt&&o.team!=u.team&&Math.abs(o.x-tgt.x)<d.splash)hit(o,dm*.6,u);
    G.fx.push({x1:u.x,x2:tgt.x,y:GY-26,t:.18,t0:.18,r:d.rng>60,m:!!d.splash});}
   else{if(u.team)G.pb-=dm;else G.eb-=dm;G.fx.push({x1:u.x,x2:bx,y:GY-26,t:.18,t0:.18,r:d.rng>60,m:!!d.splash});}
  }
   if(hold){if(!inR&&u.x>HOLD){u.x-=d.spd*dt;u.mv=1}else if(!inR&&u.x<HOLD-20){u.x+=d.spd*dt;u.mv=1}}
   else if(!(inR||baseIn)){u.x+=dir*d.spd*dt*(u.team==1?.9:1);u.mv=1}
 }
 // towers
 for(let i=0;i<G.b.tower;i++){G.tcd[i]-=dt;if(G.tcd[i]<=0){
  const tx=PB+90+i*55;let tg=null,bd=1e9;
  for(const o of G.u)if(o.team==1&&o.hp>0){const dd=Math.abs(o.x-tx);if(dd<260&&dd<bd){bd=dd;tg=o}}
  if(tg){G.tcd[i]=.8;hit(tg,9*(G.r.def?1.3:1)*(1+.08*M('dmg')),null);G.fx.push({x1:tx,x2:tg.x,y:GY-50,t:.18,t0:.18,r:1})}}}
 for(const u of G.u)if(u.hp<=0)G.gh.push({x:u.x,y:GY+10+u.y,t:.6,col:u.team?'#16130F':'#C30A14',team:u.team,ty:u.t});
 G.u=G.u.filter(u=>u.hp>0);
 for(const u of G.u)u.x=Math.max(PB-10,Math.min(EB+10,u.x));
 if(G.eb<=0)end(true);else if(G.pb<=0)end(false);
 for(const f of G.fx)f.t-=dt;G.fx=G.fx.filter(f=>f.t>0);
 for(const f of G.ft){f.t-=dt;f.y-=22*dt}G.ft=G.ft.filter(f=>f.t>0);
 for(const g of G.gh)g.t-=dt;G.gh=G.gh.filter(g=>g.t>0);
}
function hit(o,dm,src){o.hp-=dm;o.fl=.1;if(o.hp<=0&&o.team==1&&!o.dead){o.dead=1;const b=UT[o.t].bounty*(1+.12*M('bty'))*(G.r.eco?1.2:1);G.gold+=b;G.ft.push({x:o.x,y:GY-55,t:1,txt:'+'+Math.round(b)})}}
function cast(){if(!G||G.over||G.ab>0)return;G.ab=45;G.rain=.9;G.rx=cam;for(const o of G.u)if(o.team==1&&o.x>=cam-20&&o.x<=cam+VW+20)hit(o,32*(1+.08*M('dmg')),null);refresh()}
function end(win){
 G.over=true;let pts=0;
 if(win){pts=3+G.li*2;save.pts+=pts;save.done=Math.max(save.done,G.li+1);store();}
 $('ov').style.display='block';
 $('ovin').innerHTML=`<h1>${win?'<b>Overwinning!</b>':'Nederlaag'}</h1><p>${win?`Je ontvangt <b>${pts} upgradepunten</b>. Tijd: ${Math.floor(G.t/60)}:${String(Math.floor(G.t%60)).padStart(2,'0')}.`:'Je basis is vernietigd. Bouw eerst economie en torens, en gebruik Pijlenregen (Q) als er een grote golf aankomt.'}</p>
 <p><button onclick="start(${G.li})">Opnieuw</button> <button onclick="showMenu()">Menu / upgrades</button>
 ${win&&G.li+1<LEVELS.length?`<button class="on" onclick="start(${G.li+1})">Volgend level</button>`:''}</p>`;
}
function showMenu(){
 $('ov').style.display='block';
 let h=`<span class="pts">Upgradepunten <b>${save.pts}</b></span><h1><b>STICKY</b> WARS</h1><div style="color:#5A534A">Bouw, onderzoek en breek de vijandelijke basis.</div><h2>Levels</h2>`;
 LEVELS.forEach((L,i)=>{const lk=i>save.done,dn=i<save.done;h+=`<div class="row${lk?' lk':''}"><span><b class="hd">${i+1}</b> &nbsp;${L.name}<br><small>${L.time} · basis ${L.base} HP${lk?' · vergrendeld':''}</small></span>${dn?'<span style="color:#0B6B33;font-weight:600">★ gehaald</span>':''}<button ${lk?'disabled':''} onclick="start(${i})">Start</button></div>`});
 h+=`<h2>Permanente upgrades</h2>`;
 for(const k in META)h+=`<div class="row"><span>${META[k][0]}</span><span class="dots">${'●'.repeat(M(k))+'○'.repeat(META[k][1]-M(k))}</span><button aria-label="Upgrade ${META[k][0]}" ${save.pts<1||M(k)>=META[k][1]?'disabled':''} onclick="up('${k}')">+ 1 punt</button></div>`;
 h+=`<p><button onclick="respec()">Respec (alle punten terug, gratis)</button> <button onclick="if(confirm('Alle voortgang wissen?')){localStorage.removeItem('stickywars');save={pts:0,done:0,meta:{}};showMenu()}">Reset</button> ${G&&!G.over?'<button class="on" onclick="$(\'ov\').style.display=\'none\'">Verder spelen</button>':''}</p>`;
 $('ovin').innerHTML=h;
}
function up(k){save.pts--;save.meta[k]=M(k)+1;store();showMenu()}
function respec(){for(const k in save.meta)save.pts+=save.meta[k];save.meta={};store();showMenu()}

// UI
// ui() rebuilds the buttons (only when the set changes); refresh() only updates state, so clicks are never lost
const KEY={sword:'1',archer:'2',spear:'3',mage:'4'};
function ui(){
 let h='';for(const t in UT){const d=UT[t];
  if(d.need&&!G.r[d.need]){h+=`<div class="ucard lock"><b>${d.n} [${KEY[t]}]</b>Vergrendeld: onderzoek nodig</div>`;continue}
  h+=`<div class="ucard"><button id="u-${t}" title="${d.hp} HP · ${d.dmg} schade" onclick="buyU('${t}')"></button><div class="m"><button id="ma-${t}" onclick="setMode('${t}','attack')">Attack</button><button id="mh-${t}" onclick="setMode('${t}','hold')">Hold</button></div></div>`}
 $('buy').innerHTML=h;
 h='';for(const k in BLD)h+=`<button id="b-${k}" title="${BLD[k].desc}" onclick="buyB('${k}')"></button>`;
 $('bld').innerHTML=h;
 h='';for(const k in RES)h+=`<button id="r-${k}" onclick="buyR('${k}')"></button>`;
 $('res').innerHTML=h;
 refresh();
}
function refresh(){
 for(const t in UT){const d=UT[t],lock=d.need&&!G.r[d.need];if(lock)continue;const b=$('u-'+t);b.disabled=G.gold<ucost(t);b.innerHTML=`${d.n} <span class="k">[${KEY[t]}]</span><span class="sep"> · </span><b>${ucost(t)}g</b>`;
  $('ma-'+t).className=G.mode[t]=='attack'?'on':'';$('mh-'+t).className=G.mode[t]=='hold'?'on':''}
 for(const k in BLD){const b=$('b-'+k),full=k=='tower'&&G.b.tower>=4;b.disabled=full||G.gold<bcost(k);b.textContent=`${BLD[k].n} x${G.b[k]} · ${full?'max':bcost(k)+'g'}`}
 for(const k in RES){const b=$('r-'+k),done=G.r[k];b.disabled=done||G.kn<RES[k].cost;b.textContent=`${RES[k].n} · ${done?'✓':RES[k].cost+'K'}`}
 $('ab').disabled=G.ab>0;$('ab').textContent=G.ab>0?`Pijlenregen ${Math.ceil(G.ab)}s`:'Pijlenregen [Q]';
}
function setMode(t,m){G.mode[t]=m;refresh()}
function buyU(t){if(G.gold>=ucost(t)&&!(UT[t].need&&!G.r[UT[t].need])){G.gold-=ucost(t);spawn(0,t);refresh()}}
function buyB(k){const c=bcost(k);if(G.gold>=c&&!(k=='tower'&&G.b.tower>=4)){G.gold-=c;G.b[k]++;refresh()}}
function buyR(k){if(!G.r[k]&&G.kn>=RES[k].cost){G.kn-=RES[k].cost;G.r[k]=1;ui()}}
function pause(){PZ=!PZ;$('pz').textContent=PZ?'Verder':'Pauze'}
function fast(){speed=speed==1?2:1;$('spd').textContent='Snelheid x'+speed}
$('spd').onclick=fast;$('pz').onclick=pause;$('ab').onclick=cast;
$('menu').onclick=showMenu;
onkeydown=e=>{const k=e.key.toLowerCase();keys[k]=1;
 if(!G||$('ov').style.display=='block')return;
 for(const t in KEY)if(KEY[t]==k)buyU(t);
 if(k==' '){e.preventDefault();pause()}else if(k=='q')cast();else if(k=='x')fast()};
onkeyup=e=>keys[e.key.toLowerCase()]=0;
function fit(){const r=cv.getBoundingClientRect&&cv.getBoundingClientRect();if(!r||!r.width||!r.height)return;cv.height=VH;cv.width=VW=Math.max(480,Math.round(VH*r.width/r.height))}
onresize=fit;fit();setTimeout(fit,150);
function tab(k){$('panel').className='panel t-'+k;for(const t of['buy','bld','res'])$('tb-'+t).className=t==k?'on':''}
let drag=null,moved=0;
cv.onpointerdown=e=>{drag={x:e.clientX,cam,id:e.pointerId};moved=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}};
cv.onpointermove=e=>{const r=cv.getBoundingClientRect(),k=VW/r.width;
 if(drag){const dx=e.clientX-drag.x;if(Math.abs(dx)>3)moved=1;cam=drag.cam-dx*k;mx=-1}
 else if(e.pointerType=='mouse')mx=(e.clientX-r.left)*k};
cv.onpointerup=cv.onpointercancel=()=>{drag=null};
cv.onmouseleave=()=>mx=-1;

const INK='#16130F',RED='#C30A14',PAPER='#F4F0E8';
function stick(x,y,col,dir,u,t){
 const walk=u.mv?Math.sin(G.t*9+x*.1)*6:0,sw=u.at>0?Math.sin((1-u.at/.25)*Math.PI):0;
 const c=u.fl>0?'#E8A200':col;
 ctx.strokeStyle=c;ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
 ctx.moveTo(x,y-26);ctx.lineTo(x,y-10);
 ctx.moveTo(x,y-10);ctx.lineTo(x-5+walk,y);ctx.moveTo(x,y-10);ctx.lineTo(x+5-walk,y);
 const ax=x+dir*(12+sw*6),ay=y-20-sw*6;ctx.moveTo(x,y-21);ctx.lineTo(ax,ay);ctx.stroke();
 ctx.fillStyle=PAPER;ctx.beginPath();ctx.arc(x,y-32,6,0,7);ctx.fill();ctx.stroke();
 ctx.beginPath();
 if(t=='sword'){ctx.moveTo(ax,ay);ctx.lineTo(ax+dir*(12+sw*6),ay-14+sw*18)}
 if(t=='spear'){ctx.moveTo(ax-dir*8,ay+4);ctx.lineTo(ax+dir*(26+sw*10),ay-10)}
 if(t=='archer'){ctx.arc(ax,ay,9,dir>0?-1.3:Math.PI-1.3,dir>0?1.3:Math.PI+1.3)}
 ctx.stroke();
 if(t=='mage'){ctx.fillStyle='#C9B6FF';ctx.beginPath();ctx.arc(ax+dir*4,ay-6,5+sw*2,0,7);ctx.fill();ctx.lineWidth=2;ctx.stroke()}
 ctx.fillStyle='#fff';ctx.fillRect(x-11,y-48,22,4);ctx.fillStyle=u.team?INK:RED;ctx.fillRect(x-11,y-48,22*Math.max(0,u.hp/u.max),4);
}
function castle(x,w,h,col,dark,label,p){
 ctx.fillStyle=col;ctx.strokeStyle=INK;ctx.lineWidth=3;
 ctx.fillRect(x,GY-h,w,h);ctx.strokeRect(x,GY-h,w,h);
 ctx.fillStyle=dark;for(let i=0;i<4;i++){ctx.fillRect(x+i*(w/4)+2,GY-h-14,w/4-6,14);ctx.strokeRect(x+i*(w/4)+2,GY-h-14,w/4-6,14)}
 ctx.fillStyle=INK;ctx.beginPath();ctx.moveTo(x+w/2-14,GY);ctx.lineTo(x+w/2-14,GY-34);ctx.arc(x+w/2,GY-34,14,Math.PI,0);ctx.lineTo(x+w/2+14,GY);ctx.fill();
 ctx.fillStyle='#fff';ctx.fillRect(x,GY-h-38,w,10);ctx.strokeRect(x,GY-h-38,w,10);ctx.fillStyle=col==RED?RED:INK;ctx.fillRect(x+1,GY-h-37,(w-2)*Math.max(0,p),8);
 ctx.fillStyle=INK;ctx.font='600 12px Inter,sans-serif';ctx.fillText(label,x,GY-h-46);
}
function draw(){
 const t=G.t;ctx.clearRect(0,0,VW,VH);
 ctx.fillStyle=PAPER;ctx.fillRect(0,0,VW,VH);
 ctx.save();ctx.translate(-cam*.25,0);ctx.fillStyle='#E9E2D4';ctx.beginPath();ctx.moveTo(0,GY);
 for(let x=0;x<=W*.8;x+=40)ctx.lineTo(x,GY-60-26*Math.sin(x*.008)-14*Math.sin(x*.023));
 ctx.lineTo(W*.8,GY);ctx.fill();ctx.restore();
 ctx.fillStyle='#fff';for(let i=0;i<6;i++){const cx=((i*430+t*5)%(W+400))-200-cam*.5,cy=40+(i%3)*30;if(cx<-100||cx>VW+100)continue;ctx.beginPath();ctx.ellipse(cx,cy,46,12,0,0,7);ctx.ellipse(cx+22,cy-8,26,10,0,0,7);ctx.fill()}
 ctx.save();ctx.translate(-cam,0);
 ctx.fillStyle='#E4DDD0';ctx.fillRect(0,GY,W,VH-GY);ctx.fillStyle=INK;ctx.fillRect(0,GY,W,3);
 ctx.strokeStyle='#CFC6B6';ctx.lineWidth=2;ctx.beginPath();for(let x=20;x<W;x+=70){ctx.moveTo(x,GY+24+(x%3)*16);ctx.lineTo(x+22,GY+24+(x%3)*16)}ctx.stroke();
 castle(PB-60,110,120,RED,'#8E0710',`Jouw basis · ${Math.max(0,Math.ceil(G.pb))}`,G.pb/G.pbMax);
 castle(EB-40,110,130,'#3B352D','#16130F',`Vijand · ${Math.max(0,Math.ceil(G.eb))}`,G.eb/G.ebMax);
 let bx=PB+280;const lab={barracks:'B',range:'R',library:'L',market:'M'};
 for(const k in lab)for(let i=0;i<G.b[k];i++){ctx.fillStyle='#F2B91D';ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.fillRect(bx,GY-26,24,26);ctx.strokeRect(bx,GY-26,24,26);ctx.fillStyle=INK;ctx.font='700 14px Space Grotesk,sans-serif';ctx.fillText(lab[k],bx+6,GY-8);bx+=28}
 for(let i=0;i<G.b.tower;i++){const tx=PB+90+i*55;ctx.fillStyle='#8E0710';ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.fillRect(tx-8,GY-55,16,55);ctx.strokeRect(tx-8,GY-55,16,55);ctx.fillStyle=INK;ctx.fillRect(tx-12,GY-62,24,8)}
 for(const g of G.gh){ctx.globalAlpha=g.t/.6;ctx.strokeStyle=g.col;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(g.x-10,g.y-4);ctx.lineTo(g.x+10,g.y-4);ctx.moveTo(g.x,g.y-4);ctx.lineTo(g.x+(g.team?8:-8),g.y-24+(.6-g.t)*20);ctx.stroke();ctx.globalAlpha=1}
 for(const u of G.u)stick(u.x,GY+10+u.y,u.team?INK:RED,u.team?-1:1,u,u.t);
 for(const f of G.fx){const p=1-f.t/f.t0;
  if(!f.r){ctx.strokeStyle='#E8A200';ctx.lineWidth=3;ctx.beginPath();ctx.arc(f.x2,f.y,6+p*8,0,7);ctx.stroke()}
  else{const px=f.x1+(f.x2-f.x1)*p,py=f.y-Math.sin(p*Math.PI)*(f.m?30:14);
   if(f.m){ctx.fillStyle='#C9B6FF';ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.beginPath();ctx.arc(px,py,6,0,7);ctx.fill();ctx.stroke()}
   else{const d=Math.sign(f.x2-f.x1);ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px-d*10,py);ctx.lineTo(px,py);ctx.stroke()}}}
 if(G.rain>0){const p=1-G.rain/.9;ctx.strokeStyle=RED;ctx.lineWidth=2;ctx.beginPath();for(let x=G.rx+10;x<G.rx+VW;x+=26){const yy=-20+p*(GY+10),o=(x*7)%30;ctx.moveTo(x-6,yy-o-18);ctx.lineTo(x,yy-o)}ctx.stroke()}
 ctx.font='700 15px Space Grotesk,sans-serif';ctx.textAlign='center';
 for(const f of G.ft){ctx.globalAlpha=Math.min(1,f.t*2);ctx.fillStyle='#9A6B00';ctx.fillText(f.txt,f.x,f.y)}ctx.globalAlpha=1;ctx.textAlign='left';
 ctx.restore();
 // minimap
 ctx.fillStyle='#fff';ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.fillRect(12,12,260,16);ctx.strokeRect(12,12,260,16);
 for(const u of G.u){ctx.fillStyle=u.team?INK:RED;ctx.fillRect(12+u.x/W*260,15,3,10)}
 ctx.strokeStyle=RED;ctx.strokeRect(12+cam/W*260,12,VW/W*260,16);
 if(PZ){ctx.fillStyle='rgba(22,19,15,.45)';ctx.fillRect(0,0,VW,VH);ctx.fillStyle=PAPER;ctx.font='700 40px Space Grotesk,sans-serif';ctx.textAlign='center';ctx.fillText('PAUZE',VW/2,VH/2);ctx.textAlign='left'}
 $('gold').innerHTML='Goud <b style="font-size:18px">'+Math.floor(G.gold)+'</b> <small>+'+income().toFixed(1)+'/s</small>';
 $('know').innerHTML='Knowledge <b style="font-size:18px">'+Math.floor(G.kn)+'</b> <small>+'+kincome().toFixed(1)+'/s</small>';
 $('info').textContent='Lvl '+(G.li+1)+' · Golf '+G.wave+' · '+Math.ceil(G.wt)+'s';
}
let last=performance.now(),uit=0;
function loop(n){
 const dt=Math.min(.05,(n-last)/1000);last=n;
 if(keys.arrowleft||keys.a||(mx>=0&&mx<40))cam-=600*dt;
 if(keys.arrowright||keys.d||(mx>VW-40))cam+=600*dt;
 cam=Math.max(0,Math.min(W-VW,cam));
 const paused=PZ||$('ov').style.display=='block';
 if(G){if(!paused)for(let i=0;i<speed;i++)update(dt);draw();if((uit+=dt)>.25){uit=0;if(!G.over)refresh()}}
 requestAnimationFrame(loop);
}
start(0);showMenu();requestAnimationFrame(loop);
