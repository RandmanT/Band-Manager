function conflictBox(date, exceptId){
  if(!date) return "";
  const bl = blocksOn(date), gs = gigsOn(date, exceptId);
  if(!bl.length && !gs.length) return `<div class="warnbox ok">${fmtLong(date)}: no blockouts or other gigs. Everyone’s open.</div>`;
  return `<div class="warnbox bad">${fmtLong(date)}:<br>${gs.map(g => `${g.stage === "Booked" ? "Already booked" : g.stage === "Scheduling" ? "Already scheduling" : "Another request"}: ${esc(g.title)}`).join("<br>")}${gs.length && bl.length ? "<br>" : ""}${bl.map(b => `${esc(b.name)} blocked out${b.note ? " (" + esc(b.note) + ")" : ""}`).join("<br>")}</div>`;
}
const homeBtn = `<button class="btn small" data-a="view" data-v="home">‹ Home</button>`;

/* ---------- views ---------- */
function band(cls, title, sub, body, right = "", count = 0){
  const k = "home:" + title;
  return `<details class="band ${cls}" data-k="${esc(k)}" ${isOpen(k, true) ? "open" : ""}><summary><div class="wrap"><div class="bhead"><h2 class="bh">${title}${count ? ` <span class="bcount">${count}</span>` : ""}</h2></div></div></summary><div class="wrap">${right ? `<div class="bright">${right}</div>` : ""}${sub ? `<p class="bs">${sub}</p>` : ""}<div class="cards">${body}</div></div></details>`;
}
function viewHome(){
  const admin = isAdmin();
  const upcoming = D.gigs.filter(g => g.date >= TODAY && (admin || g.needed[UI.me] !== false)).sort((a,b) => a.date.localeCompare(b.date));
  const booked = upcoming.filter(g => g.stage === "Booked"), sched = upcoming.filter(g => g.stage === "Scheduling");
  const needG = sched.filter(needsMyAnswer), holds = sched.filter(g => !needsMyAnswer(g));
  const rehOpen = D.rehearsals.filter(r => !r.chosen), needR = rehOpen.filter(rehNeedsMe), rehAnswered = rehOpen.filter(r => !rehNeedsMe(r));
  const rehBooked = D.rehearsals.filter(r => r.chosen && r.chosen.date >= TODAY).sort((a,b) => a.chosen.date.localeCompare(b.chosen.date));
  const n = needG.length + needR.length;
  const empty = t => `<div class="empty">${t}</div>`;
  let h = `<div class="greet">Ahoy, ${esc(me().name)}!</div>`;
  if(admin){ const cf = bookedConflicts();
    if(cf.length) h += band("b-red", "Needs attention now", "A member blocked out a booked gig. Find a sub or change the lineup.", cf.map(x => `<button class="alert" style="background:#7a0f0f;font-size:17px" data-a="open" data-id="${x.g.id}" data-f="Lineup">⚠ ${esc(x.m.name)} blocked out ${esc(x.g.title)} →<small>Booked for ${fmtD(x.g.date)} · ${esc(x.note || "No note")}</small></button>`).join(""), "", cf.length); }
  if(n){
    let body = needG.map(g => gigCard(g)).join("");
    if(needR.length) body += `<button class="alert" style="background:#6900B2" data-a="jump" data-k="home:Rehearsals" data-t="reh-${needR[0].id}">${needR.length === 1 ? "A rehearsal poll needs" : needR.length + " rehearsal polls need"} your answer ↓<small>Answer it in Rehearsals, below Booked gigs.</small></button>`;
    h += band("b-red", "Your answer needed", `${n === 1 ? "1 thing needs" : n + " things need"} your answer. One tap each.`, body, "", n);
  } else h += band("b-sea", "All caught up", "Nothing needs your answer right now.", "");
  if(admin){
    const todo = [];
    /* each reminder can be dismissed with ✕; dismissals are shared by both admins (follow-ups belong to one admin) */
    const off = (g, k) => !!(g.todoOff || {})[k];
    const item = (g, k, html) => { if(!off(g, k)) todo.push(`<div class="todo">${html}<button class="dis" data-a="todoDis" data-id="${g.id}" data-k="${k}" aria-label="Dismiss this reminder" title="Dismiss">✕</button></div>`); };
    D.gigs.filter(g => g.stage === "Played").sort((a,b) => a.date.localeCompare(b.date)).forEach(g => { const p = payState(g);
      if(!p.recv) item(g, "pay", `<button class="alert" data-a="open" data-id="${g.id}" data-f="Close Out">Payment pending: ${esc(g.title)} →<small>Gig completed ${fmtS(g.date)} · ${money(g.fee)} not received yet</small></button>`);
    });
    D.gigs.filter(g => g.stage === "Paid").forEach(g => { const p = payState(g);
      if(p.allPaid) item(g, "close", `<button class="alert" style="background:#191970" data-a="open" data-id="${g.id}" data-f="Next step">Ready to close: ${esc(g.title)} →<small>Everyone’s paid</small></button>`);
      else item(g, "payouts", `<button class="alert" style="background:#6900B2" data-a="open" data-id="${g.id}" data-f="Close Out">Payouts to record: ${esc(g.title)} →<small>${p.nPaid} of ${p.keys.length} paid so far</small></button>`);
    });
    const weekOut = addDays(TODAY, 7);
    D.gigs.filter(g => g.stage === "Booked" && g.date >= TODAY && g.date <= weekOut && !slDone(g)).sort((a,b) => a.date.localeCompare(b.date)).forEach(g => item(g, "setlist", `<button class="alert" style="background:#B22222" data-a="open" data-id="${g.id}" data-f="Set list">No set list yet: ${esc(g.title)} →<small>${fmtD(g.date)} · ${countdown(g.date, "gig")}. Pick a standard set list or build one.</small></button>`));
    D.gigs.filter(g => g.stage === "Request").sort((a,b) => a.date.localeCompare(b.date)).forEach(g => item(g, "send", `<button class="alert" style="background:#191970" data-a="open" data-id="${g.id}" data-f="Next step">Not sent to the band yet: ${esc(g.title)} →<small>${fmtD(g.date)}${g.followUp ? ` · follow up ${dueWord(g.followUp)}` : ""}</small></button>`));
    D.gigs.filter(g => g.stage !== "Request" && g.followUpBy === UI.me && g.followUp && g.followUp <= TODAY && ["Request","Scheduling","Booked"].includes(g.stage)).forEach(g => item(g, "follow", `<button class="alert" style="background:#191970" data-a="open" data-id="${g.id}" data-f="Booking contact">Follow up ${g.followUp < TODAY ? "(overdue)" : "today"}: ${esc(g.title)} →<small>${esc(g.req.name)} · prefers ${esc((g.req.pref || "").toLowerCase())}</small></button>`));
    if(todo.length) h += band("b-gold", "Admin to-do", "Admin only. Tap ✕ to dismiss a reminder.", todo.join(""), "", todo.length);
  }
  h += band("b-navy", "Booked gigs", booked.length ? "Confirmed. Tap a gig for times, map and details." : "", booked.length ? booked.map(g => gigCard(g, {noMine:true})).join("") : empty("Nothing booked yet."), "", booked.length);
  const rehBody = needR.map(rehPollCard).join("") + rehBooked.map(rehBookedCard).join("");
  h += band("b-purple", "Rehearsals", needR.length ? "Answer each date: Yes, Checking or No." : "", rehBody || empty("No rehearsals scheduled."), admin ? `<button class="btn gold small" data-a="newReh">+ New rehearsal</button>` : "", rehBooked.length + needR.length);
  h += band("b-indigo", "Potential Gigs - Not Booked", holds.length ? (admin ? "Waiting on answers or to be booked." : "You’ve answered. Waiting for Phil to book these.") : "", holds.length ? holds.map(g => gigCard(g)).join("") : empty("Nothing waiting right now."), "", holds.length);
  return h;
}
const rehBookedCard = r => `<div class="card" style="padding:0"><div class="gig" style="cursor:default"><div class="sbar s-Rehearsal"><b class="disp" style="font-weight:400">Rehearsal</b><span>${countdown(r.chosen.date, "rehearsal") || "Date chosen"}</span></div>${dateBlock(r.chosen.date)}<div><div class="gt">${esc(r.title)}</div><div class="gv">${esc(r.location)} · ${fmtTime(r.chosen.time)}</div>${r.note ? `<div class="gv">${esc(r.note)}</div>` : ""}</div></div>${r.calSent ? `<div style="padding:0 14px 12px"><button class="btn small" data-a="icsGetR" data-id="${r.id}">Download Calendar Invite</button></div>` : ""}</div>`;
function bookedConflicts(){
  return D.gigs.filter(g => g.stage === "Booked" && g.date >= TODAY).flatMap(g => { const c = coverage(g);
    return M().filter(m => g.needed[m.id] !== false && c.map[m.id] !== "S").map(m => ({g, m, b:D.blockouts.find(b => b.pid === m.id && b.date === g.date)})).filter(x => x.b).map(x => ({g:x.g, m:x.m, note:x.b.note})); });
}
function rehPollCard(r){
  const due = rehDue(r), v = r.votes[UI.me] || {}, needMe = rehNeedsMe(r);
  return `<div class="card${needMe ? " due" : ""}" id="reh-${r.id}" style="padding:0"><div class="gig" style="cursor:default;grid-template-columns:1fr"><div class="sbar s-Rehearsal"><b class="disp" style="font-weight:400">Rehearsal poll</b><span>Answers due ${dueWord(due)}</span></div><div><div class="gt">${esc(r.title)}</div><div class="gv">${esc(r.location)}</div>${r.note ? `<div class="preview" style="margin-top:8px">${esc(r.note)}</div>` : ""}${needMe ? `<span class="duepill${due > TODAY ? " soon" : ""}">Answer due ${dueWord(due)}</span>` : ""}${r.options.length > rehOpenOpts(r).length ? `<p class="hint" style="margin-top:6px">Dates you’ve answered are on your Blockouts calendar. Change them there.</p>` : ""}
  ${rehOpenOpts(r).map(o => { const yes = Object.values(r.votes).filter(x => x[o.date] === "Y").length; return `<div class="opt"><div class="ol">${fmtD(o.date)}, ${fmtTime(o.time)}</div><div class="oc">${yes} of ${M().length} can make it</div><div class="yn"><button class="y" data-a="vote" data-id="${r.id}" data-d="${o.date}" data-v="Y" aria-pressed="${v[o.date] === "Y"}">Yes</button><button class="c" data-a="vote" data-id="${r.id}" data-d="${o.date}" data-v="C" aria-pressed="${v[o.date] === "C"}">Checking</button><button class="n" data-a="vote" data-id="${r.id}" data-d="${o.date}" data-v="N" aria-pressed="${v[o.date] === "N"}">No</button></div></div>`; }).join("")}</div></div></div>`;
}

