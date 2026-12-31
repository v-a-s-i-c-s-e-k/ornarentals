# Orna Rentals

Az Orna Rentals dísznövények időszakos bérlését kezelő webalkalmazás. A rendszer nagyméretű trópusi növények, beltéri fák és pálmák bemutatókatalógusát, az ügyfélfoglalásokat és a bérlések munkatársi kezelését egyesíti. A napi bérleti díj a növényt és a dekoratív kaspót tartalmazza; a szállítás külön egyeztetendő.

## Funkciók és szerepkörök

| Szerepkör | Elérhető funkciók |
| --- | --- |
| Vendég | Katalógus böngészése, keresés, kategóriaszűrés, növényadatlap, szabad készlet ellenőrzése, regisztráció és bejelentkezés. |
| Ügyfél (`customer`) | Bérlési igény leadása időszak és mennyiség alapján, saját bérlések és díjak megtekintése, a megengedett bérlések lemondása. |
| Munkatárs (`associate`) | Összes bérlés megtekintése, keresése és szűrése, jóváhagyás, aktiválás, befejezés, lemondás az engedélyezett állapotok szerint. |
| Adminisztrátor (`admin`) | Munkatársi funkciók, növények és kategóriák létrehozása és módosítása, készlet- és árkezelés, növényképek kezelése, felhasználók listázása és munkatársi fiók létrehozása. |

A bemutatókatalógus alapértelmezett tartalma 3 kategória és 15 növény, köztük három, megközelítőleg 7–8 méteres óriáspálma. A képek fotóhatású, MI-vel készített illusztrációk; a feltüntetett méretek, készletek és árak demonstrációs adatok.

## Technológiák

| Terület | Technológia |
| --- | --- |
| Backend | PHP 8.5, Laravel 13, Laravel Sanctum |
| Frontend | Angular 22, TypeScript 6, HTML, SCSS, RxJS |
| Adatbázis | MariaDB 12.3 |
| Adatátvitel | HTTP REST API, JSON |
| Fejlesztői környezet | Windows, PowerShell, Composer 2, Node.js 24, npm 12 |
| Verziókezelés | Git, GitHub |

## Rendszerfelépítés

```mermaid
flowchart LR
    A["Böngésző / Angular"] <-->|"HTTP / JSON"| B["Laravel REST API"]
    B <-->|"Eloquent / SQL"| C[("MariaDB")]
    B --> D["Nyilvános képtároló"]
    A -->|"Növényképek betöltése"| D
```

A felhasználói felület az Angular alkalmazásban fut. A Laravel API végzi az adatok ellenőrzését, az üzleti szabályok és jogosultságok érvényesítését, valamint az adatbázis kezelését. A frontend nem kapcsolódik közvetlenül a MariaDB-hez.

A bejelentkezés munkamenet-alapú Sanctum-hitelesítéssel történik. A bérlési díj a bérelt napok, a mennyiség és a foglaláskori napi ár alapján számítódik. A jóváhagyott és aktív bérlések a megadott időszakra foglalják a készletet.

## Projektstruktúra

| Útvonal | Tartalom |
| --- | --- |
| `backend/app/Http/Controllers/` | API-vezérlők és üzleti műveletek |
| `backend/app/Http/Middleware/` | Szerepkör-ellenőrzés |
| `backend/app/Models/` | Eloquent adatmodellek |
| `backend/app/Console/Commands/` | Katalógushoz kapcsolódó Artisan-parancsok |
| `backend/database/migrations/` | Adatbázistáblák és kapcsolatok |
| `backend/database/seeders/` | Bemutatókatalógus és forrásképek |
| `backend/routes/api.php` | REST API végpontjai |
| `backend/tests/` | Automatizált és manuális integrációs tesztek |
| `web/src/app/` | Angular oldalak, útvonalak és szolgáltatások |
| `web/src/styles.scss` | A webalkalmazás közös stílusai |
| `api/` | API-dokumentáció és kérésminták |
| `docs/` | Backend-, frontend- és katalógusdokumentáció |

## Fejlesztői környezet előkészítése

