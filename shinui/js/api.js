// שכבת הנתונים. שני מצבים עם אותו ממשק:
// live - Supabase (כניסה בקוד למייל, הרשאות שורה במסד)
// demo - הכל נשמר במכשיר בלבד (כל עוד אין חיבור מוגדר)
// בשני המצבים: כל כתיבה נשמרת קודם במכשיר, ואז נשלחת. אם אין חיבור, היא מחכה בתור ונשלחת אחר כך.
import { CONFIG } from './config.js';

const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

const LIVE = !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
const K = { session: 'ls.session', cache: 'ls.cache', queue: 'ls.queue', demo: 'ls.demo' };

let session = LS.get(K.session, null);
const listeners = new Set();
const emit = (e) => listeners.forEach((f) => f(e));

// ===== Supabase דרך HTTP, בלי ספריות =====
// כתיבה נשלחת עם keepalive (6.12): כך היא מגיעה לשרת גם כשהאפליקציה יורדת לרקע או נסגרת באמצע. מוגבל ל-64KB, ולכן רק לגוף קטן, ואם הדפדפן מסרב - שוב בלי
async function http(path, { method = 'GET', body, auth = true, prefer, keep = false } = {}) {
  const h = { apikey: CONFIG.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
  if (auth && session) h.Authorization = 'Bearer ' + session.access_token;
  if (prefer) h.Prefer = prefer;
  const b = body === undefined ? undefined : JSON.stringify(body);
  const ka = keep && b && b.length < 50000;
  let r;
  try { r = await fetch(CONFIG.SUPABASE_URL + path, { method, headers: h, body: b, keepalive: ka || undefined }); }
  catch (e) { if (!ka) throw e; r = await fetch(CONFIG.SUPABASE_URL + path, { method, headers: h, body: b }); }
  if (r.status === 401 && auth && session) {
    await refresh();
    h.Authorization = 'Bearer ' + session.access_token;
    r = await fetch(CONFIG.SUPABASE_URL + path, { method, headers: h, body: b });
  }
  const txt = await r.text();
  const data = txt ? JSON.parse(txt) : null;
  if (!r.ok) { const e = new Error((data && (data.msg || data.message || data.error_description)) || r.statusText); e.status = r.status; throw e; }
  return data;
}

function keepSession(d) {
  session = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000, user: { id: d.user.id, email: d.user.email } };
  LS.set(K.session, session);
}

let refreshing = null;
async function refresh() {
  if (!session) throw new Error('no session');
  if (!refreshing) refreshing = (async () => {
    try {
      const d = await http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: session.refresh_token } });
      keepSession(d);
    } catch (e) {
      if (e.status === 400 || e.status === 401) { session = null; LS.del(K.session); emit('logout'); }
      throw e;
    } finally { refreshing = null; }
  })();
  return refreshing;
}

async function ensureFresh() {
  if (session && session.expires_at - Date.now() < 60000) await refresh();
}

