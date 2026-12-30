// Sticky Wars: the army camp, where you buy the permanent upgrades. Every upgrade is a spot in the camp that visibly
// grows with its rank. Prices and effects live in game.js (META, RANK); this file only draws and handles the screen.
// Loaded before view.js, so its palette and unit() may only be used inside functions.
// CAMP.k: [short label, name of the spot, effect at rank r, what the quartermaster says at rank 0 / 1-5 / 6]
const up1=(k,x,r)=>Math.round(x*gives(k,r));
const CAMP={
 gold:['Starting gold','The treasure chest',r=>`+${up1('gold',40,r)} starting gold`,['A moth lives in it. It pays no rent.','It jingles when you lift it.','It no longer closes. Nice problem to have.']],
 inc:['Income','The market stall',r=>`+${up1('inc',15,r)}% income`,['One apple. Fresh from last week.','Somebody actually paid for something.','The queue goes past the palisade.']],
 kn:['Knowledge','The book corner',r=>`+${up1('kn',15,r)}% Knowledge`,['He is holding it upside down.','He has reached the book with pictures.','The owl has started reading along.']],
 cu:['Cheaper units','The recruiting tent',r=>`units cost ${r?'-':''}${up1('cu',5,r)}%`,['Nobody yet. Maybe it is the poster.','They come for the soup and stay for the war.','Everyone wants in. We are running out of soup.']],
 cb:['Cheaper buildings','The building site',r=>`buildings cost ${r?'-':''}${up1('cb',10,r)}%`,['One plank and plenty of good intentions.','It leans, but it stands.','Finished before the drawing was.']],
 dmg:['Damage','The smithy',r=>`+${up1('dmg',8,r)}% damage`,['This sword cuts butter. Soft butter.','Ouch. That one is sharp.','So sharp it hurts to look at.']],
 bty:['Gold per kill','The bounty board',r=>`+${up1('bty',10,r)}% gold per kill`,['An empty board. Nobody is worth a thing.','There is a price on their heads. Literally.','We are running out of board.']],
 hp:['Tougher units','The armourer',r=>`+${up1('hp',8,r)}% HP`,['His armour is a good mood.','He is already standing up straighter.','These days he only gets warm.']]};
const CW=180,CH=138,CG=98; // one spot: width, height and ground line in drawing units
let camp=null; // {sel,t,pop:{k:seconds left},fx:[]} while the camp is open
const canBuy=k=>M(k)<META[k][1]&&save.pts>=rankCost(k);
const buyable=()=>Object.keys(META).filter(canBuy).length;
const pts=n=>n+' point'+(n==1?'':'s');

