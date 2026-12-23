function openSheet(type, id, form){ if(!UI.sheet || UI.sheet.id !== id){ UI.forceBook = null; UI.wEdit = null; UI.builder = false; UI.pick = []; UI.closing = null; UI.payOpen = null; } UI.sheet = {type, id}; UI.form = form || {}; UI.msg = ""; UI.editing = null; UI.qEdit = false; render(false); const s = document.querySelector(".sheet"); if(s) s.scrollTop = 0; }
function closeSheet(){ UI.sheet = null; UI.form = {}; UI.msg = ""; UI.editing = null; UI.qEdit = false; }
const gigToForm = g => ({title:g.title, name:g.req.name, org:g.req.org, role:g.req.role, phone:g.req.phone, email:g.req.email, pref:g.req.pref, type:g.type, sponsor:g.sponsor, venue:g.venue, address:g.address, onsiteName:g.onsiteName, onsitePhone:g.onsitePhone, loadIn:g.loadIn, doors:g.doors, start:g.start, end:g.end, loadOut:g.loadOut, special:g.special, sound:g.sound, quotedFee:g.quotedFee, fee:g.fee, deposit:g.deposit, source:g.source, followUp:g.followUp, date:g.date});
function formToGig(g, f){
  const fuChanged = f.followUp !== g.followUp;
  Object.assign(g, {title:f.title.trim(), type:f.type, sponsor:f.sponsor || "", venue:f.venue || "", address:f.address || "", onsiteName:f.onsiteName || "", onsitePhone:f.onsitePhone || "", loadIn:f.loadIn || "", doors:f.doors || "", start:f.start || "", end:f.end || "", loadOut:f.loadOut || "", special:f.special || "", quotedFee:Number(f.quotedFee) || 0, fee:Number(f.fee) || 0, deposit:Number(f.deposit) || 0, source:f.source, followUp:f.followUp || "", date:f.date});
  if(f.sound !== g.sound){ g.sound = f.sound; if(g.sound === "client") g.engineer = null; }
  if(fuChanged) g.followUpBy = f.followUp ? UI.me : "";
  g.req = {name:f.name.trim(), org:f.org || "", role:f.role || "", phone:f.phone || "", email:f.email || "", pref:f.pref || "Email"};
}

