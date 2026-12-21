/**
 * Zamówienia bonów – Warsztat Komprachcice
 * Google Apps Script podpięty pod arkusz „Zamówienia bonów” na koncie warsztatkomprachcice@gmail.com.
 *
 * Co robi po kliknięciu „Przejdź do płatności” na stronie bonu:
 *  1. zapisuje zamówienie w arkuszu (karta „Zamówienia”) z numerem BON-0001, BON-0002…
 *  2. wysyła klientowi potwierdzenie zamówienia z linkiem do płatności (gdyby płatność się nie udała),
 *  3. wysyła powiadomienie do warsztatu,
 *  4. odsyła stronie numer zamówienia; strona przekierowuje klienta do płatności ING Pay.
 *
 * Wdrożenie: zamowienia/README.md. Po każdej zmianie kodu: Wdróż → Zarządzaj wdrożeniami → edytuj → Nowa wersja.
 */

const USTAWIENIA = {
  powiadomienia: 'warsztatkomprachcice@gmail.com', // kto dostaje powiadomienie o nowym zamówieniu
  nadawca: 'Warsztat Komprachcice',
  telefon: '780 640 801',
  strona: 'https://rowerowy.komprachcice.com',
  karta: 'Zamówienia',
  // Termin wysyłki – to samo brzmienie co na stronie (dane/firma.mjs: terminWysylki, terminPozniej).
  terminWysylki: 'Zamówienia opłacone do 18:00 wysyłamy tego samego dnia, opłacone po 18:00 – następnego dnia.',
  linkiIng: {
    '300': 'https://paywall.pay.ing.pl/multipayment/1670aa6d-3a97-4009-9c17-e5712dcb4d33',
    '500': 'https://paywall.pay.ing.pl/multipayment/3bdc072c-fe57-4468-86e6-fc9c34a912eb',
    '800': 'https://paywall.pay.ing.pl/multipayment/941ecc8f-2818-4f57-b033-6afa3563dd3f',
  },
};

const KOLUMNY = [
  'Data', 'Nr zamówienia', 'Status', 'Bon (zł)', 'Dla kogo', 'Dostawa', 'Adres wysyłki', 'Paczkomat',
  'Dokument', 'Firma', 'NIP', 'Adres firmy', 'Kupujący', 'E-mail', 'Telefon', 'Zgody', 'Źródło wejścia', 'Uwagi',
  // Od 30.11.2026: parametry reklamy z adresu strony (osobne kolumny S–W, dopisywane na końcu, żeby nie przesunąć starych).
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid',
];
const POLA_UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid'];

const DOSTAWY = {
  odbior: 'odbiór osobisty w warsztacie',
  pdf: 'PDF e-mailem do samodzielnego wydruku',
  list: 'list polecony priorytetowy',
  paczkomat: 'paczkomat InPost',
};

