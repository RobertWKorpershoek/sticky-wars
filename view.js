// Sticky Wars: canvas drawing (sharp on high-DPI screens), camera, mouse/touch/keyboard input and the main loop.
const cv=$('c'),ctx=cv.getContext('2d'),OV=$('ov');
let SC=1,TS=1,keys={},mx=-1,drag=null;
const MM={x:10,y:10,w:200,h:14},FS={ft:'',msg:'',info:''},HUD={};
const narrowMQ=window.matchMedia?matchMedia('(max-width:760px),(orientation:landscape) and (max-height:540px)'):null;
const isNarrow=()=>!!(narrowMQ&&narrowMQ.matches);
// The game always draws in a 960x420 logical space; the backing store follows the CSS size x devicePixelRatio.
function fit(){
 const w=cv.clientWidth||VW,dpr=Math.min(3,window.devicePixelRatio||1);
 const bw=Math.round(w*dpr),bh=Math.round(w*VH/VW*dpr);
 if(bw>0&&(cv.width!=bw||cv.height!=bh)){cv.width=bw;cv.height=bh}
 SC=cv.width/VW;TS=Math.min(2.4,Math.max(1,.9*VW/w)); // bigger text and minimap on small canvases
 const k=Math.min(TS,1.8);MM.w=200*k;MM.h=14*k;
 FS.ft='bold '+Math.round(12*TS)+'px sans-serif';FS.msg='bold '+Math.round(15*TS)+'px sans-serif';FS.info='bold '+Math.round(12*TS)+'px sans-serif';
 if(G&&G.msg)G.msg.lines=null;
 HUD.chk=1; // re-measure whether #info fits in the top bar
}
addEventListener('resize',fit);
if(window.ResizeObserver)new ResizeObserver(fit).observe(cv);

// camera: drag/swipe (pointer events: touch, pen and mouse), keyboard, mouse at the edge, minimap
function clampCam(){if(cam<0){cam=0;camV=0}else if(cam>W-VW){cam=W-VW;camV=0}}
function pos(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*VW/r.width,y:(e.clientY-r.top)*VH/r.height}}
const onMinimap=p=>p.x>=MM.x-6&&p.x<=MM.x+MM.w+6&&p.y<=MM.y+MM.h+12*TS;
function camTo(x){cam=(x-MM.x)/MM.w*W-VW/2;camV=0;clampCam()}
cv.addEventListener('pointerdown',e=>{
 if(e.pointerType=='mouse'&&e.button!==0)return;
 const p=pos(e);camV=0;mx=-1;
 drag={id:e.pointerId,mm:onMinimap(p),cx:e.clientX,t:performance.now(),v:0};
 if(drag.mm)camTo(p.x);
 try{cv.setPointerCapture(e.pointerId)}catch(err){}
});
cv.addEventListener('pointermove',e=>{
 if(!drag){if(e.pointerType=='mouse')mx=pos(e).x;return} // edge scrolling only for a real mouse
 if(e.pointerId!==drag.id)return;
 if(drag.mm)return camTo(pos(e).x);
 const now=performance.now(),dx=(e.clientX-drag.cx)*VW/cv.getBoundingClientRect().width,dt=Math.max(8,now-drag.t)/1000;
 cam-=dx;clampCam();drag.v=drag.v*.5-dx/dt*.5;drag.cx=e.clientX;drag.t=now;
});
cv.addEventListener('pointerup',e=>{if(drag&&e.pointerId===drag.id){if(!drag.mm&&performance.now()-drag.t<100)camV=Math.max(-3000,Math.min(3000,drag.v));drag=null}});
cv.addEventListener('pointercancel',e=>{if(drag&&e.pointerId===drag.id)drag=null});
cv.addEventListener('pointerleave',e=>{if(e.pointerType=='mouse')mx=-1});
addEventListener('keydown',e=>{keys[(e.key||'').toLowerCase()]=1});
addEventListener('keyup',e=>{keys[(e.key||'').toLowerCase()]=0});
addEventListener('blur',()=>{keys={};mx=-1});

