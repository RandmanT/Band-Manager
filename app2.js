function openCal(m){
  const g = m.gid ? gig(m.gid) : null, r = m.rid ? D.rehearsals.find(x => x.id === m.rid) : null;
  if(!m.kind || (!g && !r)) return;
  const title = g ? g.title : r.title, date = g ? g.date : r.chosen.date, kind = m.kind;
  const tag = {hold:"HOLD", booked:g ? "BOOKED" : "REHEARSAL", cancel:"CANCELLED"}[kind];
  UI.modal = {type:"cal", kind, ics:g ? gigIcs(g, kind) : rehIcs(r),
    fname:`Yacht-A-Rock ${tag} - ${title}.ics`.replace(/[\\/:*?"<>|]/g, ""),
    subj:{hold:`Hold the date: ${title}, ${fmtS(date)}`, booked:`${g ? "Booked" : "Rehearsal set"}: ${title}, ${fmtS(date)}`, cancel:`Cancelled for you: ${title}, ${fmtS(date)}`}[kind],
    body:{hold:"Thanks for answering. Here’s a tentative hold for your calendar. When Phil books the gig, you’ll get an updated invite that changes it to confirmed.", booked:g ? "It’s official. Open the attached file to put it on your calendar. If you added the hold, this replaces it." : "The rehearsal date is set. Open the attached file to put it on your calendar.", cancel:"You’re no longer on this one, so this cancels the hold on your calendar."}[kind]};
  render(true);
}
function calModal(m){
  return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="calhd"><div class="box">
   <div class="hint" style="font-weight:700" id="calhd">${calLive() ? "Your invite comes from the band’s Google Calendar. This is a copy you can download." : "Email sent to you (simulated)"}</div>
   <dl class="kv"><dt>To</dt><dd>${esc(me().email)}</dd><dt>Subject</dt><dd>${esc(m.subj)}</dd></dl>
   <p>${esc(m.body)}</p>
   <div class="attach"><span class="ic">ICS</span><div><div class="ol">${esc(m.fname)}</div><div class="oc">Calendar file · ${{hold:"tentative", booked:"confirmed", cancel:"cancellation"}[m.kind]}</div></div></div>
   <details class="close"><summary>What’s inside the calendar file</summary><pre class="ics">${esc(m.ics)}</pre></details>
   <div class="row2"><button class="btn" data-a="icsDl">Download .ics</button><button class="btn primary" data-a="modalClose">Close</button></div></div></div>`;
}
function icsDownload(){
  const m = UI.modal; if(!m || !m.ics) return;
  try{ const url = URL.createObjectURL(new Blob([m.ics], {type:"text/calendar"})); const a = document.createElement("a"); a.href = url; a.download = m.fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); }catch(e){}
  toast("If nothing downloaded, the test viewer blocked it. Email is the main way it’s delivered.");
}
function calLine(g){
  const k = (g.ical || {})[UI.me]; if(!k) return "";
  const at = (g.icalAt || {})[UI.me];
  return `<div class="calst ${k}"><span>${{hold:"Tentative hold", booked:"Confirmed invite", cancel:"Calendar cancellation"}[k]} emailed to you${at ? " " + fmtS(at) : ""}</span><button class="btn small" data-a="icsGet" data-id="${g.id}">Download Calendar Invite</button></div>`;
}
const dlP = (window.claude && typeof window.claude.use === "function") ? window.claude.use("downloads").catch(() => null) : Promise.resolve(null);

/* ---------- logic ---------- */
function coverage(g){
  const map = {}, gap = []; let pending = 0;
  M().forEach(m => {
    if(g.needed[m.id] === false){ map[m.id] = "off"; return; }
    const r = (g.resp[m.id] || {}).r;
    if(r === "A"){ map[m.id] = "A"; return; }
    if(r === "U"){
      const conf = (g.subs[m.id] || []).filter(s => s.status === "confirmed");
      const covered = new Set(conf.flatMap(s => sub(s.id).roles));
      const missing = m.roles.filter(x => !covered.has(x));
      if(missing.length){ map[m.id] = "U"; gap.push({m, missing}); } else map[m.id] = "S";
      return;
    }
    map[m.id] = r === "C" ? "C" : "N"; pending++;
  });
  const status = gap.length ? "Gap" : pending ? "Pending" : "Covered";
  let text = status === "Covered" ? "Full lineup confirmed" : status === "Gap" ? gap.map(x => `${x.m.name} out: ${list(lower(x.missing))} uncovered`).join("; ") : `${pending} still to answer`;
  if(status === "Gap" && pending) text += `; ${pending} still to answer`;
  return {map, gap, pending, status, text};
}
const blocksOn = date => D.blockouts.filter(b => b.date === date).map(b => ({...b, name:member(b.pid)?.name || "?"}));
const gigsOn = (date, exceptId) => D.gigs.filter(g => g.date === date && g.id !== exceptId && ["Request","Scheduling","Booked"].includes(g.stage));
const needsMyAnswer = g => g.stage === "Scheduling" && g.needed[UI.me] !== false && g.date >= TODAY && (!g.resp[UI.me] || g.resp[UI.me].r === "C");
const rehDue = r => addDays(r.sent, Number(r.days) || 1);
const rehOpenOpts = r => r.chosen ? [] : r.options.filter(o => { const v = (r.votes[UI.me] || {})[o.date]; return !v || v === "C"; });
const rehNeedsMe = r => rehOpenOpts(r).length > 0;
const nonResponders = g => M().filter(m => g.needed[m.id] !== false && (!g.resp[m.id] || g.resp[m.id].r === "C"));
function engHours(g){
  const s = toMin(g.start), e0 = toMin(g.end); if(s == null || e0 == null) return null;
  const e = e0 < s ? e0 + 1440 : e0;
  return {from:fromMin(s - 120), to:fromMin(e + 60), hrs:((e + 60) - (s - 120)) / 60};
}
function players(g){
  const out = [];
  M().forEach(m => {
    if(g.needed[m.id] === false) return;
    const r = (g.resp[m.id] || {}).r;
    if(r === "A") out.push({key:"m:"+m.id, name:m.name});
    else (g.subs[m.id] || []).filter(s => s.status === "confirmed").forEach(s => out.push({key:"s:"+s.id, name:sub(s.id).name}));
  });
  return out;
}
function closeCalc(g){
  const c = g.close || (g.close = {received:"", method:"Pending", recvDate:"", expenses:[], tips:false, tipAmt:0, engTip:false, override:{}, paid:{}});
  const exp = c.expenses.reduce((a,x) => a + (Number(x.amount) || 0), 0);
  const hasEng = g.sound === "band" && g.engineer && g.engineer.status === "confirmed";
  const engCost = hasEng ? eng(g.engineer.id).rate : 0;
  const ps = players(g);
  const net = (Number(g.fee) || 0) - exp - engCost;
  const each = ps.length ? Math.floor(net / ps.length * 100) / 100 : 0;
  const tipN = ps.length + (hasEng && c.engTip ? 1 : 0);
  const tip = c.tips && tipN ? Math.floor((Number(c.tipAmt) || 0) / tipN * 100) / 100 : 0;
  const pay = ps.map(p => ({...p, amount: c.override[p.key] ?? Math.round((each + tip) * 100) / 100}));
  const engPay = hasEng ? engCost + (c.engTip ? tip : 0) : 0;
  return {exp, engCost, engPay, hasEng, net, each, tip, tipN, pay, total:pay.reduce((a,p) => a + Number(p.amount || 0), 0)};
}

/* ---------- message builders ---------- */
const timesText = g => [["Load in",g.loadIn],["Doors",g.doors],["Start",g.start],["End",g.end],["Load out done by",g.loadOut]].filter(x => x[1]).map(x => `${x[0]}: ${fmtTime(x[1])}`).join("\n");
const quoteLines = g => g.quote.filter(l => (l.d || "").trim() && Number(l.a) !== 0 || ((l.d || "").trim() && !/^new line$/i.test(l.d) && Number(l.a) > 0));
const MAIL_FIELDS = [["due","Answer-by date"],["app_link","App link"],["sender","Sender’s name"],["client","Client name"],["to_first","Recipient first name"],["gig","Gig name"],["date","Gig date"],["venue","Venue"],["address","Address"],["times","Schedule"],["load_in","Load in time"],["doors","Doors time"],["start","Start time"],["end","End time"],["load_out","Load out done by"],["access_time","Venue access time"],["soundcheck_time","Sound check time"],["onsite","On-site contact"],["fee","Agreed fee"],["deposit","Deposit"],["quote_lines","Quote lines"],["quote_total","Quote total"],["sound","Who provides sound"],["special","Special requests"],["sponsor","Sponsor"]];
const MAIL_DEF = {
  request:{name:"Gig request (to the band)", subj:"Gig request: {gig}, {date}", body:"Hi all,\n\nNew gig request. Can you play?\n\n{gig}\n{date}\n{venue}, {address}\n\n{times}\n\nPlease answer in the app by {due}:\n{app_link}\n\nThanks,\n{sender}"},
  quote:{name:"Quote", subj:"Yacht-A-Rock quote: {gig}, {date}", body:"Hi {to_first},\n\nThank you for considering Yacht-A-Rock for {gig} on {date} at {venue}.\n\n{quote_lines}\nTotal: {quote_total}\n\nA deposit secures the date. This quote is good for 14 days.\n\nThanks!\nYacht-A-Rock"},
  rider:{name:"Rider", subj:"Yacht-A-Rock performance rider: {gig}, {date}", body:"Hi {to_first},\n\nHere’s our performance rider for {gig} on {date}.\n\n{venue}, {address}\n\nAgreed times:\n{times}\n\nVenue access: {access_time} (2 hours before doors)\nSound check: {soundcheck_time} (1 hour before doors)\n\nPlease send your day-of contact and load-in location.\n\nThanks!\nYacht-A-Rock"},
  terms:{name:"Agreed terms", subj:"Yacht-A-Rock agreed terms: {gig}, {date}", body:"Hi {to_first},\n\nHere are the terms we agreed on.\n\nGig: {gig}\nDate: {date}\nVenue: {venue}\nAddress: {address}\nOn-site contact: {onsite}\nSponsor: {sponsor}\n\n{times}\n\nAgreed fee: {fee}\nDeposit: {deposit}\nSound: {sound}\nSpecial requests: {special}\n\nPlease reply to confirm. Thank you!\nYacht-A-Rock"},
  docs:{name:"Stage plot and input list", subj:"Yacht-A-Rock stage plot and input list: {gig}, {date}", body:"Hi {to_first},\n\nAttached are Yacht-A-Rock’s stage plot and input list for {gig} on {date} at {venue}.\n\n{times}\n\nThanks!\nYacht-A-Rock"}
};
const mailTpl = k => (D.mailTpl && D.mailTpl[k]) || MAIL_DEF[k];
function mailVals(g, toName){
  const d = toMin(g.doors), q = (g.quote || []).filter(l => (l.d || "").trim() && num(l.a) > 0);
  return {client:g.req.name || "", to_first:(toName || g.req.name || "").split(" ")[0], gig:g.title, date:fmtLong(g.date), venue:g.venue || "", address:g.address || "", times:timesText(g),
    access_time:d != null ? fmtTime(fromMin(d - 120)) : "", soundcheck_time:d != null ? fmtTime(fromMin(d - 60)) : "",
    onsite:g.onsiteName ? g.onsiteName + (g.onsitePhone ? ", " + g.onsitePhone : "") : "", fee:g.fee ? money(g.fee) : "", deposit:g.deposit ? money(g.deposit) : "",
    quote_lines:q.map(l => `${l.d}: ${money(l.a)}`).join("\n"), quote_total:money(q.reduce((a,l) => a + num(l.a), 0)),
    sound:g.sound === "client" ? "Provided by the venue or client" : "Provided by Yacht-A-Rock", special:g.special || "", sponsor:D.settings.sponsor ? (g.sponsor || "") : "",
    load_in:g.loadIn ? fmtTime(g.loadIn) : "", doors:g.doors ? fmtTime(g.doors) : "", start:g.start ? fmtTime(g.start) : "", end:g.end ? fmtTime(g.end) : "", load_out:g.loadOut ? fmtTime(g.loadOut) : "",
    due:g.stage === "Request" && !g.sent ? "" : fmtLong(deadline(g)), app_link:appLink(), sender:(me() || {}).name || ""};
}
function fillMail(t, vals){
  return t.split("\n").filter(line => { const ks = [...line.matchAll(/\{(\w+)\}/g)].map(m => m[1]).filter(k => k in vals); return !ks.length || ks.some(k => String(vals[k]).trim()); })
    .join("\n").replace(/\{(\w+)\}/g, (m, k) => k in vals ? vals[k] : m).replace(/, \n/g, "\n").replace(/\n{3,}/g, "\n\n");
}
const gigTpl = (k, g) => (g && g.mailOv && g.mailOv[k]) || mailTpl(k);
const mailFor = (k, g, toName) => { const t = gigTpl(k, g), v = mailVals(g, toName); return {subj:fillMail(t.subj, v), body:fillMail(t.body, v)}; };
function quoteText(g){ return mailFor("quote", g).body; }
function riderText(g){ return mailFor("rider", g).body; }
function termsText(g){ return mailFor("terms", g).body; }
function soundTo(g){
  if(g.sound === "band"){ if(!g.engineer) return null; const e = eng(g.engineer.id); return e && e.email ? {name:e.name, email:e.email} : null; }
  const v = g.venueSound || {}; return v.email ? {name:v.name || "Venue sound contact", email:v.email} : null;
}
const soundMissing = g => g.sound === "band" ? (g.engineer ? "This engineer has no email address. Add one under More › Sound engineers." : "Pick a sound engineer first.") : "Add the venue’s sound contact first.";
const SOUND_KEYS = ["docs","cues"];
const sentOk = (g, k) => { const d = (g.done || {})[k]; if(!d) return false; if(!SOUND_KEYS.includes(k)) return true; const t = soundTo(g); return !t || d.to.split(/, | and /).includes(t.name); };
const doneLine = (g, k) => { const d = (g.done || {})[k]; if(d && SOUND_KEYS.includes(k) && !sentOk(g, k)) return `<div class="donebox stale">⚠ <span><b>Sent to ${esc(d.to)}</b> on ${fmtS(d.at)}, not to ${esc(soundTo(g).name)} yet</span></div>`; return doneLineOk(g, k); };
const doneLineOk = (g, k) => { const d = (g.done || {})[k]; return d ? `<div class="donebox">✓ <span><b>${esc(d.how)}</b> to ${esc(d.to)} on ${fmtS(d.at)}</span></div>` : ""; };
const doneHint = (g, k) => (g.done || {})[k] ? `<span class="hint donehint">✓ Sent ${fmtS(g.done[k].at)}</span>` : "";
function markDone(g, k, how, to){ (g.done ||= {})[k] = {at:TODAY, how, to}; }
function wording(g, k){
  const own = !!(g.mailOv && g.mailOv[k]);
  if(UI.wEdit !== g.id + ":" + k) return `<div class="row2"><button class="btn small" data-a="wEdit" data-id="${g.id}" data-k="${k}">Edit wording for this gig</button>${own ? `<button class="btn small quiet" data-a="wReset" data-id="${g.id}" data-k="${k}">Use standard wording</button>` : ""}</div>${own ? `<span class="hint"><span class="custom" style="margin-left:0">Custom</span> This gig uses its own wording.</span>` : ""}`;
  const t = gigTpl(k, g);
  return `<div class="wedit"><div class="gt">Wording for this gig only</div><p class="hint">Add lines or change anything. Words in {braces} fill in by themselves from the gig, so they stay up to date. The standard wording under More › Email wording doesn’t change.</p>
   <label class="field">Subject<input class="inp" id="ws-${g.id}-${k}" value="${esc(t.subj)}"></label>
   <label class="field">Message<textarea class="inp" id="wb-${g.id}-${k}" rows="12">${esc(t.body)}</textarea></label>
   <details class="close"><summary>Insert a field…</summary><div class="fields">${MAIL_FIELDS.map(([f, l]) => `<button data-a="wIns" data-id="${g.id}" data-k="${k}" data-t="${f}">${l}</button>`).join("")}</div></details>
   <div class="row2"><button class="btn primary" data-a="wSave" data-id="${g.id}" data-k="${k}">Save for this gig</button><button class="btn" data-a="wCancel">Cancel</button></div></div>`;
}
const customTag = (g, k) => g.mailOv && g.mailOv[k] ? `<span class="custom">Custom</span>` : "";
function pageMail(){
  const sample = D.gigs.find(g => g.stage === "Booked") || D.gigs[0];
  let h = backMore("Email wording") + `<p class="onbg">The wording used when you email or text a client or sound engineer, and for the gig request email to the band. Tap a field to drop it in where your cursor is. A line whose fields are all blank for a gig is left out.</p>`;
  Object.keys(MAIL_DEF).forEach(k => { const t = mailTpl(k), changed = D.mailTpl && D.mailTpl[k];
    h += `<div class="card"><div class="gt disp" style="font-weight:400">${esc(MAIL_DEF[k].name)}</div>
     <label class="field" style="margin-top:8px">Subject<input class="inp" data-c="mtSubj" data-k="${k}" id="mts-${k}" value="${esc(t.subj)}"></label>
     <label class="field" style="margin-top:8px">Message<textarea class="inp" data-c="mtBody" data-k="${k}" id="mtb-${k}" rows="12">${esc(t.body)}</textarea></label>
     <div class="field" style="margin-top:8px">Insert a field<div class="fields">${MAIL_FIELDS.map(([f, l]) => `<button data-a="mtIns" data-k="${k}" data-t="${f}" title="{${f}}">${l}</button>`).join("")}</div></div>
     <details class="close" style="margin-top:8px"><summary>Preview with ${esc(sample.title)}…</summary><div class="preview"><b>${esc(fillMail(t.subj, mailVals(sample)))}</b>\n\n${esc(fillMail(t.body, mailVals(sample)))}</div></details>
     ${changed ? `<div class="row2" style="margin-top:8px"><button class="btn small" data-a="mtReset" data-k="${k}">Reset to the original wording</button></div>` : ""}</div>`; });
  return h;
}
function quoteTextOld(g){
  const lines = g.quote.filter(l => (l.d || "").trim() && Number(l.a) > 0);
  const total = lines.reduce((a,l) => a + Number(l.a), 0);
  return `Yacht-A-Rock quote for ${g.title}\n${fmtLong(g.date)}\n\n${lines.map(l => `${l.d}: ${money(l.a)}`).join("\n")}\nTotal: ${money(total)}\n\nDummy text: Thank you for considering Yacht-A-Rock. A deposit secures the date. This quote is good for 14 days.`;
}
function riderTextOld(g){
  const d = toMin(g.doors);
  return `Yacht-A-Rock Performance Rider\n${g.title}, ${fmtLong(g.date)}\n${g.venue}${g.address ? ", " + g.address : ""}\n\nAgreed times:\n${timesText(g)}\n\nVenue access: ${d != null ? fmtTime(fromMin(d - 120)) : "2 hours before doors"} (2 hours before doors)\nSound check: ${d != null ? fmtTime(fromMin(d - 60)) : "1 hour before doors"} (1 hour before doors)\n\nPlease send your day-of contact and load-in location.`;
}
function termsTextOld(g){
  return `Yacht-A-Rock: agreed terms\n\nGig: ${g.title}\nDate: ${fmtLong(g.date)}\nVenue: ${g.venue}${g.address ? "\nAddress: " + g.address : ""}${g.onsiteName ? `\nOn-site contact: ${g.onsiteName}${g.onsitePhone ? ", " + g.onsitePhone : ""}` : ""}${D.settings.sponsor && g.sponsor ? "\nSponsor: " + g.sponsor : ""}\n\n${timesText(g)}\n\nAgreed fee: ${money(g.fee)}${g.deposit ? `\nDeposit: ${money(g.deposit)}` : ""}\nSound: ${g.sound === "client" ? "Provided by venue or client" : "Provided by Yacht-A-Rock"}${g.special ? `\nSpecial requests: ${g.special}` : ""}\n\nPlease reply to confirm. Thank you!`;
}
function setlistText(g, sl){
  slNorm(sl);
  let t = `Yacht-A-Rock set list\n${g ? `${g.title}\n${fmtLong(g.date)}${g.venue ? "\n" + g.venue : ""}\n` : sl.name + "\n"}`;
  sl.sets.forEach((s,i) => { t += `\nSet ${i+1} (${mmss(setDur(s))})\n` + s.map((id,j) => `${j+1}. ${song(id).title}`).join("\n") + "\n"; if(i < sl.sets.length - 1) t += `\nBreak: ${sl.breaks[i] ?? sl.brk} min\n`; });
  if(sl.bonus.length) t += `\nBonus songs (only if the gig needs more time)\n` + sl.bonus.map((id,j) => `${j+1}. ${song(id).title}`).join("\n") + "\n";
  return t;
}
const micText = sl => sl.sets.map((s,i) => `Set ${i+1}\n` + s.map((id,j) => { const x = song(id), on = [...names(x.lead).map(n => n + " (lead)"), ...names(x.backing)]; return `${j+1}. ${x.title}: ${on.length ? on.join(", ") : "not filled in yet"}`; }).join("\n")).join("\n\n");
const cueText = sl => { const ln = (id,j) => { const x = song(id); return `${j+1}. ${x.title}\n   Lead: ${names(x.lead).join(", ") || "—"} · Background: ${names(x.backing).join(", ") || "—"} · Solos: ${x.instr.join(", ") || "—"}${x.notes ? " · Notes: " + x.notes : ""}`; }; return sl.sets.map((s,i) => `Set ${i+1}\n` + s.map(ln).join("\n")).join("\n\n") + (sl.bonus && sl.bonus.length ? "\n\nBonus songs\n" + sl.bonus.map(ln).join("\n") : ""); };
function openLink(url){ const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
const mailUrl = (to, subj, body) => `mailto:${encodeURIComponent(to || "")}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
const smsUrl = (to, body) => `sms:${(to || "").replace(/[^\d+]/g,"")}?&body=${encodeURIComponent(body)}`;
/* Texts open the phone's own Messages app with people and wording filled in; the sender taps Send. */
const appLink = () => (typeof LIVE !== "undefined" && LIVE.url) || "manager.yachtarock.com";
const isApple = () => /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent);
const telOf = p => String((p && p.phone) || "").replace(/[^\d+]/g, "");
function groupSms(nums, body){
  if(nums.length <= 1) return smsUrl(nums[0] || "", body);
  return isApple() ? `sms:/open?addresses=${nums.join(",")}&body=${encodeURIComponent(body)}` : `sms:${nums.join(",")}?body=${encodeURIComponent(body)}`;
}
function textOpen(people, body, title){
  const others = people.filter(p => p && p.id !== UI.me);
  UI.modal = {type:"text", title, body, to:others.filter(p => telOf(p)).map(p => ({name:p.name, tel:telOf(p)})), missing:others.filter(p => !telOf(p)).map(p => p.name)};
  render(true);
}
document.addEventListener("input", e => { if(e.target.dataset && e.target.dataset.c === "txBody" && UI.modal){ UI.modal.body = e.target.value; const a = document.getElementById("txGo"); if(a) a.href = groupSms(UI.modal.to.map(x => x.tel), e.target.value); } });
function textModal(m){
  const n = m.to.length;
  return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="txhd"><div class="box">
   <div class="gt" id="txhd">${esc(m.title)}</div>
   ${n ? `<p class="hint">To: ${esc(m.to.map(x => x.name).join(", "))}${n > 1 ? " (one group text)" : ""}</p>` : `<p class="warnbox bad">Nobody to text: no phone numbers on file.</p>`}
   ${m.missing.length ? `<p class="warnbox bad">No phone number for ${esc(list(m.missing))}. ${isAdmin() ? "Add it in More › Band members." : "Ask Phil to add it."}</p>` : ""}
   <label class="field">Message<textarea rows="4" data-c="txBody">${esc(m.body)}</textarea></label>
   <p class="hint">Opens your Messages app with this filled in. Check it, then tap Send. It comes from your own number.</p>
   <div class="row2">${n ? `<a class="btn primary" id="txGo" href="${esc(groupSms(m.to.map(x => x.tel), m.body))}" target="_top" data-a="txSent">Open Messages</a>` : ""}<button class="btn" data-a="modalClose">${n ? "Skip" : "Close"}</button></div></div></div>`;
}

/* ---------- small renderers ---------- */
function payState(g){
  const k = closeCalc(g), c = g.close; if(!c.paid) c.paid = {};
  const keys = k.pay.map(p => p.key).concat(k.hasEng ? ["eng"] : []);
  const nPaid = keys.filter(x => c.paid[x]).length;
  return {k, recv:!!c.recvDate, keys, nPaid, allPaid:keys.length > 0 && nPaid === keys.length};
}
function statusBar(g, big){
  const c = coverage(g); let s;
  if(g.stage === "Request") s = "Not sent yet";
  else if(g.stage === "Scheduling") s = `${deadline(g) < TODAY ? "Was due" : "Due"} ${dueWord(deadline(g))}`;
  else if(g.stage === "Booked") s = c.status === "Covered" ? "Lineup confirmed" : "Lineup change needed";
  else if(g.stage === "Played") s = "Payment pending";
  else if(g.stage === "Paid") s = payState(g).allPaid ? "Ready to close" : "Payouts to record";
  else if(g.stage === "Closed") s = "All done";
  else s = g.reason || "";
  return `<div class="sbar s-${g.stage}${big ? " big" : ""}"><span class="lbl"><b class="disp" style="font-weight:400">${stLabel(g.stage)}</b></span><span>${esc(s)}</span></div>`;
}
const flags = g => { const c = coverage(g); return `<div class="flags">${M().map(m => `<span class="flag ${c.map[m.id]}" title="${esc(m.name)}">${esc(m.name[0])}</span>`).join("")}</div>`; };
const dateBlock = iso => { const d = dt(iso); return `<div class="date"><span class="dow">${d.toLocaleDateString("en-US",{weekday:"short"})}</span><span class="day">${d.getDate()}</span><span class="mon">${d.toLocaleDateString("en-US",{month:"short"})}</span><span class="yr">${d.getFullYear()}</span></div>`; };
function ansButtons(g){
  const r = (g.resp[UI.me] || {}).r;
  return `<div class="ans" role="group" aria-label="Your answer"><button class="rA" data-a="ans" data-id="${g.id}" data-r="A" aria-pressed="${r === "A"}">I’m Available</button><button class="rC" data-a="ans" data-id="${g.id}" data-r="C" aria-pressed="${r === "C"}">I’m Checking</button><button class="rU" data-a="ans" data-id="${g.id}" data-r="U" aria-pressed="${r === "U"}">I’m Unavailable</button></div>`;
}
function myLine(g){
  if(g.needed[UI.me] === false) return `<div class="mine">You’re not needed for this one</div>`;
  const r = (g.resp[UI.me] || {}).r;
  if(g.stage !== "Scheduling") return "";
  const dl = deadline(g);
  if(!r || r === "C"){
    const when = dl < TODAY ? `was due ${fmtS(dl)}` : `due ${dueWord(dl)}`;
    return `<span class="duepill${dl > TODAY ? " soon" : ""}">${g.urgent ? "URGENT: " : ""}${r === "C" ? "You’re checking: answer " : "Answer "}${when}</span>${ansButtons(g)}`;
  }
  return `<div class="mine">You said ${r === "A" ? "I’m Available" : "I’m Unavailable"}. <button class="btn small" data-a="change" data-id="${g.id}">Change</button></div>${UI.changing === g.id ? ansButtons(g) : ""}`;
}
const slDone = g => !!(g.setlist && g.setlist.sets.length && g.setlist.sets.every(x => x.length));
const slLine = g => `<div class="slready ${slDone(g) ? "ok" : "no"}">${slDone(g) ? "✓ Set list complete" : g.setlist ? "Set list in progress" : "No set list yet"}</div>`;
function gigCard(g, opts = {}){
  const c = coverage(g), due = needsMyAnswer(g) && deadline(g) <= TODAY;
  const showFlags = ["Scheduling","Booked"].includes(g.stage);
  const pend = isAdmin() && g.stage === "Played" && !payState(g).recv ? `<span class="paypill">Payment pending · ${money(g.fee)}</span>` : "";
  return `<div class="card${due ? " due" : ""}" style="padding:0"><div class="gig" data-a="open" data-id="${g.id}" role="button" tabindex="0">${statusBar(g)}${dateBlock(g.date)}<div><div class="gt">${esc(g.title)}</div><div class="gv">${esc(g.venue)}</div>${whenHtml(g)}${["Request","Scheduling","Booked"].includes(g.stage) && countdown(g.date) ? `<span class="cdline">${countdown(g.date)}</span>` : ""}${opts.req ? `<div class="gv">${esc(g.req.name)}${g.req.org ? ", " + esc(g.req.org) : ""} · quoted ${money(g.quotedFee)}${g.fee ? ` · agreed ${money(g.fee)}` : ""}</div>` : ""}${showFlags ? flags(g) + `<div class="cov cov-${c.status}">${esc(c.text)}</div>` + slLine(g) : ""}${pend}</div></div>${(() => { const inner = opts.noMine ? "" : myLine(g); return inner ? `<div style="padding:0 14px 12px">${inner}</div>` : ""; })()}</div>`;
}
/* ---------- calendar ---------- */
function rehOn(iso){
  for(const r of D.rehearsals){
    if(r.chosen){ if(r.chosen.date === iso) return {r, chosen:true}; continue; }
    if(r.options.some(o => o.date === iso)) return {r, v:(r.votes[UI.me] || {})[iso]};
  }
  return null;
}
function calendar(month, mode, selDate){
  const first = dt(month); const y = first.getFullYear(), mo = first.getMonth();
  const startDow = new Date(y, mo, 1).getDay(), days = new Date(y, mo + 1, 0).getDate();
  let cells = "";
  for(let i = 0; i < startDow; i++) cells += `<span class="cd blank"></span>`;
  for(let d = 1; d <= days; d++){
    const iso = isoOf(new Date(y, mo, d));
    const cls = ["cd"]; let lab = "";
    const past = iso < TODAY;
    if(past) cls.push("past");
    if(iso === TODAY) cls.push("today");
    const gs = D.gigs.filter(g => g.date === iso && ["Scheduling","Booked"].includes(g.stage));
    if(gs.some(g => g.stage === "Booked")){ cls.push("booked"); lab = "Gig"; }
    else if(gs.length){ cls.push("sched"); lab = "Sched"; }
    if(mode === "bo"){
      const ro = rehOn(iso);
      if(ro){ cls.push("reh"); if(!lab) lab = ro.chosen ? "Reh" : "Reh " + ({Y:"✓", N:"✗", C:"?"}[ro.v] || "…"); }
      if(D.blockouts.find(b => b.pid === UI.me && b.date === iso)){ cls.push("bo"); lab = ro ? "Out·Reh" : "Out"; }
      if(UI.sel.includes(iso)) cls.push("sel");
    } else {
      const n = blocksOn(iso).length;
      if(n){ cls.push("anybo"); if(!lab) lab = n + " out"; }
      if(selDate === iso) cls.push("sel");
    }
    cells += `<button class="${cls.join(" ")}" data-a="day" data-m="${mode}" data-d="${iso}" ${past ? "disabled" : ""} aria-label="${fmtLong(iso)}">${d}${lab ? `<small>${lab}</small>` : ""}</button>`;
  }
  return `<div class="cal"><div class="calh"><button class="btn icon" data-a="calnav" data-m="${mode}" data-dir="-1" aria-label="Previous month">‹</button><b>${first.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</b><button class="btn icon" data-a="calnav" data-m="${mode}" data-dir="1" aria-label="Next month">›</button></div><div class="calg">${["S","M","T","W","T","F","S"].map(x => `<span class="wd">${x}</span>`).join("")}${cells}</div>
  <div class="legend">${mode === "bo" ? `<span><i style="background:var(--red)"></i>Your blockouts</span><span><i style="box-shadow:inset 0 0 0 2px #6900B2"></i>Rehearsal date</span>` : `<span><i style="background:var(--surface2);box-shadow:inset 0 0 0 2px var(--red)"></i>Red number: someone blocked out</span>`}<span><i style="background:#FFD700"></i>Selected</span><span><i style="background:var(--sea)"></i>Booked gig</span><span><i style="box-shadow:inset 0 0 0 2px #E0B800"></i>Scheduling</span></div></div>`;
}
