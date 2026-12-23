const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const random=(min,max)=>min+Math.random()*(max-min);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
// Opening
$('#openSurprise').onclick=()=>{const opening=$('#opening');if(opening.classList.contains('gone'))return;surpriseOpened=true;$('#music').disabled=false;resumeMusic();document.querySelector('#introduction').classList.add('in-view');opening.classList.add('gone');opening.setAttribute('aria-hidden','true');opening.inert=true;$('#openSurprise').blur();const enterStory=()=>{document.body.classList.remove('locked');setTimeout(()=>window.Playhead?window.Playhead.scrollTo('#introduction'):$('#introduction').scrollIntoView({behavior:reducedMotion.matches?'auto':'smooth'}),100)};const titleCard=window.BirthdayIntro?.show();if(titleCard&&typeof titleCard.then==='function')titleCard.then(enterStory);else setTimeout(enterStory,2550)};
// Scroll reveal + progress
const obs=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&e.target.classList.add('in')),{threshold:.12});$$('.reveal').forEach(x=>obs.observe(x));
// Prefer the configured local soundtrack; the generated instrumental is a fallback.
let audioCtx, playing=false, musicTimer, master, musicAudio=null, musicFadeTimer=0, musicWasPlayingBeforeMic=false, surpriseOpened=false, musicWanted=false, musicResumeAfterBlow=false, candleBlowComplete=false, musicRequestVersion=0;
function ensureMusic(){
 if(audioCtx)return;
 const AudioContextClass=window.AudioContext||window.webkitAudioContext;
 if(!AudioContextClass)throw new Error('Web Audio is unavailable');
 audioCtx=new AudioContextClass();master=audioCtx.createGain();master.gain.value=.42;master.connect(audioCtx.destination);
}
function note(freq,t,d=.9){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.03,t+.08);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d+.1)}
function musicLoop(){if(!playing)return;const now=audioCtx.currentTime,seq=[[261.6,329.6,392],[220,277.2,349.2],[174.6,261.6,349.2],[196,246.9,392]];seq.forEach((ch,i)=>ch.forEach((n,j)=>note(n,now+i*1.6+j*.08,1.4)));musicTimer=setTimeout(musicLoop,6400)}
function updateMusicButton(){
 $('#music').classList.toggle('playing',playing);$('#music').innerHTML=playing?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14l11-7z"/></svg>';$('#music').setAttribute('aria-pressed',String(playing));$('#music').setAttribute('aria-label',playing?'Pause romantic music':'Play romantic music');
}
function pauseMusic(preserveRequest=false){musicRequestVersion+=1;if(!preserveRequest){musicWanted=false;musicResumeAfterBlow=false;musicWasPlayingBeforeMic=false}playing=false;clearTimeout(musicTimer);clearInterval(musicFadeTimer);if(musicAudio){musicAudio.pause()}else if(audioCtx&&audioCtx.state==='running')audioCtx.suspend().catch(()=>{});updateMusicButton()}
async function resumeMusic(){if(!surpriseOpened)return;musicWanted=true;if(playing)return;const request=++musicRequestVersion;try{if(window.LoveLetterContent?.musicPath){if(!musicAudio){musicAudio=new Audio(window.LoveLetterContent.musicPath);musicAudio.loop=true;musicAudio.preload='auto';musicAudio.addEventListener('error',()=>{$('#music').title='The selected music file could not be loaded'})}musicAudio.volume=0;await musicAudio.play();if(request!==musicRequestVersion)return;playing=true;const started=performance.now();clearInterval(musicFadeTimer);musicFadeTimer=setInterval(()=>{if(!musicAudio||!playing){clearInterval(musicFadeTimer);return}const progress=Math.min(1,(performance.now()-started)/450);musicAudio.volume=.38*progress;if(progress>=1)clearInterval(musicFadeTimer)},30);updateMusicButton();return}ensureMusic();if(audioCtx.state==='suspended')await audioCtx.resume();if(request!==musicRequestVersion)return;playing=true;updateMusicButton();musicLoop()}catch(error){if(request!==musicRequestVersion)return;playing=false;updateMusicButton();$('#music').title='Audio is unavailable in this browser'}}
window.addEventListener('birthday:voice-start',()=>{if(!playing)return;if(musicAudio)musicAudio.volume=.09;else if(master&&audioCtx)master.gain.setTargetAtTime(.08,audioCtx.currentTime,.3)});
window.addEventListener('birthday:voice-end',()=>{if(!playing)return;if(musicAudio)musicAudio.volume=.38;else if(master&&audioCtx)master.gain.setTargetAtTime(.42,audioCtx.currentTime,.5)});
$('#music').onclick=()=>{if(!surpriseOpened)return;if(playing)pauseMusic();else resumeMusic()};
window.addEventListener('birthday:mic-start',()=>{musicWasPlayingBeforeMic=musicWanted;if(musicWanted)pauseMusic(true)});
window.addEventListener('birthday:mic-end',event=>{if(musicWasPlayingBeforeMic){if(event.detail?.completed){if(candleBlowComplete)resumeMusic();else musicResumeAfterBlow=true}else{musicResumeAfterBlow=false;resumeMusic()}}musicWasPlayingBeforeMic=false});
window.addEventListener('pagehide',()=>{pauseMusic();if(audioCtx&&audioCtx.state!=='closed')audioCtx.close().catch(()=>{});audioCtx=null;master=null});

