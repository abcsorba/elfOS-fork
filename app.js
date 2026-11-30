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
  $('#stops').innerHTML=STOPS.map(s=>{const end=s.x>840;return '<g class="stop" data-i="'+s.i+'" tabindex="0" role="button" aria-label="'+s.name+' depot">'+sq('',s,18*MK,' fill="transparent"')+sq('ring',s,5)+sq('ring b',s,5)+sq('d',s,6*MK)+'<text x="'+(s.x+(s.x>880?10:s.x<120?-10:0)*MK).toFixed(1)+'" y="'+(s.y-30*MK).toFixed(1)+'" style="font-size:'+(24*MK).toFixed(0)+'px" text-anchor="'+(s.x>880?'end':s.x<120?'start':'middle')+'">'+s.name+'</text></g>'}).join('');
}
function paintStops(){document.querySelectorAll('.stop').forEach(g=>{const s=STOPS[+g.dataset.i];g.setAttribute('class','stop '+s.state+(T.sel===s.i?' sel':''))})}
let FACE=-1,DT=0;const DUST=[];
function paintSanta(dt){
  const s=SEGS[Math.min(T.seg,N)],p=quad(s,T.t),tx=2*(1-T.t)*(s.c[0]-s.a[0])+2*T.t*(s.b[0]-s.c[0]);
  if(tx<-1)FACE=-1;else if(tx>1)FACE=1;
  $('#santa').setAttribute('transform','translate('+f1(p).replace(' ',',')+') scale('+MK+')');
  $('#sleighFlip').setAttribute('transform','scale('+FACE+',1)');
  let d='';for(let k=0;k<T.seg&&k<=N;k++)d+=segD(SEGS[k],1);
  if(T.seg<=N)d+=segD(s,T.t);
  $('#tw').setAttribute('d',d);$('#tr').setAttribute('d',d);
  if(dt>0&&dt<.2&&!reduce){if(T.phase==='fly'){DT+=dt;while(DT>.07){DT-=.07;spawnDust(p[0]-FACE*30*MK,p[1]+6*MK)}}stepDust(dt)}
}
function spawnDust(x,y){
  let q=DUST.find(o=>o.a<=0);
  if(!q){if(DUST.length>=48)return;const el=document.createElementNS('http://www.w3.org/2000/svg','rect');$('#dust').appendChild(el);q={el,a:0};DUST.push(q)}
  const k=Math.random();q.x=x+(Math.random()-.5)*12*MK;q.y=y+(Math.random()-.5)*10*MK;q.vy=(6+Math.random()*12)*MK;q.a=1;q.life=.8+Math.random()*.8;q.s=(k>.7?6:4)*MK;
  q.el.setAttribute('fill',k>.5?'#FFCC00':k>.15?'#F8F3E7':'#ED4033');q.el.setAttribute('width',q.s.toFixed(1));q.el.setAttribute('height',q.s.toFixed(1));
}
function stepDust(dt){for(const q of DUST){if(q.a<=0)continue;q.a-=dt/q.life;q.y+=q.vy*dt;if(q.a<=0){q.el.setAttribute('opacity','0');continue}
  q.el.setAttribute('x',(q.x-q.s/2).toFixed(1));q.el.setAttribute('y',(q.y-q.s/2).toFixed(1));q.el.setAttribute('opacity',(Math.ceil(q.a*4)/4).toFixed(2))}}
function dropFx(s){
  if(reduce)return;const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class','pop');
  g.setAttribute('transform','translate('+s.x.toFixed(1)+','+s.y.toFixed(1)+') scale('+MK+')');
  let h='';for(let i=0;i<6;i++){const dx=(i-2.5)*12+(Math.random()-.5)*6,dy=-(22+Math.random()*22);h+='<use href="#gift" x="-6" y="-6" width="12" height="12" style="--dx:'+dx.toFixed(0)+'px;--dy:'+dy.toFixed(0)+'px"/>'}
  g.innerHTML=h+'<text y="-60" text-anchor="middle">+'+(s.m<10?s.m.toFixed(1):s.m.toFixed(0))+'M</text>';
  $('#pops').appendChild(g);setTimeout(()=>g.remove(),2000);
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
    if(T.t>=1){T.t=1;if(T.seg<N){STOPS[T.seg].state='now';T.phase='drop';T.hold=1.6*SLOW;dropFx(STOPS[T.seg])}else{T.phase='home';T.hold=8}paintStops();paintStrip()}}
  else if(T.phase==='drop'){T.hold-=dt;if(T.hold<=0){const s=STOPS[T.seg];s.state='done';G.stocked=Math.min(G.stocked+s.m,G.loaded);T.seg++;T.t=0;T.phase='fly';paintStops();paintStrip();paintReady();feed('Santa stocked the '+s.name+' depot with '+fmtM(s.m)+' gifts','gold')}}
  else{T.hold-=dt;if(T.hold<=0){T.run++;startRun(0)}}
  paintSanta(dt);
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
  $('#taskSub').innerHTML='<span class="segs" aria-hidden="true">'+TASKS.map(t=>'<i'+(t.done?' class="on"':'')+'></i>').join('')+'</span>'+(TASKS.length-open)+' of '+TASKS.length+' done';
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
  const hv=[p(Math.floor(ms/36e5)%24),p(Math.floor(ms/6e4)%60),p(Math.floor(ms/1e3)%60)],pv=paintClock.prev||[];paintClock.prev=hv;
  $('#hms').innerHTML=hv.map((v,i)=>'<i'+(pv[i]&&pv[i]!==v?' class="flip"':'')+'>'+v+'</i>'+['h','min','s'][i]).join('');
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
    +'<div class="team"><div class="pairs">'+pairs+'</div><div class="sled" title="The sleigh"><svg viewBox="0 0 20 12"><use href="#sleigh"/></svg></div></div>'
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
(function(){const pb=$('#pctBig');if(!pb||!window.MutationObserver)return;new MutationObserver(()=>{if(window.COUNTING)return;pb.classList.remove('bump');void pb.offsetWidth;pb.classList.add('bump')}).observe(pb,{childList:true})})();

/* ---------- FX layer: foreground pixel snow, confetti, floating numbers, sleigh flyover, 8-bit sound ---------- */
const FX=(function(){
  const cv=document.createElement('canvas');cv.id='fx';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);
  const ctx=cv.getContext('2d');
  const SHAPES=[[[0,0]],[[1,0],[0,1],[1,1],[2,1],[1,2]],[[2,0],[0,1],[2,1],[4,1],[1,2],[2,2],[3,2],[0,3],[2,3],[4,3],[2,4]]];
  const PAL=['#ED4033','#31C547','#FFCC00','#F8F3E7','#FFA015'];
  let W=0,H=0,flakes=[],bits=[],ride=null,running=false,last=0,snow=!reduce,sound=false,AC=null;
  try{const s=localStorage.getItem('elfos-snow');if(s!==null)snow=s==='1'&&!reduce;sound=localStorage.getItem('elfos-sound')==='1'}catch(e){}
  function mk(top){const r=Math.random(),big=r>.8,mid=r>.42;
    return{x:Math.random()*W,y:top?-18:Math.random()*H,sh:big?2:mid?1:0,px:big&&Math.random()>.5?3:2,vy:big?44+Math.random()*26:mid?30+Math.random()*22:20+Math.random()*16,vx:0,uy:0,ph:Math.random()*6.3,sw:.5+Math.random()*.9,a:big?.9:mid?.72:.55}}
  function size(){const D=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*D);cv.height=Math.round(H*D);ctx.setTransform(D,0,0,D,0,0);
    const n=Math.round(Math.min(50,Math.max(16,W*H/36000)));while(flakes.length<n)flakes.push(mk(false));flakes.length=n}
  size();addEventListener('resize',size);
  /* the pointer pushes nearby flakes along its path */
  let px=0,py=0,pt=0;
  addEventListener('pointermove',e=>{const now=performance.now();
    if(snow&&pt&&now-pt<120){const dt=Math.max(.008,(now-pt)/1000),vx=Math.max(-1500,Math.min(1500,(e.clientX-px)/dt)),vy=Math.max(-1500,Math.min(1500,(e.clientY-py)/dt));
      for(const f of flakes){const d=Math.hypot(f.x-e.clientX,f.y-e.clientY);if(d<140){const k=(1-d/140)*.5;f.vx+=vx*k;f.uy+=vy*k*.6}}wake()}
    px=e.clientX;py=e.clientY;pt=now},{passive:true});
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;ctx.clearRect(0,0,W,H);let live=false;
    if(snow){live=true;ctx.fillStyle='#F8F3E7';const damp=Math.pow(.08,dt);
      for(const f of flakes){f.ph+=dt*f.sw;f.vx*=damp;f.uy*=damp;f.x+=(Math.sin(f.ph)*16+f.vx)*dt;f.y+=(f.vy+f.uy)*dt;
        if(f.y>H+20||f.x<-40||f.x>W+40)Object.assign(f,mk(true));
        ctx.globalAlpha=f.a;const X=Math.round(f.x),Y=Math.round(f.y);for(const c of SHAPES[f.sh])ctx.fillRect(X+c[0]*f.px,Y+c[1]*f.px,f.px,f.px)}}
    if(bits.length){live=true;
      for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t+=dt;if(b.t>=b.life){bits.splice(i,1);continue}
        b.vy+=b.g*dt;b.vx*=Math.pow(.5,dt);b.x+=b.vx*dt;b.y+=b.vy*dt;
        ctx.globalAlpha=b.t>b.life*.65?Math.ceil((1-(b.t-b.life*.65)/(b.life*.35))*4)/4:1;ctx.fillStyle=b.c;
        const fl=Math.floor(b.t*9+b.fl)%2;ctx.fillRect(Math.round(b.x),Math.round(b.y),fl?b.h:b.w,fl?b.w:b.h)}}
    if(ride){live=true;rideStep(dt)}
    ctx.globalAlpha=1;
    if(live)requestAnimationFrame(frame);else{running=false;ctx.clearRect(0,0,W,H)}
  }
  function wake(){if(!running){running=true;last=performance.now();requestAnimationFrame(frame)}}
  if(snow)wake();
  function burst(x,y,n,pal){if(reduce)return;pal=pal||PAL;
    for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*2.3,s=180+Math.random()*430;
      bits.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:950,t:0,life:.8+Math.random()*.9,c:pal[i%pal.length],w:Math.random()>.5?6:4,h:4,fl:Math.random()*2})}
    wake()}
  function dust(x,y){const big=Math.random()>.7;bits.push({x:x+(Math.random()-.5)*12,y:y+(Math.random()-.5)*8,vx:(Math.random()-.5)*30,vy:10+Math.random()*30,g:30,t:0,life:.7+Math.random()*.7,c:Math.random()>.45?'#FFCC00':'#F8F3E7',w:big?5:3,h:big?5:3,fl:0})}
  function floatText(t,x,y){const el=document.createElement('div');el.className='float';el.textContent=t;el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';document.body.appendChild(el);setTimeout(()=>el.remove(),1400)}
  function flash(sel){document.querySelectorAll(sel).forEach(el=>{el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),2000)})}
  /* Santa's sleigh and two reindeer cross the sky, leaving stardust */
  function flyover(){if(reduce||ride)return;
    const el=document.createElement('div');el.className='parade';el.setAttribute('aria-hidden','true');
    el.innerHTML='<svg viewBox="0 0 64 18" width="192" height="54"><polyline points="18,11.5 31,10.5 51,9.5" fill="none" stroke="#FFCC00" stroke-width=".7"/><use href="#sleigh" x="0" y="5" width="20" height="12"/><use class="d1" href="#s4mark" x="23" y="1" width="16" height="16"/><use class="d2" href="#s4mark" x="43" y="0" width="16" height="16"/></svg>';
    document.body.appendChild(el);
    /* with sound on, the flight lasts as long as the song, so the music never stops before the sleigh has left */
    const base=Math.max(4.4,W/320),full=Math.max(base,SONG_LEN+.3),on=sound&&tuneStart((full-.3)/SONG_BEATS);
    ride={el,t:0,dur:on?full:base,y0:Math.max(64,Math.min(150,H*.13)),acc:0};wake()}
  function rideStep(dt){const r=ride;r.t+=dt;tuneStep(r.t);const p=r.t/r.dur,x=-230+(W+290)*p,y=r.y0+Math.sin(p*Math.PI*2)*18-p*28,bob=Math.floor(r.t*6)%2*2;
    r.el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y+bob)+'px)';
    r.acc+=dt;while(r.acc>.025){r.acc-=.025;dust(x+8,y+40)}
    if(p>=1){r.el.remove();ride=null;tuneStop()}}
  /* tiny square-wave synth; silent until the user turns sound on */
  function ac(){if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{AC=new C()}catch(e){return null}}if(AC.state==='suspended')AC.resume();return AC}
  function tone(f,t0,d,type,vol){const a=ac();if(!a)return;const t=a.currentTime+t0,o=a.createOscillator(),g=a.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol||.05,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.05)}
  const SONG={tick:[[1046,0,.07]],untick:[[523,0,.07]],open:[[784,0,.05,'square',.03]],move:[[523,0,.08],[784,.08,.14]],ok:[[523,0,.08],[659,.08,.08],[784,.16,.16]],
    stamp:[[98,0,.16,'triangle',.18],[65,.03,.14,'square',.05]],
    jingle:[[659,0,.15],[659,.17,.15],[659,.34,.3],[659,.68,.15],[659,.85,.15],[659,1.02,.3],[659,1.36,.15],[784,1.53,.15],[523,1.7,.22],[587,1.94,.1],[659,2.06,.5]]};
  function sfx(n){if(sound&&SONG[n])SONG[n].forEach(s=>tone(s[0],s[1],s[2],s[3],s[4]))}
  /* the sleigh's own music: the whole Jingle Bells chorus (1857, public domain) as [semitones above C5, beats],
     sequenced on the ride clock so it starts with the sleigh and its last note rings as the sleigh leaves the screen */
  const BEAT=.17,TUNE=[[4,1],[4,1],[4,2],[4,1],[4,1],[4,2],[4,1],[7,1],[0,1.5],[2,.5],[4,4],[5,1],[5,1],[5,1.5],[5,.5],[5,1],[4,1],[4,1],[4,.5],[4,.5],[4,1],[2,1],[2,1],[4,1],[2,2],[7,2],
    [4,1],[4,1],[4,2],[4,1],[4,1],[4,2],[4,1],[7,1],[0,1.5],[2,.5],[4,4],[5,1],[5,1],[5,1.5],[5,.5],[5,1],[4,1],[4,1],[4,.5],[4,.5],[7,1],[7,1],[5,1],[2,1],[0,4]],
    BASS=[0,0,0,0,5,0,2,7,0,0,0,0,5,0,7,0],SONG_BEATS=64,SONG_LEN=SONG_BEATS*BEAT;
  let tune=null;
  function tuneStart(beat){const a=ac();if(!a)return false;tuneStop();
    const bus=a.createGain();bus.gain.value=1;bus.connect(a.destination);
    const ev=[];let b=0;
    TUNE.forEach(n=>{ev.push([b*beat,523.25*Math.pow(2,n[0]/12),Math.min(.7,n[1]*beat*.9),'square',.045]);b+=n[1]});
    BASS.forEach((n,i)=>[0,2].forEach(k=>ev.push([(i*4+k)*beat,130.81*Math.pow(2,n/12),beat*1.7,'triangle',.07])));
    ev.sort((x,y)=>x[0]-y[0]);tune={bus,ev,i:0};return true}
  function tuneStep(t){const u=tune,a=AC;if(!u)return;
    while(u.i<u.ev.length){const e=u.ev[u.i];if(e[0]>t+.1)return;u.i++;
      if(a.state!=='running'||e[0]<t-.25)continue;
      const s=a.currentTime+Math.max(0,e[0]-t),o=a.createOscillator(),g=a.createGain();o.type=e[3];o.frequency.setValueAtTime(e[1],s);
      g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(e[4],s+.012);g.gain.exponentialRampToValueAtTime(.0001,s+e[2]);o.connect(g);g.connect(u.bus);o.start(s);o.stop(s+e[2]+.05)}}
  function tuneStop(){const u=tune;if(!u)return;tune=null;
    try{const n=AC.currentTime;u.bus.gain.cancelScheduledValues(n);u.bus.gain.setValueAtTime(u.bus.gain.value,n);u.bus.gain.linearRampToValueAtTime(.0001,n+.5);setTimeout(()=>{try{u.bus.disconnect()}catch(e){}},1200)}catch(e){}}
  function setSnow(v){snow=!!v&&!reduce;try{localStorage.setItem('elfos-snow',snow?'1':'0')}catch(e){}if(snow){flakes.forEach(f=>Object.assign(f,mk(false)));wake()}syncToggles()}
  function setSound(v){sound=!!v;try{localStorage.setItem('elfos-sound',sound?'1':'0')}catch(e){}if(sound)ac();else tuneStop();syncToggles()}
  return{burst,floatText,flash,flyover,sfx,setSnow,setSound,get snow(){return snow},get sound(){return sound}};
})();

