# Orna Rentals – Frontendterv és műszaki dokumentáció

## 1. A felület célja

Az Angular webalkalmazás a trópusi növények böngészését, a növénybérlési igények leadását és a bérlések kezelését teszi lehetővé. A felület magyar nyelvű. A katalógus minden látogató számára elérhető; a bérlési és adminisztrációs műveletek a bejelentkezett felhasználó szerepköréhez igazodnak.

A felületi terv a jelenleg megvalósított oldalak szerkezetét írja le, nem egy később hozzáadandó funkciólistát.

## 2. Technikai felépítés

A frontend Angular 22, TypeScript 6, HTML és SCSS használatával készült. Az oldalak önálló (standalone) komponensek. A navigációt az Angular Router, az API-kommunikációt a `HttpClient`, a helyi reaktív állapotot az Angular signal és computed megoldásai kezelik. Az aszinkron kérésekhez RxJS és szükség szerint `firstValueFrom` használatos.

| Fájl vagy mappa | Feladat |
| --- | --- |
| `web/src/app/app.ts`, `app.html` | Az alkalmazás kerete, fejléc, szerepkör szerinti navigáció, lábléc és kijelentkezés. |
| `web/src/app/app.routes.ts` | Oldalak útvonalai és a jogosultsági útvonalvédők. |
| `web/src/app/app.config.ts` | Router, HttpClient és CSRF-beállítások. |
| `web/src/app/core/auth.service.ts` | Felhasználói munkamenet, regisztráció, bejelentkezés és kijelentkezés. |
| `web/src/app/core/api.service.ts` | Típusos API-kérések, válaszmodellek és a közös ár- és hibaformázás. |
| `web/src/app/pages/` | Katalógus, adatlap, hitelesítési, bérlési és adminisztrációs oldalak. |
| `web/src/styles.scss` | Színrendszer, tipográfia, űrlapok, gombok, közös elrendezések és reszponzív szabályok. |
| `web/src/proxy.conf.json` | Helyi `/api/**` és `/sanctum/**` kérések továbbítása a backendhez. |

```mermaid
flowchart LR
    A["Oldalkomponens"] --> B["ApiService / AuthService"]
    B --> C["HttpClient"]
    C -->|"HTTP / JSON"| D["Laravel API"]
    D -->|"Válasz vagy hiba"| C
    C --> B
    B -->|"Adatok, signal állapot"| A
```

A felület nem ér el közvetlenül adatbázist, nem tárol jelszót és nem dönt önállóan a bérlések engedélyezhetőségéről. A backend válaszai alapján jeleníti meg az aktuális adatokat és az üzleti hibákat.

## 3. Oldaltérkép és hozzáférés

| Útvonal | Komponens | Hozzáférés | Feladat |
| --- | --- | --- | --- |
| `/` | `CatalogPage` | Nyilvános | Növények listája, keresés, kategóriaszűrés. |
| `/plants/:id` | `PlantPage` | Nyilvános adatlap, ügyfélfoglalás | Részletes növényadatok, időszak, darabszám, készlet és díj. |
| `/login` | `LoginPage` | Nyilvános | Bejelentkezés. |
| `/register` | `RegisterPage` | Nyilvános | Ügyfélfiók regisztrációja. |
| `/rentals` | `RentalsPage` | Ügyfél | Saját bérlések, állapotok és megengedett lemondás. |
| `/staff/rentals` | `StaffRentalsPage` | Munkatárs, adminisztrátor | Bérlési igények jóváhagyása és állapotkezelés. |
| `/admin/plants` | `AdminPlantsPage` | Adminisztrátor | Növényállomány és képek kezelése. |
| `/admin/categories` | `AdminCategoriesPage` | Adminisztrátor | Kategóriák létrehozása és módosítása. |
| `/admin/users` | `AdminUsersPage` | Adminisztrátor | Felhasználók listázása, munkatárs felvétele. |