// Candles: the microphone module emits a real birthday:blow event; tap remains a graceful fallback.
let blown=false,blowTimeout=0,wishSparkleTimers=[],candleOutTimers=[],smokeFrame=0;
const smokeEmitters=new Set();
function sparkleWish(){
 const host=$('#wishSparkles');if(!host||reducedMotion.matches)return;
 for(let i=0;i<30;i+=1){const mote=document.createElement('i');mote.style.setProperty('--x',`${random(-150,150)}px`);mote.style.setProperty('--delay',`${random(0,.7)}s`);mote.style.setProperty('--duration',`${random(2.1,3.4)}s`);mote.style.setProperty('--size',`${random(2,5)}px`);host.append(mote);wishSparkleTimers.push(setTimeout(()=>mote.remove(),4300))}
}
function smokeParticle(emitter,born){
 emitter.particles.push({born,x:emitter.width/2+random(-2.5,2.5),y:emitter.height-8,life:random(3500,4000),radius:random(3.2,5.8),growth:random(15,25),drift:random(-13,15),phase:random(0,Math.PI*2),curl:random(5,10),rise:random(25,39)});
}
function spawnSmoke(candle){
 if(!candle||candle.querySelector('.smoke-canvas'))return;
 const canvas=document.createElement('canvas');canvas.className='smoke-canvas';canvas.setAttribute('aria-hidden','true');
 const width=160,height=225,dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
 const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr);candle.append(canvas);
 const emitter={canvas,ctx,width,height,particles:[],start:performance.now(),lastEmit:0,emitUntil:reducedMotion.matches?420:820};
 const now=emitter.start;for(let i=0;i<9;i+=1)smokeParticle(emitter,now-i*38);
 smokeEmitters.add(emitter);ensureSmokeLoop();
 setTimeout(()=>{smokeEmitters.delete(emitter);canvas.remove()},4300);
}
function ensureSmokeLoop(){if(!smokeFrame)smokeFrame=requestAnimationFrame(updateSmoke)}
function updateSmoke(now){
 smokeFrame=0;let keepRunning=false;
 smokeEmitters.forEach(emitter=>{
  const elapsed=now-emitter.start;
  if(elapsed<emitter.emitUntil&&now-emitter.lastEmit>32){smokeParticle(emitter,now);smokeParticle(emitter,now-12);emitter.lastEmit=now}
  const ctx=emitter.ctx;ctx.clearRect(0,0,emitter.width,emitter.height);ctx.save();ctx.globalCompositeOperation='screen';
  emitter.particles=emitter.particles.filter(particle=>{
   const age=now-particle.born;if(age<0)return true;const progress=age/particle.life;if(progress>=1)return false;
   const fade=Math.min(1,age/110)*Math.pow(1-progress,1.25),alpha=.65*fade;
   const x=particle.x+Math.sin(age*.0042+particle.phase)*particle.curl+particle.drift*progress;
   const y=particle.y-particle.rise*(age/1000)-progress*18,radius=particle.radius+particle.growth*progress;
   const glow=ctx.createRadialGradient(x,y,0,x,y,radius);glow.addColorStop(0,`rgba(255,252,240,${alpha})`);glow.addColorStop(.28,`rgba(246,243,229,${alpha*.78})`);glow.addColorStop(.68,`rgba(221,229,238,${alpha*.32})`);glow.addColorStop(1,'rgba(221,229,238,0)');
   ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle=`rgba(255,252,241,${alpha*.72})`;ctx.lineWidth=1.15;ctx.beginPath();ctx.moveTo(x,y+4);ctx.bezierCurveTo(x-particle.curl*.7,y-7,x+particle.curl*.8,y-15,x+Math.sin(age*.003+particle.phase)*particle.curl,y-27);ctx.stroke();
   return true;
  });
  ctx.restore();if(elapsed<emitter.emitUntil||emitter.particles.length)keepRunning=true;
 });
 if(keepRunning)ensureSmokeLoop();
}
function extinguishCandle(candle){if(!candle||candle.classList.contains('is-out'))return;candle.classList.add('is-out');spawnSmoke(candle)}
function completeBlow(){
 candleBlowComplete=true;
 $('#cake').classList.add('out');$('#wish').classList.add('show');$('#wish').setAttribute('aria-hidden','false');$('#tellWish').hidden=false;$('#micStatus').textContent='Your wish is on its way.';sparkleWish();
 if(musicResumeAfterBlow){musicResumeAfterBlow=false;musicWasPlayingBeforeMic=false;resumeMusic()}
}
function blow(source='tap'){
 if(blown)return;blown=true;candleBlowComplete=false;if(musicWanted){musicResumeAfterBlow=true;pauseMusic(true)}$('#cake').classList.add('breathing');document.body.classList.add('wish-made');$('#micStatus').textContent='Your wish is on its way ✨';$('#micBlow').disabled=true;$('#tapBlow').disabled=true;
 const candles=$$('#cake .candle');
 if(reducedMotion.matches){candles.forEach((candle,index)=>candleOutTimers.push(setTimeout(()=>extinguishCandle(candle),index*90)));completeBlow();return}
 clearTimeout(blowTimeout);candles.forEach((candle,index)=>candleOutTimers.push(setTimeout(()=>extinguishCandle(candle),1060+index*110)));blowTimeout=setTimeout(completeBlow,1450);
}
$('#tapBlow').onclick=()=>blow('tap');
$('#tellWish').addEventListener('click',()=>{$('#tellWish').hidden=true;$('#wishReveal').classList.add('show');$('#wishReveal').setAttribute('aria-hidden','false');$('#cakePostscript').hidden=false});
window.addEventListener('birthday:blow',event=>blow(event.detail?.source||'microphone'));
window.addEventListener('pagehide',()=>{clearTimeout(blowTimeout);candleOutTimers.forEach(clearTimeout);candleOutTimers=[];wishSparkleTimers.forEach(clearTimeout);wishSparkleTimers=[];cancelAnimationFrame(smokeFrame);smokeFrame=0;smokeEmitters.forEach(emitter=>emitter.canvas.remove());smokeEmitters.clear()});

