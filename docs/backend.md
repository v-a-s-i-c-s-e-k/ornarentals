# Orna Rentals – Backend műszaki dokumentáció

## 1. Cél és rendszerfelépítés

A Laravel backend feladata a növénykatalógus, a felhasználói fiókok és a bérlések adatainak tárolása és kezelése. A kliens felé verziózott REST API-t biztosít. Az alkalmazás a böngészőből érkező kéréseket ellenőrzi, alkalmazza az üzleti szabályokat, majd JSON-választ küld.

| Réteg | Megvalósítás |
| --- | --- |
| Adatbázis | MariaDB, Laravel migrációk és Eloquent modellek |
| HTTP API | `backend/routes/api.php`, alapútvonal: `/api/v1` |
| Üzleti logika | `app/Http/Controllers/` és a modellek metódusai |
| Hitelesítés | Laravel Sanctum, `web` guard, munkamenetsüti és CSRF-védelem |
| Jogosultság | `auth:sanctum` és `CheckRole` middleware |
| Képtárolás | Laravel `public` storage disk és `storage:link` |
| Tesztelés | PHPUnit és külön fejlesztői PowerShell-integrációs teszt |

A backend egyszerű, MVC-alapú API-szerkezetet követ. A megjelenítési réteget a külön Angular alkalmazás valósítja meg; a backend nem állít elő HTML-oldalakat a katalógushoz.

```mermaid
flowchart TD
    A["Angular kliens"] -->|"HTTP-kérés"| B["API útvonal"]
    B --> C["Hitelesítés és szerepkör-ellenőrzés"]
    C --> D["Vezérlő és bemeneti ellenőrzés"]
    D --> E["Eloquent modell és üzleti szabályok"]
    E <--> F[("MariaDB")]
    D --> G["JSON-válasz"]
    G --> A
    D -->|"Kép feltöltése / törlése"| H["Nyilvános képtároló"]
```

A nyilvános végpontokon nincs szükség bejelentkezésre. A védett végpontokon a hitelesítés és a szerepkör ellenőrzése megelőzi az üzleti műveletet.

## 2. Adatbázisterv

### 2.1. Üzleti táblák

A rendszer öt üzleti táblát használ. A táblák szerkezetét Laravel migrációk hozzák létre; az `id` mezők automatikusan növekvő elsődleges kulcsok. Mind az öt táblához tartozik `created_at` és `updated_at` időbélyeg.

| Tábla | Rendeltetés |
| --- | --- |
| `users` | Ügyfelek, munkatársak és adminisztrátorok fiókjai. |
| `plant_categories` | A növények csoportosítására szolgáló kategóriák. |
| `plants` | Bérelhető növényfajták, árak, készletek és képhivatkozások. |
| `rentals` | Egy ügyfél bérlési igényének időszaka, állapota és megjegyzése. |
| `rental_items` | A bérléshez tartozó növény, mennyiség és foglaláskori napi ár. |

### 2.2. Kapcsolati ábra

```mermaid
erDiagram
    users ||--o{ rentals : "bérlései"
    plant_categories ||--o{ plants : "növényei"
    rentals ||--o{ rental_items : "tételei"
    plants ||--o{ rental_items : "bérlési tételei"

    users {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        varchar role
    }
    plant_categories {
        bigint id PK
        varchar name UK
        text description
    }
    plants {
        bigint id PK
        bigint plant_category_id FK
        varchar name
        text description
        decimal daily_price
        int stock_quantity
        varchar image_path
        boolean is_active
    }
    rentals {
        bigint id PK
        bigint user_id FK
        date start_date
        date end_date
        varchar status
        text notes
    }
    rental_items {
        bigint id PK
        bigint rental_id FK
        bigint plant_id FK
        int quantity
        decimal daily_price_at_booking
    }
```

Az ábra az üzleti adatmodellt és a fő mezőket mutatja. Az Eloquent és a Laravel által kezelt további technikai mezőket a következő rész tartalmazza.

