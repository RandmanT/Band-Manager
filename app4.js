const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
const fileById = id => D.files.find(f => f.id === id);
function filesPage(){
  const sect = (kind, label, hint) => {
    const arr = D.files.filter(f => f.kind === kind);
    let h = `<div class="card"><div class="gt disp" style="font-weight:400">${label}</div><p class="hint">${hint}</p>`;
    h += arr.length ? arr.map(f => `<div class="filerow"><span class="attach" style="padding:0;border:0;background:none"><span class="ic">PDF</span></span><div><div class="ol">${esc(f.name)}${f.std ? `<span class="std">Standard</span>` : ""}${f.sample ? `<span class="sample">Sample</span>` : ""}</div><div class="oc">${esc(f.fname)} · ${kb(f.size)} · added ${fmtS(f.added)}</div>
      <div class="row2" style="margin-top:8px"><button class="btn small" data-a="fileOpen" data-fid="${f.id}">Open</button>${f.std ? "" : `<button class="btn small" data-a="fileStd" data-fid="${f.id}">Make standard</button>`}${UI.confirmDel === f.id ? `<button class="btn small red" data-a="fileDel" data-fid="${f.id}">Delete for good</button><button class="btn small" data-a="fileDelNo">Keep it</button>` : `<button class="btn small danger" data-a="fileDelAsk" data-fid="${f.id}">Delete</button>`}</div>
      <details class="close"><summary>Rename…</summary><input class="inp" data-c="fileName" data-fid="${f.id}" value="${esc(f.name)}" aria-label="Name"></details></div></div>`).join("") : `<div class="empty" style="color:var(--muted);border-color:var(--line)">None stored yet.</div>`;
    return h + `<label class="btn gold" style="margin-top:10px;cursor:pointer">+ Add a ${label.toLowerCase().replace(/s$/, "")} (PDF)<input type="file" accept="application/pdf,.pdf" data-up="${kind}" hidden></label></div>`;
  };
  return `<p class="onbg">Store your PDFs here. They attach to emails from each gig’s Sound section. The standard one is picked first.</p>` +
    sect("stage", "Stage plots", "Stage layout for venues and sound engineers.") +
    sect("input", "Input lists", "Channel list: source, mic or DI, and player.") +
    `<p class="onbg">PDFs are kept in the band’s Google Drive, in the Yacht-A-Rock Band Manager files folder.</p>`;
}
/* ---------- more ---------- */
function viewMore(){
  if(UI.more === "members") return pageMembers();
  if(UI.more === "engineers") return pageEngineers();
  if(UI.more === "payments") return pagePayments();
  if(UI.more === "lists") return pageLists();
  if(UI.more === "mail") return pageMail();
  return `<div class="vh"><h2>More</h2>${homeBtn}</div><div class="more">
   <button data-a="more" data-t="members">Band members<small>Names, instruments, contact info, addresses</small><span>›</span></button>
   <button data-a="more" data-t="engineers">Sound engineers<small>The pool you pick from for each gig</small><span>›</span></button>
   <button data-a="more" data-t="payments">Payments by year<small>Totals per person for 1099 prep</small><span>›</span></button>
   <button data-a="more" data-t="mail">Email wording<small>Quote, rider, agreed terms, stage plot and input list</small><span>›</span></button>
   <button data-a="more" data-t="lists">Dropdown lists and settings<small>Event types, instruments, payment methods, Sponsor field</small><span>›</span></button></div>`;
}
const backMore = t => `<div class="vh"><h2>${t}</h2><button class="btn small" data-a="more" data-t="">‹ More</button></div>`;
function pageMembers(){
  return backMore("Band members") + `<div class="row2" style="margin-bottom:10px"><button class="btn gold" data-a="editMember" data-id="new">+ Add a member</button></div>` +
   `<div class="card">${M().map(m => `<div class="optrow" data-a="editMember" data-id="${m.id}" role="button" tabindex="0" style="cursor:pointer"><div><div class="ol">${esc(m.name)} <span class="nick">“${esc(m.nick || "")}”</span></div><div class="oc">${esc(m.roles.join(", "))}${m.admin ? " · Admin" : ""}</div><div class="oc">${esc(m.email)} · ${esc(m.phone)}${m.address ? "" : " · <b style='color:var(--red)'>No address</b>"}</div></div><span class="oc">Edit ›</span></div>`).join("")}</div>`;
}
function pageEngineers(){
  return backMore("Sound engineers") + `<p class="onbg">No ranking: pick whoever fits each gig. Call time runs 2 hours before start through 1 hour after the end.</p><div class="row2" style="margin-bottom:10px"><button class="btn gold" data-a="editEng" data-id="new">+ Add an engineer</button></div>` +
   `<div class="card">${D.engineers.map(e => `<div class="optrow" data-a="editEng" data-id="${e.id}" role="button" tabindex="0" style="cursor:pointer"><div><div class="ol">${esc(e.name)}</div><div class="oc">${money(e.rate)} per gig · ${esc(e.phone)}</div>${e.notes ? `<div class="oc">${esc(e.notes)}</div>` : ""}</div><span class="oc">Edit ›</span></div>`).join("")}</div>`;
}
function pagePayments(){
  const years = [...new Set(D.payments.map(p => p.date.slice(0,4)))].sort().reverse();
  if(!years.includes(UI.payYear)) UI.payYear = years[0] || TODAY.slice(0,4);
  const ps = D.payments.filter(p => p.date.startsWith(UI.payYear));
  const by = {}; ps.forEach(p => { (by[p.name] ||= []).push(p); });
  const rows = Object.entries(by).map(([n, a]) => ({n, a, t:a.reduce((x,p) => x + p.amount, 0)})).sort((a,b) => b.t - a.t);
  let h = backMore("Payments") + `<p class="onbg">Total paid to each person, for filling out 1099s yourselves. Tap a name for the gig-by-gig list.</p>`;
  const pend = D.gigs.filter(g => g.stage === "Played" && !payState(g).recv);
  if(pend.length) h += `<div class="card"><div class="gt" style="color:var(--red)">Payment pending</div>${pend.map(g => `<div class="optrow" data-a="open" data-id="${g.id}" role="button" tabindex="0" style="cursor:pointer"><div><div class="ol">${esc(g.title)}</div><div class="oc">Gig completed ${fmtS(g.date)} · ${money(g.fee)} not received yet</div></div><span>›</span></div>`).join("")}</div>`;
  h += `<div class="seg">${years.map(y => `<button data-a="payYear" data-t="${y}" aria-pressed="${UI.payYear === y}">${y}</button>`).join("")}</div>`;
  h += `<div class="card"><div class="tw"><table><tr><th>Person</th><th class="num">Gigs</th><th class="num">Total ${UI.payYear}</th></tr>`;
  rows.forEach(r => { h += `<tr data-a="person" data-n="${esc(r.n)}" style="cursor:pointer"><td style="padding:12px 6px"><b>${esc(r.n)}</b> ${UI.openPerson === r.n ? "▾" : "›"}</td><td class="num" style="padding:12px 6px">${r.a.length}</td><td class="num" style="padding:12px 6px"><b>${money2(r.t)}</b></td></tr>`;
    if(UI.openPerson === r.n) h += r.a.map(p => `<tr><td colspan="2" class="hint">${fmtS(p.date)}: ${esc(p.gigTitle)}</td><td class="num hint">${money2(p.amount)}</td></tr>`).join(""); });
  h += `<tr><td><b>All payouts</b></td><td class="num">${ps.length}</td><td class="num"><b>${money2(ps.reduce((a,p) => a + p.amount, 0))}</b></td></tr></table></div></div>`;
  return h;
}
function pageRehearsals(){
  let h = `<div class="vh"><h2>Rehearsals</h2>${homeBtn}</div><p class="onbg">Send a date poll and pick the winner, or add a rehearsal whose date is already set. Everyone gets a calendar invite.</p><div class="row2" style="margin-bottom:10px"><button class="btn gold" data-a="newReh">+ New rehearsal</button></div>`;
  if(!D.rehearsals.length) h += `<div class="empty">No rehearsals yet.</div>`;
  D.rehearsals.slice().reverse().forEach(r => {
    const due = rehDue(r);
    const lagging = M().filter(m => r.options.some(o => { const v = (r.votes[m.id] || {})[o.date]; return !v || v === "C"; }));
    h += `<div class="card"><div class="gt">${esc(r.title)}</div><div class="gv">${esc(r.location)}${r.chosen ? ` · <b style="color:var(--sea)">Set for ${fmtD(r.chosen.date)}, ${fmtTime(r.chosen.time)}</b>` : ` · answers due ${dueWord(due)}`}</div>${r.note ? `<div class="preview" style="margin-top:6px">${esc(r.note)}</div>` : ""}`;
    if(!r.chosen && lagging.length) h += `<div class="warnbox ${due <= TODAY ? "bad" : "ok"}" style="margin-top:8px">Still checking or not answered: ${esc(lagging.map(m => m.name).join(", "))}${due < TODAY ? " (past the deadline)" : ""}<div class="row2" style="margin-top:8px"><button class="btn ${due <= TODAY ? "red" : ""}" data-a="rehRemind" data-id="${r.id}">Send reminder</button></div></div>`;
    r.options.forEach(o => { const by = v => M().filter(m => (r.votes[m.id] || {})[o.date] === v).map(m => m.name), wait = M().filter(m => !(r.votes[m.id] || {})[o.date]).map(m => m.name);
      h += `<div class="optrow"><div><div class="ol">${fmtD(o.date)}, ${fmtTime(o.time)} ${r.chosen && r.chosen.date === o.date ? "✓" : ""}</div><div class="oc" style="color:var(--sea)">Yes: ${by("Y").join(", ") || "—"}</div><div class="oc" style="color:var(--gold-ink)">Checking: ${by("C").join(", ") || "—"}</div><div class="oc" style="color:var(--red)">No: ${by("N").join(", ") || "—"}</div><div class="oc">Waiting: ${wait.join(", ") || "nobody"}</div></div>${r.chosen ? "" : `<button class="btn primary" data-a="pickReh" data-id="${r.id}" data-d="${o.date}">Pick</button>`}</div>`; });
    h += `</div>`;
  });
  return h;
}
const LISTS = [["instruments","Instruments and roles"],["eventTypes","Event types"],["sources","Found us through"],["contactPrefs","Contact preferences"],["expenseCats","Expense categories"],["payMethods","Payment methods"]];
function pageLists(){
  let h = backMore("Lists and settings");
  h += `<div class="card"><div class="gt" style="margin-bottom:6px">Settings</div><label class="check"><input type="checkbox" data-c="setSponsor" ${D.settings.sponsor ? "checked" : ""}>Use the Sponsor field on gigs</label><label class="field" style="margin-top:12px">Website calendar ID<input class="inp" type="text" data-c="setWebCal" value="${esc(D.settings.webCal || "")}" placeholder="e.g. abc123@group.calendar.google.com" autocomplete="off" autocapitalize="off" spellcheck="false"></label><span class="hint">The Google Calendar your website’s Upcoming Shows reads from. Booked gigs go on it unless set to Hide. The band account must have permission to make changes to it.</span></div>`;
  LISTS.forEach(([k, label]) => {
    const arr = D.lists[k];
    h += `<div class="card"><div class="gt" style="margin-bottom:6px">${label}</div>${arr.map((v,i) => `<div class="listrow"><span>${esc(v)}</span><button class="btn icon" data-a="lMv" data-k="${k}" data-i="${i}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="Move up">↑</button><button class="btn icon" data-a="lMv" data-k="${k}" data-i="${i}" data-d="1" ${i === arr.length - 1 ? "disabled" : ""} aria-label="Move down">↓</button><button class="btn icon" data-a="lDel" data-k="${k}" data-i="${i}" aria-label="Delete">✕</button></div>`).join("")}
    <div class="row2" style="margin-top:8px;flex-wrap:nowrap"><input class="inp" data-f="new_${k}" value="${esc(UI.form["new_" + k] || "")}" placeholder="Add a new value" aria-label="New value for ${label}"><button class="btn gold" data-a="lAdd" data-k="${k}">Add</button></div></div>`;
  });
  return h;
}

/* ---------- gig detail ---------- */
function detail(g){
  const c = coverage(g), admin = isAdmin();
  let h = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(g.title)}"><div class="sheet-bar"><button class="back" data-a="close">‹ Back</button><span class="ttl">Gig details</span></div><div class="sheet-body">${statusBar(g, true)}`;
  h += `<h2>${esc(g.title)}</h2><p class="meta">${fmtLong(g.date)}${["Request","Scheduling","Booked"].includes(g.stage) && countdown(g.date) ? ` · <b>${countdown(g.date)}</b>` : ""}<br>${esc(g.venue)}${g.address ? "<br>" + esc(g.address) : ""}</p>${whenHtml(g)}`;
  if(g.venue || g.address) h += `<div class="row2 maps"><a class="btn" href="https:\/\/www.google.com/maps/search/?api=1&query=${mapQ(g)}" target="_blank" rel="noopener">📍 Map</a><a class="btn" href="https:\/\/www.google.com/maps/dir/?api=1&destination=${mapQ(g)}" target="_blank" rel="noopener">🧭 Directions</a></div>`;
  if(g.needed[UI.me] !== false && g.stage === "Scheduling") h += `<div class="box" style="margin-bottom:12px">${myLine(g)}</div>`;
  { const cl = calLine(g); if(cl) h += `<div style="margin:-4px 0 12px">${cl}</div>`; }
  h += `<dl class="facts"><div><dt>Load In</dt><dd>${fmtTime(g.loadIn)}</dd></div><div><dt>Doors</dt><dd>${fmtTime(g.doors)}</dd></div><div><dt>Start</dt><dd>${fmtTime(g.start)}</dd></div><div><dt>End</dt><dd>${fmtTime(g.end)}</dd></div><div style="grid-column:span 2"><dt>Load Out Done By</dt><dd>${fmtTime(g.loadOut)}</dd></div>${g.special ? `<div class="wide"><dt>Special requests</dt><dd>${esc(g.special)}</dd></div>` : ""}${g.onsiteName ? `<div class="wide"><dt>On-site contact</dt><dd>${esc(g.onsiteName)}${g.onsitePhone ? " · " + esc(g.onsitePhone) : ""}</dd></div>` : ""}</dl>`;
  let sec = "";
  if(admin){
    sec += stageBox(g, c);
    if(["Played","Paid"].includes(g.stage)) sec += closeOut(g);
    if(g.stage === "Closed") sec += paidSummary(g);
  }
  sec += lineupBox(g, c);
  if(["Scheduling","Booked","Played","Paid","Closed"].includes(g.stage)) sec += `<section class="block"><h3>Set list<span class="hint">${g.setlist ? slSummary(g.setlist) : "Not set yet"}</span></h3><div class="box">${setlistView(g, null, g.setlist)}</div></section>`;
  if(admin){ sec += requesterBox(g) + notesBox(g) + gigInfoBox(g) + soundBox(g); if(["Request","Scheduling"].includes(g.stage)) sec += quoteBox(g); sec += sendBox(g, "Rider", riderText(g), "rider") + sendBox(g, "Agreed terms", termsText(g), "terms") + calendarBox(g) + auditBox(g); }
  h += collapse(sec, g.id);
  return h + `</div></div>`;
}
const OPEN_DEF = ["Next step","Close Out","Payouts","Lineup"];
const slSummary = sl => { slNorm(sl); const n = sl.sets.reduce((a,x) => a + x.length, 0), t = sl.sets.reduce((a,x) => a + setDur(x), 0); return `${sl.sets.length} sets · ${n} song${n === 1 ? "" : "s"} · ${hms(t)} of music`; };
function collapse(html, gid){
  return html.replace(/<section class="block"><h3>([\s\S]*?)<\/h3>([\s\S]*?)<\/section>/g, (m, head, body) => {
    const btns = (head.match(/<button[\s\S]*?<\/button>/g) || []).join("");
    const hint = (head.match(/<span class="hint">([\s\S]*?)<\/span>/) || [])[1] || "";
    const tags = (head.match(/<span class="(?:custom(?: web-[a-z]+)?|hint donehint)">[\s\S]*?<\/span>/g) || []).join("");
    const title = head.replace(/<button[\s\S]*?<\/button>/g, "").replace(/<span class="(?:hint|custom(?: web-[a-z]+)?|hint donehint)">[\s\S]*?<\/span>/g, "").replace(/<[^>]+>/g, "").trim();
    const k = gid + ":" + title, open = hint === "editing" || isOpen(k, OPEN_DEF.includes(title));
    return `<details class="blk" data-k="${esc(k)}" ${open ? "open" : ""}><summary><span class="sumt">${title}${tags ? " " + tags : ""}</span>${hint ? `<span class="sumr">${hint}</span>` : ""}</summary>${btns ? `<div class="blk-act">${btns}</div>` : ""}${body}</details>`;
  });
}
function requesterBox(g){
  const r = g.req;
  return `<section class="block"><h3>Booking contact<span class="hint">${esc(g.req.name)}</span></h3><div class="box" style="gap:4px"><div class="big">${esc(r.name)}</div><div>${esc([r.role, r.org].filter(Boolean).join(", "))}</div><div>${esc(r.phone)}</div><div>${esc(r.email)}</div><div class="big" style="color:var(--purple)">Prefers ${esc((r.pref || "").toLowerCase())}</div><div class="hint">${esc(g.type)} · found us through ${esc(g.source)}</div>
  ${g.followUp && !["Paid","Released","Cancelled"].includes(g.stage) ? `<div class="big" style="color:${g.followUp <= TODAY ? "var(--red)" : "var(--ink)"}">Next follow-up: ${dueWord(g.followUp)}${g.followUpBy ? ` (${esc(member(g.followUpBy)?.name)})` : ""}</div>` : ""}</div></section>`;
}
function stageBox(g, c){
  const cancel = label => UI.closing === g.id ? `<div class="box" style="background:var(--surface2);margin-top:4px"><label class="field">Reason (optional)<input type="text" class="reason inp" placeholder="e.g. Client went with another band"></label><div class="row2"><button class="btn primary" data-a="closeGig" data-id="${g.id}">${label}</button><button class="btn" data-a="closeNo">Keep it</button></div></div>` : `<button class="btn" data-a="closeAsk" data-id="${g.id}">${label}</button>`;
  let h = `<section class="block"><h3>Next step</h3><div class="box">`;
  if(g.stage === "Request"){
    const n = M().filter(m => g.needed[m.id] !== false).length;
    h += `${conflictBox(g.date, g.id)}<p>Ask the ${n} members in the lineup. Answers are due tomorrow, ${fmtS(addDays(TODAY,1))}.</p><label class="check"><input type="checkbox" data-c="alsoText" ${UI.alsoText ? "checked" : ""}>Also text them to check the app</label><button class="btn primary" data-a="send" data-id="${g.id}">Send availability request</button>${cancel("Cancel Gig Request")}`;
  } else if(g.stage === "Scheduling"){
    const nr = nonResponders(g);
    h += `<button class="sent" disabled>✓ Availability request sent ${fmtS(g.sent)} · answers due ${dueWord(deadline(g))}</button>`;
    if(g.urgent) h += `<p class="hint" style="text-align:center">2nd request sent${g.urgentAt ? " " + fmtS(g.urgentAt) : ""}.</p>`;
    if(nr.length) h += `<div style="text-align:center"><button class="btn small quiet" data-a="urgent" data-id="${g.id}">${g.urgent ? "Send another reminder" : "Send 2nd request"} to ${esc(list(nr.map(m => m.name)))}</button></div>`;
    h += `<p>${c.status === "Covered" ? "Everyone needed is in or covered. Mark it booked once the client confirms." : "Booking unlocks when every needed member is in or covered by a confirmed sub."}</p>${c.status === "Covered" ? `<button class="btn primary" data-a="book" data-id="${g.id}">Mark booked</button>` : UI.forceBook === g.id ? `<div class="forcebox"><b>Book it anyway?</b><span>${(() => { const nr = nonResponders(g), out = M().filter(m => g.needed[m.id] !== false && ["U"].includes(c.map[m.id])); return [nr.length ? `No answer yet from ${esc(list(nr.map(m => m.name)))}.` : "", out.length ? `${esc(list(out.map(m => m.name)))} can’t make it and has no sub yet.` : ""].filter(Boolean).join(" "); })()} The website and calendar invites go out to everyone who said they’re available. You can fill the gaps after.</span><div class="row2"><button class="btn primary" data-a="book" data-id="${g.id}" data-force="1">Yes, book it now</button><button class="btn" data-a="forceNo">Not yet</button></div></div>` : `<button class="btn" data-a="forceAsk" data-id="${g.id}">Book anyway (not everyone has answered)</button>`}${cancel("Cancel Gig Request")}`;
  } else if(g.stage === "Booked"){
    h += `<p>Booked${g.public !== "hide" ? " and on the website calendar" : ""}.</p><button class="btn primary" data-a="played" data-id="${g.id}">Mark gig completed</button>${cancel("Cancel Gig")}`;
  } else if(g.stage === "Played") h += `<p>Gig completed. Save the payment below when it comes in.</p>`;
  else if(g.stage === "Paid"){ const p = payState(g);
    h += p.allPaid ? `<p>Payment received and everyone’s paid.</p><button class="btn primary" data-a="finish" data-id="${g.id}">Close this gig</button>` : `<p>Payment received. Mark each person paid below as you pay them (${p.nPaid} of ${p.keys.length} so far).</p>`; }
  else if(g.stage === "Closed") h += `<p>Closed. Everyone’s paid.</p>`;
  else h += `<p>${stLabel(g.stage)}: ${esc(g.reason || "No reason given")}</p>`;
  return h + `</div></section>`;
}
function lineupBox(g, c){
  const admin = isAdmin();
  let h = `<section class="block"><h3>Lineup${g.stage === "Request" ? "" : `<span class="hint">${esc(c.text)}</span>`}</h3>`;
  if(g.stage === "Request") return h + `<div class="box"><span class="hint">Members haven’t been asked yet.</span></div></section>`;
  h += `<div class="box" style="gap:0">`;
  M().forEach(m => {
    const st = c.map[m.id], r = g.resp[m.id] || {}, bo = D.blockouts.find(b => b.pid === m.id && b.date === g.date);
    let txt = {A:"I’m Available", S:"Unavailable, sub confirmed", U:"I’m Unavailable", N:"No answer yet", off:"Not needed for this gig", C:"I’m Checking"}[st];
    if(r.note && ["U","S","C"].includes(st)) txt += `. “${esc(r.note)}”`;
    const ic = admin && (g.ical || {})[m.id] ? ` · 📅 ${{hold:"hold sent", booked:"invite sent", cancel:"cancel sent"}[g.ical[m.id]]}` : "";
    h += `<div class="lrow"><span class="flag ${st}">${esc(m.name[0])}</span><div><div class="l1"><span class="nm">${esc(m.name)}${m.id === UI.me ? " (you)" : ""}</span> <span class="roles">· ${esc(m.roles.join(", "))}</span></div><div class="st">${txt}${ic}</div>${bo && st !== "off" ? `<div class="warn">Blocked out: ${esc(bo.note || "no note")}</div>` : ""}${admin && ["Scheduling","Booked"].includes(g.stage) && g.needed[m.id] !== false ? `<div class="forthem"><span>Answer for ${esc(m.name)}:</span>${[["A","Available"],["C","Checking"],["U","Unavailable"]].map(([v, l]) => `<button data-a="ansFor" data-id="${g.id}" data-p="${m.id}" data-r="${v}" aria-pressed="${r.r === v}" ${r.r === v ? "disabled" : ""}>${l}</button>`).join("")}</div>${r.by && r.by !== m.id ? `<div class="hint">Entered by ${esc(member(r.by).name)}</div>` : ""}` : ""}${admin && (st === "U" || st === "S") ? subsBox(g, m) : ""}</div>`;
    h += admin ? `<div class="ctl">${["Scheduling","Booked"].includes(g.stage) ? `<label class="tog"><input type="checkbox" data-c="needed" data-id="${g.id}" data-p="${m.id}" ${g.needed[m.id] !== false ? "checked" : ""}>Needed</label>` : ""}${(st === "N" || st === "C") && g.stage === "Scheduling" && m.id !== UI.me ? `<button class="btn small" data-a="remind" data-id="${g.id}" data-p="${m.id}">Remind</button>` : ""}</div>` : `<span></span>`;
    h += `</div>`;
  });
  return h + `</div></section>`;
}
function subsBox(g, m){
  const assigned = g.subs[m.id] || [], covered = new Set(assigned.flatMap(s => sub(s.id).roles));
  let h = `<div class="subs">`;
  assigned.forEach(a => { const s = sub(a.id), roles = s.roles.filter(x => m.roles.includes(x));
    h += `<div class="subline"><div>${esc(s.name)} <span class="why">${a.status === "confirmed" ? "confirmed" : "asked"} for ${list(lower(roles))}</span></div><div class="row2">${a.status !== "confirmed" ? `<button class="btn small" data-a="subOk" data-id="${g.id}" data-p="${m.id}" data-s="${s.id}">Confirm</button>` : ""}<button class="btn small" data-a="subDel" data-id="${g.id}" data-p="${m.id}" data-s="${s.id}">Remove</button></div></div>`; });
  const open = m.roles.filter(x => !covered.has(x));
  if(open.length){ const sugg = (D.rank[m.id] || []).filter(sid => !assigned.some(a => a.id === sid)).map(sub).filter(s => s && s.roles.some(x => open.includes(x)));
    h += sugg.length ? `<div class="why">Still open: ${list(lower(open))}. Suggested, in rank order:</div>` + sugg.map(s => { const cv = open.filter(x => s.roles.includes(x)), lv = open.filter(x => !s.roles.includes(x)); return `<div class="subline"><div>${esc(s.name)}<br><span class="why">Covers ${list(lower(cv))}${lv.length ? `. Leaves ${list(lower(lv))} open.` : "."}</span></div><button class="btn small" data-a="subAsk" data-id="${g.id}" data-p="${m.id}" data-s="${s.id}">Ask</button></div>`; }).join("") : `<div class="why" style="color:var(--red)">No ranked sub covers ${list(lower(open))}.</div>`; }
  return h + `</div>`;
}
function gigInfoBox(g){
  if(UI.editing === g.id) return `<section class="block"><h3>Gig info <span class="hint">editing</span></h3><div class="box">${gigForm(true)}<div class="row2"><button class="btn primary" data-a="saveGig" data-id="${g.id}">Save</button><button class="btn" data-a="cancelEdit">Cancel</button></div>${UI.msg ? `<div class="err">${esc(UI.msg)}</div>` : ""}</div></section>`;
  const kv = [["Event",g.title],["Type",g.type],...(D.settings.sponsor ? [["Sponsor",g.sponsor || "—"]] : []),["Date",fmtLong(g.date)],["Venue",g.venue],["Address",g.address],["On-site contact",g.onsiteName],["On-site phone",g.onsitePhone],["Load In",fmtTime(g.loadIn)],["Doors",fmtTime(g.doors)],["Start",fmtTime(g.start)],["End",fmtTime(g.end)],["Load Out Done By",fmtTime(g.loadOut)],["Special requests",g.special],["Quoted fee",money(g.quotedFee)],["Agreed fee",g.fee ? money(g.fee) : "Not agreed yet"],["Deposit",g.deposit ? money(g.deposit) : "—"],["Found us through",g.source],["Next follow-up",g.followUp ? fmtS(g.followUp) : "—"]];
  return `<section class="block"><h3>Gig info <button class="btn small" data-a="editGig" data-id="${g.id}">Edit</button></h3><div class="box"><dl class="kv">${kv.map(([k,v]) => `<dt>${k}</dt><dd>${esc(v || "—")}</dd>`).join("")}</dl></div></section>`;
}
function soundBox(g){
  const snd = UI.editing === g.id ? (UI.form.sound || g.sound) : g.sound;
  let h = `<section class="block"><h3>Sound<span class="hint">${snd === "client" ? "They provide" : "We provide"}${sentOk(g, "docs") ? " · plot sent ✓" : ""}</span></h3><div class="box"><p class="hint">${snd === "client" ? "They provide sound and an engineer." : "We provide sound."} This follows Sound in Gig info.</p>`;
  const missNote = soundTo(g) ? "" : `<p class="hint" style="color:var(--red);font-weight:700">${soundMissing(g)} The stage plot and cue list buttons stay grey until then.</p>`;
  h += missNote;
  if(snd === "client"){
    h += `<div class="field">Venue sound contact<span class="hint" style="font-weight:500">The person running sound at the venue. Stage plot, input list and cue list go to them.</span></div><div class="three"><label class="field">Name<input class="inp" data-c="vs" data-k="name" data-id="${g.id}" value="${esc((g.venueSound || {}).name || "")}"></label><label class="field">Email<input class="inp" type="email" data-c="vs" data-k="email" data-id="${g.id}" value="${esc((g.venueSound || {}).email || "")}"></label><label class="field">Phone<input class="inp" type="tel" data-c="vs" data-k="phone" data-id="${g.id}" value="${esc((g.venueSound || {}).phone || "")}"></label></div>${doneLine(g, "docs")}${docPickers(g)}<button class="btn ${sentOk(g, "docs") ? "" : "primary"}" data-a="mailDocs" data-id="${g.id}" ${soundTo(g) ? "" : "disabled"}>Email stage plot and input list${sentOk(g, "docs") ? " again" : ""}</button>${docsWording(g)}`;
  } else {
    const hr = engHours(g);
    h += `<label class="field">Sound engineer<select data-c="engineer" data-id="${g.id}"><option value="">Choose from the pool…</option>${D.engineers.map(e => `<option value="${e.id}" ${g.engineer && g.engineer.id === e.id ? "selected" : ""}>${esc(e.name)}, ${money(e.rate)}</option>`).join("")}</select></label>`;
    if(hr) h += `<p class="hint">Needed ${fmtTime(hr.from)} to ${fmtTime(hr.to)} (${hr.hrs} hours): load-in, setup, sound check, gig and tear-down.</p>`;
    if(g.engineer){ const e = eng(g.engineer.id);
      h += `<div class="subline"><div><b>${esc(e.name)}</b> <span class="why">${g.engineer.status === "confirmed" ? "confirmed" : g.engineer.status === "declined" ? "declined" : "asked, waiting"}</span></div><div class="row2">${g.engineer.status !== "confirmed" ? `<button class="btn small" data-a="engStatus" data-id="${g.id}" data-t="confirmed">Mark confirmed</button>` : ""}${g.engineer.status !== "declined" ? `<button class="btn small" data-a="engStatus" data-id="${g.id}" data-t="declined">Declined</button>` : ""}</div></div>`; }
    h += `${doneLine(g, "docs")}${docPickers(g)}<button class="btn ${sentOk(g, "docs") ? "" : "primary"}" data-a="mailDocs" data-id="${g.id}" ${soundTo(g) ? "" : "disabled"}>Email ${soundTo(g) ? esc(soundTo(g).name) : "the engineer"} the stage plot and input list${sentOk(g, "docs") ? " again" : ""}</button>${docsWording(g)}`;
  }
  h += `<div class="step" style="border-top:1px solid var(--line);padding-top:10px"><h4>Cue list</h4><p class="hint">Each song with lead, background, solos and notes, from this gig’s set list.</p>${doneLine(g, "cues")}${g.setlist && g.setlist.sets.some(x => x.length) ? `<button class="btn ${sentOk(g, "cues") ? "" : "primary"}" data-a="mailList" data-id="${g.id}" ${soundTo(g) ? "" : "disabled"}>Email cue list to ${soundTo(g) ? esc(soundTo(g).name) : "the sound engineer"}${sentOk(g, "cues") ? " again" : ""}</button>` : `<p class="hint">Build this gig’s set list first.</p>`}</div>`;
  return h + `</div></section>`;
}
