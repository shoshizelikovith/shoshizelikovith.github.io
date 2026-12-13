// 25 השיעורים של אשה רוצה עושה 2026.
// השמות: לפי תיקיות השיעורים בדרייב (14.11, שושי: ״צריך להיות מסונכרן עם הדרייב״). 10 ו-14 בלי שם בדרייב - מאתר הקורסים. ״|״ הוחלף ב-״:״. התאריכים: מושגים-ושלבים.md, סעיף 1. רמת התרגול: סעיף 5 (שיעורים 6-12 הוויה, משיעור 13 יומן מלא, 1-5 עוד אין תרגול יומי).
//
// מקומות שמורים - ממלאים כשהשיעורים החדשים מוכנים (שושי, 12.11: עדיין לא מעלים):
//   vimeo:        מזהה הסרטון בוימאו (עם hash). נשמר בטבלה portal_lessons במסד, לא כאן
//   workbook:     קישור לחוברת (PDF)
//   slides:       קישור למצגת (PDF). null = לא הייתה מצגת בשיעור (15-18, 25), ואז אין כרטיס מצגת
//   summary:      קישור לסיכום (PDF)
//   explainer:    סרטון הסבר מונפש על התרגול באפליקציה (שיעורים 6 ו-13). true = יש מקום שמור, מחרוזת = מזהה וימאו
// 16.11: הסרטונים והקישורים לחומרים לא כאן (הקובץ הזה פתוח לכל העולם) - הם בטבלה portal_lessons במסד,
// שנמסרת רק למי שיש לה גישה (portal_access). בתצוגה מקומית: data/media.json. כשיגיעו הגרסאות הערוכות - מעדכנים שם.
//   part2: סרטון נוסף לשיעור (שיעור 25, חלק ב)

export const STAGES = [
  { id: 1, name: 'אבחון מנטלי', from: 1, to: 1 },
  { id: 2, name: 'האני העתידית', from: 2, to: 5 },
  { id: 3, name: 'תרגול הוויה', from: 6, to: 7 },
  { id: 4, name: 'הישג מפתח ותוכנית פעולה', from: 8, to: 11 },
  { id: 5, name: 'פתק מטרות ותחקיר', from: 12, to: 15 },
  { id: 6, name: 'לטפל בפער: ארבעת ערוצי האנרגיה', from: 16, to: 20 },
  { id: 7, name: 'לשחק את השינוי', from: 21, to: 25 },
];

const L = (n, title, date, extra = {}) => ({
  n, title, date,
  level: n >= 13 ? 'full' : n >= 6 ? 'being' : null,
  workbook: '', slides: '', summary: '', explainer: false,
  ...extra,
});

export const LESSONS = [
  L(1, 'אבחון מנטלי עצמי', '2026-05-03', {  }),
  L(2, 'בניית חזון ודמות אני עתידי', '2026-05-10', {  }),
  L(3, 'האני העתידית מאירה לך דרך', '2026-05-17', {  }),
  L(4, 'מתמקדות בתחום חיים אחד בחיי האני העתידית', '2026-05-24', {  }),
  L(5, 'משמעות הרצון, תמונת שיא ומכתב מהאני העתידית', '2026-05-31', {  }),
  L(6, 'אימון יומי להטמעת הוויה ושינוי ללא מאמץ', '2026-06-07', { explainer: true }),
  L(7, 'מדייקות תרגול התבוננות יומית', '2026-06-14', {  }),
  L(8, 'מחברות רגליים לחלומות ומנסחות הישג מפתח', '2026-06-21', {  }),
  L(9, 'מדייקות הישג מפתח אישי', '2026-06-28', {  }),
  L(10, 'תכנית פעולה ותנועה לעבר הישג מפתח אישי', '2026-07-05', {  }),
  L(11, 'סנכרון תכנית החיים עם 4 ערוצי האנרגיה', '2026-07-12', {  }),
  L(12, 'פתק מטרות שבועי שמניע ביצועים מבפנים', '2026-07-19', {  }),
  L(13, 'אומנות התחקיר', '2026-07-26', { explainer: true }),
  L(14, 'תרגול מעשי של אומנות התחקיר', '2026-08-02', {  }),
  L(15, 'שיעור הטמעת תרגול תכנון והתבוננות', '2026-08-16', { slides: null }),
  L(16, 'מתאמנות לטפל בפער: מבדק האנרגיה הפיזית', '2026-08-23', { slides: null }),
  L(17, 'מתאמנות לטפל בפער: מבדק האנרגיה הקוגניטיבית', '2026-08-30', { slides: null }),
  L(18, 'מתאמנות לטפל בפער: מבדק האנרגיה הרוחנית', '2026-09-06', { slides: null }),
  L(19, 'האנרגיה הרגשית והעומס', '2026-09-14', {  }),
  L(20, 'לתפוס את הסיפור על חם', '2026-10-05', {  }),
  L(21, 'לשחק את השינוי', '2026-10-11', {  }),
  L(22, 'ערך עצמי', '2026-10-18', {  }),
  L(23, 'כוח התוצאה', '2026-10-25', {  }),
  L(24, 'מצבי הצבירה של האנרגיה האנושית', '2026-11-01', {  }),
  L(25, 'מפגש עם האני העתידית ברגע של פער', '2026-11-08', { slides: null }),
];