| Kapcsolat | Számosság | Külső kulcs |
| --- | --- | --- |
| Felhasználó → bérlés | Egy–több (1:N): egy felhasználóhoz nulla vagy több bérlés tartozhat. | `rentals.user_id` |
| Kategória → növény | Egy–több (1:N): egy kategóriához nulla vagy több növény tartozhat. | `plants.plant_category_id` |
| Bérlés → bérlési tétel | Egy–több (1:N): egy bérléshez több tétel rendelhető. Az API jelenleg egy tétellel hoz létre bérlést. | `rental_items.rental_id` |
| Növény → bérlési tétel | Egy–több (1:N): ugyanaz a növényfajta több bérlésben szerepelhet. | `rental_items.plant_id` |

A bérlések és a növények közötti több–több kapcsolatot az `rental_items` kapcsolótábla valósítja meg. A tábla tárolja az adott bérlésben szereplő növény mennyiségét és foglaláskori árát is. Az egyedi `(rental_id, plant_id)` összetett megszorítás megakadályozza, hogy ugyanaz a növény egy bérlésben több külön tételként szerepeljen.

### 2.3. Mezők és megszorítások

Az alábbi típusok a Laravel migrációk MariaDB-ben használt logikai megfelelői. Az elsődleges és külső kulcsok előjel nélküli `BIGINT` mezők. A közös időbélyegek minden üzleti táblában megtalálhatók.

#### `users`

| Mező | Típus | Megszorítás / jelentés |
| --- | --- | --- |
| `id` | BIGINT | Elsődleges kulcs. |
| `name` | VARCHAR(255) | Felhasználó neve, kötelező. |
| `email` | VARCHAR(255) | Kötelező, egyedi. |
| `email_verified_at` | TIMESTAMP | Lehet üres; a jelenlegi alkalmazás nem végez e-mail-verifikációt. |
| `password` | VARCHAR(255) | Jelszóhash; nem nyílt szövegű jelszó. |
| `remember_token` | VARCHAR(100) | Laravel technikai mező, lehet üres. |
| `role` | VARCHAR(20) | Alapérték: `customer`. A kezelt szerepkörök: `customer`, `associate`, `admin`. |

#### `plant_categories`

| Mező | Típus | Megszorítás / jelentés |
| --- | --- | --- |
| `id` | BIGINT | Elsődleges kulcs. |
| `name` | VARCHAR(100) | Kötelező, egyedi kategórianév. |
| `description` | TEXT | Opcionális leírás. |

#### `plants`

| Mező | Típus | Megszorítás / jelentés |
| --- | --- | --- |
| `id` | BIGINT | Elsődleges kulcs. |
| `plant_category_id` | BIGINT | Külső kulcs a `plant_categories.id` mezőre. |
| `name` | VARCHAR(150) | Kötelező növénynév. A bemutatóadatok magyar és latin nevet tartalmaznak. |
| `description` | TEXT | Opcionális leírás; a bemutatókatalógusban itt szerepel a magasság és a kaspó mérete is. |
| `daily_price` | DECIMAL(10,2) | Napi bérleti díj forintban, nemnegatív érték. |
| `stock_quantity` | INT UNSIGNED | Készlet darabszáma, alapérték: 0. |
| `image_path` | VARCHAR(255) | A nyilvános képtárolóhoz viszonyított útvonal, lehet üres. |
| `is_active` | BOOLEAN | Alapérték: igaz; a nyilvános katalógusban megjelenhet-e a növény. |

#### `rentals`

| Mező | Típus | Megszorítás / jelentés |
| --- | --- | --- |
| `id` | BIGINT | Elsődleges kulcs. |
| `user_id` | BIGINT | Külső kulcs a `users.id` mezőre. |
| `start_date` | DATE | Bérlési időszak kezdete, kötelező. |
| `end_date` | DATE | Visszaadás napja, kötelező; a kezdőnapnál későbbi. |
| `status` | VARCHAR(20) | Alapérték: `requested`; a megengedett állapotokat a backend szabályozza. |
| `notes` | TEXT | Opcionális ügyfélmegjegyzés. |