function doPost(e) {
  if (!e || !e.postData) {
    console.log('doPost działa tylko dla formularza na stronie. Do testu wybierz na górze funkcję „testZamowienie” i kliknij Uruchom.');
    return odpowiedz({ ok: false, blad: 'Brak danych.' });
  }
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    // Anonimowy licznik ścieżki ze strony bonu (src/js/sciezka.js) – osobna karta, bez maili.
    if (d.typ === 'sciezka') return zapiszKrok(d);
    // Anonimowy licznik ruchu na całej stronie (src/js/ruch.js) – osobna karta, bez maili.
    if (d.typ === 'ruch') return zapiszRuch(d);
    // Ukryte pole-pułapka: zwykły klient go nie widzi. Zamówienia nie odrzucamy (autouzupełnianie przeglądarki
    // mogłoby je wypełnić), tylko oznaczamy w kolumnie „Uwagi” i nie wysyłamy maila do „klienta”.
    const podejrzane = Boolean(d.pole_kontrolne_x9 || d.firma_www);
    const blad = sprawdz(d);
    if (blad) return odpowiedz({ ok: false, blad: blad });
    if (zaCzesto(d.email)) return odpowiedz({ ok: false, blad: 'Za dużo zamówień z tego adresu w krótkim czasie. Zadzwoń: ' + USTAWIENIA.telefon });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    let nr;
    try {
      const arkusz = karta();
      nr = 'BON-' + String(arkusz.getLastRow()).padStart(4, '0'); // wiersz 1 to nagłówki
      arkusz.appendRow([
        new Date(), nr, 'czeka na płatność', Number(d.bon), d.obdarowany, DOSTAWY[d.dostawa], d.adres, d.paczkomat,
        d.dokument === 'faktura' ? 'faktura' : 'paragon', d.firma, d.nip, d.adresFirmy, d.kupujacy, d.email, d.telefon,
        'Regulamin i polityka prywatności: tak; przetwarzanie danych: tak (' + new Date().toISOString() + ')',
        d.zrodlo, podejrzane ? 'PODEJRZANE: wypełnione pole-pułapka (bot?) – sprawdź przed realizacją' : '',
      ].concat(POLA_UTM.map(function (k) { return d[k]; })).map(bezpieczne));
    } finally {
      lock.releaseLock();
    }

    if (!podejrzane) try { mailDoKlienta(nr, d); } catch (err) { console.error('Mail do klienta: ' + err); }
    try { mailDoWarsztatu(nr, d); } catch (err) { console.error('Mail do warsztatu: ' + err); }
    return odpowiedz({ ok: true, nr: nr });
  } catch (err) {
    console.error(err);
    return odpowiedz({ ok: false, blad: 'Błąd zapisu zamówienia.' });
  }
}

// Strona testowa: otwarcie adresu /exec w przeglądarce pokazuje, że skrypt działa.
function doGet() {
  return ContentService.createTextOutput('Zamówienia bonów – skrypt działa.');
}

function sprawdz(d) {
  if (!USTAWIENIA.linkiIng[String(d.bon)]) return 'Wybierz wartość bonu.';
  if (!DOSTAWY[d.dostawa]) return 'Wybierz dostawę.';
  if (String(d.bon) === '300' && (d.dostawa === 'list' || d.dostawa === 'paczkomat')) return 'Bon 300 zł odbierasz osobiście albo w PDF.';
  if (!d.kupujacy || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) return 'Podaj imię, nazwisko i e-mail.';
  if (d.dostawa === 'list' && !d.adres) return 'Podaj adres do wysyłki.';
  if (d.dostawa === 'paczkomat' && (!d.paczkomat || !d.telefon)) return 'Podaj kod paczkomatu i telefon.';
  if (d.dokument === 'faktura' && (!d.firma || !/^\d{10}$/.test(String(d.nip || '').replace(/\D/g, '')) || !d.adresFirmy)) return 'Podaj dane do faktury.';
  if (!d.zgodaRegulamin || !d.zgodaDane) return 'Zaznacz wymagane zgody.';
  return '';
}

function zaCzesto(email) {
  const c = CacheService.getScriptCache();
  const k = 'z_' + String(email).toLowerCase();
  const ile = Number(c.get(k) || 0);
  c.put(k, String(ile + 1), 600);
  return ile >= 5; // więcej niż 5 zamówień z jednego adresu w 10 minut
}

function karta() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(USTAWIENIA.karta);
  if (!sh) {
    sh = ss.insertSheet(USTAWIENIA.karta);
    sh.appendRow(KOLUMNY);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, KOLUMNY.length).setFontWeight('bold');
    sh.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList(['czeka na płatność', 'opłacone', 'wysłane / wydane', 'anulowane'], true).build());
  }
  // Arkusz założony przed dodaniem nowych kolumn: dopisz brakujące nagłówki na końcu wiersza 1.
  if (sh.getLastColumn() < KOLUMNY.length) {
    const od = sh.getLastColumn() + 1;
    sh.getRange(1, od, 1, KOLUMNY.length - od + 1).setValues([KOLUMNY.slice(od - 1)]).setFontWeight('bold');
  }
  return sh;
}

