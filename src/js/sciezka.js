// Licznik ścieżki zakupu bonu – anonimowy, bez plików cookies i bez zgody na statystyki.
// Działa tylko na stronie bonu (formularz z data-endpoint). Każde wejście dostaje losowy numer wizyty,
// który żyje tylko w pamięci otwartej strony: nie zapisujemy nic w przeglądarce, nie zbieramy treści pól,
// IP ani identyfikatorów. Kroki trafiają do skryptu Google (zamowienia/Kod.gs) na kartę „Ścieżka bonu”.
(function () {
  var f = document.querySelector("form[data-zamowienie][data-endpoint]");
  if (!f || f.hasAttribute("data-podglad")) return;
  var URL_SKRYPTU = f.getAttribute("data-endpoint");

  var wizyta = Math.random().toString(36).slice(2, 10);
  var start = Date.now();
  var wyslane = 0;
  var MAX = 60;

  var q = new URLSearchParams(location.search);
  var zrodlo = q.get("utm_source")
    ? [q.get("utm_source"), q.get("utm_medium") || ""].join(" / ")
    : document.referrer ? "z: " + (function () { try { return new URL(document.referrer).hostname; } catch (e) { return "?"; } })() : "bezpośrednie";
  var kampania = q.get("utm_campaign") || "";
  var urzadzenie = window.innerWidth < 768 ? "telefon" : window.innerWidth < 1100 ? "tablet" : "komputer";
  var ua = navigator.userAgent || "";
  var przegladarka = /Instagram/i.test(ua) ? "Instagram" : /FBAN|FBAV|FB_IAB/i.test(ua) ? "Facebook" : "zwykła";

  function sekundy() { return Math.round((Date.now() - start) / 1000); }

  function wyslij(krok, szczegol) {
    if (wyslane >= MAX) return;
    wyslane++;
    var dane = JSON.stringify({
      typ: "sciezka", wizyta: wizyta, krok: krok, szczegol: szczegol || "", sekunda: sekundy(),
      zrodlo: zrodlo, kampania: kampania, urzadzenie: urzadzenie, przegladarka: przegladarka,
    });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(URL_SKRYPTU, new Blob([dane], { type: "text/plain;charset=utf-8" }))) return;
    } catch (e) {}
    try { fetch(URL_SKRYPTU, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: dane }); } catch (e) {}
  }

  var raz = {};
  var wybranyBon = "";
  function wyborBonu(k) {
    if (!/^(300|500|800)$/.test(k) || k === wybranyBon) return;
    wybranyBon = k;
    wyslij("wybór kwoty bonu", k);
  }
  function jedenRaz(krok, szczegol) {
    if (raz[krok]) return;
    raz[krok] = true;
    wyslij(krok, szczegol);
  }

  // 1. Wejście
  wyslij("wejście", q.get("bon") ? "bon z adresu: " + q.get("bon") : "");
  if (q.get("bon")) wyborBonu(q.get("bon"));

  // 2. Czas na stronie (liczony tylko, gdy strona jest widoczna na ekranie)
  var widoczny = 0, ostatni = Date.now();
  var progi = [10, 30, 60];
  setInterval(function () {
    var teraz = Date.now();
    if (document.visibilityState === "visible") widoczny += (teraz - ostatni) / 1000;
    ostatni = teraz;
    while (progi.length && widoczny >= progi[0]) jedenRaz(progi.shift() + " s na stronie");
  }, 1000);

  // 3. Okienko zgody na statystyki (analityka.js) – czy ktoś na nie odpowiada
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t.closest) return;
    if (t.closest(".zgody-tak")) jedenRaz("okienko zgody", "zgoda");
    else if (t.closest(".zgody-nie")) jedenRaz("okienko zgody", "brak zgody");
    var kup = t.closest("[data-kup-bon]");
    if (kup) {
      wyslij("kliknięcie „Kup bon”", kup.getAttribute("data-kup-bon") || "bez kwoty");
      wyborBonu(kup.getAttribute("data-kup-bon") || "");
    }
    var tel = t.closest("[data-kontakt]");
    if (tel) wyslij("kontakt", tel.getAttribute("data-kontakt"));
  }, true);

  // 4. Przewinięcie do formularza
  var maxScroll = 0;
  window.addEventListener("scroll", function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h > 0) maxScroll = Math.max(maxScroll, Math.round((window.pageYOffset / h) * 100));
  }, { passive: true });
  var sekcja = document.getElementById("zamowienie");
  if (sekcja && "IntersectionObserver" in window) {
    new IntersectionObserver(function (w, o) {
      if (w.some(function (x) { return x.isIntersecting; })) { jedenRaz("formularz na ekranie"); o.disconnect(); }
    }, { threshold: 0.15 }).observe(sekcja);
  }

  // 5. Formularz: wybór bonu, start, pola (tylko nazwa pola, nigdy treść), błędy, kliknięcie płatności
  var ostatniePole = "";
  var pola = {};
  f.addEventListener("change", function (e) {
    var n = e.target.name;
    if (n === "bon") wyborBonu(e.target.value);
    else if (n === "dostawa" || n === "dokument") wyslij("zmiana: " + n, e.target.value);
  });
  f.addEventListener("focusin", function (e) {
    var n = e.target.name;
    if (!n || e.target.type === "hidden" || n === "pole_kontrolne_x9") return;
    jedenRaz("start formularza", n);
    ostatniePole = n;
    if (!pola[n] && n !== "bon" && n !== "dostawa" && n !== "dokument") { pola[n] = true; wyslij("pole formularza", n); }
  });
  var blad = f.querySelector(".formularz-blad");
  if (blad && "MutationObserver" in window) {
    new MutationObserver(function () {
      if (!blad.hidden && blad.textContent && blad.textContent.indexOf("PODGLĄD") < 0) wyslij("błąd formularza", blad.textContent.slice(0, 120));
    }).observe(blad, { attributes: true, childList: true, characterData: true, subtree: true });
  }
  f.addEventListener("submit", function () {
    wyslij("kliknięcie „Przejdź do płatności”", f.checkValidity() ? "formularz poprawny" : "brakuje danych");
  }, true);

  // 6. Wyjście: ile czasu, jak daleko przewinięte, na którym polu skończył
  function wyjscie() {
    jedenRaz("wyjście", sekundy() + " s, przewinięte " + maxScroll + "%" + (ostatniePole ? ", ostatnie pole: " + ostatniePole : ""));
  }
  window.addEventListener("pagehide", wyjscie);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") wyjscie(); });
})();