/* ---------- pixel dissolve between views, boot sequence, count-up numbers ---------- */
const WIPE=(function(){
  const cv=document.createElement('canvas');cv.id='wipe';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);
  const ctx=cv.getContext('2d'),B=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
  let busy=0;
  function run(rc,inMs,mid,outMs,top){
    if(reduce||busy||rc.w<1||rc.h<1){mid();return}
    busy=1;const C=16,cols=Math.ceil(rc.w/C),rows=Math.ceil(rc.h/C),D=Math.min(2,devicePixelRatio||1);
    cv.className=top?'top':'';cv.style.left=rc.x+'px';cv.style.top=rc.y+'px';cv.style.width=rc.w+'px';cv.style.height=rc.h+'px';
    cv.width=Math.round(rc.w*D);cv.height=Math.round(rc.h*D);ctx.setTransform(D,0,0,D,0,0);
    const order=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)order.push([c*C,r*C,B[(r&7)*8+(c&7)]+Math.random()*5]);
    order.sort((a,b)=>a[2]-b[2]);const n=order.length;
    let phase=inMs?0:1,done=0,t0=performance.now(),prev=[],midDone=false;
    const half=()=>{if(!midDone){midDone=true;mid()}};
    if(!inMs){ctx.fillStyle='#0C0F1A';ctx.fillRect(0,0,rc.w,rc.h);half()}
    cv.style.display='block';
    requestAnimationFrame(function step(now){
      try{const el=Math.max(0,now-t0);
      if(phase===0){const k=Math.max(done,Math.min(n,Math.ceil(el/inMs*n)));ctx.fillStyle='#0C0F1A';for(const o of prev)ctx.fillRect(o[0],o[1],C,C);prev=[];
        ctx.fillStyle='#12401B';for(let i=done;i<k;i++){const o=order[i];ctx.fillRect(o[0],o[1],C,C);prev.push(o)}done=k;
        if(k>=n){ctx.fillStyle='#0C0F1A';ctx.fillRect(0,0,rc.w,rc.h);half();phase=1;done=0;t0=now}}
      else{const k=Math.max(done,Math.min(n,Math.ceil(el/outMs*n)));for(let i=done;i<k;i++){const o=order[i];ctx.clearRect(o[0],o[1],C,C)}done=k;
        if(k>=n){cv.style.display='none';busy=0;return}}
      }catch(err){cv.style.display='none';busy=0;half();return}
      requestAnimationFrame(step)});
  }
  return{run};
})();
function mainRect(){const m=$('.main').getBoundingClientRect(),x=Math.max(0,Math.round(m.left)),mob=innerWidth<=760;
  return{x,y:0,w:Math.round(Math.min(innerWidth,m.right))-x,h:mob?Math.round($('.dock').getBoundingClientRect().top):innerHeight}}
removeEventListener('hashchange',route);
addEventListener('hashchange',()=>WIPE.run(mainRect(),140,route,210));

function tween(ms,fn,done){const t0=performance.now();requestAnimationFrame(function f(now){const p=Math.min(1,(now-t0)/ms);fn(Math.round((1-Math.pow(1-p,3))*30)/30);if(p<1)requestAnimationFrame(f);else if(done)done()})}
/* arcade-style count-up of the headline numbers */
function countUp(){
  if(reduce)return;const pb=$('#pctBig'),r=readiness();window.COUNTING=true;
  tween(1200,p=>{const s=(r*p).toFixed(2).split('.');pb.innerHTML=s[0]+'<small>.'+s[1]+'%</small>'},()=>{window.COUNTING=false;paintReady()});
  document.querySelectorAll('#v-dashboard .kpi b').forEach(el=>{const txt=el.textContent,m=txt.match(/\d[\d,.]*/);if(!m)return;
    const fin=m[0],num=parseFloat(fin.replace(/,/g,'')),dec=(fin.split('.')[1]||'').length;
    tween(1000,p=>{el.textContent=txt.replace(fin,(num*p).toLocaleString('en',{minimumFractionDigits:dec,maximumFractionDigits:dec}))},()=>{el.textContent=txt})});
}
/* boot screen: once per browser session, skippable */
(function(){
  const el=$('#boot');
  if(!el||getComputedStyle(el).display==='none'){if(el)el.remove();setTimeout(countUp,250);return}
  try{sessionStorage.setItem('elfos-boot','1')}catch(e){}
  const L=[['ElfOS 26.12, North Pole operations',''],['Logon','S4C, client 800'],['Toyworks','4 lines'],['Mailroom','1.91 bn letters'],['Stables','11 reindeer'],['Sleigh link','Live']];
  const log=$('#bootLog'),bar=$('#bootBar');let i=0,over=false;
  const tm=setInterval(()=>{if(i>=L.length){clearInterval(tm);return}const l=L[i++],d=document.createElement('div');
    d.innerHTML='<span>&gt; '+l[0]+'</span>'+(l[1]?'<i></i><b'+(l[1]==='Live'?' class="lv"':'')+'>'+l[1]+'</b>':'');log.appendChild(d);bar.style.width=(i/L.length*100)+'%'},250);
  function end(){if(over)return;over=true;clearInterval(tm);clearTimeout(auto);removeEventListener('keydown',end,true);
    WIPE.run({x:0,y:0,w:innerWidth,h:innerHeight},0,()=>el.remove(),560,true);setTimeout(countUp,320)}
  const auto=setTimeout(end,2000);
  addEventListener('keydown',end,true);el.addEventListener('pointerdown',end);
})();

