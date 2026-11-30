// ElfOS prototype logic. All state lives in memory; mock data only.
'use strict';
const $=s=>document.querySelector(s);
const root=document.documentElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmtM=n=>n>=1000?(n/1000).toFixed(2)+' bn':n.toFixed(n<10?1:0)+' m';
let toastT;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),3200)}

/* ---------- Christmas readiness (millions of gifts) ---------- */
const G={plan:2400,built:2121.6,wrapped:1970.4,loaded:1869.6,stocked:1567.2};
const PLAN_TODAY=76.9;
const MILES=[['built','Toys built'],['wrapped','Wrapped and tagged'],['loaded','Loaded on the sleigh'],['stocked','Stocked at city depots']];
const readiness=()=>Math.min(MILES.reduce((a,m)=>a+G[m[0]]/G.plan,0)/4*100,100);
function paintReady(){
  const r=readiness(),parts=r.toFixed(2).split('.'),d=r-PLAN_TODAY;
  root.style.setProperty('--pct',r.toFixed(2));root.style.setProperty('--plan',PLAN_TODAY);
  $('#pctBig').innerHTML=parts[0]+'<small>.'+parts[1]+'%</small>';
  $('#miniPct').textContent=r.toFixed(1)+'%';
  $('#candy').setAttribute('aria-valuenow',r.toFixed(2));
  $('#ahead').textContent=Math.abs(d).toFixed(1)+' points '+(d>=0?'ahead of plan':'behind plan');
  $('#readySub').textContent=fmtM(G.plan)+' gifts planned, '+fmtM(G.stocked)+' already waiting at city depots.';
  $('#miles').innerHTML=MILES.map(m=>{const p=G[m[0]]/G.plan*100;return '<div class="mile"><span>'+m[1]+'</span><b class="num">'+p.toFixed(1)+'%</b><div class="t"><i style="width:'+p+'%"></i></div></div>'}).join('');
}

/* ---------- Santa tracker ---------- */
const merc=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360));
const proj=(lat,lon)=>[(lon+180)/360*WORLD.W,(WORLD.yTop-merc(lat))/(WORLD.yTop-WORLD.yBot)*WORLD.H];
const STOPS=[['Auckland',-36.85,174.76,1.1],['Sydney',-33.87,151.21,2.3],['Tokyo',35.68,139.69,3.9],['Shanghai',31.23,121.47,4.4],['Singapore',1.35,103.82,1.6],['Delhi',28.61,77.21,4.8],['Dubai',25.2,55.27,1.2],['Nairobi',-1.29,36.82,1.9],['Cairo',30.04,31.24,3.1],['Budapest',47.5,19.04,0.9],['Lagos',6.52,3.38,3.6],['London',51.51,-0.13,2.7],['Reykjavík',64.15,-21.94,0.2],['São Paulo',-23.55,-46.63,3.8],['New York',40.71,-74.01,3.2],['Mexico City',19.43,-99.13,3.4],['Los Angeles',34.05,-118.24,2.5],['Anchorage',61.22,-149.9,0.3],['Honolulu',21.31,-157.86,0.4]]
  .map((s,i)=>{const p=proj(s[1],s[2]);return{i,name:s[0],x:p[0],y:p[1],m:s[3],state:'wait'}});
