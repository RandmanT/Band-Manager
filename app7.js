function checkDone(g){
  if(g.stage === "Played" && payState(g).done){ g.stage = "Paid"; audit(g, "Everything paid. Marked paid"); setTimeout(() => toast("Everything’s paid. This gig moved to Paid."), 3300); }
}
function saveBlockouts(silent){
  const note = (UI.form.boNote || "").trim(), sel = UI.sel.slice();
  sel.forEach(d => D.blockouts.push({pid:UI.me, date:d, note}));
  D.rehearsals.filter(r => !r.chosen).forEach(r => r.options.forEach(o => { if(sel.includes(o.date)) (r.votes[UI.me] ||= {})[o.date] = "N"; }));
  const booked = D.gigs.filter(g => g.stage === "Booked" && sel.includes(g.date) && g.needed[UI.me] !== false);
  booked.forEach(g => audit(g, `${me().name} blocked out this booked date. Needs a sub or a lineup change.`));
  if(mailLive() && booked.length && admins().length) liveMail(admins(), `${me().name} blocked out a booked date`, `${me().name} just blocked out ${list(booked.map(g => fmtLong(g.date)))}, and ${list(booked.map(g => g.title))} is already booked. Needs a sub or a lineup change.${note ? `\n\nTheir note: ${note}` : ""}\n\n${appLink()}`, []);
  if(booked.length) setTimeout(() => textOpen(M().filter(m => m.admin), `Heads up: I just blocked out ${list(booked.map(g => fmtD(g.date)))}, and ${list(booked.map(g => g.title))} is already booked. - ${me().name}`, `${list(booked.map(g => g.title))} is already booked. Let Phil and Randy know`), silent ? 3400 : 0);
  else if(!silent) toast(`${sel.length} day${sel.length > 1 ? "s" : ""} blocked out`);
  UI.sel = []; UI.form.boNote = ""; if(!silent) commit();
}
document.addEventListener("keydown", e => { if((e.key === "Enter" || e.key === " ") && e.target.matches('[role="button"][data-a]')){ e.preventDefault(); e.target.click(); } if(e.key === "Escape"){ if(UI.modal){ UI.modal = null; render(true); } else if(UI.sheet){ closeSheet(); render(true); } } });
function setForm(el){
  const k = el.dataset.f, v = el.type === "checkbox" ? el.checked : el.value;
  if(k.startsWith("opt.")){ const [, i, key] = k.split("."); UI.form.opts[+i][key] = v; return; }
  if(k.startsWith("q.")){ const [, i, key] = k.split("."); UI.form.quote[+i][key] = key === "a" ? num(v) : v; return; }
  UI.form[k] = el.closest(".cur") ? String(num(v)) : v;
}
document.addEventListener("input", e => { const mEl = e.target.closest("[data-m]"); if(mEl && UI.modal){ UI.modal[mEl.dataset.m] = mEl.value; return; } const el = e.target.closest("[data-f]"); if(el) setForm(el); });
/* money fields fill from the right like a cash register: typing 5 0 gives $0.50 */
const curDigits = el => el.value.replace(/\D/g, "").replace(/^0+/, "");
function curSet(el, digits){ el.value = fmtCur(Number(digits.slice(0, 11) || 0) / 100); try{ el.setSelectionRange(el.value.length, el.value.length); }catch(_){} }
document.addEventListener("beforeinput", e => {
  const el = e.target; if(!el.closest || !el.closest(".cur")) return;
  const t = e.inputType || "";
  let d = curDigits(el);
  if(t === "insertText" || t === "insertReplacementText"){ d += String(e.data || "").replace(/\D/g, ""); }
  else if(t.startsWith("delete")){ d = el.selectionStart === 0 && el.selectionEnd === el.value.length ? "" : d.slice(0, -1); }
  else if(t === "insertFromPaste" || t === "insertFromDrop"){ const v = num(e.data || (e.dataTransfer && e.dataTransfer.getData("text")) || ""); d = String(Math.round(v * 100)); }
  else return;
  e.preventDefault(); curSet(el, d);
  el.dispatchEvent(new Event("input", {bubbles:true}));
}, true);
document.addEventListener("input", e => {
  const el = e.target; if(!el.closest || !el.closest(".cur") || e.isTrusted === false) return;
  curSet(el, curDigits(el));
}, true);
document.addEventListener("pointerdown", () => { UI.ptrDown = true; }, true);
/* Empty time fields start on the hour (:00) instead of the clock's current minutes.
   Starts an hour after the nearest earlier time already filled in (e.g. Doors after Load In), else the current hour. */
