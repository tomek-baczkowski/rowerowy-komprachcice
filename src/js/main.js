(function () {
  // Menu na telefonie
  var btn = document.querySelector(".menu-btn");
  var menu = document.getElementById("menu-mobilne");
  if (btn && menu) {
    btn.addEventListener("click", function () {
      var otwarte = menu.classList.toggle("otwarte");
      btn.setAttribute("aria-expanded", otwarte ? "true" : "false");
      btn.textContent = otwarte ? "Zamknij" : "Menu";
    });
  }

  // Pasek WhatsApp/Zadzwoń na telefonie: chowa się, gdy widać przyciski w pierwszym ekranie
  var pasek = document.querySelector(".pasek-kontakt");
  var pierwsze = document.querySelector(".hero .przyciski, .naglowek-strony .przyciski");
  if (pasek && pierwsze && "IntersectionObserver" in window) {
    new IntersectionObserver(function (w) {
      pasek.classList.toggle("ukryty", w[0].isIntersecting);
    }).observe(pierwsze);
  }

  // Liczenie kliknięć WhatsApp, telefonu i e-maila.
  // Gdy podłączymy analitykę (zadanie „Analityka strony…”), zdarzenia trafią do dataLayer / gtag.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-kontakt]");
    if (!a) return;
    var rodzaj = a.getAttribute("data-kontakt");
    var miejsce = a.getAttribute("data-miejsce") || "";
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "kontakt", rodzaj: rodzaj, miejsce: miejsce, strona: location.pathname });
    if (typeof window.gtag === "function") window.gtag("event", "kontakt_" + rodzaj, { miejsce: miejsce });
  });

  // Mapa Google wczytywana dopiero po kliknięciu (szybkość strony i prywatność)
  var mapa = document.querySelector("[data-mapa]");
  if (mapa) {
    mapa.querySelector("button").addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = mapa.getAttribute("data-mapa");
      f.title = "Mapa dojazdu do Warsztatu Komprachcice";
      f.width = "100%"; f.height = "360"; f.style.border = "0"; f.style.borderRadius = "6px";
      f.setAttribute("loading", "lazy");
      mapa.innerHTML = ""; mapa.appendChild(f);
    });
  }

  // Promocja sezonowa na stronie głównej
  var box = document.getElementById("promocja");
  if (box && window.PROMOCJE) {
    var d = new Date();
    var dzis = ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    var p = null;
    for (var i = 0; i < window.PROMOCJE.length; i++) {
      var x = window.PROMOCJE[i];
      if (dzis >= x.od && dzis <= x.do) { p = x; break; }
    }
    if (p) {
      var esc = function (s) { var t = document.createElement("span"); t.textContent = s; return t.innerHTML; };
      box.querySelector("[data-p=termin]").textContent = p.termin;
      box.querySelector("[data-p=tytul]").textContent = p.tytul;
      box.querySelector("[data-p=tekst]").textContent = p.tekst;
      var l = box.querySelector("[data-p=link]");
      l.href = p.link; l.textContent = p.przycisk;
      var drugi = box.querySelector("[data-p=drugi]");
      if (p.drugi) { drugi.innerHTML = '<a href="' + p.drugi.link + '">' + esc(p.drugi.tekst) + "</a>"; drugi.hidden = false; }
      var img = box.querySelector("img");
      var src = box.querySelector("source");
      if (p.foto && img) {
        img.src = "/img/" + p.foto + "-640.webp";
        img.srcset = "/img/" + p.foto + "-640.webp 640w, /img/" + p.foto + "-1280.webp 1280w";
        if (src) src.remove();
      }
    }
  }
})();

// Źródło wejścia (UTM, np. z reklamy na Facebooku) zapamiętane na czas wizyty – trafia do zamówienia bonu.
(function () {
  try {
    var q = new URLSearchParams(location.search);
    if (q.get("utm_source")) {
      sessionStorage.setItem("zrodlo", ["utm_source", "utm_medium", "utm_campaign"].map(function (k) { return q.get(k) || ""; }).join(" / "));
    } else if (!sessionStorage.getItem("zrodlo")) {
      sessionStorage.setItem("zrodlo", document.referrer ? "z: " + new URL(document.referrer).hostname : "wejście bezpośrednie");
    }
  } catch (e) {}
})();