const N=STOPS.length;
const PTS=[[STOPS[0].x+24,-24]].concat(STOPS.map(s=>[s.x,s.y]),[[STOPS[N-1].x-30,-24]]);
const SEGS=PTS.slice(0,-1).map((a,k)=>{const b=PTS[k+1],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;let nx=dy/len,ny=-dx/len;if(ny>0){nx=-nx;ny=-ny}const h=Math.min(len*.22,46);return{a,b,c:[(a[0]+b[0])/2+nx*h,(a[1]+b[1])/2+ny*h],len}});
const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
const quad=(s,t)=>lerp(lerp(s.a,s.c,t),lerp(s.c,s.b,t),t);
const f1=p=>p[0].toFixed(1)+' '+p[1].toFixed(1);
const segD=(s,t)=>'M'+f1(s.a)+'Q'+f1(t>=1?s.c:lerp(s.a,s.c,t))+' '+f1(t>=1?s.b:quad(s,t));
const SLOW=3; // tracker pace: 1 is the original speed, higher is slower
const T={seg:0,t:0,phase:'fly',hold:0,run:7,paused:false,sel:null};
let MK=1;
function drawMap(){
  let d='';
  WORLD.mask.forEach((hex,r)=>{const y=(WORLD.y0+r*WORLD.rowH).toFixed(1),off=(r%2?.75:.25);
    for(let i=0;i<hex.length;i++){const v=parseInt(hex[i],16);for(let b=0;b<4;b++)if(v&(8>>b))d+='M'+((i*4+b+off)*WORLD.pitch).toFixed(1)+' '+y+'h0'}});
  $('#land').setAttribute('d',d);
  $('#plan').setAttribute('d',SEGS.map(s=>segD(s,1)).join(''));
  const w=$('#map').getBoundingClientRect().width||560;MK=Math.max(1,Math.min(2.1,560/w));
  const sq=(c,s,h,x)=>'<rect'+(c?' class="'+c+'"':'')+' x="'+(s.x-h).toFixed(1)+'" y="'+(s.y-h).toFixed(1)+'" width="'+(2*h).toFixed(1)+'" height="'+(2*h).toFixed(1)+'"'+(x||'')+'/>';
  $('#stops').innerHTML=STOPS.map(s=>{const end=s.x>840;return '<g class="stop" data-i="'+s.i+'" tabindex="0" role="button" aria-label="'+s.name+' depot">'+sq('',s,18*MK,' fill="transparent"')+sq('ring',s,5)+sq('ring b',s,5)+sq('d',s,6*MK)+'<text x="'+(s.x+(end?-14:14)*MK).toFixed(1)+'" y="'+(s.y+5*MK).toFixed(1)+'" style="font-size:'+(13*MK).toFixed(0)+'px"'+(end?' text-anchor="end"':'')+'>'+s.name+'</text></g>'}).join('');
}
function paintStops(){document.querySelectorAll('.stop').forEach(g=>{const s=STOPS[+g.dataset.i];g.setAttribute('class','stop '+s.state+(T.sel===s.i?' sel':''))})}
function paintSanta(){
  const s=SEGS[Math.min(T.seg,N)],p=quad(s,T.t);
  $('#santa').setAttribute('transform','translate('+f1(p).replace(' ',',')+') scale('+MK+')');
  let d='';for(let k=0;k<T.seg&&k<=N;k++)d+=segD(SEGS[k],1);
  if(T.seg<=N)d+=segD(s,T.t);
  $('#tw').setAttribute('d',d);$('#tr').setAttribute('d',d);
}
function paintStrip(){
  const done=STOPS.filter(s=>s.state==='done'),sum=done.reduce((a,s)=>a+s.m,0);
  let a;
  if(T.sel!==null){const s=STOPS[T.sel];a=['Depot selected',s.name,s.state==='done'?'Received '+fmtM(s.m)+' gifts tonight':s.state==='now'?'Receiving '+fmtM(s.m)+' gifts now':'Santa arrives later tonight']}
  else if(T.phase==='drop'){const s=STOPS[T.seg];a=['Receiving gifts now',s.name,fmtM(s.m)+' gifts for the depot']}
  else if(T.phase==='fly'&&T.seg<N)a=['Santa is flying to',STOPS[T.seg].name,'Tap a city for its status'];
  else a=['Santa is flying to','North Pole','Run complete, next one starts soon'];
  const nx=STOPS[T.seg+1];
  $('#strip').innerHTML='<div><span>'+a[0]+'</span><b>'+a[1]+'</b><small>'+a[2]+'</small></div><div><span>After that</span><b>'+(nx?nx.name:'Home')+'</b><small>'+(nx?fmtM(nx.m)+' gifts on board':'Back to the workshop')+'</small></div><div><span>Tonight so far</span><b class="num">'+done.length+' of '+N+' depots</b><small class="num">'+fmtM(sum)+' gifts delivered</small></div>';
}
function paintRun(){const n=new Date(),eve=n.getMonth()===11&&n.getDate()===24;$('#runLine').textContent=(eve?'Christmas Eve run.':'Advent run '+T.run+'.')+' Santa is stocking '+N+' city depots tonight.'}
function startRun(k){STOPS.forEach((s,i)=>s.state=i<k?'done':'wait');T.seg=k;T.t=k?0.35:0;T.phase='fly';paintStops();paintStrip();paintRun()}
function tick(dt){
  if(T.phase==='fly'){T.t+=dt/(SLOW*Math.max(1.6,Math.min(4.6,SEGS[T.seg].len/85)));
    if(T.t>=1){T.t=1;if(T.seg<N){STOPS[T.seg].state='now';T.phase='drop';T.hold=1.6*SLOW}else{T.phase='home';T.hold=8}paintStops();paintStrip()}}
  else if(T.phase==='drop'){T.hold-=dt;if(T.hold<=0){const s=STOPS[T.seg];s.state='done';G.stocked=Math.min(G.stocked+s.m,G.loaded);T.seg++;T.t=0;T.phase='fly';paintStops();paintStrip();paintReady()}}
  else{T.hold-=dt;if(T.hold<=0){T.run++;startRun(0)}}
  paintSanta();
}
function initTracker(){
  drawMap();startRun(5);paintSanta();
  $('#stops').addEventListener('click',e=>{const g=e.target.closest('.stop');if(!g)return;const i=+g.dataset.i;T.sel=T.sel===i?null:i;paintStops();paintStrip()});
  $('#stops').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
  $('#pause').addEventListener('click',()=>{T.paused=!T.paused;$('#tracker').classList.toggle('paused',T.paused);$('#liveTx').textContent=T.paused?'Paused':'Live';
    $('#pause').setAttribute('aria-label',T.paused?'Resume tracker':'Pause tracker');$('#pause').innerHTML='<svg class="ic"><use href="#i-'+(T.paused?'play':'pause')+'"/></svg>'});
  if(reduce){setInterval(()=>{if(!T.paused)tick(999)},2200*SLOW);return}
  let last=performance.now();
  (function frame(now){const dt=Math.min((now-last)/1000,.1);last=now;if(!T.paused&&!document.hidden)tick(dt);requestAnimationFrame(frame)})(last);
}
/* ---------- workshop data ---------- */
const STAGES=['Crafting','Painting','Quality check','Wrapping','Loading bay','On the sleigh'];
const MILE_AT={2:'built',3:'wrapped',4:'loaded'};
const LINES=[{id:1,name:'Woodshop',status:'ok',rate:1240,sp:[9,10,10,11,10,12,12,11,12,13,12,12]},{id:2,name:'Plush and stitching',status:'ok',rate:2060,sp:[17,18,18,19,20,19,20,21,20,20,21,21]},{id:3,name:'Gears and gadgets',status:'bad',rate:610,sp:[11,11,10,10,9,9,8,8,7,7,6,6]},{id:4,name:'Paper and print',status:'warn',rate:980,sp:[12,12,13,12,12,11,11,10,10,10,10,10]}];
const ST={ok:['On track',''],warn:['At risk',' warn'],bad:['Behind',' bad']};
const LST={ok:'Running',warn:'Slowed',bad:'Behind'};
const BATCHES=[
 {id:'TW-2052',toy:'Toy robots',line:3,qty:12,stage:1,due:'Advent run 9',status:'bad',crew:3,qc:97.1,to:'Asia depots',note:'Two elves short on the paint bench. At this pace the batch misses Advent run 9.'},
 {id:'TW-2031',toy:'Wooden train sets',line:1,qty:14,stage:2,due:'Advent run 9',status:'ok',crew:6,qc:99.2,to:'Europe depots'},
 {id:'TW-2053',toy:'Music boxes',line:3,qty:8,stage:2,due:'Advent run 10',status:'warn',crew:4,qc:96.4,to:'Europe depots',note:'Quality check keeps finding loose springs. Re-test before wrapping.'},
 {id:'TW-2040',toy:'Plush polar bears',line:2,qty:22,stage:3,due:'Advent run 8',status:'ok',crew:9,qc:99.6,to:'Asia depots'},
 {id:'TW-2060',toy:'Storybooks',line:4,qty:26,stage:3,due:'Advent run 8',status:'ok',crew:5,qc:99.9,to:'Africa depots'},
 {id:'TW-2041',toy:'Teddy bears',line:2,qty:18,stage:4,due:'Advent run 8',status:'ok',crew:7,qc:99.4,to:'Europe depots'},
 {id:'TW-2033',toy:'Sleds',line:1,qty:5,stage:4,due:'Advent run 8',status:'ok',crew:3,qc:99,to:'Americas depots'},
 {id:'TW-2061',toy:'Jigsaw puzzles',line:4,qty:16,stage:0,due:'Advent run 11',status:'warn',crew:4,qc:99.1,to:'Oceania depots',note:'Waiting for the 21:00 ink delivery.'},
 {id:'TW-2032',toy:'Rocking horses',line:1,qty:6,stage:0,due:'Advent run 12',status:'ok',crew:4,qc:98.7,to:'Americas depots'},
 {id:'TW-2054',toy:'Telescopes',line:3,qty:4,stage:5,due:'Advent run 7',status:'ok',crew:3,qc:98.8,to:'Oceania depots'}];