function primeTime(el){
  if(!el || el.tagName !== "INPUT" || el.type !== "time" || el.value) return;
  const all = [...(el.closest("form, .sheet, .card, body") || document).querySelectorAll('input[type="time"]')];
  const prev = all.slice(0, all.indexOf(el)).reverse().find(x => x.value);
  const h = String(prev ? (Number(prev.value.slice(0, 2)) + 1) % 24 : new Date().getHours()).padStart(2, "0");
  el.value = h + ":00";
  el.dispatchEvent(new Event("input", {bubbles:true}));
}
document.addEventListener("pointerdown", e => primeTime(e.target), true);
document.addEventListener("touchstart", e => primeTime(e.target), {capture:true, passive:true});
document.addEventListener("focusin", e => primeTime(e.target));
document.addEventListener("pointerup", () => setTimeout(() => { UI.ptrDown = false; if(UI.pendingRender && D){ UI.pendingRender = false; render(true); } }, 0), true);
document.addEventListener("pointercancel", () => { UI.ptrDown = false; }, true);
document.addEventListener("focusin", e => { const el = e.target; if(el.closest && el.closest(".cur")) setTimeout(() => { try{ el.setSelectionRange(el.value.length, el.value.length); }catch(_){} }, 0); });
document.addEventListener("click", e => { const sm = e.target.closest && e.target.closest("summary"); const d = sm && sm.parentElement; if(d && d.matches("details[data-k]")) UI.open[d.dataset.k] = !d.open; }, true);
document.addEventListener("toggle", e => { const d = e.target; if(d && d.matches && d.matches("details[data-k]")) UI.open[d.dataset.k] = d.open; }, true);
document.addEventListener("change", e => {
  const up = e.target.closest("[data-up]"); if(up){ handleUpload(up); return; }
  if(e.target.closest("[data-m]")) return;
  const fEl = e.target.closest("[data-f]");
  if(fEl){ setForm(fEl); if(fEl.dataset.f === "sound" && UI.editing) render(true); return; }
  const el = e.target.closest("[data-c]"); if(!el) return;
  const c = el.dataset.c, g = el.dataset.id ? gig(el.dataset.id) : null, i = +el.dataset.i;
  switch(c){
    case "me": UI.me = el.value; closeSheet(); UI.more = null; UI.sel = []; UI.boView = null; UI.changing = null; UI.slSel = null; UI.stageEdit = false; UI.builder = false; UI.pick = []; if(!isAdmin() && UI.music === "files") UI.music = "setlists"; save(); render(false); window.scrollTo(0,0); toast(`Now viewing as ${me().name}`); return;
    case "needed": g.needed[el.dataset.p] = el.checked; audit(g, `${member(el.dataset.p).name} marked ${el.checked ? "needed" : "not needed (reduced lineup)"}`); if(!el.checked && sendCal(g, el.dataset.p, "cancel")) audit(g, `Calendar cancellation emailed to ${member(el.dataset.p).name}`); break;
    case "alsoText": UI.alsoText = el.checked; return;
    case "bkIn": (UI.form.lineup ||= {})[el.dataset.id] = el.checked; return;
    case "txBody": if(UI.modal){ UI.modal.body = el.value; const a = document.getElementById("txGo"); if(a) a.href = groupSms(UI.modal.to.map(x => x.tel), el.value); } return;
    case "public": g.public = el.value; audit(g, `Website listing set to “${el.options[el.selectedIndex].text}”`); if(g.stage === "Booked"){ g.cal = el.value === "hide" ? "none" : "on"; audit(g, el.value === "hide" ? "Removed from website calendar" : "Website calendar updated"); toast(webLive() ? "Website calendar updated" : calLive() ? "Saved. The website calendar isn’t connected yet." : "Website calendar updated (simulated)"); } break;
    case "desc": g.description = el.value; audit(g, "Website description edited"); if(g.stage === "Booked" && g.cal === "on") toast(webLive() ? "Website calendar updated" : calLive() ? "Saved. The website calendar isn’t connected yet." : "Website calendar updated (simulated)"); break;
    case "vs": (g.venueSound ||= {})[el.dataset.k] = el.value.trim(); audit(g, `Venue sound contact ${el.dataset.k} updated`); break;
    case "engineer": g.engineer = el.value ? {id:el.value, status:"asked"} : null; if(g.engineer){ audit(g, `Asked ${eng(el.value).name} to run sound`); toast(mailLive() ? `${eng(el.value).name} marked as asked. Use Email or Text under Sound to send the details.` : `Request sent to ${eng(el.value).name} (simulated)`); } break;
    case "recv": g.close.received = num(el.value); break;
    case "recvDate": g.close.recvDraft = el.value; break;
    case "bandDate": g.close.bandDraft = el.value; break;
    case "engDate": g.close.engDraft = el.value; break;
    case "docStage": g.docStage = el.value; break;
    case "docInput": g.docInput = el.value; break;
    case "slBrk": { const {sl} = curSL(); slNorm(sl); sl.brk = Math.max(0, Number(el.value) || 0); sl.breaks = sl.breaks.map(() => sl.brk); break; }
    case "slShow": { const {sl} = curSL(); sl.showMin = Math.max(15, Number(el.value) || 180); break; }
    case "fileName": { const f = fileById(el.dataset.fid); if(f && el.value.trim()) f.name = el.value.trim(); break; }
    case "method": g.close.method = el.value; break;
    case "expCat": g.close.expenses[i].cat = el.value; break;
    case "expAmt": g.close.expenses[i].amount = num(el.value); break;
    case "expNote": g.close.expenses[i].note = el.value; break;
    case "tipAmt": g.close.tipAmt = num(el.value); break;
    case "payAmt": g.close.override[el.dataset.k] = num(el.value); break;
    case "pmMethod": UI.payDraft.method = el.value; return;
    case "mtSubj": case "mtBody": { const k = el.dataset.k; D.mailTpl ||= {}; const t = D.mailTpl[k] = Object.assign({}, mailTpl(k)); t[el.dataset.c === "mtSubj" ? "subj" : "body"] = el.value; save(); return; }
    case "pmDate": UI.payDraft.date = el.value; return;
    case "tplPick": UI.slSel = "t:" + el.value; UI.builder = false; render(true); return;
    case "slPick": UI.slSel = el.value; render(true); return;
    case "brk": { const {sl} = curSL(); sl.breaks[i] = Math.max(0, Number(el.value) || 0); break; }
    case "addSong": { const {sl} = curSL(); if(el.value){ sl.sets[+el.dataset.s].push(el.value); toast("Song added"); } break; }
    case "tplRename": { const {t} = curSL(); if(el.value.trim()) t.name = el.value.trim(); break; }
    case "setWebCal": D.settings.webCal = el.value.trim(); toast(el.value.trim() ? "Website calendar ID saved" : "Website calendar turned off"); break;
    case "setSponsor": D.settings.sponsor = el.checked; toast(el.checked ? "Sponsor field turned on" : "Sponsor field turned off"); break;
    case "stLabel": D.stage.items.find(x => x.id === el.dataset.id).label = el.value; break;
    case "stWho": D.stage.items.find(x => x.id === el.dataset.id).who = el.value; break;
    case "inEdit": D.stage.inputs[i][+el.dataset.j] = el.value; break;
  }
  if(UI.ptrDown){ save(); UI.pendingRender = true; } else commit();
});
/* stage plot dragging */
let drag = null;
document.addEventListener("pointerdown", e => {
  const gEl = e.target.closest("[data-drag]"); if(!gEl) return;
  const svg = document.getElementById("stagesvg"); drag = {id:gEl.dataset.drag, el:gEl, svg}; gEl.setPointerCapture?.(e.pointerId); e.preventDefault();
});
document.addEventListener("pointermove", e => {
  if(!drag) return;
  const pt = drag.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  const p = pt.matrixTransform(drag.svg.getScreenCTM().inverse());
  const it = D.stage.items.find(x => x.id === drag.id);
  it.x = Math.round(Math.max(20, Math.min(340, p.x))); it.y = Math.round(Math.max(20, Math.min(195, p.y)));
  drag.el.setAttribute("transform", `translate(${it.x},${it.y})`);
});
document.addEventListener("pointerup", () => { if(drag){ drag = null; save(); } });

