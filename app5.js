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