/* ---------- live feed ticker under the top bar ---------- */
const FEED=[];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function hhmm(ago){const d=new Date(Date.now()-(ago||0)*6e4);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
const FEEDUI=(function(){
  [['Line 3 is behind. Toy robots need two more elves on the paint bench','bad',41],['Comet is favouring a hoof. The vet advises a night off','warn',33],
   ['Plush polar bears passed quality check at 99.6%','ok',26],['Letter from Emma, 7 arrived from Budapest','ok',21],['Weather office: blizzard warning for Thursday','warn',14],
   ['Santa left the North Pole on Advent run 7','gold',9],['Christmas readiness is 1.5 points ahead of plan','ok',4]].forEach(s=>FEED.push({tx:s[0],k:s[1],at:hhmm(s[2])}));
  const view=$('#feedView'),track=$('#feedTrack');if(!view)return{push(){}};
  let idx=0,off=0,last=0,hold=false;
  const item=it=>{const s=document.createElement('span');s.className='fi '+it.k+(it.fresh?' new':'');s.innerHTML='<b>'+it.at+'</b>'+esc(it.tx);it.fresh=false;return s};
  if(reduce){const show=it=>{track.innerHTML='';track.appendChild(item(it))};show(FEED[FEED.length-1]);return{push:show}}
  function fill(){let g=0;while(track.scrollWidth<view.clientWidth+360&&g++<24)track.appendChild(item(FEED[idx++%FEED.length]))}
  fill();
  view.addEventListener('pointerenter',()=>hold=true);view.addEventListener('pointerleave',()=>hold=false);
  requestAnimationFrame(function f(now){const dt=Math.min(.1,(now-last)/1000||0);last=now;
    if(!hold&&!document.hidden){off+=44*dt;const first=track.firstElementChild;if(first){const w=first.offsetWidth+48;if(off>=w){off-=w;first.remove();fill()}}
      track.style.transform='translateX('+(-off).toFixed(1)+'px)'}
    requestAnimationFrame(f)});
  /* a new event enters right after whatever is on screen now */
  return{push(it){const edge=off+view.clientWidth;let ref=null;for(const c of track.children){if(c.offsetLeft>edge){ref=c;break}}track.insertBefore(item(it),ref)}};
})();
function feed(tx,k){const it={tx,k:k||'ok',at:hhmm(0),fresh:true};FEED.push(it);if(FEED.length>16)FEED.shift();FEEDUI.push(it)}

/* ---------- command search: Ctrl/Cmd+K or / ---------- */
const CMD=(function(){
  const wrap=document.createElement('div');wrap.className='cmdk';wrap.hidden=true;
  wrap.innerHTML='<div class="cmdk-box" role="dialog" aria-modal="true" aria-label="Search ElfOS"><label class="cmdk-in"><span aria-hidden="true">&gt;</span><input id="cmdkInput" type="text" autocomplete="off" spellcheck="false" placeholder="Search batches, letters, names, reindeer, actions" role="combobox" aria-expanded="true" aria-controls="cmdkList" aria-autocomplete="list"></label><div class="cmdk-list" id="cmdkList" role="listbox" aria-label="Results"></div><div class="cmdk-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>';
  document.body.appendChild(wrap);
  const inp=$('#cmdkInput'),list=$('#cmdkList'),ORDER=['Needs you now','Go to','Batches','Letters','Names','Reindeer','Actions'];
  let items=[],sel=0,back=null;
  const tagH=(t,c)=>'<span class="tag'+c+'">'+t+'</span>';
  const via=(h,f)=>()=>{lastFocus=$('#cmdBtn');if(location.hash!=='#'+h)location.hash='#'+h;f()};
  function all(){const R=[];
    [['dashboard','Dashboard','home'],['toyworks','Toyworks','toy'],['workshop','Workshop','work'],['mailroom','Mailroom','mail'],['naughty','Naughty list','list'],['stables','Stables','shoe'],['brand','Brand','swatch'],['about','About us','about']].forEach(v=>R.push({g:'Go to',label:v[1],icon:v[2],kw:'screen page open',run:()=>{location.hash='#'+v[0]}}));
    BATCHES.forEach(b=>R.push({g:'Batches',label:b.toy,meta:b.id+', '+STAGES[b.stage]+', Line '+b.line+' '+lineName(b.line),tag:b.stage===5?tagH('Done',' plain'):tagH(ST[b.status][0],ST[b.status][1]),icon:'toy',kw:b.to+' '+b.due+' batch',need:b.status!=='ok'&&b.stage<5,run:via('toyworks',()=>openBatch(b.id))}));
    LETTERS.forEach(l=>R.push({g:'Letters',label:l.from+', '+l.age,meta:l.wishes.map(w=>w[0]).join(' and ')+', '+l.place,tag:tagH(MST[l.status][0],MST[l.status][1]),icon:'mail',kw:l.id+' letter wish',need:l.status==='review',run:via('mailroom',()=>openLetter(l.id))}));
    DEER.forEach(d=>{const s=dstat(d);R.push({g:'Reindeer',label:d.name,meta:d.slot+', fitness '+d.fit+'%',tag:tagH(s[0],s[1]),icon:'shoe',kw:'reindeer',need:d.fly&&d.fit<80,run:via('stables',()=>openDeer(d.id))})});
    KIDS.forEach(k=>{const s=kst(k);R.push({g:'Names',label:k.name+', '+k.age,meta:k.place+', naughty list',tag:tagH(s[0],s[1]),icon:'list',kw:'naughty nice list child report coal apology',need:!k.v&&!k.asked&&lean(k)==='coal',run:via('naughty',()=>openKid(k.id))})});
    R.push({g:'Go to',label:'Server room',meta:'About us, where the Basis team works',icon:'about',kw:'sap basis server servers maintenance transport',hidden:true,run:()=>runT('SM50')});
    R.push({g:'Actions',label:T.paused?'Resume the Santa tracker':'Pause the Santa tracker',icon:T.paused?'play':'pause',kw:'map tracker santa',run:()=>$('#pause').click()});
    R.push({g:'Actions',label:FX.snow?'Turn snow off':'Turn snow on',icon:'snow',kw:'weather effects',run:()=>FX.setSnow(!FX.snow)});
    R.push({g:'Actions',label:FX.sound?'Turn sound off':'Turn sound on',icon:FX.sound?'mute':'sound',kw:'audio music',run:()=>FX.setSound(!FX.sound)});
    R.push({g:'Actions',label:'Ho ho ho',meta:'Send the sleigh across the sky',icon:'bolt',kw:'santa sleigh fly celebrate party',run:()=>FX.flyover()});
    return R}
  function render(){
    const q=inp.value.trim().toLowerCase(),R=all();let res;
    if(!q)res=R.filter(r=>r.need).map(r=>Object.assign({},r,{g:'Needs you now'})).concat(R.filter(r=>(r.g==='Go to'||r.g==='Actions')&&!r.hidden));
    else{const toks=q.split(/\s+/);res=R.filter(r=>{const L=r.label.toLowerCase(),hay=L+' '+(r.meta||'').toLowerCase()+' '+r.kw.toLowerCase()+' '+r.g.toLowerCase();if(!toks.every(t=>hay.includes(t)))return false;r.s=L.startsWith(q)?3:L.includes(q)?2:1;return true})}
    {const tc=q.replace(/^\/[no]/,'').replace(/\s+/g,'').toUpperCase();if(q&&TCODES[tc]){const v=TCODES[tc];res=[{g:'Go to',label:'Run transaction '+tc,meta:VIEWS[v]+(v==='about'&&!/^Z/.test(tc)?', server room':''),icon:'bolt',kw:'',run:()=>runT(tc)}]}}
    res.sort((a,b)=>ORDER.indexOf(a.g)-ORDER.indexOf(b.g)||(b.s||0)-(a.s||0));
    items=res.slice(0,30);sel=Math.min(sel,Math.max(0,items.length-1));let h='',g='';
    items.forEach((r,i)=>{if(r.g!==g){g=r.g;h+='<div class="cmdk-g" role="presentation">'+g+'</div>'}
      h+='<div class="cmdk-i" role="option" id="ck'+i+'" data-i="'+i+'" aria-selected="'+(i===sel)+'"><svg class="ic"><use href="#i-'+r.icon+'"/></svg><span><b>'+esc(r.label)+'</b>'+(r.meta?'<small>'+esc(r.meta)+'</small>':'')+'</span>'+(r.tag||'')+'</div>'});
    list.innerHTML=h||'<div class="cmdk-empty">Nothing matches “'+esc(inp.value.trim())+'”. Try a toy, a child’s name, a city or a reindeer.</div>';
    if(items.length)inp.setAttribute('aria-activedescendant','ck'+sel);else inp.removeAttribute('aria-activedescendant')}
  function mark(){list.querySelectorAll('.cmdk-i').forEach(el=>el.setAttribute('aria-selected',+el.dataset.i===sel));const el=$('#ck'+sel);if(el){el.scrollIntoView({block:'nearest'});inp.setAttribute('aria-activedescendant','ck'+sel)}}
  function open(){if(!wrap.hidden)return;back=document.activeElement;wrap.hidden=false;inp.value='';sel=0;render();inp.focus();FX.sfx('open')}
  function close(restore){if(wrap.hidden)return;wrap.hidden=true;if(restore!==false&&back&&document.contains(back))back.focus()}
  function pick(i){const r=items[i];if(!r)return;close(false);r.run()}
  inp.addEventListener('input',()=>{sel=0;render()});
  inp.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(items.length){sel=(sel+(e.key==='ArrowDown'?1:items.length-1))%items.length;mark()}}
    else if(e.key==='Enter'){e.preventDefault();pick(sel)}
    else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
    else if(e.key==='Tab')e.preventDefault()});
  list.addEventListener('pointermove',e=>{const el=e.target.closest('.cmdk-i');if(el&&+el.dataset.i!==sel){sel=+el.dataset.i;mark()}});
  list.addEventListener('click',e=>{const el=e.target.closest('.cmdk-i');if(el)pick(+el.dataset.i)});
  wrap.addEventListener('pointerdown',e=>{if(e.target===wrap)close()});
  document.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')){e.preventDefault();wrap.hidden?open():close()}
    else if(e.key==='/'&&wrap.hidden&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){e.preventDefault();open()}});
  $('#cmdBtn').addEventListener('click',open);
  $('#cmdKey').textContent=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent||'')?'⌘ K':'Ctrl K';
  return{open,close};
})();

/* ---------- hooks: every action answers with feedback, sound and a line in the live feed ---------- */
function syncToggles(){const s=$('#snowBtn'),a=$('#soundBtn');if(!s||!a)return;
  s.setAttribute('aria-pressed',FX.snow);s.title=FX.snow?'Turn snow off':'Turn snow on';
  a.setAttribute('aria-pressed',FX.sound);a.title=FX.sound?'Turn sound off':'Turn sound on';a.querySelector('use').setAttribute('href','#i-'+(FX.sound?'sound':'mute'))}
syncToggles();
$('#snowBtn').addEventListener('click',()=>FX.setSnow(!FX.snow));
$('#soundBtn').addEventListener('click',()=>{FX.setSound(!FX.sound);FX.sfx('ok')});
$('#pause').addEventListener('click',()=>FX.sfx('open'));
let LP={x:0,y:0,t:-1e9},pendingFlash=null;
addEventListener('pointerdown',e=>{LP={x:e.clientX,y:e.clientY,t:performance.now()}},{capture:true,passive:true});
function fxOrigin(){if(performance.now()-LP.t<900)return LP;const a=document.activeElement;
  if(a&&a!==document.body){const r=a.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}}return{x:innerWidth/2,y:innerHeight/2}}
function gainPop(r0){const g=readiness()-r0;if(g<.005)return;const p=$('#readyPill').getBoundingClientRect();if(p.width)FX.floatText('+'+g.toFixed(2),p.left+p.width/2,p.bottom+6)}
function hook(name,after){const orig=window[name];window[name]=function(){const c={o:fxOrigin(),r0:readiness()},out=orig.apply(this,arguments);after.apply(c,arguments);return out}}
hook('moveBatch',function(id){const b=BATCHES.find(x=>x.id===id),top=b.stage===5;FX.burst(this.o.x,this.o.y,top?60:28);FX.sfx(top?'ok':'move');gainPop(this.r0);
  feed(b.toy+' moved to '+STAGES[b.stage].toLowerCase()+(top?'. Loaded and ready to fly':''),top?'gold':'ok');
  pendingFlash='.row[data-open="'+id+'"],.stage[data-stage="'+b.stage+'"]';if(top)setTimeout(FX.flyover,450)});
hook('helpBatch',function(id){const b=BATCHES.find(x=>x.id===id);FX.burst(this.o.x,this.o.y,30);FX.sfx('ok');
  feed('Two helper elves joined Line '+b.line+'. '+b.toy+' are back on pace','ok');pendingFlash='.row[data-open="'+id+'"]'});
hook('openLetter',function(id){const l=LETTERS.find(x=>x.id===id),box=$('#drawer .letter');if(!box||(l.status!=='approved'&&l.status!=='santa'))return;
  const s=document.createElement('i');s.className='stamp '+(l.status==='santa'?'red':'green');s.textContent=l.status==='santa'?'With Santa':'Sent to Toyworks';box.appendChild(s)});
hook('decideLetter',function(id,st){const l=LETTERS.find(x=>x.id===id),s=$('#drawer .stamp');if(s)s.classList.add('fresh');FX.sfx('stamp');
  setTimeout(()=>FX.burst(this.o.x,this.o.y,st==='santa'?16:28,st==='santa'?['#ED4033','#F8F3E7','#FFCC00']:null),180);
  feed(st==='santa'?l.from+'’s letter went to Santa':l.from+'’s wish is matched to batch '+l.wishes[0][1],st==='santa'?'gold':'ok');pendingFlash='.row[data-letter="'+id+'"]'});
hook('swapDeer',function(id){const d=DEER.find(x=>x.id===id);FX.burst(this.o.x,this.o.y,28);FX.sfx('ok');feed(d.note,'ok');pendingFlash='.row[data-deer="'+id+'"]'});
hook('feedDeer',function(id){const d=DEER.find(x=>x.id===id);FX.burst(this.o.x,this.o.y,12,['#31C547','#FFCC00','#F8F3E7']);FX.sfx('tick');feed('Evening feed logged for '+d.name,'ok')});
hook('closeBatch',function(){if(!pendingFlash)return;const s=pendingFlash;pendingFlash=null;setTimeout(()=>FX.flash(s),80)});
document.addEventListener('click',e=>{
  const at=()=>e.clientX||e.clientY?{x:e.clientX,y:e.clientY}:fxOrigin();
  const tk=e.target.closest('.tk');
  if(tk){const t=TASKS.find(x=>x.id===+tk.dataset.id);if(!t)return;if(!t.done){FX.sfx('untick');return}
    const o=at();FX.burst(o.x,o.y,14);FX.sfx('tick');feed('Lumi finished: '+t.tx.charAt(0).toLowerCase()+t.tx.slice(1),'ok');
    if(TASKS.every(x=>x.done))setTimeout(()=>{FX.flyover();toast('Every task on your shift is done. Ho ho ho!')},500);return}
  if(e.target.closest('[data-ack]')){const o=at();FX.burst(o.x,o.y,12);FX.sfx('tick');feed('Lumi confirmed Santa’s notice about the test flight','ok')}
});
/* type hohoho anywhere for a test flight */
let typed='';
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.key.length!==1||/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))return;
  typed=(typed+e.key.toLowerCase()).slice(-6);if(typed==='hohoho'){typed='';FX.flyover();toast('Ho ho ho! The sleigh is out for a test flight.')}});