function burst(n=60){if(reducedMotion.matches)return;const colors=['#e8c675','#fff1bf','#efb5b7','#8da3ad'];for(let i=0;i<n;i++){const c=document.createElement('i');c.className='confetti';c.style.left=Math.random()*100+'vw';c.style.background=colors[i%colors.length];c.style.animationDelay=Math.random()*.8+'s';c.style.animationDuration=2.2+Math.random()*2+'s';document.body.append(c);setTimeout(()=>c.remove(),5000)}}
// Balloons: organic motion is CSS-driven; each pop releases a tiny local heart burst.
const bmsgs=window.LoveLetterContent?.balloonSecrets||["I still find myself smiling at my phone because of you.","Sometimes, when you're explaining something so seriously, I get distracted thinking about how handsome you are.","Being called your wife is one of my favourite feelings.","Your happiness makes me happy.","If I had to choose again, even knowing all your little habits, I'd still choose you."];
function burstHeartsAt(x,y,count=8){
 if(reducedMotion.matches)return;const host=$('#balloonSet'),rect=host.getBoundingClientRect();
 for(let i=0;i<count;i+=1){const heart=document.createElement('i');heart.className='heart-burst';heart.textContent='♥';heart.style.left=`${x-rect.left}px`;heart.style.top=`${y-rect.top}px`;heart.style.setProperty('--dx',`${random(-70,70)}px`);heart.style.setProperty('--dy',`${random(-95,-35)}px`);heart.style.setProperty('--delay',`${random(0,.12)}s`);heart.style.setProperty('--size',`${random(9,18)}px`);host.append(heart);setTimeout(()=>heart.remove(),1300)}
}
$$('.balloon').forEach((b,i)=>b.addEventListener('click',event=>{
 b.classList.add('popped');$('#balloonNote').animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:500});$('#balloonNote').textContent=bmsgs[i];const rect=b.getBoundingClientRect();burstHeartsAt(event.clientX||rect.left+rect.width/2,event.clientY||rect.top+rect.height/2,9);
}));
function tinyHearts(n=10){if(reducedMotion.matches)return;for(let i=0;i<n;i++){let h=document.createElement('i');h.className='heart';h.textContent='♥';h.style.left=Math.random()*100+'%';h.style.bottom='-30px';h.style.fontSize=10+Math.random()*22+'px';h.style.animationDelay=Math.random()*2+'s';$('#finale').append(h);setTimeout(()=>h.remove(),8000)}}
const featuredNarrow=()=>innerWidth<650;
// Our five real memories — in the exact order and with the exact captions.
const memories=[
 {src:'images/01-best-hug.jpg',caption:'My favourite hug, caught on camera. 😍',emoji:'😍',alt:'Jagan and Samhitha sharing a warm hug in front of a painted street scene',orientation:'portrait',width:960,height:1280},
 {src:'images/02-you-and-me.jpg',caption:'You and me at our World ❣️',emoji:'❣️',alt:'Jagan and Samhitha sitting close together on a white bench surrounded by greenery',orientation:'portrait',width:960,height:1280},
 {src:'images/03-take-a-sip.jpg',caption:'Take a Sip or slip 😁',emoji:'😁',alt:'Jagan and Samhitha standing together on a garden path, with Samhitha holding a drink',orientation:'portrait',width:960,height:1280},
 {src:'images/04-finally-weve-reached.jpg',caption:"Finally we've reached 😌",emoji:'😌',alt:'Jagan and Samhitha posing together in front of a waterfall after reaching their destination',orientation:'landscape',width:1280,height:960},
 {src:'images/05-sreemathi-tho-sreevaaru.jpg',caption:'Sreemathi tho Sreevaaru 😘',emoji:'😘',alt:'Samhitha and Jagan dressed in traditional temple attire, smiling together',orientation:'portrait',width:960,height:1280}
];
const configuredPhotos=window.LoveLetterContent?.photos;if(configuredPhotos?.length===memories.length)memories.forEach((memory,index)=>Object.assign(memory,{src:configuredPhotos[index].src||memory.src,caption:configuredPhotos[index].caption||memory.caption,alt:configuredPhotos[index].alt||memory.alt,focalPoint:configuredPhotos[index].focalPoint||'50% 50%'}));
const gallery=$('#memoryGallery'),img=$('#memoryImg'),stage=$('#photoStage'),polaroid=$('#polaroid'),caption=$('#photoCaption'),photoNumber=$('#photoNumber'),dots=$('#photoDots'),thumbnails=$('#photoThumbnails'),galleryHint=$('#galleryHint'),lightbox=$('#photoLightbox'),lightboxImg=$('#lightboxImg'),lightboxCaption=$('#lightboxCaption'),lightboxIndex=$('#lightboxIndex');
const emojiFiles={'😍':'1f60d','❣️':'2763','😁':'1f601','😌':'1f60c','😘':'1f618'};
const pad=n=>String(n).padStart(2,'0');
let currentMemory=0,galleryVisible=false,touchStart=null,suppressStageClickUntil=0;