// Arkusz nie może wziąć tekstu klienta za formułę.
function bezpieczne(v) {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') return v;
  const t = v.trim().slice(0, 500);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function podsumowanie(d) {
  const w = [
    ['Bon', d.bon + ' zł'],
    ['Dla kogo', d.obdarowany || '—'],
    ['Dostawa', DOSTAWY[d.dostawa] + ' (0 zł)'],
  ];
  if (d.dostawa === 'list') w.push(['Adres', d.adres]);
  if (d.dostawa === 'paczkomat') w.push(['Paczkomat', d.paczkomat]);
  w.push(['Dokument', d.dokument === 'faktura' ? 'faktura: ' + d.firma + ', NIP ' + d.nip + ', ' + d.adresFirmy : 'paragon']);
  return w;
}

function mailDoKlienta(nr, d) {
  const link = USTAWIENIA.linkiIng[String(d.bon)];
  const kiedy = USTAWIENIA.terminWysylki + (d.dostawa === 'odbior'
    ? ' W tym terminie przygotujemy bon do odbioru w warsztacie (pon.–pt. 9–16, sob. 9–13) – zadzwonimy albo napiszemy.'
    : d.dostawa === 'pdf' ? ' PDF możesz od razu wydrukować albo przesłać mailem.' : '');
  const tabela = podsumowanie(d).map(function (r) { return '<tr><td style="padding:4px 12px 4px 0;color:#666">' + esc(r[0]) + '</td><td style="padding:4px 0"><b>' + esc(r[1]) + '</b></td></tr>'; }).join('');
  const html =
    '<p>Dzień dobry,</p>' +
    '<p>dziękujemy za zamówienie <b>' + nr + '</b> – bonu na naprawę roweru.</p>' +
    '<table style="border-collapse:collapse">' + tabela + '</table>' +
    '<p>' + kiedy + '</p>' +
    '<p><b>Płatność się nie udała albo przerwałeś ją?</b> Zapłać tutaj (podaj ten sam e-mail):<br>' +
    '<a href="' + link + '">Zapłać ' + d.bon + ' zł przez ING Pay</a></p>' +
    '<p>Jeśli już zapłaciłeś, nic więcej nie musisz robić.</p>' +
    '<p>Pytania? Zadzwoń albo napisz na WhatsApp: ' + USTAWIENIA.telefon + '.</p>' +
    '<p>Warsztat Komprachcice – serwis rowerowy<br>ul. Kościelna 2, 46-070 Komprachcice<br>' +
    '<a href="' + USTAWIENIA.strona + '/regulamin/">Regulamin</a> · <a href="' + USTAWIENIA.strona + '/prywatnosc/">Polityka prywatności</a></p>';
  const tekst = html.replace(/<a href="([^"]+)">([^<]+)<\/a>/g, '$2: $1').replace(/<br>/g, '\n').replace(/<\/(p|tr)>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ');
  MailApp.sendEmail({
    to: d.email,
    subject: 'Zamówienie ' + nr + ' – bon na naprawę roweru ' + d.bon + ' zł',
    htmlBody: html, body: tekst, name: USTAWIENIA.nadawca,
    replyTo: USTAWIENIA.powiadomienia,
  });
}

