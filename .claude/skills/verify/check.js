// Verify, step 1 and 2: static checks and browser checks. Exit code 1 when something fails.
// Usage: node .claude/skills/verify/check.js [--static] [--out=DIR]     (screenshots go to DIR, default a temp folder)
const fs=require('fs'),path=require('path'),os=require('os'),vm=require('vm'),http=require('http'),cp=require('child_process');
const ROOT=path.resolve(__dirname,'../../..'),arg=k=>(process.argv.find(a=>a.startsWith(k+'='))||'').slice(k.length+1);
const OUT=path.resolve(arg('--out')||fs.mkdtempSync(path.join(os.tmpdir(),'sticky-verify-')));fs.mkdirSync(OUT,{recursive:true});
let bad=0;const ok=(name,pass,info='')=>{if(!pass)bad++;console.log(`${pass?'ok  ':'FOUT'} ${name}${!pass&&info!==''?': '+info:''}`)};
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');

function statics(){
 const html=read('index.html'),scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
 for(const f of[...scripts,'sw.js','simlib.js','sim2.js']){let e='';try{new vm.Script(read(f),{filename:f})}catch(x){e=x.message}ok('syntax '+f,!e,e)}
 // everything the page loads must be in the offline cache, and everything in the cache must exist (else the install fails)
 const core=vm.runInNewContext(read('sw.js').match(/const CORE=(\[[\s\S]*?\]);/)[1]);
 const need=[...scripts,'index.html','manifest.webmanifest',...[...html.matchAll(/url\(([^)]+)\)/g)].map(m=>m[1]),...JSON.parse(read('manifest.webmanifest')).icons.map(i=>i.src)];
 const miss=[...new Set(need)].filter(f=>!core.includes(f)),gone=core.filter(f=>f!='./'&&!fs.existsSync(path.join(ROOT,f)));
 ok('sw.js CORE is compleet',!miss.length,miss.join(', '));ok('bestanden in CORE bestaan',!gone.length,gone.join(', '));
}

const TYPES={'.html':'text/html','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const serve=()=>new Promise(res=>{const s=http.createServer((q,r)=>{
 let f=decodeURIComponent(q.url.split('?')[0]);if(f=='/')f='/index.html';f=path.join(ROOT,f);
 if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
 s.listen(0,'127.0.0.1',()=>res(s))});
function playwright(){
 try{return require('playwright')}catch(e){}
 try{return require(path.join(cp.execSync('npm root -g',{encoding:'utf8'}).trim(),'playwright'))}catch(e){}
 console.error('Playwright ontbreekt. Installeer het buiten de repo (zie SKILL.md).');process.exit(2)}
const SCREENS=[
 ['desktop',{viewport:{width:1280,height:800}}],
 ['telefoon',{viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true}],
 ['liggend',{viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true}]];

