// Dane firmy – jedno miejsce. Zmiana tutaj zmienia je na całej stronie.
// Źródło: Notion, „Nowa strona internetowa serwisu – materiały i plan”, pkt 3 (stan 23.10.2026).

export const firma = {
  marka: "Warsztat Komprachcice",
  podpis: "serwis rowerowy",
  motto: "Napraw rower zamiast kupować nowy",
  domena: "https://rowerowy.komprachcice.com",
  ulica: "ul. Kościelna 2",
  kod: "46-070",
  miasto: "Komprachcice",
  telefon: "780 640 801",
  telefonLink: "+48780640801",
  whatsapp: "https://wa.me/48780640801",
  telefonStacjonarny: "77 46 46 101",
  telefonStacjonarnyLink: "+48774646101",
  email: "warsztatkomprachcice@gmail.com",
  facebook: "https://facebook.com/RowerowyWarsztat",
  instagram: "https://instagram.com/rowerowy_warsztat_opole",
  allegro: "https://allegro.pl/uzytkownik/Warsztat_K",
  // Oferty bonów na Allegro (te same bony 300/500/800 zł – dla klientów, którzy wolą kupić na Allegro)
  allegroBony: {
    300: "https://allegro.pl/oferta/bon-kwotowy-na-naprawe-roweru-usluga-czesci-i-transport-roweru-19213182374",
    500: "https://allegro.pl/oferta/bon-kwotowy-na-naprawe-roweru-usluga-czesci-i-transport-roweru-19213464566",
    800: "https://allegro.pl/oferta/bon-kwotowy-na-naprawe-roweru-usluga-czesci-i-transport-roweru-19213787570",
  },
  mapa: "https://www.google.com/maps/search/?api=1&query=Warsztat+Komprachcice+Ko%C5%9Bcielna+2+46-070+Komprachcice",
  ocenaGoogle: { srednia: "4,8", liczba: 25 },
  godziny: [
    { dni: "Poniedziałek–piątek", od: "9:00", do: "16:00", schema: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], otw: "09:00", zam: "16:00" },
    { dni: "Sobota", od: "9:00", do: "13:00", schema: ["Saturday"], otw: "09:00", zam: "13:00" },
    { dni: "Niedziela", zamkniete: true },
  ],
  spolka: {
    nazwa: "Warsztat Partner sp. z o.o.",
    adres: "ul. Kościelna 2, 46-070 Komprachcice",
    krs: "0001234168",
    nip: "9910565927",
    regon: "544467863",
    kapital: "5 000 zł",
    rejestr: "Krajowy Rejestr Sądowy prowadzony przez Sąd Rejonowy w Opolu, VIII Wydział Gospodarczy Krajowego Rejestru Sądowego",
  },
  // Płatności (bramka ING Pay – linki do płatności, od grudnia 2026)
  platnosciNaMiejscu: "gotówka, karta płatnicza, BLIK",
  platnosciOnline: "Klient może zapłacić za zamówione towary poprzez zewnętrzny system płatności ING Pay, obsługiwany przez ING Bank Śląski S.A. z siedzibą w Katowicach.",
  // Dostawa bonów (Tomek, 30.11.2026): 300 zł tylko odbiór osobisty; 500 i 800 zł także wysyłka gratis; PDF na życzenie dla każdego.
  dostawaBonu: {
    osobiscie: "Odbiór osobisty w warsztacie – 0 zł (każdy bon)",
    wysylka: "List polecony priorytetowy albo paczkomat InPost – 0 zł (bony 500 zł i 800 zł)",
    pdf: "PDF e-mailem do samodzielnego wydruku – 0 zł (każdy bon, na życzenie)",
  },
  // Linki wielorazowe ING Pay do bonów (panel ING; numeracja w ING: 300B…, 500B…, 800B…).
  linkiIngPay: {
    300: "https://paywall.pay.ing.pl/multipayment/1670aa6d-3a97-4009-9c17-e5712dcb4d33",
    500: "https://paywall.pay.ing.pl/multipayment/3bdc072c-fe57-4468-86e6-fc9c34a912eb",
    800: "https://paywall.pay.ing.pl/multipayment/941ecc8f-2818-4f57-b033-6afa3563dd3f",
  },
  // Adres skryptu Google zapisującego zamówienia bonów (zamowienia/README.md). Pusty = formularz wysyła zamówienie przez WhatsApp/e-mail.
  zamowieniaUrl: "https://script.google.com/macros/s/AKfycbwPmFy6uLJ6OgiM_N2CvLyeO1I9U8mHrmWRKI5tqBcBuGJSTp2cIBLZgtTfRc4XW37Kcw/exec",
  // Termin wysyłki bonu (Tomek, 30.11.2026) – jedno brzmienie na stronie bonu, w FAQ, regulaminie, płatnościach i dostawie, na stronach powrotu.
  // Ten sam tekst jest w mailu z potwierdzeniem: zamowienia/Kod.gs (USTAWIENIA.terminWysylki) – zmieniaj w obu miejscach.
  terminWysylki: "Zamówienia opłacone do 18:00 wysyłamy tego samego dnia.",
  terminPozniej: "Opłacone po 18:00 – następnego dnia.",
  hasloWysylki: "Bon wysyłamy tego samego dnia",
  hasloPdf: "PDF możesz od razu wydrukować albo przesłać mailem.",
  metodyIngPay: "BLIK, szybki przelew internetowy, karta płatnicza, Google Pay, Apple Pay i płatności odroczone",
  obszar: ["Komprachcice", "Opole", "Prószków", "Dąbrowa", "Skorogoszcz", "Domecko", "Dziekaństwo", "Ochodze", "Osiny", "Polska Nowa Wieś", "Wawelno"],
};