function showCamp(){
 DEMO=null;const ks=Object.keys(CAMP);
 camp={sel:ks.find(canBuy)||ks[0],t:0,pop:{},fx:[]};
 const li=Math.min(save.done,LEVELS.length-1),on=G&&!G.over&&G.t>1;
 $('ov').className='';$('ovin').className='in camp';$('ov').style.display='block';$('ov').scrollTop=0;
 $('ovin').innerHTML=`<div class="chd"><button onclick="showMenu()" aria-label="Back to the menu">‹ Menu</button><h1>Army camp</h1><span class="pts">Points <b id="cpts"></b></span></div>
 <div class="yard"><canvas id="yard" aria-hidden="true"></canvas><div class="spots">${ks.map(k=>`<button id="k-${k}" onclick="pick('${k}')"><i></i><b>${CAMP[k][0]}</b><small></small></button>`).join('')}</div></div>
 <div class="deal"><div id="deal" aria-live="polite"></div><button class="main" id="kbuy" onclick="up(camp.sel)"></button></div>
 <p class="acts">${on?`<button onclick="$('ov').style.display='none'">Resume game</button>`:`<button onclick="go(${li})">Play level ${li+1}</button>`}<button onclick="respec()">Refund all points (free)</button></p>`;
 campUI();drawCamp();
}
function pick(k){camp.sel=k;campUI()}
// texts and states only, so focus and scroll position stay where they are
function campUI(){
 $('cpts').textContent=save.pts;
 for(const k in CAMP){const b=$('k-'+k),r=M(k),mx=r>=META[k][1],[tag,dots]=[b.querySelector('i'),b.querySelector('small')];
  b.className=(camp.sel==k?'sel ':'')+(mx?'mx':canBuy(k)?'can':'');b.setAttribute('aria-pressed',String(camp.sel==k));
  b.setAttribute('aria-label',`${META[k][0]}, rank ${r} of ${META[k][1]}, ${mx?'done':pts(rankCost(k))}`);
  tag.textContent=mx?'MAX':rankCost(k)+' pt';dots.textContent='●'.repeat(r)+'○'.repeat(META[k][1]-r)}
 const k=camp.sel,c=CAMP[k],r=M(k),mx=r>=META[k][1],b=$('kbuy'),short=mx?0:rankCost(k)-save.pts;
 $('deal').innerHTML=`<b>${c[1]}</b><span>${mx?c[2](r):`${c[2](r)} <em>→</em> <strong>${c[2](r+1)}</strong>`}</span><q>${c[3][mx?2:r?1:0]}</q>`;
 b.disabled=!canBuy(k);b.textContent=mx?'Fully upgraded':short>0?`${pts(short)} short`:`Buy · ${pts(rankCost(k))}`;
}
function up(k){
 if(!canBuy(k))return;save.pts-=rankCost(k);delete save.news;save.meta[k]=M(k)+1;store();sfx(M(k)>=META[k][1]?'win':'build');
 if(!camp)return;camp.pop[k]=.5;
 for(let i=0;i<16;i++){const a=-Math.PI*Math.random(),v=50+90*Math.random();camp.fx.push({k,x:90,y:-26,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,l:.9,c:i%3})}
 campUI();
}
function respec(){for(const k in META)for(let i=0;i<M(k);i++)save.pts+=RANK[i];save.meta={};store();if(camp)campUI()}