A fejlécben minden látogató számára elérhető a **Növények** menüpont. Vendégként a belépés és a regisztráció jelenik meg. Ügyfélként a **Bérléseim**, munkatársként a **Bérléskezelés**, adminisztrátorként a **Bérléskezelés** mellett a **Növénykezelés**, **Kategóriák** és **Felhasználók** menüpontok láthatók. A bejelentkezett fiók neve és a kijelentkezés gombja a fejlécben található.

A szerepkör-ellenőrző útvonalvédők a nem bejelentkezett felhasználót a belépési oldalra, a nem megfelelő szerepkörű felhasználót a katalógushoz irányítják. Az ismeretlen útvonalak szintén a kezdőlapra vezetnek. A kliensoldali védelem nem helyettesíti a Laravel API jogosultság-ellenőrzését.

## 4. Megjelenési terv

### 4.1. Arculat és tipográfia

A vizuális megjelenés a trópusi növényekhez illeszkedő zöld árnyalatokra, világos háttérre, nagyméretű növényképekre és egységes kártyákra épül. A felület visszafogott árnyékokat, lekerekített sarkokat és következetes gombformákat használ.

| Arculati elem | Érték | Alkalmazás |
| --- | --- | --- |
| Sötétzöld (`--pine`) | `#244635` | Címsorok, elsődleges gombok, fontos szövegek. |
| Középzöld (`--pine-light`) | `#397952` | Hivatkozások, kiemelések. |
| Zsályazöld (`--sage`) | `#acc9ae` | Dekoratív elemek. |
| Halványzöld (`--sage-pale`) | `#edf4eb` | Kiegészítő elemek, címkék, másodlagos gombok. |
| Világos háttér (`--cream`) | `#f9faf6` | Az oldal alapfelülete. |
| Fehér (`--white`) | `#ffffff` | Kártyák és űrlapok. |
| Másodlagos szöveg (`--muted`) | `#657369` | Leírások és magyarázatok. |
| Hiba (`--danger`) | `#ac3d39` | Hibajelzések, lemondási műveletek. |

Az alap betűcsalád a `Segoe UI`, tartalék betűcsaládok az Inter, az Arial és a rendszer sans-serif betűtípusa. A címsorok, árak és műveleti gombok vizuálisan elkülönülnek a leíró szövegektől.

### 4.2. Katalógusoldal

A kezdőlap egy rövid bemutatkozó nyitóblokkból, keresőből, kategóriaszűrőből és növénykártyákból áll. A találati darabszám a szűréshez igazodik. A kártyákra kattintva a kiválasztott növény adatlapja nyílik meg.

Az oldal elrendezésének sematikus vázlata (nem képernyőkép):

```text
+----------------------------------------------------------------+
| Orna Rentals      Növények       Szerepkör szerinti navigáció    |
+----------------------------------------------------------------+
| Bemutatkozó szöveg és katalógusgomb     | Trópusi illusztráció    |
+----------------------------------------------------------------+
| Katalógus                                        Találatszám  |
| [ Keresés                              ] [ Kategóriaválasztó ] |
+--------------------+--------------------+----------------------+
| Teljes növénykép   | Teljes növénykép   | Teljes növénykép     |
| Növénynév          | Növénynév          | Növénynév            |
| Latin név          | Latin név          | Latin név            |
| Magasság, kaspó    | Magasság, kaspó    | Magasság, kaspó      |
| Rövid leírás       | Rövid leírás       | Rövid leírás         |
| Napi díj           | Napi díj           | Napi díj             |
+--------------------+--------------------+----------------------+
| További növénykártyák                                          |
+----------------------------------------------------------------+
| Lábléc                                                         |
+----------------------------------------------------------------+
```

