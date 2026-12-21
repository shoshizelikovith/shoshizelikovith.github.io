(() => {
'use strict';

// ---------- צבעי המצעים ----------
const C = { rust:'#B5552B', charcoal:'#363B3F', taupe:'#9C8F82', taupeL:'#CDC3B7', cream:'#F3EEE6',
            plate:'#D9D1C6', empty:'#ECE6DC', emptyStud:'#E2DBCF', ghost:'#B8AE9F' };
const NIGHTS = 6;                                   // מוצ״ש עד חמישי. ליל שישי לא נספר
const DAYNAME = ['מוצ״ש','ראשון','שני','שלישי','רביעי','חמישי'];
const DAYSHORT = ['מ״ש','א׳','ב׳','ג׳','ד׳','ה׳'];
const STEP_ICON = { 'חדר מסודר ובאים לארוחת ערב':'🍽️', 'סידור חדר':'🧹', 'ארוחת ערב':'🍽️', 'סיום ארוחה וברכת המזון':'🙏', 'מקלחת':'🚿',
  'צחצוח שיניים':'🪥', 'בגדים למחר':'👕', 'נכנסים למיטה':'🛏️', 'קריאת שמע שעל המיטה':'📖', 'שקט':'🌙' };
const TABS = [['', '🏠', 'הבית שלי'], ['evening', '🌙', 'הערב שלי'], ['vault', '💰', 'הכספת'], ['words', '💬', 'המשפטים שלי'], ['tips', '💡', 'טיפים']];

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2,'0');
const iso = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (s,n) => { const d = parse(s); d.setDate(d.getDate()+n); return iso(d); };
const weekOf = s => { const d = parse(s); d.setDate(d.getDate() - (d.getDay()+1)%7); return iso(d); };
const mins = t => { const [h,m] = t.split(':').map(Number); return h*60+m; };
const dm = s => { const d = parse(s); return d.getDate()+'.'+(d.getMonth()+1); };
const dayName = s => DAYNAME[(parse(s).getDay()+1)%7] || 'שישי';
const nightsOf = ws => Array.from({length:NIGHTS}, (_,i) => addDays(ws,i));
const today = iso(new Date());

function shade(hex, amt){
  const n = parseInt(hex.slice(1),16);
  const f = v => Math.max(0, Math.min(255, Math.round(amt<0 ? v*(1+amt) : v+(255-v)*amt)));
  return '#'+[n>>16,(n>>8)&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('');
}
const b64d = s => { s = s.replace(/-/g,'+').replace(/_/g,'/'); while (s.length%4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };

// ---------- החוקים (כפי שנסגרו עם GPT, עם הדילול של 9.10) ----------
function evalNight(n, kid, S){
  const t = n.special || kid.targets;
  const late = (a, b) => mins(a) - mins(b);
  const ds = n.start ? late(n.start, t.start) : 999, dq = n.quiet ? late(n.quiet, t.quiet) : 999;
  // התחשבות חריגה של אמא (override): נחשב בזמן, ונרשם עם סיבה באזור של אמא. לא נחשב ״מדויק״
  const ov = n.override || {};
  // שושי, 20.12: במוצ״ש לא בודקים ארוחה וחדר מסודר - רק שקט
  const noStart = n.noStart || (!n.special && n.date >= '2026-12-19' && parse(n.date).getDay() === 6);
  const startOk = noStart || ds <= S.graceMinutes || !!ov.start, quietOk = dq <= S.graceMinutes || !!ov.quiet;
  // הסדר: שלוש תיבות בדף (צחצוח, בגדים למחר, קריאת שמע). כולן חייבות להיות מסומנות
  const routineOk = n.done ? !!(n.done.teeth && n.done.clothes && n.done.shema) : n.routine !== false;
  // שושי, 12.10: הכסף הבסיסי הוא על השעות בלבד. התיבות המסומנות פותחות את בונוסי ההפתעה
  // ערב ״לא נספר״ (excluded) - החלטת אמא: לא מוריד ולא מעלה. בלי כסף, בלי הפתעות, ולא שובר רצף
  const qualifies = !n.excluded && startOk && quietOk;
  // הקדמה (שושי, 2.11): הגעה לארוחה או כניסה לשקט 5 דקות לפני היעד. נצבר לרצף, והתיבות פותחות את ההפתעה
  const E = S.earlyMinutes || 5, earlyStart = !!n.start && ds <= -E, earlyQuiet = !!n.quiet && dq <= -E;
  return { ...n, routineOk, startOk, quietOk, qualifies, earlyStart, earlyQuiet,
    early: qualifies && routineOk && n.date >= (S.earlyFrom || '2000-01-01') && (earlyStart || earlyQuiet),
    exact: qualifies && routineOk && ds <= 0 && dq <= 0,
    alone: !n.excluded && routineOk && n.indep === 'לבד',
    graceStart: ds > 0 && ds <= S.graceMinutes, graceQuiet: dq > 0 && dq <= S.graceMinutes,
    // שושי, 20.12: שקט באיחור של יותר מ-20 דקות = המתנה מתייקרת ב-5
    penalty: !n.excluded && !ov.quiet && !!n.quiet && n.date >= (S.latePenaltyFrom || '2999') && dq > (S.latePenaltyMinutes || 20), quietLate: dq };
}

function build(D){
  const S = D.settings, out = {};
  for (const k of D.kids){
    const byDate = {}, earn = [];
    const all = D.nights.filter(n => n.kid===k.id);
    // ערב דווח אם יש בו משהו מהערב (גם בלי שעות). רשומה של בוקר בלבד היא רק צחצוח בבוקר
    const hasEvening = n => ['start','quiet','indep','done','routine','special'].some(f => n[f] !== undefined);
    const list = all.filter(hasEvening).map(n => evalNight(n,k,S)).sort((a,b)=>a.date.localeCompare(b.date));
    const morning = {};
    for (const n of all) if (n.morning !== undefined) morning[n.date] = !!n.morning;
    for (const n of list) byDate[n.date] = n;
    let alone = 0, exact = 0, earlyRun = 0;
    for (const n of list){
      if (n.excluded) continue;
      if (n.early){ if (++earlyRun % (S.earlyStreak||3) === 0) earn.push({ date:n.date, amt:S.earlyBonus||5, kind:'surprise', reason:'הפתעה: ערבים ברצף שהקדמת ב-5 דקות' }); }
      else earlyRun = 0;
    }
    for (const n of list){
      // שושי, 21.12: מה שעשו לבד (שלוש התיבות) נצבר להפתעה גם בערב שלא ניצח בשעות. מ-19.12, כדי לא לשנות את העבר
      if (!n.qualifies && n.alone && n.date >= '2026-12-19' && ++alone % S.surpriseEvery === 0) earn.push({ date:n.date, amt:S.surpriseIndep, kind:'surprise', reason:'הפתעה: ערבים שעשית הכל לבד' });
      if (!n.qualifies) continue;
      earn.push({ date:n.date, amt:S.base, kind:'base', reason:'ערב מנצח' });
      if (n.momAway && n.routineOk) earn.push({ date:n.date, amt:S.momAway, kind:'bonus', reason:'הסתדרתי גם בלי אמא' });
      if (n.alone && ++alone % S.surpriseEvery === 0) earn.push({ date:n.date, amt:S.surpriseIndep, kind:'surprise', reason:'הפתעה: ערבים שעשית הכל לבד' });
      if (n.exact && ++exact % S.surpriseEvery === 0) earn.push({ date:n.date, amt:S.surpriseExact, kind:'surprise', reason:'הפתעה: ערבים מדויקים' });
    }
    // רצפים - בתוך שבוע (מוצ״ש עד חמישי): כל 3 ברצף = בונוס, ו-6 = בונוס נוסף
    for (const ws of [...new Set(list.map(n => weekOf(n.date)))]){
      let run = 0;
      for (const d of nightsOf(ws)){
        if (byDate[d]?.excluded) continue;
        if (byDate[d]?.qualifies){
          run++;
          if (run === 3 || run === 6) earn.push({ date:d, amt:S.streak3, kind:'streak', reason:'3 ערבים מנצחים ברצף' });
          if (run === 6) earn.push({ date:d, amt:S.streak6, kind:'streak', reason:'שבוע מושלם: 6 ערבים' });
        } else run = 0;
      }
    }
    // צחצוח בוקר וערב, לפי הסדר: בקרים מראשון עד שישי (שבת בבוקר לא נספר), ערבים ממוצ״ש עד חמישי (ליל שבת לא נספר).
    // שבוע שלם = 6 בקרים + 6 ערבים ברצף = הפתעה
    const eveTeeth = d => { const n = byDate[d]; return !!n && (n.done ? !!n.done.teeth : n.routine !== false); };
    const lastAny = all.map(n=>n.date).sort().pop();
    let brushRun = 0;
    if (lastAny) for (let d = D.trackingFrom; d <= lastAny; d = addDays(d,1)){
      const dow = parse(d).getDay();
      const events = [];
      if (dow !== 6) events.push(!!morning[d]);
      if (dow !== 5 && (d < lastAny || byDate[d])) events.push(eveTeeth(d));
      for (const ok of events){
        if (ok){ if (++brushRun % (S.brushStreak*2) === 0) earn.push({ date:d, amt:S.brushBonus, kind:'surprise', reason:'הפתעה: שבוע שלם של צחצוח בבוקר ובערב' }); }
        else brushRun = 0;
      }
    }
    for (const b of D.bonuses.filter(b=>b.kid===k.id)) earn.push({ date:b.date, amt:b.amt, kind:'surprise', reason:b.reason });
    earn.sort((a,b)=>b.date.localeCompare(a.date));
    const total = earn.reduce((a,e)=>a+e.amt,0);
    const buys = (D.spent||[]).filter(s=>s.kid===k.id);
    const spent = buys.reduce((a,s)=>a+s.amt,0);
    const goal = D.goals?.[k.id] || { name:D.goal.name, price:D.goal.shares?.[k.id] ?? D.goal.price, kind:'drone', emoji:'🚁' };
    const raises = list.filter(n => n.penalty).map(n => ({ date:n.date, amt:S.latePenalty || 5, late:n.quietLate }));
    const share = goal.price + raises.reduce((a,r)=>a+r.amt,0);
    const balance = total - spent;
    let streak = 0;
    const lastN = list[list.length-1];
    if (lastN) for (const d of nightsOf(weekOf(lastN.date)).filter(d=>d<=lastN.date).reverse()){ if (byDate[d]?.excluded) continue; if (byDate[d]?.qualifies) streak++; else break; }
    const from = addDays(lastN ? lastN.date : today, -30);
    const recent = list.filter(n => n.date > from);
    const grace = { start: recent.filter(n=>n.graceStart).length, quiet: recent.filter(n=>n.graceQuiet).length };
    out[k.id] = { kid:k, goal, raises, list, byDate, morning, brushRun, earn, buys, total, spent, balance, share,
                  toGoal: Math.max(0, share - balance), goalP: Math.min(1, balance/share), streak, grace };
  }
  return out;
}

// ---------- SVG ----------
function brickSVG(i, color, W, BH, H, outline){
  const y = H - (i+1)*BH, ST = 5;
  if (outline) return `<rect x="2" y="${y+1}" width="${W-4}" height="${BH-3}" rx="3" fill="none" stroke="${C.ghost}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
  const hi = shade(color, .2), sh = shade(color, -.25);
  let s = '';
  for (const cx of [W*0.28, W*0.72]) s += `<rect x="${cx-7}" y="${y-ST}" width="14" height="${ST+2}" rx="2" fill="${color}"/><rect x="${cx-7}" y="${y-ST}" width="14" height="2" rx="1" fill="${hi}"/>`;
  return s + `<rect x="1" y="${y}" width="${W-2}" height="${BH}" rx="3" fill="${color}"/>`
           + `<rect x="1" y="${y+BH-4}" width="${W-2}" height="4" rx="2" fill="${sh}"/>`
           + `<rect x="3" y="${y+1}" width="${W-6}" height="2" rx="1" fill="${hi}"/>`;
}
function towerSVG(n, isFuture){
  const W = 56, BH = 20, H = 3*BH + 7;
  let s = '';
  if (!n){
    if (!isFuture) s = `<rect x="2" y="${H-BH}" width="${W-4}" height="${BH-2}" rx="3" fill="none" stroke="${C.ghost}" stroke-width="2" stroke-dasharray="4 3"/><text x="${W/2}" y="${H-BH+14}" text-anchor="middle" font-size="12" font-weight="700" fill="${C.ghost}">?</text>`;
  } else {
    const mid = !n.routineOk ? null : n.indep === 'לבד' ? C.taupe : n.indep === 'תזכורת אחת' ? C.taupeL : null;
    s += brickSVG(0, C.rust, W, BH, H, !n.startOk);
    s += brickSVG(1, mid || C.taupe, W, BH, H, !mid);
    s += brickSVG(2, C.charcoal, W, BH, H, !n.quietOk);
  }
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}</svg>`;
}
const DRONE = [
  'PPPPPPPP..........PPPPPPPP',
  '...MM................MM...',
  '...AAAAAABBBBBBBBAAAAAA...',
  '.........BBBYYBBB.........',
  '.........BBBBBBBB.........',
  '..........BBBBBB..........',
  '...........CCCC...........',
  '.......LL...CC...LL.......',
  '......LL..........LL......',
  '.....LLLL........LLLL.....'
];
const DRONE_COL = { P:C.taupeL, M:C.charcoal, A:C.taupe, B:C.rust, Y:C.cream, C:C.charcoal, L:C.taupe };
// ---------- מוזאיקת לבנים: כל שקל = לבנה אחת, והדגם נבנה לבנה אחרי לבנה ----------
const BIKE = [".......................................DDDDDDDDDDD.......", "..................DDDDDDDDD.............D.......DD.......", "..................DDDDDDDDD.............D.......D........", "......................D.................D......DD........", "......................RRRRRRRRRR........D......D.........", "......................R........RRRRRRRRRR................", "........WWWWWWW......RRR...............RRRVVVVVVV........", "......WW.......WW...R..R..............RRRR.......VV......", ".....W...........W.R...R......D......RRV.R.........V.....", "...WW.............RW...R.......D....RRV..RR.........VV...", "...W.............RRW...RR......DD..RRV....R..........V...", "..W..W..........RR..W...R.......D.RRV.....RR..........V..", ".W....W........RR....W..R........RRV......RR...........V.", ".W.....W.......R.....W..R.......RR.V.......R...........V.", "W.......W.....R.......W.RR.....RR.V........RR...........V", "W........W...R........W..R....RR..V.........R...........V", "W.........W.R.........W..RDD.RR...V.........RR..........V", "W.......WW.SRRRWWWWWW.W.DR..RR....V.........RR..........V", "W.........S.S..RRRRRRRRD.RRRRD....V..........R..........V", "W........S.W.S........WRRRRR.D....V.....................V", "W.......SS.W.SS.......WD..R..D....V.....................V", ".W.....WS..W..SW.....W..D...D......V...................V.", ".W....WS...W...SW....W...DDD.......V...................V.", "..W..WS....W....SW..W...............V.................V..", "...W.SS....W....SS.W.................V...............V...", "...WWS.....W.....SWW.................VV.............VV...", "....SW.....W.....WS....................V...........V.....", ".SSSSSSSSSSSSSSSSSSSSS..................VV.......VV......", "........WWWWWWW...........................VVVVVVV........"];
const BIKE_COL = { S:C.charcoal, R:'#B8322A', W:C.taupe, V:C.taupe, D:C.charcoal };
const BIKE_ORDER = 'SRWVD';       // מתקן, שלדה, גלגל אחורי, גלגל קדמי, פרטים
const BOX = [
  '..BBB......BBB..',
  '...BBBB..BBBB...',
  '.....BBBBBB.....',
  'LLLLLLLRRLLLLLLL',
  'LLLLLLLRRLLLLLLL',
  '..XXXXXRRXXXXX..',
  '..XXXXXRRXXXXX..',
  '..XXXXXRRXXXXX..',
  '..XXXXXRRXXXXX..',
  '..XXXXXRRXXXXX..',
  '..XXXXXRRXXXXX..',
  '..XXXXXRRXXXXX..',
  '..XXXXXRRXXXXX..',
  '..XXXXXRRXXXXX..'
];
const BOX_COL = { X:C.rust, L:'#9E3B27', R:C.charcoal, B:C.charcoal };
const KINDS = {
  box:   { rows:BOX, col:BOX_COL, label:'קופסת מתנה מלבנים',
    order: cells => cells.slice().sort((a,b) => b[0]-a[0] || a[1]-b[1]) },
  drone: { rows:DRONE, col:DRONE_COL, label:'רחפן מלבנים',
    order: cells => cells.slice().sort((a,b) => b[0]-a[0] || b[1]-a[1]) },
  bike:  { rows:BIKE, col:BIKE_COL, label:'אופניים מלבנים',
    order: cells => cells.slice().sort((a,b) => BIKE_ORDER.indexOf(a[2])-BIKE_ORDER.indexOf(b[2]) || a[1]-b[1] || b[0]-a[0]) }
};
function mosaicSVG(kind, progress){
  const K = KINDS[kind] || KINDS.drone, R = K.rows, rowsN = R.length, cols = R[0].length;
  const cs = Math.round(Math.min(22, 660/cols));
  const cells = [];
  R.forEach((row,r) => [...row].forEach((ch,c) => { if (ch !== '.') cells.push([r,c,ch]); }));
  const ordered = K.order(cells), filled = Math.round(ordered.length * Math.min(1, progress));
  let s = '';
  ordered.forEach(([r,c,ch], i) => {
    const x = c*cs, y = r*cs, on = i < filled, col = on ? K.col[ch] : '#E3DCD0', e = Math.max(2, cs*0.2);
    s += `<rect x="${x+1}" y="${y+1}" width="${cs-2}" height="${cs-2}" rx="${cs>14?3:2}" fill="${col}"/>`
       + `<rect x="${x+1}" y="${y+cs-1-e}" width="${cs-2}" height="${e}" rx="1.5" fill="${on ? shade(col,-.22) : '#D6CEC1'}"/>`
       + `<circle cx="${x+cs/2}" cy="${y+cs/2-1}" r="${cs*0.25}" fill="${on ? shade(col,.18) : '#EBE5DA'}"/>`;
  });
  return { svg:`<svg class="mosaic" viewBox="0 0 ${cols*cs} ${rowsN*cs}" role="img" aria-label="${K.label}">${s}</svg>`, total:ordered.length, filled };
}

// ---------- state ----------
let DATA, M, weeks, wi;
const money = n => n + ' ' + DATA.settings.currency;
const kidImg = (k, cls='') => `<img class="${cls}" src="${esc(k.img)}" width="${k.w}" height="${k.h}" alt="${esc(k.name)}">`;
const sampleNote = () => DATA.sample ? `<p class="sample">אלה נתוני דוגמה. הם יוחלפו בנתונים האמיתיים מהדף הראשון שתצלמו.</p>` : '';
const theGoal = g => g.the || ('ה' + g.name);
const goalLine = st => st.toGoal ? `עוד <b>${money(st.toGoal)}</b> ל${esc(st.goal.the || st.goal.name)} שלך` : `<b>הגעת! ${st.goal.kind==='box' ? 'הקופסה מלאה, מקבלים את ' + esc(theGoal(st.goal)) : 'אפשר לקנות את ' + esc(theGoal(st.goal))}</b>`;
const bricksLine = st => `${Math.min(st.balance, st.share)} לבנים בנויות מתוך ${st.share}`;

// ---------- מי נכנס? ----------
function viewEntry(){
  const D = DATA, K = D.kids.map(k => M[k.id]);
  let h = sampleNote() + `<h2 class="page-title">מי נכנס?</h2><div class="pick">`;
  for (const st of K) h += `<a class="pick-kid" href="#/${st.kid.id}">
      ${kidImg(st.kid)}<span class="pick-name">${esc(st.kid.name)}</span>
      <span class="pick-money">בכספת ${money(st.balance)}</span></a>`;
  if (D.view === 'parent') h += `<a class="pick-kid mom" href="#/mom"><span class="pick-icon">🔒</span><span class="pick-name">האזור של אמא</span><span class="pick-money">רק בקישור שלך</span></a>`;
  h += `</div><div class="dreams">${K.map(st => { const m = mosaicSVG(st.goal.kind, st.goalP); return `<section class="card goal">
    <div class="goal-head"><h2>${st.goal.emoji} ${esc(st.goal.name)} של ${esc(st.kid.name)} · ${money(st.share)}</h2></div>
    ${m.svg}
    <div class="bar" aria-hidden="true"><i style="width:${(st.goalP*100).toFixed(1)}%"></i></div>
    <p class="goal-line">${goalLine(st)} <span class="sub">(${bricksLine(st)})</span></p>
  </section>`; }).join('')}</div>`;
  return h;
}

// ---------- הבית שלי ----------
function viewHome(st){
  const D = DATA, S = D.settings, k = st.kid, ws = weeks[wi], dates = nightsOf(ws), days7 = [...dates, addDays(ws,6)];
  const ns = dates.map(d => st.byDate[d]), rep = ns.filter(Boolean), cnt = f => rep.filter(f).length;
  const wEarn = st.earn.filter(e => e.date >= ws && e.date <= days7[6]);
  const wSum = wEarn.reduce((a,e)=>a+e.amt,0);
  const nightSum = d => st.earn.filter(e => e.date===d && e.kind==='base').reduce((a,e)=>a+e.amt,0);
  const fb = D.weeks.filter(w => w.kid===k.id).sort((a,b)=>b.week.localeCompare(a.week))[0];
  // ערב שלא ניצח אבל היה בו מאמץ אמיתי: התחיל בזמן, עשה הכל לבד וסימן את כל הסדר. הכרה, בלי כסף
  const effort = n => n && !n.qualifies && n.startOk && n.routineOk && n.indep === 'לבד';
  const kudos = [
    ...dates.filter((d,i) => effort(ns[i])).map(d => `${dayName(d)}: באת לארוחה בזמן עם חדר מסודר, עשית הכל לבד וסימנת צחצוח, בגדים וקריאת שמע. נשאר רק דבר אחד, להגיע לשקט ב-${(st.byDate[d].special||k.targets).quiet}. אתה ממש קרוב!`),
    ...(D.praise||[]).filter(p => p.kid===k.id && p.date >= ws && p.date <= days7[6]).map(p => p.text)
  ];
  const graceMsg = st.grace.quiet >= S.graceNotice ? 'שמנו לב שאתה כמעט תמיד מגיע לשקט, אבל הרבה פעמים ממש על הקצה. בוא ננסה 3 ערבים להתחיל 5 דקות קודם.'
                 : st.grace.start >= S.graceNotice ? 'שמנו לב שאתה הרבה פעמים מגיע לארוחה ממש על הקצה. בוא ננסה 3 ערבים לסיים את החדר 5 דקות קודם.' : '';
  return sampleNote() + `
  <section class="hero">
    ${kidImg(k, 'hero-img')}
    <div class="hero-txt"><h2>היי ${esc(k.name)}!</h2>
      <div class="hero-money"><span>בכספת שלך</span><b>${money(st.balance)}</b></div>
      ${st.streak>1?`<div class="hero-streak">🔥 ${st.streak} ערבים מנצחים ברצף</div>`:''}</div>
  </section>
  <a class="card tonight" href="#/${k.id}/evening">
    <span class="t-icon">🌙</span>
    <span class="t-txt"><b>הערב:</b> חדר מסודר ובאים לארוחה ב-<b>${k.targets.start}</b><br>שקט במיטה ב-<b>${k.targets.quiet}</b></span>
    <span class="t-go">למסלול שלי ‹</span></a>
  <section class="card">
    <div class="week-head"><h2>השבוע שלי</h2>
      <div class="weeknav"><button type="button" data-w="-1" aria-label="שבוע קודם" ${wi===0?'disabled':''}>›</button>
        <span>${dm(days7[0])} עד ${dm(days7[6])}</span>
        <button type="button" data-w="1" aria-label="שבוע הבא" ${wi===weeks.length-1?'disabled':''}>‹</button></div></div>
    <p class="week-sum">${money(wSum)} השבוע</p>
    <div class="tower">${ns.map((n,i)=>`<div class="night">${towerSVG(n, dates[i]>=today)}</div>`).join('')}<div class="night shab">🕯️</div></div>
    <div class="mrow">${days7.map((d,i) => i===0 ? '<span class="none"></span>' : `<span class="${st.morning[d]?'on':''}" title="צחצוח בבוקר">${st.morning[d]===undefined ? '' : '🪥'}</span>`).join('')}</div>
    <div class="dlabel">${dates.map((d,i)=>{ const n = ns[i], v = nightSum(d);
      return `<span><b>${DAYSHORT[i]}</b>${dm(d)}<em class="${v?'won':''}">${n ? (v ? money(v) : n.excluded ? 'לא נספר' : effort(n) ? '⭐' : '-') : (d < today ? 'חסר' : '')}</em>${n&&n.special?'<i class="sp">חריג</i>':''}${n&&n.override?'<i class="sp">באישור אמא</i>':''}</span>`; }).join('')}<span><b>ו׳</b>${dm(days7[6])}<em>שבת שלום</em></span></div>
    <div class="legend">
      <span><i style="background:${C.rust}"></i>לארוחה בזמן</span>
      <span><i style="background:${C.taupe}"></i>עשיתי לבד</span>
      <span><i style="background:${C.taupeL}"></i>עם תזכורת</span>
      <span><i style="background:${C.charcoal}"></i>שקט בזמן</span>
      <span>🪥 צחצוח בבוקר</span></div>
    <div class="chips">
      <span class="chip">🌙 שקט בזמן: ${cnt(n=>n.quietOk)} מתוך ${rep.length}</span>
      <span class="chip">🍽️ לארוחה בזמן: ${cnt(n=>n.startOk)} מתוך ${rep.length}</span>
      <span class="chip">💪 לבד: ${cnt(n=>n.indep==='לבד')} מתוך ${rep.length}</span>
      <span class="chip">⏱️ הקדמתי ב-5 דקות: ${cnt(n=>n.early)} מתוך ${rep.length}</span>
      <span class="chip">🪥 ${st.brushRun===1 ? 'צחצוח אחד' : st.brushRun+' צחצוחים'} ברצף, בוקר וערב</span></div>
    ${wEarn.filter(e=>e.kind!=='base').map(b=>`<p class="bonus ${b.kind}">+${money(b.amt)} · ${esc(b.reason)}</p>`).join('')}
    ${graceMsg?`<p class="nudge">${esc(graceMsg)}</p>`:''}
  </section>
  ${k.reco ? `<section class="card reco"><h2>🧭 ההמלצה שלי</h2>
    ${[['💪','במה אני כבר חזק','strong'],['🌱','במה אפשר להשתפר','grow'],['🎯','על מה אני מתמקד','focus']].map(([ic,t,f]) => k.reco[f] && k.reco[f].length ? `<div class="rc"><h3>${ic} ${t}</h3><ul>${k.reco[f].map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>` : '').join('')}
  </section>` : ''}
  ${kudos.length ? `<section class="card kudos"><h2>⭐ כל הכבוד!</h2>${kudos.map(t=>`<p>${esc(t)}</p>`).join('')}</section>` : ''}
  ${fb ? `<section class="booklet"><div class="booklet-head"><span class="step">שבוע ${dm(fb.week)}</span><h2>המשוב שלי</h2></div>
    <div class="fb"><p>${esc(fb.feedback)}</p>${fb.next?`<p class="try"><b>האתגר שלי לשבוע הבא:</b> ${esc(fb.next)}</p>`:''}</div></section>` : ''}
  <a class="card goal-mini" href="#/${k.id}/vault"><span>${st.goal.emoji}</span><div><div>${goalLine(st)}</div>
    <div class="bar" aria-hidden="true"><i style="width:${(st.goalP*100).toFixed(1)}%"></i></div></div></a>`;
}

// ---------- הערב שלי ----------
function viewEvening(st){
  const S = DATA.settings, k = st.kid;
  const goals = [k.targets.start, k.targets.quiet];
  return `<h2 class="page-title">הערב שלי</h2>
  <p class="lead">שתי השעות הכי חשובות בערב:</p>
  <div class="big-goals">
    <div class="big-goal"><span class="bg-icon">🍽️</span><span class="bg-label">חדר מסודר ובאים לארוחה</span><b>${k.targets.start}</b></div>
    <div class="big-goal night"><span class="bg-icon">🌙</span><span class="bg-label">שקט במיטה</span><b>${k.targets.quiet}</b><small class="bg-note">אמא רושמת בבוקר מתי היה שקט</small></div>
  </div>
  <section class="card"><h2>המסלול שלי</h2><p class="sub">צעד אחרי צעד, כל ערב.</p>
    <ol class="steps">${k.route.map(([name, t]) => {
      const key = (name==='חדר מסודר ובאים לארוחת ערב' && t===goals[0]) || (name==='שקט' && t===goals[1]);
      return `<li class="${key?'key':''}"><span class="s-icon">${STEP_ICON[name]||'⭐'}</span><span class="s-name">${esc(name)}</span><b class="s-time">${t}</b></li>`; }).join('')}</ol>
    <p class="sub">צחצוח, בגדים למחר וקריאת שמע: אמא שואלת כל יום מה עשית. העיקר שעשית.</p></section>
  <section class="card how"><h2>איך מרוויחים</h2>
    <div class="earn"><span>🏆</span><p><b>ערב מנצח</b> = באתי לארוחה בזמן עם חדר מסודר + שקט בזמן<br><b class="amt">${money(S.base)}</b></p></div>
    <div class="earn"><span>✅</span><p><b>צחצוח, בגדים וקריאת שמע כל ערב</b><br>מי שעושה הכל, מחכות לו הפתעות...</p></div>
    <div class="earn"><span>🔥</span><p><b>3 ערבים מנצחים ברצף</b><br>עוד <b class="amt">${money(S.streak3)}</b> (אפשר פעמיים בשבוע)</p></div>
    <div class="earn"><span>⭐</span><p><b>שבוע שלם, 6 ערבים</b><br>עוד <b class="amt">${money(S.streak6)}</b></p></div>
    <div class="earn"><span>🪥</span><p><b>צחצוח בבוקר ובערב, כל יום ברצף</b><br>תסמנו כל בוקר ותעקבו אחרי הרצף. מי שמתמיד, מחכה לו הפתעה...</p></div>
    <div class="earn"><span>⏱️</span><p><b>מי שמקדים ב-5 דקות</b> לארוחה או לשקט, ועושה את זה כמה ערבים ברצף<br>מחכה לו הפתעה...</p></div>
    <div class="earn"><span>🤫</span><p><b>מה זה שקט?</b> כשאמא לא שומעת שום רעש. אמא רושמת את השעה בבוקר, לא צריך לסמן בערב.</p></div>
    <div class="earn"><span>🎁</span><p><b>ויש גם הפתעות</b><br>על דברים שהופכים אותך למנהל ערב אלוף...</p></div>
    <div class="earn"><span>🌟</span><p><b>במוצאי שבת</b> בודקים רק את השקט.</p></div>
    <div class="earn"><span>⚠️</span><p><b>שקט באיחור של יותר מ-${S.latePenaltyMinutes||20} דקות?</b><br>המתנה שלך מתייקרת ב-${money(S.latePenalty||5)}.</p></div>
    <p class="sub">יש לך ${S.graceMinutes} דקות חסד. אבל הכי טוב להגיע בזמן.</p></section>`;
}

// ---------- הכספת ----------
function viewVault(st){
  const D = DATA, k = st.kid, idx = D.kids.indexOf(k);
  const K = D.kids.map(x => M[x.id]);
  const m = mosaicSVG(st.goal.kind, st.goalP);
  return `<h2 class="page-title">הכספת שלי</h2>
  <div class="coin"><span>יש לי</span><b>${money(st.balance)}</b></div>
  <section class="card goal"><h2>${st.goal.emoji} ${esc(theGoal(st.goal))} שלי</h2>
    ${m.svg}
    <p class="goal-line">${goalLine(st)}</p>
    <div class="bar" aria-hidden="true"><i style="width:${(st.goalP*100).toFixed(1)}%"></i></div>
    <p class="sub"><b>כל שקל הוא לבנה אחת.</b> ${bricksLine(st)}. ${st.goal.kind==='box' ? `צריך ${money(st.share)}. כשהקופסה מלאה, מקבלים את ${esc(theGoal(st.goal))}!` : `${esc(theGoal(st.goal))} עולה ${money(st.share)}. כשהוא שלם, אפשר לקנות אותו.`}</p>
    ${st.raises.length ? `<p class="sub raise">⚠️ המחיר עלה ב-${money(st.raises.reduce((a,r)=>a+r.amt,0))}, כי ${st.raises.length===1 ? 'ערב אחד' : st.raises.length + ' ערבים'} השקט איחר ביותר מ-${DATA.settings.latePenaltyMinutes||20} דקות: ${st.raises.map(r=>`${dayName(r.date)} ${dm(r.date)}`).join(', ')}</p>` : ''}
    ${st.goal.model ? `<p class="sub model">הדגם: <bdi>${esc(st.goal.model)}</bdi>${st.goal.pieces ? ` · ${st.goal.pieces.toLocaleString('en')} חלקים` : ''}</p>` : ''}</section>
  <section class="card"><h2>מאיפה הכסף?</h2>
    ${st.earn.length ? `<ul class="ledger">${st.earn.map(e=>`<li><span>${dayName(e.date)} ${dm(e.date)}</span><span>${esc(e.reason)}</span><b>+${money(e.amt)}</b></li>`).join('')}</ul>` : '<p class="sub">עוד אין. הערב המנצח הראשון כבר בדרך.</p>'}</section>
  ${st.buys.length ? `<section class="card"><h2>מה קניתי</h2><ul class="ledger">${st.buys.map(b=>`<li><span>${dm(b.date)}</span><span>${esc(b.what)}</span><b>-${money(b.amt)}</b></li>`).join('')}</ul></section>` : ''}`;
}

// ---------- המשפטים שלי ----------
function viewWords(st){
  const k = st.kid, ws = DATA.weeks.filter(w => w.kid===k.id).sort((a,b)=>b.week.localeCompare(a.week));
  const rem = ws.filter(w => w.remember), worked = ws.filter(w => w.worked);
  return `<h2 class="page-title">המשפטים שלי</h2>
  <section class="card"><h2>משפטים שאני רוצה לזכור</h2>
    ${rem.length ? `<div class="tiles">${rem.map(w=>`<div class="tile k${DATA.kids.indexOf(k)+1}">״${esc(w.remember)}״<small>שבוע ${dm(w.week)}</small></div>`).join('')}</div>` : '<p class="sub">כאן יופיעו המשפטים שתכתוב בסוף השבוע.</p>'}</section>
  ${worked.length ? `<section class="card"><h2>מה עבד לי</h2><ul class="plain">${worked.map(w=>`<li>${esc(w.worked)} <span class="sub">· שבוע ${dm(w.week)}</span></li>`).join('')}</ul></section>` : ''}`;
}

// ---------- טיפים ----------
function viewTips(st){
  const k = st.kid, last = DATA.weeks.filter(w => w.kid===k.id).sort((a,b)=>b.week.localeCompare(a.week))[0];
  return `<h2 class="page-title">טיפים</h2>
  ${last && (last.next || last.tryNext) ? `<section class="card exp"><h2>🧪 הניסוי שלי השבוע</h2><p class="big">${esc(last.next || last.tryNext)}</p>
    ${last.tryNext && last.next && last.tryNext!==last.next ? `<p class="sub">מה אני כתבתי: ${esc(last.tryNext)}</p>`:''}</section>` : ''}
  <section class="card"><h2>טיפים שיכולים לעזור לי</h2>
    <ul class="tips">${(k.tips||[]).map(t=>`<li><span>💡</span><p>${esc(t)}</p></li>`).join('')}</ul></section>`;
}

// ---------- האזור של אמא ----------
function viewMom(){
  const D = DATA, S = D.settings;
  const last = addDays(today, -1), missing = [];
  for (const k of D.kids)
    for (let w = weekOf(D.trackingFrom); w <= last; w = addDays(w,7))
      nightsOf(w).forEach((d,i) => { if (d >= D.trackingFrom && d <= last && !M[k.id].byDate[d] && !(D.skipped||[]).some(r => d >= r.from && d <= r.to)) missing.push(`${DAYNAME[i]} ${dm(d)} · ${k.name}`); });
  const month = today.slice(0,7);
  const kname = id => D.kids.find(k=>k.id===id)?.name || id;
  const ovs = D.nights.filter(n => n.override).sort((a,b)=>b.date.localeCompare(a.date));
  const exc = D.nights.filter(n => n.excluded).sort((a,b)=>b.date.localeCompare(a.date));
  const notes = D.nights.filter(n => n.note).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);
  const reps = (D.momReports||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,14);
  return sampleNote() + `<h2 class="page-title">האזור של אמא</h2>
  <p class="lead">רק בקישור שלך. הילדים לא רואים את האזור הזה, וגם לא יכולים לפתוח אותו.</p>
  <section class="card parents">
    <div class="p-sec first"><h3>ערבים שחסר עליהם דיווח</h3>${missing.length?`<ul>${missing.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:'<p class="sub">אין. הכל מעודכן.</p>'}
      <p class="sub">ערב בלי דיווח לא נחשב כישלון. אפשר להשלים אותו בכל זמן, והוא מקבל ניקוד מלא גם בדיעבד.</p></div>
    ${D.kids.filter(k=>k.trackWet).map(k=>{ const r=(D.momReports||[]).filter(x=>x.kid===k.id&&x.wet!==undefined).sort((a,b)=>b.date.localeCompare(a.date)); let run=0; for(const x of r){ if(x.wet===false) run++; else break; }
      return `<div class="p-sec"><h3>מעקב הרטבה · ${esc(k.name)}</h3><p><b>${run}</b> בקרים יבשים ברצף · ${r.filter(x=>x.wet===false).length} יבשים, ${r.filter(x=>x.wet===true).length} רטובים מתוך ${r.length} שדווחו</p></div>`; }).join('')}
    <div class="p-sec"><h3>הדיווח שלי</h3>${reps.length?`<table class="rules">${reps.map(r=>`<tr class="long"><td>${dm(r.date)} · ${esc(kname(r.kid))}</td><td>${[r.wet===true?'הרטבה':r.wet===false?'בלי הרטבה':'', r.wake&&('קימה '+r.wake), r.tired&&('עייפות '+r.tired), r.calm&&('רוגע '+r.calm), r.focus&&('ריכוז '+r.focus), r.mood&&('מצב רוח '+r.mood)].filter(Boolean).map(esc).join(' · ')}${r.note?`<br><span class="sub">${esc(r.note)}</span>`:''}</td></tr>`).join('')}</table>`:'<p class="sub">עוד אין דיווחים.</p>'}
      <p class="sub">שולחים לקלוד במילים, למשל: ״דיווח אמא, איתמר: בלי הרטבה, קם בקלות, רגוע״.</p></div>
    ${exc.length?`<div class="p-sec"><h3>ערבים שלא נספרו</h3><ul>${exc.map(n=>`<li><b>${dm(n.date)} · ${esc(kname(n.kid))}</b> (${n.start||'-'} / ${n.quiet||'-'}): ${esc(n.excluded.reason||'')}</li>`).join('')}</ul><p class="sub">לא מורידים ולא מעלים: בלי כסף, ולא שוברים את הרצף.</p></div>`:''}
    ${ovs.length?`<div class="p-sec"><h3>התחשבויות חריגות שלי</h3><ul>${ovs.map(n=>`<li><b>${dm(n.date)} · ${esc(kname(n.kid))}</b> (${[n.override.start&&'התחלה',n.override.quiet&&'שקט'].filter(Boolean).join(' ו')} נחשב בזמן): ${esc(n.override.reason||'')}</li>`).join('')}</ul><p class="sub">סה״כ ${ovs.length}. כדי לראות אם זה נהיה דפוס.</p></div>`:''}
    ${notes.length?`<div class="p-sec"><h3>הערות מהערבים</h3><ul>${notes.map(n=>`<li>${dm(n.date)} · ${esc(kname(n.kid))}: ${esc(n.note)}</li>`).join('')}</ul></div>`:''}
    <div class="p-sec"><h3>החודש</h3><table class="rules">
      ${D.kids.map(k=>{ const m = M[k.id].earn.filter(e=>e.date.startsWith(month)).reduce((a,e)=>a+e.amt,0);
        return `<tr><td>${esc(k.name)}</td><td>${money(m)} מתוך יעד של ${money(S.monthlyBudget)}</td></tr>`; }).join('')}
      ${D.kids.map(k=>`<tr><td>שולם ל${esc(k.name)} עד היום</td><td>${money(M[k.id].spent)}</td></tr>`).join('')}
      ${D.kids.map(k=>`<tr><td>חלון החסד של ${esc(k.name)} (30 יום)</td><td>התחלה ${M[k.id].grace.start} · שקט ${M[k.id].grace.quiet}</td></tr>`).join('')}
    </table></div>
    <div class="p-sec"><h3>החוקים</h3><table class="rules">
      <tr><td>ערב מנצח: לארוחה (חדר מסודר) ושקט בזמן, עם ${S.graceMinutes} דקות חסד. התיבות לא נדרשות. במוצ״ש רק שקט</td><td>${money(S.base)}</td></tr>
      <tr><td>שקט באיחור של יותר מ-${S.latePenaltyMinutes||20} דקות (מ-${dm(S.latePenaltyFrom||'2999-01-01')})</td><td>המתנה +${money(S.latePenalty||5)}</td></tr>
      <tr><td>3 ערבים מנצחים ברצף (אפשר פעמיים בשבוע)</td><td>+${money(S.streak3)}</td></tr>
      <tr><td>שבוע מושלם: 6 ערבים</td><td>+${money(S.streak6)}</td></tr>
      <tr><td>ערב מנצח שאמא לא בבית וכל התיבות מסומנות</td><td>+${money(S.momAway)}</td></tr>
      <tr><td>כל 3 ערבים שהכל נעשה לבד וכל התיבות מסומנות, גם בלי לנצח בשעות (הפתעה)</td><td>+${money(S.surpriseIndep)}</td></tr>
      <tr><td>כל 3 ערבים מדויקים, בלי חלון החסד וכל התיבות מסומנות (הפתעה)</td><td>+${money(S.surpriseExact)}</td></tr>
      <tr><td>${S.earlyStreak||3} ערבים ברצף שבהם הקדים ב-${S.earlyMinutes||5} דקות לארוחה או לשקט, וכל התיבות מסומנות (הפתעה, סמויה)</td><td>+${money(S.earlyBonus||5)}</td></tr>
      <tr><td>שקט במיטה: אמא רושמת בבוקר מתי שמעה שקט. הילדים לא מסמנים בערב</td><td>-</td></tr>
      <tr><td>שבוע רצוף של צחצוח: ${S.brushStreak} בקרים (ראשון עד שישי) ו-${S.brushStreak} ערבים (מוצ״ש עד חמישי). שבת בבוקר לא נספר (הפתעה)</td><td>+${money(S.brushBonus)}</td></tr>
      <tr><td>ערב חריג שאישרת וקבעת לו זמנים</td><td>כמו ערב רגיל</td></tr>
      <tr><td>ליל שישי</td><td>לא נספר</td></tr>
      ${D.kids.map(k=>`<tr><td>היעד של ${esc(k.name)}: ${esc(M[k.id].goal.name)}${M[k.id].goal.model ? ` (${esc(M[k.id].goal.model)})` : ''}</td><td>${money(M[k.id].share)}, צבר ${money(M[k.id].balance)}</td></tr>`).join('')}
    </table>
    <p class="sub">בונוסי ההפתעה לא מופיעים לילדים כנוסחה. מי שמשתף תובנה בהתבוננות השבועית מקבל בונוס.</p></div>
    <div class="p-sec"><h3>איך מעדכנים</h3><p>מצלמים את הדף השבועי ושולחים לקלוד. הוא קורא, מעדכן כאן ומחזיר שורה אחת של מה שהבין.</p></div>
  </section>`;
}

// ---------- router ----------
function render(){
  const [who, page] = location.hash.replace(/^#\/?/, '').split('/');
  const st = M[who];
  let h;
  if (who === 'mom' && DATA.view === 'parent') h = viewMom();
  else if (!st) h = viewEntry();
  else h = ({ evening:viewEvening, vault:viewVault, words:viewWords, tips:viewTips }[page] || viewHome)(st);
  h += `<footer class="foot">עודכן ${esc((DATA.updated||'').replace('T',' '))}</footer>`;
  $('#app').innerHTML = h;
  $('#who').hidden = !st && who !== 'mom';
  const tabs = $('#tabs');
  if (st){
    tabs.hidden = false;
    tabs.innerHTML = TABS.map(([p, ic, label]) => `<a href="#/${who}${p?'/'+p:''}" class="${(page||'')===p?'on':''}"><span>${ic}</span>${label}</a>`).join('');
  } else tabs.hidden = true;
  document.body.classList.toggle('has-tabs', !!st);
  $('#app').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { wi = Math.max(0, Math.min(weeks.length-1, wi + +b.dataset.w)); render(); });
  window.scrollTo(0, 0);
}

function lock(msg){
  $('#app').innerHTML = `<div class="lock card"><h2>צריך את הקישור המשפחתי</h2><p class="sub">${esc(msg)}</p></div>`;
}

// ---------- load ----------
// הקישור של הילדים (#k=) נשמר במכשיר. הקישור של אמא (#p=) נשמר רק עד שסוגרים את הכרטיסייה,
// כדי שבמחשב המשותף הילדים לא יגיעו אליו. אחרי הקריאה המפתח יורד מהכתובת והניווט עובר לעמודים.
async function load(){
  const hp = new URLSearchParams(location.hash.slice(1));
  let p = hp.get('p'), k = hp.get('k');
  try {
    if (p) sessionStorage.setItem('lt-pkey', p); else p = sessionStorage.getItem('lt-pkey');
    if (k) localStorage.setItem('lt-key', k); else k = localStorage.getItem('lt-key');
  } catch(e){}
  if (hp.get('p') || hp.get('k')) history.replaceState(null, '', location.pathname + '#/' + (hp.get('r') || ''));
  if (!p && !k) return lock('פתחו את הקישור המלא פעם אחת במכשיר הזה, ומאז הדף ייפתח לבד.');
  let payload;
  try { payload = await (await fetch((p ? 'parent.enc' : 'data.enc')+'?t='+Date.now(), {cache:'no-store'})).json(); }
  catch(e){ $('#status').textContent = 'אין חיבור כרגע. נסו שוב בעוד רגע.'; return; }
  try {
    const key = await crypto.subtle.importKey('raw', b64d(p || k), 'AES-GCM', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name:'AES-GCM', iv:b64d(payload.iv) }, key, b64d(payload.ct));
    DATA = JSON.parse(new TextDecoder().decode(pt));
  } catch(e){
    try { if (p) sessionStorage.removeItem('lt-pkey'); else localStorage.removeItem('lt-key'); } catch(_){}
    return lock('המפתח בקישור לא מתאים. פתחו שוב את הקישור המלא.');
  }
  if (DATA.view === 'parent'){ document.title = 'הבנאים האלופים · אמא'; $('#title').textContent = 'הבנאים האלופים · אמא'; }
  M = build(DATA);
  weeks = [];
  const lastWeek = [weekOf(today), ...DATA.nights.map(n=>weekOf(n.date))].sort().pop();
  for (let w = weekOf(DATA.trackingFrom); w <= lastWeek; w = addDays(w,7)) weeks.push(w);
  const lastData = DATA.nights.map(n=>n.date).sort().pop();
  wi = weeks.indexOf(weekOf(lastData || today));
  window.addEventListener('hashchange', render);
  render();
}
load();
})();
