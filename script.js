(function(){
var $=function(s){return document.querySelector(s)};
var D={points:0,eaten:0,focus:0,streak:0,last:'',dur:25,tasks:[],history:[],pending:null,cur:null};
try{var r=localStorage.getItem('frogfocus');if(r)Object.assign(D,JSON.parse(r))}catch(e){}
function save(){try{localStorage.setItem('frogfocus',JSON.stringify(D))}catch(e){}}
var S={mode:'idle',dur:D.dur,total:0,left:D.dur*60000,end:0,eatUntil:0,eatLine:'',msg:'',msgUntil:0,sad:false};
var FOODS=[{e:'🍙',n:'Rice ball',c:8,l:'Nom!'},{e:'🧋',n:'Boba',c:15,l:'Slurp slurp!'},{e:'🍜',n:'Ramen',c:24,l:'So warm…'},{e:'🥐',n:'Croissant',c:30,l:'Flaky!!'},{e:'🎂',n:'Cake',c:45,l:'PARTY TIME!'},{e:'🚗',n:'Tiny car',c:80,l:'…crunchy?!'}];
var L={sleep:['zzzz…'],wake:['Let’s go!','I’m awake!'],calm:['You’re doing it!','Nice and steady'],happy:['Keep going!','So proud of you!'],great:['Almost there!!','Don’t stop now!'],joy:['WAAAAH!','Feed me?!'],sad:['Come back soon…'],pause:['I’ll wait here…']};
/* sound + notifications */
var AC=null,muted=false;
try{muted=localStorage.getItem('frogmute')==='1'}catch(e){}
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f,t,d,type,v){var a=ac();if(!a||muted)return;var o=a.createOscillator(),g=a.createGain(),s=a.currentTime+t;
 o.type=type||'square';o.frequency.setValueAtTime(f,s);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v||.07,s+.01);g.gain.exponentialRampToValueAtTime(.0001,s+d);
 o.connect(g);g.connect(a.destination);o.start(s);o.stop(s+d+.02)}
function sfx(n){
 if(n=='start'){tone(523,0,.1);tone(659,.1,.14)}
 if(n=='done'){[523,659,784,1047].forEach(function(f,i){tone(f,i*.14,.22)})}
 if(n=='croak'){tone(140,0,.12,'sawtooth',.09);tone(105,.12,.16,'sawtooth',.09)}
 if(n=='eat'){tone(300,0,.06);tone(220,.09,.06);tone(300,.18,.06);tone(440,.28,.12)}
 if(n=='poor'){tone(160,0,.18)}}
function askNotify(){try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}}
function notify(){try{if('Notification' in window&&Notification.permission==='granted'&&(document.hidden||!document.hasFocus()))(function(){var n=new Notification('Frog Focus 🐸',{body:'Session complete! What did you study? Log it and feed your frog.'});n.onclick=function(){window.focus();n.close()}})()}catch(e){}}
/* frog image: add more poses by pointing a mood at another file, e.g. sleep:'images/frog-sleep.png' */
var BASE_IMG='images/frog.png';
var IMG={sleep:BASE_IMG,wake:BASE_IMG,calm:BASE_IMG,happy:BASE_IMG,great:BASE_IMG,joy:BASE_IMG,eat:BASE_IMG,sad:BASE_IMG};
var frogEl=$('#frog');
function draw(m){var src=IMG[m]||BASE_IMG;if(frogEl.getAttribute('data-s')!==src){frogEl.src=src;frogEl.setAttribute('data-s',src)}}
/* logic */
function today(){return new Date().toLocaleDateString('en-CA')}
function mood(now){
 if(S.eatUntil>now)return 'eat';
 if(S.mode=='idle')return S.sad?'sad':'sleep';
 if(S.mode=='done')return 'joy';
 var p=1-S.left/S.total;return p<.25?'wake':p<.5?'calm':p<.75?'happy':'great'}
function complete(){
 S.mode='done';S.left=0;D.focus+=S.dur;D.points+=S.dur;D.pending={mins:S.dur,ts:Date.now(),task:D.cur};
 var t=today(),y=new Date(Date.now()-864e5).toLocaleDateString('en-CA');
 if(D.last!==t){D.streak=(D.last===y)?D.streak+1:1;D.last=t}
 save();sfx('done');setTimeout(function(){sfx('croak')},650);notify();openModal()}