// Formularz zamówienia bonu.
// Z adresem skryptu (data-endpoint): zapis zamówienia w arkuszu Google + mail, potem przejście do linku ING Pay.
// Bez adresu: składa wiadomość do WhatsApp albo e-maila (tryb zapasowy). Zgody domyślnie niezaznaczone i wymagane.
(function () {
  var f = document.querySelector("form[data-zamowienie]");
  if (!f) return;
  var blad = f.querySelector(".formularz-blad");
  var linki = JSON.parse(f.getAttribute("data-linki") || "{}");
  var endpoint = f.getAttribute("data-endpoint");
  var przycisk = f.querySelector("[data-platnosc-tekst]");
  var kanal = "platnosc";
  var DOSTAWY = { odbior: "odbiór osobisty w warsztacie", list: "list polecony priorytetowy", paczkomat: "paczkomat InPost", pdf: "PDF e-mailem do samodzielnego wydruku" };

  function wartosc(n) { var x = f.querySelector("input[name=" + n + "]:checked"); return x ? x.value : ""; }

  // Bon 300 zł bez wysyłki; pola adresu, paczkomatu i faktury pokazują się tylko, gdy są potrzebne.
  function odswiez() {
    var bon = wartosc("bon");
    var bezWysylki = bon === "300";
    f.querySelectorAll("[data-wysylka] input").forEach(function (i) {
      i.disabled = bezWysylki;
      if (bezWysylki && i.checked) i.checked = false;
      i.closest("label").classList.toggle("wylaczona", bezWysylki);
    });
    var dostawa = wartosc("dostawa");
    var faktura = wartosc("dokument") === "faktura";
    var widoczne = { adres: dostawa === "list", paczkomat: dostawa === "paczkomat", faktura: faktura };
    Object.keys(widoczne).forEach(function (n) {
      var el = f.querySelector("[data-pole=" + n + "]");
      el.hidden = !widoczne[n];
      el.querySelectorAll("input, textarea").forEach(function (i) { i.required = widoczne[n]; });
    });
    f.querySelector("input[name=telefon]").required = dostawa === "paczkomat";
    if (przycisk) przycisk.textContent = bon ? "Przejdź do płatności " + bon + " zł" : "Przejdź do płatności";
  }
  f.addEventListener("change", odswiez);
  odswiez();

  // Przyciski „Kup bon …” przy kartach bonów zaznaczają wartość w formularzu.
  document.querySelectorAll("[data-wybierz-bon]").forEach(function (a) {
    a.addEventListener("click", function () {
      var r = f.querySelector("input[name=bon][value='" + a.getAttribute("data-wybierz-bon") + "']");
      if (r) { r.checked = true; odswiez(); }
    });
  });

  f.querySelectorAll("button[type=submit]").forEach(function (b) {
    b.addEventListener("click", function () { kanal = b.value; });
  });

  function nipPoprawny(n) {
    n = String(n).replace(/\D/g, "");
    if (n.length !== 10) return false;
    var w = [6, 5, 7, 2, 3, 4, 5, 6, 7], suma = 0;
    for (var i = 0; i < 9; i++) suma += w[i] * Number(n[i]);
    return suma % 11 === Number(n[9]);
  }

  function pokazBlad(t, pole) {
    blad.textContent = t; blad.hidden = false;
    if (pole) pole.focus();
  }

  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var nip = f.querySelector("input[name=nip]");
    nip.setCustomValidity(nip.required && nip.value && !nipPoprawny(nip.value) ? "NIP" : "");
    if (!f.checkValidity()) {
      var pierwszy = f.querySelector("input:invalid, textarea:invalid");
      var nazwa = pierwszy && pierwszy.name;
      var komunikat = {
        bon: "Wybierz wartość bonu.", dostawa: "Wybierz dostawę bonu.", adres: "Podaj adres do wysyłki listu.",
        paczkomat: "Podaj kod paczkomatu InPost.", telefon: "Przy paczkomacie podaj numer telefonu.",
        firma: "Podaj nazwę firmy do faktury.", nip: "Podaj poprawny NIP (10 cyfr).", adresFirmy: "Podaj adres firmy do faktury.",
        kupujacy: "Podaj swoje imię i nazwisko.", email: "Podaj poprawny adres e-mail.",
        zgodaRegulamin: "Zaznacz akceptację Regulaminu i Polityki prywatności.", zgodaDane: "Zaznacz zgodę na przetwarzanie danych w celu realizacji zamówienia."
      }[nazwa] || "Uzupełnij wymagane pola.";
      pokazBlad(komunikat, pierwszy);
      return;
    }
    blad.hidden = true;
    var d = {};
    new FormData(f).forEach(function (v, k) { d[k] = typeof v === "string" ? v.trim() : v; });
    d.zgodaRegulamin = true; d.zgodaDane = true;
    d.nip = (d.nip || "").replace(/\D/g, "");
    try { d.zrodlo = sessionStorage.getItem("zrodlo") || ""; } catch (err) { d.zrodlo = ""; }
    var link = linki[d.bon];

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "zamowienie_bonu", kanal: kanal, bon: d.bon });
    if (typeof window.gtag === "function") window.gtag("event", "begin_checkout", { currency: "PLN", value: Number(d.bon), items: [{ item_name: "Bon " + d.bon + " zł", price: Number(d.bon) }] });

    if (kanal === "platnosc" && endpoint) {
      przycisk.disabled = true;
      przycisk.textContent = "Zapisuję zamówienie…";
      var idz = function (nr) {
        try { sessionStorage.setItem("zamowienie-bonu", JSON.stringify({ nr: nr || "", bon: d.bon })); } catch (err) {}
        location.href = link;
      };
      var koniec = setTimeout(function () { idz(""); }, 15000); // skrypt nie odpowiada (pierwsze wywołanie po przerwie bywa wolne) – i tak idziemy do płatności
      fetch(endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(d) })
        .then(function (r) { return r.json(); })
        .then(function (o) {
          clearTimeout(koniec);
          if (o && o.ok) { idz(o.nr); return; }
          przycisk.disabled = false; odswiez();
          pokazBlad((o && o.blad) || "Nie udało się zapisać zamówienia. Spróbuj jeszcze raz albo zadzwoń: 780 640 801.");
        })
        .catch(function () { clearTimeout(koniec); idz(""); });
      return;
    }

    // Tryb zapasowy: WhatsApp / e-mail
    var linie = [
      "Zamówienie bonu podarunkowego",
      "Bon: " + d.bon + " zł",
      "Dla kogo: " + (d.obdarowany || "-"),
      "Dostawa (0 zł): " + DOSTAWY[d.dostawa]
    ];
    if (d.adres) linie.push("Adres do wysyłki: " + d.adres);
    if (d.paczkomat) linie.push("Paczkomat: " + d.paczkomat);
    linie.push(d.dokument === "faktura" ? "Faktura: " + d.firma + ", NIP " + d.nip + ", " + d.adresFirmy : "Dokument: paragon");
    linie.push("Kupujący: " + d.kupujacy + ", " + d.email + (d.telefon ? ", tel. " + d.telefon : ""));
    linie.push("Akceptuję Regulamin i Politykę prywatności oraz zgadzam się na przetwarzanie danych w celu realizacji zamówienia.");
    linie.push("Proszę o link do płatności ING Pay.");
    var tekst = linie.join("\n");
    if (kanal === "email") {
      location.href = "mailto:warsztatkomprachcice@gmail.com?subject=" + encodeURIComponent("Zamówienie bonu " + d.bon + " zł") + "&body=" + encodeURIComponent(tekst);
    } else {
      window.open("https://wa.me/48780640801?text=" + encodeURIComponent(tekst), "_blank", "noopener");
    }
  });
})();

