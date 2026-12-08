/* המאמנת הדיגיטלית - מסך השיחה באפליקציה "לשחק את השינוי"
 * קובץ אחד, JavaScript רגיל, בלי ספריות. נטען כסקריפט רגיל (לא מודול) ומציב window.Coach.
 *
 *   Coach.init({ getToken, supabaseUrl, anonKey, userId })   אופציונלי. בלי init הוא קורא את ההתחברות מ-localStorage של האפליקציה (ls.session)
 *   Coach.checkAvailable()  -> Promise<boolean>
 *   Coach.button()          -> אלמנט כפתור מוכן
 *   Coach.mount(el)         -> בודק זכאות, ואם כן מוסיף את הכפתור ל-el. מחזיר Promise<boolean>
 *   Coach.open() / Coach.close()
 *   Coach.stageFeedback({ stage })  משוב לשלב (מחזור 2). פותחת את חלון השיחה עם התשובה, וההמשך באותה שיחה
 *   Coach.diagLetter()              מכתב האבחון (מחזור 2). המכתב נשמר בשרת ב-c2_steps.diag.coach_letter, ונשלח אירוע coach:letter
 *   Coach.mountStage(el, { letter }) מציב כפתור במקום .coach-fb או .coach-letter (אחרי checkAvailable). Coach.setNoConsent(true) = בלי מסך אישור (מחזור 2)
 *
 * כל הטקסטים שרואים על המסך נמצאים באובייקט TXT למטה (עברית נקבה, עברית זכר, ספרדית), כדי שהכותבת של שושי תחליף אותם במקום אחד.
 * השפה ולשון הפנייה נקבעות כמו באפליקציה (lang של ה-html ו-ls-g), או ידנית: Coach.init({ lang: 'es', gender: 'm' }).
 */