A kártyák sorrendje és tartalmi szerkezete egységes: növényfotó, magyar név, latin név, méretadatok, rövid ismertető és napi bérleti díj. A képeken nincs ráégetett felirat. Az `object-fit: contain` beállítás miatt az eltérő arányú képek nem vágódnak le; a teljes növény és a kaspó látható. A rögzített magasságú képterület szükség esetén üres helyet hagy a kép mellett. A kártyák rugalmas belső elrendezése az alsó ársort azonos vonalhoz igazítja; a rövid ismertető legfeljebb két sorban jelenik meg. A teljes leírás az adatlapon olvasható.

A backend nem tárol külön magyar nevet, latin nevet, magasságot vagy kaspóátmérőt. A `CatalogPage` a `name` végén szereplő zárójeles latin nevet és a `description` ismert szövegmintáiból a méreteket választja külön. A hiányzó adatot nem kell mesterségesen pótolni. A katalógus az aktív növényeket listázza; a keresés a névben történik, a kategóriaszűrés a `plant_category_id` mezőn alapul.

### 4.3. Növényadatlap és bérlési űrlap

```text
+----------------------------------------------------------------+
| Vissza a növényekhez                                            |
+--------------------------------+-------------------------------+
| Növénykép                      | Foglalás                      |
|                                | [ Kezdőnap ] [ Visszaadás ]   |
| Kategória és növénynév          | [ Mennyiség ]                |
| Teljes leírás                  | [ Megjegyzés ]               |
| Készlet és napi díj            | Szabad készlet visszajelzés  |
|                                | Becsült teljes bérleti díj   |
|                                | [ Bérlési igény leadása ]     |
+--------------------------------+-------------------------------+
```

Az adatlap bemutatja a növény képét, kategóriáját, teljes leírását, készletét és napi árát. A foglalási űrlapon a kezdőnap, a visszaadás napja, a mennyiség és az opcionális megjegyzés adható meg.

Az időszak módosításakor a felület ellenőrzi a szerver által közölt szabad készletet. Megjeleníti a bérelt napok, a darabszám és a napi ár alapján kalkulált díjat. A végleges összeget a backend számítja a foglaláskori ár alapján. Hibás időszak, elégtelen készlet vagy folyamatban lévő kérés esetén a foglalási művelet nem indítható. Vendégként a belépésre, nem ügyfél szerepkörben pedig az ügyfélfiók szükségességére hívja fel a figyelmet az oldal.

### 4.4. Hitelesítési és bérlési oldalak

A belépési és regisztrációs oldalak központi űrlapkártyát használnak. Regisztrációkor név, e-mail-cím, jelszó és jelszó-megerősítés szükséges. A bejelentkezési felületen e-mail-cím és jelszó adható meg.

A **Bérléseim** oldalon az ügyfél a saját bérléseinek időszakát, állapotát, tételeit, mennyiségét, foglaláskori árát és teljes díját látja. A lemondási gomb csak a lemondható állapotokban érhető el. Lemondás előtt megerősítést kér a felület. Üres bérléslista esetén tájékoztatást és a katalógushoz vezető hivatkozást jelenít meg.

### 4.5. Munkatársi és adminisztrátori oldalak

| Oldal | Elrendezés és műveletek |
| --- | --- |
| Bérléskezelés | Összesítő számlálók, kereső, állapotszűrő és bérléskártyák. Az adott állapot szerint jelenik meg a jóváhagyás, indítás, befejezés vagy lemondás. |
| Növénykezelés | Létrehozó/szerkesztő űrlap és kereshető növénylista. Név, kategória, leírás, napi ár, készlet, aktív állapot és képkezelés. |
| Kategóriák | Név- és leírásmezőt tartalmazó űrlap, kategórialista és szerkesztési lehetőség. |
| Felhasználók | Új munkatárs űrlapja és név/e-mail alapján kereshető fióklista, a szerepkör megjelenítésével. |

Az adminisztrációs oldalak tágabb képernyőn egymás melletti szerkesztő- és listapaneleket, kisebb képernyőn egymás alatti paneleket használnak. A backend által tiltott műveletekhez a felületen nincs megfelelő vezérlő; a felhasználói szerepkörök tetszőleges átírására nincs űrlap.