const TASKS=[{id:1,tx:'Sign off quality check on wooden train sets',time:'19:30',done:false,batch:'TW-2031',fix:'move'},{id:2,tx:'Find two helpers for the toy robot paint bench',time:'20:00',done:false,batch:'TW-2052',fix:'help'},{id:3,tx:'Restock red paint at Line 2',time:'20:30',done:true},{id:4,tx:'Brief the night crew',time:'22:00',done:false},{id:5,tx:'Order cocoa for the 02:00 break',time:'23:00',done:false},{id:6,tx:'Decide the two letters no workshop can build',time:'21:00',done:false,go:'mailroom',fix:'mail'},{id:7,tx:'Rest Comet before tonight’s run',time:'21:30',done:false,go:'stables',fix:'rest'}];
const POSTS=[{who:'Santa',ini:'S',when:'17:05',tx:'Sleigh test flight on Thursday at 06:00. The hangar is closed to foot traffic until 08:00.',ack:false},{who:'Weather office',ini:'W',when:'16:40',tx:'Blizzard warning for Thursday. Reindeer practice moves indoors.'},{who:'Mrs Claus’s kitchen',ini:'K',when:'15:10',tx:'Fresh gingerbread at the 02:00 break. Bring your own mug for cocoa.'}];
const F={stage:null,line:null};
const lineName=id=>LINES.find(l=>l.id===id).name;
const ic=n=>'<svg class="ic"><use href="#i-'+n+'"/></svg>';

/* ---------- dashboard widgets ---------- */
function paintSub(){
  const open=TASKS.filter(t=>!t.done).length,behind=BATCHES.filter(b=>b.status==='bad').length,h=new Date().getHours();
  $('#greet').textContent=(h<12?'Good morning':h<18?'Good afternoon':'Good evening')+', Lumi';
  $('#sub').textContent='You lead Line 3 this shift. '+(open?open+' of your tasks are open':'All your tasks are done')+' and '+(behind?behind+' batch is behind.':'every batch is on pace.');
  $('#taskSub').textContent=(TASKS.length-open)+' of '+TASKS.length+' done';
}
function renderTasks(){
  $('#tasks').innerHTML=TASKS.map(t=>'<li class="task"><button class="tk" role="checkbox" aria-checked="'+t.done+'" data-id="'+t.id+'"><span class="box">'+ic('check')+'</span><span class="tx">'+t.tx+'</span></button>'+(t.done?'<time>'+t.time+'</time>':t.batch?'<button class="btn sm" data-open="'+t.batch+'">Open batch</button>':t.go?'<a class="btn sm" href="#'+t.go+'">Open '+VIEWS[t.go]+'</a>':'<time>'+t.time+'</time>')+'</li>').join('');
  paintSub();
}
function spark(l){const mx=Math.max.apply(0,l.sp),mn=Math.min.apply(0,l.sp)-2,c=l.status==='bad'?'#ED4033':l.status==='warn'?'#FFA015':'#31C547';
  const p=l.sp.map((v,i)=>[2+i*6,23-(v-mn)/(mx-mn)*19]),s=p.map(q=>q.join(',')).join(' '),e=p[p.length-1];
  return '<svg viewBox="0 0 70 26" aria-hidden="true"><polygon points="2,25 '+s+' 68,25" fill="'+c+'" opacity=".14"/><polyline points="'+s+'" fill="none" stroke="'+c+'" stroke-width="2" stroke-linejoin="miter"/><rect x="'+(e[0]-2.5)+'" y="'+(e[1]-2.5)+'" width="5" height="5" fill="'+c+'"/></svg>'}
function renderLines(){
  $('#lines').innerHTML=LINES.map(l=>'<button class="linerow" data-line="'+l.id+'"><span><b style="font-weight:600">Line '+l.id+', '+l.name+'</b><small class="num">'+l.rate.toLocaleString('en')+' toys an hour</small></span>'+spark(l)+'<span class="tag'+ST[l.status][1]+'">'+LST[l.status]+'</span></button>').join('');
}
function renderPosts(){
  $('#posts').innerHTML=POSTS.map((p,i)=>'<div class="post"><div class="who"><span class="av">'+p.ini+'</span><b style="color:var(--snow)">'+p.who+'</b><span>'+p.when+'</span></div><p>'+p.tx+'</p>'+(p.ack===false?'<button class="btn sm" data-ack="'+i+'">Confirm you read it</button>':p.ack?'<span class="tag plain" style="margin-top:8px">You confirmed</span>':'')+'</div>').join('');
}
function paintClock(){
  const n=new Date();let t=new Date(n.getFullYear(),11,24,18);if(n-t>36*36e5)t=new Date(n.getFullYear()+1,11,24,18);
  const ms=Math.max(0,t-n),d=Math.floor(ms/864e5),p=v=>String(v).padStart(2,'0');
  $('#days').textContent=ms?d+(d===1?' day':' days'):'Liftoff';
  $('#hms').innerHTML='<i>'+p(Math.floor(ms/36e5)%24)+'</i>h<i>'+p(Math.floor(ms/6e4)%60)+'</i>min<i>'+p(Math.floor(ms/1e3)%60)+'</i>s';
  $('#clock').textContent=p(n.getHours())+':'+p(n.getMinutes());
}