async function browser(){
 const {chromium}=playwright(),srv=await serve(),url=`http://127.0.0.1:${srv.address().port}/`;
 const b=await chromium.launch().catch(()=>chromium.launch({channel:'chrome'}));
 try{
 for(const [name,opt] of SCREENS){
  const c=await b.newContext(opt),p=await c.newPage(),errs=[];
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()=='error')errs.push(m.text())});
  const T=(s,...a)=>ok(name+' · '+s,...a),shot=n=>p.screenshot({path:path.join(OUT,`${name}-${n}.png`)});
  const press=s=>opt.hasTouch?p.tap(s):p.click(s),tab=async k=>{if(await p.isVisible('#t-'+k))await press('#t-'+k)};
  await p.goto(url);await p.evaluate(()=>document.fonts.ready);await shot('1-menu');
  // play the start of level 1 through the real buttons
  await p.evaluate(()=>{save.coach={gold:1,know:1,rain:1,hold:1}}); // the explanations have a check of their own
  await press('#ov .row button[onclick="go(0)"]');T('level 1 start',await p.evaluate(()=>G.li===0&&OV.style.display=='none'));
  await tab('buy');await press('#u-sword');T('unit kopen',await p.evaluate(()=>army()===1&&G.gold<100));
  await p.evaluate(()=>{G.gold=5000;G.kn=500;refresh()});
  await tab('bld');await press('#b-market');T('gebouw kopen',await p.evaluate(()=>G.b.market===1));
  await tab('res');await press('#r-eco');T('onderzoek',await p.evaluate(()=>!!G.r.eco));
  await tab('grp');await press('#mh-all');T('alles op Hold',await p.evaluate(()=>Object.values(G.mode).every(m=>m=='hold')));
  await press('#pz');const t0=await p.evaluate(()=>G.t);await p.waitForTimeout(300);T('pauze zet het spel stil',await p.evaluate(t=>PZ&&G.t===t,t0));
  await press('#pmenu .main');T('Verder vanaf pauze',await p.waitForFunction(t=>G.t>t,t0).then(()=>p.evaluate(()=>!PZ&&G.b.market===1&&army()===1&&$('pmenu').hidden)));await press('#pz');
  await shot('6-pauze');await press('#again');T('opnieuw beginnen vanaf pauze',await p.evaluate(()=>!PZ&&G.li===0&&G.t<1&&G.b.market===0&&army()===0&&$('pmenu').hidden));await press('#pz');
  await press('#pz');await p.waitForTimeout(300);T('spel loopt weer',await p.evaluate(()=>!PZ&&G.t>.2));
  // layout, measured in the middle of a busy fight
  await p.evaluate(()=>{pause(true);start(8);G.gold=12345;for(let i=0;i<12;i++){spawn(0,PU[i%PU.length]);spawn(1,T4[i%4])}for(let i=0;i<160&&!G.over;i++)update(.05);pause(true);refresh()});
  await tab('buy');await p.waitForTimeout(200);await shot('2-gevecht');
  const m=await p.evaluate(()=>{const r=cv.getBoundingClientRect(),dpr=Math.min(3,devicePixelRatio);
   const small=[...document.querySelectorAll('#wrap button')].filter(e=>e.offsetParent).map(e=>[e.id||e.textContent,e.getBoundingClientRect()]).filter(([,q])=>q.width<40||q.height<44).map(([n,q])=>`${n} ${Math.round(q.width)}x${Math.round(q.height)}`);
   return{over:document.documentElement.scrollWidth-innerWidth,sharp:Math.abs(cv.width-r.width*dpr),in:r.top>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1,small}});
  T('geen horizontale scrollbalk',m.over<=0,m.over+' px te breed');T('canvas is scherp',m.sharp<=dprSlack(opt),m.sharp);T('speelveld in beeld',m.in);
  if(opt.hasTouch)T('knoppen groot genoeg (40x44)',!m.small.length,m.small.join(', '));
  // every level (and Eindeloos): 90 s of play with an army, drawn as well; nothing may turn into NaN
  const nan=await p.evaluate(()=>{const out=[];for(let i=0;i<=LEVELS.length;i++){start(i);G.gold=2000;for(const t of PU)spawn(0,t);
   for(let k=0;k<1800&&!G.over;k++){update(.05);if(k%100==0){cam=k%1400;draw()}}
   if(![G.gold,G.kn,G.pb,G.eb,...G.u.flatMap(u=>[u.x,u.hp])].every(Number.isFinite))out.push(i+1)}return out});
  T('alle levels draaien zonder NaN',!nan.length,'level '+nan.join(', '));
  // the level text on the field (phones) must not run into the minimap, also late in a level with big numbers
  const hits=await p.evaluate(()=>{const out=[];for(let i=0;i<=LEVELS.length;i++){start(i);G.wave=48;HUD.chk=1;draw();draw();if(!HUD.onField)continue;
   if(infoLines().some(l=>VW-10-ctx.measureText(l).width<MM.x+MM.w+6))out.push(i<LEVELS.length?i+1:'Eindeloos')}return out});
  T('leveltekst vrij van de minimap',!hits.length,'level '+hits.join(', '));
  // Endless: a new record survives leaving through the menu and a reload, a shorter game never lowers it
  await p.evaluate(()=>{save.endless=3;store();start(LEVELS.length);G.wave=0;for(let i=0;i<3;i++)wave()});
  const e1=await p.evaluate(()=>[!!G.rec,save.endless]);
  const e2=await p.evaluate(()=>{for(let i=0;i<4;i++)wave();const o=[!!G.rec,loadSave().endless];showMenu();o.push($('ovin').textContent.includes('record wave 7'));$('ov').style.display='none';
   end(false);showEnd(false,0);o.push($('ovin').textContent.includes('New record!'));start(LEVELS.length);wave();o.push(loadSave().endless);end(false);showEnd(false,0);o.push($('ovin').textContent.includes('Your record is wave 7'));$('ov').style.display='none';delete save.endless;store();return o});
  T('record van Eindeloos blijft bewaard',e1+''=='false,3'&&e2+''=='true,7,true,true,7,true',e1+' / '+e2);
  // clock and goals on the field: fits, and says the same as the rule that gives the star
  const strip=await p.evaluate(()=>{const bad=[];for(let i=0;i<LEVELS.length;i++)for(const x of[0,1]){start(i);for(const [k,v] of LEVELS[i].goals){
    if(x)Object.assign(G,{t:900,lost:99,cn:99,miss:9,hitT:100,pb:100,bought:{sword:1}}),G.b.tower=4;
    if(k!='rush'&&(LIVE[k](v)[0]>0)!==!!GOAL[k][1](v))bad.push(i+1+' '+k);if(k=='rush'&&x&&LIVE[k](v)[0]>0)bad.push('rush')}
    draw();if(HUD.gw>VW-20)bad.push(i+1+' te breed')}return bad});
  T('klok en sterdoelen in beeld',!strip.length,strip.join(', '));
  // a slanted swipe keeps moving the camera and a fast flick does not shoot away
  if(opt.hasTouch){await p.evaluate(()=>{start(0);pause(true);cam=600;camV=0});const cd=await c.newCDPSession(p),r=await p.evaluate(()=>{const q=cv.getBoundingClientRect();return[q.left+q.width*.7,q.top+q.height*.5,q.width]});
   const swipe=async(dx,dy,n)=>{await p.evaluate(()=>{cam=600;camV=0});await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r[0],y:r[1]}]});
    for(let i=1;i<=n;i++){await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r[0]+dx*i/n,y:r[1]+dy*i/n}]});await p.waitForTimeout(10)}
    await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(900);return p.evaluate(()=>cam)};
   const want=600+100*await p.evaluate(()=>VW)/r[2],a=await swipe(-100,100,12),f=await swipe(-100,0,5);
   T('schuin vegen scrolt door',a>=want-5,`${Math.round(a)} van ${Math.round(want)}`);T('snelle veeg schiet niet door',f>=want-5&&f<=want+260,Math.round(f-want));await p.evaluate(()=>pause(false))}
  // a turned phone keeps space free next to its camera: the buttons keep their width and their text fits
  if(name=='liggend'){await p.evaluate(()=>{const e=document.createElement('style');e.id='notch';e.textContent='#wrap{padding-left:59px!important;padding-right:59px!important;padding-bottom:21px!important}';document.head.append(e);start(8);pause(true);for(const k in RES)G.r[k]=1;ui();fit()});
   const krap=await p.evaluate(()=>{const bad=[];for(const t of['buy','grp','bld','res']){tab(t);if($('p-'+t).clientWidth<195)bad.push(t+' te smal');for(const b of $('p-'+t).querySelectorAll('button'))if(b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)bad.push(b.textContent)}const q=$('stage').getBoundingClientRect();if(q.bottom>innerHeight-20)bad.push('veld valt weg');if(q.width/q.height<1.4)bad.push('veld te smal');return bad});
   T('gekantelde telefoon met camera-uitsparing',!krap.length,krap.join(', '));await shot('8-gekanteld');await p.evaluate(()=>{$('notch').remove();tab('buy');fit();pause(false)})}
  // tapping fast: no zoom from a button that is still too expensive, and no lost taps on one that works
  if(opt.hasTouch){await p.evaluate(()=>{start(0);PZ=true;G.gold=0;refresh();tab('buy');window.TE=[];addEventListener('touchend',e=>TE.push(e.defaultPrevented))});
   const q=await p.evaluate(()=>{const r=$('u-sword').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});for(let i=0;i<4;i++)await p.touchscreen.tap(...q);
   const uit=await p.evaluate(()=>TE.slice(1).every(Boolean)&&TE.length==4&&army()==0&&visualViewport.scale==1);
   await p.evaluate(()=>{G.gold=1000;refresh()});for(let i=0;i<5;i++)await p.touchscreen.tap(...q);
   T('snel tikken zoomt niet in',uit);T('snel kopen mist geen tik',await p.evaluate(()=>army()==5),await p.evaluate(()=>army()));await p.evaluate(()=>{PZ=false})}
  // phones: only the open list scrolls, the page never does, and the last button of every list scrolls clear of a navigation bar (48 px) over the page
  if(opt.hasTouch){const vast=await p.evaluate(()=>{const bad=[],d=document.scrollingElement;start(8);pause(true);for(const k in RES)G.r[k]=1;ui();
    for(const t of['buy','grp','bld','res']){tab(t);const e=$('p-'+t),y=cv.getBoundingClientRect().top;scrollTo(0,500);if(d.scrollTop||cv.getBoundingClientRect().top!=y)bad.push(t+': pagina schuift');
     e.scrollTop=1e4;const q=[...e.querySelectorAll('button')].pop().getBoundingClientRect();if(q.bottom>innerHeight-56)bad.push(t+': laatste knop onbereikbaar');e.scrollTop=0}
    tab('buy');pause(false);return bad});T('alleen de lijst scrolt',!vast.length,vast.join(', '))}
  // counters: the announced wave comes, a rider breaks through the front line, and a shield stops arrows
  T('aangekondigde golf klopt',await p.evaluate(()=>{for(let i=0;i<30;i++){start(5);const nx=G.nx;wave();const c=G.sq.filter(s=>s.t==nx).length;if(c<Math.ceil(G.sq.length*.5)||G.nx==nx)return false}return true}));
  // every level after the first introduces one unit: a card with a demo fight, once, and the unit is out of sight before that
  const intro=await p.evaluate(()=>{const bad=[];save.done=9;save.met={};
   for(let i=1;i<7;i++){const t=PU.find(t=>UT[t].lv==i);start(i-1);if($('u-'+t))bad.push(t+' al te zien in level '+i);
    go(i);if(!DEMO||DEMO.t!=t||!$('demo')){bad.push('geen kaart voor '+t);continue}
    const real=G;let won=0;for(let k=0;k<900&&!won;k++){demoStep(.03);if(DEMO.g.done>0)won=DEMO.g.u.some(u=>!u.team)?1:-1;if(G!==real)bad.push('demo raakt het spel')}drawDemo();
    if(won!=1&&t!='monk')bad.push('demo van '+t+' loopt slecht af');
    ready();if(locked(t))bad.push(t+' niet te koop in zijn eigen level');go(i);if(DEMO)bad.push('kaart van '+t+' komt twee keer')}
   showMenu();$('ov').style.display='none';return bad});
  T('introductie van nieuwe units',!intro.length,intro.join(', '));
  T('ruiter breekt door naar een Mage',await p.evaluate(()=>{start(5);const put=(m,t,x)=>{spawn(m,t,9);const u=G.u[G.u.length-1];u.x=x;return u};const r=put(0,'rider',1000);put(1,'shield',1060);const g=put(1,'mage',1130),h=g.hp;for(let i=0;i<60;i++)act(r,.05);return g.hp<h}));
  // Hold: ranks from back to front, everybody helps when an enemy comes near, and goes back afterwards
  const form=await p.evaluate(()=>{const bad=[];start(7);setMode('all','hold');G.wt=1e4;G.eb=1e9;
   for(const t of['archer','sword','monk','mage','shield','rider','spear'])spawn(0,t,3);
   const run=n=>{for(let i=0;i<n;i++)update(.05)},x=t=>G.u.find(u=>!u.team&&u.t==t).x,rows=()=>x('monk')<x('mage')&&x('mage')<x('archer')&&x('archer')<x('rider')&&x('rider')<Math.min(x('sword'),x('shield'),x('spear'));
   run(300);if(!rows())bad.push('volgorde klopt niet');const old=x('sword');
   spawn(1,'sword',30);const e=G.u[G.u.length-1];e.x=HOLD+500;run(5);if(Math.abs(x('sword')-old)>12)bad.push('valt te vroeg aan');
   e.x=HOLD+185;const hp=e.hp;run(45);if(x('sword')<old+30&&e.x>old+60)bad.push('valt niet aan');if(!(e.hp<hp))bad.push('raakt de vijand niet');
   if(x('archer')>Math.max(x('sword'),x('shield'),x('spear'))||x('monk')>x('archer'))bad.push('schutters lopen voorop');
   e.hp=0;run(200);if(!rows()||Math.abs(x('sword')-old)>12)bad.push('gaat niet terug');return bad});
  T('opstelling bij Hold',!form.length,form.join(', '));
  // first game: every explanation once, the game stands still, the card and the frame are in view, and the frame fits what it explains
  const uitleg=await p.evaluate(async()=>{const bad=[],old=[save.done,save.coach],wait=ms=>new Promise(r=>setTimeout(r,ms));save.done=0;save.coach={};start(0);const seenK=[];
   for(const c of COACH){G.t=1;if(c[0]=='rain')G.ab=0;if(c[0]=='hold')G.wave=1;for(let i=0;i<20&&!coach;i++)await wait(30);if(!coach||coach[0]!=c[0]){bad.push('geen '+c[0]);continue}
    const t=G.t;await wait(120);if(G.t!=t)bad.push(c[0]+': spel loopt door');coachOk();if(!coach)bad.push(c[0]+': te snel weg');
    const k=$('ccard').getBoundingClientRect(),h=$('chole').getBoundingClientRect();if(k.left<0||k.top<0||k.right>innerWidth||k.bottom>innerHeight)bad.push(c[0]+': kaart buiten beeld');if(h.right<20||h.bottom<20||h.top>innerHeight)bad.push(c[0]+': kader buiten beeld');
    if(!(k.top>=h.bottom-2||k.bottom<=h.top+2))bad.push(c[0]+': kaart over het kader');await wait(300);$('cok').click();if(coach)bad.push(c[0]+': blijft staan');seenK.push(c[0])}
   start(0);G.t=1;G.ab=0;G.wave=1;await wait(150);if(coach)bad.push('komt terug');save.done=1;save.coach={};start(0);G.t=1;await wait(150);if(coach)bad.push('ook voor wie al won');[save.done,save.coach]=old;return bad});
  T('uitleg in het eerste potje',!uitleg.length,uitleg.join(', '));
  T('elke knop zegt wat hij doet',await p.evaluate(()=>{start(8);G.r.eco=G.r.mil=1;ui();return[...document.querySelectorAll('#buy button,#bld button,#res button')].every(b=>b.querySelector('small')?.textContent.length>5&&b.firstElementChild.textContent.length>3)}));
  T('Pijlenregen legt zichzelf uit',await p.evaluate(t=>{start(0);G.ab=0;refresh();const b=$('ab');return b.classList.contains('rdy')&&b.textContent.includes('Q')==!t&&COACH.find(x=>x[0]=='rain')[4]().includes('press Q')==!t&&b.scrollWidth<=b.clientWidth+1},!!opt.hasTouch));
  // a rider who has killed his prey turns back to the fight, and only goes for the base when nobody is near
  T('ruiter keert om na zijn prooi',await p.evaluate(()=>{start(5);G.wt=1e5;G.sq=[];const put=(m,t,x,h)=>{spawn(m,t,h);const u=G.u[G.u.length-1];u.x=x;return u};setMode('all','hold');const s=put(0,'sword',290,90),r=put(1,'rider',150,30);for(let i=0;i<40;i++)act(r,.05);const om=r.x>200&&G.pb==1000;G.u=[r];r.x=130;for(let i=0;i<60;i++)act(r,.05);return om&&G.pb<1000}));
  // towers: an archer on top, and the reach shows after building and after a tap
  T('bereik van de torens',await p.evaluate(()=>{start(1);G.wt=1e5;G.gold=900;buyB('tower');if(!G.reach||G.reach.team!=0)return false;draw();for(let i=0;i<100;i++)update(.05);if(G.reach)return false;cam=0;tapField({x:PB+90,y:GY-40});const a=G.reach&&G.reach.team===0;cam=W-VW;tapField({x:etx(0)-cam,y:GY-40});draw();const b=G.reach.team===1;G.reach=null;tapField({x:300,y:GY-40});return a&&b&&!G.reach}));
  // research: the next step takes the place of the one before, and a double tap does not buy both
  const res=await p.evaluate(async()=>{const bad=[],ids=()=>[...$('res').children].map(b=>b.id.slice(2));start(8);ui();const a=ids();if(a.includes('eco2')||a.includes('mil2'))bad.push('te vroeg');
   G.kn=1000;refresh();$('r-eco').click();const e=$('r-eco2');if(!e||$('r-eco')||ids().indexOf('eco2')!=a.indexOf('eco'))bad.push('Economy II niet op de plek');e&&e.click();if(G.r.eco2)bad.push('dubbele tik koopt door');
   await new Promise(r=>setTimeout(r,550));$('r-eco2').click();if(!G.r.eco2||!$('r-eco2').textContent.includes('✓'))bad.push('Economy II niet te koop');
   $('r-mil').click();if(ids().indexOf('mil2')!=a.indexOf('mil')||$('r-mil')||armor()!=1.2||milM()!=1)bad.push('Military II niet op de plek');if(ids().length!=a.length)bad.push('aantal knoppen');return bad});
  T('onderzoek op een plek',!res.length,res.join(', '));
  // difficulty: a game keeps the one it started with, the menu sets the one for the next game
  const moeil=await p.evaluate(()=>{const bad=[],old=JSON.stringify(save),hp=()=>{spawn(1,'sword');return G.u.pop().max},txt=()=>$('ovin').innerText,play=(from,to)=>{save.ach={};save.done=9;save.goals={};save.dw={};save.diff=from;start(2);G.wt=1e5;update(.05);const h=hp();showMenu();if(/stays on/.test(txt()))bad.push('melding zonder wissel');
    $('ovin').querySelectorAll('.dif button')[to].click();if(save.diff!=to||!txt().includes('stays on '+DIFF[from].n))bad.push('menu zegt het niet');if(hp()!=h)bad.push('vijanden veranderen mee');$('ov').style.display='none';G.eb=0;update(.05);showEnd(true,1);return h};
   const h0=play(0,2);if(save.dw[2]||save.ach.caveman||/Extreme/.test(txt()))bad.push('Normal telt als Extreme');
   const h2=play(2,0);if(save.dw[2]!=2||!save.ach.caveman||!/Extreme/.test(txt()))bad.push('Extreme telt niet');if(Math.abs(h2/h0-1.55)>.01)bad.push('Extreme is niet zwaarder');
   save.diff=0;start(2);setDiff(2);if(G.diff!=2||/stays on/.test(txt()))bad.push('nog niet begonnen potje volgt niet');start(2);if(dif().n!='Extreme')bad.push('volgend potje volgt niet');
   save=JSON.parse(old);store();start(0);return bad});
  T('potje houdt zijn moeilijkheid',!moeil.length,moeil.join(', '));
  await p.evaluate(()=>{save.diff=0;start(0);G.t=60;setDiff(2);const e=document.querySelector('.dif');e.scrollIntoView({block:'center'})});await shot('14-moeilijkheid');
  T('moeilijkheid past in beeld',await p.evaluate(()=>$('ovin').scrollWidth<=$('ovin').clientWidth+1));await p.evaluate(()=>{save.diff=0;store();start(0)});
  // achievements: each one can be earned in its own way, not in the wrong way, and it is kept
  const prijs=await p.evaluate(()=>{const bad=[],old=JSON.stringify(save);const win=(li,f=()=>{},d=0)=>{save.ach={};save.done=0;save.goals={};save.dw={};save.diff=d;start(li);G.wt=1e5;f();G.eb=0;if(G.L.survive)G.t=G.L.survive;update(.05);return Object.keys(save.ach)};
   const want=(id,has,l)=>{if(l.includes(id)!=has)bad.push((has?'niet ':'onterecht ')+id)},many=n=>()=>{for(let i=0;i<n;i++)spawn(0,'sword')};
   want('baby',true,win(0));want('full',true,win(1,many(50)));want('full',false,win(1,many(49)));want('stone',true,win(3));want('stone',false,win(2));want('stone',false,win(3,()=>{G.r.eco=1}));
   want('nomad',true,win(3));want('nomad',false,win(3,()=>{G.b.tower=1}));want('small',true,win(4,many(15)));want('small',false,win(4,()=>{many(16)();update(.05);G.u=G.u.slice(0,3)}));
   want('pony',true,win(5,()=>{G.gold=900;buyU('sword');buyU('sword')}));want('pony',false,win(5,()=>{G.gold=900;buyU('sword');buyU('archer')}));want('dry',true,win(6));want('dry',false,win(6,()=>{G.ab=0;cast()}));
   want('hard',true,win(8,undefined,1));want('hard',false,win(8));want('caveman',true,win(2,undefined,2));want('caveman',false,win(2,undefined,1));want('close',true,win(1,()=>{G.pb=200}));want('close',false,win(1,()=>{G.pb=300}));
   save.ach={};start(5);G.wt=1e5;cam=500;for(let i=0;i<8;i++){spawn(1,'archer');Object.assign(G.u[G.u.length-1],{x:700,hp:5})}G.ab=0;cast();want('rain',true,Object.keys(save.ach));for(let i=0;i<10;i++)spawn(0,'monk');G.miss=5;update(.05);want('monks',true,Object.keys(save.ach));want('matador',true,Object.keys(save.ach));
   if(JSON.parse(localStorage.getItem(SKEY)).ach.monks!=1)bad.push('niet bewaard');save.ach={};start(SURV_LI);G.wave=25;update(.05);want('stubborn',true,Object.keys(save.ach));
   save.ach={};start(DAILY_LI);G.eb=0;update(.05);if(['stone','nomad','small'].some(k=>save.ach[k]))bad.push('telt in de daily');
   save.ach={};save.done=9;for(let i=0;i<LEVELS.length;i++)save.goals[i]=7;showMenu();want('stars',true,Object.keys(save.ach));showAch();const t=$('ovin').innerText;if(t.includes('Caveman')||!t.includes('Older than'))bad.push('verklapt verborgen');if($('ovin').scrollWidth>$('ovin').clientWidth+1)bad.push('te breed');
   save.ach={};start(5);ach('rain');ach('baby');showEnd(false,0);achCard();const e=$('ovin').innerText;if(!e.includes('Beat 8 enemies')||!e.includes('Win your first level'))bad.push('einde legt niet uit');
   save.ach.caveman=1;showAch();if(!$('ovin').innerText.includes('Caveman'))bad.push('toont niet wat je hebt');if(!achText().includes(LINK))bad.push('geen link');
   start(SURV_LI);G.msg=null;spawn(1,'king');if(/break the base/.test(G.msg.s))bad.push('koning: verkeerde melding');start(8);G.msg=null;spawn(1,'king');if(!/break the base/.test(G.msg.s))bad.push('koning: melding weg');
   save=JSON.parse(old);store();$('ov').style.display='none';return bad});
  T('achievements',!prijs.length,prijs.join(', '));
  // the king: the slam hits who stays, misses who runs, and a stuck club means double damage
  const king=await p.evaluate(()=>{const bad=[],game=hold=>{start(8);G.wt=1e4;G.st=1e4;G.eb=G.ebMax=1e9;G.t=60;G.sq=[];G.L={...G.L,siege:null,boss:null};for(let i=0;i<8;i++)spawn(0,'sword',9);G.u.forEach(u=>u.x=900+u.y);
    spawn(1,'king',50);const k=G.u[G.u.length-1];k.x=980;let n=0;while(!(k.sl>0)&&n++<400)update(.05);if(!G.slam)bad.push('geen klap');setMode('all',hold?'hold':'attack');draw();
    const hp=()=>G.u.filter(u=>!u.team).reduce((a,u)=>a+u.hp,0),a=hp();n=0;while(G.slam&&n++<100)update(.05);return{k,lost:a-hp()}};
   let g=game(false);if(g.lost<600)bad.push('raakt niet');if(g.k.st>2||G.miss)bad.push('telt als mis');
   g=game(true);if(g.lost>200)bad.push('wegrennen helpt niet');if(!(g.k.st>3)||G.miss!=1)bad.push('knots zit niet vast');
   const h=g.k.hp;hit(g.k,10);if(h-g.k.hp!=20)bad.push('geen dubbele schade');draw();if($('flee').hidden)bad.push('geen knop');flee();if(G.mode.sword!='attack')bad.push('knop werkt niet');return bad});
  T('klap van de Reuzenkoning',!king.length,king.join(', '));
  // Night: camps sleep until somebody comes near or hits them, one camp at a time, and you do not see them beyond your own men
  const nacht=await p.evaluate(()=>{const bad=[],put=(t,x)=>{spawn(0,t,9);const u=G.u[G.u.length-1];u.x=x;return u},zz=id=>G.u.filter(u=>u.zz==id).length,run=n=>{for(let i=0;i<n;i++)update(.05)};
   const go9=()=>{start(9);G.wt=1e5;setMode('all','hold')},n=LEVELS[9].camps.n,first=()=>Math.min(...G.u.filter(u=>u.zz==1).map(u=>u.x));
   go9();const x0=G.u.map(u=>u.x)+'';run(100);if(G.u.map(u=>u.x)+''!=x0||zz(1)!=n||zz(2)!=n||zz(3)!=n)bad.push('kampen slapen niet');if(sight()>first())bad.push('kamp meteen te zien');
   const s=put('sword',first()-WAKE-20);update(.01);if(!zz(1))bad.push('te vroeg wakker');if(sight()<first())bad.push('verkenner ziet niets');cam=s.x-200;draw();
   s.x+=40;run(1);if(zz(1)||zz(2)!=n||G.woke!=1)bad.push('kamp 1 wordt niet apart wakker');const a=first=>G.u.find(u=>u.team&&!u.zz).x,b=a();s.hp=0;run(20);if(!(a()<b))bad.push('wakker kamp komt niet');
   go9();hit(G.u.find(u=>u.zz==2),1);if(zz(2)||zz(1)!=n)bad.push('pijl maakt niet wakker');const p1=(start(9),G.u[0].x);if(Array.from({length:5},()=>(start(9),G.u[0].x)).every(x=>x==p1))bad.push('altijd dezelfde plek');return bad});
  T('nacht: slapende kampen',!nacht.length,nacht.join(', '));await p.evaluate(()=>{start(9);setMode('all','hold');const x=Math.min(...G.u.filter(u=>u.zz==1).map(u=>u.x));for(let i=0;i<5;i++){spawn(0,i%2?'archer':'sword');G.u[G.u.length-1].x=x-WAKE-15-i*22}for(let i=0;i<9;i++){G.t+=.1}G.msg=null;G.t=.9;pause(false);coach=1;cam=x-VW*.55;clampCam()});await p.waitForTimeout(150);await shot('9-nacht');await p.evaluate(()=>{coach=null});
  // Two crowns: the brother comes after the first king, once, and there is never more than one club in the air
  const broer=await p.evaluate(()=>{const bad=[],kings=()=>G.u.filter(u=>u.t=='king').length,st=()=>{start(10);G.wt=1e5;G.pb=G.pbMax=1e9};
   st();G.eb=G.ebMax*.55;update(.05);if(kings()!=1)bad.push('eerste komt niet');update(.05);if(kings()!=1)bad.push('broer meteen');G.eb=G.ebMax*.29;update(.05);update(.05);if(kings()!=2)bad.push('broer komt niet onder 30%');
   st();G.t=LEVELS[10].boss.t;update(.05);G.t+=LEVELS[10].boss2.dt+1;update(.05);G.t+=500;update(.05);if(kings()!=2)bad.push('broer komt niet op tijd');
   for(let i=0;i<10;i++){spawn(0,'shield',99);G.u[G.u.length-1].x=1500}const ks=G.u.filter(u=>u.t=='king');ks.forEach((k,i)=>{k.x=1540+i*20;k.hp=k.max=1e6});G.sq=[];const did=new Set();
   for(let i=0;i<900;i++){update(.05);const up=ks.filter(k=>k.sl>0);if(up.length>1||up.length&&(!G.slam||G.slam.u!=up[0])){bad.push('twee knotsen tegelijk');break}up.forEach(k=>did.add(k))}if(did.size!=2)bad.push('een koning slaat nooit');return bad});
  T('twee koningen',!broer.length,broer.join(', '));
  // who had won everything before there were more levels keeps Endless and can go on with level 10
  T('oude save: Endless open en level 10 speelbaar',await p.evaluate(()=>{const d=save.done;save.done=9;showMenu();const b=[...document.querySelectorAll('#ovin .row button')],f=n=>b.find(x=>x.getAttribute('onclick')==`go(${n})`),r=!f(LEVELS.length).disabled&&!f(9).disabled&&f(10).disabled;start(LEVELS.length);const e=G.L.endless&&elv()==9;save.done=d;$('ov').style.display='none';return r&&e}));
  // the rival: spends only what he has, saves up and marches, comes home, and his buildings can be broken for good
  const rivaal=await p.evaluate(()=>{const bad=[],put=(m,t,x,h=9)=>{spawn(m,t,h);const u=G.u[G.u.length-1];u.x=x;return u},run=n=>{for(let i=0;i<n&&!G.over;i++)update(.05)};
   start(11);G.pb=G.pbMax=1e9;let min=1e9,big=0,march=0,t0=0;for(let i=0;i<4000;i++){update(.05);min=Math.min(min,G.R.gold);big=Math.max(big,G.R.b.length);if(G.wave&&!march){march=G.u.filter(u=>u.go).length;t0=G.t}if(G.wave==1)for(const u of G.u)if(u.go)u.hp=0}
   if(min<0)bad.push('koopt op de pof');if(big<5||G.etcd.length<3)bad.push('kamp groeit niet');if(march<7)bad.push('valt niet met een groep aan');if(t0<60)bad.push('valt te vroeg aan');if(G.wave<2)bad.push('valt maar een keer aan');if(rArmy()>CAP)bad.push('te veel units');if(![G.R.gold,...G.u.map(u=>u.x)].every(Number.isFinite))bad.push('NaN');
   const quiet=()=>{start(11);G.R.think=1e9;G.R.gold=0;G.ab=99};
   quiet();const h=put(1,'sword',EB-600);run(300);if(Math.abs(h.x-mirror(line(1)))>30)bad.push('gaat niet naar huis: '+Math.round(h.x));
   quiet();G.R.gold=1e4;rivalBuild('market');rivalBuild('barracks');const inc=rIncome(),w=G.R.b[1];G.R.gold=0;G.etcd=[];cam=W-VW;draw();for(let i=0;i<8;i++)put(0,'sword',w.x-300,50);G.gold=0;const g=G.gold;for(let i=0;i<1500&&G.R.b.length>1;i++)update(.05);if(G.R.b.length>1||rIncome()>=inc&&G.R.b.every(b=>b.k!='market')||!Object.keys(G.R.ruin).length)bad.push('gebouw gaat niet stuk');draw();
   quiet();G.R.gold=1e4;rivalBuild('market');G.etcd=[];const d=put(1,'sword',mirror(line(1)),50),d0=d.x,a=put(0,'archer',G.R.b[0].x-160,50);G.u.forEach(u=>u.cd=0);run(100);if(d.x>d0-30)bad.push('verdedigt zijn kamp niet');
   // your side: Hold stands outside the edge of the camp, a broken building costs you its income, and half price builds it again
   quiet();setMode('all','hold');const s=put(0,'sword',200,50),l0=line(0);G.gold=1e5;for(let i=0;i<4;i++)buyB('market');buyB('tower');buyB('library');run(300);const edge=Math.max(...G.own.map(b=>b.x),ptx(0));
   if(line(0)<=l0||s.x<edge+30)bad.push('Hold staat niet buiten het kamp');if(new Set(usedSlots(0)).size!=6)bad.push('gebouwen op dezelfde plek');cam=0;draw();
   const m=G.own.find(b=>b.k=='market'),i0=income(),c0=bcost('market');G.R.think=1e9;G.u=[];const v=put(1,'sword',m.x+200,50);v.go=1;for(let i=0;i<3000&&G.own.length==5;i++)update(.05);
   if(G.own.length!=4||G.razed!=1)bad.push('jouw gebouw gaat niet stuk');const k=Object.keys(G.ruin)[0];G.u=[];if(k=='market'&&!(income()<i0&&bcost('market')<c0*.5))bad.push('herbouwen is niet goedkoper');const n=G.b[k];G.gold=1e5;buyB(k);if(G.b[k]!=n+1||G.ruin[k]||G.own.length!=5)bad.push('herbouwen werkt niet');
   start(3);const t=put(0,'sword',200,50);setMode('all','hold');G.gold=1e5;G.wt=1e5;for(let i=0;i<4;i++)buyB('barracks');if(line(0)!=HOLD||G.own.length)bad.push('andere levels veranderen');
   // he looks at your army before he builds, and his Arrow Rain gives a second of warning and hits only who stands under it
   const early=big=>{start(11);G.gold=1e5;setMode('all','hold');if(big)for(let i=0;i<20;i++)buyU('sword');for(let i=0;i<200;i++)update(.05);return[worth(1),G.R.b.length]},e0=early(0),e1=early(1);if(e1[0]<e0[0]*1.3||e1[1]>=e0[1])bad.push('kijkt niet naar je leger: '+[e0,e1].join(' / '));
   quiet();for(let i=0;i<12;i++)put(0,'sword',900+i,9);const far=put(0,'sword',1500,9),h1=G.u[0].hp,h2=far.hp;setMode('all','hold');G.R.ab=0;for(let i=0;i<3&&!G.R.rain;i++)update(.01);if(!G.R.rain||G.u[0].hp!=h1)bad.push('pijlen zonder waarschuwing');draw();for(let i=0;i<30;i++)rivalRain(.05);if(!(G.u[0].hp<h1)||far.hp!=h2)bad.push('pijlen raken verkeerd');
   start(8);if(G.R)bad.push('rivaal in een ander level');return bad});
  T('rivaal speelt mee',!rivaal.length,rivaal.join(', '));
  await p.evaluate(()=>{start(11);G.pb=G.pbMax=1e9;setMode('all','hold');G.gold=9000;for(const k of['market','market','barracks','tower','library','range','market'])buyB(k);for(let i=0;i<9;i++)buyU(['sword','archer'][i%2]);while(G.t<75&&!G.wave)update(.05);G.pb=G.pbMax=1000;G.msg=null;G.reach=null;tab('buy');coach=1;cam=EB-VW+60;clampCam();$('ov').style.display='none'});await p.waitForTimeout(150);await shot('10-rivaal');await p.evaluate(()=>{G.own[2].hp*=.4;cam=0;G.reach=null;draw()});await p.waitForTimeout(100);await shot('11-jouw-kamp');await p.evaluate(()=>{coach=null});
  // duels: beating a rival gives his unit, nothing else changes, and everybody has the same upgrades
  const duels=await p.evaluate(()=>{const bad=[],old=JSON.stringify(save),win=i=>{start(DUEL_LI+i);G.t=100;G.eb=0;update(.05);showEnd(true,0)},txt=()=>$('ovin').innerText;
   delete save.duel;save.done=2;showMenu();if(document.querySelector('[onclick="showDuels()"]'))bad.push('te vroeg open');save.done=3;showMenu();if(!document.querySelector('[onclick="showDuels()"]'))bad.push('niet te vinden');
   showDuels();if(document.querySelectorAll('#ovin .row button:not([disabled])').length!=1||txt().includes('Worrier'))bad.push('verklapt de volgende');if($('ovin').scrollWidth>$('ovin').clientWidth+1)bad.push('te breed');
   for(let i=0;i<DUELS.length;i++){const L=DUELS[i];save.meta={};start(DUEL_LI+i);const a=[G.gold,ucost('sword'),dmgOf({t:'sword',team:0})]+'';save.meta={gold:6,cu:6,dmg:6};save.diff=2;start(DUEL_LI+i);if([G.gold,ucost('sword'),dmgOf({t:'sword',team:0})]+''!=a||dif().hp!=1)bad.push('eigen upgrades tellen mee');save.diff=0;save.meta={};
    if(L.unit&&$('u-'+L.unit)||!L.only.every(t=>!locked(t)&&$('u-'+t)))bad.push('verkeerde units bij '+L.name);if(L.unit&&!L.rival.units.some(u=>u[0]==L.unit))bad.push(L.name+' mist zijn unit');
    G.gold=3e3;for(let k=0;k<12;k++)buyU('sword');for(let k=0;k<1600&&!G.over;k++){update(.05);if(k%200==0){cam=k;clampCam();draw()}}if(!G.R.b.length||G.u.some(u=>u.team&&!L.types.includes(u.t))||!G.u.every(u=>Number.isFinite(u.x)&&Number.isFinite(u.hp)))bad.push(L.name+' speelt niet goed')}
   save.duel={won:0};const keep=[save.pts,save.done,JSON.stringify(save.goals),JSON.stringify(save.best)]+'';win(0);if(!DEMO||DEMO.t!='archer'||!$('demo')||!txt().includes('Archer is yours'))bad.push('geen beloning');const real=G;for(let k=0;k<60;k++)demoStep(.03);if(G!==real||!DEMO.g.u.some(u=>u.team==1&&u.x<1350))bad.push('demo klopt niet');drawDemo();
   if(loadSave().duel.won!=1)bad.push('niet bewaard');win(0);if(DEMO&&$('demo'))bad.push('beloning komt twee keer');if([save.pts,save.done,JSON.stringify(save.goals),JSON.stringify(save.best)]+''!=keep)bad.push('raakt de voortgang');
   start(DUEL_LI+1);G.pb=0;update(.05);showEnd(false,0);if(duelSave().won!=1||!txt().includes('Try this'))bad.push('verlies klopt niet');
   start(DUEL_LI);G.R.think=1e9;G.R.gold=0;G.gold=1e4;buyB('market');const g0=G.gold,w=G.own[0];hitWall(w,1e9,0);if(G.gold!=g0+90||G.own.length)bad.push('geen geld voor puin');spawn(1,'sword',9);const e=G.u[0];e.x=PB+100;const h=e.hp;keeps(.1);if(!(e.hp<h))bad.push('kasteel schiet niet');
   // the Pest: Riders go out alone for a building and leave when they have one; the Abbot brings Monks; the last rival has no unit to give
   start(DUEL_LI+3);G.R.think=0;G.R.gold=0;G.t=30;G.R.out=99;G.gold=1e4;buyB('market');for(let k=0;k<4;k++)rSpawn('rider');rSpawn('sword');rivalThink();const ride=G.u.filter(u=>u.go);if(ride.length!=4||ride.some(u=>u.t!='rider'))bad.push('geen strooptocht');
   hitWall(G.own[0],1e9,0);rivalThink();if(G.u.some(u=>u.go))bad.push('ruiters gaan niet weg');
   start(DUEL_LI+5);G.t=60;G.R.gold=0;for(let k=0;k<12;k++)rSpawn('sword');if(rivalPick()!='monk')bad.push('Abbot zonder Monk');for(let k=0;k<2;k++)rSpawn('monk');if([...Array(30)].some(()=>rivalPick()=='monk'))bad.push('te veel Monks');
   save.duel={won:6};start(DUEL_LI+6);if(PU.some(t=>locked(t)))bad.push('mist een unit bij de laatste');win(6);if(DEMO||!txt().includes('beaten every rival')||txt().includes('Next rival'))bad.push('einde van de rij');showDuels();if(!txt().includes('7 of 7')||txt().includes('undefined'))bad.push('lijst na de laatste');
   save.duel={won:3};showDuels();if(document.querySelectorAll('#ovin .row button:not([disabled])').length!=4)bad.push('oude save opent rivaal 4 niet');
   start(11);G.keep=[0,0];spawn(1,'sword',9);G.u[0].x=PB+100;const h2=G.u[0].hp;update(.01);if(G.u[0].hp!=h2)bad.push('kasteel schiet ook in level 12');
   save={...loadSave(),duel:'stuk'};showDuels();if(!txt().includes('Hothead'))bad.push('kapotte save');save=JSON.parse(old);store();$('ov').style.display='none';DEMO=null;return bad});
  T('duels tegen rivalen',!duels.length,duels.join(', '));
  await p.evaluate(()=>{window.oud=JSON.stringify(save);save.done=5;save.duel={won:1,g:{0:3},best:{0:171}};showDuels()});await shot('12-rivalen');
  await p.evaluate(()=>{save.duel={won:1,g:{0:3},best:{}};start(DUEL_LI+1);G.t=170;G.eb=0;G.over=true;G.win=true;duelDone(true);G.R.think=1e9;showEnd(true,0)});await p.waitForTimeout(1200);await shot('13-gewonnen-rivaal');
  await p.evaluate(()=>{save.duel={won:6,g:{},best:{}};start(DUEL_LI+6);G.t=400;G.eb=0;G.over=true;G.win=true;duelDone(true);G.R.think=1e9;showEnd(true,0)});await shot('15-laatste-rivaal');
  await p.evaluate(()=>{save.duel={won:6,g:{3:7,4:3},best:{3:210,4:290}};showDuels();$('ov').scrollTop=1e5});await shot('16-alle-rivalen');
  await p.evaluate(()=>{save=JSON.parse(oud);store();DEMO=null;$('ov').style.display='none'});
  // points from the new levels buy upgrades, and the way to the camp stays when you are still saving
  T('punten van level 10 zijn upgrades',await p.evaluate(()=>{const old=JSON.stringify(save),o=[];save.done=9;save.pts=0;save.diff=0;save.goals={};save.meta={dmg:3,hp:3,bty:3,inc:3,cu:3,gold:2,kn:2,cb:2};
   const win=(t,l)=>{start(9);G.t=t;G.lost=l;G.eb=0;update(.05);showEnd(true,1);return $('ovin').textContent.includes('Army camp')};
   o.push(win(900,99),save.pts==1);showMenu();o.push($('ovin').textContent.includes('1 point saved'));o.push(win(100,0),save.pts==3);showCamp();$('kbuy').click();o.push(save.pts==1,M('gold')==3);
   save=JSON.parse(old);store();camp=null;$('ov').style.display='none';return o.every(Boolean)}));
  // the defeat screen has an answer for every way to lose
  T('uitleg bij elke nederlaag',await p.evaluate(()=>{for(let i=0;i<LEVELS.length;i++)for(const by of[{},{cat:9},{king:9},{sword:9}])for(const t of[20,130,300,600])for(const x of[0,1])for(const kb of[{},{rider:20},{mage:20},{spear:20},{archer:20}]){
    start(i);Object.assign(G,{t,by,kb,lost:30,boss:x,miss:x,cn:x*4,gold:x*900,wave:x*20});G.b.tower=x*3;if(x)spawn(1,'king',1);const w=lossWhy();if(!w||w.length!=2||!w.every(s=>typeof s=='string'&&s.length>10))return false}return true}));
  T('sterren tellen op over potjes',await p.evaluate(()=>{save.goals={};save.pts=0;save.done=0;const win=f=>{start(0);f();G.eb=0;update(.05);return save.goals[0]};
   const a=win(()=>{G.t=400;G.b.tower=1}),b=win(()=>{G.t=100;G.b.tower=1}),c=win(()=>{G.t=400}),d=save.pts;win(()=>{});start(0);return a==1&&b==3&&c==7&&d==3&&save.pts==3}));
  T('een ster is een punt, ook in een oude save',await p.evaluate(()=>{const old=localStorage.getItem(SKEY),ld=s=>{localStorage.setItem(SKEY,JSON.stringify(s));return loadSave()};
   const a=ld({v:2,pts:8,done:9,meta:{gold:5,hp:5},goals:{0:7,1:3,2:5,3:1},paid:{0:4}}),b=ld({v:2,pts:0,done:0,meta:{},goals:{},paid:{}}),c=ld(a);if(old==null)localStorage.removeItem(SKEY);else localStorage.setItem(SKEY,old);
   return a.pts==8&&!Object.keys(a.meta).length&&a.news==1&&a.done==9&&b.pts==0&&!b.news&&c.pts==8&&c.v==3}));
  T('golven: elke soort één keer per ronde',await p.evaluate(()=>{for(let i=0;i<40;i++){start(7);const s=[G.nx];for(let k=1;k<12;k++){pickNext();s.push(G.nx)}
   if(new Set(s.slice(0,6)).size!=6||new Set(s.slice(6)).size!=6||s.some((t,k)=>k&&t==s[k-1])||['mage','spear','rider'].includes(s[0]))return false}return true}));
  T('schild houdt pijlen tegen',await p.evaluate(()=>vs('archer','shield')<.5&&vs('spear','rider')==2&&vs('sword','archer')==1));
  // daily challenge: every rule runs, the same day gives the same waves, your own upgrades do not count, and the record and streak add up
  const daily=await p.evaluate(()=>{const bad=[],f=makeDaily,D=dayNo,old=[save.done,save.meta,save.diff,save.pts];let day=1;save.done=9;save.diff=0;dayNo=()=>day;makeDaily=(n=day)=>f(n);
   const names=new Set();let prev='';for(let n=1;n<=48;n++){const L=f(n);names.add(L.name);if(L.name==prev)bad.push('twee keer '+prev);prev=L.name}if(names.size!=RULES.length)bad.push('niet elke regel komt langs');
   const play=()=>{start(DAILY_LI);const w=[];for(let k=0;k<1200&&!G.over;k++){const c=G.wave;update(.05);if(G.wave>c)w.push(G.sq.map(q=>q.t).join())}return[w.join('|'),G.gold]};
   for(day=1;day<=12;day++){save.meta={};const a=play();save.meta={gold:5,inc:5,hp:5,dmg:5};save.diff=2;const b=play();save.diff=0;
    if(a[0]!=b[0]||!a[0])bad.push('dag '+day+': andere golven');if(Math.abs(a[1]-b[1])>1)bad.push('dag '+day+': eigen upgrades tellen mee');
    start(DAILY_LI);G.gold=9e3;for(const t of PU)if(!locked(t))buyU(t);for(let k=0;k<900&&!G.over;k++){update(.05);if(k%90==0)draw()}if(!G.u.every(u=>Number.isFinite(u.x)&&Number.isFinite(u.hp)))bad.push('dag '+day+': NaN')}
   save.daily=null;save.pts=3;const win=(d,t,ok=1)=>{day=d;start(DAILY_LI);G.t=t;if(ok)G.eb=0;else G.pb=0;update(.05)};
   win(1,600,0);win(1,500);win(1,100);if(save.daily.best>101||save.daily.stars!=3||save.daily.tries!=3||streak()!=1)bad.push('record klopt niet');
   win(2,300);if(streak()!=2)bad.push('reeks telt niet door');day=4;if(streak()!=0)bad.push('reeks stopt niet');win(4,300);if(streak()!=1)bad.push('reeks begint niet opnieuw');
   if(save.pts!=3||save.goals[DAILY_LI]||save.done!=9)bad.push('raakt de voortgang');if(!dailyText(4).includes(LINK)||!levelText(0).includes(LINK))bad.push('geen link in het bericht');
   // Survive: same waves for everybody, the wave counts at once (also when the game is never finished), and it leaves Rush and Eindeloos alone
   day=20;save.daily=null;save.endless=3;const sv=m=>{save.meta=m;start(SURV_LI);const w=[];for(let k=0;k<1500&&!G.over;k++){const c=G.wave;G.pb=1e3;update(.05);if(G.wave>c)w.push(G.sq.map(q=>q.t).join())}return w.join('|')};
   if(sv({})!=sv({gold:5,hp:5}))bad.push('survive: andere golven');const wv=save.daily.wave;if(!wv||wv!=G.wave)bad.push('survive: golf niet meteen bewaard');if(save.daily.tries||streak())bad.push('survive telt als Rush');
   start(SURV_LI);const w1=G.L.goals[0][1];for(let k=0;k<w1;k++){wave();G.sq=[]}if(save.daily.wst!=1||streak()!=1)bad.push('survive: ster of reeks klopt niet');
   draw();G.pb=0;update(.05);if(!G.over||G.eb<1e8||save.endless!=3)bad.push('survive raakt Eindeloos');win(20,300);if(streak()!=1||save.daily.wave!=w1&&save.daily.wave!=wv)bad.push('Rush en Survive zitten elkaar in de weg');if(!survText(20).includes('wave'))bad.push('survive: bericht');
   for(let n=1;n<=48;n++){const g=makeSurvive(n).goals.map(x=>x[1]);if(!(g[0]>3&&g[0]<g[1]&&g[1]<g[2]))bad.push('sterren dag '+n)}delete save.endless;
   start(0);if(CAP!=50)bad.push('legerlimiet blijft hangen');dayNo=D;makeDaily=f;save.daily=null;[save.done,save.meta,save.diff,save.pts]=old;return bad});
  T('dagelijkse uitdaging',!daily.length,daily.join(', '));
  await p.evaluate(()=>{const d=save.done;save.done=9;showMenu();save.done=d});await shot('7-daily');
  // a challenge from a friend: kept until you may play it, the day of the link counts, today's record and streak stay as they are
  const duel=await p.evaluate(()=>{const bad=[],D=dayNo,old=JSON.stringify(save),day=20,txt=()=>$('ovin').innerText,sv=()=>{save=Object.assign(loadSave(),save)};dayNo=()=>day;
   for(const t of['','#s1','#s0-5','#s99-5','#l99-100','#s1-999','#x1-2','<b>#s</b>','#s1-23456'])if(chParse(t))bad.push('leest onzin: '+t);
   save.done=0;save.daily=null;delete save.ch;showMenu();if(document.querySelector('.chal'))bad.push('kaart zonder uitdaging');
   chTake('Sticky Wars daily #18: x\nI survived until wave 3. How far do you get?\nhttps://x.io/sticky-wars/#s18-3');
   if(!/Win 3 more levels/.test(txt())||!/Beat wave 3/.test(txt()))bad.push('telt niet af');save.done=2;showMenu();if(!/Win 1 more level /.test(txt()))bad.push('telt niet verder af');
   if(!save.ch||!loadSave().ch)bad.push('niet bewaard');save.done=3;showMenu();if(!/Take it on/.test(txt()))bad.push('niet te spelen');
   save.daily={n:20,best:100,stars:1,left:100,tries:1,streak:4,last:20,wave:7,wst:1};const rec=JSON.stringify(save.daily);
   chPlay();if(G.L.daily!=18||!G.L.surv||G.L.name!=makeDaily(18).name)bad.push('verkeerde dag');go(SURV_LI);if(G.L.daily!=18)bad.push('opnieuw is een andere dag');
   for(let k=0;k<3;k++){wave();G.sq=[]}if(save.ch.won)bad.push('gelijk telt als gewonnen');wave();G.sq=[];if(!save.ch.won||save.ch.best!=G.wave)bad.push('niet gewonnen');
   if(JSON.stringify(save.daily)!=rec)bad.push('raakt de dag van vandaag');if(!survText(18).endsWith('#s18-'+G.wave))bad.push('terugdagen: link');
   G.pb=0;update(.05);showEnd(false,0);chCard();if(!/Challenge beaten/.test(txt())||!/Challenge back/.test(txt()))bad.push('einde zegt het niet');
   showMenu();if(!/Challenge back/.test(txt()))bad.push('menu zegt het niet');playDay(SURV_LI);if(G.L.daily!=20)bad.push('dag blijft hangen');
   chSet(chParse('#r18-200'));chPlay();G.t=150;G.eb=0;update(.05);if(!save.ch.won||JSON.stringify(save.daily)!=rec||!dailyText(18).endsWith('#r18-150'))bad.push('Rush klopt niet');
   save.best={};chSet(chParse('#l2-200'));chPlay();if(G.li!=1)bad.push('verkeerd level');G.t=300;G.eb=0;update(.05);if(save.ch.won||save.ch.best!=300)bad.push('level: te traag telt');start(1);G.t=120;G.eb=0;update(.05);if(!save.ch.won||!levelText(1).endsWith('#l2-120'))bad.push('level klopt niet');
   chDrop();if(save.ch||document.querySelector('.chal'))bad.push('weghalen werkt niet');dayNo=D;DAY=null;save=JSON.parse(old);store();return bad});
  T('uitdaging van een vriend',!duel.length,duel.join(', '));
  await p.evaluate(()=>{save.done=0;delete save.ch;store();location.hash='#s1-23'});await p.reload();
  T('uitdaging uit de link',await p.evaluate(()=>!!save.ch&&save.ch.v==23&&!location.hash&&!!document.querySelector('.chal')));await shot('8-uitdaging');
  await p.evaluate(()=>{delete save.ch;showMenu();const s=document.querySelector('.paste span');s.hidden=false});await p.fill('#chin','How far do you get? '+url+'#s1-9');
  T('uitdaging plakken',await p.evaluate(()=>!!save.ch&&save.ch.v==9&&!!document.querySelector('.chal')));
  await p.evaluate(()=>{delete save.ch;store()});
  // nothing Dutch left on the main screens
  const nl=await p.evaluate(()=>{save.met={};const out=[];const look=w=>{const m=(document.body.innerText+[...document.querySelectorAll('[title],[aria-label]')].map(e=>e.title+' '+(e.getAttribute('aria-label')||'')).join(' ')).match(/\b(de|het|een|je|niet|met|voor|goud|golf|basis|vijand|onderzoek|koop|punten)\b/i);if(m)out.push(w+': '+m[0])};
   showMenu();look('menu');showCamp();for(const k in CAMP){pick(k);look('camp')}for(let i=0;i<LEVELS.length;i++){start(i);ui();look('level '+(i+1));const w=lossWhy().join(' ');if(/\b(de|het|een|je)\b/i.test(w))out.push('uitleg '+(i+1))}$('ov').style.display='none';return[...new Set(out)]});
  T('alles in het Engels',!nl.length,nl.join(', '));
  // the army camp: every upgrade can be bought up to its last rank for the right price, and respec pays everything back
  const kamp=await p.evaluate(()=>{const bad=[],P=Object.keys(META);save.meta={};save.pts=96;showCamp();
   if(Object.keys(CAMP).sort().join()!=[...P].sort().join())bad.push('niet elke upgrade heeft een plek');
   for(const k of P){pick(k);for(let r=0;r<META[k][1];r++){$('kbuy').click();campStep(.05)}if(M(k)!=META[k][1])bad.push(k+' niet te maxen');if(!$('kbuy').disabled)bad.push(k+' nog te koop na max')}
   if(save.pts)bad.push('prijzen kloppen niet: '+save.pts);respec();if(save.pts!=96||P.some(k=>M(k)))bad.push('punten niet terug');
   save.pts=0;campUI();up('gold');if(M('gold')||!$('kbuy').disabled)bad.push('koopt zonder punten');save.pts=9;P.forEach((k,i)=>save.meta[k]=i%7);campUI();
   const c=$('ovin');if(c.scrollWidth>c.clientWidth+1)bad.push('te breed');for(const b of document.querySelectorAll('.spots b'))if(b.scrollWidth>b.parentNode.clientWidth)bad.push(b.textContent+' past niet');
   return bad});
  T('legerkamp',!kamp.length,kamp.join(', '));await p.waitForTimeout(200);await shot('5-legerkamp');
  if(opt.hasTouch)T('knoppen in het legerkamp groot genoeg',await p.evaluate(()=>[...document.querySelectorAll('#ovin button')].every(b=>{const q=b.getBoundingClientRect();return q.width>=44&&q.height>=44})));
  await press('.chd button');await press('.door');T('van menu naar legerkamp',await p.evaluate(()=>!!camp&&!!$('yard')));
  await p.evaluate(()=>{save.meta={};save.pts=0;$('ov').style.display='none'});
  // win and lose, and is the win saved?
  await p.evaluate(()=>{localStorage.removeItem(SKEY);save=loadSave();start(0);G.eb=0;update(.05)}); // the runs above may have won a level