function viewRequests(){
  const groups = {Potential:[], Booked:[], Played:[], Paid:[], Closed:[], Cancelled:[]};
  D.gigs.forEach(g => (groups[["Request","Scheduling"].includes(g.stage) ? "Potential" : g.stage] || groups.Cancelled).push(g));
  if(!groups[UI.filter]) UI.filter = "Potential";
  const label = k => k === "Potential" ? "Potential Gigs" : k === "Cancelled" ? "Cancelled" : stLabel(k);
  let h = `<div class="vh"><h2>Gig Requests</h2><button class="btn gold small" data-a="newReq">+ Add a gig</button></div>`;
  h += `<div class="seg">${Object.keys(groups).map(k => `<button data-a="filter" data-f="${k}" aria-pressed="${UI.filter === k}">${label(k)} - ${groups[k].length}</button>`).join("")}</div>`;
  const items = groups[UI.filter].slice().sort((a,b) => { const ua = a.stage === "Request", ub = b.stage === "Request"; if(ua !== ub) return ua ? -1 : 1; const la = a.followUp && a.followUp < TODAY, lb = b.followUp && b.followUp < TODAY; return la !== lb ? (la ? -1 : 1) : a.date.localeCompare(b.date); });
  h += items.length ? items.map(g => gigCard(g, {req:true, noMine:true})).join("") : `<div class="empty">Nothing in ${label(UI.filter).toLowerCase()} right now.</div>`;
  return h;
}