/* ---------- v4 extensions: dashboard fill, stable scene, Elf Workshop page, hidden pixel friends ---------- */
function pix(rows,pal,cls,dy,dx){let h='';dy=dy||0;dx=dx||0;
  rows.forEach((row,y)=>{let x=0;while(x<row.length){const ch=row[x];if(ch==='.'){x++;continue}let x2=x;while(x2<row.length&&row[x2]===ch)x2++;
    h+='<rect x="'+(x+dx)+'" y="'+(y+dy)+'" width="'+(x2-x)+'" height="1" fill="'+(pal[ch]||'#F0F')+'"'+(cls&&cls[ch]?' class="'+cls[ch]+'"':'')+'/>';x=x2}});return h}
const spr=(rows,pal)=>'<svg viewBox="0 0 '+rows[0].length+' '+rows.length+'" width="'+rows[0].length*4+'" height="'+rows.length*4+'" shape-rendering="crispEdges" aria-hidden="true">'+pix(rows,pal)+'</svg>';
(function(){const d=document.querySelector('svg defs');if(!d)return;const s=document.createElementNS('http://www.w3.org/2000/svg','symbol');s.id='i-work';s.setAttribute('viewBox','0 0 12 12');
  s.innerHTML=pix(["....XXXX....",".XX.XXXX.XX.",".XXXXXXXXXX.","..XXXXXXXX..","XXXXX..XXXXX","XXXX....XXXX","XXXX....XXXX","XXXXX..XXXXX","..XXXXXXXX..",".XXXXXXXXXX.",".XX.XXXX.XX.","....XXXX...."],{X:'currentColor'});d.appendChild(s)})();

/* dashboard: what holds readiness back, and an advent calendar under the countdown */
function renderNeck(){const el=$('#neck');if(!el)return;
  const q=[[G.plan-G.built,'still to be built'],[G.built-G.wrapped,'built and waiting to be wrapped'],[G.wrapped-G.loaded,'wrapped and waiting at the loading bay'],[G.loaded-G.stocked,'on the sleigh, waiting for a depot run']].sort((a,b)=>b[0]-a[0])[0];
  el.innerHTML='<span>Biggest queue</span><b>'+fmtM(q[0])+' gifts</b> are '+q[1]+'.'}
hook('paintReady',renderNeck);renderNeck();
let advDay=-1;
function renderAdvent(){const el=$('#advent');if(!el)return;const n=new Date(),d=n.getDate(),open=n.getMonth()===11?Math.min(24,d):0;advDay=d;
  let h='<div class="adv-h"><span>Advent calendar</span><b class="num">'+open+' of 24</b></div><div class="adv-g" aria-hidden="true">';
  for(let i=1;i<=24;i++)h+='<i class="'+(i<=open?'o':i===open+1?'next':'')+(i===24?' eve':'')+'">'+i+'</i>';
  el.innerHTML=h+'</div>'}
renderAdvent();setInterval(()=>{if(new Date().getDate()!==advDay)renderAdvent()},60000);

/* stables: every reindeer in its stall, with its own idle rhythm */
const R_HEAD=[".......A..A..A..",".......AA.A.AA..","........AAAAA...",".........A.A....",".........BBB....",".........BBEB...",".........BBBTTN.",".........BBTT..."],
  R_STORE=["................","................","................","................","....YYYYYYYY....","....YZYYYZYY....","....RRRRRRRR....","....YYZYYYZY....","....YYYYYYYY....","YYYYYYYSYYYYYYYY","YZYYYZYSYZYYYZYY","RRRRRRRSRRRRRRRR","YYZYYYZSYYZYYYZY","YYYYYYYSYYYYYYYY","YZYYYZYSYZYYYZYY","................"],
  R_TORSO=["..BBBBBBBGRG....","..BBBBBBBBBB....","..BBBBBBBBBB....","..BBTTTTTTBB...."],R_LEGS=["...B.S..S.B.....","...B.S..S.B.....","...B.S..S.B.....","...H.H..H.H....."],
  COATS=[['#B27A40','#DCB27F','#8F5C2A'],['#A46C35','#D4A873','#7E4F22'],['#C08A4E','#E6C08E','#9A6A36'],['#96602C','#CFA06A','#6F4720']];
function deerSvg(d,i){const c=COATS[i%COATS.length],pal={A:'#664019',B:c[0],T:c[1],S:c[2],E:'#0C0F1A',N:'#664019',G:'#31C547',R:'#ED4033',H:'#664019'};
  const hay=d.fed?pix(["..Y.",".YZY","YYZY"],{Y:'#E3B94A',Z:'#C79A2B'},null,13,12):pix(["Q..Q","QQQQ"],{Q:'#4A2F17'},null,14,12);
  return '<svg class="rd" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true" style="--coat:'+c[0]+'"><g class="r-legs">'+pix(R_LEGS,pal,null,12)+'</g><g class="r-top"><rect class="r-tail" x="1" y="9" width="1" height="1" fill="#F8F3E7"/>'+pix(R_TORSO,pal,null,9)+'<g class="r-head">'+pix(R_HEAD,pal,{E:'r-eye'},1)+'<rect class="r-ear" x="8" y="5" width="1" height="1" fill="'+c[2]+'"/></g></g>'+hay+'</svg>'}
function renderStableScene(){const el=$('#stable');if(!el)return;
  const fly=DEER.filter(d=>d.fly).sort((a,b)=>SLOTS.indexOf(a.slot)-SLOTS.indexOf(b.slot)),all=fly.concat(DEER.filter(d=>!d.fly));
  el.innerHTML=all.map(d=>{const i=DEER.indexOf(d),s=dstat(d),w=d.slot.split(' pair, ');
    const pos=d.resting?'Resting':!d.fly?'Bench':(({Lead:'Lead',Second:'2nd',Third:'3rd',Wheel:'Wheel'})[w[0]]||w[0])+' '+(w[1]==='left'?'L':'R');
    return '<button class="stall '+(s[1].trim()||'ok')+(d.fly?'':' bench')+(d.resting?' rest':'')+(i%3===1?' nod':'')+(SF.who==='fly'&&!d.fly||SF.who==='bench'&&d.fly?' off':'')+'" data-deer="'+d.id+'" data-pos="'+pos+'" aria-label="'+d.name+'. '+s[0]+', fitness '+d.fit+'%. '+(d.fly?d.slot:'On the bench')+'." style="--rb:'+(2.2+(i*37%10)/10)+'s;--re:'+(4+(i*53%30)/10)+'s;--rt:'+(2.8+(i*29%20)/10)+'s;--rk:'+(3.5+(i*41%40)/10)+'s;--rn:'+(7+(i*23%40)/10)+'s;--ro:-'+(i*17%30)/10+'s">'+deerSvg(d,i)+(d.resting?'<i class="zz" aria-hidden="true">z</i>':d.fly&&d.fit<65?'<i class="alert" aria-hidden="true">!</i>':'')+'<span class="plate"><i></i>'+d.name+'</span></button>'}).join('')
    +'<div class="stall store" data-pos="Store" aria-hidden="true"><svg class="rd" viewBox="0 0 16 16" shape-rendering="crispEdges">'+pix(R_STORE,{Y:'#E3B94A',Z:'#C79A2B',R:'#8F5C2A',S:'#A87F22'})+'</svg><span class="plate"><i></i>Hay</span></div>';
}
hook('renderStables',renderStableScene);renderStableScene();

/* Elf Workshop: the floor with all four lines, and the chain of command */
VIEWS.workshop='Workshop';
const LEADS={1:'Juniper',2:'Clove',3:'Lumi',4:'Alder'},MYLINE=3,CREW0={},HELPERS=['Mossy','Twig'],
  CREW={'TW-2052':['Pip','Saffi','Nutmeg'],'TW-2053':['Tinka','Figgy','Birch','Holly'],'TW-2054':['Fennel','Tansy','Sorrel']},
  RIB={ok:'#31C547',warn:'#FFA015',bad:'#ED4033',done:'#FFCC00'},TOOLC=['#DCB27F','#ED4033','#F8F3E7','#FFCC00','#B27A40'],
  ELF=["....H...","...HH...","..HHHH..",".WWWWWW.","FFFFFFFF","..FFFF..",".GGGGGG.","FGGYGGGF",".GGGGGG.","..KK.KK.",".KKK.KKK"],
  CRATE=["..RR.RR...","...RRR....","BBBBRRBBBB","BPPPRRPPPB","RRRRRRRRRR","BPPPRRPPPB","BPPPRRPPPB","BBBBRRBBBB"];
