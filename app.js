// ===================== ElfOS App Logic =====================
// Vanilla JS. All state in memory. Interactions:
//  1) Advance a production order through its stages -> updates progress + dashboard KPIs
//  2) Search / filter production orders
//  + live Christmas countdown, view navigation

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- Snow ----------
(function snow(){
  const box = $("#snow");
  const glyphs = ["❄","❅","❆","•"];
  for (let i = 0; i < 40; i++){
    const f = document.createElement("span");
    f.className = "flake";
    f.textContent = glyphs[(Math.random()*glyphs.length)|0];
    f.style.left = Math.random()*100 + "vw";
    f.style.fontSize = (8 + Math.random()*16) + "px";
    f.style.opacity = 0.3 + Math.random()*0.6;
    const dur = 6 + Math.random()*10;
    f.style.animationDuration = dur + "s";
    f.style.animationDelay = -(Math.random()*dur) + "s";
    box.appendChild(f);
  }
})();

// ---------- Countdown ----------
function updateCountdown(){
  const now = new Date();
  let xmas = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
  if (now > xmas) xmas = new Date(now.getFullYear() + 1, 11, 25);
  const diff = xmas - now;
  const d = Math.floor(diff / 86400000);
  const h = Math.floor(diff % 86400000 / 3600000);
  const m = Math.floor(diff % 3600000 / 60000);
  $("#cd-value").textContent = d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
}
updateCountdown();
setInterval(updateCountdown, 30000);

// ---------- Navigation ----------
const VIEW_META = {
  dashboard:  { title: "Dashboard",      sub: "Welcome back, Pepper — here's the workshop today." },
  production: { title: "Toy Production",  sub: "Track every order from queue to sleigh-ready." },
  logistics:  { title: "Sleigh Logistics", sub: "Live delivery routes from the North Pole to the world." },
};
$$(".nav-item").forEach(btn => {
  if (btn.classList.contains("disabled")) return;
  btn.addEventListener("click", () => {
    const v = btn.dataset.view;
    $$(".nav-item").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    $$(".view").forEach(sec => sec.classList.add("hidden"));
    $("#view-" + v).classList.remove("hidden");
    // re-trigger entrance animation
    const sec = $("#view-" + v);
    sec.style.animation = "none"; void sec.offsetWidth; sec.style.animation = "";
    $("#view-title").textContent = VIEW_META[v].title;
    $("#view-sub").textContent   = VIEW_META[v].sub;
  });
});

// ---------- Derived metrics ----------
const pct = o => Math.round(o.done / o.qty * 100);
function metrics(){
  const totalToys   = ORDERS.reduce((s,o)=>s+o.done,0);
  const inProgress  = ORDERS.filter(o => o.stage > 0 && o.stage < 5).length;
  const ready       = ORDERS.filter(o => o.stage === 5).length;
  const onShift     = ELVES.filter(e => e.status === "on-shift").length;
  const avg         = Math.round(ORDERS.reduce((s,o)=>s+pct(o),0) / ORDERS.length);
  return { totalToys, inProgress, ready, onShift, avg };
}

// ---------- Dashboard renderers ----------
function renderKpis(){
  const m = metrics();
  const cards = [
    { cls:"k-green", ico:"🎁", val:m.totalToys.toLocaleString(), label:"Toys produced today", trend:"▲ 12% vs yesterday", t:"up" },
    { cls:"k-gold",  ico:"🏭", val:m.inProgress,                 label:"Orders in production",  trend:`${m.ready} ready to ship`, t:"up" },
    { cls:"k-red",   ico:"📊", val:m.avg + "%",                  label:"Avg. completion",       trend:"▲ on schedule", t:"up" },
    { cls:"k-blue",  ico:"🧝", val:m.onShift + "/" + ELVES.length, label:"Elves on shift",      trend:"2 on break", t:"down" },
  ];
  $("#kpi-grid").innerHTML = cards.map(c => `
    <div class="kpi ${c.cls}">
      <div class="kpi-ico">${c.ico}</div>
      <div class="kpi-val">${c.val}</div>
      <div class="kpi-label">${c.label}</div>
      <div class="kpi-trend ${c.t==="up"?"trend-up":"trend-down"}">${c.trend}</div>
    </div>`).join("");
}

function renderWorkshops(){
  $("#workshop-list").innerHTML = WORKSHOPS.map(w => `
    <div class="workshop">
      <span class="ws-dot ws-${w.status}"></span>
      <div class="ws-info">
        <div class="ws-name">${w.name}</div>
        <div class="ws-sub">${w.status === "maintenance" ? "Scheduled maintenance" : "Operational"}</div>
        <div class="ws-bar"><i style="width:${w.load}%"></i></div>
      </div>
      <span class="ws-load">${w.load}%</span>
    </div>`).join("");
}