function viewBlockouts(){
  const mine = D.blockouts.filter(b => b.pid === UI.me && b.date >= TODAY).sort((a,b) => a.date.localeCompare(b.date));
  let h = `<div class="vh"><h2>Blockout days</h2>${homeBtn}</div><p class="onbg">Tap the days you can’t play, add a note if you like, and save. Tap one of your red days to remove it.</p>`;
  h += calendar(UI.calBo, "bo");
  const polls = D.rehearsals.filter(r => !r.chosen && r.options.some(o => o.date >= TODAY));
  if(polls.length) h += polls.map(r => `<div class="card" style="margin-top:10px"><div class="gt">Rehearsal dates: ${esc(r.title)}</div><p class="hint">Your answers. Tap to change.</p>${r.options.map(o => { const v = (r.votes[UI.me] || {})[o.date]; return `<div class="opt"><div class="ol">${fmtD(o.date)}, ${fmtTime(o.time)}</div><div class="yn"><button class="y" data-a="vote" data-id="${r.id}" data-d="${o.date}" data-v="Y" aria-pressed="${v === "Y"}">Yes</button><button class="c" data-a="vote" data-id="${r.id}" data-d="${o.date}" data-v="C" aria-pressed="${v === "C"}">Checking</button><button class="n" data-a="vote" data-id="${r.id}" data-d="${o.date}" data-v="N" aria-pressed="${v === "N"}">No</button></div></div>`; }).join("")}</div>`).join("");
  if(UI.boView){
    const b = D.blockouts.find(x => x.pid === UI.me && x.date === UI.boView);
    h += `<div class="card" style="margin-top:10px"><div class="gt">${fmtLong(UI.boView)}</div><div class="gv">${b && b.note ? esc(b.note) : "No note"}</div><div class="row2" style="margin-top:10px"><button class="btn danger" data-a="boDel" data-d="${UI.boView}">Remove this blockout</button><button class="btn" data-a="boCancel">Keep it</button></div></div>`;
  }
  if(UI.sel.length){
    h += `<div class="card form" style="margin-top:10px"><div class="gt">${UI.sel.length} day${UI.sel.length > 1 ? "s" : ""} selected</div><div class="gv">${UI.sel.slice().sort().map(fmtS).join("; ")}</div><label class="field">Note (optional)<input type="text" data-f="boNote" value="${esc(UI.form.boNote || "")}" placeholder="e.g. Family vacation"></label><div class="row2"><button class="btn primary" data-a="boSave">Block out ${UI.sel.length === 1 ? "this day" : "these days"}</button><button class="btn" data-a="boClear">Clear</button></div></div>`;
  }
  h += `<div class="sec">Your upcoming blockouts</div>`;
  if(!mine.length) h += `<div class="empty">None yet.</div>`;
  else { const groups = []; mine.forEach(b => { const last = groups[groups.length-1]; if(last && addDays(last.to,1) === b.date && last.note === b.note) last.to = b.date; else groups.push({from:b.date,to:b.date,note:b.note}); });
    h += `<div class="card">${groups.map(g => `<div class="optrow"><div><div class="ol">${fmtS(g.from)}${g.to !== g.from ? " to " + fmtS(g.to) : ""}</div><div class="oc">${esc(g.note || "No note")}</div></div></div>`).join("")}</div>`; }
  if(isAdmin()){
    const others = D.blockouts.filter(b => b.pid !== UI.me && b.date >= TODAY).sort((a,b) => a.date.localeCompare(b.date));
    h += `<div class="sec">Band blockouts <span class="n">admins see everyone’s</span></div><div class="card">${others.length ? others.map(b => `<div class="optrow"><div><div class="ol">${fmtD(b.date)}: ${esc(member(b.pid)?.name)}</div><div class="oc">${esc(b.note || "No note")}</div></div></div>`).join("") : `<div class="gv">None.</div>`}</div>`;
  }
  return h;
}