function mailDoWarsztatu(nr, d) {
  const linie = podsumowanie(d).map(function (r) { return r[0] + ': ' + r[1]; });
  linie.push('Kupujący: ' + d.kupujacy + ', ' + d.email + (d.telefon ? ', tel. ' + d.telefon : ''));
  if (d.zrodlo) linie.push('Źródło: ' + d.zrodlo);
  const utm = POLA_UTM.filter(function (k) { return k !== 'fbclid' && d[k]; }).map(function (k) { return k + '=' + d[k]; });
  if (utm.length) linie.push('Reklama: ' + utm.join(', '));
  linie.push('', 'Sprawdź wpłatę w panelu ING Pay (ten sam e-mail, kwota ' + d.bon + ' zł) i zmień status w arkuszu:',
    SpreadsheetApp.getActiveSpreadsheet().getUrl());
  MailApp.sendEmail({
    to: USTAWIENIA.powiadomienia,
    subject: 'Nowe zamówienie ' + nr + ': bon ' + d.bon + ' zł, ' + DOSTAWY[d.dostawa],
    body: linie.join('\n'), name: 'Strona – zamówienia bonów', replyTo: d.email,
  });
}

function odpowiedz(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Licznik ścieżki bonu (od 06.12.2026) ----------
// Strona bonu wysyła anonimowe kroki wizyty: losowy numer wizyty (żyje tylko w otwartej karcie), nazwa kroku,
// sekunda wizyty, źródło z linku (utm), rodzaj urządzenia. Bez treści pól, bez IP, bez cookies.
const KARTA_SCIEZKI = 'Ścieżka bonu';
const KARTA_PODSUMOWANIA = 'Ścieżka – podsumowanie';
const KOLUMNY_SCIEZKI = ['Data', 'Wizyta', 'Krok', 'Szczegóły', 'Sekunda wizyty', 'Źródło', 'Kampania', 'Urządzenie', 'Przeglądarka'];
// Kolejność kroków w podsumowaniu (tyle samo nazw co w src/js/sciezka.js).
const KROKI = [
  'wejście', '10 s na stronie', '30 s na stronie', '60 s na stronie', 'okienko zgody', 'formularz na ekranie',
  'kliknięcie „Kup bon”', 'wybór kwoty bonu', 'start formularza', 'kliknięcie „Przejdź do płatności”',
];
const KROKI_INNE = ['zmiana: dostawa', 'zmiana: dokument', 'pole formularza', 'błąd formularza', 'kontakt', 'wyjście'];

function zapiszKrok(d) {
  const krok = String(d.krok || '');
  if (KROKI.indexOf(krok) < 0 && KROKI_INNE.indexOf(krok) < 0) return odpowiedz({ ok: false });
  const wizyta = String(d.wizyta || '').replace(/[^a-z0-9]/gi, '').slice(0, 12);
  if (!wizyta) return odpowiedz({ ok: false });
  // Bezpiecznik: najwyżej 80 kroków na wizytę.
  const c = CacheService.getScriptCache();
  const ile = Number(c.get('s_' + wizyta) || 0);
  if (ile >= 80) return odpowiedz({ ok: false });
  c.put('s_' + wizyta, String(ile + 1), 21600);

  const wiersz = [
    new Date(), wizyta, krok, d.szczegol, Number(d.sekunda) || 0, d.zrodlo, d.kampania, d.urzadzenie, d.przegladarka,
  ].map(function (v) { return bezpieczne(typeof v === 'string' ? v.slice(0, 150) : v); });
  // Kroki z jednej wizyty przychodzą czasem w tej samej chwili – zapis po kolei, żeby się nie nadpisały.
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return odpowiedz({ ok: false });
  try {
    kartaSciezki().appendRow(wiersz);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return odpowiedz({ ok: true });
}

function kartaSciezki() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(KARTA_SCIEZKI);
  if (!sh) {
    sh = ss.insertSheet(KARTA_SCIEZKI);
    sh.appendRow(KOLUMNY_SCIEZKI);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, KOLUMNY_SCIEZKI.length).setFontWeight('bold');
    podsumowanieSciezki();
  }
  return sh;
}