function buildGalleryControls(){
 memories.forEach((memory,index)=>{
  const preload=new Image();preload.src=memory.src;
  const emojiPreload=new Image();emojiPreload.src=`images/emoji/${emojiFiles[memory.emoji]}.svg`;
  const dot=document.createElement('button');dot.type='button';dot.className='dot';dot.setAttribute('aria-label',`Show memory ${index+1}: ${memory.caption}`);dot.addEventListener('click',()=>showMemory(index));dots.append(dot);
  const thumb=document.createElement('button');thumb.type='button';thumb.className='thumbnail';thumb.setAttribute('aria-label',`Show memory ${index+1}: ${memory.caption}`);thumb.setAttribute('aria-pressed','false');
  const thumbImg=document.createElement('img');thumbImg.src=memory.src;thumbImg.style.objectPosition=memory.focalPoint||'50% 50%';thumbImg.alt='';thumbImg.loading='lazy';thumbImg.decoding='async';thumbImg.width=memory.width;thumbImg.height=memory.height;
  const number=document.createElement('span');number.textContent=pad(index+1);number.setAttribute('aria-hidden','true');
  thumb.append(thumbImg,number);thumb.addEventListener('click',()=>showMemory(index));thumbnails.append(thumb);
 });
}

function renderCaption(target,memory){
 const words=memory.caption.slice(0,-memory.emoji.length).trimEnd();
 const hiddenEmoji=document.createElement('span');hiddenEmoji.className='sr-only';hiddenEmoji.textContent=memory.emoji;
 const emojiImg=document.createElement('img');emojiImg.className='caption-emoji';emojiImg.src=`images/emoji/${emojiFiles[memory.emoji]}.svg`;emojiImg.alt='';emojiImg.width=36;emojiImg.height=36;emojiImg.setAttribute('aria-hidden','true');
 target.setAttribute('aria-label',memory.caption);target.replaceChildren(document.createTextNode(words+' '),emojiImg,hiddenEmoji);
}

