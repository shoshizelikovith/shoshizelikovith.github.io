/*
  הגדרות המדיה של דף האבחון v2 (8.12.2026, לפי איתמר).

  INTRO_MEDIA - מה מופיע בראש הדף. שורה אחת קובעת:
    "video" = סרטון לרוחב של שושי (2-3 דקות)
    "voice" = הודעה קולית: תמונת הפרופיל, קו שרץ סביבה, וכפתור play

  כשההקלטות מוכנות: שמים את הקובץ בתיקייה media/ ומחליפים את src כאן.
  כל הקבצים שנגמרים ב-PLACEHOLDER הם זמניים: צליל שקט במקום הקול שלה, ומסך ״PLACEHOLDER״ במקום הסרטון.
*/
window.DIAG_V2 = {
  INTRO_MEDIA: "voice",

  INTRO_VIDEO: {
    src: "media/intro-video-PLACEHOLDER.mp4",   // להחליף ב-media/intro-video.mp4 (לרוחב 16:9, H.264)
    poster: ""                                   // לא חובה: תמונת פתיחה, למשל media/intro-video-poster.jpg
  },

  INTRO_VOICE: {
    src: "media/intro-voice-PLACEHOLDER.mp3"     // להחליף ב-media/intro-voice.mp3
  },

  QUIZ_VOICE: {
    src: "media/quiz-voice-PLACEHOLDER.mp3"      // הודעה קצרה בתחילת השאלון. להחליף ב-media/quiz-voice.mp3. ריק = לא מוצג
  },

  AVATAR: "../assets/img/shoshi-avatar-v2.webp"
};
