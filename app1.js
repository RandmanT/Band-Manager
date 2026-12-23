const isoOf = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const TODAY = isoOf(new Date());
const STORE = "yar-manager-test-v7";
const LOGO = window.YAR_LOGO || "";

/* ---------- helpers ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dt = iso => new Date(iso + "T12:00:00");
const addDays = (iso, n) => { const d = dt(iso); d.setDate(d.getDate() + n); return isoOf(d); };
const rel = n => addDays(TODAY, n);
const fmtS = iso => iso ? dt(iso).toLocaleDateString("en-US",{month:"short", day:"numeric", year:"numeric"}) : "";
const fmtD = iso => iso ? dt(iso).toLocaleDateString("en-US",{weekday:"short", month:"short", day:"numeric", year:"numeric"}) : "";
const fmtLong = iso => iso ? dt(iso).toLocaleDateString("en-US",{weekday:"long", month:"long", day:"numeric", year:"numeric"}) : "";
const dueWord = iso => iso === TODAY ? "Today" : fmtS(iso);
const toMin = t => { if(!t) return null; const [h,m] = t.split(":").map(Number); return h*60+m; };
const fromMin = n => { n = ((n % 1440) + 1440) % 1440; return `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`; };
const fmtTime = t => { if(!t) return "Not set"; let [h,m] = t.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${String(m).padStart(2,"0")} ${ap}`; };
const money = n => "$" + Number(n || 0).toLocaleString("en-US",{minimumFractionDigits:0, maximumFractionDigits:2});
const money2 = n => "$" + Number(n || 0).toLocaleString("en-US",{minimumFractionDigits:2, maximumFractionDigits:2});
const list = a => a.length <= 1 ? a.join("") : a.slice(0,-1).join(", ") + " and " + a[a.length-1];
const lower = a => a.map(x => x.toLowerCase());
const mmss = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;
const hms = s => s >= 3600 ? `${Math.floor(s/3600)}:${String(Math.floor(s%3600/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}` : mmss(s);
const parseMmss = v => { const m = String(v).trim().match(/^(\d+):(\d{1,2})$/); return m ? (+m[1])*60 + (+m[2]) : null; };
const uid = p => p + Math.random().toString(36).slice(2,8);
const stamp = () => new Date().toISOString();
const fmtStamp = ts => new Date(ts).toLocaleString("en-US",{month:"short", day:"numeric", year:"numeric", hour:"numeric", minute:"2-digit"});
const VOCALS = ["Lead Vocal","Backing Vocal"];
const STAGE = {Request:"Potential Gig", Scheduling:"Potential Gig", Booked:"Booked", Played:"Gig Completed", Paid:"Paid", Closed:"Closed", Released:"Request cancelled", Cancelled:"Cancelled"};
const stLabel = k => STAGE[k] || k;
const daysTo = iso => Math.round((dt(iso) - dt(TODAY)) / 864e5);
const countdown = (iso, what = "gig") => { const n = daysTo(iso); return n < 0 ? "" : n === 0 ? (what === "gig" ? "Gig day!" : "Today") : `${n} day${n === 1 ? "" : "s"} until ${what}`; };
const whenHtml = g => { const a = g.loadIn || g.start, z = g.loadOut || g.end; if(!a && !z) return `<div class="when"><b>Times not set yet</b></div>`; const parts = [g.loadIn && `Load-in ${fmtTime(g.loadIn)}`, g.start && `Gig ${fmtTime(g.start)}${g.end ? "–" + fmtTime(g.end) : ""}`, g.loadOut && `Load-out done ${fmtTime(g.loadOut)}`].filter(Boolean); return `<div class="when"><b>${a ? fmtTime(a) : "?"} – ${z ? fmtTime(z) : "?"}</b><small>${parts.join(" · ")}</small></div>`; };
const isOpen = (k, def) => k in UI.open ? UI.open[k] : def;
const num = v => Number(String(v ?? "").replace(/[^0-9.\-]/g, "")) || 0;
const fmtCur = v => num(v).toLocaleString("en-US", {minimumFractionDigits:2, maximumFractionDigits:2});
const cur = (attrs, v) => `<span class="cur"><i>$</i><input class="inp" inputmode="numeric" autocomplete="off" ${attrs} value="${fmtCur(v)}"></span>`;
const curFld = (label, key) => `<label class="field">${label}${cur(`data-f="${key}"`, UI.form[key] ?? "")}</label>`;
const mapQ = g => encodeURIComponent([g.venue, g.address].filter(Boolean).join(", "));

/* ---------- seed data ---------- */
/* title, artist, length, looked up?, note. Looked-up lengths are the original artist's hit single where one exists. */
const SONGS = [
 ["Baby Come Back","Player","3:28",1,"Single 3:28 · album 4:15"],["Baker Street","Gerry Rafferty","4:10",1,"Single 4:10 · album 6:06"],["Beginnings","Chicago","2:47",1,"Single 2:47 · album 7:54"],
 ["Believe It or Not","Joey Scarbury","3:11",1,""],["Brandy","Looking Glass","2:55",1,"Single 2:55 · album 3:10"],["Come & Get Your Love","Redbone","3:27",1,"Single 3:27 · album 5:02"],
 ["Couldn’t Get It Right","Climax Blues Band","3:18",1,""],["Dancing in the Moonlight","King Harvest","2:57",1,""],["Don’t Go Breaking My Heart","Elton John & Kiki Dee","4:31",1,""],
 ["Escape - Piña Colada","Rupert Holmes","3:50",1,"Single 3:50 · album 4:36"],["Heart to Heart","Kenny Loggins","3:55",1,"Single 3:55 · album 5:20"],["Heartache Tonight","Eagles","4:25",1,""],
 ["Hooked on a Feeling","Blue Swede","2:52",1,"Album 2:52 · single listed as 2:48"],["Hot Rod Hearts","Robbie Dupree","3:45",1,""],["How Long","Ace","3:09",1,"Single 3:09 · album 3:21"],
 ["How Sweet It Is to Be Loved by You","James Taylor","3:33",1,""],["I Can’t Go for That","Hall & Oates","3:45",1,"Single edit 3:45 · album 5:09"],["It Keeps You Runnin’","The Doobie Brothers","4:07",1,"Single 4:07 · album 4:20"],
 ["Josie","Steely Dan","4:31",1,"Album 4:31"],["Kiss on My List","Hall & Oates","4:24",0,""],["Kokomo","The Beach Boys","3:36",0,""],
 ["Lido Shuffle","Boz Scaggs","3:43",0,""],["Listen to the Music","The Doobie Brothers","3:48",0,""],["Love Boat Theme","Jack Jones","2:30",0,""],
 ["Love Will Find a Way","Pablo Cruise","4:05",0,""],["Love Will Keep Us Together","Captain & Tennille","3:23",0,""],["Make Me Smile","Chicago","2:59",0,""],
 ["Maneater","Hall & Oates","4:33",0,""],["Me & Julio","Paul Simon","2:44",0,""],["My Old School","Steely Dan","5:46",1,""],
 ["Never Be the Same","Christopher Cross","4:40",1,"Album 4:40"],["One of These Nights","Eagles","4:51",0,""],["Peg","Steely Dan","3:57",1,""],
 ["Reelin’ in the Years","Steely Dan","4:37",1,""],["Reminiscing","Little River Band","4:12",0,""],["Ride Like the Wind","Christopher Cross","4:32",1,"Album 4:32"],
 ["Running on Empty","Jackson Browne","5:20",0,""],["Sailing","Christopher Cross","4:14",1,""],["Saturday in the Park","Chicago","3:54",0,""],
 ["Show Me the Way","Peter Frampton","4:37",0,""],["Smoke from a Distant Fire","Sanford-Townsend Band","3:12",0,""],["Somebody’s Baby","Jackson Browne","4:05",0,""],
 ["Steal Away","Robbie Dupree","3:40",0,""],["Sweet Caroline","Neil Diamond","3:21",0,""],["Takin’ It to the Streets","The Doobie Brothers","3:56",1,"Album 3:56"],
 ["Thank You for Being a Friend","Andrew Gold","4:10",0,""],["Thunder Island","Jay Ferguson","3:35",0,""],["Volcano","Jimmy Buffett","3:39",0,""],
 ["We Just Disagree","Dave Mason","3:00",0,""],["Whatcha’ Gonna Do?","Pablo Cruise","3:25",0,""],["WKRP","Tom Wells","1:30",0,""],["You Can Do Magic","America","3:57",0,""]
];
function samplePdfs(){
  if(!window.jspdf) return [];
  const out = [], J = window.jspdf.jsPDF;
  try{
    const d = new J({unit:"pt", format:"letter", orientation:"landscape"});
    d.setFont("helvetica","bold"); d.setFontSize(20); d.text("Yacht-A-Rock stage plot", 40, 50);
    d.setFont("helvetica","normal"); d.setFontSize(11); d.text("SAMPLE: replace with your real stage plot", 40, 70);
    const X = x => 70 + x * 1.8, Y = y => 100 + y * 1.6;
    d.setDrawColor(25,25,112); d.setLineWidth(1.5); d.roundedRect(60, 90, 660, 340, 8, 8);
    const items = [["box","DRUMS","Rob",180,40],["box","KEYS","Carsten",70,40],["box","SAX / PERC","Greg",290,40],["circle","BASS","Randy",80,120],["circle","GUITAR / LEAD VOX","Phil",180,130],["circle","TRUMPET","Yaara",280,120],["wedge","MON","",80,178],["wedge","MON","",180,184],["wedge","MON","",280,178],["wedge","MON","",228,76]];
    items.forEach(([k, l, w, x, y]) => { const cx = X(x), cy = Y(y);
      if(k === "box"){ d.setFillColor(75,0,130); d.roundedRect(cx - 60, cy - 24, 120, 48, 6, 6, "F"); }
      else if(k === "circle"){ d.setFillColor(30,133,118); d.circle(cx, cy, 38, "F"); }
      else { d.setFillColor(255,215,0); d.triangle(cx - 24, cy - 10, cx + 24, cy - 10, cx, cy + 12, "F"); }
      d.setTextColor(k === "wedge" ? 25 : 255, k === "wedge" ? 25 : 255, k === "wedge" ? 112 : 255); d.setFont("helvetica","bold"); d.setFontSize(k === "wedge" ? 8 : 10);
      d.text(l, cx, k === "wedge" ? cy - 1 : cy - 3, {align:"center"}); if(w){ d.setFontSize(11); d.text(w, cx, cy + 12, {align:"center"}); } });
    d.setTextColor(87,85,122); d.setFont("helvetica","bold"); d.setFontSize(12); d.text("AUDIENCE", 390, 460, {align:"center"});
    const u = d.output("datauristring");
    out.push({id:"f1", kind:"stage", name:"Standard stage plot", fname:"Yacht-A-Rock stage plot.pdf", size:Math.round(u.length * 0.75), data:u, added:TODAY, std:true, sample:true});
  }catch(e){}
  try{
    const d = new J({unit:"pt", format:"letter"});
    d.setFont("helvetica","bold"); d.setFontSize(20); d.text("Yacht-A-Rock input list", 50, 56);
    d.setFont("helvetica","normal"); d.setFontSize(11); d.text("SAMPLE: replace with your real input list", 50, 76);
    const rows = [["Kick drum","Kick mic","Rob"],["Snare","SM57","Rob"],["Overhead L","Condenser","Rob"],["Overhead R","Condenser","Rob"],["Bass","DI","Randy"],["Keys L","DI","Carsten"],["Keys R","DI","Carsten"],["Guitar amp","SM57","Phil"],["Sax","Clip-on or SM57","Greg"],["Percussion","Condenser","Greg"],["Trumpet","SM57","Yaara"],["Lead vocal","SM58","Phil"],["Vocal","SM58","Randy"],["Vocal","SM58","Greg"],["Vocal","SM58","Yaara"]];
    let y = 110; d.setFont("helvetica","bold"); d.setFontSize(12); [["Ch",50],["Source",100],["Mic / DI",280],["Player",440]].forEach(([t, x]) => d.text(t, x, y)); y += 8; d.setLineWidth(1); d.line(50, y, 560, y); y += 18;
    d.setFont("helvetica","normal"); rows.forEach((r, i) => { d.text(String(i + 1), 50, y); d.text(r[0], 100, y); d.text(r[1], 280, y); d.text(r[2], 440, y); y += 22; });
    const u = d.output("datauristring");
    out.push({id:"f2", kind:"input", name:"Standard input list", fname:"Yacht-A-Rock input list.pdf", size:Math.round(u.length * 0.75), data:u, added:TODAY, std:true, sample:true});
  }catch(e){}
  return out;
}
function seed(){
  const songs = SONGS.map((s,i) => ({id:"s"+(i+1), title:s[0], artist:s[1], dur:parseMmss(s[2]), lenOk:!!s[3], lenNote:s[3] ? (s[4] || "Original recording") : "Estimate, not looked up yet. Time it or look it up.", lead:[], backing:[], instr:[], notes:"", status:"active", pulledNote:""}));
  const ids = songs.map(s => s.id);
  const pickIds = n => n.map(i => ids[i]);
  const std = {sets:[pickIds([41,1,38,10,8,13,4,33,25,47,5,42]), pickIds([0,19,2,35,14,28,9,24,30,45,48,21]), pickIds([12,17,27,6,40,16,26,34,39,23,32,43])], breaks:[15,15], brk:15, bonus:pickIds([22,20,11,51])};
  const all = () => ({phil:true,randy:true,carsten:true,rob:true,greg:true,yaara:true});
  const fullA = () => ({phil:{r:"A"},randy:{r:"A"},carsten:{r:"A"},rob:{r:"A"},greg:{r:"A"},yaara:{r:"A"}});
  const bo = (pid, from, to, note) => { const out = []; for(let d = from; d <= to; d = addDays(d,1)) out.push({pid, date:d, note}); return out; };
  const ts = (n, h) => { const d = dt(rel(n)); d.setHours(h, 15, 0, 0); return d.toISOString(); };
  const q = fee => [{d:"Yacht-A-Rock, 3 x 45-minute sets",a:fee},{d:"Travel",a:0}];
  const base = (o) => Object.assign({address:"",onsiteName:"",onsitePhone:"",loadIn:"",doors:"",start:"",end:"",loadOut:"",special:"",sponsor:"",quotedFee:0,fee:0,deposit:0,followUp:"",followUpBy:"",sound:"client",engineer:null,description:"",public:"show",cal:"none",sent:"",urgent:false,resp:{},needed:all(),subs:{},setlist:null,close:null,ical:{},activity:[],audit:[]}, o);
  return {
    settings:{sponsor:false},
    lists:{
      instruments:["Lead Vocal","Backing Vocal","Guitar","Bass","Keys","Drums","Percussion","Saxophone","Trumpet"],
      eventTypes:["Wedding","Corporate","Festival","Club or bar","Private party","Public concert"],
      sources:["Website","Referral","Repeat client","Venue","Agent","Social media"],
      contactPrefs:["Email","Text","Phone"],
      expenseCats:["Advertising","Promo items","Gas","Other"],
      payMethods:["Cash","Check","Pending"]
    },
    members:[
      {id:"phil",name:"Phil",nick:"Yacht Rock",roles:["Guitar","Lead Vocal"],title:"Band leader",admin:true,email:"phil@example.com",phone:"(407) 555-0110",address:""},
      {id:"randy",name:"Randy",nick:"First Mate",roles:["Bass","Backing Vocal"],title:"Music director",admin:true,email:"randy@example.com",phone:"(407) 555-0111",address:""},
      {id:"carsten",name:"Carsten",nick:"Captain Keys",roles:["Keys"],title:"",admin:false,email:"carsten@example.com",phone:"(407) 555-0112",address:""},
      {id:"rob",name:"Rob",nick:"Ensign Groove",roles:["Drums"],title:"",admin:false,email:"rob@example.com",phone:"(407) 555-0113",address:""},
      {id:"greg",name:"Greg",nick:"Chief Party Officer",roles:["Saxophone","Percussion","Backing Vocal"],title:"",admin:false,email:"greg@example.com",phone:"(407) 555-0114",address:""},
      {id:"yaara",name:"Yaara",nick:"Sea Breeze",roles:["Trumpet","Backing Vocal"],title:"",admin:false,email:"yaara@example.com",phone:"(407) 555-0115",address:""}
    ],
    subs:[
      {id:"u1",name:"Marcus Hale",roles:["Saxophone","Backing Vocal"]},{id:"u2",name:"Dee Ortiz",roles:["Percussion"]},{id:"u3",name:"Tom Brandt",roles:["Drums"]},
      {id:"u4",name:"Lena Park",roles:["Keys"]},{id:"u5",name:"Jay Whitfield",roles:["Bass","Backing Vocal"]},{id:"u6",name:"Chris Moreno",roles:["Trumpet","Backing Vocal"]},
      {id:"u7",name:"Sam Kowalski",roles:["Guitar","Lead Vocal"]},{id:"u8",name:"Nina Brooks",roles:["Saxophone","Percussion","Backing Vocal"]}
    ],
    rank:{phil:["u7"],randy:["u5"],carsten:["u4"],rob:["u3"],greg:["u1","u8","u2"],yaara:["u6"]},
    engineers:[
      {id:"e1",name:"Mike Delgado",phone:"(407) 555-0170",email:"mike@example.com",rate:350,notes:"Has his own PA for up to 300 people"},
      {id:"e2",name:"Tasha Reed",phone:"(321) 555-0171",email:"tasha@example.com",rate:300,notes:""}
    ],
    songs,
    templates:[{id:"t1",name:"Standard 3-set gig",sets:JSON.parse(JSON.stringify(std.sets)),breaks:[15,15],brk:15,bonus:std.bonus.slice(),showMin:180},{id:"t2",name:"Short 2-set gig",sets:[std.sets[0].slice(), std.sets[2].slice()],breaks:[20],brk:20,bonus:[],showMin:120}],
    files:samplePdfs(),
    stage:{
      items:[{id:"i1",label:"DRUMS",who:"Rob",x:180,y:40,kind:"box"},{id:"i2",label:"KEYS",who:"Carsten",x:70,y:40,kind:"box"},{id:"i3",label:"SAX/PERC",who:"Greg",x:290,y:40,kind:"box"},
             {id:"i4",label:"BASS",who:"Randy",x:80,y:120,kind:"circle"},{id:"i5",label:"GUITAR",who:"Phil",x:180,y:130,kind:"circle"},{id:"i6",label:"TRUMPET",who:"Yaara",x:280,y:120,kind:"circle"},
             {id:"i7",label:"MON",who:"",x:80,y:178,kind:"wedge"},{id:"i8",label:"MON",who:"",x:180,y:184,kind:"wedge"},{id:"i9",label:"MON",who:"",x:280,y:178,kind:"wedge"},{id:"i10",label:"MON",who:"",x:228,y:76,kind:"wedge"}],
      inputs:[["Kick drum","Kick mic","Rob"],["Snare","SM57","Rob"],["Overhead L","Condenser","Rob"],["Overhead R","Condenser","Rob"],["Bass","DI","Randy"],["Keys L","DI","Carsten"],["Keys R","DI","Carsten"],["Guitar amp","SM57","Phil"],["Sax","Clip-on or SM57","Greg"],["Percussion","Condenser","Greg"],["Trumpet","SM57","Yaara"],["Lead vocal","SM58","Phil"],["Vocal","SM58","Randy"],["Vocal","SM58","Greg"],["Vocal","SM58","Yaara"]]
    },
    blockouts:[...bo("carsten",rel(20),rel(23),"Out of town"), ...bo("rob",rel(63),rel(67),"Work conference"), ...bo("randy",rel(13),rel(14),"Thanksgiving")],
    rehearsals:[{id:"r1",title:"Rehearsal: new songs",location:"Rehearsal studio",hours:3,note:"Bring charts for Volcano and Lido Shuffle.",days:1,sent:TODAY,options:[{date:rel(4),time:"19:00"},{date:rel(5),time:"19:00"},{date:rel(6),time:"19:00"}],votes:{phil:{[rel(4)]:"Y",[rel(5)]:"N",[rel(6)]:"Y"},yaara:{[rel(4)]:"Y",[rel(5)]:"C",[rel(6)]:"N"}},chosen:null,reminded:false}],
    payments:[
      ...["Phil","Randy","Carsten","Rob","Greg","Yaara"].map(n => ({id:uid("p"),gig:"g8",gigTitle:"Summer Crush Winery",date:rel(-24),name:n,amount:316.67})),
      {id:uid("p"),gig:"g8",gigTitle:"Summer Crush Winery",date:rel(-24),name:"Tasha Reed",amount:300},
      ...["Phil","Randy","Carsten","Rob","Greg"].map(n => ({id:uid("p"),gig:"g9",gigTitle:"Riverside Taproom",date:"2025-09-22",name:n,amount:240})),
      {id:uid("p"),gig:"g9",gigTitle:"Riverside Taproom",date:"2025-09-22",name:"Chris Moreno",amount:240}
    ],
    gigs:[
      base({id:"g1",title:"Lakeside Fridays concert",type:"Public concert",venue:"Lakeside Amphitheater",address:"400 Lakeshore Dr, Winter Park, FL",onsiteName:"Alicia Monroe",onsitePhone:"(407) 555-0142",date:rel(7),loadIn:"15:30",doors:"17:30",start:"18:00",end:"21:00",loadOut:"22:30",stage:"Booked",public:"show",sent:rel(-23),quotedFee:3200,fee:3200,deposit:800,source:"Repeat client",sound:"client",quote:q(3200),description:"Free outdoor concert. Bring lawn chairs!",
        req:{name:"Alicia Monroe",org:"City of Winter Park",role:"Events coordinator",phone:"(407) 555-0142",email:"alicia@example.com",pref:"Email"},
        resp:fullA(),cal:"on",ical:{phil:"booked",randy:"booked",carsten:"booked",rob:"booked",greg:"booked",yaara:"booked"},setlist:null,activity:[{d:rel(-22),who:"Phil",t:"Contract signed, deposit received"}],audit:[{ts:ts(-22,14),who:"System",t:"Added to website calendar"},{ts:ts(-22,14),who:"Phil",t:"Marked booked"},{ts:ts(-23,10),who:"Phil",t:"Availability request emailed to 6 members"}]}),
      base({id:"g2",title:"Reyes–Carter wedding",type:"Wedding",venue:"Magnolia Grove Estate",address:"12500 Magnolia Grove Rd, Clermont, FL",onsiteName:"Grace Kim (planner)",onsitePhone:"(352) 555-0101",date:rel(22),loadIn:"15:30",doors:"17:30",start:"18:30",end:"22:30",loadOut:"23:59",special:"First dance: Kokomo. No Love Boat, per the bride.",stage:"Scheduling",public:"private",sent:rel(-1),quotedFee:5500,fee:5500,deposit:1500,source:"Website",followUp:rel(3),followUpBy:"randy",sound:"band",engineer:{id:"e1",status:"asked"},quote:[{d:"Yacht-A-Rock, 3 x 45-minute sets",a:4800},{d:"Sound system and engineer",a:500},{d:"First-dance song learned",a:200}],
        req:{name:"Daniela Reyes",org:"",role:"Bride",phone:"(321) 555-0188",email:"daniela@example.com",pref:"Text"},
        resp:{phil:{r:"A"},randy:{r:"A"},rob:{r:"C"},greg:{r:"U",note:"Family trip that weekend"},yaara:{r:"A"}},subs:{greg:[{id:"u1",status:"asked"}]},ical:{phil:"hold",randy:"hold",rob:"hold",yaara:"hold"},
        activity:[{d:rel(-2),who:"Randy",t:"Sent quote, $5,500"},{d:rel(-1),who:"Randy",t:"She’s comparing with one other band"}],audit:[{ts:ts(-1,16),who:"Phil",t:"Asked Marcus Hale to sub for Greg"},{ts:ts(-1,11),who:"Randy",t:"Availability request emailed to 6 members"},{ts:ts(-2,20),who:"Randy",t:"Quote emailed to Daniela Reyes ($5,500)"}]}),
      base({id:"g3",title:"Dockside holiday party",type:"Club or bar",venue:"Dockside Tap House",address:"88 Harbor Way, Kissimmee, FL",onsiteName:"Mike Torres",onsitePhone:"(407) 555-0119",date:rel(48),loadIn:"18:00",doors:"20:00",start:"21:00",end:"00:30",loadOut:"01:30",stage:"Scheduling",public:"show",sent:TODAY,quotedFee:3000,fee:2800,source:"Venue",sound:"client",quote:q(2800),
        req:{name:"Mike Torres",org:"Dockside Tap House",role:"General manager",phone:"(407) 555-0119",email:"mike.t@example.com",pref:"Phone"},
        resp:{phil:{r:"A"},randy:{r:"A"}},ical:{phil:"hold",randy:"hold"},activity:[{d:TODAY,who:"Phil",t:"Mike wants an answer quickly"}],audit:[{ts:ts(0,9),who:"Phil",t:"Availability request emailed to 6 members"}]}),
      base({id:"g4",title:"Sunline Resorts holiday party",type:"Corporate",venue:"Sunline Grand Ballroom",address:"9000 Resort Blvd, Orlando, FL",date:rel(64),loadIn:"16:30",doors:"18:30",start:"19:00",end:"23:00",loadOut:"00:30",stage:"Request",public:"private",quotedFee:4800,source:"Referral",followUp:rel(-2),followUpBy:"phil",sound:"band",quote:q(4800),
        req:{name:"Priya Shah",org:"Sunline Resorts",role:"Event planner",phone:"(407) 555-0175",email:"priya@example.com",pref:"Email"},
        activity:[{d:rel(-5),who:"Phil",t:"Inquiry by email, budget around $5k"}],audit:[{ts:ts(-5,13),who:"Phil",t:"Logged request"}]}),
      base({id:"g5",title:"Gulf Breeze Music Festival",type:"Festival",venue:"Bayfront Park main stage",address:"5 Bayfront Dr, Sarasota, FL",date:rel(120),loadIn:"11:00",doors:"12:00",start:"14:00",end:"15:15",loadOut:"16:00",stage:"Request",public:"show",quotedFee:3500,source:"Agent",followUp:TODAY,followUpBy:"randy",sound:"client",quote:q(3500),
        req:{name:"Ken Albright",org:"Albright Booking",role:"Agent",phone:"(941) 555-0130",email:"ken@example.com",pref:"Email"},
        activity:[{d:rel(-3),who:"Randy",t:"75-minute slot offered"}],audit:[{ts:ts(-3,19),who:"Randy",t:"Logged request"}]}),
      base({id:"g6",title:"Harborfront Brewing patio gig",type:"Club or bar",venue:"Harborfront Brewing",address:"210 E 1st St, Sanford, FL",date:rel(-6),loadIn:"16:30",doors:"18:00",start:"19:00",end:"22:00",loadOut:"23:00",stage:"Played",public:"show",sent:rel(-25),quotedFee:1800,fee:1800,source:"Repeat client",sound:"band",engineer:{id:"e2",status:"confirmed"},quote:q(1800),
        req:{name:"Jess Lin",org:"Harborfront Brewing",role:"Owner",phone:"(407) 555-0161",email:"jess@example.com",pref:"Text"},
        resp:fullA(),cal:"on",setlist:null,close:{received:"",method:"Pending",recvDate:"",expenses:[{cat:"Advertising",amount:60,note:"Facebook boost"}],tips:false,tipAmt:0,engTip:false,override:{},bandPaid:"",engPaid:""},activity:[{d:rel(-5),who:"Phil",t:"Invoice sent"}],audit:[{ts:ts(-5,9),who:"Phil",t:"Marked played"}]}),
      base({id:"g7",title:"Pine Hills block party",type:"Private party",venue:"Pine Hills clubhouse",address:"Orlando, FL",date:rel(29),start:"17:00",end:"20:00",stage:"Released",reason:"Client booked a DJ instead",public:"private",quotedFee:1500,source:"Website",quote:q(1500),
        req:{name:"Rhonda Mills",org:"Pine Hills HOA",role:"Social chair",phone:"(407) 555-0102",email:"rhonda@example.com",pref:"Email"},audit:[{ts:ts(-8,12),who:"Randy",t:"Released date: Client booked a DJ instead"}]}),
      base({id:"g8",title:"Summer Crush Winery",type:"Public concert",venue:"Summer Crush Winery",address:"Fort Pierce, FL",date:rel(-27),loadIn:"15:00",doors:"17:00",start:"18:00",end:"21:00",loadOut:"22:00",stage:"Closed",public:"show",quotedFee:2400,fee:2400,source:"Repeat client",sound:"band",engineer:{id:"e2",status:"confirmed"},quote:q(2400),
        req:{name:"Tara Quinn",org:"Summer Crush Winery",role:"Events manager",phone:"(772) 555-0150",email:"tara@example.com",pref:"Email"},resp:fullA(),cal:"on",close:{received:2400,method:"Check",recvDate:rel(-25),bandPaid:rel(-24),engPaid:rel(-24),expenses:[],tips:false,tipAmt:0,engTip:false,override:{}},audit:[{ts:ts(-24,18),who:"Randy",t:"Recorded payouts and marked paid"}]})
    ]
  };
}