function updateLightbox(){
 const memory=memories[currentMemory];
 lightboxImg.src=memory.src;lightboxImg.alt=memory.alt;lightboxImg.width=memory.width;lightboxImg.height=memory.height;lightboxImg.style.objectPosition=memory.focalPoint||'50% 50%';
 renderCaption(lightboxCaption,memory);lightboxIndex.textContent=`Memory ${pad(currentMemory+1)} of ${pad(memories.length)}`;
}

function showMemory(index,animate=true){
 currentMemory=(index+memories.length)%memories.length;
 const memory=memories[currentMemory];
 const prev=$('#galleryPreviewPrev'),next=$('#galleryPreviewNext');
 if(prev)prev.src=memories[(currentMemory-1+memories.length)%memories.length].src;
 if(next)next.src=memories[(currentMemory+1)%memories.length].src;
 img.src=memory.src;img.alt=memory.alt;img.width=memory.width;img.height=memory.height;img.style.objectPosition=memory.focalPoint||'50% 50%';
 polaroid.classList.toggle('is-landscape',memory.orientation==='landscape');
 renderCaption(caption,memory);photoNumber.textContent=`${pad(currentMemory+1)} / ${pad(memories.length)}`;galleryHint.textContent=`Memory ${currentMemory+1} of ${memories.length}`;
 stage.setAttribute('aria-label',`Open memory ${currentMemory+1} in full screen: ${memory.caption}`);
 [...dots.children].forEach((dot,i)=>{dot.classList.toggle('active',i===currentMemory);dot.setAttribute('aria-current',i===currentMemory?'true':'false')});
 [...thumbnails.children].forEach((thumb,i)=>{thumb.classList.toggle('active',i===currentMemory);thumb.setAttribute('aria-pressed',i===currentMemory?'true':'false')});
 const activeThumb=thumbnails.children[currentMemory];
 thumbnails.scrollTo({left:activeThumb.offsetLeft-(thumbnails.clientWidth-activeThumb.offsetWidth)/2,behavior:reducedMotion.matches?'auto':'smooth'});
 if(lightbox.open)updateLightbox();
 if(animate&&!reducedMotion.matches&&img.animate){img.animate([{opacity:.25,transform:'scale(1.035)',filter:'blur(5px)'},{opacity:1,transform:'scale(1)',filter:'blur(0)'}],{duration:680,easing:'cubic-bezier(.2,.8,.2,1)'});polaroid.animate([{transform:'rotate(-.7deg) scale(.985)'},{transform:'rotate(-.7deg) scale(1)'}],{duration:680,easing:'cubic-bezier(.2,.8,.2,1)'})}
}

function syncModalLock(){document.body.classList.toggle('modal-open',Boolean(document.querySelector('.note-modal.show,.letter-modal.show'))||lightbox.open)}
function openLightbox(){
 updateLightbox();
 if(typeof lightbox.showModal==='function'){lightbox.showModal();document.body.classList.add('lightbox-open');syncModalLock();if(!reducedMotion.matches&&lightbox.animate)lightbox.animate([{opacity:0},{opacity:1}],{duration:320,easing:'ease-out'})}
 else window.location.href=memories[currentMemory].src;
}

