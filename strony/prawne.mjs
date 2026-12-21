// Strony formalne: regulamin sklepu, płatności i dostawa, polityka cookies.
// Treść dopasowana do wymagań ING Pay (przewodnik ING, listopad 2026) – przy zmianach zachowaj wymagane punkty.
import { firma } from "../dane/firma.mjs";
import { strona, naglowekStrony, metodyIngPay } from "../lib/layout.mjs";

const AKTUALIZACJA = "1 grudnia 2026 r.";
const s = firma.spolka;

function prosta({ sciezka, nazwa, h1, wstep, tytul, opis, tresc }) {
  const okruszki = [[sciezka, nazwa]];
  const html = `${naglowekStrony({ okruszki, h1, wstep, miejsce: sciezka })}
${tresc}`;
  return { sciezka, tytulKrotki: nazwa, html: strona({ sciezka, tytul, opis, tresc: html, okruszki }) };
}

const daneSprzedawcy = `${s.nazwa} z siedzibą w ${firma.miasto} (${s.adres}), wpisana do rejestru przedsiębiorców – ${s.rejestr}, pod numerem KRS ${s.krs}, NIP ${s.nip}, REGON ${s.regon}, kapitał zakładowy ${s.kapital}`;

export function wszystkie() {
  const strony = [];

  // ---------- Regulamin ----------
  strony.push(prosta({
    sciezka: "/regulamin/", nazwa: "Regulamin",
    h1: "Regulamin sklepu i usług",
    wstep: `Zasady zamawiania bonów podarunkowych, części i usług serwisowych Warsztatu Komprachcice oraz płatności przez linki do płatności ING Pay. Obowiązuje od ${AKTUALIZACJA}`,
    tytul: "Regulamin sklepu i usług | Warsztat Komprachcice",
    opis: "Regulamin Warsztatu Komprachcice (Warsztat Partner sp. z o.o.): zamówienia, płatności linkiem ING Pay, dostawa, odstąpienie od umowy w 14 dni, reklamacje.",
    tresc: `
<section class="sekcja"><div class="wrap tresc">
  <h2>§ 1. Sprzedawca</h2>
  <p>Sklep i serwis rowerowy działający pod marką „${firma.marka}” na stronie ${firma.domena.replace("https://", "")} prowadzi ${daneSprzedawcy} (dalej: „Sprzedawca”).</p>
  <p>Kontakt: ${firma.ulica}, ${firma.kod} ${firma.miasto}; e-mail <a href="mailto:${firma.email}">${firma.email}</a>; telefon i WhatsApp ${firma.telefon}.</p>

  <h2>§ 2. Definicje</h2>
  <ul>
    <li><b>Klient (Kupujący)</b> – osoba fizyczna, osoba prawna lub jednostka organizacyjna, która składa zamówienie u Sprzedawcy.</li>
    <li><b>Konsument</b> – Klient będący osobą fizyczną, który zawiera umowę niezwiązaną bezpośrednio z jego działalnością gospodarczą lub zawodową.</li>
    <li><b>Przedsiębiorca na prawach Konsumenta</b> – Klient, będący osobą fizyczną, zawierający umowę sprzedaży bezpośrednio związaną z jego działalnością gospodarczą, gdy z treści tej umowy wynika, że nie posiada ona dla tego przedsiębiorcy zawodowego charakteru, wynikającego w szczególności z przedmiotu wykonywanej przez niego działalności gospodarczej, udostępnionego na podstawie przepisów o Centralnej Ewidencji i Informacji o Działalności Gospodarczej.</li>
    <li><b>Bon</b> – bon podarunkowy na naprawę roweru o wartości 300, 500 lub 800 zł, opisany na stronie <a href="/bon-podarunkowy-rower/">Bon podarunkowy</a>.</li>
    <li><b>Link do płatności</b> – odnośnik do zapłaty w systemie płatności ING Pay: stały link przypisany do danego bonu (300, 500 lub 800 zł), do którego Klient przechodzi ze strony po złożeniu zamówienia, albo link na kwotę konkretnego zamówienia przesłany Klientowi przez Sprzedawcę.</li>
    <li><b>Formularz zamówienia</b> – formularz na stronie <a href="/bon-podarunkowy-rower/#zamowienie">Bon podarunkowy</a>, w którym Klient podaje dane potrzebne do realizacji zamówienia bonu.</li>
  </ul>

  <h2>§ 3. Co można zamówić</h2>
  <ul>
    <li>Bony podarunkowe na naprawę roweru.</li>
    <li>Części i akcesoria rowerowe oraz usługi serwisowe (przegląd, naprawa, montaż, transport roweru) według <a href="/cennik/">cennika</a> albo indywidualnej wyceny.</li>
  </ul>
  <p>Ceny na stronie są cenami brutto w złotych polskich i zawierają podatek VAT. Ceny usług dla firm podajemy netto i jest to wyraźnie zaznaczone.</p>
  <p>Strona nie ma koszyka ani konta Klienta. Części sprzedawane na Allegro kupuje się na zasadach i według regulaminu Allegro – ten regulamin ich nie dotyczy.</p>

  <h2>§ 4. Składanie zamówień i zawarcie umowy</h2>
  <p><b>Zamówienie bonu przez stronę:</b></p>
  <ol>
    <li>Klient wybiera bon w formularzu zamówienia i podaje: imię osoby obdarowanej (opcjonalnie), sposób dostawy (z adresem albo kodem paczkomatu, jeśli wybiera wysyłkę), rodzaj dokumentu sprzedaży – paragon albo faktura (przy fakturze: nazwę firmy, NIP i adres), swoje imię i nazwisko, adres e-mail oraz – przy paczkomacie – numer telefonu.</li>
    <li>Klient akceptuje Regulamin i Politykę prywatności oraz wyraża zgodę na przetwarzanie danych w celu realizacji zamówienia, zaznaczając pola w formularzu (pola nie są domyślnie zaznaczone). Podanie danych jest dobrowolne, ale bez nich zamówienia nie da się zrealizować.</li>
    <li>Po kliknięciu „Przejdź do płatności” zamówienie zostaje zapisane z numerem (np. BON-0012), Klient otrzymuje e-mailem potwierdzenie złożenia zamówienia, a strona przekierowuje go do linku do płatności ING Pay na kwotę wybranego bonu. Na stronie płatności Klient podaje imię, nazwisko i adres e-mail – ten sam co w formularzu zamówienia.</li>
    <li><b>Umowa zostaje zawarta z chwilą skutecznej zapłaty</b> (potwierdzenie płatności w systemie ING Pay). Zamówienie nieopłacone w ciągu 7 dni Sprzedawca może anulować; wcześniej może raz przypomnieć Klientowi e-mailem o nieudanej płatności.</li>
    <li>Jedno zamówienie przez stronę obejmuje jeden bon. Przy kilku bonach Klient składa kilka zamówień albo kontaktuje się ze Sprzedawcą.</li>
  </ol>
  <p><b>Inne zamówienia:</b> części, usługi serwisowe i bony można zamówić także telefonicznie, przez WhatsApp, e-mailem albo osobiście w warsztacie. Sprzedawca potwierdza wtedy zamówienie i jego cenę, a przy płatności online przesyła Klientowi link do płatności ING Pay na kwotę zamówienia (e-mailem, SMS-em albo w komunikatorze). Umowa zostaje zawarta z chwilą potwierdzenia zamówienia przez Sprzedawcę.</p>

  <h2 id="platnosci">§ 5. Płatności – linki do płatności ING Pay</h2>
  <ol>
    <li><b>Transakcje online realizowane są wyłącznie przez linki do płatności ING Pay</b> – stałe linki przypisane do bonów (przy zamówieniu przez stronę) albo linki na kwotę konkretnego zamówienia przesłane przez Sprzedawcę.</li>
    <li>${firma.platnosciOnline} W ING Pay dostępne są m.in.: ${firma.metodyIngPay}. Aktualną listę metod Klient widzi na stronie płatności.</li>
    <li>Na miejscu w warsztacie można zapłacić: ${firma.platnosciNaMiejscu}. Firmy mogą zapłacić przelewem na podstawie faktury.</li>
    <li>Do każdej sprzedaży Sprzedawca wystawia paragon albo – na życzenie Klienta – fakturę. Dokument wysyłamy e-mailem razem z bonem albo wydajemy przy odbiorze.</li>
    <li>Sprzedawca nie zbiera ani nie przechowuje danych kart płatniczych ani danych logowania do banku – płatność obsługuje w całości ING Bank Śląski S.A.</li>
  </ol>

  <h2 id="dostawa">§ 6. Dostawa i jej koszty</h2>
  <ul>
    <li><b>Bon 300 zł</b> – odbiór osobisty w warsztacie, ${firma.ulica}, ${firma.kod} ${firma.miasto}: <b>0 zł</b>.</li>
    <li><b>Bon 500 zł i 800 zł</b> – do wyboru: list polecony priorytetowy Pocztą Polską, paczkomat InPost albo odbiór osobisty w warsztacie: <b>0 zł</b> (wysyłka w cenie bonu).</li>
    <li><b>Bon w PDF do samodzielnego wydruku</b> – na życzenie Klienta, dla każdej wartości bonu, wysyłka e-mailem: <b>0 zł</b>.</li>
    <li><b>Zamówione części</b> – odbiór osobisty w warsztacie: <b>0 zł</b>.</li>
    <li><b>Transport roweru do serwisu</b> – w strefie Skorogoszcz – Opole – Komprachcice bezpłatny przy naprawie powyżej 200 zł, przy tańszej naprawie 25 zł (<a href="/transport-rowerow/">szczegóły</a>).</li>
  </ul>
  <p><b>Termin realizacji:</b> ${firma.terminWysylki} Dotyczy to wysyłki bonu listem, do paczkomatu i w PDF e-mailem oraz przygotowania bonu do odbioru w warsztacie; o tym, czy zamówienie jest opłacone przed 18:00, decyduje chwila potwierdzenia płatności w ING Pay. Zamówienia opłacone po 18:00 wysyłamy następnego dnia. Bon do odbioru osobistego wydajemy w godzinach otwarcia warsztatu. Termin doręczenia listu lub paczki zależy od Poczty Polskiej lub InPost. Do wysyłki do paczkomatu potrzebny jest numer telefonu i kod paczkomatu, do listu – adres. Części nie wysyłamy. Inne koszty dostawy niż wymienione wyżej nie występują. Oferowany asortyment nie podlega ograniczeniom w obrocie.</p>

  <h2>§ 7. Bon podarunkowy</h2>
  <ol>
    <li>Bon jest ważny 12 miesięcy od daty zakupu. Data ważności i numer są na bonie.</li>
    <li>Bon można wykorzystać na naprawę roweru razem z potrzebnymi częściami zamiennymi, w maksymalnie dwóch wizytach. Wykorzystaną kwotę zapisujemy na bonie.</li>
    <li>Bonu nie można wymienić na gotówkę. Niewykorzystanej reszty nie wypłacamy. Jeśli naprawa kosztuje więcej niż wartość bonu, Klient dopłaca różnicę.</li>
  </ol>

  <h2 id="odstapienie">§ 8. Prawo odstąpienia od umowy (14 dni)</h2>
  <ol>
    <li>Kupujący (Konsument oraz Przedsiębiorca na prawach Konsumenta) ma prawo do pisemnego odstąpienia od zawieranej umowy bez podania przyczyny w terminie 14 (słownie: czternastu) dni, od daty zawarcia umowy na podstawie ustawy z dnia 30 maja 2014 r. o prawach konsumenta (Dz.U. 2014 r. poz. 827 ze zm.). Przy zakupie części oraz bonu wysłanego listem lub do paczkomatu termin liczy się od dnia, w którym Kupujący otrzymał część lub bon. W przypadku pisemnego odstąpienia od umowy Klient zobowiązany jest do zwrotu towaru w terminie 14 (słownie: czternastu) dni.</li>
    <li>Uprawnienie, o którym mowa powyżej, dotyczy również osoby fizycznej – Przedsiębiorcy na prawach Konsumenta, zawierającego umowę bezpośrednio związaną z jej działalnością gospodarczą, gdy z treści tej umowy wynika, że nie posiada ona dla tej osoby charakteru zawodowego, wynikającego w szczególności z przedmiotu wykonywanej przez nią działalności gospodarczej, udostępnionego na podstawie przepisów o Centralnej Ewidencji i Informacji o Działalności Gospodarczej.</li>
    <li>Oświadczenie o odstąpieniu wystarczy wysłać e-mailem na <a href="mailto:${firma.email}">${firma.email}</a> albo listem na adres Sprzedawcy, np. według <a href="#wzor">wzoru poniżej</a>.</li>
    <li>Sprzedawca zwraca wszystkie płatności (także za najtańszą zwykłą dostawę) w ciągu 14 dni od otrzymania oświadczenia, tą samą metodą płatności, której użył Kupujący – przy płatności linkiem ING Pay zwrot trafia na ten sam rachunek lub kartę. Przy zakupie części Sprzedawca może wstrzymać zwrot do czasu otrzymania towaru.</li>
    <li><b>W przypadku skorzystania z prawa do 14-dniowego odstąpienia, koszt zwrotu towaru ponosi kupujący.</b> Bon w PDF nie wymaga odsyłania; bon wydrukowany i części można też oddać osobiście w warsztacie bez kosztów.</li>
    <li>Prawo odstąpienia nie przysługuje, gdy usługa (np. naprawa) została w pełni wykonana za wyraźną zgodą Konsumenta, który przed rozpoczęciem usługi wiedział, że po jej wykonaniu utraci prawo odstąpienia. Jeśli Konsument odstąpi od umowy o usługę po jej rozpoczęciu na swoje żądanie, płaci za część usługi wykonaną do chwili odstąpienia. Bonu, który został już częściowo wykorzystany, nie można zwrócić.</li>
  </ol>
  <div class="ramka" id="wzor"><p><b>Wzór oświadczenia o odstąpieniu od umowy</b><br>
  Adresat: ${s.nazwa}, ${s.adres}, ${firma.email}<br>
  Ja/My(*) niniejszym informuję/informujemy(*) o moim/naszym(*) odstąpieniu od umowy sprzedaży następujących rzeczy/umowy o świadczenie następującej usługi(*): …<br>
  Data zawarcia umowy/odbioru(*): … · Imię i nazwisko konsumenta(-ów): … · Adres konsumenta(-ów): … · Podpis (tylko w wersji papierowej) · Data: …<br>
  (*) Niepotrzebne skreślić.</p></div>

  <h2 id="reklamacje">§ 9. Reklamacje</h2>
  <ol>
    <li>${s.nazwa} ponosi odpowiedzialność wobec Konsumenta i Przedsiębiorcy na prawach Konsumenta za brak zgodności Towaru z umową sprzedaży istniejący w chwili jego doręczenia i ujawniony w ciągu dwóch lat od momentu wydania lub upływu minimalnej trwałości Towaru.</li>
    <li>${s.nazwa} ponosi wobec Konsumenta i Przedsiębiorcy na prawach Konsumenta odpowiedzialność z tego tytułu na zasadach określonych w przepisach ustawy z dnia 30 maja 2014 r. o prawach konsumenta (Dz.U. z 2022 r. poz. 2337). Wobec pozostałych Klientów odpowiedzialność z tytułu rękojmi jest wyłączona w zakresie dopuszczalnym przez prawo.</li>
    <li>Reklamacja może zostać złożona przez Konsumenta lub Przedsiębiorcę na prawach Konsumenta na piśmie na adres ${s.adres} lub mailowo na adres <a href="mailto:${firma.email}">${firma.email}</a>, a także osobiście w warsztacie. Reklamowany towar można przywieźć do warsztatu albo odesłać na powyższy adres.</li>
    <li>Reklamacje przyjmujemy przez dwa lata od wydania towaru lub wykonania usługi. Prosimy opisać, co nie działa, i podać datę zakupu (np. numer paragonu, faktury lub bonu).</li>
    <li>Sprzedawca odpowiada na reklamację w ciągu 14 dni od jej otrzymania.</li>
  </ol>

  <h2>§ 10. Gwarancja</h2>
  <p>Na wykonane usługi serwisowe udzielamy 30 dni gwarancji: jeśli w tym czasie naprawiona rzecz nie działa jak trzeba, sprawdzimy rower i bezpłatnie usuniemy usterkę wynikającą z naszej pracy. Części mogą być dodatkowo objęte gwarancją producenta – informujemy o tym przy sprzedaży. Gwarancja nie wyłącza ani nie ogranicza uprawnień Konsumenta z § 9.</p>

  <h2>§ 11. Pozasądowe rozwiązywanie sporów</h2>
  <p>Konsument może skorzystać z pomocy powiatowego (miejskiego) rzecznika konsumentów albo zwrócić się do Wojewódzkiego Inspektoratu Inspekcji Handlowej w Opolu o mediację lub sąd polubowny. Informacje: <a href="https://prawakonsumenta.uokik.gov.pl/">prawakonsumenta.uokik.gov.pl</a>.</p>

  <h2>§ 12. Postanowienia końcowe</h2>
  <ol>
    <li>Dane osobowe przetwarzamy zgodnie z <a href="/prywatnosc/">Polityką prywatności</a>, a pliki cookies – zgodnie z <a href="/polityka-cookies/">Polityką cookies</a>.</li>
    <li>W sprawach nieuregulowanych stosuje się przepisy prawa polskiego, w szczególności Kodeksu cywilnego i ustawy o prawach konsumenta. Regulamin nie ogranicza praw Konsumenta wynikających z przepisów.</li>
    <li>Zmiana regulaminu nie dotyczy zamówień złożonych przed zmianą. Regulamin obowiązuje od ${AKTUALIZACJA}</li>
  </ol>
</div></section>`,
  }));

  // ---------- Płatności i dostawa ----------
  strony.push(prosta({
    sciezka: "/platnosci-i-dostawa/", nazwa: "Płatności i dostawa",
    h1: "Płatności i dostawa",
    wstep: "Jak zapłacić za bon, części i naprawę – w warsztacie albo online linkiem do płatności ING Pay – i ile kosztuje dostawa.",
    tytul: "Płatności ING Pay, BLIK, karta i dostawa | Warsztat Komprachcice",
    opis: "Akceptowane metody płatności: ING Pay (BLIK, szybki przelew, karta, Google Pay, Apple Pay), w warsztacie gotówka, karta, BLIK. Koszty dostawy bonów i części.",
    tresc: `
<section class="sekcja"><div class="wrap dwie">
  <div class="tresc">
    <h2>Płatność online: link do płatności ING Pay</h2>
    <p>${firma.platnosciOnline}</p>
    ${metodyIngPay()}
    <ol class="kroki">
      <li><b>Bon:</b> wypełniasz <a href="/bon-podarunkowy-rower/#zamowienie">formularz zamówienia</a> i klikasz „Przejdź do płatności” – trafiasz prosto do <b>linku do płatności ING Pay</b> na kwotę bonu.</li>
      <li><b>Części i usługi:</b> po zamówieniu telefonicznym, na WhatsApp albo e-mailem wysyłamy Ci link do płatności ING Pay na kwotę zamówienia.</li>
      <li>Płacisz wybraną metodą: ${firma.metodyIngPay}.</li>
      <li><b>Bon:</b> ${firma.terminWysylki} ${firma.terminPozniej} PDF możesz od razu wydrukować albo przesłać mailem. Paragon lub fakturę – jak wybierzesz – wysyłamy razem z bonem.</li>
      <li><b>Części i usługi:</b> w ciągu 1 dnia roboczego od zaksięgowania wpłaty realizujemy zamówienie i wystawiamy paragon lub fakturę – jak wybierzesz.</li>
    </ol>
    <p class="drobny">Nie znamy i nie przechowujemy danych Twojej karty ani logowania do banku – płatność obsługuje ING Bank Śląski S.A.</p>
  </div>
  <div class="tresc">
    <h2>Płatność w warsztacie</h2>
    <p>Gotówka, karta płatnicza albo BLIK. Wystawiamy faktury. Firmy mogą zapłacić przelewem na podstawie faktury.</p>
    <h2>Koszty dostawy</h2>
    <table class="godziny"><tbody>
      <tr><th scope="row">Bon 300 zł – odbiór osobisty w warsztacie</th><td>0 zł</td></tr>
      <tr><th scope="row">Bon 500 zł i 800 zł – list polecony priorytetowy, paczkomat InPost albo odbiór osobisty</th><td>0 zł</td></tr>
      <tr><th scope="row">Bon w PDF do samodzielnego wydruku (na życzenie, każda wartość)</th><td>0 zł</td></tr>
      <tr><th scope="row">Części – odbiór osobisty w warsztacie</th><td>0 zł</td></tr>
      <tr><th scope="row">Transport roweru (strefa Skorogoszcz – Opole – Komprachcice)</th><td>0 zł przy naprawie powyżej 200 zł, w innym przypadku 25 zł</td></tr>
    </tbody></table>
    <p style="margin-top:1rem">Pełne zasady, zwroty i reklamacje: <a href="/regulamin/">Regulamin</a>.</p>
  </div>
</div></section>`,
  }));

  // ---------- Polityka cookies ----------
  strony.push(prosta({
    sciezka: "/polityka-cookies/", nazwa: "Polityka cookies",
    h1: "Polityka cookies",
    wstep: "Jakie pliki cookies (ciasteczka) zapisuje ta strona, po co i jak je wyłączyć.",
    tytul: "Polityka cookies | Warsztat Komprachcice",
    opis: "Polityka cookies strony Warsztatu Komprachcice: statystyki Google Analytics tylko po zgodzie, bez reklam i remarketingu, jak usunąć cookies w przeglądarce.",
    tresc: `
<section class="sekcja"><div class="wrap tresc">
  <ol>
    <li>Administrator, czyli ${s.nazwa}, ${s.adres} (dalej: „Administrator”), wykorzystuje pliki cookies (ciasteczka), czyli niewielkie informacje tekstowe, przechowywane na urządzeniu końcowym Użytkownika (np. komputerze, tablecie, smartfonie). Cookies mogą być odczytywane przez system teleinformatyczny Administratora.</li>
    <li>Administrator przechowuje pliki cookies na urządzeniu końcowym Użytkownika, a następnie uzyskuje dostęp do informacji w nich zawartych w celach:
      <ul>
        <li>tworzenia statystyk, które pomagają zrozumieć, w jaki sposób Użytkownicy korzystają ze strony internetowej, co umożliwia ulepszanie jej struktury i zawartości – narzędziem Google Analytics 4 (pliki <code>_ga</code>, <code>_ga_*</code>, ważne do 14 miesięcy), <b>wyłącznie po wyrażeniu zgody</b> w okienku na dole strony;</li>
        <li>zapewnienia prawidłowego działania strony – zapamiętania, czy Użytkownik zgodził się na statystyki (zapis <code>zgoda-analityka</code> w pamięci przeglądarki).</li>
      </ul>
      Administrator <b>nie</b> wykorzystuje plików cookies w celach marketingowych, do remarketingu ani do określania profilu Użytkownika w celu wyświetlania mu dopasowanych materiałów w sieciach reklamowych. Na stronie nie ma pikseli reklamowych (np. Meta, Google Ads).</li>
    <li>Pliki cookies podmiotów zewnętrznych mogą pojawić się tylko po działaniu Użytkownika: po kliknięciu „Pokaż mapę” (Mapy Google, Google Ireland Limited) oraz po zgodzie na statystyki (Google Analytics). Bez zgody strona nie zapisuje plików cookies statystycznych i nie łączy się z Google Analytics.</li>
    <li>Zgodę na statystyki można w każdej chwili zmienić lub wycofać: <a href="#" data-zgody>ustawienia statystyk</a> (link jest też w stopce każdej strony). Wycofanie zgody usuwa pliki cookies Google Analytics.</li>
    <li>Na wszystkich podstronach działa prosty, anonimowy licznik ruchu: zapisuje, którą podstronę otwarto, skąd przyszło wejście (inna podstrona, wyszukiwarka, Facebook, link z reklamy), kliknięcia w telefon, WhatsApp, e-mail i trasę dojazdu, czas na stronie i jak daleko ją przewinięto, oraz rodzaj urządzenia. Licznik <b>nie</b> zapisuje plików cookies ani niczego w pamięci przeglądarki i nie zbiera adresu IP ani identyfikatorów urządzenia; każde otwarcie podstrony ma losowy numer, który znika po jej zamknięciu, więc nie łączymy odwiedzin w historię jednej osoby. Dane trafiają do arkusza Google Administratora (Google Workspace, Google Ireland Limited) i służą wyłącznie do ulepszania strony.</li>
    <li>Na stronie <a href="/bon-podarunkowy-rower/">Bon podarunkowy</a> działa dodatkowo dokładniejszy, anonimowy licznik ścieżki zakupu: zapisuje, do którego etapu doszła wizyta (np. wejście, czas na stronie, przewinięcie do formularza, wybór kwoty bonu, nazwa pola formularza, kliknięcie „Przejdź do płatności”), źródło wejścia z linku (np. reklama na Facebooku) i rodzaj urządzenia. Licznik <b>nie</b> zapisuje plików cookies ani niczego w pamięci przeglądarki, nie zbiera treści wpisanej w formularz, adresu IP ani identyfikatorów urządzenia; wizyta ma losowy numer, który znika po zamknięciu strony. Dane trafiają do arkusza Google Administratora (Google Workspace, Google Ireland Limited) i służą wyłącznie do ulepszania strony i formularza.</li>
    <li>Istnieje możliwość takiej konfiguracji przeglądarki internetowej przez Użytkownika, która uniemożliwia przechowywanie plików cookies na urządzeniu końcowym. Jednak w takiej sytuacji korzystanie ze strony internetowej przez Użytkownika może być utrudnione.</li>
    <li>Pliki cookies mogą być przez Użytkownika usunięte po ich zapisaniu poprzez odpowiednie funkcje przeglądarki internetowej, programy służące w tym celu lub skorzystanie z odpowiednich narzędzi dostępnych w ramach systemu operacyjnego, z którego korzysta Użytkownik.</li>
    <li>Informacje o sposobach usunięcia cookies w najpopularniejszych przeglądarkach internetowych:
      <ul>
        <li>Chrome: <a href="https://support.google.com/chrome/answer/95647?hl=pl">support.google.com – Chrome</a></li>
        <li>Firefox: <a href="https://support.mozilla.org/pl/kb/usuwanie-ciasteczek-i-danych-stron-firefox">support.mozilla.org – Firefox</a></li>
        <li>Edge: <a href="https://support.microsoft.com/pl-pl/microsoft-edge/usuwanie-plik%C3%B3w-cookie-w-przegl%C4%85darce-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09">support.microsoft.com – Microsoft Edge</a></li>
        <li>Safari: <a href="https://support.apple.com/pl-pl/guide/safari/sfri11471/mac">support.apple.com – Safari</a></li>
        <li>Opera: <a href="https://help.opera.com/pl/latest/web-preferences/">help.opera.com</a></li>
      </ul>
    </li>
    <li>Więcej o przetwarzaniu danych: <a href="/prywatnosc/">Polityka prywatności</a>. Polityka cookies obowiązuje od ${AKTUALIZACJA}</li>
  </ol>
</div></section>`,
  }));

  return strony;
}