BATCHES.forEach(b=>CREW0[b.id]=b.crew);
const WSEEN={},WARR={};let WLAST=null;
const elfPal=h=>({H:h,W:'#F8F3E7',F:'#DCB27F',G:'#1B8F2E',Y:'#FFCC00',K:'#664019'});
const elfSvg=(hat,tool,delay)=>'<svg class="elf" viewBox="0 0 10 11" shape-rendering="crispEdges" aria-hidden="true" style="--d:-'+delay+'s">'+pix(ELF,elfPal(hat))+(tool?'<g class="tool"><rect x="8" y="3" width="2" height="2" fill="'+tool+'"/><rect x="8" y="5" width="1" height="2" fill="#664019"/></g>':'')+'</svg>';
const elfHead=hat=>'<svg class="elfhead" viewBox="0 0 8 6" shape-rendering="crispEdges" aria-hidden="true">'+pix(ELF.slice(0,6),elfPal(hat))+'</svg>';
function renderWorkshop(){
  const fl=$('#floor');if(!fl)return;
  const mine=BATCHES.filter(b=>b.line===MYLINE),L=LINES.find(l=>l.id===MYLINE),crew=mine.reduce((a,b)=>a+b.crew,0),att=mine.filter(b=>b.status!=='ok'&&b.stage<5);
  const tile=(a,b,c)=>'<div class="stage stat"><span>'+a+'</span><b class="num">'+b+'</b><small>'+c+'</small></div>';
  $('#workTiles').innerHTML=tile('Your line','Line '+MYLINE,L.name)+tile('Crew on shift',crew,'elves across '+mine.length+' batches')+tile('Output',L.rate.toLocaleString('en'),'toys an hour, '+LST[L.status].toLowerCase())+tile('Needs you',att.length,att.length?att.map(b=>b.toy).join(' and '):'every batch is on pace');
  const now=Date.now();
  let h='<div class="fl-row fl-head"><span></span>'+STAGES.map((s,i)=>'<span><b>'+(i+1)+'</b>'+s+'</span>').join('')+'</div>';
  LINES.forEach(l=>{const me=l.id===MYLINE;
    h+='<div class="fl-row '+l.status+(me?' mine':'')+'" style="--spd:'+Math.max(.5,Math.min(2.4,1200/l.rate)).toFixed(2)+'s"><div class="fl-label"><i class="lamp"></i><b>Line '+l.id+'</b><span>'+l.name+'</span><small>'+LEADS[l.id]+' leads</small><small>'+l.rate.toLocaleString('en')+' an hour</small></div>';
    STAGES.forEach((s,i)=>{h+='<div class="fl-cell">';
      BATCHES.filter(b=>b.line===l.id&&b.stage===i).forEach((b,k)=>{const st=b.stage===5?'done':b.status,helped=b.crew>CREW0[b.id],key=b.stage+(helped?'h':'');
        if(WSEEN[b.id]!==undefined&&WSEEN[b.id]!==key){WARR[b.id]=now;WLAST=b.id}WSEEN[b.id]=key;
        h+='<button class="grp '+st+(now-(WARR[b.id]||0)<1200?' arrive':'')+'" data-wb="'+b.id+'" aria-label="'+b.toy+', '+(st==='done'?'on the sleigh':ST[b.status][0].toLowerCase())+'. Open batch."><span class="lbl">'+b.toy+'</span><svg class="cr" viewBox="0 0 10 8" shape-rendering="crispEdges" aria-hidden="true">'+pix(CRATE,{B:'#8F5C2A',P:'#DCB27F',R:RIB[st]})+'</svg>';
        if(i<5){h+='<span class="elves">';for(let e=0;e<Math.min(2,b.crew);e++)h+=elfSvg('#31C547',TOOLC[i],((e*.23+k*.4+l.id*.11)%1).toFixed(2));
          if(helped)for(let e=0;e<2;e++)h+=elfSvg('#ED4033',TOOLC[i],(.15+e*.3).toFixed(2));h+='</span>'}
        h+='</button>'});
      h+='</div>'});
    h+='<i class="parcel"></i><i class="parcel p2"></i><i class="parcel p3"></i>'+(me?'<span class="boss" aria-hidden="true"><span class="boss-f">'+elfSvg('#FFCC00',null,0)+'</span></span>':'')+'</div>'});
  fl.innerHTML=h;
  const node=(cls,ico,name,role,tag)=>'<div class="org-node pxb '+cls+'">'+ico+'<span><b>'+name+'</b><small>'+role+'</small></span>'+(tag||'')+'</div>';
  let o=node('top','<svg class="hatico" viewBox="0 0 12 12" aria-hidden="true"><use href="#hat"/></svg>','Santa','Chief of Christmas')+'<i class="org-v"></i>'+node('',elfHead('#ED4033'),'Bramble','Workshop chief')+'<i class="org-v"></i><div class="org-row leads">';
  LINES.forEach(l=>{const me=l.id===MYLINE;o+='<div class="org-col">'+node(me?'you':'',elfHead(me?'#FFCC00':'#31C547'),LEADS[l.id]+(me?' (you)':''),'Leads Line '+l.id+', '+l.name,'<span class="tag'+ST[l.status][1]+'">'+LST[l.status]+'</span>')+'</div>'});
  o+='</div><div class="org-row crews">';
  mine.forEach(b=>{const names=(CREW[b.id]||[]).slice(0,CREW0[b.id]),help=b.crew>CREW0[b.id]?HELPERS:[];
    o+='<div class="org-col"><button class="org-node pxb crew" data-wb="'+b.id+'"><span class="crew-h"><b>'+b.toy+'</b>'+(b.stage===5?'<span class="tag plain">Done</span>':'<span class="tag'+ST[b.status][1]+'">'+ST[b.status][0]+'</span>')+'</span><small>'+STAGES[b.stage]+', '+b.crew+' elves</small><span class="crew-l">'+names.map(n=>'<span class="chipelf">'+elfHead('#31C547')+n+'</span>').join('')+help.map(n=>'<span class="chipelf help">'+elfHead('#ED4033')+n+'</span>').join('')+'</span></button></div>'});
  $('#org').innerHTML=o+'</div>';
}
hook('repaint',renderWorkshop);renderWorkshop();
document.addEventListener('click',e=>{const c=e.target.closest('[data-wb]');if(c){lastFocus=c;openBatch(c.dataset.wb)}});
/* after the drawer closes, hand focus back to the redrawn crate and replay its arrival so the change is seen */
hook('closeBatch',()=>{const lf=lastFocus,id=WLAST;WLAST=null;
  if(lf&&lf.dataset&&!lf.isConnected){const n=document.querySelector(lf.dataset.wb?'.view.on [data-wb="'+lf.dataset.wb+'"]':lf.classList.contains('stall')?'.stall[data-deer="'+lf.dataset.deer+'"]':'#none');if(n)n.focus({preventScroll:true})}
  if(id)setTimeout(()=>{const g=document.querySelector('.grp[data-wb="'+id+'"]');if(g){g.classList.remove('arrive');void g.offsetWidth;g.classList.add('arrive')}},120)});
if(location.hash==='#workshop')route();

/* hidden pixel friends: hover a faint sparkle to meet one; folklore and public-domain stories only */
(function(){
  const S='#F8F3E7',K='#0C0F1A',R='#ED4033',Y='#FFCC00',F='#DCB27F',cardOf=id=>()=>{const e=$(id);return e&&e.closest('.card')},q=s=>()=>$(s),HDR='right:2px;top:-10px',COR='right:1px;top:1px';
  const E=[
   {id:'snowman',name:'Snowman',cap:'Built on the night shift. Melts in June.',host:q('#v-dashboard .hello'),css:HDR,pal:{G:'#1B8F2E',W:S,E:K,O:'#FFA015',R:R,B:'#8F5C2A',K:K},
    rows:["....GGGG....","...GGGGGG...","...WWWWWW...","..WWEWWEWW..","..WWWWOOWW..","...WWWWWW...","..RRRRRRRR..",".B.WWWWWW.B.",".BWWWWKWWWB.","..WWWWWWWW..","..WWWWKWWW..","..WWWWWWWW..","...WWWWWW..."]},
   {id:'mouse',name:'Christmas mouse',cap:'Not a creature was stirring, not even a mouse.',host:q('#v-dashboard .count'),css:COR,pal:{M:'#9AA3B5',P:'#F2A7B0',E:K,N:'#F2A7B0',T:'#F2A7B0'},
    rows:[".....MM.....","....MPPM....","..MMMMMMMM..",".MMEMMMMMMM.","NMMMMMMMMMMT",".MMMMMMMMM.T","..........TT"]},
   {id:'cat',name:'Yule Cat',cap:'The Yule Cat of Iceland. Wear something new.',host:cardOf('#tasks'),css:COR,pal:{K:'#4A5578',Y:Y},
    rows:[".K.K..........",".KKK........KK",".YKY.......KK.",".KKKKKKKKKKK..",".KKKKKKKKKKK..","..KKKKKKKKKK..","..KK.KK.KK.KK.","..KK.KK.KK.KK."]},
   {id:'candy',name:'Szaloncukor',cap:'Szaloncukor. The wrapper stays on the tree, the sweet does not.',host:cardOf('#posts'),css:COR,pal:{W:S,R:R,Y:Y},
    rows:["W..W......W..W",".WWW.RRRR.WWW.","WWWWRRYYRRWWWW","WWWWRRYYRRWWWW",".WWW.RRRR.WWW.","W..W......W..W"]},
   {id:'nut',name:'Nutcracker',cap:'The Nutcracker. On guard since 1816.',host:q('#v-toyworks .hello'),css:HDR,pal:{K:'#3B4A6B',Y:Y,F:F,E:K,W:S,R:R},
    rows:["..KKKKKK..","..KKKKKK..","..KYYYYK..","..KKKKKK..","..FFFFFF..","..FEFFEF..","..WWWWWW..","..FWWWWF..",".RRRYYRRR.","RRRRYRRRRR","RRRRYRRRRR",".RRRYRRRR.","..WW..WW..","..WW..WW..","..KK..KK..",".KKK..KKK."]},
   {id:'ginger',name:'Gingerbread Man',cap:'You can’t catch me, I’m the Gingerbread Man!',host:cardOf('#floor'),css:COR,pal:{B:'#B27A40',E:K,W:S,R:R,G:'#31C547'},
    rows:["....BBBB....","...BBBBBB...","...BEBBEB...","...BBWWBB...","....BBBB....",".BBBBBBBBBB.","BWBBBRBBBBWB",".BBBBBBBBBB.","...BBGBBB...","...BBBBBB...","..BBB..BBB..",".BWB....BWB.",".BBB....BBB."]},
   {id:'krampus',name:'Krampusz',cap:'Krampusz keeps the other list.',host:q('#v-mailroom .hello'),css:HDR,pal:{T:F,K:'#5A3A2A',Y:Y,W:S,R:R,P:'#B27A40'},
    rows:[".T........T.",".TT......TT.","..TKKKKKKT..","..KKKKKKKK..","..KYKKKKYK..","..KKKKKKKK..","..KKWRRWKK..","...KKRRKK...",".KKKKRKKKKP.","KKKKKKKKKKP.","KK.KKKKKK.PP","...KKKKKK..P","...KK..KK...","..KKK..KKK.."]},
   {id:'goat',name:'Yule Goat',cap:'The Yule Goat. Made of straw, so keep it away from the lanterns.',host:cardOf('#stable'),css:COR,pal:{H:'#C79A2B',S:'#E3B94A',E:K,R:R},
    rows:["..........HH..",".........HH.H.",".........SSS..","........SSSES.","........RRSS..",".SSSSSSSSSS...","SSSRSSSSRSSS..","SSSRSSSSRSS...",".SS.SS..SS.SS.",".RR.RR..RR.RR.",".SS.SS..SS.SS."]},
   {id:'scrooge',name:'Scrooge',cap:'Bah! Humbug!',host:q('#v-brand .hello'),css:HDR,pal:{W:S,F:F,G:'#9AA3B5',E:K,K:K,D:'#BA1A1A',Y:Y},
    rows:["......WW.....",".....WWWW.W..","....WWWWWW...","....FFFFFF...","...GFEFFEFG..","....FFFFFF...","....FFKKFF...","...DDDDDDDD..","..DDDDDDDDDD.",".FDDDDDDDDDFY","..DDDDDDDD.W.","..DDDDDDDD.W.","..DDDDDDDD...","...FF..FF...."]},
   {id:'belsnickel',name:'Belsnickel',cap:'Belsnickel. He asks if you’ve been good, but he already knows.',host:q('#v-naughty .hello'),css:HDR,pal:{K:'#5A3A2A',F:F,E:K,W:'#D8D2C4',B:'#7A5634',S:'#8F5C2A',D:'#3B2513'},
    rows:["....KKKK....","...KKKKKK...","..KKKKKKKK..","...FFFFFF...","...FEFFEF...","..WFFFFFFW..","..WWWWWWWW..","...WWWWWW..S",".BBBWWWWBBBS","BBBBBWWBBBBS","BBBBBBBBBBBS",".BBBBBBBBB.S",".BBBBBBBBB..","..BB...BB...",".DDD...DDD.."]}];
  let found=[];try{found=JSON.parse(localStorage.getItem('elfos-eggs')||'[]')}catch(e){}
  E.forEach(g=>{const host=g.host();if(!host)return;host.classList.add('egg-host');
    const el=document.createElement('span');el.className='egg'+(found.includes(g.id)?' found':'');el.dataset.egg=g.id;el.setAttribute('aria-hidden','true');el.style.cssText=g.css;
    el.innerHTML='<i></i><span class="egg-pop">'+spr(g.rows,g.pal)+'<em>'+g.cap+'</em></span>';
    const hit=ev=>{if(ev.type==='pointerdown'){el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),3400)}
      if(found.includes(g.id))return;found.push(g.id);el.classList.add('found');try{localStorage.setItem('elfos-eggs',JSON.stringify(found))}catch(e){}
      const r=el.getBoundingClientRect();FX.burst(r.left+11,r.top+11,14);FX.sfx('tick');
      if(found.length>=E.length){toast('All '+E.length+' secrets found. Ho ho ho!');setTimeout(FX.flyover,600)}else toast('Secret found: '+g.name+'. '+found.length+' of '+E.length+'.')};
    el.addEventListener('pointerenter',hit);el.addEventListener('pointerdown',hit);host.appendChild(el)});
})();

