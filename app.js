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
const T={seg:0,t:0,phase:'fly',hold:0,run:7,paused:false,sel:null};
let MK=1;
function drawMap(){
  let d='';
  WORLD.mask.forEach((hex,r)=>{const y=(WORLD.y0+r*WORLD.rowH).toFixed(1),off=(r%2?.75:.25);
    for(let i=0;i<hex.length;i++){const v=parseInt(hex[i],16);for(let b=0;b<4;b++)if(v&(8>>b))d+='M'+((i*4+b+off)*WORLD.pitch).toFixed(1)+' '+y+'h0'}});
  $('#land').setAttribute('d',d);
  $('#plan').setAttribute('d',SEGS.map(s=>segD(s,1)).join(''));
  const w=$('#map').getBoundingClientRect().width||560;MK=Math.max(1,Math.min(2.1,560/w));
  $('#stops').innerHTML=STOPS.map(s=>{const end=s.x>840;return '<g class="stop" data-i="'+s.i+'" tabindex="0" role="button" aria-label="'+s.name+' depot"><circle cx="'+s.x.toFixed(1)+'" cy="'+s.y.toFixed(1)+'" r="'+18*MK+'" fill="transparent"/><circle class="ring" cx="'+s.x.toFixed(1)+'" cy="'+s.y.toFixed(1)+'" r="5"/><circle class="ring b" cx="'+s.x.toFixed(1)+'" cy="'+s.y.toFixed(1)+'" r="5"/><circle class="d" cx="'+s.x.toFixed(1)+'" cy="'+s.y.toFixed(1)+'" r="'+(6.5*MK).toFixed(1)+'"/><text x="'+(s.x+(end?-14:14)*MK).toFixed(1)+'" y="'+(s.y+5*MK).toFixed(1)+'" style="font-size:'+(15*MK).toFixed(0)+'px"'+(end?' text-anchor="end"':'')+'>'+s.name+'</text></g>'}).join('');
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
  if(T.phase==='fly'){T.t+=dt/Math.max(1.6,Math.min(4.6,SEGS[T.seg].len/85));
    if(T.t>=1){T.t=1;if(T.seg<N){STOPS[T.seg].state='now';T.phase='drop';T.hold=2.2}else{T.phase='home';T.hold=5}paintStops();paintStrip()}}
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
  if(reduce){setInterval(()=>{if(!T.paused)tick(99)},2600);return}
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
const TASKS=[{id:1,tx:'Sign off quality check on wooden train sets',time:'19:30',done:false,batch:'TW-2031',fix:'move'},{id:2,tx:'Find two helpers for the toy robot paint bench',time:'20:00',done:false,batch:'TW-2052',fix:'help'},{id:3,tx:'Restock red paint at Line 2',time:'20:30',done:true},{id:4,tx:'Brief the night crew',time:'22:00',done:false},{id:5,tx:'Order cocoa for the 02:00 break',time:'23:00',done:false}];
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
  $('#tasks').innerHTML=TASKS.map(t=>'<li class="task"><button class="tk" role="checkbox" aria-checked="'+t.done+'" data-id="'+t.id+'"><span class="box">'+ic('check')+'</span><span class="tx">'+t.tx+'</span></button>'+(t.batch&&!t.done?'<button class="btn sm" data-open="'+t.batch+'">Open batch</button>':'<time>'+t.time+'</time>')+'</li>').join('');
  paintSub();
}
function spark(l){const mx=Math.max.apply(0,l.sp),mn=Math.min.apply(0,l.sp)-2,c=l.status==='bad'?'#E8384F':l.status==='warn'?'#E6B866':'#F1F6F3';
  const p=l.sp.map((v,i)=>[2+i*6,23-(v-mn)/(mx-mn)*19]),s=p.map(q=>q.join(',')).join(' '),e=p[p.length-1];
  return '<svg viewBox="0 0 70 26" aria-hidden="true"><polygon points="2,25 '+s+' 68,25" fill="'+c+'" opacity=".14"/><polyline points="'+s+'" fill="none" stroke="'+c+'" stroke-width="1.6" stroke-linejoin="round"/><circle cx="'+e[0]+'" cy="'+e[1]+'" r="2.4" fill="'+c+'"/></svg>'}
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
  $('#hms').textContent=p(Math.floor(ms/36e5)%24)+' h '+p(Math.floor(ms/6e4)%60)+' min '+p(Math.floor(ms/1e3)%60)+' s';
  $('#clock').textContent=p(n.getHours())+':'+p(n.getMinutes());
}

