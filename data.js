// ===== ElfOS Mock Data =====
// No backend — everything lives here in memory.

const STAGES = ["Queued", "Crafting", "Painting", "Quality Check", "Wrapping", "Ready"];

const WORKSHOPS = [
  { id: "ws-1", name: "Woodworks Hall", status: "online", load: 72 },
  { id: "ws-2", name: "Plush & Fabric Wing", status: "online", load: 54 },
  { id: "ws-3", name: "Electronics Lab", status: "maintenance", load: 18 },
  { id: "ws-4", name: "Paint & Finish Studio", status: "online", load: 88 },
];

const ELVES = [
  { id: "e1", name: "Pepper Minstix", role: "Master Toymaker", shift: "Day", status: "on-shift", avatar: "🧝" },
  { id: "e2", name: "Bushy Evergreen", role: "Machinist", shift: "Day", status: "on-shift", avatar: "🧝‍♂️" },
  { id: "e3", name: "Shinny Upatree", role: "Painter", shift: "Night", status: "off", avatar: "🧝‍♀️" },
  { id: "e4", name: "Sugarplum Mary", role: "QA Lead", shift: "Day", status: "on-shift", avatar: "🧝‍♀️" },
  { id: "e5", name: "Wunorse Openslae", role: "Logistics", shift: "Day", status: "break", avatar: "🧝‍♂️" },
  { id: "e6", name: "Alabaster Snowball", role: "List Keeper", shift: "Night", status: "off", avatar: "🧝" },
];

// Production orders drive both the dashboard KPIs and the Production module.
let ORDERS = [
  { id: "TOY-1042", toy: "Wooden Train Set",   emoji: "🚂", qty: 500,  done: 500,  stage: 5, priority: "High",   assignee: "Pepper Minstix",   region: "Europe" },
  { id: "TOY-1043", toy: "Teddy Bear Deluxe",  emoji: "🧸", qty: 1200, done: 760,  stage: 2, priority: "High",   assignee: "Shinny Upatree",   region: "Americas" },
  { id: "TOY-1044", toy: "Robot Buddy",        emoji: "🤖", qty: 300,  done: 90,   stage: 1, priority: "Medium", assignee: "Bushy Evergreen",  region: "Asia" },
  { id: "TOY-1045", toy: "Rocking Horse",      emoji: "🐴", qty: 150,  done: 150,  stage: 5, priority: "Low",    assignee: "Pepper Minstix",   region: "Europe" },
  { id: "TOY-1046", toy: "Dollhouse Mansion",  emoji: "🏠", qty: 80,   done: 24,   stage: 1, priority: "Medium", assignee: "Sugarplum Mary",   region: "Americas" },
  { id: "TOY-1047", toy: "Toy Drum Kit",       emoji: "🥁", qty: 420,  done: 300,  stage: 3, priority: "Medium", assignee: "Shinny Upatree",   region: "Oceania" },
  { id: "TOY-1048", toy: "Building Blocks",    emoji: "🧱", qty: 2000, done: 1850, stage: 4, priority: "High",   assignee: "Bushy Evergreen",  region: "Asia" },
  { id: "TOY-1049", toy: "Kite Set",           emoji: "🪁", qty: 260,  done: 0,    stage: 0, priority: "Low",    assignee: "Wunorse Openslae", region: "Oceania" },
  { id: "TOY-1050", toy: "Puzzle Cube",        emoji: "🧩", qty: 900,  done: 540,  stage: 2, priority: "Medium", assignee: "Sugarplum Mary",   region: "Europe" },
  { id: "TOY-1051", toy: "Toy Sailboat",       emoji: "⛵", qty: 180,  done: 45,   stage: 1, priority: "Low",    assignee: "Pepper Minstix",   region: "Americas" },
];

const ACTIVITY = [
  { time: "2 min ago",  text: "TOY-1048 Building Blocks advanced to Quality Check", icon: "✅" },
  { time: "11 min ago", text: "Pepper Minstix completed TOY-1042 Wooden Train Set", icon: "🎉" },
  { time: "26 min ago", text: "Electronics Lab entered scheduled maintenance",       icon: "🔧" },
  { time: "42 min ago", text: "New order TOY-1051 Toy Sailboat added to the queue",  icon: "📥" },
  { time: "1 hr ago",   text: "Sugarplum Mary flagged a defect batch in QA",         icon: "⚠️" },
];

// ===== Sleigh Logistics =====
// North Pole HQ sits at the top-centre (all meridians converge at the pole).
// Coords are in the map SVG's 1000 x 560 space.
const NORTH_POLE = { x: 500, y: 70 };

// Delivery routes: North Pole -> world city. status: active | enroute | done
const ROUTES = [
  { id:"RT-AUR", city:"London",        flag:"🇬🇧", x:470, y:215, gifts:184000, status:"active",  eta:"02:14", sleigh:"Dasher",  progress:0.42 },
  { id:"RT-BLZ", city:"New York",      flag:"🇺🇸", x:255, y:255, gifts:221000, status:"active",  eta:"03:40", sleigh:"Blitzen", progress:0.28 },
  { id:"RT-COM", city:"Tokyo",         flag:"🇯🇵", x:815, y:260, gifts:198000, status:"enroute", eta:"05:05", sleigh:"Comet",   progress:0.10 },
  { id:"RT-VIX", city:"Sydney",        flag:"🇦🇺", x:845, y:445, gifts:142000, status:"enroute", eta:"06:30", sleigh:"Vixen",   progress:0.05 },
  { id:"RT-DAN", city:"Rio de Janeiro",flag:"🇧🇷", x:340, y:420, gifts:167000, status:"enroute", eta:"04:55", sleigh:"Dancer",  progress:0.18 },
  { id:"RT-CUP", city:"Cairo",         flag:"🇪🇬", x:560, y:300, gifts:131000, status:"done",    eta:"—",     sleigh:"Cupid",   progress:1.0  },
  { id:"RT-PRA", city:"Mumbai",        flag:"🇮🇳", x:700, y:320, gifts:255000, status:"active",  eta:"03:02", sleigh:"Prancer", progress:0.55 },
  { id:"RT-DON", city:"Cape Town",     flag:"🇿🇦", x:560, y:470, gifts:98000,  status:"done",    eta:"—",     sleigh:"Donner",  progress:1.0  },
];

