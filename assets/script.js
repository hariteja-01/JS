const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
// Opening
$('#openSurprise').onclick=()=>{const opening=$('#opening');opening.classList.add('gone');opening.setAttribute('aria-hidden','true');opening.inert=true;document.body.classList.remove('locked');$('#openSurprise').blur();burst(90);setTimeout(()=>$('#celebration').scrollIntoView({behavior:reducedMotion.matches?'auto':'smooth'}),350)};
// Scroll reveal + progress
const obs=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&e.target.classList.add('in')),{threshold:.12});$$('.reveal').forEach(x=>obs.observe(x));
addEventListener('scroll',()=>{$('#progress').style.width=(scrollY/(document.documentElement.scrollHeight-innerHeight)*100)+'%'});
// Generative soft instrumental: user-initiated only
let audioCtx, playing=false, musicTimer, master;
function note(freq,t,d=.9){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.08);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d+.1)}
function musicLoop(){if(!playing)return;const now=audioCtx.currentTime, seq=[[261.6,329.6,392],[220,277.2,329.6],[174.6,261.6,349.2],[196,246.9,392]];seq.forEach((ch,i)=>ch.forEach((n,j)=>note(n,now+i*1.6+j*.08,1.4)));musicTimer=setTimeout(musicLoop,6400)}
$('#music').onclick=async()=>{if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();master=audioCtx.createGain();master.gain.value=.55;master.connect(audioCtx.destination)}if(audioCtx.state==='suspended')await audioCtx.resume();playing=!playing;$('#music').classList.toggle('playing',playing);$('#music').textContent=playing?'❚❚':'♫';$('#music').setAttribute('aria-pressed',String(playing));$('#music').setAttribute('aria-label',playing?'Pause romantic music':'Play romantic music');if(playing)musicLoop();else{clearTimeout(musicTimer);audioCtx.suspend()}};
// candles
let blown=false;function blow(){if(blown)return;blown=true;$('#cake').classList.add('out');$('#wish').classList.add('show');burst(130);$('#micStatus').textContent='Your wish is on its way ✨'}
$('#tapBlow').onclick=blow;$('#micBlow').onclick=async()=>{try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});$('#micStatus').textContent='Now gently blow toward your phone…';const c=new AudioContext(),src=c.createMediaStreamSource(stream),an=c.createAnalyser();an.fftSize=256;src.connect(an);const data=new Uint8Array(an.frequencyBinCount);let start=Date.now();const detect=()=>{an.getByteFrequencyData(data);const avg=data.reduce((a,b)=>a+b,0)/data.length;if(avg>45){stream.getTracks().forEach(t=>t.stop());c.close();blow()}else if(Date.now()-start<10000)requestAnimationFrame(detect);else{$('#micStatus').textContent='Try again, or use “Tap to blow”.';stream.getTracks().forEach(t=>t.stop());c.close()}};detect()}catch(e){$('#micStatus').textContent='Microphone unavailable — “Tap to blow” works beautifully too.'}};
function burst(n=60){if(reducedMotion.matches)return;const colors=['#e8c675','#fff1bf','#efb5b7','#8da3ad'];for(let i=0;i<n;i++){const c=document.createElement('i');c.className='confetti';c.style.left=Math.random()*100+'vw';c.style.background=colors[i%colors.length];c.style.animationDelay=Math.random()*.8+'s';c.style.animationDuration=2.2+Math.random()*2+'s';document.body.append(c);setTimeout(()=>c.remove(),5000)}}
// balloons
const bmsgs=["You are my favourite person.","I'm your biggest cheerleader.","Your dreams matter to me.","Thank you for being my home.","Here's to a lifetime of togetherness."];
$$('.balloon').forEach((b,i)=>b.onclick=()=>{b.classList.add('popped');$('#balloonNote').animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:500});$('#balloonNote').textContent=bmsgs[i];tinyHearts(7)});
function tinyHearts(n=10){if(reducedMotion.matches)return;for(let i=0;i<n;i++){let h=document.createElement('i');h.className='heart';h.textContent='♥';h.style.left=Math.random()*100+'%';h.style.bottom='-30px';h.style.fontSize=10+Math.random()*22+'px';h.style.animationDelay=Math.random()*2+'s';$('#finale').append(h);setTimeout(()=>h.remove(),8000)}}
// Our five real memories — in the exact order and with the exact captions.
const memories=[
 {src:'images/01-best-hug.jpg',caption:'Best Hug infront of camera 😍',emoji:'😍',alt:'Jagan and Samhitha sharing a warm hug in front of a painted street scene',orientation:'portrait',width:960,height:1280},
 {src:'images/02-you-and-me.jpg',caption:'You and me at our World ❣️',emoji:'❣️',alt:'Jagan and Samhitha sitting close together on a white bench surrounded by greenery',orientation:'portrait',width:960,height:1280},
 {src:'images/03-take-a-sip.jpg',caption:'Take a Sip or slip 😁',emoji:'😁',alt:'Jagan and Samhitha standing together on a garden path, with Samhitha holding a drink',orientation:'portrait',width:960,height:1280},
 {src:'images/04-finally-weve-reached.jpg',caption:"Finally we've reached 😌",emoji:'😌',alt:'Jagan and Samhitha posing together in front of a waterfall after reaching their destination',orientation:'landscape',width:1280,height:960},
 {src:'images/05-sreemathi-tho-sreevaaru.jpg',caption:'Sreemathi tho Sreevaaru 😘',emoji:'😘',alt:'Samhitha and Jagan dressed in traditional temple attire, smiling together',orientation:'portrait',width:960,height:1280}
];
const gallery=$('#memoryGallery'),img=$('#memoryImg'),stage=$('#photoStage'),polaroid=$('#polaroid'),caption=$('#photoCaption'),photoNumber=$('#photoNumber'),dots=$('#photoDots'),thumbnails=$('#photoThumbnails'),galleryHint=$('#galleryHint'),lightbox=$('#photoLightbox'),lightboxImg=$('#lightboxImg'),lightboxCaption=$('#lightboxCaption'),lightboxIndex=$('#lightboxIndex');
const emojiFiles={'😍':'1f60d','❣️':'2763','😁':'1f601','😌':'1f60c','😘':'1f618'};
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const pad=n=>String(n).padStart(2,'0');
let currentMemory=0,galleryVisible=false,touchStart=null,suppressStageClickUntil=0;