function fmt(ms){var s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function render(){
 var now=Date.now(),m=mood(now);
 if(S.mode=='run'){S.left=Math.max(0,S.end-now);if(S.left<=0)complete()}
 m=mood(now);
 $('#time').textContent=fmt(S.left);
 document.title=(S.mode=='done'?'🐸 Done! · ':S.mode=='run'||S.mode=='pause'?fmt(S.left)+' · ':'')+'Frog Focus';
 $('#go').textContent=S.mode=='run'?'PAUSE':S.mode=='pause'?'RESUME':'START';
 $('#stage').dataset.m=m;
 draw(m,m=='eat'?Math.floor(now/250)%2:'');
 var lines=S.mode=='pause'&&m!='eat'?L.pause:L[m],txt;
 if(S.msgUntil>now)txt=S.msg;else if(m=='eat')txt=S.eatLine;else txt=lines[Math.floor(now/5000)%lines.length];
 $('#bubble').textContent=txt;
 $('#pts').textContent=D.points;$('#eaten').textContent=D.eaten;
 $('#focus').textContent=D.focus.toLocaleString()+' MINS';$('#streak').textContent=D.streak;
 var busy=S.mode=='run'||S.mode=='pause';
 [].forEach.call(document.querySelectorAll('#durs button'),function(b){b.disabled=busy;b.classList.toggle('on',+b.dataset.d===S.dur)});
 [].forEach.call(document.querySelectorAll('.food'),function(b,i){b.classList.toggle('poor',D.points<FOODS[i].c)})}
function setDur(d){S.dur=d;D.dur=d;S.mode='idle';S.sad=false;S.left=d*60000;save();render()}
$('#go').onclick=function(){
 var now=Date.now();
 if(S.mode=='run'){S.mode='pause';S.left=Math.max(0,S.end-now)}
 else if(S.mode=='pause'){S.mode='run';S.end=now+S.left}
 else{S.mode='run';S.sad=false;S.total=S.dur*60000;S.left=S.total;S.end=now+S.total;sfx('start');askNotify()}
 render()};
$('#reset').onclick=function(){
 var started=(S.mode=='run'||S.mode=='pause')&&S.left<S.total;
 S.mode='idle';S.sad=started;S.left=S.dur*60000;render()};
[15,25,50].forEach(function(d){var b=document.createElement('button');b.textContent=d+'M';b.dataset.d=d;b.onclick=function(){setDur(d)};$('#durs').appendChild(b)});
/* feeding */
function feed(i){
 var f=FOODS[i],now=Date.now();
 if(D.points<f.c){S.msg='Need '+(f.c-D.points)+' more points!';S.msgUntil=now+2200;sfx('poor');render();return}
 D.points-=f.c;D.eaten++;S.eatUntil=now+1800;S.eatLine=f.l;S.msgUntil=0;save();sfx('eat');if(Math.random()<.5)setTimeout(function(){sfx('croak')},420);
 var p=document.createElement('span');p.className='pop';p.textContent=f.e;$('#stage').appendChild(p);setTimeout(function(){p.remove()},950);
 render()}
FOODS.forEach(function(f,i){
 var b=document.createElement('button');b.className='food';b.draggable=true;
 b.innerHTML='<span class="e">'+f.e+'</span><span class="n">'+f.n+'</span><span class="c">'+f.c+'</span>';
 b.ondragstart=function(ev){ev.dataTransfer.setData('text/plain',String(i));ev.dataTransfer.effectAllowed='copy'};
 b.onclick=function(){feed(i)};
 $('#foods').appendChild(b)});
var st=$('#stage');
st.ondragover=function(e){e.preventDefault();st.classList.add('over')};
st.ondragleave=function(){st.classList.remove('over')};
st.ondrop=function(e){e.preventDefault();st.classList.remove('over');var i=parseInt(e.dataTransfer.getData('text/plain'),10);if(FOODS[i])feed(i)};
/* tasks + history */
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var PRI={1:'HIGH',2:'MED',3:'LOW'},editing=null,hEdit=null;
function findTask(id){return D.tasks.filter(function(x){return x.id===id})[0]}
function taskName(id){var t=findTask(id);return t?t.text:''}
function sortedTasks(){return D.tasks.slice().sort(function(a,b){return ((+a.done)-(+b.done))||(a.p-b.p)||(a.t-b.t)})}
function renderTasks(){
 var h='';
 sortedTasks().forEach(function(t){
  if(editing===t.id){h+='<li class="ti"><input class="ei" id="ei" value="'+esc(t.text)+'" maxlength="80"><select id="ep">'+[1,2,3].map(function(p){return '<option value="'+p+'"'+(p===t.p?' selected':'')+'>'+PRI[p]+'</option>'}).join('')+'</select><button data-a="save" data-id="'+t.id+'">SAVE</button><button data-a="cancel">CANCEL</button></li>';return}
  h+='<li class="ti'+(t.done?' done':'')+(D.cur===t.id?' sel':'')+'"><input type="checkbox" data-a="done" data-id="'+t.id+'"'+(t.done?' checked':'')+' aria-label="Done"><span class="pb p'+t.p+'">'+PRI[t.p]+'</span><span class="tx">'+esc(t.text)+(t.n?' <em>· '+t.n+' sessions</em>':'')+'</span><button data-a="focus" data-id="'+t.id+'" title="Focus on this">▶</button><button data-a="edit" data-id="'+t.id+'" title="Edit">✎</button><button data-a="del" data-id="'+t.id+'" title="Delete">✕</button></li>'});
 $('#tlist').innerHTML=h||'<li class="empty">No tasks yet. Add one above!</li>';
 if(editing){var e=$('#ei');if(e)e.focus()}}
function updateCur(){
 var c=$('#cur'),n=D.cur?taskName(D.cur):'';c.hidden=!n;
 c.innerHTML=n?'TASK: '+esc(n)+' <button id="curx" aria-label="Clear task">✕</button>':'';
 var x=$('#curx');if(x)x.onclick=function(){D.cur=null;save();updateCur();renderTasks()}}
$('#tf').onsubmit=function(e){e.preventDefault();var v=$('#tin').value.trim();if(!v)return;
 D.tasks.push({id:uid(),text:v,p:+$('#tpr').value,done:false,t:Date.now(),n:0});$('#tin').value='';save();renderTasks()};
$('#tlist').onclick=function(ev){
 var b=ev.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,id=b.dataset.id,t=findTask(id);
 if(a=='done'&&t){t.done=b.checked;if(t.done&&D.cur===id)D.cur=null}
 if(a=='focus')D.cur=(D.cur===id?null:id);
 if(a=='edit')editing=id;
 if(a=='cancel')editing=null;
 if(a=='save'&&t){t.text=$('#ei').value.trim()||t.text;t.p=+$('#ep').value;editing=null}
 if(a=='del'){D.tasks=D.tasks.filter(function(x){return x.id!==id});if(D.cur===id)D.cur=null}
 save();renderTasks();updateCur()};
$('#tlist').onkeydown=function(ev){
 if(ev.target.id!=='ei')return;
 if(ev.key=='Enter'){ev.preventDefault();$('#tlist [data-a="save"]').click()}
 if(ev.key=='Escape'){$('#tlist [data-a="cancel"]').click()}};
function fmtDT(ts){var d=new Date(ts);return d.toLocaleDateString(undefined,{day:'numeric',month:'short'})+' '+d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}
function renderHistory(){
 var day=new Date().toLocaleDateString('en-CA'),tm=0,tc=0,by={},lab={};
 D.history.forEach(function(x){
  if(new Date(x.ts).toLocaleDateString('en-CA')===day){tc++;tm+=x.mins}
  var k=(x.text||'').trim().toLowerCase();if(k){by[k]=(by[k]||0)+x.mins;if(!lab[k])lab[k]=x.text.trim()}});
 $('#hsum').textContent='TODAY: '+tc+' SESSIONS · '+tm+' MINS';
 var top=Object.keys(by).sort(function(a,b){return by[b]-by[a]}).slice(0,3).map(function(k){return esc(lab[k])+' '+by[k]+'M'}).join(' · ');
 $('#htop').innerHTML=top?'TOP SUBJECTS: '+top:'';
 var h='';
 D.history.slice().reverse().forEach(function(x){
  if(hEdit===x.id){h+='<li class="ti"><span class="dt">'+fmtDT(x.ts)+'</span><input class="ei" id="hei" value="'+esc(x.text)+'" maxlength="80"><button data-a="hsave" data-id="'+x.id+'">SAVE</button><button data-a="hcancel">CANCEL</button></li>';return}
  h+='<li class="ti"><span class="dt">'+fmtDT(x.ts)+'</span><span class="pb pm">'+x.mins+'M</span><span class="tx">'+(x.text?esc(x.text):'<em>(no note)</em>')+'</span><button data-a="hedit" data-id="'+x.id+'" title="Edit">✎</button><button data-a="hdel" data-id="'+x.id+'" title="Delete">✕</button></li>'});
 $('#hlist').innerHTML=h||'<li class="empty">No sessions yet. Finish a focus session to see it here.</li>';
 if(hEdit){var e=$('#hei');if(e)e.focus()}}
$('#hlist').onclick=function(ev){
 var b=ev.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,id=b.dataset.id;
 var x=D.history.filter(function(i){return i.id===id})[0];
 if(a=='hedit')hEdit=id;
 if(a=='hcancel')hEdit=null;
 if(a=='hsave'&&x){x.text=$('#hei').value.trim();hEdit=null}
 if(a=='hdel'){if(!confirm('Delete this session from history?'))return;D.history=D.history.filter(function(i){return i.id!==id})}
 save();renderHistory()};
$('#hlist').onkeydown=function(ev){
 if(ev.target.id!=='hei')return;
 if(ev.key=='Enter'){ev.preventDefault();$('#hlist [data-a="hsave"]').click()}
 if(ev.key=='Escape'){$('#hlist [data-a="hcancel"]').click()}};
$('#hcsv').onclick=function(){
 var rows=[['date','time','minutes','note','task']];
 D.history.forEach(function(x){var d=new Date(x.ts);rows.push([d.toLocaleDateString('en-CA'),d.toLocaleTimeString('en-GB'),x.mins,x.text,x.task?taskName(x.task):''])});
 var csv=rows.map(function(r){return r.map(function(c){return '"'+String(c).replace(/"/g,'""')+'"'}).join(',')}).join('\n');
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='frog-focus-history.csv';a.click()};
function tab(h){$('#vT').hidden=h;$('#vH').hidden=!h;$('#tabT').classList.toggle('on',!h);$('#tabH').classList.toggle('on',h)}
$('#tabT').onclick=function(){tab(false)};$('#tabH').onclick=function(){tab(true)};
/* end-of-session note */
function openModal(){
 if(!D.pending)return;
 $('#mmins').textContent=D.pending.mins;$('#mnote').value=taskName(D.pending.task);
 var subs={};D.history.forEach(function(x){if(x.text)subs[x.text]=1});
 $('#sugg').innerHTML=Object.keys(subs).slice(-8).map(function(s){return '<option value="'+esc(s)+'">'}).join('');
 $('#modal').hidden=false;setTimeout(function(){$('#mnote').focus();$('#mnote').select()},50)}
function logSession(skip){
 var p=D.pending;if(!p)return;
 D.history.push({id:uid(),ts:p.ts,mins:p.mins,text:skip?'':$('#mnote').value.trim(),task:p.task||null});
 var t=p.task?findTask(p.task):null;if(t)t.n=(t.n||0)+1;
 D.pending=null;save();$('#modal').hidden=true;renderHistory();renderTasks()}
$('#mform').onsubmit=function(e){e.preventDefault();logSession(false)};
$('#mskip').onclick=function(){logSession(true)};
document.addEventListener('keydown',function(e){if(e.key=='Escape'&&!$('#modal').hidden)logSession(true)});
renderTasks();renderHistory();updateCur();if(D.pending)openModal();
var mb=$('#mute');
function paintMute(){mb.textContent=muted?'🔇':'🔊'}
mb.onclick=function(){muted=!muted;try{localStorage.setItem('frogmute',muted?'1':'0')}catch(e){}paintMute();if(!muted)sfx('start')};
paintMute();
setInterval(render,250);render();
try{var wk=new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(1)},500)'])));wk.onmessage=render}catch(e){}
})();
