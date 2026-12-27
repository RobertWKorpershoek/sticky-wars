// Sticky Wars: achievements. They reward another way of playing, never more of the same, and pay no points, so they do
// not touch the balance. save.ach holds what you have: {id: 1}. The hidden ones only show a hint until you have them.
// [id, name, what to do, hint (only for hidden ones)]
const ACH=[
 ['baby','Baby steps','Win your first level.'],
 ['full','Full house','Win with 50 units on the field.'],
 ['small','Small but brave','Win level 4 or later without ever having more than 15 units.'],
 ['nomad','Nomad','Win level 4 or later without a single building.'],
 ['stone','Stone Age','Win level 4 or later without any research.'],
 ['pony','One-trick pony','Win level 6 or later with only one kind of unit.'],
 ['dry','Dry spell','Win level 7 or later without Arrow Rain.'],
 ['stubborn','Stubborn','Reach wave 25 in the daily Survive.'],
 ['hard','Hard as nails','Win level 9 on Hard or Extreme.'],
 ['stars','Stargazer','Collect all three stars of every level.'],
 ['rain','Umbrella, anyone?','Beat 8 enemies with one Arrow Rain.','It has to do with the weather.'],
 ['monks','Monastery','Have 10 Monks at the same time.','Peace, quiet and a lot of chanting.'],
 ['close','That was close','Win with less than a quarter of your base left.','Not for people with a weak heart.'],
 ['matador','Matador','Make the Giant King miss 5 times in one game.','He really hates this.'],
 ['caveman','Caveman','Win level 3 or later on Extreme without any research.','Older than the Stone Age. And much, much harder.']];
let achNew=[]; // earned in this game, for the end card
function ach(id){
 if(!G||G.demo||save.ach[id])return;const a=ACH.find(x=>x[0]==id);save.ach[id]=1;store();achNew.push(a);
 if(!G.over){sfx('win');say('Achievement: '+a[1]+'!',3.5)}}
const achCount=()=>ACH.filter(a=>save.ach[a[0]]).length;
// what follows from the save alone; also for who already had it before there were achievements
function achSave(){
 const s=save,got=[];if(s.done>0)got.push('baby');if(+s.dw[LEVELS.length-1]>0)got.push('hard');if(LEVELS.every((L,i)=>(s.goals[i]&7)==7))got.push('stars');
 if(s.daily&&s.daily.wave>=25)got.push('stubborn');return got}
// during the game: the biggest army so far, monks, and a king who misses
function achStep(){
 if(G.demo)return;const n=army();if(n>(G.top||0))G.top=n;
 if(!save.ach.monks&&G.u.filter(u=>!u.team&&u.t=='monk'&&u.hp>0).length>=10)ach('monks');
 if(G.miss>=5)ach('matador');if(G.L.surv&&G.wave>=25)ach('stubborn')}
// after a win. Levels only, because the daily challenge changes the rules
function achWin(){
 for(const id of achSave())ach(id);if(G.li>=LEVELS.length)return;
 const l=G.li+1,built=Object.values(G.b).some(n=>n>0),kinds=Object.keys(G.bought).length,made=G.b.barracks+G.b.range,res=Object.keys(G.r).length;
 if(army()>=50)ach('full');if(G.pb<G.pbMax*.25)ach('close');
 if(l>=4&&(G.top||0)<=15)ach('small');if(l>=4&&!built)ach('nomad');if(l>=4&&!res)ach('stone');
 if(l>=6&&kinds==1&&!made)ach('pony');if(l>=7&&!G.casts)ach('dry');if(l>=3&&save.diff==2&&!res)ach('caveman')}
// on the end card, above the buttons: the name and what you did for it, also for a hidden one
function achCard(){
 const a=$('ovin').querySelector('.acts');if(!achNew.length||!a)return;
 const p=document.createElement('p');p.className='got';
 p.innerHTML=achNew.map(([,name,text])=>`<span><i>★</i> Achievement: <b>${name}</b><small>${text}</small></span>`).join('');a.before(p)}
function showAch(){
 DEMO=null;camp=null;const n=achCount();
 $('ov').className='';$('ovin').className='in ach';$('ov').style.display='block';$('ov').scrollTop=0;
 $('ovin').innerHTML=`<div class="chd"><button onclick="showMenu()" aria-label="Back to the menu">‹ Menu</button><h1>Achievements</h1><span class="pts"><b>${n}</b> of ${ACH.length}</span></div>
 <p class="sub">Other ways to win. They pay nothing but honour.</p>${ACH.map(([id,name,text,hint])=>{const has=!!save.ach[id];
  return`<div class="row${has?' has':''}"><i class="medal" aria-hidden="true">${has?'★':hint?'?':'☆'}</i><span><b>${has||!hint?name:'Hidden'}</b><small>${has||!hint?text:hint}</small></span>${has?'<span class="ok">Done</span>':''}</div>`}).join('')}
 <p class="acts"><button class="main" onclick="share(achText(),this)">Challenge a friend</button><button onclick="showMenu()">Menu</button></p>`}
const achText=()=>`Sticky Wars: I have ${achCount()} of ${ACH.length} achievements. How many can you get?\n${LINK}`;
const achDoor=()=>`<div class="row"><span><b class="num">Achievements</b><small>${achCount()} of ${ACH.length} · some are hidden</small></span><button onclick="showAch()">View</button></div>`;