#### `rental_items`

| Mező | Típus | Megszorítás / jelentés |
| --- | --- | --- |
| `id` | BIGINT | Elsődleges kulcs. |
| `rental_id` | BIGINT | Külső kulcs a `rentals.id` mezőre. |
| `plant_id` | BIGINT | Külső kulcs a `plants.id` mezőre. |
| `quantity` | INT UNSIGNED | Bérelni kívánt darabszám; a bemeneti ellenőrzés szerint legalább 1. |
| `daily_price_at_booking` | DECIMAL(10,2) | A bérlési igény létrehozásakor érvényes napi ár. |

A külső kulcsok `restrictOnDelete()` szabályt használnak, ezért hivatkozott üzleti rekord nem törölhető közvetlenül. A növények kivezetése az `is_active` mező módosításával történik, így a korábbi bérlések előzményei megőrizhetők.

A szerepkörök, a bérlési állapotok, a dátumok és az üzleti értéktartományok ellenőrzését az alkalmazás végzi; a szerepkör és az állapot nem adatbázis-ENUM mező. A magasság, a latin név és a kaspóátmérő számára nincs külön adatbázisoszlop. A `total_price` és az `image_url` számított modellattribútumok, nem tárolt mezők.

### 2.4. Technikai táblák

A Laravel migrációk létrehozzák a `password_reset_tokens`, `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs` és `personal_access_tokens` táblákat is. Ezek a keretrendszer technikai működését szolgálják, nem részei a bérlés üzleti adatmodelljének. A helyi példakonfiguráció fájlalapú munkamenetet és gyorsítótárat használ; a token- és jelszó-visszaállítási táblák megléte önmagában nem jelent nyilvános tokenkezelési vagy jelszó-visszaállítási funkciót.

## 3. Backend komponensek

| Vezérlő | Feladat |
| --- | --- |
| `AuthController` | Regisztráció, be- és kijelentkezés, saját fiók adatainak lekérése. |
| `PlantCategoryController` | Kategóriák listázása, létrehozása és módosítása. |
| `PlantController` | Nyilvános és adminisztrátori növénylista, adatlap, szabad készlet, növények és képek kezelése. |
| `RentalController` | Saját és összes bérlés, új igény, jóváhagyás, engedélyezett állapotváltások és lemondás. |
| `UserController` | Felhasználók listázása, munkatársi fiók létrehozása. |

Az Eloquent modellek: `User`, `PlantCategory`, `Plant`, `Rental`, `RentalItem`. A `CheckRole` middleware a bejelentkezett felhasználó szerepkörét ellenőrzi. Az alias és a Sanctum munkamenet-alapú API middleware beállítása a `backend/bootstrap/app.php` fájlban található.

A konzolparancsok és az `OrnaCatalogSeeder` a bemutatóadatok kezelését szolgálják. Ezek nem nyilvános API-műveletek. Részletes leírásuk: [Katalógus](katalogus.md).

## 4. Bérlésfolyamat és üzleti szabályok

### 4.1. Bérlési igény

1. Az ügyfél kiválaszt egy aktív növényfajtát, a kezdőnapot, a visszaadás napját és a darabszámot.
2. A szerver ellenőrzi a megadott időszakot és a szabad készletet.
3. Az új bérlés `requested` állapotban jön létre. A napi ár ekkor rögzül a bérlési tételben.
4. A munkatárs a készlet ismételt ellenőrzése után jóváhagyhatja vagy lemondhatja a bérlést.
5. A jóváhagyott bérlés aktiválható, majd befejezhető. A lemondott és befejezett bérlések előzményként megmaradnak.

Egy API-kérés jelenleg egyetlen növényfajtát és annak mennyiségét tartalmazza. Az adatbázis szerkezete több tételt is támogat, de a jelenlegi felület és API nem tartalmaz többnövényes kosarat.

### 4.2. Állapotátmenetek

