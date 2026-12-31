// Sticky Wars: canvas drawing (sharp on high-DPI screens), camera, mouse/touch/keyboard input and the main loop.
const cv=$('c'),OV=$('ov');
let ctx=cv.getContext('2d'); // the demo on an introduction card borrows it for a moment
let SC=1,TS=1,keys={},mx=-1,drag=null;
const MM={x:12,y:12,w:200,h:14},FS={ft:'',msg:'',info:'',lab:''},HUD={};
// paper-and-ink palette
const INK='#16130F',RED='#C30A14',RED2='#8E0710',PAPER='#F4F0E8',SAND='#E4DDD0',GOLD='#F2B91D',MIND='#C9B6FF',HEAD="'Space Grotesk',Inter,sans-serif";
const narrowMQ=window.matchMedia?matchMedia('(max-width:760px),(orientation:landscape) and (max-height:540px)'):null;
const isNarrow=()=>!!(narrowMQ&&narrowMQ.matches);
// The game draws in a logical space 420 high and VW wide (960 on a computer); the backing store follows the CSS size x devicePixelRatio.
function fit(){
 const w=cv.clientWidth||960,h=cv.clientHeight||w*VH/960,dpr=Math.min(3,window.devicePixelRatio||1);
 // the height always shows 420 units; how much of the width is in view follows from the shape of the field
 let v=VH*w/h;if(Math.abs(v-960)<8)v=960;
 if(v!=VW){if(cam>0)cam+=(VW-v)/2;VW=v;clampCam()}
 const bw=Math.round(w*dpr),bh=Math.round(h*dpr);
 if(bw>0&&(cv.width!=bw||cv.height!=bh)){cv.width=bw;cv.height=bh}
 SC=cv.width/VW;TS=Math.min(2.4,Math.max(1,.9*VW/w)); // bigger text and minimap on small canvases
 const k=Math.min(TS,1.8);MM.w=Math.min(200*k,VW*.36);MM.h=14*k;
 FS.ft='700 '+Math.round(13*TS)+'px '+HEAD;FS.msg='600 '+Math.round(15*TS)+'px Inter,sans-serif';FS.info='700 '+Math.round(12*TS)+'px '+HEAD;FS.lab='600 '+Math.round(12*Math.min(TS,1.5))+'px Inter,sans-serif';
 if(G&&G.msg)G.msg.lines=null;
 HUD.chk=1; // re-measure whether #info fits in the top bar
}
// the height you can really see: on some phones a browser or navigation bar covers part of what the page thinks it has
function seen(){const v=window.visualViewport;if(!v||v.scale>1.01)return;document.documentElement.style.setProperty('--seen',Math.min(innerHeight,v.height)+'px')}
addEventListener('resize',()=>{seen();fit();drawDoor();coachPlace()});if(window.visualViewport)visualViewport.addEventListener('resize',seen);seen();
if(window.ResizeObserver)new ResizeObserver(fit).observe(cv);

// No zooming: iPhones ignore the viewport setting, and a switched-off button lets a double tap through to the page.
// Taps on a button that works are left alone, so buying fast keeps every tap
let tapT=0;
document.addEventListener('touchend',e=>{const fast=e.timeStamp-tapT<400,b=e.target.closest&&e.target.closest('button,textarea,input');tapT=e.timeStamp;
 if(fast&&e.cancelable&&(!b||b.disabled))e.preventDefault()},{passive:false});
for(const g of['gesturestart','dblclick'])document.addEventListener(g,e=>e.preventDefault(),{passive:false});

// camera: drag/swipe (pointer events: touch, pen and mouse), keyboard, mouse at the edge, minimap
function clampCam(){if(cam<0){cam=0;camV=0}else if(cam>W-VW){cam=W-VW;camV=0}}
function pos(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*VW/r.width,y:(e.clientY-r.top)*VH/r.height}}
const onMinimap=p=>p.x>=MM.x-6&&p.x<=MM.x+MM.w+6&&p.y<=MM.y+MM.h+5*TS;
function camTo(x){cam=(x-MM.x)/MM.w*W-VW/2;camV=0;clampCam()}
// speed after a flick: the average over the last 100 ms, so one jumpy event does not launch the camera.
// It glides on for at most a quarter of the screen; a finger that stood still first does not glide
function glide(tr){
 const now=performance.now(),q=tr.filter(p=>now-p[0]<100);if(q.length<2)return 0;
 const a=q[0],b=q[q.length-1];return Math.max(-1400,Math.min(1400,(b[1]-a[1])/Math.max(.03,(b[0]-a[0])/1000)))}