/* ---------- Naughty list: the List, second checks, apologies ---------- */
VIEWS.naughty='Naughty list';
const LIST_YEAR={names:2412,nice:98.6};
const KIDS=[
 {id:'mila',name:'Mila',age:8,place:'Kraków, Poland',by:'Hazel',wish:['Music box','TW-2053'],deeds:[[3,'Shared her sledge with the new girl on her street'],[-2,'Hid her brother’s left boot for a whole week'],[-1,'Fed her broccoli to the dog under the table']],sorry:[3,'Gave the boot back with a sorry note tucked inside']},
 {id:'theo',name:'Theo',age:7,place:'Bristol, UK',by:'Quince',wish:['Telescope','TW-2054'],deeds:[[2,'Read his baby brother a bedtime story every night'],[-3,'Said the dog ate his homework. The family has no dog']],sorry:[3,'Owned up to his teacher and did the homework twice']},
 {id:'amara',name:'Amara',age:6,place:'Lagos, Nigeria',by:'Hazel',letter:'L-8844',wish:['Plush polar bear','TW-2040'],deeds:[[3,'Walked the neighbour’s dog every day of the rainy season'],[2,'Taught her little cousin to count to a hundred'],[-1,'Took an extra biscuit before dinner']]},
 {id:'kenji',name:'Kenji',age:9,place:'Osaka, Japan',by:'Quince',letter:'L-8842',wish:['Toy robot','TW-2052'],deeds:[[3,'Carried his grandma’s shopping up four flights of stairs'],[-2,'Drew a moustache on the family portrait']]},
 {id:'lucia',name:'Lucía',age:10,place:'Valparaíso, Chile',by:'Hazel',wish:['Jigsaw puzzle','TW-2061'],deeds:[[3,'Took a lost wallet back to the bakery'],[2,'Gave half her birthday cake to the school caretaker']]},
 {id:'oskar',name:'Oskar',age:9,place:'Bergen, Norway',by:'Quince',wish:['Sled','TW-2033'],deeds:[[2,'Fed the garden birds every morning'],[-2,'Hit the postman with a snowball. Twice'],[-3,'Swapped the salt and the sugar before his sister’s party'],[-2,'Hid the TV remote for eleven days']],sorry:[3,'Baked his sister a new cake and cleared the postman’s path']},
 {id:'elif',name:'Elif',age:6,place:'Istanbul, Türkiye',by:'Hazel',wish:['Storybook','TW-2060'],deeds:[[1,'Watered every plant on the balcony all summer'],[-2,'Put a frog in the bath, then blamed the plumber']],sorry:[3,'Said sorry to the plumber and let the frog go in the park']},
 {id:'noah',name:'Noah',age:6,place:'Toronto, Canada',by:'Quince',letter:'L-8846',wish:['A real reindeer',null],deeds:[[3,'Made a get-well card for everyone in his class'],[-1,'Ate the roof off the gingerbread house before it was finished']]},
 {id:'aiyana',name:'Aiyana',age:8,place:'Anchorage, USA',by:'Hazel',wish:['Teddy bear','TW-2041'],deeds:[[3,'Taught her cousin to skate'],[1,'Kept her room tidy for a whole month']],v:'nice'},
 {id:'bao',name:'Bao',age:9,place:'Hanoi, Vietnam',by:'Quince',wish:['Wooden train set','TW-2031'],deeds:[[2,'Fixed his grandad’s radio with a paper clip'],[-1,'Rang a neighbour’s doorbell and ran away, once']],v:'nice'}];
const kGood=k=>k.deeds.reduce((a,d)=>a+Math.max(0,d[0]),0),kBad=k=>k.deeds.reduce((a,d)=>a-Math.min(0,d[0]),0),kScore=k=>kGood(k)-kBad(k);
function lean(k){const s=kScore(k);return s>=1?'nice':s>=-2?'watch':'coal'}
KIDS.forEach(k=>{k.v=k.v||null;k.asked=null;k.fresh=-1;k.first=lean(k)});
const LS={f:'all',last:null,v:null,at:0,done:false},FIRST={nice:'suggested nice',watch:'called it close',coal:'suggested coal'},
  COALPAL=['#15161B','#2E3038','#4A4C58','#8A8F99'],sgn=n=>(n>0?'+':n<0?'−':'')+Math.abs(n),city=k=>k.place.split(',')[0];
function kst(k){if(k.v)return k.v==='nice'?['Nice list','']:k.v==='coal'?['Coal',' bad']:['Santa decides',' warn'];
  if(k.asked==='wait')return['Waiting',' plain'];const L=lean(k);return L==='nice'?['Leans nice',' plain']:L==='watch'?['On watch',' warn']:['Leans coal',' bad']}
const tiltOf=k=>Math.max(-16,Math.min(16,(kBad(k)-kGood(k))*2.4));
const tug=k=>'<span class="tug" aria-hidden="true"><i class="g" style="flex:'+kGood(k)+'"></i><i class="n" style="flex:'+kBad(k)+'"></i></span>';

/* pixel sprites for the hall */
const GIFT=["..R..R..","...RR...","BBBRRBBB","BBBRRBBB","RRRRRRRR","BBBRRBBB","BBBRRBBB","BBBRRBBB"],
  GPAL=[{B:'#31C547',R:'#ED4033'},{B:'#ED4033',R:'#FFCC00'},{B:'#FFCC00',R:'#BA1A1A'},{B:'#F8F3E7',R:'#31C547'},{B:'#1B8F2E',R:'#F8F3E7'}],
  GIFT_AT=[[0,24],[9,24],[18,24],[27,24],[5,16],[14,16],[23,16],[9,8],[18,8],[14,0]],
  BUCKET=["......HHHHHHHHHH......",".....H..........H.....","....H............H....","IIIIIIIIIIIIIIIIIIIIII",".MMMMMMMMMMMMMMMMMMMM.",".MLLMMMMMMMMMMMMMMMMM.",".MLMMMMMMMMMMMMMMMMMM.","..MMMMMMMMMMMMMMMMMM..","..MLMMMMMMMMMMMMMMMM..","..MMMMMMMMMMMMMMMMMM..","...MMMMMMMMMMMMMMMM...","...MMMMMMMMMMMMMMMM...","...DDDDDDDDDDDDDDDD..."],
  BPAL={H:'#8A8F99',I:'#B8BFCC',M:'#4A5060',L:'#6A7282',D:'#2A2E37'},LUMP=[".KK.","KKGK","KKKK"],LPAL={K:'#15161B',G:'#4A4C58'},
  LUMP_AT=[[3,8],[7,8],[11,8],[15,8],[5,6],[9,6],[13,6],[9,4]],COAL_BASE=1,
  QUILL='<svg class="quill" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">'+pix([".......WW","......WWG",".....WWG.","....WWG..","...WWG...","..WWG....",".WG......","K........"],{W:'#F8F3E7',G:'#9AA3B5',K:'#2B1D10'})+'</svg>';
function pileSvg(n,drop){let h='';GIFT_AT.forEach((p,i)=>{h+=i<n?'<g transform="translate('+p[0]+' '+p[1]+')"><g'+(i===drop?' class="drop"':'')+'>'+pix(GIFT,GPAL[(i*2+1)%GPAL.length])+'</g></g>'
    :'<rect class="ghost" x="'+(p[0]+.5)+'" y="'+(p[1]+.5)+'" width="7" height="7"/>'});
  return '<svg viewBox="0 0 35 32" shape-rendering="crispEdges" aria-hidden="true">'+h+'</svg>'}
function bucketSvg(n,drop){let h=pix(BUCKET,BPAL,null,8);LUMP_AT.slice(0,n).forEach((p,i)=>{h+='<g transform="translate('+p[0]+' '+p[1]+')"><g'+(i===drop?' class="drop"':'')+'>'+pix(LUMP,LPAL)+'</g></g>'});
  return '<svg viewBox="0 0 22 21" shape-rendering="crispEdges" aria-hidden="true">'+h+'</svg>'}
function scaleSvg(g,n){let L='',R='';
  for(let i=0;i<Math.min(3,Math.ceil(g/2));i++)L+=pix([".R.","GRG","GRG"],{R:'#ED4033',G:'#31C547'},null,16,3+i*4);
  for(let i=0;i<Math.min(3,Math.ceil(n/2));i++)R+=pix([".K.","KKK","KKK"],{K:'#15161B'},null,16,48+i*4);
  return '<rect x="24" y="31" width="16" height="2" fill="#5A3A1C"/><rect x="27" y="29" width="10" height="2" fill="#8F5C2A"/><rect x="31" y="7" width="2" height="22" fill="#8F5C2A"/><rect x="30" y="3" width="4" height="3" fill="#FFCC00"/>'
    +'<g class="beam"><rect x="9" y="6" width="46" height="2" fill="#DCB27F"/><rect x="8" y="5" width="2" height="4" fill="#FFCC00"/><rect x="54" y="5" width="2" height="4" fill="#FFCC00"/></g>'
    +'<g class="pan-l"><rect x="9" y="9" width="1" height="10" fill="#9AA3B5"/><rect x="2" y="19" width="15" height="2" fill="#B8BFCC"/><rect x="4" y="21" width="11" height="1" fill="#8A8F99"/>'+L+'</g>'
    +'<g class="pan-r"><rect x="54" y="9" width="1" height="10" fill="#9AA3B5"/><rect x="47" y="19" width="15" height="2" fill="#B8BFCC"/><rect x="49" y="21" width="11" height="1" fill="#8A8F99"/>'+R+'</g>'
    +'<rect x="31" y="6" width="2" height="2" fill="#FFCC00"/>'}

/* page */
function renderList(){
  const left=KIDS.filter(k=>!k.v).length,close=KIDS.filter(k=>!k.v&&lean(k)!=='nice').length,coal=KIDS.filter(k=>k.v==='coal').length,nice=KIDS.filter(k=>k.v==='nice').length;
  const tile=(a,b,c)=>'<div class="stage stat"><span>'+a+'</span><b class="num">'+b+'</b><small>'+c+'</small></div>';
  $('#listTiles').innerHTML=tile('Nice this year',LIST_YEAR.nice+'%','of '+fmtM(LIST_YEAR.names)+' children')+tile('Second checks',left?left+' left':'All done','of '+KIDS.length+' names tonight')
    +tile('Close calls',close,close?'an apology could tip them':'none left tonight')+tile('Coal tonight',coal+(coal===1?' sack':' sacks'),coal?'each comes with a note from Santa':'coal is the last resort');
  const recent=Date.now()-LS.at<1600,next=KIDS.find(k=>!k.v&&k.asked!=='wait');
  $('#listYear').textContent=fmtM(LIST_YEAR.names)+' names this year, '+LIST_YEAR.nice+'% nice';
  $('#paper').classList.toggle('all',!left);
  $('#listLines').innerHTML=KIDS.map(k=>{const s=kst(k),st=k.v||(k.asked==='wait'?'wait':'todo');
    return '<button class="ln'+(k===next?' next':'')+'" data-kid="'+k.id+'" aria-label="'+k.name+', '+k.place+'. '+s[0]+'. Open report."><span class="nm"><b>'+k.name+'</b><small>'+city(k)+'</small></span>'
      +'<span class="ck on" title="First check: '+k.by+'">'+ic('check')+'</span><span class="ck'+(k.v?' on':'')+'">'+(k.v?ic('check'):'')+(k===next?QUILL:'')+'</span>'
      +'<span class="stp '+st+(recent&&LS.last===k.id&&k.v?' thud':'')+'">'+({nice:'Nice',coal:'Coal',watch:'Watch',wait:'Wait',todo:'Sign'})[st]+'</span></button>'}).join('');
  $('#nicePile').innerHTML='<span class="board">Nice</span>'+pileSvg(nice,recent&&LS.v==='nice'?nice-1:-1)+'<span class="plate"><i></i>Nice tonight <b class="num">'+nice+'</b></span>';
  $('#coalPile').innerHTML='<span class="board">Coal</span>'+bucketSvg(COAL_BASE+coal,recent&&LS.v==='coal'?COAL_BASE+coal-1:-1)+'<span class="plate"><i></i>Coal tonight <b class="num">'+coal+'</b></span>';
  renderKids();renderListOverview();renderListOrg();
}
function renderKids(){
  $('#listFilters').innerHTML=[['all','All names'],['todo','Needs your check'],['close','Close calls'],['done','Signed']].map(f=>'<button class="chip" aria-pressed="'+(LS.f===f[0])+'" data-nf="'+f[0]+'">'+f[1]+'</button>').join('');
  const list=KIDS.filter(k=>LS.f==='todo'?!k.v:LS.f==='close'?!k.v&&lean(k)!=='nice':LS.f==='done'?!!k.v:true);
  $('#kids').innerHTML=list.length?list.map(k=>{const s=kst(k);
    return '<button class="row k" data-kid="'+k.id+'"><span><b>'+k.name+', '+k.age+'</b><small>'+k.place+'</small></span><span class="c-line">First check by '+k.by+'<small>'+FIRST[k.first]+'</small></span>'
      +'<span class="c-qty num">'+sgn(kScore(k))+'<small>score</small></span><span class="c-wide">'+tug(k)+'<small class="num" style="margin-top:6px">Good +'+kGood(k)+(kBad(k)?', naughty −'+kBad(k):', nothing naughty')+'</small></span>'
      +'<span class="tag'+s[1]+'">'+s[0]+'</span><span class="chev">'+ic('chev')+'</span></button>'}).join('')
    :'<p class="empty">No names here right now.</p>';
}
function renderListOverview(){const el=$('#ovList');if(!el)return;
  const left=KIDS.filter(k=>!k.v).length,c={nice:0,watch:0,coal:0};KIDS.forEach(k=>c[k.v||lean(k)]++);
  const close=KIDS.filter(k=>!k.v&&lean(k)!=='nice');
  el.innerHTML=kpi(LIST_YEAR.nice+'%','of '+fmtM(LIST_YEAR.names)+' children are nice this year',left?['warn',left+(left>1?' names need':' name needs')+' your check']:['','All signed tonight'])
    +'<div class="stack" role="img" aria-label="Tonight’s names: '+c.nice+' nice, '+c.watch+' on watch, '+c.coal+' coal"><i style="flex:'+c.nice+'"></i><i class="s3" style="flex:'+c.watch+'"></i><i class="s4" style="flex:'+c.coal+'"></i></div>'
    +'<div class="legend"><span><i></i>Nice '+c.nice+'</span><span><i class="s3"></i>On watch '+c.watch+'</span><span><i class="s4"></i>Coal '+c.coal+'</span></div>'
    +(close.length?'<p class="cap">Close calls waiting for you</p>'+close.slice(0,3).map(k=>{const s=kst(k);return '<button class="linerow" data-kid="'+k.id+'"><span><b style="font-weight:600">'+k.name+', '+k.age+'</b><small>'+k.place+'</small></span>'+tug(k)+'<span class="tag'+s[1]+'">'+s[0]+'</span></button>'}).join('')
      :'<p class="cap">No close calls left tonight.</p>');
}
function renderListOrg(){const el=$('#listOrg');if(!el)return;
  const left=KIDS.filter(k=>!k.v).length,by=n=>KIDS.filter(k=>k.by===n).length;
  const node=(cls,ico,name,role,tag)=>'<div class="org-node pxb '+cls+'">'+ico+'<span><b>'+name+'</b><small>'+role+'</small></span>'+(tag||'')+'</div>';
  el.innerHTML=node('top','<svg class="hatico" viewBox="0 0 12 12" aria-hidden="true"><use href="#hat"/></svg>','Santa','Final say on Christmas Eve')+'<i class="org-v"></i>'
    +node('',elfHead('#ED4033'),'Hazel','Keeper of the List','<span class="tag plain">'+by('Hazel')+' first checks</span>')+'<i class="org-v"></i>'
    +'<div class="org-row duo"><div class="org-col">'+node('',elfHead('#31C547'),'Quince','First checks','<span class="tag plain">'+by('Quince')+' names</span>')+'</div>'
    +'<div class="org-col">'+node('you',elfHead('#FFCC00'),'Lumi (you)','Second checks tonight','<span class="tag'+(left?' warn':'')+'">'+(left?left+' left':'All signed')+'</span>')+'</div></div>';
}

