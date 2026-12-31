{
/* כל תשובה נשמרת תוך כדי כתיבה, גם בלי ללחוץ על שליחה. */
const API="https://djhhymscemqcpkjukddi.supabase.co/rest/v1/rpc/save_answers",KEY="sb_publishable_MVB0PO_Zr4kxb3Wda7ZbUQ_MnmKxaVC",STORE="sheelon20";
const CARE=/אלימות|אלים |מרביץ|מכה אותי|הרביץ|מפחדת ממנו|פוחדת ממנו|מאיים|איים עלי|לא רוצה לחיות|לפגוע בעצמי|להתאבד|רוצה למות/;
const $=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let old={};try{old=JSON.parse(localStorage.getItem(STORE))||{}}catch(e){}
if(old.done)old={};
const a=old.a||{},sid=old.sid||crypto.randomUUID(),src=(new URLSearchParams(location.search).get("src")||"").slice(0,40);let i=old.i||0,timer,last="",fin=false,ver=0;
const isGrad=()=>a.studied==="grad"||a.studied==="part";
const list=()=>QUESTIONS.filter(q=>(!q.path||(q.path==="grad")===isGrad())&&(!q.when||q.when(a)));
function save(done){clearTimeout(timer);if(done)fin=true;const at=fin?1:i/list().length,now=JSON.stringify([a,at,fin]);
  try{localStorage.setItem(STORE,JSON.stringify({a,sid,i,done:fin}))}catch(e){}
  if(now===last||!Object.keys(a).length)return;last=now;
  const v=ver=Math.max(Date.now(),ver+1);
  const send=n=>fetch(API,{method:"POST",keepalive:true,headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify({p_sid:sid,p_answers:a,p_at:at,p_done:fin,p_v:v,p_src:src||null})}).then(r=>{if(!r.ok)throw 0}).catch(()=>{if(v===ver&&n)setTimeout(()=>{if(v===ver)send(n-1)},4000);else if(v===ver)last=""});send(fin?40:5)}
const later=()=>{clearTimeout(timer);timer=setTimeout(()=>save(),1000)};
addEventListener("pagehide",()=>save());document.addEventListener("visibilitychange",()=>{if(document.hidden)save()});
const box=$("#q");
function err(m){const n=box.querySelector(".err");n.textContent=m;if(m)n.scrollIntoView({block:"center",behavior:"smooth"})}
/* הזמנה חמה, פעם אחת לכל שאלה. אף פעם לא חוסמת. */
const LONG=90,asked=new Set();
function ask(title,text,yes,no){const o=box.querySelector(".more");if(o)o.remove();const d=el("div","more");d.setAttribute("role","status");d.append(el("b","",title),el("p","",text));
  const y=el("button","btn",yes[0]),n=el("button","link",no[0]);y.onclick=()=>{d.remove();$("#next").hidden=false;yes[1]()};n.onclick=()=>{d.remove();$("#next").hidden=false;no[1]()};d.append(y,n);err("");$("#next").hidden=true;box.querySelector(".err").after(d);d.scrollIntoView({block:"center",behavior:"smooth"})}
/* תיקוני הקלדה נפוצים בכתובת מייל */
function mailFix(m){let [u,d]=m.toLowerCase().split("@");if(!d)return"";const T={"gmail.co":"gmail.com","gmail.con":"gmail.com","gmail.cm":"gmail.com","gmail.om":"gmail.com","gmail.comm":"gmail.com","gmail.co.il":"gmail.com","gmail.net":"gmail.com","walla.com":"walla.co.il","walla.co":"walla.co.il","hotmail.co":"hotmail.com","hotmail.con":"hotmail.com","outlook.con":"outlook.com","yahoo.con":"yahoo.com"};
  let f=T[d]||d.replace(/^(gmial|gamil|gmai|gmal|gnail|gmaill|gimail|gmali|jmail)\./,"gmail.").replace(/^(hotmial|hotmal|hotmai|hormail)\./,"hotmail.").replace(/^(yaho|yahho)\./,"yahoo.");f=T[f]||f;return f!==d?u+"@"+f:""}
function next(){i++;save();show()}
/* כמעט אין מילים בשאלות הפתוחות: מזמינים להוסיף. שלחה בכל זאת? המתנה מחכה לאישור בדשבורד. */
const open_=()=>list().filter(q=>q.more),words=q=>(a[q.id]||"").match(/[א-תa-z]{2,}/gi)||[];
const thin=()=>{const L=open_(),t=L.map(q=>a[q.id]||"").join(" ");return !CARE.test(t)&&new Set(L.flatMap(words)).size<4*L.length};
function field(l,id,o={}){const w=el("div"),b=el("label","l",l),n=el("input","in");b.htmlFor=n.id="f-"+id;n.value=a[id]||"";n.type=o.type||"text";if(o.mode)n.inputMode=o.mode;if(o.ac)n.autocomplete=o.ac;if(o.ph)n.placeholder=o.ph;if(o.ltr)n.dir="ltr";n.oninput=()=>a[id]=n.value.trim();w.append(b,n);return w}
function show(){
  const L=list();if(i>=L.length)return done();
  const q=L[i],s=el("section","q "+q.type),p=Math.round(i/(L.length+(a.in20?0:1))*100);
  $(".bar i").style.width=p+"%";$(".bar").setAttribute("aria-valuenow",p);
  const real=x=>x.type!=="note"&&x.type!=="contact",T=L.filter(real).length+(a.in20?0:1),n=L.slice(0,i+1).filter(real).length,left=T-n; /* סופרים רק שאלות, כמו שהבטחנו בפתיחה. ״למה עכשיו״ נספרת מראש, כדי שהמספר לא יגדל באמצע */
  $("#count").textContent=q.type==="contact"?"זהו, ענית על הכול!":a.studied&&i&&real(q)?`${n} מתוך ${T}`+(n===Math.ceil(T/2)+1?". איזה יופי, עברת חצי!":!left?". זהו, האחרונה!":left===1?". עוד אחת וסיימת":left<4?`. עוד ${left} וסיימת`:""):"";
  if(q.art){const m=el("img","art");m.src=`img/q${q.art}.webp`;m.width=m.height=440;m.alt="";s.append(m)}
  if(q.photo){const m=el("img","ph");m.src="img/shoshi2.webp";m.width=700;m.height=934;m.alt="שושי";s.append(m)}
  const h=el("h2","",q.title);h.tabIndex=-1;h.id="qt";s.append(h);
  if(q.help)s.append(el("p","help",q.help.replace("{name}",a.name||"אהובה")));
  let ok=()=>true,auto=false;
  if(q.pick&&a[q.pick]&&a[q.pick]!=="other"){const o=QUESTIONS.find(x=>x.id===q.pick).opts.find(o=>o[0]===a[q.pick]);if(o)s.append(el("p","picked","סימנת: "+o[1]))}
  if(q.type==="note")q.text.forEach(t=>s.append(el("p","",t)));
  if(q.fields){q.fields.forEach(f=>s.append(field(f.label,f.id,f)));ok=()=>q.fields.every(f=>a[f.id])||"רגע, איך קוראים לך? אני רוצה לדעת עם מי אני מדברת:)"}
  if(q.type==="text"||q.type==="long"){const t=el(q.type==="long"?"textarea":"input","in");t.id="f-"+q.id;t.setAttribute("aria-labelledby","qt");t.value=a[q.id]||"";t.oninput=()=>a[q.id]=t.value.trim();s.append(t);ok=()=>q.optional||a[q.id]?true:"נשאר פה ריק. תכתבי לי אפילו כמה מילים ♥ ואם לא נוח לך, תכתבי פשוט ״לא נוח לי״"}
  if(q.type==="scale"){const g=el("div","scale");g.setAttribute("role","radiogroup");g.setAttribute("aria-labelledby","qt");for(let n=1;n<=10;n++){const b=el("button","",n);b.setAttribute("role","radio");b.setAttribute("aria-checked",a[q.id]===n);b.onclick=()=>{a[q.id]=n;[...g.children].forEach(c=>c.setAttribute("aria-checked",c===b));setTimeout(()=>{if(list()[i]===q&&box.contains(b))next()},260)};g.append(b)}const e=el("div","ends");e.append(el("span","","1 - "+q.low),el("span","","10 - "+q.high));s.append(g,e);auto=true;ok=()=>!!a[q.id]||"תבחרי מספר אחד, מה שהכי קרוב להרגשה שלך"}
  if(q.type==="one"||q.type==="many"){const many=q.type==="many",g=el("div","opts");g.setAttribute("role",many?"group":"radiogroup");g.setAttribute("aria-labelledby","qt");
    if(many)a[q.id]=a[q.id]||[];
    q.opts.forEach(([v,t])=>{const b=el("button","opt",t);b.setAttribute("role",many?"checkbox":"radio");const on=()=>many?a[q.id].includes(v):a[q.id]===v;b.setAttribute("aria-checked",on());
      b.onclick=()=>{if(many){const r=a[q.id];if(r.includes(v))r.splice(r.indexOf(v),1);else if(q.max&&r.length>=q.max)return err(`אפשר לבחור עד ${q.max}. רוצה להחליף? תורידי אחת ותסמני אחרת`);else r.push(v);b.setAttribute("aria-checked",on());err("")}else{a[q.id]=v;[...g.children].forEach(c=>c.setAttribute("aria-checked",c===b));setTimeout(()=>{if(list()[i]===q&&box.contains(b))next()},220)}};g.append(b)});
    s.append(g);if(q.other)s.append(field("משהו אחר? תכתבי לי","o_"+q.id));auto=!many;ok=()=>many?(a[q.id].length||a["o_"+q.id]?true:"תסמני לפחות אחת. לא מצאת את שלך? תכתבי לי למטה"):!!a[q.id]||"תבחרי תשובה אחת"}
  if(q.type==="contact"){s.append(field("מייל","email",{type:"email",ac:"email",ltr:1}),field("טלפון","phone",{type:"tel",ac:"tel",ltr:1}));
    const c=(id,t)=>{const l=el("label","chk"),n=el("input");n.type="checkbox";n.id="f-"+id;n.checked=!!a[id];n.onchange=()=>a[id]=n.checked;l.append(n,el("span","",t));s.append(l)};
    c("whatsapp","יש לי ווטסאפ במספר הזה");c("mailok","אני מאשרת לקבל משושי מיילים ועדכונים, ואפשר להסיר את עצמי בכל רגע");c("age","אני מעל גיל 18, וקראתי את תקנון ההגרלה");
    ok=()=>{const m=a.email||"",t=(a.phone||"").replace(/[^\d+]/g,"");
      return !m?"חסר לי המייל שלך. לשם אני שולחת לך את המתנה ♥":/[א-ת]/.test(m)?"המייל נכתב בעברית. תחליפי רגע לאנגלית במקלדת:)":!m.includes("@")?"במייל חסר ה-@. תבדקי אותו רגע?":!/^[^\s@,]+@[^\s@,]+\.[a-z]{2,}$/i.test(m)?"משהו במייל לא שלם. תבדקי אותו רגע? חבל שהמתנה תלך לאיבוד":
      !t?"חסר לי מספר הטלפון שלך":!(/^0(5\d{8}|[23489]\d{7}|7\d{8})$/.test(t)||/^\+?972\d{8,9}$/.test(t)||/^(\+|00)(?!972)\d{8,14}$/.test(t))?"נראה לי שחסרה או מיותרת ספרה בטלפון. תבדקי אותו רגע? (מחו״ל? תתחילי ב-+)":
      !a.mailok?"צריך לסמן שאת מאשרת לקבל ממני מיילים. ככה המתנה והתשובה שלך יגיעו אלייך ♥":!a.age?"עוד סימון קטן אחד: שאת מעל גיל 18, ושקראת את תקנון ההגרלה":true}}
  const e=el("p","err");e.setAttribute("role","alert");s.append(e);
  if(!auto||a[q.id]){const b=el("button","btn",q.type==="contact"?"לשלוח ולקבל את המתנה":q.btn||(q.optional?"להמשיך (אפשר גם לדלג)":"להמשיך"));b.id="next";b.onclick=()=>{const r=ok();if(r!==true)return err(r);
      const v=typeof a[q.id]==="string"?a[q.id]:"";
      if(q.more&&v.length<LONG&&!CARE.test(v)&&!asked.has(q.id)){asked.add(q.id);return ask("אני רוצה לשמוע עוד ♥",q.more+" אפילו 2-3 שורות.",["אוסיף עוד קצת",()=>{const t=box.querySelector("textarea");t.focus();t.setSelectionRange(t.value.length,t.value.length)}],["זה מה שיש לי כרגע, להמשיך",next])}
      if(q.type==="contact"){a.thin=thin();if(a.thin&&!asked.has("thin")){asked.add("thin");return ask("רגע לפני שאת שולחת ♥","כתבת לי ממש בקצרה. את הקורס אני נותנת לך מכל הלב, ואשמח שגם את תספרי לי קצת יותר, מהלב. ככה גם לך יהיה יותר ברור מה את צריכה.",["לחזור ולהוסיף",()=>{asked.delete("thin");i=list().indexOf(open_().sort((x,y)=>words(x).length-words(y).length)[0]);show()}],["לשלוח ככה",()=>b.onclick()])}}
      const f=q.type==="contact"&&mailFix(a.email);if(f&&!asked.has(a.email)){asked.add(a.email);return ask("רק מוודאת איתך את המייל",`כתבת ${a.email}. אולי התכוונת ל-${f}?`,["כן, לתקן ולשלוח",()=>{a.email=box.querySelector("#f-email").value=f;next()}],["לא, המייל שכתבתי נכון",next])}
      next()};s.append(b)}
  box.replaceChildren(s);scrollTo(0,0);h.focus({preventScroll:true})}
/* היומן: כל מה שהיא כתבה, כתמונה אחת. נבנה במכשיר שלה, לא נשלח לשום מקום. */
async function diary(){
  const W=400,X=W-30,IW=W-60,rows=[],img=u=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.onerror=()=>r(null);m.src=u});
  const items=list().filter(q=>q.j).map(q=>{const v=a[q.id],lab=k=>(q.opts.find(o=>o[0]===k)||[])[1],o=a["o_"+q.id];
    const t=q.type==="many"?[...(v||[]).map(lab),o].filter(Boolean).map(x=>"♥ "+x):q.type==="one"?(v&&v!=="other"?[lab(v)]:[]):String(v||"").split(/\n+/).filter(x=>x.trim());return[q.j,t]}).filter(x=>x[1].length);
  if(!items.length)return null;
  const F=(w,z)=>`${w} ${z}px Assistant, sans-serif`;
  await Promise.all([document.fonts.load(F(400,18),"אב1♥"),document.fonts.load(F(800,34),"אב1♥")]).catch(()=>{});
  const [logo,heart]=await Promise.all([img("img/brand-logo.webp"),img("img/q1.webp")]);
  const c=el("canvas"),x=c.getContext("2d");
  const wrap=(t,f)=>{x.font=f;const L=[];let l="";for(let w of t.trim().split(/\s+/)){while(x.measureText(w).width>IW){let n=w.length;while(x.measureText(w.slice(0,n)).width>IW)n--;if(l){L.push(l);l=""}L.push(w.slice(0,n));w=w.slice(n)}const m=l?l+" "+w:w;if(x.measureText(m).width>IW){L.push(l);l=w}else l=m}if(l)L.push(l);return L};
  const add=(t,f,col,lh,gap)=>{wrap(t,f).forEach(l=>rows.push([l,f,col,lh]));rows.push([null,0,0,gap])};
  const now=new Date();
  add("היומן הקטן "+(a.name?"של "+a.name:"שלי"),F(800,33),"#DF1767",38,2);add(`רגע של עצירה, ${now.getDate()}.${now.getMonth()+1}.${now.getFullYear()}`,F(400,17),"#0D122C",24,22);
  items.forEach(([h,t])=>{add(h,F(800,21),"#A62F7D",27,3);t.forEach(p=>add(p,F(400,18),"#0D122C",27,4));rows.push([null,0,0,18])});
  const top=196,H=top+rows.reduce((s,r)=>s+r[3],0)+34,k=Math.min(2.7,15000/H);
  c.width=Math.round(W*k);c.height=Math.round(H*k);x.scale(k,k);x.fillStyle="#F2EEE3";x.fillRect(0,0,W,H);
  if(logo){const h=62;x.drawImage(logo,X-h*logo.width/logo.height,22,h*logo.width/logo.height,h)}
  if(heart){x.drawImage(heart,22,14,140,140)}
  x.fillStyle="#DF1767";x.fillRect(X-54,top-46,54,5);
  x.direction="rtl";x.textAlign="right";x.textBaseline="top";let y=top-24;
  for(const [t,f,col,lh] of rows){if(t){x.font=f;x.fillStyle=col;x.fillText(t,X,y)}y+=lh}
  const blob=await new Promise(r=>c.toBlob(r,"image/png"));if(!blob)return null;
  return{blob,w:c.width,h:c.height,text:items.map(([h,t])=>h+": "+t.join(" ")).join(". ")}}
