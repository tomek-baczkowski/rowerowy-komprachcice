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
