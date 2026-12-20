// פורטל השיעורים של אשה רוצה עושה. שני מסכים: כל השיעורים (#/) ושיעור (#/l/9).
import { PCONFIG } from './config.js?v=3d969f938b';
import { T, TES } from './content.js?v=3d969f938b';
import { LESSONS, STAGES, stageOf, lesson, AFTER, DO_HREF, STEP } from './lessons.js?v=3d969f938b';
import { store } from './store.js?v=3d969f938b';

const root = document.getElementById('portal');
const qs = new URLSearchParams(location.search);
const STYLE = ['a', 'b', 'c'].includes(qs.get('style')) ? qs.get('style') : PCONFIG.STYLE;
document.body.classList.add('st-' + STYLE);

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dm = (iso) => { const [, m, d] = iso.split('-'); return `${+d}.${+m}`; };
const $ = (s) => root.querySelector(s);
let AT = null; // הטקסטים של האפליקציה (שמות השלבים והמסכים), נטענים אחרי הכניסה

// ===== שפה (13.12): ספרדית למי שבחרה ספרדית באפליקציה =====
const HE = { ...T };
const HE_TITLES = LESSONS.map((l) => l.title);
const HE_STAGES = STAGES.map((s) => s.name);
function applyLang(l) {
  Object.keys(T).forEach((k) => { T[k] = HE[k]; });
  if (l === 'es') Object.assign(T, TES);
  document.documentElement.lang = l === 'es' ? 'es' : 'he';
  document.documentElement.dir = l === 'es' ? 'ltr' : 'rtl';
  document.body.classList.toggle('es', l === 'es');
  LESSONS.forEach((x, i) => { x.title = l === 'es' && AT && AT.c2 && AT.c2.titles ? AT.c2.titles[i] : HE_TITLES[i]; });
  STAGES.forEach((x, i) => { x.name = l === 'es' ? TES.stageNames[i] : HE_STAGES[i]; });
}
applyLang(store.lang());

// ===== סנכרון עם המסלול באפליקציה (13.12, מחזור 2 ו-3) =====
// הפורטל לא מחשב מה הושלם. האפליקציה שומרת בשרת (track_status.todo) אילו שלבים עוד לא הושלמו ובאיזה שבוע כל אחד,
// ואילו שבועות נפתחו (cohort_weeks). שיעור n נפתח בפורטל כמו שבוע n באפליקציה: אחרי השבוע שלפניו, וכשהשלבים של השבועות הקודמים הושלמו.
const curW = (cw) => { let n = 0; for (let i = 1; i <= 25; i++) { if (cw[i]) n = i; else break; } return n; };
function missFor(n) { // מפתחות השלבים שחסרים לפני שיעור n. null = אין מידע מהאפליקציה (ואז לא נועלים)
  const t = store.track(); const ts = (t && t.ts) || {};
  if (Array.isArray(ts.todo)) return ts.todo.map((x) => String(x).split(':')).filter(([k, w]) => STEP[k] && +w < n).map(([k]) => k);
  if (t && +ts.w === curW(t.cw) && n === curW(t.cw) + 1 && Array.isArray(ts.miss)) return ts.miss.filter((k) => STEP[k]);
  return null;
}
// null = פתוח. { kind: 'need' | 'order' | 'wait', n, b, miss, date }
// 20.12 (שושי): ״כולן עברו את התוכנית. לכולן גישה לפורטל ללא הגבלה, כל השיעורים פתוחים.״ נעילה בפורטל רק במחזור 2.
// מחזור 3 (בוגרות וחברות מועדון שאישרו) - הכול פתוח כאן; השלבים באפליקציה עדיין נפתחים לפי מה שהושלם (autoUnlock בודק השלמה).
function lockOf(n) {
  const t = store.track(); if (!t || t.cohort !== 2) return null;
  const cur = curW(t.cw); const b = cur + 1;
  if (n <= cur) return null;
  const miss = missFor(b);
  if (n === b) return miss && miss.length && !store.isWatched(n) ? { kind: 'need', n, b, miss } : null;
  if (!store.isWatched(b)) return { kind: 'order', n, b };
  if (miss && miss.length) return { kind: 'need', n, b, miss };
  return { kind: 'wait', n, b, date: store.opensOn(cur) };
}
const locked = (n) => !!lockOf(n) && !(store.me() && store.me().is_admin);
// צפתה בשיעור, והמשימות שלפניו הושלמו: פותחים את השבוע באפליקציה (אותה פונקציה בשרת, אותם כללים: שבוע קודם, המתנה במחזור 2)
async function autoUnlock() {
  const t = store.track(); if (!t) return;
  for (let i = 0; i < 25; i++) {
    const b = curW(t.cw) + 1; const miss = missFor(b);
    if (b > 25 || !store.isWatched(b) || !miss || miss.length) return;
    if ((await store.unlock(b)) !== true) return;
  }
}