// ---- drawing: every spot has its own coordinates, x 0..180 and the ground at y=0 ----
const pen=(w=2.4,c=INK)=>{ctx.lineWidth=w;ctx.strokeStyle=c;ctx.lineCap=ctx.lineJoin='round'};
const box=(x,y,w,h,f)=>{ctx.fillStyle=f;ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h)};
const path=(p,f,close=1)=>{ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();if(f){ctx.fillStyle=f;ctx.fill()}ctx.stroke()};
const dot=(x,y,r,f,s=1)=>{ctx.beginPath();ctx.arc(x,y,r,0,7);if(f){ctx.fillStyle=f;ctx.fill()}if(s)ctx.stroke()};
const coin=(x,y)=>{pen(1.4);dot(x,y,4.6,GOLD);pen(1);ctx.beginPath();ctx.moveTo(x,y-2);ctx.lineTo(x,y+2);ctx.stroke()};
const flag=(x,y,t,c)=>{pen(2);path([[x,y],[x,y-20]],null,0);path([[x,y-20],[x+15,y-16+Math.sin(t*4)*1.5],[x,y-11]],c)};
const twinkle=(x,y,t,o)=>{const s=4*Math.max(0,Math.sin(t*2.6+o));if(s<.4)return;pen(1.8,'#B8860B');path([[x-s,y],[x+s,y]],null,0);path([[x,y-s],[x,y+s]],null,0)};
// an unarmed stickman with the proportions of unit(); a and a2 are the angles of his arms, d the side he faces
function man(x,y,{d=1,a=.9,a2=null,c=RED,z=1}={}){
 ctx.save();ctx.translate(x,y);ctx.scale(d*z,z);pen(2.6,c);
 path([[-4,0],[0,-10],[4,0]],null,0);path([[0,-10],[0,-25]],null,0);
 for(const q of[a,a2])if(q!=null)path([[0,-22],[Math.cos(q)*11,-22+Math.sin(q)*11]],null,0);
 dot(0,-30,5,PAPER);ctx.restore();
}
const WOOD='#A9743D',WOOD2='#7A5230';
const SPOT={
 gold(r,t){
  pen();if(r)path([[58,-26],[62,-47],[118,-47],[122,-26]],WOOD2);
  if(r){for(let i=0;i<Math.min(4,r);i++){const n=r+1-i;for(let j=0;j<n;j++)coin(90+(j-(n-1)/2)*9.6,-28-i*7)}}
  pen();box(58,-26,64,26,WOOD);box(66,-26,6,26,GOLD);box(108,-26,6,26,GOLD);box(85,-22,10,10,PAPER);
  if(!r){pen();path([[56,-26],[61,-38],[119,-38],[124,-26]],WOOD2);
   const mx=90+30*Math.sin(t*1.1),my=-56+8*Math.sin(t*2.7),w=3+3*Math.abs(Math.sin(t*14));pen(1.4);path([[mx,my],[mx-w,my-5],[mx-w,my+3]],'#fff');path([[mx,my],[mx+w,my-5],[mx+w,my+3]],'#fff')}
  if(r>2)for(const [x,s] of r>3?[[36,1],[146,.85]]:[[36,1]]){pen();path([[x-13*s,0],[x-12*s,-14*s],[x-4*s,-21*s],[x-7*s,-27*s],[x+7*s,-27*s],[x+4*s,-21*s],[x+12*s,-14*s],[x+13*s,0]],'#E4C48A');coin(x,-10*s)}
  if(r>3)for(const x of[50,128,134,162])coin(x,-4);
  if(r>4){pen(2);path([[81,-55],[79,-68],[85,-62],[90,-71],[95,-62],[101,-68],[99,-55]],GOLD);twinkle(66,-60,t,0);twinkle(117,-58,t,2);twinkle(90,-80,t,4)}
 },
 inc(r,t){
  const apple=(x,y,c=RED)=>{pen(1.5);dot(x,y,4,c)};
  if(!r){man(66,0,{a:.5+.15*Math.sin(t*2)});pen(1.6);path([[82,-2],[90,-8],[126,-8],[134,-2]],'#fff');apple(107,-13);return}
  man(84,-4,{a:-.6+.3*Math.sin(t*3),a2:2.6});
  pen();box(52,-20,66,5,WOOD);box(55,-15,60,15,WOOD2);
  for(let i=0;i<Math.min(6,1+r);i++)apple(60+i*9.6,-24,i%2?GOLD:RED);
  if(r>1){pen();path([[54,-20],[54,-52]],null,0);path([[116,-20],[116,-52]],null,0);for(let i=0;i<6;i++){const a=48+i*12.4;path([[a+3,-66],[a+13,-66],[a+12.4,-50],[a,-50]],i%2?'#fff':RED)}}
  if(r>2){pen();box(20,-14,24,14,WOOD);for(const x of[26,32,38])apple(x,-17,'#7BA24B')}
  if(r>3){flag(50,-66,t,GOLD);flag(114,-66,t+1,GOLD);pen();box(23,-28,18,11,WOOD);apple(32,-31,GOLD)}
  if(r>2)man(134,0,{d:-1,a:.1+.1*Math.sin(t*3),c:'#5A534A'});if(r>2)coin(120,-22);
  if(r>4)for(const x of[150,166])man(x,-Math.abs(Math.sin(t*3+x))*2,{d:-1,a:.9,c:'#5A534A'});
 },
 kn(r,t){
  const C=['#C9B6FF','#C30A14','#F2B91D','#fff','#7BA24B'];
  man(112,0,{d:-1,a:.35,a2:.05});pen(1.6);
  if(!r){path([[93,-24],[102,-26],[103,-13],[94,-11]],'#fff');ctx.fillStyle=INK;ctx.font='700 17px '+HEAD;ctx.textAlign='center';ctx.fillText('?',126,-38+Math.sin(t*2)*2);return}
  path([[102,-20],[94,-25],[86,-22],[88,-13],[95,-15],[103,-11]],'#fff');
  const n=r*2;for(let i=0;i<n;i++){const w=30-(i*7%9),x=48+(i*5%7)-3;box(x-w/2,-6-i*6,w,6,C[i%5])}
  const top=-n*6;
  if(r>1&&r<5){pen(1.5);box(46,top-9,5,9,'#fff');ctx.beginPath();ctx.ellipse(48.5,top-13,2.4,4+Math.sin(t*9),0,0,7);ctx.fillStyle=GOLD;ctx.fill();ctx.stroke()}
  if(r>2){pen(2);path([[142,0],[148,-22],[154,0]],null,0);path([[136,-24],[162,-40],[165,-34],[139,-18]],MIND)}
  if(r>3){pen(1.6);for(let i=0;i<4;i++)box(126+(i%2)*2,-5-i*5,18,5,C[(i+2)%5])}
  if(r>4){const y=top;pen(1.8);ctx.beginPath();ctx.ellipse(48,y-10,8,10,0,0,7);ctx.fillStyle=WOOD;ctx.fill();ctx.stroke();path([[41,y-16],[41,y-23],[46,y-19]],WOOD);path([[55,y-16],[55,y-23],[50,y-19]],WOOD);
   const wink=Math.sin(t*1.3)>.96;for(const x of[45,51]){dot(x,y-13,2.8,'#fff');dot(x,y-13,wink?.3:1.2,INK,0)}
   for(let i=0;i<3;i++){const q=(t*.35+i/3)%1;ctx.globalAlpha=1-q;pen(1.4);dot(88+i*9+Math.sin(t*2+i)*4,-34-q*36,3,MIND);ctx.globalAlpha=1}}
 },
 cu(r,t){
  pen();if(!r){path([[88,0],[88,-46]],null,0);box(70,-52,36,26,'#fff');ctx.fillStyle=RED;ctx.font='700 7px '+HEAD;ctx.textAlign='center';ctx.fillText('SOLDIERS',88,-42);ctx.fillText('WANTED',88,-32);
   const x=((t*14)%240)-30;pen(1.6);dot(x,-4,4,'#CFC6B6');path([[x-3,-7],[x+3,-1]],null,0);return}
  const s=.62+.1*r,x=52;
  path([[x-40*s,0],[x-30*s,-30*s],[x,-62*s],[x+30*s,-30*s],[x+40*s,0]],RED);path([[x-14*s,-46*s],[x,-62*s],[x+14*s,-46*s],[x+8*s,0],[x-8*s,0]],r>2?PAPER:RED2);path([[x-9*s,0],[x,-34*s],[x+9*s,0]],INK);
  if(r>1)flag(x,-62*s,t,GOLD);
  for(let i=0;i<r;i++)man(100+i*16,-Math.max(0,Math.sin(t*4-i*.9))*3,{d:-1,a:i==0?-.9+.3*Math.sin(t*5):.9,a2:2.3});
  if(r>3){pen(1.8);path([[78,-2],[80,-12],[94,-12],[92,-2]],'#5A534A');pen(1.4,'#8a7f70');for(const q of[82,88]){const w=Math.sin(t*3+q)*2;path([[q,-15],[q+w,-20],[q-w,-25]],null,0)}}
 },
 cb(r,t){
  const h=r*13,hit=Math.max(0,Math.sin(t*5));
  pen();if(!r){man(70,0,{a:-1.1+.1*Math.sin(t*2),a2:2.2});path([[88,-1],[142,-1],[142,-6],[88,-6]],WOOD);return}
  for(let i=0;i<r;i++){const y=-i*13;for(let j=0;j<4;j++)box(74+j*13+(i%2?3:0),y-13,13,13,(i+j)%3?'#D8CDB9':'#C2B59D')}
  pen(2,WOOD2);path([[68,0],[68,-h-8]],null,0);path([[132,0],[132,-h-8]],null,0);for(let i=1;i<=r;i+=2)path([[68,-i*13+13],[132,-i*13]],null,0);
  man(46,0,{a:-1+1.2*hit});pen(3,WOOD2);const a=-1+1.2*hit,hx=46+Math.cos(a)*11,hy=-22+Math.sin(a)*11;path([[hx,hy],[hx+Math.cos(a-1)*9,hy+Math.sin(a-1)*9]],null,0);pen(5);path([[hx+Math.cos(a-1)*9-2,hy+Math.sin(a-1)*9],[hx+Math.cos(a-1)*9+3,hy+Math.sin(a-1)*9+2]],null,0);
  if(r>1){pen();box(14,-7,24,7,WOOD);box(17,-14,18,7,WOOD)}
  if(r>2){const y=-58+4*Math.sin(t*1.2);pen(3.4,WOOD2);path([[10,0],[10,-78]],null,0);path([[4,-72],[62,-78]],null,0);path([[10,-62],[28,-74]],null,0);if(r<5){pen(1.5);path([[54,-77],[54,y]],null,0);pen();box(47,y,14,11,'#D8CDB9')}}
  if(r>3)man(92,-h,{a:-1.2+.5*Math.sin(t*4),z:.6});
  if(r>4)flag(112,-h,t,RED);
 },
 dmg(r,t){
  const c=(t*1.1)%1,s=c<.75?c/.75:1-(c-.75)/.25,a=.55-2*s; // slow lift, quick blow
  if(r>1){const f=5+r*2.4;pen();box(16,-24,34,24,'#8a7f70');path([[20,-24],[25,-44],[41,-44],[46,-24]],'#8a7f70');
   for(const [k,q] of[['#E8641B',1],[GOLD,.6]]){ctx.beginPath();const w=f*.75*q,y=f*1.3*q+Math.sin(t*11+q)*1.6;ctx.moveTo(33-w,-3);ctx.quadraticCurveTo(33-w,-y*.7,33,-3-y);ctx.quadraticCurveTo(33+w,-y*.7,33+w,-3);ctx.closePath();ctx.fillStyle=k;ctx.fill()}}
  man(70,0,{a});const hx=70+Math.cos(a)*11,hy=-22+Math.sin(a)*11,b=a-.25;pen(2.6,WOOD2);path([[hx,hy],[hx+Math.cos(b)*13,hy+Math.sin(b)*13]],null,0);
  ctx.save();ctx.translate(hx+Math.cos(b)*13,hy+Math.sin(b)*13);ctx.rotate(b);pen(1.6);box(-3,-6,6,12,'#5A534A');ctx.restore();
  pen();path([[84,-13],[112,-13],[106,-8],[102,-7],[104,0],[90,0],[92,-7],[88,-8]],'#5A534A');
  if(c>.95||c<.12)for(let i=0;i<3+r;i++){const q=-Math.PI*(i+1)/(4+r),l=8+r*1.6;pen(1.8,'#E8A200');path([[95+Math.cos(q)*4,-15+Math.sin(q)*4],[95+Math.cos(q)*l,-15+Math.sin(q)*l]],null,0)}
  pen(2.4,WOOD2);path([[122,-14],[172,-14]],null,0);path([[126,0],[126,-14]],null,0);path([[168,0],[168,-14]],null,0);
  for(let i=0;i<Math.max(1,r);i++){const x=130+i*8.6,big=i==4,h=!r?14:big?40:24+i*2;pen(1.5);path([[x-2,-8],[x-2,-8-h],[x,-12-h],[x+2,-8-h],[x+2,-8]],!r?'#A98':big?GOLD:'#fff');pen(2.2);path([[x-4,-8],[x+4,-8]],null,0);path([[x,-8],[x,-3]],null,0)}
  if(r>4){twinkle(164,-56,t,0);twinkle(154,-46,t,2.5)}
 },
 bty(r,t){
  pen(3,WOOD2);path([[50,0],[50,-66]],null,0);path([[118,0],[118,-66]],null,0);pen();box(42,-70,84,48,WOOD);
  if(!r){pen(1.6);dot(84,-58,1.4,INK);path([[62,-48],[67,-44],[64,-38]],null,0);man(146,0,{d:-1,a:.9,a2:2.3});return}
  const P=[[48,-66],[74,-67],[100,-65],[60,-46],[87,-45]];
  for(let i=0;i<r;i++){const [x,y]=P[i];pen(1.4);box(x,y,20,i>2?20:21,'#fff');pen(1.8);dot(x+10,y+8,4,PAPER);
   if(i==4){pen(1.2);path([[x+6,y+5],[x+6,y],[x+8,y+2],[x+10,y-1],[x+12,y+2],[x+14,y],[x+14,y+5]],GOLD)}
   pen(1.6,RED);path([[x+4,y+16],[x+16,y+16]],null,0)}
  man(146,0,{d:-1,a:-.75+.12*Math.sin(t*3),a2:2.3});
  const s=.45+r*.13;pen();path([[24-15*s,0],[24-15*s,-14*s],[24-5*s,-24*s],[24-8*s,-31*s],[24+8*s,-31*s],[24+5*s,-24*s],[24+15*s,-14*s],[24+15*s,0]],'#E4C48A');coin(24,-10*s);
  if(r>2)for(let i=0;i<r;i++)coin(58+i*11,-4);if(r>4){twinkle(34,-40,t,1);twinkle(116,-76,t,3)}
 },
 hp(r,t){
  const z=1.75,shake=r?0:Math.sin(t*26)*.6;
  ctx.save();ctx.translate(90+shake,0);
  if(r>4){pen();path([[-3,-44],[-26-2*Math.sin(t*2),-8],[-9,-5]],RED2)}
  man(0,0,{z,a:r>1?.35:.9,a2:2.3+(r>4?-4.1:0)});
  if(r>2){pen(2);path([[-8,-43],[8,-43],[7,-22],[0,-18],[-7,-22]],r>4?GOLD:'#D8CDB9');path([[0,-43],[0,-20]],null,0)}
  if(r>3){pen(1.8);dot(-9,-42,5,r>4?GOLD:'#D8CDB9');dot(9,-42,5,r>4?GOLD:'#D8CDB9');for(const x of[-6,6])box(x-3,-10,6,9,r>4?GOLD:'#D8CDB9')}
  if(r){pen(2);ctx.beginPath();ctx.arc(0,-53,10,Math.PI,0);ctx.lineTo(10,-49);ctx.lineTo(-10,-49);ctx.closePath();ctx.fillStyle=r>4?GOLD:'#D8CDB9';ctx.fill();ctx.stroke()}
  else{pen(2,'#E4C48A');path([[-4,-57],[3,-54]],null,0)} // a plaster
  if(r>4){pen(1.8);path([[-2,-63],[-16,-74+Math.sin(t*4)*2],[-4,-78],[8,-72],[3,-63]],RED)}
  if(r>1){pen(2.2);path([[14,-40],[30,-37],[30,-16],[22,-8],[14,-16]],r>3?RED:GOLD);if(r>3)coin(22,-26)}
  ctx.restore();
  // the armourer looks on proudly, his pieces lie waiting
  man(40,0,{a:r>4?-1.2+.3*Math.sin(t*6):.7,a2:2.4,c:'#5A534A'});
  pen(1.8);if(r<2)path([[134,0],[132,-17],[146,-20],[158,-16],[156,0]],GOLD);if(!r){ctx.beginPath();ctx.arc(120,0,8,Math.PI,0);ctx.closePath();ctx.fillStyle='#D8CDB9';ctx.fill();ctx.stroke()}
  if(r>4){twinkle(124,-62,t,0);twinkle(60,-64,t,2.4)}
 }
};
// one spot at (x,y) of the drawing, with a little jump while it is being upgraded
function spot(k,x,y,t){
 const p=camp&&camp.pop[k]>0?camp.pop[k]/.5:0,s=Math.sin((1-p)*Math.PI)*.16*(p>0);
 ctx.save();ctx.translate(x+90,y+CG);ctx.scale(1-s*.5,1+s);ctx.translate(-90,0);SPOT[k](Math.min(5,M(k)),t);if(M(k)>5){flag(8,0,t,GOLD);flag(24,0,t+1,GOLD)}ctx.restore(); // the sixth and last rank raises the golden flags
}
function ground(w,y,seed){
 ctx.fillStyle='#E9E2D4';ctx.beginPath();ctx.moveTo(0,y);for(let x=0;x<=w+40;x+=20)ctx.lineTo(x,y-34-13*Math.sin(x*.021+seed)-6*Math.sin(x*.05+seed*2));ctx.lineTo(w+40,y);ctx.fill();
 // palisade in the distance
 ctx.fillStyle='#DACFBA';for(let x=4;x<w;x+=15){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-20);ctx.lineTo(x+5,y-26);ctx.lineTo(x+10,y-20);ctx.lineTo(x+10,y);ctx.fill()}
 ctx.fillRect(0,y-13,w,3);
 ctx.fillStyle=SAND;ctx.fillRect(0,y,w,CH-CG);ctx.fillStyle=INK;ctx.fillRect(0,y,w,2.4);
}
// draws on canvas c with cols spots per row; ctx is borrowed from the battlefield, like drawDemo does
function drawSpots(c,cols,h,t){
 const w=c.clientWidth;if(!w)return;
 const ks=Object.keys(CAMP),rows=Math.ceil(ks.length/cols),d=Math.min(3,window.devicePixelRatio||1),bw=Math.round(w*d),z=bw/(cols*CW),bh=Math.round(rows*h*z);
 if(c.width!=bw||c.height!=bh){c.width=bw;c.height=bh}
 const rc=ctx;ctx=c.getContext('2d');
 ctx.setTransform(z,0,0,z,0,0);ctx.fillStyle=PAPER;ctx.fillRect(0,0,cols*CW,rows*h);
 for(let i=0;i<rows;i++)ground(cols*CW,i*h+CG,i*1.7);
 ks.forEach((k,i)=>spot(k,i%cols*CW,Math.floor(i/cols)*h,t));
 if(camp){const at=k=>{const i=ks.indexOf(k);return[i%cols*CW,Math.floor(i/cols)*h+CG]};
  for(const o of camp.fx){const [x,y]=at(o.k);ctx.globalAlpha=Math.min(1,o.l*2);if(o.c)coin(x+o.x,y+o.y);else{pen(2.4,RED);path([[x+o.x-4,y+o.y],[x+o.x+4,y+o.y]],null,0);path([[x+o.x,y+o.y-4],[x+o.x,y+o.y+4]],null,0)}}
  ctx.globalAlpha=1}
 ctx=rc;
}
const calm=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
function drawCamp(){
 const c=$('yard');if(!camp||!c)return;
 drawSpots(c,getComputedStyle(c.nextElementSibling).gridTemplateColumns.split(' ').length,CH,calm()?0:camp.t);
}
function campStep(dt){
 camp.t+=dt;for(const k in camp.pop)camp.pop[k]-=dt;
 for(const o of camp.fx){o.l-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.vy+=260*dt}prune(camp.fx,o=>o.l>0);
 drawCamp();
}
// the way in from the menu: the whole camp as a small strip, as it looks now
function campDoor(){
 const n=buyable();return`<button class="door" onclick="showCamp()"><canvas id="strip" aria-hidden="true"></canvas><span><b>Army camp</b><small>${n?`${pts(save.pts)} to spend`:save.pts?`${pts(save.pts)} saved, the next upgrade costs more`:'Spend your points on upgrades here'}</small><i>›</i></span></button>`;
}
function drawDoor(){const c=$('strip');if(c)drawSpots(c,c.clientWidth<500?4:8,CG+8,1)}