/* the report drawer */
function openKid(id,from){const k=KIDS.find(x=>x.id===id);if(!k)return;
  const s=kst(k),g=kGood(k),n=kBad(k),L=lean(k),t=tiltOf(k),f=from===undefined?0:from,dy=v=>(23*Math.sin(v*Math.PI/180)).toFixed(2)+'px';
  const note=k.v?'Signed by '+k.by+' and you. Santa can still change it on Christmas Eve.'
    :k.asked==='wait'?'You asked '+k.name+' for an apology. Replies come back fast in December.'
    :'First check by '+k.by+': '+({nice:'more good than naughty. Suggests the nice list.',watch:'a close one. An apology could tip it.',coal:'more naughty than good. Suggests coal, unless an apology comes.'})[L];
  const b=k.wish[1]&&BATCHES.find(x=>x.id===k.wish[1]);
  let acts='';
  if(k.v)acts='<button class="btn" data-unsign="'+k.id+'">Remove my signature</button>';
  else if(k.asked==='wait')acts='<p class="wait">Waiting for '+k.name+'’s reply</p>';
  else{if(L==='nice')acts+='<button class="btn primary" data-sign="'+k.id+'" data-v="nice">Sign as nice</button>';
    if(L!=='nice'&&k.sorry&&!k.asked)acts+='<button class="btn primary" data-sorry="'+k.id+'">Ask for an apology</button>';
    if(L==='watch')acts+='<button class="btn" data-sign="'+k.id+'" data-v="watch">Keep on watch</button>';
    if(L==='coal')acts+='<button class="btn coalb" data-sign="'+k.id+'" data-v="coal">Sign as coal</button>'}
  $('#drawer').innerHTML='<header><div><span class="tag'+s[1]+'">'+s[0]+'</span><h2>'+k.name+', '+k.age+'</h2><p class="sub" style="color:var(--frost);margin-top:4px">'+k.place+'</p></div><button class="btn icon" data-close="1" aria-label="Close report">'+ic('x')+'</button></header>'
    +'<div class="body"><div class="note'+(k.v||L==='nice'?' calm':'')+'">'+note+'</div>'
    +'<div class="weigh" data-kid-scale="'+k.id+'"><svg class="scale" viewBox="0 0 64 34" shape-rendering="crispEdges" role="img" aria-label="Good '+g+', naughty '+n+'" style="--tilt:'+t+'deg;--from:'+f+'deg;--dy:'+dy(t)+';--dy0:'+dy(f)+'">'+scaleSvg(g,n)+'</svg>'
    +'<div class="weigh-l"><span class="g">Good <b class="num">+'+g+'</b></span><span class="n">Naughty <b class="num">'+(n?'−'+n:'0')+'</b></span></div></div>'
    +'<ol class="deeds">'+k.deeds.map((d,i)=>'<li class="'+(d[0]>0?'good':'bad')+(i===k.fresh?' fresh':'')+'"><b class="num">'+sgn(d[0])+'</b><span>'+d[1]+'.</span></li>').join('')+'</ol>'
    +'<div class="facts"><div><span>First check</span><b>'+k.by+', '+FIRST[k.first]+'</b></div><div><span>Second check</span><b>'+(k.v?'You, '+s[0].toLowerCase():'Waiting for you')+'</b></div><div><span>Wish</span><b>'+k.wish[0]+'</b></div><div><span>Score</span><b class="num">'+sgn(g-n)+'</b></div></div>'
    +((b||k.letter)?'<div class="kid-links">'+(b?'<button class="btn sm" data-open="'+b.id+'">Open batch '+b.id+'</button>':'')+(k.letter?'<button class="btn sm" data-letter="'+k.letter+'">Read '+k.name+'’s letter</button>':'')+'</div>':'')
    +'</div><footer>'+acts+'</footer>';
  document.body.classList.add('open');$('#drawer [data-close]').focus();
}
const backSel=id=>{const l=lastFocus;if(!l||!l.dataset||l.dataset.kid!==id)return null;return (l.classList.contains('row')?'.row':l.classList.contains('linerow')?'.linerow':'.ln')+'[data-kid="'+id+'"]'};
function signKid(id,v){const k=KIDS.find(x=>x.id===id);if(!k||k.v)return;
  const back=backSel(id);k.v=v;LS.last=id;LS.v=v;LS.at=Date.now();closeBatch();
  setTimeout(()=>{renderList();
    const st=$('#listLines [data-kid="'+id+'"] .stp'),r=st&&st.getBoundingClientRect(),vis=r&&r.width&&r.bottom>0&&r.top<innerHeight;
    let o={x:innerWidth/2,y:innerHeight/2};
    if(vis)o={x:r.left+r.width/2,y:r.top+r.height/2};else{const e=$(back||'.row[data-kid="'+id+'"]'),q=e&&e.getBoundingClientRect();if(q&&q.width)o={x:q.right-90,y:q.top+q.height/2};FX.flash('.row[data-kid="'+id+'"]')}
    FX.burst(o.x,o.y,v==='nice'?30:v==='coal'?24:14,v==='nice'?null:v==='coal'?COALPAL:['#FFA015','#FFCC00','#F8F3E7']);FX.sfx('stamp');if(v==='nice')setTimeout(()=>FX.sfx('ok'),160);
    if(back){const nn=$(back);if(nn)nn.focus({preventScroll:true})}
    allDone()},170);
  if(v==='nice'){toast('Signed as nice. '+k.name+' is on the nice list.');feed(k.name+' in '+city(k)+' is on the nice list, signed by '+k.by+' and Lumi','ok')}
  else if(v==='coal'){toast('Signed as coal. '+k.name+' gets a lump and a note from Santa.');feed('Coal for '+k.name+' in '+city(k)+', with a note from Santa: try again next year','bad')}
  else{toast(k.name+' stays on watch. Santa decides on Christmas Eve.');feed(k.name+' in '+city(k)+' stays on watch until Christmas Eve','warn')}
}
function unsignKid(id){const k=KIDS.find(x=>x.id===id);if(!k||!k.v)return;k.v=null;LS.last=null;LS.done=false;
  const t=TASKS.find(x=>x.go==='naughty');if(t&&t.done){t.done=false;renderTasks()}
  renderList();openKid(id,tiltOf(k));toast('Signature removed. '+k.name+' is back in your queue.')}
function askSorry(id){const k=KIDS.find(x=>x.id===id);if(!k||k.asked||!k.sorry)return;
  k.asked='wait';renderList();openKid(id,tiltOf(k));toast('Asked '+k.name+' for an apology.');FX.sfx('tick');
  setTimeout(()=>{const t0=tiltOf(k);k.deeds.push(k.sorry);k.fresh=k.deeds.length-1;k.asked='done';renderList();
    const open=document.body.classList.contains('open')&&$('#drawer [data-kid-scale="'+id+'"]'),L=lean(k);
    if(open)openKid(id,t0);
    toast(k.name+' said sorry. The report now '+(L==='nice'?'leans nice.':'is a close call.'));feed(k.name+' in '+city(k)+' said sorry. The report now '+(L==='nice'?'leans nice':'is a close call'),'gold');FX.sfx('ok');
    const w=open&&$('#drawer .weigh');if(w){const r=w.getBoundingClientRect();FX.burst(r.left+r.width/2,r.top+30,18,['#FFCC00','#31C547','#F8F3E7'])}
  },2600)}
function allDone(){if(LS.done||KIDS.some(k=>!k.v))return;LS.done=true;
  const t=TASKS.find(x=>x.go==='naughty');if(t&&!t.done){t.done=true;renderTasks()}
  setTimeout(()=>{const p=$('#paper'),r=p&&p.getBoundingClientRect();if(r&&r.width)FX.burst(r.left+r.width/2,r.top+r.height/2,60);
    toast('Every name tonight has two signatures. Nice work, Lumi.');feed('Lumi signed every second check on tonight’s list','gold');FX.sfx('ok')},650)}

document.addEventListener('click',e=>{const t=e.target;let x;
  if((x=t.closest('[data-sign]')))signKid(x.dataset.sign,x.dataset.v);
  else if((x=t.closest('[data-sorry]')))askSorry(x.dataset.sorry);
  else if((x=t.closest('[data-unsign]')))unsignKid(x.dataset.unsign);
  else if((x=t.closest('[data-nf]'))){LS.f=x.dataset.nf;renderKids()}
  else if((x=t.closest('[data-kid]'))){lastFocus=x;if(!x.closest('#v-naughty'))location.hash='#naughty';openKid(x.dataset.kid);FX.sfx('open')}
});
hook('closeBatch',()=>{const l=lastFocus;if(l&&l.dataset&&l.dataset.kid&&!l.isConnected){const n=$('.view.on [data-kid="'+l.dataset.kid+'"]');if(n)n.focus({preventScroll:true})}});
TASKS.push({id:8,tx:'Sign tonight’s second checks on the naughty list',time:'22:30',done:false,go:'naughty'});
renderTasks();renderList();
if(location.hash==='#naughty')route();

/* ---------- About us: the team, the server room, and a status bar that gives away what it all runs on ---------- */
VIEWS.about='About us';
const TCODES={ZSANTA:'dashboard',ZTOYS:'toyworks',ZFLOOR:'workshop',ZMAIL:'mailroom',ZLIST:'naughty',ZDEER:'stables',ZBRAND:'brand',ZABOUT:'about',SM50:'about',SM51:'about',SM66:'about',SM37:'about',STMS:'about',ST22:'about',SM21:'about'},
  TX_OF={dashboard:'ZSANTA',toyworks:'ZTOYS',workshop:'ZFLOOR',mailroom:'ZMAIL',naughty:'ZLIST',stables:'ZDEER',brand:'ZBRAND',about:'ZABOUT'};
const MATES=[
 {id:'akos',name:'Akos',hat:'#ED4033',coat:'#1B8F2E',ink:'#F8F3E7',acc:'glasses',role:'Basis elf. Carries every transport from DEV to PRD by hand.',line:'Transport released. Nobody touch PRD.'},
 {id:'dani',name:'Dani',hat:'#31C547',coat:'#BA1A1A',ink:'#0C0F1A',acc:'headset',role:'Cable elf. Keeps the racks tidy and every light green.',line:'Green lights only. That’s the rule.'},
 {id:'rajmi',name:'Rajmi',hat:'#FFCC00',coat:'#DCD5C4',ink:'#0C0F1A',acc:'scarf',role:'Bug hunter. Chases bugs until the short dumps hit zero.',line:'It worked on my sleigh!'}];