// Karta z lejkiem: ile różnych wizyt doszło do każdego kroku – razem i tylko z reklamy na Facebooku.
// Separator argumentów zależy od ustawień regionalnych arkusza (polski: średnik), dlatego dobieramy go tutaj.
function podsumowanieSciezki() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(KARTA_PODSUMOWANIA);
  if (sh) return sh;
  sh = ss.insertSheet(KARTA_PODSUMOWANIA);
  const kropka = ['en', 'ja', 'zh', 'ko', 'th', 'he', 'hi'].indexOf(String(ss.getSpreadsheetLocale()).slice(0, 2)) > -1;
  const s = kropka ? ', ' : '; ';
  const z = "'" + KARTA_SCIEZKI + "'!";
  const wiersze = [['Krok', 'Wizyty – wszystkie', '% wejść', 'Wizyty – reklama Facebook', '% wejść z reklamy']];
  KROKI.forEach(function (k, i) {
    const r = i + 2;
    wiersze.push([
      k,
      '=IFERROR(ROWS(UNIQUE(FILTER(' + z + 'B2:B' + s + z + 'C2:C=A' + r + ')))' + s + '0)',
      '=IF($B$2=0' + s + '""' + s + 'B' + r + '/$B$2)',
      '=IFERROR(ROWS(UNIQUE(FILTER(' + z + 'B2:B' + s + z + 'C2:C=A' + r + s + z + 'F2:F="facebook / paid_social")))' + s + '0)',
      '=IF($D$2=0' + s + '""' + s + 'D' + r + '/$D$2)',
    ]);
  });
  sh.getRange(1, 1, wiersze.length, 5).setValues(wiersze);
  sh.getRange(1, 1, 1, 5).setFontWeight('bold');
  sh.getRange(2, 3, KROKI.length, 1).setNumberFormat('0%');
  sh.getRange(2, 5, KROKI.length, 1).setNumberFormat('0%');
  sh.getRange(KROKI.length + 3, 1).setValue('Zamówienia zapisane w arkuszu: karta „Zamówienia”. Szczegóły każdej wizyty (pola, błędy, czas wyjścia): karta „Ścieżka bonu”, filtr po kolumnie Wizyta.');
  sh.setColumnWidth(1, 260);
  sh.setColumnWidths(2, 4, 170);
  return sh;
}

// Z edytora: odtwarza kartę podsumowania (np. po zmianie listy kroków).
function odtworzPodsumowanieSciezki() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const stara = ss.getSheetByName(KARTA_PODSUMOWANIA);
  if (stara) ss.deleteSheet(stara);
  podsumowanieSciezki();
}

// Z edytora: usuwa z karty „Ścieżka bonu” wiersze testowe (źródło zaczyna się od „test”).
function usunTestySciezki() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(KARTA_SCIEZKI);
  if (!sh || sh.getLastRow() < 2) return;
  const zrodla = sh.getRange(2, 6, sh.getLastRow() - 1, 1).getValues();
  for (let i = zrodla.length - 1; i >= 0; i--) {
    if (/^test/i.test(String(zrodla[i][0]))) sh.deleteRow(i + 2);
  }
}

// Test z edytora: wybierz „testSciezka” i kliknij Uruchom. Doda kartę „Ścieżka bonu”, podsumowanie i jeden wiersz testowy.
function testSciezka() {
  const wynik = doPost({ postData: { contents: JSON.stringify({
    typ: 'sciezka', wizyta: 'test0001', krok: 'wejście', szczegol: 'test z edytora', sekunda: 0,
    zrodlo: 'test', kampania: '', urzadzenie: 'komputer', przegladarka: 'zwykła',
  }) } });
  console.log(wynik.getContent());
}

// ---------- Licznik ruchu na całej stronie (od 21.12.2026) ----------
// Każda podstrona wysyła anonimowo: wejście (skąd), kliknięcia kontaktu (WhatsApp, telefon, e-mail, trasa) i wyjście
// (czas, przewinięcie). Losowy numer odsłony żyje tylko w otwartej stronie. Bez IP, bez cookies, bez łączenia w osobę.
const KARTA_RUCHU = 'Ruch na stronie';
const KARTA_RUCHU_PODSUMOWANIE = 'Ruch – podsumowanie';
const KOLUMNY_RUCHU = ['Data', 'Odsłona', 'Krok', 'Strona', 'Szczegóły', 'Sekunda', 'Źródło', 'Kampania', 'Urządzenie', 'Przeglądarka'];
const KROKI_RUCHU = ['wejście', 'kontakt', 'wyjście'];