let D;
const UI = {open:{}, closing:null, payOpen:null, payDraft:{}, builder:false, pick:[], pickTo:0, pickSort:"title", songSort:"title", me:"randy", view:"home", music:"setlists", setTab:"sets", more:null, sheet:null, form:{}, msg:"", calBo:TODAY.slice(0,8)+"01", calReq:TODAY.slice(0,8)+"01", sel:[], boView:null, payYear:TODAY.slice(0,4), openPerson:null, slSel:null, editing:null, qEdit:false, stageEdit:false, modal:null, alsoText:true, filter:"Potential"};
let saveWarned = false;

const M = () => D.members;
const member = id => D.members.find(m => m.id === id);
const sub = id => D.subs.find(s => s.id === id);
const eng = id => D.engineers.find(e => e.id === id);
const song = id => D.songs.find(s => s.id === id);
const gig = id => D.gigs.find(g => g.id === id);
const me = () => member(UI.me) || D.members[0];
const isAdmin = () => !!me().admin;
const audit = (g, t) => g.audit.unshift({ts:stamp(), who:me().name, t});
const deadline = g => g.sent ? addDays(g.sent, 1) : "";
const instrOnly = () => D.lists.instruments.filter(x => !VOCALS.includes(x));

/* ---------- calendar files (iCal) ---------- */
const icsEsc = s => String(s || "").replace(/\\/g,"\\\\").replace(/;/g,"\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n");
const icsDT = (iso, t) => iso.replace(/-/g,"") + "T" + t.replace(":","") + "00";
const icsFold = line => { const enc = new TextEncoder(), out = []; let cur = "", n = 0; for(const ch of line){ const b = enc.encode(ch).length; if(n + b > 74){ out.push(cur); cur = " "; n = 1; } cur += ch; n += b; } out.push(cur); return out.join("\r\n"); };
function icsTimes(date, from, to, fallbackMin){
  if(!from) return {allDay:true, s:date.replace(/-/g,""), e:addDays(date,1).replace(/-/g,"")};
  const endT = to || fromMin(toMin(from) + fallbackMin);
  return {s:icsDT(date, from), e:icsDT(toMin(endT) <= toMin(from) ? addDays(date,1) : date, endT)};
}
function buildIcs(o){
  const t = o.times, stamp = new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
  const L = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-\/\/Yacht-A-Rock\/\/Band Manager\/\/EN","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT",
    `UID:${o.uid}`, `SEQUENCE:${o.seq}`, `DTSTAMP:${stamp}`,
    t.allDay ? `DTSTART;VALUE=DATE:${t.s}` : `DTSTART:${t.s}`, t.allDay ? `DTEND;VALUE=DATE:${t.e}` : `DTEND:${t.e}`,
    `SUMMARY:${icsEsc(o.summary)}`, `LOCATION:${icsEsc(o.location)}`, `DESCRIPTION:${icsEsc(o.description)}`,
    `STATUS:${o.status}`, `TRANSP:${o.status === "CANCELLED" ? "TRANSPARENT" : "OPAQUE"}`, "END:VEVENT", "END:VCALENDAR"];
  return L.map(icsFold).join("\r\n") + "\r\n";
}
function gigIcs(g, kind){
  const lead = {hold:"Tentative hold. Not booked yet. This updates to confirmed when Phil books the gig.", booked:"Booked and confirmed.", cancel:"You’re no longer on this gig. You can delete this event."}[kind];
  const desc = [lead, "", timesText(g), g.special ? "Special requests: " + g.special : "", g.onsiteName ? `On-site contact: ${g.onsiteName}${g.onsitePhone ? ", " + g.onsitePhone : ""}` : "", "Details: manager.yachtarock.com"].filter((x, i) => x || i === 1).join("\n");
  return buildIcs({uid:`gig-${g.id}@yachtarock.com`, seq:g.audit.length, times:icsTimes(g.date, g.loadIn || g.start, g.loadOut || g.end, 240),
    summary:{hold:"HOLD (tentative): ", booked:"Yacht-A-Rock gig: ", cancel:"CANCELLED: "}[kind] + g.title,
    location:[g.venue, g.address].filter(Boolean).join(", "), description:desc, status:{hold:"TENTATIVE", booked:"CONFIRMED", cancel:"CANCELLED"}[kind]});
}
function rehIcs(r){
  const s = r.chosen.time, mins = Math.round((Number(r.hours) || 3) * 60);
  return buildIcs({uid:`reh-${r.id}@yachtarock.com`, seq:1, times:icsTimes(r.chosen.date, s, s ? fromMin(toMin(s) + mins) : "", mins),
    summary:"Yacht-A-Rock rehearsal: " + r.title, location:r.location, description:(r.note ? r.note + "\n\n" : "") + "Details: manager.yachtarock.com", status:"CONFIRMED"});
}
/* live mode: real invites when the server says the calendar is on (live.js sets LIVE.calOn) */
const calLive = () => typeof LIVE !== "undefined" && !!LIVE.calOn;
const mailLive = () => typeof LIVE !== "undefined" && !!LIVE.mailOn;
const admins = () => M().filter(m => m.admin && m.id !== UI.me);
const gigWhen = g => `${fmtLong(g.date)}${g.start ? ", " + fmtTime(g.start) + (g.end ? " to " + fmtTime(g.end) : "") : ""}`;
const gigWhere = g => [g.venue, g.address].filter(Boolean).join(", ");
const webLive = () => calLive() && !!String((D.settings || {}).webCal || "").trim();
const hasEmail = mid => !!String((member(mid) || {}).email || "").trim();
const noEmailNote = ms => { const n = ms.filter(m => !hasEmail(m.id)); return calLive() && n.length ? ` No invite for ${list(n.map(m => m.name))}: add an email in More › Band members.` : ""; };
function sendCal(g, mid, kind){
  if(calLive() && !hasEmail(mid)) return false;
  g.ical = g.ical || {};
  if(g.ical[mid] === kind) return false;
  if(kind === "cancel" && !g.ical[mid]) return false;
  g.ical[mid] = kind; (g.icalAt ||= {})[mid] = TODAY; return true;
}