/* ---------- PDF ---------- */
function buildPdf(g, sl){
  if(!window.jspdf){ toast("The PDF tool didn’t load. Check your connection and try again."); return null; }
  slNorm(sl);
  const doc = new window.jspdf.jsPDF({unit:"pt", format:"letter"});
  let y = 56; const L = 56, line = (t, size = 12, bold = false) => { if(y > 740){ doc.addPage(); y = 56; } doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); doc.text(t, L, y); y += size + 6; };
  line("Yacht-A-Rock set list", 18, true); line(g.title, 13, true); line(fmtLong(g.date) + (g.venue ? " · " + g.venue : ""), 11); y += 6;
  sl.sets.forEach((s,i) => { line(`Set ${i+1}  (${mmss(setDur(s))})`, 14, true); s.forEach((id,j) => line(`${j+1}. ${song(id).title}`, 12)); if(i < sl.sets.length - 1){ y += 4; line(`Break: ${sl.breaks[i] ?? sl.brk} min`, 11, true); } y += 8; });
  if(sl.bonus.length){ line("Bonus songs (only if the gig needs more time)", 13, true); sl.bonus.forEach((id,j) => line(`${j+1}. ${song(id).title}`, 12)); }
  return doc;
}
const dataBlob = u => { const [hd, b64] = u.split(","); const bin = atob(b64), arr = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], {type:(hd.match(/:(.*?);/) || [])[1] || "application/pdf"}); };
async function saveBlob(blob, fn){
  const dl = await dlP;
  if(dl){ try{ await dl.save({filename:fn, data:blob}); toast("Saved " + fn); return; }catch(err){ const code = err && err.code; if(code === "declined") return; if(code === "rate_limited"){ toast("A save is already waiting. Try again in a moment."); return; } } }
  try{ const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); }catch(e){ toast("Couldn’t open the file here."); }
}
const canShareFiles = () => { try{ return !!(navigator.canShare && navigator.canShare({files:[new File(["x"], "x.pdf", {type:"application/pdf"})]})); }catch(e){ return false; } };
function viewPdf(name, get, back){ UI.modal = {type:"pdf", name, get, back:back || null}; render(true); drawPdf(); }
async function drawPdf(){
  const m = UI.modal, box = document.getElementById("pdfPages"); if(!m || m.type !== "pdf" || !box) return;
  const lib = window.pdfjsLib;
  if(!lib){ box.innerHTML = `<p class="hint">The PDF viewer didn’t load here. Use Download a copy to open it.</p>`; return; }
  try{
    try{ lib.GlobalWorkerOptions.workerSrc = "https:\/\/cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"; }catch(e){}
    const bl0 = await m.get(); if(!bl0) throw new Error("no file"); const data = new Uint8Array(await bl0.arrayBuffer());
    const doc = await lib.getDocument({data, isEvalSupported:false}).promise;
    if(UI.modal !== m) return;
    box.innerHTML = "";
    for(let n = 1; n <= doc.numPages; n++){
      const page = await doc.getPage(n), vp1 = page.getViewport({scale:1});
      const scale = Math.min(3, (box.clientWidth - 16) / vp1.width * (window.devicePixelRatio || 1));
      const vp = page.getViewport({scale}), cv = document.createElement("canvas");
      cv.width = vp.width; cv.height = vp.height; box.appendChild(cv);
      await page.render({canvasContext:cv.getContext("2d"), viewport:vp}).promise;
    }
  }catch(e){ box.innerHTML = `<p class="hint">Couldn’t show this PDF here. Use Download a copy to open it.</p>`; }
}
function openMail(o){ UI.modal = Object.assign({type:"mail", atts:[]}, o); render(true); }
function mailAtts(m){
  if(m.kind === "setlist"){ if(m.fmt !== "pdf") return []; const {g, sl} = m.ctx; return [{name:`Yacht-A-Rock set list - ${g.title}.pdf`, get:() => { const d = buildPdf(g, sl); return d ? d.output("blob") : null; }}]; }
  return m.atts;
}
const slMailBody = (g, sl, fmt) => `Hi all,\n\nHere’s the set list for ${g.title} on ${fmtLong(g.date)}.${fmt === "pdf" ? " It’s also attached as a PDF." : ""}\n\n` + setlistText(g, sl) + `\nSee you there!`;
function mailModal(m){
  const atts = mailAtts(m);
  return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mailhd"><div class="box">
   <div class="gt disp" style="font-weight:400" id="mailhd">Email: ${esc(m.what)}</div>
   ${m.kind === "setlist" ? `<div class="field">Send it as<div class="chips"><button class="chip" data-a="mailFmt" data-t="pdf" aria-pressed="${m.fmt === "pdf"}">PDF attached + list in message</button><button class="chip" data-a="mailFmt" data-t="text" aria-pressed="${m.fmt === "text"}">Plain text only</button></div></div>` : ""}
   <div class="field">To (tap to include or leave out)<div class="chips">${m.to.map((x,i) => `<button class="chip" data-a="mailTo" data-i="${i}" aria-pressed="${!!x.on}" ${x.email ? "" : "disabled"}>${esc(x.name)}${x.email ? "" : " (no email)"}</button>`).join("")}</div></div>
   <label class="field">Subject<input class="inp" data-m="subj" value="${esc(m.subj)}"></label>
   <label class="field">Message<textarea class="inp" data-m="body" rows="9">${esc(m.body)}</textarea></label>
   ${atts.length ? `<div class="field">Attached${atts.map((a,i) => `<div class="attach"><span class="ic">PDF</span><div style="flex:1;min-width:0"><div class="ol" style="word-break:break-word">${esc(a.name)}</div><div class="oc">${a.size ? kb(a.size) : "PDF"}</div></div><button class="btn small" data-a="mailAttView" data-i="${i}">Open</button></div>`).join("")}</div>` : ""}
   <p class="hint">${mailLive() ? `Sends from the band’s Gmail${LIVE.from ? " (" + esc(LIVE.from) + ")" : ""}, attachments included.${(me().email || "").trim() ? " You get a copy, and replies come to you at " + esc(me().email.trim()) + "." : ""}` : "Test version: nothing is sent. The real app sends this from the band’s email, attachments included."}</p>
   <div class="row2"><button class="btn primary" data-a="mailSend">Send</button>${canShareFiles() && atts.length ? `<button class="btn" data-a="mailShare">Share from this phone</button>` : ""}<button class="btn" data-a="modalClose">Cancel</button></div></div></div>`;
}
/* ---------- actions ---------- */
function setAnswer(g, r){
  const before = (g.resp[UI.me] || {}).r;
  g.resp[UI.me] = {r}; UI.changing = null;
  const label = {A:"I’m Available", C:"I’m Checking", U:"I’m Unavailable"}[r];
  audit(g, `${me().name} answered “${label}”`);
  let calMsg = "";
  if(r === "A" || r === "C"){
    const kind = g.stage === "Booked" ? "booked" : "hold";
    if(sendCal(g, UI.me, kind)){ audit(g, `${kind === "hold" ? "Hold-the-date" : "Confirmed"} calendar invite emailed to ${me().name}`); calMsg = kind === "hold" ? " A hold-the-date calendar invite was emailed to you." : " A calendar invite was emailed to you."; }
  } else if(sendCal(g, UI.me, "cancel")){ audit(g, `Calendar cancellation emailed to ${me().name}`); calMsg = " The hold on your calendar was cancelled by email."; }
  closeSheet(); UI.view = "home"; save(); render(false); window.scrollTo(0,0);
  if(mailLive() && g.stage === "Booked" && before !== r && admins().length) liveMail(admins(), `${me().name} changed their answer: ${g.title}`, `${me().name} changed their answer for ${g.title} (${gigWhen(g)}) to “${label}”.\n\n${appLink()}`, []);
  toast((r === "C" ? `Got it. You’re checking: answer due ${dueWord(deadline(g))}.` : g.stage === "Booked" && before !== r ? "Answer saved. Phil was alerted." : `Saved: ${label}.`) + calMsg + (calLive() ? (hasEmail(UI.me) ? "" : " No calendar invite: Phil needs your email address.") : " (simulated)"));
}
function answerFor(g, mid, r){
  const m = member(mid), label = {A:"Available", C:"Checking", U:"Unavailable"}[r];
  g.resp[mid] = Object.assign({}, g.resp[mid] || {}, {r, by:UI.me});
  audit(g, `${me().name} marked ${m.name} “${label}” for them`);
  let cal = "";
  if(r === "A" || r === "C"){ const kind = g.stage === "Booked" ? "booked" : "hold"; if(sendCal(g, mid, kind)){ audit(g, `${kind === "hold" ? "Hold-the-date" : "Confirmed"} calendar invite emailed to ${m.name}`); cal = " Calendar invite sent."; } }
  else if(sendCal(g, mid, "cancel")){ audit(g, `Calendar cancellation emailed to ${m.name}`); cal = " Calendar hold cancelled."; }
  audit(g, `${m.name} emailed that ${me().name} entered their answer`);
  commit(); toast(calLive() ? `${m.name} marked ${label}.${cal}${hasEmail(mid) ? "" : ` No invite: ${m.name} has no email on file.`}` : `${m.name} marked ${label}. ${m.name} was emailed so they know.${cal} (simulated)`);
}
function sendMsg(g, key, mode){
  const what = {quote:"Quote", rider:"Rider", terms:"Agreed terms"}[key], m = mailFor(key, g);
  if(mode === "email") return openMail({gid:g.id, what, doneKey:key, to:[{name:g.req.name, email:g.req.email, on:true}], subj:m.subj, body:m.body});
  openLink(smsUrl(g.req.phone, m.body));
  markDone(g, key, "Texted", g.req.name); audit(g, `${what} texted to ${g.req.name}`); commit();
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-a]"); if(!b || b.disabled) return;
  const a = b.dataset.a, g = b.dataset.id ? gig(b.dataset.id) : null;
  const scope = b.closest(".box, details, .card, .sheet-body") || document;
  switch(a){
    case "view": UI.view = b.dataset.v; UI.more = null; closeSheet(); render(false); window.scrollTo(0,0); break;
    case "jump": { const k = b.dataset.k; UI.open[k] = true; render(true); const el = (b.dataset.t && document.getElementById(b.dataset.t)) || [...document.querySelectorAll("details[data-k]")].find(x => x.dataset.k === k); if(el){ const top = el.getBoundingClientRect().top + window.scrollY - (document.querySelector(".top")?.offsetHeight || 0) - 12; window.scrollTo({top, behavior:"smooth"}); } break; }
    case "open": { const f = b.dataset.f, k = b.dataset.id + ":" + f; if(f) UI.open[k] = true; openSheet("gig", b.dataset.id);
      if(f){ const sh = document.querySelector(".sheet"), el = sh && [...sh.querySelectorAll("details[data-k]")].find(x => x.dataset.k === k); if(el) sh.scrollTop = el.offsetTop - 64; } break; }
    case "close": closeSheet(); render(true); break;
    case "signOut": { await flushNow(); try{ await call("apiLogout", LIVE.token); }catch(e){} signedOut(); return; }
    case "setPin": await setPinFor(b.dataset.id); break;
    case "reset": D = seed(); closeSheet(); UI.sel = []; UI.slSel = null; save(); render(false); toast("Sample data restored"); break;
    case "ans": setAnswer(gig(b.dataset.id), b.dataset.r); break;
    case "change": UI.changing = UI.changing === b.dataset.id ? null : b.dataset.id; render(true); break;
    case "vote": { const r = D.rehearsals.find(x => x.id === b.dataset.id); (r.votes[UI.me] ||= {})[b.dataset.d] = b.dataset.v; commit(); toast(b.dataset.v === "C" ? "Saved as Checking. It stays on Home until you answer Yes or No." : UI.view === "blockouts" ? "Rehearsal answer changed" : `Saved. ${rehNeedsMe(r) ? "" : "All dates answered. "}You can change it on your Blockouts calendar.`); break; }
    case "filter": UI.filter = b.dataset.f; render(true); break;
    case "newReq": UI.calReq = TODAY.slice(0,8) + "01"; openSheet("newReq", null, {type:D.lists.eventTypes[0], pref:D.lists.contactPrefs[0], sound:"client", source:D.lists.sources[0], followUp:addDays(TODAY,3)}); break;
    case "calnav": { const key = b.dataset.m === "bo" ? "calBo" : "calReq"; const d = dt(UI[key]); d.setDate(1); d.setMonth(d.getMonth() + Number(b.dataset.dir)); UI[key] = isoOf(d); render(true); break; }
    case "day": {
      const d = b.dataset.d;
      if(b.dataset.m === "req"){ UI.form.date = d; render(true); }
      else { if(D.blockouts.find(x => x.pid === UI.me && x.date === d)){ UI.boView = d; UI.sel = []; } else { UI.boView = null; UI.sel = UI.sel.includes(d) ? UI.sel.filter(x => x !== d) : [...UI.sel, d]; } render(true); }
      break;
    }
    case "boSave": {
      const hits = UI.sel.flatMap(d => D.gigs.filter(x => x.date === d && ["Scheduling","Booked"].includes(x.stage) && x.needed[UI.me] !== false && (x.resp[UI.me] || {}).r !== "U"));
      if(hits.length){ UI.modal = {hits:hits.map(x => x.id).map(gig)}; render(true); return; }
      saveBlockouts(); break;
    }
    case "avastYes": { const hits = UI.modal.hits, note = (UI.form.boNote || "").trim() || "Blocked out"; UI.modal = null; saveBlockouts(true); hits.forEach(x => { x.resp[UI.me] = {r:"U", note}; audit(x, `${me().name} marked unavailable (blocked out the date)`); if(sendCal(x, UI.me, "cancel")) audit(x, `Calendar cancellation emailed to ${me().name}`); }); UI.view = "home"; save(); render(false); window.scrollTo(0,0); toast("Blocked out and marked unavailable. Phil can see it."); break; }
    case "avastNo": UI.modal = null; render(true); break;
    case "calView": { const gg = gig(b.dataset.id); openCal({gid:gg.id, kind:(gg.ical || {})[UI.me]}); break; }
    case "calViewR": openCal({rid:b.dataset.id, kind:"booked"}); break;
    case "modalClose": UI.modal = null; render(true); break;
    case "txSent": setTimeout(() => { UI.modal = null; render(true); toast("Messages opened. Tap Send there."); }, 300); return;
    case "icsDl": icsDownload(); break;
    case "boClear": UI.sel = []; render(true); break;
    case "boDel": D.blockouts = D.blockouts.filter(x => !(x.pid === UI.me && x.date === b.dataset.d)); UI.boView = null; toast("Blockout removed"); commit(); break;
    case "boCancel": UI.boView = null; render(true); break;
    case "todoDis": { const tg = gig(b.dataset.id), k = b.dataset.k; if(!tg) break;
      if(k === "follow"){ tg.followUp = ""; tg.followUpBy = ""; audit(tg, "Follow-up reminder dismissed"); }
      else { tg.todoOff = Object.assign({}, tg.todoOff, {[k]: TODAY}); audit(tg, `Reminder dismissed: ${{pay:"payment pending", close:"ready to close", payouts:"payouts to record", setlist:"no set list yet", send:"not sent to the band yet"}[k] || k}`); }
      toast("Reminder dismissed"); commit(); break; }
    case "reqKind": if(!!b.dataset.v !== !!UI.form.booked && UI.form.followUp === (UI.form.booked ? "" : addDays(TODAY,3))) UI.form.followUp = b.dataset.v ? "" : addDays(TODAY,3); UI.form.booked = !!b.dataset.v; UI.form.lineup ||= {}; UI.msg = ""; render(true); break;
    case "saveReq": {
      const f = UI.form;
      if(!f.date || !(f.title || "").trim() || !(f.name || "").trim()){ UI.msg = "Pick a date and add at least the event name and booking contact name."; render(true); return; }
      const ng = {id:"g" + Date.now(), stage:"Request", public:"hide", sent:"", urgent:false, engineer:null, description:"", cal:"none", resp:{}, needed:Object.fromEntries(M().map(m => [m.id,true])), subs:{}, setlist:null, close:null, quote:[{d:"Yacht-A-Rock, 3 x 45-minute sets",a:Number(f.quotedFee) || 0},{d:"Travel",a:0}], activity:[], audit:[], req:{}};
      formToGig(ng, f); ng.followUpBy = f.followUp ? UI.me : "";
      if(f.booked){
        const ins = M().filter(m => f.lineup[m.id] !== false);
        if(!ins.length){ UI.msg = "Check at least one person who’s playing."; render(true); return; }
        ng.stage = "Booked"; ng.sent = TODAY; ng.needed = Object.fromEntries(M().map(m => [m.id, f.lineup[m.id] !== false]));
        ins.forEach(m => ng.resp[m.id] = {r:"A", note:"", by:UI.me});
        D.gigs.push(ng); audit(ng, `Added as already booked. Playing: ${list(ins.map(m => m.name))}`);
        if(ng.public !== "hide"){ ng.cal = "on"; audit(ng, "Added to website calendar"); }
        ins.forEach(m => sendCal(ng, m.id, "booked"));
        UI.filter = "Booked"; save(); openSheet("gig", ng.id);
        toast(calLive() ? `Booked. Confirmed calendar invites sent to ${ins.filter(m => hasEmail(m.id)).length} players.${noEmailNote(ins)}` : `Booked. Confirmed calendar invites emailed to ${ins.length} players (simulated)`); break;
      }
      D.gigs.push(ng); audit(ng, "Logged request"); UI.filter = "Potential"; save(); openSheet("gig", ng.id); toast("Saved. Send it to the band whenever you’re ready."); break;
    }
    case "editGig": UI.editing = g.id; UI.form = gigToForm(g); UI.msg = ""; UI.calReq = g.date.slice(0,8) + "01"; render(true); break;
    case "cancelEdit": UI.editing = null; UI.form = {}; UI.msg = ""; render(true); break;
    case "saveGig": { const f = UI.form; if(!(f.title || "").trim() || !(f.name || "").trim() || !f.date){ UI.msg = "Event name, booking contact name and date are required."; render(true); return; } formToGig(g, f); audit(g, "Gig info edited"); UI.editing = null; UI.form = {}; toast("Saved and locked"); commit(); break; }
    case "send": g.sent = TODAY; g.stage = "Scheduling"; g.urgent = false; { const n = M().filter(m => g.needed[m.id] !== false).length; audit(g, `Availability request emailed to ${n} members (answers due ${fmtS(deadline(g))})`); if(mailLive()){ const ppl = M().filter(m => g.needed[m.id] !== false && m.id !== UI.me); const rq = mailFor("request", g); liveNotice(ppl, rq.subj, rq.body, `Request emailed to ${ppl.filter(m => hasEmail(m.id)).length} members.${noEmailNote(ppl)}`); } else toast(`Request sent to ${n} members (email simulated)`); if(UI.alsoText){ audit(g, `Text opened for ${n} members: new gig request`); commit(); textOpen(M().filter(m => g.needed[m.id] !== false), `New Yacht-A-Rock gig request: ${g.title}, ${fmtD(g.date)}. Please answer in the app by ${fmtS(deadline(g))}: ${appLink()}`, "Text the band"); break; } } commit(); break;
    case "urgent": { const nr = nonResponders(g); g.urgent = true; g.urgentAt = TODAY; audit(g, `2nd request sent to ${list(nr.map(m => m.name))}`); commit(); textOpen(nr, `Still need your answer for ${g.title}, ${fmtD(g.date)}. Can you play? Answer in the app: ${appLink()}`, "Text the ones who haven’t answered"); break; }
    case "ansFor": answerFor(g, b.dataset.p, b.dataset.r); break;
    case "wEdit": UI.wEdit = g.id + ":" + b.dataset.k; render(true); document.getElementById(`wb-${g.id}-${b.dataset.k}`)?.focus(); break;
    case "wCancel": UI.wEdit = null; render(true); break;
    case "wReset": if(g.mailOv) delete g.mailOv[b.dataset.k]; audit(g, `${MAIL_DEF[b.dataset.k].name} wording set back to standard`); toast("Back to the standard wording"); commit(); break;
    case "wSave": { const k = b.dataset.k, sj = document.getElementById(`ws-${g.id}-${k}`), bd = document.getElementById(`wb-${g.id}-${k}`); if(!bd) return;
      (g.mailOv ||= {})[k] = {subj:sj.value, body:bd.value}; UI.wEdit = null; audit(g, `${MAIL_DEF[k].name} wording changed for this gig`); toast("Saved for this gig"); commit(); break; }
    case "wIns": { const ta = document.getElementById(`wb-${g.id}-${b.dataset.k}`); if(!ta) return; const tok = "{" + b.dataset.t + "}", st = ta.selectionStart, en = ta.selectionEnd;
      ta.value = ta.value.slice(0, st) + tok + ta.value.slice(en); ta.focus(); ta.setSelectionRange(st + tok.length, st + tok.length); break; }
    case "mtIns": { const k = b.dataset.k, ta = document.getElementById("mtb-" + k), tok = "{" + b.dataset.t + "}";
      D.mailTpl ||= {}; const t = D.mailTpl[k] = Object.assign({}, mailTpl(k));
      const st = ta ? ta.selectionStart : t.body.length, en = ta ? ta.selectionEnd : st;
      const cur = ta ? ta.value : t.body; t.body = cur.slice(0, st) + tok + cur.slice(en); save(); render(true);
      const nt = document.getElementById("mtb-" + k); if(nt){ nt.focus(); nt.setSelectionRange(st + tok.length, st + tok.length); } break; }
    case "mtReset": if(D.mailTpl) delete D.mailTpl[b.dataset.k]; toast("Back to the original wording"); commit(); break;
    case "forceAsk": UI.forceBook = g.id; render(true); break;
    case "forceNo": UI.forceBook = null; render(true); break;
    case "book": { UI.forceBook = null; g.stage = "Booked"; audit(g, b.dataset.force ? `Booked before everyone answered (${coverage(g).text})` : "Marked booked"); if(g.public !== "hide"){ g.cal = "on"; audit(g, "Added to website calendar"); }
      const ins = M().filter(m => g.needed[m.id] !== false && (g.resp[m.id] || {}).r === "A"); ins.forEach(m => sendCal(g, m.id, "booked"));
      const subsIn = Object.values(g.subs).flat().filter(s => s.status === "confirmed").map(s => sub(s.id).name);
      audit(g, `Confirmed calendar invites emailed to ${list([...ins.map(m => m.name), ...subsIn])}`);
      toast(calLive() ? `Booked. Confirmed calendar invites sent to ${ins.filter(m => hasEmail(m.id)).length} players${g.public !== "hide" ? (webLive() ? " and added to the website calendar" : ". The website calendar isn’t connected yet") : ""}.${noEmailNote(ins)}${subsIn.length ? " Subs don’t get invites yet." : ""}` : `Booked. Confirmed calendar invites emailed to ${ins.length + subsIn.length} players${g.public !== "hide" ? " and added to the website calendar" : ""} (simulated)`); commit(); break; }
    case "played": g.stage = "Played"; g.close = g.close || {received:"", method:"Pending", recvDate:"", expenses:[], tips:false, tipAmt:0, engTip:false, override:{}, paid:{}}; audit(g, "Marked gig completed"); commit(); break;
    case "closeGig": { const reason = scope.querySelector(".reason")?.value.trim() || ""; const to = g.stage === "Booked" ? "Cancelled" : "Released"; g.stage = to; UI.closing = null; g.reason = reason; audit(g, reason ? `${to}: ${reason}` : to); if(g.cal === "on"){ g.cal = "none"; audit(g, "Removed from website calendar"); } { const had = M().filter(m => sendCal(g, m.id, "cancel")); if(had.length) audit(g, `Calendar cancellations emailed to ${list(had.map(m => m.name))}`); } commit(); break; }
    case "remind": audit(g, `Reminder sent to ${member(b.dataset.p).name}`); commit(); textOpen([member(b.dataset.p)], `Hi ${member(b.dataset.p).name}, reminder to answer for ${g.title}, ${fmtD(g.date)}: ${appLink()}`, `Text ${member(b.dataset.p).name}`); break;
    case "subAsk": (g.subs[b.dataset.p] ||= []).push({id:b.dataset.s, status:"asked"}); audit(g, `Asked ${sub(b.dataset.s).name} to sub for ${member(b.dataset.p).name}`); toast(mailLive() ? `Marked ${sub(b.dataset.s).name} as asked. Contact them yourself; subs don’t get emails from the app yet.` : `Request sent to ${sub(b.dataset.s).name} (simulated)`); commit(); break;
    case "subOk": g.subs[b.dataset.p].find(x => x.id === b.dataset.s).status = "confirmed"; audit(g, `${sub(b.dataset.s).name} confirmed for ${member(b.dataset.p).name}`); commit(); break;
    case "subDel": g.subs[b.dataset.p] = g.subs[b.dataset.p].filter(x => x.id !== b.dataset.s); audit(g, `Removed ${sub(b.dataset.s).name} as sub`); commit(); break;
    case "sound": g.sound = b.dataset.t; if(g.sound === "client") g.engineer = null; audit(g, g.sound === "client" ? "Set: client provides sound" : "Set: band provides sound"); commit(); break;
    case "engStatus": g.engineer.status = b.dataset.t; audit(g, `${eng(g.engineer.id).name} ${b.dataset.t}`); commit(); break;
    case "sim": toast(b.dataset.t); if(g){ audit(g, b.dataset.t.replace(" (simulated)","")); commit(); } break;
    case "send2": sendMsg(g, b.dataset.k, b.dataset.m); break;
    case "qEdit": UI.qEdit = g.id; UI.form = {quote:JSON.parse(JSON.stringify(g.quote))}; render(true); break;
    case "qAdd": UI.form.quote.push({d:"",a:0}); render(true); break;
    case "qDel": UI.form.quote.splice(+b.dataset.i,1); render(true); break;
    case "qCancel": UI.qEdit = false; UI.form = {}; render(true); break;
    case "qSave": g.quote = UI.form.quote.filter(l => (l.d || "").trim() || Number(l.a)).map(l => ({d:(l.d || "").trim(), a:Number(l.a) || 0})); UI.qEdit = false; UI.form = {}; audit(g, "Quote edited"); toast("Quote saved and locked"); commit(); break;
    case "expAdd": g.close.expenses.push({cat:D.lists.expenseCats[0] || "Other",amount:0,note:""}); commit(); break;
    case "expDel": g.close.expenses.splice(+b.dataset.i,1); commit(); break;
    case "tips": g.close.tips = b.dataset.t === "1"; commit(); break;
    case "engTip": g.close.engTip = b.dataset.t === "1"; commit(); break;
    case "payReset": g.close.override = {}; commit(); break;
    case "recordPay": { const k = closeCalc(g);
      k.pay.forEach(p => D.payments.push({id:uid("p"), gig:g.id, gigTitle:g.title, date:TODAY, name:p.name, amount:Math.round(Number(p.amount) * 100) / 100}));
      if(k.hasEng) D.payments.push({id:uid("p"), gig:g.id, gigTitle:g.title, date:TODAY, name:eng(g.engineer.id).name, amount:Math.round(k.engPay * 100) / 100});
      g.stage = "Paid"; audit(g, `Recorded payouts (${money2(k.total + k.engPay)}) and marked paid; received ${money2(g.close.received || 0)} by ${(g.close.method || "").toLowerCase()}`); toast("Payouts recorded"); commit(); break; }
    case "icsGet": { const k = (g.ical || {})[UI.me]; if(!k) return; await saveBlob(new Blob([gigIcs(g, k)], {type:"text/calendar"}), `Yacht-A-Rock ${k === "cancel" ? "CANCELLED" : k === "hold" ? "HOLD" : "GIG"} - ${g.title}.ics`.replace(/[\\/:*?"<>|]/g, "")); break; }
    case "icsGetR": { const r = D.rehearsals.find(x => x.id === b.dataset.id); if(r && r.chosen) await saveBlob(new Blob([rehIcs(r)], {type:"text/calendar"}), `Yacht-A-Rock rehearsal - ${r.title}.ics`.replace(/[\\/:*?"<>|]/g, "")); break; }
    case "closeAsk": UI.closing = g.id; render(true); break;
    case "closeNo": UI.closing = null; render(true); break;
    case "payOpen": UI.payOpen = g.id + ":" + b.dataset.k; UI.payDraft = {method:D.lists.payMethods.filter(o => o !== "Pending")[0], date:TODAY}; render(true); break;
    case "payCancel": UI.payOpen = null; render(true); break;
    case "paySave": { const p = payState(g), c = g.close, d = UI.payDraft, date = d.date || TODAY;
      const rows = p.k.pay.map(x => ({key:x.key, name:x.name, amount:x.amount})).concat(p.k.hasEng ? [{key:"eng", name:eng(g.engineer.id).name, amount:p.k.engPay}] : []);
      const todo = b.dataset.k === "*" ? rows.filter(r => !c.paid[r.key]) : rows.filter(r => r.key === b.dataset.k);
      todo.forEach(row => { const amt = Math.round(num(row.amount) * 100) / 100, pid = uid("p");
        D.payments.push({id:pid, gig:g.id, gigTitle:g.title, date, name:row.name, amount:amt, kind:row.key === "eng" ? "eng" : "band", key:row.key, method:d.method});
        c.paid[row.key] = {amount:amt, method:d.method, date, pid}; });
      UI.payOpen = null;
      audit(g, `${todo.length === 1 ? todo[0].name : todo.length + " people"} paid by ${(d.method || "").toLowerCase()} on ${fmtS(date)} (${money2(todo.reduce((a,r) => a + num(r.amount), 0))})`);
      toast(payState(g).allPaid ? (g.stage === "Paid" ? "All paid out. You can close the gig now." : "All paid out. Close the gig once the payment comes in.") : `${todo[0].name} marked paid`); commit(); break; }
    case "unpay": { const key = b.dataset.k, pd = g.close.paid[key]; if(!pd) return; D.payments = D.payments.filter(x => x.id !== pd.pid); delete g.close.paid[key]; audit(g, `Undid payout record for ${key === "eng" ? "sound engineer" : (players(g).find(x => x.key === key) || {}).name || key}`); commit(); break; }
    case "finish": g.stage = "Closed"; audit(g, "Gig closed"); toast("Gig closed"); commit(); break;
    case "slNew": { const {g:cg} = curSL(); if(!cg) return; cg.setlist = {sets:[[],[],[]], breaks:[15,15], brk:15, bonus:[]}; UI.builder = true; UI.pick = []; UI.pickTo = 0; audit(cg, "Started a new set list"); commit(); break; }
    case "tplNew": { const t = {id:uid("t"), name:"New set list", sets:[[],[],[]], breaks:[15,15], brk:15, bonus:[], showMin:180}; D.templates.push(t); UI.slSel = "t:" + t.id; UI.builder = true; UI.pick = []; toast("New standard set list. Give it a name below."); commit(); break; }
    case "recvEdit": UI.recvEdit = g.id; g.close.recvDraft = g.close.recvDate; render(true); break;
    case "saveRecv": { const c = g.close; if(c.received === "" || c.received == null) c.received = num(g.fee); if(!(num(c.received) > 0)){ toast("Enter the amount received first"); return; }
      const methods = D.lists.payMethods.filter(o => o !== "Pending"); if(!methods.includes(c.method)) c.method = methods[0] || "Check";
      c.recvDate = c.recvDraft || TODAY; delete c.recvDraft; UI.recvEdit = null;
      audit(g, `Payment received: ${money2(c.received)} by ${c.method.toLowerCase()} on ${fmtS(c.recvDate)}`); if(g.stage === "Played"){ g.stage = "Paid"; audit(g, "Moved to Paid"); } toast("Payment received. The gig moved to Paid."); commit(); break; }
    case "saveBand": { const k = closeCalc(g), c = g.close, d = c.bandDraft || TODAY;
      k.pay.forEach(p => D.payments.push({id:uid("p"), gig:g.id, gigTitle:g.title, date:d, name:p.name, amount:Math.round(Number(p.amount) * 100) / 100, kind:"band"}));
      c.bandPaid = d; delete c.bandDraft; audit(g, `Band payouts recorded (${money2(k.total)}), paid ${fmtS(d)}`); toast("Band payouts saved"); checkDone(g); commit(); break; }
    case "saveEngPay": { const k = closeCalc(g), c = g.close, d = c.engDraft || TODAY;
      D.payments.push({id:uid("p"), gig:g.id, gigTitle:g.title, date:d, name:eng(g.engineer.id).name, amount:Math.round(k.engPay * 100) / 100, kind:"eng"});
      c.engPaid = d; delete c.engDraft; audit(g, `Sound engineer payout recorded (${money2(k.engPay)}), paid ${fmtS(d)}`); toast("Sound payout saved"); checkDone(g); commit(); break; }
    case "mailDocs": { const sp = D.files.filter(f => f.kind === "stage"), il = D.files.filter(f => f.kind === "input");
      const pickF = (arr, id) => arr.find(f => f.id === id) || arr.find(f => f.std) || arr[0];
      const files = [pickF(sp, g.docStage), pickF(il, g.docInput)].filter(Boolean);
      if(!files.length){ toast("Store a stage plot or input list first (Music › Stage plots & input lists)"); return; }
      const t = soundTo(g); if(!t){ toast(soundMissing(g)); return; }
      const to = [{name:t.name, email:t.email, on:true}];
      const mm = mailFor("docs", g, to.find(x => x.on).name);
      openMail({gid:g.id, what:"Stage plot and input list", doneKey:"docs", to, subj:mm.subj, body:mm.body, atts:files.map(f => ({name:f.fname, size:f.size, fid:f.id, get:() => fileBlob(f)}))}); break; }
    case "mailList": { const {g:cg, sl} = curSL(); if(!sl) return; if(!cg){ toast("Open a gig first"); return; } const st = soundTo(cg); if(!st){ toast(soundMissing(cg)); return; }
      const to = [{name:st.name, email:st.email, on:true}];
      const what = "Cue list";
      openMail({gid:cg?.id, what, doneKey:"cues", to, subj:`Yacht-A-Rock ${what.toLowerCase()}${cg ? ": " + cg.title + ", " + fmtS(cg.date) : ""}`, body:`Hi ${st.name.split(" ")[0]},\n\nHere’s our cue list for ${cg.title} on ${fmtLong(cg.date)}: each song with lead and background singers, solos and notes.\n\n${cueText(sl)}\n\nThanks!\nYacht-A-Rock`}); break; }
    case "mailFmt": { const m = UI.modal; m.fmt = b.dataset.t; m.body = slMailBody(m.ctx.g, m.ctx.sl, m.fmt); render(true); break; }
    case "mailTo": { const x = UI.modal.to[+b.dataset.i]; x.on = !x.on; render(true); break; }
    case "mailAttView": { const a = mailAtts(UI.modal)[+b.dataset.i]; if(a) viewPdf(a.name, a.get, UI.modal); break; }
    case "mailShare": { const m = UI.modal, files = (await Promise.all(mailAtts(m).map(async a => { const bl = await a.get(); return bl ? new File([bl], a.name, {type:"application/pdf"}) : null; }))).filter(Boolean);
      try{ await navigator.share({files, title:m.subj, text:m.body}); if(m.gid) audit(gig(m.gid), `${m.what} shared from a phone`); UI.modal = null; commit(); }catch(err){ if(!(err && err.name === "AbortError")) toast("Sharing didn’t work on this device."); } break; }
    case "mailSend": { const m = UI.modal, to = m.to.filter(x => x.on && x.email); if(!to.length){ toast("Pick at least one person to send to"); return; }
      const atts = mailAtts(m);
      if(mailLive()){
        b.disabled = true; b.textContent = "Sending…";
        const r = await liveMail(to, m.subj, m.body, atts, true); m.copied = r.copied;
        if(!r.ok){ b.disabled = false; b.textContent = "Send"; toast("Didn’t send: " + r.err); return; }
      }
      if(m.gid) audit(gig(m.gid), `${m.what} emailed to ${list(to.map(x => x.name))}${atts.length ? " with " + list(atts.map(a => a.name)) : ""}`);
      if(m.gid && m.doneKey) markDone(gig(m.gid), m.doneKey, "Emailed", to.length > 3 ? `${to.length} people` : list(to.map(x => x.name)));
      if(mailLive()){
        UI.modal = null; toast(`Sent to ${to.length === 1 ? to[0].name : to.length + " people"}.${m.copied ? " A copy went to you." : ""}`); commit(); break;
      }
      UI.modal = null; toast(`Sent to ${to.length === 1 ? to[0].name : to.length + " people"} (simulated)`); commit(); break; }
    case "builder": UI.builder = !UI.builder; UI.pick = []; UI.pickTo = 0; render(true); break;
    case "nSets": { const {g:cg, sl} = curSL(); slNorm(sl); if(+b.dataset.d > 0){ sl.sets.push([]); sl.breaks.push(sl.brk); }
      else if(sl.sets.length > 1){ const n = sl.sets.length, last = sl.sets.pop(); sl.breaks.pop(); if(last.length){ sl.bonus.push(...last); toast(`Set ${n}’s ${last.length} song${last.length > 1 ? "s" : ""} moved to Bonus songs`); } }
      if(cg) audit(cg, `Set list changed to ${sl.sets.length} sets`); commit(); break; }
    case "pickTo": UI.pickTo = b.dataset.t === "b" ? "b" : +b.dataset.t; render(true); break;
    case "pickSort": UI.pickSort = b.dataset.t; render(true); break;
    case "pickSong": { const id = b.dataset.s, i = UI.pick.indexOf(id); if(i >= 0) UI.pick.splice(i, 1); else UI.pick.push(id); render(true); break; }
    case "pickClear": UI.pick = []; render(true); break;
    case "pickAdd": { const {g:cg, sl} = curSL(); slNorm(sl); const target = UI.pickTo === "b" ? sl.bonus : sl.sets[+UI.pickTo]; const n = UI.pick.length; target.push(...UI.pick); UI.pick = [];
      const T = slTarget(cg, sl), where = UI.pickTo === "b" ? "Bonus songs" : `Set ${+UI.pickTo + 1}`, d = setDur(target);
      toast(UI.pickTo !== "b" && T.per && d > T.per ? `Added ${n} to ${where}. It’s now ${mmss(d)}, ${mmss(d - T.per)} over the set length.` : `Added ${n} song${n > 1 ? "s" : ""} to ${where} (${mmss(d)})`);
      if(cg) audit(cg, `Added ${n} song${n > 1 ? "s" : ""} to ${where}`); commit(); break; }
    case "songSort": UI.songSort = b.dataset.t; render(true); break;
    case "fileOpen": { const f = fileById(b.dataset.fid); if(f) viewPdf(f.fname, () => fileBlob(f)); break; }
    case "pdfSave": { const m = UI.modal; const bl = m && await m.get(); if(bl) await saveBlob(bl, m.name); break; }
    case "pdfClose": UI.modal = UI.modal && UI.modal.back ? UI.modal.back : null; render(true); break;
    case "fileStd": { const f = fileById(b.dataset.fid); D.files.forEach(x => { if(x.kind === f.kind) x.std = x === f; }); toast(`“${f.name}” is now the standard`); commit(); break; }
    case "fileDelAsk": UI.confirmDel = b.dataset.fid; render(true); break;
    case "fileDelNo": UI.confirmDel = null; render(true); break;
    case "fileDel": { const f = fileById(b.dataset.fid); D.files = D.files.filter(x => x !== f); if(f.std){ const nx = D.files.find(x => x.kind === f.kind); if(nx) nx.std = true; } UI.confirmDel = null; saveWarned = false; toast(`Deleted “${f.name}”`); commit(); break; }
    case "addNote": { const inp = scope.querySelector(".note"); const t = inp?.value.trim(); if(!t) return; g.activity.unshift({d:TODAY, who:me().name, t}); commit(); break; }
    case "gotoSL": UI.view = "music"; UI.music = "setlists"; UI.setTab = "sets"; UI.slSel = "g:" + g.id; closeSheet(); render(false); window.scrollTo(0,0); break;
    case "music": UI.music = b.dataset.t; render(false); break;
    case "setTab": UI.setTab = b.dataset.t; render(true); break;
    case "importSL": { const {g:cg} = curSL(); const t = D.templates.find(x => x.id === (UI.form.importTpl || D.templates[0]?.id)); if(!cg || !t) return; cg.setlist = {sets:JSON.parse(JSON.stringify(t.sets)), breaks:t.breaks.slice()}; audit(cg, `Set list imported from “${t.name}”`); toast(`Imported “${t.name}”`); commit(); break; }
    case "saveTpl": { const {sl} = curSL(); const name = (UI.form.tplName || "").trim(); if(!name){ toast("Give it a name first"); return; } D.templates.push({id:uid("t"), name, sets:JSON.parse(JSON.stringify(sl.sets)), breaks:sl.breaks.slice()}); UI.form.tplName = ""; toast(`Saved “${name}” as a standard set list`); commit(); break; }
    case "delTpl": { const {t} = curSL(); D.templates = D.templates.filter(x => x !== t); UI.slSel = null; toast("Standard set list deleted"); commit(); break; }
    case "addSet": { const {sl} = curSL(); sl.sets.push([]); sl.breaks.push(15); commit(); break; }
    case "delSet": { const {sl} = curSL(); const i = +b.dataset.s; sl.sets.splice(i,1); sl.breaks.splice(Math.min(i, sl.breaks.length - 1), 1); commit(); break; }
    case "mv": { const {sl} = curSL(); const set = b.dataset.s === "b" ? sl.bonus : sl.sets[+b.dataset.s], i = +b.dataset.i, j = i + +b.dataset.d; [set[i], set[j]] = [set[j], set[i]]; commit(); break; }
    case "rmSong": { const {sl} = curSL(); (b.dataset.s === "b" ? sl.bonus : sl.sets[+b.dataset.s]).splice(+b.dataset.i,1); commit(); break; }
    case "slPdf": { const {g:cg, sl} = curSL(); const doc = buildPdf(cg, sl); if(!doc) return; const fn = `Yacht-A-Rock set list - ${cg.title}.pdf`; const dl = await dlP;
      if(dl){ try{ await dl.save({filename:fn, data:doc.output("blob")}); toast("Set list PDF saved"); }catch(err){ const code = err && err.code; if(code === "declined") return; if(code === "rate_limited"){ toast("A save is already waiting. Try again in a moment."); return; } doc.save(fn); } }
      else doc.save(fn);
      audit(cg, "Set list PDF downloaded"); save(); break; }
    case "slShare": { const {g:cg, sl} = curSL(); if(!cg || !sl) return;
      const to = M().filter(m => cg.needed[m.id] !== false).map(m => ({name:m.name, email:m.email, on:true}));
      if(cg.engineer){ const e = eng(cg.engineer.id); if(e) to.push({name:e.name + " (sound)", email:e.email, on:false}); }
      openMail({kind:"setlist", gid:cg.id, what:"Set list", doneKey:"setlist", fmt:"pdf", ctx:{g:cg, sl}, to, subj:`Yacht-A-Rock set list: ${cg.title}, ${fmtS(cg.date)}`, body:slMailBody(cg, sl, "pdf")}); break; }
    case "slShareOld": { const {g:cg, sl} = curSL(); const text = setlistText(cg, sl); const doc = buildPdf(cg, sl);
      try{ if(doc){ const file = new File([doc.output("blob")], `Yacht-A-Rock set list - ${cg.title}.pdf`, {type:"application/pdf"}); if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:"Yacht-A-Rock set list", text}); audit(cg, "Set list shared (PDF and text)"); save(); return; } } }catch(err){ if(err && err.name === "AbortError") return; }
      openLink(mailUrl("", `Yacht-A-Rock set list: ${cg.title}`, text)); toast("Opened email with the set list as text. Use Download PDF to attach the PDF."); audit(cg, "Set list emailed as text"); save(); break; }
    case "editSong": { const s = b.dataset.id === "new" ? {title:"",artist:"",dur:240,lead:[],backing:[],instr:[],notes:"",status:"active",pulledNote:""} : song(b.dataset.id); openSheet("song", s.id, {...JSON.parse(JSON.stringify(s)), durTxt:mmss(s.dur)}); break; }
    case "chip": { const k = b.dataset.k, p = b.dataset.p; UI.form[k] = UI.form[k].includes(p) ? UI.form[k].filter(x => x !== p) : [...UI.form[k], p]; render(true); break; }
    case "songStatus": UI.form.status = b.dataset.t; render(true); break;
    case "saveSong": { const f = UI.form; const dur = parseMmss(f.durTxt); if(!(f.title || "").trim()){ UI.msg = "Add a title."; render(true); return; } if(dur == null){ UI.msg = "Length should look like 4:00."; render(true); return; }
      const old = f.id ? song(f.id) : null, lenChanged = !old || old.dur !== dur;
      const data = {lenOk:lenChanged ? true : old.lenOk, lenNote:lenChanged ? "Length set by the band" : old.lenNote, title:f.title.trim(), artist:(f.artist || "").trim(), dur, lead:f.lead, backing:f.backing, instr:f.instr, notes:f.notes || "", status:f.status, pulledNote:f.status === "pulled" ? (f.pulledNote || "") : ""};
      if(f.id) Object.assign(song(f.id), data); else D.songs.push({id:uid("s"), ...data});
      closeSheet(); toast("Song saved"); commit(); break; }
    case "more": UI.more = b.dataset.t || null; render(false); window.scrollTo(0,0); break;
    case "editMember": { const m = b.dataset.id === "new" ? {name:"",nick:"",roles:[],email:"",phone:"",address:"",admin:false} : member(b.dataset.id); openSheet("member", m.id, JSON.parse(JSON.stringify(m))); break; }
    case "saveMember": { const f = UI.form; if(!(f.name || "").trim()){ UI.msg = "Add a name."; render(true); return; }
      const data = {name:f.name.trim(), nick:f.nick || "", roles:f.roles, email:f.email || "", phone:f.phone || "", address:f.address || "", admin:!!f.admin};
      if(f.id) Object.assign(member(f.id), data); else { const id = data.name.toLowerCase().replace(/[^a-z0-9]/g,"") + Math.random().toString(36).slice(2,4); D.members.push({id, title:"", ...data}); D.gigs.forEach(x => x.needed[id] = true); }
      closeSheet(); toast("Member saved"); commit(); break; }
    case "editEng": { const x = b.dataset.id === "new" ? {name:"",rate:300,phone:"",email:"",notes:""} : eng(b.dataset.id); openSheet("eng", x.id, {...x}); break; }
    case "saveEng": { const f = UI.form; if(!(f.name || "").trim()){ UI.msg = "Add a name."; render(true); return; }
      const data = {name:f.name.trim(), rate:Number(f.rate) || 0, phone:f.phone || "", email:f.email || "", notes:f.notes || ""};
      if(f.id) Object.assign(eng(f.id), data); else D.engineers.push({id:uid("e"), ...data});
      closeSheet(); toast("Engineer saved"); commit(); break; }
    case "payYear": UI.payYear = b.dataset.t; UI.openPerson = null; render(true); break;
    case "person": UI.openPerson = UI.openPerson === b.dataset.n ? null : b.dataset.n; render(true); break;
    case "newReh": openSheet("reh", null, {title:"Rehearsal", location:"Rehearsal studio", note:"", days:1, hours:3, opts:[{date:addDays(TODAY,5),time:"19:00"},{date:addDays(TODAY,6),time:"19:00"}]}); break;
    case "rehOptAdd": UI.form.opts.push({date:"",time:"19:00"}); render(true); break;
    case "rehOptDel": UI.form.opts.splice(+b.dataset.i,1); render(true); break;
    case "rehKind": UI.form.fixed = !!b.dataset.v; UI.msg = ""; render(true); break;
    case "saveReh": { const f = UI.form;
      if(f.fixed){ const o = f.opts[0]; if(!o || !o.date || o.date < TODAY){ UI.msg = "Pick a date from today on."; render(true); return; }
        const r = {id:uid("r"), title:f.title || "Rehearsal", location:f.location || "", note:f.note || "", days:1, hours:Math.max(0.5, Number(f.hours) || 3), sent:TODAY, options:[{date:o.date, time:o.time || ""}], votes:{}, chosen:{date:o.date, time:o.time || ""}, calSent:true, fixed:true};
        D.rehearsals.push(r); closeSheet(); UI.view = "home";
        toast(`Rehearsal set for ${fmtD(o.date)}. Calendar invites ${calLive() ? "sent to the band." + noEmailNote(M()) : "emailed to the band (simulated)"}`);
        commit(false); window.scrollTo(0,0); break; }
      const opts = f.opts.filter(o => o.date && o.date >= TODAY); if(!opts.length){ UI.msg = "Add at least one future date."; render(true); return; }
      const days = Math.max(1, Number(f.days) || 1);
      D.rehearsals.push({id:uid("r"), title:f.title || "Rehearsal", location:f.location || "", note:f.note || "", days, hours:Math.max(0.5, Number(f.hours) || 3), sent:TODAY, options:opts, votes:{}, chosen:null}); closeSheet(); UI.view = "home";
      if(mailLive()){ const ppl = M().filter(m => m.id !== UI.me); liveNotice(ppl, `Rehearsal poll: ${f.title || "Rehearsal"}`, `Hi all,\n\nWhich of these dates can you make for ${f.title || "rehearsal"}${f.location ? " at " + f.location : ""}?\n\n${opts.map(o => "- " + fmtLong(o.date) + (o.time ? ", " + fmtTime(o.time) : "")).join("\n")}\n\nPlease answer in the app by ${fmtLong(addDays(TODAY, days))}:\n${appLink()}\n\nThanks,\n${me().name}`, `Poll emailed to the band, answers due ${dueWord(addDays(TODAY, days))}.${noEmailNote(ppl)}`); }
      else toast(`Poll sent to the band, answers due ${dueWord(addDays(TODAY, days))} (simulated)`);
      commit(false); window.scrollTo(0,0); break; }
    case "rehRemind": { const r = D.rehearsals.find(x => x.id === b.dataset.id); r.reminded = true; commit(); const lag = M().filter(m => r.options.some(o => { const v = (r.votes[m.id] || {})[o.date]; return !v || v === "C"; })); textOpen(lag, `Reminder: please pick the dates you can make for ${r.title}: ${appLink()}`, "Text the ones still checking"); break; }
    case "pickReh": { const r = D.rehearsals.find(x => x.id === b.dataset.id); r.chosen = r.options.find(o => o.date === b.dataset.d); r.calSent = true; toast(`Rehearsal set for ${fmtD(r.chosen.date)}. Calendar invites ${calLive() ? "sent to the band" + noEmailNote(M()) : "emailed to the band (simulated)"}`); commit(); break; }
    case "lMv": { const arr = D.lists[b.dataset.k], i = +b.dataset.i, j = i + +b.dataset.d; [arr[i], arr[j]] = [arr[j], arr[i]]; commit(); break; }
    case "lDel": { const arr = D.lists[b.dataset.k]; if(arr.length <= 1){ toast("Keep at least one value"); return; } arr.splice(+b.dataset.i,1); commit(); break; }
    case "lAdd": { const k = b.dataset.k, v = (UI.form["new_" + k] || "").trim(); if(!v) return; if(D.lists[k].includes(v)){ toast("Already in the list"); return; } D.lists[k].push(v); UI.form["new_" + k] = ""; toast(`Added “${v}”`); commit(); break; }
    case "stageEdit": UI.stageEdit = !UI.stageEdit; render(true); break;
    case "stDel": D.stage.items = D.stage.items.filter(x => x.id !== b.dataset.id); commit(); break;
    case "stAdd": { const k = b.dataset.t; D.stage.items.push({id:uid("i"), label:k === "wedge" ? "MON" : "NEW", who:"", x:180, y:k === "box" ? 40 : k === "wedge" ? 184 : 120, kind:k}); commit(); break; }
    case "inMv": { const arr = D.stage.inputs, i = +b.dataset.i, j = i + +b.dataset.d; [arr[i], arr[j]] = [arr[j], arr[i]]; commit(); break; }
    case "inDel": D.stage.inputs.splice(+b.dataset.i,1); commit(); break;
    case "inAdd": D.stage.inputs.push(["","",""]); commit(); break;
  }
});