```mermaid
stateDiagram-v2
    [*] --> requested
    requested --> approved: Jóváhagyás
    requested --> cancelled: Lemondás
    approved --> active: Indítás
    approved --> cancelled: Lemondás
    active --> completed: Befejezés
    completed --> [*]
    cancelled --> [*]
```

| Állapot | Magyar megnevezés | Készletet foglal? |
| --- | --- | --- |
| `requested` | Jóváhagyásra vár | Nem |
| `approved` | Jóváhagyva | Igen |
| `active` | Folyamatban | Igen |
| `completed` | Befejezve | Nem |
| `cancelled` | Lemondva | Nem |

A jóváhagyás és a munkatársi állapotváltások csak munkatárs vagy adminisztrátor számára engedélyezettek. Az ügyfél a saját, jóváhagyásra váró bérlését, illetve a még el nem kezdődött jóváhagyott bérlését mondhatja le. Az aktív bérlés az alkalmazásban befejezhető; a lezárt állapotokból nincs visszalépés.

A munkatárs a jelenlegi szabályok szerint a jóváhagyott bérlést a kezdőnap előtt is aktiválhatja. Az időpontok ellenőrzése a bérlés létrehozásakor történik, az állapotátmenetnek nincs külön kezdőnapi korlátozása.

### 4.3. Díjszámítás

A visszaadás napja nem fizetendő. A kezdőnap a bérelt időszak része, a zárónap nem. A kezdőnap nem lehet korábbi az aktuális napnál; a zárónapnak későbbinek kell lennie.

```text
Bérelt napok = visszaadás napja - kezdőnap
Teljes bérleti díj = bérelt napok × a tételek napi díjainak összege
Tétel napi díja = mennyiség × foglaláskori napi ár
```

Példa: 2 darab, napi 6 900 Ft-os növény bérlése három napra 41 400 Ft. A foglaláskori napi ár rögzítése miatt egy későbbi katalógusár-változás nem módosítja a már létrehozott bérlés díját. A backend a `total_price` attribútumot két tizedesjegyű szövegként adja vissza.

### 4.4. Időszakos készletkezelés

A `Plant` modell a megadott időszakban átfedő, jóváhagyott és aktív bérléseket veszi figyelembe. A kezdőnapon növeli, a visszaadás napján csökkenti a foglalt mennyiséget. Az időrendi változásokból meghatározza a legnagyobb egyidejű foglalást; ezt vonja le a teljes készletből.

A számítás így nem adja egyszerűen össze az összes, különböző időpontban lefoglalt mennyiséget. A közvetlenül egymást követő bérlések nem fedik egymást. A jóváhagyás ismét ellenőrzi a szabad kapacitást. A bérlések létrehozásakor, jóváhagyásakor, állapotváltásakor és a növényadatok készletet érintő módosításakor tranzakciók és sorzárolások segítik az ütközések kezelését. A készlet nem csökkenthető a szükséges, már lekötött mennyiség alá.

## 5. Hitelesítés, jogosultságok és adatvédelem

| Művelet | Vendég | Ügyfél | Munkatárs | Adminisztrátor |
| --- | --- | --- | --- | --- |
| Aktív növények és kategóriák lekérése | Igen | Igen | Igen | Igen |
| Szabad készlet lekérése | Igen | Igen | Igen | Igen |
| Saját bérlés létrehozása, listázása, lemondása | Nem | Igen | Nem | Nem |
| Összes bérlés kezelése | Nem | Nem | Igen | Igen |
| Növény- és kategóriakezelés | Nem | Nem | Nem | Igen |
| Felhasználók listázása, munkatárs felvétele | Nem | Nem | Nem | Igen |

A nyilvános regisztráció mindig ügyfélfiókot hoz létre. A `User` modellben a `role` nem szerepel a tömegesen kitölthető mezők között. A munkatársi fiók szerepkörét a backend állítja be. Az alkalmazásnak nincs nyilvános szerepkör-módosító API-ja.