buildGalleryControls();showMemory(0,false);
$('#prevPhoto').addEventListener('click',()=>showMemory(currentMemory-1));
$('#nextPhoto').addEventListener('click',()=>showMemory(currentMemory+1));
stage.addEventListener('click',()=>{if(Date.now()>=suppressStageClickUntil)openLightbox()});
function closeLightbox(){if(lightbox.open)lightbox.close();document.body.classList.remove('lightbox-open');syncModalLock()}
$('#closeLightbox').addEventListener('click',closeLightbox);
$('#lightboxPrev').addEventListener('click',()=>showMemory(currentMemory-1));
$('#lightboxNext').addEventListener('click',()=>showMemory(currentMemory+1));
lightbox.addEventListener('click',event=>{if(event.target===lightbox)closeLightbox()});
lightbox.addEventListener('cancel',()=>{document.body.classList.remove('lightbox-open');syncModalLock()});
lightbox.addEventListener('close',()=>{document.body.classList.remove('lightbox-open');syncModalLock()});

stage.addEventListener('touchstart',event=>{if(event.touches.length!==1)return;touchStart={x:event.touches[0].clientX,y:event.touches[0].clientY}},{passive:true});
stage.addEventListener('touchmove',event=>{if(!touchStart||!event.cancelable)return;const dx=event.touches[0].clientX-touchStart.x,dy=event.touches[0].clientY-touchStart.y;if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy))event.preventDefault()},{passive:false});
stage.addEventListener('touchend',event=>{
 if(!touchStart)return;
 const dx=event.changedTouches[0].clientX-touchStart.x,dy=event.changedTouches[0].clientY-touchStart.y;
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.25){suppressStageClickUntil=Date.now()+450;showMemory(currentMemory+(dx<0?1:-1))}
 touchStart=null;
},{passive:true});
stage.addEventListener('touchcancel',()=>{touchStart=null},{passive:true});

new IntersectionObserver(entries=>{galleryVisible=entries[0].isIntersecting},{threshold:.25}).observe(gallery);
document.addEventListener('keydown',event=>{
 if(lightbox.open){if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();showMemory(currentMemory+(event.key==='ArrowRight'?1:-1))}return}
 if(!galleryVisible||event.altKey||event.ctrlKey||event.metaKey)return;
 const active=document.activeElement;if(active&&(active.matches('input,textarea,select')||active.isContentEditable))return;
 if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();showMemory(currentMemory+(event.key==='ArrowRight'?1:-1))}
});
// Ten little reasons — original copy, richer stagger and accessible flip state.
const reasons=window.LoveLetterContent?.loveReasons||[];
const reasonTitles=window.LoveLetterContent?.reasonTitles||[];
$('#reasonGrid').innerHTML=reasons.map((r,i)=>`<div class="flip reveal tilt" style="--i:${i}" tabindex="0" role="button" aria-pressed="false" aria-label="Reveal: ${reasonTitles[i]}"><div class="flip-inner"><div class="flip-face"><div class="num">${String(i+1).padStart(2,'0')}</div><div class="reason-prompt">${reasonTitles[i]}</div><div class="tap">Open this little note</div></div><div class="flip-face flip-back">${r}</div></div></div>`).join('');
const secretReason=document.createElement('p');secretReason.className='secret-reason';secretReason.innerHTML='<span>One more thing…</span><br>Actually, I lied. There are far more than ten. I just didn’t want you spending your entire birthday reading a website.';secretReason.hidden=true;$('#reasonGrid').after(secretReason);
$$('.flip').forEach(x=>{obs.observe(x);x.addEventListener('click',()=>{const open=x.classList.toggle('open');x.setAttribute('aria-pressed',String(open));if($$('.flip[aria-pressed="true"]').length===10)secretReason.hidden=false});x.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();x.click()}})});

