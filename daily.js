// Sticky Wars: the daily challenge. One strange rule a day, the same for everybody: the same rule, enemies, waves and
// upgrades (rank DCAMP of everything), so times can be compared. It pays no points, only stars and a streak.
// The day is the date on the player's own clock; everything follows from that number, so nothing has to be online.
const DAILY_LI=LEVELS.length+1,SURV_LI=LEVELS.length+2,DAILY_FROM=3,DCAMP=2,LINK='https://robertwkorpershoek.github.io/sticky-wars/';
let dayNo=(d=new Date())=>Math.max(1,Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,11,26))/864e5));
// small seeded random generator (mulberry32)
const seeded=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function shuffled(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// [name, what the player reads, level fields, times for the second and third star in seconds]
// spd: speed of everyone  dm: damage of everyone  uh/ud/uc/usz: HP, damage, cost and size of your units  cap: army limit
// rain: Arrow Rain cooldown  leech: share of the damage that heals the attacker  fog: how far you see past your front unit
// nomage: no enemy Mages  only: number of unit types you can buy (drawn per day)  hpk: enemy HP on top of the normal value
const RULES=[
 ['Too much coffee','Everyone runs twice as fast. Friend and foe.',{spd:2},[200,150]],
 ['Glass swords','Every hit does triple damage. Yours and theirs.',{dm:3,nomage:1},[240,170]],
 ['Big boys','Your units are giants: huge, strong and expensive. No more than 14 fit on the field.',{uh:3.2,ud:2.6,uc:3,usz:1.7,cap:14},[180,140]],
 ['Ant war','Your units are tiny and dirt cheap. Bring a hundred.',{uh:.5,ud:.55,uc:.45,usz:.62,cap:100,nomage:1},[270,195]],
 ['The inheritance','You start rich, and that is it. No income and no Markets, only what you take from the enemy.',{gold:1500,noInc:1,bty:1.1,hpk:.85,base:4200,et:3},[270,195]],
 ['Bad weather','Arrow Rain is ready again every 8 seconds. No Archer Towers today.',{rain:8,noTower:1,hpk:.9,nomage:1},[190,145]],
 ['Royal visit','Every fourth wave brings a young Giant King.',{sp:{king:4},hpk:.9},[270,210]],
 ['Cavalry day','The enemy sends nothing but Riders.',{types:['rider']},[240,170]],
 ['Thick fog','You cannot see far past your own front line.',{fog:230},[210,165]],
 ['Payday','No income and no Markets, but every kill pays triple.',{noInc:1,bty:2.1,gold:450,hpk:.85},[240,180]],
 ['Vampires','Everyone heals by hitting. Friend and foe.',{leech:.6},[220,165]],
 ['Two of a kind','Only two kinds of units for sale today.',{only:2,nomage:1},[230,175]]];
function makeDaily(n=dayNo()){
 const cyc=Math.floor((n-1)/RULES.length),order=c=>shuffled(RULES.keys(),seeded(c*7919+17));
 let o=order(cyc);if(cyc&&order(cyc-1).pop()==o[0])o.push(o.shift()); // never the same rule two days in a row
 const [name,tip,f,goal]=RULES[o[(n-1)%RULES.length]],r=seeded(n*2654435761);
 const light=shuffled(['sword','archer'],r)[0],types=[light,...shuffled(T6.filter(t=>t!=light&&!(f.nomage&&t=='mage')),r).slice(0,2)];
 const mage=types.includes('mage')&&!f.types; // Mages are by far the hardest enemy: fewer HP and more time on those days
 const L={name,tip,daily:n,fix:1,el:5,iv:17,n:4,g:.45,types,hp:1.9*(f.hpk||1)*(mage?.65:1),base:2800,gold:350,et:1,...f,goals:goal.map(t=>['t',t+(mage?40:0)])};
 if(f.only){const a=shuffled([['sword','archer'],['spear','mage'],['shield','mage'],['rider','archer'],['spear','archer'],['shield','archer'],['sword','mage'],['rider','mage']],r)[0];
  L.only=a;L.tip=`Only ${UT[a[0]].n} and ${UT[a[1]].n} for sale today.`}
 return L;
}
// The same day, the other way round: the enemy base cannot fall and the waves keep growing (esc), so building pays.
// Your score is the wave you reach. Giants, Catapults and a young king keep you from hiding behind your towers
// SURV: the waves for one, two and three stars; the third is close to what the best bot reaches. Days with Mages are harder
const SURV={'Too much coffee':[10,18,27],'Glass swords':[12,24,36],'Big boys':[9,17,26],'Ant war':[11,21,31],'The inheritance':[11,20,30],'Bad weather':[11,21,31],
 'Royal visit':[11,20,30],'Cavalry day':[11,22,33],'Thick fog':[10,19,29],'Payday':[11,22,32],'Vampires':[11,21,32],'Two of a kind':[8,14,21]};
function makeSurvive(n=dayNo()){
 const L=makeDaily(n),cav=L.types.length<2,st=SURV[L.name].map(w=>L.types.includes('mage')?Math.round(w*.65):w);
 return{...L,surv:1,endless:1,base:1e9,et:4,iv:16,n:3,g:.5,esc:12,hp:L.hp*.8,gold:L.gold+150,sp:cav?{king:10}:{giant:5,cat:7,king:L.sp?4:10},goals:st.map(w=>['waves',w])};
}
// save.daily: {n: day, best: fastest win in s, stars, left: % of the enemy base left in the best defeat, tries, streak, last: day of the last win,
//  wave: furthest wave in Survive, wst: its stars}. A day counts for the streak with a Rush win or one star in Survive
// a day that is not today (from a challenge) has its record with the challenge and does not count for the streak
const oldDay=n=>n!==dayNo()&&!!save.ch&&save.ch.n==n;
const dailyRec=(n=dayNo())=>{const c=save.ch,d=oldDay(n)&&!(save.daily&&save.daily.n==n)&&c.rec?c.rec:save.daily;return d&&typeof d=='object'&&d.n==n?Object.assign({wave:0,wst:0},d):{n,wave:0,wst:0,best:0,stars:0,left:100,tries:0,streak:+(d&&d.streak)||0,last:+(d&&d.last)||0}};
const streak=()=>{const d=dailyRec();return d.last>=dayNo()-1?d.streak:0};
const keepRec=(d,n)=>{if(oldDay(n)&&!(save.daily&&save.daily.n==n))save.ch.rec=d;else save.daily=d;store()};
const dayWon=(d,n)=>{if(!oldDay(n)&&d.last!=n){d.streak=d.last==n-1?d.streak+1:1;d.last=n}};
const survStars=()=>G.L.goals.filter(g=>G.wave>=g[1]).length;
// kept at every new wave, so a long game is not lost when the phone closes the app
function survived(){
 const n=G.L.daily,d=dailyRec(n);if(save.daily&&save.daily.n>n&&!oldDay(n))return;
 if(G.old==null)G.old=d.wave;
 if(G.wave>d.wave){d.wave=G.wave;d.wst=survStars();if(d.wst)dayWon(d,n);keepRec(d,n)}
 chWave();
}
function dailyDone(win){
 if(G.L.surv)return;
 const n=G.L.daily,d=dailyRec(n);if(save.daily&&save.daily.n>n&&!oldDay(n)){if(win)G.stars=bits(goalsMet());return d} // finished after a newer day was played
 d.tries++;
 if(win){const s=bits(goalsMet());G.stars=s;G.rec=!d.best||G.t<d.best;if(G.rec)d.best=Math.round(G.t);d.stars=Math.max(d.stars,s);
  dayWon(d,n)}
 else d.left=Math.min(d.left,Math.ceil(100*G.eb/G.ebMax));
 keepRec(d,n);return d;
}
const plur=(n,w)=>`${n} ${w}${n==1?'':'s'}`;
function untilNext(){const a=new Date(),b=new Date(a.getFullYear(),a.getMonth(),a.getDate()+1),m=Math.ceil((b-a)/6e4);return m>=60?plur(Math.floor(m/60),'hour'):plur(m,'minute')}
function dailyRow(){
 const L=makeDaily(),d=dailyRec(),lk=save.done<DAILY_FROM,s=streak(),st=n=>`<span class="st" aria-label="${n} of 3 stars">${starTxt(n)}</span>`;
 return`<div class="row day${lk?' lk':''}"><span><b class="num">Daily challenge #${L.daily}</b>${s?` <span class="ok">🔥 ${plur(s,'day')}</span>`:''}
  ${lk?`<small>One strange rule a day, the same for everyone. Win level ${DAILY_FROM} first · locked</small>`:`<strong>${L.name}</strong><small>${L.tip}</small><small>Next one in ${untilNext()}</small>`}</span>
  ${lk?'':`<div class="two"><button onclick="playDay(DAILY_LI)"><b>Rush</b><small>Break the base, fast</small><small>${d.best?`${st(d.stars)} ${fmt(d.best)}`:d.tries?`base down to ${d.left}%`:'not played yet'}</small></button>
  <button onclick="playDay(SURV_LI)"><b>Survive</b><small>Build and hold out</small><small>${d.wave?`${st(d.wst)} wave ${d.wave}`:'not played yet'}</small></button></div>`}</div>`;
}
function survEnd(){
 const L=G.L,d=dailyRec(L.daily),s=survStars(),nx=L.goals.map(g=>g[1]).find(w=>w>d.wave),rec=G.wave>(G.old||0);
 $('ovin').innerHTML=`<div class="hd"><h1>Wave ${G.wave}</h1><span>Daily #${L.daily} · ${L.name}</span></div>
 <p class="stars" aria-label="${s} of 3 stars">${starTxt(s)}</p><p>${rec?'<b>Your furthest so far.</b> ':`Your furthest is wave ${d.wave}. `}${nx?`Next star at wave ${nx}.`:'You have all three stars.'}</p>
 <div class="stats"><span>Time<b>${fmt(G.t)}</b></span><span>Killed<b>${G.kills}</b></span><span>Lost<b>${G.lost}</b></span><span>Streak<b>${streak()}</b></span></div>
 <p class="acts"><button class="main" onclick="share(survText(${L.daily}),this)">Challenge a friend</button><button onclick="go(SURV_LI)">Again</button><button onclick="showMenu()">Menu</button></p>`;
}
function dailyEnd(win){
 if(G.L.surv)return survEnd();
 const L=G.L,d=dailyRec(L.daily),left=Math.ceil(100*G.eb/G.ebMax),nx=L.goals.map(g=>g[1]).filter(t=>t<d.best).sort((a,b)=>b-a)[0];
 $('ovin').innerHTML=`<div class="hd"><h1>${win?'Victory!':'Defeat'}</h1><span>Daily #${L.daily} · ${L.name}</span></div>
 ${win?`<p class="stars" aria-label="${G.stars} of 3 stars">${starTxt(G.stars)}</p><p>${G.rec?'<b>Your best time so far.</b> ':`Your best is ${fmt(d.best)}. `}${nx?`Next star within ${fmt(nx)}.`:'You have all three stars.'}</p>`
 :`<p>The enemy base had ${left}% left. Your waves are the same on every try, so now you know what is coming.</p>`}
 <div class="stats"><span>Time<b>${fmt(G.t)}</b></span><span>Waves<b>${G.wave}</b></span><span>Killed<b>${G.kills}</b></span><span>Streak<b>${streak()}</b></span></div>
 <p class="acts"><button class="main" onclick="share(dailyText(${L.daily}),this)">${win?'Challenge a friend':'Ask a friend to try'}</button><button onclick="go(DAILY_LI)">Again</button><button onclick="showMenu()">Menu</button></p>`;
}
function dailyText(n){const d=dailyRec(n),L=makeDaily(n);
 return`Sticky Wars daily #${n}: ${L.name}\n${d.best?`${'⭐'.repeat(d.stars)} Won in ${fmt(d.best)}. Can you beat that?`:`I got the enemy base down to ${d.left}%. Can you break it?`}\n${d.best?chLink('r',n,d.best):LINK}`}
function survText(n){const d=dailyRec(n);
 return`Sticky Wars daily #${n}: ${makeDaily(n).name}\n${d.wst?'⭐'.repeat(d.wst)+' ':''}I survived until wave ${d.wave}. How far do you get?\n${d.wave?chLink('s',n,d.wave):LINK}`}
const levelText=li=>`Sticky Wars level ${li+1}: ${LEVELS[li].name}\n${'⭐'.repeat(bits(save.goals[li]|0))} My best time is ${fmt(+save.best[li]||0)}. Can you beat that?\n${+save.best[li]?chLink('l',li+1,+save.best[li]):LINK}`;
// the share sheet of the phone, else the clipboard, else the text itself to copy by hand
async function share(txt,b){
 if(navigator.share)try{await navigator.share({text:txt});return}catch(e){if(e&&e.name=='AbortError')return}
 try{await navigator.clipboard.writeText(txt);b.textContent='Copied, now paste it'}
 catch(e){if(b.nextElementSibling&&b.nextElementSibling.tagName=='TEXTAREA')return;const t=document.createElement('textarea');t.readOnly=true;t.value=txt;t.rows=3;t.setAttribute('aria-label','Text to share');b.after(t);t.focus();t.select()}
}