A Sanctum a böngészős munkamenetet használja. Az Angular lekéri a CSRF-sütit, majd a bejelentkezés után a munkamenetsütivel küldi a kéréseket. A kliensoldali útvonalvédelem mellett a szerver is minden védett műveletnél ellenőrzi a jogosultságot. Az ügyfél csak saját bérléseit érheti el. A jelszavakat a Laravel hasheli, a fióklistában és a saját profil válaszában nem ad vissza jelszóhasht. A bejelentkezés és regisztráció végpontja sebességkorlátozott.

A képfeltöltés csak adminisztrátor számára engedélyezett. Az elfogadott formátum JPEG, PNG és WebP, a felső mérethatár 2048 KB. A kép a Laravel nyilvános tárhelyére kerül; az adatbázis az útvonalat tárolja. A már nem használt feltöltött kép eltávolítható. A katalógusképek forrásállományai külön, a verziókövetett seeder-mappában találhatók.

Az adatbázis-kapcsolat és az alkalmazás kulcsa a Gitből kizárt `.env` fájlban marad. A helyi fejlesztői konfiguráció nem éles környezetre készült.

A részletes végpontlista, HTTP-válaszkódok és JSON-kérésminták a [REST API dokumentációban](../api/README.md) találhatók.

## 6. Tesztelés

Az automatizált PHPUnit-csomag (`backend/tests/Feature/BackendRulesTest.php` és a kapcsolódó tesztek) az alábbi területeket vizsgálja:

- a foglaláskori ár és a bérelt napok alapján számított díj;
- a vendég, az ügyfél, a munkatárs és az adminisztrátor jogosultságai;
- a regisztráció és bejelentkezés kötelező mezői;
- a védett végpontok middleware-beállításai;
- a szerepkör tömeges módosításának tiltása, a nyilvános készletlekérdezés és az API állapotellenőrző végpontja.

A fejlesztő által közölt legutóbbi backendfuttatás eredménye **19 sikeres teszt, 43 ellenőrzés**. A tesztcsomag nem használ `RefreshDatabase` traitet, és nem állítja vissza a helyi fejlesztői adatbázist. Ez az eredmény a korábbi futtatást rögzíti, nem egy újonnan végrehajtott ellenőrzést.

Későbbi backendmódosítás esetén, a `backend` mappából:

```powershell
php artisan test
```

A verziókövetett `backend/tests/Manual/backend_vegso_ellenorzes.ps1` szkript működő Laravel szervert, helyi MariaDB-t és az előkészített `admin@orna.test` tesztadminisztrátori fiókot igényli. A képfeltöltési ellenőrzéshez `curl.exe` szükséges; a szkript a jelszót futáskor kéri be. A szkript tesztfelhasználókat és bérléseket hoz létre, a tesztnövényt inaktiválja, és nem törli automatikusan az összes létrejött rekordot. Kizárólag fejlesztői tesztadatbázison használható. A teljes alkalmazás böngészős és jogosultsági ellenőrzése a fejlesztő visszajelzése szerint korábban sikeresen megtörtént.

## 7. Üzembe helyezés és a jelenlegi megvalósítás határai

A telepítési útmutató a [README](../README.md) fájlban található. A működéshez megfelelő MariaDB- és Sanctum-beállítások, létrehozott migrációk és a képekhez szükséges `public/storage` hivatkozás kellenek. Éles használat esetén a helyi fejlesztői beállításokat felül kell vizsgálni: HTTPS, biztonságos hitelesítő adatok, megfelelő naplózás, mentés, valamint `APP_DEBUG=false` szükséges.

A vizsgaremek jelenlegi funkciókörében nincs online fizetés, számlázás, jelszó-visszaállítási felület, e-mail-verifikáció vagy külön szállítási adatmodell. A szállítást és elhelyezést a bérléshez kapcsolódóan külön egyeztetik. Ezeket a folyamatokat nem állítjuk be elkészült alkalmazásfunkcióként, és a jelenlegi bérlési folyamat nem igényli a megvalósításukat.