/* ---------- live mode: Google Sheet storage and PIN sign-in ---------- */
const TOKEN_KEY = "yar-live-token";
const SYNC_COLLS = ["gigs","members","subs","engineers","songs","templates","rehearsals","blockouts","payments","files"];
const SINGLE_KEYS = ["settings","lists","rank","stage","mailTpl"];
const LIVE = {calOn:false, token:null, snap:null, rev:0, pending:false, inFlight:false, timer:null, failed:false, poll:null, names:null, pickId:null, err:""};
const recIdOf = (c, r) => c === "blockouts" ? r.pid + "|" + r.date : r.id;
/* Inside Google's page: google.script.run. Anywhere else (GitHub Pages): POST to the script's web address.
   Google's sign-in cookies are left out on purpose, which avoids the multiple-accounts error. */
const API_URL = window.YAR_API || "";
const inGoogle = () => typeof google !== "undefined" && google.script && google.script.run;
const pageUrl = () => inGoogle() ? "" : location.origin + location.pathname;
async function call(fn, ...args){
  if(inGoogle()) return new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(rej)[fn](...args));
  if(!/^https:/.test(API_URL)) throw new Error("This page doesn’t know the band server’s address yet.");
  let r;
  try{ r = await fetch(API_URL, {method:"POST", body:JSON.stringify({fn, args}), headers:{"Content-Type":"text/plain;charset=utf-8"}, credentials:"omit", redirect:"follow"}); }
  catch(e){ throw new Error("Couldn’t reach the band server. Check your connection and try again."); }
  let j; try{ j = await r.json(); }catch(e){ throw new Error("The band server sent back something unexpected (" + r.status + ")."); }
  if(!j.ok) throw new Error(j.error || "Something went wrong.");
  return j.result;
}
const isSignin = e => /SIGNIN/.test(String(e && e.message || e));
function tokGet(){ try{ return localStorage.getItem(TOKEN_KEY); }catch(e){ return LIVE.token; } }
function tokSet(t){ LIVE.token = t; try{ t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); }catch(e){} }