// אייקונים: סימן אחד מלא, בלי קווים דקים
const IC = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.6 17.2 4.4 12l2.1-2.1 3.1 3.1 7.9-7.9 2.1 2.1z" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="currentColor"/><path d="M19 15v18l15-9z" fill="var(--cream)"/></svg>',
  workbook: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 10c6-2 13-2 19 2v28c-6-4-13-4-19-2z" fill="currentColor"/><path d="M44 10c-6-2-13-2-19 2v28c6-4 13-4 19-2z" fill="currentColor" opacity=".72"/></svg>',
  slides: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="7" width="40" height="27" rx="5" fill="currentColor"/><rect x="21" y="34" width="6" height="7" fill="currentColor" opacity=".72"/><rect x="13" y="40" width="22" height="4" rx="2" fill="currentColor" opacity=".72"/></svg>',
  summary: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 4h20l10 10v26a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="currentColor"/><path d="M30 4v8a2 2 0 0 0 2 2h8z" fill="var(--cream)" opacity=".55"/></svg>',
  arrowR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zm2 0h6V8a3 3 0 0 0-6 0z" fill="currentColor"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const logo = `<img class="logo" src="img/aro-wide-400.png" width="400" height="106" alt="אשה רוצה עושה">`;

function header(on) {
  return `<header class="bar"><div class="bar-in">
    <a class="brand" href="#/" aria-label="${esc(T.navLessons)}">${logo}</a>
    <nav class="nav">
      <a href="#/" class="${on === 'list' ? 'on' : ''}">${esc(T.navLessons)}</a>
      ${store.me() && store.me().is_admin ? `<a href="#/admin" class="adm-link${on === 'admin' ? ' on' : ''}">${esc(T.navAdmin)}</a>` : ''}
      <a href="${PCONFIG.APP_URL}" class="app-link">${esc(T.navApp)}</a>
    </nav>
  </div></header>
  ${store.demo ? `<div class="demo-note">${esc(T.demo)}</div>` : ''}`;
}

const nextLesson = () => LESSONS.find((l) => !store.isWatched(l.n));

function card(l, cur) {
  const w = store.isWatched(l.n); const lk = !w && locked(l.n);
  return `<a class="lc${w ? ' w' : ''}${cur ? ' cur' : ''}${lk ? ' lk' : ''}" href="#/l/${l.n}">
    <span class="num">${l.n}</span>
    <span class="lt"><b>${esc(l.title)}</b>${lk ? `<small class="lk-tag">${IC.lock}${esc(T.lock.tag)}</small>` : ''}</span>
    <span class="chk" ${w ? '' : 'hidden'} title="${esc(T.watched)}">${IC.check}<i>${esc(T.watched)}</i></span>
  </a>`;
}

function stages(curN, compact) {
  return STAGES.map((s) => `<section class="stage">
    <div class="stage-h"><span class="over">${esc(T.stageLabel(s))}</span><h2>${esc(s.name)}</h2></div>
    <div class="grid${compact ? ' compact' : ''}">${LESSONS.filter((l) => l.n >= s.from && l.n <= s.to).map((l) => card(l, l.n === curN)).join('')}</div>
  </section>`).join('');
}

function viewList() {
  document.title = T.siteTitle;
  const nx = nextLesson();
  const w = store.count();
  root.innerHTML = `${header('list')}<main class="wrap list">
    <section class="intro">
      <span class="over">${esc(T.listOver)}</span>
      <h1>${esc(T.listTitle)}</h1>
      <p class="prog-t">${esc(T.progress(w, LESSONS.length))}</p>
      <div class="prog"><i style="width:${Math.round((w / LESSONS.length) * 100)}%"></i></div>
      ${store.me() && store.me().is_admin ? `<a class="btn2 adm-in" href="#/admin">${esc(T.navAdmin)}</a>` : ''}
    </section>
    ${nx ? `<a class="next" href="#/l/${nx.n}">
      <span class="next-num">${nx.n}</span>
      <span class="next-t"><span class="over">${esc(w ? T.nextOver : T.startOver)}</span><b>${esc(nx.title)}</b><small>${esc(stageOf(nx.n).name)}</small></span>
      <span class="next-go">${esc(T.toLesson)} ${IC.arrowL}</span>
    </a>` : `<p class="done">${esc(T.allDone)}</p>`}
    ${stages(nx && nx.n)}
  </main>`;
}