/* ---------- Toyworks ---------- */
function renderToy(){
  const inLine=BATCHES.filter(b=>!F.line||b.line===F.line);
  $('#pipe').innerHTML=STAGES.map((s,i)=>{const bs=inLine.filter(b=>b.stage===i);return '<button class="stage" aria-pressed="'+(F.stage===i)+'" data-stage="'+i+'"><span>'+s+'</span><b class="num">'+bs.length+'</b><small class="num">'+bs.reduce((a,b)=>a+b.qty,0)+' m toys</small></button>'}).join('');
  $('#filters').innerHTML='<button class="chip" aria-pressed="'+(!F.line)+'" data-fl="0">All lines</button>'+LINES.map(l=>'<button class="chip" aria-pressed="'+(F.line===l.id)+'" data-fl="'+l.id+'">Line '+l.id+', '+l.name+'</button>').join('');
  const list=inLine.filter(b=>F.stage===null||b.stage===F.stage);
  $('#rows').innerHTML=list.length?list.map(b=>'<button class="row" data-open="'+b.id+'"><span><b>'+b.toy+'</b><small>'+b.id+', due '+b.due+'</small></span><span class="c-line">Line '+b.line+'<small>'+lineName(b.line)+'</small></span><span class="c-qty num">'+b.qty+' m<small>toys</small></span><span><span class="steps">'+STAGES.map((s,i)=>'<i class="'+(i<b.stage?'f':i===b.stage?'c':'')+'"></i>').join('')+'</span><small style="margin-top:6px">'+STAGES[b.stage]+'</small></span>'+(b.stage===5?'<span class="tag plain">Done</span>':'<span class="tag'+ST[b.status][1]+'">'+ST[b.status][0]+'</span>')+'<span class="chev">'+ic('chev')+'</span></button>').join(''):'<div class="empty">No batches match these filters. <button class="btn sm" data-clear="1" style="margin-left:8px">Show all batches</button></div>';
}
let lastFocus=null;
function openBatch(id){
  const b=BATCHES.find(x=>x.id===id);if(!b)return;
  const next=STAGES[b.stage+1];
  $('#drawer').innerHTML='<header><div>'+(b.stage===5?'<span class="tag plain">Done</span>':'<span class="tag'+ST[b.status][1]+'">'+ST[b.status][0]+'</span>')+'<h2>'+b.toy+'</h2><p class="sub" style="color:var(--frost);margin-top:4px">'+b.id+', due '+b.due+'</p></div><button class="btn icon" data-close="1" aria-label="Close batch details">'+ic('x')+'</button></header><div class="body">'+(b.note?'<div class="note">'+b.note+'</div>':'')+'<div class="facts"><div><span>Quantity</span><b class="num">'+b.qty+' million toys</b></div><div><span>Line</span><b>'+b.line+', '+lineName(b.line)+'</b></div><div><span>Crew</span><b class="num">'+b.crew+' elves</b></div><div><span>Passing quality check</span><b class="num">'+b.qc+'%</b></div><div><span>Goes to</span><b>'+b.to+'</b></div><div><span>Due on</span><b>'+b.due+'</b></div></div><ol class="tl">'+STAGES.map((s,i)=>'<li class="'+(i<b.stage?'f':i===b.stage?'c':'')+'">'+s+'</li>').join('')+'</ol></div><footer>'+(next?'<button class="btn primary" data-move="'+b.id+'">Move to '+next+'</button>':'<p style="color:var(--frost)">This batch is on the sleigh. Santa takes it on '+b.due+'.</p>')+(b.status==='bad'?'<button class="btn" data-help="'+b.id+'">Send 2 helper elves</button>':'')+'</footer>';
  document.body.classList.add('open');$('#drawer [data-close]').focus();
}
function closeBatch(){document.body.classList.remove('open');if(lastFocus&&document.contains(lastFocus))lastFocus.focus()}
function repaint(){paintReady();renderToy();renderTasks();renderLines()}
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
const SW=[['Polar night','#0A1A17'],['Pine','#10241F'],['Snow','#F1F6F3'],['Candy red','#E8384F'],['Peppermint','#FFF6F2'],['Brass bell','#E6B866']];
const VIEWS={dashboard:'Dashboard',toyworks:'Toyworks',brand:'Brand'};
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
  else if((x=q('[data-hex]'))){const hex=x.dataset.hex;(navigator.clipboard?navigator.clipboard.writeText(hex):Promise.reject()).then(()=>toast('Copied '+hex)).catch(()=>toast(hex))}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeBatch()});
window.addEventListener('hashchange',route);
$('#sw').innerHTML=SW.map(s=>'<button data-hex="'+s[1]+'" aria-label="Copy '+s[0]+' '+s[1]+'"><i style="background:'+s[1]+'"></i><span>'+s[0]+'<small>'+s[1]+'</small></span></button>').join('');
route();paintReady();renderTasks();renderLines();renderPosts();renderToy();paintClock();setInterval(paintClock,1000);initTracker();