cv.addEventListener('pointerdown',e=>{
 if(e.pointerType=='mouse'&&e.button!==0)return;
 if(drag)return; // a second finger does not take over
 const p=pos(e);camV=0;mx=-1;
 drag={id:e.pointerId,p,t0:performance.now(),sx:e.clientX,sy:e.clientY,mm:onMinimap(p),cx:e.clientX,tr:[]};
 if(drag.mm)camTo(p.x);
 try{cv.setPointerCapture(e.pointerId)}catch(err){}
});
cv.addEventListener('pointermove',e=>{
 if(!drag){if(e.pointerType=='mouse')mx=pos(e).x;return} // edge scrolling only for a real mouse
 if(e.pointerId!==drag.id)return;
 if(drag.mm)return camTo(pos(e).x);
 cam-=(e.clientX-drag.cx)*VW/cv.getBoundingClientRect().width;clampCam();drag.cx=e.clientX;
 drag.tr.push([performance.now(),cam]);if(drag.tr.length>12)drag.tr.shift();
});
cv.addEventListener('pointerup',e=>{if(drag&&e.pointerId===drag.id){if(!drag.mm)camV=glide(drag.tr);if(!drag.mm&&performance.now()-drag.t0<350&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<9)tapField(drag.p);drag=null}});
// a tap on a tower shows how far that side shoots
function tapField(p){
 if(!G||G.over||p.y<GY-115||p.y>GY+14)return;const x=p.x+cam,hit=(n,f)=>{for(let i=0;i<n;i++)if(Math.abs(x-f(i))<26)return true;return false};
 if(hit(G.b.tower,ptx))showReach(0);else if(hit(G.etcd.length,etx))showReach(1)}
cv.addEventListener('pointercancel',e=>{if(drag&&e.pointerId===drag.id)drag=null});
cv.addEventListener('pointerleave',e=>{if(e.pointerType=='mouse')mx=-1});
addEventListener('keydown',e=>{const k=(e.key||'').toLowerCase();keys[k]=1;
 if(!G||coach||OV.style.display=='block'||e.ctrlKey||e.metaKey||e.altKey)return;
 const n=+k;if(n>=1&&n<=PU.length&&!G.over)buyU(PU[n-1]);
 else if(k==' '){e.preventDefault();pause()}else if(k=='q')cast();else if(k=='x')fast();else if(k=='r')flee();
});
addEventListener('keyup',e=>{keys[(e.key||'').toLowerCase()]=0});
addEventListener('blur',()=>{keys={};mx=-1});

