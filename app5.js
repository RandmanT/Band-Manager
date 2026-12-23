const docsWording = g => `<details class="close" ${UI.wEdit === g.id + ":docs" ? "open" : ""}><summary>Message that goes with them${g.mailOv && g.mailOv.docs ? " (custom)" : ""}…</summary>${UI.wEdit === g.id + ":docs" ? "" : `<div class="preview">${esc(mailFor("docs", g).body)}</div>`}${wording(g, "docs")}</details>`;
function docPickers(g){
  const sp = D.files.filter(f => f.kind === "stage"), il = D.files.filter(f => f.kind === "input");
  const cur = (arr, id) => (arr.find(f => f.id === id) || arr.find(f => f.std) || arr[0] || {}).id;
  const opt = (arr, id) => arr.length ? arr.map(f => `<option value="${f.id}" ${f.id === cur(arr, id) ? "selected" : ""}>${esc(f.name)}</option>`).join("") : `<option value="">None stored yet</option>`;
  return `<div class="two"><label class="field">Stage plot<select data-c="docStage" data-id="${g.id}">${opt(sp, g.docStage)}</select></label><label class="field">Input list<select data-c="docInput" data-id="${g.id}">${opt(il, g.docInput)}</select></label></div>`;
}
function quoteBox(g){
  if(UI.qEdit === g.id){
    const f = UI.form;
    return `<section class="block"><h3>Quote <span class="hint">editing</span></h3><div class="box">${f.quote.map((l,i) => `<div style="display:grid;grid-template-columns:1fr 100px auto;gap:6px;align-items:center"><input class="inp" data-f="q.${i}.d" value="${esc(l.d)}" placeholder="Description" aria-label="Line description"><span class="cur"><i>$</i><input class="inp" inputmode="numeric" autocomplete="off" data-f="q.${i}.a" value="${fmtCur(l.a)}" aria-label="Amount"></span><button class="btn icon" data-a="qDel" data-i="${i}" aria-label="Remove line">✕</button></div>`).join("")}<div class="row2"><button class="btn" data-a="qAdd">+ Add line</button></div><div class="row2"><button class="btn primary" data-a="qSave" data-id="${g.id}">Save quote</button><button class="btn" data-a="qCancel">Cancel</button></div></div></section>`;
  }
  const t = quoteText(g);
  return `<section class="block"><h3>Quote ${customTag(g, "quote")}${doneHint(g, "quote")}<button class="btn small" data-a="qEdit" data-id="${g.id}">Edit</button></h3><div class="box">${doneLine(g, "quote")}${UI.wEdit === g.id + ":quote" ? "" : `<div class="preview">${esc(t)}</div><p class="hint">Blank or $0 lines are left out of what’s sent. Use Edit above to change the prices.</p>`}${wording(g, "quote")}<div class="row2"><button class="btn ${(g.done || {}).quote ? "" : "primary"}" data-a="send2" data-k="quote" data-m="email" data-id="${g.id}">Email quote${(g.done || {}).quote ? " again" : ""}</button><button class="btn ${(g.done || {}).quote ? "" : "primary"}" data-a="send2" data-k="quote" data-m="text" data-id="${g.id}">Text quote${(g.done || {}).quote ? " again" : ""}</button></div></div></section>`;
}
function sendBox(g, title, text, key){
  const dn = (g.done || {})[key], cls = dn ? "btn" : "btn primary", again = dn ? " again" : "";
  return `<section class="block"><h3>${title}${customTag(g, key)}${doneHint(g, key)}</h3><div class="box">${doneLine(g, key)}${UI.wEdit === g.id + ":" + key ? "" : `<div class="preview">${esc(text)}</div>`}${wording(g, key)}<div class="row2"><button class="${cls}" data-a="send2" data-k="${key}" data-m="email" data-id="${g.id}">Email${again}</button><button class="${cls}" data-a="send2" data-k="${key}" data-m="text" data-id="${g.id}">Text${again}</button></div><span class="hint">Goes to ${esc(g.req.name)}. Change the wording under More › Email wording.</span></div></section>`;
}
function closeOut(g){
  const p = payState(g), k = p.k, c = g.close;
  const editR = !p.recv || UI.recvEdit === g.id;
  const methods = D.lists.payMethods.filter(o => o !== "Pending");
  const mOpts = cur => methods.map(o => `<option ${cur === o ? "selected" : ""}>${esc(o)}</option>`).join("");
  let h = `<section class="block"><h3>Close Out<span class="hint">${!p.recv ? "Payment pending" : p.allPaid ? "All paid out" : `${p.nPaid} of ${p.keys.length} paid`}</span></h3><div class="box">`;
  h += `<div class="step"><h4>1. Payment received ${p.recv && !editR ? `<span class="done">✓ Received</span>` : `<span class="pending">Pending</span>`}</h4>`;
  if(!editR) h += `<div class="big">${money2(c.received)} by ${esc((c.method || "").toLowerCase())} on ${fmtS(c.recvDate)}</div><div><button class="btn small" data-a="recvEdit" data-id="${g.id}">Change</button></div>`;
  else h += `<div class="three"><label class="field">Amount received${cur(`data-c="recv" data-id="${g.id}" aria-label="Amount received"`, c.received === "" || c.received == null ? g.fee : c.received)}</label>
   <label class="field">How paid<select class="inp" data-c="method" data-id="${g.id}">${mOpts(c.method)}</select></label>
   <label class="field">Date received<input type="date" class="inp" data-c="recvDate" data-id="${g.id}" value="${c.recvDraft || c.recvDate || TODAY}" max="${TODAY}"></label></div>
   <p class="hint">Filled in with the agreed fee (${money2(g.fee)}). Change it if they paid a different amount.</p>
   <button class="btn primary" data-a="saveRecv" data-id="${g.id}">Save payment received</button>`;
  h += `</div><div class="step"><h4>2. Expenses and tips</h4>
   ${c.expenses.map((x,i) => `<div class="exprow"><label class="field">Type<select class="inp" data-c="expCat" data-id="${g.id}" data-i="${i}">${D.lists.expenseCats.map(o => `<option ${x.cat === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label><label class="field">Amount${cur(`data-c="expAmt" data-id="${g.id}" data-i="${i}"`, x.amount)}</label><label class="field" style="grid-column:1/-1">Note<input class="inp" data-c="expNote" data-id="${g.id}" data-i="${i}" value="${esc(x.note || "")}" placeholder="e.g. Facebook boost"></label><div style="grid-column:1/-1"><button class="btn small" data-a="expDel" data-id="${g.id}" data-i="${i}">Remove expense</button></div></div>`).join("")}
   <div><button class="btn" data-a="expAdd" data-id="${g.id}">+ Add expense</button></div>
   <div style="display:flex;justify-content:space-between"><span>Expenses</span><span>− ${money2(k.exp)}</span></div>
   <div style="display:flex;justify-content:space-between"><span>Sound engineer${k.hasEng ? " (" + esc(eng(g.engineer.id).name) + ")" : ""}</span><span>− ${money2(k.engCost)}</span></div>
   <div style="display:flex;justify-content:space-between;font-weight:800;border-top:1px solid var(--line);padding-top:6px"><span>Fee split ${k.pay.length} ways</span><span>${money2(k.each)} each</span></div>
   <div class="hint" style="font-weight:700">Tips to split?</div>
   <div class="chips"><button class="chip" data-a="tips" data-id="${g.id}" data-t="1" aria-pressed="${!!c.tips}">Yes</button><button class="chip" data-a="tips" data-id="${g.id}" data-t="0" aria-pressed="${!c.tips}">No</button></div>
   ${c.tips ? `<label class="field">Tip amount${cur(`data-c="tipAmt" data-id="${g.id}"`, c.tipAmt || 0)}</label>${k.hasEng ? `<div class="hint" style="font-weight:700">Sound engineer part of tip split?</div><div class="chips"><button class="chip" data-a="engTip" data-id="${g.id}" data-t="1" aria-pressed="${!!c.engTip}">Yes</button><button class="chip" data-a="engTip" data-id="${g.id}" data-t="0" aria-pressed="${!c.engTip}">No</button></div>` : ""}` : ""}
  </div>`;
  const rows = k.pay.map(x => ({key:x.key, name:x.name, amount:x.amount, edit:true})).concat(k.hasEng ? [{key:"eng", name:eng(g.engineer.id).name + " (sound)", amount:k.engPay, edit:false}] : []);
  h += `<div class="step"><h4>3. Payouts ${p.allPaid ? `<span class="done">✓ All paid out</span>` : `<span class="pending">${p.nPaid} of ${p.keys.length} paid</span>`}</h4><div class="hint">Tap Paid as you pay each person, or mark everyone at once.${c.tips ? " Amounts include tips." : ""}</div>${p.keys.length - p.nPaid > 1 ? (UI.payOpen === g.id + ":*" ? `<div class="payform"><label class="field">How paid<select class="inp" data-c="pmMethod">${mOpts(UI.payDraft.method || methods[0])}</select></label><label class="field">Date paid<input type="date" class="inp" data-c="pmDate" value="${UI.payDraft.date || TODAY}"></label><div class="row2" style="grid-column:1/-1"><button class="btn primary" data-a="paySave" data-id="${g.id}" data-k="*">Save: all ${p.keys.length - p.nPaid} paid</button><button class="btn" data-a="payCancel">Cancel</button></div></div>` : `<div><button class="btn" data-a="payOpen" data-id="${g.id}" data-k="*">Mark all paid (${p.keys.length - p.nPaid})</button></div>`) : ""}<div>`;
  rows.forEach(r => { const pd = c.paid[r.key];
    h += `<div class="prow"><div><b>${esc(r.name)}</b>${pd ? `<div class="done" style="font-size:13px">✓ Paid by ${esc((pd.method || "").toLowerCase())}, ${fmtS(pd.date)}</div>` : ""}</div>
     ${pd ? `<b style="text-align:right">${money2(pd.amount)}</b>` : r.edit ? cur(`data-c="payAmt" data-id="${g.id}" data-k="${r.key}" aria-label="Payout for ${esc(r.name)}"`, r.amount) : `<b style="text-align:right">${money2(r.amount)}</b>`}
     ${pd ? `<button class="btn small quiet" data-a="unpay" data-id="${g.id}" data-k="${r.key}">Undo</button>` : `<button class="btn small" data-a="payOpen" data-id="${g.id}" data-k="${r.key}">Paid</button>`}`;
    if(UI.payOpen === g.id + ":" + r.key && !pd){ const d = UI.payDraft;
      h += `<div class="payform"><label class="field">How paid<select class="inp" data-c="pmMethod">${mOpts(d.method || methods[0])}</select></label><label class="field">Date paid<input type="date" class="inp" data-c="pmDate" value="${d.date || TODAY}"></label><div class="row2" style="grid-column:1/-1"><button class="btn primary" data-a="paySave" data-id="${g.id}" data-k="${r.key}">Save: ${esc(r.name)} paid ${money2(r.amount)}</button><button class="btn" data-a="payCancel">Cancel</button></div></div>`; }
    h += `</div>`;
  });
  h += `</div>${Object.keys(c.override).length && !p.nPaid ? `<div><button class="btn small" data-a="payReset" data-id="${g.id}">Reset to even split</button></div>` : ""}`;
  if(p.allPaid && g.stage === "Paid") h += `<button class="btn primary" data-a="finish" data-id="${g.id}">Close this gig</button>`;
  return h + `</div></div></section>`;
}
function paidSummary(g){
  const ps = D.payments.filter(p => p.gig === g.id), c = g.close || {};
  return `<section class="block"><h3>Payouts<span class="hint">All paid</span></h3><div class="box"><div class="big">Received ${money2(c.received || 0)} by ${esc((c.method || "").toLowerCase() || "—")}${c.recvDate ? ` on ${fmtS(c.recvDate)}` : ""}</div><div class="tw"><table>${ps.map(p => `<tr><td>${esc(p.name)}<div class="hint">Paid ${fmtS(p.date)}${p.method ? " by " + esc(p.method.toLowerCase()) : ""}</div></td><td class="num">${money2(p.amount)}</td></tr>`).join("")}<tr><td><b>Total paid out</b></td><td class="num"><b>${money2(ps.reduce((a,p) => a + p.amount, 0))}</b></td></tr></table></div></div></section>`;
}
function calendarBox(g){
  const opts = {show:"Show gig details", private:"Show as “Private event”", hide:"Hide from website"};
  const priv = g.public === "private";
  const pv = g.public === "hide" ? "Nothing. This gig stays off the website." : `Event: ${priv ? "Private event" : g.title}\nDate: ${fmtLong(g.date)}\nTime: ${fmtTime(g.start)} to ${fmtTime(g.end)}${priv ? "" : `\nLocation: ${g.venue}${g.address ? ", " + g.address : ""}`}${!priv && g.description ? `\nDescription: ${g.description}` : ""}`;
  const onWeb = g.stage === "Booked" && g.public !== "hide";
  const badge = g.public === "hide" ? `<span class="custom web-off">Not on website</span>` : onWeb ? `<span class="custom web-on">${priv ? "On website as Private event" : "On website"}</span>` : `<span class="custom web-wait">Goes on website when booked</span>`;
  return `<section class="block"><h3>Website calendar ${badge}</h3><div class="box"><label class="field">Website listing<select data-c="public" data-id="${g.id}">${Object.entries(opts).map(([k,v]) => `<option value="${k}" ${g.public === k ? "selected" : ""}>${v}</option>`).join("")}</select></label><label class="field">Description (goes to the Google Calendar event’s description)<textarea rows="2" data-c="desc" data-id="${g.id}" placeholder="e.g. Free outdoor gig, bring lawn chairs">${esc(g.description)}</textarea></label><div class="preview">${esc(pv)}</div>${priv && g.description ? `<p class="warnbox">“Private event” hides the venue and the description on the website. Choose “Show gig details” to publish the description.</p>` : ""}<span class="hint">${g.stage === "Booked" ? (g.cal === "on" ? "On the calendar; changes update it automatically." : "Hidden, not on the calendar.") : "Goes on the calendar automatically when booked."} ${webLive() ? "" : calLive() ? "The website calendar isn’t connected yet: add its ID in More › Lists and settings." : "Simulated: no real calendar is changed."}</span></div></section>`;
}
function notesBox(g){
  return `<section class="block"><h3>Notes</h3><div class="box"><ul class="act">${g.activity.length ? g.activity.map(a => `<li><span class="d">${fmtS(a.d)}, ${esc(a.who)}</span>${esc(a.t)}</li>`).join("") : `<li class="hint">No notes yet.</li>`}</ul><div class="row2" style="flex-wrap:nowrap"><input type="text" class="inp note" placeholder="Add a note, e.g. Sent quote" aria-label="New note"><button class="btn" data-a="addNote" data-id="${g.id}">Add</button></div></div></section>`;
}
const auditBox = g => `<section class="block"><h3>Audit log</h3><div class="box"><ul class="act">${g.audit.map(a => `<li><span class="d">${fmtStamp(a.ts)} · ${esc(a.who)}</span>${esc(a.t)}</li>`).join("") || `<li class="hint">Nothing yet.</li>`}</ul></div></section>`;

/* ---------- forms ---------- */
const fld = (label, key, type = "text", ph = "") => `<label class="field">${label}<input type="${type}" data-f="${key}" value="${esc(UI.form[key] ?? "")}" ${ph ? `placeholder="${esc(ph)}"` : ""}></label>`;
const sel = (label, key, opts) => `<label class="field">${label}<select data-f="${key}">${opts.map(o => `<option ${UI.form[key] === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
function gigForm(isEdit){
  const f = UI.form;
  return `<div class="form">${isEdit ? `${calendar(UI.calReq, "req", f.date)}${conflictBox(f.date, UI.editing)}` : ""}
   <fieldset class="fsec"><legend>Event and booking contact</legend>
   ${fld("Event name","title","text","e.g. Smith anniversary party")}
   ${fld("Booking contact name","name")}<div class="two">${fld("Organization","org")}${fld("Their role","role","text","e.g. Planner")}</div>
   <div class="two">${fld("Phone","phone","tel")}${fld("Email","email","email")}</div>
   ${sel("Prefers","pref",D.lists.contactPrefs)}
   <div class="two">${sel("Event type","type",D.lists.eventTypes)}${D.settings.sponsor ? fld("Sponsor","sponsor") : "<span></span>"}</div>
   ${fld("Next follow-up","followUp","date")}</fieldset>
   <fieldset class="fsec"><legend>Venue and schedule</legend>
   ${fld("Venue","venue")}${fld("Address","address","text","Street, city, state")}
   <div class="two">${fld("On-Site Contact","onsiteName")}${fld("On-Site Phone","onsitePhone","tel")}</div>
   <div class="three">${fld("Load In","loadIn","time")}${fld("Doors","doors","time")}${fld("Start","start","time")}${fld("End","end","time")}${fld("Load Out Done By","loadOut","time")}</div></fieldset>
   <fieldset class="fsec"><legend>Requests, sound and money</legend>
   <label class="field">Special Requests<textarea data-f="special" rows="2" placeholder="e.g. First dance song, no Love Boat">${esc(f.special || "")}</textarea></label>
   <label class="field">Sound<select data-f="sound"><option value="client" ${f.sound === "client" ? "selected" : ""}>They provide sound and engineer</option><option value="band" ${f.sound === "band" ? "selected" : ""}>We provide sound</option></select></label>
   <div class="two">${curFld("Quoted fee","quotedFee")}${curFld("Agreed to fee","fee")}</div>
   <div class="two">${curFld("Deposit","deposit")}${sel("Found us through","source",D.lists.sources)}</div></fieldset></div>`;
}
const sheetWrap = (title, body) => `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-bar"><button class="back" data-a="close">‹ Cancel</button><span class="ttl">${esc(title)}</span></div><div class="sheet-body">${body}</div></div>`;
const newReqSheet = () => { const bk = !!UI.form.booked;
  return sheetWrap("Add a gig", `<h2>Add a gig</h2>
  <div class="kind" role="radiogroup" aria-label="Kind of gig"><button role="radio" aria-checked="${!bk}" class="${bk ? "" : "on"}" data-a="reqKind" data-v="">New request<span>Check the band’s availability first</span></button><button role="radio" aria-checked="${bk}" class="${bk ? "on" : ""}" data-a="reqKind" data-v="1">Already booked<span>Skip the availability check</span></button></div>
  <p class="meta">Pick a date first. Red numbers mean someone blocked out that day; green means already booked.</p>${calendar(UI.calReq, "req", UI.form.date)}<div style="margin:10px 0">${conflictBox(UI.form.date)}</div>
  ${bk ? `<fieldset class="fsec" style="margin-bottom:12px"><legend>Who’s playing</legend><div class="chips">${M().map(m => `<label class="lpick"><input type="checkbox" data-c="bkIn" data-id="${m.id}" ${UI.form.lineup[m.id] !== false ? "checked" : ""}> ${esc(m.name)}</label>`).join("")}</div><p class="hint">Everyone checked is marked Available and gets a confirmed calendar invite.</p></fieldset>` : ""}
  ${gigForm(false)}${UI.msg ? `<div class="err" style="margin-top:10px">${esc(UI.msg)}</div>` : ""}<button class="btn primary block" data-a="saveReq" style="margin-top:12px">${bk ? "Save booked gig" : "Save request"}</button>`); };
function songSheet(){
  const f = UI.form;
  const chips = (k, opts, lab) => `<div class="chips">${opts.map(o => `<button class="chip" data-a="chip" data-k="${k}" data-p="${esc(o.v)}" aria-pressed="${f[k].includes(o.v)}">${esc(o.l)}</button>`).join("")}</div>`;
  const ms = M().map(m => ({v:m.id, l:m.name}));
  return sheetWrap(f.id ? "Edit song" : "Add a song", `<div class="form">${fld("Title","title")}${fld("Original artist","artist")}${fld("Length as we play it (m:ss)","durTxt","text","4:00")}${f.lenNote ? `<span class="hint" style="margin-top:-6px">${f.lenOk === false ? "⚠ " : "Looked up: "}${esc(f.lenNote)}</span>` : ""}
   <div class="field">Lead vocal (tap all that apply)${chips("lead", ms)}</div>
   <div class="field">Backing vocals${chips("backing", ms)}</div>
   <div class="field">Solos (tap the instruments that solo)${chips("instr", instrOnly().map(x => ({v:x, l:x})))}</div>
   <label class="field">Setup or special notes<textarea data-f="notes" rows="2" placeholder="e.g. Greg on tambourine, count-in by Rob">${esc(f.notes || "")}</textarea></label>
   <div class="field">Status<div class="chips"><button class="chip" data-a="songStatus" data-t="active" aria-pressed="${f.status === "active"}">Active in gigs</button><button class="chip" data-a="songStatus" data-t="pulled" aria-pressed="${f.status === "pulled"}">Pulled</button></div></div>
   ${f.status === "pulled" ? fld("Why it’s pulled","pulledNote","text","e.g. Resting it until spring") : ""}
   ${UI.msg ? `<div class="err">${esc(UI.msg)}</div>` : ""}<button class="btn primary block" data-a="saveSong">Save song</button></div>`);
}
const memberSheet = () => sheetWrap(UI.form.id ? "Edit member" : "Add a member", `<div class="form">${fld("Name","name")}${fld("Nickname","nick","text","e.g. First Mate")}
   <div class="field">Instruments and roles<div class="chips">${D.lists.instruments.map(x => `<button class="chip" data-a="chip" data-k="roles" data-p="${esc(x)}" aria-pressed="${UI.form.roles.includes(x)}">${esc(x)}</button>`).join("")}</div><span class="hint" style="font-weight:500">Add more in More › Dropdown lists.</span></div>
   ${fld("Email","email","email")}${fld("Phone","phone","tel")}${fld("Mailing address (for 1099s)","address","text","Street, city, state, ZIP")}
   <label class="check"><input type="checkbox" data-f="admin" ${UI.form.admin ? "checked" : ""}>Admin (can book gigs and pay out)</label>
   ${UI.msg ? `<div class="err">${esc(UI.msg)}</div>` : ""}<button class="btn primary block" data-a="saveMember">Save</button>${UI.form.id ? pinBox(UI.form.id) : `<p class="hint" style="margin-top:10px">Save first, then set their PIN here.</p>`}</div>`);
const engSheet = () => sheetWrap(UI.form.id ? "Edit engineer" : "Add an engineer", `<div class="form">${fld("Name","name")}${curFld("Rate per gig","rate")}${fld("Phone","phone","tel")}${fld("Email","email","email")}${fld("Notes","notes","text","e.g. Has his own PA")}${UI.msg ? `<div class="err">${esc(UI.msg)}</div>` : ""}<button class="btn primary block" data-a="saveEng">Save</button></div>`);
function rehSheet(){
  const f = UI.form;
  const fx = !!f.fixed;
  const kind = `<div class="kind" role="radiogroup" aria-label="Kind of rehearsal"><button role="radio" aria-checked="${!fx}" class="${fx ? "" : "on"}" data-a="rehKind" data-v="">Poll the band<span>Everyone picks the dates they can make</span></button><button role="radio" aria-checked="${fx}" class="${fx ? "on" : ""}" data-a="rehKind" data-v="1">Date already set<span>Send calendar invites now</span></button></div>`;
  if(fx){ const o = f.opts[0]; return sheetWrap("New rehearsal", `${kind}<div class="form">${fld("Title","title","text","e.g. Rehearsal: new songs")}${fld("Location","location")}
   <label class="field">Note to the band<textarea data-f="note" rows="2" placeholder="e.g. Bring charts for Volcano">${esc(f.note || "")}</textarea></label>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="field">Date<input type="date" data-f="opt.0.date" value="${esc(o.date)}" min="${TODAY}"></label><label class="field">Time<input type="time" data-f="opt.0.time" value="${esc(o.time)}"></label></div>
   ${fld("Rehearsal length (hours)","hours","number")}
   ${UI.msg ? `<div class="err">${esc(UI.msg)}</div>` : ""}<button class="btn primary block" data-a="saveReh">Save and send invites</button></div>`); }
  return sheetWrap("New rehearsal", `${kind}<div class="form">${fld("Title","title","text","e.g. Rehearsal: new songs")}${fld("Location","location")}
   <label class="field">Note to the band (shows on the poll)<textarea data-f="note" rows="2" placeholder="e.g. Bring charts for Volcano">${esc(f.note || "")}</textarea></label>
   ${fld("How many days to respond?","days","number")}${fld("Rehearsal length (hours)","hours","number")}
   <div class="hint" style="font-weight:700">Date options (everyone answers Yes, Checking or No to each)</div>
   ${f.opts.map((o,i) => `<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end"><label class="field">Date<input type="date" data-f="opt.${i}.date" value="${esc(o.date)}" min="${TODAY}"></label><label class="field">Time<input type="time" data-f="opt.${i}.time" value="${esc(o.time)}"></label>${f.opts.length > 1 ? `<button class="btn icon" data-a="rehOptDel" data-i="${i}" aria-label="Remove">✕</button>` : "<span></span>"}</div>`).join("")}
   ${f.opts.length < 5 ? `<button class="btn" data-a="rehOptAdd">+ Add another date</button>` : ""}
   ${UI.msg ? `<div class="err">${esc(UI.msg)}</div>` : ""}<button class="btn primary block" data-a="saveReh">Send poll to the band</button></div>`);
}
function modal(){
  const m = UI.modal; if(!m) return "";
  if(m.type === "cal") return calModal(m);
  if(m.type === "text") return textModal(m);
  if(m.type === "mail") return mailModal(m);
  if(m.type === "pdf") return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="pdfhd"><div class="box wide"><div class="gt" id="pdfhd" style="word-break:break-word">${esc(m.name)}</div><div class="pdfwrap" id="pdfPages"><p class="hint">Loading…</p></div><div class="row2"><button class="btn" data-a="pdfSave">Download a copy</button><button class="btn primary" data-a="pdfClose">Close</button></div></div></div>`;
  return `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="avast"><div class="box"><div class="avast" id="avast">AVAST!</div>${m.hits.map(g => `<p class="big">${esc(g.title)} already ${g.stage === "Booked" ? "booked" : "scheduling"}, ${fmtS(g.date)}.</p>`).join("")}${m.hits.some(g => g.stage === "Booked") ? `<p class="big" style="color:var(--red)">This is a booked gig. Phil will be texted and emailed right away.</p>` : ""}<p>Do you want to mark yourself unavailable?</p><div class="row2"><button class="btn red" data-a="avastYes">Yes</button><button class="btn" data-a="avastNo">No</button></div></div></div>`;
}

/* ---------- shell ---------- */
function render(keep){
  const admin = isAdmin();
  if(!admin && ["requests","more","rehearsals"].includes(UI.view)) UI.view = "home";
  const need = D.gigs.filter(needsMyAnswer).length + D.rehearsals.filter(rehNeedsMe).length;
  const tabs = [["home","Home"]].concat(admin ? [["requests","Gig Requests"],["rehearsals","Rehearsals"]] : [], [["blockouts","Blockouts"],["music","Music"]], admin ? [["more","More"]] : []);
  let h = `<header class="top"><div class="toprow"><div class="brand"><img class="logo" alt="Yacht-A-Rock" src="${LOGO}"><span class="sub">Band<br>manager</span></div><div class="who"><span style="color:#fff;font-weight:700">${esc(me().name)}${isAdmin() ? " (admin)" : ""}</span><button class="btn small" data-a="signOut" style="background:transparent;color:#FFD700;border-color:#ffffff55;min-height:36px">Sign out</button></div></div>
   <nav class="tabs" aria-label="Sections">${tabs.map(([k,t]) => `<button data-a="view" data-v="${k}" ${UI.view === k ? 'aria-current="page"' : ""}>${t}${k === "home" && need ? `<span class="badge">${need}</span>` : ""}</button>`).join("")}</nav></header>`;
  h += `<div class="test"><span>${isAdmin() && !(LIVE.mailOn && LIVE.calOn) ? "Not switched on yet: " + [!LIVE.calOn && "calendar invites", !LIVE.mailOn && "email"].filter(Boolean).join(" and ") + "." : "Yacht-A-Rock band app"}</span><span id="sync" class="sync">${LIVE.failed ? "Not saved yet. Retrying…" : "Saved"}</span></div>`;
  const v = UI.view;
  const pc = {requests:"#191970", rehearsals:"#6900B2", blockouts:"#4B0082", music:"#6900B2", more:"#191970"}[v] || "#191970";
  h += `<main>${v === "home" ? viewHome() : `<div class="wrap" style="--pc:${pc}">${v === "requests" ? viewRequests() : v === "rehearsals" ? pageRehearsals() : v === "blockouts" ? viewBlockouts() : v === "music" ? viewMusic() : viewMore()}</div>`}</main>`;
  const s = UI.sheet;
  if(s){ if(s.type === "gig" && gig(s.id)) h += detail(gig(s.id)); else if(s.type === "newReq") h += newReqSheet(); else if(s.type === "song") h += songSheet(); else if(s.type === "member") h += memberSheet(); else if(s.type === "eng") h += engSheet(); else if(s.type === "reh") h += rehSheet(); }
  h += modal();
  const oldSheet = document.querySelector(".sheet"), sTop = oldSheet ? oldSheet.scrollTop : 0, wTop = window.scrollY, oldPick = document.getElementById("pickList"), pTop = oldPick ? oldPick.scrollTop : 0;
  document.getElementById("app").innerHTML = h;
  const ns = document.querySelector(".sheet");
  if(UI.modal && UI.modal.type === "pdf") drawPdf();
  if(keep){ if(ns) ns.scrollTop = sTop; window.scrollTo(0, wTop); const np = document.getElementById("pickList"); if(np) np.scrollTop = pTop; }
  document.body.style.overflow = ns || UI.modal ? "hidden" : "";
}
let tt;
function toast(t){ document.querySelector(".toast")?.remove(); const el = document.createElement("div"); el.className = "toast"; el.setAttribute("role","status"); el.textContent = t; document.body.appendChild(el); clearTimeout(tt); tt = setTimeout(() => el.remove(), t.length > 70 ? 5000 : 3200); }
function commit(keep = true){ save(); render(keep); }