function draw(){
 ctx.setTransform(SC,0,0,SC,0,0);
 ctx.fillStyle='#EFECE8';ctx.fillRect(0,0,VW,GY);
 ctx.fillStyle='#DFDBD4';ctx.fillRect(0,GY,VW,VH-GY);
 ctx.fillStyle='#D0CAC0';ctx.fillRect(0,GY,VW,3);
 ctx.setTransform(SC,0,0,SC,-cam*SC,0); // world coordinates from here
 for(let x=Math.floor(cam/160)*160;x<cam+VW+160;x+=160){ctx.fillRect(x,GY+22,18,2);ctx.fillRect(x+80,GY+54,12,2)}
 bases();buildings();
 for(const c of G.dd)if(c.x>cam-60&&c.x<cam+VW+60)corpse(c);
 ctx.globalAlpha=1;
 for(const u of G.u)if(u.x>cam-60&&u.x<cam+VW+60)unit(u);
 hpBars();projectiles();effects();
 ctx.setTransform(SC,0,0,SC,0,0); // screen coordinates
 minimap();
 if(HUD.onField){ctx.font=FS.info;ctx.textAlign='right';ctx.fillStyle='#333';ctx.fillText(HUD.short||'',VW-10,MM.y+MM.h)}
 message();banner();hud();
}
function bar(x,y,w,p,c){ctx.fillStyle='#ccc';ctx.fillRect(x,y,w,6);ctx.fillStyle=c;ctx.fillRect(x,y,w*Math.max(0,p),6)}
function rubble(x,c){ctx.fillStyle=c;ctx.fillRect(x,GY-16,90,16);ctx.fillRect(x+8,GY-28,28,12);ctx.fillRect(x+50,GY-24,30,8)}
function bases(){
 if(G.pb>0){ctx.fillStyle=G.pbf>0?'#e8505a':'#C30A14';ctx.fillRect(PB-60,GY-110,90,110);ctx.fillStyle='#770300';ctx.fillRect(PB-60,GY-125,90,15);
  for(let i=0;i<4;i++)ctx.fillRect(PB-60+i*25,GY-135,15,10)}else rubble(PB-60,'#770300');
 if(G.eb>0){ctx.fillStyle=G.ebf>0?'#777':'#333';ctx.fillRect(EB-30,GY-130,90,130);ctx.fillStyle='#000';ctx.fillRect(EB-30,GY-145,90,15);
  for(let i=0;i<4;i++)ctx.fillRect(EB-30+i*25,GY-155,15,10)}else rubble(EB-30,'#333');
 bar(PB-60,GY-150,90,G.pb/G.pbMax,'#C30A14');bar(EB-30,GY-170,90,G.eb/G.ebMax,'#333');
}
const BLAB={barracks:'B',range:'R',library:'L',market:'M'};
function buildings(){
 let bx=PB+30;ctx.font='bold 14px sans-serif';ctx.textAlign='left';
 for(const k in BLAB)for(let i=0;i<G.b[k];i++){ctx.fillStyle='#9E0211';ctx.fillRect(bx,GY-28,24,28);ctx.fillStyle='#fff';ctx.fillText(BLAB[k],bx+6,GY-9);bx+=28}
 for(let i=0;i<G.b.tower;i++){const tx=PB+90+i*55;ctx.fillStyle='#770300';ctx.fillRect(tx-8,GY-55,16,55);ctx.fillStyle='#000';ctx.fillRect(tx-12,GY-62,24,8)}
}
// Stickman in local coordinates: facing right, feet at y=0. A manual transform (ox,oy,sx,sy) mirrors enemies and
// scales giants; changing the canvas transform per unit is much slower in browsers.
let ox=0,oy=0,sx=1,sy=1;
const mv=(x,y)=>ctx.moveTo(ox+sx*x,oy+sy*y),ln=(x,y)=>ctx.lineTo(ox+sx*x,oy+sy*y);
const circ=(x,y,r)=>{ctx.moveTo(ox+sx*x+r*sy,oy+sy*y);ctx.arc(ox+sx*x,oy+sy*y,r*sy,0,7)};
function place(x,y,t,team){const s=UT[t].sz||1;ox=x;oy=GY+10+y;sx=s*(team?-1:1);sy=s;ctx.lineWidth=2*s}
function unit(u){
 const d=UT[u.t],a=u.at,col=u.fl>0?'#f90':d.col,t=u.t;
 place(u.x,u.y,t,u.team);ctx.strokeStyle=col;ctx.fillStyle=col;
 if(t=='cat')return catapult(a);
 const sw=Math.sin(u.ph)*5*u.ma,b=-Math.abs(Math.sin(u.ph))*1.5*u.ma;
 let ang=.46,reach=11; // arm angle (rad) and length; attacks swing or thrust the arm
 if(t=='sword'||t=='giant')ang=.46-2*a;else if(t=='spear'){ang=.25;reach=11+7*Math.sin(Math.PI*a)}
 else if(t=='archer')ang=.1;else ang=.46-1.1*a;
 const hx=Math.cos(ang)*reach,hy=b-22+Math.sin(ang)*reach;
 ctx.beginPath();
 mv(-4+sw,0);ln(0,b-10);ln(4-sw,0);mv(0,b-10);ln(0,b-25);mv(0,b-22);ln(hx,hy);
 if(t=='sword'){const w=ang-1.4;mv(hx,hy);ln(hx+Math.cos(w)*13,hy+Math.sin(w)*13)}
 else if(t=='spear'){mv(hx-8,hy+3);ln(hx+17,hy-6)}
 else if(t=='archer'){mv(hx+2.9,hy-7.5);ctx.arc(ox+sx*hx,oy+sy*hy,8*sy,sx>0?-1.2:Math.PI+1.2,sx>0?1.2:Math.PI-1.2,sx<0);ln(hx-1-3*(1-a),hy);ln(hx+2.9,hy-7.5)}
 else if(t=='mage'||t=='monk'){mv(hx,hy+7);ln(hx+2,hy-11)}
 ctx.stroke();
 ctx.beginPath();circ(0,b-30,5);
 if(u.team)ctx.fill();else{ctx.fillStyle='#fff';ctx.fill();ctx.stroke()}
 if(t=='giant'){const w=ang-1.2;ctx.strokeStyle=u.fl>0?'#f90':'#6b4a2b';ctx.lineWidth=6;ctx.beginPath();mv(hx,hy);ln(hx+Math.cos(w)*15,hy+Math.sin(w)*15);ctx.stroke()}
 else if(t=='mage'||t=='monk'){ctx.fillStyle=t=='mage'?'#d4f':'#3c3';ctx.beginPath();circ(hx+2,hy-13,3.5+3*a);ctx.fill()}
}
function catapult(a){
 const ang=-2.5+1.5*a,ex=-2+Math.cos(ang)*20,ey=-20+Math.sin(ang)*20; // throwing arm: back when loaded, forward after a shot
 ctx.beginPath();mv(-16,-8);ln(16,-8);mv(-7,-8);ln(-2,-20);ln(3,-8);mv(-2,-20);ln(ex,ey);circ(-10,-4,4);circ(10,-4,4);ctx.stroke();
 if(a<.2){ctx.fillStyle='#555';ctx.beginPath();circ(ex,ey,3);ctx.fill()}
}
function corpse(c){
 ctx.globalAlpha=Math.min(1,c.k/.8)*.6;place(c.x,c.y,c.t,c.team);ctx.strokeStyle=UT[c.t].col;ctx.beginPath();
 if(c.t=='cat'){mv(-16,-3);ln(14,-1);mv(-4,-3);ln(9,-13)}
 else{mv(12,-1);ln(4,-3);ln(11,-6);mv(4,-3);ln(-12,-3);mv(-7,-3);ln(-3,-10);circ(-17,-3,4)}
 ctx.stroke();
}
function hpBars(){
 for(const u of G.u)if(u.hp<u.max&&u.x>cam-60&&u.x<cam+VW+60){
  const s=UT[u.t].sz||1,x=u.x-10*s,y=GY+10+u.y-(u.t=='cat'?36:44*s),w=20*s;
  ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(x,y,w,3);ctx.fillStyle=u.team?'#333':'#C30A14';ctx.fillRect(x,y,w*Math.max(0,u.hp/u.max),3)}
}
function projectiles(){
 ctx.strokeStyle='#5a3d1e';ctx.lineWidth=1.5;ctx.beginPath();
 for(const p of G.pr)if(p.k=='arrow'){
  const s=Math.min(1,p.t/p.T),x=p.x0+(p.x1-p.x0)*s,y=p.y0+(p.y1-p.y0)*s-p.arc*4*s*(1-s);
  let vx=p.x1-p.x0,vy=p.y1-p.y0-p.arc*4*(1-2*s);const l=Math.hypot(vx,vy)||1;vx/=l;vy/=l;
  ctx.moveTo(x-vx*10,y-vy*10);ctx.lineTo(x,y)}
 ctx.stroke();
 for(const p of G.pr)if(p.k!='arrow'){
  const s=Math.min(1,p.t/p.T),x=p.x0+(p.x1-p.x0)*s,y=p.y0+(p.y1-p.y0)*s-p.arc*4*s*(1-s);
  ctx.beginPath();
  if(p.k=='orb'){ctx.fillStyle='#b36bff';ctx.arc(x,y,4.5,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,1.8,0,7)}
  else{ctx.fillStyle='#5b4a3a';ctx.arc(x,y,4.5,0,7)}
  ctx.fill()}
}
function effects(){
 ctx.strokeStyle='#8a7766';ctx.lineWidth=2;
 for(const o of G.px){ctx.globalAlpha=o.k/.4;ctx.beginPath();ctx.arc(o.x,o.y,6+30*(1-o.k/.4),Math.PI,2*Math.PI);ctx.stroke()}
 ctx.font=FS.ft;ctx.textAlign='center';
 for(const f of G.ft){ctx.globalAlpha=Math.min(1,f.k*2);ctx.fillStyle=f.c;ctx.fillText(f.s,f.x,GY+10+f.y-50-(1-f.k)*30)}
 ctx.globalAlpha=1;
}
function minimap(){
 const k=MM.w/W;
 ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(MM.x,MM.y,MM.w,MM.h);ctx.strokeStyle='#999';ctx.lineWidth=1;ctx.strokeRect(MM.x,MM.y,MM.w,MM.h);
 ctx.fillStyle='#C30A14';for(const u of G.u)if(!u.team)ctx.fillRect(MM.x+u.x*k,MM.y+3,2,MM.h-6);
 ctx.fillStyle='#000';for(const u of G.u)if(u.team)ctx.fillRect(MM.x+u.x*k,MM.y+3,2,MM.h-6);
 ctx.strokeStyle='#C30A14';ctx.lineWidth=1.5;ctx.strokeRect(MM.x+cam*k,MM.y,VW*k,MM.h);
}
function wrap(s,w){const out=[];let line='';for(const word of s.split(' ')){const t=line?line+' '+word:word;if(line&&ctx.measureText(t).width>w){out.push(line);line=word}else line=t}out.push(line);return out}
function message(){
 const m=G.msg;if(!m)return;
 ctx.font=FS.msg;ctx.textAlign='center';
 if(!m.lines){m.lines=wrap(m.s,VW-100);m.w=0;for(const l of m.lines)m.w=Math.max(m.w,ctx.measureText(l).width)}
 const lh=Math.round(19*TS),h=m.lines.length*lh+12,y=MM.y+MM.h+12,bw=Math.min(VW-40,m.w+40);
 ctx.globalAlpha=Math.min(1,m.k*2);
 ctx.fillStyle='rgba(255,255,255,.94)';ctx.fillRect((VW-bw)/2,y,bw,h);ctx.fillStyle='#C30A14';ctx.fillRect((VW-bw)/2,y,5,h);
 ctx.fillStyle='#000';for(let i=0;i<m.lines.length;i++)ctx.fillText(m.lines[i],VW/2,y+6+lh*(i+.78));
 ctx.globalAlpha=1;
}
// big text right after the end of a level; the overlay with stats and buttons follows
function banner(){
 if(!G.over)return;
 const k=Math.min(1,(G.endT||0)/.35),f=Math.round((26+30*k)*Math.min(TS,1.6));
 ctx.globalAlpha=Math.min(1,k*1.5);ctx.font='bold '+f+'px sans-serif';ctx.textAlign='center';
 ctx.fillStyle='rgba(255,255,255,.75)';ctx.fillRect(0,VH/2-f*.9,VW,f*1.4);
 ctx.fillStyle=G.win?'#C30A14':'#333';ctx.fillText(G.win?'OVERWINNING!':'NEDERLAAG',VW/2,VH/2+f*.2);
 ctx.globalAlpha=1;
}
// DOM texts only change when their values change. #info is shown on the field when the top bar has no room for it
// (phones, or any width where it would be cut off), so level, wave and countdown are always fully visible.
function hud(){
 const n=isNarrow(),g=Math.floor(G.gold),k=Math.floor(G.kn),gi=income(),ki=kincome(),wt=Math.ceil(G.wt),nc=n!==HUD.n;
 if(g!==HUD.g||nc){HUD.g=g;$('gv').textContent=n?g+'g':'Goud '+g}
 if(gi!==HUD.gi||nc){HUD.gi=gi;$('gr').textContent=n?` +${gi.toFixed(1)}/s`:` (+${gi.toFixed(1)}/s)`}
 if(k!==HUD.k||nc){HUD.k=k;$('kv').textContent=n?k+'K':'Knowledge '+k}
 if(ki!==HUD.ki||nc){HUD.ki=ki;$('kr').textContent=n?` +${ki.toFixed(1)}/s`:` (+${ki.toFixed(1)}/s)`}
 if(wt!==HUD.wt||G.wave!==HUD.w||G.li!==HUD.li||nc||HUD.chk){HUD.wt=wt;HUD.w=G.wave;HUD.li=G.li;HUD.chk=0;
  const el=$('info');el.textContent=`Level ${G.li+1} | Golf ${G.wave} | volgende in ${wt}s`;HUD.short=`Level ${G.li+1} · golf ${G.wave} · ${wt}s`;
  HUD.onField=!(el.clientWidth>0&&el.scrollWidth<=el.clientWidth+1);el.style.visibility=HUD.onField?'hidden':''}
 HUD.n=n;
}
let last=performance.now(),uit=0;
function loop(n){
 const dt=Math.min(.05,Math.max(0,(n-last)/1000));last=n;
 if(!drag){
  if(keys.arrowleft||keys.a||(mx>=0&&mx<40))cam-=600*dt;
  if(keys.arrowright||keys.d||mx>VW-40)cam+=600*dt;
  if(camV){cam+=camV*dt;camV*=Math.exp(-5*dt);if(Math.abs(camV)<10)camV=0}
  clampCam();
 }
 const paused=OV.style.display=='block';
 if(G){if(!paused)for(let i=0;i<speed;i++)update(dt);if(G.over)G.endT=(G.endT||0)+dt;
  draw();if((uit+=dt)>.25){uit=0;if(!G.over)refresh()}}
 requestAnimationFrame(loop);
}
fit();start(0);showMenu();requestAnimationFrame(loop);
