/*
 * SwiftTok – Einstellungen
 * ------------------------------------------------------------
 * Hier kannst du die wichtigsten Dinge ändern, ohne den Code
 * anzufassen. Nach dem Speichern (Commit) ist die Änderung nach
 * ca. 1–2 Minuten in der App sichtbar.
 */
window.SWIFTTOK_CONFIG = {
  // Der Satz auf der Startseite
  tagline:
    "Your daily dose of Taylor, Harry and quality recipes that will guide you in the One right Direction.",

  // Widmung auf der Startseite. Beim ersten Öffnen fragt die App nach dem Namen.
  askName: true,
  dedicationText: "Personally made with love for",

  // Startseite: Mit einem Tipp geht es weiter zum Feed.
  // 0 = bleibt stehen, bis man tippt. Eine Zahl (z. B. 8) = geht nach so vielen Sekunden automatisch weiter.
  splashSeconds: 0,

  // Beiträge im Feed durchmischen (true) oder nach Rubrik sortiert zeigen (false)
  shufflePosts: true,

  // Ab dieser Stunde ist der Feed sichtbar (Zeitzone unten).
  // Von Mitternacht bis zu dieser Stunde bleibt der Feed leer.
  unlockHour: 12,
  timeZone: "Europe/Zurich",

  // Motivationsspruch im Feed von Mitternacht bis 12:00 (über dem Countdown).
  // **fett** wird golden hervorgehoben. Leer lassen ("") für den Standardtext.
  morningMessage:
    "Do something for your mind, move your body, and work hard for your goals. Your daily dose of news about your passion is waiting for you at noon. Work first, then reward. **Earn it! 💪**",

  // Falls die Ausgabe von heute (noch) fehlt: die neueste vorhandene
  // Ausgabe zeigen (true) oder einen leeren Feed (false).
  // Gilt nur nach 12:00 – am Vormittag bleibt der Feed immer leer.
  showLatestIfTodayMissing: true,

  // Rubriken in der Reihenfolge, in der sie im Feed erscheinen.
  // "count" = Anzahl Beiträge pro Tag, "color" = Farbe der Rubrik.
  sections: [
    { key: "taylor", label: "Taylor Swift", count: 4, color: "#F2A7C3" },
    { key: "onedirection", label: "One Direction", count: 4, color: "#8ECDF0" },
    { key: "harry", label: "Harry Styles", count: 2, color: "#F4A259" },
    { key: "horizont", label: "Horizont erweitern", count: 4, color: "#8FC79A" }
  ],

  // Rezepte
  recipesTitle: "Your daily 2 recipes",
  recipeColor: "#8FC79A"
};
