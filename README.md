# rowerowy.komprachcice.com – strona serwisu rowerowego Warsztat Komprachcice

Strona statyczna: czysty HTML, CSS i JavaScript. Bez WordPressa i bez bazy danych.
Brief i wszystkie ustalenia: Notion → Warsztat Partner → Notatki i analizy → „Nowa strona internetowa serwisu – materiały i plan”.

## Jak to jest zbudowane

| Folder / plik | Co tam jest |
|---|---|
| `dane/firma.mjs` | adres, telefony, godziny, dane spółki – **jedno miejsce**, zmiana tu zmienia całą stronę |
| `dane/cennik.mjs` | cennik (kopia bazy Notion „Cennik Napraw”, ceny brutto) |
| `strony/glowna.mjs` | strona główna |
| `strony/uslugi.mjs` | usługi, landingi pod wizytówkę Google, cennik |
| `strony/informacje.mjs` | bon, kontakt, o nas, części, rowery używane, pytania, prywatność |
| `strony/poradniki.mjs` | poradniki „problem → rozwiązanie” i lista poradników |
| `strony/naprawy.mjs` | szablon wpisów „Z warsztatu” agenta Janek (dane w `dane/naprawy/*.json`) |
| `lib/layout.mjs` | wspólny nagłówek, stopka, menu, dane strukturalne schema.org |
| `src/css/style.css` | wygląd |
| `src/js/promocje.js` | promocje sezonowe – wpisz daty raz, strona sama pokaże właściwą |
| `src/js/main.js` | menu na telefonie, mapa po kliknięciu, liczenie kliknięć WhatsApp/telefon/e-mail |
| `src/img/` | zdjęcia w formacie WebP (640 i 1280 px) |
| `src/video/` | film „najazd z kosmosu” (720 i 1080 px, bez dźwięku) – na stronie głównej (Dojazd i godziny) i w Kontakcie; wstawia go `filmDojazd()` z `lib/layout.mjs`, odtwarzanie w `src/js/main.js` |
| `build.mjs` | skleja wszystko w gotowe pliki w `dist/` + mapa witryny, robots.txt, llms.txt |

## Jak zbudować

```
node build.mjs
```

Gotowa strona jest w folderze `dist/` – to ten folder wgrywa się na hosting.
Podgląd na komputerze: `npm run podglad` i otwórz http://localhost:8080.

## Typowe zmiany

- **Cena:** `dane/cennik.mjs` (i baza Notion) + ceny w tekstach landingów w `strony/uslugi.mjs`.
- **Godziny, telefon:** `dane/firma.mjs`. Pamiętaj, żeby to samo było w wizytówce Google i na Facebooku.
- **Promocja:** `src/js/promocje.js`.

## Agent Janek – wpisy o naprawach z Telegrama

Szymon wrzuca do grupy na Telegramie zdjęcia i opis naprawy, pisze „gotowe”, a Janek publikuje z tego poradnik
w `/poradniki/<adres>/` i odsyła link. Pełny opis: `agent/SPECYFIKACJA.md`.

| Plik | Co tam jest |
|---|---|
| `.github/workflows/naprawy.yml` | przebieg co 2 godziny: Telegram → Notion → Claude → kontrola → publikacja → wiadomości |
| `agent/PROMPT.md` | **polecenie dla Claude – tu zmieniasz, jak Janek pisze** |
| `agent/FORMAT-WPISU.md` | format pliku wpisu (część techniczna, zmiana wymaga zmiany szablonu) |
| `agent/telegram.mjs`, `notion.mjs`, `publikuj.mjs`, `powiadom.mjs`, `blad.mjs` | kroki przebiegu (bez AI) |
| `dane/naprawy/*.json`, `src/img/naprawy/` | wpisy Janka i ich zdjęcia |
| gałąź `bot-skrzynka` | materiały czekające na „gotowe” (nie scalać z main) |

- **Uruchomienie ręczne:** GitHub → Actions → „Janek – wpisy o naprawach” → Run workflow.
- **Zmiana polecenia:** edytuj `agent/PROMPT.md` w main; działa od następnego uruchomienia.
- **Przełączenie na klucz API:** w `naprawy.yml` zamień linię `claude_code_oauth_token: …` na `anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}` i dodaj ten sekret.
- **Wygasł token Claude** (Janek pisze o tym w grupie): `claude setup-token` na komputerze, nowy token do sekretu `CLAUDE_CODE_OAUTH_TOKEN`.
- **Test bez Telegrama i Claude:** `npm ci --prefix agent && npm test --prefix agent`.
- **Ceny** Janek bierze z `dane/cennik.mjs` – zmiana ceny tam zmienia też wszystkie wpisy Janka.

### Pierwsze uruchomienie (raz)