function zapiszRuch(d) {
  const krok = String(d.krok || '');
  if (KROKI_RUCHU.indexOf(krok) < 0) return odpowiedz({ ok: false });
  const odslona = String(d.odslona || '').replace(/[^a-z0-9]/gi, '').slice(0, 12);
  const strona = String(d.strona || '');
  if (!odslona || strona.charAt(0) !== '/') return odpowiedz({ ok: false });
  // Bezpiecznik: najwyżej 30 kroków na odsłonę.
  const c = CacheService.getScriptCache();
  const ile = Number(c.get('r_' + odslona) || 0);
  if (ile >= 30) return odpowiedz({ ok: false });
  c.put('r_' + odslona, String(ile + 1), 21600);

  const wiersz = [
    new Date(), odslona, krok, strona.slice(0, 150), d.szczegol, Number(d.sekunda) || 0, d.zrodlo, d.kampania, d.urzadzenie, d.przegladarka,
  ].map(function (v) { return bezpieczne(typeof v === 'string' ? v.slice(0, 150) : v); });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return odpowiedz({ ok: false });
  try {
    kartaRuchu().appendRow(wiersz);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return odpowiedz({ ok: true });
}

function kartaRuchu() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(KARTA_RUCHU);
  if (!sh) {
    sh = ss.insertSheet(KARTA_RUCHU);
    sh.appendRow(KOLUMNY_RUCHU);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, KOLUMNY_RUCHU.length).setFontWeight('bold');
    podsumowanieRuchu();
  }
  return sh;
}

// Karta z zestawieniami: wejścia na podstrony, źródła wejść, kontakty i wejścia dzień po dniu.
// Liczy z całej karty „Ruch na stronie”; okres można zawęzić filtrem po dacie w samej karcie danych.
function podsumowanieRuchu() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(KARTA_RUCHU_PODSUMOWANIE);
  if (sh) return sh;
  sh = ss.insertSheet(KARTA_RUCHU_PODSUMOWANIE);
  const kropka = ['en', 'ja', 'zh', 'ko', 'th', 'he', 'hi'].indexOf(String(ss.getSpreadsheetLocale()).slice(0, 2)) > -1;
  const s = kropka ? ', ' : '; ';
  const z = "'" + KARTA_RUCHU + "'!A:J";
  function query(q) { return '=IFERROR(QUERY(' + z + s + '"' + q + '"' + s + '1)' + s + '"brak danych")'; }
  const bloki = [
    ['Wejścia na podstrony', query("select D, count(B) where C = 'wejście' group by D order by count(B) desc label D 'Strona', count(B) 'Wejścia'")],
    ['Skąd przychodzą (wejścia)', query("select G, count(B) where C = 'wejście' group by G order by count(B) desc label G 'Źródło', count(B) 'Wejścia'")],
    ['Kontakt: co kliknięto', query("select E, count(B) where C = 'kontakt' group by E order by count(B) desc label E 'Rodzaj (miejsce)', count(B) 'Kliknięcia'")],
    ['Kontakt: z której podstrony', query("select D, count(B) where C = 'kontakt' group by D order by count(B) desc label D 'Strona', count(B) 'Kliknięcia'")],
    ['Wejścia dzień po dniu', query("select toDate(A), count(B) where C = 'wejście' group by toDate(A) order by toDate(A) desc label toDate(A) 'Dzień', count(B) 'Wejścia'")],
  ];
  // Bloki obok siebie: kolumny A, D, G, J, M.
  bloki.forEach(function (b, i) {
    const kol = 1 + i * 3;
    sh.getRange(1, kol).setValue(b[0]).setFontWeight('bold');
    sh.getRange(2, kol).setFormula(b[1]);
    sh.setColumnWidth(kol, 230);
    sh.setColumnWidth(kol + 1, 90);
    sh.setColumnWidth(kol + 2, 30);
  });
  sh.getRange(2, 13, 400, 1).setNumberFormat('yyyy-mm-dd');
  sh.setFrozenRows(1);
  return sh;
}

