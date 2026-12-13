(() => {
'use strict';
const $=id=>document.getElementById(id),app=$('app'),stage=$('stage'),bubble=$('bubble'),status=$('status'),mic=$('mic');
const day=new Date().toLocaleDateString('en-CA');
let state={happy:65,food:72,energy:86,day};
try{const s=JSON.parse(localStorage.getItem('my-buddy')||'null');if(s?.day===day)for(const k of ['happy','food','energy'])if(Number.isFinite(s[k]))state[k]=Math.max(0,Math.min(100,s[k]))}catch{}
let sleeping=false,sound=true,volume=.75,ctx=null,analyser=null,micNode=null,source=null,voiceBuffer=null,voiceUrl='',audio=null;
let stream=null,recorder=null,session=0,mode='idle',stopTimer=0,mouthFrame=0,toastTimer=0,bubbleTimer=0,reactionTimer=0,disposed=false,installPrompt=null,lastFocus=null;
const timers=new Set();
function later(fn,ms){const t=setTimeout(()=>{timers.delete(t);if(!disposed)fn()},ms);timers.add(t);return t}
function save(){try{localStorage.setItem('my-buddy',JSON.stringify(state))}catch{}}
function render(){for(const key of ['happy','food','energy']){$(key+'Bar').style.width=state[key]+'%';$(key+'Value').textContent=Math.round(state[key])+'%'}save()}
function boost(key,n){state[key]=Math.max(0,Math.min(100,state[key]+n));render()}
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=later(()=>$('toast').hidden=true,3500)}
function say(text){bubble.textContent=text;status.textContent=text;clearTimeout(bubbleTimer);bubbleTimer=later(()=>{if(mode==='idle'&&!sleeping){bubble.textContent='还有什么想一起玩的？';status.textContent='试试摸头、挠肚子、点脚丫'}},4500)}
function react(kind,ms=1600){stage.className='stage';void stage.offsetWidth;stage.classList.add('react-'+kind);clearTimeout(reactionTimer);reactionTimer=later(()=>stage.className='stage',ms)}
function particle(emoji,n=4){for(let i=0;i<n;i++)later(()=>{const e=document.createElement('span');e.className='particle';e.textContent=emoji;e.style.left=30+Math.random()*40+'%';e.style.top=35+Math.random()*35+'%';stage.append(e);later(()=>e.remove(),1900)},i*110)}
function audioContext(){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Audio unavailable');if(!ctx||ctx.state==='closed')ctx=new C();if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx}
function chime(base=600){if(!sound||volume===0)return;try{const c=audioContext(),o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.frequency.setValueAtTime(base,t);o.frequency.exponentialRampToValueAtTime(base*1.3,t+.12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.06*volume,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g);g.connect(c.destination);o.start();o.stop(t+.22);o.onended=()=>{o.disconnect();g.disconnect()}}catch{}}
function wake(){sleeping=false;app.classList.remove('sleeping');$('sleep-label').textContent='睡觉';say('睡醒啦！我们接着玩吧。')}
function ready(){if(sleeping)wake()}
const lines={pet:['嘿嘿，再摸一下嘛～','摸摸头，烦恼都溜走啦！','今天见到你真开心！'],belly:['哈哈哈，好痒好痒！','肚皮要被你笑飞啦！'],feet:['哎呀，脚丫也怕痒！','蹦一下，你抓不到我～']};
function touch(kind){ready();const a=lines[kind];say(a[Math.floor(Math.random()*a.length)]);boost('happy',5);react(kind==='pet'?'pet':kind==='belly'?'tickle':'foot');particle(kind==='pet'?'♥':'✨',3);chime(kind==='belly'?850:650)}
for(const [id,kind] of [['touch-head','pet'],['touch-belly','belly'],['touch-feet','feet'],['pet','pet']]){$(id).addEventListener('click',()=>touch(kind));if(id.startsWith('touch'))$(id).addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();touch(kind)}})}
function sheet(id){lastFocus=document.activeElement;$(id).hidden=false;$(id).querySelector('button').focus()}
function closeSheets(){document.querySelectorAll('.sheet-backdrop').forEach(e=>e.hidden=true);lastFocus?.focus()}
$('feed').addEventListener('click',()=>sheet('food-sheet'));$('settings').addEventListener('click',()=>sheet('settings-sheet'));
document.querySelectorAll('[data-close]').forEach(e=>e.addEventListener('click',closeSheets));
document.querySelectorAll('.sheet-backdrop').forEach(e=>e.addEventListener('click',event=>{if(event.target===e)closeSheets()}));
document.addEventListener('keydown',e=>{const s=document.querySelector('.sheet-backdrop:not([hidden])');if(!s)return;if(e.key==='Escape')closeSheets();if(e.key==='Tab'){const a=[...s.querySelectorAll('button,input,select')],first=a[0],last=a[a.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
const foods={apple:['🍎',18],cookie:['🍪',12],milk:['🥛',15]};
document.querySelectorAll('[data-food]').forEach(b=>b.addEventListener('click',()=>{ready();closeSheets();const [emoji,gain]=foods[b.dataset.food];boost('food',gain);boost('happy',5);say('啊呜～真好吃，谢谢你！');react('feed');const e=document.createElement('span');e.className='snack-float';e.textContent=emoji;stage.append(e);later(()=>e.remove(),1400);particle('♥',2);chime(740)}));
$('bath').addEventListener('click',()=>{ready();boost('happy',6);say('泡泡时间！洗完香喷喷～');react('bath',2200);particle('🫧',12);chime(890)});
$('dance').addEventListener('click',()=>{ready();boost('happy',9);boost('energy',-6);say('左边～右边～一起摇摆！');react('dance',3400);particle('♪',7);[500,630,750,630].forEach((n,i)=>later(()=>chime(n),i*210))});
$('sleep').addEventListener('click',()=>{if(mode!=='idle'){toast('等这句话说完，再休息吧');return}if(sleeping){wake();return}sleeping=true;clearTimeout(bubbleTimer);app.classList.add('sleeping');$('sleep-label').textContent='叫醒';say('呼……晚安，陪我休息一会儿。');boost('energy',10)});
$('sound').addEventListener('click',()=>{sound=!sound;$('sound').textContent=sound?'♫':'♩';$('sound').setAttribute('aria-label',sound?'关闭音效':'开启音效');toast(sound?'互动音效已开启':'互动音效已关闭')});
$('volume').addEventListener('input',e=>{volume=+e.target.value/100;if(audio)audio.volume=volume;if(source?.buddyGain)source.buddyGain.gain.value=volume});
function mouth(value){$('mouth').setAttribute('ry',String(3+value*10));$('tongue').setAttribute('ry',String(1+value*4));$('tongue').setAttribute('cy',String(257+value*3))}
function stopMouth(){cancelAnimationFrame(mouthFrame);mouthFrame=0;mouth(0)}
function animateMouth(){stopMouth();const a=analyser,data=a?new Uint8Array(a.fftSize):null;function frame(t){if(mode!=='playing'){mouth(0);return}let level=.35+.35*Math.sin(t*.024);if(a){a.getByteTimeDomainData(data);let power=0;for(const x of data)power+=((x-128)/128)**2;level=Math.min(1,Math.sqrt(power/data.length)*7)}mouth(Math.max(0,level));mouthFrame=requestAnimationFrame(frame)}mouthFrame=requestAnimationFrame(frame)}
function ui(next){mode=next;const busy=next==='requesting'||next==='processing';mic.disabled=busy;app.classList.toggle('listening',next==='recording');app.classList.toggle('talking',next==='playing');mic.setAttribute('aria-pressed',String(next==='recording'));mic.setAttribute('aria-label',next==='recording'?'结束录音':'开始录音');$('mic-label').textContent=next==='requesting'?'请允许':next==='recording'?'说完啦':next==='processing'?'学一学':'说句话'}
function cleanupInput(){if(micNode){micNode.disconnect();micNode=null}if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
function stopPlayback(){if(source){source.onended=null;try{source.stop()}catch{}source.disconnect();source.buddyGain?.disconnect();source=null}if(audio){audio.pause();audio.onended=null;audio=null}if(window.speechSynthesis)window.speechSynthesis.cancel();analyser=null;stopMouth();if(mode==='playing')ui('idle')}
async function playVoice(){
 if(mode==='recording'||mode==='requesting'||mode==='processing')return;
 if(!voiceBuffer&&!voiceUrl){demoVoice();return}
 stopPlayback();ready();say('我来学你说话，听好啦！');
 try{if(voiceBuffer){const c=audioContext();await c.resume();const s=c.createBufferSource(),gain=c.createGain();analyser=c.createAnalyser();analyser.fftSize=256;s.buffer=voiceBuffer;s.playbackRate.value=+$('pitch').value;gain.gain.value=volume;s.connect(analyser);analyser.connect(gain);gain.connect(c.destination);s.buddyGain=gain;source=s;s.onended=()=>{if(source===s){s.disconnect();gain.disconnect();source=null;analyser=null;ui('idle');stopMouth();status.textContent='学会啦！还想听就点“学你”'}};ui('playing');s.start();animateMouth()}
 else{audio=new Audio(voiceUrl);audio.playbackRate=+$('pitch').value;audio.preservesPitch=false;audio.webkitPreservesPitch=false;audio.volume=volume;audio.onended=()=>{ui('idle');stopMouth();status.textContent='学会啦，点“学你”再听一次'};ui('playing');await audio.play();animateMouth()}
 }catch{ui('idle');stopMouth();toast('录音留在这里了，点“学你”重新播放')}
}
function demoVoice(){if(!window.speechSynthesis){say('点中间的麦克风，我就能学你说话。');return}stopPlayback();ready();const s=new SpeechSynthesisUtterance('慌啥子嘛，慢慢来。你说什么，我就学什么。');s.lang='zh-CN';s.pitch=1.3;s.rate=1.05;s.volume=volume;const voices=speechSynthesis.getVoices(),voice=voices.find(v=>v.lang.toLowerCase().startsWith('zh'));if(voice)s.voice=voice;s.onstart=()=>{ui('playing');animateMouth()};s.onend=s.onerror=()=>{ui('idle');stopMouth()};say('慌啥子嘛，慢慢来～');speechSynthesis.speak(s)}
async function startRecording(){
 if(mode==='requesting'||mode==='processing')return;
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('录音需要在新版手机浏览器或 HTTPS 页面里使用');return}
 ready();stopPlayback();ui('requesting');const id=++session;
 try{const c=audioContext();await c.resume();const acquired=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
 if(disposed||id!==session){acquired.getTracks().forEach(t=>t.stop());return}
 stream=acquired;const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));const r=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);recorder=r;const parts=[];
 r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
 r.onerror=()=>{session++;clearTimeout(stopTimer);cleanupInput();ui('idle');toast('刚才录音中断了，请再试一次')};
 r.onstop=async()=>{clearTimeout(stopTimer);cleanupInput();if(disposed||id!==session)return;ui('processing');try{const blob=new Blob(parts,{type:r.mimeType});if(blob.size<100){ui('idle');toast('录音太短啦，试着说一句话');return}if(voiceUrl)URL.revokeObjectURL(voiceUrl);voiceUrl=URL.createObjectURL(blob);voiceBuffer=null;try{voiceBuffer=await ctx.decodeAudioData(await blob.arrayBuffer())}catch{}if(disposed||id!==session)return;boost('happy',6);ui('idle');await playVoice()}catch{ui('idle');toast('这次没有听清，再录一次吧')}};
 r.start(200);ui('recording');say('我在听！说完再点一次麦克风。');status.textContent='正在录音 · 最多 8 秒';stopTimer=later(stopRecording,8000);
 }catch(error){if(id!==session)return;cleanupInput();ui('idle');const errors={NotAllowedError:'请允许麦克风访问，再点一次“说句话”',NotFoundError:'没有找到麦克风，请检查设备',NotReadableError:'麦克风正被其他应用使用'};say('没关系，我们还可以一起玩。');toast(errors[error.name]||'麦克风暂时没有启动，请再试一次')}
}
function stopRecording(){clearTimeout(stopTimer);if(recorder?.state==='recording'){ui('processing');status.textContent='让我学一学……';recorder.stop()}}
mic.addEventListener('click',()=>mode==='recording'?stopRecording():startRecording());
$('replay').addEventListener('click',()=>{if(['requesting','recording','processing'].includes(mode)){toast('先结束这次录音，再听我说话');return}playVoice()});
$('pitch').addEventListener('change',()=>{if(source)source.playbackRate.value=+$('pitch').value;if(audio)audio.playbackRate=+$('pitch').value});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install-help').textContent='可以添加到主屏幕，像独立小应用一样打开。'});
$('install').addEventListener('click',async()=>{if(installPrompt){const p=installPrompt;installPrompt=null;await p.prompt();await p.userChoice}else toast('iPhone：Safari 分享 → 添加到主屏幕。安卓：浏览器菜单 → 安装应用 / 添加到主屏幕。')});
const restTimer=setInterval(()=>{if(disposed)return;if(sleeping)boost('energy',2);else{boost('food',-1);boost('energy',-1)}},60000);
function cancelActive(){session++;clearTimeout(stopTimer);if(recorder?.state==='recording')recorder.stop();cleanupInput();stopPlayback();ui('idle')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelActive()});
window.addEventListener('pagehide',()=>{disposed=true;cancelActive();clearInterval(restTimer);for(const t of timers)clearTimeout(t);if(voiceUrl)URL.revokeObjectURL(voiceUrl);if(ctx?.state!=='closed')ctx?.close().catch(()=>{})});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
render();ui('idle');
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