function buildGalleryControls(){
 memories.forEach((memory,index)=>{
  const preload=new Image();preload.src=memory.src;
  const emojiPreload=new Image();emojiPreload.src=`images/emoji/${emojiFiles[memory.emoji]}.svg`;
  const dot=document.createElement('button');dot.type='button';dot.className='dot';dot.setAttribute('aria-label',`Show memory ${index+1}: ${memory.caption}`);dot.addEventListener('click',()=>showMemory(index));dots.append(dot);
  const thumb=document.createElement('button');thumb.type='button';thumb.className='thumbnail';thumb.setAttribute('aria-label',`Show memory ${index+1}: ${memory.caption}`);thumb.setAttribute('aria-pressed','false');
  const thumbImg=document.createElement('img');thumbImg.src=memory.src;thumbImg.alt='';thumbImg.loading='lazy';thumbImg.decoding='async';thumbImg.width=memory.width;thumbImg.height=memory.height;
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
 lightboxImg.src=memory.src;lightboxImg.alt=memory.alt;lightboxImg.width=memory.width;lightboxImg.height=memory.height;
 renderCaption(lightboxCaption,memory);lightboxIndex.textContent=`Memory ${pad(currentMemory+1)} of ${pad(memories.length)}`;
}

function showMemory(index,animate=true){
 currentMemory=(index+memories.length)%memories.length;
 const memory=memories[currentMemory];
 img.src=memory.src;img.alt=memory.alt;img.width=memory.width;img.height=memory.height;
 polaroid.classList.toggle('is-landscape',memory.orientation==='landscape');
 renderCaption(caption,memory);photoNumber.textContent=`${pad(currentMemory+1)} / ${pad(memories.length)}`;galleryHint.textContent=`Memory ${currentMemory+1} of ${memories.length}`;
 stage.setAttribute('aria-label',`Open memory ${currentMemory+1} in full screen: ${memory.caption}`);
 [...dots.children].forEach((dot,i)=>{dot.classList.toggle('active',i===currentMemory);dot.setAttribute('aria-current',i===currentMemory?'true':'false')});
 [...thumbnails.children].forEach((thumb,i)=>{thumb.classList.toggle('active',i===currentMemory);thumb.setAttribute('aria-pressed',i===currentMemory?'true':'false')});
 const activeThumb=thumbnails.children[currentMemory];
 thumbnails.scrollTo({left:activeThumb.offsetLeft-(thumbnails.clientWidth-activeThumb.offsetWidth)/2,behavior:reducedMotion.matches?'auto':'smooth'});
 if(lightbox.open)updateLightbox();
 if(animate&&!reducedMotion.matches&&img.animate)img.animate([{opacity:.35,transform:'scale(1.012)'},{opacity:1,transform:'scale(1)'}],{duration:420,easing:'ease-out'});
}

function openLightbox(){
 updateLightbox();
 if(typeof lightbox.showModal==='function'){lightbox.showModal();document.body.classList.add('lightbox-open')}
 else window.location.href=memories[currentMemory].src;
}

buildGalleryControls();showMemory(0,false);
$('#prevPhoto').addEventListener('click',()=>showMemory(currentMemory-1));
$('#nextPhoto').addEventListener('click',()=>showMemory(currentMemory+1));
stage.addEventListener('click',()=>{if(Date.now()>=suppressStageClickUntil)openLightbox()});
function closeLightbox(){if(lightbox.open)lightbox.close();document.body.classList.remove('lightbox-open')}
$('#closeLightbox').addEventListener('click',closeLightbox);
$('#lightboxPrev').addEventListener('click',()=>showMemory(currentMemory-1));
$('#lightboxNext').addEventListener('click',()=>showMemory(currentMemory+1));
lightbox.addEventListener('click',event=>{if(event.target===lightbox)closeLightbox()});
lightbox.addEventListener('cancel',()=>document.body.classList.remove('lightbox-open'));
lightbox.addEventListener('close',()=>document.body.classList.remove('lightbox-open'));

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
// reasons
const reasons=["Your intelligence and the way your mind works.","Your determination to achieve your dreams.","Your dedication towards your responsibilities.","Your ability to make ordinary conversations interesting.","Your caring heart, even when you don't express everything.","Your courage to keep moving forward.","The way you make me feel included in your world.","Your ambition inspires me.","Your little silly moments that make me smile.","Simply because you are YOU, and I wouldn't trade you for anyone."];
$('#reasonGrid').innerHTML=reasons.map((r,i)=>`<div class="flip reveal" tabindex="0" role="button"><div class="flip-inner"><div class="flip-face"><div class="num">${String(i+1).padStart(2,'0')}</div><div class="tap">Tap to reveal</div></div><div class="flip-face flip-back">${r}</div></div></div>`).join('');$$('.flip').forEach(x=>{obs.observe(x);x.onclick=()=>x.classList.toggle('open');x.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')x.click()}});
// notes
const notes=["If life gives you a thousand reasons to give up, I'll remind you of the one reason to keep going.","You don't have to be strong every single day. You can always be yourself with me.","I don't just want to celebrate your birthdays. I want to celebrate all your ordinary days too.","Your happiness will always be one of my favourite priorities.","Even on the busiest days, I hope you remember that someone is waiting to hear about your day.","Let's keep growing, laughing, travelling and making memories together.","My favourite place isn't a location. It's wherever I get to be with you."];
const positions=[[62,225,-10],[145,235,8],[98,175,4],[45,145,-6],[150,135,12],[85,95,-12],[135,75,5]];$('#noteChips').innerHTML=notes.map((_,i)=>`<button class="note-chip" style="left:${positions[i][0]}px;top:${positions[i][1]}px;transform:rotate(${positions[i][2]}deg)">Note ${i+1}</button>`).join('');$$('.note-chip').forEach((n,i)=>n.onclick=()=>{n.classList.add('opened');$('#noteText').textContent=notes[i];$('#noteModal').classList.add('show')});$('#closeNote').onclick=()=>$('#noteModal').classList.remove('show');$('#noteModal').onclick=e=>{if(e.target===e.currentTarget)$('#closeNote').click()};
// bucket
const dreams=[['✈️','More beautiful trips together.'],['🗺️','Exploring new places.'],['🌅','Watching sunsets by the sea.'],['🏆',"Celebrating each other's achievements."],['🏡','Building our little world.'],['♡','Growing old together, still teasing each other.']];$('#bucketList').innerHTML=dreams.map(d=>`<div class="dream card reveal" role="button" tabindex="0"><div class="dream-icon">${d[0]}</div><p>${d[1]}</p><div class="check">✓</div></div>`).join('');$$('.dream').forEach(d=>{obs.observe(d);d.onclick=()=>d.classList.toggle('done');d.onkeydown=e=>e.key==='Enter'&&d.click()});
// letter
function openLetter(){$('#letterModal').classList.add('show');burst(45)}$('#openLetter').onclick=openLetter;$('#letterEnvelope').onclick=openLetter;$('#letterEnvelope').onkeydown=e=>e.key==='Enter'&&openLetter();$('#closeLetter').onclick=()=>$('#letterModal').classList.remove('show');$('#letterModal').onclick=e=>{if(e.target===e.currentTarget)$('#closeLetter').click()};
$('#celebrateAgain').onclick=()=>{burst(180);tinyHearts(28)};setInterval(()=>{if($('#finale').getBoundingClientRect().top<innerHeight)tinyHearts(1)},1500);
