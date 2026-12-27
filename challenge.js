// Sticky Wars: a challenge from a friend. Everything is in the link, after the #: s1-23 is Survive on day 1, wave 23;
// r1-162 is Rush on day 1 in 162 s; l4-161 is level 4 in 161 s. No server, no names. The game keeps the challenge
// (save.ch) until you can play it, also when the day itself is long gone. One at a time: a new one replaces the old one.
// save.ch: {k, n, v, best: your result, won, rec: your record of a day that is not today}
// iPhones never open a link in an app on the home screen, so the whole message can also be pasted in the app.
let DAY=null; // the day of the daily that is being played, when it was chosen by a challenge
const CHRE=/#([srl])(\d{1,4})-(\d{1,4})(?!\d)/;
function chParse(t){
 const m=CHRE.exec(String(t||''));if(!m)return null;const k=m[1],n=+m[2],v=+m[3];
 const ok=k=='l'?n>=1&&n<=LEVELS.length&&v>=10:n>=1&&n<=dayNo()+1&&(k=='s'?v>=1&&v<=300:v>=10);
 return ok?{k,n,v,best:0,won:false}:null}
const chLink=(k,n,v)=>LINK+'#'+k+n+'-'+v;
const chVal=(c,v)=>c.k=='s'?'wave '+v:fmt(v);
const chName=c=>c.k=='l'?`level ${c.n}, ${LEVELS[c.n-1].name}`:`${makeDaily(c.n).name}, ${c.k=='s'?'Survive':'Rush'}`;
const chWait=c=>Math.max(0,(c.k=='l'?c.n-1:DAILY_FROM)-save.done); // levels to win before it can be played
const chBetter=(c,a,b)=>c.k=='s'?a>b:a<b;
function chResult(v){const c=save.ch;if(!v)return;if(!c.best||chBetter(c,v,c.best))c.best=v;if(chBetter(c,c.best,c.v))c.won=true;store()}
function chSet(c){
 const o=save.ch;if(o&&o.k==c.k&&o.n==c.n&&o.v==c.v)return;
 save.ch=c;const d=save.daily;if(c.k=='l')chResult(+save.best[c.n-1]);else if(d&&d.n==c.n)chResult(c.k=='s'?d.wave:d.best);store()}
// from the address the game was opened with; the address is cleaned, so a reload does not bring it back
function chOpen(){const c=chParse(location.hash);if(!c)return false;chSet(c);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}return true}
const chMine=()=>{const c=save.ch;return!!c&&!!G&&(c.k=='l'?G.li==c.n-1:G.L.daily==c.n&&!!G.L.surv==(c.k=='s'))};
function playDay(li,n=null){DAY=n;go(li)}
function chPlay(){const c=save.ch;c.k=='l'?go(c.n-1):playDay(c.k=='s'?SURV_LI:DAILY_LI,c.n)}
function chDrop(){delete save.ch;store();showMenu()}
// after every game, and at every new wave in Survive
function chWave(){const c=save.ch;if(!chMine()||c.k!='s')return;const w=c.won;chResult(G.wave);if(c.won&&!w){sfx('win');say(`You beat your friend: past wave ${c.v}!`,3.5)}}
function chEnd(win){if(chMine()&&save.ch.k!='s'&&win)chResult(Math.round(G.t))}
function chCard(){
 const a=$('ovin').querySelector('.acts'),c=save.ch;if(!a||!chMine())return;
 const now=c.k=='s'?G.wave:G.win?Math.round(G.t):0,p=document.createElement('p');p.className='got';
 p.innerHTML=now&&chBetter(c,now,c.v)?`<b>Challenge beaten!</b> Your friend: ${chVal(c,c.v)}. You: ${chVal(c,now)}.`:`Your friend: ${chVal(c,c.v)}. ${now==c.v?'Exactly the same! One better wins.':'Not beaten yet.'}`;
 a.before(p);const b=[...a.querySelectorAll('button')].find(b=>/^share\(/.test(b.getAttribute('onclick')||''));if(b&&c.won)b.textContent='Challenge back'}
const chText=c=>c.k=='l'?levelText(c.n-1):c.k=='s'?survText(c.n):dailyText(c.n);
const inApp=()=>!!(navigator.standalone||window.matchMedia&&matchMedia('(display-mode:standalone)').matches),iPhone=()=>/iP(hone|ad|od)/.test(navigator.userAgent||'');
function chRow(){
 const c=save.ch;if(!c)return'';const w=chWait(c),lv=save.done;
 return`<div class="row chal"><span><b class="num">${c.won?'Challenge beaten!':'You have been challenged!'}</b><small>${chName(c)}</small>
  <strong>${c.won?`You: ${chVal(c,c.best)}. Your friend: ${chVal(c,c.v)}.`:`Beat ${chVal(c,c.v)}${c.best?`. Your best: ${chVal(c,c.best)}`:''}`}</strong>${w?`<small>Win ${plur(w,'more level')} to take it on. We will keep it for you.</small>`:''}
  ${iPhone()&&!inApp()&&!c.won?'<button class="lnk" onclick="chCopy(this)">Playing in the app? Copy this challenge</button>':''}</span>
  <span class="go"><button class="main" onclick="${w?`go(${lv})`:c.won?'share(chText(save.ch),this)':'chPlay()'}">${w?`Play level ${lv+1}`:c.won?'Challenge back':'Take it on'}</button><button class="x" onclick="chDrop()" aria-label="Remove this challenge">Remove</button></span></div>`}
async function chCopy(b){const c=save.ch;try{await navigator.clipboard.writeText(chLink(c.k,c.n,c.v));b.textContent='Copied. In the app: Paste a challenge'}catch(e){share(chLink(c.k,c.n,c.v),b)}}
// paste: the button reads what was copied; when the phone does not allow that, or it holds something else, a box to paste in
const chPaste=()=>`<div class="paste"><button class="lnk" onclick="chRead(this)">Got a message from a friend? Paste a challenge</button><span hidden><input id="chin" type="text" autocomplete="off" aria-label="Paste the message here" placeholder="Paste the message here" oninput="chTake(this.value)"><small id="chmsg" role="status"></small></span></div>`;
async function chRead(b){
 let t='';try{t=await navigator.clipboard.readText()}catch(e){}
 if(chParse(t))return chTake(t);const s=b.nextElementSibling;s.hidden=false;$('chmsg').textContent=t?'There is no challenge in what you copied. Copy the whole message first.':'';$('chin').focus()}
function chTake(t){const c=chParse(t);if(!c){$('chmsg').textContent=t?'No challenge in there yet. Copy the whole message, link included.':'';return}chSet(c);showMenu();$('ov').scrollTop=0}
// a link opened while the game is already open: show it in the menu, but never break into a running game
if(typeof addEventListener=='function')addEventListener('hashchange',()=>{if(!chOpen())return;if($('ov').style.display=='block'&&(!G||G.over||!G.t))showMenu();else say('Challenge saved. You find it in the menu.',3.5)});