// background hills (parallax 0.25) as a fixed polyline, built once
const HILL=[];for(let x=0;x<=W*.6+1300;x+=40)HILL.push(GY-60-26*Math.sin(x*.008)-14*Math.sin(x*.023));
function draw(){
 const t=G.t,night=G.L.night;
 ctx.setTransform(SC,0,0,SC,0,0);
 ctx.fillStyle=PAPER;ctx.fillRect(0,0,VW,GY);
 if(night){ctx.fillStyle='#DCD5C8';ctx.fillRect(0,0,VW,GY);ctx.fillStyle='#fff';ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.beginPath();ctx.arc(VW*.45,78,20,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#DCD5C8';ctx.beginPath();ctx.arc(VW*.45+9,72,16,0,7);ctx.fill()}
 // clouds (parallax 0.5, drifting slowly)
 ctx.fillStyle='#fff';
 if(!night)for(let i=0;i<6;i++){const cx=((i*430+t*5)%(W+400))-200-cam*.5,cy=40+(i%3)*30;if(cx<-100||cx>VW+100)continue;
  ctx.beginPath();ctx.ellipse(cx,cy,46,12,0,0,7);ctx.ellipse(cx+22,cy-8,26,10,0,0,7);ctx.fill()}
 ctx.fillStyle='#E9E2D4';ctx.beginPath();ctx.moveTo(0,GY);const h0=Math.floor(cam*.25/40);
 for(let i=h0;i<HILL.length&&i*40-cam*.25<VW+40;i++)ctx.lineTo(i*40-cam*.25,HILL[i]);
 ctx.lineTo(VW,GY);ctx.fill();
 ctx.fillStyle=SAND;ctx.fillRect(0,GY,VW,VH-GY);
 ctx.fillStyle=INK;ctx.fillRect(0,GY,VW,3);
 ctx.setTransform(SC,0,0,SC,-cam*SC,0); // world coordinates from here
 ctx.fillStyle='#CFC6B6';for(let x=Math.floor(cam/70)*70+20;x<cam+VW+70;x+=70)ctx.fillRect(x,GY+24+(x%3)*16,22,2);
 reach();bases();buildings();
 for(const c of G.dd)if(c.x>cam-60&&c.x<cam+VW+60)corpse(c);
 ctx.globalAlpha=1;
 for(const u of G.u)if(u.x>cam-60&&u.x<cam+VW+60)unit(u);
 snore();slamPatch();hpBars();projectiles();effects();drawRivalRain();kingBar();fog();
 ctx.setTransform(SC,0,0,SC,0,0); // screen coordinates
 minimap();
 if(HUD.onField){const l=infoLines();ctx.textAlign='right';if(night){const w=Math.max(...l.map(s=>ctx.measureText(s).width));ctx.fillStyle='rgba(255,255,255,.88)';ctx.fillRect(VW-14-w,MM.y+MM.h-12*TS,w+10,l.length*15*TS+2);}ctx.fillStyle=INK;for(let i=0;i<l.length;i++)ctx.fillText(l[i],VW-10,MM.y+MM.h+i*15*TS)}
 nextWave();goalStrip();message();banner();
 if(PZ&&!G.over){ctx.fillStyle='rgba(22,19,15,.45)';ctx.fillRect(0,0,VW,VH);ctx.fillStyle=PAPER;ctx.font='700 '+Math.round(40*Math.min(TS,1.6))+'px '+HEAD;ctx.textAlign='center';ctx.fillText('PAUSED',VW/2,VH/2+12)}
 hud();
}
function rubble(x,w,c){ctx.fillStyle=c;ctx.strokeStyle=INK;ctx.lineWidth=2;
 for(const [rx,ry,rw,rh] of[[0,-16,w,16],[8,-28,w*.3,12],[w*.55,-24,w*.32,8]]){ctx.fillRect(x+rx,GY+ry,rw,rh);ctx.strokeRect(x+rx,GY+ry,rw,rh)}}
// castle with battlements, a gate, a health bar and a label above it
function castle(x,w,h,col,dark,flash,label,p){
 ctx.strokeStyle=INK;ctx.lineWidth=3;
 if(p>0){
  ctx.fillStyle=flash?'#E8A200':col;ctx.fillRect(x,GY-h,w,h);ctx.strokeRect(x,GY-h,w,h);
  ctx.fillStyle=dark;for(let i=0;i<4;i++){ctx.fillRect(x+i*(w/4)+2,GY-h-14,w/4-6,14);ctx.strokeRect(x+i*(w/4)+2,GY-h-14,w/4-6,14)}
  ctx.fillStyle=INK;ctx.beginPath();ctx.moveTo(x+w/2-14,GY);ctx.lineTo(x+w/2-14,GY-34);ctx.arc(x+w/2,GY-34,14,Math.PI,0);ctx.lineTo(x+w/2+14,GY);ctx.fill();
 }else rubble(x,w,dark);
 const by=GY-h-38;ctx.lineWidth=2;
 ctx.fillStyle='#fff';ctx.fillRect(x,by,w,10);ctx.strokeRect(x,by,w,10);ctx.fillStyle=col==RED?RED:INK;ctx.fillRect(x+1,by+1,(w-2)*Math.max(0,p),8);
 ctx.fillStyle=INK;ctx.font=FS.lab;ctx.textAlign='left';ctx.fillText(label,x,by-7);
}
function bases(){
 castle(PB-60,100,120,RED,RED2,G.pbf>0,`Your base · ${Math.max(0,Math.ceil(G.pb))}`,G.pb/G.pbMax);
 castle(EB-40,100,130,'#3B352D',INK,G.ebf>0,G.L.endless||G.L.survive?'Enemy · indestructible':`Enemy · ${Math.max(0,Math.ceil(G.eb))}`,G.eb/G.ebMax);
}
const BLAB={barracks:'B',range:'R',library:'L',market:'M'};
function buildings(){
 let bx=PB+280;ctx.font='700 14px '+HEAD;ctx.textAlign='left';ctx.strokeStyle=INK;ctx.lineWidth=2;
 if(!G.R)for(const k in BLAB)for(let i=0;i<G.b[k];i++){ctx.fillStyle=GOLD;ctx.fillRect(bx,GY-26,24,26);ctx.strokeRect(bx,GY-26,24,26);ctx.fillStyle=INK;ctx.fillText(BLAB[k],bx+7,GY-8);bx+=28}
 for(let i=0;i<G.b.tower;i++){const tx=ptx(i);ctx.fillStyle=RED2;ctx.fillRect(tx-8,GY-55,16,55);ctx.strokeRect(tx-8,GY-55,16,55);ctx.fillStyle=INK;ctx.fillRect(tx-12,GY-62,24,8);guard(tx,0,G.tcd[i]);ctx.strokeStyle=INK;ctx.lineWidth=2}
 if(G.R)drawCamps();ctx.strokeStyle=INK;ctx.lineWidth=2;
 for(let i=0;i<G.etcd.length;i++){const tx=etx(i);ctx.fillStyle='#3B352D';ctx.fillRect(tx-8,GY-55,16,55);ctx.strokeRect(tx-8,GY-55,16,55);ctx.fillStyle=INK;ctx.fillRect(tx-12,GY-62,24,8);guard(tx,1,G.etcd[i]);ctx.strokeStyle=INK;ctx.lineWidth=2}
}
// the archer on top of a tower; he draws his bow right after a shot
function guard(x,team,cd){unit({t:'archer',team,x,y:-72,ph:0,ma:0,at:Math.max(0,Math.min(1,(cd-.5)/.3)),fl:0},.85/(team?1:G.L.usz||1))}
function reach(){
 const r=G.reach;if(!r)return;const n=r.team?G.etcd.length:G.b.tower;if(!n)return;
 const xs=[...Array(n).keys()].map(r.team?etx:ptx),a=r.team?Math.min(...xs)-ETR:PB+40,b=r.team?EB-40:Math.max(...xs)+towerRange(),e=r.team?a:b,c=r.team?INK:RED;
 ctx.save();ctx.globalAlpha=Math.min(1,r.k);ctx.fillStyle=c;ctx.globalAlpha*=.1;ctx.fillRect(a,GY+3,b-a,VH-GY);ctx.globalAlpha=Math.min(1,r.k);
 ctx.strokeStyle=c;ctx.lineWidth=2.5;ctx.setLineDash([8,6]);ctx.beginPath();ctx.moveTo(a,GY+5);ctx.lineTo(b,GY+5);ctx.moveTo(e,GY-70);ctx.lineTo(e,VH);ctx.stroke();
 ctx.setLineDash([]);ctx.font=FS.lab;ctx.fillStyle=c;ctx.textAlign=r.team?'left':'right';ctx.fillText(r.team?'enemy arrows from here':'your arrows reach here',e+(r.team?8:-8),GY-60);ctx.restore()}
// Stickman in local coordinates: facing right, feet at y=0. A manual transform (ox,oy,sx,sy) mirrors enemies and
// scales giants; changing the canvas transform per unit is much slower in browsers.
let ox=0,oy=0,sx=1,sy=1;
const mv=(x,y)=>ctx.moveTo(ox+sx*x,oy+sy*y),ln=(x,y)=>ctx.lineTo(ox+sx*x,oy+sy*y);
const circ=(x,y,r)=>{ctx.moveTo(ox+sx*x+r*sy,oy+sy*y);ctx.arc(ox+sx*x,oy+sy*y,r*sy,0,7)};
function place(x,y,t,team,z=1){const s=(UT[t].sz||1)*z*(team?1:G.L.usz||1);ox=x;oy=GY+10+y;sx=s*(team?-1:1);sy=s;ctx.lineWidth=2.6*s;ctx.lineCap='round';ctx.lineJoin='round'}
// player units are red, enemies ink; the catapult keeps its wood colour
const ucol=(t,team)=>t=='cat'?'#7a5230':team?INK:RED;
function unit(u,z){
 const a=u.at,col=u.fl>0?'#E8A200':ucol(u.t,u.team),t=u.t;
 place(u.x,u.y,t,u.team,z);ctx.strokeStyle=col;ctx.fillStyle=col;
 if(t=='cat')return catapult(a);
 if(t=='rider')return rider(u,a);
 const sw=Math.sin(u.ph)*5*u.ma,b=-Math.abs(Math.sin(u.ph))*1.5*u.ma;
 let ang=.46,reach=11; // arm angle (rad) and length; attacks swing or thrust the arm
 if(u.sl>0)ang=-1.5-.25*Math.sin(u.sl*18);else if(u.st>1)ang=.95;else if(t=='sword'||t=='shield'||t=='giant'||t=='king')ang=.46-2*a;else if(t=='spear'){ang=.25;reach=11+7*Math.sin(Math.PI*a)}
 else if(t=='archer')ang=.1;else ang=.46-1.1*a;
 const hx=Math.cos(ang)*reach,hy=b-22+Math.sin(ang)*reach;
 ctx.beginPath();
 mv(-4+sw,0);ln(0,b-10);ln(4-sw,0);mv(0,b-10);ln(0,b-25);mv(0,b-22);ln(hx,hy);
 if(t=='sword'||t=='shield'){const w=ang-1.4;mv(hx,hy);ln(hx+Math.cos(w)*13,hy+Math.sin(w)*13)}
 else if(t=='spear'){mv(hx-8,hy+3);ln(hx+17,hy-6)}
 else if(t=='archer'){mv(hx+2.9,hy-7.5);ctx.arc(ox+sx*hx,oy+sy*hy,8*sy,sx>0?-1.2:Math.PI+1.2,sx>0?1.2:Math.PI-1.2,sx<0);ln(hx-1-3*(1-a),hy);ln(hx+2.9,hy-7.5)}
 else if(t=='mage'||t=='monk'){mv(hx,hy+7);ln(hx+2,hy-11)}
 ctx.stroke();
 ctx.beginPath();circ(0,b-30,5);
 ctx.fillStyle=PAPER;ctx.fill();ctx.stroke();
 if(t=='shield'){ctx.lineWidth=2;ctx.beginPath();mv(7,b-27);ln(13,b-25);ln(13,b-8);ln(7,b-5);ctx.closePath();ctx.fillStyle=u.team?'#8a7f70':GOLD;ctx.fill();ctx.stroke()}
 if(t=='king'){ctx.fillStyle='#E8A200';ctx.beginPath();mv(-5,b-34);ln(-5,b-40);ln(-2,b-37);ln(0,b-41);ln(2,b-37);ln(5,b-40);ln(5,b-34);ctx.closePath();ctx.fill();ctx.strokeStyle=col}
 if(t=='giant'||t=='king'){const w=u.st>1?.75:ang-1.2;ctx.strokeStyle=u.fl>0?'#E8A200':'#6b4a2b';ctx.lineWidth=6;ctx.beginPath();mv(hx,hy);ln(hx+Math.cos(w)*15,hy+Math.sin(w)*15);ctx.stroke();
  // dizzy: stars around his head while the club is stuck
  if(u.st>1){ctx.fillStyle='#E8A200';for(let i=0;i<3;i++){const q=u.st*5+i*2.1;ctx.beginPath();circ(Math.cos(q)*11,b-41+Math.sin(q)*3,2);ctx.fill()}}}
 else if(t=='mage'||t=='monk'){ctx.fillStyle=t=='mage'?MIND:'#7BD389';ctx.lineWidth=1.5;ctx.beginPath();circ(hx+2,hy-13,3.5+3*a);ctx.fill();ctx.stroke()}
}
// horse with a rider and a lance; the lance thrusts on an attack
function rider(u,a){
 const g=Math.sin(u.ph*1.4)*6*u.ma,b=-Math.abs(Math.sin(u.ph*1.4))*2*u.ma,l=8*Math.sin(Math.PI*a);
 ctx.beginPath();
 mv(-11,b-14);ln(9,b-14);ln(15,b-23);ln(21,b-20);mv(-11,b-14);ln(-17,b-8);
 mv(-10,b-14);ln(-12+g,0);mv(-7,b-14);ln(-6-g,0);mv(6,b-14);ln(5+g,0);mv(9,b-14);ln(12-g,0);
 mv(-1,b-15);ln(0,b-29);mv(0,b-26);ln(8,b-23);mv(-6+l,b-25);ln(28+l,b-21);
 ctx.stroke();ctx.beginPath();circ(1,b-34,4.5);ctx.fillStyle=PAPER;ctx.fill();ctx.stroke();
}
function catapult(a){
 const ang=-2.5+1.5*a,ex=-2+Math.cos(ang)*20,ey=-20+Math.sin(ang)*20; // throwing arm: back when loaded, forward after a shot
 ctx.beginPath();mv(-16,-8);ln(16,-8);mv(-7,-8);ln(-2,-20);ln(3,-8);mv(-2,-20);ln(ex,ey);circ(-10,-4,4);circ(10,-4,4);ctx.stroke();
 if(a<.2){ctx.fillStyle='#555';ctx.beginPath();circ(ex,ey,3);ctx.fill()}
}
function corpse(c){
 ctx.globalAlpha=Math.min(1,c.k/.8)*.6;place(c.x,c.y,c.t,c.team);ctx.strokeStyle=ucol(c.t,c.team);ctx.beginPath();
 if(c.t=='cat'){mv(-16,-3);ln(14,-1);mv(-4,-3);ln(9,-13)}
 else{mv(12,-1);ln(4,-3);ln(11,-6);mv(4,-3);ln(-12,-3);mv(-7,-3);ln(-3,-10);circ(-17,-3,4)}
 ctx.stroke();
}
// where the club will land: a red patch that fills up
function slamPatch(){
 const S=G.slam;if(!S)return;const p=1-Math.max(0,S.u.sl)/S.T,m=(S.a+S.b)/2,w=(S.b-S.a)/2;
 ctx.save();ctx.fillStyle=RED;ctx.strokeStyle=RED;ctx.lineWidth=2.5;
 ctx.globalAlpha=.16;ctx.beginPath();ctx.ellipse(m,GY+24,w,17,0,0,7);ctx.fill();
 ctx.globalAlpha=.3;ctx.beginPath();ctx.ellipse(m,GY+24,w*p,17*p,0,0,7);ctx.fill();
 ctx.globalAlpha=.9;ctx.setLineDash([9,6]);ctx.beginPath();ctx.ellipse(m,GY+24,w,17,0,0,7);ctx.stroke();ctx.restore();
}
// the boss has his name and a big bar in view, also when he is outside it
function kingBar(){
 const k=G.u.find(u=>u.t=='king'),b=$('flee');
 const on=!!k&&!G.over;if(b.hidden==on)b.hidden=!on;
 if(!on)return;const t=Object.values(G.mode).every(m=>m=='hold')?'Attack!':'Fall back!';if(b.textContent!=t)b.textContent=t;
}
function hpBars(){
 for(const u of G.u)if(u.hp<u.max&&u.x>cam-60&&u.x<cam+VW+60){
  const s=UT[u.t].sz||1,x=u.x-10*s,y=GY+10+u.y-(u.team?1:G.L.usz||1)*(u.t=='king'?112:u.t=='cat'?36:u.t=='rider'?48:44*s),w=20*s;
  ctx.fillStyle='#fff';ctx.fillRect(x-1,y-1,w+2,5);ctx.fillStyle=u.team?INK:RED;ctx.fillRect(x,y,w*Math.max(0,u.hp/u.max),3)}
}
function projectiles(){
 ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();
 for(const p of G.pr)if(p.k=='arrow'){
  const s=Math.min(1,p.t/p.T),x=p.x0+(p.x1-p.x0)*s,y=p.y0+(p.y1-p.y0)*s-p.arc*4*s*(1-s);
  let vx=p.x1-p.x0,vy=p.y1-p.y0-p.arc*4*(1-2*s);const l=Math.hypot(vx,vy)||1;vx/=l;vy/=l;
  ctx.moveTo(x-vx*10,y-vy*10);ctx.lineTo(x,y)}
 ctx.stroke();
 for(const p of G.pr)if(p.k!='arrow'){
  const s=Math.min(1,p.t/p.T),x=p.x0+(p.x1-p.x0)*s,y=p.y0+(p.y1-p.y0)*s-p.arc*4*s*(1-s);
  ctx.beginPath();
  if(p.k=='orb'){ctx.fillStyle=MIND;ctx.strokeStyle=INK;ctx.lineWidth=1.5;ctx.arc(x,y,5,0,7);ctx.fill();ctx.stroke();ctx.beginPath();ctx.fillStyle='#fff';ctx.arc(x,y,1.8,0,7)}
  else{ctx.fillStyle='#5b4a3a';ctx.arc(x,y,4.5,0,7)}
  ctx.fill()}
}
function effects(){
 ctx.strokeStyle='#8a7766';ctx.lineWidth=2;
 for(const o of G.px){ctx.globalAlpha=o.k/.4;ctx.beginPath();ctx.arc(o.x,o.y,6+30*(1-o.k/.4),Math.PI,2*Math.PI);ctx.stroke()}
 for(const o of G.bx){const p=1-o.k/.3,y=GY+10+o.y,n=o.b?7:3,r0=o.b?5+7*p:2+3*p,r1=o.b?11+12*p:6+5*p;
  ctx.globalAlpha=1-p*p;ctx.strokeStyle=o.b?RED:INK;ctx.lineWidth=o.b?2.6:2;ctx.beginPath();
  for(let i=0;i<n;i++){const a=o.b?i*2*Math.PI/n:-2.4+i*.8;ctx.moveTo(o.x+Math.cos(a)*r0,y+Math.sin(a)*r0);ctx.lineTo(o.x+Math.cos(a)*r1,y+Math.sin(a)*r1)}ctx.stroke()}
 ctx.globalAlpha=1;
 // Arrow Rain: a curtain of red arrows over the screen where it was cast
 if(G.rain>0){const p=1-G.rain/.9;ctx.strokeStyle=RED;ctx.lineWidth=2;ctx.beginPath();
  for(let x=G.rx+10;x<G.rx+960;x+=26){const yy=-20+p*(GY+10),o=(x*7)%30;ctx.moveTo(x-6,yy-o-18);ctx.lineTo(x,yy-o)}ctx.stroke()}
 ctx.font=FS.ft;ctx.textAlign='center';
 for(const f of G.ft){ctx.globalAlpha=Math.min(1,f.k*2);ctx.fillStyle=f.c;ctx.fillText(f.s,f.x,GY+10+f.y-50-(1-f.k)*30)}
 ctx.globalAlpha=1;
}
function minimap(){
 const k=MM.w/W;
 ctx.fillStyle='#fff';ctx.fillRect(MM.x,MM.y,MM.w,MM.h);ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.strokeRect(MM.x,MM.y,MM.w,MM.h);
 ctx.fillStyle=RED;for(const u of G.u)if(!u.team)ctx.fillRect(MM.x+u.x*k,MM.y+3,2.5,MM.h-6);
 ctx.fillStyle=INK;for(const u of G.u)if(u.team&&u.x<sight())ctx.fillRect(MM.x+u.x*k,MM.y+3,2.5,MM.h-6);
 ctx.strokeStyle=RED;ctx.lineWidth=2;ctx.strokeRect(MM.x+cam*k,MM.y,VW*k,MM.h);
}
// level text on the field: one line next to the minimap, or two when it would run into it (upright phones)
function infoLines(){
 const s=HUD.short||'';ctx.font=FS.info;
 if(HUD.lt!==s||HUD.lf!==FS.info){HUD.lt=s;HUD.lf=FS.info;
  HUD.lines=ctx.measureText(s).width<=VW-20-MM.x-MM.w?[s]:[HUD.s1,HUD.s2]}
 return HUD.lines;
}
// daily rule 'Thick fog': nothing to see beyond sight()
const sight=()=>G.L.fog?Math.max(PB+520,...G.u.filter(u=>!u.team).map(u=>u.x+G.L.fog)):1e9;
function fog(){
 const x=sight();if(x>cam+VW)return;
 for(let i=0;i<4;i++){ctx.globalAlpha=i<3?.3+.23*i:1;ctx.fillStyle=G.L.night?'#2B2721':'#D8D1C3';const a=x-90+i*30;ctx.fillRect(a,0,30*(i<3)+(i==3)*(cam+VW-a+60),GY+80)}
 ctx.globalAlpha=1}
// a camp that sleeps: z's above it, in the light of your own men
function snore(){
 if(!G.L.camps)return;ctx.font='700 '+Math.round(15*TS)+'px '+HEAD;ctx.textAlign='center';ctx.fillStyle=INK;
 for(const u of G.u)if(u.zl&&u.zz)for(let i=0;i<3;i++){const p=(G.t*.5+i/3)%1;ctx.globalAlpha=1-p;ctx.fillText('z',u.x+p*22,GY-34-p*34)}
 ctx.globalAlpha=1}
// scouts: the figure that leads the next wave, top right, under the level text. What to do about it is up to the player
function nextWave(){
 if(G.over||G.R||G.L.types.length<3)return;
 const s='Up next',k=Math.min(TS,1.7),h=34*k;ctx.font=FS.info;ctx.textAlign='left';
 if(HUD.nf!==FS.info){HUD.nf=FS.info;HUD.nw=ctx.measureText(s).width}
 const w=HUD.nw+20+46*k,x=VW-w-10,y=MM.y+MM.h+8+(HUD.onField?(infoLines().length-1)*15*TS:0);
 ctx.fillStyle='rgba(255,255,255,.88)';ctx.fillRect(x,y,w,h);ctx.strokeStyle=INK;ctx.lineWidth=1.5;ctx.strokeRect(x,y,w,h);
 ctx.fillStyle=INK;ctx.fillText(s,x+10,y+h/2+4*TS);
 unit({t:G.nx,team:1,x:x+HUD.nw+14+24*k,y:y+h-4-GY-10,ph:0,ma:0,at:0,fl:0},.8*k);
}
// the clock and the goals of this level, bottom left: a gold star is still yours, a grey one is lost for this game
function goalStrip(){
 if(G.over)return;
 const L=G.L,parts=[[fmt(G.t),INK]];
 if(L.goals)for(const [k,v] of L.surv?[L.goals.find(g=>G.wave<g[1])||L.goals[2]]:L.goals){const [st,s]=LIVE[k](v);parts.push([(st<0?'☆ ':'★ ')+s,st<0?'#8a7f70':INK,st>0?'#B8860B':st<0?'#8a7f70':'#CFC6B6',k=='t'&&st>0&&v-G.t<=30])}
 else parts.push(['record wave '+(+save.endless||0),INK]);
 ctx.font=FS.info;ctx.textAlign='left';const gap=11*Math.min(TS,1.5),h=17*TS,x=10,y=VH-h-1;
 // measured with zeros, so the box does not wobble while the clock runs
 const ws=parts.map(p=>ctx.measureText(p[0].replace(/\d/g,'0')).width),w=ws.reduce((a,b)=>a+b+gap*2,0);
 HUD.gw=w;ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(x,y,w,h);ctx.strokeStyle=INK;ctx.lineWidth=1.5;ctx.strokeRect(x,y,w,h);
 let px=x;parts.forEach(([s,c,star,hot],i)=>{
  if(i){ctx.beginPath();ctx.moveTo(px,y);ctx.lineTo(px,y+h);ctx.stroke()}
  if(hot){ctx.fillStyle=GOLD;ctx.fillRect(px+1,y+1,ws[i]+gap*2-2,h-2)} // the last 30 seconds
  const ty=y+h/2+4.3*TS;ctx.fillStyle=c;ctx.fillText(s,px+gap,ty);
  if(star&&!hot){ctx.fillStyle=star;ctx.fillText(s[0],px+gap,ty)}
  px+=ws[i]+gap*2});
}
// the fight on an introduction card
function drawDemo(){
 const c=$('demo');if(!c||!DEMO.g)return;
 const w=c.clientWidth||360,d=Math.min(3,window.devicePixelRatio||1),bw=Math.round(w*d),bh=Math.round(w*.42*d);
 if(c.width!=bw||c.height!=bh){c.width=bw;c.height=bh}
 const real=G,rc=ctx,z=bw/400;G=DEMO.g;ctx=c.getContext('2d');
 ctx.setTransform(z,0,0,z,0,0);ctx.fillStyle=PAPER;ctx.fillRect(0,0,400,168);ctx.fillStyle=SAND;ctx.fillRect(0,112,400,56);ctx.fillStyle=INK;ctx.fillRect(0,112,400,2);
 ctx.setTransform(z*1.15,0,0,z*1.15,(200-1200*1.15)*z,(112-GY*1.15)*z);
 const cc=cam;cam=720; // hpBars only draws what is near the camera
 for(const o of G.dd)corpse(o);ctx.globalAlpha=1;for(const u of G.u)unit(u);slamPatch();hpBars();projectiles();effects();
 cam=cc;ctx=rc;G=real;
}
function wrap(s,w){const out=[];let line='';for(const word of s.split(' ')){const t=line?line+' '+word:word;if(line&&ctx.measureText(t).width>w){out.push(line);line=word}else line=t}out.push(line);return out}
function message(){
 const m=G.msg;if(!m)return;
 const y=MM.y+MM.h+12+(HUD.onField?(infoLines().length-1)*15*TS:0);
 ctx.font=FS.msg;ctx.textAlign='center';
 if(!m.lines){m.lines=wrap(m.s,VW-100);m.w=0;for(const l of m.lines)m.w=Math.max(m.w,ctx.measureText(l).width)}
 const lh=Math.round(19*TS),h=m.lines.length*lh+12,bw=Math.min(VW-40,m.w+40);
 ctx.globalAlpha=Math.min(1,m.k*2);
 ctx.fillStyle='#fff';ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.fillRect((VW-bw)/2,y,bw,h);ctx.strokeRect((VW-bw)/2,y,bw,h);ctx.fillStyle=RED;ctx.fillRect((VW-bw)/2,y,6,h);
 ctx.fillStyle=INK;for(let i=0;i<m.lines.length;i++)ctx.fillText(m.lines[i],VW/2,y+6+lh*(i+.78));
 ctx.globalAlpha=1;
}
// big text right after the end of a level; the overlay with stats and buttons follows
function banner(){
 if(!G.over)return;
 const k=Math.min(1,(G.endT||0)/.35),f=Math.round((26+30*k)*Math.min(TS,1.6));
 ctx.globalAlpha=Math.min(1,k*1.5);ctx.font='700 '+f+'px '+HEAD;ctx.textAlign='center';
 ctx.fillStyle='rgba(244,240,232,.85)';ctx.fillRect(0,VH/2-f*.9,VW,f*1.4);
 ctx.fillStyle=G.win?RED:INK;ctx.fillText(G.win?'VICTORY!':'DEFEAT',VW/2,VH/2+f*.2);
 ctx.globalAlpha=1;
}
// DOM texts only change when their values change. #info is shown on the field when the top bar has no room for it
// (phones, or any width where it would be cut off), so level, wave and countdown are always fully visible.
function hud(){
 const n=isNarrow(),g=Math.floor(G.gold),k=Math.floor(G.kn),gi=income(),ki=kincome(),wt=Math.ceil(G.wt),nc=n!==HUD.n;
 if(g!==HUD.g||nc){HUD.g=g;$('gv').textContent=n?g+'g':'Gold '+g}
 if(gi!==HUD.gi||nc){HUD.gi=gi;$('gr').textContent=n?` +${gi.toFixed(1)}/s`:` (+${gi.toFixed(1)}/s)`}
 if(k!==HUD.k||nc){HUD.k=k;$('kv').textContent=n?k+'K':'Knowledge '+k}
 if(ki!==HUD.ki||nc){HUD.ki=ki;$('kr').textContent=n?` +${ki.toFixed(1)}/s`:` (+${ki.toFixed(1)}/s)`}
 const tw=twistTxt(),ar=army();
 if(wt!==HUD.wt||G.wave!==HUD.w||G.li!==HUD.li||tw!==HUD.tw||ar!==HUD.ar||nc||HUD.chk){HUD.wt=wt;HUD.w=G.wave;HUD.li=G.li;HUD.tw=tw;HUD.ar=ar;HUD.chk=0;
  const lv=G.L.duel?'Rival '+G.L.duel:G.L.daily?'Daily':G.L.endless?'Endless':'Level '+(G.li+1),el=$('info');el.textContent=`${lv} | ${G.R?'Attacks '+G.wave:`Wave ${G.wave} | next in ${wt}s`}${tw?' | '+tw:''} | army ${ar}/${CAP}`;HUD.s1=G.R?`${lv} · attacks ${G.wave}`:`${lv} · wave ${G.wave} · ${wt}s`;HUD.s2=`${tw?tw+' · ':''}⚔${ar}/${CAP}`;HUD.short=HUD.s1+' · '+HUD.s2;
  HUD.onField=!(el.clientWidth>0&&el.scrollWidth<=el.clientWidth+1);el.style.visibility=HUD.onField?'hidden':''}
 HUD.n=n;
}
let last=performance.now(),uit=0;
function loop(n){
 const dt=Math.min(.05,Math.max(0,(n-last)/1000));last=n;
 if(!drag){
  if(keys.arrowleft||keys.a||(mx>=0&&mx<40))cam-=600*dt;
  if(keys.arrowright||keys.d||mx>VW-40)cam+=600*dt;
  if(camV){cam+=camV*dt;camV*=Math.exp(-6*dt);if(Math.abs(camV)<10)camV=0}
  clampCam();
 }
 coachCheck();const paused=PZ||coach||OV.style.display=='block';
 if(camp&&OV.style.display=='block')campStep(dt);
 if(DEMO&&OV.style.display=='block'){demoStep(dt);drawDemo()}
 if(G){if(!paused)for(let i=0;i<speed;i++)update(dt);if(G.over)G.endT=(G.endT||0)+dt;
  draw();if((uit+=dt)>.25){uit=0;if(!G.over)refresh()}}
 requestAnimationFrame(loop);
}
fit();start(0);chOpen();showMenu();requestAnimationFrame(loop);
