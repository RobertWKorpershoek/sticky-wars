// Sticky Wars: tiny synthesized sound effects (WebAudio, no audio files).
// The AudioContext is only created after a user gesture; without WebAudio (or in the simulator) sfx() does nothing.
const SND_KEY='stickywars-geluid';
let AC=null,OUT=null,NOISE=null,muted=false;
try{muted=localStorage.getItem(SND_KEY)=='0'}catch(e){}
const sndLast={},SND_GAP={hit:.06,arrow:.07,spell:.12,heal:.2,boom:.15};
function audioInit(){
 if(AC||muted)return;
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
 try{
  AC=new A();OUT=AC.createGain();OUT.gain.value=.5;OUT.connect(AC.destination);
  NOISE=AC.createBuffer(1,Math.floor(AC.sampleRate*.4),AC.sampleRate);
  const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 }catch(e){AC=null}
}
// resume after suspend or an iOS 'interrupted' state (call, app switch); may be refused outside a user gesture
const quiet=p=>{if(p&&p.catch)p.catch(()=>{})};
function audioResume(){if(AC&&!muted&&AC.state!=='running')quiet(AC.resume())}
function audioUnlock(){audioInit();audioResume()}
if(typeof addEventListener=='function'){
 for(const ev of['pointerdown','touchend','keydown'])addEventListener(ev,audioUnlock,{passive:true});
 addEventListener('pageshow',audioResume);
}
if(typeof document!='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',()=>{if(!document.hidden)audioResume()});
function tone(f,f2,dur,type,vol,delay){
 const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();
 o.type=type;o.frequency.setValueAtTime(f,t);if(f2!=f)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g);g.connect(OUT);o.start(t);o.stop(t+dur+.05);
}
function noise(dur,vol,freq,q){
 const t=AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
 s.buffer=NOISE;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 s.connect(f);f.connect(g);g.connect(OUT);s.start(t);s.stop(t+dur+.02);
}
const SFX={
 hit:v=>{noise(.07,.3*v,1800,1.2);tone(170,90,.08,'square',.05*v)},
 arrow:v=>noise(.1,.16*v,4200,2.5),
 spell:v=>{tone(500,1300,.22,'sine',.1*v);tone(750,1950,.22,'triangle',.04*v)},
 heal:v=>tone(990,1480,.16,'sine',.05*v),
 boom:v=>{noise(.3,.35*v,260,.8);tone(95,40,.28,'sine',.22*v)},
 build:()=>{tone(523,523,.12,'square',.06);tone(784,784,.22,'square',.06,.1)},
 win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,.32,'square',.07,i*.14)),
 lose:()=>[392,330,277,196].forEach((f,i)=>tone(f,f*.97,.45,'triangle',.14,i*.25))
};
// x: world position; sounds outside the camera view are quieter
function sfx(k,x){
 if(G&&G.demo)return; // the fight on an introduction card is silent
 if(!AC||muted||AC.state!='running')return;
 const n=AC.currentTime;if(n-(sndLast[k]||-1)<(SND_GAP[k]||0))return;sndLast[k]=n;
 try{SFX[k](x==null||(x>cam-40&&x<cam+VW+40)?1:.3)}catch(e){}
}
function setMute(m){
 muted=m;try{localStorage.setItem(SND_KEY,m?'0':'1')}catch(e){}
 if(m){if(AC&&AC.state=='running')quiet(AC.suspend())}else audioUnlock();
}
