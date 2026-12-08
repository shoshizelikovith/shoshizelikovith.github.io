/*
  דף האבחון v2: המדיה של שושי (8.12.2026).
  - [data-intro-media]: בראש הדף. וידאו או הודעה קולית, לפי DIAG_V2.INTRO_MEDIA.
  - [data-voice="quiz"]: הודעה קולית קצרה בתחילת השאלון.
  הודעה קולית = תמונת פרופיל, טבעת שמתמלאת לפי ההתקדמות (בלי מספר שניות), וכפתור play/pause.
  לא משנה את diagnosis.js: רק מוסיף רכיבים, ועוצר את הצליל כשעוברים מסך.
*/
(function () {
  "use strict";
  var C = window.DIAG_V2 || {};
  var MG = window.MG || { track: function () {} };
  var players = [];
  var R = 46, CIRC = 2 * Math.PI * R;

  function pauseAll(except) {
    players.forEach(function (m) { if (m !== except && !m.paused) m.pause(); });
  }

  function svgRing() {
    var ns = "http://www.w3.org/2000/svg";
    var s = document.createElementNS(ns, "svg");
    s.setAttribute("viewBox", "0 0 100 100");
    s.setAttribute("class", "vm-ring");
    s.setAttribute("aria-hidden", "true");
    var bg = document.createElementNS(ns, "circle");
    bg.setAttribute("cx", "50"); bg.setAttribute("cy", "50"); bg.setAttribute("r", String(R));
    bg.setAttribute("class", "vm-ring-bg");
    var fg = document.createElementNS(ns, "circle");
    fg.setAttribute("cx", "50"); fg.setAttribute("cy", "50"); fg.setAttribute("r", String(R));
    fg.setAttribute("class", "vm-ring-fg");
    fg.style.strokeDasharray = CIRC.toFixed(2);
    fg.style.strokeDashoffset = CIRC.toFixed(2);
    s.appendChild(bg); s.appendChild(fg);
    return { svg: s, fg: fg };
  }

  /* הודעה קולית: el הוא המעטפת, src הקובץ, step שם האירוע במדידה */
  function buildVoice(el, src, step) {
    if (!src) { el.hidden = true; return; }
    var audio = new Audio();
    audio.preload = "metadata";
    audio.src = src;
    players.push(audio);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vm-btn";
    btn.setAttribute("aria-label", el.getAttribute("data-label") || "להשמיע את ההודעה של שושי");
    btn.setAttribute("aria-pressed", "false");

    var pic = document.createElement("img");
    pic.className = "vm-pic";
    pic.src = C.AVATAR || "../assets/img/shoshi-avatar-v2.webp";
    pic.width = 400; pic.height = 400; pic.alt = "";
    var ring = svgRing();
    var icon = document.createElement("span");
    icon.className = "vm-icon";
    icon.setAttribute("aria-hidden", "true");

    btn.appendChild(pic); btn.appendChild(ring.svg); btn.appendChild(icon);
    el.insertBefore(btn, el.firstChild);

    var raf = 0;
    function draw() {
      var d = audio.duration;
      var p = d && isFinite(d) ? Math.min(1, audio.currentTime / d) : 0;
      ring.fg.style.strokeDashoffset = (CIRC * (1 - p)).toFixed(2);
    }
    function loop() { draw(); if (!audio.paused) raf = requestAnimationFrame(loop); }
    function state() {
      var on = !audio.paused && !audio.ended;
      el.classList.toggle("is-playing", on);
      el.classList.toggle("is-done", audio.ended);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }

    btn.addEventListener("click", function () {
      if (audio.paused) {
        pauseAll(audio);
        if (audio.ended) audio.currentTime = 0;
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
        MG.track(step + "_play");
      } else audio.pause();
    });
    audio.addEventListener("play", function () { state(); cancelAnimationFrame(raf); loop(); });
    audio.addEventListener("pause", function () { state(); draw(); });
    audio.addEventListener("ended", function () { state(); draw(); MG.track(step + "_done"); });
    audio.addEventListener("timeupdate", draw);
    audio.addEventListener("error", function () { el.classList.add("is-missing"); });
  }

  /* וידאו לרוחב, עם הפקדים של הדפדפן */
  function buildVideo(el, cfg) {
    if (!cfg || !cfg.src) { el.hidden = true; return; }
    var v = document.createElement("video");
    v.className = "vm-video";
    v.controls = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.preload = "metadata";
    v.width = 1280; v.height = 720;
    if (cfg.poster) v.poster = cfg.poster;
    v.src = cfg.src;
    v.setAttribute("aria-label", "סרטון קצר משושי לפני האבחון");
    players.push(v);
    v.addEventListener("play", function () { pauseAll(v); MG.track("intro_play"); });
    v.addEventListener("ended", function () { MG.track("intro_done"); });
    el.appendChild(v);
  }

  function boot() {
    var intro = document.querySelector("[data-intro-media]");
    if (intro) {
      var mode = C.INTRO_MEDIA === "video" ? "video" : "voice";
      // לתצוגה מקומית בלבד: ?media=video או ?media=voice מחליף בלי לערוך את ההגדרות
      var forced = new URLSearchParams(location.search).get("media");
      if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && (forced === "video" || forced === "voice")) mode = forced;
      var vBox = intro.querySelector("[data-mode='video']");
      var aBox = intro.querySelector("[data-mode='voice']");
      if (mode === "video") { aBox.hidden = true; vBox.hidden = false; buildVideo(vBox, C.INTRO_VIDEO); }
      else { vBox.hidden = true; aBox.hidden = false; buildVoice(aBox, (C.INTRO_VOICE || {}).src, "intro"); }
      intro.classList.add("mode-" + mode);
    }
    var qv = document.querySelector("[data-voice='quiz']");
    if (qv) buildVoice(qv, (C.QUIZ_VOICE || {}).src, "qvoice");

    // מעבר מסך עוצר את הצליל: התחלת האבחון, בחירת תשובה, חזרה, וכפתור החזרה של הדפדפן
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (t && t.closest && t.closest("[data-start], .opt, .back, #restart")) pauseAll(null);
    }, true);
    window.addEventListener("popstate", function () { pauseAll(null); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
