(() => {
'use strict';
let stream=null,context=null,source=null,analyser=null,recorder=null,parts=[],raf=0,session=0;
let mode='idle',voiceMode='auto',silenceAt=0,speechAt=0,startedAt=0,waitStarted=0,interval=0,handler=null,emitState=()=>{},emitError=()=>{},emitLevel=()=>{};
let stopping=false,disposed=false;
function state(next){mode=next;emitState(next)}
function isActive(){return !['idle','disposed'].includes(mode)}
function release(){cancelAnimationFrame(raf);raf=0;clearTimeout(waitStarted);clearTimeout(interval);if(recorder&&recorder.state!=='inactive'){recorder.onstop=null;recorder.stop()}recorder=null;source?.disconnect();source=null;analyser=null;if(stream){stream.getTracks().forEach(track=>track.stop());stream=null}if(context&&context.state!=='closed')context.close().catch(()=>{});context=null;parts=[];stopping=false}
function stop(){if(!isActive()&& !stream)return;session++;release();state('idle');emitLevel(0)}
function getRms(){if(!analyser)return 0;const data=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(data);let power=0;for(const value of data)power+=((value-128)/128)**2;return Math.sqrt(power/data.length)}
function mime(){if(!MediaRecorder.isTypeSupported)return '';return ['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'].find(type=>MediaRecorder.isTypeSupported(type))||''}
function monitor(){if(!isActive()||!analyser)return;const now=performance.now(),rms=getRms();emitLevel(rms);
 if(mode==='listening'){
   if(rms>.043){if(!speechAt)speechAt=now;if(now-speechAt>90)beginPhrase()}
   else speechAt=0;
   if(voiceMode==='auto'&&now-startedAt>30000){emitError('停了好一会儿，我先收起麦克风啦。再点一下可以继续。');stop();return}
 }
 if(mode==='recording'){
   if(rms<.026){if(!silenceAt)silenceAt=now;if(voiceMode==='auto'&&now-silenceAt>850)finishPhrase()}
   else silenceAt=0;
   if(now-startedAt>7900)finishPhrase();
 }
 raf=requestAnimationFrame(monitor)
}
function beginPhrase(){if(mode!=='listening')return;try{clearTimeout(waitStarted);parts=[];const type=mime();recorder=new MediaRecorder(stream,type?{mimeType:type}:undefined);recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};recorder.onerror=()=>{emitError('这句没录好，再说一遍吧。');stop()};recorder.onstop=processPhrase;recorder.start(120);startedAt=performance.now();silenceAt=0;speechAt=0;state('recording')}catch{emitError('浏览器没有启动录音，请重新点麦克风。');stop()}}
function finishPhrase(){if(mode!=='recording'||stopping)return;stopping=true;state('processing');if(recorder?.state==='recording')recorder.stop()}
async function processPhrase(){const current=session,blob=new Blob(parts,{type:recorder?.mimeType||'audio/webm'});recorder=null;parts=[];stopping=false;if(blob.size<900){if(voiceMode==='auto'&&isActive()){state('listening');startedAt=performance.now();return}emitError('这句太短啦，再说一句试试。');release();state('idle');return}
 if(typeof handler==='function'){try{await handler(blob)}catch(error){console.info('Voice reply:',error?.name);emitError('这句话刚才没放出来，点“学你”再试试。')}}
 if(current!==session||disposed)return;
 if(voiceMode==='auto'&&stream){state('listening');speechAt=0;silenceAt=0;startedAt=performance.now();waitStarted=window.setTimeout(()=>{if(mode==='listening')stop()},30000)}else{release();state('idle')}
}
async function start(){if(isActive())return;state('requesting');const current=++session;try{const MediaStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});if(disposed||current!==session){MediaStream.getTracks().forEach(track=>track.stop());return}stream=MediaStream;context=new(window.AudioContext||window.webkitAudioContext)();await context.resume();source=context.createMediaStreamSource(stream);analyser=context.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.24;source.connect(analyser);startedAt=performance.now();speechAt=0;silenceAt=0;state('listening');raf=requestAnimationFrame(monitor);if(voiceMode==='manual')beginPhrase();waitStarted=window.setTimeout(()=>{if(mode==='listening')stop()},30000)}catch(error){if(current!==session)return;release();state('idle');emitError(({NotAllowedError:'允许麦克风权限后，我就能听你说话。',NotFoundError:'没找到麦克风，先检查一下设备。',NotReadableError:'麦克风正忙着呢，等一会儿再试。'}[error.name])||'麦克风没有启动，再点一次试试。')}}
function manual(){if(!isActive())return;if(mode==='listening')beginPhrase();else if(mode==='recording')finishPhrase()}
function toggle(){if(mode==='requesting')return;if(!isActive()){start();return}if(voiceMode==='manual'){manual();return}stop()}
function configure(options={}){handler=options.onPhrase||handler;emitState=options.onState||emitState;emitError=options.onError||emitError;emitLevel=options.onLevel||emitLevel;if(options.voiceMode)voiceMode=options.voiceMode}
function setMode(next){voiceMode=next==='manual'?'manual':'auto';if(voiceMode==='manual'&&mode==='listening'){manual()}}
window.BuddyVoice={configure,setMode,toggle,stop,getMode:()=>mode,isActive};
window.addEventListener('pagehide',()=>{disposed=true;stop()});
window.addEventListener('pageshow',()=>{disposed=false});
})();