// ===== תור כתיבה =====
let queue = LS.get(K.queue, []);
let flushing = false;
async function keepCoachLetter(op) {
  const uid = session && session.user && session.user.id;
  const r = await http(`/rest/v1/c2_steps?user_id=eq.${uid}&step=eq.diag&select=data`);
  const srv = r && r[0] && r[0].data && r[0].data.coach_letter;
  if (!srv) return;
  const d = op.row.data || {};
  if (d.coach_letter && String(d.coach_letter.at || '') >= String(srv.at || '')) return;
  op.row = { ...op.row, data: { ...d, coach_letter: srv } };
  if (cache && cache.steps && cache.steps.diag && !cache.steps.diag.coach_letter) { cache.steps.diag = { ...cache.steps.diag, coach_letter: srv }; saveCache(); }
}
// פעולות שנשלחו לאחרונה, עם הזמן שבו השרת אישר אותן (6.12). load() ממזג מחדש כל מה שאושר אחרי שהקריאה מהשרת התחילה,
// כי ייתכן שהקריאה ראתה את המצב שלפני הכתיבה. בלי זה, חזרה לאפליקציה אחרי הרקע הציגה טופס ריק, והקלדה נוספת דרסה בשרת
let sent = [];
function enqueue(op) {
  // פעולה חדשה לאותו מפתח מחליפה פעולה ישנה שעוד לא נשלחה
  queue = queue.filter((q) => q.key !== op.key);
  queue.push(op);
  LS.set(K.queue, queue);
  flush();
}
async function flush() {
  if (!LIVE || flushing || !queue.length || !session) return;
  flushing = true;
  try {
    while (queue.length) {
      const op = queue[0];
      await ensureFresh();
      if (op.kind === 'upsert') {
        // מכתב המאמנת (7.12): השרת כותב אותו ל-c2_steps.diag.coach_letter. לפני כל כתיבה של האבחון קוראים מחדש מהשרת ושומרים את המכתב, כדי שעותק מקומי ישן לא ימחק אותו
        if (op.table === 'c2_steps' && op.row && op.row.step === 'diag') await keepCoachLetter(op);
        await http(`/rest/v1/${op.table}?on_conflict=${op.conflict}`, { method: 'POST', body: op.row, prefer: 'resolution=merge-duplicates,return=minimal', keep: true });
      } else if (op.kind === 'patch') {
        await http(`/rest/v1/${op.table}?${op.filter}`, { method: 'PATCH', body: op.row, prefer: 'return=minimal', keep: true });
      } else if (op.kind === 'insert') {
        await http(`/rest/v1/${op.table}`, { method: 'POST', body: op.row, prefer: 'return=minimal', keep: true });
      }
      const now = Date.now(); sent = sent.filter((x) => now - x.at < 10 * 60e3); sent.push({ op, at: now });
      // מוחקים בדיוק את הפעולה שנשלחה. אם בינתיים נכנסה פעולה חדשה לאותו מפתח (למשל סגירת יום מיד אחרי שמירה), היא נשארת בתור ונשלחת (תיקון 12.11)
      const at = queue.indexOf(op); if (at >= 0) queue.splice(at, 1);
      LS.set(K.queue, queue);
    }
    emit('synced');
  } catch (e) {
    emit(navigator.onLine === false ? 'offline' : 'save-error');
    setTimeout(() => { flushing = false; flush(); }, 15000);
    return;
  }
  flushing = false;
}
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => flush());
  setInterval(() => flush(), 60000);
}

// ===== מטמון מקומי =====
let cache = LS.get(K.cache, null);
const saveCache = () => LS.set(K.cache, cache);
const emptyData = () => ({ profile: null, foundation: {}, days: {}, weeks: {}, settings: {}, wfb: [], cw: {}, lp: {}, tester: false, steps: {} });

const demoVoice = {};
const stripKeys = (o) => { const r = { ...o }; delete r.user_id; delete r.updated_at; return r; };