function renderActivity(){
  $("#activity-feed").innerHTML = ACTIVITY.map(a => `
    <li>
      <span class="act-ico">${a.icon}</span>
      <div><div class="act-text">${a.text}</div><div class="act-time">${a.time}</div></div>
    </li>`).join("");
}

function renderElves(){
  const labels = { "on-shift":"On shift", "break":"Break", "off":"Off" };
  $("#elf-grid").innerHTML = ELVES.map(e => `
    <div class="elf-tile">
      <span class="av">${e.avatar}</span>
      <div><strong>${e.name}</strong><small>${e.role} · ${e.shift}</small></div>
      <span class="status-dot st-${e.status}">${labels[e.status]}</span>
    </div>`).join("");
  $("#shift-count").textContent = `${metrics().onShift} active now`;
}

// ---------- Production renderers ----------
function renderProdStats(){
  const m = metrics();
  const queued = ORDERS.filter(o => o.stage === 0).length;
  const stats = [
    { v:ORDERS.length, l:"Total orders" },
    { v:queued,        l:"In queue" },
    { v:m.inProgress,  l:"In production" },
    { v:m.ready,       l:"Sleigh-ready ✅" },
  ];
  $("#prod-stats").innerHTML = stats.map(s => `
    <div class="pstat"><div class="pv">${s.v}</div><div class="pl">${s.l}</div></div>`).join("");
}

function renderOrders(){
  const q    = $("#prod-search").value.trim().toLowerCase();
  const prio = $("#prod-filter").value;
  const rows = ORDERS.filter(o =>
    (prio === "all" || o.priority === prio) &&
    (!q || o.toy.toLowerCase().includes(q) || o.id.toLowerCase().includes(q))
  );

  if (!rows.length){
    $("#order-list").innerHTML = `<div style="padding:30px;text-align:center;color:var(--muted)">No orders match your filter. 🔍</div>`;
    return;
  }

  $("#order-list").innerHTML = rows.map(o => {
    const p    = pct(o);
    const done = o.stage === 5;
    const stageName = STAGES[o.stage];
    return `
    <div class="order-row">
      <div class="toy-cell">
        <span class="toy-emoji">${o.emoji}</span>
        <div><div class="toy-name">${o.toy}</div>
             <div class="toy-qty">${o.done.toLocaleString()} / ${o.qty.toLocaleString()} units</div></div>
      </div>
      <div><div class="order-id">${o.id}</div><div class="order-assignee">${o.assignee}</div></div>
      <div><span class="prio prio-${o.priority}">${o.priority}</span></div>
      <div><span class="stage-chip ${done?"done":""}">${done?"✅ ":""}${stageName}</span></div>
      <div class="prog-wrap">
        <div class="prog-bar"><i style="width:${p}%"></i></div>
        <span class="prog-pct">${p}%</span>
      </div>
      <div>
        ${done
          ? `<button class="btn-advance done" disabled>Shipped</button>`
          : `<button class="btn-advance" data-id="${o.id}">Advance →</button>`}
      </div>
    </div>`;
  }).join("");

  // wire advance buttons (INTERACTION #1)
  $$(".btn-advance:not(.done)").forEach(b =>
    b.addEventListener("click", () => advanceOrder(b.dataset.id)));
}

// ---------- INTERACTION #1: advance a production order ----------
function advanceOrder(id){
  const o = ORDERS.find(x => x.id === id);
  if (!o || o.stage >= 5) return;

  o.stage++;
  // push units forward; final stage completes the batch
  o.done = o.stage === 5 ? o.qty : Math.min(o.qty, Math.round(o.qty * (o.stage / 5)));

  const stageName = STAGES[o.stage];
  const msg = o.stage === 5
    ? `🎉 ${o.toy} (${o.id}) is sleigh-ready!`
    : `${o.emoji} ${o.id} advanced to ${stageName}`;

  // reflect in activity feed
  ACTIVITY.unshift({ time:"just now", text:`${o.id} ${o.toy} advanced to ${stageName}`, icon:o.stage===5?"🎉":"⏩" });
  ACTIVITY.pop();

  toast(msg);
  renderOrders();
  renderProdStats();
  renderKpis();        // dashboard stays in sync
  renderActivity();
}

// ---------- INTERACTION #2: search / filter ----------
$("#prod-search").addEventListener("input", renderOrders);
$("#prod-filter").addEventListener("change", renderOrders);

// global search jumps to production + filters
$("#global-search").addEventListener("input", e => {
  const v = e.target.value;
  if (v){
    $(`.nav-item[data-view="production"]`).click();
    $("#prod-search").value = v;
    renderOrders();
  }
});

// ---------- Toast ----------
let toastTimer;
function toast(text){
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

// ---------- Init ----------
renderKpis();
renderWorkshops();
renderActivity();
renderElves();
renderProdStats();
renderOrders();