function snapOf(){
  const s = {};
  SYNC_COLLS.forEach(c => { s[c] = {}; (D[c] || []).forEach(r => { const rr = c === "files" ? Object.assign({}, r, {data:undefined}) : r; s[c][recIdOf(c, r)] = JSON.stringify(rr); }); });
  SINGLE_KEYS.forEach(k => s["$" + k] = JSON.stringify(D[k] === undefined ? null : D[k]));
  return s;
}
function diffSnap(){
  const now = snapOf(), ch = {up:{}, del:{}, single:{}}; let n = 0;
  SYNC_COLLS.forEach(c => {
    for(const id in now[c]) if(LIVE.snap[c][id] !== now[c][id]){ (ch.up[c] ||= []).push(JSON.parse(now[c][id])); n++; }
    for(const id in LIVE.snap[c]) if(!(id in now[c])){ (ch.del[c] ||= []).push(id); n++; }
  });
  SINGLE_KEYS.forEach(k => { if(now["$" + k] !== LIVE.snap["$" + k]){ ch.single[k] = JSON.parse(now["$" + k]); n++; } });
  return {ch, n, now};
}
function syncStatus(t, bad){ const el = document.getElementById("sync"); if(el){ el.textContent = t; el.classList.toggle("bad", !!bad); } }
function save(){
  if(!D || !LIVE.snap) return;
  LIVE.pending = true; syncStatus("Saving…");
  clearTimeout(LIVE.timer); LIVE.timer = setTimeout(flush, 400);
}
async function flush(){
  if(LIVE.inFlight){ LIVE.pending = true; return; }
  const {ch, n, now} = diffSnap();
  if(!n){ LIVE.pending = false; syncStatus(LIVE.failed ? "" : "Saved"); return; }
  LIVE.inFlight = true; LIVE.pending = false;
  try{
    const r = await call("apiSave", LIVE.token, ch);
    LIVE.snap = now; LIVE.rev = r.rev; LIVE.failed = false;
    syncStatus("Saved");
    if(r.cal && r.cal.err && isAdmin()) toast("Saved, but Google Calendar didn’t update: " + r.cal.err);
  }catch(e){
    if(isSignin(e)){ LIVE.inFlight = false; return signedOut("You were signed out. Sign in again to keep going."); }
    LIVE.failed = true; syncStatus("Not saved yet. Retrying…", true);
    setTimeout(flush, 5000);
  }finally{ LIVE.inFlight = false; }
  if(LIVE.pending) flush();
}
async function flushNow(){ clearTimeout(LIVE.timer); await flush(); while(LIVE.inFlight) await new Promise(r => setTimeout(r, 150)); }