const MATE_BASE=["............PP..","..........HHPP..","........HHHH....",".......HHHHH....","......HHHHHH....",".....HHHHHHH....","....HHHHHHHHH...","...WWWWWWWWWWW..","....FFFFFFFFF...","..EEFKFFFFFKFEE.","...EFFFFFFFFFE..","....FNFFFFFNF...","....FFFMMMFFF...",".....FFFFFFF....","....CCCCCCCCC...","...GGGGGGGGGGG..","..AGGGGGGGGGGGA.","..AGGYYYBYYYGGA.","...GGGGGGGGGGG..","...DDDD...DDDD.."],
  MATE_ACC={glasses:[[4,8,'O'],[5,8,'O'],[6,8,'O'],[10,8,'O'],[11,8,'O'],[12,8,'O'],[4,9,'L'],[6,9,'L'],[7,9,'O'],[8,9,'O'],[9,9,'O'],[10,9,'L'],[12,9,'L']],
    headset:[[2,9,'S'],[3,9,'S'],[2,10,'S'],[3,10,'S'],[13,9,'S'],[14,9,'S'],[13,10,'S'],[14,10,'S'],[12,11,'S'],[11,12,'R']],
    scarf:[[4,14,'R'],[5,14,'Q'],[6,14,'R'],[7,14,'Q'],[8,14,'R'],[9,14,'Q'],[10,14,'R'],[11,14,'Q'],[12,14,'R'],[12,15,'Q'],[12,16,'R'],[12,17,'Q'],[13,17,'R']]};
function portrait(m){const r=MATE_BASE.map(s=>s.split(''));MATE_ACC[m.acc].forEach(p=>{r[p[1]][p[0]]=p[2]});
  const pal={P:'#F8F3E7',H:m.hat,W:'#F8F3E7',F:'#DCB27F',E:'#C99A66',K:'#0C0F1A',N:'#F2A7B0',M:'#8A2A1A',C:'#FFCC00',G:m.coat,A:'#DCB27F',Y:'#3B2513',B:'#FFCC00',D:'#664019',O:'#0C0F1A',L:'#9AD7FF',S:'#3A3F4A',R:'#ED4033',Q:'#F8F3E7'};
  return '<svg class="mate-svg" viewBox="0 0 16 20" shape-rendering="crispEdges" aria-hidden="true">'+pix(r.map(a=>a.join('')),pal,{K:'pe'})+'</svg>'}
const BUG_S='<svg viewBox="0 0 6 6" shape-rendering="crispEdges" aria-hidden="true">'+pix([".K..K.","..KK..",".RRRR.","RKRRKR","RRRRRR",".K..K."],{K:'#15161B',R:'#ED4033'})+'</svg>',
  NET_S='<svg class="bugnet" viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true">'+pix(["...WWW.","..W...W","..W...W","...WWW.","..K....",".K.....","K......"],{W:'#F8F3E7',K:'#8F5C2A'})+'</svg>',
  BOX_S='<svg class="cr-s" viewBox="0 0 10 8" shape-rendering="crispEdges" aria-hidden="true">'+pix(CRATE,{B:'#8F5C2A',P:'#DCB27F',R:'#FFCC00'})+'</svg>',
  RACKS=[['DEV','dev',17],['QAS','qas',27.5],['PRD','prd',38],['PRD','prd',48.5],['DB','db',59],['ARC','arc',69.5]];
const TRS=[{id:'S4CK900417',tx:'Naughty list: apology button',at:1},{id:'S4CK900418',tx:'Sleigh route: avoid snowballs over Bergen',at:0},{id:'S4CK900409',tx:'Readiness bar: candy stripes',at:2},{id:'S4CK900415',tx:'Stables: feed plan for the reserve reindeer',at:2}],
  JOBS=[{n:'Z_NICE_LIST_RECALC',st:'Finished',t:'23:59',d:'took 42 s'},{n:'Z_SLEIGH_ROUTE_OPT',st:'Active',t:'14:00',d:'running'},{n:'Z_WISH_TO_BATCH_MRP',st:'Finished',t:'06:00',d:'took 3 min 10 s'},{n:'Z_REINDEER_FEED_PLAN',st:'Released',t:'18:00',d:'waiting for its start time'},{n:'Z_COCOA_REORDER',st:'Canceled',t:'02:00',d:'Out of marshmallows'}],
  JST={Finished:'',Active:' warn live',Released:' plain',Canceled:' bad'},SYS={wp:48,bugs:0};

function renderAbout(){
  $('#team').innerHTML=MATES.map(m=>'<article class="card mate" id="mate-'+m.id+'"><div class="mate-pic">'+portrait(m)+'<span class="say" aria-live="polite"></span></div><div class="mate-tx"><h2>'+m.name+'</h2><p>'+m.role+'</p><button class="btn sm" data-hi="'+m.id+'">Say hi to '+m.name+'</button></div></article>').join('');
  const tile=(a,b,c,id)=>'<div class="stage stat"><span>'+a+'</span><b class="num"'+(id?' id="'+id+'"':'')+'>'+b+'</b><small>'+c+'</small></div>';
  $('#sysTiles').innerHTML=tile('System','S4C 800','production client, North Pole')+tile('Work processes',SYS.wp+' of 64','busy right now','wpNum')+tile('Uptime','364 days','restart planned for Boxing Day')+tile('Bugs caught',SYS.bugs,'today. Short dumps: 0','bugNum');
  let h='<div class="tray" aria-hidden="true"></div><div class="win" aria-hidden="true"></div><span class="win-l" aria-hidden="true">Free cooling</span>';
  RACKS.forEach((r,i)=>{h+='<div class="rack '+r[1]+'" style="left:'+r[2]+'%;--d:-'+(i*.37).toFixed(2)+'s" aria-hidden="true"><span class="rk-l">'+r[0]+'</span><i class="led a"></i><i class="led b"></i><i class="led c"></i>'+(i===2?'<span class="brass">Runs on SAP</span>':'')+'</div>'});
  h+='<div class="ladder" aria-hidden="true"></div><div class="desk" aria-hidden="true"><div class="crt"><i></i></div><span class="mug"></span></div>';
  h+=MATES.map(m=>'<button class="mover '+m.id+'" data-mover="'+m.id+'" aria-label="'+m.name+'. Say hi"><span class="nt" style="background:'+m.hat+';color:'+m.ink+'">'+m.name+'</span><span class="say"></span><span class="fl">'+elfSvg(m.hat,m.id==='dani'?'#B8BFCC':null,0)+(m.id==='akos'?BOX_S:'')+(m.id==='rajmi'?NET_S:'')+'</span></button>').join('');
  h+='<button class="bug" aria-label="A bug is loose. Catch it"><span class="bfl">'+BUG_S+'</span></button><div class="rfloor" aria-hidden="true"></div>';
  $('#room').innerHTML=h;renderOps();
}
function renderOps(){
  $('#transports').innerHTML=TRS.map(t=>{const st=['DEV','QAS','PRD'];
    return '<div class="tp"><div class="tp-h"><b>'+t.id+'</b><span>'+t.tx+'</span></div>'
      +(t.busy?'<span class="tag warn">Moving</span>':t.at===2?'<span class="tag">In PRD</span>':'<button class="btn sm" data-tp="'+t.id+'">'+(t.at===0?'Release to QAS':'Import into PRD')+'</button>')
      +'<div class="path" aria-label="Now in '+st[t.at]+'">'+st.map((s,i)=>(i?'<b></b>':'')+'<i class="'+(i<=t.at?'on':t.busy&&i===t.at+1?'go':'')+'">'+s+'</i>').join('')+'</div></div>'}).join('');
  $('#jobs').innerHTML=JOBS.map(j=>'<div class="job"><code>'+j.n+'</code><span class="tag'+JST[j.st]+'">'+j.st+'</span><small><span class="num">'+j.t+'</span>, '+j.d+'</small>'+(j.st==='Canceled'?'<button class="btn sm" data-job="'+j.n+'">Reschedule</button>':'')+'</div>').join('');
}
function sayHi(id){const m=MATES.find(x=>x.id===id);if(!m)return;
  document.querySelectorAll('#mate-'+id+' .say,.mover.'+id+' .say').forEach(s=>{s.textContent=m.line;s.classList.add('on');clearTimeout(s._t);s._t=setTimeout(()=>s.classList.remove('on'),2800)});
  const p=$('#mate-'+id+' .mate-pic');if(p){p.classList.remove('hop');void p.offsetWidth;p.classList.add('hop')}FX.sfx('tick')}
function catchBug(b){const room=$('#room');if(!room||room.classList.contains('caught'))return;
  const r=b.getBoundingClientRect();FX.burst(r.left+r.width/2,r.top+r.height/2,22,['#ED4033','#15161B','#FFCC00','#F8F3E7']);FX.sfx('ok');
  room.classList.add('caught');SYS.bugs++;const n=$('#bugNum');if(n)n.textContent=SYS.bugs;
  toast('Rajmi caught a bug. Short dumps today: still 0.');
  setTimeout(()=>room.classList.remove('caught'),6000)}
function moveTp(id){const t=TRS.find(x=>x.id===id);if(!t||t.busy||t.at>=2)return;t.busy=true;renderOps();
  const to=t.at===0?'QAS':'PRD',ak=$('.mover.akos .say');if(ak){ak.textContent='Carrying '+id+' to '+to+'.';ak.classList.add('on');clearTimeout(ak._t);ak._t=setTimeout(()=>ak.classList.remove('on'),2200)}
  FX.sfx('tick');
  setTimeout(()=>{t.busy=false;t.at++;renderOps();
    const rk=document.querySelectorAll('.rack.'+to.toLowerCase());rk.forEach(k=>{k.classList.remove('pulse');void k.offsetWidth;k.classList.add('pulse')});
    const k=rk[0],r=k&&k.getBoundingClientRect();if(r&&r.width)FX.burst(r.left+r.width/2,r.top+20,18,['#31C547','#FFCC00','#F8F3E7']);
    FX.sfx('ok');toast('Transport '+id+(to==='QAS'?' released to QAS.':' imported into PRD.'));feed('Akos moved transport '+id+' to '+to,'ok')},1600)}
function reschedule(n){const j=JOBS.find(x=>x.n===n);if(!j||j.st!=='Canceled')return;
  j.st='Released';j.d='starts in a moment';renderOps();toast('Job '+n+' rescheduled.');
  setTimeout(()=>{j.st='Active';j.d='running';renderOps()},900);
  setTimeout(()=>{j.st='Finished';j.d='took 2 min 4 s';renderOps();FX.sfx('ok');toast('Job '+n+' finished. Cocoa is on its way.')},3300)}
function runT(tc){const v=TCODES[tc];if(!v)return;const same=location.hash==='#'+v||(v==='dashboard'&&!location.hash);
  if(!same)location.hash='#'+v;
  setTimeout(()=>{const s=$('#sbTx');if(s)s.textContent=tc;if(v==='about'&&!/^Z/.test(tc)){const r=$('#roomCard');if(r)r.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'})}},same?60:560)}
function syncTx(){const h=location.hash.slice(1),v=VIEWS[h]?h:'dashboard',s=$('#sbTx');if(s)s.textContent=TX_OF[v]||'ZSANTA'}

document.addEventListener('click',e=>{const t=e.target;let x;
  if((x=t.closest('[data-hi]'))||(x=t.closest('[data-mover]')))sayHi(x.dataset.hi||x.dataset.mover);
  else if((x=t.closest('.room .bug')))catchBug(x);
  else if((x=t.closest('[data-tp]')))moveTp(x.dataset.tp);
  else if((x=t.closest('[data-job]')))reschedule(x.dataset.job);
  else if(t.closest('#sbSys'))runT('SM50');
});
hook('toast',function(msg){const m=$('#sbMsg'),b=$('#sbar .sb-msg');if(!m)return;m.textContent=msg;b.classList.remove('new');void b.offsetWidth;b.classList.add('new')});
hook('route',syncTx);
setInterval(()=>{SYS.wp=Math.max(36,Math.min(60,SYS.wp+Math.round((Math.random()-.5)*8)));const b=$('#wpNum');if(b)b.textContent=SYS.wp+' of 64'},2500);
renderAbout();syncTx();
if(location.hash==='#about')route();
