// לשחק את השינוי - האפליקציה. ניתוב לפי # בכתובת, מסך אחד בכל פעם.
import { api } from './api.js';
import { T } from './content.js';
import { TM } from './content-m.js';
import { TES, BEINGS_ES } from './content-es.js';
import { CONFIG } from './config.js';

// לשון פנייה (שושי 20.11): ברירת המחדל נקבה. מי שבחר בהגדרות ״בלשון זכר״ מקבל את TM מעל T, רק אצלו.
// content-m.js מחזיק רק את המפתחות ששונים בזכר. כל שינוי טקסט ב-content.js צריך גם גרסת זכר שם.
// שפה (29.11): עברית ברירת מחדל. ספרדית (אמריקה הלטינית, נקבה בלבד) מחליפה את כל T ב-TES, והמסך עובר לשמאל-לימין.
// מקור השפה: profiles.lang (עוברת בין מכשירים). בבחירה ראשונה, לפני שנשמרה בפרופיל: ?lang=es בקישור, מה שנשמר במכשיר, או שפת הדפדפן (es).
// ls-lx = בחירה מפורשת שעוד לא נשמרה בפרופיל (קישור, או כניסה במסך ספרדי). אחרי שנשמרה בפרופיל היא נמחקת, והפרופיל קובע.
const TF = { ...T };
let curG = 'f', curL = 'he';
function applyLook(g, l) {
  g = g === 'm' ? 'm' : 'f'; l = l === 'es' ? 'es' : 'he';
  if (g === curG && l === curL) return;
  for (const k of Object.keys(T)) if (!(k in TF)) delete T[k];
  for (const k of Object.keys(TF)) T[k] = TF[k];
  if (l === 'es') Object.assign(T, TES); else if (g === 'm') Object.assign(T, TM);
  curG = g; curL = l;
  document.documentElement.lang = l; document.documentElement.dir = l === 'es' ? 'ltr' : 'rtl';
  document.title = T.appName; document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', T.appName);
  document.querySelector('link[rel="manifest"]')?.setAttribute('href', l === 'es' ? 'manifest-es.webmanifest' : 'manifest.webmanifest');
  setImgDir(l === 'es' ? 'ltr' : 'rtl'); setImgText(l === 'es' ? TES.img : null);
  try { localStorage.setItem('ls-g', g); localStorage.setItem('ls-l', l); } catch {}
}
const applyGender = (g) => applyLook(g, curL);
const isEs = () => curL === 'es';
const lessonName = (s) => isEs() ? String(s).replace(/ ושיעור /g, ' y Clase ').replace(/שיעור /g, 'Clase ') : s;
const qt = (s) => isEs() ? `“${s}”` : `״${s}״`;
const urlLang = ['es', 'he'].includes(new URLSearchParams(location.search).get('lang')) ? new URLSearchParams(location.search).get('lang') : null;
const navEs = /^es\b/i.test(navigator.language || '');
const getLx = () => { try { return localStorage.getItem('ls-lx'); } catch { return null; } };
const setLx = (l) => { try { l ? localStorage.setItem('ls-lx', l) : localStorage.removeItem('ls-lx'); } catch {} };
if (urlLang) setLx(urlLang);
try { applyLook(localStorage.getItem('ls-g'), urlLang || localStorage.getItem('ls-l') || (navEs ? 'es' : null)); } catch { applyLook('f', urlLang || (navEs ? 'es' : null)); }
if (urlLang && history.replaceState) { try { const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch {} }
import { morningNote, sticker, wallpaper, quoteCard, giftNote, saveCanvas, journalPages, setImgDir, setImgText } from './img.js';
import { renderAdmin } from './admin.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = $('#app');

// ===== תאריכים (לפי השעון המקומי) =====
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const weekStart = (s) => { const d = parse(s); d.setDate(d.getDate() - d.getDay()); return iso(d); };
// תאריך עברי: ה׳ בכסלו. הספרות באותיות, החודש מהלוח העברי של הדפדפן
const GEM = (n) => { const o = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], t = ['', 'י', 'כ', 'ל']; const s = n === 15 ? 'טו' : n === 16 ? 'טז' : t[Math.floor(n / 10)] + o[n % 10]; return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳'; };
let HEB; try { HEB = new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long' }); } catch { HEB = null; }
const hebDate = (s) => { if (isEs()) return ''; try { const p = HEB.formatToParts(parse(s)); const dv = p.find((x) => x.type === 'day').value; const n = parseInt(dv, 10); return `${isNaN(n) ? dv : GEM(n)} ב${p.find((x) => x.type === 'month').value}`; } catch { return ''; } };
const dayLabel = (s) => { const d = parse(s); if (isEs()) return `${T.dayNames[d.getDay()]} · ${d.getDate()}/${d.getMonth() + 1}`; const h = hebDate(s); return `יום ${T.dayNames[d.getDay()]} · ${h ? h + ' · ' : ''}${d.getDate()}.${d.getMonth() + 1}`; };
const hebShort = (s) => { const h = hebDate(s); return h ? `${h} · ${shortDate(s)}` : shortDate(s); };
// סגירת יום: אפשר עד חצות של היום שאחריו (למשל יום שישי נסגר עד סוף מוצאי שבת)
const closeDeadline = (day) => parse(addDays(day, 2)).getTime();
const canStillClose = (day) => Date.now() < closeDeadline(day);
const closedLate = (d) => !!d.closed_at && iso(new Date(d.closed_at)) > d.day;
const shortDate = (s) => { const d = parse(s); return `${d.getDate()}${isEs() ? '/' : '.'}${d.getMonth() + 1}`; };
const hhmm = (ts) => { if (!ts) return ''; const d = new Date(ts); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const minutesOf = (ts) => { const d = new Date(ts); return d.getHours() * 60 + d.getMinutes(); };
const fmtMin = (m) => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

// ===== מצב =====
let D = null; // הנתונים
const P = () => D.profile || {};
const F = () => D.foundation || {};
const filled = (v) => v != null && String(v).trim() !== '';
const hasAchievement = () => filled(F().achievement);
const hasPlan = () => (F().plan_once || []).some((x) => filled(x.text)) || (F().plan_habits || []).some((x) => filled(x.text));
const hasBase = () => hasAchievement() && hasPlan();
// שתי רמות תרגול (שושי 12.11): ״הוויה״ (כמו שיעורים 6-12) או היומן המלא מול הישג המפתח. היומן המלא פעיל רק כשיש בסיס
// פעולת המפתח (שושי 30.11): נבחרת בבסיס מתוך תוכנית הפעולה, מתוכננת בפתק השבועי, ומגיעה מוכנה לפתיחת היום
const planActs = (f = F()) => [...new Set([...(f.plan_habits || []), ...(f.plan_once || []), ...(f.plan_support || [])].map((x) => String((x || {}).text || '').trim()).filter(Boolean))];
const keyFromPlan = (t, f = F()) => {
  const s = String(t || '').trim(); const h = (f.plan_habits || []).find((x) => String((x || {}).text || '').trim() === s);
  if (h) return { text: s, amount: h.amount || '', when: h.days || '' };
  const o = (f.plan_once || []).find((x) => String((x || {}).text || '').trim() === s);
  return { text: s, when: o && o.date ? shortDate(o.date) : '' };
};
const levelOf = () => { const l = P().level || (P().kind === 'graduate' ? 'full' : 'being');
  if (!c2()) return l; // מחזור 2: רמה שעוד לא נפתחה (שבוע או בסיס חסר) יורדת לרמה שכן פתוחה (6.12)
  if (l === 'full' && !gate('full')) return 'full'; if ((l === 'full' || l === 'goals') && !gate('goals')) return 'goals'; return 'being'; };
const fullMode = () => levelOf() === 'full' && hasBase();
// שלב ביניים ״פתק מטרות כללי״ (שושי 30.11, שיעורים 12-14): פתק שבועי כללי, תחקיר עם 4 סימונים, ובכל בוקר ״הפעולה הכי חשובה לי היום״ מתוך הפתק. בלי פעולת מפתח
const goalsMode = () => levelOf() === 'goals';
const LEVELS = () => [['being', T.levelBeing], ['goals', T.levelGoals], ['full', T.levelFull]];
const levelSub = (l) => (l === 'full' ? T.levelFullSub : l === 'goals' ? T.levelGoalsSub : T.levelBeingSub);
// בחירת השלב: כל שלב עם ההסבר שלו (שושי 30.11)
// 29.12 (שושי): במחזור 3 תרגול תכנון נפתח כשיש הישג מפתח ותוכנית פעולה, ותרגול מלא כשיש גם פעולת מפתח. מי שכבר ברמה גבוהה יותר (נשמרה לפני כן) לא יורדת ולא ננעלת: נועלים רק רמה שמעל הרמה השמורה שלה
const LV_RANK = { being: 0, goals: 1, full: 2 };
const lvNeed = (v) => (c3() && v !== 'being' ? needList(v) : []);
const lvLocked = (v) => (c3() ? lvNeed(v).length > 0 && LV_RANK[v] > LV_RANK[P().level || (P().kind === 'graduate' ? 'full' : 'being')] : c2() && v !== 'being' && !!gate(v));
const lvMissingHtml = () => (c3() ? LEVELS().filter(([v]) => v !== 'being' && lvLocked(v)).slice(0, 1).map(([v, l]) => `<p class="hint">${esc(T.lvMissing(l))}</p><ul class="c2need">${lvNeed(v).map((x) => `<li><a class="lnk" href="${x === 'key' ? '#/base/key' : NEED_HREF[x]}">${esc(T.c2.need[x])}</a></li>`).join('')}</ul>`).join('') : '');
const levelPick = (cur) => `<div class="seg lvpick" role="radiogroup" aria-label="${esc(T.levelSettingsTitle)}" data-seg="level">${LEVELS().map(([v, l]) => { const lk = lvLocked(v); return `<button type="button" role="radio" aria-checked="${v === cur}" class="${v === cur ? 'on' : ''}" data-v="${v}"${lk ? ' disabled' : ''}><b>${esc(l)}</b><small>${esc(lk ? (c3() ? (v === 'full' ? T.lvLockFull : T.lvLockGoals) : T.c2.levelLocked) : levelSub(v))}</small></button>`; }).join('')}</div>`;
const chkOpts = () => (goalsMode() ? { ...T.chk, na: T.chkNa } : T.chk);
const channelsDone = () => ['physical', 'cognitive', 'spiritual', 'emotional'].every((k) => (F().channels || {})[k] && filled(F().channels[k].score));
const futureDone = () => filled(F().future_general) || filled(F().future_specific);
const firstName = () => (P().full_name || '').split(' ')[0];
const weekNumber = (ws) => { if (c2() && !c3()) { let n = 1; for (let i = 1; i <= 25; i++) { const u = CW()[i]; if (u && iso(new Date(u)) <= addDays(ws, 6)) n = i; } return n; } const start = weekStart(iso(new Date(P().created_at || Date.now()))); return Math.max(1, Math.floor(daysBetween(start, ws) / 7) + 1); };
const kindOf = () => (P().kind && P().kind !== 'other' ? P().kind : P().self_kind || 'other');

// ===== פעולת מפתח מדידה (6.12) =====
// בתחילת השבוע (פתק המטרות) בוחרים פעולה + מדד אחד: ״שעה״ (יעד עד שעה) או ״כמות״ (יעד + יחידה) + ימים. המדד קבוע לכל השבוע ונשמר ב-weeks.key_week.measure.
// כל יום שומר צילום של המדד ב-days.key_m ואיתו הדיווח בפועל (v, או z = לא נעשה). key_status נגזר מהדיווח, כדי שכל מה שכבר נשען עליו (תחקיר, עמידה במילה, דשבורד) ימשיך לעבוד.
// ערכים ישנים בטקסט חופשי (key_amount, key_when) לא נמחקים, ונשארים מוצגים. מחזור 2: רק משבוע 15 (תרגול מלא).
const measureOn = () => (fullMode() || goalsMode()) && (!c2() || c3() || wkOpen(15));
const measureOf = (w) => { const mm = ((w || {}).key_week || {}).measure; return mm && (mm.t === 'time' || mm.t === 'count') && filled(mm.tg) ? mm : null; };
const mmSum = (mm) => (mm.t === 'time' ? T.km.sumTime(normTime(mm.tg)) : T.km.sumCount(mm.tg, mm.u || ''));
function dayKey(day) { // המדד של יום: הצילום שנשמר ביום, או המדד החי של השבוע. null = אין מדידה
  if (!measureOn()) return null;
  const d = D.days[day] || {};
  const sn = d.key_m && d.key_m.t ? d.key_m : null;
  if (sn && kmReported(sn)) return sn; // מה שכבר דווח נשמר כמו שהוא (8.12)
  const mm = measureOf(D.weeks[weekStart(day)]); if (!mm) return sn;
  const ds = Array.isArray(mm.days) && mm.days.length ? mm.days : [0, 1, 2, 3, 4, 5, 6];
  const live = { t: mm.t, tg: mm.tg, u: mm.u || '', night: !!mm.night, on: ds.includes(parse(day).getDay()) };
  // צילום שעוד לא דווח לא קפוא: הוא מתעדכן מהמדד החי. רק היעד היומי שבחרה (c) נשמר
  return sn && sn.c && sn.t === live.t && filled(sn.tg) ? { ...live, tg: sn.tg, c: 1 } : live;
}
const kmAdj = (vm, tm) => (tm >= 1080 && vm < 360 ? vm + 1440 : tm < 360 && vm >= 1080 ? vm - 1440 : vm); // שינה סביב חצות
const kmReported = (k) => !!k && (!!k.z || (k.v != null && k.v !== ''));
function kmDerive(k) { // done / partial / no, ו״כמה מתוך״
  if (!kmReported(k) || k.z) return { s: k && k.z ? 'no' : null, of: '' };
  if (k.t === 'count') { const v = +k.v, tg = +k.tg; return v >= tg ? { s: 'done', of: '' } : v > 0 ? { s: 'partial', of: `${v}/${tg}` } : { s: 'no', of: '' }; }
  const vm = tmin(normTime(k.v)), tm = tmin(normTime(k.tg));
  if (vm == null || tm == null) return { s: null, of: '' };
  return kmAdj(vm, tm) <= tm ? { s: 'done', of: '' } : { s: 'partial', of: normTime(k.v) };
}
// ===== גלגלת בחירה: scroll-snap, נוחה באגודל. אפשרות 0 ״לא נעשה״ תמיד ראשונה =====
const KM_H = 44;
const kmLabels = (k) => (k.t === 'time' ? [T.km.none, ...Array.from({ length: 288 }, (_, i) => `${Math.floor(i / 12)}:${String((i % 12) * 5).padStart(2, '0')}`)] : [T.km.none, ...Array.from({ length: 100 }, (_, i) => String(i + 1))]);
const kmIdx = (k) => { if (!k) return -1; if (k.z) return 0; if (k.v == null || k.v === '') return -1; if (k.t === 'count') return Math.max(0, Math.min(100, Math.round(+k.v))); const m = tmin(normTime(k.v)); return m == null ? -1 : Math.min(288, Math.round(m / 5) + 1); };
const kmDefIdx = (k) => { if (k.t === 'count') return Math.max(1, Math.min(100, Math.round(+k.tg) || 1)); const m = tmin(normTime(k.tg)); return m == null ? 1 : Math.min(288, Math.round(m / 5) + 1); };
const kmSet = (k, i) => { const n = { ...k }; if (i === 0) { n.z = true; n.v = null; } else { n.z = false; n.v = k.t === 'count' ? i : `${Math.floor((i - 1) / 12)}:${String(((i - 1) % 12) * 5).padStart(2, '0')}`; } return n; };
const kmRead = (k) => { const i = kmIdx(k); return i < 0 ? T.km.notPicked : i === 0 ? T.km.none : k.t === 'time' ? normTime(k.v) : `${k.v} ${k.u || ''}`.trim(); };
// tgm = גלגלת בחירת היעד של היום (בלי ״לא נעשה״): k.v הוא היעד
const kmWheel = (id, k, label) => `<div class="km-box" data-km="${id}"><p class="km-read" aria-live="polite"></p>
  <div class="km-wrap"><div class="km-wheel" tabindex="0" role="listbox" aria-label="${esc(label)}"><div class="km-pad"></div>${kmLabels(k).map((l, i) => (k.tgm && !i ? '' : `<div class="km-it${i ? '' : ' km-none'}" role="option" data-i="${i}">${esc(l)}</div>`)).join('')}<div class="km-pad"></div></div><div class="km-band" aria-hidden="true"></div></div>
  ${k.tgm ? '' : `<p class="hint km-hint">${esc(T.km.wheelHint)}</p>`}</div>`;
function kmWire(id, k, onPick) {
  const box = $(`[data-km="${id}"]`); if (!box) return;
  const w = $('.km-wheel', box); const rd = $('.km-read', box); const n = kmLabels(k).length;
  let cur = k, armed = false, t; const o = k.tgm ? 1 : 0; // בגלגלת יעד אין פריט 0
  const show = (kk) => { rd.textContent = kmRead(kk); rd.classList.toggle('set', kmIdx(kk) >= 0); $$('.km-it', w).forEach((el) => el.classList.toggle('on', +el.dataset.i === kmIdx(kk))); };
  const start = kmIdx(cur) >= 0 ? kmIdx(cur) : kmDefIdx(cur);
  w.scrollTop = (start - o) * KM_H; requestAnimationFrame(() => { if (!armed) w.scrollTop = (start - o) * KM_H; });
  show(cur);
  const pick = (i) => { i = Math.max(o, Math.min(n - 1, i)); cur = kmSet(cur, i); show(cur); onPick(cur); };
  ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => w.addEventListener(ev, () => { armed = true; }, { passive: true }));
  w.addEventListener('scroll', () => { if (!armed) return; clearTimeout(t); t = setTimeout(() => { const i = Math.round(w.scrollTop / KM_H) + o; if (i !== kmIdx(cur)) pick(i); }, 130); }, { passive: true });
  w.addEventListener('click', (e) => { const el = e.target.closest('.km-it'); if (!el) return; armed = true; const i = +el.dataset.i; w.scrollTo({ top: (i - o) * KM_H, behavior: 'smooth' }); if (i !== kmIdx(cur)) pick(i); });
  w.addEventListener('keydown', (e) => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); armed = true; const i = Math.max(o, Math.min(n - 1, (kmIdx(cur) >= 0 ? kmIdx(cur) : start) + (e.key === 'ArrowDown' ? 1 : -1))); w.scrollTo({ top: (i - o) * KM_H, behavior: 'smooth' }); pick(i); });
}
// ===== כרטיס ההתקדמות: יעד מול בפועל לכל יום שסומן =====
function kmWeekRows(ws) {
  const rows = [];
  [0, 1, 2, 3, 4, 5, 6].forEach((i) => {
    const day = addDays(ws, i); const d = D.days[day]; if (!d || !d.opened_at) return;
    const k = dayKey(day); if (!k || (!k.on && !kmReported(d.key_m))) return; // יום שלא סומן נכנס רק אם דיווחה בו בכל זאת (8.12)
    rows.push({ day, k, rep: kmReported(d.key_m), act: d.key_m });
  });
  return rows;
}
function kmWeekSummary(rows) {
  const K = T.km; rows = rows.filter((r) => r.k.on); if (!rows.length) return null;
  const rep = rows.filter((r) => r.rep); const k0 = rows[0].k; const real = rep.filter((r) => !r.act.z);
  const done = real.length; // ימים שבהם הפעולה בוצעה (גם אם לא בדיוק ביעד). הפער נראה בממוצע
  const lines = [K.pDays(done, rows.length)];
  if (k0.t === 'count' && rep.length) lines.push(K.pAvgCount(Math.round(10 * rep.reduce((a, r) => a + (r.act.z ? 0 : +r.act.v), 0) / rep.length) / 10, Math.round(10 * rep.reduce((a, r) => a + (+r.k.tg || 0), 0) / rep.length) / 10, k0.u || '')); // היעד: ממוצע היעדים היומיים
  if (k0.t === 'time' && real.length) {
    const tm = tmin(normTime(k0.tg)); const diff = Math.round(real.reduce((a, r) => { const t1 = tmin(normTime(r.k.tg)); return a + (kmAdj(tmin(normTime(r.act.v)), t1) - t1); }, 0) / real.length);
    lines.push(diff > 0 ? K.pAfter(diff, normTime(k0.tg)) : diff < 0 ? K.pBefore(-diff, normTime(k0.tg)) : K.pOn(normTime(k0.tg)));
  }
  const none = rep.filter((r) => r.act.z).length; if (none) lines.push(K.pNone(none));
  return lines;
}
function kmCardHtml(ws) {
  const K = T.km; const isNow = ws === weekStart(today());
  const rows = kmWeekRows(ws); if (!rows.length) return '';
  const sum = kmWeekSummary(rows);
  const cell = (r) => {
    const tg = r.k.t === 'time' ? normTime(r.k.tg) : `${r.k.tg} ${r.k.u || ''}`.trim();
    let act = K.pOpen, bar = '';
    if (r.rep) {
      act = r.act.z ? K.none : r.k.t === 'time' ? normTime(r.act.v) : `${r.act.v} ${r.k.u || ''}`.trim();
      if (r.k.t === 'count') bar = `<span class="km-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(100 * (r.act.z ? 0 : +r.act.v) / (+r.k.tg || 1)))}%"></i></span>`;
      else if (!r.act.z) { const tm = tmin(normTime(r.k.tg)); const df = kmAdj(tmin(normTime(r.act.v)), tm) - tm; if (df) act += ` · ${df > 0 ? K.pDiffAfter(df) : K.pDiffBefore(-df)}`; }
    }
    return `<div class="km-row"><b>${esc(T.dayNames[parse(r.day).getDay()])}</b><span class="km-tg">${esc(K.pTarget)}: ${esc(tg)}</span><span class="km-ac${r.rep ? '' : ' no'}">${esc(act)}</span>${bar}</div>`;
  };
  return card(`<div class="ct">${esc(K.pTitle)}</div><p class="hint">${esc(isNow ? K.pWeekOf : K.pPrevWeek)}</p>
    ${rows.map(cell).join('')}
    ${sum ? `<div class="km-sum">${sum.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}`, 'kmprog');
}

const autoGrow = (t) => { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight + 4, 72) + 'px'; };
document.addEventListener('input', (e) => { if (e.target.classList && e.target.classList.contains('autog')) autoGrow(e.target); });
// ===== הודעה קטנה =====
let toastT;
// אייקון לכל לשונית בסרגל התחתון
const TAB_ICON = { today: 'open', week: 'week', journey: 'journey', progress: 'data', collection: 'collection' };
// רגע של הצלחה: אייקון שקופץ עם הודעה חמה, בסגירת יום ובסגירה ופתיחה של שבוע
function celebrate(icon, msg) {
  const c = document.createElement('div'); c.className = 'cele'; c.setAttribute('role', 'status');
  c.innerHTML = `<div class="cele-in"><img src="img/icons/${icon}.png" width="120" height="120" alt="" aria-hidden="true"><p>${esc(msg)}</p></div>`;
  document.body.appendChild(c); setTimeout(() => c.classList.add('out'), 1700); setTimeout(() => c.remove(), 2200);
}
function toast(msg) {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2600);
}
api.on((e) => { if (e === 'offline') toast(T.offline); if (e === 'save-error') toast(T.saveError); if (e === 'logout') go('#/'); });

// ===== שלד =====
const logoImg = (cls = 'lg') => `<img class="${cls}" src="img/aro-wide.png" width="1269" height="338" alt="${T.logoAlt}">`;
function shell(body, tab, { wide = false } = {}) {
  root.classList.toggle('wide-root', !!wide);
  setTimeout(() => $$('textarea.autog').forEach(autoGrow), 0); // במחשב: הדשבורד רחב, כל השאר בצורת טלפון
  if (tab === 'base') tab = 'journey'; // 13.12: ״הבסיס״ ו״השבועות שלי״ הם עכשיו ״מסע האימון״, ו״השבוע״ אצל כולן
  const tabs = Object.entries(T.tabs).map(([k, v]) => [k, v, k]).map(([k, v, h]) => `<a href="#/${h}" class="${tab === k ? 'on' : ''}" ${tab === k ? 'aria-current="page"' : ''}><img class="tab-ico" src="img/icons/${TAB_ICON[k]}.png" width="30" height="30" alt="" aria-hidden="true">${v}</a>`).join('');
  root.innerHTML = `
    <div class="tabs"><nav aria-label="${T.navLabel}">${tabs}</nav>${orbHtml(tab, wide)}</div>
    <main class="app${wide ? ' wide' : ''}">
      ${api.live ? '' : `<div class="banner demo">${T.demoBanner}</div>`}
      <div class="top">${logoImg()}<a class="gear" href="#/settings" aria-label="${T.settingsTitle}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></a></div>
      ${body}
    </main>`;
  root.classList.toggle('orb-on', !!$('#orb:not([hidden])', root));
  $$('input[data-k],textarea[data-k]', root).forEach((el) => {
    if (el.getAttribute('aria-label')) return;
    let q = el.previousElementSibling; while (q && !q.matches('.q')) q = q.previousElementSibling;
    const ct = el.closest('.card')?.querySelector('.ct');
    const lab = [q ? q.textContent : ct ? ct.textContent : '', el.placeholder && el.placeholder !== T.writeHere ? el.placeholder : ''].map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean).join(': ');
    if (lab) el.setAttribute('aria-label', lab);
  });
  $$('.err', root).forEach((e) => e.setAttribute('role', 'alert'));
  if (location.hash !== shell.last) {
    shell.last = location.hash; window.scrollTo(0, 0); root.scrollTop = 0;
    const h = $('h1', root); if (h) { h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); }
  }
  wireCoachSlots();
  wireOrb();
}
// כותרת מסך, עם אייקון נייר שמבדיל בין המסכים (12.11, לאישור שושי)
const hd = (small, title, icon = '') => `<header class="hd${icon ? ' has-ico' : ''}"><div class="hd-tx">${small ? `<small>${esc(small)}</small>` : ''}<h1>${esc(title)}</h1></div>${icon ? `<img class="hd-ico" src="img/icons/${icon}.png" width="84" height="84" alt="" aria-hidden="true">` : ''}</header>`;
const tag = (req) => `<span class="tag ${req ? 'm' : 'o'}">${req ? T.required : T.optional}</span>`;
// כפתור ״מה זה?״ ליד כל חלק. מופיע רק כשיש לחלק כרטיס הסבר
const helpRow = (k) => (T.help[k] ? `<div class="hrow">${helpBtn(k)}</div>` : '');
const helpBtn = (k) => (T.help[k] ? `<button type="button" class="help" data-help="${k}" aria-haspopup="dialog">${T.helpOpen}</button>` : '');
// ציטוט מתחלף: בכל פתיחה של כרטיס הסבר הציטוט הבא בתור
function inspireHtml() {
  const list = T.inspire || []; if (!list.length) return '';
  let i = 0; try { i = (+localStorage.getItem('ls-insp') || 0) % list.length; localStorage.setItem('ls-insp', i + 1); } catch { i = Math.floor(Math.random() * list.length); }
  return `<figure class="insp"><img src="img/icons/reflect.png" width="40" height="40" alt="" aria-hidden="true"><blockquote>${qt(esc(list[i]))}</blockquote><figcaption>${esc(T.inspireBy)}</figcaption></figure>`;
}
function openHelp(k) {
  const h = T.help[k]; if (!h) return;
  const video = (CONFIG.HELP_VIDEOS || {})[k];
  const opener = document.activeElement;
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="sheet help-card" role="dialog" aria-modal="true" aria-labelledby="hlt">
    <button class="close" type="button" aria-label="${T.helpBack}">×</button>
    ${h.lesson ? `<small class="over">${esc(h.lesson)}</small>` : ''}<h2 id="hlt">${esc(h.title)}</h2>
    ${h.what ? `<p class="hq">${T.helpWhat}</p><p>${esc(h.what)}</p>` : ''}
    ${h.why ? `<p class="hq">${T.helpWhy}</p><p>${esc(h.why)}</p>` : ''}
    ${h.how ? `<p class="hq">${T.helpHow}</p><p>${esc(h.how)}</p>` : ''}
    ${h.quote ? `<blockquote>${esc(h.quote)}${h.quoteSrc ? `<small>${esc(h.quoteSrc.replace(/,?\s*\d{1,2}:\d\d(:\d\d)?/g, ''))}</small>` : ''}</blockquote>` : ''}
    ${video ? `<a class="btn2" href="${esc(video)}" target="_blank" rel="noopener">${T.helpVideo}</a>` : ''}
    ${inspireHtml()}
    <button class="btn" type="button" id="hback">${T.helpBack}</button></div>`;
  const close = () => { document.removeEventListener('keydown', onKey); m.remove(); opener?.focus?.({ preventScroll: true }); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('.close') || e.target.id === 'hback') close(); });
  document.body.appendChild(m); $('#hback', m).focus();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-help]'); if (b) { e.preventDefault(); openHelp(b.dataset.help); } });

// ===== רכיבי טופס. כל שדה נושא data-k, והשמירה אוטומטית =====
const inp = (k, v, ph = '', type = 'text', extra = '') => `<input type="${type}" data-k="${k}" value="${esc(v)}" placeholder="${esc(ph)}" ${extra}>`;
const ta = (k, v, ph = T.writeHere, rows = 2) => `<textarea data-k="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(v)}</textarea>`;
const seg = (k, v, opts) => `<div class="seg" role="radiogroup" data-seg="${k}">${opts.map(([val, lab]) => `<button type="button" role="radio" aria-checked="${v === val}" class="${v === val ? 'on' : ''}" data-v="${esc(val)}">${esc(lab)}</button>`).join('')}</div>`;
const scale = (k, v, label) => `<div class="scale" role="radiogroup" aria-label="${esc(label || '')}" data-seg="${k}" data-num="1">${[0, 1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${v === n}" class="${v === n ? 'on' : ''}" data-v="${n}">${n}</button>`).join('')}</div>`;
// בחירת שעה מרשימה, כל רבע שעה (בטלפון נפתח גלגל בחירה). ערך ישן כמו 0830 מוצג כ-8:30
const normTime = (v) => { const s = String(v || '').trim(); const m = s.match(/^(\d{1,2})[:.]?(\d{2})$/); return m && +m[1] < 24 && +m[2] < 60 ? `${+m[1]}:${m[2]}` : s; };
const TIMES = Array.from({ length: (24 - 5) * 4 }, (_, i) => { const t = 5 * 60 + i * 15; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; });
const timeSel = (k, v, label = T.openTomorrowQ) => { const cur = normTime(v); const opts = cur && !TIMES.includes(cur) ? [cur, ...TIMES] : TIMES;
  return `<select data-k="${k}" class="tsel" aria-label="${esc(label)}"><option value="">${T.pickTime}</option>${opts.map((t) => `<option value="${t}"${t === cur ? ' selected' : ''}>${t}</option>`).join('')}</select>`; };
const hb = (fn, b) => { const k = '\u0001'; return `<span>${filled(b) ? esc(fn(k)).replace(k, `<b class="bword">${esc(String(b).trim())}</b>`) : esc(fn(b))}</span>`; }; // ההוויה שלה מודגשת בוורוד בתוך השאלה (שושי 18.11)
const card = (inner, cls = '', key = '') => `<section class="card ${cls}" ${key ? `data-req="${key}"` : ''}>${inner}</section>`;

// קישור שדות למודל. path כמו "sub_beings.2" או "habits.0.text"
function setPath(obj, path, val) {
  const ks = path.split('.'); let o = obj;
  for (let i = 0; i < ks.length - 1; i++) { const k = isNaN(ks[i]) ? ks[i] : +ks[i]; if (o[k] == null) o[k] = isNaN(ks[i + 1]) ? {} : []; o = o[k]; }
  const last = isNaN(ks.at(-1)) ? ks.at(-1) : +ks.at(-1); o[last] = val;
}
function bindForm(model, save) {
  let t;
  const later = () => { clearTimeout(t); t = setTimeout(() => save(model), 700); };
  window.onpagehide = () => { clearTimeout(t); save(model); };
  $$('[data-k]', root).forEach((el) => el.addEventListener('input', () => { setPath(model, el.dataset.k, el.value); later(); el.closest('.miss')?.classList.remove('miss'); }));
  $$('[data-seg]', root).forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const v = g.dataset.num ? +b.dataset.v : b.dataset.v;
    $$('button', g).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    setPath(model, g.dataset.seg, v); save(model); g.closest('.miss')?.classList.remove('miss');
    g.dispatchEvent(new CustomEvent('pick', { detail: v, bubbles: true }));
  }));
  return () => { clearTimeout(t); save(model); };
}
function markMissing(list) {
  $$('.miss', root).forEach((x) => x.classList.remove('miss'));
  list.forEach((k) => $(`[data-req="${k}"]`, root)?.classList.add('miss'));
  const first = $('.miss', root); if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ===== ניתוב =====
function go(h) { if (location.hash === h) render(); else location.hash = h; }
window.addEventListener('hashchange', render);

let linkChecked = false, linkErr = false, firstRender = true;
async function render() {
  if (!linkChecked) {
    linkChecked = true;
    const th = new URLSearchParams(location.hash.slice(1)).get('th');
    if (th && api.live) { history.replaceState(null, '', location.pathname + '#/today'); return renderTapIn(th); }
    if (/error_code=|error=/.test(location.hash + location.search)) { linkErr = true; history.replaceState(null, '', location.pathname + '#/today'); }
    else if (await api.fromLink()) { D = null; setUnlocked(true); }
  }
  const user = api.user();
  root.classList.remove('wide-root');
  if (!user) { const n = linkErr; linkErr = false; return renderLogin('email', '', n ? T.linkExpired : ''); }
  linkErr = false;
  if (!D) {
    root.innerHTML = `<main class="app"><div class="top">${logoImg()}</div></main>`;
    try { D = await api.load(); } catch (e) { root.innerHTML = `<main class="app"><p class="err">${esc(e.message)}</p><button class="btn" onclick="location.reload()">${T.retry}</button></main>`; return; }
  }
  const lx = getLx();
  applyLook(P().gender, lx || P().lang || curL);
  if (lx) { if (P().lang !== curL) api.saveProfile({ lang: curL }); setLx(null); }
  // קישור משיעור: ?level=being או ?level=full
  const qLevel = new URLSearchParams(location.search).get('level');
  if (['being', 'goals', 'full'].includes(qLevel) && P().level !== qLevel && !lvLocked(qLevel)) api.saveProfile({ level: qLevel });
  if (P().pin_hash && !isUnlocked()) return renderLock();
  if (!P().terms_at) return renderTerms();
  const [, r1, r2] = (location.hash || '#/today').split('?')[0].split('/');
  // המסך האחרון שבו היא עבדה (פתיחה, סגירה, פתק שבועי, תחקיר), כדי שמסכי הדיוק יחזירו אליו
  const work = r1 === 'open' ? 'open' : r1 === 'close' ? 'close' : r1 === 'week' && r2 === 'open' ? 'weekOpen' : r1 === 'week' && r2 === 'close' ? 'debrief' : (r1 === 'today' || !r1) && !(D.days[today()] || {}).opened_at ? 'open' : null;
  // פתיחה מחדש של האפליקציה (אחרי שנסגרה ברקע) מתחילה תמיד ב״היום״. אם הייתה באמצע מילוי (פתיחה, סגירה, פתק שבועי, תחקיר) - חוזרים לשם (6.12)
  if (firstRender) {
    firstRender = false;
    let last = null; try { last = JSON.parse(localStorage.getItem('ls-work-last')); } catch {}
    const here = (location.hash || '#/today').split('?')[0];
    if (last && (here === '#/today' || here === '#/' || here === '#') && last[0] !== here && Date.now() - last[2] < 3 * 3600e3) { history.replaceState(null, '', location.pathname + location.search + last[0]); return render(); }
  }
  if (work) { try { sessionStorage.setItem('ls-work', JSON.stringify([location.hash || '#/today', work])); localStorage.setItem('ls-work-last', JSON.stringify([location.hash || '#/today', work, Date.now()])); } catch {} }
  else if (c2() && (r1 === 'diag' || r1 === 'vis' || C3_ROUTES.includes(r1) || C4_ROUTES.includes(r1) || C5_ROUTES.includes(r1))) { try { localStorage.setItem('ls-work-last', JSON.stringify([location.hash, r1, Date.now()])); } catch {} } // מחזור 2: באמצע האבחון או ההדמיה - חוזרים לשם (6.12)
  else if (!['refine', 'being-guide'].includes(r1)) { try { localStorage.removeItem('ls-work-last'); } catch {} } // יצאה מהמילוי (סיימה או עברה למסך אחר)
  // אחרי ההתנסות הגישה נסגרת: רק מסך ההצעה והגדרות (ליציאה)
  if (offerActive() && r1 !== 'offer' && r1 !== 'settings' && r1 !== 'summary') return go('#/offer');
  // מסך קופץ פעם ביום בזמן ההתנסות: כמה ימים נשארו ואיך ממשיכים (שושי 21.11)
  if (!offerActive() && r1 !== 'summary') maybeTrialPop();
  if (c2()) {
    c2AutoUnlock();
    try { trackReport(trackNow()); } catch {} // 13.12: מצב המסלול נשמר בשרת אחרי כל מסך, כדי שהפורטל יידע מה חסר
    const g = C5_ROUTES.includes(r1) ? (wkOpen(r1 === 'gap' ? 16 : 25) ? null : { week: r1 === 'gap' ? 16 : 25 }) // מחזור 2 (שלב 4): מטפלת בפער משבוע 16, רגע של פער משבוע 25
      : (r1 === 'open' || r1 === 'close' || C4_ROUTES.includes(r1)) ? gate('practice')
      : r1 === 'diag' || r1 === 'vis' || C3_ROUTES.includes(r1) ? (haveRoute('#/' + r1) ? null : gate(r1)) // 13.12: מה שכבר יש לה נפתח גם לפני השבוע שלו
      : r1 === 'base' && r2 ? (haveRoute('#/base/' + r2) ? null : gate(r2))
      : r1 === 'week' && r2 !== 'mirror' && !c3() ? (gate('goals') || (r2 === 'close' && !(D.weeks[wsFromHash()] || {}).opened_at ? { k: 'debrief', need: ['note'] } : null))
      : null;
    if (g) return renderLocked(g, r1 === 'week' ? 'week' : r1 === 'open' || r1 === 'close' || C4_ROUTES.includes(r1) ? 'today' : 'journey');
  }
  if (r1 === 'today' || !r1) setTimeout(consentCheck, 600); // 8.12: ההודעה הקופצת של אוריה
  switch (r1) {
    case 'journey': return renderJourney();
    case 'weeks': return c2() ? (r2 ? renderWeekC2(+r2) : renderJourney()) : go('#/journey');
    case 'wb': return c2() ? renderWb(r2 || '') : go('#/today');
    case 'coach': return renderCoachRoute();
    case 'diag': return c2() ? renderDiag(r2 || '') : go('#/today');
    case 'vis': return c2() ? renderVis(r2 || '') : go('#/today');
    case 'beings': return c2() ? renderBeings() : go('#/today');
    case 'morning': return c2() ? renderMorning() : go('#/today');
    case 'deep': return c2() ? renderDeep() : go('#/today');
    case 'peak': return c2() ? renderPeak() : go('#/today');
    case 'letter': return c2() ? renderLetter() : go('#/today');
    case 'wplan': return c2() ? renderWplan() : go('#/today');
    case 'wsum': return c2() ? renderWsum() : go('#/today');
    case 'gap': return c2() ? renderGap() : go('#/today');
    case 'gapm': return c2() ? renderGapm() : go('#/today');
    case 'week': return r2 === 'open' ? renderWeekOpen() : r2 === 'close' ? renderWeekClose() : r2 === 'mirror' ? renderMirror() : renderWeek();
    case 'progress': return renderProgress();
    case 'collection': return renderCollection(T.collectionFilters[r2] ? r2 : 'all');
    case 'base': return r2 ? renderBasePart(r2) : renderJourney();
    case 'note': return renderNote(r2 || today());
    case 'sticker': return renderSticker(r2 || today());
    case 'close': return renderClose(r2 || today());
    case 'open': return renderOpen(r2 || today());
    case 'refine': return renderRefine(r2 || 'open');
    case 'being-guide': return renderBeingGuide();
    case 'settings': return r2 === 'pin' ? renderPinSet() : renderSettings();
    case 'feedback': return renderFeedback();
    case 'reflect': return WFB_ON ? renderWeeklyFb() : go('#/today');
    case 'offer': return renderOffer();
    case 'summary': return renderSummary();
    case 'admin': return P().is_admin ? renderAdmin({ root, api, T, esc, shell, toast, CONFIG, mdLite, me: P().id }) : go('#/today');
    default: return renderToday();
  }
}

// ===== קוד נעילה (רשות). נשמר כגיבוב בפרופיל, ולכן חל בטלפון, במחשב ובכל מכשיר =====
const pinHash = async (pin) => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode((api.user() || {}).id + ':' + pin)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); };
const isUnlocked = () => { try { return sessionStorage.getItem('ls-unlocked') === '1'; } catch { return true; } };
const setUnlocked = (v) => { try { if (v) sessionStorage.setItem('ls-unlocked', '1'); else sessionStorage.removeItem('ls-unlocked'); } catch {} };
function renderLock() {
  root.innerHTML = `<main class="app"><div class="login">${logoImg()}${hd(T.loginSub, T.lockTitle)}
    <form id="f" class="card" novalidate><label class="q" for="pin">${T.lockHint}</label>
      <input id="pin" class="code" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="6" dir="ltr">
      <p class="err" id="er" role="alert" hidden></p><button class="btn" type="submit">${T.enter}</button>
      <button class="lnk" type="button" id="forgot">${T.lockForgot}</button></form></div></main>`;
  setTimeout(() => $('#pin')?.focus(), 50);
  $('#f').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await pinHash($('#pin').value.trim()) === P().pin_hash) { setUnlocked(true); render(); }
    else { const er = $('#er'); er.textContent = T.lockWrong; er.hidden = false; $('#pin').value = ''; $('#pin').focus(); }
  });
  $('#forgot').addEventListener('click', async () => { if (!confirm(T.lockForgotHint)) return; await api.logout(); setUnlocked(false); D = null; go('#/'); });
}
// הגדרת קוד: פעמיים, לאישור
function renderPinSet(step = 1, first = '') {
  shell(`${hd('', T.pinTitle, 'settings')}
    <form id="pf" class="card" novalidate><label class="q" for="np">${step === 1 ? T.pinNew : T.pinAgain}</label>
      <input id="np" class="code" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="6" dir="ltr">
      <p class="err" id="er" role="alert" hidden></p><button class="btn" type="submit">${T.pinNext}</button></form>
    <a class="btn2" href="#/settings">${T.back}</a>`, '');
  setTimeout(() => $('#np')?.focus(), 50);
  $('#pf').addEventListener('submit', async (e) => {
    e.preventDefault(); const v = $('#np').value.trim(); const er = $('#er');
    if (!/^\d{4,6}$/.test(v)) { er.textContent = T.pinDigits; er.hidden = false; return; }
    if (step === 1) return renderPinSet(2, v);
    if (v !== first) { toast(T.pinMismatch); return renderPinSet(1); }
    api.saveProfile({ pin_hash: await pinHash(v) }); setUnlocked(true); toast(T.pinSaved); go('#/settings');
  });
}
// חוזרים לאפליקציה אחרי זמן: נועלים שוב (אם יש קוד), וטוענים מחדש את מה שנשמר במכשיר אחר
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); try { window.onpagehide && window.onpagehide(); } catch {} return; }
  if (!hiddenAt || !api.user()) return;
  const away = Date.now() - hiddenAt; hiddenAt = 0;
  if (away > 3 * 60e3 && D && P().pin_hash) setUnlocked(false);
  if (away > 30e3) { D = null; render(); }
  else if (D && P().pin_hash && !isUnlocked()) render();
});

// ===== כניסה =====
// מסך ״לחצי כדי להיכנס״ אחרי הכפתור במייל
function renderTapIn(th) {
  root.innerHTML = `<main class="app"><div class="login">${logoImg()}${hd(T.loginSub, T.tapInTitle)}
    <div class="card"><p class="hint">${T.tapInHint}</p><p class="err" id="er" role="alert" hidden></p>
    <button class="btn" type="button" id="tapin">${T.tapInBtn}</button></div></div></main>`;
  $('#tapin').addEventListener('click', async (e) => {
    e.target.disabled = true;
    try { await api.verifyHash(th); D = null; setUnlocked(true); render(); }
    catch { renderLogin('email', '', T.linkExpired); }
  });
}
function renderLogin(step = 'email', email = '', note = '') {
  if (isEs()) setLx('es');
  root.innerHTML = `<main class="app"><div class="login">
    ${logoImg()}
    ${hd(T.loginSub, T.loginTitle)}
    ${api.live ? '' : `<div class="banner demo">${T.demoBanner}</div>`}
    ${note ? `<div class="banner" role="alert">${note}</div>` : ''}
    <form id="f" class="card" novalidate>
      ${step === 'email'
        ? `<label class="q" for="em">${T.emailLabel}</label><input id="em" type="email" inputmode="email" autocomplete="email" dir="ltr" value="${esc(email)}" required>
           <p class="err" id="er" role="alert" hidden></p><button class="btn" type="submit">${T.sendCode}</button>`
        : `<p class="hint">${T.codeSent}</p><label class="q" for="cd">${T.codeLabel}</label>
           <input id="cd" class="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" ${api.live ? '' : 'placeholder="כל קוד בהדגמה"'}>
           <p class="err" id="er" role="alert" hidden></p><button class="btn" type="submit">${T.enter}</button>
           <button class="lnk" type="button" id="back">${T.otherEmail}</button>`}
    </form>
    <p class="fine">${T.rememberNote}</p>
    ${isEs() ? `<p class="fine"><button class="lnk" type="button" id="tohe" lang="he" dir="rtl">עברית</button></p>` : ''}</div></main>`;
  const f = $('#f'), er = $('#er');
  $('#tohe')?.addEventListener('click', () => { setLx('he'); applyLook(curG, 'he'); renderLogin(step, email, note); });
  $('#back')?.addEventListener('click', () => renderLogin('email', email));
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); er.hidden = true; const b = $('button[type=submit]', f); b.disabled = true;
    try {
      if (step === 'email') {
        const em = $('#em').value.trim(); if (!/^\S+@\S+\.\S+$/.test(em)) throw new Error(T.badEmail);
        await api.sendCode(em); renderLogin('code', em); setTimeout(() => $('#cd')?.focus(), 50);
      } else {
        await api.verify(email, $('#cd').value || '000000'); D = null; setUnlocked(true); go('#/today');
      }
    } catch (x) { er.textContent = step === 'code' ? T.badCode : x.code === 'not_invited' ? T.notInvited : x.message === T.badEmail ? T.badEmail : T.genericError; er.hidden = false; b.disabled = false; }
  });
}

// ===== תקנון ופרטיות (פעם אחת) =====
function renderTerms() {
  const m = { full_name: P().full_name || '', share: null, kind: P().self_kind || (P().kind !== 'other' ? P().kind : null), level: levelOf() };
  root.innerHTML = `<main class="app"><div class="login">${logoImg()}${hd('', T.termsTitle)}
    <section class="card">
      <ul class="lstx">${(c2() ? T.termsLinesC2 : T.termsLines).map((l) => `<li class="it" style="margin-bottom:8px">${l}</li>`).join('')}</ul>
      <label class="q" for="nm">${T.nameLabel}</label><input id="nm" type="text" autocomplete="name" value="${esc(m.full_name)}">
      <p class="q">${T.kindQ}</p>${seg('kind', m.kind, Object.entries(T.kinds))}
      <p class="q">${T.levelQ}</p>${levelPick(m.level)}
      ${c2() ? '' : `<p class="q">${T.shareQ}</p>${seg('share', null, [['yes', T.shareYes], ['no', T.shareNo]])}
      <p class="hint">${T.shareNote}</p>`}
      <label class="agree"><input type="checkbox" id="ag"> ${T.termsAgree}</label>
      ${c2() ? (CONFIG.PRIVACY_LINK ? `<a href="${esc(CONFIG.PRIVACY_LINK)}" target="_blank" rel="noopener">${T.termsLinkC2}</a>` : '') : CONFIG.TERMS_LINK ? `<a href="${esc(CONFIG.TERMS_LINK)}" target="_blank" rel="noopener">${T.termsLink}</a>` : ''}
      <p class="err" id="er" role="alert" hidden></p>
      <button class="btn" id="go">${T.enter}</button>
    </section></div></main>`;
  bindForm(m, () => {});
  $('#go').addEventListener('click', () => {
    const er = $('#er');
    if (!$('#ag').checked) { er.textContent = T.mustAgree; er.hidden = false; return; }
    api.saveProfile({ full_name: $('#nm').value.trim(), share_journal: c2() ? true : m.share === 'yes', self_kind: m.kind || null, level: m.level || 'being', terms_at: new Date().toISOString() });
    go(m.level === 'full' ? '#/base' : '#/today');
  });
}

// ===== פסים בראש ״היום״ =====
// סוף ההתנסות: 7 ימים מההרשמה ולא אחרי 27.11 14:00 (trial_ends_at מהשרת). השרת גם חוסם שמירה וקריאה אחרי הזמן הזה
function trialEndsMs() { const p = P(); if (p.member || p.is_admin) return null; if (p.trial_ends_at) return Date.parse(p.trial_ends_at); return p.trial_end ? Date.parse(p.trial_end + 'T23:59:59') : null; }
// ימים שנשארו לפי תאריך (כולל היום). ההתנסות נגמרת בסוף היום השביעי, אז היום הראשון הוא בונוס ולא נספר מעבר ל-7
function trialLeft() { const e = trialEndsMs(); if (e === null) return null; if (Date.now() >= e) return 0; return Math.min(7, daysBetween(today(), iso(new Date(e - 1000))) + 1); }
function offerActive() { const e = trialEndsMs(); return e !== null && Date.now() >= e; }
function banners() {
  const out = []; const t = today();
  // משוב שבועי (20.11): משוב חדש שלא נקרא, ושאלת ההסכמה למי שלא שיתפה יומן
  if (WFB().some((f) => !f.seen_at)) out.push(`<a class="banner soft" href="#/reflect" style="display:block;text-decoration:none;color:inherit"><b>${T.fbBanner}</b></a>`);
  const left = trialLeft();
  if (left && left > 0) out.push(`<div class="banner soft">${T.trialBanner(left)}</div>`);
  // שאלת משוב ביום 5 או 6 של ההתנסות
  const st = api.feedbackState();
  if (P().trial_start && left !== null && left > 0 && daysBetween(P().trial_start, t) >= 4 && st !== 'sent' && st !== 'later:' + t)
    out.push(`<div class="banner soft"><b>${T.feedbackTitle}</b><a class="lnk" href="#/feedback">${T.feedbackOpen}</a></div>`);
  const y = addDays(t, -1); const yd = D.days[y];
  if (startedDay(yd) && !yd.closed_at && canStillClose(y)) { const yn = T.dayNames[parse(y).getDay()];
    out.push(`<div class="banner">${T.closeYesterday(yn)} <a class="lnk" href="#/close/${y}">${T.closeYesterdayCta(yn)}</a></div>`); }
  if (hasAchievement() && F().achievement_date && F().achievement_date < t) out.push(`<div class="banner">${T.achievementPassedBanner} <a class="lnk" href="#/base/achievement">${T.achievementPassedCta}</a></div>`);
  // 13.12 (שושי): במסלול אין יותר באנר שבוע. המידע עבר לשורה שמתחת לסרגל השבועות (todayHead)
  if (c2() && levelOf() === 'being' && (c3() ? wkOpen(6) : !gate('practice'))) out.push(c4Banners()); // מחזור 3: תזכורות התכנון השבועי רק כשהגיעה לשבוע 6 במסלול
  if (levelOf() === 'being') { if (hasBase() && !(c2() && gate('goals'))) out.push(`<div class="banner soft">${T.levelUpBanner} <a class="lnk" href="#/settings">${T.levelUpCta}</a></div>`); }
  else if (!goalsMode() && !hasBase()) out.push(`<div class="banner"><b>${T.baseTitle}</b>${T.needBaseBanner} <a class="lnk" href="#/base">${T.baseGo}</a></div>`);
  else {
    const w = D.weeks[weekStart(t)];
    if (!w || !w.opened_at) { const nb = `<div class="banner soft">${T.weekNoteReminder} <a class="lnk" href="#/week/open">${T.weekNoteCta}</a></div>`; if (c2()) out.unshift(nb); else out.push(nb); } // 13.12: במסלול תזכורת הפתק ראשונה, מעל שאר הבאנרים
  }
  return out.join('');
}
// 13.12 (שושי: ״יש שם פעמיים... מיותר״): ראש ״היום״ במסלול - סרגל שבועות, שורה אחת, כפתור אחד, ואז הבאנרים והיום עצמו.
// מחוץ למסלול: בדיוק כמו קודם
function todayHead(hdHtml) {
  if (!c2()) return banners() + hdHtml;
  const t = trackNow(); trackReport(t);
  const line = t.cur >= TRACK_N ? T.jy.todayIn(TRACK_N) : t.st === 'ready' ? T.jy.todayWait(t.n) : t.cur ? T.jy.todayIn(t.cur) : T.jy.todayStart;
  const href = t.start ? (wkOpen(1) ? '#/diag' : '#/weeks/1') : t.pend ? t.pend[3] : '#/journey';
  setTimeout(stripCenter, 0);
  return `${weekStrip()}<p class="it jyline">${esc(line)}</p><a class="btn jycont" href="${href}">${esc(T.jy.cont)}</a>${banners()}${hdHtml}`;
}

// ===== היום =====
// ===== משוב שבועי (שושי 20.11) =====
// נכתב במוצאי שבת לכל מי שסגרה לפחות שני ימים, אלא אם כיבתה. שיתפה יומן: שושי רואה. לא שיתפה: רק היא, ויכולה לאשר לשושי סיכום מסוים (21.11).
// שושי 21.11: ״המשוב השבועי כרגע מיותר״. כבוי עד שתחליט. הדלקה: WFB_ON = true
const WFB_ON = false;
const WFB = () => (WFB_ON && D && D.wfb) || [];
const fbActive = () => P().weekly_fb !== 'off';
// עיצוב קל לטקסט המשוב: ## כותרת, - נקודה, **מודגש**, *נטוי*. הכל עובר esc קודם.
function mdLite(src) {
  const inl = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  const out = []; let para = []; let list = []; let ord = false;
  const endPara = () => { if (para.length) out.push(`<p>${para.map(inl).join('<br>')}</p>`); para = []; };
  const endList = () => { if (list.length) out.push(`<${ord ? 'ol' : 'ul'}>${list.map((x) => `<li>${inl(x)}</li>`).join('')}</${ord ? 'ol' : 'ul'}>`); list = []; };
  String(src || '').split('\n').forEach((raw) => { const l = raw.trim();
    if (!l) { endPara(); endList(); return; }
    if (/^#{1,3} /.test(l)) { endPara(); endList(); out.push(`<h3>${inl(l.replace(/^#+ /, ''))}</h3>`); return; }
    if (/^[-•] /.test(l)) { endPara(); if (ord) endList(); ord = false; list.push(l.slice(2)); return; }
    if (/^\d+\. /.test(l)) { endPara(); if (!ord) endList(); ord = true; list.push(l.replace(/^\d+\. /, '')); return; }
    endList(); para.push(l); });
  endPara(); endList();
  return out.join('');
}
const dm = (s) => { const d = parse(s); return `${d.getDate()}.${d.getMonth() + 1}`; };
function renderWeeklyFb() {
  const list = WFB();
  let body = `${hd('', T.fbTitle, 'week')}<p class="hint">${T.fbSub}</p>`;
  if (!list.length) body += card(`<p class="it">${esc(fbActive() ? T.fbEmpty : T.fbEmptyOff)}</p>`);
  const priv = (f) => P().share_journal ? `<p class="hint">${T.fbPrivShared}</p>`
    : f.shared ? `<p class="hint">${T.fbSharedNow}</p>`
    : `<p class="hint">${T.fbPrivOnly}</p><button type="button" class="btn2" data-fbshare="${esc(f.week_start)}">${T.fbShareBtn}</button>`;
  list.forEach((f) => { body += card(`<div class="ct">${esc(T.fbWeekOf(dm(f.week_start), dm(addDays(f.week_start, 6))))}</div><div class="fbbody">${mdLite(f.body)}</div>${priv(f)}`); });
  shell(body, 'week');
  list.forEach((f) => api.seenWeeklyFb(f.week_start));
}
root.addEventListener('click', (e) => { const b = e.target.closest('[data-fbshare]'); if (!b) return; api.shareWeeklyFb(b.dataset.fbshare); toast(T.saved); renderWeeklyFb(); });

// ===== במהלך היום ופירוק סיטואציות (שושי 1.12) =====
// בלי שינוי במסד, הכל בתוך days.deep: during = מה שנכתב במהלך היום, outs = רגעים נוספים בסגירה, words = דירוג מילות הבוקר.
// הרגע הראשון בסגירה נשאר בעמודות הישנות (out_situation, out_inner, out_thought, back_help), כך שימים ישנים, הדשבורד וה-PDF ממשיכים לעבוד
const durOf = (d) => ((d && d.deep && d.deep.during) || []).filter((e) => e && e.k && T.duringParts[e.k]);
const extraOuts = (d) => ((d && d.deep && d.deep.outs) || []).filter(Boolean);
const outFilled = (b) => !!b && [b.sit, b.inner, b.thought, b.help].some(filled);
const outBlocks = (d) => [{ sit: d.out_situation, inner: d.out_inner, thought: d.out_thought, help: d.back_help }, ...extraOuts(d)].filter(outFilled);
// לבנק החוויות: גם רגע שנכתב במהלך היום ועוד לא הגיע לסגירה (יום שלא נסגר)
const dayOuts = (d) => [...outBlocks(d), ...durOf(d).filter((e) => e.k === 'out' && !e.used).map((e) => ({ sit: e.sit, inner: e.inner, thought: e.thought })).filter(outFilled)];
// מה עזר לי לחזור בפועל: מכל הרגעים, ומה שנכתב במהלך היום
const dayHelps = (d) => [...outBlocks(d).map((b) => b.help), ...durOf(d).filter((e) => e.k === 'help').map((e) => e.text)].filter(filled).map((x) => String(x).trim());
const durText = (e) => (e.k === 'out' ? [e.sit, e.inner, e.thought].filter(filled).join(' · ') : String(e.text || ''));
let durOpen = null; // איזה חלק פתוח לכתיבה במסך היום
function duringHtml(day) {
  const list = durOf(D.days[day] || {}); const PT = T.duringParts;
  const form = durOpen ? `<div class="durform"><p class="q">${esc(PT[durOpen][0])}</p><p class="hint">${esc(PT[durOpen][1])}</p>
    ${durOpen === 'out' ? T.duringOutFields.map(([l, ph], i) => `<p class="durl">${esc(l)}</p><textarea id="dur${i}" rows="2" placeholder="${esc(ph)}" aria-label="${esc(l)}"></textarea>`).join('') + `<p class="hint">${esc(T.duringOutNote)}</p>`
      : `<textarea id="dur0" rows="3" placeholder="${esc(T.writeHere)}" aria-label="${esc(PT[durOpen][0])}"></textarea>`}
    <button type="button" class="btn" id="dursave">${T.duringSave}</button><button type="button" class="btn2" id="durcancel">${T.duringCancel}</button></div>` : '';
  return card(`<div class="ct"><img class="ct-ico" src="img/icons/reflect.png" width="34" height="34" alt="" aria-hidden="true">${T.duringTitle} ${tag(0)}</div><p class="hint">${T.duringIntro}</p>
    <div class="chips durparts" id="durparts">${Object.entries(PT).map(([k, [l]]) => `<button type="button" aria-pressed="${durOpen === k}" class="${durOpen === k ? 'on' : ''}" data-dp="${k}">${esc(l)}</button>`).join('')}</div>
    ${form}
    ${list.length ? `<div class="durlist">${list.slice().reverse().map((e) => `<div class="durit"><small>${esc(hhmm(e.at))} · ${esc(PT[e.k][0])}</small><p>${esc(durText(e))}</p><button type="button" class="durdel" data-durdel="${esc(e.id)}" aria-label="${esc(T.duringDel)}">×</button></div>`).join('')}</div>` : ''}`, 'durcard');
}
function wireDuring(day) {
  const redraw = () => { const y = window.scrollY; renderToday(); window.scrollTo(0, y); };
  const saveList = (list) => { const d = D.days[day] || {}; api.saveDay(day, { deep: { ...(d.deep || {}), during: list } }); };
  $('#durparts')?.addEventListener('click', (e) => { const b = e.target.closest('[data-dp]'); if (!b) return; durOpen = durOpen === b.dataset.dp ? null : b.dataset.dp; redraw(); $('#dur0')?.focus({ preventScroll: false }); });
  $('#durcancel')?.addEventListener('click', () => { durOpen = null; redraw(); });
  $('#dursave')?.addEventListener('click', () => {
    const k = durOpen; const v = (i) => ($('#dur' + i)?.value || '').trim();
    const e = k === 'out' ? { sit: v(0), inner: v(1), thought: v(2) } : { text: v(0) };
    durOpen = null;
    if (Object.values(e).some(filled)) { saveList([...durOf(D.days[day]), { id: Date.now().toString(36), at: new Date().toISOString(), k, ...e }]); toast(T.duringSaved); }
    redraw();
  });
  $$('[data-durdel]').forEach((b) => b.addEventListener('click', () => {
    if (!confirm(T.duringDelConfirm)) return;
    saveList(durOf(D.days[day]).filter((e) => e.id !== b.dataset.durdel)); redraw();
  }));
}
// בסגירה: כל מה שנכתב היום, מסודר לפי החלקים
function duringView(d) {
  const list = durOf(d); if (!list.length) return '';
  return `<details class="qs durview"><summary>${esc(T.duringViewBtn(list.length))}</summary>
    ${Object.entries(T.duringParts).map(([k, [l]]) => { const xs = list.filter((e) => e.k === k); return xs.length ? `<p class="q">${esc(l)}</p><ul>${xs.map((e) => `<li><small>${esc(hhmm(e.at))}</small> ${esc(durText(e))}</li>`).join('')}</ul>` : ''; }).join('')}</details>`;
}

function renderToday() {
  if (c2() && gate('practice')) return renderWeeks('today'); // מחזור 2: עד שנפתח תרגול ההוויה, הבית הוא השבועות
  const t = today(); const d = D.days[t] || {};
  if (!d.opened_at) return renderOpen(t, true);
  if (!d.closed_at) {
    shell(`${todayHead(hd(dayLabel(t), T.dayOpenedTitle, 'open'))}
      ${card(`<p class="ach">${esc(T.noteToday)} ${esc(d.being)}.</p>
        ${(d.sub_beings || []).filter(Boolean).length ? `<p class="hint">${esc(d.sub_beings.filter(Boolean).join(' · '))}</p>` : ''}
        ${filled(d.why_today) ? `<p class="it">${esc(d.why_today)}</p>` : ''}
        ${filled(d.key_action) ? `<p class="q">${fullMode() ? T.keyAction : goalsMode() ? T.gKeyLabel : T.keyActionSmall}</p><p class="it">${esc([d.key_action, d.key_amount, d.key_when].filter(Boolean).join(' · '))}</p>` : ''}
        ${d.win_belief ? `<p class="hint" style="margin-top:8px">${qt(esc(d.win_belief))}</p>` : ''}`)}
      <p class="hint">${filled(d.close_plan) ? T.closeAt(normTime(d.close_plan)) : T.dayOpenedSub}</p>
      <a class="btn" href="#/close/${t}">${T.toClose}</a>
      <div class="btnrow"><a class="btn2" href="#/note/${t}">${T.toMorningNote}</a><a class="btn2" href="#/open/${t}">${T.editOpening}</a></div>
      ${duringHtml(t)}`, 'today');
    wireDuring(t);
    return;
  }
  shell(`${todayHead(hd(dayLabel(t), T.dayClosedTitle, 'close'))}
    ${filled(d.hug_find) || filled(d.strength_find) ? card(`${filled(d.hug_find) ? `<p class="q">${T.giftHugHead}</p><p class="ins">${esc(d.hug_find)}</p>` : ''}${filled(d.strength_find) ? `<p class="q">${T.giftStrHead}</p><p class="ins">${esc(d.strength_find)}</p>` : ''}`) : filled(d.insight) ? card(`<p class="q">${T.insightQ}</p><p class="ins">${esc(d.insight)}</p>`) : filled(d.day_how) ? card(`<p class="q">${T.helloQ}</p><p class="ins">${esc(d.day_how)}</p>`) : ''}
    ${filled(d.hug_find) || filled(d.strength_find) || filled(d.insight) ? `<a class="btn" href="#/sticker/${t}">${filled(d.hug_find) || filled(d.strength_find) ? T.toGifts : T.toSticker}</a>` : ''}
    <div class="btnrow"><a class="btn2" href="#/close/${t}">${T.editClosing}</a><a class="btn2" href="#/progress">${T.tabs.progress}</a></div>
    ${card(`<p class="it" style="text-align:center">${T.dayClosedQuote}<small style="color:inherit;font-weight:400">${T.dayClosedQuoteBy}</small></p>`, 'flat')}`, 'today');
}

// המאמנת הדיגיטלית (6.12): מקום בתחתית מסך ״היום״. הכפתור נוסף רק אם השרת מאשר (כרגע רק שושי).
// ״לא מורשית״, שגיאה או שרת שלא עונה - המקום נשאר ריק ובלי גובה, והמסך לא מחכה לתשובה.
// תשובה שלילית נשמרת 10 דקות, כדי לא לפנות לשרת בכל מעבר למסך.
let coachUid = null, coachNoAt = 0;
function mountCoach() {
  try {
    const el = document.getElementById('coach-slot');
    const C = window.Coach;
    if (!el || !api.live || !C) return;
    if (!coachInit()) return;
    if (coachNoAt && Date.now() - coachNoAt < 10 * 60e3) return;
    C.mount(el).then((ok) => { if (!ok) coachNoAt = Date.now(); }).catch(() => { coachNoAt = Date.now(); });
  } catch {}
}

// ===== ההודעה הקופצת ״מאשרת ומתחילה עם המאמנת״ (8.12, החלטת שושי: ״רק מי שמאשרת״) =====
// מוצגת רק כשהשרת אומר שהמאמנת זמינה לה (ok) או שחסר רק האישור (no_consent). כל עוד הפיילוט דלוק - רק למי שבפיילוט.
// לחברת מועדון ולמחזור 1, שעוד לא אישרו, לא במחזור 2 ולא למנהלת. ״לא עכשיו״ - חוזרת אחרי 3 ימים.
// האישור (coach_consent בשרת): coach_consent_at, שיתוף היומן, ולחברת מועדון גם cohort=3 - המסלול בקצב עצמי.
// 13.12 (שושי): ״גישה כמו לתלמידות״ - גם המנהלת מקבלת את מכתב הבשורה והאישור (הפרופיל שלה kind=club), ואחרי האישור את ״השבועות שלי״ והפורטל. אין משתמשת מנהלת אחרת.
const needsConsent = () => !!D && api.live && !c2() && !P().coach_consent_at && ['club', 'graduate'].includes(kindOf());
function consentCheck() { // בכל כניסה ל״היום״. הבדיקה מול השרת נשמרת 30 שניות (Coach.status)
  try { if (!needsConsent() || !window.Coach || !coachInit()) return; window.Coach.status().then((code) => { if (code === 'ok' || code === 'no_consent') consentPop(); }).catch(() => {}); } catch {}
}
function consentPop(force) { // force: נפתחה ביוזמתה (מההגדרות) - בלי ההמתנה של ״לא עכשיו״
  if (!needsConsent() || document.querySelector('.modal.ccpop')) return;
  let later = null; try { later = localStorage.getItem('ls-cc-later'); } catch {}
  if (!force && later && later > addDays(today(), -3)) return;
  const club = kindOf() === 'club';
  const opener = document.activeElement;
  const m = document.createElement('div'); m.className = 'modal ccpop';
  // 10.12 (שושי אישרה): לחברת מועדון - שני מסכים. מסך 1 מכתב הבשורה, מסך 2 הפרטיות והאישור. לבוגרת שאינה במועדון - רק מסך 2.
  // ״לא עכשיו״ בשני המסכים (וגם × ו-Esc) - כמו קודם: חוזרת אחרי 3 ימים
  const para = (t) => esc(t).replace(/\n/g, '<br>');
  const letter = `<div class="ccs ccs1"${club ? '' : ' hidden'}>
    <button class="close" type="button" aria-label="${esc(T.cc.later)}">×</button>
    <h2 id="cct">${esc(T.cc.title)}</h2><p class="ccsub">${esc(T.cc.sub)}</p>
    <div class="ccletter">${T.cc.letter.map(([k, t, lead]) => k === 'h' ? `<h3>${esc(t)}</h3>` : k === 'b' ? `<p>${lead ? esc(lead) + ' ' : ''}<b>${para(t)}</b></p>` : `<p>${para(t)}</p>`).join('')}
      <p class="ccsig">${esc(T.cc.sig)}</p></div>
    <button class="btn" type="button" id="ccnext">${esc(T.cc.start)}</button>
    <button class="btn2 cclater" type="button">${esc(T.cc.later)}</button></div>`;
  const priv = `<div class="ccs ccs2"${club ? ' hidden' : ''}>
    <button class="close" type="button" aria-label="${esc(T.cc.later)}">×</button>
    <h2 id="cct2">${esc(T.cc.privTitle)}</h2>
    <p class="ccintro">${esc(T.cc.privIntro)}</p>
    <ol class="ccsec">${T.cc.secs.map(([b, t]) => `<li><b>${esc(b)}</b> ${esc(t)}</li>`).join('')}</ol>
    <label class="agree ccag"><input type="checkbox" id="ccag"> ${esc(T.cc.agree)}</label>
    <button class="btn" type="button" id="ccgo" disabled>${esc(T.cc.go)}</button>
    <button class="btn2 cclater" type="button" id="cclater">${esc(T.cc.later)}</button>
    <p class="hint cclnote">${esc(T.cc.laterNote)}</p>
    ${CONFIG.PRIVACY_LINK ? `<p class="cclnote"><a class="lnk" href="${esc(CONFIG.PRIVACY_LINK)}" target="_blank" rel="noopener">${esc(T.cc.privLink)}</a></p>` : ''}</div>`;
  m.innerHTML = `<div class="sheet help-card" role="dialog" aria-modal="true" aria-labelledby="${club ? 'cct' : 'cct2'}">${letter}${priv}</div>`;
  const close = () => { document.removeEventListener('keydown', onKey); m.remove(); opener?.focus?.({ preventScroll: true }); };
  const snooze = () => { try { localStorage.setItem('ls-cc-later', today()); } catch {} close(); };
  const onKey = (e) => { if (e.key === 'Escape') snooze(); };
  document.addEventListener('keydown', onKey);
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('.close') || e.target.closest('.cclater')) snooze(); });
  $('#ccnext', m).addEventListener('click', () => { // מסך 1 ← מסך 2
    $('.ccs1', m).hidden = true; $('.ccs2', m).hidden = false;
    const sh = $('.sheet', m); sh.setAttribute('aria-labelledby', 'cct2'); sh.scrollTop = 0; $('#cct2', m).setAttribute('tabindex', '-1'); $('#cct2', m).focus({ preventScroll: true });
  });
  $('#ccag', m).addEventListener('change', (e) => { $('#ccgo', m).disabled = !e.currentTarget.checked; }); // כמו אישור תקנון: בלי הסימון הכפתור לא פעיל
  $('#ccgo', m).addEventListener('click', async (e) => {
    const b = e.currentTarget; if (!$('#ccag', m).checked) return; b.disabled = true;
    try {
      const r = await api.coachConsent();
      if (!r || !r.ok) { toast(T.cc.err); b.disabled = !$('#ccag', m).checked; return; }
      try { localStorage.removeItem('ls-cc-later'); window.Coach?.refresh?.(); } catch {}
      coachNoAt = 0; orbMode = null; close();
      const c3now = (r.cohort || 0) >= 3; D = null;
      if (c3now) { go('#/weeks'); setTimeout(() => toast(T.cc.doneClub), 400); } else { await render(); toast(T.cc.done); }
    } catch { toast(T.cc.err); b.disabled = !$('#ccag', m).checked; }
  });
  document.body.appendChild(m); (club ? $('#ccnext', m) : $('#ccag', m)).focus({ preventScroll: true });
  if (club) $('.sheet', m).scrollTop = 0;
}
window.addEventListener('coach:no_consent', () => { try { window.Coach?.close?.(); } catch {} try { localStorage.removeItem('ls-cc-later'); } catch {} consentPop(); });

function coachInit() {
  const C = window.Coach; const uid = (api.user() || {}).id;
  if (!C || !uid || !api.live) return false;
  C.setNoConsent(c2() || !!P().coach_consent_at); // מחזור 2: בלי מסך אישור, האישור הוא החתימה על מדיניות הפרטיות במייל (6.12 לילה). מי שאישרה בהודעה הקופצת (8.12) - גם בלי
  if (uid !== coachUid) { C.init({ getToken: () => api.token(), supabaseUrl: CONFIG.SUPABASE_URL, anonKey: CONFIG.SUPABASE_ANON_KEY, userId: uid }); coachUid = uid; coachNoAt = 0; }
  return true;
}
// מחזור 2 (7.12): משוב לשלב (.coach-fb בכל שלב) ומכתב האבחון (.coach-letter ב-st1). נחשפים רק במחזור 2 וכשהשרת מאשר שהמאמנת זמינה לה (checkAvailable).
// המכתב השמור (c2_steps.diag.coach_letter) מוצג במקום שלו, והכתיבה של האבחון לא דורסת אותו (api.js, keepCoachLetter)
function wireCoachSlots() {
  try {
    if (!c2() || !api.live || !window.Coach) return;
    const els = $$('.coach-fb, .coach-letter', root); if (!els.length) return;
    if (!coachInit()) return;
    if (coachNoAt && Date.now() - coachNoAt < 10 * 60e3) return;
    const letter = ST('diag').coach_letter;
    els.forEach((el) => window.Coach.mountStage(el, { letter }).then((ok) => { if (!ok && !el.classList.contains('coach-letter')) coachNoAt = Date.now(); }).catch(() => {}));
  } catch {}
}
window.addEventListener('coach:letter', (e) => {
  const d = (e && e.detail) || {}; if (!d.text) return;
  api.setCoachLetter({ text: d.text, at: d.at || new Date().toISOString(), conversation_id: d.conversation_id || null });
  wireCoachSlots();
});
// קישור ישיר #/coach (6.12): מציג את ״היום״ ופותח את המאמנת אם היא זמינה לה. אחרת נשאר ב״היום״ בשקט
function renderCoachRoute() {
  history.replaceState(null, '', location.pathname + location.search + '#/today'); shell.last = location.hash;
  renderToday();
  try { if (coachInit()) window.Coach.checkAvailable().then((ok) => { if (ok) window.Coach.open(); }).catch(() => {}); } catch {}
}

// ===== אוריה בעיגול צף (13.12, שושי): בכל מסך, במקום הכפתור בתחתית ״היום״ =====
// מי שאישרה (או במחזור 2-3): פותח שיחה. מי שעוד לא אישרה (גם אחרי ״לא עכשיו״): פותח את מכתב הבשורה והאישור.
// מוצג רק כשהשרת אומר שאוריה זמינה לה (אותה בדיקה כמו קודם, נשמרת 30 שניות ב-coach.js). אחרת לא מוצג בכלל.
let orbMode = null; // 'coach' | 'letter' | null
const orbLabel = () => (orbMode === 'letter' ? T.jy.orbLetter : T.jy.orbCoach);
const orbHtml = (tab, wide) => (tab === 'locked' || wide || !api.live || !D ? '' : `<button type="button" class="orb" id="orb"${orbMode ? '' : ' hidden'} aria-label="${esc(orbLabel())}"><img src="img/coach/oriya-88.png" srcset="img/coach/oriya-176.png 2x" width="64" height="64" alt="" aria-hidden="true"></button>`);
function wireOrb(tries = 0) {
  const b = $('#orb', root); if (!b) return;
  if (!b.dataset.w) { b.dataset.w = '1'; b.addEventListener('click', () => { if (orbMode === 'letter') consentPop(true); else if (orbMode === 'coach') { try { if (coachInit()) window.Coach.open(); } catch {} } }); }
  if (!window.Coach) { if (tries < 5) setTimeout(() => wireOrb(tries + 1), 400); return; }
  try {
    if (!coachInit()) return;
    Promise.all([window.Coach.checkAvailable(), window.Coach.status()]).then(([ok, code]) => {
      const m = needsConsent() ? (code === 'ok' || code === 'no_consent' ? 'letter' : null) : ok && code !== 'no_consent' ? 'coach' : null;
      orbMode = m; const el = $('#orb', root); if (!el) return;
      el.hidden = !m; el.setAttribute('aria-label', orbLabel()); root.classList.toggle('orb-on', !!m);
      const jc = $('#jyc', root); if (jc) jc.hidden = m !== 'letter';
    }).catch(() => {});
  } catch {}
}

// ===== מסע האימון (13.12, שושי): לשונית אחת במקום ״הבסיס״ ו״השבועות שלי״ =====
// במחזור 2-3: כרטיס ״איפה אני במסע״, כל השבועות, הבסיס, והמסלול המלא (מקופל). ״משוב מאוריה״ נשאר בתוך כל שלב.
// לכל השאר: הבסיס כמו קודם, ולמי שעוד לא אישרה - שורה על מה ייפתח לה וכפתור למכתב (מוצג רק כשאוריה זמינה לה, כמו העיגול)
function renderJourney(tab = 'journey') {
  if (c2()) { // 13.12 (שושי): ״לראות את כל המסלול״ - כרטיס ״איפה אני״, ומתחתיו כל 25 השבועות בסדר עולה, כל אחד עם השלבים שלו. בלי גוש ״הבסיס שלי״ נפרד. 28.12 (שושי): במחזור 3 (מועדון ובוגרות שאישרו) ״הבסיס שלי״ חוזר, קבוע בראש הלשונית ופתוח תמיד. מחזור 2 בלי שינוי
    const cur = curWeek();
    shell(`${hd(cur ? T.c2.youAreIn(cur) : T.c2.notStarted, T.jy.title, 'journey')}
      ${c3() ? `<section class="jybase" id="mybase" aria-labelledby="mybt"><h2 class="jyh" id="mybt">${esc(T.baseTitle)}</h2>${baseHtml()}</section>` : ''}
      ${jyWhere()}
      ${cur >= 3 && cur <= 5 && !wkOpen(6) ? `<a class="btn2" href="#/morning">${esc(T.c3.mCta)}</a>` : ''}
      <p class="hint">${esc(c3() ? T.c3s.weeksIntro : T.c2.weeksIntro)}</p>
      ${jyWeeks()}`, tab);
    return;
  }
  const club = kindOf() === 'club';
  shell(`${hd(firstName(), T.baseTitle, 'journey')}${baseHtml()}
    ${needsConsent() ? `<section class="card jyc" id="jyc"${orbMode === 'letter' ? '' : ' hidden'}><p class="it">${esc(club ? T.jy.clubLine : T.jy.gradLine)}</p><button class="btn2" type="button" id="jyopen">${esc(T.jy.toLetter)}</button></section>` : ''}`, tab);
  $('#jyopen')?.addEventListener('click', () => consentPop(true));
}
const renderWeeks = (tab) => renderJourney(tab);

// ===== מחזור 2 - שלב 0 (6.12): סימון מחזור, אזור שבועי, מסלול וחסימות =====
// רק למי שמסומנת profiles.cohort >= 2 (נקבע במסד בלבד). לבוגרות, למועדון ולכל השאר שום דבר לא משתנה.
// שבוע נפתח בשרת (cohort_week_unlock): אחרי צפייה בשיעור (הפורטל מודד, או ״צפיתי בשיעור״), ולפחות שבוע אחרי שנפתח הקודם.
// החסימות: טבלה ג ב-מאמנת/החלטות-לפני-השקת-מחזור-2.md. כל הנוסחים ב-T.c2 הם טיוטה עד הכותבת ואישור שושי.
function c2() { return !!D && (P().cohort || 0) >= 2; }
// מחזור 3 = מסלול המועדון בקצב עצמי (8.12): נכנסות רק בלחיצה על ״מאשרת ומתחילה עם המאמנת״. התרגול המלא פתוח מהשבוע הראשון (לפי הבסיס שכבר כתבו),
// ושבוע במסלול נפתח כשכל השלבים של השבועות שלפניו הושלמו (trackRows), בלי המתנה של שבוע. מחזור 2 לא משתנה
function c3() { return c2() && (P().cohort || 0) >= 3; }
const C3_FREE = ['vis', 'future', 'practice', 'achievement', 'plan', 'channels', 'goals', 'full']; // בבסיס וברמות: במחזור 3 רק הבסיס החסר עוצר, לא השבוע
const CW = () => (D && D.cw) || {};
const LP = () => (D && D.lp) || {};
const wkOpen = (n) => !!CW()[n];
const curWeek = () => { let n = 0; for (let i = 1; i <= 25; i++) { if (CW()[i]) n = i; else break; } return n; };
const opensOn = (n) => (n <= 1 ? today() : CW()[n - 1] ? addDays(iso(new Date(CW()[n - 1])), 7) : null);
const weekState = (n) => { if (wkOpen(n)) return 'open'; if (n > curWeek() + 1) return 'locked'; if (c3Missing(n).length) return 'need'; if (c3()) return 'ready'; const o = opensOn(n); return o && o > today() && !D.tester ? 'soon' : 'ready'; }; // 13.12 (שושי): גם במחזור 2 שבוע נפתח רק אחרי שהמשימות שלפניו הושלמו (באפליקציה או ״השלמתי בחוברת״), כמו בפורטל
const WEEK_OF = { diag: 1, vis: 2, future: 2, beings: 3, morning: 3, deep: 5, peak: 5, letter: 5, practice: 6, achievement: 8, plan: 10, channels: 11, goals: 12, full: 15 };
const NEED_HREF = { future_general: '#/base/future', future_area: '#/base/future', future_specific: '#/base/future', achievement: '#/base/achievement', plan: '#/base/plan', key: '#/base/plan', note: '#/week/open' };
function needList(k) {
  const f = F(); const n = [];
  if (k === 'practice') ['future_general', 'future_area', 'future_specific'].forEach((x) => { if (!filled(f[x])) n.push(x); });
  if (k === 'achievement') ['future_area', 'future_specific'].forEach((x) => { if (!filled(f[x])) n.push(x); });
  if (k === 'plan' && !hasAchievement()) n.push('achievement');
  if (k === 'channels' && !hasPlan()) n.push('plan');
  if (k === 'goals' || k === 'full') { if (!hasAchievement()) n.push('achievement'); if (!hasPlan()) n.push('plan'); }
  if (k === 'full' && !filled(f.key_action_base)) n.push('key');
  return n;
}
// null = פתוח. { week } = השבוע עוד לא נפתח. { k, need } = חסר הבסיס שהחלק נבנה עליו
function gate(k) { if (!c2()) return null; if (c3() && C3_FREE.includes(k)) return null; // 12.12 (שושי): במחזור 3 התרגול, הרמות והבסיס פתוחים כמו לפני האישור - לא לפי שבוע ולא לפי בסיס חסר. מבטל את ״רק בסיס חסר עוצר״ מ-8.12
  const w = WEEK_OF[k]; if (w && !wkOpen(w)) return { week: w }; const need = needList(k); return need.length ? { k, need } : null; }
const fbSlot = (stage) => (c2() ? `<div class="coach-fb" data-stage="${stage}" hidden></div>` : ''); // מקום לכפתור ״להתייעץ עם המאמנת״ (משוב לשלב). מוסתר עד ש-wireCoachSlots מאשרת שהמאמנת זמינה (7.12)
const lessonUrl = (n) => `lessons/#/l/${n}`;
const DO_HREF = { diag: '#/diag', vis: '#/vis', beings: '#/beings', morning: '#/morning', area: '#/base/future', deep: '#/deep', peak: '#/peak', letter: '#/letter', wplan: '#/wplan', wsum: '#/wsum', gap: '#/gap', gapm: '#/gapm', achRe: '#/base/achievement', keyc: '#/base/plan', future: '#/base/future', guide: '#/being-guide', open: '#/open', close: '#/close', refine: '#/refine/open', achievement: '#/base/achievement', plan: '#/base/plan', channels: '#/base/channels', level: '#/settings', note: '#/week/open', debrief: '#/week/close', collection: '#/collection/insight' };
const WEEK_DO = { 1: ['diag'], 2: ['vis', 'future'], 3: ['morning', 'beings', 'guide'], 4: ['morning', 'area'], 5: ['morning', 'deep', 'peak', 'letter'], 6: ['guide', 'wplan', 'open', 'close', 'wsum'], 7: ['wplan', 'open', 'close', 'refine', 'wsum'], 8: ['achievement', 'wplan', 'open', 'close', 'wsum'], 9: ['achievement', 'wplan', 'open', 'close', 'wsum'], 10: ['plan', 'wplan', 'open', 'close', 'wsum'], 11: ['channels', 'wplan', 'open', 'close', 'wsum'], 12: ['level', 'note', 'open', 'close'], 13: ['debrief', 'note'], 14: ['debrief', 'note'], 15: ['achRe', 'level', 'keyc', 'note'], 16: ['gap', 'open', 'close', 'debrief'], 17: ['gap', 'open', 'close', 'debrief'], 18: ['gap', 'open', 'close', 'debrief'], 19: ['gap', 'open', 'close', 'debrief'], 20: ['gap', 'open', 'close', 'debrief'], 25: ['gapm', 'gap', 'open', 'close', 'debrief'] }; // 16-20 ו-25: שלב 4
const weekDo = (n) => (WEEK_DO[n] || (n === 22 ? ['open', 'close', 'debrief', 'collection'] : ['open', 'close', 'debrief'])).filter((k) => !['wplan', 'wsum'].includes(k) || levelOf() === 'being'); // תכנון וסיכום שבוע - רק בתרגול הוויה (שלב 3)
const WB_WEEKS = []; // שבועות שחלק מהתרגול שלהם עוד בחוברת. שבוע 1 נבנה בשלב 1, ושבועות 3-5 בשלב 2 (6.12)
let c2Auto = 0;
function c2AutoUnlock() { // צפתה בפורטל והשבוע כבר מותר - נפתח לבד
  const n = curWeek() + 1;
  if (!api.live || n > 25 || !LP()[n] || weekState(n) !== 'ready' || c2Auto === n) return;
  c2Auto = n; api.weekUnlock(n).then((r) => { if (r && r.ok) { toast(T.c2.opened(n)); render(); } }).catch(() => {});
}
function renderLocked(g, tab = 'today') {
  const body = g.week
    ? card(`<p class="it">${esc(T.c2.lockWeek(g.week))}</p>`, 'flat') + `<a class="btn" href="#/weeks/${g.week}">${esc(T.c2.toWeek(g.week))}</a>`
    : card(`<p class="it">${esc(T.c2.lockNeed)}</p><ul class="c2need">${g.need.map((x) => `<li><a class="lnk" href="${NEED_HREF[x]}">${esc(T.c2.need[x])}</a></li>`).join('')}</ul>${T.c2.why[g.k] ? `<p class="hint">${esc(T.c2.why[g.k])}</p>` : ''}`, 'flat')
      + `<a class="btn" href="${NEED_HREF[g.need[0]]}">${esc(T.c2.need[g.need[0]])}</a>`;
  shell(`${hd('', g.week ? T.c2.lockTitle : T.c2.lockNeedTitle, 'week')}${body}<a class="btn2" href="#/weeks">${esc(T.c2.toWeeks)}</a>`, tab);
}
const stLabel = (n, st) => (st === 'open' ? T.c2.stOpen : st === 'ready' ? T.c2.stReady : st === 'need' ? T.c3s.stNeed : st === 'soon' ? T.c2.stSoon(shortDate(opensOn(n))) : T.c2.stLocked);
function renderWeekC2(n) {
  if (!(n >= 1 && n <= 25)) return go('#/weeks');
  const st = weekState(n); let body = '';
  if (st === 'open') {
    const items = weekDo(n);
    if (items.length) body += `<p class="q">${esc(T.c2.inWeek)}</p>` + card(items.map((k) => `<a class="c2w s-open" href="${DO_HREF[k]}"><span class="c2tx">${esc(T.c2.do[k])}</span><span class="c2ar" aria-hidden="true">&#8249;</span></a>`).join(''), 'c2list');
    if (WB_WEEKS.includes(n) || !items.length) body += card(`<p class="it">${esc(items.length ? T.c2.inWorkbook : T.c2.inWorkbookAll)}</p>`, 'flat');
    const wbOpen = trackRows().filter(([k, w, ok]) => w === n && !ok && wbOk(k) && !(k === 'wsum' && levelOf() !== 'being')); // 10.12: ״השלמתי בחוברת״ לכל שלב של השבוע שעוד לא הושלם
    if (wbOpen.length) body += card(wbOpen.map(([k]) => `<a class="c2w s-open wbrow" href="#/wb/${k}"><span class="c2tx">${esc(T.wb.btn)}<small>${esc(T.c2.stages[k])}</small></span><span class="c2ar" aria-hidden="true">&#8249;</span></a>`).join(''), 'c2list');
    body += `<a class="btn2" href="${lessonUrl(n)}">${esc(T.c2.watchLesson)}</a>`;
  } else if (st === 'ready') {
    body += card(`<p class="it">${esc(T.c2.notWatched)}</p>`, 'flat') + `<a class="btn" href="${lessonUrl(n)}">${esc(T.c2.watchLesson)}</a>
      <p class="hint" style="text-align:center">${esc(T.c2.watchedNote)}</p><button type="button" class="btn2" id="c2watched">${esc(T.c2.watchedBtn)}</button>`;
  } else if (st === 'need') {
    const miss = c3Missing(n);
    body += card(`<p class="it">${esc(T.c3s.needLead(n))}</p><ul class="c2need">${miss.map(([k, , , h]) => `<li><a class="lnk" href="${h}">${esc(T.c2.stages[k])}</a></li>`).join('')}</ul><p class="hint">${esc(T.c3s.needHint)}</p>`, 'flat')
      + `<a class="btn" href="${miss[0][3]}">${esc(T.c2.stages[miss[0][0]])}</a>` + wbBtn(miss[0][0]);
  } else body += card(`<p class="it">${esc(st === 'soon' ? T.c2.tooSoon(shortDate(opensOn(n))) : T.c2.prevFirst)}</p>`, 'flat');
  shell(`${hd(T.weekNum(n), T.c2.titles[n - 1], 'week')}${body}<a class="btn2" href="#/weeks">${esc(T.c2.toWeeks)}</a>`, 'journey');
  $('#c2watched')?.addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      const r = await api.weekUnlock(n, true);
      if (r && r.ok) { celebrate('week', T.c2.opened(n)); renderWeekC2(n); }
      else { toast(r && r.why === 'too_soon' && r.opens ? T.c2.tooSoon(shortDate(r.opens)) : T.c2.unlockErr); b.disabled = false; }
    } catch { toast(T.c2.unlockErr); b.disabled = false; }
  });
}
// המסלול שלי (מסך ההתקדמות): מה הושלם, ומה ״לא הושלם״ בסימון עדין. שלב של שבוע שעוד לא נפתח - ״בשבוע N״
function trackRows() {
  const f = F(); const wk = Object.values(D.weeks);
  return [['diag', 1, diagDone(), '#/diag'], ['vis', 2, visDone(), '#/vis'], ['future', 2, futDone(), '#/base/future'], ['beings', 3, beingsDone(), '#/beings'], ['area', 4, areaDone(), '#/base/future'],
    ['deep', 5, deepDone(), '#/deep'], ['peak', 5, peakDone(), '#/peak'], ['letter', 5, letterDone(), '#/letter'],
    ['firstDay', 6, Object.values(D.days).some((d) => d.opened_at && d.closed_at), '#/open'], ['wsum', 6, wsumDone(), '#/wsum'], ['achDir', 8, achDirDone(), '#/base/achievement'], ['achievement', 8, hasAchievement(), '#/base/achievement'], ['achFine', 9, achFineDone(), '#/base/achievement'],
    ['plan', 10, hasPlan(), '#/base/plan'], ['channels', 11, channelsDone(), '#/base/channels'], ['note', 12, wk.some((w) => w.opened_at), '#/week/open'],
    ['debrief', 13, wk.some((w) => w.closed_at), '#/week'], ['key', 15, filled(f.key_action_base), '#/base/plan'],
    ['achRe', 15, achReDone(), '#/base/achievement'], ['gap', 16, gapDone(), '#/gap'], ['story', 20, storyDone(), '#/gap'], ['gapm', 25, gapmDone(), '#/gapm']]
    .map((r) => (r[2] ? r : [r[0], r[1], wbDone(r[0]), r[3]])); // 10.12: ״השלמתי בחוברת״ עם תמצית לא ריקה = השלב הושלם
}
// ===== ״השלמתי בחוברת״ (10.12, שושי - ״דרך ב׳״) =====
// ממלאים באפליקציה. מי שכותבת ביד בחוברת לוחצת ״השלמתי בחוברת״ וכותבת תמצית קצרה. תמצית לא ריקה = השלב הושלם (המסלול, פתיחת שבוע במחזור 3, ״איפה אני במסלול״).
// נשמר ב-c2_steps.wb: { <מפתח השלב כמו ב-T.c2.stages>: { text, at } } (המפתח בטבלה מוגבל לאותיות קטנות, ולכן שורה אחת לכל השלבים). המאמנת קוראת משם.
// הכפתור מוצג רק בשלב שעוד לא הושלם באפליקציה: בשבוע הפתוח, ב״נשאר עוד״ ובכרטיס ״איפה אני במסלול״.
// 10.12 ערב (שושי): ״כדי לתרגל, היא חייבת להביא מהדפים את הבסיס״. פתק המטרות, ההישג, תוכנית הפעולה ופעולת המפתח - רק באפליקציה, כי מהם בנוי התרגול
// (פתק, פתיחת יום ברמה המלאה ותחקיר קוראים אותם; ראו needList). כיוון, דיוק וחידוד ההישג (ach, achre) לא נקראים בתרגול, ולכן נשארים עם ״השלמתי בחוברת״.
const WB_NO = ['note', 'achievement', 'plan', 'key'];
const wbOk = (k) => !WB_NO.includes(k);
const wbDone = (k) => wbOk(k) && filled((ST('wb')[k] || {}).text);
const wbBtn = (k, cls = 'btn2') => (wbOk(k) ? `<a class="${cls} wbbtn" href="#/wb/${k}">${esc(T.wb.btn)}</a>` : '');
function renderWb(k) {
  const row = trackRows().find(([x]) => x === k); if (!row) return go('#/weeks');
  if (!wbOk(k)) return go(row[3]); // שלב בסיס: ממלאים באפליקציה
  if (!wkOpen(row[1])) return renderLocked({ week: row[1] }, 'journey');
  const cur = (ST('wb')[k] || {}).text || '';
  shell(`${hd(T.wb.btn, T.c2.stages[k], 'week')}
    ${card(`<label class="q" for="wbt">${esc(T.wb.title)}</label><p class="hint">${esc(T.wb.hint)}</p>
      <textarea id="wbt" class="autog" rows="4">${esc(cur)}</textarea>
      <p class="err" id="wbe" role="alert" hidden>${esc(T.wb.empty)}</p>`)}
    <button class="btn" type="button" id="wbsave">${esc(T.wb.save)}</button>
    <a class="btn2" href="#/weeks/${row[1]}">${esc(T.c2.toWeeks)}</a>`, 'journey');
  $('#wbt').addEventListener('input', () => { if (filled($('#wbt').value)) $('#wbe').hidden = true; });
  $('#wbsave').addEventListener('click', () => {
    const v = $('#wbt').value.trim();
    if (!v) { $('#wbe').hidden = false; $('#wbt').focus(); return; }
    api.saveStep('wb', { ...ST('wb'), [k]: { text: v, at: new Date().toISOString() } });
    go('#/weeks');
  });
}
// מחזור 3: מה עוד חסר כדי לפתוח את שבוע n - כל שלב במסלול משבוע שלפניו שלא הושלם. ״סיכום שבוע״ נדרש רק בתרגול הוויה (רק שם הוא מוצג)
const c3Missing = (n) => trackRows().filter(([k, w, ok]) => w < n && !ok && !(k === 'wsum' && levelOf() !== 'being'));
// 8.12 ערב (שושי: ״שיהיה ברור להם מאוד מאוד איפה הן נמצאות״): כרטיס ״איפה אני במסלול״ בראש ״השבועות שלי״ ו״היום״.
// רק במסלול (מחזור 2 ו-3). תצוגה בלבד: הפתיחה והחסימות לא משתנות. השלב הבא = השלב הראשון שלא הושלם בשבועות שכבר נפתחו,
// ואם הכול הושלם - השבוע הבא. במחזור 3, שלב שלא הושלם עוצר את השבוע הבא, ולכן מופיעה גם רשימת ״נשאר עוד״.
const TRACK_N = 25;
function trackNow() {
  const cur = curWeek(); const n = Math.min(TRACK_N, cur + 1);
  const rows = trackRows().filter(([k]) => !(k === 'wsum' && levelOf() !== 'being'));
  const pend = rows.find(([, w, ok]) => w <= cur && !ok) || null;
  const later = rows.find(([, w, ok]) => w > cur && !ok) || null;
  const st = cur < TRACK_N ? weekState(n) : 'done';
  return { cur, n, pend, later, st, start: !cur || !(diagDone() || wbDone('diag')), miss: cur < TRACK_N ? c3Missing(n) : [] };
}
// מחזור 2 ו-3: שומר בשרת שורת מצב קטנה (שבוע, שלב הבא) לרשימת המאשרות אצל המנהלת. נשלח רק כשמשהו השתנה
let trackSent = null;
function trackReport(t) {
  try {
    if (!api.live || !api.trackReport) return;
    // 13.12: todo = כל השלבים שעוד לא הושלמו, עם השבוע שלהם (״diag:1״). הפורטל קורא משם מה חסר לפני כל שיעור, בלי לחשב בעצמו
    const todo = stageRows().filter(([, , ok]) => !ok).map(([k, w]) => k + ':' + w);
    const s = JSON.stringify({ w: t.cur, next: t.start ? 'diag' : t.pend ? t.pend[0] : t.later ? t.later[0] : '', stuck: !!(c3() && t.pend), miss: t.miss.map(([k]) => k), todo });
    if (trackSent === null) { const o = P().track_status; trackSent = o ? JSON.stringify({ w: o.w, next: o.next, stuck: o.stuck, miss: o.miss, todo: o.todo }) : ''; }
    if (s === trackSent) return;
    trackSent = s; api.trackReport(JSON.parse(s)).catch(() => {});
  } catch {}
}
function trackCard() {
  if (!c2()) return '';
  const G = T.c3p; const S = T.c2.stages; const t = trackNow(); trackReport(t);
  const pct = Math.round((t.cur / TRACK_N) * 100);
  let line; let href; let lab;
  if (t.start) { line = G.start; lab = S.diag; href = wkOpen(1) ? '#/diag' : '#/weeks/1'; }
  else if (t.pend) { line = c3() ? G.stuck(t.cur, S[t.pend[0]]) : G.mid(t.cur, TRACK_N, S[t.pend[0]]); lab = S[t.pend[0]]; href = t.pend[3]; }
  else if (t.cur < TRACK_N) { const nm = t.later ? S[t.later[0]] : T.c2.titles[t.n - 1]; line = G.mid(t.cur, TRACK_N, nm); lab = T.c2.toWeek(t.n); href = '#/weeks/' + t.n; }
  else { line = T.c2.youAreIn(t.cur); lab = ''; href = ''; } // סוף המסלול: אין שלב הבא
  const wbK = t.start ? (wkOpen(1) && !diagDone() && !wbDone('diag') ? 'diag' : '') : t.pend ? t.pend[0] : ''; // 10.12: ״השלמתי בחוברת״ לשלב שמחכה
  const miss = !t.start && t.miss.length > 1 ? `<p class="hint c3pl">${esc(T.c3s.needLead(t.n))}</p><ul class="c2need">${t.miss.map(([k, , , h]) => `<li><a class="lnk" href="${h}">${esc(S[k])}</a></li>`).join('')}</ul><p class="hint">${esc(T.c3s.needHint)}</p>`
    : !t.start && !t.pend && t.st === 'soon' ? `<p class="hint">${esc(T.c2.stSoon(shortDate(opensOn(t.n))))}</p>` : '';
  return `<section class="card c3p" aria-labelledby="c3pt"><div class="ct" id="c3pt">${esc(G.title)}</div>
    <div class="c3pbar" role="progressbar" aria-valuemin="0" aria-valuemax="${TRACK_N}" aria-valuenow="${t.cur}" aria-label="${esc(G.title)}"><i style="width:${Math.max(pct, 3)}%"></i></div>
    <p class="it c3pline">${esc(line)}</p>${miss}
    ${lab ? `<a class="btn" href="${href}">${esc(lab)}</a>` : ''}${wbK ? wbBtn(wbK) : ''}</section>`;
}
function trackHtml() {
  const rows = trackRows();
  return card(`<div class="ct">${esc(T.c2.trackTitle)}</div><p class="hint">${esc(T.c2.trackHint)}</p>
    ${rows.map(([k, w, ok, h]) => { const op = wkOpen(w); const lab = !op ? T.c2.trackLater(w) : ok ? T.c2.trackDone : T.c2.trackNot;
      return `<a class="c2w c2t ${!op ? 's-locked' : ok ? 'done' : 'not'}" href="${op ? h : '#/weeks/' + w}"><span class="c2tx">${esc(T.c2.stages[k])}<small>${esc(lab)}</small></span><i class="c2dot" aria-hidden="true"></i></a>`; }).join('')}`, 'c2list');
}

// ===== 13.12 (שושי): מסע האימון כשביל אחד, וסרגל השבועות בראש ״היום״ =====
const stageRows = () => trackRows().filter(([k]) => !(k === 'wsum' && levelOf() !== 'being'));
const haveRoute = (h) => c2() && trackRows().some(([, , ok, x]) => ok && x === h); // שלב שכבר יש לה נפתח לצפייה ולעריכה גם לפני השבוע שלו
// cur - השבוע שלה, done - נפתח וכל השלבים בו הושלמו, open - נפתח ונשאר בו משהו, next - השבוע הבא (נכנסים אליו כדי לפתוח), locked - בהמשך
function jyWeek(n, rows) {
  const cur = curWeek();
  if (n === cur) return 'cur';
  if (wkOpen(n)) return rows.filter(([, w]) => w === n).every(([, , ok]) => ok) ? 'done' : 'open';
  return n === cur + 1 ? 'next' : 'locked';
}
function weekStrip() {
  const rows = stageRows();
  return `<nav class="wkstrip" aria-label="${esc(T.jy.strip)}"><ol>${Array.from({ length: TRACK_N }, (_, i) => { const n = i + 1; const s = jyWeek(n, rows);
    const aria = T.weekNum(n) + (s === 'cur' ? ', ' + T.jy.here : s === 'done' ? ', ' + T.jy.wkDone : '');
    const inner = `<b>${n}</b>${s === 'done' ? '<i class="wkok" aria-hidden="true"></i>' : ''}`;
    return `<li>${s === 'locked' ? `<span class="wk s-locked" aria-label="${esc(aria)}">${inner}</span>` : `<a class="wk s-${s}" href="#/weeks/${n}" aria-label="${esc(aria)}"${s === 'cur' ? ' aria-current="step"' : ''}>${inner}</a>`}</li>`; }).join('')}</ol></nav>`;
}
function stripCenter() { // השבוע שלה במרכז הסרגל, בלי להזיז את הדף
  const sc = document.querySelector('.wkstrip'); const el = sc && (sc.querySelector('.s-cur') || sc.querySelector('.s-next')); if (!el) return;
  const a = sc.getBoundingClientRect(); const b = el.getBoundingClientRect();
  sc.scrollLeft += (b.left + b.width / 2) - (a.left + a.width / 2);
}
function jyWhere() {
  const t = trackNow(); trackReport(t); const S = T.c2.stages;
  const have = stageRows().filter(([, , ok]) => ok).map(([k]) => S[k]);
  let lead = t.cur ? T.jy.whereIn(t.cur) : T.jy.whereStart; let nx = ''; let lab = ''; let href = '';
  if (t.start) { nx = S.diag; lab = S.diag; href = wkOpen(1) ? '#/diag' : '#/weeks/1'; }
  else if (t.pend) { nx = S[t.pend[0]]; lab = nx; href = t.pend[3]; }
  else if (t.cur < TRACK_N) { nx = t.later && t.later[1] === t.n ? S[t.later[0]] : T.c2.titles[t.n - 1]; lab = T.c2.toWeek(t.n); href = '#/weeks/' + t.n; }
  else lead = T.jy.whereAll;
  const wbK = t.start ? (wkOpen(1) && !diagDone() && !wbDone('diag') ? 'diag' : '') : t.pend ? t.pend[0] : ''; // ״השלמתי בחוברת״ לשלב שמחכה
  const miss = !t.start && t.miss.length > 1 ? `<p class="hint c3pl">${esc(T.c3s.needLead(t.n))}</p><ul class="c2need">${t.miss.map(([k, , , h]) => `<li><a class="lnk" href="${h}">${esc(S[k])}</a></li>`).join('')}</ul><p class="hint">${esc(T.c3s.needHint)}</p>`
    : !t.start && !t.pend && t.st === 'soon' ? `<p class="hint">${esc(T.c2.stSoon(shortDate(opensOn(t.n))))}</p>` : '';
  return `<section class="card c3p jywhere" aria-labelledby="jywt"><div class="ct" id="jywt">${esc(T.jy.whereT)}</div>
    <p class="it c3pline">${esc(lead)}</p>${have.length ? `<p class="it c3pline">${esc(T.jy.have(have.join(', ')))}</p>` : ''}${nx ? `<p class="it c3pline"><b>${esc(T.jy.next(nx))}</b></p>` : ''}${miss}
    ${lab ? `<a class="btn" href="${href}">${esc(lab)}</a>` : ''}${wbK ? wbBtn(wbK) : ''}</section>`;
}
function jyWeeks() {
  const rows = stageRows(); const S = T.c2.stages;
  return Array.from({ length: TRACK_N }, (_, i) => i + 1).map((n) => {
    const s = jyWeek(n, rows); const op = wkOpen(n); const st = rows.filter(([, w]) => w === n);
    const lab = s === 'cur' ? T.jy.here : s === 'done' ? T.jy.wkDone : s === 'next' ? stLabel(n, weekState(n)) : s === 'locked' ? T.jy.opensAfter(n - 1) : T.c2.stOpen;
    const head = `<b class="c2n">${s === 'done' ? '<i class="wkok" aria-hidden="true"></i><span class="vh">' + n + '</span>' : n}</b><span class="c2tx">${esc(T.weekNum(n))} · ${esc(T.c2.titles[n - 1])}<small>${esc(lab)}</small></span>`;
    const top = s === 'locked' ? `<div class="c2w jyhd">${head}</div>` : `<a class="c2w jyhd" href="#/weeks/${n}"${s === 'cur' ? ' aria-current="step"' : ''}>${head}<span class="c2ar" aria-hidden="true">&#8249;</span></a>`;
    const items = st.length ? st.map(([k, , ok, h]) => { const tail = ok && !op ? T.jy.haveIt : '';
        const inner = `<span class="c2tx">${esc(S[k])}${tail ? `<small>${esc(tail)}</small>` : ''}</span><i class="c2dot" role="img" aria-label="${esc(ok ? T.c2.trackDone : T.c2.trackNot)}"></i>`;
        return op || ok ? `<a class="c2w c2t ${ok ? 'done' : 'not'}" href="${h}">${inner}</a>` : `<span class="c2w c2t">${inner}</span>`; }).join('')
      : weekDo(n).map((k) => (op && DO_HREF[k] ? `<a class="c2w c2t jyplain" href="${DO_HREF[k]}"><span class="c2tx">${esc(T.c2.do[k])}</span></a>` : `<span class="c2w c2t jyplain"><span class="c2tx">${esc(T.c2.do[k])}</span></span>`)).join('');
    return `<section class="card jywk s-${s}">${top}<div class="jyst">${items}</div></section>`;
  }).join('');
}

// ===== מחזור 2 - שלב 1 (6.12): האבחון (שבוע 1) וההדמיה עם ״אחרי ההדמיה״ (שבוע 2) =====
// המילוי נשמר בטבלה c2_steps, שדה JSON אחד לכל שלב (diag, vis), תוך כדי כתיבה (כמו בגרסה 61), והוא נשאר רק אצלה: לא בדשבורד ולא בהיסטוריה.
// הסימון בצבע: היא בוחרת טוש ונוגעת במשפט. אין שום סימון אוטומטי. טבלת האיסוף נאספת מהסימונים, והמכתב ריק לגמרי (לא ממולא מראש).
// משוב המאמנת ומכתב הסיכום שלה: מקומות מוסתרים בלבד (.coach-fb, .coach-letter), עד שמבנה הבקשה יתואם עם צ׳אט המאמנת.
const VIS_AUDIO = 'audio/hadmaya-week2.m4a'; // 19MB, מונו 64kbps, 39 דקות. מחוץ למטמון של sw.js ומנוגן בהזרמה
const ST = (k) => ((D && D.steps) || {})[k] || {};
const DG_CATS = ['str', 'fear', 'want', 'dream', 'gap', 'habit'];
const dgQs = () => T.dg.parts.flatMap((p, pi) => p.qs.map((q, qi) => ({ n: pi * 3 + qi + 1, p: pi, q: q[0] })));
const dgSent = (txt) => String(txt || '').split(/\n+/).flatMap((ln) => ln.match(/[^.!?…]+[.!?…]*[״"”']?/g) || []).map((s) => s.trim()).filter((s) => s.replace(/[\s.!?…,״"”'-]/g, '').length > 1);
const dgPartN = (d, p) => [1, 2, 3].filter((i) => filled((d.a || {})[p * 3 + i])).length;
// הסימונים של משפטים שעדיין כתובים בתשובות (משפט שנמחק או שונה - הסימון שלו לא נספר)
const dgLive = (d) => { const out = []; dgQs().forEach(({ n }) => dgSent((d.a || {})[n]).forEach((s) => { const c = (d.marks || {})[n + '|' + s]; if (c && c.length) out.push([n + '|' + s, s, c]); })); return out; };
// ״הושלם״ (ברירת מחדל, ממתין להחלטת שושי - פתוח 8): תשובה בכל אחד מחמשת החלקים, ומכתב שהתחיל. בהדמיה: הקשיבה כמעט עד הסוף, או כתבה משהו אחרי ההדמיה
const diagDone = () => { const d = ST('diag'); return [0, 1, 2, 3, 4].every((p) => dgPartN(d, p) > 0) && Object.values(d.letter || {}).some(filled); };
const visDone = () => { const v = ST('vis'); return !!v.heard_at || Object.values(v.after || {}).some(filled); };
// 8.12 (שושי: ״זה ממש לפי חוברת העבודה... הן יכולות להוסיף שלבים״): במסלול, ״הושלם״ לפי המבנה החדש ולא לפי השדה הישן בלבד.
// שבוע 2: האני העתידי השלם בשלושה ממדים (חוברת 2 עמ׳ 16-18), נשמר ב-c2_steps.fut. שבוע 4: התחום, ״למה דווקא״, והתוצאה, האדם וההשפעה (חוברת 4 עמ׳ 4-7)
const FUT_KEYS = ['res', 'who', 'imp'];
const futDone = () => { const u = ST('fut'); return FUT_KEYS.every((k) => filled(u[k])); };
const areaDone = () => { const a = ST('area'); return filled(F().future_area) && filled(a.why) && ['result', 'who', 'impact'].every((k) => filled(a[k])); };
const dgModel = () => { const d = JSON.parse(JSON.stringify(ST('diag'))); d.a = d.a || {}; d.marks = d.marks || {}; d.table = d.table || {}; d.disc = d.disc || ['', '', '']; d.letter = d.letter || {}; d.next = d.next || ['', '', '']; return d; };
const hlStyle = (cats) => { const c = DG_CATS.filter((x) => (cats || []).includes(x)); if (!c.length) return ''; if (c.length === 1) return `background:var(--hl-${c[0]})`;
  const w = 100 / c.length; return `background:linear-gradient(to bottom,${c.map((x, i) => `var(--hl-${x}) ${(i * w).toFixed(1)}% ${((i + 1) * w).toFixed(1)}%`).join(',')})`; };
const coachSlots = (st) => `${fbSlot(st)}<div class="coach-letter" data-stage="${st}" hidden></div>`; // st1: משוב ומכתב הסיכום של המאמנת - מוסתר, לא מחובר
// כל קישור במסך שומר קודם את מה שעוד לא נשלח, כדי שהמסך הבא יתחיל מהמצב העדכני
const flushOnLeave = (flush) => $$('a[href^="#"]', root).forEach((a) => a.addEventListener('click', flush));
function dgTableHtml(d, compact = false) {
  const live = dgLive(d);
  return DG_CATS.map((c) => { const items = [...new Set(live.filter(([, , cs]) => cs.includes(c)).map(([, s]) => s))]; const [name, q] = T.dg.cats[c];
    const list = items.length ? `<ul class="dgl">${items.map((s) => `<li style="${hlStyle([c])}">${esc(s)}</li>`).join('')}</ul>` : `<p class="hint">${esc(T.dg.tableNone)}</p>`;
    if (compact) return items.length || filled(d.table[c]) ? `<p class="q"><i class="sw" style="${hlStyle([c])}"></i>${esc(name)}</p>${items.length ? list : ''}${filled(d.table[c]) ? `<p class="it dgpre">${esc(d.table[c])}</p>` : ''}` : '';
    return card(`<div class="ct"><i class="sw" style="${hlStyle([c])}"></i>${esc(name)}</div><p class="hint">${esc(q)}</p>${list}${ta('table.' + c, d.table[c], T.dg.tableAdd, 2)}`);
  }).join('');
}
function renderDiag(sub) {
  const G = T.dg; const d = dgModel(); const save = (x) => api.saveStep('diag', x);
  const toDiag = `<a class="btn2" href="#/diag">${esc(G.toDiag)}</a>`;
  const nav = (h, l) => `<a class="btn" href="${h}">${esc(l)}</a>`;
  const pm = /^p([1-5])$/.exec(sub || '');
  if (pm) {
    const pi = +pm[1] - 1; const pt = G.parts[pi];
    shell(`${hd(`${T.weekNum(1)} · ${G.partWord(pt.l)}`, pt.t, 'reflect')}<p class="hint">${esc(pt.s)}</p>
      ${pt.qs.map(([q, h], qi) => { const n = pi * 3 + qi + 1; return card(`<div class="ct"><span class="dgn">${n}</span>${esc(q)}</div><p class="hint">${esc(h)}</p>${ta('a.' + n, d.a[n], T.writeHere, 5)}`); }).join('')}
      ${pi < 4 ? nav('#/diag/p' + (pi + 2), G.toNext) : nav('#/diag/mark', G.toMark)}${toDiag}`, 'journey');
    flushOnLeave(bindForm(d, save));
    return;
  }
  if (sub === 'mark') {
    let pen = 'str'; try { const p = localStorage.getItem('ls-dg-pen'); if (DG_CATS.includes(p)) pen = p; } catch {}
    const qs = dgQs().filter((x) => filled(d.a[x.n]));
    const groups = G.parts.map((pt, pi) => [pt, qs.filter((x) => x.p === pi)]).filter(([, l]) => l.length);
    const body = !qs.length ? card(`<p class="it">${esc(G.markEmpty)}</p>`, 'flat') + nav('#/diag/p1', G.partWord(G.parts[0].l))
      : `<div class="dgpal" role="radiogroup" aria-label="${esc(G.pens)}">${DG_CATS.map((c) => `<button type="button" role="radio" aria-checked="${c === pen}" class="pen${c === pen ? ' on' : ''}" data-pen="${c}"><i style="${hlStyle([c])}"></i>${esc(G.cats[c][2])}</button>`).join('')}</div>
        ${groups.map(([pt, l]) => `<p class="q dgpart">${esc(G.partWord(pt.l))} · ${esc(pt.t)}</p>${l.map(({ n, q }) => card(`<p class="dgq"><span class="dgn">${n}</span>${esc(q)}</p><p class="dgtx">${dgSent(d.a[n]).map((s) => { const k = n + '|' + s; const c = d.marks[k] || []; return `<span class="mk" role="button" tabindex="0" aria-pressed="${!!c.length}" data-mk="${esc(k)}" style="${hlStyle(c)}">${esc(s)}</span>`; }).join(' ')}</p>`)).join('')}`).join('')}
        <p class="hint" id="mkc" style="text-align:center">${esc(G.marked(dgLive(d).length))}</p>${nav('#/diag/table', G.toTable)}`;
    shell(`${hd(T.weekNum(1), G.steps.mark, 'reflect')}<p class="hint">${esc(G.markIntro)}</p><p class="hint"><b>${esc(G.markHow)}</b></p>
      <details class="qs"><summary>${esc(G.startsTitle)}</summary><ul>${G.starts.map((s) => `<li>${esc(s)}</li>`).join('')}</ul><p class="hint">${esc(G.markNote)}</p><p class="hint">${esc(G.markNote2)}</p></details>
      ${body}${toDiag}`, 'journey');
    let t; const flush = () => { clearTimeout(t); save(d); }; const later = () => { clearTimeout(t); t = setTimeout(flush, 500); };
    window.onpagehide = flush; flushOnLeave(flush);
    $('.dgpal')?.addEventListener('click', (e) => { const b = e.target.closest('[data-pen]'); if (!b) return; pen = b.dataset.pen; try { localStorage.setItem('ls-dg-pen', pen); } catch {}
      $$('.dgpal .pen').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); });
    const tap = (el) => { const k = el.dataset.mk; const c = (d.marks[k] || []).slice(); const i = c.indexOf(pen); if (i >= 0) c.splice(i, 1); else c.push(pen);
      if (c.length) d.marks[k] = c; else delete d.marks[k];
      el.setAttribute('style', hlStyle(c)); el.setAttribute('aria-pressed', !!c.length); const mc = $('#mkc'); if (mc) mc.textContent = G.marked(dgLive(d).length); later(); };
    $$('.mk', root).forEach((el) => { el.addEventListener('click', () => tap(el)); el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(el); } }); });
    return;
  }
  if (sub === 'table') {
    shell(`${hd(T.weekNum(1), G.steps.table, 'reflect')}<p class="hint">${esc(G.tableIntro)}</p>
      ${dgTableHtml(d)}
      ${card(`<div class="ct">${esc(G.repeatQ)}</div>${ta('repeat', d.repeat, T.writeHere, 3)}`)}
      ${card(`<div class="ct">${esc(G.discTitle)} ${tag(0)}</div><p class="hint">${esc(G.discQ)}</p>${[0, 1, 2].map((i) => `<div style="margin-top:8px">${inp('disc.' + i, d.disc[i])}</div>`).join('')}`)}
      ${nav('#/diag/letter', G.toLetter)}<a class="btn2" href="#/diag/mark">${esc(G.toMark)}</a>${toDiag}`, 'journey');
    flushOnLeave(bindForm(d, save));
    return;
  }
  if (sub === 'letter') {
    const tb = dgTableHtml(d, true);
    shell(`${hd(T.weekNum(1), G.steps.letter, 'reflect')}
      ${card(G.letterIntro.map((s) => `<p class="hint">${esc(s)}</p>`).join(''), 'flat')}
      ${tb ? `<details class="card dgside"><summary>${esc(G.letterTable)}</summary>${tb}</details>` : ''}
      <p class="q">${esc(G.letterStart)}</p>
      ${card(G.openers.map((o, i) => `<p class="q dgop">${esc(o)}</p>${ta('letter.' + i, d.letter[i], '', 2)}`).join(''), 'dgletter')}
      ${card(`<blockquote class="dgend">${G.letterEnd.map(esc).join('<br>')}</blockquote>`, 'flat')}
      ${card(`<div class="ct">${esc(G.nextTitle)}</div>${G.nextQs.map((q, i) => `<p class="q">${esc(q)}</p>${inp('next.' + i, d.next[i])}`).join('')}`)}
      ${card(`<div class="ct">${esc(G.notTitle)}</div><ul class="dgnots">${G.nots.map((s) => `<li>${esc(s)}</li>`).join('')}</ul><p class="it">${esc(G.endLine)}</p>`, 'flat')}
      ${coachSlots('st1')}
      <button class="btn" type="button" id="done">${esc(G.finish)}</button>${toDiag}`, 'journey');
    const flushNow = bindForm(d, save); flushOnLeave(flushNow);
    $('#done').addEventListener('click', () => { const was = !!d.done_at; flushNow(); if (diagDone() && !was) { d.done_at = new Date().toISOString(); save(d); celebrate('reflect', G.doneCele); } else toast(G.saved); go('#/weeks/1'); });
    return;
  }
  // סקירה: חמשת החלקים, הסימון, הטבלה והמכתב
  const live = dgLive(d).length; const lw = Object.values(d.letter).some(filled);
  const row = (h, n, t, small, st) => `<a class="c2w c2t ${st}" href="${h}"><b class="c2n">${n}</b><span class="c2tx">${esc(t)}<small>${esc(small)}</small></span><i class="c2dot" aria-hidden="true"></i></a>`;
  shell(`${hd(T.weekNum(1), G.title, 'reflect')}<p class="hint dgtap">${esc(G.tapHint)}</p>
    ${card(`<p class="it">${esc(G.intro[0])}<br>${esc(G.intro[1])}</p><p class="hint" style="margin-top:8px">${esc(G.intro[2])}</p>`)}
    <details class="card dgside"><summary>${esc(G.howTitle)}</summary><ul class="dgnots">${G.how.map((s) => `<li>${esc(s)}</li>`).join('')}</ul><p class="hint">${esc(G.deep)}</p></details>
    <p class="hint">${esc(G.pace)}</p>
    ${card(G.parts.map((pt, pi) => { const k = dgPartN(d, pi); return row('#/diag/p' + (pi + 1), pt.l, pt.t, G.count(k, 3), k === 3 ? 'done' : k ? 'not' : ''); }).join('')
      + row('#/diag/mark', '✎', G.steps.mark, live ? G.marked(live) : G.stepSub.mark, live ? 'done' : '')
      + row('#/diag/table', '▦', G.steps.table, G.stepSub.table, filled(d.repeat) || Object.values(d.table).some(filled) ? 'done' : '')
      + row('#/diag/letter', '✉', G.steps.letter, lw ? G.written : G.stepSub.letter, lw ? 'done' : ''), 'c2list dgsteps')}
    ${coachSlots('st1')}
    <a class="btn2" href="#/weeks/1">${esc(T.c2.toWeek(1))}</a>`, 'journey');
}
function renderVis(sub) {
  const G = T.vs; const v = JSON.parse(JSON.stringify(ST('vis'))); v.after = v.after || {}; const save = (x) => api.saveStep('vis', x);
  if (sub === 'after') {
    shell(`${hd(T.weekNum(2), G.afterTitle, 'journey')}
      ${card(G.afterIntro.map((s) => `<p class="hint">${esc(s)}</p>`).join(''), 'flat')}
      ${G.qs.map(([q, h], i) => card(`<div class="ct"><span class="dgn">${i + 1}</span>${esc(q)} ${tag(0)}</div>${h ? `<p class="hint">${esc(h)}</p>` : ''}${ta('after.' + i, v.after[i], T.writeHere, 4)}`)).join('')}
      ${coachSlots('st2')}
      <p class="hint">${esc(G.toFutureHint)}</p><a class="btn" href="#/base/future">${esc(G.toFuture)}</a><a class="btn2" href="#/vis">${esc(G.toVis)}</a>`, 'journey');
    flushOnLeave(bindForm(v, save));
    return;
  }
  let lp = 0; try { lp = +localStorage.getItem('ls-vis-pos') || 0; } catch {}
  const pos = Math.max(+v.pos || 0, lp);
  shell(`${hd(T.weekNum(2), G.title, 'journey')}
    ${card(G.intro.map((s) => `<p class="hint">${esc(s)}</p>`).join(''), 'flat')}
    <details class="card dgside"><summary>${esc(G.prepTitle)}</summary><ul class="dgnots">${G.prep.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></details>
    <details class="card dgside"><summary>${esc(G.innerTitle)}</summary><p class="hint">${esc(G.innerHint)}</p><ul class="dgnots">${G.inner.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></details>
    ${card(`<div class="ct">${esc(G.playerTitle)}</div><p class="hint">${esc(G.length)}</p>
      <audio id="visau" class="visau" controls preload="metadata" src="${VIS_AUDIO}"></audio>
      <p class="hint">${esc(G.pause)}</p>${pos > 5 ? `<p class="hint">${esc(G.resume)}</p>` : ''}<p class="err" id="auerr" hidden>${esc(G.audioErr)}</p>`, 'vispl')}
    <a class="btn" href="#/vis/after">${esc(G.toAfter)}</a><a class="btn2" href="#/weeks/2">${esc(T.c2.toWeek(2))}</a>`, 'journey');
  const au = $('#visau'); let last = 0;
  const keep = (srv) => { const p = Math.floor(au.currentTime || 0); if (!p) return; try { localStorage.setItem('ls-vis-pos', p); } catch {}
    const near = au.duration && p / au.duration > 0.9; const first = near && !v.heard_at;
    if (first) v.heard_at = new Date().toISOString();
    if (srv || first) { v.pos = near ? 0 : p; save(v); } };
  au.addEventListener('loadedmetadata', () => { if (pos > 5 && pos < au.duration - 15) { try { au.currentTime = pos; } catch {} } });
  au.addEventListener('timeupdate', () => { const n = Date.now(); if (n - last > 15000 || (!v.heard_at && au.duration && au.currentTime / au.duration > 0.9)) { last = n; keep(false); } });
  au.addEventListener('pause', () => keep(true));
  au.addEventListener('ended', () => { v.heard_at = v.heard_at || new Date().toISOString(); v.pos = 0; try { localStorage.removeItem('ls-vis-pos'); } catch {} save(v); });
  au.addEventListener('error', () => { const e = $('#auerr'); if (e) e.hidden = false; });
  window.onpagehide = () => keep(true);
}
// ליד התמונה הכללית בבסיס: מה שכתבה אחרי ההדמיה (מחזור 2)
function visBeside() {
  const a = ST('vis').after || {}; const items = T.vs.qs.map(([q], i) => [q, a[i]]).filter(([, x]) => filled(x));
  return items.length ? `<details class="card dgside" open><summary>${esc(T.vs.besideTitle)}</summary>${items.map(([q, x]) => `<p class="q">${esc(q)}</p><p class="it dgpre">${esc(x)}</p>`).join('')}</details>` : '';
}

// ===== מחזור 2 - שלב 2 (6.12): שבועות 3-5 =====
// כל שלב נשמר ב-c2_steps (מפתח לכל שלב: beings, area, deep, peak, letter, morning), תוך כדי כתיבה, כמו בשלב 1. רק אצלה, לא בדשבורד.
// הטקסטים ב-T.c3 (מהחוברות מילה במילה, והשאר טיוטה). משוב המאמנת: מקומות מוסתרים (st4-st9), לא מחוברים.
// ״הושלם״ - ברירת מחדל שממתינה לשושי (פתוח 8): הוויות = נבחרה הוויה מרכזית ונכתב הרגל אחד לפחות. השפעה ומטרת קצה = מטרת הקצה כתובה.
// תמונת שיא = הרגע כתוב. מכתב = לחצה ״סיימתי״ עם תשובה אחת לפחות, או סימנה שכתבה בדפים, או הקליטה.
const beingsDone = () => { const b = ST('beings'); return filled(b.central) && (b.habits || []).some(filled); };
const deepDone = () => filled(ST('deep').end);
const peakDone = () => filled(ST('peak').moment);
const letterDone = () => { const l = ST('letter'); return !!(l.done_at || l.paper || (l.rec && l.rec.path)); };
const c3Remind = () => card(`<blockquote class="dgend c3q">${esc(T.c3.remind)}</blockquote>`, 'flat');
const qList = (qs) => (qs && qs.length ? `<ul class="dgnots c3qs">${qs.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>` : '');
const besideBox = (title, txt, open = false) => (filled(txt) ? `<details class="card dgside"${open ? ' open' : ''}><summary>${esc(title)}</summary><p class="it dgpre">${esc(txt)}</p></details>` : '');
const C3_ROUTES = ['beings', 'morning', 'deep', 'peak', 'letter'];
const c3Model = (k, def) => Object.assign(def, JSON.parse(JSON.stringify(ST(k))));

// --- שבוע 3: ההוויות של האני העתידית (חוברת 3, עמ׳ 5-7) ---
function renderBeings() {
  const G = T.c3; const b = c3Model('beings', { picks: [], main: [], central: '', habits: ['', '', ''], check: ['', ''] });
  const save = (x) => api.saveStep('beings', x);
  const draw = () => {
    const pool = [...new Set([...allBeings(), ...b.picks])];
    const chip = (grp, v, on) => `<button type="button" aria-pressed="${on}" class="${on ? 'on' : ''}" data-g="${grp}" data-b="${esc(v)}">${esc(v)}</button>`;
    shell(`${hd(T.weekNum(3), G.bTitle, 'journey')}
      ${card(`<p class="it">${esc(G.bIntro)}</p>`, 'flat')}
      ${card(`<div class="ct">${esc(G.b15Title)} <span class="c3cnt" id="b15n">${esc(G.bCount(b.picks.length))}</span></div><p class="hint">${esc(G.b15Hint)}</p>
        <div class="chips bgrid" id="b15">${pool.map((v) => chip('picks', v, b.picks.includes(v))).join('')}</div>
        <div class="c3own">${`<input type="text" id="bown" placeholder="${esc(G.bOwnPh)}">`}<button type="button" class="btn2" id="bownadd">${esc(G.bOwnAdd)}</button></div>`)}
      ${card(`<div class="ct">${esc(G.agreeTitle)}</div><p class="q">${esc(G.agreeQ)}</p>
        <div class="scale" role="radiogroup" aria-label="${esc(G.agreeTitle)}" data-seg="agree" data-num="1">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${b.agree === n}" class="${b.agree === n ? 'on' : ''}" data-v="${n}">${n}</button>`).join('')}</div>
        <div class="c3ends"><span>${esc(G.agreeEnds[0])}</span><span>${esc(G.agreeEnds[1])}</span></div>
        <p class="q">${esc(G.agreeWhy)}</p>${ta('agree_why', b.agree_why, T.writeHere, 3)}`)}
      ${card(`<div class="ct">${esc(G.mainTitle)}</div><p class="hint">${esc(G.mainHint)}</p>
        ${b.picks.length ? `<div class="chips" id="bmain">${b.picks.map((v) => chip('main', v, b.main.includes(v))).join('')}</div>` : `<p class="hint">${esc(G.mainEmpty)}</p>`}
        <p class="hint">${esc(G.mainNote)}</p><blockquote class="dgend">${esc(G.quote)}</blockquote>`)}
      ${card(`<div class="ct">${esc(G.centralTitle)}</div><p class="hint">${esc(G.centralHint)}</p>
        ${b.main.length ? `<div class="chips" id="bcen">${b.main.map((v) => chip('central', v, b.central === v)).join('')}</div>` : `<p class="hint">${esc(G.centralEmpty)}</p>`}
        <p class="q">${esc(G.howQ)}</p>${ta('how', b.how, T.writeHere, 4)}`)}
      ${card(`<div class="ct">${esc(G.habitsTitle)}</div><p class="hint">${esc(G.habitsHint)}</p><p class="hint"><b>${esc(G.habitsNote)}</b></p><p class="hint">${esc(G.habitsEx)}</p>
        ${[0, 1, 2].map((i) => `<div style="margin-top:8px">${inp('habits.' + i, b.habits[i], G.habitPh(i + 1))}</div>`).join('')}`)}
      ${card(`<div class="ct">${esc(G.checkTitle)}</div>${G.checkQs.map((q, i) => `<p class="q">${esc(q)}</p>${ta('check.' + i, b.check[i], T.writeHere, 2)}`).join('')}`)}
      ${card(`<div class="ct">${esc(G.insteadQ)}</div>${ta('instead', b.instead, T.writeHere, 4)}`)}
      ${c3Remind()}
      ${fbSlot('st4')}
      <a class="btn2" href="#/being-guide">${esc(T.c2.do.guide)}</a>
      <button class="btn" type="button" id="done">${esc(T.dg.finish)}</button><a class="btn2" href="#/weeks/3">${esc(T.c2.toWeek(3))}</a>`, 'journey');
    const flushNow = bindForm(b, save); flushOnLeave(flushNow);
    const fix = () => { b.main = b.main.filter((v) => b.picks.includes(v)); if (!b.main.includes(b.central)) b.central = ''; };
    $$('[data-g]', root).forEach((el) => el.addEventListener('click', () => {
      flushNow(); const g = el.dataset.g; const v = el.dataset.b;
      if (g === 'central') b.central = b.central === v ? '' : v;
      else { const a = b[g]; const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else if (g !== 'main' || a.length < 3) a.push(v); else return toast(G.mainHint); }
      fix(); save(b); const y = window.scrollY; draw(); window.scrollTo(0, y);
    }));
    const add = () => { const el = $('#bown'); const v = (el.value || '').trim(); if (!v) return; flushNow(); if (!b.picks.includes(v)) b.picks.push(v); save(b); const y = window.scrollY; draw(); window.scrollTo(0, y); };
    $('#bownadd').addEventListener('click', add); $('#bown').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    $('#done').addEventListener('click', () => { const was = !!b.done_at; flushNow(); if (beingsDone() && !was) { b.done_at = new Date().toISOString(); save(b); celebrate('journey', G.doneCele); } else toast(T.saved); go('#/weeks/3'); });
  };
  draw();
}

// --- שבועות 3-5: הבוקר שלי. שבוע 3 - שלושה הרגלים מתוך ההוויה. שבוע 4 - הוויה לשבוע ואיסוף קצר. שבוע 5 - גם ״קראתי״ את המכתב ---
function renderMorning() {
  const G = T.c3; const t = today(); const wk = curWeek(); const b = ST('beings');
  const m = c3Model('morning', { d: {} }); m.d[t] = m.d[t] || {}; m.d[t].h = m.d[t].h || ['', '', ''];
  const save = (x) => api.saveStep('morning', x);
  const opts = [...new Set([b.central, ...(b.main || []), ...(b.picks || [])].filter(filled))];
  const being = wk >= 4 ? (m.wb || b.central) : b.central;
  const days = Object.values(m.d).filter((x) => (x.h || []).some(filled) || x.read).length;
  const draw = () => {
    shell(`${hd(T.weekNum(Math.min(5, Math.max(3, wk))), G.mTitle, 'journey')}
      ${wk >= 4 ? card(`<div class="ct">${esc(G.wkBeing)}</div><p class="hint">${esc(G.wkBeingHint)}</p>
          ${opts.length ? `<div class="chips" id="wb">${opts.map((v) => `<button type="button" aria-pressed="${v === being}" class="${v === being ? 'on' : ''}" data-b="${esc(v)}">${esc(v)}</button>`).join('')}</div>` : `<p class="hint"><a class="lnk" href="#/beings">${esc(G.mNoBeing)}</a></p>`}`)
        : card(`<div class="ct">${esc(G.mBeing)}</div>${filled(being) ? `<p class="ach">${esc(being)}</p>` : `<p class="hint"><a class="lnk" href="#/beings">${esc(G.mNoBeing)}</a></p>`}`)}
      ${card(`<div class="ct">${esc(G.mQ)}</div><p class="hint">${esc(G.mHabitsHint)}</p>
        ${[0, 1, 2].map((i) => `<div style="margin-top:8px">${inp(`d.${t}.h.${i}`, m.d[t].h[i], (b.habits || [])[i] || G.habitPh(i + 1))}</div>`).join('')}
        ${days ? `<p class="hint" style="margin-top:10px">${esc(G.mDays(days))}</p>` : ''}`)}
      ${wk >= 5 ? card(`<div class="ct">${esc(G.readTitle)}</div><p class="hint">${esc(G.readHint)}</p>
          <button type="button" class="btn2 c3read${m.d[t].read ? ' on' : ''}" id="read" aria-pressed="${!!m.d[t].read}">${esc(m.d[t].read ? G.readDone : G.readBtn)}</button>
          <a class="lnk" href="#/letter">${esc(G.toLetter)}</a>`) : ''}
      ${wk >= 4 ? card(`<div class="ct">${esc(G.sumTitle)} ${tag(0)}</div><p class="hint">${esc(G.sumHint)}</p>${ta('sum4', m.sum4, T.writeHere, 3)}`) : ''}
      ${c3Remind()}
      <button class="btn" type="button" id="done">${esc(T.dg.finish)}</button><a class="btn2" href="#/weeks/${Math.min(5, Math.max(3, wk))}">${esc(T.c2.toWeek(Math.min(5, Math.max(3, wk))))}</a>`, 'today');
    const flushNow = bindForm(m, save); flushOnLeave(flushNow);
    $('#wb')?.addEventListener('click', (e) => { const x = e.target.closest('[data-b]'); if (!x) return; flushNow(); m.wb = x.dataset.b; save(m); $$('#wb button').forEach((y) => { const on = y === x; y.classList.toggle('on', on); y.setAttribute('aria-pressed', on); }); });
    $('#read')?.addEventListener('click', () => { flushNow(); m.d[t].read = !m.d[t].read; save(m); const y = window.scrollY; draw(); window.scrollTo(0, y); });
    $('#done').addEventListener('click', () => { flushNow(); toast(T.saved); go('#/weeks'); });
  };
  draw();
}

// --- שבוע 4: תחום חיים, ״למה דווקא״, והתמונה הספציפית ב-5 שדות (חוברת 4). בתוך ״האני העתידית שלי״ בבסיס ---
// התמונה נשמרת ב-c2_steps.area, ומתחברת גם לשדה הקיים foundation.future_specific (עם הכותרות), כדי שכל מה שבנוי עליה ימשיך לעבוד
const SPEC_KEYS = ['result', 'who', 'impact', 'sign'];
function specCompose(a) {
  const parts = [filled(a.month) ? `${T.c3.month}: ${a.month.trim()}` : '', ...SPEC_KEYS.map((k) => (filled(a[k]) ? `${T.c3.spec[k][0]}\n${a[k].trim()}` : ''))].filter(Boolean);
  return parts.join('\n\n');
}
// --- שבוע 2 במסלול (8.12): האני העתידי השלם - התוצאות, האדם וההשפעה (חוברת 2 עמ׳ 16-18), ״בא לי״ (עמ׳ 19) ו״מה לקחת איתי בעדינות״ (עמ׳ 21) ---
function futCompose(u) { return FUT_KEYS.map((k) => (filled(u[k]) ? `${T.fut.short[k]}\n${u[k].trim()}` : '')).filter(Boolean).join('\n\n'); }
function futCard(m) {
  const G = T.fut; const u = m.c2u;
  const dim = (k) => { const [t, q, note] = G.dims[k]; return `<p class="q c3sp">${esc(t)}</p><p class="hint">${esc(q)}</p>${note ? `<p class="hint">${esc(note)}</p>` : ''}${ta('c2u.' + k, u[k], T.writeHere, 5)}`; };
  return card(`<div class="ct">${esc(G.title)} ${helpBtn('future')}</div><p class="hint">${esc(G.intro)}</p>
      ${u.from_old ? `<p class="hint c3later">${esc(G.copied)}</p>` : ''}${futDone() ? '' : `<p class="hint">${esc(G.need)}</p>`}
      ${FUT_KEYS.map(dim).join('')}`, '', 'futall')
    + card(`<div class="ct">${esc(G.wantTitle)} ${tag(0)}</div><p class="hint">${esc(G.wantHint)}</p>${ta('c2u.want', u.want, G.wantPh, 3)}`)
    + `<details class="card dgside"><summary>${esc(G.takeTitle)}</summary><p class="hint">${esc(G.takeHint)}</p>${qList(G.takeQs)}${ta('c2u.take', u.take, T.writeHere, 4)}</details>`;
}
// במסלול, לפני שההדמיה הושלמה: מסך עדין שמפנה להדמיה. מי שהקשיבה במקום אחר (למשל בפורטל) מסמנת ״כבר הקשבתי״
function renderVisFirst() {
  const G = T.fut;
  shell(`${hd(T.weekNum(2), G.lockTitle, 'journey')}${card(`<p class="it">${esc(G.lockText)}</p>`, 'flat')}
    <a class="btn" href="#/vis">${esc(G.toVis)}</a><button type="button" class="btn2" id="heard">${esc(G.heardBtn)}</button>${c3() ? `<a class="btn2" href="#/base">${T.backBase}</a>` : `<a class="btn2" href="#/weeks/2">${esc(T.c2.toWeek(2))}</a>`}`, 'base');
  $('#heard').addEventListener('click', () => { const v = JSON.parse(JSON.stringify(ST('vis'))); v.heard_at = v.heard_at || new Date().toISOString(); v.heard_self = true; api.saveStep('vis', v); render(); });
}
function areaCard(m) {
  const G = T.c3; const a = m.c2a;
  const top = `<div class="ct">${T.futureArea}</div>${inp('future_area', m.future_area, T.futureAreaPh)}
    <p class="q">${esc(G.areaWhy)}</p>${ta('c2a.why', a.why, T.writeHere, 3)}<p class="hint">${esc(G.areaNote)}</p>${fbSlot('st5')}`;
  if (!wkOpen(4) && !c3()) return card(top + `<p class="hint c3later">${esc(G.specLater(4))}</p>`); // מחזור 3: פתוח תמיד, כמו כל הבסיס (28.12)
  const fld = (k) => { const [t, sub, qs] = G.spec[k]; return `<p class="q c3sp">${esc(t)}</p>${sub ? `<p class="hint">${esc(sub)}</p>` : ''}${qList(qs)}${ta('c2a.' + k, a[k], T.writeHere, k === 'sign' ? 2 : 5)}`; };
  return card(top) + card(`<div class="ct">${T.futureSpecific}</div><p class="hint">${esc(G.specIntro)}</p>${a.from_old ? `<p class="hint c3later">${esc(T.fut.areaCopied)}</p>` : ''}
    <p class="q c3sp">${esc(G.month)}</p>${inp('c2a.month', a.month, G.monthPh)}
    ${SPEC_KEYS.map(fld).join('')}
    <details class="dgside"><summary>${esc(G.moreTitle)}</summary><p class="hint">${esc(G.moreHint)}</p>${qList(G.moreQs)}</details>
    ${fbSlot('st6')}`);
}

// --- שבוע 5: ההשפעה העמוקה ומטרת הקצה (חוברת 5, עמ׳ 4-5) ---
function renderDeep() {
  const G = T.c3; const d = c3Model('deep', { deeper: ['', '', ''], why: ['', '', ''] }); const a = ST('area');
  const save = (x) => api.saveStep('deep', x);
  shell(`${hd(T.weekNum(5), G.dTitle, 'journey')}
    ${besideBox(G.besideImpact, a.impact)}
    ${card(`<div class="ct">${esc(G.impTitle)}</div><p class="hint"><b>${esc(G.impNote)}</b></p><p class="hint">${esc(G.impWide)}</p><p class="hint">${esc(G.impHint)}</p><p class="hint">${esc(G.impEx)}</p>
      <p class="q">${esc(G.impWho)}</p>${ta('who', d.who, T.writeHere, 3)}
      ${[0, 1, 2].map((i) => `<p class="q">${esc(G.impMore)}</p>${ta('deeper.' + i, d.deeper[i], T.writeHere, 2)}`).join('')}`)}
    ${card(`<div class="ct">${esc(G.circleTitle)}</div><p class="q">${esc(G.circleQ)}</p>${ta('circle', d.circle, T.writeHere, 3)}`)}
    ${besideBox(G.besideResult, a.result)}
    ${card(`<div class="ct">${esc(G.whyTitle)}</div><p class="hint">${esc(G.whyIntro)}</p><p class="hint">${esc(G.whyHint)}</p>
      <p class="q">${esc(G.want)}</p>${ta('want', d.want, T.writeHere, 2)}
      ${[0, 1, 2].map((i) => `<p class="q">${esc(G.wantMore)}</p>${ta('why.' + i, d.why[i], T.writeHere, 2)}`).join('')}`)}
    ${card(`<div class="ct">${esc(G.endTitle)}</div><p class="q">${esc(G.endQ)}</p>${ta('end', d.end, T.writeHere, 3)}`)}
    ${fbSlot('st7')}
    <button class="btn" type="button" id="done">${esc(T.dg.finish)}</button><a class="btn2" href="#/weeks/5">${esc(T.c2.toWeek(5))}</a>`, 'journey');
  const flushNow = bindForm(d, save); flushOnLeave(flushNow);
  $('#done').addEventListener('click', () => { flushNow(); toast(T.saved); go('#/weeks/5'); });
}

// --- שבוע 5: תמונת שיא (חוברת 5, עמ׳ 6) ---
function renderPeak() {
  const G = T.c3; const p = c3Model('peak', {}); const save = (x) => api.saveStep('peak', x);
  shell(`${hd(T.weekNum(5), G.pTitle, 'journey')}
    ${card(`<p class="it">${esc(G.pIntro)}</p><p class="hint" style="margin-top:8px">${esc(G.pHint)}</p>`, 'flat')}
    ${card(`<div class="ct">${esc(G.pMoment)}</div>${qList(G.pQs)}${ta('moment', p.moment, T.writeHere, 8)}`)}
    ${card(`<div class="ct">${esc(G.pName)}</div>${inp('name', p.name, '')}`)}
    ${fbSlot('st8')}
    <button class="btn" type="button" id="done">${esc(T.dg.finish)}</button><a class="btn2" href="#/weeks/5">${esc(T.c2.toWeek(5))}</a>`, 'journey');
  const flushNow = bindForm(p, save); flushOnLeave(flushNow);
  $('#done').addEventListener('click', () => { flushNow(); toast(T.saved); go('#/weeks/5'); });
}

// --- שבוע 5: המכתב מהאני העתידית (חוברת 5, עמ׳ 7-10, 12) ---
// מילוי מראש (החלטה ד9): תשובה שכבר נכתבה בשלב קודם מופיעה במקומה, עם המקור, וניתנת לעריכה. מה שהיא כותבת או מוחקת כאן - נשמר ומנצח.
// ההתאמה בין 18 השאלות למקורות - ברירת מחדל שממתינה לשושי (מאמנת/טיוטות-טקסטים-מחזור-2.md)
function letterPrefill() {
  const f = F(); const a = ST('area'); const d = ST('deep'); const p = ST('peak'); const b = ST('beings');
  const chain = [d.want, ...(d.why || [])].filter(filled).join('\n');
  const who = [d.who, ...(d.deeper || [])].filter(filled).join('\n');
  const beings = [...new Set([b.central, ...(b.main || []), ...(b.picks || [])].filter(filled))].slice(0, 7).join(', ');
  const pick = (...xs) => xs.find(([v]) => filled(v)) || ['', ''];
  return {
    1: pick([f.future_area, 'area']), 2: pick([a.why, 'area'], [chain, 'deep']), 3: pick([a.result, 'spec']), 4: pick([a.month, 'spec']),
    5: pick([p.moment, 'peak']), 10: pick([a.who, 'spec']), 12: pick([d.end, 'deep']), 14: pick([who, 'deep'], [a.impact, 'spec']),
    15: pick([d.circle, 'deep']), 16: pick([beings, 'beings']),
  };
}
let recState = null; // { rec, chunks, stream } בזמן הקלטה
function renderLetter() {
  const G = T.c3; const l = c3Model('letter', { a: {} }); const save = (x) => api.saveStep('letter', x);
  const pre = letterPrefill();
  const val = (n) => (Object.prototype.hasOwnProperty.call(l.a, n) ? l.a[n] : (pre[n] || [''])[0]);
  const q = (n) => { const [qq, h] = G.lQs[n - 1]; const own = Object.prototype.hasOwnProperty.call(l.a, n); const src = !own && pre[n] && filled(pre[n][0]) ? G.src[pre[n][1]] : '';
    return card(`<div class="ct"><span class="dgn">${n}</span>${esc(qq)}</div>${h ? `<p class="hint">${esc(h)}</p>` : ''}${src ? `<p class="hint c3src">${esc(G.lFrom(src))}</p>` : ''}${ta('a.' + n, val(n), T.writeHere, n === 4 ? 1 : 3)}`); };
  const letterText = () => {
    const nm = filled(l.name) ? l.name.trim() : '…';
    return [G.lHello, ...G.lLines.map(([t, k]) => `${t} ${k === 'name' ? nm : (filled(val(k)) ? String(val(k)).trim() : '…')}`), ...G.lEnd].join('\n\n');
  };
  const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  shell(`${hd(T.weekNum(5), G.lTitle, 'journey')}
    ${card(`<p class="it">${esc(G.lPre)}</p><p class="hint" style="margin-top:8px">${esc(G.lIntro)}</p>`, 'flat')}
    <details class="card dgside"><summary>${esc(G.lPaperTitle)}</summary><p class="hint">${esc(G.lPaperHint)}</p>
      <button type="button" class="btn2 c3read${l.paper ? ' on' : ''}" id="paper" aria-pressed="${!!l.paper}">${esc(G.lPaper)}</button></details>
    <p class="q dgpart">${esc(G.lPart1)}</p>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(q).join('')}
    <p class="q dgpart">${esc(G.lPart2)}</p>${[10, 11, 12, 13, 14, 15, 16, 17, 18].map(q).join('')}
    ${card(`<div class="ct">${esc(G.lLetterTitle)}</div><p class="hint">${esc(G.lLetterHint)}</p>
      <p class="q">${esc(G.lName)}</p>${inp('name', l.name, '')}
      <div class="c3letter dgpre" id="ltext">${esc(letterText())}</div>`, 'c3lcard')}
    ${card(`<div class="ct">${esc(G.recTitle)} ${tag(0)}</div><p class="hint">${esc(G.recMore)}</p><p class="hint">${esc(G.recHint)}</p><p class="hint">${esc(G.recWhy)}</p>
      ${canRec ? `<div id="recbox"></div>` : `<p class="hint">${esc(G.recNo)}</p>`}<p class="hint">${esc(G.recPrivate)}</p>`)}
    ${card(`<div class="ct">${esc(G.howTitle)}</div>${G.how.map((s) => `<p class="hint">${esc(s)}</p>`).join('')}`, 'flat')}
    ${fbSlot('st9')}
    <button class="btn" type="button" id="done">${esc(T.dg.finish)}</button><a class="btn2" href="#/weeks/5">${esc(T.c2.toWeek(5))}</a>`, 'journey');
  const flushNow = bindForm(l, save); flushOnLeave(flushNow);
  // התצוגה של המכתב מתעדכנת תוך כדי כתיבה. שדה שנגעו בו מפסיק להציג ״מתוך...״
  $$('[data-k]', root).forEach((el) => el.addEventListener('input', () => { const t = $('#ltext'); if (t) t.textContent = letterText(); const s = el.closest('.card')?.querySelector('.c3src'); if (s) s.remove(); }));
  $('#paper').addEventListener('click', (e) => { flushNow(); l.paper = !l.paper; save(l); const b = e.currentTarget; b.classList.toggle('on', l.paper); b.setAttribute('aria-pressed', l.paper); });
  $('#done').addEventListener('click', () => {
    flushNow(); const any = Array.from({ length: 18 }, (_, i) => val(i + 1)).some(filled);
    if (any && !l.done_at) { l.done_at = new Date().toISOString(); save(l); celebrate('journey', G.lDoneCele); } else toast(T.saved);
    go('#/weeks/5');
  });
  if (canRec) recBox(l, save);
}
function recBox(l, save) {
  const G = T.c3; const box = $('#recbox'); if (!box) return;
  const btn = (id, txt, cls = 'btn2') => `<button type="button" class="${cls}" id="${id}">${esc(txt)}</button>`;
  const err = (m) => `<p class="err">${esc(m)}</p>`;
  const paint = async (msg = '') => {
    if (recState) { box.innerHTML = `<p class="q c3on">${esc(G.recOn)}</p>${btn('rstop', G.recStop, 'btn')}`; $('#rstop').onclick = stop; return; }
    if (l.rec && l.rec.path) {
      box.innerHTML = `<audio id="rplay" class="visau" controls preload="none"></audio>${msg}${btn('ragain', G.recAgain)}${btn('rdel', G.recDel)}`;
      $('#ragain').onclick = start; $('#rdel').onclick = del;
      try { const bl = await api.loadVoice(l.rec.path); const au = $('#rplay'); if (bl && au) au.src = URL.createObjectURL(bl); else if (au) au.insertAdjacentHTML('afterend', err(G.recLoadErr)); } catch { $('#rplay')?.insertAdjacentHTML('afterend', err(G.recLoadErr)); }
      return;
    }
    box.innerHTML = `${msg}${btn('rstart', G.recStart, 'btn')}`; $('#rstart').onclick = start;
  };
  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mt = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((x) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x));
      const rec = new MediaRecorder(stream, mt ? { mimeType: mt } : undefined); const chunks = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((x) => x.stop()); recState = null;
        const blob = new Blob(chunks, { type: (rec.mimeType || mt || 'audio/webm').split(';')[0] });
        box.innerHTML = `<p class="hint">${esc(G.recSaving)}</p>`;
        try {
          const ext = /mp4|aac|m4a/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
          const old = l.rec && l.rec.path; const r = await api.saveVoice(`letter-${Date.now()}.${ext}`, blob);
          l.rec = { path: r.path, type: r.type, at: new Date().toISOString() }; save(l);
          if (old && old !== r.path) api.deleteVoice(old);
          toast(G.recSaved); paint();
        } catch { paint(err(G.recSaveErr)); }
      };
      rec.start(); recState = { rec, stream }; paint();
    } catch { recState = null; paint(err(G.recErr)); }
  }
  const onLeave = () => { if (!location.hash.startsWith('#/letter')) { window.removeEventListener('hashchange', onLeave); if (recState) { try { recState.rec.stop(); } catch { recState = null; } } } };
  window.addEventListener('hashchange', onLeave);
  function stop() { try { recState && recState.rec.stop(); } catch { recState = null; paint(); } }
  async function del() { if (!confirm(G.recDelQ)) return; const p = l.rec && l.rec.path; l.rec = null; save(l); if (p) api.deleteVoice(p); paint(); }
  paint();
}
// בבסיס, תחת ״האני העתידית שלי״: ההוויות, ההשפעה, תמונת השיא והמכתב
function c3BaseCard() {
  const rows = [['beings', 3, beingsDone()], ['deep', 5, deepDone()], ['peak', 5, peakDone()], ['letter', 5, letterDone()]].map(([k, w, ok]) => [k, w, ok || wbDone(k)]); // 10.12: גם ״השלמתי בחוברת״
  return card(`<div class="ct">${esc(T.c3.baseMore)}</div>${rows.map(([k, w, ok]) => { const op = wkOpen(w); const lab = !op ? T.c2.trackLater(w) : ok ? T.c2.trackDone : T.c2.trackNot;
    return `<a class="c2w c2t ${!op ? 's-locked' : ok ? 'done' : 'not'}" href="${op ? '#/' + k : '#/weeks/' + w}"><span class="c2tx">${esc(T.c2.do[k])}<small>${esc(lab)}</small></span><i class="c2dot" aria-hidden="true"></i></a>`; }).join('')}`, 'c2list');
}

// ===== מחזור 2 - שלב 3 (6.12): שבועות 6-14 =====
// רוב התרגול כבר קיים אצל כולן (פתיחה, סגירה, הישג, תוכנית, ערוצים, פתק, תחקיר) ולא שוכפל. נוסף רק למחזור 2:
// תכנון שבועי (רשות) וסיכום שבוע בתרגול הוויה, כיוון ודיוק ההישג (שבועות 8-9), שלוש שאלות אחרי הערוצים (11), זמן ואנרגיה בפתק, ו״מה הניסוי הבא שלי?״ בתחקיר.
// הנתונים ב-c2_steps: wplan ו-wsum (לפי תחילת שבוע), ach, chan, wnote (לפי תחילת שבוע). ״הניסוי הבא״ בעמודה הקיימת weeks.next_try, שכבר מוצגת בפתק הבא.
// הטקסטים ב-T.c4 (מהחוברות מילה במילה, והשאר טיוטה). משוב המאמנת: מקומות מוסתרים st12, st14.
const C4_ROUTES = ['wplan', 'wsum'];
const wkMap = (k, ws) => JSON.parse(JSON.stringify(ST(k)[ws] || {}));
const saveWk = (k, ws, x) => api.saveStep(k, { ...ST(k), [ws]: x });
const wsumDone = () => Object.values(ST('wsum')).some((x) => x && x.done_at);
const achDirDone = () => { const h = ST('ach'); return (h.opts || []).some((o) => o && filled(o.text)) || filled(h.pull); };
const achFineDone = () => { const h = ST('ach'); return ['linked', 'train', 'first'].some((k) => filled(h[k])); };
const weekDays = (ws) => [0, 1, 2, 3, 4, 5, 6].map((i) => D.days[addDays(ws, i)]).filter((d) => d && d.opened_at);
// ברירת המחדל של סיכום השבוע: בתחילת שבוע (ראשון-שני) - השבוע שעבר, אם תרגלה בו ועוד לא סיכמה
function wsumWs() {
  const q = (location.hash.split('?')[1] || ''); if (/^\d{4}-\d\d-\d\d$/.test(q)) return q;
  const ws = weekStart(today()); const pws = addDays(ws, -7);
  return parse(today()).getDay() <= 1 && weekDays(pws).length && !(ST('wsum')[pws] || {}).done_at ? pws : ws;
}
function c4Banners() {
  const G = T.c4; const t = today(); const ws = weekStart(t); const dow = parse(t).getDay(); const out = [];
  if (dow <= 1 && !filled((ST('wplan')[ws] || {}).being)) out.push(`<a class="banner soft c2ban" href="#/wplan">${esc(G.wpBanner)}</a>`);
  const sws = dow >= 5 ? ws : dow <= 1 ? addDays(ws, -7) : '';
  if (sws && weekDays(sws).length && !(ST('wsum')[sws] || {}).done_at) out.push(`<a class="banner soft c2ban" href="#/wsum?${sws}">${esc(G.wsBanner)}</a>`);
  return out.join('');
}
const qCard = (n, q, body) => card(`<div class="ct"><span class="dgn">${n}</span>${esc(q)}</div>${body}`);

// --- שבועות 6-11: תכנון שבועי בתרגול הוויה (חוברות 6-7, עמ׳ 4). רשות ---
function renderWplan() {
  const G = T.c4; const ws = wsFromHash(); const p = wkMap('wplan', ws); p.q = [...(p.q || []), '', '', '', '', ''].slice(0, 5);
  const save = (x) => saveWk('wplan', ws, x);
  const take = ((ST('wsum')[addDays(ws, -7)] || {}).a || {})[6];
  const b = ST('beings'); const fut = [...new Set([b.central, ...(b.main || []), ...(b.picks || [])].filter(filled))];
  const on = (v) => String(p.being || '').trim() === v;
  const chip = (v) => `<button type="button" aria-pressed="${on(v)}" class="${on(v) ? 'on' : ''}" data-b="${esc(v)}">${esc(v)}</button>`;
  shell(`${hd(T.weekNum(weekNumber(ws)) + ' · ' + T.weekFrom(shortDate(ws)), G.wpTitle, 'week')}
    ${card(`<p class="it"><b>${esc(G.wpSub)}</b> ${esc(G.wpIntro)} ${tag(0)}</p><p class="hint" style="margin-top:8px">${esc(G.wpSkip)}</p>`, 'flat')}
    ${besideBox(G.wpFromSum, take, true)}
    ${qCard(1, G.wpQs[0], `<p class="hint">${esc(G.wpMainHint)}</p>
      <div id="wpb">${fut.length ? `<div class="chips">${fut.map(chip).join('')}</div><details class="qs"><summary>${T.beingsShowAll}</summary>${beingChips('wpall', on)}</details>` : beingChips('wpall', on)}</div>
      <div style="margin-top:8px">${inp('being', p.being, T.beingPlaceholder)}</div>`)}
    ${[1, 2, 3, 4].map((i) => qCard(i + 1, G.wpQs[i], ta('q.' + i, p.q[i], T.writeHere, 2))).join('')}
    <blockquote class="dgend c3q">${esc(G.wpQuote)}</blockquote>
    ${fbSlot('st12')}
    <button class="btn" type="button" id="done">${esc(T.dg.finish)}</button><a class="btn2" href="#/weeks/${curWeek()}">${esc(T.c2.toWeek(curWeek()))}</a>`, 'week');
  const flushNow = bindForm(p, save); flushOnLeave(flushNow);
  const paint = () => $$('#wpb [data-b]').forEach((x) => { const o = on(x.dataset.b); x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); });
  $('#wpb').addEventListener('click', (e) => { const x = e.target.closest('[data-b]'); if (!x) return; flushNow(); p.being = on(x.dataset.b) ? '' : x.dataset.b; const el = $('[data-k="being"]'); if (el) el.value = p.being; save(p); paint(); });
  $('[data-k="being"]').addEventListener('input', paint);
  $('#done').addEventListener('click', () => { const was = !!p.done_at; flushNow(); if (filled(p.being) && !was) { p.done_at = new Date().toISOString(); save(p); celebrate('week', G.wpCele); } else toast(T.saved); go('#/today'); });
}

// --- שבועות 6-11: סיכום שבוע בתרגול הוויה (חוברת 7, עמ׳ 18), במקום התחקיר. ״מה אני רוצה לקחת איתי״ מחכה בתכנון של השבוע הבא ---
function renderWsum() {
  const G = T.c4; const ws = wsumWs(); const s = wkMap('wsum', ws); s.a = s.a || {};
  const save = (x) => saveWk('wsum', ws, x);
  const bs = [...new Set(weekDays(ws).map((d) => String(d.being || '').trim()).filter(Boolean))];
  const pre = !Object.prototype.hasOwnProperty.call(s.a, 1) && bs.length; if (pre) s.a[1] = bs.join(', ');
  const pws = addDays(ws, -7); const isCur = ws === weekStart(today());
  shell(`${hd(T.weekNum(weekNumber(ws)) + ' · ' + T.weekFrom(shortDate(ws)), G.wsTitle, 'week')}
    ${card(`<p class="it"><b>${esc(G.wsSub)}</b></p><p class="hint" style="margin-top:8px">${esc(G.wsWhy)}</p>`, 'flat')}
    <details class="qs db-peek"><summary>${esc(G.wsPeek)}</summary>${weekSummaryHtml(ws)}</details>
    ${G.wsQs.map((q, i) => qCard(i + 1, q, `${i === 0 && pre ? `<p class="hint c3src">${esc(G.wsFromDays)}</p>` : ''}${ta('a.' + (i + 1), s.a[i + 1], T.writeHere, i === 0 ? 1 : 2)}`)).join('')}
    <blockquote class="dgend c3q">${esc(G.wsQuote)}</blockquote>
    ${fbSlot('st12')}
    <button class="btn" type="button" id="done">${esc(T.dg.finish)}</button>
    ${isCur && weekDays(pws).length ? `<a class="btn2" href="#/wsum?${pws}">${esc(G.wsPrev)}</a>` : ''}
    <a class="btn2" href="#/weeks/${curWeek()}">${esc(T.c2.toWeek(curWeek()))}</a>`, 'week');
  const flushNow = bindForm(s, save); flushOnLeave(flushNow);
  $('#done').addEventListener('click', () => { flushNow(); const any = Object.values(s.a).some(filled);
    if (any && !s.done_at) { s.done_at = new Date().toISOString(); save(s); celebrate('week', G.wsCele); } else toast(T.saved);
    go(parse(today()).getDay() <= 1 || !isCur ? '#/wplan' : '#/today'); });
}

// --- שבוע 8: כיוון ואפשרויות להישג (חוברת 8, עמ׳ 4, 9-10). ״60-90 יום״ רק לפני שמתחילה לפעול. מהפתק הראשון (שבוע 12): 30-60 (החלטה ד13) ---
function achDirCard(m) {
  const G = T.c4; const h = m.c2h;
  return card(`<div class="ct">${esc(G.dirTitle)} ${tag(0)}</div><p class="hint">${esc(wkOpen(12) ? G.dirLeadRun : G.dirLead)}</p><p class="hint">${esc(G.dirHint)}</p>
    ${h.opts.map((o, i) => `<p class="q c3sp">${esc(G.optLabel(i + 1))}</p><div class="dopt">${ta(`c2h.opts.${i}.text`, o.text, G.optText, 2).replace('<textarea ', '<textarea class="autog" ')}<div class="dopt-d">${inp(`c2h.opts.${i}.date`, o.date, G.optDate)}</div></div>`).join('')}
    <p class="hint" style="margin-top:10px">${esc(G.liveQ)}</p>
    <p class="q">${esc(G.pullQ)}</p><p class="hint">${esc(G.pullHint)}</p>${ta('c2h.pull', h.pull, T.writeHere, 3)}`);
}
// --- שבוע 9: דיוק הישג המפתח (חוברת 9, עמ׳ 5, 6, 8, 10) ---
function achFineCard(m) {
  const G = T.c4; const h = m.c2h;
  if (!wkOpen(9)) return card(`<div class="ct">${esc(G.fineTitle)}</div><p class="hint c3later">${esc(T.c2.lockWeek(9))}</p>`, 'flat');
  const f = (k, q, hint = '') => `<p class="q c3sp">${esc(q)}</p>${hint ? `<p class="hint">${esc(hint)}</p>` : ''}${ta('c2h.' + k, h[k], T.writeHere, 2)}`;
  return card(`<div class="ct">${esc(G.fineTitle)}</div><p class="hint">${esc(G.fineIntro)}</p>
    ${f('linked', G.linkedQ)}${f('train', G.trainQ)}${f('first', G.firstQ, G.firstHint)}${f('surface', G.surfaceQ)}${f('prices', G.pricesQ, G.pricesHint)}
    ${fbSlot('st14')}`);
}
// --- שבוע 11: שלוש שאלות אחרי ארבעת הערוצים (חוברת 11, עמ׳ 5, 11). בלי פריסה לפי שעות ---
function chanMoreCard(m) {
  const G = T.c4;
  return card(`<div class="ct">${esc(G.chTitle)} ${tag(0)}</div>${G.chQs.map((q, i) => `<p class="q">${esc(q)}</p>${ta('c2c.q.' + i, m.c2c.q[i], T.writeHere, 2)}`).join('')}
    <blockquote class="dgend">${esc(G.chEnd)}</blockquote>`);
}

// ===== מחזור 2 - שלב 4 (6.12): שבוע 15 ואילך =====
// לא שוכפל שום תרגול קיים (פתיחה, סגירה, פתק, תחקיר, פעולת מפתח). נוסף רק למחזור 2:
// שבוע 15: תאריך ההישג בתוך הניסוח, ״להוסיף ליומן שלי״ (קובץ ics שנוצר בטלפון, בלי חיבור ליומן ובלי הרשאות), הבדיקה החוזרת (3 שאלות) ובדיקות לפעולת המפתח.
// שבועות 16-20: ״מטפלת בפער״ (#/gap) - פער אחד בשבוע, ערוץ נוסף נפתח כל שבוע, ובשבוע 20 ״לתפוס את הסיפור והתנאי״. שבוע 25: ״רגע של פער״ (#/gapm) לפי ההדגמה.
// הנתונים ב-c2_steps: achre, keyc, gap (לפי תחילת שבוע), gapm ({ cur, past }). רק אצלה, לא בדשבורד. משוב המאמנת: מקומות מוסתרים st19, st20, st27.
const C5_ROUTES = ['gap', 'gapm'];
const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? '' : o[k]));
// ההישג עם התאריך בתוך הניסוח (רק למחזור 2. לכל השאר בדיוק כמו קודם)
const achLine = (a = F().achievement, d = F().achievement_date) => esc(a) + (c2() && d ? ` <span class="c5until">· ${esc(fmt(T.c5.until, { d: shortDate(d) }))}</span>` : '');
const achReDone = () => (ST('achre').a || []).some(filled);
const GAP_CH = [['p', 16], ['c', 17], ['s', 18], ['r', 19]];
const gapDone = () => Object.values(ST('gap')).some((g) => g && filled(g.act) && GAP_CH.some(([k]) => Object.values((g.ch || {})[k] || {}).some(filled)));
const storyDone = () => Object.values(ST('gap')).some((g) => g && g.st && filled(g.st.moment) && filled(g.st.cond));
const gapmDone = () => { const s = ST('gapm'); return (s.past || []).length > 0 || !!(s.cur || {}).done_at; };

// ״להוסיף ליומן שלי״: קובץ יומן רגיל (ics) עם תזכורת יום לפני. נפתח ביומן של הטלפון, בלי שום חיבור או הרשאה
function icsDownload(d, txt) {
  if (!/^\d{4}-\d\d-\d\d$/.test(d || '')) { toast(T.c5.calNoDate); return; }
  const e = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = (l) => { const out = []; let x = l; while (x.length > 60) { out.push(x.slice(0, 60)); x = ' ' + x.slice(60); } out.push(x); return out.join('\r\n'); };
  const ymd = d.replace(/-/g, ''); const nx = addDays(d, 1).replace(/-/g, '');
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//shinui//app//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:ach-${ymd}-${Date.now()}@shinui`, `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${ymd}`, `DTEND;VALUE=DATE:${nx}`, `SUMMARY:${e(T.c5.calTitle)}`, `DESCRIPTION:${e(txt)}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${e(T.c5.calTitle)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  const blob = new Blob([lines.map(fold).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'achievement.ics';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(T.c5.calOk);
}
const calBtnHtml = () => `<button type="button" class="btn2 c5cal" id="c5cal">${esc(T.c5.calBtn)}</button><p class="hint">${esc(T.c5.calHint)}</p>`;

// --- שבוע 15: הבדיקה החוזרת של ההישג (החלטה ד19). כשהתאריך עבר - תאריך חדש ודיוק, בלי להעניש את עצמה ---
function achReCard(m) {
  const G = T.c5; const passed = !!m.achievement_date && m.achievement_date < today();
  return card(`<div class="ct">${esc(G.reTitle)} ${tag(0)}</div><p class="hint">${esc(G.reIntro)}</p>
    ${passed ? `<p class="hint warn">${esc(G.rePassed)}</p>` : ''}
    ${G.reQs.map((q, i) => `<p class="q c3sp">${esc(q)}</p>${i === 1 ? `<p class="hint">${esc(G.reQ2Hint)}</p>` : ''}${ta('c2r.a.' + i, m.c2r.a[i], T.writeHere, 2)}`).join('')}
    <p class="hint c3later">${esc(G.notTraining)}</p>${fbSlot('st19')}`, passed ? 'c5due' : '');
}
// --- שבוע 15: בדיקות לפעולת המפתח (חוברת 15 עמ׳ 25), מתחת לבחירת פעולת המפתח בתוכנית ---
function keyCheckCard(m) {
  const G = T.c5; const c = m.c2k.checks || {};
  return card(`<div class="ct">${esc(G.kcTitle)} ${tag(0)}</div><p class="hint">${esc(G.kcHint)}</p>
    <div class="chips" id="kcchk">${Object.entries(G.kcChecks).map(([k, v]) => `<button type="button" aria-pressed="${!!c[k]}" class="${c[k] ? 'on' : ''}" data-kc="${k}">${esc(v)}</button>`).join('')}</div>
    <p class="q">${esc(G.kcNeedQ)}</p><p class="hint">${esc(G.kcNeedHint)}</p>${ta('c2k.need', m.c2k.need, T.writeHere, 3)}`);
}

// --- שבועות 16-20 (ו-25): מטפלת בפער. אזור שבועי, פער אחד. ערוץ נוסף בכל שבוע לפי הסדר (16 פיזי, 17 קוגניטיבי, 18 רוחני, 19 רגשי) ---
function renderGap() {
  const G = T.c5; const ws = wsFromHash(); const g = wkMap('gap', ws);
  g.ch = g.ch || {}; GAP_CH.forEach(([k]) => { g.ch[k] = g.ch[k] || {}; }); g.st = g.st || {};
  const all = ST('gap'); const prevKs = Object.keys(all).filter((k) => k < ws && all[k] && filled(all[k].act)).sort().reverse();
  const fromPrev = !filled(g.act) && !g.done_at && prevKs.length; if (fromPrev) { g.act = all[prevKs[0]].act; g.want = all[prevKs[0]].want || ''; }
  const save = (x) => saveWk('gap', ws, x);
  const cw = curWeek(); const wn = Math.max(16, Math.min(cw, 19)); const curCh = (GAP_CH.find(([, w]) => w === wn) || [])[0];
  let qn = 0;
  const chHtml = ([k, w]) => {
    const has = Object.values(g.ch[k]).some(filled);
    if (!wkOpen(w) && !has) return `<div class="card c5lk"><b>${esc(G.chNames[k])}</b><small>${esc(fmt(G.chLater, { n: w }))}</small></div>`;
    let j = 0;
    const body = G.chQs[k].map((q) => { if (q[0] === '#') return `<p class="q dhead">${esc(q.slice(1))}</p>`; const i = j++; qn++; return `<p class="q">${esc(q)}</p>${ta(`ch.${k}.${i}`, g.ch[k][i], T.writeHere, 1)}`; }).join('');
    return `<details class="card chcard"${has || k === curCh ? ' open' : ''}><summary>${esc(G.chNames[k])}</summary><p class="hint">${esc(G.chLead[k])}</p>${body}</details>`;
  };
  const story = wkOpen(20) || filled(g.st.moment) ? card(`<div class="ct">${esc(G.stTitle)} ${tag(0)}</div><p class="hint">${esc(G.stIntro)}</p>
    ${G.stQs.map(([k, q, h], i) => `<p class="q c3sp"><span class="dgn">${i + 1}</span>${esc(q)}</p><p class="hint">${esc(h)}</p>${k === 'arousal' ? seg('st.arousal', g.st.arousal, Object.entries(G.arousal)).replace('class="seg"', 'class="seg vert"') : ta('st.' + k, g.st[k], T.writeHere, 2)}`).join('')}`, 'c5story') : '';
  const gm = ST('gapm'); const gmc = gm.cur || {};
  const gmCard = wkOpen(25) ? card(`<div class="ct">${esc(G.gm.bar)}</div><p class="hint">${esc(G.gmLead)}</p>
    <a class="btn" href="#/gapm">${esc(gmc.done_at ? G.gm.toEnd : (gmc.i || 0) > 0 ? G.gmCont : G.gmStart)}</a>${(gm.past || []).length ? `<p class="hint">${esc(G.gmPast)}: ${(gm.past || []).length}</p>` : ''}`, 'c5gm') : '';
  const lead = cw >= 20 ? G.gAll : `${G.gHead[wn]} ${G.gTask[wn]}`;
  shell(`${hd(T.weekNum(weekNumber(ws)) + ' · ' + T.weekFrom(shortDate(ws)), G.gTitle, 'channels')}
    ${card(`<p class="it">${esc(lead)}</p>`, 'flat')}
    ${card(`<div class="ct">${esc(G.gActQ)} ${tag(1)}</div><p class="hint">${esc(G.gActHint)}</p>${fromPrev ? `<p class="hint c3src">${esc(G.gFromPrev)}</p>` : ''}${ta('act', g.act, T.writeHere, 2)}
      <p class="q">${esc(G.gWantQ)}</p>${ta('want', g.want, T.writeHere, 2)}`, '', 'act')}
    ${GAP_CH.map(chHtml).join('')}
    ${card(`<p class="q">${esc(G.gFindQ)}</p>${ta('find', g.find, T.writeHere, 2)}<p class="q">${esc(G.gNoteQ)}</p><p class="hint">${esc(G.gNoteHint)}</p>${ta('note', g.note, T.writeHere, 2)}`)}
    ${story}
    <blockquote class="dgend c3q">${esc(G.gEnd[String(Math.min(Math.max(cw, 16), 20))])}</blockquote>
    ${fbSlot('st20')}
    <button class="btn" type="button" id="done">${esc(T.dg.finish)}</button>
    ${gmCard}
    ${prevKs.length ? card(`<div class="ct">${esc(G.gPrev)}</div>${prevKs.map((k) => `<a class="c2w s-open" href="#/gap?${k}"><span class="c2tx">${esc(T.weekNum(weekNumber(k)))}<small>${esc(String(all[k].act).slice(0, 80))}</small></span><span class="c2ar" aria-hidden="true">&#8249;</span></a>`).join('')}`, 'c2list') : ''}
    <a class="btn2" href="#/weeks/${cw}">${esc(T.c2.toWeek(cw))}</a>`, 'journey');
  const flushNow = bindForm(g, save); flushOnLeave(flushNow);
  if (fromPrev) save(g);
  $('#done').addEventListener('click', () => { flushNow(); if (!filled(g.act)) { markMissing(['act']); return; }
    if (!g.done_at) { g.done_at = new Date().toISOString(); save(g); celebrate('channels', G.gCele); } else toast(T.saved); go('#/weeks/' + cw); });
}

// --- שבוע 25: רגע של פער - מסך מלא לפי ההדגמה (מאמנת/הדגמות/רגע-של-פער.html, גרסה 3). אפשר לעצור ולהמשיך מאותו שלב, גם במכשיר אחר ---
const GM_ROWS = [[['q21', 'q22'], null], [['q1t', 'q23'], null], [['q24'], null], [['q31'], ['q42', 'q71']], [['q51', 'q52', 'q53'], ['q72', 'q72b']], [['q54', 'q61', 'q62'], ['q73']], [['q63', 'q64', 'q65'], ['q81', 'q8a', 'q82', 'q83']], [['q9n'], ['q9f']], [['q102', 'q103', 'q104'], null]];
const GM_NOW = ['q61', 'q62', 'q63', 'q64', 'q65', 'q54', 'q102']; const GM_FUT = ['q73', 'q82', 'q81', 'q8a', 'q83', 'q71', 'q104'];
function gmSheet(h) {
  const opener = document.activeElement;
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="sheet gmsheet" role="dialog" aria-modal="true">${h}<button class="btn" type="button" data-x>${esc(T.c5.gm.close)}</button></div>`;
  const close = () => { m.remove(); opener?.focus?.({ preventScroll: true }); };
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-x]')) close(); });
  document.body.appendChild(m); m.querySelector('[data-x]').focus();
}
function renderGapm() {
  const G = T.c5.gm; const st = JSON.parse(JSON.stringify(ST('gapm'))); st.past = st.past || [];
  const cur = st.cur = Object.assign({ i: 0, a: {}, sc: {}, pk: {} }, st.cur || {});
  const steps = [{ id: 'intro' }, ...G.steps]; const total = steps.length - 1;
  if (cur.i > total) cur.i = total;
  let tm; const save = () => api.saveStep('gapm', st);
  const flush = () => { clearTimeout(tm); save(); };
  window.onpagehide = flush;
  const vals = (keys) => (keys || []).map((k) => String(cur.a[k] || '').trim()).filter(Boolean);
  const sentences = (keys) => { const out = []; vals(keys).forEach((v) => v.replace(/([.!?])\s+/g, '$1\n').split(/\n+/).forEach((x) => { x = x.trim().replace(/^[״"«]|[״"»]$/g, ''); if (x.split(/\s+/).length >= 3 && !out.includes(x)) out.push(x); })); return out; };
  const tx = (id, ph) => `<textarea data-g="${id}" rows="3" placeholder="${esc(ph || G.ph)}">${esc(cur.a[id])}</textarea>`;
  const scale = (id) => `<div class="gmscale">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<button type="button" data-sc="${id}" data-v="${n}" aria-pressed="${cur.sc[id] === n}" class="${cur.sc[id] === n ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const cell = (keys, fut) => { const v = vals(keys); return `<div class="gmcell${fut ? ' fut' : ''}${v.length ? '' : ' empty'}">${v.length ? v.map((x) => `<p>${esc(x)}</p>`).join('') : esc(G.empty)}</div>`; };
  const blk = () => String(cur.a.own_block || '').trim() || cur.pk.block || ''; const pow = () => String(cur.a.own_power || '').trim() || cur.pk.power || '';
  const draw = () => {
    const s = steps[cur.i];
    const prog = cur.i ? `<div class="gmprog" aria-hidden="true">${steps.slice(1).map((_, j) => `<i class="${j + 1 < cur.i ? 'done' : j + 1 === cur.i ? 'on' : ''}"></i>`).join('')}</div>` : '';
    const top = `<div class="gmbar"><span>${esc(G.bar)}${cur.i ? ' · ' + esc(fmt(G.of, { i: cur.i, n: total })) : ''}</span><button type="button" class="gmx" id="gmstop">${esc(G.stop)}</button></div>${prog}`;
    let b = '';
    if (s.id === 'intro') {
      b = `<p class="gmkick">${esc(G.kick)}</p><h1 class="gmh">${esc(G.h)}</h1><p class="gmlead">${esc(G.lead)}</p>
        ${card(`<p class="it">${G.info}</p>`)}
        ${card(`<div class="ct">${esc(G.map)}</div><ol class="gmmap">${steps.slice(1).map((x, j) => `<li class="${cur.a['_d' + (j + 1)] ? 'ok' : ''}"><span>${j + 1}</span>${esc(x.k)} · ${esc(x.h)}</li>`).join('')}</ol>`)}
        ${st.past.length ? card(`<p class="it">${G.nextTime}</p>${tx('moved')}`) : ''}
        <blockquote class="dgend c3q">${esc(G.quote)}</blockquote>`;
    } else if (s.id === 'table') {
      b = `<p class="gmkick">${esc(s.k)}</p><h1 class="gmh">${esc(s.h)}</h1><p class="gmlead">${esc(G.tableLead)}</p>
        <div class="gmcolh"><div>${esc(G.now)}</div><div class="fut">${esc(G.fut)}</div></div>
        <div class="gmtbl">${GM_ROWS.map(([n, f], r) => `<div class="gmtr${f ? '' : ' full'}"><div class="gmrl">${esc(G.rows[r])}</div><div class="gmcols">${cell(n)}${f ? cell(f, 1) : ''}</div></div>`).join('')}</div>
        ${cur.sc.sc1 || cur.sc.sc2 ? card(`<p class="it">${fmt(cur.sc.sc1 && cur.sc.sc2 ? G.tension : cur.sc.sc1 ? G.tensionA : G.tensionB, { a: cur.sc.sc1, b: cur.sc.sc2 })}</p>`) : ''}
        <button type="button" class="btn2" id="gmcopy">${esc(G.copy)}</button>`;
    } else if (s.id === 'pick') {
      const pickBox = (k, list, tag2, title, own, ph) => card(`<span class="gmtag ${tag2}">${esc(tag2 === 'now' ? G.now : G.fut)}</span><div class="ct" style="margin-top:6px">${esc(title)}</div>
        <div class="chips gmchips">${list.map((x) => `<button type="button" data-pk="${k}" aria-pressed="${cur.pk[k] === x}" class="${cur.pk[k] === x ? 'on' : ''}">${esc(x)}</button>`).join('') || `<p class="hint">${esc(G.noSent)}</p>`}</div>
        <p class="q">${esc(G.own)}</p>${tx(own, ph)}`);
      b = `<p class="gmkick">${esc(s.k)}</p><h1 class="gmh">${esc(s.h)}</h1><p class="gmlead">${esc(G.pickLead)}</p>
        ${pickBox('block', sentences(GM_NOW), 'now', G.blockT, 'own_block', G.ownBlockPh)}${pickBox('power', sentences(GM_FUT), 'fut', G.powerT, 'own_power', G.ownPowerPh)}`;
    } else if (s.id === 'end') {
      const cut = (x) => x.replace(/[.]$/, '');
      b = `<p class="gmkick">${esc(s.k)}</p><h1 class="gmh">${esc(s.h)}</h1>
        <div class="gmsticker">${cur.a.q9n || cur.a.q9f ? `<p class="sh">${esc(fmt(G.fromTo, { a: cur.a.q9n || '...', b: cur.a.q9f || '...' }))}</p>` : ''}
          <p class="sh">${esc(G.stops)}</p><p class="sb">${isEs() ? '«' : '״'}${esc(cut(blk()) || G.notPicked)}${isEs() ? '»' : '״'}</p>
          <p class="sh">${esc(G.gives)}</p><p class="sb fut">${isEs() ? '«' : '״'}${esc(cut(pow()) || G.notPicked)}${isEs() ? '»' : '״'}</p><p class="sig">${esc(G.sig)}</p></div>
        <div class="gmfoot"><button type="button" class="btn2" id="gmsave">${esc(G.saveNote)}</button><button type="button" class="btn2" id="gmshare">${esc(G.shareNote)}</button></div>
        ${fbSlot('st27')}
        <blockquote class="dgend c3q">${esc(G.endQuote)}</blockquote>
        ${st.past.length ? card(`<p class="it">${G.nextTime}</p>`, 'flat') : ''}
        ${cur.done_at ? `<button type="button" class="btn2" id="gmnew">${esc(T.c5.gmNew)}</button>` : ''}`;
    } else {
      b = `<p class="gmkick">${esc(s.k)}</p><h1 class="gmh">${esc(s.h)}</h1>${s.lead ? `<p class="gmlead">${esc(s.lead)}</p>` : ''}`;
      if (s.ach && hasAchievement()) b += card(`<p class="it"><b>${esc(G.achLbl)}</b> ${achLine()}</p>`, 'flat');
      if (s.trig && (cur.a.q1t || cur.a.q23)) b += card(`<p class="it"><b>${esc(G.trigLbl)}</b> ${esc(cur.a.q1t || cur.a.q23)}</p>`, 'flat');
      if (s.checks) b += card(`${s.checks.map(([id, t]) => `<label class="gmchk"><input type="checkbox" data-c="${id}"${cur.a[id] ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}<p class="q">${esc(s.after)}</p>
        <button type="button" class="gmtool" id="gmclosed">${esc(G.closedBtn)}</button>`);
      if (s.pause) b += card(`<div class="ct">${esc(G.pauseT)}</div><div class="gmcircle" id="gmpc">30</div><p class="it">${esc(G.pauseP)}</p><button type="button" class="gmtool" id="gmpause">${esc(G.pauseBtn)}</button>`, 'gmpause');
      if (s.scale) b += card(`<p class="q">${esc(s.scale[1])} <span class="opt">${esc(G.scaleOpt)}</span></p>${scale(s.scale[0])}`);
      if (s.qs) b += card(`${s.qs.map((q, j) => { const side = q[2]; const prevSide = j ? s.qs[j - 1][2] : null;
        return `<div class="gmq">${side && side !== prevSide ? `<span class="gmtag ${side}">${esc(side === 'now' ? G.now : G.fut)}</span>` : ''}<p class="q c3sp"><span class="dgn">${j + 1}</span>${q[1]} ${q[4] ? `<span class="gmreq">${esc(G.req)}</span>` : ''}</p>${q[3] ? `<p class="hint">${esc(q[3])}</p>` : ''}${tx(q[0])}</div>`; }).join('')}
        <button type="button" class="gmtool" id="gmtool">${esc(G.stuck)}</button>`);
      if (s.rem) b += `<div class="gmrem">${s.rem}</div>`;
    }
    const nx = steps[cur.i + 1]; const next = cur.i === 0 ? G.start : cur.i === total ? G.finish : nx.id === 'table' ? G.toTable : nx.id === 'pick' ? G.toPick : nx.id === 'end' ? G.toEnd : G.next;
    shell(`${top}<div class="gmbody">${b}</div><div class="gmfoot">${cur.i ? `<button type="button" class="btn2" id="gmback">${esc(G.back)}</button>` : ''}<button type="button" class="btn" id="gmnext">${esc(next)}</button></div>`, 'journey');
    bind();
  };
  const redraw = () => { const y = scrollY; draw(); scrollTo(0, y); };
  const step = (d) => {
    clearTimeout(tm); const s = steps[cur.i];
    if (d > 0 && s.id === 's2' && !filled(cur.a.q21)) { gmSheet(`<h2>${esc(G.reqT)}</h2><p>${esc(G.reqP)}</p>`); return; }
    if (d > 0) cur.a['_d' + cur.i] = 1;
    if (cur.i + d > total) { const first = !cur.done_at; cur.done_at = cur.done_at || new Date().toISOString(); save(); if (first) celebrate('channels', T.c5.gm.cele); else toast(T.saved); go('#/gap'); return; }
    cur.i = Math.max(0, cur.i + d); save(); draw(); scrollTo(0, 0);
  };
  const bind = () => {
    $$('[data-g]', root).forEach((t) => t.addEventListener('input', () => { cur.a[t.dataset.g] = t.value; clearTimeout(tm); tm = setTimeout(save, 700); }));
    $$('[data-sc]', root).forEach((x) => x.addEventListener('click', () => { cur.sc[x.dataset.sc] = +x.dataset.v; save(); redraw(); }));
    $$('[data-c]', root).forEach((x) => x.addEventListener('change', () => { cur.a[x.dataset.c] = x.checked; save(); }));
    $$('[data-pk]', root).forEach((x) => x.addEventListener('click', () => { const k = x.dataset.pk; flush(); cur.pk[k] = cur.pk[k] === x.textContent ? '' : x.textContent; save(); redraw(); }));
    $('#gmstop')?.addEventListener('click', () => { flush(); gmSheet(`<h2>${esc(G.savedT)}</h2><p>${esc(fmt(G.savedP, { k: (steps[cur.i] || {}).k || G.bar }))}</p>`); });
    $('#gmback')?.addEventListener('click', () => step(-1));
    $('#gmnext')?.addEventListener('click', () => step(1));
    $('#gmclosed')?.addEventListener('click', () => gmSheet(`<h2>${esc(G.closedT)}</h2><p>${esc(G.closedP)}</p>`));
    $('#gmtool')?.addEventListener('click', () => gmSheet(`<h2>${esc(G.tbT)}</h2><p>${esc(G.tbLead)}</p><ol class="gmtb">${G.tb.map((x) => `<li>${x}</li>`).join('')}</ol>`));
    $('#gmpause')?.addEventListener('click', () => { let n = 30; const c = $('#gmpc'); clearInterval(gmPauseT); gmPauseT = setInterval(() => { n--; if (c) c.textContent = n > 0 ? n : '✓'; if (n <= 0) clearInterval(gmPauseT); }, 1000); });
    $('#gmcopy')?.addEventListener('click', async () => {
      const txt = G.copyHead + '\n\n' + GM_ROWS.map(([n, f], r) => `${G.rows[r]}\n${G.now}: ${vals(n).join(' ') || '-'}${f ? `\n${G.fut}: ${vals(f).join(' ') || '-'}` : ''}`).join('\n\n');
      try { await navigator.clipboard.writeText(txt); gmSheet(`<h2>${esc(G.copiedT)}</h2><p>${esc(G.copiedP)}</p>`); } catch { gmSheet(`<h2>${esc(G.copyFailT)}</h2><p>${esc(G.copyFailP)}</p>`); }
    });
    const note = async () => { const cut = (x) => x.replace(/[.]$/, ''); const fromTo = cur.a.q9n || cur.a.q9f ? fmt(G.fromTo, { a: cur.a.q9n || '...', b: cur.a.q9f || '...' }) : '';
      return giftNote([[G.stops, cut(blk()) || G.notPicked], [G.gives, cut(pow()) || G.notPicked]], { label: G.bar, name: fromTo, dateLabel: shortDate(today()), bg: 'navy' }); };
    $('#gmsave')?.addEventListener('click', async () => { if ((await saveCanvas(await note(), `${G.fn}-${today()}.png`)) !== 'cancel') toast(T.saved); });
    $('#gmshare')?.addEventListener('click', async () => saveCanvas(await note(), `${G.fn}-${today()}.png`, true));
    $('#gmnew')?.addEventListener('click', () => { flush(); st.past.unshift(cur); st.cur = { i: 0, a: {}, sc: {}, pk: {} }; save(); renderGapm(); scrollTo(0, 0); });
    flushOnLeave(flush);
  };
  draw();
}
let gmPauseT;

// ===== פתיחת יום =====
// כפתורי הוויות: כל הרשימה מהיומן, ובסוף הוויות שהיא כתבה בעצמה
// הוויה ששושי הוסיפה (בנקבה) מוצגת לגברים בזכר: קודם מהמילון beingsMasc, ואם אין שם - המרה לפי הסיומת (23.11, נבדק: 46 מ-48 ההוויות הקיימות נכונות, השתיים האחרות כבר במילון)
const MASC_FIN = { 'מ': 'ם', 'נ': 'ן', 'צ': 'ץ', 'פ': 'ף', 'כ': 'ך' };
const mascWord = (w) => { if (w.length < 3 || w.endsWith('אה')) return w; if (w.endsWith('ית') || w.endsWith('יה')) return w.slice(0, -1); if (/[הת]$/.test(w)) { const s = w.slice(0, -1); return s.slice(0, -1) + (MASC_FIN[s.slice(-1)] || s.slice(-1)); } return w; };
const sharedBeing = (b) => { if (isEs()) return ({ ...BEINGS_ES, ...((D.settings || {}).beings_es || {}) })[b.trim()] || ''; if (!T.beingsMasc) return b; if (T.beingsMasc[b]) return T.beingsMasc[b]; const ws = b.trim().split(/\s+/); ws[0] = mascWord(ws[0]); return ws.join(' '); };
const allBeings = () => [...new Set([...T.beingsAll, ...((D.settings || {}).shared_beings || []).map(sharedBeing),...(P().beings || [])].filter(Boolean))].sort((a, b) => a.localeCompare(b, curL)); // לפי א-ב (שושי 15.11, תוקן 17.11). כולל כל הוויה ששושי הוסיפה (settings.shared_beings, 16.11)
const beingChips = (id, isOn) => `<div class="chips bgrid" id="${id}">${allBeings().map((b) => `<button type="button" aria-pressed="${isOn(b)}" class="${isOn(b) ? 'on' : ''}" data-b="${esc(b)}">${esc(b)}</button>`).join('')}</div>`;
// שדות החובה של פתיחת יום - משותף לכפתור ״פתחתי את היום״ ולסגירה (24.11)
function openMissing(m) {
  const miss = [];
  if (fullMode() && !filled(m.key_action)) miss.push('key');
  if (goalsMode() && !filled(m.key_action)) miss.push('gkey');
  if (!filled(m.being)) miss.push('being');
  if ((m.sub_beings || []).filter(filled).length < 4) miss.push('sub');
  if (!filled(m.why_today)) miss.push('why'); // חובה, שורה אחת (שושי 18.11)
  if (!filled(m.being_sign)) miss.push('sign'); // הסימן חובה (שושי 18.11)
  if (!filled(m.may_derail)) miss.push('derail'); // חובה (שושי 18.11)
  if (!filled(m.recover)) miss.push('recover');
  if (!filled(m.close_plan)) miss.push('closeplan'); // נכנס לעמידה במילה
  return miss;
}
// יום שהתחילה לפתוח (מילאה הוויה) אבל לא לחצה ״פתחתי את היום״ - גם הוא יום שאפשר לחזור אליו ולסגור (24.11, פנינה)
const startedDay = (d) => !!d && (!!d.opened_at || filled(d.being));
function renderOpen(day, isToday = false) {
  const prev = Object.keys(D.days).filter((k) => k < day && D.days[k].being).sort().pop();
  const pd = prev ? D.days[prev] : {};
  const m = { being: '', sub_beings: ['', '', '', ''], steps: [{}, {}, {}], ...(D.days[day] || {}) };
  if (!m.sub_beings || m.sub_beings.length < 4) m.sub_beings = [...(m.sub_beings || []), '', '', '', ''].slice(0, 4);
  m.steps = [0, 1, 2].map((i) => ({ ...((m.steps || [])[i] || {}) }));
  const base = fullMode();
  const kw = (D.weeks[weekStart(day)] || {}).key_week || {};
  // שלב פתק המטרות הכללי: בוחרים כל בוקר מחדש את הפעולה הכי חשובה, מתוך הפתק של השבוע (שיעור 13)
  const gm = goalsMode();
  const gw = D.weeks[weekStart(day)] || {};
  const gOpts = []; const seen = new Set();
  [...(gw.habits || []).map((h) => ({ text: h.text, amount: h.amount || '', when: h.days || '' })), ...(gw.onetime || []).map((h) => ({ text: h.text, amount: '', when: h.day || '' }))]
    .forEach((o) => { const t = String(o.text || '').trim(); if (t && !seen.has(t)) { seen.add(t); gOpts.push({ ...o, text: t }); } });
  const dk0 = measureOn() ? dayKey(day) : null; // פעולת מפתח מדידה (6.12): המדד של היום, אם נבחר בפתק השבועי
  if ((base || (gm && dk0)) && !m.opened_at && !filled(m.key_action) && filled(kw.text)) { m.key_action = kw.text; if (!filled(m.key_amount)) m.key_amount = kw.amount || ''; if (!filled(m.key_when)) m.key_when = kw.when || ''; if (dk0) { m.key_amount = dk0.t === 'count' ? mmSum(dk0) : ''; m.key_when = dk0.t === 'time' ? mmSum(dk0) : ''; } }
  let kmEdit = false; let dtg = null; // dtg: היעד של היום, אם בחרה (8.12)
  const tgK = dk0 && !dk0.night && !kmReported(dk0) ? { t: dk0.t, u: dk0.u || '', tg: dk0.tg, tgm: 1, v: dk0.tg, z: false } : null; // גלגלת יעד יומי: רק לפני דיווח, גם ביום שלא סומן (אופציונלי)
  // הלילה שעבר: אם אתמול היה יום מסומן לפעולה שקשורה ללילה, מדווחים עליה כאן, בבוקר שאחרי
  const pday = addDays(day, -1); const nkAll = dk0 ? dayKey(pday) : null; const npd = D.days[pday] || {};
  const nightK = nkAll && nkAll.night && nkAll.on && npd.opened_at && filled(npd.key_action) ? nkAll : null;
  const kmShow = (reqKey, title) => card(`<div class="ct">${title} ${tag(1)}</div>
    <p class="km-line"><b>${esc(m.key_action)}</b>${dk0.on ? ` · <i>${esc(mmSum(dk0))}</i>` : ''}</p>
    ${base && filled(kw.where) && !dk0.night ? `<p class="kw-src">${T.wkWhere}: ${esc(kw.where)}</p>` : ''}
    ${!dk0.on ? `<p class="hint">${esc(T.km.offDay)}</p>` : dk0.night ? `<p class="hint">${esc(T.km.nightToday)}</p>` : ''}
    ${tgK ? `<p class="q">${esc(dk0.t === 'time' ? T.km.todayQTime : T.km.todayQCount(dk0.u || ''))}</p>${kmWheel('tg', tgK, T.km.todayQ)}` : ''}
    <button type="button" class="more" id="kmedit">${esc(T.km.editToday)}</button>`, '', reqKey);
  const kmBack = () => `<button type="button" class="more" id="kmback">${esc(T.km.backToWeek)}</button>`;
  // מחזור 2 (שלב 3): ההוויה שבחרה בתכנון השבועי מוצעת בכל פתיחת יום של אותו שבוע, ואפשר להחליף
  const wpb = c2() && levelOf() === 'being' ? String((ST('wplan')[weekStart(day)] || {}).being || '').trim() : '';
  if (wpb && !m.opened_at && !filled(m.being)) m.being = wpb;
  let openMain = !m.being, openSub = false;
  const draw = () => {
    const ach = hasAchievement() ? card(`<div class="ct">${T.achievementTop} ${helpBtn('achievement')}</div><p class="ach">${esc(F().achievement)}</p>${F().achievement_date ? `<p class="hint">${esc(T.achievementDate)}: ${esc(shortDate(F().achievement_date))}</p>` : ''}`, 'flat') : '';
    const hdo = hd(dayLabel(day), isToday || day === today() ? T.goodMorning(firstName()) : T.openDayTitle, 'open');
    shell(`${isToday ? todayHead(hdo) : hdo}
    ${bgBtn()}
    ${nightK ? card(`<div class="ct">${esc(T.km.nightTitle)} ${tag(0)}</div><p class="hint">${esc(T.km.nightAbout)}</p>
      <p class="km-line"><b>${esc(npd.key_action)}</b> · <i>${esc(mmSum(nightK))}</i></p>
      <p class="q">${esc(T.km.nightQ)}</p>${kmWheel('night', nightK, T.km.nightQ)}
      <p class="q">${T.actKeyReflectQ} ${tag(0)}</p><textarea data-n="refl" rows="2" placeholder="${esc(T.writeHere)}">${esc(npd.key_reflect)}</textarea>`, '', 'night') : ''}
    ${card(`<small class="over">${T.beingSub}</small><div class="ct">${T.beingTitle} ${tag(1)}</div>
      ${openMain ? `<p class="hint">${T.beingsPickHint}</p>${beingChips('bmain', (b) => b === m.being)}${inp('being', m.being, T.beingPlaceholder)}`
        : `<div class="chips"><button type="button" class="on" disabled>${esc(m.being)}</button><button type="button" class="more" id="chg">${T.beingsChange}</button></div>${wpb && String(m.being).trim() === wpb ? `<p class="kw-src">${esc(T.c4.wbFromPlan)}</p>` : ''}`}`, '', 'being')}
    ${card(`<div class="ct"><span id="bm">${hb(T.beingMeaning, m.being)}</span> ${tag(1)} ${helpBtn('sub_beings')}</div><p class="hint">${T.subBeingsHint}</p>
      ${pd.sub_beings && pd.being === m.being && !m.sub_beings.some(Boolean) ? `<button type="button" class="more" id="lastsub">${T.useLastSub}</button>` : ''}
      <div class="row2">${[0, 1, 2, 3].map((i) => inp('sub_beings.' + i, m.sub_beings[i], T.subBeingPh(i + 1))).join('')}</div>
      <button type="button" class="more" id="subtog" aria-expanded="${openSub}">${openSub ? T.beingsHide : T.beingsShowAll}</button>
      ${openSub ? beingChips('bsub', (b) => m.sub_beings.includes(b)) : ''}`, '', 'sub')}
    ${card(`<div class="ct"><span id="bw">${hb(T.whyTodayQ, m.being)}</span> ${tag(1)} ${helpBtn('why_today')}</div><p class="hint">${T.whyTodayHint}</p>
      ${inp('why_today', m.why_today, T.whyTodayPh)}`, '', 'why')}
    ${card(`<div class="ct">${T.beingSign} ${tag(1)} ${helpBtn('being_sign')}</div><p class="hint">${base ? T.beingSignHint : gm ? T.gBeingSignHint : T.beingSignHintBeing}</p>
      ${ta('being_sign', m.being_sign, T.writeHere, 2)}
      <details class="qs"><summary>${T.beingSignExamplesTitle}</summary><ul>${T.beingSignExamples.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`, '', 'sign')}
    ${card(`<div class="ct"><span id="bwh">${hb(T.whereNeeded, m.being)}</span> ${tag(0)}</div><p class="hint">${T.whereNeededHint}</p>${ta('where_needed', m.where_needed, T.writeHere, 2)}`)}
    ${base || gm ? ach : ''}
    ${gm && dk0 && !kmEdit && filled(m.key_action) ? kmShow('gkey', T.gKeyTitle) : gm ? card(`<div class="ct">${T.gKeyTitle} ${tag(1)}</div><p class="hint">${T.gKeyHint}</p>
      ${gOpts.length ? `<p class="q">${T.gKeyPick}</p><div class="chips kopts" id="gkopts">${gOpts.map((o, i) => `<button type="button" aria-pressed="${o.text === String(m.key_action || '').trim()}" class="${o.text === String(m.key_action || '').trim() ? 'on' : ''}" data-i="${i}">${esc(o.text)}</button>`).join('')}</div>` : `<p class="hint">${T.gKeyNoNote}</p>`}
      ${ta('key_action', m.key_action, T.keyActionPh, 2)}
      <div class="row2" style="margin-top:8px">${inp('key_amount', m.key_amount, T.keyAmount)}${inp('key_when', m.key_when, T.keyWhen)}</div>${dk0 && kmEdit ? kmBack() : ''}`, '', 'gkey') : ''}
    ${gm ? card(`<div class="ct">${T.gStepsTitle} ${tag(0)}</div><p class="hint">${T.gStepsHint}</p>
      <div class="steps">${[0, 1, 2].map((i) => `<div class="stp"><b aria-hidden="true">${i + 1}</b>${inp(`steps.${i}.text`, m.steps[i].text, T.gStepPh(i + 1))}</div>`).join('')}</div>`) : ''}
    ${base && dk0 && !kmEdit && filled(m.key_action) ? kmShow('key', `${T.keyActionToday} ${helpBtn('key_action')}`) : base ? card(`<div class="ct">${T.keyActionToday} ${tag(1)} ${helpBtn('key_action')}</div><p class="hint">${T.keyActionHint}</p>
      ${filled(kw.text) && String(m.key_action || '').trim() === String(kw.text).trim() ? `<p class="kw-src">${T.keyFromWeek}${filled(kw.where) && !(dk0 && dk0.night) ? ` · ${T.wkWhere}: ${esc(kw.where)}` : ''}</p>` : ''}
      ${ta('key_action', m.key_action, T.keyActionPh, 2)}
      <div class="row2" style="margin-top:8px">${inp('key_amount', m.key_amount, T.keyAmount)}${inp('key_when', m.key_when, T.keyWhen)}</div>${dk0 && kmEdit ? kmBack() : ''}`, '', 'key') : ''}
    ${base ? card(`<div class="ct">${T.stepsTitle} ${tag(0)} ${helpBtn('steps')}</div><p class="hint">${T.stepsHint}</p>
      <div class="steps">${[0, 1, 2].map((i) => `<div class="stp"><b aria-hidden="true">${i + 1}</b>${inp(`steps.${i}.text`, m.steps[i].text, T.stepPh(i + 1))}</div>`).join('')}</div>`) : ''}
    ${card(`<div class="ct"><span id="bmd">${hb(T.mayDerail, m.being)}</span> ${tag(1)} ${helpBtn('may_derail')}</div><p class="hint">${T.mayDerailHint}</p>${ta('may_derail', m.may_derail, T.mayDerailPh, 2)}`, '', 'derail')}
    ${card(`<div class="ct">${T.recover} ${tag(1)}</div><p class="hint">${T.recoverHint}</p>${ta('recover', m.recover, T.writeHere, 2)}
      ${helpsBank(day)}`, '', 'recover')}
    <details class="card ubox"${filled(m.unload) ? ' open' : ''}><summary><span>${esc(T.km.ubTitle)}</span><span class="tag o">${esc(T.km.ubTag)}</span></summary>
      <p class="hint">${esc(T.km.ubText)}</p>${ta('unload', m.unload, T.km.ubPh, 7).replace('<textarea ', '<textarea class="autog ub" ')}</details>
    ${card(`<div class="ct"><img class="ct-ico" src="img/icons/journey.png" width="34" height="34" alt="" aria-hidden="true">${T.convTitle} ${tag(0)} ${helpBtn('future_talk')}</div>
      <p class="q">${T.convPickQ}</p>${seg('voice', m.voice || 'future', Object.entries(T.convPick))}
      <p class="guide" id="cg">${m.voice === 'god' ? T.convGuideGod : T.convGuideFuture}</p>
      <p class="q" id="cf">${m.voice === 'god' ? T.convFieldGod : T.convFieldFuture}</p><p class="hint">${T.convHint} ${T.convNoteHint}</p>
      ${ta('win_belief', m.win_belief, T.writeHere, 5)}`, 'conv')}
    ${card(`<div class="ct">${T.closePlanQ} ${tag(1)}</div><p class="hint">${T.closePlanHint}</p>${timeSel('close_plan', m.close_plan, T.closePlanQ)}`, '', 'closeplan')}
    <p class="err" id="er" role="alert" hidden></p>
    ${fbSlot('st10')}<button class="btn" id="done">${m.opened_at ? T.saveBase : T.openedDay}</button>
    <a class="btn2" href="#/refine/open">${T.howToRefine}</a>`, isToday ? 'today' : '');
    wire();
  };
  const save = (x) => api.saveDay(day, { being: x.being, sub_beings: x.sub_beings, key_action: x.key_action, key_amount: x.key_amount, key_when: x.key_when, steps: x.steps.some((st) => filled(st.text)) ? x.steps : [], being_sign: x.being_sign, why_today: x.why_today, where_needed: x.where_needed, may_derail: x.may_derail, recover: x.recover, win_belief: x.win_belief, close_plan: x.close_plan, voice: x.voice || 'future', unload: filled(x.unload) ? x.unload : null });
  const wire = () => {
    const flushNow = bindForm(m, save);
    const beingInput = $('[data-k="being"]');
    beingInput?.addEventListener('input', () => { $('#bm').innerHTML = hb(T.beingMeaning, m.being); $('#bw').innerHTML = hb(T.whyTodayQ, m.being); $('#bwh').innerHTML = hb(T.whereNeeded, m.being); $('#bmd').innerHTML = hb(T.mayDerail, m.being); $$('#bmain button').forEach((b) => { b.classList.toggle('on', b.dataset.b === m.being); b.setAttribute('aria-pressed', b.dataset.b === m.being); }); });
    $('#bmain')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; flushNow(); m.being = b.dataset.b; openMain = false; save(m); draw(); $('[data-req="sub"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    $('#chg')?.addEventListener('click', () => { flushNow(); openMain = true; draw(); $('[data-req="being"]')?.scrollIntoView({ block: 'center' }); });
    $('#subtog').addEventListener('click', () => { flushNow(); openSub = !openSub; draw(); $('#subtog')?.focus({ preventScroll: true }); });
    $('#bsub')?.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; flushNow();
      const v = b.dataset.b; const at = m.sub_beings.indexOf(v);
      if (at >= 0) m.sub_beings[at] = '';
      else { const free = m.sub_beings.findIndex((x) => !filled(x)); if (free < 0) return toast(T.subBeingsFull); m.sub_beings[free] = v; }
      const y = window.scrollY, ry = root.scrollTop; save(m); draw(); window.scrollTo(0, y); root.scrollTop = ry;
    });
    $('#lastsub')?.addEventListener('click', () => { m.sub_beings = [...pd.sub_beings]; save(m); draw(); });
    if (tgK && $('[data-km="tg"]')) kmWire('tg', tgK, (nk) => { // בחירת היעד של היום: נשמר ב-key_m.tg, היעד השבועי לא משתנה
      dtg = nk.v; const cur = { ...dk0, tg: dtg };
      if (m.opened_at || D.days[day].opened_at) api.saveDay(day, { key_m: { ...cur, c: 1 } });
      if (dk0.t === 'count') m.key_amount = mmSum(cur); else m.key_when = mmSum(cur);
      save(m); const li = $('.km-line i'); if (li) li.textContent = mmSum(cur);
    });
    $('#kmedit')?.addEventListener('click', () => { flushNow(); kmEdit = true; draw(); $('[data-k="key_action"]')?.focus({ preventScroll: true }); });
    $('#kmback')?.addEventListener('click', () => { flushNow(); kmEdit = false; if (filled(kw.text)) { m.key_action = kw.text; m.key_amount = dk0.t === 'count' ? mmSum(dk0) : ''; m.key_when = dk0.t === 'time' ? mmSum(dk0) : ''; save(m); } draw(); });
    if (nightK) {
      kmWire('night', nightK, (nk) => { const st = kmDerive(nk); api.saveDay(pday, { key_m: nk, key_status: st.s, key_of: st.of }); });
      $('[data-n="refl"]')?.addEventListener('input', (e) => api.saveDay(pday, { key_reflect: e.target.value }));
    }
    $('#gkopts')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; flushNow(); const o = gOpts[+b.dataset.i]; if (!o) return;
      m.key_action = o.text; m.key_amount = o.amount; m.key_when = o.when; save(m); draw(); $('[data-req="gkey"]')?.scrollIntoView({ block: 'center' }); });
    $('[data-seg="voice"]').addEventListener('pick', (e) => { const g = e.detail === 'god'; $('#cg').textContent = g ? T.convGuideGod : T.convGuideFuture; $('#cf').textContent = g ? T.convFieldGod : T.convFieldFuture; });
    $('#done').addEventListener('click', () => {
      flushNow();
      const miss = openMissing(m);
      if (miss.length) { const er = $('#er'); er.textContent = T.missingRequired + ' ' + miss.map((k) => T.reqNames[k]).join(', '); er.hidden = false; return markMissing(miss); }
      const first = !D.days[day].opened_at;
      api.saveDay(day, { opened_at: D.days[day].opened_at || new Date().toISOString(), ...(dk0 && !kmReported(D.days[day].key_m) ? { key_m: { ...dk0, ...(dtg != null ? { tg: dtg, c: 1 } : {}) } } : {}) }); // צילום המדד של היום. עד הדיווח הוא מתעדכן מהמדד החי של השבוע, חוץ מהיעד היומי שבחרה
      // הוויה שכתבה בעצמה נשמרת אצלה, כדי שתופיע ככפתור בפעם הבאה
      const own = [m.being, ...m.sub_beings].filter((b) => filled(b) && !T.beingsAll.includes(b.trim())).map((b) => b.trim());
      const bs = [...new Set([...own, ...(P().beings || [])])].slice(0, 12);
      if (JSON.stringify(bs) !== JSON.stringify(P().beings || [])) api.saveProfile({ beings: bs });
      go(first ? '#/note/' + day : '#/today');
    });
  };
  draw();
}

// ===== סגירת יום =====
function renderClose(day) {
  const d = D.days[day] || {};
  if (!d.closed_at && !canStillClose(day)) { toast(T.closeTooLate); return go('#/today'); }
  if (!d.opened_at) {
    if (openMissing(d).length) { toast(T.openFirst); return go('#/open/' + day); }
    api.saveDay(day, { opened_at: new Date().toISOString() }); // מילאה את כל הפתיחה ולא לחצה ״פתחתי״ - נחשב פתוח
  }
  if (!d.closed_at && (!d.close_started_at || Date.now() - Date.parse(d.close_started_at) > 3 * 3600e3)) api.saveDay(day, { close_started_at: new Date().toISOString() }); // מודדים מהכניסה הראשונה בישיבה
  // רגע שנכתב ״במהלך היום״ על משהו שהוציא אותה מגיע לכאן כבלוק מוכן (שושי 1.12). פעם אחת לכל רשומה
  if (!d.closed_at) {
    const fresh = durOf(d).filter((e) => e.k === 'out' && !e.used && [e.sit, e.inner, e.thought].some(filled));
    if (fresh.length) {
      const deep = { ...(d.deep || {}) }; const outs = [...extraOuts(d)]; const patch = {};
      fresh.forEach((e, i) => {
        if (!i && ![d.out_situation, d.out_inner, d.out_thought].some(filled)) { patch.out_situation = e.sit || ''; patch.out_inner = e.inner || ''; patch.out_thought = e.thought || ''; deep.out0_from = e.at; }
        else outs.push({ sit: e.sit || '', inner: e.inner || '', thought: e.thought || '', help: '', from: e.at });
      });
      deep.outs = outs; deep.during = durOf(d).map((e) => (fresh.includes(e) ? { ...e, used: true } : e));
      api.saveDay(day, { ...patch, deep });
      return renderClose(day);
    }
  }
  const subs = (d.sub_beings || []).map((s) => s || '');
  const m = { sub_presence: [], ...d, deep: JSON.parse(JSON.stringify(d.deep || {})), steps: (d.steps || []).map((x) => ({ ...x })) };
  m.deep.outs = extraOuts(m);
  const outQs = (k, from) => `${from ? `<p class="kw-src">${esc(T.outFromDuring(hhmm(from)))}</p>` : ''}
      <p class="q">${T.out3SitQ}</p><p class="hint">${T.out3SitHint}</p>${ta(k[0], k[0].startsWith('deep.') ? m.deep.outs[+k[0].split('.')[2]].sit : m.out_situation, T.out3SitPh, 2)}
      <p class="q">${T.out3InnerQ}</p><p class="hint">${T.out3InnerHint}</p>${ta(k[1], k[1].startsWith('deep.') ? m.deep.outs[+k[1].split('.')[2]].inner : m.out_inner, T.outInnerPh, 2)}
      <p class="q">${T.out3ThoughtQ}</p><p class="hint">${T.out3ThoughtHint}</p>${ta(k[2], k[2].startsWith('deep.') ? m.deep.outs[+k[2].split('.')[2]].thought : m.out_thought, T.outThoughtPh, 2)}
      <p class="q">${T.out2BackQ} ${tag(0)}</p>${ta(k[3], k[3].startsWith('deep.') ? m.deep.outs[+k[3].split('.')[2]].help : m.back_help, T.backHelpPh, 2)}`;
  const nOut = 1 + m.deep.outs.length;
  const outsHtml = `<div class="outblk">${nOut > 1 ? `<p class="blkh">${T.outMoment(1)}</p>` : ''}${outQs(['out_situation', 'out_inner', 'out_thought', 'back_help'], m.deep.out0_from)}</div>
      ${m.deep.outs.map((b, i) => `<div class="outblk" data-blk="${i}"><p class="blkh">${T.outMoment(i + 2)}</p>${outQs(['sit', 'inner', 'thought', 'help'].map((f) => `deep.outs.${i}.${f}`), b.from)}
        <button type="button" class="more rmblk" data-rmblk="${i}">${T.outRemoveBtn}</button></div>`).join('')}
      <button type="button" class="btn2 addout" id="addout">${T.outAddBtn}</button>`;
  m.sub_presence = [0, 1, 2, 3].map((i) => (d.sub_presence || [])[i] ?? null);
  const steps = m.steps.map((x, i) => [x, i]).filter(([x]) => filled(x.text));
  const deepCount = Object.values(m.deep).filter(filled).length;
  const full = fullMode(); // ההתבוננות העמוקה ושאלות הפעולה רק ביומן המלא (שושי 12.11)
  const act = full || goalsMode(); // בשלב פתק המטרות: סימון הפעולה הכי חשובה, בלי ההתבוננות העמוקה (30.11)
  const gm = !full && goalsMode();
  const dkc = act && filled(d.key_action) ? dayKey(day) : null; // פעולת מפתח מדידה (6.12): גלגלת במקום ״עשיתי / חלקית / לא״
  const kmk = dkc || null; // dayKey כבר מחזיר את הדיווח אם קיים
  shell(`${hd(dayLabel(day) + ' · ' + T.closeDayLabel, T.goodEvening(firstName()), 'close')}
    ${card(`<div class="ct">${T.helloQ} ${tag(1)}</div><p class="hint">${T.helloHint}</p>${duringView(d)}${ta('day_how', m.day_how, T.writeHere, 2)}`, '', 'hello')}
    ${card(`<div class="ct">${hb(T.presenceQ2, d.being)} ${tag(1)} ${helpBtn('presence')}</div>${scale('presence', m.presence, T.presenceQ2(d.being))}`, '', 'presence')}
    ${subs.some(Boolean) ? card(`<div class="ct">${T.subPresenceQ2} ${tag(1)}</div>
      ${subs.map((s, i) => s ? `<div class="rt"><span>${esc(s)}</span>${scale('sub_presence.' + i, m.sub_presence[i], s)}</div>` : '').join('')}`, '', 'subp') : ''}
    ${card(`<div class="ct">${hb(T.foundQ, d.being)} ${tag(1)}</div>${ta('being_found', m.being_found, T.foundPh, 2)}`, '', 'found')}
    ${card(`<div class="ct"><span><img class="ct-ico" src="img/icons/reflect.png" width="34" height="34" alt="" aria-hidden="true">${T.out2Title}</span> ${tag(1)} ${helpBtn('out')}</div>
      <p class="hint">${T.outIntro}</p>
      ${outsHtml}`, 'outc', 'out')}
    ${filled(d.being_sign) ? card(`<div class="ct">${hb(T.signCloseQ2, d.being)} ${tag(1)}</div><p class="it">${esc(d.being_sign)}</p>
      <p class="q">${T.signMarkQ}</p>${seg('sign_status', m.sign_status, Object.entries(T.signStatus2))}`, '', 'signc') : ''}
    ${filled(d.win_belief) ? card(`<div class="ct"><span><img class="ct-ico" src="img/icons/journey.png" width="34" height="34" alt="" aria-hidden="true">${d.voice === 'god' ? T.wordsTitleGod : T.wordsTitleFuture}</span> ${tag(0)}</div>
      <p class="wq">${qt(esc(String(d.win_belief).trim()))}</p>
      <p class="q">${T.wordsQ}</p>${seg('deep.words', m.deep.words, Object.entries(T.wordsRate)).replace('class="seg"', 'class="seg vert"')}`, '', 'words') : ''}
    ${act && (filled(d.key_action) || steps.length) ? `<p class="sech">${gm ? T.gActTitle : T.actTitle}</p>` : ''}
    ${act && filled(d.key_action) ? card(`<div class="ct">${gm ? T.gActKeyTitle : T.actKeyTitle} ${tag(dkc && (!dkc.on || dkc.night) ? 0 : 1)}</div>
      ${dkc ? `<p class="km-line"><b>${esc(d.key_action)}</b>${dkc.on ? ` · <i>${esc(mmSum(dkc))}</i>` : ''}</p>
      ${dkc.night ? `<p class="hint">${esc(T.km.closeNight)}</p>`
        : `${!dkc.on ? `<p class="hint">${esc(T.km.closeOff)}</p>` : ''}<p class="q">${esc(dkc.t === 'time' ? T.km.closeQTime : T.km.closeQCount(dkc.u || ''))}</p>${kmWheel('day', kmk, T.km.closeQ)}
      <p class="q">${T.actKeyReflectQ} ${tag(0)}</p>${ta('key_reflect', m.key_reflect, T.writeHere, 2)}`}`
      : `<p class="it">${esc([d.key_action, d.key_amount].filter(Boolean).join(' · '))}</p>
      <p class="q">${T.actKeyMark}</p>${seg('key_status', m.key_status, Object.entries(T.actKeyStatus))}
      <div id="kof"${m.key_status === 'partial' ? '' : ' hidden'}><p class="q">${T.actKeyOfQ}</p>${inp('key_of', m.key_of, T.keyOfPh)}</div>
      <p class="q">${T.actKeyReflectQ} ${tag(0)}</p>${ta('key_reflect', m.key_reflect, T.writeHere, 2)}`}`, '', 'keys') : ''}
    ${act && steps.length ? card(`<div class="ct">${gm ? T.gActStepsQ : T.actStepsQ} ${tag(0)}</div>
      ${steps.map(([x, i]) => `<p class="q">${esc(x.text)}</p>${seg(`steps.${i}.status`, x.status, Object.entries(T.actStepStatus))}`).join('')}
      <p class="q">${gm ? T.gStepsReflectQ : T.stepsReflectQ}</p>${ta('steps_reflect', m.steps_reflect, T.writeHere, 2)}`) : ''}
    ${full ? `<details class="card deepbox"${T.deep2.some((g) => g.qs.some(([k]) => filled(m.deep[k]))) ? ' open' : ''}><summary><span><img class="ct-ico" src="img/icons/channels.png" width="34" height="34" alt="" aria-hidden="true">${T.deep2Btn}<small class="dsub">${T.deep2BtnSub}</small></span></summary>
      <p class="hint">${T.deep2Intro} ${helpBtn('deep')}</p>
      ${T.deep2.map((g, gi) => { const has = g.qs.some(([k]) => filled(m.deep[k])); const lw = c2() && !c3() && gi >= 2 && gi <= 5 && !has && !wkOpen(14 + gi) ? 14 + gi : 0; // מחזור 2 (שלב 4): ערוץ שעוד לא נלמד - רק ״הרחבה בשבוע N״
        if (lw) return `${g.before ? `<p class="q dhead">${g.before}</p>` : ''}<div class="card c5lk"><b>${esc(g.h)}</b><small>${esc(fmt(T.c5.deepLater, { n: lw }))}</small></div>`;
        return `${g.before ? `<p class="q dhead">${g.before}</p>` : ''}<details class="card chcard"${has ? ' open' : ''}><summary>${esc(g.h)}</summary>
        ${g.sub ? `<p class="hint">${esc(g.sub)}</p>` : ''}
        ${g.qs.map(([k, q, h]) => `${q && k !== 'g0' ? `<p class="q">${esc(q)}</p>` : ''}${h ? `<p class="hint">${esc(h)}</p>` : ''}${ta('deep.' + k, m.deep[k], T.writeHere, 2)}`).join('')}</details>`; }).join('')}
    </details>` : ''}
    ${card(`<div class="ct">${T.futTitle} ${tag(0)}</div><p class="q">${act ? T.futQ : T.futQBeing}</p><p class="hint">${T.futHint}</p>${ta('deep.future', m.deep.future, T.writeHere, 2)}`, '', 'futc')}
    <p class="sech">${T.thanksHead}</p>
    ${card(`<div class="ct">${T.thanksQ2} ${tag(0)}</div><p class="hint">${T.thanksHint2}</p>${ta('thanks', m.thanks, T.writeHere, 2)}`)}
    ${card(`<div class="ct">${T.openTomorrowQ2} ${tag(1)}</div>${timeSel('open_tomorrow', m.open_tomorrow, T.openTomorrowQ2)}`, '', 'tomorrow')}
    <p class="sech">${T.giftsTitle} ${tag(0)}</p>
    ${card(`<p class="hint">${T.giftsHint}</p>
      <p class="q">${T.hugQ} ${helpBtn('hug_find')}</p>${ta('hug_find', m.hug_find, T.writeHere, 2)}
      <p class="q">${T.strengthQ} ${helpBtn('strength_find')}</p>${ta('strength_find', m.strength_find, T.writeHere, 2)}`)}
    <p class="err" id="er" role="alert" hidden></p>
    ${fbSlot('st11')}<button class="btn" id="done">${d.closed_at ? T.saveBase : T.closedDay}</button>
    <a class="btn2" href="#/refine/close">${T.howToRefineClose}</a>`, day === today() ? 'today' : '');
  const save = (x) => api.saveDay(day, { presence: x.presence, sub_presence: x.sub_presence, key_status: x.key_status, key_of: x.key_of, key_reflect: x.key_reflect, steps: x.steps, steps_reflect: x.steps_reflect, ...(x.key_m ? { key_m: x.key_m } : {}), day_how: x.day_how, sign_status: x.sign_status || null, insight: x.insight, gap_moment: x.gap_moment, out_situation: x.out_situation, out_inner: x.out_inner, out_thought: x.out_thought, back_help: x.back_help, thanks: x.thanks, extra_close: x.extra_close, open_tomorrow: x.open_tomorrow, deep: x.deep, being_found: x.being_found, hug_find: x.hug_find, strength_find: x.strength_find });
  const flushNow = bindForm(m, save);
  $('[data-seg="key_status"]')?.addEventListener('pick', (e) => { const k = $('#kof'); if (k) k.hidden = e.detail !== 'partial'; }); // ״כמה מתוך״ רק אחרי ״חלקית״
  if (dkc && !dkc.night) kmWire('day', kmk, (nk) => { const st = kmDerive(nk); m.key_m = nk; m.key_status = st.s; m.key_of = st.of; api.saveDay(day, { key_m: nk, key_status: st.s, key_of: st.of }); $('[data-req="keys"]')?.classList.remove('miss'); });
  // עוד רגע להתבונן עליו: בלוק חדש, בלי הגבלה (שושי 1.12)
  const redrawClose = (focusSel) => { const y = window.scrollY; renderClose(day); window.scrollTo(0, y); if (focusSel) $(focusSel)?.focus({ preventScroll: true }); };
  $('#addout').addEventListener('click', () => { flushNow(); m.deep.outs = [...m.deep.outs, { sit: '', inner: '', thought: '', help: '' }]; save(m); redrawClose(`[data-k="deep.outs.${m.deep.outs.length - 1}.sit"]`); });
  $$('[data-rmblk]').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.rmblk; const bl = m.deep.outs[i];
    if (outFilled(bl) && !confirm(T.duringDelConfirm)) return; flushNow(); m.deep.outs = m.deep.outs.filter((_, j) => j !== i); save(m); redrawClose(); }));
  $('#done').addEventListener('click', () => {
    flushNow();
    const miss = [];
    if (!filled(m.day_how)) miss.push('hello');
    if (m.presence == null) miss.push('presence');
    if (subs.some((s, i) => s && m.sub_presence[i] == null)) miss.push('subp');
    if (act && filled(d.key_action) && (dkc ? dkc.on && !dkc.night && !kmReported(m.key_m) : !m.key_status)) miss.push('keys');
    if (!filled(m.being_found)) miss.push('found');
    if (m.presence !== 5 && !(filled(m.out_situation) && filled(m.out_inner) && filled(m.out_thought))) miss.push('out');
    if (filled(d.being_sign) && !m.sign_status) miss.push('signc');
    if (!filled(m.open_tomorrow)) miss.push('tomorrow');
    if (miss.length) { const er = $('#er'); er.textContent = T.missingRequired + ' ' + miss.map((k) => T.reqNames[k]).join(', '); er.hidden = false; return markMissing(miss); }
    const first = !D.days[day].closed_at;
    if (m.deep.outs.some((b) => !outFilled(b))) { m.deep.outs = m.deep.outs.filter(outFilled); save(m); } // רגע ריק שנפתח ולא מולא לא נשמר
    api.saveDay(day, { closed_at: D.days[day].closed_at || new Date().toISOString() });
    celebrate('close', T.dayClosedToast);
    go(first && (filled(m.hug_find) || filled(m.strength_find)) ? '#/sticker/' + day : '#/today');
  });
}

// ===== בחירת צבע רקע לפתקים. נשמר במכשיר =====
const BGS = [['cream', 'קרם', '#F2EEE3'], ['pink', 'ורוד', '#DF1767'], ['navy', 'כחול', '#0D122C'], ['plum', 'סגול', '#A62F7D']];
const getBg = (k, def) => { try { return localStorage.getItem('ls-bg-' + k) || def; } catch { return def; } };
const setBg = (k, v) => { try { localStorage.setItem('ls-bg-' + k, v); } catch {} };
const bgPicker = (cur) => `<div class="bgs" role="radiogroup" aria-label="${T.bgPick}"><span>${T.bgPick}</span>${BGS.map(([v, l, c]) => `<button type="button" role="radio" aria-checked="${v === cur}" class="${v === cur ? 'on' : ''}" data-bg="${v}" style="--c:${c}"><i aria-hidden="true"></i><b>${(T.bgNames || {})[v] || l}</b></button>`).join('')}</div>`;
function wireBg(k, onPick) {
  $('.bgs').addEventListener('click', async (e) => { const b = e.target.closest('[data-bg]'); if (!b) return; setBg(k, b.dataset.bg);
    $$('.bgs [data-bg]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); await onPick(b.dataset.bg); });
}

// ===== פתק בוקר =====
async function renderNote(day) {
  const d = D.days[day]; if (!d || !d.opened_at) return go('#/today');
  let full = false, wall = false, insp = false, bg = getBg('note', 'cream');
  shell(`${hd(T.noteSub, T.noteTitle, 'open')}${helpRow('morning_note')}
    <div class="seg${filled(d.win_belief) ? ' four' : ''}" role="radiogroup" id="kind"><button type="button" class="on" role="radio" aria-checked="true" data-v="0">${T.noteShort}</button><button type="button" role="radio" aria-checked="false" data-v="1">${T.noteFull}</button>${filled(d.win_belief) ? `<button type="button" role="radio" aria-checked="false" data-v="3">${T.noteMorning}</button><button type="button" role="radio" aria-checked="false" data-v="2">${T.noteWall}</button>` : ''}</div>
    <p class="hint" id="wh" hidden>${T.wallpaperHint}</p>
    ${bgPicker(bg)}
    <div class="preview" id="pv" aria-live="polite"></div>
    <button class="btn" id="save">${T.saveImage}</button>
    <button class="btn2" id="share">${T.shareImage}</button>
    <a class="btn2" href="#/today">${T.backToday}</a>`, 'today');
  let cv;
  const draw = async () => { cv = insp ? await quoteCard(d.win_belief, { kind: 'morning', label: T.morningLabel, name: firstName(), dateLabel: hebShort(day), bg }) : wall ? await wallpaper(d.win_belief, { head: d.voice === 'god' ? T.wallHeadGod : T.wallHeadFuture, bg }) : await morningNote({ ...d, hasBase: fullMode(), keyLabel: goalsMode() ? T.gKeyLabel : '' }, { full, dateLabel: hebShort(day), bg }); const pv = $('#pv'); if (!pv) return; pv.innerHTML = ''; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', T.noteTitle); pv.appendChild(cv); };
  await draw();
  wireBg('note', async (v) => { bg = v; await draw(); });
  $('#kind').addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; full = b.dataset.v === '1'; wall = b.dataset.v === '2'; insp = b.dataset.v === '3'; $('#wh').hidden = !wall; $$('#kind button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); await draw(); });
  const fname = () => `${wall ? T.fnWall : insp ? T.fnInsp : T.fnNote}-${day}.png`;
  $('#save').addEventListener('click', async () => { if ((await saveCanvas(cv, fname())) !== 'cancel') toast(T.saved); });
  $('#share').addEventListener('click', () => saveCanvas(cv, fname(), true));
}

// ===== סטיקר תובנה =====
async function renderGifts(day) {
  const d = D.days[day];
  const has = { both: filled(d.hug_find) && filled(d.strength_find), hug: filled(d.hug_find), str: filled(d.strength_find) };
  const opts = [['both', T.giftBoth], ['hug', T.giftHugOnly], ['str', T.giftStrOnly]].filter(([k]) => has[k]);
  let which = opts[0][0], withName = true, bg = getBg('sticker', 'navy');
  const fc = fromColl();
  shell(`${hd(T.giftsNoteSub, T.giftsNoteTitle, 'reflect')}
    ${opts.length > 1 ? `<div class="seg" id="gk" role="radiogroup" aria-label="${T.giftsNoteTitle}">${opts.map(([v, l], i) => `<button type="button" role="radio" aria-checked="${!i}" class="${i ? '' : 'on'}" data-v="${v}">${l}</button>`).join('')}</div>` : ''}
    <div class="seg" id="nm" role="radiogroup" aria-label="${T.nameOnNote}"><button type="button" role="radio" aria-checked="true" class="on" data-v="1">${T.withName}</button><button type="button" role="radio" aria-checked="false" data-v="0">${T.noName}</button></div>
    ${bgPicker(bg)}
    <div class="preview" id="pv"></div>
    <button class="btn" id="save">${T.saveImage}</button>
    <button class="btn2" id="share">${T.shareImageGroup}</button>
    ${backFromSticker(fc)}`, fc ? 'collection' : 'today');
  let cv;
  const o = () => ({ name: withName ? firstName() : '', dateLabel: hebShort(day), bg });
  const draw = async () => {
    cv = which === 'both' ? await giftNote([[T.giftHugHead, d.hug_find], [T.giftStrHead, d.strength_find]], { label: T.giftsNoteTitle, ...o() })
      : await quoteCard(which === 'hug' ? d.hug_find : d.strength_find, { kind: 'insight', label: T.giftsNoteTitle, head: which === 'hug' ? T.giftHugHead : T.giftStrHead, ...o() });
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', T.giftsNoteTitle); const pv = $('#pv'); if (!pv) return; pv.innerHTML = ''; pv.appendChild(cv);
  };
  await draw();
  if (!d.sticker) api.saveDay(day, { sticker: true });
  wireBg('sticker', async (v) => { bg = v; await draw(); });
  const pick = (id, f) => $(id)?.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; f(b.dataset.v); $$(id + ' button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); await draw(); });
  pick('#gk', (v) => { which = v; });
  pick('#nm', (v) => { withName = v === '1'; });
  $('#save').addEventListener('click', async () => { if ((await saveCanvas(cv, `${T.fnGifts}-${day}.png`)) !== 'cancel') toast(T.saved); });
  $('#share').addEventListener('click', () => saveCanvas(cv, `${T.fnGifts}-${day}.png`, true));
}

// מסך הסטיקר כשמגיעים אליו מהאוסף: חזרה לאוסף, לאותו פילטר (שושי 1.12)
const fromColl = () => { const q = (location.hash.split('?')[1] || '').match(/^c=(\w+)/); return q ? (T.collectionFilters[q[1]] ? q[1] : 'all') : null; };
const backFromSticker = (fc) => (fc ? `<a class="btn2" href="#/collection/${fc}">${T.backToCollection}</a>` : `<a class="btn2" href="#/today">${T.backToday}</a>`);
async function renderSticker(day) {
  const d0 = D.days[day]; if (d0 && (filled(d0.hug_find) || filled(d0.strength_find))) return renderGifts(day);
  const d = D.days[day]; if (!d || !filled(d.insight)) return go('#/today');
  let withName = true, bg = getBg('sticker', 'navy');
  const fc = fromColl();
  shell(`${hd(T.stickerSub, T.stickerTitle, 'reflect')}${helpRow('sticker')}
    <div class="seg" id="nm" role="radiogroup" aria-label="${T.stickerNameLabel}"><button type="button" role="radio" aria-checked="true" class="on" data-v="1">${T.withName}</button><button type="button" role="radio" aria-checked="false" data-v="0">${T.noName}</button></div>
    ${bgPicker(bg)}
    <div class="preview" id="pv"></div>
    <button class="btn" id="save">${T.saveImage}</button>
    <button class="btn2" id="share">${T.shareImageGroup}</button>
    <p class="hint" style="text-align:center">${T.stickerSaved}</p>
    ${backFromSticker(fc)}`, fc ? 'collection' : 'today');
  let cv;
  const draw = async () => { cv = await sticker(d.insight, { name: withName ? firstName() : '', dateLabel: hebShort(day), bg }); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', d.insight); const pv = $('#pv'); if (!pv) return; pv.innerHTML = ''; pv.appendChild(cv); };
  await draw();
  if (!d.sticker) api.saveDay(day, { sticker: true });
  wireBg('sticker', async (v) => { bg = v; await draw(); });
  $('#nm').addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; withName = b.dataset.v === '1'; $$('#nm button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); await draw(); });
  $('#save').addEventListener('click', async () => { if ((await saveCanvas(cv, `${T.fnInsight}-${day}.png`)) !== 'cancel') toast(T.saved); });
  $('#share').addEventListener('click', () => saveCanvas(cv, `${T.fnInsight}-${day}.png`, true));
}

// ===== שבוע =====
// שבוע לפי ?YYYY-MM-DD בכתובת, אחרת השבוע הנוכחי
const wsFromHash = () => { const q = (location.hash.split('?')[1] || ''); return /^\d{4}-\d\d-\d\d$/.test(q) ? q : weekStart(today()); };
const noteItems = (w) => {
  const out = [];
  if (filled(w.result)) out.push({ id: 'r', kind: 'result', text: w.result });
  const kw = w.key_week || {};
  if (filled(kw.text)) { const mm = measureOf(w); const ds = mm && Array.isArray(mm.days) && mm.days.length && mm.days.length < 7 ? mm.days.map((i) => T.days[i]).join(' ') : '';
    out.push({ id: 'k', kind: 'key', text: kw.text, chips: (mm ? [mmSum(mm), ds, mm.night ? '' : kw.where] : [kw.amount, kw.when, kw.where]).filter(filled), more: mm && mm.night ? '' : kw.more }); }
  (w.habits || []).forEach((h, i) => { if (filled(h.text)) out.push({ id: 'h' + i, kind: 'habit', sup: !!h.sup, text: h.text, chips: [h.amount, h.freq && h.freq + ' ' + T.times, h.days, h.where].filter(filled) }); });
  (w.onetime || []).forEach((h, i) => { if (filled(h.text)) out.push({ id: 'o' + i, kind: 'once', text: h.text, day: h.day }); });
  String(w.beings || '').split(/[,،·\n/]/).map((s) => s.trim()).filter(Boolean).forEach((b, i) => out.push({ id: 'b' + i, kind: 'being', text: b }));
  if (filled(w.win_belief)) out.push({ id: 'wb', kind: 'belief', text: w.win_belief });
  return out;
};

// פתק המטרות המעוצב (שושי 21.11): כותרת עם השם והתאריך, כל חלק בצבע משלו. במצב תחקיר: סימון ליד כל דבר
function goalNote(w, ws, debrief = null) {
  const items = noteItems(w);
  const mark = (it) => {
    if (!debrief) return '';
    // התוצאה של השבוע נבדקת בשאלה ״כמה התקדמתי להישג השבועי״ שמתחת לפתק (שושי 21.11)
    if (it.kind === 'result') return '';
    const opts = it.kind === 'being' ? T.chkBeing : it.kind === 'belief' ? T.chkBelief : chkOpts(); // בשלב פתק המטרות גם ״כבר לא היה רלוונטי״ (שיעור 13)
    return `${it.kind === 'belief' ? `<p class="gn-ask">${T.chkBeliefQ}</p>` : ''}${seg('checks.' + it.id, (debrief.checks || {})[it.id], Object.entries(opts))}`;
  };
  const by = (k) => items.filter((it) => it.kind === k);
  const sec = (cls, label, inner) => inner ? `<div class="gn-sec ${cls}"><span class="gn-lab">${label}</span>${inner}</div>` : '';
  const r = by('result')[0];
  const k = by('key')[0];
  const sups = by('habit').filter((it) => it.sup); // הרגלים תומכים (שלב פתק המטרות)
  return `<article class="gnote${debrief ? ' dbm' : ''}">
    <header class="gn-top"><small>${esc(T.gnFrom(shortDate(ws)))}</small><h2>${esc(T.gnTitle(firstName()))}</h2></header>
    ${sec('c-mag', T.gnResult, r ? `<p class="gn-big">${esc(r.text)}</p>${mark(r)}` : '')}
    ${sec('c-mag gn-keysec', goalsMode() ? T.km.gnSmall : T.gnKey, k ? `<div class="gn-it"><p class="gn-key">${esc(k.text)}</p>${k.chips.length ? `<div class="gn-chips">${k.chips.map((c) => `<i>${esc(c)}</i>`).join('')}</div>` : ''}${filled(k.more) ? `<p class="gn-more">${esc(k.more)}</p>` : ''}${mark(k)}</div>` : '')}
    ${sec('c-plum', k && !goalsMode() ? T.gnHelpHabits : goalsMode() || sups.length ? T.gnDirect : T.gnHabits, by('habit').filter((it) => k || !it.sup).map((it) => `<div class="gn-it"><p>${esc(it.text)}</p>${it.chips.length ? `<div class="gn-chips">${it.chips.map((c) => `<i>${esc(c)}</i>`).join('')}</div>` : ''}${mark(it)}</div>`).join(''))}
    ${k && !goalsMode() ? '' : sec('c-plum', T.gnSup, sups.map((it) => `<div class="gn-it"><p>${esc(it.text)}</p>${it.chips.length ? `<div class="gn-chips">${it.chips.map((c) => `<i>${esc(c)}</i>`).join('')}</div>` : ''}${mark(it)}</div>`).join(''))}
    ${sec('c-orange', k && !goalsMode() ? T.gnHelpOnce : T.gnOnce, by('once').map((it) => `<div class="gn-it"><p>${filled(it.day) ? `<i class="gn-day">${esc(it.day)}</i>` : ''}${esc(it.text)}</p>${mark(it)}</div>`).join(''))}
    ${sec('c-navy', T.gnBeings, debrief
      ? by('being').map((it) => `<div class="gn-it"><p class="gn-pill1">${esc(it.text)}</p>${mark(it)}</div>`).join('')
      : by('being').length ? `<div class="gn-pills">${by('being').map((it) => `<span>${esc(it.text)}</span>`).join('')}</div>` : '')}
    ${by('belief').length ? `<div class="gn-belief"><span class="gn-lab">${T.gnBelief}</span><p>${qt(esc(by('belief')[0].text))}</p>${mark(by('belief')[0])}</div>` : ''}
    ${debrief ? '' : `<p class="gn-foot">${T.gnFoot}</p>`}
  </article>`;
}

function renderWeek() {
  const ws = weekStart(today()); const w = D.weeks[ws] || {};
  const prevWs = addDays(ws, -7); const pw = D.weeks[prevWs];
  const nextWs = addDays(ws, 7); const nw = D.weeks[nextWs] || {};
  const dow = new Date().getDay();
  // סגירת השבוע הקודם: אם תרגלה בו (פתק או לפחות יום אחד) ועוד לא עשתה תחקיר.
  // שושי 30.11: גם מי שלא כתבה פתק בשבוע שעבר מגיעה לתחקיר שלו, ומי שכבר עשתה יכולה לחזור ולקרוא.
  const prevActive = !!(pw && pw.opened_at) || [0, 1, 2, 3, 4, 5, 6].some((i) => (D.days[addDays(prevWs, i)] || {}).opened_at);
  const prevOpen = prevActive && !(pw && pw.closed_at);
  const prevDone = !!(pw && pw.closed_at);
  let body = `${hd(T.weekNum(weekNumber(ws)), w.opened_at ? T.weekOpened : T.weekOpenTitle, 'week')}`;
  if (!hasBase()) body += `<div class="banner">${T.needBaseWeek} <a class="lnk" href="#/base">${T.baseGo}</a></div>`;
  if (prevOpen) body += `<div class="banner soft"><b>${T.prevWeekOpen}</b><a class="lnk" href="#/week/close?${prevWs}">${T.weekCloseTitle}</a></div>`;
  // הפתק לשבוע הבא, אם כבר נכתב אחרי התחקיר
  if (nw.opened_at) body += `<p class="q">${T.nextNoteTitle}</p>${goalNote(nw, nextWs)}<a class="btn2" href="#/week/open?${nextWs}">${T.editWeek}</a>`;
  if (w.opened_at) {
    if (nw.opened_at) body += `<p class="q">${T.thisNoteTitle}</p>`;
    body += goalNote(w, ws);
    body += w.closed_at
      ? `<div class="banner soft"><b>${T.weekClosed}</b></div>${nw.opened_at ? '' : `<a class="btn" href="#/week/open?${nextWs}">${T.nextNoteCta}</a>`}<a class="btn2" href="#/week/close?${ws}">${T.weekCloseTitle}</a>`
      : `${dow >= 4 ? `<a class="btn" href="#/week/close?${ws}">${T.weekCloseTitle}</a>` : `<p class="hint">${T.weekCloseWhen}</p><a class="btn2" href="#/week/close?${ws}">${T.weekCloseTitle}</a>`}`;
    body += `<a class="btn2" href="#/week/open?${ws}">${T.editWeek}</a>`;
  } else {
    body += `<p class="hint">${T.weekOpenWhen}</p><a class="btn" href="#/week/open">${T.weekNoteCta}</a>`;
  }
  // השבוע שלך במספרים: של השבוע הזה אם כבר פתחה בו יום, אחרת של השבוע שעבר (שושי 22.11)
  const mws = [ws, prevWs].find((k) => [0, 1, 2, 3, 4, 5, 6].some((i) => (D.days[addDays(k, i)] || {}).opened_at));
  if (mws) body += mirrorLink(mws);
  if (prevDone) body += `<a class="btn2" href="#/week/close?${prevWs}">${T.prevWeekClose}</a>`;
  if (WFB().length) body += `<a class="btn2" href="#/reflect">${T.fbNav}</a>`;
  shell(body, 'week');
}

function renderWeekOpen() {
  const ws = wsFromHash();
  const prev = D.weeks[addDays(ws, -7)] || {};
  const m = { habits: [], onetime: [], channels: {}, ...(D.weeks[ws] || {}) };
  // פתק חדש לא נכתב מדף ריק: ההרגלים וההוויות של השבוע שעבר, ואז מתאימות (שיעור 13)
  if (!m.opened_at && !m.habits.length && (prev.habits || []).some((h) => filled(h.text))) m.habits = prev.habits.filter((h) => filled(h.text)).map((h) => ({ ...h }));
  if (!m.opened_at && !filled(m.beings) && filled(prev.beings)) m.beings = prev.beings;
  if (!m.habits.length) m.habits = (F().plan_habits || []).filter((h) => filled(h.text)).map((h) => ({ ...h })).slice(0, 3);
  // פעולת המפתח של השבוע (שושי 30.11), רק ביומן המלא: מהפתק האחרון שהייתה בו, אחרת מהבסיס
  const full = fullMode();
  m.key_week = { ...(m.key_week || {}) };
  let kwSrc = '', swapOpen = false;
  if (full && !filled(m.key_week.text)) {
    const pk = Object.keys(D.weeks).filter((k) => k < ws && filled((D.weeks[k].key_week || {}).text)).sort().pop();
    if (pk) { const p = D.weeks[pk].key_week; m.key_week = { text: p.text, amount: p.amount || '', when: p.when || '', where: p.where || '', more: p.more || '', ...(p.measure ? { measure: JSON.parse(JSON.stringify(p.measure)) } : {}) }; kwSrc = 'prev'; }
    else if (filled(F().key_action_base)) { m.key_week = keyFromPlan(F().key_action_base); kwSrc = 'base'; }
  }
  // הפעולה עצמה לא חוזרת ברשימת ״מה יעזור לזה לקרות״
  if (full && !m.opened_at && filled(m.key_week.text)) m.habits = m.habits.filter((h) => String(h.text || '').trim() !== String(m.key_week.text).trim());
  // שלב פתק המטרות הכללי (שיעור 12): הרגלים מקדמים ישירים והרגלים תומכים בנפרד. התומכים נשמרים באותה רשימה עם sup
  const gm = !full && goalsMode();
  if (gm) { m.sup = m.habits.filter((h) => h.sup).map((h) => ({ ...h })); m.habits = m.habits.filter((h) => !h.sup); if (!m.sup.length) m.sup = [{}]; }
  if (!m.habits.length) m.habits = [{}];
  if (!m.onetime.length) m.onetime = [{}];
  if (c2()) m.c2n = wkMap('wnote', ws); // מחזור 2 (שלב 3): שאלת הזמן והאנרגיה בפתק (החלטה ד19)
  const kOpts = planActs();
  const mon = measureOn(); let unitOther = false;
  const timeSel24 = (k, v, label) => { const cur = normTime(v); const all = Array.from({ length: 96 }, (_, i) => `${Math.floor(i / 4)}:${String((i % 4) * 15).padStart(2, '0')}`); const opts = cur && !all.includes(cur) ? [cur, ...all] : all;
    return `<select data-k="${k}" class="tsel" aria-label="${esc(label)}"><option value="">${T.km.pickTime}</option>${opts.map((t) => `<option value="${t}"${t === cur ? ' selected' : ''}>${t}</option>`).join('')}</select>`; };
  // מדד הפעולה: שעה או כמות, ימים בשבוע, וקשר ללילה. המדד קבוע לכל השבוע
  const kmPick = () => {
    const K = T.km; const mm = m.key_week.measure || {}; const t = mm.t || ''; const ds = Array.isArray(mm.days) ? mm.days : [0, 1, 2, 3, 4, 5, 6];
    const uo = unitOther || (filled(mm.u) && !K.units.includes(mm.u)); const legacy = [m.key_week.amount, m.key_week.when].filter(filled);
    return `<div class="km-set"><p class="q">${esc(K.measTitle)}</p><p class="hint">${esc(K.measHint)}</p>
      ${legacy.length && !t ? `<p class="kw-src">${esc(K.legacy)}: ${esc(legacy.join(' · '))}</p>` : ''}
      ${seg('key_week.measure.t', t, [['time', K.tTime], ['count', K.tCount]])}
      ${t === 'time' ? `<p class="q">${esc(K.timeLbl)}</p>${timeSel24('key_week.measure.tg', mm.tg, K.timeLbl)}` : ''}
      ${t === 'count' ? `<p class="q">${esc(K.countLbl)}</p><input type="number" min="1" max="100" inputmode="numeric" data-k="key_week.measure.tg" value="${esc(mm.tg)}" aria-label="${esc(K.countLbl)}">
        <p class="q">${esc(K.unitLbl)}</p><div class="chips" id="kmunits">${K.units.map((u) => `<button type="button" aria-pressed="${!uo && mm.u === u}" class="${!uo && mm.u === u ? 'on' : ''}" data-u="${esc(u)}">${esc(u)}</button>`).join('')}<button type="button" aria-pressed="${uo}" class="${uo ? 'on' : ''}" data-u="">${esc(K.unitOther)}</button></div>
        ${uo ? inp('key_week.measure.u', mm.u, K.unitOtherPh) : ''}` : ''}
      ${t ? `<p class="q">${esc(K.daysLbl)}</p><div class="chips km-days" id="kmdays">${T.days.map((l, i) => `<button type="button" aria-pressed="${ds.includes(i)}" class="${ds.includes(i) ? 'on' : ''}" data-d="${i}" aria-label="${esc(T.dayNames[i])}">${esc(l)}</button>`).join('')}</div><p class="hint">${esc(K.daysHint)}</p>
        <label class="km-night"><input type="checkbox" id="kmnight"${mm.night ? ' checked' : ''}><span>${esc(K.night)}</span></label><p class="hint">${esc(K.nightHint)}</p>` : ''}</div>`;
  };
  const kwOut = (kw) => { // מנרמלים לשמירה: כמות שלמה בין 1 ל-100, והטקסט הישן (כמה/מתי) מתעדכן מהמדד כדי שכל התצוגות יראו את היעד
    const k = { ...kw }; const mm = k.measure; if (!mm || !mm.t) return k;
    const o = { ...mm }; if (o.t === 'count') { const n = Math.round(+o.tg); o.tg = n >= 1 ? Math.min(100, n) : ''; }
    if (Array.isArray(o.days)) o.days = [...new Set(o.days)].sort();
    k.measure = o; if (filled(o.tg)) { if (!k.legacy && (filled(k.amount) || filled(k.when))) { const na = o.t === 'count' ? mmSum(o) : '', nw = o.t === 'time' ? mmSum(o) : ''; if (k.amount !== na || k.when !== nw) k.legacy = { amount: k.amount || '', when: k.when || '' }; } k.amount = o.t === 'count' ? mmSum(o) : ''; k.when = o.t === 'time' ? mmSum(o) : ''; } // הטקסט הישן (כמה/מתי) נשמר ב-legacy ולא נמחק
    return k;
  };
  const lessons = [[T.dbKeep, prev.keep_it], [T.dbDrop, prev.drop_it], [T.dbAdd, prev.add_it], [T.dbChange, prev.change_it], [T.dbTry, prev.next_try], ...(c2() ? [[T.c5.gNoteIn, (ST('gap')[ws] || {}).note || (ST('gap')[addDays(ws, -7)] || {}).note]] : [])].filter(([, v]) => filled(v));
  const habitRowOf = (key) => (h, i) => `<div class="rowi">${i ? `<button type="button" class="x" data-del="${key}.${i}" aria-label="${T.removeLabel}">×</button>` : ''}
      ${inp(`${key}.${i}.text`, h.text, T.habitText)}<div class="${full ? 'row2' : 'row3'}" style="margin-top:8px">${inp(`${key}.${i}.amount`, h.amount, T.habitAmount)}${inp(`${key}.${i}.freq`, h.freq, T.habitFreq, 'text', 'inputmode="numeric"')}${inp(`${key}.${i}.days`, h.days, T.habitDays)}${full ? inp(`${key}.${i}.where`, h.where, T.wkWhere) : ''}</div></div>`;
  const habitRow = habitRowOf('habits');
  const onceRow = (h, i) => `<div class="rowi">${i ? `<button type="button" class="x" data-del="onetime.${i}" aria-label="${T.removeLabel}">×</button>` : ''}
      <div class="row3" style="grid-template-columns:2fr 1fr">${inp(`onetime.${i}.text`, h.text, T.onceText)}${inp(`onetime.${i}.day`, h.day, gm ? T.gOnceDay : T.onceDay)}</div></div>`;
  const draw = () => {
    shell(`${hd(T.weekNum(weekNumber(ws)) + ' · ' + T.weekFrom(shortDate(ws)), T.gnTitle(firstName()), 'week')}${helpRow('week_note')}
      ${!hasBase() ? `<div class="banner">${T.needBaseWeek} <a class="lnk" href="#/base">${T.baseGo}</a></div>` : ''}
      ${lessons.length ? card(`<div class="ct">${T.fromDebrief}</div>${lessons.map(([l, v]) => `<p class="it"><b>${l}</b> ${esc(v)}</p>`).join('')}`, 'flat') : ''}
      ${card(`<div class="ct">${T.weekResult} ${tag(1)}</div><p class="hint">${T.weekResultHint}</p>${ta('result', m.result, '', 2)}
        ${hasAchievement() ? `<p class="hint" style="margin-top:8px"><b>${T.achievementCard}:</b> ${achLine()}</p>` : ''}`, '', 'result')}
      ${c2() ? card(`<div class="ct">${esc(T.c4.enTitle)} ${tag(0)}</div><p class="q">${esc(T.c4.enQ)}</p>${ta('c2n.energy', m.c2n.energy, T.writeHere, 2)}`) : ''}
      ${full ? card(`<div class="ct">${T.wkKeyTitle} ${tag(1)}</div><p class="hint">${T.wkKeyHint}</p>
        ${kwSrc ? `<p class="kw-src">${kwSrc === 'prev' ? T.wkKeyFromPrev : T.wkKeyFromBase}</p>` : ''}
        ${ta('key_week.text', m.key_week.text, T.wkKeyPh, 2)}
        ${kmPick()}
        <div class="row2" id="kwwhere" style="margin-top:8px"${(m.key_week.measure || {}).night ? ' hidden' : ''}>${inp('key_week.where', m.key_week.where, T.wkWhere)}${inp('key_week.more', m.key_week.more, T.wkMore)}</div>
        ${kOpts.length ? `<p class="hint" style="margin-top:12px">${T.wkKeySwapHint}</p><button type="button" class="more" id="kwswap" aria-expanded="${swapOpen}">${T.wkKeySwap}</button>
        ${swapOpen ? `<div class="chips kopts" id="kwopts">${kOpts.map((o) => `<button type="button" aria-pressed="${o === String(m.key_week.text || '').trim()}" class="${o === String(m.key_week.text || '').trim() ? 'on' : ''}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}` : ''}`, 'kwcard', 'wkey')
        + `<p class="sech">${T.wkHelpTitle}</p><p class="hint" style="margin:0 4px 10px">${T.wkHelpHint}</p>` : ''}
      ${gm && mon ? card(`<div class="ct">${esc(T.km.gTitle)} ${tag(0)}</div><p class="hint">${esc(T.km.gHint)}</p>${ta('key_week.text', m.key_week.text, T.keyActionPh, 2)}${kmPick()}`, 'kwcard', 'wkey') : ''}
      ${gm ? `<p class="sech">${T.gPerfTitle}</p><p class="hint" style="margin:0 4px 10px">${T.gPerfHint}</p>` : ''}
      ${card(`<div class="ct">${gm ? T.gDirect : full ? T.wkHelpHabits : T.weekHabits} ${tag(!full && !gm)} <span class="hint" style="margin:0">${gm ? T.gDirectHint : full ? T.wkHelpHabitsHint : T.weekHabitsHint}</span></div>
        <div class="rows">${m.habits.map(habitRow).join('')}</div><button type="button" class="more" data-add="habits">${T.addRow}</button>`, '', gm ? 'gacts' : 'habits')}
      ${card(`<div class="ct">${gm ? T.gOnce : full ? T.wkHelpOnce : T.weekOnce} ${tag(0)} <span class="hint" style="margin:0">${gm ? T.gOnceHint : full ? T.wkHelpOnceHint : T.weekOnceHint}</span></div>
        <div class="rows">${m.onetime.map(onceRow).join('')}</div><button type="button" class="more" data-add="onetime">${T.addRow}</button>`, '', 'once')}
      ${gm ? card(`<div class="ct">${T.gSup} ${tag(0)} <span class="hint" style="margin:0">${T.gSupHint}</span></div>
        <div class="rows">${m.sup.map(habitRowOf('sup')).join('')}</div><button type="button" class="more" data-add="sup">${T.addRow}</button>`)
        + card(`<div class="ct">${T.gBelief} ${tag(0)}</div><p class="hint">${T.gBeliefHint}</p>${ta('win_belief', m.win_belief)}`)
        + card(`<div class="ct">${T.gBeings} ${tag(0)}</div>${inp('beings', m.beings, T.weekBeingsPh)}`)
        + card(`<div class="ct">${T.gChannels} ${tag(0)}</div><p class="hint">${T.gChannelsHint}</p>
        ${Object.entries(T.planChannels).map(([k, c]) => `<p class="hint" style="margin-top:6px"><b>${c.name}:</b> ${c.q}</p>${inp('channels.' + k, (m.channels || {})[k])}`).join('')}`) : ''}
      ${gm ? '' : card(`<div class="ct">${T.optionalMore} ${tag(0)}</div>
        <p class="q">${T.winBeliefWeek}</p>${ta('win_belief', m.win_belief)}
        <p class="q">${T.weekBeings}</p>${inp('beings', m.beings, T.weekBeingsPh)}
        <p class="q">${T.weekChannels}</p>
        ${Object.entries(T.channels).map(([k, c]) => `<p class="hint" style="margin-top:6px"><b>${c.name}:</b> ${c.q}</p>${inp('channels.' + k, (m.channels || {})[k])}`).join('')}`)}
      <p class="err" id="er" role="alert" hidden></p>
      ${fbSlot('st17')}<button class="btn" id="done">${m.opened_at ? T.saveBase : T.openWeek}</button>`, 'week');
    const habOut = (x) => (gm ? [...x.habits.map(({ sup, ...h }) => h), ...(x.sup || []).map((h) => ({ ...h, sup: true }))] : x.habits);
    const save = (x) => { if (c2()) saveWk('wnote', ws, x.c2n); return api.saveWeek(ws, { result: x.result, habits: habOut(x), onetime: x.onetime, win_belief: x.win_belief, beings: x.beings, channels: x.channels, key_week: full || (gm && mon) ? kwOut(x.key_week) : undefined }); };
    const flushNow = bindForm(m, save);
    $('#kwswap')?.addEventListener('click', () => { flushNow(); swapOpen = !swapOpen; draw(); $('#kwswap')?.focus({ preventScroll: true }); });
    $('#kwopts')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; flushNow(); m.key_week = { ...keyFromPlan(b.dataset.o), ...(m.key_week.measure ? { measure: m.key_week.measure } : {}) }; kwSrc = ''; swapOpen = false; save(m); draw(); $('[data-req="wkey"]')?.scrollIntoView({ block: 'center' }); });
    const t0 = (m.key_week.measure || {}).t || '';
    $('[data-seg="key_week.measure.t"]')?.addEventListener('pick', (e) => { if (e.detail === t0) return; const mm = m.key_week.measure; mm.tg = ''; mm.u = e.detail === 'count' ? T.km.units[0] : ''; if (!Array.isArray(mm.days)) mm.days = [0, 1, 2, 3, 4, 5, 6]; unitOther = false; save(m); draw(); });
    $('#kmunits')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; flushNow(); const mm = m.key_week.measure; if (b.dataset.u) { mm.u = b.dataset.u; unitOther = false; } else { mm.u = ''; unitOther = true; } save(m); draw(); if (unitOther) $('[data-k="key_week.measure.u"]')?.focus({ preventScroll: true }); });
    $('#kmdays')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const mm = m.key_week.measure; const i = +b.dataset.d; const ds = new Set(Array.isArray(mm.days) ? mm.days : [0, 1, 2, 3, 4, 5, 6]); if (ds.has(i)) { if (ds.size === 1) return; ds.delete(i); } else ds.add(i); mm.days = [...ds].sort(); b.classList.toggle('on', ds.has(i)); b.setAttribute('aria-pressed', ds.has(i)); save(m); });
    $('#kmnight')?.addEventListener('change', (e) => { m.key_week.measure.night = e.target.checked; const kww = $('#kwwhere'); if (kww) kww.hidden = e.target.checked; save(m); });
    $$('[data-add]').forEach((b) => b.addEventListener('click', () => { flushNow(); const k = b.dataset.add; m[k].push({}); draw(); $(`[data-k="${k}.${m[k].length - 1}.text"]`)?.focus(); }));
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => { flushNow(); const [k, i] = b.dataset.del.split('.'); m[k].splice(+i, 1); save(m); draw(); }));
    $('#done').addEventListener('click', () => {
      flushNow();
      const miss = [];
      if (!filled(m.result)) miss.push('result');
      if (full && !filled(m.key_week.text)) miss.push('wkey');
      if (gm && ![...m.habits, ...m.sup, ...m.onetime].some((h) => filled(h.text))) miss.push('gacts'); // פעולה אחת או הרגל אחד (שיעור 14)
      if (!full && !gm && !m.habits.some((h) => filled(h.text))) miss.push('habits'); // ביומן המלא פעולת המפתח היא החובה, ההרגלים הם ״מה יעזור״
      if (miss.length) { const er = $('#er'); er.textContent = T.missingRequired + ' ' + miss.map((k) => T.reqNames[k]).join(', '); er.hidden = false; return markMissing(miss); }
      api.saveWeek(ws, { opened_at: (D.weeks[ws] || {}).opened_at || new Date().toISOString() });
      celebrate('week', T.weekOpenedToast); go('#/week');
    });
  };
  draw();
}

// סיכום השבוע מתוך היומן היומי: כדי שהתחקיר יישען על נתונים ולא על הזיכרון (שושי 12.11)
function weekSummaryHtml(ws) {
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(ws, i)).map((k) => ({ k, d: D.days[k] })).filter((x) => x.d && x.d.opened_at);
  if (!days.length) return `<p class="hint">${T.sumEmpty}</p>`;
  const closed = days.filter((x) => x.d.closed_at).length;
  const keys = days.filter((x) => filled(x.d.key_action));
  const cnt = (st) => keys.filter((x) => x.d.key_status === st).length;
  const signs = days.filter((x) => filled(x.d.being_sign));
  const insTx = (d) => [d.insight, d.hug_find, d.strength_find].filter(filled).join(' · ');
  const ins = days.filter((x) => insTx(x.d));
  const lab = (k) => esc(dayLabel(k));
  return `<p class="it"><b>${T.sumDays(days.length, closed)}</b></p>
    <p class="q">${T.sumBeings}</p>${days.map((x) => `<p class="it">${lab(x.k)} · ${esc(x.d.being || '')}${x.d.presence != null ? ` · ${x.d.presence}/5` : ''}</p>`).join('')}
    ${keys.length ? `<p class="q">${goalsMode() ? T.gSumKey : T.sumKey}</p><p class="hint">${T.sumKeyCounts(cnt('done'), cnt('partial'), cnt('no'))}</p>
      ${keys.map((x) => `<p class="it">${lab(x.k)} · ${esc(x.d.key_action)}${kmReported(x.d.key_m) ? ` · ${esc(kmRead(x.d.key_m))}` : ''}${x.d.key_status ? ` · <b>${esc(T.keyStatus[x.d.key_status])}</b>` : ''}</p>`).join('')}` : ''}
    ${signs.length ? `<p class="q">${T.sumSigns}</p>${signs.map((x) => `<p class="it">${lab(x.k)} · ${esc(x.d.being_sign)}${x.d.sign_status ? ` · <b>${esc(T.signStatus[x.d.sign_status])}</b>` : ''}</p>`).join('')}` : ''}
    ${ins.length ? `<p class="q">${T.sumInsights}</p>${ins.map((x) => `<p class="it">${lab(x.k)} · ${esc(insTx(x.d))}</p>`).join('')}` : ''}`;
}

// התחקיר של השבוע (שושי 21.11): כמו ביומן האימון המנטלי. מסמנות מול הפתק מה בוצע, ואז ארבע שאלות קצרות
function renderWeekClose() {
  const ws = wsFromHash();
  const w = D.weeks[ws] || {};
  const m = { checks: {}, gap_ch: {}, ...w };
  if (!filled(m.progress_goal)) { const pk = Object.keys(D.weeks).filter((k) => k < ws && filled(D.weeks[k].progress_goal)).sort().pop(); if (pk) m.progress_goal = D.weeks[pk].progress_goal; }
  const items = w.opened_at ? noteItems(w) : [];
  shell(`${hd(T.weekNum(weekNumber(ws)) + ' · ' + T.weekFrom(shortDate(ws)), T.weekCloseTitle, 'debrief')}${helpRow('debrief')}
    <p class="db-heart">${T.dbHeart}</p>
    ${items.length
      ? `<section class="db-what" data-req="checks"><div class="ct">${T.dbWhatTitle} ${tag(1)}</div><p class="hint">${T.dbWhatHint}</p>${goalNote(w, ws, m)}</section>`
      : `<p class="hint">${T.dbNoNote}</p>`}
    <details class="qs db-peek"><summary>${T.dbDaysPeek}</summary>${weekSummaryHtml(ws)}</details>
    ${card(`<div class="ct">${T.progressQ} ${tag(1)}</div>
      ${filled(w.result) ? `<p class="db-ach">${esc(w.result)}</p><p class="q">${T.dbReachedQ}</p>${seg('checks.r', (m.checks || {}).r, Object.entries(T.chkResult))}` : ''}
      ${ta('progress', m.progress, T.dbProgressHint, 2)}
      ${hasAchievement() ? `<p class="hint" style="margin-top:12px">${esc(T.dbNumQ(F().achievement))}</p>
      <div class="db-num"><span>${T.dbNumAt}</span>${inp('progress_at', m.progress_at, T.dbNumAtPh)}</div><div class="db-num"><span>${T.dbNumOf}</span>${inp('progress_goal', m.progress_goal, T.dbNumOfPh)}</div>` : ''}`, '', 'progress')}
    ${card(`<div class="ct">${T.dbWorked} ${tag(1)}</div><p class="hint">${T.dbWorkedHint}</p>${ta('success', m.success, T.writeHere, 2)}`, '', 'worked')}
    ${card(`<div class="ct">${T.dbGap} ${tag(1)}</div><p class="hint">${T.dbGapHint}</p>
      ${Object.entries(T.dbGapCh).map(([k, c]) => `<p class="q db-ch"><b>${c.name}</b> ${c.q}</p>${ta('gap_ch.' + k, (m.gap_ch || {})[k], T.writeHere, 2)}`).join('')}`, '', 'gapq')}
    ${card(`<div class="ct">${T.noteTypeQ} ${tag(1)}</div>${seg('note_type', m.note_type, Object.entries(T.noteType))}
      <details class="qs"><summary>${T.noteTypeRemind}</summary><p class="hint">${T.noteTypeExplain}</p></details>`, '', 'note_type')}
    ${card(`<div class="ct">${T.dbNext} ${tag(1)}</div><p class="hint">${T.dbNextHint}</p>
      <p class="q">${T.dbKeep}</p>${inp('keep_it', m.keep_it)}
      <p class="q">${T.dbDrop}</p>${inp('drop_it', m.drop_it)}
      <p class="q">${T.dbAdd}</p>${inp('add_it', m.add_it)}`, '', 'next')}
    ${card(`<div class="ct">${T.dbLearn} ${tag(0)}</div><p class="hint">${T.dbLearnHint}</p>${ta('learn', m.learn, T.writeHere, 2)}`)}
    ${c2() ? card(`<div class="ct">${T.dbTry} ${tag(0)}</div><p class="hint">${esc(T.c4.tryHint)}</p>${ta('next_try', m.next_try, T.writeHere, 2)}`) : ''}
    ${card(`<div class="ct">${T.futTitle} ${tag(0)}</div><p class="q">${T.futQDebrief}</p><p class="hint">${T.futHint}</p>${ta('checks.future', (m.checks || {}).future, T.writeHere, 2)}`, '', 'futw')}
    <p class="err" id="er" role="alert" hidden></p>
    ${fbSlot('st18')}<button class="btn" id="done">${m.closed_at ? T.saveBase : T.closeWeek}</button>`, 'week');
  const txt = (v) => (filled(v) ? String(v).trim() : null);
  const save = (x) => api.saveWeek(ws, { checks: x.checks, progress: x.progress, progress_at: txt(x.progress_at), progress_goal: txt(x.progress_goal), success: x.success, gap_ch: x.gap_ch, gap: Object.keys(T.dbGapCh).map((k) => (x.gap_ch || {})[k]).filter(filled).join('\n') || null, learn: x.learn, keep_it: x.keep_it, drop_it: x.drop_it, add_it: x.add_it, note_type: x.note_type,
    hands: [x.keep_it, x.drop_it, x.add_it].filter(filled).join(' · ') || null, ...(c2() ? { next_try: x.next_try } : {}) });
  const flushNow = bindForm(m, save);
  $('#done').addEventListener('click', () => {
    flushNow();
    const miss = [];
    if (items.some((it) => it.kind !== 'result' && !(m.checks || {})[it.id])) miss.push('checks');
    if (!filled(m.progress) || (filled(w.result) && !(m.checks || {}).r)) miss.push('progress');
    if (!filled(m.success)) miss.push('worked');
    if (!Object.values(m.gap_ch || {}).some(filled)) miss.push('gapq');
    if (!m.note_type) miss.push('note_type');
    if (![m.keep_it, m.drop_it, m.add_it].some(filled)) miss.push('next');
    if (miss.length) { const er = $('#er'); er.textContent = T.missingRequired + ' ' + miss.map((k) => T.reqNames[k]).join(', '); er.hidden = false; return markMissing(miss); }
    api.saveWeek(ws, { closed_at: (D.weeks[ws] || {}).closed_at || new Date().toISOString() });
    celebrate('debrief', T.weekClosedToast);
    // אחרי התחקיר: השבוע שלך במספרים, ומשם לפתק החדש (שושי 21.11, 22.11)
    go('#/week/mirror?' + ws);
  });
}

// ===== התקדמות =====
function stats() {
  const t = today(); const ws = weekStart(t);
  const wk = [0, 1, 2, 3, 4, 5, 6].map((i) => { const k = addDays(ws, i); return { k, d: D.days[k] || {} }; });
  const both = wk.filter((x) => x.d.opened_at && x.d.closed_at).length;
  const openOnly = wk.filter((x) => x.d.opened_at && !x.d.closed_at && x.k < t && canStillClose(x.k)).pop();
  const keyDone = wk.filter((x) => x.d.key_status === 'done').length;
  const keyTotal = wk.filter((x) => x.d.key_status).length;
  const OPT = ['where_needed', 'may_derail', 'recover', 'win_belief', 'being_sign', 'key_reflect', 'day_how', 'out_inner', 'out_thought', 'thanks', 'back_help', 'open_tomorrow'];
  const opened = wk.filter((x) => x.d.opened_at);
  const depth = opened.length ? Math.round(100 * opened.reduce((a, x) => a + OPT.filter((k) => filled(x.d[k])).length / OPT.length, 0) / opened.length) : null;
  const all = Object.values(D.days);
  const observations = all.filter((d) => d.closed_at).length + Object.values(D.weeks).filter((w) => w.closed_at).length;
  const recent = Object.keys(D.days).filter((k) => k > addDays(t, -14)).map((k) => D.days[k]);
  const avg = (arr) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
  const openAvg = avg(recent.filter((d) => d.opened_at).map((d) => minutesOf(d.opened_at)));
  const closeAvg = avg(recent.filter((d) => d.closed_at).map((d) => minutesOf(d.closed_at)));
  // רצף ימים שנפתחו ונסגרו
  let streak = 0; for (let k = D.days[t]?.closed_at ? t : addDays(t, -1); D.days[k]?.opened_at && D.days[k]?.closed_at; k = addDays(k, -1)) streak++;
  // כמה זמן לוקחת סגירת היום, ומה חריג
  const closes = Object.keys(D.days).filter((k) => k > addDays(t, -14) && D.days[k].closed_at).sort().map((k) => {
    const d = D.days[k]; const m = d.close_started_at ? (Date.parse(d.closed_at) - Date.parse(d.close_started_at)) / 6e4 : null;
    return { k, late: closedLate({ ...d, day: k }), min: m != null && m > 0 && m < 360 ? Math.max(1, Math.round(m)) : null, at: d.closed_at };
  });
  const fills = closes.filter((c) => c.min != null).map((c) => c.min);
  const fillAvg = fills.length ? Math.round(avg(fills)) : null;
  const odd = closes.filter((c) => c.late || (fillAvg != null && c.min != null && fills.length >= 3 && c.min > Math.max(fillAvg * 2, fillAvg + 15)));
  return { ws, wk, both, openOnly, keyDone, keyTotal, depth, observations, openAvg, closeAvg, streak, recent, closes, fillAvg, odd };
}
// עמידה במילה (שושי 18.11): לכל יום ולכל סעיף ציון 0-100, ואחוז = ממוצע. אותו חישוב כמו word_scores בשרת
const WORD_KEYS = ['being', 'subs', 'sign', 'open', 'close', 'key', 'steps'];
const tmin = (s) => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : null; };
function wordDay(k, d) {
  const t = today(); const r = {};
  if (!d || !d.opened_at) return r;
  if (d.closed_at && d.presence != null) r.being = d.presence * 20;
  const sp = (d.sub_presence || []).filter((v) => v != null); if (d.closed_at && sp.length) r.subs = sp.reduce((a, b) => a + b, 0) / sp.length * 20;
  if (d.sign_status) r.sign = d.sign_status === 'done' ? 100 : d.sign_status === 'partial' ? 50 : 0;
  if (d.key_status) r.key = { done: 100, partial: 50, no: 0 }[d.key_status];
  const st = (d.steps || []).filter((x) => x && x.status); if (st.length) r.steps = st.reduce((a, x) => a + ({ done: 100, partial: 50, no: 0 }[x.status] ?? 0), 0) / st.length;
  const cp = tmin(normTime(d.close_plan));
  if (cp != null) { if (d.closed_at && iso(new Date(d.closed_at)) === k) r.close = minutesOf(d.closed_at) <= cp + 30 ? 100 : 0; else if (d.closed_at || k < t) r.close = 0; }
  const op = tmin(normTime((D.days[addDays(k, -1)] || {}).open_tomorrow));
  if (op != null) r.open = iso(new Date(d.opened_at)) === k && minutesOf(d.opened_at) <= op + 30 ? 100 : 0;
  return r;
}
function wordScores(from, to) {
  const pool = {}; WORD_KEYS.forEach((x) => { pool[x] = []; });
  Object.keys(D.days).filter((k) => k >= from && k <= to).forEach((k) => { const r = wordDay(k, D.days[k]); Object.entries(r).forEach(([x, v]) => pool[x].push(v)); });
  const avg = (a) => (a.length ? Math.round(a.reduce((p, q) => p + q, 0) / a.length) : null);
  const out = { all: avg(Object.values(pool).flat()) }; WORD_KEYS.forEach((x) => { out[x] = avg(pool[x]); });
  return out;
}
function dataInsight(s) {
  const days = Object.entries(D.days).filter(([, d]) => d.opened_at && d.key_status).slice(-28);
  if (days.length >= 4) {
    const mins = days.map(([, d]) => minutesOf(d.opened_at)).sort((a, b) => a - b);
    const cut = Math.ceil(mins[Math.floor(mins.length / 2)] / 30) * 30;
    const early = days.filter(([, d]) => minutesOf(d.opened_at) < cut);
    const late = days.filter(([, d]) => minutesOf(d.opened_at) >= cut);
    const r = (a) => a.filter(([, d]) => d.key_status === 'done').length;
    if (early.length >= 2 && late.length >= 2 && r(early) / early.length > r(late) / late.length)
      return T.insEarly(fmtMin(cut), r(early), early.length);
  }
  const subs = {};
  Object.values(D.days).filter((d) => d.closed_at && d.sub_beings).slice(-14).forEach((d) => d.sub_beings.forEach((s, i) => { const v = (d.sub_presence || [])[i]; if (s && v != null) (subs[s] = subs[s] || []).push(v); }));
  const ranked = Object.entries(subs).filter(([, v]) => v.length >= 3).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => a[1] - b[1]);
  if (ranked.length >= 2) return T.insLowSub(ranked[0][0], ranked.at(-1)[0]);
  if (s.streak >= 3) return T.insStreak(s.streak);
  return null;
}
// הדרך להישג: אם כתבה מספרים, נקודות עד 20 צעדים או פס. אם כתבה במילים, מראים את המילים שלה (שושי 21.11)
function achPath(at, goal) {
  const n = (v) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return /^\s*\d+([.,]\d+)?\s*$/.test(String(v ?? '')) ? x : NaN; };
  const a = n(at); const g = n(goal);
  if (!Number.isFinite(a) || !Number.isFinite(g) || g <= 0) return `<p class="ach" style="margin-top:6px">${esc(T.achWords(String(at).trim(), filled(goal) ? String(goal).trim() : ''))}</p>`;
  const f = Math.max(0, Math.min(a, g));
  const vis = g <= 20 && Number.isInteger(g)
    ? `<div class="apath" aria-hidden="true">${Array.from({ length: g }, (_, i) => `<i class="${i < f ? 'f' : ''}"></i>`).join('')}</div>`
    : `<div class="bar" aria-hidden="true"><i style="width:${Math.round((f / g) * 100)}%"></i></div>`;
  return `<p class="kpi" style="margin-top:6px">${esc(String(a))} <small>${esc(T.achOf(String(g)))}</small></p>${vis}`;
}
// ===== הדשבורד בהתקדמות (13.12, שושי): תוכנית הפעולה מסומנת, פעולות המפתח, ומה המספרים מגלים. הכל מחושב כאן מהיומן שלה, בלי בינה מלאכותית ובלי שרת =====
// יום נספר כ״תכננה״ כשפתחה אותו עם פעולת מפתח, ודיווחה עליה או שהיום כבר עבר. ״ביצעה״ = done, ״בחלקה״ = partial
function keyRows() {
  const t = today();
  return Object.keys(D.days).sort().filter((k) => { const d = D.days[k]; return d.opened_at && filled(d.key_action) && (d.key_status || k < t); })
    .map((k) => ({ k, d: D.days[k], t: String(D.days[k].key_action).trim(), st: D.days[k].key_status || null }));
}
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const doneOf = (a) => a.filter((r) => r.st === 'done').length;
function planMarksHtml() {
  if (!hasPlan()) return '';
  const DS = T.dash; const f = F(); const kr = keyRows(); const wk = Object.values(D.weeks).filter((w) => w.closed_at);
  const dDone = (t) => kr.filter((r) => r.t === t && (r.st === 'done' || r.st === 'partial')).length;
  const wDone = (t) => wk.filter((w) => noteItems(w).some((it) => ['key', 'habit', 'once'].includes(it.kind) && String(it.text).trim() === t && (w.checks || {})[it.id] === 'done')).length;
  const rows = [];
  (f.plan_habits || []).filter((h) => filled(h.text)).forEach((h) => { const t = String(h.text).trim(); const n = dDone(t), w = wDone(t);
    rows.push([t, [n ? DS.days(n) : '', w ? DS.weeks(w) : ''].filter(Boolean).join(' · ') || DS.noRep, n || w]); });
  (f.plan_once || []).filter((h) => filled(h.text)).forEach((h) => { const t = String(h.text).trim(); const ok = dDone(t) || wDone(t);
    rows.push([[h.date && shortDate(h.date), t].filter(Boolean).join(' · '), ok ? DS.onceDone : DS.onceNot, ok]); });
  return card(`<div class="ct">${esc(T.basePlanTitle)}</div><p class="hint">${esc(DS.planHint)}</p>
    <div class="mr-items">${rows.map(([t, lab, ok]) => `<div><span>${esc(t)}</span><span class="mr-st ${ok ? 's-done' : 'dash-0'}">${esc(lab)}</span></div>`).join('')}</div>`, 'dashplan');
}
function keyActsHtml() {
  const DS = T.dash; const by = {};
  keyRows().forEach((r) => { (by[r.t] = by[r.t] || []).push(r); });
  const list = Object.entries(by).sort((a, b) => b[1].length - a[1].length).slice(0, 8);
  if (!list.length) return '';
  return card(`<div class="ct">${esc(DS.keysTitle)}</div><p class="hint">${esc(DS.keysHint)}</p>
    ${list.map(([t, a]) => { const dn = doneOf(a); const pa = a.filter((r) => r.st === 'partial').length;
      return `<div class="dk"><p class="dk-t">${esc(t)}</p><p class="dk-n"><b>${esc(DS.ofDays(dn, a.length))}</b>${pa ? ` <small>${esc(DS.partial(pa))}</small>` : ''}</p><span class="km-bar dk-bar" aria-hidden="true"><i style="width:${Math.max(pct(dn, a.length), 2)}%"></i></span></div>`; }).join('')}`, 'dashkeys');
}
function keyInsights() {
  const DS = T.dash; const rep = keyRows().filter((r) => r.st); const out = [];
  if (rep.length < 5) return out;
  const rate = (a) => doneOf(a) / a.length;
  // ימים בשבוע
  const byD = {}; rep.forEach((r) => { const w = parse(r.k).getDay(); (byD[w] = byD[w] || []).push(r); });
  const ds = Object.entries(byD).filter(([, a]) => a.length >= 2).map(([w, a]) => [+w, a]).sort((x, y) => rate(y[1]) - rate(x[1]));
  if (ds.length >= 3 && rate(ds[0][1]) - rate(ds.at(-1)[1]) >= 0.3) {
    out.push(DS.bestDay(T.dayNames[ds[0][0]], doneOf(ds[0][1]), ds[0][1].length));
    if (rate(ds.at(-1)[1]) < 0.5) out.push(DS.hardDay(T.dayNames[ds.at(-1)[0]], doneOf(ds.at(-1)[1]), ds.at(-1)[1].length));
  }
  // שעת הפתיחה
  const mins = rep.map((r) => minutesOf(r.d.opened_at)).sort((a, b) => a - b);
  const cut = Math.ceil(mins[Math.floor(mins.length / 2)] / 30) * 30;
  const early = rep.filter((r) => minutesOf(r.d.opened_at) < cut); const late = rep.filter((r) => minutesOf(r.d.opened_at) >= cut);
  if (early.length >= 2 && late.length >= 2) {
    if (rate(early) - rate(late) >= 0.25) out.push(T.insEarly(fmtMin(cut), doneOf(early), early.length));
    else if (rate(late) - rate(early) >= 0.25) out.push(DS.lateBetter(fmtMin(cut), doneOf(late), late.length));
  }
  // איזו פעולה זורמת ואיזו נתקעת
  const by = {}; rep.forEach((r) => { (by[r.t] = by[r.t] || []).push(r); });
  const acts = Object.entries(by).filter(([, a]) => a.length >= 3).sort((x, y) => rate(y[1]) - rate(x[1]));
  if (acts.length >= 2 && rate(acts[0][1]) - rate(acts.at(-1)[1]) >= 0.25) { out.push(DS.flow(acts[0][0], pct(doneOf(acts[0][1]), acts[0][1].length))); out.push(DS.stuck(acts.at(-1)[0], pct(doneOf(acts.at(-1)[1]), acts.at(-1)[1].length))); }
  else if (acts.length === 1 && acts[0][1].length >= 5 && rate(acts[0][1]) >= 0.7) out.push(DS.flow(acts[0][0], pct(doneOf(acts[0][1]), acts[0][1].length)));
  // מגמה: שבועיים אחרונים מול השבועיים שלפניהם
  const t14 = addDays(today(), -14), t28 = addDays(today(), -28);
  const rec = rep.filter((r) => r.k > t14); const prv = rep.filter((r) => r.k > t28 && r.k <= t14);
  if (rec.length >= 3 && prv.length >= 3) { const a = pct(doneOf(rec), rec.length), b = pct(doneOf(prv), prv.length); if (a - b >= 15) out.push(DS.up(a, b)); else if (b - a >= 15) out.push(DS.down(a, b)); }
  // הכנה בבוקר: ״מה עלול להוציא אותי״
  const yes = rep.filter((r) => filled(r.d.may_derail)); const no = rep.filter((r) => !filled(r.d.may_derail));
  if (yes.length >= 3 && no.length >= 3 && pct(doneOf(yes), yes.length) - pct(doneOf(no), no.length) >= 15) out.push(DS.prep(pct(doneOf(yes), yes.length), pct(doneOf(no), no.length)));
  // ושורה אחת על ההוויה, אם יש (לא רק שיקוף על ההוויה, אבל גם)
  const subs = {};
  Object.values(D.days).filter((d) => d.closed_at && d.sub_beings).slice(-14).forEach((d) => d.sub_beings.forEach((x, i) => { const v = (d.sub_presence || [])[i]; if (x && v != null) (subs[x] = subs[x] || []).push(v); }));
  const ranked = Object.entries(subs).filter(([, v]) => v.length >= 3).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => a[1] - b[1]);
  if (out.length && ranked.length >= 2) out.push(T.insLowSub(ranked[0][0], ranked.at(-1)[0]));
  return out;
}
function renderProgress() {
  const s = stats(); const t = today();
  // ההתקדמות להישג המפתח במילים שלה ובמספר שבחרה, בלי אחוזים (שושי 21.11)
  const wk = Object.keys(D.weeks).sort().reverse();
  const lastNum = wk.find((k) => filled(D.weeks[k].progress_at));
  const words = wk.filter((k) => filled(D.weeks[k].progress) && D.weeks[k].closed_at).slice(0, 3);
  const ad = F().achievement_date;
  const ins = dataInsight(s);
  if (c2() && gate('practice')) return shell(`${hd(curWeek() ? T.c2.youAreIn(curWeek()) : T.c2.notStarted, T.progressTitle, 'data')}${trackHtml()}`, 'progress'); // מחזור 2 לפני תרגול ההוויה: רק המסלול
  const DS = T.dash; const all = Object.values(D.days);
  shell(`${hd(T.weekNum(weekNumber(s.ws)), T.progressTitle, 'data')}
    ${hasAchievement() ? card(`<div class="ct">${T.achievementCard}</div><p class="it">${achLine()}</p>
      ${lastNum ? achPath(D.weeks[lastNum].progress_at, D.weeks[lastNum].progress_goal) : ''}
      ${words.length ? `<p class="q">${T.achWordsTitle}</p>${words.map((k) => `<p class="it"><b>${esc(T.weekNum(weekNumber(k)))}:</b> ${esc(D.weeks[k].progress)}</p>`).join('')}` : ''}
      ${ad ? `<p class="hint">${T.daysLeft(daysBetween(t, ad))}</p>` : ''}`)
      : card(`<div class="ct">${T.achievementCard}</div><p class="it">${esc(DS.noAch)}</p><a class="lnk" href="#/base/achievement">${esc(DS.noAchCta)}</a>`)}
    ${planMarksHtml()}
    ${keyActsHtml()}
    ${card(`<div class="ct">${T.dataShows}</div>${(() => { const li = keyInsights(); return li.length ? li.map((x) => `<p class="ins dash-ins">${esc(x)}</p>`).join('') : `<p class="ins">${esc(ins || (keyRows().length ? DS.few : T.noDataYet))}</p>`; })()}`)}
    ${card(`<div class="ct">${T.openedClosedWeek}</div><p class="kpi">${s.both} <small>${T.ofDays(s.both).replace(/^\d+ /, '')}</small></p>
      <div class="week" role="img" aria-label="${T.openedClosedWeek}: ${s.both}">${s.wk.map((x, i) => `<span class="${x.k === t ? 't' : ''}"><i class="${x.d.opened_at && x.d.closed_at ? 'f' : x.d.opened_at ? 'h' : ''}"></i>${T.days[i]}</span>`).join('')}</div>
      ${s.openOnly ? `<p class="hint">${T.openedNotClosed(T.dayNames[parse(s.openOnly.k).getDay()])} <a class="lnk" href="#/close/${s.openOnly.k}">${T.closeNow}</a></p>` : ''}
      <p class="hint">${esc(DS.total(all.filter((d) => d.opened_at).length, all.filter((d) => d.closed_at).length))}</p>`)}
    ${measureOn() ? (kmCardHtml(s.ws) || kmCardHtml(addDays(s.ws, -7))) : ''}
    ${s.wk.some((x) => x.d.opened_at) ? mirrorLink(s.ws) : ''}
    <div class="cols">
      ${card(`<p class="mini">${s.keyTotal ? `${s.keyDone}/${s.keyTotal}` : '-'}</p><span class="lbl">${T.keyDoneLbl}</span>`)}
      ${card(`<p class="mini">${s.depth != null ? s.depth + '%' : '-'}</p><span class="lbl">${T.depthLbl}</span>`)}
      ${card(`<p class="mini">${s.observations}</p><span class="lbl">${T.observationsLbl}</span>`)}
      ${card(`<p class="mini">${s.openAvg != null ? fmtMin(s.openAvg) : '-'}</p><span class="lbl">${T.avgOpenLbl(s.closeAvg != null ? fmtMin(s.closeAvg) : '')}</span>`)}
    </div>
    ${(() => { const w = wordScores(s.ws, t); const a = wordScores('0000', t); return a.all == null ? '' : card(`<div class="ct">${T.wordTitle} ${helpBtn('word')}</div>
      <p class="kpi">${w.all != null ? w.all + '%' : '-'} <small>${T.wordWeek}</small></p><p class="hint">${T.wordAll(a.all)}</p>
      <table class="wtbl"><thead><tr><th></th><th>${T.wordColWeek}</th><th>${T.wordColAll}</th></tr></thead><tbody>
      ${WORD_KEYS.filter((x) => a[x] != null).map((x) => `<tr><td>${x === 'key' && goalsMode() ? T.gMrKey : x === 'steps' && goalsMode() ? T.gStepsTitle : T.wordItems[x]}</td><td>${w[x] != null ? w[x] + '%' : '-'}</td><td>${a[x]}%</td></tr>`).join('')}</tbody></table>`); })()}
    ${s.closes.length ? card(`<div class="ct">${T.closeTimeTitle}</div>
      <p class="it">${s.fillAvg != null ? esc(T.closeTimeAvg(s.fillAvg)) : ''}</p>
      <p class="hint">${esc(T.closeTimeLate(s.closes.filter((c) => c.late).length, s.closes.length))}</p>
      ${s.odd.length ? `<p class="q">${T.closeTimeOdd}</p>${s.odd.map((c) => `<p class="hint">${esc(dayLabel(c.k))} · ${esc(c.late ? T.closedNextDay(T.dayNames[new Date(c.at).getDay()], hhmm(c.at)) : T.closeMinutes(c.min))}</p>`).join('')}` : ''}`) : ''}
`, 'progress'); // כרטיס ״השידור הבא״ הוסר (שושי 1.12: ״כרגע מיותר״). ההגדרות ב-config.js וב-T.nextLive נשארו
}

// ===== השבוע שלך במספרים (שושי 22.11): שיקוף של שבוע אחד, אחרי התחקיר ובסיכום. הכל מחושב מהיומן, בלי בינה מלאכותית =====
const avgOf = (a) => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : null);
const rnd1 = (v) => (v == null ? null : Math.round(v * 10) / 10);
const f1 = (v) => (v == null ? '-' : Number(v).toFixed(1));
function weekNums(ws) {
  const ds = [0, 1, 2, 3, 4, 5, 6].map((i) => { const k = addDays(ws, i); return { k, d: D.days[k] || {} }; });
  const opened = ds.filter((x) => x.d.opened_at);
  const both = ds.filter((x) => x.d.opened_at && x.d.closed_at);
  let run = 0, best = 0; ds.forEach((x) => { run = x.d.opened_at && x.d.closed_at ? run + 1 : 0; best = Math.max(best, run); });
  // נוכחות בהוויה: ממוצע תתי ההוויות של היום, ואם אין, הציון של ההוויה עצמה
  const pres = both.map((x) => { const sp = (x.d.sub_presence || []).filter((v) => v != null); return sp.length ? avgOf(sp) : x.d.presence; }).filter((v) => v != null);
  const subs = {};
  both.forEach((x) => (x.d.sub_beings || []).forEach((s, i) => { const v = (x.d.sub_presence || [])[i]; if (filled(s) && v != null) (subs[s.trim()] = subs[s.trim()] || []).push(v); }));
  const ranked = Object.entries(subs).filter(([, v]) => v.length >= 2).map(([k, v]) => [k, rnd1(avgOf(v))]);
  let strong = null, weak = null;
  if (ranked.length >= 2) {
    const hi = Math.max(...ranked.map((r) => r[1])); const lo = Math.min(...ranked.map((r) => r[1]));
    if (hi > lo) { strong = { names: ranked.filter((r) => r[1] === hi).map((r) => r[0]), v: hi }; weak = { names: ranked.filter((r) => r[1] === lo).map((r) => r[0]), v: lo }; }
  }
  const w = D.weeks[ws] || {}; const ch = w.checks || {};
  const goals = w.opened_at ? noteItems(w).filter((it) => it.kind !== 'result').map((it) => ({ ...it, st: ch[it.id] || null })) : [];
  return {
    ws, ds, opened: opened.length, both: both.length, best, presence: rnd1(avgOf(pres)), strong, weak,
    sign: opened.filter((x) => x.d.sign_status === 'done' || x.d.sign_status === 'partial').length,
    keyDone: opened.filter((x) => x.d.key_status === 'done').length, keyPart: opened.filter((x) => x.d.key_status === 'partial').length,
    back: opened.filter((x) => dayHelps(x.d).length).length,
    late: both.filter((x) => closedLate({ ...x.d, day: x.k })).length,
    w, goals, result: filled(w.result) ? String(w.result).trim() : null, resultSt: ch.r || null,
  };
}
// משפט השיקוף: כותרת ושלושה משפטים קצרים, לפי המספרים
function mirrorHero(n, p) {
  const M = T.mr; const hasP = p && p.opened > 0;
  const trend = hasP && n.presence != null && p.presence != null ? Math.sign(n.presence - p.presence) : 0;
  const title = (n.best >= 3 ? M.heroStreak(n.best) : M.heroDays(n.both)) + (trend > 0 ? M.heroUp : trend < 0 ? M.heroDown : '');
  const body = [hasP ? M.bodyDays(n.both, p.both) : M.bodyDaysNew(n.both)];
  if (n.presence != null) body.push(hasP && p.presence != null ? M.bodyPres(f1(n.presence), f1(p.presence)) : M.bodyPresNew(f1(n.presence)));
  if (n.opened >= 2) body.push(n.sign * 2 < n.opened ? M.bodySignLow(n.sign, n.opened) : M.bodySignHigh(n.sign, n.opened));
  return { title, body };
}
const MR_C = { done: 'var(--mag)', partial: 'var(--plum)', no: 'var(--orange)' };
const chkLab = (st) => (st === 'na' ? T.chkNa : T.chk[st]);
// שורות פתק המטרות: הוויות עם אותו סימון בשורה אחת
function mirrorGoalRows(n) {
  const rows = []; const beings = {};
  n.goals.forEach((it) => {
    if (!it.st) return;
    if (it.kind === 'being') { (beings[it.st] = beings[it.st] || []).push(it.text); return; }
    const text = it.kind === 'belief' ? T.mr.belief : it.kind === 'habit' && filled((it.chips || [])[1]) ? `${it.text}, ${it.chips[1]}` : it.text;
    rows.push({ text, st: it.st, lab: it.kind === 'belief' ? T.chkBelief[it.st] : chkLab(it.st) });
  });
  ['done', 'partial', 'no'].filter((st) => beings[st]).reverse().forEach((st) => rows.unshift({ text: T.mr.beings(beings[st]), st, lab: T.chk[st] }));
  return rows;
}
function mirrorHtml(ws) {
  const n = weekNums(ws); const p = weekNums(addDays(ws, -7)); const M = T.mr; const hasP = p.opened > 0;
  if (!n.opened) return `<p class="hint">${M.empty}</p>`;
  const h = mirrorHero(n, p);
  const tr = (a, b, fmt = (x) => x) => (hasP && a != null && b != null && a !== b ? `<span class="mr-trend ${a > b ? 'up' : 'down'}">${a > b ? '▲' : '▼'} ${fmt(rnd1(Math.abs(a - b)))}</span>` : '');
  const counted = n.goals.filter((g) => g.st && g.st !== 'na'); const cnt = (st) => counted.filter((g) => g.st === st).length;
  const pct = (st) => (counted.length ? (100 * cnt(st)) / counted.length : 0);
  const res = Object.keys(D.weeks).filter((k) => k <= ws && (D.weeks[k].checks || {}).r).sort();
  return `<div class="mr-hero"><small>${M.heroSmall}</small><h2>${esc(h.title)}</h2><p>${h.body.map(esc).join(' ')}</p></div>
    ${card(`<div class="ct">${M.opened}</div><p class="kpi">${n.both} <small>${M.ofDays}</small>${tr(n.both, p.both)}</p>
      <div class="week" aria-hidden="true">${n.ds.map((x, i) => `<span><i class="${x.d.opened_at && x.d.closed_at ? 'f' : x.d.opened_at ? 'h' : ''}"></i>${T.days[i]}</span>`).join('')}</div>
      <p class="mr-vs">${[hasP ? M.prev(p.both) : '', n.best >= 2 ? M.longest(n.best) : ''].filter(Boolean).join(' · ')}</p>`)}
    ${n.presence != null ? card(`<div class="ct">${M.presence}</div><p class="kpi">${f1(n.presence)} <small>${M.of5}</small>${tr(n.presence, p.presence, f1)}</p>
      ${hasP && p.presence != null ? `<p class="mr-vs">${M.prev(f1(p.presence))}</p>` : ''}
      ${n.strong ? `<div class="mr-subs"><span>${esc(M.strong(n.strong.names))}</span><span class="v">${f1(n.strong.v)}</span><span>${esc(M.weak(n.weak.names))}</span><span class="v lo">${f1(n.weak.v)}</span></div>` : ''}`) : ''}
    <div class="cols">
      ${card(`<p class="mini">${n.sign}/${n.opened}</p><span class="lbl">${M.sign}</span>${hasP ? `<p class="mr-vs">${M.prevShort(`${p.sign}/${p.opened}`)}</p>` : ''}`)}
      ${card(`<p class="mini">${n.keyDone + n.keyPart}/${n.opened}</p><span class="lbl">${goalsMode() ? T.gMrKey : M.key}</span><p class="mr-vs">${M.keyCounts(n.keyDone, n.keyPart)}</p>`)}
      ${card(`<p class="mini">${n.back}</p><span class="lbl">${M.back}</span>`)}
      ${card(`<p class="mini">${n.late}</p><span class="lbl">${M.late}</span>`)}
    </div>
    ${counted.length ? card(`<div class="ct">${M.goals}</div><p class="kpi">${cnt('done')} <small>${M.goalsOf(counted.length)}</small></p>
      <div class="mr-stack" aria-hidden="true">${['done', 'partial', 'no'].map((st) => (cnt(st) ? `<span style="width:${pct(st)}%;background:${MR_C[st]}"></span>` : '')).join('')}</div>
      <div class="mr-leg">${['done', 'partial', 'no'].filter((st) => cnt(st)).map((st) => `<span><i style="background:${MR_C[st]}"></i>${T.chk[st]} ${cnt(st)}</span>`).join('')}</div>
      <div class="mr-items">${mirrorGoalRows(n).map((r) => `<div><span>${esc(r.text)}</span><span class="mr-st s-${r.st}">${esc(r.lab)}</span></div>`).join('')}</div>`) : ''}
    ${n.result && n.resultSt ? card(`<div class="ct">${M.result}</div><p class="it">${esc(n.result)}</p><span class="mr-tag">${esc(M.resultNow(M.resultSt[n.resultSt]))}</span>
      <div class="mr-dots" aria-hidden="true">${res.map((k) => { const v = D.weeks[k].checks.r; return `<i class="${v === 'done' ? 'on' : v === 'partial' ? 'half' : ''}"></i>`; }).join('')}</div>
      <p class="mr-vs">${M.dotsHint}${n.w.note_type ? ' ' + esc(M.noteType(T.noteType[n.w.note_type])) : ''}</p>`) : ''}`;
}
// אותו שיקוף כשורות טקסט, לסיכום שמורידים
function mirrorRows(ws) {
  const n = weekNums(ws); const p = weekNums(addDays(ws, -7)); const M = T.mr;
  if (!n.opened) return null;
  const h = mirrorHero(n, p);
  const rows = [[M.heroSmall, h.title + '. ' + h.body.join(' ')], [M.opened, `${n.both} ${M.ofDays}`]];
  if (n.presence != null) rows.push([M.presence, `${f1(n.presence)} ${M.of5}` + (n.strong ? `\n${M.strong(n.strong.names)} ${f1(n.strong.v)}\n${M.weak(n.weak.names)} ${f1(n.weak.v)}` : '')]);
  rows.push([M.sign, `${n.sign}/${n.opened}`], [goalsMode() ? T.gMrKey : M.key, `${n.keyDone + n.keyPart}/${n.opened} · ${M.keyCounts(n.keyDone, n.keyPart)}`], [M.back, String(n.back)], [M.late, String(n.late)]);
  const gr = mirrorGoalRows(n); if (gr.length) rows.push([M.goals, gr.map((r) => `${r.text} · ${r.lab}`).join('\n')]);
  if (n.result && n.resultSt) rows.push([M.result, `${n.result} · ${M.resultSt[n.resultSt]}`]);
  return { head: `${T.mr.title} · ${T.weekNum(weekNumber(ws))} · ${shortDate(ws)} - ${shortDate(addDays(ws, 6))}`, rows };
}
function renderMirror() {
  const ws = wsFromHash(); const nextWs = addDays(ws, 7);
  const cta = (D.weeks[ws] || {}).closed_at && !(D.weeks[nextWs] || {}).opened_at && ws < today()
    ? `<a class="btn" href="#/week/open?${nextWs}">${T.nextNoteCta}</a>` : '';
  shell(`${hd(`${T.weekNum(weekNumber(ws))} · ${shortDate(ws)} - ${shortDate(addDays(ws, 6))}`, T.mr.title, 'data')}
    ${mirrorHtml(ws)}${cta}<a class="btn2" href="#/week">${T.mr.back2week}</a>`, 'week');
}
const mirrorLink = (ws) => `<a class="btn2" href="#/week/mirror?${ws}">${T.mr.link}</a>`;

// ===== אוסף =====
// מה עזר לי לחזור להוויה: מה שתכננה בבוקר (recover) ומה שעזר בפועל בערב (back_help). שושי 18.11
const helpsEntries = (before = '9999') => Object.keys(D.days).filter((k) => k < before).sort().reverse()
  .map((k) => ({ k, d: D.days[k] })).filter((x) => filled(x.d.recover) || dayHelps(x.d).length);
function helpsBank(day) {
  const list = helpsEntries(day);
  const lines = [...new Set(list.flatMap((x) => [...dayHelps(x.d), x.d.recover]).filter(filled).map((s) => s.trim()))];
  return `<details class="qs"><summary>${esc(T.helpsBankTitle(lines.length))}</summary>
    ${lines.length ? `<ul>${lines.slice(0, 8).map((s) => `<li>${esc(s)}</li>`).join('')}</ul><a class="lnk" href="#/collection/helps">${T.helpsBankAll}</a>` : `<p class="hint">${T.helpsBankEmpty}</p>`}</details>`;
}
// האוסף (שושי 1.12): נבנה בכל תצוגה מכל מה שנכתב, ולכן הסדר חל גם על כל העבר.
// גילויים = ״גילוי להיות איתו״ ותובנה. חיזוקים = ״חיזוק ללכת איתו״. סטיקר הוא לא סוג: הכרטיס נשאר בסוג שלו ומקבל קישור לסטיקר
function collectionItems() {
  const items = [];
  Object.entries(D.days).forEach(([k, d]) => {
    const when = shortDate(k); const gifts = filled(d.hug_find) || filled(d.strength_find);
    const stk = (ok) => (ok && d.sticker ? '#/sticker/' + k : null);
    if (filled(d.hug_find)) items.push({ kind: 'insight', text: d.hug_find, when, sort: k + 'a1', link: stk(true) });
    if (filled(d.strength_find)) items.push({ kind: 'strength', text: d.strength_find, when, sort: k + 'a2', link: stk(true) });
    if (filled(d.insight)) items.push({ kind: 'insight', text: d.insight, when, sort: k + 'a3', link: stk(!gifts) });
    durOf(d).forEach((e) => {
      if (e.k === 'insight' && filled(e.text)) items.push({ kind: 'insight', label: T.collectionKinds.dinsight, text: e.text, when: `${when} · ${hhmm(e.at)}`, sort: k + 'a4' + e.at });
      if (e.k === 'plan' && filled(e.text)) items.push({ kind: 'notes', text: e.text, when: `${when} · ${hhmm(e.at)}`, sort: k + 'a5' + e.at });
    });
    if (filled(d.win_belief)) items.push({ kind: 'belief', text: d.win_belief, when, sort: k });
    const outs = dayOuts(d);
    if (outs.length) items.push({ kind: 'bank', blocks: outs, text: outs.map((b) => [b.sit, b.inner, b.thought, b.help].filter(filled).join(' ')).join(' '), when, sort: k + 'b' });
    const helps = dayHelps(d);
    if (filled(d.recover) || helps.length) items.push({ kind: 'helps', parts: [d.recover, helps.join('\n')], labels: T.helpsLabels, text: [d.recover, ...helps].filter(filled).join(' '), when, sort: k + 'c' });
  });
  Object.entries(D.weeks).forEach(([k, w]) => {
    if (filled(w.hands) && w.closed_at) items.push({ kind: 'debrief', text: w.hands, when: T.weekNum(weekNumber(k)), sort: k + 'z' });
    if (filled(w.win_belief)) items.push({ kind: 'belief', text: w.win_belief, when: T.weekNum(weekNumber(k)), sort: k + 'z' });
  });
  return items.sort((a, b) => (a.sort < b.sort ? 1 : -1));
}
// בנק החוויות מצטבר: ארבע רשימות, מכל הימים. כל משפט פעם אחת, עם התאריך האחרון שבו נכתב
function bankSums() {
  const L = [[], [], [], []]; const seen = [new Set(), new Set(), new Set(), new Set()];
  const add = (i, v, k, planned = false) => { if (!filled(v)) return; const t = String(v).trim(); if (seen[i].has(t)) return; seen[i].add(t); L[i].push({ t, when: shortDate(k), planned }); };
  Object.keys(D.days).sort().reverse().forEach((k) => { const d = D.days[k];
    dayOuts(d).forEach((b) => { add(0, b.sit, k); add(1, b.inner, k); add(2, b.thought, k); });
    dayHelps(d).forEach((h) => add(3, h, k)); add(3, d.recover, k, true);
  });
  return L;
}
// כרטיסי האוסף המאוירים: לכל סוג צבע, אייקון נייר ומירכאה גדולה (12.11)
// לכל אייקון תפקיד אחד (שושי 12.11): גילוי = התבוננות, מילים שנותנות כוח = השיחה עם האני העתידית, תחקיר = תחקיר. לסטיקר אין אייקון משלו
const COLL_ICON = { insight: 'reflect', belief: 'journey', debrief: 'debrief' };
const bankDl = (b) => `<dl class="ccard-bank">${[b.sit, b.inner, b.thought, b.help].map((p, i) => (filled(p) ? `<dt>${esc(T.bankLabels[i])}</dt><dd>${esc(p)}</dd>` : '')).join('')}</dl>`;
const collCard = (x, filter = 'all') => `<article class="ccard k-${x.kind}">
  <div class="ccard-top">${COLL_ICON[x.kind] ? `<img class="ccard-ico" src="img/icons/${COLL_ICON[x.kind]}.png" width="44" height="44" alt="" aria-hidden="true">` : ''}
    <span class="ccard-kind">${esc(x.label || T.collectionKinds[x.kind])}</span><span class="ccard-when">${esc(x.when)}</span></div>
  ${x.blocks ? x.blocks.map((b, i) => `${x.blocks.length > 1 ? `<p class="blkh">${T.outMoment(i + 1)}</p>` : ''}${bankDl(b)}`).join('')
    : x.parts ? `<dl class="ccard-bank">${x.parts.map((p, i) => filled(p) ? `<dt>${esc((x.labels || T.bankLabels)[i])}</dt><dd>${esc(p)}</dd>` : '').join('')}</dl>` : `<p class="ccard-tx">${esc(x.text)}</p>`}
  ${x.link ? `<a class="lnk" href="${x.link}?c=${filter}">${T.openSticker}</a>` : ''}
</article>`;
let bankView = 'days';
function renderCollection(filter = 'all', query = '') {
  const items = collectionItems();
  const show = items.filter((x) => (filter === 'all' || x.kind === filter || (filter === 'sticker' && x.link)) && (!query || x.text.includes(query)));
  const sums = filter === 'bank' && bankView === 'sum';
  let body = '';
  if (sums) {
    const L = bankSums().map((l) => l.filter((x) => !query || x.t.includes(query)));
    body = L.some((l) => l.length) ? `<div class="cgrid">${L.map((l, i) => (l.length ? `<section class="ccard k-bank bsum"><div class="ccard-top"><span class="ccard-kind">${esc(T.bankLists[i])}</span><span class="ccard-when">${l.length}</span></div>
      <ul class="blist">${l.map((x) => `<li><span>${esc(x.t)}</span><small>${x.planned ? esc(T.plannedTag) + ' · ' : ''}${esc(x.when)}</small></li>`).join('')}</ul></section>` : '')).join('')}</div>` : '';
  } else if (show.length) body = `<div class="cgrid">${show.map((x) => collCard(x, filter)).join('')}</div>`;
  shell(`${hd(T.collectionSub, T.collectionTitle, 'collection')}
    <div class="chips cflt" id="flt">${Object.entries(T.collectionFilters).map(([k, v]) => `<button type="button" class="${k === filter ? 'on' : ''}" aria-pressed="${k === filter}" data-f="${k}">${COLL_ICON[k] ? `<img src="img/icons/${COLL_ICON[k]}.png" width="22" height="22" alt="" aria-hidden="true">` : ''}${v}</button>`).join('')}</div>
    ${filter === 'bank' ? seg('bankview', bankView, Object.entries(T.bankViews)) : ''}
    ${items.length > 6 ? `<input class="search" type="search" id="sq" placeholder="${T.searchPh}" value="${esc(query)}" aria-label="${T.searchPh}">` : ''}
    ${body || `<div class="cempty"><img src="img/icons/collection.png" width="120" height="120" alt="" aria-hidden="true"><p class="hint">${T.collectionEmpty}</p></div>`}`, 'collection');
  $('#flt').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { history.replaceState(null, '', '#/collection/' + b.dataset.f); shell.last = location.hash; renderCollection(b.dataset.f, $('#sq')?.value || ''); } });
  $('[data-seg="bankview"]')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; bankView = b.dataset.v; renderCollection(filter, $('#sq')?.value || ''); });
  const sq = $('#sq'); if (sq) { sq.addEventListener('input', () => { const v = sq.value; clearTimeout(sq._t); sq._t = setTimeout(() => { renderCollection(filter, v); const n = $('#sq'); n.focus(); n.setSelectionRange(v.length, v.length); }, 300); }); }
}

// ===== הבסיס =====
const lessonLinks = (part) => {
  const L = CONFIG.LESSON_LINKS[part] || {};
  return `<div class="lessons">
    ${L.video ? `<a class="clip" href="${esc(L.video)}" target="_blank" rel="noopener"><i></i>${T.lessonLink}: ${esc(lessonName(L.lesson))}</a>` : `<span class="clip off"><i></i>${esc(lessonName(L.lesson || ''))}</span>`}
    ${L.workbook ? `<a class="clip" href="${esc(L.workbook)}" target="_blank" rel="noopener"><i></i>${T.workbookLink}</a>` : ''}</div>`;
};
function baseHtml() {
  const parts = [['future', c2() && !c3() ? futDone() && (!wkOpen(4) || areaDone()) : futureDone()], ['achievement', hasAchievement()], ['plan', hasPlan()], ['channels', channelsDone()]];
  const lockW = (k) => (c2() && WEEK_OF[k] && !wkOpen(WEEK_OF[k]) && !(c3() && C3_FREE.includes(k)) ? WEEK_OF[k] : 0); // מחזור 2: חלק שהשבוע שלו עוד לא נפתח (במחזור 3 הבסיס פתוח)
  const missing = parts.filter(([k, ok]) => !ok && !lockW(k));
  const f = F();
  const habits = (f.plan_habits || []).filter((h) => filled(h.text)); const once = (f.plan_once || []).filter((h) => filled(h.text));
  return `${missing.length === 1 ? `<div class="banner"><b>${T.missingOneTitle}</b>${T.baseMissingOne(T.baseParts[missing[0][0]])}</div>` : missing.length ? `<div class="banner">${T.baseMissingMany}</div>` : parts.some(([k]) => lockW(k)) ? '' : `<div class="banner soft">${T.baseFull}</div>`}
    ${card(parts.map(([k, ok]) => `<a class="check" href="#/base/${k}"><img class="ct-ico" src="img/icons/${k === 'future' ? 'journey' : k}.png" width="34" height="34" alt="" aria-hidden="true"><span>${T.baseParts[k]}${lockW(k) && !ok ? `<small class="c2sub">${esc(T.c2.trackLater(lockW(k)))}</small>` : ''}</span><i role="img" class="${ok ? 'ok' : lockW(k) ? 'c2lk' : 'no'}" aria-label="${ok ? T.partFull : lockW(k) ? esc(T.c2.trackLater(lockW(k))) : T.partMissing}"></i></a>`).join('') + (c3() ? `<a class="check" href="#/base/key"><img class="ct-ico" src="img/icons/open.png" width="34" height="34" alt="" aria-hidden="true"><span>${T.kbLabel}${filled(f.key_action_base) || levelOf() === 'full' ? '' : `<small class="c2sub">${esc(T.optional)}</small>`}</span><i role="img" class="${filled(f.key_action_base) ? 'ok' : 'no'}" aria-label="${filled(f.key_action_base) ? T.partFull : T.partMissing}"></i></a>` : ''))}
    ${c3() && hasBase() && levelOf() !== 'full' ? `<div class="banner soft">${goalsMode() ? T.levelUpFull : T.levelUpBanner} ${goalsMode() && !filled(f.key_action_base) ? `<a class="lnk" href="#/base/key">${T.kbPick}</a>` : `<a class="lnk" href="#/settings">${T.levelUpCta}</a>`}</div>` : ''}
    ${hasAchievement() ? card(`<div class="ct">${T.achievementLabel}</div><p class="ach">${achLine(f.achievement, f.achievement_date)}</p>
      <div class="chips" style="margin-top:10px">${Object.entries(T.achievementChecks).map(([k, v]) => `<button type="button" disabled class="${(f.achievement_checks || {})[k] ? 'on' : ''}">${v}</button>`).join('')}</div>
      <a class="lnk" href="#/base/achievement">${T.edit}</a>`) : ''}
    ${c2() && !c3() ? c3BaseCard() : ''}
    ${hasPlan() ? card(`<div class="ct">${T.basePlanTitle}</div>
      ${habits.map((h) => `<p class="it">${esc([h.text, h.amount, h.freq && h.freq + ' ' + T.times, h.days].filter(Boolean).join(' · '))}</p>`).join('')}
      ${once.map((h) => `<p class="it">${esc([h.date && shortDate(h.date), h.text].filter(Boolean).join(' · '))}</p>`).join('')}
      <a class="lnk" href="#/base/plan">${T.edit}</a>`) : ''}
    ${filled(f.key_action_base) && (c3() || levelOf() === 'full') ? card(`<div class="ct">${T.kbLabel}</div><p class="ach">${esc(f.key_action_base)}</p><a class="lnk" href="#/base/plan">${T.edit}</a>`) : ''}`;
}
function renderBasePart(part) {
  let toKey = part === 'key' && c3(); if (toKey) part = 'plan'; // 28.12: שורת ״פעולת המפתח שלי״ בבסיס של מחזור 3 פותחת את תוכנית הפעולה ישר בכרטיס שלה
  const m = JSON.parse(JSON.stringify(F()));
  ['plan_once', 'plan_habits', 'plan_support'].forEach((k) => { if (!m[k] || !m[k].length) m[k] = [{}]; });
  m.channels = m.channels || {}; m.achievement_checks = m.achievement_checks || {};
  // מחזור 2 (שלב 2, 6.12): ״למה דווקא״ והתמונה הספציפית ב-5 שדות נשמרים ב-c2_steps.area. התמונה מתחברת גם ל-future_specific
  const c2f = c2() && part === 'future';
  if (c2f && !visDone() && !wbDone('vis') && !(c3() && futureDone())) return renderVisFirst(); // 12.12: במחזור 3 מי שכבר כתבה אני עתידית נכנסת אליה גם לפני ההדמיה // 8.12: במסלול, האני העתידית נפתחת אחרי ההדמיה
  if (c2f) { m.c2a = JSON.parse(JSON.stringify(ST('area'))); if (!SPEC_KEYS.some((k) => filled(m.c2a[k])) && !filled(m.c2a.month) && filled(m.future_specific)) { m.c2a.result = m.future_specific; m.c2a.from_old = true; } }
  // 8.12: האני העתידי השלם (שבוע 2) בשלושה ממדים, ב-c2_steps.fut. מה שכתבה קודם בשדה האחד נכנס לתוצאות, כדי שלא תתחיל מדף ריק. הישן לא נמחק:
  // future_general מתעדכן רק כשיש משהו בממדים, ומורכב מהם (עם הכותרות)
  if (c2f) { m.c2u = JSON.parse(JSON.stringify(ST('fut'))); if (!FUT_KEYS.some((k) => filled(m.c2u[k])) && filled(m.future_general)) { m.c2u.res = m.future_general; m.c2u.from_old = true; } }
  // מחזור 2 (שלב 3, 6.12): הכיוון (שבוע 8) והדיוק (שבוע 9) של ההישג, ושלוש השאלות אחרי ארבעת הערוצים (שבוע 11) - ב-c2_steps (ach, chan)
  const c2h = c2() && part === 'achievement'; const c2ch = c2() && part === 'channels';
  if (c2h) { m.c2h = JSON.parse(JSON.stringify(ST('ach'))); m.c2h.opts = [...(m.c2h.opts || []), {}, {}, {}, {}].slice(0, 4); }
  if (c2ch) { m.c2c = JSON.parse(JSON.stringify(ST('chan'))); m.c2c.q = [...(m.c2c.q || []), '', '', ''].slice(0, 3); }
  // מחזור 2 (שלב 4, 6.12): הבדיקה החוזרת של ההישג (achre) ובדיקות פעולת המפתח (keyc), משבוע 15
  const c2r = c2h && wkOpen(15); const c2p = c2() && part === 'plan' && wkOpen(15);
  if (c2r) { m.c2r = JSON.parse(JSON.stringify(ST('achre'))); m.c2r.a = [...(m.c2r.a || []), '', '', ''].slice(0, 3); }
  if (c2p) { m.c2k = JSON.parse(JSON.stringify(ST('keyc'))); m.c2k.checks = m.c2k.checks || {}; }
  const save = (x) => { if (c2h || c2ch || c2p) { const { c2h: h, c2c: c, c2r: r, c2k: kk, ...rest } = x; if (c2h) api.saveStep('ach', h); if (c2r) api.saveStep('achre', r); if (c2ch) api.saveStep('chan', c); if (c2p) api.saveStep('keyc', kk); return api.saveFoundation(rest); }
    if (!c2f) return api.saveFoundation(x); const { c2a, c2u, ...rest } = x; api.saveStep('area', c2a); api.saveStep('fut', c2u);
    if (SPEC_KEYS.some((k) => filled(c2a[k])) || filled(c2a.month)) rest.future_specific = specCompose(c2a);
    if (FUT_KEYS.some((k) => filled(c2u[k]))) rest.future_general = futCompose(c2u); api.saveFoundation(rest); };
  const draw = () => {
    let body = '';
    if (c2f) body = visBeside() + futCard(m) + areaCard(m) + lessonLinks('future');
    else if (part === 'future') body = (c2() ? visBeside() : '') + card(`<div class="ct">${T.futureGeneral} ${helpBtn('future')}</div><p class="hint">${T.futureGeneralHint}</p>${ta('future_general', m.future_general, T.writeHere, 6)}`)
      + card(`<div class="ct">${T.futureArea}</div>${inp('future_area', m.future_area, T.futureAreaPh)}
        <div class="ct" style="margin-top:14px">${T.futureSpecific}</div><p class="hint">${T.futureSpecificHint}</p>${ta('future_specific', m.future_specific, T.writeHere, 6)}`) + lessonLinks('future');
    if (part === 'achievement') body = (c2h ? achDirCard(m) : '') + card(`<div class="ct">${T.achievementLabel} ${tag(1)} ${helpBtn('achievement')}</div><p class="hint">${T.achievementHint}</p>${ta('achievement', m.achievement, c2h ? T.c4.achPh : '', 3)}${c2h && !wkOpen(10) ? `<p class="hint">${esc(T.c4.firstNote)}</p>` : ''}
        <p class="q">${T.achievementDate}</p><p class="hint ${m.achievement_date && m.achievement_date < today() ? 'warn' : ''}">${T.achievementDateHint}</p>${inp('achievement_date', m.achievement_date, '', 'date')}${c2h ? calBtnHtml() : ''}`, '', 'ach')
      + (c2r ? achReCard(m) : '') + (c2h ? achFineCard(m) : '') + card(`<div class="ct">${T.achievementChecksTitle}</div><p class="hint">${T.checksHint}</p>
        <div class="chips" id="chk">${Object.entries(T.achievementChecks).map(([k, v]) => `<button type="button" aria-pressed="${!!m.achievement_checks[k]}" class="${m.achievement_checks[k] ? 'on' : ''}" data-c="${k}">${v}</button>`).join('')}</div>
        <details class="qs"><summary>${T.achievementQuestionsTitle}</summary><ol>${T.achievementQuestions.map((q) => `<li>${q}</li>`).join('')}</ol></details>`) + lessonLinks('achievement');
    if (part === 'plan') {
      const rowsOf = (key, cols) => `<div class="rows">${m[key].map((h, i) => `<div class="rowi">${i ? `<button type="button" class="x" data-del="${key}.${i}" aria-label="${T.removeLabel}">×</button>` : ''}${cols(h, i)}</div>`).join('')}</div><button type="button" class="more" data-add="${key}">${T.addRow}</button>`;
      body = `<p class="hint">${T.planHint} ${helpBtn('plan')}</p>`
        + card(`<div class="ct">${T.planHabits}</div>${rowsOf('plan_habits', (h, i) => `${inp(`plan_habits.${i}.text`, h.text, T.habitText)}<div class="row3" style="margin-top:8px">${inp(`plan_habits.${i}.amount`, h.amount, T.habitAmount)}${inp(`plan_habits.${i}.freq`, h.freq, T.habitFreq)}${inp(`plan_habits.${i}.days`, h.days, T.habitDays)}</div>`)}`, '', 'plan')
        + card(`<div class="ct">${T.planOnce}</div>${rowsOf('plan_once', (h, i) => `<div class="row3" style="grid-template-columns:2fr 1fr">${inp(`plan_once.${i}.text`, h.text, T.onceText)}${inp(`plan_once.${i}.date`, h.date, '', 'date')}</div>`)}`)
        + card(`<div class="ct">${T.planSupport}</div>${rowsOf('plan_support', (h, i) => inp(`plan_support.${i}.text`, h.text, T.onceText))}`)
        // פעולת המפתח נלמדת רק משיעור 15: הכרטיס מוצג רק ביומן המלא (שושי 30.11). מה שכבר נבחר נשמר
        + (levelOf() !== 'full' && !(c2() && (c3() || wkOpen(15))) ? '' : (() => { const opts = planActs(m); const cur = String(m.key_action_base || '').trim();
          return card(`<div class="ct">${T.kbTitle}</div><p class="hint">${opts.length ? T.kbHint : T.kbEmpty}</p>
            ${opts.length ? `<div class="chips kopts" id="kbopts">${opts.map((o) => `<button type="button" aria-pressed="${o === cur}" class="${o === cur ? 'on' : ''}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}
            ${inp('key_action_base', opts.includes(cur) ? '' : cur, T.kbOwnPh, 'text', 'id="kbown"')}`, 'kbcard', 'kb'); })()) + (c2p ? keyCheckCard(m) : '')
        + lessonLinks('plan');
    }
    if (part === 'channels') body = `<p class="hint">${T.channelsHint} ${helpBtn('channels')}</p>` + Object.entries(T.planChannels).map(([k, c]) => card(`<div class="ct">${c.name}</div><p class="hint">${c.q}</p>
        <div class="row3" style="grid-template-columns:1fr 3fr">${inp(`channels.${k}.score`, (m.channels[k] || {}).score, '1-10', 'number', 'min="1" max="10" inputmode="numeric"')}${inp(`channels.${k}.note`, (m.channels[k] || {}).note, T.channelNotePh)}</div>`)).join('') + (c2ch ? chanMoreCard(m) : '') + lessonLinks('channels');
    shell(`${hd(T.baseTitle, T.baseParts[part] || '', ['future', 'achievement', 'plan', 'channels'].includes(part) ? (part === 'future' ? 'journey' : part) : '')}${body}${fbSlot({ future: 'st3', achievement: 'st13', plan: 'st15', channels: 'st16' }[part])}
      <button class="btn" id="done">${T.saveBase}</button><a class="btn2" href="#/base">${T.backBase}</a>`, 'base');
    if (toKey) { toKey = false; $('[data-req="kb"]')?.scrollIntoView({ block: 'start' }); }
    const flushNow = bindForm(m, save);
    $('#c5cal')?.addEventListener('click', () => { flushNow(); icsDownload(m.achievement_date, m.achievement); });
    $('#kcchk')?.addEventListener('click', (e) => { const b = e.target.closest('[data-kc]'); if (!b) return; const k = b.dataset.kc; m.c2k.checks[k] = !m.c2k.checks[k]; b.classList.toggle('on', !!m.c2k.checks[k]); b.setAttribute('aria-pressed', !!m.c2k.checks[k]); save(m); });
    $$('[data-add]').forEach((b) => b.addEventListener('click', () => { flushNow(); const k = b.dataset.add; m[k].push({}); draw(); $(`[data-k="${k}.${m[k].length - 1}.text"]`)?.focus(); }));
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => { flushNow(); const [k, i] = b.dataset.del.split('.'); m[k].splice(+i, 1); save(m); draw(); }));
    // בחירת פעולת המפתח בבסיס: לחיצה בוחרת, לחיצה שנייה מבטלת. כתיבה חופשית מחליפה את הבחירה
    $('#kbopts')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const o = b.dataset.o; m.key_action_base = m.key_action_base === o ? '' : o;
      $$('#kbopts button').forEach((x) => { const on = x.dataset.o === m.key_action_base; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); const own = $('#kbown'); if (own) own.value = ''; save(m); });
    $('#kbown')?.addEventListener('input', () => $$('#kbopts button').forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-pressed', false); }));
    $('#chk')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.c; m.achievement_checks[k] = !m.achievement_checks[k]; b.classList.toggle('on'); b.setAttribute('aria-pressed', m.achievement_checks[k]); save(m); });
    $('#done').addEventListener('click', () => { flushNow(); toast(T.saved); go('#/base'); });
  };
  if (!T.baseParts[part]) return go('#/base');
  draw();
}

// ===== מדריך ״איך בוחרים הוויה בבוקר״ (שושי אישרה תוכן ועיצוב 30.11). הטקסטים ב-T.bg, העיצוב ב-hg- ב-app.css =====
const bgTx = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const bgBtn = () => `<a class="hg-btn" href="#/being-guide"><img src="img/note/art-morning-window.png" width="64" height="58" alt="" aria-hidden="true"><span><b>${esc(T.bg.btnTitle)}</b><small>${esc(T.bg.btnSub)}</small></span><span class="ar" aria-hidden="true">&#8249;</span></a>`;
function renderBeingGuide() {
  const g = T.bg;
  // חוזרים לפתיחת היום שממנה הגיעו (כמו במסכי הדיוק)
  let back = null;
  try { back = JSON.parse(sessionStorage.getItem('ls-work')); } catch {}
  if (!Array.isArray(back) || back[1] !== 'open') back = ['#/open/' + today(), 'open'];
  if (c2() && gate('practice')) back = ['#/weeks', '']; // מחזור 2 לפני שבוע 6: חוזרים לשבועות
  const ps = (a) => (a || []).map((x) => `<p class="hg-p">${bgTx(x)}</p>`).join('');
  const note = (x) => (x ? `<p class="hg-note">${bgTx(x)}</p>` : '');
  const qs = (a, cls = '') => `<ul class="hg-q${cls}">${a.map((x) => `<li>${bgTx(x)}</li>`).join('')}</ul>`;
  const sec = (n, title, after = '', before = '') => `<div class="hg-sec">${before}${n ? `<span class="n">${n}</span>` : ''}<h2>${esc(title)}</h2>${after}</div>`;
  const ICO = { future: '<img src="img/icons/journey.png" width="40" height="42" alt="" aria-hidden="true">' };
  shell(`<div class="hg-hero"><img src="img/note/art-morning-sun.png" width="150" height="131" alt="" aria-hidden="true"><h1>${esc(g.title)}</h1><p>${bgTx(g.intro)}</p></div>
    <div class="hg-quick"><h2>${esc(g.quickTitle)}</h2><p class="hint">${esc(g.quickHint)}</p><ol>${g.quick.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
    <p class="hg-deeper">${esc(g.deeper)}<span aria-hidden="true">&#8964;</span></p>
    ${sec(0, g.whatTitle)}${card(`${ps(g.what)}${note(g.whatNote)}`)}
    ${g.sections.map((s, i) => `${sec(i + 1, s.title, ICO[s.icon] || '')}${card(`${qs(s.qs)}${note(s.note)}`)}`).join('')}
    ${sec(g.sections.length + 1, g.waysTitle)}
    <div class="hg-ways">${g.ways.map((w, i) => `<div class="hg-way${i ? ' b' : ''}"><span class="lb">${esc(w.lb)}</span><h3>${esc(w.title)}</h3>${ps(w.ps)}</div>`).join('')}</div>
    <section class="card" style="margin-top:12px"><div class="ct">${esc(g.exTitle)}</div><p class="hg-p">${bgTx(g.exText)}</p>
      <div class="hg-ex">${g.examples.map(([a, b, c]) => `<div>${esc(a)} <span class="ar" aria-hidden="true">&#8592;</span> <b>${esc(b)}</b>${esc(c || '')}</div>`).join('')}</div></section>
    ${sec(g.sections.length + 2, g.checkTitle)}${card(`${qs(g.checks, ' hg-check')}${note(g.checkNote)}`)}
    ${sec(0, g.longTitle, '', '<img src="img/note/art-book.png" width="40" height="39" alt="" aria-hidden="true">')}${card(ps(g.long))}
    ${g.cards.map((c) => card(`<div class="ct">${esc(c.title)}</div>${ps(c.ps)}${note(c.note)}`)).join('')}
    <div class="hg-gold" style="margin-top:22px"><img src="img/note/art-rays.png" width="110" height="110" alt="" aria-hidden="true"><h2>${esc(g.goldTitle)}</h2><p class="big">${esc(g.goldBig)}</p>${ps(g.gold)}</div>
    <div class="hg-close">${g.close.map((x) => `<p>${bgTx(x)}</p>`).join('')}<p class="sig">${esc(g.sig)}</p></div>
    <a class="btn" href="${esc(back[0])}">${back[1] === 'open' ? T.backTo.open : T.c2.toWeeks}</a>`, 'today');
}

// ===== איך לדייק =====
function renderRefine(tab) {
  let back = ['#/today', ''];
  try { back = JSON.parse(sessionStorage.getItem('ls-work')) || back; } catch {}
  const backBtn = `<a class="btn" href="${esc(back[0])}">${T.backTo[back[1]] || T.backToday}</a>`;
  shell(`${hd(T.refineSub, T.refineTitle)}
    <div class="chips">${Object.entries(T.refineTabs).map(([k, v]) => `<a class="btn2" style="width:auto;margin:0;${k === tab ? 'background:var(--plum);color:var(--cream)' : ''}" href="#/refine/${k}">${v}</a>`).join('')}</div>
    ${(T.refine[tab] || []).map((x) => card(`<p class="it"><small>${esc(x.l)}</small>${esc(x.t)}</p>`)).join('')}
    ${backBtn}`, 'today');
}

// ===== הגדרות =====
function renderSettings() {
  const p = P();
  shell(`${hd('', T.settingsTitle, 'settings')}
    ${card(`<label class="q" for="nm">${T.myName}</label><input id="nm" type="text" value="${esc(p.full_name)}">`)}
    ${needsConsent() ? `<section class="card" id="ccset" hidden><div class="ct">${esc(T.cc.title)}</div><button class="btn2" type="button" id="ccopen">${esc(T.cc.go)}</button></section>` : ''}
    ${c2() || p.coach_consent_at ? '' : card(`<div class="ct">${p.share_journal ? T.shareStatusOn : T.shareStatusOff}</div><button class="btn2" id="sh">${p.share_journal ? T.shareToggleOn : T.shareToggleOff}</button>`)}
    ${card(`<div class="ct">${T.levelSettingsTitle}</div>${levelPick(levelOf())}${lvMissingHtml()}<p class="hint">${T.levelSettingsHint}</p>`)}
    ${WFB_ON ? card(`<div class="ct">${T.fbSettingsTitle}</div><p class="hint">${fbActive() ? T.fbOnStatus : T.fbOffStatus}</p><div class="btnrow"><button class="btn2" id="wfb">${fbActive() ? T.fbTurnOff : T.fbTurnOn}</button>${WFB().length ? `<a class="btn2" href="#/reflect">${T.fbNav}</a>` : ''}</div>`) : ''}
    ${card(`<div class="ct">${T.langTitle}</div>${seg('lang', curL, [['he', 'עברית'], ['es', 'Español']])}`)}
    ${isEs() ? '' : card(`<div class="ct">${T.genderTitle}</div>${seg('gender', p.gender === 'm' ? 'm' : 'f', [['f', T.genderF], ['m', T.genderM]])}`)}
    ${card(`<div class="ct">${T.pinTitle} ${tag(0)}</div><p class="hint">${p.pin_hash ? T.pinOnHint : T.pinOffHint}</p>
      <div class="btnrow"><a class="btn2" href="#/settings/pin">${p.pin_hash ? T.pinChange : T.pinSet}</a>${p.pin_hash ? `<button class="btn2" id="pinoff">${T.pinRemove}</button>` : ''}</div>`)}
    ${card(`<div class="ct">${T.installTitle}</div><p class="hint">${T.installIos}</p><p class="hint">${T.installAndroid}</p>`)}
    <button class="btn2" type="button" id="jpdf">${T.journalPdf}</button>
    ${p.is_admin ? `<a class="btn dark" href="#/admin">${T.adminLink}</a>` : ''}
    <button class="btn2" id="out">${T.logout}</button>
    <p class="hint" style="text-align:center">${esc(p.email || '')}</p>`, '');
  let t; $('#nm').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => api.saveProfile({ full_name: e.target.value.trim() }), 700); });
  $('#sh')?.addEventListener('click', () => { api.saveProfile({ share_journal: !p.share_journal }); toast(T.saved); renderSettings(); });
  // 8.12 ערב: ״אפשר לאשר גם אחר כך״ - דרך יזומה לפתוח את ההודעה הקופצת. מוצג רק כשהשרת אומר שאוריה זמינה לה (בפיילוט - רק למי שבפיילוט)
  if (needsConsent()) { try { if (window.Coach && coachInit()) window.Coach.status().then((code) => { const c = $('#ccset'); if (c && (code === 'ok' || code === 'no_consent')) c.hidden = false; }).catch(() => {}); } catch {} }
  $('#ccopen')?.addEventListener('click', () => consentPop(true));
  wirePdf($('#jpdf')); // 13.12: ההגדרות מורידות את היומן כ-PDF ישר, בלי להציג שוב את הנתונים (הדשבורד החי בהתקדמות)
  const lv = { level: levelOf(), gender: p.gender === 'm' ? 'm' : 'f', lang: curL }; bindForm(lv, () => {});
  $('#wfb')?.addEventListener('click', () => { api.saveProfile({ weekly_fb: fbActive() ? 'off' : 'on' }); toast(T.saved); renderSettings(); });
  $('[data-seg="lang"]').addEventListener('pick', (e) => { api.saveProfile({ lang: e.detail }); applyLook(curG, e.detail); renderSettings(); toast(T.saved); });
  $('[data-seg="gender"]')?.addEventListener('pick', (e) => { api.saveProfile({ gender: e.detail }); applyGender(e.detail); renderSettings(); toast(T.saved); });
  $('[data-seg="level"]').addEventListener('pick', (e) => { api.saveProfile({ level: e.detail }); toast(T.saved); });
  $('#pinoff')?.addEventListener('click', () => { if (!confirm(T.pinRemoveQ)) return; api.saveProfile({ pin_hash: null }); toast(T.pinRemoved); renderSettings(); });
  $('#out').addEventListener('click', async () => { await api.logout(); setUnlocked(false); D = null; go('#/'); });
}

// ===== משוב בהתנסות =====
function renderFeedback() {
  const m = {};
  shell(`${hd('', T.feedbackTitle, 'feedback')}
    ${T.feedbackQs.map((q, i) => card(`<p class="q">${q}</p>${ta('q' + i, '', T.writeHere, 3)}`)).join('')}
    <button class="btn" id="send">${T.feedbackSend}</button><button class="btn2" id="later">${T.feedbackLater}</button>`, 'today');
  bindForm(m, () => {});
  $('#send').addEventListener('click', () => {
    const answers = T.feedbackQs.map((q, i) => ({ q, a: m['q' + i] || '' }));
    if (!answers.some((x) => filled(x.a))) return toast(T.feedbackEmpty);
    api.sendFeedback(answers); toast(T.feedbackThanks); go('#/today');
  });
  $('#later').addEventListener('click', () => { api.setFeedbackState('later:' + today()); go('#/today'); });
}

// ===== מסך ״אין מנוי פעיל״ (10.12, שושי) =====
// למי שאין לה גישה (offerActive). בלי מחיר, תאריכים וספירה. שני כפתורי קשר (CONFIG.CONTACT_WA / CONTACT_MAIL), ו״כבר הצטרפת?״ עם הבדיקה האוטומטית.
// מי שיש לה גישה לא מגיעה לכאן (קישור ישיר #/offer מחזיר ל״היום״)
function renderOffer() {
  if (!offerActive()) return go('#/today');
  sessionStorage.setItem('offerSeen', today());
  shell(`${hd('', T.offerTitle, 'club')}
    ${card(`<p class="ins">${T.offerSub}</p>
      <div class="offerct">${CONFIG.CONTACT_WA ? `<a class="btn" href="${esc(CONFIG.CONTACT_WA)}" target="_blank" rel="noopener">${esc(T.offerWa)}</a>` : ''}
      ${CONFIG.CONTACT_MAIL ? `<a class="btn2" href="${esc(CONFIG.CONTACT_MAIL)}">${esc(T.offerMail)}</a>` : ''}</div>`)}
    ${card(`<p class="q">${T.offerPaidQ}</p><p class="hint">${esc(T.offerPaidHint(P().email || ''))}</p>
      <button class="btn2" id="paidChk" type="button">${T.offerPaidBtn}</button><p class="hint" id="paidMsg" role="status" aria-live="polite"></p>`)}
    <a class="btn2" href="#/summary">${T.journalPdf}</a>
    <a class="btn2" href="#/settings">${T.settingsTitle}</a>`, 'locked');
  if (!offerActive()) return;
  // מי ששילמה: בודקים מול השרת אם הגישה כבר נפתחה - בלחיצה, וגם לבד כל דקה כל עוד המסך פתוח (23.11)
  const b = $('#paidChk');
  if (b) b.addEventListener('click', () => offerCheck(true));
  clearInterval(offerTimer);
  offerTimer = setInterval(() => {
    if (!(location.hash || '').startsWith('#/offer')) return clearInterval(offerTimer);
    if (!document.hidden) offerCheck(false);
  }, 60e3);
}
let offerTimer = 0, offerBusy = false;
async function offerCheck(manual) {
  if (offerBusy) return; offerBusy = true;
  const b = $('#paidChk'), m = $('#paidMsg');
  if (manual && b) { b.disabled = true; b.textContent = T.offerPaidChecking; }
  try { D = await api.load(); } catch {}
  offerBusy = false;
  if (!offerActive()) { clearInterval(offerTimer); toast(T.offerPaidOpen); return go('#/today'); }
  if (manual && b) { b.disabled = false; b.textContent = T.offerPaidBtn; if (m) m.textContent = T.offerPaidNotYet; }
}

// ===== התנסות: מסך קופץ יומי, קובץ הדף, וסיכום מעוצב להורדה (שושי 21.11) =====
const offerLink = () => CONFIG.OFFER_LINK[kindOf()] || CONFIG.OFFER_LINK.graduate;
const offerPdfLink = () => { const f = (CONFIG.OFFER_PDF || {})[kindOf()] || (CONFIG.OFFER_PDF || {}).graduate; return f ? `<p class="hint" style="margin-top:10px;text-align:center"><a class="lnk" href="${esc(f)}" target="_blank" rel="noopener" download>${T.offerPdf}</a></p>` : ''; };
function maybeTrialPop() {
  const left = trialLeft(); if (!left || left < 1) return;
  let seen = null; try { seen = localStorage.getItem('ls-pop'); } catch {}
  if (seen === today() || document.querySelector('.modal.trialpop')) return;
  try { localStorage.setItem('ls-pop', today()); } catch {}
  const opener = document.activeElement;
  const m = document.createElement('div'); m.className = 'modal trialpop';
  m.innerHTML = `<div class="sheet help-card" role="dialog" aria-modal="true" aria-labelledby="tpt">
    <button class="close" type="button" aria-label="${T.trialPopStay}">×</button>
    <img src="${esc(CONFIG.MORNING_ART || 'img/note/art-morning-window.png')}" alt="" aria-hidden="true" style="display:block;width:120px;height:auto;margin:0 auto 8px">
    <h2 id="tpt">${esc(T.trialPopTitle(left))}</h2>
    <p>${esc(T.trialPopBody)}</p>
    <a class="btn" href="${esc(offerLink())}" target="_blank" rel="noopener">${T.trialPopCta}</a>
    ${offerPdfLink()}
    <button class="btn2" type="button" id="tpstay">${T.trialPopStay}</button></div>`;
  const close = () => { document.removeEventListener('keydown', onKey); m.remove(); opener?.focus?.({ preventScroll: true }); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('.close') || e.target.id === 'tpstay') close(); });
  document.body.appendChild(m); $('#tpstay', m).focus();
}
// סיכום מעוצב של כל מה שכתבה בשבוע ההתנסות, עם כפתור להורדה כ-PDF
function journalData() {
  const f = F(); const p = P();
  const ks = Object.keys(D.days).sort().filter((k) => { const d = D.days[k]; return d.opened_at || d.closed_at; });
  const J = T.jr, st = J.st;
  const rows = (list) => list.filter(([, v]) => filled(v)).map(([l, v]) => [l, String(v).trim()]);
  const sections = [];
  const base = rows([[T.convPick.future, f.future_general], [J.specific, f.future_specific],
    [J.achievement, f.achievement ? f.achievement + (f.achievement_date ? ' · ' + J.until + ' ' + shortDate(f.achievement_date) : '') : '']]);
  if (base.length) sections.push({ head: T.baseTitle, rows: base });
  // השבוע שלך במספרים, לכל שבוע שבו נפתח לפחות יום (שושי 22.11)
  [...new Set(ks.filter((k) => D.days[k].opened_at).map(weekStart))].forEach((ws) => { const m = mirrorRows(ws); if (m) sections.push(m); });
  ks.forEach((k) => { const d = D.days[k];
    const r = rows([
      [J.being, d.being ? d.being + ((d.sub_beings || []).filter(Boolean).length ? ' · ' + d.sub_beings.filter(Boolean).join(', ') : '') : ''],
      [J.why, d.why_today],
      [J.sign, d.being_sign ? d.being_sign + (d.sign_status ? ' · ' + (st[d.sign_status] || '') : '') : ''],
      [fullMode() ? J.keyAction : goalsMode() ? T.gKeyLabel : J.myAction, d.key_action ? d.key_action + (kmReported(d.key_m) ? ' · ' + kmRead(d.key_m) : '') + (d.key_status ? ' · ' + (st[d.key_status] || '') : '') : ''],
      [J.derail, d.may_derail], [J.recover, d.recover],
      [J.moment, d.win_belief], [T.pdfWords, (d.deep || {}).words ? T.wordsRate[d.deep.words] || '' : ''],
      [T.pdfDuring, durOf(d).map((e) => `${hhmm(e.at)} · ${T.duringParts[e.k][0]}: ${durText(e)}`).join('\n')],
      [J.howDay, d.day_how],
      [J.beingFound, d.being_found],
      [J.whatOut, outBlocks(d).map((b) => [b.sit, b.inner, b.thought].filter(filled).join('\n')).filter(Boolean).join('\n\n')],
      [J.whatHelped, outBlocks(d).map((b) => b.help).filter(filled).join('\n')], [J.thanks, d.thanks],
      [T.futTitle, (d.deep || {}).future], [J.insight, d.insight], [J.hug, d.hug_find], [J.strength, d.strength_find]]);
    if (r.length) sections.push({ head: dayLabel(k), rows: r }); });
  const sub = (p.full_name || '') + (ks.length ? ' · ' + shortDate(ks[0]) + ' - ' + shortDate(ks[ks.length - 1]) : '');
  return { title: T.journalTitle, sub, sections, footer: isEs() ? `${T.appName} · ${TES.img.withSig}` : (CONFIG.NOTE_APP_NAME || T.appName) + ' · עם ' + (CONFIG.NOTE_SIGNATURE || 'שושי זליקוביץ׳') };
}
function journalHtml() {
  const j = journalData();
  return `<div class="journal" id="journal">
    <header class="jhd"><img src="${esc(CONFIG.NOTE_LOGO || 'img/aro-wide.png')}" alt="${esc(T.appName)}" width="260" height="70"><img class="jart" src="${esc(CONFIG.NOTE_ART || 'img/note/art-book.png')}" alt="" aria-hidden="true" width="150" height="150"></header>
    <h1>${esc(j.title)}</h1><p class="jsub">${esc(j.sub)}</p>
    ${j.sections.map((sec) => `<section class="jsec"><h2>${esc(sec.head)}</h2>${sec.rows.map(([l, v]) => `<div class="jrow"><span class="jl">${esc(l)}</span><p>${esc(v).replace(/\n/g, '<br>')}</p></div>`).join('')}</section>`).join('') || `<p class="hint">${esc(T.noDataYet)}</p>`}
    <footer class="jft">${esc(j.footer)}</footer>
  </div>`;
}
async function journalPdfBlob() {
  if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const pages = await journalPages(journalData());
  const pdf = new window.jspdf.jsPDF({ unit: 'px', format: [1240, 1754], hotfixes: ['px_scaling'] });
  pages.forEach((cv, i) => { if (i) pdf.addPage([1240, 1754]); pdf.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 1240, 1754); });
  return pdf.output('blob');
}
function renderSummary() {
  shell(`${journalHtml()}
    <button class="btn" type="button" id="jpdf">${T.journalPdf}</button>
    <a class="btn2" href="${offerActive() ? '#/offer' : '#/today'}">${offerActive() ? T.back : T.backToday}</a>`, offerActive() ? 'locked' : '');
  wirePdf($('#jpdf'));
}
function wirePdf(btn) {
  btn?.addEventListener('click', async (e) => {
    const b = e.currentTarget; const label = b.textContent; b.disabled = true; b.textContent = T.journalSaving;
    try {
      const blob = await journalPdfBlob();
      const file = new File([blob], `${T.fnJournal}.pdf`, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} }
      else { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
    } catch { toast(T.saveFailed || T.fileFail); }
    b.disabled = false; b.textContent = label;
  });
}

// ===== התקנה כאפליקציה =====
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
render();