// שני מקורות לאותו סרטון: וימאו (ברירת מחדל, עם נתוני צפייה ופרקים), ודרייב למי שוימאו חסום אצלה (שושי, 18.11)
const vimeoSrc = (v) => `https://player.vimeo.com/video/${v}${v.includes('?') ? '&' : '?'}dnt=1&title=0&byline=0&portrait=0`;
const driveView = (id, t) => `https://drive.google.com/file/d/${id}/view${t ? `?t=${t}` : ''}`;
let mode = 'vimeo';
function player(l, at) {
  if (PCONFIG.SHOW_MEDIA && mode === 'drive' && l.drive) {
    return `<div class="player"><iframe id="dp" src="${esc(`https://drive.google.com/file/d/${l.drive}/preview${at ? `?t=${at}` : ''}`)}" allow="autoplay; fullscreen" allowfullscreen title="${esc(l.title)}"></iframe></div>`;
  }
  if (PCONFIG.SHOW_MEDIA && l.vimeo) {
    return `<div class="player"><iframe id="vp" src="${esc(vimeoSrc(l.vimeo))}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(l.title)}"></iframe></div>`;
  }
  return `<div class="player ph"><span class="ph-in">${IC.play}<span>${esc(T.videoSoon)}</span></span></div>`;
}

function altRow(l, at) {
  if (!PCONFIG.SHOW_MEDIA || !l.drive) return '';
  return `<div class="alt">
    <button class="alt-sw" type="button" data-mode>${esc(mode === 'drive' ? T.backToVimeo : T.viaDrive)}</button>
    <a class="alt-dl" data-kind="drive" href="${esc(driveView(l.drive, mode === 'drive' ? at : 0))}" target="_blank" rel="noopener">${esc(T.driveDownload)}</a>
  </div>${mode === 'drive' ? `<p class="alt-note">${esc(T.driveNote)}</p>` : ''}`;
}

