# Zamówienia bonów – skrypt Google

Formularz na stronie bonu (`/bon-podarunkowy-rower/#zamowienie`) wysyła dane do skryptu Google, który:

- zapisuje zamówienie w arkuszu „Zamówienia bonów” (numer BON-0001, status „czeka na płatność”),
- wysyła klientowi potwierdzenie z linkiem do płatności ING Pay (na wypadek nieudanej płatności),
- wysyła powiadomienie na warsztatkomprachcice@gmail.com.

Potem strona przekierowuje klienta do linku ING Pay dla wybranej kwoty. Wpłatę łączycie z zamówieniem po **e-mailu i kwocie** (numer w ING to 300B…, 500B…, 800B… – inny niż BON-…).

Dopóki adres skryptu nie jest wpisany w `dane/firma.mjs` (`zamowieniaUrl`), formularz działa po staremu: wysyła zamówienie przez WhatsApp albo e-mail.

## Wdrożenie (raz, ok. 10 minut, konto warsztatkomprachcice@gmail.com)

1. Zaloguj się w Chrome na **warsztatkomprachcice@gmail.com** i otwórz [sheets.new](https://sheets.new). Nazwij arkusz **Zamówienia bonów**.
2. Menu **Rozszerzenia → Apps Script**. Otworzy się edytor z plikiem `Kod.gs`.
3. Usuń wszystko z `Kod.gs`, wklej całą zawartość pliku [`Kod.gs`](Kod.gs) z tego folderu, kliknij ikonę dyskietki (Zapisz). Nazwij projekt np. „Zamówienia bonów”.
4. Na górze wybierz funkcję **testZamowienie** i kliknij **Uruchom**.
   - Google zapyta o uprawnienia: **Sprawdź uprawnienia** → wybierz konto warsztatu → „Google nie zweryfikował tej aplikacji” → **Zaawansowane** → **Przejdź do projektu Zamówienia bonów (niebezpieczne)** → **Zezwól**. To normalne dla własnego skryptu: prosi o dostęp do tego arkusza i wysyłania maili z Waszego konta.
   - W arkuszu powinna pojawić się karta **Zamówienia** z wierszem BON-0001, a na skrzynkę warsztatu dwa maile (do klienta i do warsztatu). Usuń ten testowy wiersz (cały wiersz, żeby numeracja zaczęła się od nowa).
5. **Wdróż → Nowe wdrożenie** → ikona zębatki → **Aplikacja internetowa**:
   - Opis: `Zamówienia bonów`
   - Wykonaj jako: **Ja (warsztatkomprachcice@gmail.com)**
   - Kto ma dostęp: **Każdy**
   - **Wdróż** i skopiuj **adres URL aplikacji internetowej** (kończy się na `/exec`).
6. Wklej ten adres do czatu z Claude (albo sam do `dane/firma.mjs` w polu `zamowieniaUrl`) – po publikacji formularz zacznie zapisywać zamówienia.
7. Sprawdzenie: otwórz adres `/exec` w przeglądarce – ma się pokazać „Zamówienia bonów – skrypt działa.”. Potem złóż na stronie jedno prawdziwe zamówienie bonu 300 zł z odbiorem osobistym i zapłać BLIK-iem (zwrot zrobisz w panelu ING).

## Kolumny z reklam (od 30.11.2026)

Na końcu karty „Zamówienia” są kolumny **utm_source, utm_medium, utm_campaign, utm_content, fbclid** (S–W). Strona zapamiętuje je z adresu, z którego klient wszedł (np. link z reklamy na Facebooku), na czas wizyty i wysyła razem z zamówieniem. Skrypt sam dopisze nagłówki przy pierwszym zamówieniu po aktualizacji. Kolumna „Źródło wejścia” zostaje jak była.

Termin wysyłki w mailu do klienta: `USTAWIENIA.terminWysylki` w `Kod.gs` – to samo brzmienie co `terminWysylki` w `dane/firma.mjs`.

## Licznik ścieżki bonu (od 06.12.2026)

Strona bonu (`src/js/sciezka.js`) wysyła do tego samego skryptu anonimowe kroki każdej wizyty, a skrypt zapisuje je na karcie **Ścieżka bonu** (jeden wiersz = jeden krok). Karta **Ścieżka – podsumowanie** liczy, ile różnych wizyt doszło do każdego kroku: wszystkie i tylko z reklamy na Facebooku (`utm_source=facebook`, `utm_medium=paid_social`). Obie karty skrypt zakłada sam przy pierwszym kroku.

- Kroki: wejście → 10 / 30 / 60 s na stronie → okienko zgody → formularz na ekranie → kliknięcie „Kup bon” → wybór kwoty → start formularza → kliknięcie „Przejdź do płatności”. Do tego: każde pole formularza, w które ktoś kliknął (nazwa pola, nigdy treść), komunikaty błędów, kontakt (WhatsApp/telefon) i wyjście (czas, przewinięcie w %, ostatnie pole).
- Bez cookies i bez zapisu w przeglądarce, więc działa bez zgody na statystyki i widzi 100% wizyt (GA4 widzi tylko tych, którzy klikną „Zgadzam się”). Opis w polityce cookies.
- „Wyjście” zapisuje się, gdy strona znika z ekranu (zamknięcie, przejście dalej albo przełączenie aplikacji) – liczy się pierwsze takie zdarzenie.
- Kroki z podglądu (`podglad.mjs`) się nie zapisują. Twoje własne wejścia się zapisują – testy rób z dopiskiem `?utm_source=test` w adresie.
- Z edytora: **testSciezka** (dodaje karty i wiersz testowy), **usunTestySciezki** (usuwa wiersze ze źródłem „test…”), **odtworzPodsumowanieSciezki** (zakłada kartę podsumowania od nowa). Formuły podsumowania dopasowują separator do ustawień regionalnych arkusza (polskie: średnik).

## Licznik ruchu na całej stronie (od 21.12.2026)

Każda podstrona (`src/js/ruch.js`, wstawiany w `lib/layout.mjs`) wysyła do tego samego skryptu anonimowe kroki, a skrypt zapisuje je na karcie **Ruch na stronie** (jeden wiersz = jeden krok). Karta **Ruch – podsumowanie** pokazuje obok siebie: wejścia na podstrony, skąd przychodzą, co kliknięto w kontakcie (WhatsApp, telefon, e-mail, trasa, z miejscem przycisku), z której podstrony był kontakt i wejścia dzień po dniu. Obie karty skrypt zakłada sam przy pierwszym kroku.

- Kroki: **wejście** (w „Szczegółach”: z której podstrony przyszedł, jeśli z wnętrza strony), **kontakt** i **wyjście** (czas widoczności, przewinięcie w %).
- Źródło: `facebook / paid_social` itp. z linku z UTM, `z: google.com` z wyszukiwarki, `wewnętrzne` przy przejściu między podstronami, `bezpośrednie` bez źródła.
- Bez cookies i bez zapisu w przeglądarce; odsłony nie łączą się w osobę. Działa tylko na rowerowy.komprachcice.com, pomija roboty. Opis w polityce prywatności i cookies.
- **Wymaga nowej wersji skryptu:** wklej aktualny `Kod.gs` i zrób **Wdróż → Zarządzaj wdrożeniami → ołówek → Nowa wersja → Wdróż** (adres `/exec` zostaje). Do tego czasu stary skrypt odrzuca te kroki (bez maili, bez zapisu).
- Z edytora: **testRuch**, **usunTestyRuchu**, **odtworzPodsumowanieRuchu**.
- **usunStareLiczniki** (uruchamiana ręcznie, gdy arkusz zrobi się za duży) kasuje z obu liczników wiersze starsze niż 14 miesięcy; okres zmienisz w pierwszej linii funkcji. Dane liczników są anonimowe, więc nie ma obowiązku usuwania ich w określonym terminie.

## Na co dzień

- Nowe zamówienie = mail „Nowe zamówienie BON-…”. Status w arkuszu: **czeka na płatność → opłacone → wysłane / wydane** (albo **anulowane**).
- Wpłatę sprawdzasz w panelu ING Pay: ten sam e-mail i kwota. Bon wysyłacie dopiero, gdy wpłata jest w panelu – sama wizyta klienta na stronie „Dziękujemy” niczego nie dowodzi.
- „Czeka na płatność” dłużej niż dzień: możecie raz napisać do klienta, że płatność nie przeszła (link do płatności jest w mailu, który dostał). Bez serii przypomnień – to byłby marketing bez zgody.
- **Nie usuwaj wierszy** z zamówieniami – numer BON-… liczy się z liczby wierszy. Zamiast usuwać, ustaw status „anulowane”.
- Paragon: kasa fiskalna. Faktura: Base (dane firmy i NIP są w arkuszu).

## Zmiana kodu

Edytuj `Kod.gs` w edytorze Apps Script, zapisz, potem **Wdróż → Zarządzaj wdrożeniami → ołówek → Wersja: Nowa wersja → Wdróż**. Adres `/exec` zostaje ten sam. Ten plik w repozytorium trzymaj aktualny – to kopia zapasowa kodu.

Limit Gmaila: ok. 100 maili dziennie z jednego konta (każde zamówienie = 2 maile).