/* ---------- Toyworks ---------- */
function renderToy(){
  const inLine=BATCHES.filter(b=>!F.line||b.line===F.line);
  $('#pipe').innerHTML=STAGES.map((s,i)=>{const bs=inLine.filter(b=>b.stage===i);return '<button class="stage" aria-pressed="'+(F.stage===i)+'" data-stage="'+i+'"><span>'+s+'</span><b class="num">'+bs.length+'</b><small class="num">'+bs.reduce((a,b)=>a+b.qty,0)+' m toys</small></button>'}).join('');
  $('#filters').innerHTML='<button class="chip" aria-pressed="'+(!F.line)+'" data-fl="0">All lines</button>'+LINES.map(l=>'<button class="chip" aria-pressed="'+(F.line===l.id)+'" data-fl="'+l.id+'">Line '+l.id+', '+l.name+'</button>').join('');
  const list=inLine.filter(b=>F.stage===null||b.stage===F.stage);
  $('#rows').innerHTML=list.length?list.map(b=>'<button class="row" data-open="'+b.id+'"><span><b>'+b.toy+'</b><small>'+b.id+', due '+b.due+'</small></span><span class="c-line">Line '+b.line+'<small>'+lineName(b.line)+'</small></span><span class="c-qty num">'+b.qty+' m<small>toys</small></span><span class="c-wide"><span class="steps">'+STAGES.map((s,i)=>'<i class="'+(i<b.stage?'f':i===b.stage?'c':'')+'"></i>').join('')+'</span><small style="margin-top:6px">'+STAGES[b.stage]+'</small></span>'+(b.stage===5?'<span class="tag plain">Done</span>':'<span class="tag'+ST[b.status][1]+'">'+ST[b.status][0]+'</span>')+'<span class="chev">'+ic('chev')+'</span></button>').join(''):'<div class="empty">No batches match these filters. <button class="btn sm" data-clear="1" style="margin-left:8px">Show all batches</button></div>';
}
let lastFocus=null;
function openBatch(id){
  const b=BATCHES.find(x=>x.id===id);if(!b)return;
  const next=STAGES[b.stage+1];
  $('#drawer').innerHTML='<header><div>'+(b.stage===5?'<span class="tag plain">Done</span>':'<span class="tag'+ST[b.status][1]+'">'+ST[b.status][0]+'</span>')+'<h2>'+b.toy+'</h2><p class="sub" style="color:var(--frost);margin-top:4px">'+b.id+', due '+b.due+'</p></div><button class="btn icon" data-close="1" aria-label="Close batch details">'+ic('x')+'</button></header><div class="body">'+(b.note?'<div class="note'+(b.status==='ok'?' calm':'')+'">'+b.note+'</div>':'')+'<div class="facts"><div><span>Quantity</span><b class="num">'+b.qty+' million toys</b></div><div><span>Line</span><b>'+b.line+', '+lineName(b.line)+'</b></div><div><span>Crew</span><b class="num">'+b.crew+' elves</b></div><div><span>Passing quality check</span><b class="num">'+b.qc+'%</b></div><div><span>Goes to</span><b>'+b.to+'</b></div><div><span>Due on</span><b>'+b.due+'</b></div></div><ol class="tl">'+STAGES.map((s,i)=>'<li class="'+(i<b.stage?'f':i===b.stage?'c':'')+'">'+s+'</li>').join('')+'</ol></div><footer>'+(next?'<button class="btn primary" data-move="'+b.id+'">Move to '+next+'</button>':'<p style="color:var(--frost)">This batch is on the sleigh. Santa takes it on '+b.due+'.</p>')+(b.status==='bad'?'<button class="btn" data-help="'+b.id+'">Send 2 helper elves</button>':'')+'</footer>';
  document.body.classList.add('open');$('#drawer [data-close]').focus();
}
function closeBatch(){document.body.classList.remove('open');if(lastFocus&&document.contains(lastFocus))lastFocus.focus()}
function repaint(){paintReady();renderToy();renderTasks();renderLines();renderOverview()}
function moveBatch(id){
  const b=BATCHES.find(x=>x.id===id),from=b.stage,before=readiness();
  b.stage++;if(MILE_AT[from])G[MILE_AT[from]]+=b.qty;
  const gain=readiness()-before;
  TASKS.forEach(t=>{if(t.batch===id&&t.fix==='move')t.done=true});
  repaint();openBatch(id);
  toast('Moved to '+STAGES[b.stage]+'.'+(gain>0?' Readiness up '+gain.toFixed(2)+' points.':''));
}
function helpBatch(id){
  const b=BATCHES.find(x=>x.id===id),l=LINES.find(x=>x.id===b.line);
  b.crew+=2;b.status='ok';b.note='Two helpers joined the paint bench. The batch is back on pace for '+b.due+'.';
  l.status='ok';l.rate=930;l.sp=l.sp.slice(2).concat([8,10]);
  TASKS.forEach(t=>{if(t.batch===id&&t.fix==='help')t.done=true});
  repaint();openBatch(id);toast('Sent 2 helper elves. Line '+l.id+' is back on pace.');
}

