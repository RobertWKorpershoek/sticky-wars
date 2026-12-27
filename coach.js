// Sticky Wars: the first game points things out. The game stands still, a frame shows what is meant, one tap goes on.
// Only in level 1, until you have won it, and every step once (save.coach). It says what things are, not what is best:
// how to win stays for the player to find out.
// [name, when, what to frame (the first one that is visible), title, text]
const COACH=[
 ['gold',()=>G.t>.4,['gold'],'Your gold','It comes in by itself, and every enemy you beat pays. Buy units and buildings with it.'],
 ['know',()=>G.t>.5,['know'],'Your Knowledge','It grows slowly. Spend it under Research on things that last the whole level. A Library makes it grow faster.'],
 ['rain',()=>G.ab<=0,['ab'],'Arrow Rain is ready',()=>`${TOUCH?'Tap here':'Click here or press Q'} to hit every enemy on screen. Then it needs ${AB.cd} seconds to load.`],
 ['hold',()=>G.wave>0,['t-grp','p-grp'],'Groups','Here you give orders. Attack: they walk at the enemy. Hold: they wait together near your base. You can change your mind at any time.']];
let coach=null;
const shown=id=>{const e=$(id);return e.offsetParent!==null||e.getClientRects().length?e:null};
function coachCheck(){
 if(coach||!G||G.li!=0||save.done>0||G.over||G.demo||PZ||OV.style.display=='block')return;
 const s=COACH.find(c=>!save.coach[c[0]]&&c[1]());if(!s)return;
 coach=s;coach.at=performance.now();save.coach[s[0]]=1;store();
 $('ctitle').textContent=s[3];$('ctext').textContent=typeof s[4]=='function'?s[4]():s[4];$('coach').hidden=false;coachPlace();$('cok').focus({preventScroll:true});
}
// frame around the target, the card right under it, or above it when there is no room
function coachPlace(){
 if(!coach)return;const e=coach[2].map(shown).find(Boolean),r=e.getBoundingClientRect(),h=$('chole').style,c=$('ccard'),W=innerWidth,H=Math.min(innerHeight,window.visualViewport?visualViewport.height:1e9);
 h.left=r.left-5+'px';h.top=r.top-5+'px';h.width=r.width+10+'px';h.height=r.height+10+'px';
 const w=Math.min(320,W-24);c.style.width=w+'px';const ch=c.offsetHeight,below=r.bottom+16;
 c.style.left=Math.max(12,Math.min(W-w-12,r.left+r.width/2-w/2))+'px';c.style.top=(below+ch<H-8?below:Math.max(8,r.top-ch-16))+'px';
}
// taps in the first moment are meant for the game (somebody was buying), not for the card
function coachOk(){if(coach&&performance.now()-coach.at>350)coachEnd()}
function coachEnd(){coach=null;$('coach').hidden=true}