// Strony powrotu z ING Pay: numer zamówienia, zdarzenie zakupu w GA4 (raz), wyróżnienie właściwego przycisku ponownej płatności.
(function () {
  var box = document.querySelector("[data-powrot]");
  if (!box) return;
  var z = null;
  try { z = JSON.parse(sessionStorage.getItem("zamowienie-bonu") || "null"); } catch (e) {}
  if (!z) return;
  var nr = box.querySelector("[data-nr]");
  if (nr && z.nr) { nr.querySelector("b").textContent = z.nr; nr.hidden = false; }
  if (box.getAttribute("data-powrot").indexOf("dziekujemy") > -1) {
    var wyslij = function () {
      if (typeof window.gtag !== "function") return false;
      window.gtag("event", "purchase", { transaction_id: z.nr || ("bon-" + Date.now()), currency: "PLN", value: Number(z.bon), items: [{ item_name: "Bon " + z.bon + " zł", price: Number(z.bon) }] });
      return true;
    };
    // GA4 wczytuje się dopiero po zgodzie – chwilę czekamy; zakup liczony raz na zamówienie.
    var proby = 0, t = setInterval(function () {
      if (wyslij() || ++proby > 20) { clearInterval(t); try { sessionStorage.removeItem("zamowienie-bonu"); } catch (e) {} }
    }, 500);
  } else {
    box.querySelectorAll("[data-ponow]").forEach(function (a) {
      if (a.getAttribute("data-ponow") !== z.bon) a.classList.replace("btn--wa", "btn--tel");
    });
  }
})();