/* ---------- brand, routing, events ---------- */
const SW=[['Night','#0C0F1A'],['Card','#0D1420'],['Border','#12401B'],['Text','#F8F3E7'],['Red','#ED4033'],['Red deep','#BA1A1A'],['Green','#31C547'],['Green deep','#1B8F2E'],['Gold','#FFCC00'],['Amber','#FFA015']];
const VIEWS={dashboard:'Dashboard',toyworks:'Toyworks',mailroom:'Mailroom',stables:'Stables',brand:'Brand'};
function route(){
  const h=location.hash.slice(1),v=VIEWS[h]?h:'dashboard';
  document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('[data-nav]').forEach(a=>a.dataset.nav===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  $('#where').textContent=VIEWS[v];window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
  const q=s=>e.target.closest(s);let x;
  if((x=q('.tk'))){const t=TASKS.find(t=>t.id===+x.dataset.id);t.done=!t.done;renderTasks()}
  else if((x=q('[data-open]'))){lastFocus=x;if(!x.classList.contains('row'))location.hash='#toyworks';openBatch(x.dataset.open)}
  else if((x=q('[data-line]'))){F.line=+x.dataset.line;F.stage=null;renderToy();location.hash='#toyworks'}
  else if((x=q('[data-ack]'))){POSTS[+x.dataset.ack].ack=true;renderPosts();toast('Confirmed. Santa can see you read it.')}
  else if((x=q('[data-stage]'))){const i=+x.dataset.stage;F.stage=F.stage===i?null:i;renderToy()}
  else if((x=q('[data-fl]'))){F.line=+x.dataset.fl||null;renderToy()}
  else if(q('[data-clear]')){F.line=F.stage=null;renderToy()}
  else if((x=q('[data-move]')))moveBatch(x.dataset.move);
  else if((x=q('[data-help]')))helpBatch(x.dataset.help);
  else if(q('[data-close]')||e.target.id==='scrim')closeBatch();
  else if((x=q('[data-letter]'))){lastFocus=x;openLetter(x.dataset.letter)}
  else if((x=q('[data-ms]'))){MF.status=MF.status===x.dataset.ms?null:x.dataset.ms;renderMail()}
  else if(q('[data-clearm]')){MF.status=null;renderMail()}
  else if((x=q('[data-approve]')))decideLetter(x.dataset.approve,'approved');
  else if((x=q('[data-santa]')))decideLetter(x.dataset.santa,'santa');
  else if((x=q('[data-deer]'))){lastFocus=x;if(!x.classList.contains('row'))location.hash='#stables';openDeer(x.dataset.deer)}
  else if((x=q('[data-sf]'))){SF.who=x.dataset.sf;renderStables()}
  else if((x=q('[data-swap]')))swapDeer(x.dataset.swap);
  else if((x=q('[data-feed]')))feedDeer(x.dataset.feed);
  else if((x=q('[data-hex]'))){const hex=x.dataset.hex;(navigator.clipboard?navigator.clipboard.writeText(hex):Promise.reject()).then(()=>toast('Copied '+hex)).catch(()=>toast(hex))}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeBatch()});
window.addEventListener('hashchange',route);
$('#sw').innerHTML=SW.map(s=>'<button data-hex="'+s[1]+'" aria-label="Copy '+s[0]+' '+s[1]+'"><i style="background:'+s[1]+'"></i><span>'+s[0]+'<small>'+s[1]+'</small></span></button>').join('');
route();paintReady();renderTasks();renderLines();renderPosts();renderToy();paintClock();setInterval(paintClock,1000);initTracker();

/* ---------- Mailroom ---------- */
const LETTERS=[
 {id:'L-8841',from:'Emma',age:7,place:'Budapest, Hungary',when:'18:21',status:'new',text:'Dear Santa, I helped my little brother tie his shoes all year. Could I please have a wooden train with a red engine? I will leave milk by the window.',wishes:[['Wooden train set','TW-2031']]},
 {id:'L-8842',from:'Kenji',age:9,place:'Osaka, Japan',when:'18:19',status:'new',text:'Dear Santa, I would like a robot that can walk by itself. I promise to share it with my cousin on Sundays.',wishes:[['Toy robot','TW-2052']]},
 {id:'L-8843',from:'Mia',age:5,place:'Auckland, New Zealand',when:'18:12',status:'review',text:'Dear Santa, it is summer here at Christmas. Please can it snow on my street, just for the morning?',wishes:[['Snow on Christmas morning',null]]},
 {id:'L-8844',from:'Amara',age:6,place:'Lagos, Nigeria',when:'18:05',status:'new',text:'Dear Santa, I want a polar bear to cuddle because I have never seen one. A soft one, not a real one.',wishes:[['Plush polar bear','TW-2040']]},
 {id:'L-8845',from:'Oliver',age:10,place:'Reykjavík, Iceland',when:'17:58',status:'new',text:'Dear Santa, the hill behind our house is perfect this year. A sled would be great, and a storybook for when it gets dark at three.',wishes:[['Sled','TW-2033'],['Storybook','TW-2060']]},
 {id:'L-8846',from:'Noah',age:6,place:'Toronto, Canada',when:'17:44',status:'review',text:'Dear Santa, could one of your reindeer come and live in our garden? I have carrots and a very big coat.',wishes:[['A real reindeer',null]]},
 {id:'L-8847',from:'Sofía',age:7,place:'Mexico City, Mexico',when:'17:30',status:'approved',text:'Dear Santa, my grandmother hums all day. I would like a music box so she has a tune to hum along to.',wishes:[['Music box','TW-2053']]},
 {id:'L-8848',from:'Lucas',age:8,place:'São Paulo, Brazil',when:'17:16',status:'new',text:'Dear Santa, I want a telescope so I can watch for your sleigh. I will wave when you fly over.',wishes:[['Telescope','TW-2054']]}];