// Seven folded love notes — original copy, unfolding paper and individual reveals.
const notes=window.LoveLetterContent?.notes||["If I could, I'd come sit beside you right now, hold your hand and talk about absolutely nothing. Until then, imagine the biggest hug from your wife.","You've done enough for today. You don't have to be strong every single minute. Rest, my love. Tomorrow can wait.","I wish you could borrow my eyes for a moment and see the capable, intelligent and wonderful man I see every day. I believe in you.","I knew you could do it! I am so unbelievably proud of you. Now please come and tell me every little detail.","Okay, Mr. Husband. I might still be a little annoyed. But I love you. Let's talk, listen to each other, and remember it's always us against the problem.","Consider this an official invitation to come a little closer. Your wife would like a very long hug.","Nothing special happened today. I just wanted to remind you that being married to you makes even an ordinary day feel a little more beautiful."];
// Center points are expressed in the jar's inner 230×300 coordinate space (see #noteChips).
// Staggered two-column rows keep a little air around each folded card while filling the glass.
const positions=[[28,16,-8],[73,18,6],[68,39,-5],[30,37,9],[33,62,-7],[71,60,4],[50,83,-3]];
const noteModal=$('#noteModal');noteModal.setAttribute('role','dialog');noteModal.setAttribute('aria-modal','true');noteModal.setAttribute('aria-label','A little love note');
$('#noteChips').innerHTML=notes.map((_,i)=>`<button class="note-chip tilt" type="button" aria-label="Open love note ${i+1}" style="--note-x:${positions[i][0]}%;--note-y:${positions[i][1]}%;--rest-rotate:${positions[i][2]}deg"><span>Note ${i+1}</span></button>`).join('');
function openNote(index){const chip=$$('.note-chip')[index];chip.classList.add('opened');$('#noteText').textContent=notes[index];noteModal.classList.add('show');syncModalLock();if(!reducedMotion.matches&&noteModal.querySelector('.paper').animate)noteModal.querySelector('.paper').animate([{opacity:0,transform:'perspective(900px) rotateX(-18deg) scaleY(.82)'},{opacity:1,transform:'perspective(900px) rotateX(0) scaleY(1)'}],{duration:620,easing:'cubic-bezier(.2,.8,.2,1)'})}
function closeNote(){noteModal.classList.remove('show');syncModalLock()}
$$('.note-chip').forEach((note,index)=>note.addEventListener('click',()=>openNote(index)));
$('#closeNote').addEventListener('click',closeNote);noteModal.addEventListener('click',event=>{if(event.target===noteModal)closeNote()});

function bindTilt(element){
 element.addEventListener('pointermove',event=>{
  if(reducedMotion.matches||event.pointerType==='touch')return;
  const rect=element.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;
  element.style.setProperty('--mx',`${x*100}%`);element.style.setProperty('--my',`${y*100}%`);
  element.style.setProperty('--tilt-x',`${(0.5-y)*6}deg`);element.style.setProperty('--tilt-y',`${(x-0.5)*8}deg`);element.classList.add('is-hovered');
 },{passive:true});
 element.addEventListener('pointerleave',()=>{element.classList.remove('is-hovered');element.style.setProperty('--tilt-x','0deg');element.style.setProperty('--tilt-y','0deg')},{passive:true});
}
$$('.tilt').forEach(bindTilt);

// The letter — original words untouched; the envelope and paper now unfold cinematically.
const letterModal=$('#letterModal'),letterEnvelope=$('#letterEnvelope');letterModal.setAttribute('role','dialog');letterModal.setAttribute('aria-modal','true');letterModal.setAttribute('aria-label','A letter from Samhitha');
function openLetter(){
 if(letterModal.classList.contains('show')||letterEnvelope.classList.contains('opening'))return;
 letterEnvelope.classList.add('opening');
 setTimeout(()=>{letterModal.classList.add('show');syncModalLock();[...letterModal.querySelector('.letter-paper').children].forEach((child,index)=>child.style.setProperty('--i',index));burst(45);if(!reducedMotion.matches&&letterModal.querySelector('.letter-paper').animate)letterModal.querySelector('.letter-paper').animate([{opacity:0,transform:'perspective(1200px) rotateX(-12deg) translateY(35px) scale(.96)'},{opacity:1,transform:'perspective(1200px) rotateX(0) translateY(0) scale(1)'}],{duration:850,easing:'cubic-bezier(.16,1,.3,1)'})},reducedMotion.matches?0:520);
}
function closeLetter(){letterModal.classList.remove('show');letterEnvelope.classList.remove('opening');syncModalLock()}
$('#openLetter').addEventListener('click',openLetter);letterEnvelope.addEventListener('click',openLetter);letterEnvelope.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openLetter()}});$('#closeLetter').addEventListener('click',closeLetter);letterModal.addEventListener('click',event=>{if(event.target===letterModal)closeLetter()});
document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;if(noteModal.classList.contains('show'))closeNote();else if(letterModal.classList.contains('show'))closeLetter()});