// Z edytora: odtwarza kartę podsumowania ruchu (np. po zmianie zestawień).
function odtworzPodsumowanieRuchu() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const stara = ss.getSheetByName(KARTA_RUCHU_PODSUMOWANIE);
  if (stara) ss.deleteSheet(stara);
  podsumowanieRuchu();
}

// Z edytora: usuwa z karty „Ruch na stronie” wiersze testowe (źródło zaczyna się od „test”).
function usunTestyRuchu() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(KARTA_RUCHU);
  if (!sh || sh.getLastRow() < 2) return;
  const zrodla = sh.getRange(2, 7, sh.getLastRow() - 1, 1).getValues();
  for (let i = zrodla.length - 1; i >= 0; i--) {
    if (/^test/i.test(String(zrodla[i][0]))) sh.deleteRow(i + 2);
  }
}

// Usuwa z kart „Ruch na stronie” i „Ścieżka bonu” wiersze starsze niż 14 miesięcy (tyle obiecuje polityka prywatności).
// Uruchamiaj raz w miesiącu: w edytorze Apps Script → Wyzwalacze → Dodaj wyzwalacz → usunStareLiczniki → czasowy → miesięczny.
function usunStareLiczniki() {
  const granica = new Date();
  granica.setMonth(granica.getMonth() - 14);
  [KARTA_RUCHU, KARTA_SCIEZKI].forEach(function (nazwa) {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nazwa);
    if (!sh || sh.getLastRow() < 2) return;
    const daty = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    let ile = 0; // wiersze dopisywane są po kolei, więc najstarsze są na górze
    while (ile < daty.length && daty[ile][0] instanceof Date && daty[ile][0] < granica) ile++;
    if (ile > 0) sh.deleteRows(2, ile);
  });
}

// Test z edytora: wybierz „testRuch” i kliknij Uruchom. Doda karty „Ruch na stronie”, podsumowanie i jeden wiersz testowy.
function testRuch() {
  const wynik = doPost({ postData: { contents: JSON.stringify({
    typ: 'ruch', odslona: 'test0001', krok: 'wejście', strona: '/', szczegol: 'test z edytora', sekunda: 0,
    zrodlo: 'test', kampania: '', urzadzenie: 'komputer', przegladarka: 'zwykła',
  }) } });
  console.log(wynik.getContent());
}

// Test z edytora: wybierz „testZamowienie” i kliknij Uruchom. Doda wiersz i wyśle oba maile na adres warsztatu.
function testZamowienie() {
  if (!SpreadsheetApp.getActiveSpreadsheet()) {
    throw new Error('Skrypt nie jest podpięty pod arkusz. Otwórz arkusz „Zamówienia bonów” i wejdź w Rozszerzenia → Apps Script, a kod wklej tam.');
  }
  const wynik = doPost({ postData: { contents: JSON.stringify({
    bon: '500', obdarowany: 'Test', dostawa: 'paczkomat', paczkomat: 'OPO01M', telefon: '600000000',
    dokument: 'paragon', kupujacy: 'Test Testowy', email: USTAWIENIA.powiadomienia,
    zgodaRegulamin: true, zgodaDane: true, zrodlo: 'test',
    utm_source: 'facebook', utm_medium: 'paid', utm_campaign: 'test', utm_content: 'test', fbclid: 'test',
  }) } });
  console.log(wynik.getContent());
}