const MST={new:['New',' plain','waiting to be read'],review:['No toy match',' warn','need a decision'],approved:['Sent to Toyworks','','wishes matched to a batch'],santa:['With Santa',' plain','he answers these himself']};
const MF={status:null};
const mtag=l=>'<span class="tag'+MST[l.status][1]+'">'+MST[l.status][0]+'</span>';
function renderMail(){
  $('#mailTiles').innerHTML=Object.keys(MST).map(k=>'<button class="stage" aria-pressed="'+(MF.status===k)+'" data-ms="'+k+'"><span>'+MST[k][0]+'</span><b class="num">'+LETTERS.filter(l=>l.status===k).length+'</b><small>'+MST[k][2]+'</small></button>').join('');
  const list=LETTERS.filter(l=>!MF.status||l.status===MF.status);
  $('#letters').innerHTML=list.length?list.map(l=>'<button class="row l" data-letter="'+l.id+'"><span><b>'+l.from+', '+l.age+'</b><small>'+l.place+'</small></span><span class="c-wide">'+l.wishes.map(w=>w[0]).join(' and ')+'<small>Letter '+l.id+'</small></span><span class="c-qty num">'+l.when+'</span>'+mtag(l)+'<span class="chev">'+ic('chev')+'</span></button>').join(''):'<div class="empty">No letters with this status. <button class="btn sm" data-clearm="1" style="margin-left:8px">Show all letters</button></div>';
}
function openLetter(id){
  const l=LETTERS.find(x=>x.id===id);if(!l)return;
  const wishes=l.wishes.map(w=>{const b=BATCHES.find(x=>x.id===w[1]);return '<div><b style="font-weight:600">'+w[0]+'</b><small>'+(b?'Matches batch '+b.id+', '+b.toy.toLowerCase()+', now in '+STAGES[b.stage]:'No workshop can build this')+'</small></div>'}).join('');
  const foot=l.status==='new'?'<button class="btn primary" data-approve="'+l.id+'">Approve and send to Toyworks</button>'
    :l.status==='review'?'<button class="btn primary" data-santa="'+l.id+'">Pass to Santa</button>'
    :l.status==='approved'?l.wishes.map(w=>'<button class="btn" data-open="'+w[1]+'">Open batch '+w[1]+'</button>').join('')
    :'<p style="color:var(--frost)">Santa has this letter. He answers these himself.</p>';
  $('#drawer').innerHTML='<header><div>'+mtag(l)+'<h2>'+l.from+', '+l.age+'</h2><p class="sub" style="color:var(--frost);margin-top:4px">'+l.place+'. Arrived at '+l.when+'.</p></div><button class="btn icon" data-close="1" aria-label="Close letter">'+ic('x')+'</button></header><div class="body"><div class="letter">'+l.text+'<span>'+l.from+'</span></div><div class="wish">'+wishes+'</div></div><footer>'+foot+'</footer>';
  document.body.classList.add('open');$('#drawer [data-close]').focus();
}
function decideLetter(id,status){
  const l=LETTERS.find(x=>x.id===id);l.status=status;
  if(!LETTERS.some(x=>x.status==='review'))TASKS.forEach(t=>{if(t.fix==='mail')t.done=true});
  renderMail();renderTasks();renderOverview();openLetter(id);
  toast(status==='santa'?'Passed to Santa. He answers these himself.':'Sent to Toyworks. '+l.from+'’s wish is matched to batch '+l.wishes[0][1]+'.');
}

/* ---------- Stables ---------- */
const SLOTS=['Lead pair, left','Lead pair, right','Second pair, left','Second pair, right','Third pair, left','Third pair, right','Wheel pair, left','Wheel pair, right'];
const DEER=[
 {id:'dasher',name:'Dasher',slot:SLOTS[0],fly:true,fit:96,hours:11.5,rest:9,fed:true},
 {id:'dancer',name:'Dancer',slot:SLOTS[1],fly:true,fit:94,hours:11.5,rest:9,fed:true},
 {id:'prancer',name:'Prancer',slot:SLOTS[2],fly:true,fit:91,hours:10,rest:8,fed:false},
 {id:'vixen',name:'Vixen',slot:SLOTS[3],fly:true,fit:93,hours:10,rest:8,fed:true},
 {id:'comet',name:'Comet',slot:SLOTS[4],fly:true,fit:61,hours:14,rest:4,fed:false,note:'Favouring the left front hoof since last night’s landing in Reykjavík. The vet advises one night off.'},
 {id:'cupid',name:'Cupid',slot:SLOTS[5],fly:true,fit:90,hours:9.5,rest:8,fed:true},
 {id:'donner',name:'Donner',slot:SLOTS[6],fly:true,fit:78,hours:12,rest:6,fed:false,note:'Short of sleep after two long runs. Fine to fly tonight, better rested tomorrow.'},
 {id:'blitzen',name:'Blitzen',slot:SLOTS[7],fly:true,fit:95,hours:12,rest:9,fed:true},
 {id:'flurry',name:'Flurry',slot:'Reserve',fly:false,fit:97,hours:2,rest:20,fed:true},
 {id:'ember',name:'Ember',slot:'Reserve',fly:false,fit:92,hours:4.5,rest:16,fed:false},
 {id:'tundra',name:'Tundra',slot:'Reserve',fly:false,fit:84,hours:6,rest:12,fed:false}];