(function () {
  'use strict';
  if (window.Coach && window.Coach.__v) return; // לא נטען פעמיים

  // ===================== כל הטקסטים (עברית נקבה, עברית זכר, ספרדית) =====================
  // השפה ולשון הפנייה נקבעות כמו באפליקציה: lang של ה-html (es או he, מוגדר ב-applyLook) ו-ls-g ב-localStorage (m = זכר).
  // אפשר גם לקבוע ידנית: Coach.init({ lang: 'es', gender: 'm' }).
  // he = ברירת המחדל (נקבה). hem = רק המפתחות ששונים בזכר. es = ספרדית של אמריקה הלטינית, נקבה.
  // TEXT PENDING SHOSHI-WRITER: כל הנוסחים (עברית וספרדית) הם טיוטה זמנית. הכותבת של שושי מחליפה אותם לפני פתיחה לתלמידות.
  const TXT = {
    he: {
      entryButton: 'להתייעץ עם אוריה',
      title: 'אוריה',
      subtitle: 'המאמנת הדיגיטלית שלך',
      alt: 'אוריה',
      close: 'סגירה',
      newChat: 'שיחה חדשה',
      consentTitle: 'לפני שמתחילות',
      consentText: 'השיחות עם אוריה נשמרות, ושושי קוראת אותן באופן אישי. אוריה עוזרת רק באימון שלך: הבסיס, התרגול והשאלות מהשיעורים.',
      consentButton: 'הבנתי, אפשר להתחיל',
      welcome: 'היי, אני כאן. על מה בא לך שנדבר?', // 8.12: שורה אחת. ההצגה המלאה מגיעה מהשרת בתשובה הראשונה. טיוטה לכותבת
      inputLabel: 'ההודעה שלך לאוריה',
      inputPlaceholder: 'כתבי כאן',
      send: 'שליחה',
      deep: 'בואי נעמיק',
      deepOn: 'בואי נעמיק (פעיל)',
      deepHint: 'ההודעה הבאה שלך תיענה בעומק.',
      typing: 'אוריה כותבת',
      typingLong: 'זה לוקח קצת יותר, אוריה חושבת על זה. אפשר להמתין.',
      youSaid: 'את',
      coachSaid: 'אוריה',
      loading: 'טוענת את השיחה',
      // שגיאות. הודעות חסימה מהשרת (cap_reached, daily_limit וכו') מוצגות כפי שהשרת שולח, אלה רק גיבוי
      errNetwork: 'אין חיבור כרגע. ההודעה שלך נשארה בתיבה, אפשר לנסות שוב.',
      errTimeout: 'זה לקח יותר מדי זמן. ההודעה שלך נשארה בתיבה, אפשר לנסות שוב.',
      errServer: 'משהו השתבש אצלי. אפשר לנסות שוב בעוד רגע.',
      // 8.12: מיושר עם נוסחי השרת שאושרו (מאמנת/נוסחי-הודעות-השרת-הכותבת-8.12.md)
      errUnauthorized: 'צריך להתחבר שוב. יוצאים מהאפליקציה ונכנסים מחדש.',
      errNotAllowed: 'אוריה לא זמינה לך כרגע.',
      errCap: 'ניצלת החודש את כל זמן ההתייעצות עם אוריה. היא חוזרת אלייך בתחילת החודש הבא. בינתיים אפשר להמשיך לתרגל באפליקציה, ולהעלות שאלה בקבוצה או בזום.',
      errDaily: 'ההודעות לאוריה להיום נגמרו. מחר אפשר להמשיך.',
      errNoProfile: 'לא מצאנו אותך באפליקציה. כתבי לנו, ונבדוק את זה.',
      errNoAccess: 'הגישה שלך לאפליקציה הסתיימה, ואיתה גם הגישה לאוריה.',
      errLogin: 'כדי להתייעץ עם אוריה, צריך קודם להתחבר לאפליקציה.',
      errBadRequest: 'משהו לא נקלט כמו שצריך. אפשר לנסות שוב?',
      errEmpty: 'כותבים משהו, ואז שולחים.',
      errNoConv: 'לא מצאנו את השיחה הזו. אפשר לפתוח שיחה חדשה.',
      errEmptyReply: 'לא הצלחתי לענות הפעם. אפשר לנסות שוב, או לכתוב את זה במילים אחרות?',
      // 8.12: טיוטה לכותבת. גיבוי בלבד - השרת שולח הודעה משלו, והאפליקציה מציגה את ההודעה הקופצת של האישור
      errNoConsent: 'כדי להתייעץ עם אוריה, קודם מאשרים את ההצטרפות למסלול איתה.',
      errTooLong: 'ההודעה ארוכה מדי. אפשר לקצר קצת?',
      // מחזור 2 (7.12): משוב לשלב ומכתב האבחון. הודעות stage_empty ו-need_own_letter מהשרת מוצגות כפי שהן, אלה גיבוי.
      errStageEmpty: 'עוד לא נכתב כאן כלום. אחרי שכותבים, אפשר להתייעץ עם אוריה.',
      errNeedLetter: 'קודם כותבים את המכתב לעצמך, ואז אוריה מצטרפת.',
      errBadStage: 'על השלב הזה עוד אי אפשר להתייעץ עם אוריה.',
      letterBtn: 'לקבל מכתב מאוריה',
      letterTitle: 'מכתב מאוריה',
      letterMore: 'לדבר עם אוריה על המכתב',
    },
    hem: {
      consentTitle: 'לפני שמתחילים',
      inputPlaceholder: 'כתוב כאן',
      deep: 'בוא נעמיק',
      deepOn: 'בוא נעמיק (פעיל)',
      youSaid: 'אתה',
      errCap: 'ניצלת החודש את כל זמן ההתייעצות עם אוריה. היא חוזרת אליך בתחילת החודש הבא. בינתיים אפשר להמשיך לתרגל באפליקציה, ולהעלות שאלה בקבוצה או בזום.',
      errNoProfile: 'לא מצאנו אותך באפליקציה. כתוב לנו, ונבדוק את זה.',
      errStageEmpty: 'עוד לא נכתב כאן כלום. אחרי שכותבים, אפשר להתייעץ עם אוריה.',
      errNeedLetter: 'קודם כותבים את המכתב לעצמך, ואז אוריה מצטרפת.',
      errBadStage: 'על השלב הזה עוד אי אפשר להתייעץ עם אוריה.',
    },
    es: {
      entryButton: 'Consultar con Oriya',
      title: 'Oriya',
      subtitle: 'Tu coach digital',
      alt: 'Oriya',
      close: 'Cerrar',
      newChat: 'Nueva conversación',
      consentTitle: 'Antes de empezar',
      consentText: 'Las conversaciones con Oriya se guardan, y Shoshi las lee personalmente. Oriya te ayuda solo con tu entrenamiento: la base, la práctica y las preguntas de las clases.',
      consentButton: 'Entendido, podemos empezar',
      welcome: 'Hola, aquí estoy. ¿De qué te gustaría que hablemos?',
      inputLabel: 'Tu mensaje para Oriya',
      inputPlaceholder: 'Escribe aquí',
      send: 'Enviar',
      deep: 'Profundicemos',
      deepOn: 'Profundicemos (activo)',
      deepHint: 'Tu próximo mensaje se responderá con más profundidad.',
      typing: 'Oriya está escribiendo',
      typingLong: 'Esto está tardando un poco, Oriya está pensando en ello. Puedes esperar.',
      youSaid: 'Tú',
      coachSaid: 'Oriya',
      loading: 'Cargando la conversación',
      errNetwork: 'No hay conexión por ahora. Tu mensaje se quedó en el cuadro, puedes intentar de nuevo.',
      errTimeout: 'Tardó demasiado. Tu mensaje se quedó en el cuadro, puedes intentar de nuevo.',
      errServer: 'Algo salió mal de mi lado. ¿Puedes intentar de nuevo en un momento?',
      errUnauthorized: 'Tu sesión expiró. Sal y vuelve a entrar a la aplicación.',
      errNotAllowed: 'Oriya no está disponible para ti por ahora.',
      errCap: 'Este mes ya usaste todo el tiempo de consulta con Oriya. Ella vuelve a estar contigo a comienzos del mes que viene. Mientras tanto puedes seguir practicando en la aplicación, y hacer una pregunta en el grupo o en el Zoom.',
      errDaily: 'Por hoy se terminaron los mensajes con Oriya. Mañana puedes continuar.',
      errNoProfile: 'No te encontramos en la aplicación. Escríbenos y lo revisamos.',
      errNoAccess: 'Tu acceso a la aplicación terminó, y con él también el acceso a Oriya.',
      errLogin: 'Para consultar con Oriya, primero inicia sesión en la aplicación.',
      errBadRequest: 'Algo no se recibió bien. ¿Puedes intentar de nuevo?',
      errEmpty: 'Escribe algo y luego envíalo.',
      errNoConv: 'No encontramos esta conversación. Puedes empezar una nueva.',
      errEmptyReply: 'Esta vez no logré responder. ¿Puedes intentar de nuevo, o escribirlo con otras palabras?',
      errNoConsent: 'Para consultar con Oriya, primero aceptas unirte al recorrido con ella.',
      errTooLong: 'El mensaje es demasiado largo. ¿Puedes acortarlo un poco?',
      errStageEmpty: 'Todavía no hay nada escrito aquí. Cuando escribas, puedes consultar con Oriya.',
      errNeedLetter: 'Primero escribe tu carta para ti, y luego Oriya se suma.',
      errBadStage: 'Todavía no se puede consultar con Oriya sobre este paso.',
      letterBtn: 'Recibir una carta de Oriya',
      letterTitle: 'Carta de Oriya',
      letterMore: 'Hablar con Oriya sobre la carta',
    },
  };
  // השפה והלשון הנוכחיות. נקראות בכל גישה לטקסט, כך שמעבר שפה באפליקציה נתפס מיד
  function look() {
    let lang = cfg.lang, g = cfg.gender;
    if (!lang) lang = (document.documentElement.getAttribute('lang') || '').slice(0, 2) === 'es' ? 'es' : 'he';
    if (!g) { try { g = localStorage.getItem('ls-g'); } catch (e) { g = null; } }
    return { lang: lang === 'es' ? 'es' : 'he', male: lang !== 'es' && g === 'm' };
  }
  const isEs = () => look().lang === 'es';
  const dirOf = () => (isEs() ? 'ltr' : 'rtl');
  // COACH_T.key מחזיר את הטקסט לפי השפה והלשון. ספרדית: תמיד נקבה
  const COACH_T = new Proxy({}, {
    get(_, k) {
      if (typeof k !== 'string') return undefined;
      const L = look();
      if (L.lang === 'es') return TXT.es[k];
      if (L.male && TXT.hem[k] != null) return TXT.hem[k];
      return TXT.he[k];
    },
  });

  // ===================== הגדרות ושער =====================
  const cfg = {
    getToken: null,
    supabaseUrl: 'https://fmaxensbiidsjbortqsj.supabase.co',
    anonKey: '',
    endpoint: '',
    userId: '',
    lang: '', // 'es' | 'he'. ריק = לפי האפליקציה
    gender: '', // 'm' | 'f'. ריק = לפי האפליקציה
    fetchImpl: null, // לבדיקות (הדמו מזריק כאן שרת מדומה)
    noConsent: false, // מחזור 2: האישור הוא החתימה על מדיניות הפרטיות במייל, ולכן אין מסך אישור לפני השיחה (6.12 לילה)
  };
  const endpoint = () => cfg.endpoint || cfg.supabaseUrl + '/functions/v1/coach';
  const doFetch = (u, o) => (cfg.fetchImpl || window.fetch.bind(window))(u, o);

  // קודי חסימה: האשה לא יכולה לשלוח, והשרת שולח את ההסבר
  const BLOCK = { disabled: 1, not_in_pilot: 1, no_profile: 1, no_access: 1, daily_limit: 1, cap_reached: 1, unauthorized: 1, no_consent: 1 };
  // קודים שבהם הכפתור עדיין מוצג (היא זכאית, רק נגמרה לה המכסה, והמסך יסביר)
  const SHOW_ENTRY = { ok: 1, daily_limit: 1, cap_reached: 1 };

  function lsSession() {
    try { return JSON.parse(localStorage.getItem('ls.session') || 'null'); } catch (e) { return null; }
  }
  async function getToken() {
    try {
      if (cfg.getToken) return (await cfg.getToken()) || null;
    } catch (e) { return null; }
    const s = lsSession();
    return s && s.access_token && (!s.expires_at || s.expires_at > Date.now()) ? s.access_token : null;
  }
  function getUserId() {
    if (cfg.userId) return cfg.userId;
    const s = lsSession();
    return (s && s.user && s.user.id) || '';
  }
  function getAnon() {
    if (cfg.anonKey) return cfg.anonKey;
    return '';
  }

  // קריאה לשרת. מחזירה { ok, code, message, data, net }
  async function callApi(path, opt) {
    opt = opt || {};
    const token = await getToken();
    if (!token) return { ok: false, code: 'unauthorized', message: COACH_T.errUnauthorized };
    const headers = { Authorization: 'Bearer ' + token };
    if (getAnon()) headers.apikey = getAnon();
    if (opt.body) headers['Content-Type'] = 'application/json';
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const to = ctl ? setTimeout(() => ctl.abort(), opt.timeout || 135000) : null;
    let r;
    try {
      r = await doFetch(path, { method: opt.method || 'GET', headers, body: opt.body ? JSON.stringify(opt.body) : undefined, signal: ctl ? ctl.signal : undefined });
    } catch (e) {
      return { ok: false, code: e && e.name === 'AbortError' ? 'timeout' : 'network' };
    } finally { if (to) clearTimeout(to); }
    let j = null;
    try { j = await r.json(); } catch (e) { j = null; }
    if (r.ok && j && j.ok !== false) return { ok: true, data: j };
    const code = (j && j.code) || (r.status === 401 ? 'unauthorized' : r.status === 429 ? 'daily_limit' : 'server_error');
    if (code === 'no_consent') { try { window.dispatchEvent(new CustomEvent('coach:no_consent')); } catch (e) { /* ignore */ } } // 8.12: האפליקציה מציגה את ההודעה הקופצת של האישור
    return { ok: false, code, message: j && j.message, data: j };
  }

  // הודעת שרת מוצגת רק אם היא בשפת המסך (עברית/ספרדית). אחרת הטקסט המקומי. unauthorized תמיד מקומי
  function errText(code, serverMsg) {
    if (serverMsg && code !== 'unauthorized' && /[\u0590-\u05FF]/.test(serverMsg) === !isEs()) return serverMsg;
    return ({
      network: COACH_T.errNetwork, timeout: COACH_T.errTimeout, server_error: COACH_T.errServer, unauthorized: COACH_T.errUnauthorized,
      cap_reached: COACH_T.errCap, daily_limit: COACH_T.errDaily, too_long: COACH_T.errTooLong,
      disabled: COACH_T.errNotAllowed, not_in_pilot: COACH_T.errNotAllowed, no_profile: COACH_T.errNoProfile, no_access: COACH_T.errNoAccess,
      login_needed: COACH_T.errLogin, bad_request: COACH_T.errBadRequest, empty: COACH_T.errEmpty, no_conversation: COACH_T.errNoConv, empty_reply: COACH_T.errEmptyReply, no_consent: COACH_T.errNoConsent,
      stage_empty: COACH_T.errStageEmpty, need_own_letter: COACH_T.errNeedLetter, bad_stage: COACH_T.errBadStage,
    })[code] || COACH_T.errServer;
  }

  // ===================== זכאות =====================
  let availPromise = null, availAt = 0, availCode = '';
  function checkAvailable() {
    if (availPromise && Date.now() - availAt < 30000) return availPromise;
    availAt = Date.now();
    availPromise = (async () => {
      const r = await callApi(endpoint() + '?status=1');
      availCode = r.ok ? 'ok' : r.code || '';
      if (r.ok) return true;
      return !!(r.data && SHOW_ENTRY[r.code] && r.code !== 'unauthorized');
    })().catch(() => { availCode = ''; return false; });
    return availPromise;
  }
  // 8.12: הקוד של בדיקת הזמינות (ok, no_consent, not_in_pilot...). refresh() מנקה את הזיכרון, למשל אחרי אישור
  function status() { return checkAvailable().then(() => availCode); }
  function refresh() { availPromise = null; availAt = 0; availCode = ''; }

  // ===================== עזרים =====================
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // טקסט של המאמנת: מנקים HTML, מאפשרים רק שבירות שורה ו**הדגשה**
  function renderText(t) {
    const safe = esc(String(t || '').replace(/\r/g, '').trim());
    const pd = isEs() ? '<p dir="auto">' : '<p>';
    return safe.split(/\n{2,}/).map((p) => pd + p.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') + '</p>').join('');
  }
  // 8.12: התמונה של אוריה (שושי בחרה, גרסה ב). עיגול 40px על רקע קרם, בכפתור, בכותרת השיחה ובמכתב
  const avatar = () => '<img class="coach-av" src="' + (cfg.avatar || 'img/coach/oriya-88.png') + '" srcset="' + (cfg.avatar2x || 'img/coach/oriya-176.png') + ' 2x" width="40" height="40" alt="' + esc(COACH_T.alt) + '">';
  let uid = 0;
  const nid = (p) => 'coach-' + p + '-' + (++uid);

  const consentKey = () => 'coach.consent.v1.' + (getUserId() || 'anon');
  function hasConsent() { try { return localStorage.getItem(consentKey()) === '1'; } catch (e) { return memConsent; } }
  let memConsent = false;
  function giveConsent() { memConsent = true; try { localStorage.setItem(consentKey(), '1'); } catch (e) { /* ignore */ } }

  // ===================== עיצוב (מקדים coach-, מסתמך על המשתנים והמחלקות של האפליקציה) =====================
  const CSS = `
.coach-entry{margin:6px 0 14px}
.coach-letterbox{margin:6px 0 10px;padding:14px 16px;border-radius:16px;background:var(--paper,#FAF8F2);box-shadow:0 1px 0 var(--line,rgba(13,18,44,.1)),0 6px 14px -10px rgba(13,18,44,.3)}
.coach-letterbox .ct{font-weight:700;color:var(--plum,#A62F7D);margin-bottom:6px}
.coach-letterbox p{font-size:17px;line-height:1.6}
.coach-letterbox p+p{margin-top:10px}
.modal.coach-modal{z-index:70;align-items:stretch;background:var(--cream,#F2EEE3)}
.modal.coach-modal .coach-sheet{display:flex;flex-direction:column;width:100%;max-width:none;height:100%;max-height:none;border-radius:0;padding:0;overflow:hidden;background:var(--cream,#F2EEE3)}
.coach-hd{display:flex;align-items:center;gap:8px;padding:10px 16px;border-bottom:1px solid var(--line,rgba(13,18,44,.1));flex:none}
.coach-hd h2{font-size:22px;line-height:1.2;margin:0}
.coach-hdt{flex:1;min-width:0}
.coach-hdt small{display:block;font-size:14px;line-height:1.3;opacity:.75}
.coach-av{width:40px;height:40px;flex:none;border-radius:50%;background:var(--cream,#F2EEE3);object-fit:cover;object-position:top;box-shadow:0 0 0 1px var(--line,rgba(13,18,44,.1))}
.coach-entry{gap:10px}
.coach-entry .coach-av{margin-block:-6px}
.coach-letterbox .ct{display:flex;align-items:center;gap:10px}
.modal.coach-modal .coach-hd .close{float:none;flex:none}
.coach-hd .lnk{flex:none;font-size:15px}
.coach-log{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:16px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}
.coach-msg{max-width:90%;padding:10px 14px;border-radius:18px;font-size:17px;line-height:1.55;overflow-wrap:anywhere;word-break:break-word}
.coach-msg p+p{margin-top:10px}
.coach-msg.u{align-self:flex-start;background:var(--plum,#A62F7D);color:var(--cream,#F2EEE3);border-end-start-radius:6px}
.coach-msg.a{align-self:flex-end;background:var(--paper,#FAF8F2);box-shadow:0 1px 0 var(--line,rgba(13,18,44,.1)),0 6px 14px -10px rgba(13,18,44,.3);border-end-end-radius:6px}
.coach-who{display:block;font-size:14px;font-weight:700;color:var(--plum,#A62F7D);margin-bottom:2px}
.coach-dots{display:inline-flex;gap:6px;align-items:center;height:24px}
.coach-dots i{width:9px;height:9px;border-radius:50%;background:var(--plum,#A62F7D);opacity:.35;animation:coachDot 1.2s infinite ease-in-out}
.coach-dots i:nth-child(2){animation-delay:.2s}.coach-dots i:nth-child(3){animation-delay:.4s}
@keyframes coachDot{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-4px)}}
.coach-slow{display:block;font-size:15px;opacity:.8;margin-top:6px}
.coach-note{margin:0 16px 8px;flex:none}
.coach-note.banner{margin-bottom:8px}
.coach-comp{flex:none;padding:8px 12px calc(10px + var(--safe-b,0px));border-top:1px solid var(--line,rgba(13,18,44,.1));background:var(--cream,#F2EEE3)}
.coach-tools{display:flex;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap}
.coach-deep{min-height:44px;border:2px solid var(--plum,#A62F7D);background:transparent;color:var(--plum,#A62F7D);border-radius:999px;padding:0 16px;font-size:15px;font-weight:700}
.coach-deep[aria-pressed=true]{background:var(--plum,#A62F7D);color:var(--cream,#F2EEE3)}
.coach-deep:disabled{opacity:.5}
.coach-hint{font-size:14px;font-weight:600;flex:1 1 140px}
.coach-row{display:flex;align-items:flex-end;gap:8px}
.coach-row textarea{flex:1;min-width:0;min-height:48px;max-height:140px;resize:none;overflow-y:auto;background:#fff;border-radius:24px;padding:11px 16px}
.coach-send{flex:none;width:48px;height:48px;border:0;border-radius:50%;background:var(--plum,#A62F7D);color:var(--cream,#F2EEE3);display:flex;align-items:center;justify-content:center}
.coach-send svg{width:22px;height:22px;transform:scaleX(-1)}
.coach-send:disabled{opacity:.45;cursor:default}
.coach-consent{flex:1 1 auto;min-height:0;overflow-y:auto;padding:24px 20px calc(20px + var(--safe-b,0px));display:flex;flex-direction:column;justify-content:center}
.coach-consent h3{font-size:24px;line-height:1.25;margin-bottom:12px}
.coach-consent p{font-size:18px;line-height:1.6;margin-bottom:18px}
.coach-load{padding:24px 16px;text-align:center;font-weight:700}
.coach-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.coach-sheet[dir=ltr] .coach-msg.u{align-self:flex-end;border-end-start-radius:18px;border-end-end-radius:6px}
.coach-sheet[dir=ltr] .coach-msg.a{align-self:flex-start;border-end-end-radius:18px;border-end-start-radius:6px}
.coach-sheet[dir=ltr] .coach-send svg{transform:none}
@media (min-width:760px){
  .modal.coach-modal{align-items:center;background:rgba(13,18,44,.55)}
  .modal.coach-modal .coach-sheet{max-width:430px;height:min(920px,calc(100vh - 48px));border-radius:32px;box-shadow:0 0 0 10px #FBF9F4,0 40px 70px -30px rgba(13,18,44,.5)}
}
@media (prefers-reduced-motion:reduce){.coach-dots i{animation:none;opacity:.7}.coach-log{scroll-behavior:auto}}
`;
  function ensureCss() {
    if (document.getElementById('coach-css')) return;
    const s = document.createElement('style'); s.id = 'coach-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  // ===================== מצב =====================
  const S = {
    msgs: [],            // { role:'user'|'assistant', content }
    convId: null,
    loaded: false,       // טעינת ההיסטוריה בוצעה
    owner: '',           // של איזו משתמשת השיחה בזיכרון
    busy: false,
    slow: false,
    deepArmed: false,
    blocked: null,       // { message }
    note: null,          // { text }
    draft: '',
  };
  let V = null; // התצוגה הפתוחה: { root, sheet, log, ta, send, deep, note, opener, cleanup }

  // ===================== היסטוריה (קריאה מהמסד, הרשאות שורה: כל אשה רואה רק את שלה) =====================
  async function loadHistory() {
    const anon = getAnon();
    const token = await getToken();
    if (!anon || !token) return;
    const h = { apikey: anon, Authorization: 'Bearer ' + token };
    try {
      let r = await doFetch(cfg.supabaseUrl + '/rest/v1/coach_conversations?select=id,last_at&order=last_at.desc&limit=1', { headers: h });
      if (!r.ok) return;
      const c = (await r.json())[0];
      if (!c) return;
      r = await doFetch(cfg.supabaseUrl + '/rest/v1/coach_messages?select=id,role,content&conversation_id=eq.' + encodeURIComponent(c.id) + '&order=id.desc&limit=60', { headers: h });
      if (!r.ok) return;
      const rows = (await r.json()).reverse().filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content);
      if (rows.length) { S.convId = c.id; S.msgs = rows.map((m) => ({ role: m.role, content: m.content })); }
    } catch (e) { /* בלי היסטוריה, מתחילים שיחה חדשה */ }
  }

  async function refreshStatus() {
    const r = await callApi(endpoint() + '?status=1');
    if (r.ok) { S.blocked = null; return; }
    if (BLOCK[r.code]) S.blocked = { message: errText(r.code, r.message) };
    // שגיאת רשת או שרת: לא חוסמים, ננסה בשליחה
  }

  // ===================== תצוגה =====================
  function open(opt) {
    ensureCss();
    if (V) { V.ta && V.ta.focus(); return; }
    const owner = getUserId();
    if (S.owner !== owner) { S.msgs = []; S.convId = null; S.loaded = false; S.blocked = null; S.note = null; S.owner = owner; }
    // משוב לשלב או מכתב: שיחה חדשה שמתחילה מהתשובה, בלי לטעון את ההיסטוריה
    if (opt && opt.fresh) { S.msgs = []; S.convId = null; S.loaded = true; S.note = null; S.deepArmed = false; }
    const opener = document.activeElement;
    const root = document.createElement('div');
    root.className = 'modal coach-modal';
    const tid = nid('title');
    root.innerHTML = '<div class="sheet coach-sheet" role="dialog" aria-modal="true" aria-labelledby="' + tid + '" dir="' + dirOf() + '" lang="' + (isEs() ? 'es' : 'he') + '">' +
      '<div class="coach-hd">' + avatar() + '<div class="coach-hdt"><h2 id="' + tid + '">' + esc(COACH_T.title) + '</h2><small>' + esc(COACH_T.subtitle) + '</small></div>' +
      '<button type="button" class="lnk coach-new" hidden>' + esc(COACH_T.newChat) + '</button>' +
      '<button type="button" class="close" aria-label="' + esc(COACH_T.close) + '">&times;</button></div>' +
      '<div class="coach-body" style="display:flex;flex-direction:column;flex:1 1 auto;min-height:0"></div></div>';
    document.body.appendChild(root);
    const sheet = root.firstChild;
    V = { root, sheet, body: sheet.querySelector('.coach-body'), opener, newBtn: sheet.querySelector('.coach-new') };

    document.documentElement.style.overflow = 'hidden';
    const app = document.getElementById('app');
    if (app) { try { app.inert = true; } catch (e) { /* ignore */ } }

    root.addEventListener('click', (e) => { if (e.target.closest('.close')) close(); });
    V.newBtn.addEventListener('click', newChat);
    V.keyHandler = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') trapTab(e);
    };
    document.addEventListener('keydown', V.keyHandler);

    // מקלדת במובייל: הגובה לפי אזור התצוגה הנראה
    const vv = window.visualViewport;
    if (vv) {
      V.vvHandler = () => {
        if (window.innerWidth >= 760) { sheet.style.height = ''; root.style.paddingTop = ''; return; }
        sheet.style.height = vv.height + 'px'; root.style.paddingTop = vv.offsetTop + 'px';
        if (V.log) V.log.scrollTop = V.log.scrollHeight;
      };
      vv.addEventListener('resize', V.vvHandler); vv.addEventListener('scroll', V.vvHandler);
    }

    if (!hasConsent() && !cfg.noConsent) { showConsent(); return; }
    startChat();
  }

  function close() {
    if (!V) return;
    S.draft = V.ta ? V.ta.value : S.draft;
    document.removeEventListener('keydown', V.keyHandler);
    const vv = window.visualViewport;
    if (vv && V.vvHandler) { vv.removeEventListener('resize', V.vvHandler); vv.removeEventListener('scroll', V.vvHandler); }
    document.documentElement.style.overflow = '';
    const app = document.getElementById('app');
    if (app) { try { app.inert = false; } catch (e) { /* ignore */ } }
    const opener = V.opener;
    V.root.remove(); V = null;
    if (opener && opener.focus && document.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  function trapTab(e) {
    if (!V) return;
    const f = [...V.sheet.querySelectorAll('button,textarea,a[href],input,select,[tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && !x.hidden && x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (!V.sheet.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function showConsent() {
    V.newBtn.hidden = true;
    V.body.innerHTML = '<div class="coach-consent"><h3>' + esc(COACH_T.consentTitle) + '</h3><p>' + esc(COACH_T.consentText) + '</p>' +
      '<button type="button" class="btn coach-ok">' + esc(COACH_T.consentButton) + '</button></div>';
    const b = V.body.querySelector('.coach-ok');
    b.addEventListener('click', () => { giveConsent(); startChat(); });
    b.focus();
  }

  async function startChat() {
    V.body.innerHTML = '<div class="coach-load" role="status">' + esc(COACH_T.loading) + '</div>';
    const v = V;
    if (!S.loaded) {
      await Promise.all([refreshStatus(), loadHistory()]);
      S.loaded = true;
    } else {
      await refreshStatus();
    }
    if (V !== v) return; // נסגר בינתיים
    buildChat();
  }

  function buildChat() {
    V.body.innerHTML =
      '<div class="coach-log" role="log" aria-live="polite" aria-relevant="additions" tabindex="-1"></div>' +
      '<div class="coach-notewrap"></div>' +
      '<div class="coach-comp">' +
        '<div class="coach-tools"><button type="button" class="coach-deep" aria-pressed="false">' + esc(COACH_T.deep) + '</button><span class="coach-hint" aria-live="polite"></span></div>' +
        '<div class="coach-row"><textarea rows="1" maxlength="4000" aria-label="' + esc(COACH_T.inputLabel) + '" placeholder="' + esc(COACH_T.inputPlaceholder) + '"></textarea>' +
        '<button type="button" class="coach-send" aria-label="' + esc(COACH_T.send) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5 21 3l-5.5 18-4-7.5L3 11.5Z"/><path d="m11.5 13.5 4-4"/></svg></button></div>' +
      '</div>';
    V.log = V.body.querySelector('.coach-log');
    V.noteWrap = V.body.querySelector('.coach-notewrap');
    V.ta = V.body.querySelector('textarea');
    V.send = V.body.querySelector('.coach-send');
    V.deep = V.body.querySelector('.coach-deep');
    V.hint = V.body.querySelector('.coach-hint');
    V.ta.value = S.draft || '';

    V.send.addEventListener('click', submit);
    V.deep.addEventListener('click', () => { if (S.busy || S.blocked) return; S.deepArmed = !S.deepArmed; syncControls(); V.ta.focus(); });
    V.ta.addEventListener('input', () => { autoGrow(); syncControls(); });
    V.ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia && matchMedia('(pointer:fine)').matches) { e.preventDefault(); submit(); }
    });
    renderLog(true);
    renderNote();
    syncControls();
    autoGrow();
    if (V.ta && !V.ta.disabled) V.ta.focus({ preventScroll: true }); else V.sheet.querySelector('.close').focus();
  }

  function autoGrow() {
    if (!V || !V.ta) return;
    V.ta.style.height = 'auto';
    V.ta.style.height = Math.min(V.ta.scrollHeight + 2, 140) + 'px';
  }

  function syncControls() {
    if (!V || !V.ta) return;
    const blocked = !!S.blocked;
    V.ta.disabled = blocked;
    const has = V.ta.value.trim().length > 0;
    V.send.disabled = S.busy || blocked || !has;
    V.deep.disabled = S.busy || blocked;
    V.deep.setAttribute('aria-pressed', S.deepArmed ? 'true' : 'false');
    V.deep.textContent = S.deepArmed ? COACH_T.deepOn : COACH_T.deep;
    V.hint.textContent = S.deepArmed ? COACH_T.deepHint : '';
    V.newBtn.hidden = !(S.msgs.length && !S.busy);
    V.sheet.querySelector('.coach-comp').hidden = false;
  }

  function msgHtml(m) {
    const u = m.role === 'user';
    return '<div class="coach-msg ' + (u ? 'u' : 'a') + '"><span class="coach-who' + (u ? ' coach-sr' : '') + '">' + esc(u ? COACH_T.youSaid : COACH_T.coachSaid) + '</span>' + (u ? (isEs() ? '<p dir="auto">' : '<p>') + esc(m.content).replace(/\n/g, '<br>') + '</p>' : renderText(m.content)) + '</div>';
  }

  function renderLog(toBottom, focusLastTop) {
    if (!V || !V.log) return;
    let h = '';
    if (!S.msgs.length && !S.busy) h += '<div class="coach-msg a"><span class="coach-who">' + esc(COACH_T.coachSaid) + '</span>' + renderText(COACH_T.welcome) + '</div>';
    h += S.msgs.map(msgHtml).join('');
    if (S.busy) {
      h += '<div class="coach-msg a coach-typing" role="status"><span class="coach-sr">' + esc(COACH_T.typing) + '</span><span class="coach-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        (S.slow ? '<span class="coach-slow">' + esc(COACH_T.typingLong) + '</span>' : '') + '</div>';
    }
    V.log.innerHTML = h;
    if (focusLastTop) {
      const last = V.log.querySelectorAll('.coach-msg.a');
      const el = last[last.length - 1];
      if (el && el.offsetHeight > V.log.clientHeight - 24) { V.log.scrollTop = el.offsetTop - V.log.offsetTop - 8; return; }
    }
    if (toBottom !== false) V.log.scrollTop = V.log.scrollHeight;
  }

  function renderNote() {
    if (!V || !V.noteWrap) return;
    const n = S.blocked ? { text: S.blocked.message, soft: true } : S.note;
    V.noteWrap.innerHTML = n ? '<div class="coach-note banner' + (n.soft ? ' soft' : '') + '" role="alert">' + esc(n.text) + '</div>' : '';
  }

  function newChat() {
    if (S.busy) return;
    S.msgs = []; S.convId = null; S.note = null; S.deepArmed = false;
    renderLog(true); renderNote(); syncControls();
    if (V && V.ta) V.ta.focus();
  }

  async function submit() {
    if (!V || S.busy || S.blocked) return;
    const text = V.ta.value.trim();
    if (!text) return;
    const deep = S.deepArmed;
    S.msgs.push({ role: 'user', content: text });
    S.busy = true; S.slow = false; S.note = null; S.deepArmed = false; S.draft = '';
    V.ta.value = ''; autoGrow(); renderNote(); renderLog(true); syncControls();
    const slowTimer = setTimeout(() => { S.slow = true; if (S.busy) renderLog(true); }, 12000);

    const r = await callApi(endpoint(), { method: 'POST', body: { conversation_id: S.convId || undefined, message: text, mode: deep ? 'deep' : 'regular' } });
    clearTimeout(slowTimer);
    S.busy = false; S.slow = false;

    if (r.ok && r.data && r.data.reply) {
      S.convId = r.data.conversation_id || S.convId;
      S.msgs.push({ role: 'assistant', content: r.data.reply });
      S.draft = V && V.ta ? V.ta.value : S.draft;
      if (V) { renderLog(true, true); renderNote(); syncControls(); V.ta.focus({ preventScroll: true }); }
      return;
    }
    // כישלון: מורידים את הבועה שלא נענתה
    S.msgs.pop();
    const code = r.code || 'server_error';
    if (BLOCK[code]) {
      S.blocked = { message: errText(code, r.message) };
    } else {
      S.note = { text: errText(code, r.message) };
      if (V && V.ta && !V.ta.value) { V.ta.value = text; } else { S.draft = text; }
      if (code !== 'too_long') S.deepArmed = deep;
    }
    if (V) { renderLog(true); renderNote(); syncControls(); autoGrow(); if (V.ta && !V.ta.disabled) V.ta.focus({ preventScroll: true }); }
  }

  // ===================== מחזור 2: משוב לשלב ומכתב האבחון (7.12) =====================
  // פותחות את חלון השיחה, מחכות לתשובה מהשרת ומציגות אותה. ההמשך הוא שיחה רגילה עם אותו conversation_id (submit).
  // stage_empty, need_own_letter: הודעת השרת מוצגת כפי שהיא (אם היא בשפת המסך). bad_stage, שגיאה, מכסה וחסימה: כמו בשיחה רגילה
  async function serverTurn(body, onOk) {
    if (S.busy) { open(); return false; }
    if (!hasConsent() && !cfg.noConsent) { open(); return false; }
    open({ fresh: true });
    S.busy = true; S.slow = false;
    if (V && V.log) { renderLog(true); renderNote(); syncControls(); }
    const slowTimer = setTimeout(() => { S.slow = true; if (S.busy) renderLog(true); }, 12000);
    const L = look();
    const r = await callApi(endpoint(), { method: 'POST', body: Object.assign({}, body, { lang: L.lang, gender: L.lang === 'es' ? 'f' : (L.male ? 'm' : 'f') }) });
    clearTimeout(slowTimer);
    S.busy = false; S.slow = false;
    if (r.ok && r.data && r.data.reply) {
      S.convId = r.data.conversation_id || S.convId;
      S.msgs = [{ role: 'assistant', content: r.data.reply }];
      if (onOk) { try { onOk(r.data); } catch (e) { /* ignore */ } }
      if (V && V.log) { renderLog(true, true); renderNote(); syncControls(); }
      return true;
    }
    const code = r.code || 'server_error';
    if (BLOCK[code]) S.blocked = { message: errText(code, r.message) }; else S.note = { text: errText(code, r.message) };
    if (V && V.log) { renderLog(true); renderNote(); syncControls(); }
    return false;
  }
  function stageFeedback(o) {
    const stage = o && o.stage;
    if (!stage || !/^st\d+$/.test(stage)) return Promise.resolve(false);
    return serverTurn({ mode: 'stage_feedback', stage });
  }
  function diagLetter() {
    return serverTurn({ mode: 'diag_letter' }, (d) => {
      const text = d.letter || d.reply;
      try { window.dispatchEvent(new CustomEvent('coach:letter', { detail: { text, at: d.saved_at || null, conversation_id: d.conversation_id || null } })); } catch (e) { /* ignore */ }
    });
  }
  // מציבה כפתור במקום המוסתר שהאפליקציה השאירה (.coach-fb לכל שלב, .coach-letter רק ל-st1). opts.letter = המכתב השמור { text }
  async function mountStage(el, opts) {
    if (!el) return false;
    const ok = await checkAvailable();
    if (!ok || !el.isConnected) return false;
    ensureCss();
    const stage = el.getAttribute('data-stage') || '';
    const isLetter = el.classList.contains('coach-letter');
    if (isLetter && stage !== 'st1') return false;
    const saved = isLetter && opts && opts.letter && opts.letter.text ? opts.letter.text : '';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn2 coach-entry coach-stagebtn';
    b.innerHTML = avatar() + '<span>' + esc(isLetter ? (saved ? COACH_T.letterMore : COACH_T.letterBtn) : COACH_T.entryButton) + '</span>';
    b.addEventListener('click', () => { if (isLetter) diagLetter(); else stageFeedback({ stage }); });
    el.textContent = '';
    if (saved) {
      const box = document.createElement('div');
      box.className = 'coach-letterbox'; box.setAttribute('dir', dirOf());
      box.innerHTML = '<div class="ct">' + avatar() + '<span>' + esc(COACH_T.letterTitle) + '</span></div>' + renderText(saved);
      el.appendChild(box);
    }
    el.appendChild(b);
    el.hidden = false;
    return true;
  }

  // ===================== ממשק ציבורי =====================
  function button() {
    ensureCss();
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn coach-entry';
    b.innerHTML = avatar() + '<span>' + esc(COACH_T.entryButton) + '</span>';
    b.addEventListener('click', open);
    return b;
  }
  async function mount(el) {
    if (!el) return false;
    const ok = await checkAvailable();
    if (ok && !el.querySelector('.coach-entry')) el.appendChild(button());
    return ok;
  }
  function init(o) {
    o = o || {};
    ['getToken', 'supabaseUrl', 'anonKey', 'endpoint', 'userId', 'lang', 'gender', 'fetchImpl'].forEach((k) => { if (o[k] != null) cfg[k] = o[k]; });
    availPromise = null;
  }

  function setNoConsent(v) { cfg.noConsent = !!v; }
  window.Coach = { __v: 2, init, mount, open, close, button, checkAvailable, status, refresh, stageFeedback, diagLetter, mountStage, setNoConsent, T: COACH_T };
})();