A telepítési útmutató új, helyi fejlesztői példány létrehozására szolgál. Már működő környezetben csak a szükséges lépéseket kell elvégezni; az adatbázist és a meglévő `.env` fájlt nem kell újra létrehozni.

### 1. Projekt letöltése

```powershell
git clone https://github.com/v-a-s-i-c-s-e-k/ornarentals.git
cd ornarentals
```

### 2. MariaDB előkészítése

Mindkét fejlesztő a saját gépén futtatja a helyi MariaDB-adatbázist. A MariaDB-konzolban rendszergazdai jogosultsággal, új környezet esetén:

```sql
CREATE DATABASE IF NOT EXISTS orna_rentals_dev
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'orna_dev'@'localhost'
IDENTIFIED BY 'SAJAT_EROS_JELSZO';

CREATE USER IF NOT EXISTS 'orna_dev'@'127.0.0.1'
IDENTIFIED BY 'SAJAT_EROS_JELSZO';

GRANT ALL PRIVILEGES ON orna_rentals_dev.*
TO 'orna_dev'@'localhost';

GRANT ALL PRIVILEGES ON orna_rentals_dev.*
TO 'orna_dev'@'127.0.0.1';
```

A `SAJAT_EROS_JELSZO` helyére saját jelszó kerül. Ha az adatbázis-felhasználó már létezik, a meglévő jelszavát és jogosultságait kell használni vagy rendszergazdaként megfelelően beállítani.

### 3. Backend telepítése

A projekt gyökeréből:

```powershell
cd backend
composer install

if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
    php artisan key:generate
}
```

A `backend/.env` fájlban az adott gép MariaDB-kapcsolatát és a helyi frontend címét kell megadni. Példa:

```dotenv
APP_ENV=local
APP_URL=http://127.0.0.1:8000
DB_CONNECTION=mariadb
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=orna_rentals_dev
DB_USERNAME=orna_dev
DB_PASSWORD=SAJAT_EROS_JELSZO
SESSION_DRIVER=file
SESSION_DOMAIN=null
SANCTUM_STATEFUL_DOMAINS=127.0.0.1:4200,127.0.0.1:8000
```

A meglévő `APP_KEY` értékét meg kell őrizni. Új `.env` fájl esetén a kulcsot az előző parancs hozza létre. A jelszót és a kulcsot tartalmazó `.env` nem kerülhet a GitHubra.

A táblák és a képek nyilvános eléréséhez szükséges hivatkozás létrehozása:

```powershell
php artisan migrate
php artisan storage:link
```

Ha a képtároló hivatkozása már létezik, nem szükséges újra létrehozni. Meglévő adatbázison nem használunk `migrate:fresh` parancsot.

### 4. A bemutatókatalógus betöltése

**Csak új, üres katalógus esetén** futtasd az alapadatok betöltését:

```powershell
php artisan db:seed
```

Ez a három növénykategóriát és a 12 alapnövényt tölti be a Gitben tárolt képekkel együtt. Felhasználói fiókot nem hoz létre.

A teljes, 15 növényes bemutatókatalógushoz a három óriáspálmát is fel kell venni:

```powershell
php artisan orna:add-giant-palms
php artisan orna:add-giant-palms --apply
```

Az első parancs előnézetet ad, a második megerősítést kér. A parancs csak a helyi `orna_rentals_dev` MariaDB/MySQL-adatbázison működik, és a már meglévő óriáspálmákat nem veszi fel ismét.

A `db:seed` meglévő katalógus esetén visszaállíthatja az alapnövények árát, készletét, leírását, képhivatkozását és aktív állapotát. Ezért már használt adatbázison ne futtasd szükségtelenül.

**A `php artisan orna:demo-catalog --apply` nem a normál telepítés része.** Ez a korábbi fejlesztői adatállomány rendezésére készült, és törölheti a bérléseket, a növényeket, valamint ügyfélfiókokat. Részletek: [Katalógus](docs/katalogus.md).

### 5. Backend indítása

```powershell
php artisan serve --host=127.0.0.1 --port=8000
```

Az API állapotellenőrző végpontja: `http://127.0.0.1:8000/api/v1/health`.