const SF={who:'all'};
const dstat=d=>d.resting?['Resting',' plain']:d.fit>=80?['Fit to fly','']:d.fit>=65?['Tired',' warn']:['Needs rest',' bad'];
const reserve=()=>DEER.filter(d=>!d.fly&&!d.resting&&d.fit>=80).sort((a,b)=>b.fit-a.fit)[0];
function renderStables(){
  const fly=DEER.filter(d=>d.fly).sort((a,b)=>SLOTS.indexOf(a.slot)-SLOTS.indexOf(b.slot)),bench=DEER.filter(d=>!d.fly);
  const avg=fly.reduce((a,d)=>a+d.fit,0)/fly.length,tile=(a,b,c)=>'<div class="stage stat"><span>'+a+'</span><b class="num">'+b+'</b><small>'+c+'</small></div>';
  $('#stableTiles').innerHTML=tile('Team fitness',avg.toFixed(0)+'%','average of tonight’s eight')+tile('Fit to fly',fly.filter(d=>d.fit>=80).length+' of '+fly.length,'in the harness tonight')+tile('Flight hours',fly.reduce((a,d)=>a+d.hours,0),'flown by the team this week')+tile('Evening feed',DEER.filter(d=>d.fed).length+' of '+DEER.length,'reindeer fed so far');
  $('#stableFilters').innerHTML=[['all','All reindeer'],['fly','Flying tonight'],['bench','On the bench']].map(f=>'<button class="chip" aria-pressed="'+(SF.who===f[0])+'" data-sf="'+f[0]+'">'+f[1]+'</button>').join('');
  const list=SF.who==='fly'?fly:SF.who==='bench'?bench:fly.concat(bench);
  $('#deer').innerHTML=list.map(d=>{const s=dstat(d);return '<button class="row s" data-deer="'+d.id+'"><span><b>'+d.name+'</b><small>'+d.slot+'</small></span><span class="c-line num">'+d.hours+' h flown<small>this week</small></span><span class="c-qty num">'+d.rest+' h<small>rested</small></span><span class="c-wide"><span class="fit'+s[1]+'"><i style="width:'+d.fit+'%"></i></span><small class="num" style="margin-top:6px">Fitness '+d.fit+'%</small></span><span class="tag'+s[1]+'">'+s[0]+'</span><span class="chev">'+ic('chev')+'</span></button>'}).join('');
}
function openDeer(id){
  const d=DEER.find(x=>x.id===id);if(!d)return;const s=dstat(d),r=reserve();
  const acts=(d.fly&&d.fit<80&&r?'<button class="btn primary" data-swap="'+d.id+'">Rest '+d.name+', fly '+r.name+' tonight</button>':'')+(!d.fed?'<button class="btn" data-feed="'+d.id+'">Mark evening feed done</button>':'');
  $('#drawer').innerHTML='<header><div><span class="tag'+s[1]+'">'+s[0]+'</span><h2>'+d.name+'</h2><p class="sub" style="color:var(--frost);margin-top:4px">'+d.slot+'</p></div><button class="btn icon" data-close="1" aria-label="Close reindeer details">'+ic('x')+'</button></header><div class="body">'+(d.note?'<div class="note'+(d.resting?' calm':'')+'">'+d.note+'</div>':'')+'<div class="facts"><div><span>Fitness</span><b class="num">'+d.fit+'%</b></div><div><span>Tonight</span><b>'+(d.fly?'Flying':'On the bench')+'</b></div><div><span>Flown this week</span><b class="num">'+d.hours+' hours</b></div><div><span>Rested</span><b class="num">'+d.rest+' hours</b></div><div><span>Evening feed</span><b>'+(d.fed?'Fed':'Not yet')+'</b></div><div><span>Harness position</span><b>'+(d.fly?d.slot:'None tonight')+'</b></div></div></div><footer>'+(acts||'<p style="color:var(--frost)">Nothing to do. '+d.name+' is '+(d.resting?'resting':'fit')+' and fed.</p>')+'</footer>';
  document.body.classList.add('open');$('#drawer [data-close]').focus();
}
function swapDeer(id){
  const d=DEER.find(x=>x.id===id),r=reserve();if(!r)return;
  r.slot=d.slot;r.fly=true;d.fly=false;d.resting=true;d.slot='Resting until tomorrow';d.rest=0;
  d.note=d.name+' is off tonight’s run. '+r.name+' took the place in the harness.';
  if(id==='comet')TASKS.forEach(t=>{if(t.fix==='rest')t.done=true});
  renderStables();renderTasks();renderOverview();openDeer(id);toast(r.name+' flies tonight. '+d.name+' is resting.');
}
function feedDeer(id){const d=DEER.find(x=>x.id===id);d.fed=true;renderStables();renderOverview();openDeer(id);toast('Evening feed logged for '+d.name+'.')}