### 4.6. Reszponzív elrendezés

A katalógus rácsa nagy képernyőn három oszlopos, legfeljebb 950 px szélességnél kétoszlopos, legfeljebb 640 px szélességnél egyoszlopos. A kártya képterülete ennek megfelelően 380, 360, illetve 390 px magas, levágás nélküli képméretezéssel. A növényadatlap 950 px alatt egy oszlopba rendezi a bemutató- és foglalási részt. A szűrők és űrlapmezők kisebb képernyőn egymás alá kerülnek. Az adminisztrátori kétpaneles elrendezés 1050 px alatt egyoszlopossá válik.

A megjelenés CSS-rácsra, Flexboxra és media query szabályokra épül. A szöveges címkék, címsorok, űrlapmezőkhöz rendelt feliratok és a szöveges állapotjelzések segítik az értelmezhetőséget. A vizsgaremek nem állít külön, teljes körű akadálymentességi auditot.

## 5. Felhasználói folyamatok

```mermaid
flowchart TD
    A["Katalógus"] --> B["Növényadatlap"]
    B --> C["Időszak és mennyiség kiválasztása"]
    C --> D{"Ügyfél bejelentkezett?"}
    D -->|"Nem, vendég"| E["Bejelentkezés / regisztráció"]
    E --> B
    D -->|"Igen"| F{"Van elegendő szabad készlet?"}
    D -->|"Más szerepkör"| G["Foglalás nem engedélyezett"]
    F -->|"Nem"| C
    F -->|"Igen"| H["Bérlési igény leadása"]
    H --> I["Bérléseim: jóváhagyásra vár"]
    I --> J["Munkatársi jóváhagyás"]
    J --> K["Indítás és befejezés"]
```

A fenti ábra a normál ügyfélfolyamatot és a sikeres munkatársi feldolgozást mutatja. A lemondás és az engedélyezett állapotváltások részletes szabályai a [backend dokumentációban](backend.md) találhatók.

## 6. Adatkezelés és visszajelzések

Az `AuthService` induláskor lekéri a `/api/v1/me` végpontot, és a válasz alapján tárolja a felületen megjelenítendő fiókadatokat. Bejelentkezés, regisztráció és kijelentkezés előtt gondoskodik a CSRF-süti lekéréséről. A bejelentkezett állapot munkameneten alapul; a frontend nem tárol kézzel API-hozzáférési tokent.

Az API-szolgáltatás a backend JSON-válaszait TypeScript-típusokkal kezeli. Az oldalak a betöltési állapotot, a sikeres mentést, a hiányzó adatokat és a hibás kéréseket külön visszajelzéssel jelenítik meg. Az űrlapok a kötelező mezőket kliensoldalon ellenőrzik, a backend pedig a hiteles adatellenőrzést és az üzleti szabályok érvényesítését végzi. Folyamatban lévő mentésnél a kapcsolódó művelet gombja letiltható, így elkerülhető a véletlen többszörös beküldés.

## 7. Hatókör és ellenőrzés

A jelenlegi felület tartalmazza a nyilvános katalógust, a bejelentkezést és regisztrációt, a bérlési igény leadását, az ügyfél saját bérléseit, valamint a munkatársi és adminisztrátori kezelőfelületeket. Nincs külön kosár, online fizetési, számlázási vagy szállítási űrlap; ezek nem részei a jelenlegi megvalósításnak.

A felhasználói folyamatokat és jogosultságokat a fejlesztő visszajelzése szerint korábban sikeresen ellenőrizték. Az Angular alkalmazás fordítási ellenőrzésének parancsa a `web` mappából az `npm run build`. A dokumentáció elkészítésekor nem történt új build vagy kézi tesztelés. A működő felület forráskódja nem változott.

Kapcsolódó dokumentumok: [Telepítés](../README.md), [Backend](backend.md), [REST API](../api/README.md), [Katalógus](katalogus.md).