export const stageOf = (n) => STAGES.find((s) => n >= s.from && n <= s.to);
export const lesson = (n) => LESSONS.find((l) => l.n === n);

// ״אחרי השיעור״ לכל שבוע (13.12). המקור: מפת-אחרי-השיעור.md ו-WEEK_DO ב-app.js (ls-v89).
// c = מי שבמסלול (מחזור 2 ו-3), all = כל השאר. המפתחות הם המסכים של האפליקציה (DO_HREF), והשם של כל כפתור נלקח מהאפליקציה (T.c2.do).
// קישורים בלי ?level= (שושי 6.12: הקישור לא משנה רמה). בלי קישורי מדיה - הקובץ פתוח לכל העולם.
const PRACTICE = ['open', 'close', 'debrief'];
export const AFTER = {
  1: { c: ['diag'], all: [] },
  2: { c: ['vis', 'future'], all: ['future'] },
  3: { c: ['beings', 'morning', 'guide'], all: ['guide'] },
  4: { c: ['area', 'morning'], all: ['area'] },
  5: { c: ['deep', 'peak', 'letter'], all: [] },
  6: { c: ['open', 'close', 'level'], all: ['open', 'close', 'level'] },
  7: { c: ['open', 'close', 'refine'], all: ['open', 'close', 'refine'] },
  8: { c: ['achievement', 'open', 'close'], all: ['achievement', 'open', 'close'] },
  9: { c: ['achievement', 'open', 'close'], all: ['achievement', 'open', 'close'] },
  10: { c: ['plan', 'open', 'close'], all: ['plan', 'open', 'close'] },
  11: { c: ['channels', 'open', 'close'], all: ['channels', 'open', 'close'] },
  12: { c: ['level', 'note'], all: ['level', 'note'] },
  13: { c: ['debrief', 'note'], all: ['debrief', 'note'] },
  14: { c: ['debrief', 'note'], all: ['debrief', 'note'] },
  15: { c: ['level', 'keyc', 'achRe', 'note'], all: ['level', 'plan', 'note'] },
  16: { c: ['gap', ...PRACTICE], all: PRACTICE },
  17: { c: ['gap', ...PRACTICE], all: PRACTICE },
  18: { c: ['gap', ...PRACTICE], all: PRACTICE },
  19: { c: ['gap', ...PRACTICE], all: PRACTICE },
  20: { c: ['gap', ...PRACTICE], all: PRACTICE },
  21: { c: PRACTICE, all: PRACTICE },
  22: { c: [...PRACTICE, 'collection'], all: [...PRACTICE, 'collection'] },
  23: { c: PRACTICE, all: PRACTICE },
  24: { c: PRACTICE, all: PRACTICE },
  25: { c: ['gapm', ...PRACTICE], all: PRACTICE },
};
// המסכים באפליקציה (העתק של DO_HREF ב-app.js. משנים שם - משנים כאן)
export const DO_HREF = { diag: '#/diag', vis: '#/vis', beings: '#/beings', morning: '#/morning', area: '#/base/future', deep: '#/deep', peak: '#/peak', letter: '#/letter', wsum: '#/wsum', gap: '#/gap', gapm: '#/gapm', achRe: '#/base/achievement', keyc: '#/base/plan', future: '#/base/future', guide: '#/being-guide', open: '#/open', close: '#/close', refine: '#/refine/open', achievement: '#/base/achievement', plan: '#/base/plan', channels: '#/base/channels', level: '#/settings', note: '#/week/open', debrief: '#/week/close', collection: '#/collection/insight' };
// שלבי המסלול (העתק של trackRows ב-app.js): השבוע של כל שלב, המסך שלו, והאם יש לו ״השלמתי בחוברת״ (לא בפתק, בהישג, בתוכנית ובפעולת המפתח - WB_NO)
export const STEP = {
  diag: [1, '#/diag'], vis: [2, '#/vis'], future: [2, '#/base/future'], beings: [3, '#/beings'], area: [4, '#/base/future'],
  deep: [5, '#/deep'], peak: [5, '#/peak'], letter: [5, '#/letter'], firstDay: [6, '#/open'], wsum: [6, '#/wsum'],
  achDir: [8, '#/base/achievement'], achievement: [8, '#/base/achievement', 'nowb'], achFine: [9, '#/base/achievement'],
  plan: [10, '#/base/plan', 'nowb'], channels: [11, '#/base/channels'], note: [12, '#/week/open', 'nowb'], debrief: [13, '#/week'],
  key: [15, '#/base/plan', 'nowb'], achRe: [15, '#/base/achievement'], gap: [16, '#/gap'], story: [20, '#/gap'], gapm: [25, '#/gapm'],
};