export const api = {
  live: LIVE,
  on(f) { listeners.add(f); return () => listeners.delete(f); },
  pending() { return queue.length; },

  // לחיצה על הקישור במייל מחזירה לכאן עם #access_token=... בכתובת
  async fromLink() {
    if (!LIVE || !location.hash.includes('access_token=')) return false;
    const q = new URLSearchParams(location.hash.slice(1));
    const tmp = { access_token: q.get('access_token'), refresh_token: q.get('refresh_token'), expires_in: +q.get('expires_in') || 3600 };
    session = { ...tmp, expires_at: Date.now() + tmp.expires_in * 1000, user: null };
    try { const u = await http('/auth/v1/user'); keepSession({ ...tmp, user: u }); } catch { session = null; }
    history.replaceState(null, '', location.pathname + '#/today');
    return !!session;
  },

  // הטוקן של ההתחברות, מרוענן אם צריך. המאמנת הדיגיטלית (js/coach.js) שולחת אותו רק לפונקציית coach בפרויקט שלנו (6.12)
  async token() {
    if (!LIVE || !session) return null;
    try { await ensureFresh(); } catch { return null; }
    return session ? session.access_token : null;
  },

  user() {
    if (!LIVE) return LS.get(K.demo, null) ? { id: 'demo', email: (LS.get(K.demo).email) } : null;
    return session ? session.user : null;
  },

  async sendCode(email) {
    email = email.trim().toLowerCase();
    if (!LIVE) return true;
    try {
      await http('/auth/v1/otp', { method: 'POST', auth: false, body: { email, create_user: true, options: { email_redirect_to: location.origin + location.pathname } } });
    } catch (e) {
      // המסד מסרב ליצור משתמשת שלא נמצאת ברשימת המוזמנות (בוגרות וחברות מועדון)
      if (/database error|not_invited|saving new user/i.test(e.message)) { const x = new Error('not_invited'); x.code = 'not_invited'; throw x; }
      throw e;
    }
    return true;
  },

  // הכפתור במייל מביא ל-#th=... והכניסה קורית רק כשהיא לוחצת, כדי שסורקי מייל לא ״ישתמשו״ בקוד
  async verifyHash(th) {
    let last;
    for (const type of ['email', 'magiclink', 'signup']) {
      try { const d = await http('/auth/v1/verify', { method: 'POST', auth: false, body: { type, token_hash: th } }); keepSession(d); return true; } catch (e) { last = e; }
    }
    throw last;
  },

  async verify(email, code) {
    email = email.trim().toLowerCase();
    if (!LIVE) {
      LS.set(K.demo, { email });
      cache = emptyData();
      cache.profile = { id: 'demo', email, full_name: '', kind: 'graduate', share_journal: false, terms_at: null, beings: [], is_admin: true, created_at: new Date().toISOString() };
      saveCache();
      return true;
    }
    const d = await http('/auth/v1/verify', { method: 'POST', auth: false, body: { type: 'email', email, token: code.trim() } });
    keepSession(d);
    return true;
  },

  async logout() {
    if (LIVE && session) { try { await http('/auth/v1/logout', { method: 'POST' }); } catch {} }
    session = null; cache = null; queue = [];
    [K.session, K.cache, K.queue, K.demo].forEach(LS.del);
  },

  // טוען הכל פעם אחת. אם אין חיבור, עובדים מהמטמון.
  async load() {
    if (!LIVE) { cache = cache || emptyData(); return cache; }
    const uid = session.user.id;
    try {
      await ensureFresh();
      const t0 = Date.now();
      const [pr, fo, ds, ws, st, fb] = await Promise.all([
        http(`/rest/v1/profiles?id=eq.${uid}&select=*`),
        http(`/rest/v1/foundation?user_id=eq.${uid}&select=*`),
        http(`/rest/v1/days?user_id=eq.${uid}&select=*&order=day.desc&limit=400`),
        http(`/rest/v1/weeks?user_id=eq.${uid}&select=*&order=week_start.desc&limit=60`),
        http(`/rest/v1/settings?select=*`),
        http(`/rest/v1/weekly_feedback?user_id=eq.${uid}&select=*&order=week_start.desc&limit=20`).catch(() => []), // משוב שבועי (20.11)
      ]);
      // מחזור 2 (6.12): אילו שבועות נפתחו (בשרת), ובאילו שיעורים צפתה בפורטל. רק למי שמסומנת מחזור 2
      const c2 = pr[0] && pr[0].cohort >= 2;
      const [cw, lp, tt, sp] = c2 ? await Promise.all([
        http(`/rest/v1/cohort_weeks?user_id=eq.${uid}&select=week,unlocked_at`).catch(() => null),
        http(`/rest/v1/lesson_progress?user_id=eq.${uid}&select=lesson,watched_at`).catch(() => null),
        http(`/rest/v1/cohort_testers?select=email`).catch(() => []),
        http(`/rest/v1/c2_steps?user_id=eq.${uid}&select=step,data`).catch(() => null), // שלב 1 (6.12): האבחון וההדמיה
      ]) : [[], [], [], []];
      const fresh = emptyData();
      fresh.profile = pr[0] || null;
      fresh.foundation = fo[0] ? stripKeys(fo[0]) : {};
      ds.forEach((d) => { fresh.days[d.day] = stripKeys(d); });
      ws.forEach((w) => { fresh.weeks[w.week_start] = stripKeys(w); });
      fresh.settings = st[0] || {};
      fresh.wfb = fb || [];
      // בלי רשת לחלק הזה - נשארים עם מה שהיה במטמון, כדי לא לנעול שבוע שכבר נפתח
      if (cw) cw.forEach((r) => { fresh.cw[r.week] = r.unlocked_at; }); else fresh.cw = { ...((cache && cache.cw) || {}) };
      if (lp) lp.forEach((r) => { if (r.watched_at) fresh.lp[r.lesson] = r.watched_at; }); else fresh.lp = { ...((cache && cache.lp) || {}) };
      fresh.tester = !!(tt && tt.length);
      if (sp) sp.forEach((r) => { fresh.steps[r.step] = r.data || {}; }); else fresh.steps = { ...((cache && cache.steps) || {}) };
      // מה שעוד מחכה בתור גובר על מה שבשרת. לפניו - מה שהשרת אישר בזמן שהקריאה רצה (6.12)
      [...sent.filter((x) => x.at >= t0).map((x) => x.op), ...queue].forEach((q) => {
        if (q.table === 'days') fresh.days[q.row.day] = { ...(fresh.days[q.row.day] || {}), ...q.row };
        if (q.table === 'weeks') fresh.weeks[q.row.week_start] = { ...(fresh.weeks[q.row.week_start] || {}), ...q.row };
        if (q.table === 'foundation') fresh.foundation = { ...fresh.foundation, ...q.row };
        if (q.table === 'profiles') fresh.profile = { ...fresh.profile, ...q.row };
        if (q.table === 'c2_steps') fresh.steps[q.row.step] = q.row.step === 'diag' && fresh.steps.diag && fresh.steps.diag.coach_letter && !(q.row.data || {}).coach_letter ? { ...q.row.data, coach_letter: fresh.steps.diag.coach_letter } : q.row.data; // מכתב המאמנת שבשרת לא נעלם מהתצוגה בזמן שכתיבה ממתינה
      });
      cache = fresh; saveCache();
      http(`/rest/v1/profiles?id=eq.${uid}`, { method: 'PATCH', body: { last_seen_at: new Date().toISOString() }, prefer: 'return=minimal' }).catch(() => {});
      flush();
    } catch (e) {
      if (!cache) throw e;
      emit('offline');
    }
    return cache;
  },

  data() { return cache; },

  // מחזור 2 (6.12): פתיחת שבוע. השרת בודק הכול (מחזור, שבוע קודם, שבוע מאז שנפתח, צפייה), כך שבכל מכשיר נפתח אותו דבר.
  // confirm = הכפתור ״צפיתי בשיעור״ (נרשם כצפייה גם בפורטל). מחזיר { ok, why, opens }
  async weekUnlock(week, confirm = false) {
    if (!LIVE) { const now = new Date().toISOString(); if (confirm) cache.lp[week] = cache.lp[week] || now; if (!cache.lp[week]) return { ok: false, why: 'not_watched' }; cache.cw[week] = cache.cw[week] || now; saveCache(); return { ok: true, week }; }
    await ensureFresh();
    const r = await http('/rest/v1/rpc/cohort_week_unlock', { method: 'POST', body: { p_week: week, p_confirm: !!confirm } });
    if (r && r.ok) { const now = new Date().toISOString(); cache.cw = cache.cw || {}; cache.lp = cache.lp || {}; cache.cw[week] = cache.cw[week] || now; cache.lp[week] = cache.lp[week] || now; saveCache(); }
    return r || { ok: false };
  },

  // ״מאשרת ומתחילה עם המאמנת״ (8.12): השרת שומר את תאריך האישור, פותח שיתוף, ולחברת מועדון מסמן cohort=3 (מסלול בקצב עצמי). מחזיר { ok, cohort }
  async coachConsent() {
    if (!LIVE) { const p = cache.profile || {}; const club = p.kind === 'club' || ((p.kind || 'other') === 'other' && p.self_kind === 'club'); const cohort = club && (p.cohort || 0) < 2 ? 3 : p.cohort; cache.profile = { ...p, coach_consent_at: new Date().toISOString(), share_journal: true, cohort }; saveCache(); return { ok: true, cohort }; }
    await ensureFresh();
    const r = await http('/rest/v1/rpc/coach_consent', { method: 'POST', body: {} });
    if (r && r.ok) { cache.profile = { ...cache.profile, coach_consent_at: r.at || new Date().toISOString(), share_journal: true, cohort: r.cohort == null ? cache.profile.cohort : r.cohort }; saveCache(); }
    return r || { ok: false };
  },

  // 8.12 ערב: מצב המסלול (שבוע, שלב הבא) לרשימת המאשרות של המנהלת. השרת שומר רק במסלול (cohort>=2) או למי שאישרה. בהדגמה - רק מקומי
  async trackReport(st) {
    cache.profile = { ...cache.profile, track_status: { ...st, at: new Date().toISOString() } }; saveCache();
    if (!LIVE) return { ok: true };
    await ensureFresh();
    return http('/rest/v1/rpc/track_report', { method: 'POST', body: { p_status: st } });
  },
  saveProfile(patch) {
    cache.profile = { ...cache.profile, ...patch }; saveCache();
    if (LIVE) enqueue({ key: 'profile', kind: 'patch', table: 'profiles', filter: `id=eq.${session.user.id}`, row: { ...(queue.find((q) => q.key === 'profile') || {}).row, ...patch } });
  },
  saveFoundation(obj) {
    cache.foundation = { ...cache.foundation, ...obj }; saveCache();
    if (LIVE) enqueue({ key: 'foundation', kind: 'upsert', table: 'foundation', conflict: 'user_id', row: { ...(queue.find((q) => q.key === 'foundation') || {}).row, ...obj, user_id: session.user.id } });
  },
  saveDay(day, obj) {
    cache.days[day] = { ...(cache.days[day] || {}), ...obj, day }; saveCache();
    if (LIVE) enqueue({ key: 'day:' + day, kind: 'upsert', table: 'days', conflict: 'user_id,day', row: { ...(queue.find((q) => q.key === 'day:' + day) || {}).row, ...obj, day, user_id: session.user.id } }); // רק השדות שהשתנו, כדי לא לדרוס שינוי ממכשיר אחר
  },
  // מכתב המאמנת (7.12): השרת כבר שמר אותו. מעדכנים רק את העותק המקומי, בלי כתיבה לשרת
  setCoachLetter(letter) {
    cache.steps = cache.steps || {}; cache.steps.diag = { ...(cache.steps.diag || {}), coach_letter: letter }; saveCache();
  },
  // מחזור 2, שלב 1 (6.12): מילוי של שלב שבועי (diag, vis) נשמר כשדה JSON אחד, תמיד במלואו
  saveStep(step, data) {
    cache.steps = cache.steps || {}; cache.steps[step] = data; saveCache();
    if (LIVE) enqueue({ key: 'step:' + step, kind: 'upsert', table: 'c2_steps', conflict: 'user_id,step', row: { step, data, user_id: session.user.id } });
  },
  // מחזור 2, שלב 2 (6.12): הקלטת המכתב מהאני העתידית בקול שלה. תיקייה פרטית c2-voice/<המזהה שלה>/ - רק היא יכולה לקרוא ולכתוב (הרשאות באחסון).
  // בהדגמה (בלי שרת) ההקלטה נשמרת רק בזיכרון של הדף
  async saveVoice(name, blob) {
    const type = String(blob.type || 'audio/webm').split(';')[0];
    if (!LIVE) { demoVoice[name] = blob; return { path: 'demo/' + name, type }; }
    await ensureFresh();
    const path = `${session.user.id}/${name}`;
    const r = await fetch(`${CONFIG.SUPABASE_URL}/storage/v1/object/c2-voice/${path}`, { method: 'POST', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + session.access_token, 'Content-Type': type, 'x-upsert': 'true' }, body: blob });
    if (!r.ok) throw new Error('voice ' + r.status);
    return { path, type };
  },
  async loadVoice(path) {
    if (!LIVE) return demoVoice[String(path).replace(/^demo\//, '')] || null;
    await ensureFresh();
    const r = await fetch(`${CONFIG.SUPABASE_URL}/storage/v1/object/authenticated/c2-voice/${path}`, { headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + session.access_token } });
    return r.ok ? r.blob() : null;
  },
  async deleteVoice(path) {
    if (!LIVE) { delete demoVoice[String(path).replace(/^demo\//, '')]; return; }
    await ensureFresh();
    await fetch(`${CONFIG.SUPABASE_URL}/storage/v1/object/c2-voice/${path}`, { method: 'DELETE', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + session.access_token } }).catch(() => {});
  },
  saveWeek(ws, obj) {
    cache.weeks[ws] = { ...(cache.weeks[ws] || {}), ...obj, week_start: ws }; saveCache();
    if (LIVE) enqueue({ key: 'week:' + ws, kind: 'upsert', table: 'weeks', conflict: 'user_id,week_start', row: { ...(queue.find((q) => q.key === 'week:' + ws) || {}).row, ...obj, week_start: ws, user_id: session.user.id } });
  },
  // משוב שבועי (20.11): מסמנים שנקרא
  seenWeeklyFb(ws) {
    const f = (cache.wfb || []).find((x) => x.week_start === ws); if (!f || f.seen_at) return;
    f.seen_at = new Date().toISOString(); saveCache();
    if (LIVE) http(`/rest/v1/weekly_feedback?user_id=eq.${session.user.id}&week_start=eq.${ws}`, { method: 'PATCH', body: { seen_at: f.seen_at }, prefer: 'return=minimal' }).catch(() => {});
  },
  shareWeeklyFb(ws) {
    const f = (cache.wfb || []).find((x) => x.week_start === ws); if (!f) return;
    f.shared = true; saveCache();
    if (LIVE) http(`/rest/v1/weekly_feedback?user_id=eq.${session.user.id}&week_start=eq.${ws}`, { method: 'PATCH', body: { shared: true }, prefer: 'return=minimal' }).catch(() => {});
  },
  feedbackState() { return LS.get('ls.fb', null); },          // null | 'sent' | 'later:<תאריך>'
  setFeedbackState(v) { LS.set('ls.fb', v); },
  sendFeedback(answers) {
    LS.set('ls.fb', 'sent');
    if (LIVE) enqueue({ key: 'feedback', kind: 'insert', table: 'feedback', row: { answers, user_id: session.user.id } });
    else LS.set('ls.demo.feedback', answers);
  },

  // ===== שושי בלבד. המסד בודק הרשאה בכל קריאה =====
  admin: {
    async overview(week) {
      if (!LIVE) return demoOverview(week);
      await ensureFresh();
      return http('/rest/v1/rpc/admin_overview', { method: 'POST', body: { p_week: week } });
    },
    async user(id) {
      if (!LIVE) return demoUser(id);
      await ensureFresh();
      return http('/rest/v1/rpc/admin_user', { method: 'POST', body: { p_id: id } });
    },
    async addInvites(rows) {
      if (!LIVE) return rows.length;
      await ensureFresh();
      return http('/rest/v1/rpc/admin_add_invites', { method: 'POST', body: { p_rows: rows } });
    },
    async update(id, patch) {
      if (!LIVE) return true;
      await ensureFresh();
      return http('/rest/v1/rpc/admin_update', { method: 'POST', body: { p_id: id, p_kind: patch.kind ?? null, p_member: patch.member ?? null, p_trial_end: patch.trial_end ?? null } });
    },
    // הדשבורד של המאמנת (1.12): רמת התרגול, שבוע אחד ביומן, ומה מאתגר אותן בלי שמות
    async levels() {
      if (!LIVE) return DEMO_WOMEN.map((w, i) => ({ id: 'demo-' + i, level: ['being', 'full', 'goals', null, 'full', 'being'][i], kind: i === 3 ? 'other' : 'graduate' }));
      await ensureFresh();
      return http('/rest/v1/rpc/admin_levels', { method: 'POST', body: {} });
    },
    async userWeek(id, week) {
      if (!LIVE) return demoUserWeek(id, week);
      await ensureFresh();
      return http('/rest/v1/rpc/admin_user_week', { method: 'POST', body: { p_id: id, p_week: week || null } });
    },
    async challenges(weeks) {
      if (!LIVE) return demoChallenges(weeks);
      await ensureFresh();
      return http('/rest/v1/rpc/admin_challenges', { method: 'POST', body: { p_weeks: weeks } });
    },
    // 8.12 ערב: רשימת המאשרות של אוריה, ומי מסומנת למחיקה 30 יום אחרי סוף מנוי (בלי תוכן)
    async approved() {
      if (!LIVE) return [{ full_name: 'דוגמה (הדגמה)', email: 'demo@example.com', approved_at: new Date().toISOString(), type: 'מועדון', track_week: 3, next_step: 'ההוויות של האני העתידית', stuck: true, status_at: new Date().toISOString() }];
      await ensureFresh();
      return http('/rest/v1/rpc/admin_approved', { method: 'POST', body: {} });
    },
    async retention() {
      if (!LIVE) return { settings: { purge_enabled: false }, marks: [] };
      await ensureFresh();
      return http('/rest/v1/rpc/admin_retention', { method: 'POST', body: {} });
    },
    async feedback() {
      if (!LIVE) { const f = LS.get('ls.demo.feedback', null); return f ? [{ full_name: 'את (הדגמה)', email: '', answers: f, created_at: new Date().toISOString() }] : []; }
      await ensureFresh();
      return http('/rest/v1/rpc/admin_feedback', { method: 'POST', body: {} });
    },
  },
};

// ===== נתוני הדגמה לדשבורד של שושי (רק במצב הדגמה, מסומן בבירור) =====
const DEMO_WOMEN = [
  ['נועה', 'n', [1,1,1,1,1,0,0], [1,1,0,1,1,0,0], 48, 'ב-10.1.2027 אני רצה 5 ק״מ ברצף', 3, 'סלחנית'],
  ['אילנה', 'y', [1,1,1,1,1,1,0], [1,1,1,1,1,1,0], 71, 'עד 1.2.2027 נצברו 8 ייעוצים בתשלום', 4, 'נוכחת'],
  ['רחל', 'n', [1,0,0,0,0,0,0], [0,0,0,0,0,0,0], 15, 'ב-15.1.2027 המטבח מסודר לפי התוכנית', 4, 'סלחנית'],
  ['שירה', 'n', [0,0,0,0,0,0,0], [0,0,0,0,0,0,0], null, null, 1, null],
  ['מיכל', 'y', [1,1,0,1,1,0,0], [1,1,0,1,0,0,0], 33, 'עד 20.1.2027 סיימתי לכתוב 12 פרקים', 4, 'רגועה'],
  ['דבורה', 'n', [1,1,0,0,0,0,0], [1,0,0,0,0,0,0], 22, 'ב-1.2.2027 אני שוקלת 64', 4, 'סלחנית'],
];
function demoOverview() {
  const today = new Date();
  return DEMO_WOMEN.map(([n, s, wo, wc, depth, ach, parts, low], i) => {
    const lastIdx = wo.lastIndexOf(1);
    const dso = lastIdx < 0 ? null : (today.getDay() - lastIdx);
    return {
      id: 'demo-' + i, full_name: n + ' (הדגמה)', email: '', kind: i === 3 ? 'other' : 'graduate', self_kind: i === 3 ? 'club' : null, member: i === 1, share_journal: s === 'y',
      trial_end: i === 2 ? null : new Date(+today + 10 * 864e5).toLocaleDateString('sv-SE'), created_at: new Date(today - (20 + i) * 864e5).toISOString(),
      achievement: ach, achievement_date: null, plan_count: ach ? 5 : 0, foundation_parts: parts,
      last_open: null, days_since_open: dso === null ? 12 : Math.max(dso, 0) + (i === 2 ? 4 : 0) + (i === 5 ? 3 : 0),
      days_since_join: 20 + i, week_open: wo, week_close: wc, depth, close_fill_min: 5 + i, late_close: i === 3 ? 1 : 0,
      key_done: wc.filter(Boolean).length, key_total: wo.filter(Boolean).length, low_sub: low,
    };
  });
}
function demoUser(id) {
  const i = +id.split('-')[1]; const w = DEMO_WOMEN[i];
  return { profile: { full_name: w[0] + ' (הדגמה)', share_journal: w[1] === 'y' }, foundation: { achievement: w[5], plan_habits: [{ text: 'ריצה והליכה', amount: '25 דק׳', freq: '3', days: 'א׳ ג׳ ה׳' }] }, days: w[1] === 'y' ? [] : undefined };
}

// שבוע ביומן ומה מאתגר אותן - נתוני הדגמה בלבד (מסומנים), לבדיקת המסך בלי מסד
const dISO = (d) => d.toLocaleDateString('sv-SE');
function demoWs(week) { const t = week ? new Date(week + 'T12:00') : new Date(); t.setDate(t.getDate() - t.getDay()); return t; }
function demoUserWeek(id, week) {
  const i = +id.split('-')[1]; const shared = DEMO_WOMEN[i][1] === 'y'; const ws = demoWs(week);
  const weeks = [0, 1, 2, 3].map((k) => { const x = demoWs(); x.setDate(x.getDate() - 7 * k); return dISO(x); });
  const r = { week_start: dISO(ws), shared, weeks };
  if (!shared) return r;
  const off = Math.round((demoWs() - ws) / 864e5 / 7);
  const n = off === 0 ? 2 : off < 4 ? 4 - off + 1 : 0;
  r.days = Array.from({ length: n }, (_, k) => { const d = new Date(ws); d.setDate(d.getDate() + n - 1 - k); return {
    day: dISO(d), opened_at: d.toISOString(), closed_at: d.toISOString(), being: ['סלחנית', 'נוכחת', 'רגועה'][k % 3], presence: 3 + (k % 3), sub_beings: ['שמחה', 'קשובה'], sub_presence: [4, 2],
    key_action: 'הליכה של 25 דקות', key_status: k % 2 ? 'partial' : 'done', win_belief: 'אני כבר יודעת להיות רגועה (הדגמה)',
    day_how: 'יום עמוס, אבל הצלחתי לעצור פעמיים ולנשום (הדגמה).',
    out_situation: 'הילדים רבו ליד שולחן ארוחת הערב (הדגמה)', out_inner: 'לחץ בחזה, רצון לברוח', out_thought: '״אני לא עומדת בזה״', back_help: 'יצאתי למרפסת לשתי דקות',
    hug_find: k ? '' : 'כשאני עייפה, כל רעש נשמע לי כמו התקפה (הדגמה)', strength_find: k ? '' : 'עצרתי לפני שצעקתי', thanks: 'על הקפה של הבוקר',
    deep: { words: ['held', 'aware', 'forgot'][k % 3],
      outs: k ? [] : [{ sit: 'הוא שאל למה לא התקשרתי (הדגמה)', inner: 'עלבון', thought: '״שוב אני לא בסדר״', help: 'הזכרתי לעצמי את המילים מהבוקר' }],
      during: k ? [] : [{ id: 'a', k: 'insight', text: 'שמתי לב שאני נושמת יותר כשאני הולכת לאט (הדגמה)', at: d.toISOString() },
        { id: 'b', k: 'plan', text: 'לקנות מחברת לכתיבה של הבוקר', at: d.toISOString() }] },
  }; });
  r.week = n ? { result: 'סיימתי שני פרקים (הדגמה)', win_belief: 'אני כותבת בקלות', closed_at: off ? dISO(ws) : null, heart: 'הרגשתי יותר שקט', eyes: 'ראיתי שאני מצליחה בבוקר', hands: 'לכתוב לפני שהבית מתעורר' } : null;
  return r;
}
function demoChallenges(weeks) {
  const k = weeks > 1 ? 3 : 1;
  const rep = (a) => Array.from({ length: k }, () => a).flat().map((x, i) => (i < a.length ? x : x + ' (' + (Math.floor(i / a.length) + 1) + ')'));
  return { from: '', to: '', n_active: 6, n_shared: 2, n_writers: 2,
    sit: rep(['הילדים רבו ליד שולחן ארוחת הערב (הדגמה)', 'הוא שאל למה לא התקשרתי', 'הבוס ביקש דוח בדקה האחרונה', 'הילדים לא רצו לקום בבוקר', 'שיחה עם אמא שלי']),
    inner: rep(['לחץ בחזה', 'עלבון', 'כעס ועייפות', 'לחץ ותחושה שאני לבד', 'עייפות']),
    thought: rep(['״אני לא עומדת בזה״', '״שוב אני לא בסדר״', '״אף אחד לא רואה כמה אני עושה״', '״אני לא בסדר כאמא״']),
    help: rep(['יצאתי למרפסת לשתי דקות', 'נשימה עמוקה', 'הזכרתי לעצמי את המילים מהבוקר', 'כוס מים ונשימה']),
    find: rep(['כשאני עייפה, כל רעש נשמע לי כמו התקפה', 'אני נושמת יותר כשאני הולכת לאט', 'כשאני עוצרת לנשום, הכעס עובר']) };
}