1. BotFather: `/setprivacy` → wybierz bota → **Disable** (inaczej bot w grupie nie widzi zwykłych wiadomości ani zdjęć). Potem dodaj bota do grupy.
2. Sekrety (Settings → Secrets and variables → Actions): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (identyfikator grupy, zaczyna się od `-100`), `TELEGRAM_ALLOWED_USERS` (identyfikatory kont Tomka i Szymona, po przecinku), `GEMINI_API_KEY`, `NOTION_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN`.
3. Notion: integracja z uprawnieniem tylko „Read content”, dodana do strony „Słownik fraz SEO i AI – serwis, części, rowery” (⋯ → Connections).
4. Jeśli `main` ma ochronę gałęzi, dopuść push z GitHub Actions.

## Analityka

Google Analytics 4 (identyfikator `G-4RP5JN6Y4W`, konto Google Tomka), od 24.11.2026.
Skrypt `src/js/analityka.js` wczytuje GA4 dopiero po zgodzie odwiedzającego (okienko na dole strony, wybór zapamiętany w przeglądarce; link „Ustawienia statystyk” w stopce otwiera je ponownie). Kliknięcia e-mail, telefon i WhatsApp trafiają jako zdarzenia `kontakt_email`, `kontakt_telefon`, `kontakt_whatsapp`. Opis w polityce prywatności. Ten sam plik jest w repozytoriach kombuczka, rowerowy-komprachcice i tomekbaczkowski_pl – zmiany wprowadzać we wszystkich.

Anonimowy licznik ruchu (od 21.12.2026): `src/js/ruch.js` na każdej podstronie, bez cookies i bez zgody, więc widzi wszystkie wizyty. Zapisuje wejście (podstrona, skąd), kliknięcia kontaktu (WhatsApp, telefon, e-mail, trasa) i wyjście (czas, przewinięcie) do skryptu Google z `zamowienia/` (karty „Ruch na stronie” i „Ruch – podsumowanie” w arkuszu „Zamówienia bonów”). Działa tylko na adresie rowerowy.komprachcice.com (nie w podglądzie) i pomija roboty. Strona bonu ma dodatkowo dokładny licznik ścieżki zakupu `src/js/sciezka.js`. Opis: `zamowienia/README.md`.

Google Search Console: weryfikacja plikiem `src/google3c1a9864a3aa46fe.html` (nie usuwać), mapa witryny przesłana 24.11.2026.

## Płatności ING Pay i strony formalne

Od grudnia 2026 płatności online idą przez **linki do płatności ING Pay** tworzone ręcznie w panelu ING do każdego zamówienia (strona nie ma koszyka).
Treść stron wymaganych przez ING (przewodnik ING, listopad 2026) jest w `strony/prawne.mjs`: `/regulamin/`, `/platnosci-i-dostawa/`, `/polityka-cookies/`.
Zmieniając regulamin, zachowaj punkty wymagane przez bank: dane spółki z sądem i kapitałem, płatność linkami, metody płatności z ING Pay, koszty dostawy, 14 dni na odstąpienie, koszt zwrotu, reklamacje.

- Metody płatności, dostawa bonów (300 zł – odbiór osobisty; 500 i 800 zł – list polecony priorytetowy lub paczkomat InPost gratis; PDF na życzenie): `dane/firma.mjs`.
- Strona bonu jest ustawiona pod reklamy na telefonach: wybór bonu na pierwszym ekranie. Link `/bon-podarunkowy-rower/?bon=300` (albo 500, 800) zaznacza kwotę i przewija do formularza – używaj go w reklamach. Parametry `utm_*` i `fbclid` z adresu trafiają do kolumn arkusza zamówień.
- Termin wysyłki bonu („Zamówienia opłacone do 18:00 wysyłamy tego samego dnia”): `terminWysylki` w `dane/firma.mjs` i `USTAWIENIA.terminWysylki` w `zamowienia/Kod.gs`.
- Formularz zamówienia bonu (`/bon-podarunkowy-rower/#zamowienie`) zapisuje zamówienie skryptem Google (`zamowienia/`) i przenosi do ING Pay; bez adresu skryptu składa wiadomość do WhatsApp albo e-maila. Zgody są wymagane i domyślnie niezaznaczone – tak chce ING. Logika w `src/js/main.js`.
- Logo i pasek metod ING Pay: `src/img/ing-pay-kontra.svg` (stopka), `src/img/ing-pay-metody-485.webp` / `-820.webp` (materiały ING, wariant bez płatności odroczonych).
- Polityka prywatności i cookies mówią, że strona **nie profiluje i nie ma pikseli reklamowych**. Dodanie piksela Meta wymaga zmiany obu stron i okienka zgód.