const mmss = (t) => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
function chapters(list, part) {
  if (!PCONFIG.SHOW_MEDIA || !Array.isArray(list) || !list.length) return '';
  return `<section class="chaps"${part ? ' data-part="2"' : ''}>
    <h2 class="h2">${esc(part ? T.chaptersPart2 : T.chaptersTitle)}</h2>
    ${part ? '' : `<p class="chaps-sub">${esc(T.chaptersSub)}</p>`}
    <ol class="chap-list">${list.map((c) => `<li><button type="button" class="chap" data-t="${Math.floor(c.t)}">
      <span class="chap-t" dir="ltr">${mmss(c.t)}</span><span class="chap-x"><b>${esc(c.title)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span>
    </button></li>`).join('')}</ol>
  </section>`;
}

function dlCard(kind, href) {
  const has = PCONFIG.SHOW_MEDIA && href;
  const inner = `<span class="dl-ic">${IC[kind]}</span><span class="dl-t"><b>${esc(T[kind])}</b><small>${esc(has ? T.pdf : T.soon)}</small></span>`;
  return has ? `<a class="dl" data-kind="${kind}" href="${esc(href)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="dl off" aria-disabled="true">${inner}</div>`;
}

// ===== ״אחרי השיעור״ (13.12): המשימה של השבוע, בחוברת או באפליקציה, ואוריה כשהיא זמינה לה =====
const APP = PCONFIG.APP_URL;
const doLabel = (k) => (AT && AT.c2 && AT.c2.do && AT.c2.do[k]) || '';
function afterBlock(l) {
  const A = T.after; const a = AFTER[l.n] || { c: [], all: [] };
  const inTrack = !!store.track();
  const keys = (inTrack ? a.c : a.all).filter((k) => DO_HREF[k] && doLabel(k));
  const wbMark = inTrack && Object.entries(STEP).some(([, [w, , no]]) => w === l.n && !no);
  const exp = l.explainer && (typeof l.explainer === 'string' || (store.me() && store.me().is_admin)) ? (PCONFIG.SHOW_MEDIA && typeof l.explainer === 'string'
    ? `<div class="player sm"><iframe src="https://player.vimeo.com/video/${esc(l.explainer)}" allow="fullscreen" allowfullscreen title="${esc(A.explainerTitle)}"></iframe></div>`
    : `<div class="player sm ph"><span class="ph-in">${IC.play}<span>${esc(T.explainerSoon)}</span></span></div>`) : '';
  const wb = PCONFIG.SHOW_MEDIA && l.workbook;
  const appLinks = keys.length
    ? `<p>${esc(A.appSub)}</p>${keys.map((k, i) => `<a class="${i ? 'btn2' : 'btn'}" data-kind="app" href="${APP}${DO_HREF[k]}">${esc(doLabel(k))}</a>`).join('')}`
    : `<p>${esc(A.appOnlyWb)}</p><a class="btn2" data-kind="app" href="${APP}">${esc(A.appGeneral)}</a>`;
  return `<section class="after" id="after">
    <span class="over">${esc(A.over)}</span>
    <h2>${esc(A.title)}</h2>
    <p class="after-intro">${esc(A.task[l.n] || '')}</p>
    ${exp}
    <p class="after-two">${esc(A.twoWays)}</p>
    <div class="after-choose">
      <div class="ch ch-pages"><b>${esc(A.wbTitle)}</b><p>${esc(A.wbSub)}</p>
        ${wb ? `<a class="btn2" data-kind="workbook" href="${esc(l.workbook)}" target="_blank" rel="noopener">${IC.workbook}${esc(A.wbBtn)}</a>` : `<span class="soon">${esc(A.wbSoon)}</span>`}
        ${wbMark ? `<p class="wbmark">${esc(A.wbMark)}</p>` : ''}</div>
      <div class="ch ch-app"><b>${esc(A.appTitle)}</b>${appLinks}
        ${inTrack ? `<a class="lnk wk-lnk" data-kind="app" href="${APP}#/weeks/${l.n}">${esc(A.weekBtn(l.n))}</a>` : ''}</div>
    </div>
    <div class="after-coach" id="coach" hidden><div><b>${esc(A.coachTitle)}</b><p>${esc(A.coachSub)}</p></div><a class="btn" data-kind="app" href="${APP}#/coach">${esc(A.coachBtn)}</a></div>
  </section>`;
}
// שיעור שעוד נעול באפליקציה: מה חסר, ואיך משלימים (באפליקציה או ״השלמתי בחוברת״)
function lockBlock(lk) {
  const L = T.lock; const names = (AT && AT.c2 && AT.c2.stages) || {};
  let body = '';
  if (lk.kind === 'need') {
    body = `<h2>${esc(L.needTitle)}</h2><p>${esc(L.needLead)}</p>
      <ul class="lk-list">${lk.miss.map((k) => { const [, h, no] = STEP[k];
        return `<li><b>${esc(names[k] || k)}</b><span class="lk-do"><a class="btn2" data-kind="app" href="${APP}${h}">${esc(L.doApp)}</a>${no ? '' : `<a class="btn2" data-kind="app" href="${APP}#/wb/${k}">${esc(L.doWb)}</a>`}</span></li>`; }).join('')}</ul>
      <p class="lk-hint">${esc(L.needHint)}</p>
      ${lk.b > 1 ? `<a class="lnk" href="#/l/${lk.b - 1}">${esc(L.toPrev(lk.b - 1))}</a>` : ''}`;
  } else if (lk.kind === 'order') {
    body = `<h2>${esc(L.orderTitle)}</h2><p>${esc(L.orderText(lk.b))}</p><a class="btn" href="#/l/${lk.b}">${esc(L.orderBtn(lk.b))}</a>`;
  } else {
    body = `<h2>${esc(L.waitTitle)}</h2><p>${esc(L.waitText(lk.b, lk.date))}</p><a class="btn" data-kind="app" href="${APP}#/weeks/${lk.b}">${esc(L.waitBtn(lk.b))}</a>`;
  }
  return `<section class="lockbox">${store.me() && store.me().is_admin ? `<p class="adm-note">${esc(L.adminNote)}</p>` : ''}<span class="over">${esc(L.over(lk.n))}</span>${body}</section>`;
}
function wireCoach() {
  store.coachAvailable().then((ok) => { const c = document.getElementById('coach'); if (ok && c) c.hidden = false; }).catch(() => {});
}

function watchRow(n) {
  const w = store.isWatched(n);
  return w
    ? `<div class="watch on"><span class="chk">${IC.check}</span><b>${esc(T.isWatched)}</b><button class="lnk" data-unwatch>${esc(T.unmark)}</button></div>`
    : `<div class="watch"><button class="btn2" data-watch>${IC.check}${esc(T.markWatched)}</button></div>`;
}

function viewLesson(n) {
  const l = lesson(n);
  if (!l) return go('#/');
  const s = stageOf(n);
  const prev = lesson(n - 1), next = lesson(n + 1);
  document.title = `${T.lessonOver(n)} · ${l.title}`;
  const lk = lockOf(n); const shut = lk && !(store.me() && store.me().is_admin);
  const side = STYLE === 'b' ? `<aside class="side" aria-label="${esc(T.navLessons)}">${stages(n, true)}</aside>` : '';
  root.innerHTML = `${header('lesson')}<main class="lesson">
    ${side}
    <div class="lmain">
      <div class="wrap lhd">
        <a class="back" href="#/">${IC.arrowR}${esc(T.backToList)}</a>
        <span class="over">${esc(T.lessonOver(n))} · ${esc(s.name)}</span>
        <h1>${esc(l.title)}</h1>
      </div>
      ${lk ? `<div class="wrap">${lockBlock(lk)}</div>` : ''}
      ${shut ? '' : `<div class="screen"><div class="screen-in"><div id="pl">${player(l)}</div>${altRow(l)}${l.part2 && PCONFIG.SHOW_MEDIA ? `<div class="part2"><span class="over">${esc(l.part2.label)}</span><div class="player"><iframe id="vp2" src="${esc(vimeoSrc(l.part2.vimeo))}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(l.part2.label)}"></iframe></div>${l.part2.drive ? `<div class="alt"><a class="alt-dl" data-kind="drive" href="${esc(driveView(l.part2.drive))}" target="_blank" rel="noopener">${esc(T.driveDownload)}</a></div>` : ''}</div>` : ''}</div></div>`}
      <div class="wrap below${shut ? ' shut' : ''}">
        ${shut ? '' : `<div id="watch">${watchRow(n)}</div>
        ${afterBlock(l)}
        ${chapters(l.chapters)}
        ${l.part2 ? chapters(l.part2.chapters, 2) : ''}
        <section class="dls">
          <h2 class="h2">${esc(T.downloads)}</h2>
          <div class="dl-row">${dlCard('workbook', l.workbook)}${l.slides === null ? '' : dlCard('slides', l.slides)}${dlCard('summary', l.summary)}</div>
        </section>`}
        <nav class="pn">
          ${prev ? `<a class="pn-a prev" href="#/l/${prev.n}">${IC.arrowR}<span><small>${esc(T.prev)}</small><b>${prev.n}. ${esc(prev.title)}</b></span></a>` : '<span></span>'}
          ${next ? `<a class="pn-a nxt" href="#/l/${next.n}"><span><small>${esc(T.next)}</small><b>${next.n}. ${esc(next.title)}</b></span>${IC.arrowL}</a>` : '<span></span>'}
        </nav>
      </div>
    </div>
  </main>`;
  if (STYLE === 'b') { const c = root.querySelector('.side .lc.cur'); if (c) c.scrollIntoView({ block: 'center' }); }
  root.querySelectorAll('.lockbox').forEach((x) => x.addEventListener('click', (e) => { const a = e.target.closest('a[data-kind]'); if (a) store.click(n, a.dataset.kind); }));
  if (shut) return;
  wireCoach();
  store.opened(n);
  root.querySelector('.below').addEventListener('click', (e) => { const a = e.target.closest('a[data-kind]'); if (a) store.click(n, a.dataset.kind); });
  bindWatch(n);
  bindMedia(l);
  watchVimeo(n);
}

// מעבר וימאו/דרייב, ופרקים: לחיצה על פרק קופצת לזמן בסרטון (בדרייב אי אפשר לקפוץ, אז חוזרים לוימאו)
function bindMedia(l) {
  const sc = root.querySelector('.screen-in');
  const redraw = (at) => {
    $('#pl').innerHTML = player(l, at);
    const a = sc.querySelector(':scope > .alt'); const note = sc.querySelector(':scope > .alt-note');
    if (note) note.remove();
    if (a) a.outerHTML = altRow(l, at);
    sc.querySelector(':scope > .alt [data-mode]')?.addEventListener('click', toggle);
    watchVimeo(l.n, at);
  };
  const toggle = () => { mode = mode === 'drive' ? 'vimeo' : 'drive'; if (mode === 'drive') store.click(l.n, 'drive_play'); redraw(); };
  sc.querySelector(':scope > .alt [data-mode]')?.addEventListener('click', toggle);
  sc.addEventListener('click', (e) => { const a = e.target.closest('a[data-kind]'); if (a) store.click(l.n, a.dataset.kind); });
  root.querySelectorAll('.chaps').forEach((box) => box.addEventListener('click', (e) => {
    const b = e.target.closest('.chap'); if (!b) return;
    const t = +b.dataset.t;
    store.click(l.n, 'chapter');
    if (box.dataset.part) { seek(document.getElementById('vp2'), t); document.getElementById('vp2').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    // בדרייב: הנגן נטען מחדש מהרגע של הפרק, וגם ״לפתוח בדרייב״ נפתח משם (שושי, 19.11)
    if (mode === 'drive') redraw(t); else seek(document.getElementById('vp'), t);
    $('#pl').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
}
function seek(f, t) {
  if (!f || !f.contentWindow) return;
  const send = (m) => f.contentWindow.postMessage(JSON.stringify(m), 'https://player.vimeo.com');
  send({ method: 'setCurrentTime', value: t }); send({ method: 'play' });
}

function bindWatch(n) {
  const box = $('#watch');
  box.onclick = (e) => {
    if (e.target.closest('[data-watch]')) { store.setWatched(n, true); autoUnlock(); }
    else if (e.target.closest('[data-unwatch]')) store.setWatched(n, false);
    else return;
    box.innerHTML = watchRow(n);
    root.querySelectorAll(`.side a[href="#/l/${n}"] .chk`).forEach((c) => { c.hidden = !store.isWatched(n); });
  };
}

// נתוני צפייה מהנגן (Vimeo player API דרך postMessage): זמן צפייה בפועל, אחוז, איפה עצרה, וסימון ״צפיתי״ ב-90%.
// ובפתיחה חוזרת - ממשיכים מאיפה שעצרה.
let vimeoOff = null;
function watchVimeo(n, startAt) {
  if (vimeoOff) vimeoOff();
  vimeoOff = null;
  const f = document.getElementById('vp');
  if (!f) return;
  const send = (m) => f.contentWindow && f.contentWindow.postMessage(JSON.stringify(m), 'https://player.vimeo.com');
  let last = null, pend = 0, pct = 0, pos = 0;
  const flush = () => { if (pend > 0) { store.flush(n, pend, pct, pos); pend = 0; } };
  const timer = setInterval(flush, 20000);
  const onMsg = (e) => {
    if (e.origin !== 'https://player.vimeo.com') return;
    let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
    if (d.event === 'ready') {
      ['timeupdate', 'ended', 'pause'].forEach((v) => send({ method: 'addEventListener', value: v }));
      const at = store.position(n);
      if (startAt != null) { send({ method: 'setCurrentTime', value: startAt }); send({ method: 'play' }); }
      else if (at > 30 && !store.isWatched(n)) send({ method: 'setCurrentTime', value: at - 5 });
    }
    if (d.event === 'timeupdate' && d.data) {
      const t = d.data.seconds;
      if (last !== null && t > last && t - last < 2) { pend += t - last; store.tick(n, t - last, d.data.percent, t); }
      last = t; pct = Math.max(pct, d.data.percent); pos = t;
    }
    if (d.event === 'pause') flush();
    const done = d.event === 'ended' || (d.event === 'timeupdate' && d.data && d.data.percent >= PCONFIG.WATCHED_AT);
    if (done && !store.isWatched(n)) { store.setWatched(n, true); $('#watch').innerHTML = watchRow(n); autoUnlock(); }
  };
  const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
  window.addEventListener('message', onMsg);
  document.addEventListener('visibilitychange', onHide);
  vimeoOff = () => { flush(); clearInterval(timer); window.removeEventListener('message', onMsg); document.removeEventListener('visibilitychange', onHide); };
}

// ===== מסך הנתונים של שושי =====
const hm = (sec) => { const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? `${h} שע׳${m ? ' ' + m + ' דק׳' : ''}` : `${m} דק׳`; };
const ago = (iso) => { if (!iso) return '-'; const d = Math.floor((Date.now() - new Date(iso)) / 864e5); return d <= 0 ? 'היום' : d === 1 ? 'אתמול' : `לפני ${d} ימים`; };
async function viewAdmin() {
  if (!store.me() || !store.me().is_admin) return go('#/');
  document.title = T.adminTitle;
  root.innerHTML = `${header('admin')}<main class="wrap admin"><section class="intro"><span class="over">${esc(T.adminOver)}</span><h1>${esc(T.adminTitle)}</h1></section><p>${esc(T.loading)}</p></main>`;
  let data;
  try { data = await store.adminOverview(); } catch { $('.admin p').textContent = T.adminError; return; }
  const W = data.women || [];
  const per = LESSONS.map((l) => {
    const rows = W.map((w) => w.lessons[l.n]).filter(Boolean);
    return { l, opened: rows.length, watched: rows.filter((r) => r.watched).length, avg: rows.length ? rows.reduce((a, r) => a + +r.max_percent, 0) / rows.length : 0 };
  });
  const maxO = Math.max(1, ...per.map((p) => p.opened));
  const totalSec = W.reduce((a, w) => a + Object.values(w.lessons).reduce((b, r) => b + r.seconds, 0), 0);
  const active7 = W.filter((w) => w.last_open && Date.now() - new Date(w.last_open) < 7 * 864e5).length;
  $('.admin').innerHTML = `<section class="intro"><span class="over">${esc(T.adminOver)}</span><h1>${esc(T.adminTitle)}</h1>${store.demo ? `<p class="prog-t">${esc(T.adminDemo)}</p>` : ''}</section>
    <div class="kpis">
      <div class="kpi"><b>${W.length}</b><span>${esc(T.kWomen)}</span></div>
      <div class="kpi"><b>${active7}</b><span>${esc(T.kActive)}</span></div>
      <div class="kpi"><b>${hm(totalSec)}</b><span>${esc(T.kHours)}</span></div>
      <div class="kpi"><b>${per.reduce((a, p) => a + p.watched, 0)}</b><span>${esc(T.kWatched)}</span></div>
    </div>
    <section class="panel"><h2 class="h2">${esc(T.byLesson)}</h2>
      <div class="bars">${per.map((p) => `<div class="brow" title="${esc(p.l.title)}"><span class="bn">${p.l.n}</span><span class="bt">${esc(p.l.title)}</span>
        <span class="bb"><i class="o" style="width:${(p.opened / maxO) * 100}%"></i><i class="w" style="width:${(p.watched / maxO) * 100}%"></i></span>
        <span class="bv">${p.watched}/${p.opened}${p.opened ? ` · ${Math.round(p.avg * 100)}%` : ''}</span></div>`).join('')}</div>
      <p class="legend"><i class="o"></i>${esc(T.legOpened)} <i class="w"></i>${esc(T.legWatched)}</p>
    </section>
    <section class="panel"><h2 class="h2">${esc(T.byWoman)}</h2>
      <div class="scrollx"><table class="tbl"><thead><tr><th>${esc(T.thName)}</th><th>${esc(T.thWatched)}</th><th>${esc(T.thLast)}</th><th>${esc(T.thTime)}</th><th>${esc(T.thLessons)}</th></tr></thead><tbody>
      ${W.map((w) => { const ls = w.lessons; const sec = Object.values(ls).reduce((b, r) => b + r.seconds, 0); const lastN = Math.max(0, ...Object.keys(ls).map(Number));
        return `<tr><td><b>${esc(w.full_name || w.email)}</b></td><td>${Object.values(ls).filter((r) => r.watched).length}/25</td><td>${ago(w.last_open)}${lastN ? ` · שבוע ${lastN}` : ''}</td><td>${hm(sec)}</td>
        <td><span class="dots">${LESSONS.map((l) => { const r = ls[l.n]; const c = !r ? '' : r.watched ? 'w' : 'o'; return `<i class="${c}" title="${l.n}${r ? ' · ' + Math.round(r.max_percent * 100) + '%' + (r.downloads ? ' · הורדות ' + r.downloads : '') + (r.app ? ' · לאפליקציה' : '') : ''}"></i>`; }).join('')}</span></td></tr>`; }).join('') || `<tr><td colspan="5">${esc(T.noData)}</td></tr>`}
      </tbody></table></div>
    </section>`;
}

// ===== כניסה =====
// שושי, 14.11: נכנסים מהקישור שבמייל, ובוחרים: חשבון גוגל (רק המייל שרשום אצלנו), או מייל וסיסמה.
// פעם ראשונה או ששכחת סיסמה: קוד למייל, ואחריו בוחרים סיסמה לפעם הבאה.
function viewLogin(step = 'start', email = '', err = '') {
  document.title = T.loginTitle;
  const errP = err ? `<p class="err" role="alert">${esc(err)}</p>` : '';
  let body = '';
  if (step === 'start') body = `
    <button class="btn google" id="g" type="button">${esc(T.withGoogle)}</button>
    <p class="or"><span>${esc(T.or)}</span></p>
    <form id="f" class="form">
      <label class="lbl" for="em">${esc(T.email)}</label><input id="em" type="email" autocomplete="email" inputmode="email" required value="${esc(email)}" dir="ltr">
      <label class="lbl" for="pw">${esc(T.password)}</label><input id="pw" type="password" autocomplete="current-password" required dir="ltr">
      ${errP}
      <button class="btn" type="submit">${esc(T.enter)}</button>
    </form>
    <button class="lnk" id="code" type="button">${esc(T.firstTimeCode)}</button>`;
  else if (step === 'email') body = `
    <form id="f" class="form">
      <label class="lbl" for="em">${esc(T.email)}</label><input id="em" type="email" autocomplete="email" inputmode="email" required value="${esc(email)}" dir="ltr">
      ${errP}<button class="btn" type="submit">${esc(T.sendCode)}</button>
    </form><button class="lnk" id="back" type="button">${esc(T.backToLogin)}</button>`;
  else if (step === 'code') body = `
    <form id="f" class="form">
      <label class="lbl" for="cd">${esc(T.code)}</label><input id="cd" class="code" inputmode="numeric" autocomplete="one-time-code" required maxlength="10" dir="ltr">
      ${errP}<button class="btn" type="submit">${esc(T.enter)}</button>
    </form><button class="lnk" id="back" type="button">${esc(T.otherEmail)}</button>`;
  else if (step === 'setpw') body = `
    <form id="f" class="form">
      <label class="lbl" for="pw">${esc(T.newPassword)}</label><input id="pw" type="password" autocomplete="new-password" required minlength="8" dir="ltr">
      ${errP}<button class="btn" type="submit">${esc(T.savePassword)}</button>
    </form><button class="lnk" id="skip" type="button">${esc(T.notNow)}</button>`;
  const sub = step === 'code' ? T.codeSent(email) : step === 'email' ? T.codeSub : step === 'setpw' ? T.setPwSub : T.loginSub;
  root.innerHTML = `<main class="login">${logo}<h1>${esc(step === 'setpw' ? T.setPwTitle : T.loginTitle)}</h1><p class="sub">${esc(sub)}</p>${body}</main>`;

  const on = (id, f) => { const el = $('#' + id); if (el) el.onclick = f; };
  on('g', () => store.google());
  on('code', () => viewLogin('email', ($('#em') && $('#em').value) || email));
  on('back', () => viewLogin(step === 'code' ? 'email' : 'start', email));
  on('skip', () => boot());
  const f = $('#f');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const b = f.querySelector('.btn'); b.disabled = true;
    try {
      if (step === 'start') { await store.password($('#em').value, $('#pw').value); return boot(); }
      if (step === 'email') { const em = $('#em').value.trim(); await store.sendCode(em); return viewLogin('code', em); }
      if (step === 'code') { await store.verify(email, $('#cd').value); return viewLogin('setpw', email); }
      if (step === 'setpw') { await store.setPassword($('#pw').value); return boot(); }
    } catch (x) {
      const msg = x.code === 'not_invited' ? T.notInvited : x.code === 'bad_password' ? T.badPassword
        : x.code === 'weak_password' ? T.weakPassword : step === 'code' ? T.badCode : T.netError;
      viewLogin(step, email || ($('#em') && $('#em').value) || '', msg);
    }
  };
}

function viewGate(title, sub, btn, href) {
  const subs = Array.isArray(sub) ? sub : [sub];
  root.innerHTML = `<main class="login">${logo}<h1>${esc(title)}</h1>${subs.map((x) => `<p class="sub">${esc(x)}</p>`).join('')}
    ${btn ? `<a class="btn" href="${href || PCONFIG.APP_URL}">${esc(btn)}</a>` : ''}
    <button class="lnk" id="out">${esc(T.logout)}</button></main>`;
  $('#out').onclick = async () => { await store.logout(); viewLogin(); };
}

// ===== ניתוב =====
function go(h) { location.hash = h; }
function route() {
  if (vimeoOff) { vimeoOff(); vimeoOff = null; }
  const m = location.hash.match(/^#\/l\/(\d+)/);
  mode = m && lesson(+m[1])?.own ? 'drive' : 'vimeo';
  if (m) viewLesson(+m[1]); else if (location.hash.startsWith('#/admin')) viewAdmin(); else viewList();
  window.scrollTo(0, 0);
}

async function boot() {
  const st = await store.start(PCONFIG.ACCESS);
  if (st === 'login') return viewLogin('start', '', store.loginError() === 'not_invited' ? T.notInvitedGoogle : store.loginError() ? T.netError : '');
  if (st === 'terms') return viewGate(T.firstTime, T.firstTimeSub, T.firstTimeBtn);
  if (st === 'noaccess') return viewGate(T.noAccess, T.noAccessSub);
  if (st === 'consent') return viewGate(T.needConsent, T.needConsentSub, T.needConsentBtn, `${PCONFIG.APP_URL}#/settings`);
  AT = await store.appText();
  applyLang(store.lang());
  // נכנסה מהכפתור שבמייל: מציעים לבחור סיסמה לפעם הבאה (אפשר ״לא עכשיו״)
  if (store.justLinked()) return viewLogin('setpw', store.me().email || '');
  // הסרטונים והחומרים מגיעים מהמסד רק אחרי בדיקת הגישה
  const media = await store.media();
  if (!media) return viewGate(T.netError, '');
  media.forEach((m) => { const l = lesson(m.n); if (!l) return;
    l.vimeo = m.vimeo || ''; l.workbook = m.workbook || ''; l.summary = m.summary || ''; l.part2 = m.part2 || null;
    l.drive = m.gdrive_id || ''; l.chapters = m.chapters || null;
    if (l.slides !== null) l.slides = m.slides || ''; });
  // מי שיש לה גרסה אישית (ספרדית): מקבלת את הקובץ שלה, והדרייב נפתח אצלה ראשון
  (await store.driveOverrides()).forEach((o) => { const l = lesson(o.n); if (l) { l.drive = o.drive_id; l.own = true; } });
  await autoUnlock();
  window.onhashchange = route;
  route();
}
boot();