// Cinematic hero light and restrained parallax.
const heroParticles=$('#heroParticles');
for(let i=0;i<(featuredNarrow()?12:18);i+=1){const mote=document.createElement('i');mote.style.setProperty('--x',`${random(2,98)}%`);mote.style.setProperty('--y',`${random(8,92)}%`);mote.style.setProperty('--size',`${random(1,3)}px`);mote.style.setProperty('--duration',`${random(7,14)}s`);mote.style.setProperty('--delay',`${random(-12,0)}s`);mote.style.setProperty('--drift',`${random(-35,35)}px`);heroParticles.append(mote)}
new IntersectionObserver(entries=>{heroParticles.classList.toggle('in-view',entries[0].isIntersecting)},{threshold:.2}).observe($('#hero'));
// Lenis + the central Playhead own scrolling, progress, pointer parallax and chapter state.
// This block intentionally avoids a second animation loop.

// Finale ambience only runs while the section is visible.
const finale=$('#finale'),finalePetals=$('#finalePetals');
for(let i=0;i<(innerWidth<650?8:12);i+=1){const petal=document.createElement('i');petal.className='finale-petal';petal.style.setProperty('--x',`${random(4,96)}%`);petal.style.setProperty('--duration',`${random(10,18)}s`);petal.style.setProperty('--delay',`${random(-18,0)}s`);petal.style.setProperty('--drift',`${random(-70,70)}px`);petal.style.setProperty('--size',`${random(6,12)}px`);finalePetals.append(petal)}
let finaleVisible=false,finaleHeartTimer=0;
new IntersectionObserver(entries=>{finaleVisible=entries[0].isIntersecting;finale.classList.toggle('finale-awake',finaleVisible);clearInterval(finaleHeartTimer);if(finaleVisible&&!reducedMotion.matches)finaleHeartTimer=setInterval(()=>tinyHearts(1),2400)},{threshold:.28}).observe(finale);

// One canvas engine, one animation loop, carefully staged reveals.
const stageClasses=['stage-night','stage-heart','stage-fireworks','stage-romance','stage-message','stage-final'];
function resetCelebrationStages(){stageClasses.forEach(name=>finale.classList.remove(name));finale.classList.remove('celebration-complete');$$('.heart',finale).forEach(heart=>heart.remove());clearInterval(finaleHeartTimer)}
window.addEventListener('birthday:celebration-stage',event=>{
 const stage=event.detail.stage;
 if(stage==='night')finale.classList.add('stage-night');
 else if(stage==='heart')finale.classList.add('stage-heart');
 else if(stage==='fireworks')finale.classList.add('stage-fireworks');
 else if(stage==='romance')finale.classList.add('stage-romance');
 else if(stage==='message'){finale.classList.add('stage-message');$('#celebrationStatus').textContent='One lifetime. A million memories. Endless reasons to choose you.'}
 else if(stage==='finale'){finale.classList.add('stage-final');$('#celebrationStatus').textContent='Happy Birthday, My Love!'}
 else if(stage==='complete'){finale.classList.add('celebration-complete');$('#celebrationStatus').textContent='Happy Birthday, My Love! Forever yours, Samhitha.'}
});
$('#celebrateAgain').addEventListener('click',()=>{
 const second=document.body.classList.contains('celebrating');document.body.classList.add('celebrating');resetCelebrationStages();if(window.Playhead)window.Playhead.scrollTo('#finale');else finale.scrollIntoView({behavior:reducedMotion.matches?'auto':'smooth',block:'start'});$('#celebrationStatus').textContent=second?'Again and again, always you.':'A little universe of us…';
 if(window.BirthdayCelebration)window.BirthdayCelebration.start(second?'finale':'grand',{allowMotion:true});else{finale.classList.add('stage-message','stage-final');if(!reducedMotion.matches){burst(180);tinyHearts(28)}}
});
window.addEventListener('pagehide',()=>{clearInterval(finaleHeartTimer);window.BirthdayCelebration?.stop()});