function applyLoad(r){
  const base = seed();
  D = {};
  SYNC_COLLS.forEach(c => D[c] = r.data[c] || []);
  SINGLE_KEYS.forEach(k => D[k] = k in r.data ? r.data[k] : null);
  UI.me = r.me; LIVE.rev = r.rev; LIVE.calOn = !!r.calOn; LIVE.url = r.url || ""; LIVE.mailOn = !!r.mailOn; LIVE.from = r.from || "";
  if(r.cal) D.gigs.forEach(g => {
    const st = r.cal["gig|" + g.id]; if(!st) return;
    g.ical = Object.assign({}, g.ical); g.icalAt = Object.assign({}, g.icalAt);
    for(const mid in st){ g.ical[mid] = st[mid].kind; if(st[mid].at) g.icalAt[mid] = st[mid].at; }
  });
  if(r.admin) LIVE.snap = snapOf();
  let missing = false;
  SINGLE_KEYS.forEach(k => { if(D[k] == null && k !== "mailTpl"){ D[k] = base[k]; missing = true; } });
  if(r.fresh && r.admin){ D.songs = base.songs; missing = true; }
  if(!r.admin) LIVE.snap = snapOf();
  else if(missing) save();
}
async function boot(){
  LIVE.token = tokGet();
  if(!LIVE.token) return showLogin();
  document.getElementById("app").innerHTML = `<div class="greet" style="padding-top:40px">Loading…</div>`;
  try{
    applyLoad(await call("apiLoad", LIVE.token, pageUrl()));
    render(false); startPoll();
  }catch(e){
    if(isSignin(e)) return signedOut();
    document.getElementById("app").innerHTML = `<div class="wrap"><div class="card" style="margin-top:40px"><div class="gt">Couldn’t load the band’s data.</div><p class="hint">${esc(String(e && e.message || e))}</p><button class="btn primary" onclick="boot()">Try again</button></div></div>`;
  }
}
function startPoll(){
  clearInterval(LIVE.poll);
  LIVE.poll = setInterval(refresh, 90000);
}
async function refresh(){
  if(!D || LIVE.pending || LIVE.inFlight || UI.modal || document.hidden) return;
  const a = document.activeElement; if(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
  try{
    const rev = await call("apiRev", LIVE.token);
    if(rev === LIVE.rev || LIVE.pending || LIVE.inFlight) return;
    const r = await call("apiLoad", LIVE.token, pageUrl());
    if(LIVE.pending || LIVE.inFlight) return;
    applyLoad(r); render(true);
  }catch(e){ if(isSignin(e)) signedOut("You were signed out. Sign in again to keep going."); }
}
document.addEventListener("visibilitychange", () => { if(!document.hidden) refresh(); });

/* sign-in screens */
function signedOut(msg){ tokSet(null); D = null; LIVE.snap = null; clearInterval(LIVE.poll); showLogin(msg); }
async function showLogin(msg){
  LIVE.err = msg || ""; LIVE.pickId = null;
  const app = document.getElementById("app");
  app.innerHTML = loginHtml(true);
  try{ LIVE.names = await call("apiNames"); }catch(e){ LIVE.names = []; LIVE.err = "Couldn’t reach the band’s data. Check your connection and reload."; }
  app.innerHTML = loginHtml(false);
}
function loginHtml(loading){
  const p = LIVE.pickId && (LIVE.names || []).find(x => x.id === LIVE.pickId);
  let h = `<header class="top"><div class="toprow"><div class="brand"><img class="logo" alt="Yacht-A-Rock" src="${LOGO}"><span class="sub">Band<br>manager</span></div></div></header><div class="wrap" style="padding-top:24px">`;
  if(LIVE.err) h += `<div class="warnbox bad" style="background:var(--surface);margin-bottom:12px">${esc(LIVE.err)}</div>`;
  if(loading) return h + `<div class="greet">Loading…</div></div>`;
  if(!p){
    h += `<div class="card"><div class="gt disp" style="font-weight:400;font-size:20px">Who are you?</div><div class="more" style="margin-top:12px">${(LIVE.names || []).map(n => `<button data-l="pick" data-id="${esc(n.id)}">${esc(n.name)}<span>›</span></button>`).join("")}</div></div>`;
  } else {
    h += `<div class="card"><div class="gt disp" style="font-weight:400;font-size:20px">Hi, ${esc(p.name)}</div><form id="pinForm" class="form" style="margin-top:12px"><label class="field">Your 6-digit PIN<input class="inp" id="pinIn" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="current-password" style="font-size:24px;letter-spacing:8px;text-align:center"></label><button class="btn primary block" type="submit">Sign in</button><button class="btn block" type="button" data-l="back">Not ${esc(p.name)}?</button><p class="hint">Forgot it? Ask Phil to set a new one.</p></form></div>`;
  }
  return h + `</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-l]"); if(!b) return;
  if(b.dataset.l === "pick"){ LIVE.pickId = b.dataset.id; LIVE.err = ""; document.getElementById("app").innerHTML = loginHtml(false); document.getElementById("pinIn")?.focus(); }
  if(b.dataset.l === "back"){ LIVE.pickId = null; LIVE.err = ""; document.getElementById("app").innerHTML = loginHtml(false); }
});
document.addEventListener("submit", async e => {
  if(e.target.id !== "pinForm") return;
  e.preventDefault();
  const pin = document.getElementById("pinIn").value.trim(), btn = e.target.querySelector("[type=submit]");
  btn.disabled = true; btn.textContent = "Checking…";
  try{
    const r = await call("apiLogin", LIVE.pickId, pin);
    if(!r.ok){ LIVE.err = r.msg; document.getElementById("app").innerHTML = loginHtml(false); document.getElementById("pinIn")?.focus(); return; }
    tokSet(r.token); LIVE.err = ""; boot();
  }catch(err){ LIVE.err = "Couldn’t sign in. Check your connection and try again."; document.getElementById("app").innerHTML = loginHtml(false); }
});

/* PDFs live in the band's Google Drive */
const fileCache = {};
const fileBlob = async f => {
  if(f.data) return dataBlob(f.data);
  if(!fileCache[f.id]){ try{ fileCache[f.id] = "data:application/pdf;base64," + await call("apiGetFile", LIVE.token, f.id); }catch(e){ toast("Couldn’t load that file."); return null; } }
  return dataBlob(fileCache[f.id]);
};
function handleUpload(el){
  const f = el.files && el.files[0], kind = el.dataset.up; if(!f) return;
  if(!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)){ toast("Pick a PDF file"); return; }
  if(f.size > 20 * 1048576){ toast("That PDF is over 20 MB. Make it smaller and try again."); return; }
  const r = new FileReader();
  r.onload = async () => {
    toast(`Uploading “${f.name}”…`);
    const meta = {id:uid("f"), kind, name:f.name.replace(/\.pdf$/i, ""), fname:f.name, added:TODAY, std:!D.files.some(x => x.kind === kind && x.std)};
    try{
      await flushNow();
      const rec = await call("apiUploadFile", LIVE.token, meta, String(r.result).split(",")[1]);
      fileCache[rec.id] = r.result;
      if(rec.std) D.files.forEach(x => { if(x.kind === kind) x.std = false; });
      D.files.push(rec); LIVE.snap = snapOf(); toast(`Stored “${f.name}”`); render(true);
    }catch(e){ toast("Upload didn’t work. Try again."); }
  };
  r.readAsDataURL(f);
}
async function setPinFor(id){
  const el = document.getElementById("pinNew"), v = (el && el.value || "").trim();
  if(!/^\d{6}$/.test(v)){ toast("A PIN must be exactly 6 digits"); return; }
  try{ await flushNow(); await call("apiSetPin", LIVE.token, id, v); el.value = ""; toast(`PIN set for ${member(id).name}. Give it to them in person or by text.`); }
  catch(e){ toast(isSignin(e) ? "Sign in again first." : String(e.message || e).replace(/^Error: /, "")); }
}
const pinBox = id => member(id) ? `<div class="card" style="margin-top:14px"><div class="gt">PIN for ${esc(member(id).name)}</div><p class="hint">Set a new 6-digit PIN. It signs them out on their other devices.</p><div class="row2" style="align-items:end"><label class="field" style="flex:1 1 160px">New PIN<input class="inp" id="pinNew" type="text" inputmode="numeric" maxlength="6" autocomplete="off"></label><button class="btn primary" data-a="setPin" data-id="${esc(id)}">Set PIN</button></div></div>` : "";

/* Real email from the band's Gmail. people: [{name, email}]; atts: [{name, get, fid?}] */
const blobB64 = bl => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(bl); });
async function liveMail(people, subj, body, atts, copyMe){
  const to = people.map(p => String((p && p.email) || "").trim()).filter(Boolean);
  if(!to.length) return {ok:false, err:"Nobody has an email address on file."};
  try{
    const out = [];
    for(const a of (atts || [])){
      if(a.fid && isAdmin()){ out.push({name:a.name, fid:a.fid}); continue; }
      const bl = await a.get(); if(!bl) throw new Error(`Couldn’t make “${a.name}”.`);
      out.push({name:a.name, b64:await blobB64(bl)});
    }
    await flushNow();
    const r = await call("apiSendMail", LIVE.token, {to, subj, body, atts:out, copyMe:!!copyMe});
    return {ok:true, sent:r.sent, copied:r.copied, left:r.left};
  }catch(e){
    if(isSignin(e)) return {ok:false, err:"You were signed out. Sign in again and resend."};
    return {ok:false, err:String(e && e.message || e).replace(/^Error: /, "")};
  }
}
/* Fire-and-forget notices (availability request, poll, alerts): report the result in a toast. */
function liveNotice(people, subj, body, okMsg){
  liveMail(people, subj, body, [], true).then(r => toast(r.ok ? okMsg + (r.copied ? " A copy went to you." : "") : "Email didn’t send: " + r.err));
}

boot();