/* ---------- music ---------- */
const setDur = ids => ids.reduce((a,id) => a + (song(id)?.dur || 0), 0);
const names = ids => ids.map(id => member(id)?.name).filter(Boolean);
const slGigs = () => D.gigs.filter(g => ["Scheduling","Booked"].includes(g.stage) && g.date >= TODAY && (isAdmin() || g.needed[UI.me] !== false)).sort((a,b) => a.date.localeCompare(b.date));
function curSL(){
  if(UI.sheet && UI.sheet.type === "gig"){ const g = gig(UI.sheet.id); return g ? {g, sl:g.setlist} : {}; }
  let t = UI.slSel && UI.slSel.startsWith("t:") ? D.templates.find(x => x.id === UI.slSel.slice(2)) : null;
  if(!t) t = D.templates[0];
  return t ? {t, sl:t} : {};
}
function slNorm(sl){
  if(!sl) return sl;
  if(!sl.bonus) sl.bonus = [];
  if(sl.brk == null) sl.brk = (sl.breaks && sl.breaks[0] != null) ? sl.breaks[0] : 15;
  sl.breaks = sl.sets.slice(1).map((_, i) => (sl.breaks && sl.breaks[i] != null) ? sl.breaks[i] : sl.brk);
  return sl;
}
function slTarget(g, sl){
  const st = g ? toMin(g.start) : null, en = g ? toMin(g.end) : null;
  let total, from = "";
  if(st != null && en != null){ total = (en > st ? en : en + 1440) - st; from = "gig"; }
  else total = Number(sl.showMin) || 180;
  const n = sl.sets.length, brk = Number(sl.brk) || 0;
  return {total, from, per:n ? Math.max(0, Math.round((total - brk * (n - 1)) / n * 60)) : 0};
}
function songRow(id, i, si, len, edit){
  const s = song(id); if(!s) return "";
  return `<div class="song"><span class="n">${i + 1}</span><div><div>${esc(s.title)} ${s.status === "pulled" ? `<span class="pulled">Pulled</span>` : ""}</div><div class="sa">${esc(s.artist)} · ${mmss(s.dur)}</div></div>${edit ? `<div class="mv"><button data-a="mv" data-s="${si}" data-i="${i}" data-d="-1" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button><button data-a="mv" data-s="${si}" data-i="${i}" data-d="1" aria-label="Move down" ${i === len - 1 ? "disabled" : ""}>↓</button><button data-a="rmSong" data-s="${si}" data-i="${i}" aria-label="Remove">✕</button></div>` : `<span></span>`}</div>`;
}
function setlistView(g, t, sl){
  const admin = isAdmin();
  if(!sl){
    if(!g) return "";
    if(!admin) return `<p class="hint">Phil haven’t set the list for this gig yet.</p>`;
    return `<p class="hint">No set list yet. Start from a standard set list, or build one from scratch.</p><div class="row2" style="align-items:end;margin-top:6px"><label class="field" style="flex:1 1 200px">Standard set list<select class="inp" data-f="importTpl">${D.templates.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select></label><button class="btn primary" data-a="importSL">Use this one</button></div><div style="margin-top:8px"><button class="btn" data-a="slNew">Build from scratch</button></div>`;
  }
  slNorm(sl);
  const build = admin && UI.builder, T = slTarget(g, sl);
  let h = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px"><span class="hint" style="font-weight:700">${slSummary(sl)}${sl.bonus.length ? ` · ${sl.bonus.length} bonus` : ""}</span>${admin ? `<button class="btn ${build ? "primary" : ""}" data-a="builder">${build ? "Done building" : "Set List Builder"}</button>` : ""}</div>`;
  if(g && !build && (!admin || UI.setTab !== "cues")) h += `${doneLine(g, "setlist")}<div class="row2" style="margin:6px 0 10px"><button class="btn ${admin && !(g.done || {}).setlist ? "primary" : ""}" data-a="slShare">Email set list${(g.done || {}).setlist ? " again" : ""}</button><button class="btn" data-a="slPdf">Download PDF</button></div>`;
  if(build && g) h += `<details class="close"><summary>Replace with a standard set list…</summary><select class="inp" data-f="importTpl">${D.templates.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select><button class="btn" data-a="importSL">Replace this gig’s set list</button></details><details class="close"><summary>Save this as a standard set list…</summary><input class="inp" data-f="tplName" placeholder="e.g. Wedding 3-set" value="${esc(UI.form.tplName || "")}"><button class="btn" data-a="saveTpl">Save as standard</button></details>`;
  if(build && t) h += `<label class="field" style="margin-bottom:8px">Name of this standard set list<input class="inp" data-c="tplRename" value="${esc(t.name)}" placeholder="e.g. Wedding 3-set"></label><details class="close"><summary>Delete this standard set list…</summary><button class="btn" data-a="delTpl">Delete “${esc(t.name)}”</button></details>`;
  if(build) h += builderPanel(g, sl, T);
  if(admin && !build) h += `<div class="seg"><button data-a="setTab" data-t="sets" aria-pressed="${UI.setTab !== "cues"}">Set list</button><button data-a="setTab" data-t="cues" aria-pressed="${UI.setTab === "cues"}">Cue list</button></div>`;
  const tab = admin && !build && UI.setTab === "cues" ? "cues" : "sets";
  const block = (title, ids, si, over, sum) => `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:8px"><div class="gt disp" style="font-weight:400">${title}</div><div class="setsum">${sum}</div></div>${over}${ids.length ? (tab === "sets" ? ids.map((id, i) => songRow(id, i, si, ids.length, build)).join("") : ids.map(cueRow).join("")) : `<p class="hint">No songs yet.${build ? " Add some above." : ""}</p>`}</div>`;
  sl.sets.forEach((set, si) => {
    const d = setDur(set), over = admin && T.per && d > T.per ? `<div class="over">⚠ ${mmss(d - T.per)} over the ${mmss(T.per)} set length. You can still save it.</div>` : "";
    h += block(`Set ${si + 1}`, set, si, over, `${set.length} songs · ${mmss(d)}${build ? ` of ${mmss(T.per)}` : ""}`);
    if(si < sl.sets.length - 1) h += `<div class="brk">Break: ${sl.breaks[si] ?? sl.brk} min</div>`;
  });
  if(sl.bonus.length || build) h += block("Bonus songs", sl.bonus, "b", `<p class="hint" style="margin-bottom:4px">Added during the gig only if it needs more time.</p>`, `${sl.bonus.length} songs · ${mmss(setDur(sl.bonus))}`);

  if(tab === "cues") h += `<p class="hint" style="margin-top:6px">Lead, background, solos and notes come from the Song library.</p>${g && !soundTo(g) ? `<p class="hint" style="color:var(--red);font-weight:700">${soundMissing(g)} (in the Sound section)</p>` : ""}${g ? `${doneLine(g, "cues")}<div class="row2" style="margin-top:8px"><button class="btn ${sentOk(g, "cues") ? "" : "primary"}" data-a="mailList" ${soundTo(g) ? "" : "disabled"}>Email cue list to ${soundTo(g) ? esc(soundTo(g).name) : "the sound engineer"}${sentOk(g, "cues") ? " again" : ""}</button></div>` : ""}`;
  return h;
}
function cueRow(id, i){
  const s = song(id); if(!s) return "";
  const part = (l, v) => `<span><b>${l}:</b> ${v ? esc(v) : "—"}</span>`;
  return `<div class="cue"><div class="cue1"><span class="n" style="min-width:18px;text-align:right;color:var(--muted);font-weight:700;font-size:12px">${i + 1}</span><b>${esc(s.title)}</b></div><div class="cue2">${[part("Lead", names(s.lead).join(", ")), part("Background", names(s.backing).join(", ")), part("Solos", s.instr.join(", ")), s.notes ? part("Notes", s.notes) : ""].filter(Boolean).join(" · ")}</div></div>`;
}
function viewMusic(){
  const admin = isAdmin();
  if(!admin && UI.music === "files") UI.music = "setlists";
  let h = `<div class="vh"><h2>Music</h2>${homeBtn}</div>`;
  h += `<div class="seg"><button data-a="music" data-t="setlists" aria-pressed="${UI.music === "setlists"}">Set lists</button><button data-a="music" data-t="songs" aria-pressed="${UI.music === "songs"}">Song library</button>${admin ? `<button data-a="music" data-t="files" aria-pressed="${UI.music === "files"}">Stage plots & input lists</button>` : ""}</div>`;
  if(UI.music === "songs") return h + songLibrary(admin);
  if(UI.music === "files") return h + filesPage();
  const ups = slGigs();
  h += `<div class="sec">Upcoming gigs</div><p class="onbg">Each gig’s set list lives on the gig. Tap one to see${admin ? " or build" : ""} it.</p><div class="card">${ups.length ? ups.map(x => `<div class="optrow" data-a="open" data-id="${x.id}" data-f="Set list" role="button" tabindex="0" style="cursor:pointer"><div><div class="ol">${esc(x.title)}</div><div class="oc">${fmtD(x.date)} · ${x.setlist ? slSummary(x.setlist) : "No set list yet"}</div></div><span>›</span></div>`).join("") : `<p class="hint">No upcoming gigs.</p>`}</div>`;
  if(admin){
    const {t, sl} = curSL();
    h += `<div class="sec">Standard set lists</div><p class="onbg">Starting points you can copy into any gig.</p><div class="card"><div class="row2" style="align-items:end;margin-bottom:10px"><label class="field" style="flex:1 1 220px">Standard set list<select class="inp" data-c="tplPick">${D.templates.map(x => `<option value="${x.id}" ${t && t.id === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label><button class="btn" data-a="tplNew">+ New</button></div>${t ? setlistView(null, t, sl) : `<p class="hint">None yet.</p>`}</div>`;
  }
  return h;
}
function builderPanel(g, sl, T){
  const used = new Set([...sl.sets.flat(), ...sl.bonus]);
  const av = D.songs.filter(s => s.status === "active" && !used.has(s.id)).sort(UI.pickSort === "len" ? (a,b) => a.dur - b.dur || a.title.localeCompare(b.title) : (a,b) => a.title.localeCompare(b.title));
  UI.pick = UI.pick.filter(id => !used.has(id) && song(id));
  if(UI.pickTo !== "b" && +UI.pickTo >= sl.sets.length) UI.pickTo = 0;
  const selDur = UI.pick.reduce((a,id) => a + song(id).dur, 0), to = UI.pickTo === "b" ? "Bonus songs" : `Set ${+UI.pickTo + 1}`;
  const nb = sl.sets.length - 1, music = T.total - nb * (Number(sl.brk) || 0);
  let h = `<div class="card"><div class="gt disp" style="font-weight:400">1. Plan the gig</div>
   <div class="plan" style="margin-top:10px">${T.from === "gig" ? `<div class="field gl">Gig length<div class="inp" style="display:flex;align-items:center">${T.total} min</div></div>` : `<label class="field gl">Gig length (minutes)<input class="inp" type="number" min="15" inputmode="numeric" data-c="slShow" value="${T.total}"></label>`}
   <div class="field">Sets<div class="stepper"><button class="btn icon" data-a="nSets" data-d="-1" ${sl.sets.length <= 1 ? "disabled" : ""} aria-label="Fewer sets">−</button><b>${sl.sets.length}</b><button class="btn icon" data-a="nSets" data-d="1" ${sl.sets.length >= 6 ? "disabled" : ""} aria-label="More sets">+</button></div></div>
   <label class="field">Each break (minutes)<input class="inp" type="number" min="0" inputmode="numeric" data-c="slBrk" value="${sl.brk}"></label></div>
   ${T.from === "gig" ? `<p class="hint" style="margin-top:6px">Gig length comes from the gig’s times: ${fmtTime(g.start)} to ${fmtTime(g.end)}.</p>` : ""}
   <div class="warnbox ok" style="margin-top:8px;color:var(--ink);border-color:var(--line)">Aim for <b>${mmss(T.per)}</b> of songs in each set.<br><span class="hint">${T.total} min gig − ${nb} break${nb === 1 ? "" : "s"} × ${sl.brk} min = ${music} min of music, ÷ ${sl.sets.length} set${sl.sets.length > 1 ? "s" : ""}</span></div></div>`;
  h += `<div class="card"><div class="gt disp" style="font-weight:400">2. Add songs</div><p class="hint">Tap songs in the order you want them, then add them all at once. The set’s time updates as you tap.</p>
   <div class="field" style="margin-top:8px">Add to<div class="chips">${sl.sets.map((x, i) => `${(() => { const on = String(UI.pickTo) === String(i), d = setDur(x) + (on ? selDur : 0); return `<button class="chip${T.per && d > T.per ? " ovr" : ""}" data-a="pickTo" data-t="${i}" aria-pressed="${on}">Set ${i + 1} · ${mmss(d)} / ${mmss(T.per)}</button>`; })()}`).join("")}<button class="chip" data-a="pickTo" data-t="b" aria-pressed="${UI.pickTo === "b"}">Bonus · ${mmss(setDur(sl.bonus) + (UI.pickTo === "b" ? selDur : 0))}</button></div></div>
   <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:8px;flex-wrap:wrap"><span class="hint" style="font-weight:700">${av.length} songs not used yet</span><div class="chips"><button class="chip" data-a="pickSort" data-t="title" aria-pressed="${UI.pickSort === "title"}">A to Z</button><button class="chip" data-a="pickSort" data-t="len" aria-pressed="${UI.pickSort === "len"}">By length</button></div></div>
   <div class="pick" id="pickList">${av.length ? av.map(s => { const n = UI.pick.indexOf(s.id); return `<button data-a="pickSong" data-s="${s.id}" aria-pressed="${n >= 0}"><span class="num">${n >= 0 ? n + 1 : ""}</span><span class="one">${esc(s.title)} <span class="sa">· ${esc(s.artist)}</span></span><span class="len">${mmss(s.dur)}</span></button>`; }).join("") : `<div class="hint" style="padding:12px">Every active song is already in this set list.</div>`}</div>
   <div class="row2 addbar"><button class="btn primary" data-a="pickAdd" ${UI.pick.length ? "" : "disabled"}>${UI.pick.length ? `Add ${UI.pick.length} song${UI.pick.length > 1 ? "s" : ""} to ${to} (+${mmss(selDur)})` : `Pick songs to add to ${to}`}</button>${UI.pick.length ? `<button class="btn" data-a="pickClear">Clear</button>` : ""}</div></div>`;
  return h;
}
function songLibrary(admin){
  const srt = {title:(a,b) => a.title.localeCompare(b.title), artist:(a,b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title), len:(a,b) => a.dur - b.dur || a.title.localeCompare(b.title)}[UI.songSort];
  const sorted = D.songs.slice().sort(srt);
  const act = sorted.filter(s => s.status === "active"), pul = sorted.filter(s => s.status === "pulled");
  const est = D.songs.filter(s => s.lenOk === false).length;
  let h = `<p class="onbg">${act.length} active songs, ${pul.length} pulled.${admin ? " Tap a song to edit." : ""}</p>`;
  h += `<div class="seg" style="background:#00000033"><button data-a="songSort" data-t="title" aria-pressed="${UI.songSort === "title"}">Sort by title</button><button data-a="songSort" data-t="artist" aria-pressed="${UI.songSort === "artist"}">Artist</button><button data-a="songSort" data-t="len" aria-pressed="${UI.songSort === "len"}">Length</button></div>`;
  if(admin && est) h += `<p class="onbg"><span class="chk">Check</span> ${est} lengths are estimates that haven’t been looked up yet.</p>`;
  if(admin) h += `<div class="row2" style="margin-bottom:10px"><button class="btn gold" data-a="editSong" data-id="new">+ Add a song</button></div>`;
  const row = s => `<div class="song" ${admin ? `data-a="editSong" data-id="${s.id}" role="button" tabindex="0" style="cursor:pointer"` : ""}><span class="n">♪</span><div><div>${esc(s.title)} ${s.status === "pulled" ? `<span class="pulled">Pulled${s.pulledNote ? ": " + esc(s.pulledNote) : ""}</span>` : ""}</div><div class="sa">${esc(s.artist)}</div></div><span style="font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap">${mmss(s.dur)}${admin && s.lenOk === false ? `<span class="chk">Check</span>` : ""}</span></div>`;
  h += `<div class="card">${act.map(row).join("")}</div>`;
  if(pul.length) h += `<div class="sec">Pulled from gigs</div><div class="card">${pul.map(row).join("")}</div>`;
  return h;
}
