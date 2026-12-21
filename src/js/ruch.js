// Licznik ruchu na całej stronie – anonimowy, bez plików cookies i bez zgody na statystyki.
// Każde otwarcie podstrony dostaje losowy numer odsłony, który żyje tylko w pamięci otwartej strony:
// nie zapisujemy nic w przeglądarce, nie zbieramy IP ani identyfikatorów, więc nie łączymy odsłon w osobę.
// Zapisuje: wejście (podstrona, skąd przyszedł: inna podstrona, wyszukiwarka, Facebook, link z reklamy),
// kliknięcia kontaktu (WhatsApp, telefon, e-mail, trasa w Mapach Google) i wyjście (czas, przewinięcie).
// Kroki trafiają do skryptu Google (zamowienia/Kod.gs) na kartę „Ruch na stronie”.
// Szczegółowa ścieżka zakupu bonu: osobny licznik src/js/sciezka.js.
(function () {
  var s = document.currentScript || document.querySelector("script[data-ruch]");
  if (!s) return;
  var URL_SKRYPTU = s.getAttribute("data-ruch");
  if (!URL_SKRYPTU) return;
  // Tylko prawdziwa strona: bez podglądu na komputerze, bez robotów i automatów.
  if (location.hostname !== "rowerowy.komprachcice.com") return;
  var ua = navigator.userAgent || "";
  if (navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit/i.test(ua)) return;

  var odslona = Math.random().toString(36).slice(2, 10);
  var start = Date.now();
  var wyslane = 0;
  var MAX = 25;
  var strona = location.pathname;

  var q = new URLSearchParams(location.search);
  var ref = "";
  try { ref = document.referrer ? new URL(document.referrer) : ""; } catch (e) { ref = ""; }
  var wewnetrzne = ref && ref.hostname === location.hostname;
  var zrodlo = q.get("utm_source")
    ? [q.get("utm_source"), q.get("utm_medium") || ""].join(" / ")
    : wewnetrzne ? "wewnętrzne"
    : ref ? "z: " + ref.hostname.replace(/^www\./, "")
    : "bezpośrednie";
  var skad = wewnetrzne ? "z podstrony " + ref.pathname : "";
  var kampania = q.get("utm_campaign") || "";
  var urzadzenie = window.innerWidth < 768 ? "telefon" : window.innerWidth < 1100 ? "tablet" : "komputer";
  var przegladarka = /Instagram/i.test(ua) ? "Instagram" : /FBAN|FBAV|FB_IAB/i.test(ua) ? "Facebook" : "zwykła";

  function sekundy() { return Math.round((Date.now() - start) / 1000); }

  function wyslij(krok, szczegol) {
    if (wyslane >= MAX) return;
    wyslane++;
    var dane = JSON.stringify({
      typ: "ruch", odslona: odslona, krok: krok, strona: strona, szczegol: szczegol || "", sekunda: sekundy(),
      zrodlo: zrodlo, kampania: kampania, urzadzenie: urzadzenie, przegladarka: przegladarka,
    });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(URL_SKRYPTU, new Blob([dane], { type: "text/plain;charset=utf-8" }))) return;
    } catch (e) {}
    try { fetch(URL_SKRYPTU, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: dane }); } catch (e) {}
  }

  // 1. Wejście na podstronę
  wyslij("wejście", skad);

  // 2. Kontakt: przyciski z data-kontakt oraz zwykłe linki tel:, mailto:, WhatsApp i Mapy Google (trasa)
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href], [data-kontakt]");
    if (!a) return;
    var h = a.getAttribute("href") || "";
    var rodzaj = a.getAttribute("data-kontakt") ||
      (/^tel:/i.test(h) ? "telefon" : /^mailto:/i.test(h) ? "email" :
        /(wa\.me|api\.whatsapp\.com|whatsapp:)/i.test(h) ? "whatsapp" :
        /(google\.[a-z.]+\/maps|maps\.google|goo\.gl\/maps|maps\.app\.goo\.gl)/i.test(h) ? "trasa" : "");
    if (!rodzaj) return;
    var miejsce = a.getAttribute("data-miejsce") || "";
    wyslij("kontakt", rodzaj + (miejsce ? " (" + miejsce + ")" : ""));
  }, true);

  // 3. Wyjście: czas widoczności strony i jak daleko przewinięta
  var maxScroll = 0;
  window.addEventListener("scroll", function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h > 0) maxScroll = Math.max(maxScroll, Math.round((window.pageYOffset / h) * 100));
  }, { passive: true });
  var widoczny = 0, ostatni = Date.now();
  setInterval(function () {
    var teraz = Date.now();
    if (document.visibilityState === "visible") widoczny += (teraz - ostatni) / 1000;
    ostatni = teraz;
  }, 1000);
  var wyszedl = false;
  function wyjscie() {
    if (wyszedl) return;
    wyszedl = true;
    wyslij("wyjście", Math.round(widoczny) + " s, przewinięte " + maxScroll + "%");
  }
  window.addEventListener("pagehide", wyjscie);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") wyjscie(); });
})();