await p.waitForSelector('#ovin.win');await shot('3-gewonnen');
  await p.evaluate(()=>{start(1);G.pb=0;update(.05)});await p.waitForSelector('#ovin.lose .tip');await shot('4-verloren');
  await p.reload();T('voortgang bewaard na herladen',await p.evaluate(()=>save.done===1&&save.pts===3&&save.goals[0]===7));
  if(name=='desktop')for(const [what,s] of[['kapotte','{oeps'],['lege','{}'],['oude','{"pts":2,"done":3,"meta":{"gold":1}}'],['vorige','{"v":2,"pts":4,"done":3,"stars":{"0":3,"1":2,"2":1},"best":{"0":150}}']]){
   await p.evaluate(s=>localStorage.setItem('stickywars',s),s);await p.reload();
   T(what+' save laadt',await p.evaluate(()=>Number.isFinite(save.pts)&&!!document.querySelector('#ov .row')))}
  T('geen fouten in de console',!errs.length,[...new Set(errs)].slice(0,5).join(' | '));
  await c.close();
 }
 // offline: load once, stop the server, reload
 const c=await b.newContext(),p=await c.newPage();p.setDefaultTimeout(10000);await p.goto(url);
 await p.evaluate(()=>navigator.serviceWorker.ready.then(r=>r.active.state=='activated'||new Promise(ok=>r.active.addEventListener('statechange',ok,{once:true}))));
 srv.closeAllConnections();await new Promise(r=>srv.close(r));
 let off='';try{await p.reload();if(!await p.evaluate(()=>typeof LEVELS=='object'&&!!document.querySelector('#ov .row')))off='menu ontbreekt'}catch(e){off=e.message.split('\n')[0]}
 ok('offline starten',!off,off);
 }finally{await b.close();srv.close()}
 console.log('Screenshots: '+OUT);
}
const dprSlack=o=>(o.deviceScaleFactor||1)+1; // rounding of the CSS size
(async()=>{statics();if(!process.argv.includes('--static'))await browser();console.log(bad?`\n${bad} controle(s) mislukt`:'\nAlles in orde');process.exit(bad?1:0)})()
 .catch(e=>{console.error('FOUT controle afgebroken: '+e.message);process.exit(1)});