/* ---------- dashboard overview: one card per workshop ---------- */
const MAIL={total:1912,matched:1741,santa:38}; // letters this season, in millions
const WISHES=[['Wooden train sets','TW-2031',14],['Plush polar bears','TW-2040',12],['Toy robots','TW-2052',11]];
const kpi=(n,cap,tag)=>'<div class="kpi"><div><b class="num">'+n+'</b><span>'+cap+'</span></div><span class="tag'+(tag[0]?' '+tag[0]:'')+'">'+tag[1]+'</span></div>';
function renderOverview(){
  const behind=BATCHES.filter(b=>b.status==='bad').length,risk=BATCHES.filter(b=>b.status==='warn').length;
  $('#ovToy').innerHTML=kpi(LINES.reduce((a,l)=>a+l.rate,0).toLocaleString('en'),'toys an hour across four lines',behind?['bad',behind+(behind>1?' batches':' batch')+' behind']:risk?['warn',risk+' at risk']:['','All on pace']);
  const wait=MAIL.total-MAIL.matched-MAIL.santa,pc=v=>(v/MAIL.total*100).toFixed(0)+'%',rev=LETTERS.filter(l=>l.status==='review').length,nw=LETTERS.filter(l=>l.status==='new').length;
  $('#ovMail').innerHTML=kpi(pc(MAIL.matched+MAIL.santa),'of '+fmtM(MAIL.total)+' letters answered',rev?['warn',rev+' need a decision']:nw?['plain',nw+' new for you']:['','Your queue is clear'])
    +'<div class="stack" role="img" aria-label="Letters by status"><i style="flex:'+MAIL.matched+'"></i><i class="s2" style="flex:'+MAIL.santa+'"></i><i class="s3" style="flex:'+wait+'"></i></div>'
    +'<div class="legend"><span><i></i>Matched to a toy '+pc(MAIL.matched)+'</span><span><i class="s2"></i>With Santa '+pc(MAIL.santa)+'</span><span><i class="s3"></i>Waiting '+pc(wait)+'</span></div>'
    +'<p class="cap">Most wished for this week, and how its batch is doing</p>'
    +WISHES.map(w=>{const b=BATCHES.find(x=>x.id===w[1]);return '<button class="linerow" data-open="'+w[1]+'"><span><b style="font-weight:600">'+w[0]+'</b><small class="num">'+w[2]+'% of wishes</small></span><span class="fit"><i style="width:'+w[2]/WISHES[0][2]*100+'%"></i></span>'+(b.stage===5?'<span class="tag plain">Done</span>':'<span class="tag'+ST[b.status][1]+'">'+ST[b.status][0]+'</span>')+'</button>'}).join('');
  const fly=DEER.filter(d=>d.fly).sort((a,b)=>SLOTS.indexOf(a.slot)-SLOTS.indexOf(b.slot)),bench=DEER.filter(d=>!d.fly);
  const avg=fly.reduce((a,d)=>a+d.fit,0)/fly.length,worst=fly.slice().sort((a,b)=>a.fit-b.fit)[0];
  const pairs=['Lead','Second','Third','Wheel'].map((n,i)=>'<div class="pair">'+[fly[i*2],fly[i*2+1]].map(d=>'<button class="pip'+dstat(d)[1]+'" data-deer="'+d.id+'" aria-label="'+d.name+', fitness '+d.fit+'%">'+d.name+'</button>').join('')+'<small>'+n+'</small></div>').join('');
  $('#ovStable').innerHTML=kpi(avg.toFixed(0)+'%','team fitness, '+fly.filter(d=>d.fit>=80).length+' of '+fly.length+' fit to fly',worst.fit<65?['bad',worst.name+' needs rest']:worst.fit<80?['warn',worst.name+' is tired']:['','Whole team is fit'])
    +'<div class="team"><div class="pairs">'+pairs+'</div><div class="sled" title="The sleigh"><svg><use href="#hat"/></svg></div></div>'
    +'<p class="cap">On the bench: '+bench.map(d=>d.name+(d.resting?' (resting)':' '+d.fit+'%')).join(', ')+'</p>'
    +'<div class="facts" style="margin-top:14px"><div><span>Flown this week</span><b class="num">'+fly.reduce((a,d)=>a+d.hours,0)+' hours</b></div><div><span>Evening feed</span><b class="num">'+DEER.filter(d=>d.fed).length+' of '+DEER.length+' fed</b></div></div>';
}
renderMail();renderStables();renderOverview();

/* ---------- decoration only: dithered pixel aurora, stars and snow behind the page ---------- */
(function(){
  const cv=$('#sky');if(!cv||!cv.getContext)return;
  const ctx=cv.getContext('2d'),PX=4,BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const col=(r,g,b,a)=>(a<<24|b<<16|g<<8|r)>>>0;
  const SHADE=[0,col(18,64,27,200),col(27,143,46,205),col(49,197,71,215)],STAR=col(248,243,231,200),SNOW=col(248,243,231,150);
  let W,H,img,buf,stars,flakes,t=2,last=0;
  function size(){
    W=Math.ceil(innerWidth/PX);H=Math.ceil(innerHeight/PX);cv.width=W;cv.height=H;
    img=ctx.createImageData(W,H);buf=new Uint32Array(img.data.buffer);
    stars=Array.from({length:Math.round(W*H/1700)},()=>({x:Math.random()*W|0,y:Math.random()*H*.3|0,p:Math.random()*6.28,s:.3+Math.random()}));
    flakes=Array.from({length:Math.round(W/9)},()=>({x:Math.random()*W,y:Math.random()*H,v:.2+Math.random()*.4,p:Math.random()*6.28}));
  }
  function draw(){
    buf.fill(0);
    // two ribbons with a wavy lower edge; light fades upward and is dithered into three greens
    const hA=Math.round(H*.45),soft=H*.014,r1=H*.17,r2=H*.11;
    for(let x=0;x<W;x++){
      const u=x/W,env=.3+.7*Math.min(1,Math.max(0,(u-.22)/.4));
      const e1=H*(.2+.05*Math.sin(x*.03+t*.2)+.04*Math.sin(x*.011-t*.11)),e2=H*(.1+.04*Math.sin(x*.022-t*.15+2)+.025*Math.sin(x*.05+t*.09));
      const a1=env*(.6+.4*Math.sin(x*.014+t*.13))*(.86+.14*Math.sin(x*.42+t*.9)),a2=env*.6*(.6+.4*Math.sin(x*.019-t*.1+1))*(.86+.14*Math.sin(x*.37-t*.7));
      for(let y=0;y<hA;y++){
        let i=0,d=e1-y,k=d>=0?1-d/r1:1+d/soft;if(k>0)i=(d>=0?k*k:k)*a1;
        d=e2-y;k=d>=0?1-d/r2:1+d/soft;if(k>0)i=Math.max(i,(d>=0?k*k:k)*a2);
        if(i<=0)continue;
        const s=Math.min(3,Math.floor(i*3.2+(BAYER[(y&3)<<2|x&3]+.5)/16));
        if(s)buf[y*W+x]=SHADE[s];
      }
    }
    for(const s of stars)if(Math.sin(t*s.s+s.p)>-.5&&!buf[s.y*W+s.x])buf[s.y*W+s.x]=STAR;
    for(const f of flakes){f.y+=f.v;f.x+=Math.sin(t*.8+f.p)*.18;if(f.y>=H){f.y=0;f.x=Math.random()*W}const fx=(f.x%W+W)%W|0;buf[(f.y|0)*W+fx]=SNOW}
    ctx.putImageData(img,0,0);
  }
  size();draw();
  let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{size();draw()},150)});
  if(reduce)return;
  (function loop(now){if(!document.hidden&&now-last>95){last=now;t+=.1;draw()}requestAnimationFrame(loop)})(0);
})();
/* small bounce on the readiness number whenever it changes */
(function(){const pb=$('#pctBig');if(!pb||!window.MutationObserver)return;new MutationObserver(()=>{pb.classList.remove('bump');void pb.offsetWidth;pb.classList.add('bump')}).observe(pb,{childList:true})})();
