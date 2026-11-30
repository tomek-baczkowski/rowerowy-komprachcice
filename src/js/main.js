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

// Formularz zamówienia bonu: bez wysyłki na serwer – składa wiadomość do WhatsApp albo e-maila.
// Pola zgód są domyślnie niezaznaczone i wymagane.
(function () {
  var f = document.querySelector("form[data-zamowienie]");
  if (!f) return;
  var blad = f.querySelector(".formularz-blad");
  var kanal = "whatsapp";

  // Bon 300 zł tylko z odbiorem osobistym lub w PDF; wysyłka (list, paczkomat) dla 500 i 800 zł.
  // Wybrana wysyłka pokazuje i wymaga pola adresu albo kodu paczkomatu (+ telefonu przy paczkomacie).
  function odswiez() {
    var bon = f.querySelector("input[name=bon]:checked");
    var bezWysylki = bon && bon.value === "300 zł";
    f.querySelectorAll("[data-wysylka] input").forEach(function (i) {
      i.disabled = bezWysylki;
      if (bezWysylki && i.checked) i.checked = false;
      i.closest("label").classList.toggle("wylaczona", bezWysylki);
    });
    var odbior = f.querySelector("input[name=odbior]:checked");
    var pole = odbior && odbior.getAttribute("data-adres");
    ["adres", "paczkomat"].forEach(function (n) {
      var l = f.querySelector("[data-pole=" + n + "]");
      l.hidden = pole !== n;
      l.querySelector("input").required = pole === n;
    });
    f.querySelector("input[name=telefon]").required = pole === "paczkomat";
  }
  f.addEventListener("change", odswiez);
  odswiez();
  f.querySelectorAll("button[type=submit]").forEach(function (b) {
    b.addEventListener("click", function () { kanal = b.value; });
  });
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!f.checkValidity()) {
      var pierwszy = f.querySelector("input:invalid");
      var nazwa = pierwszy && pierwszy.name;
      var komunikat = {
        bon: "Wybierz wartość bonu.", odbior: "Wybierz sposób odbioru bonu.", ile: "Podaj liczbę bonów (1–20).",
        nazwisko: "Podaj imię i nazwisko.", email: "Podaj poprawny adres e-mail.",
        adres: "Podaj adres do wysyłki listu.", paczkomat: "Podaj kod paczkomatu InPost.", telefon: "Przy paczkomacie podaj numer telefonu.",
        regulamin: "Zaznacz akceptację Regulaminu i Polityki prywatności.", dane: "Zaznacz zgodę na przetwarzanie danych w celu realizacji zamówienia."
      }[nazwa] || "Uzupełnij wymagane pola.";
      blad.textContent = komunikat; blad.hidden = false;
      if (pierwszy) pierwszy.focus();
      return;
    }
    blad.hidden = true;
    var d = new FormData(f);
    var linie = [
      "Zamówienie bonu podarunkowego",
      "Bon: " + d.get("bon") + " × " + d.get("ile"),
      "Dostawa (0 zł): " + d.get("odbior"),
      "Imię i nazwisko: " + d.get("nazwisko"),
      "E-mail: " + d.get("email")
    ];
    if (d.get("adres")) linie.push("Adres do wysyłki: " + d.get("adres"));
    if (d.get("paczkomat")) linie.push("Paczkomat: " + d.get("paczkomat"));
    if (d.get("telefon")) linie.push("Telefon: " + d.get("telefon"));
    if (d.get("faktura")) linie.push("Faktura: " + d.get("faktura"));
    linie.push("Akceptuję Regulamin i Politykę prywatności oraz zgadzam się na przetwarzanie danych w celu realizacji zamówienia.");
    linie.push("Proszę o link do płatności ING Pay.");
    var tekst = linie.join("\n");
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "zamowienie_bonu", kanal: kanal, bon: d.get("bon") });
    if (typeof window.gtag === "function") window.gtag("event", "zamowienie_bonu", { kanal: kanal, bon: d.get("bon") });
    if (kanal === "email") {
      location.href = "mailto:warsztatkomprachcice@gmail.com?subject=" + encodeURIComponent("Zamówienie bonu " + d.get("bon")) + "&body=" + encodeURIComponent(tekst);
    } else {
      window.open("https://wa.me/48780640801?text=" + encodeURIComponent(tekst), "_blank", "noopener");
    }
  });
})();