async function showDiary(d){
  const r=await diary().catch(()=>null);if(!r)return;
  const file=new File([r.blob],"היומן-שלי.png",{type:"image/png"}),url=URL.createObjectURL(r.blob),m=el("img"),v=el("div","dv"),b=el("button","btn","לשמור את היומן שלי"),o=el("button","link","לראות את כל היומן"),n=el("p","dn","התמונה נשמרת במכשיר שלך. לא נשמרה? לחיצה ארוכה על היומן, ואז לשמור.");
  m.src=url;m.width=r.w;m.height=r.h;m.alt="היומן הקטן שלך. "+r.text;v.append(m);n.setAttribute("role","status");
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
  const down=()=>{const l=el("a");l.href=url;l.download=file.name;document.body.append(l);l.click();l.remove()};
  b.onclick=()=>{if(ios&&navigator.canShare&&navigator.canShare({files:[file]}))navigator.share({files:[file]}).catch(e=>{if(e.name!=="AbortError")down()});else down()};
  o.onclick=()=>{v.classList.add("open");o.remove()};
  d.append(v,o,b,n);d.hidden=false;if(m.height*v.clientWidth/m.width<=v.clientHeight+4){v.classList.add("open");o.remove()}}
function done(){
  save(true);$(".bar i").style.width="100%";$(".nav").hidden=true;
  const s=el("section","q"),P=t=>s.append(el("p","help",t)),care=CARE.test(Object.values(a).flat().join(" "));
  if(!care){const m=el("img","art");m.src="img/burst.webp";m.width=500;m.height=676;m.alt="";s.append(m)}
  const h=el("h2","",care?`תודה${a.name?" "+a.name:""}, סיימת`:`כל הכבוד${a.name?" "+a.name:""}, אלופה!`);h.tabIndex=-1;s.append(h);
  if(!care){const p=el("p","help praise");["על הזמן שהקדשת לעצמך,","לזוגיות שלך,","וגם לשאלות שלי ;)"].forEach(t=>p.append(el("span","",t)));s.append(p)}
  P("תודה שישבת וכתבת לי. אני יודעת שלא תמיד קל לכתוב דברים כאלה.");
  if(care)P("כתבת לי דברים שחשוב לי שלא תישארי איתם לבד. אני לא יכולה לסייע בזה דרך השאלון, וחשוב מאד שתפני לאיש מקצוע לעזרה.");
  if(!care){const d=el("div","diary");d.hidden=true;d.append(el("h3","","סיכמתי לך כאן את כל מה ששיתפת"),el("p","","שיישאר לך יומן קטן מרגע העצירה הזה ♥"));s.append(d);setTimeout(()=>showDiary(d))}
  const c=el("div","coupon"),m=el("img");m.src="img/magnetit-logo.webp";m.width=640;m.height=320;m.alt="מגנטית";
  c.append(m,el("h3","","ועכשיו המתנה שלך: הקורס ״מגנטית״, ממש במתנה, במקום לשלם 87\u00a0ש״ח"));
  c.append(el("p","",a.thin?"אנחנו נקרא את מה שכתבת, ונשלח לך את הגישה לקורס למייל. בלי תשלום ובלי קוד.":"הגישה לקורס בדרך אלייך למייל, תוך כמה דקות. בלי תשלום ובלי קוד. לא רואה אותה? תציצי גם בקידומי מכירות ובספאם."));
  if(!care)c.append(el("p","","ובינתיים, תתחילי באבחון, הוא יגלה לך מה סגנון המאמץ שלך בזוגיות. (בסוף האבחון יש הצעה לקנות את ״מגנטית״. את לא צריכה, היא כבר שלך:)"));
  if(!care){const d=el("a","btn","להתחיל באבחון");d.href="https://shoshizelikovith.com/diagnosis/?utm_source=sheelon";d.target="_blank";d.rel="noopener";c.append(d)}
  s.append(c);
  if(a.in20!=="no")P("לגבי קבוצת המיקוד לפעילות החדשה שלי (20 נשים בלבד): בימים הקרובים תקבלי תשובה, ואם נכנסת, גם קישור כניסה. אז שימי עין על המייל ועל הווטסאפ, שלא תפספסי כלום.");
  P("ואת גם בהגרלה על ״אשה ללא מאמץ״, המסע השלם. מגרילות ביום ראשון, 24.1.");
  if(!care){const l=el("a","btn wa","להצטרף לקבוצת הווטסאפ");l.append(el("span","arr","←"));P("ובינתיים, בואי להיות איתי גם בווטסאפ:)");l.href="https://chat.whatsapp.com/GQkop31ZpyfIIINsou3l8b";l.target="_blank";l.rel="noopener";s.append(l)}
  const f=el("p","help","חיבוק ♥ שושי");f.style.marginTop="24px";s.append(f);
  box.replaceChildren(s);scrollTo(0,0);h.focus({preventScroll:true})}
document.querySelectorAll("[data-start]").forEach(b=>b.onclick=()=>{$("#home").hidden=true;$("#quiz").hidden=false;show()});
$("#back").onclick=()=>{if(i){i--;show()}else{$("#quiz").hidden=true;$("#home").hidden=false;scrollTo(0,0)}};
if(location.protocol==="https:"){if(location.hostname==="shoshizelikovith.com"){if(!location.pathname.includes("bdika"))$("#flag").hidden=true}else $("#flag").textContent="תצוגה לשושי בטלפון: כאן התשובות לא נשמרות"}
box.addEventListener("input",later);box.addEventListener("click",later);box.addEventListener("change",later);
if(i>0)document.querySelectorAll("[data-start]").forEach(b=>b.textContent="להמשיך מאיפה שעצרתי");
}
