// הדשבורד של שושי. רק מי שמסומנת מנהלת במסד מקבלת נתונים (המסד בודק בכל קריאה).
// שושי רואה: מספרים והבסיס של כל אחת. היומן רק של מי שבחרה לשתף.
const KIND = { graduate: 'בוגרת', club: 'מועדון', other: 'אחר' };
const DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const LV_KEYS = ['being', 'goals', 'full'];
// ספירת מילים פשוטה, בלי בינה מלאכותית (1.12): מילים וצירופים של שתי מילים, כל אחד נספר פעם אחת לכל משפט. מסננים מילות קישור
const STOP = new Set(('של את על עם זה זו זאת כן גם אבל או כי אם מה מי איך למה כמו הוא היא הם הן אני אתה אנחנו לי לו לה לנו להם לך שלי שלו שלה שלנו '
  + 'יש אין היה היתה הייתה היו הייתי היית להיות כל רק עוד כבר אז פה שם כך ככה כדי מאוד ממש קצת הרבה יותר פחות אחרי לפני בזמן תוך בין אל מן '
  + 'אותי אותו אותה אותם אותך עצמי לעצמי בתוכי הזה הזו הזאת האלה אלה אחד אחת היום עכשיו משהו דבר כאשר כשהוא כשהיא וזה שזה שאני ואני אצלי בי בו בה '
  + 'ממני עליי עלי אליי אלי שהוא שהיא וגם תמיד אף פעם איזה איזו אחר אחרת שוב כמה למשל פשוט בכלל בעצם דרך הזמן שלא ולא אבל אולי אפילו כאילו יכולה יכול '
  + 'צריך צריכה רוצה הייתה מאד בגלל לכן ואז אחרי ועוד כשאני שאת ומה עד הדגמה').split(' '));
// ״לא״ נשאר רק בתוך צירוף (״לא בסדר״), לא כמילה לבד
const words = (t) => String(t).replace(/[^\u05D0-\u05EAa-zA-Z]+/g, ' ').trim().split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
function topTerms(list) {
  const c = new Map(); const add = (k) => c.set(k, (c.get(k) || 0) + 1);
  list.forEach((t) => { const ws = words(t); const seen = new Set(ws); for (let i = 0; i < ws.length - 1; i++) if (ws[i + 1] !== 'לא') seen.add(ws[i] + ' ' + ws[i + 1]); seen.delete('לא'); seen.forEach(add); });
  const all = [...c.entries()].filter(([, n]) => n > 1);
  const pairs = all.filter(([k]) => k.includes(' ')).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const single = all.filter(([k]) => !k.includes(' ') && !pairs.some(([p, n]) => p.split(' ').includes(k) && n >= c.get(k))).sort((a, b) => b[1] - a[1]).slice(0, 10 - pairs.length);
  return [...pairs, ...single].sort((a, b) => b[1] - a[1]);
}
const CH_LISTS = [['sit', 'סיטואציות שמוציאות'], ['inner', 'חוויות פנימיות'], ['thought', 'משפטים שהן שומעות בתוכן'], ['help', 'מה מחזיר אותן'], ['find', 'גילויים']];
const dm = (iso) => { const [, m, d] = String(iso).split('-'); return `${+d}.${+m}`; };
const addD = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };

export async function renderAdmin({ root, api, T, esc, shell, toast, mdLite, me }) {
  shell(`<div class="adm-h"><h1>הדשבורד שלך</h1></div><p class="hint">טוען...</p>`, '', { wide: true });
  let rows;
  let lvRows = [];
  try { [rows, lvRows] = await Promise.all([api.admin.overview(null), api.admin.levels().catch(() => null)]); } catch (e) {
    shell(`<div class="adm-h"><h1>הדשבורד שלך</h1></div><p class="err">${esc(e.message)}</p>`, '', { wide: true }); return;
  }
  if (!location.hash.startsWith('#/admin')) return; // יצאה מהדשבורד בזמן הטעינה
  const t = new Date(); const ws = new Date(t); ws.setDate(t.getDate() - t.getDay());
  const weekLabel = `${ws.getDate()}.${ws.getMonth() + 1}`;
  // שושי 30.11: ברירת המחדל - רק מתרגלות (מצטרפות, בהתנסות פעילה, ושושי). מי שההתנסות שלה נגמרה ולא הצטרפה, או שעזבה - בלשונית ״סיימו״.
  // כל המספרים, ״צריכות מגע״ וההודעה לקבוצה מחושבים רק על המתרגלות.
  const todayS = new Date().toLocaleDateString('sv-SE');
  const isActive = (r) => r.member || r.id === me || (r.trial_end && r.trial_end >= todayS);
  // רמת התרגול (1.12): כמו באפליקציה - אם לא בחרה, בוגרת = תרגול מלא, אחרת תרגול הוויה
  const LVN = { being: T.levelBeing, goals: T.levelGoals, full: T.levelFull };
  if (lvRows) { const lm = new Map(lvRows.map((x) => [x.id, x])); rows.forEach((r) => { const x = lm.get(r.id); if (x) r.level = LV_KEYS.includes(x.level) ? x.level : x.kind === 'graduate' ? 'full' : 'being'; r.level_name = LVN[r.level]; }); }
  const allRows = rows; const endedRows = allRows.filter((r) => !isActive(r));
  rows = allRows.filter(isActive);
  let view = 'active';

  // חישובים
  const both = (r) => (r.week_open || []).filter((v, i) => v && (r.week_close || [])[i]).length;
  const noBase = (r) => !r.achievement || !r.plan_count;
  const silent = (r) => (r.days_since_open == null ? (r.days_since_join ?? 0) >= 4 : r.days_since_open >= 4);
  const needTouch = rows.filter((r) => silent(r) || (noBase(r) && (r.days_since_join ?? 0) >= 10));
  const opened = rows.reduce((a, r) => a + (r.week_open || []).filter(Boolean).length, 0);
  const closed = rows.reduce((a, r) => a + (r.week_close || []).filter(Boolean).length, 0);
  const steady = rows.filter((r) => both(r) >= 4).length;
  const lows = {}; rows.forEach((r) => { if (r.low_sub) lows[r.low_sub] = (lows[r.low_sub] || 0) + 1; });
  const topLow = Object.entries(lows).sort((a, b) => b[1] - a[1])[0];
  const reason = (r) => silent(r)
    ? (r.days_since_open == null ? `עוד לא פתחה · הצטרפה לפני ${r.days_since_join} ימים` : `לא פתחה ${r.days_since_open} ימים`)
    : `${r.days_since_join} ימים בלי הישג ותוכנית`;
  const groupMsg = `השבוע נפתחו ${opened} ימים ונסגרו ${closed}. ${steady} מכן פתחו וסגרו 4 ימים ומעלה.`;

  let filter = 'all';
  const dots = (r) => `<span class="wd" role="img" aria-label="${both(r)} ימים פתחה וסגרה">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<i class="${r.week_open?.[i] && r.week_close?.[i] ? 'f' : r.week_open?.[i] ? 'h' : ''}"></i>`).join('')}</span>`;
  // עמידה במילה (שושי 18.11)
  const WI = { being: 'ההוויה', subs: 'הוויות המשנה', sign: 'הסימן', open: 'שעת פתיחה', close: 'שעת סגירה', key: 'פעולת המפתח', steps: 'המעשים הקטנים' };
  const pc = (v) => (v != null ? v + '%' : '-');
  const gavg = (k, f) => { const v = rows.map((r) => (r[f] || {})[k]).filter((x) => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  const wordAll = () => { const ks = ['all', ...Object.keys(WI)]; const has = ks.some((k) => gavg(k, 'word_all') != null); if (!has) return '';
    return `<section class="card"><div class="ct">עמידה במילה, כולן יחד</div><div class="scrollx"><table class="tbl"><thead><tr><th></th><th>השבוע</th><th>מההתחלה</th></tr></thead><tbody>
      <tr><td><b>הכל ביחד</b></td><td><b>${pc(gavg('all', 'word_week'))}</b></td><td><b>${pc(gavg('all', 'word_all'))}</b></td></tr>
      ${Object.entries(WI).filter(([k]) => gavg(k, 'word_all') != null).map(([k, v]) => `<tr><td>${v}</td><td>${pc(gavg(k, 'word_week'))}</td><td>${pc(gavg(k, 'word_all'))}</td></tr>`).join('')}</tbody></table></div></section>`; };
  const table = () => {
    const list = view === 'ended' ? endedRows : filter === 'touch' ? needTouch : filter === 'nobase' ? rows.filter(noBase) : filter.startsWith('lv:') ? rows.filter((r) => r.level === filter.slice(3)) : rows;
    if (!list.length) return `<p class="hint">אין כאן אף אחת כרגע.</p>`;
    return `<div class="scrollx"><table class="tbl"><thead><tr><th>שם</th><th>רמה</th><th>השבוע</th><th>פעולות מפתח</th><th>במילה</th><th>עומק</th><th>סגירה</th><th>הישג מפתח</th><th>בסיס</th><th>יומן</th><th>סוג</th></tr></thead><tbody>
      ${list.map((r) => `<tr class="click" data-id="${esc(r.id)}" tabindex="0"><td>${esc(r.full_name || r.email)}</td><td>${r.level ? esc(LVN[r.level]) : '-'}</td><td>${dots(r)}</td>
        <td>${r.key_total ? `${r.key_done}/${r.key_total}` : '-'}</td><td>${pc((r.word_week || {}).all)}${(r.word_all || {}).all != null ? ` <span class="hint" style="margin:0">(${r.word_all.all}%)</span>` : ''}</td><td>${r.depth != null ? r.depth + '%' : '-'}</td>
        <td>${r.close_fill_min != null ? r.close_fill_min + ' דק׳' : '-'}${r.late_close ? ` <span class="pill w">${r.late_close === 1 ? 'פעם אחת למחרת' : r.late_close + ' פעמים למחרת'}</span>` : ''}</td>
        <td>${r.achievement ? esc(r.achievement.length > 34 ? r.achievement.slice(0, 34) + '…' : r.achievement) : '<span class="pill w">חסר הישג</span>'}</td>
        <td>${r.foundation_parts === 4 ? 'מלא' : `${r.foundation_parts || 0} מתוך 4`}</td>
        <td><span class="pill">${r.share_journal ? 'משותף' : 'פרטי'}</span></td>
        <td>${KIND[r.kind !== 'other' ? r.kind : r.self_kind || 'other']}${r.member ? ' · מצטרפת' : r.trial_end ? ' · התנסות' : ''}</td></tr>`).join('')}
      </tbody></table></div>`;
  };

  const draw = () => {
    shell(`<div class="adm-h"><h1>הדשבורד שלך</h1><span class="hint" style="margin:0">שבוע שמתחיל ב-${weekLabel}</span></div>
      <div class="kpis">
        <section class="card"><p class="mini">${rows.length}</p><span class="lbl">מתרגלות עכשיו</span></section>
        <section class="card"><p class="mini">${steady}</p><span class="lbl">פתחו וסגרו 4 ימים ומעלה</span></section>
        <section class="card"><p class="mini">${rows.filter(silent).length}</p><span class="lbl">לא פתחו 4 ימים ומעלה</span></section>
        <section class="card"><p class="mini">${rows.filter(noBase).length}</p><span class="lbl">בלי הישג ותוכנית</span></section>
      </div>
      ${lvRows ? `<section class="card"><div class="ct">רמת התרגול, מתוך ${rows.length} המתרגלות</div><div class="lvsum">${LV_KEYS.map((k) => `<button type="button" class="lvb${filter === 'lv:' + k ? ' on' : ''}" data-lv="${k}"><b>${rows.filter((r) => r.level === k).length}</b><span>${esc(LVN[k])}</span></button>`).join('')}</div></section>` : ''}
      ${wordAll()}
      <div>
        <section class="card">
          <div class="seg" id="vw" style="margin-bottom:12px"><button type="button" class="${view === 'active' ? 'on' : ''}" data-v="active">מתרגלות (${rows.length})</button><button type="button" class="${view === 'ended' ? 'on' : ''}" data-v="ended">סיימו (${endedRows.length})</button></div>
          ${view === 'ended' ? `<p class="hint">ההתנסות שלהן נגמרה והן לא הצטרפו, או שעזבו. הן לא נספרות במספרים של המתרגלות.</p>` : ''}
          <div class="filters chips" id="flt"${view === 'ended' ? ' hidden' : ''}>
            <button type="button" data-f="all" class="${filter === 'all' ? 'on' : ''}">כולן</button>
            <button type="button" data-f="touch" class="${filter === 'touch' ? 'on' : ''}">צריכות מגע (${needTouch.length})</button>
            <button type="button" data-f="nobase" class="${filter === 'nobase' ? 'on' : ''}">בלי בסיס</button>
            ${lvRows ? LV_KEYS.map((k) => `<button type="button" data-f="lv:${k}" class="${filter === 'lv:' + k ? 'on' : ''}">${esc(LVN[k])}</button>`).join('') : ''}
          </div>
          ${table()}
          <button class="btn2" id="csv" style="margin-top:12px">ייצוא לאקסל</button>
        </section>
        <div class="side">
          <section class="card"><div class="ct">צריכות מגע השבוע</div>
            ${needTouch.length ? needTouch.slice(0, 8).map((r) => `<p class="it">${esc(r.full_name || r.email)} <small style="display:inline;color:inherit;font-weight:600;font-size:16px">· ${esc(reason(r))}</small></p>`).join('') : '<p class="hint">כולן בתנועה.</p>'}
          </section>
          <section class="card" id="appr"><div class="ct">אישרו את אוריה</div><p class="hint">טוען...</p></section>
          <section class="card"><div class="ct">לקבוצה השבוע, בלי שמות</div><pre class="copy" id="gm">${esc(groupMsg)}</pre><button class="btn2" id="cp">להעתיק</button></section>
          <section class="card"><div class="ct">נושא לזום</div><p class="it">${topLow ? `ל-${topLow[1]} מכן הוויית המשנה הכי נמוכה השבוע היא ״${esc(topLow[0])}״.` : 'יופיע כשיהיו מספיק סגירות השבוע.'}</p></section>
          <section class="card"><div class="ct">להוסיף מוזמנות</div>
            <p class="hint">שורה לכל אחת: שם, מייל</p>
            <textarea id="inv" rows="4" aria-label="מוזמנות: שם ומייל" placeholder="רחל כהן, rachel@example.com" dir="auto"></textarea>
            <div class="seg" id="ik" style="margin-top:8px"><button type="button" class="on" data-v="graduate">בוגרות</button><button type="button" data-v="club">חברות מועדון</button></div>
            <button class="btn2" id="addinv">להוסיף</button></section>
        </div>
      </div>
      <section class="card" id="chal"><div class="ct">מה מאתגר אותן, בלי שמות</div>
        <div class="seg" id="chp" style="margin-bottom:8px"><button type="button" class="${chWeeks === 1 ? 'on' : ''}" data-w="1">השבוע</button><button type="button" class="${chWeeks === 4 ? 'on' : ''}" data-w="4">4 שבועות</button></div>
        <div id="chb"><p class="hint">טוען...</p></div></section>`, '', { wide: true });

    root.querySelector('#flt').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { filter = b.dataset.f; draw(); } });
    root.querySelector('#vw').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { view = b.dataset.v; draw(); } });
    root.querySelectorAll('tr.click').forEach((tr) => {
      const open = () => showUser(tr.dataset.id);
      tr.addEventListener('click', open); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    });
    loadApproved();
    root.querySelector('#cp').addEventListener('click', async () => { try { await navigator.clipboard.writeText(groupMsg); toast('הועתק'); } catch { toast('לא הצלחתי להעתיק'); } });
    root.querySelector('#csv').addEventListener('click', () => exportCsv(view === 'ended' ? endedRows : rows));
    let kind = 'graduate';
    root.querySelector('#ik').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.v; root.querySelectorAll('#ik button').forEach((x) => x.classList.toggle('on', x === b)); });
    root.querySelector('#addinv').addEventListener('click', async () => {
      const list = root.querySelector('#inv').value.split('\n').map((l) => l.split(/[,\t]/).map((x) => x.trim())).filter((p) => p.some((x) => x.includes('@')))
        .map((p) => ({ email: p.find((x) => x.includes('@')), full_name: p.find((x) => !x.includes('@')) || '', kind }));
      if (!list.length) return toast('לא מצאתי מיילים ברשימה');
      try { const n = await api.admin.addInvites(list); toast(`נוספו ${n}`); root.querySelector('#inv').value = ''; } catch (e) { toast(e.message); }
    });
    root.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => { const f = 'lv:' + b.dataset.lv; filter = filter === f ? 'all' : f; view = 'active'; draw(); }));
    root.querySelector('#chp').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && +b.dataset.w !== chWeeks) { chWeeks = +b.dataset.w; root.querySelectorAll('#chp button').forEach((x) => x.classList.toggle('on', x === b)); loadChal(); } });
    loadChal();
  };
  // מה מאתגר אותן (1.12): רשימות מכל המתרגלות הפעילות שמשתפות את היומן, בלי שם ובלי תאריך, בסדר אקראי
  let chWeeks = 1; let chSeq = 0;
  // 8.12 ערב: ״מי שאישרה, היא שמורה אצלך ברשימה מסודרת״ + מי מסומנת למחיקה (30 יום אחרי סוף מנוי)
  async function loadApproved() {
    const box = root.querySelector('#appr'); if (!box) return;
    try {
      const [list, ret] = await Promise.all([api.admin.approved(), api.admin.retention().catch(() => null)]);
      const marks = ((ret && ret.marks) || []).filter((m) => !m.purged_at);
      const dt = (v) => (v ? new Date(v).toLocaleDateString('he-IL') : '');
      box.innerHTML = `<div class="ct">אישרו את אוריה (${list.length})</div>
        ${list.length ? list.slice(0, 8).map((r) => `<p class="it">${esc(r.full_name || r.email)} <small style="display:inline;color:inherit;font-weight:600;font-size:16px">· ${esc(r.type)}${r.track_week != null ? ` · שבוע ${r.track_week}` : ''}${r.next_step ? ` · הבא: ${esc(r.next_step)}` : ''}</small></p>`).join('') : '<p class="hint">עוד אף אחת.</p>'}
        ${list.length ? '<button class="btn2" id="apcsv">ייצוא המאשרות לאקסל</button>' : ''}
        <p class="hint" style="margin-top:10px">מסומנות למחיקה (30 יום אחרי סוף המנוי): ${marks.length}${ret && ret.settings && !ret.settings.purge_enabled ? '. המחיקה האוטומטית עוד כבויה.' : ''}</p>
        ${marks.slice(0, 8).map((m) => `<p class="it"><small style="display:inline;color:inherit;font-size:16px">${esc(m.name || m.email)} · תימחק ב-${dt(m.purge_at)}</small></p>`).join('')}`;
      box.querySelector('#apcsv')?.addEventListener('click', () => exportApproved(list));
    } catch (e) { box.innerHTML = `<div class="ct">אישרו את אוריה</div><p class="hint">${esc(e.message || 'לא נטען')}</p>`; }
  }
  async function loadChal() {
    const box = root.querySelector('#chb'); if (!box) return; const seq = ++chSeq; box.innerHTML = '<p class="hint">טוען...</p>';
    let c; try { c = await api.admin.challenges(chWeeks); } catch { if (seq === chSeq) box.innerHTML = '<p class="hint">לא הצלחתי לטעון.</p>'; return; }
    if (seq !== chSeq || !root.querySelector('#chb')) return;
    const any = CH_LISTS.some(([k]) => (c[k] || []).length);
    box.innerHTML = `<p class="hint">מתוך ${c.n_shared} מתרגלות שמשתפות איתך את היומן (מכל ${c.n_active} הפעילות). ${c.n_writers} מהן כתבו ${chWeeks === 1 ? 'השבוע' : 'ב-4 השבועות האחרונים'}. בלי שמות, בסדר אקראי. כל משפט פעם אחת.</p>
      ${any ? `<div class="chgrid">${CH_LISTS.map(([k, title]) => { const xs = c[k] || []; const top = topTerms(xs);
        return `<div class="chl"><p class="chl-h">${title} <span class="pill">${xs.length}</span></p>
          ${top.length ? `<p class="chl-s">הכי חוזר:</p><div class="chtop">${top.map(([w, n]) => `<span>${esc(w)} <b>${n}</b></span>`).join('')}</div>` : ''}
          ${xs.length ? `<ul class="chul">${xs.slice(0, 6).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${xs.length > 6 ? `<details class="chmore"><summary>עוד ${xs.length - 6}</summary><ul class="chul">${xs.slice(6).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}` : '<p class="hint">עוד אין.</p>'}</div>`; }).join('')}</div>`
        : '<p class="hint">עוד אין מספיק כתיבה בתקופה הזו.</p>'}`;
  }

  // יום ביומן, עם כל הרגעים (1.12): במהלך היום, כל הרגעים שבהם יצאה מההוויה, דירוג מילות הבוקר
  const filled = (v) => v != null && String(v).trim() !== '';
  const hhmm = (iso) => { try { return new Date(iso).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const row = (l, v) => (filled(v) ? `<p class="hint dl"><b>${esc(l)}:</b> ${esc(v)}</p>` : '');
  function dayCard(d) {
    const deep = d.deep || {}; const dt = new Date(d.day + 'T12:00');
    const blocks = [{ sit: d.out_situation, inner: d.out_inner, thought: d.out_thought, help: d.back_help }, ...(deep.outs || [])].filter((b) => b && [b.sit, b.inner, b.thought, b.help].some(filled));
    const during = (deep.during || []).filter((e) => e && e.k && T.duringParts[e.k]);
    const subs = (d.sub_beings || []).map((b, i) => (filled(b) ? `${b}${(d.sub_presence || [])[i] != null ? ' ' + d.sub_presence[i] : ''}` : '')).filter(Boolean).join(' · ');
    return `<section class="card flat aday"><p class="it"><small>יום ${DAYS[dt.getDay()]} ${dm(d.day)}${d.being ? ' · ' + esc(d.being) : ''}${d.presence != null ? ' · נוכחות ' + d.presence : ''}${d.opened_at ? '' : ' · לא נפתח'}${d.closed_at ? '' : ' · לא נסגר'}</small>
        ${esc(d.key_action || '')}${d.key_status ? ` (${{ done: 'בוצע', partial: 'חלקית', no: 'לא' }[d.key_status] || ''})` : ''}</p>
      ${subs ? row('הוויות משנה', subs) : ''}
      ${row('מילים מהבוקר', d.win_belief)}${deep.words ? row('איך המילים היו איתה', T.wordsRate[deep.words]) : ''}
      ${row('איך עבר היום', d.day_how)}
      ${during.length ? `<p class="hint dl"><b>${esc(T.pdfDuring)}:</b></p><ul class="chul">${during.map((e) => `<li><small>${esc(hhmm(e.at))} · ${esc(T.duringParts[e.k][0])}</small> ${esc(e.k === 'out' ? [e.sit, e.inner, e.thought].filter(filled).join(' · ') : e.text || '')}</li>`).join('')}</ul>` : ''}
      ${blocks.map((b, i) => `<div class="ablk">${blocks.length > 1 ? `<p class="hint dl"><b>${esc(T.outMoment(i + 1))}</b></p>` : ''}${[b.sit, b.inner, b.thought, b.help].map((v, j) => row(T.bankLabels[j], v)).join('')}</div>`).join('')}
      ${row('גילוי', d.insight)}${row('גילוי להיות איתו', d.hug_find)}${row('חיזוק ללכת איתו', d.strength_find)}
      ${row('השראה מהאני העתידית', deep.future)}${row('תודה', d.thanks)}${row('עוד מהסגירה', d.extra_close)}${row('למחר', d.open_tomorrow)}</section>`;
  }
  const WEEK_F = [['result', 'התוצאה בפתק'], ['win_belief', 'אמונת ניצחון'], ['beings', 'הוויות'], ['success', 'מה הצליח'], ['gap', 'פער'], ['learn', 'מה למדתי'],
    ['heart', 'בלב'], ['eyes', 'בעיניים'], ['hands', 'בידיים'], ['keep_it', 'להמשיך'], ['change_it', 'לשנות'], ['next_try', 'לנסות'], ['drop_it', 'להוריד'], ['add_it', 'להוסיף']];
  const weekBlock = (w) => { if (!w) return ''; const body = WEEK_F.map(([k, l]) => row(l, typeof w[k] === 'string' ? w[k] : '')).join('') + row('השראה מהאני העתידית', (w.checks || {}).future);
    return body.trim() ? `<section class="card flat aday"><p class="it"><small>פתק המטרות והתחקיר${w.closed_at ? '' : ' · התחקיר עוד לא נסגר'}</small></p>${body}</section>` : ''; };

  async function showUser(id) {
    const r = allRows.find((x) => x.id === id);
    const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div class="sheet"><button class="close" aria-label="סגירה">×</button><h2 style="font-size:24px">${esc(r.full_name || r.email)}</h2><p class="hint">טוען...</p></div>`;
    document.body.appendChild(m);
    const opener = document.activeElement; const onKey = (e) => { if (e.key === 'Escape') close(); }; const close = () => { document.removeEventListener('keydown', onKey); m.remove(); opener?.focus?.(); }; document.addEventListener('keydown', onKey);
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('.close')) close(); });
    let u, wk; try { [u, wk] = await Promise.all([api.admin.user(id), api.admin.userWeek(id, null)]); } catch (e) { m.querySelector('.hint').textContent = e.message; return; }
    const f = u.foundation || {};
    const line = (h) => [h.text, h.amount, h.freq && h.freq + ' פעמים', h.days, h.date].filter(Boolean).join(' · ');
    const journal = (w) => (!w.shared ? `<p class="hint">היומן פרטי. היא לא בחרה לשתף.</p>` : `${weekBlock(w.week)}${(w.days || []).length ? w.days.map(dayCard).join('') : '<p class="hint">אין ימים ביומן בשבוע הזה.</p>'}`);
    const weekNav = (w) => { const cur = addD(new Date().toLocaleDateString('sv-SE'), -new Date().getDay()); const all = [...new Set([cur, w.week_start, ...(w.weeks || [])])].sort().reverse(); const i = all.indexOf(w.week_start);
      return `<div class="wknav"><button type="button" class="btn2" data-wk="${all[i + 1] || ''}"${all[i + 1] ? '' : ' disabled'}>לשבוע הקודם</button>
        <select id="wksel" aria-label="בחירת שבוע">${all.map((x) => `<option value="${x}"${x === w.week_start ? ' selected' : ''}>${x === cur ? 'השבוע' : 'השבוע של'} ${dm(x)} - ${dm(addD(x, 6))}</option>`).join('')}</select>
        <button type="button" class="btn2" data-wk="${all[i - 1] || ''}"${i > 0 ? '' : ' disabled'}>לשבוע הבא</button></div>`; };
    m.querySelector('.sheet').innerHTML = `<button class="close" aria-label="סגירה">×</button><h2 style="font-size:24px">${esc(r.full_name || r.email)}</h2>
      <p class="hint">${esc(r.email || '')}</p>
      <section class="card"><div class="ct">הישג מפתח</div><p class="it">${esc(f.achievement || 'חסר')}${f.achievement_date ? ` · עד ${esc(f.achievement_date)}` : ''}</p></section>
      ${(r.word_all || {}).all != null ? `<section class="card"><div class="ct">עמידה במילה</div><table class="tbl"><thead><tr><th></th><th>השבוע</th><th>מההתחלה</th></tr></thead><tbody>
        <tr><td><b>הכל ביחד</b></td><td><b>${pc((r.word_week || {}).all)}</b></td><td><b>${pc(r.word_all.all)}</b></td></tr>
        ${Object.entries(WI).filter(([k]) => r.word_all[k] != null).map(([k, v]) => `<tr><td>${v}</td><td>${pc((r.word_week || {})[k])}</td><td>${pc(r.word_all[k])}</td></tr>`).join('')}</tbody></table></section>` : ''}
      <section class="card"><div class="ct">תוכנית פעולה</div>
        ${[...(f.plan_habits || []), ...(f.plan_once || []), ...(f.plan_support || [])].filter((h) => h && h.text).map((h) => `<p class="it">${esc(line(h))}</p>`).join('') || '<p class="hint">חסרה</p>'}</section>
      <section class="card"><div class="ct">סטטוס</div>
        <div class="seg" id="mk"><button type="button" class="${r.member ? 'on' : ''}" data-v="1">מצטרפת</button><button type="button" class="${!r.member ? 'on' : ''}" data-v="0">עוד לא</button></div>
        <div class="seg" id="kd">${Object.entries(KIND).map(([k, v]) => `<button type="button" class="${r.kind === k ? 'on' : ''}" data-v="${k}">${v}</button>`).join('')}</div>
        ${r.self_kind && r.self_kind !== r.kind ? `<p class="hint">היא סימנה בכניסה: ${KIND[r.self_kind]}</p>` : ''}</section>
      ${(u.feedback || []).length ? `<h3 style="margin:16px 0 8px">המשוב השבועי שלה</h3>${u.feedback.map((x) => `<section class="card flat"><p class="hint">השבוע של ${esc(x.week_start)}${x.seen_at ? ' · קראה' : ' · עוד לא קראה'}</p><div class="fbbody">${mdLite ? mdLite(x.body) : esc(x.body)}</div></section>`).join('')}` : ''}
      <h3 style="margin:16px 0 8px">היומן</h3><div id="wkbox">${wk.shared ? weekNav(wk) : ''}${journal(wk)}</div>`;
    const loadWeek = async (ws) => { const box = m.querySelector('#wkbox'); box.style.opacity = '.5';
      try { wk = await api.admin.userWeek(id, ws); box.innerHTML = (wk.shared ? weekNav(wk) : '') + journal(wk); } catch (x) { toast(x.message); } box.style.opacity = ''; };
    m.querySelector('#wkbox').addEventListener('click', (e) => { const b = e.target.closest('[data-wk]'); if (b && b.dataset.wk) loadWeek(b.dataset.wk); });
    m.querySelector('#wkbox').addEventListener('change', (e) => { if (e.target.id === 'wksel') loadWeek(e.target.value); });
    m.querySelector('#mk').addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; try { await api.admin.update(id, { member: b.dataset.v === '1' }); r.member = b.dataset.v === '1'; m.querySelectorAll('#mk button').forEach((x) => x.classList.toggle('on', x === b)); toast('נשמר'); } catch (x) { toast(x.message); } });
    m.querySelector('#kd').addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; try { await api.admin.update(id, { kind: b.dataset.v }); r.kind = b.dataset.v; m.querySelectorAll('#kd button').forEach((x) => x.classList.toggle('on', x === b)); toast('נשמר'); } catch (x) { toast(x.message); } });
    m.querySelector('.close').focus();
  }

  draw();
}

function exportApproved(rows) {
  const head = ['שם', 'מייל', 'תאריך אישור', 'סוג', 'השבוע במסלול', 'השלב הבא', 'נעצרה על שלב', 'עודכן'];
  const q = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const d = (v) => (v ? new Date(v).toLocaleDateString('he-IL') : '');
  const lines = rows.map((r) => [r.full_name, r.email, d(r.approved_at), r.type, r.track_week, r.next_step, r.stuck == null ? '' : r.stuck ? 'כן' : 'לא', d(r.status_at)].map(q).join(','));
  const blob = new Blob(['\ufeff' + [head.map(q).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `מאשרות-אוריה-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
}
function exportCsv(rows) {
  const head = ['שם', 'מייל', 'סוג', 'מצטרפת', 'סוף התנסות', 'ימים שפתחה השבוע', 'ימים שסגרה השבוע', 'ימים מאז פתיחה אחרונה', 'פעולות מפתח שבוצעו', 'עמידה במילה השבוע %', 'עמידה במילה מההתחלה %', 'עומק %', 'הישג מפתח', 'חלקי בסיס מתוך 4', 'יומן משותף', 'רמת תרגול'];
  const q = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const lines = rows.map((r) => [r.full_name, r.email, r.kind, r.member ? 'כן' : 'לא', r.trial_end, (r.week_open || []).filter(Boolean).length, (r.week_close || []).filter(Boolean).length,
    r.days_since_open, r.key_total ? `${r.key_done}/${r.key_total}` : '', (r.word_week || {}).all, (r.word_all || {}).all, r.depth, r.achievement, r.foundation_parts, r.share_journal ? 'כן' : 'לא', r.level_name].map(q).join(','));
  const blob = new Blob(['﻿' + [head.map(q).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `בוגרות-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
}