### 6. Angular telepítése és indítása

Másik PowerShell-ablakban, a projekt gyökeréből:

```powershell
cd web
npm ci
npm start
```

A webalkalmazás címe: `http://127.0.0.1:4200`.

A fejlesztői proxy az `/api/**` és a `/sanctum/**` kéréseket a Laravel szerverhez továbbítja. A böngészőben következetesen a `127.0.0.1` címet kell használni. A frontend és a backend külön terminálban fut.

### 7. Az első adminisztrátori fiók

A nyilvános regisztráció csak ügyfélfiókot hoz létre. A katalógusseeder nem készít felhasználókat és nem állít be alapértelmezett jelszót.

Új helyi környezetben, ha még nincs adminisztrátor, a fejlesztő egy erre a célra létrehozott fiókot emelhet adminisztrátori szerepkörbe. Először regisztráljon a saját, kizárólag helyi adminfióknak szánt címmel (például `admin@orna.test`) és saját erős jelszóval. Ezután a `backend` mappából indítsa a Tinkert:

```powershell
php artisan tinker
```

A Tinkerben, kizárólag a frissen létrehozott helyi adminfiókra:

```php
$user = \App\Models\User::where('email', 'admin@orna.test')->where('role', 'customer')->firstOrFail();
$user->role = 'admin';
$user->save();
exit
```

A példacím helyére szükség esetén a saját fiók e-mail-címe kerül. Kijelentkezés és újrabejelentkezés után megjelenik az adminisztrátori navigáció. Az adminisztrátor a **Felhasználók** oldalon vehet fel munkatársakat. Meglévő adminisztrátor esetén ezt a lépést nem kell elvégezni.

## Tesztelés

A projekt automatizált backendtesztjei a díjszámítást, a végpontok és szerepkörök jogosultságait, a bemeneti ellenőrzést és az API működőképességét vizsgálják.

A legutóbbi, katalógusbővítés utáni, fejlesztő által közölt backendteszt-eredmény: **19 sikeres teszt, 43 ellenőrzés**. Az ügyfél-, munkatársi és adminisztrátori folyamatok korábbi kézi ellenőrzése is sikeres volt a fejlesztő visszajelzése alapján. A dokumentáció aktualizálása során nem történt új tesztfuttatás.

A tesztek futtatási parancsai későbbi forráskód-módosítások ellenőrzéséhez, külön-külön a projekt gyökeréből:

```powershell
cd backend
php artisan test
```

```powershell
cd web
npm run build
```

A Git-tároló tartalmazza a `backend/tests/Manual/backend_vegso_ellenorzes.ps1` integrációs tesztszkriptet is. Ez adatokat hoz létre, ezért csak helyi tesztelésre használható. Az automatizált tesztek nem futtatnak adatbázis-visszaállítást. A meglévő fejlesztői MariaDB-n nem használunk `migrate:fresh` vagy `RefreshDatabase` megoldást.

## Dokumentáció

- [Backend – rendszerfelépítés, adatbázisterv és üzleti szabályok](docs/backend.md)
- [Frontend – oldalterv, megjelenés és működés](docs/frontend.md)
- [Katalógus – növényadatok, képek és adatfeltöltés](docs/katalogus.md)
- [REST API – végpontok, jogosultságok és kérésminták](api/README.md)

## Git és közös fejlesztés

A forráskód a `main` ágon található. A commitüzenetek magyar nyelvűek. Módosítások feltöltése előtt a változtatás jellegének megfelelő ellenőrzést és a `git diff --check` parancsot kell elvégezni.

A bemutatókatalógus forrásképei a `backend/database/seeders/images/` mappában verziókövetettek. A helyi `.env`, a futás közben a `storage` mappába másolt vagy feltöltött képek, az adatbázis-mentések, a függőségek, a fordítási kimenetek és az ideiglenes ZIP-fájlok nem tartoznak a verziókövetett forráskódhoz.

A fejlesztők önálló helyi adatbázist használnak. A forráskód szinkronizálása nem módosítja automatikusan a másik fejlesztő adatbázisának tartalmát.
