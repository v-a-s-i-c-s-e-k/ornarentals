# Orna Rentals

Dísznövények időszakos bérlését kezelő webalkalmazás, három felhasználói szerepkörrel: ügyfél (`customer`), munkatárs (`associate`) és adminisztrátor (`admin`).

## Technológiák

- Backend: PHP 8.5, Laravel 13, Laravel Sanctum
- Frontend: Angular 22, TypeScript 6
- Adatbázis: MariaDB 12.3
- Fejlesztői környezet: Windows, PowerShell
- Verziókezelés: Git és GitHub

## Projektstruktúra

| Mappa | Tartalom |
| --- | --- |
| `backend/` | Laravel REST API, modellek, migrációk és tesztek |
| `web/` | Angular webalkalmazás |
| `api/` | API-végpontok és kéréspéldák |
| `docs/` | Rendszerterv, backend-működés, ellenőrzőlisták |

A backend üzleti funkciói és a frontend megvalósítása külön fejlesztési szakaszok. Az Angularban egyelőre a fejlesztői kapcsolatellenőrző kezdőoldal található.

## Fejlesztői környezet előkészítése

Szükséges eszközök: Git, PHP 8.5, Composer 2, Node.js 24, npm 12 és MariaDB 12.3.

### 1. Projekt letöltése

```powershell
git clone https://github.com/v-a-s-i-c-s-e-k/ornarentals.git
cd ornarentals
```

### 2. MariaDB előkészítése

Minden fejlesztő a saját gépén futtatja a helyi fejlesztői adatbázist. A MariaDB-konzolban rendszergazdai jogosultsággal:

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

A `SAJAT_EROS_JELSZO` helyére mindenki saját erős jelszót adjon meg. Ha a felhasználó már létezik, ellenőrizd a korábban beállított jelszót és jogosultságokat.

### 3. Backend telepítése

```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
```

A `backend/.env` fájlban állítsd be a saját MariaDB-kapcsolatot. Fejlesztői példabeállítás:

```dotenv
APP_URL=http://127.0.0.1:8000
DB_CONNECTION=mariadb
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=orna_rentals_dev
DB_USERNAME=orna_dev
DB_PASSWORD=SAJAT_EROS_JELSZO
SANCTUM_STATEFUL_DOMAINS=127.0.0.1:4200,127.0.0.1:8000
SESSION_DOMAIN=null
```

**Fontos:** az `.env` titkos adatokat tartalmaz, ezért nem kerülhet a GitHubra.

Friss, üres fejlesztői adatbázis esetén a táblák létrehozása:

```powershell
php artisan migrate
php artisan storage:link
```

Már működő fejlesztői adatbázison **ne futtasd** a `migrate:fresh` parancsot; az törölné a tesztadatokat. A `storage:link` a feltöltött növényképek megjelenítéséhez szükséges.

A Laravel szerver indítása:

```powershell
php artisan serve --host=127.0.0.1 --port=8000
```

Az API állapotellenőrzése: `http://127.0.0.1:8000/api/v1/health`.

Az első adminisztrátori fiók helyi rendszergazdai előkészítést igényel. A nyilvános regisztráció kizárólag ügyfélfiókokat hoz létre; az admin ezt követően az API-n keresztül vehet fel munkatársakat.

### 4. Angular fejlesztői szerver

Másik PowerShell-ablakban, a projekt gyökeréből:

```powershell
cd web
npm ci
npm start
```

A webalkalmazás címe: `http://127.0.0.1:4200`. A fejlesztői proxy az `/api/**` és `/sanctum/**` kéréseket a Laravel szervernek továbbítja. A böngészőben következetesen `127.0.0.1` címet használj, ne keverd a `localhost` címmel.

## Tesztelés

A `backend` mappában:

```powershell
php artisan route:list --path=api/v1
php artisan test
```

A PHPUnit-csomag adatbázist nem módosító teszteket tartalmaz. **Ne használj `migrate:fresh` vagy `RefreshDatabase` megoldást a meglévő fejlesztői MariaDB-n.**

A korábban elkészített integrációs tesztszkript, ha elhelyezted a `backend/tests/Manual/` mappában:

```powershell
.\tests\Manual\backend_vegso_ellenorzes.ps1
```

A manuális script csak fejlesztői adatbázishoz való: új felhasználókat és bérléseket hoz létre, és szükséges hozzá az előre elkészített teszt-adminisztrátor fiók.

Az Angular ellenőrzése a `web` mappából:

```powershell
npm run build
```

## Dokumentáció

- [REST API: végpontok, jogosultságok, kérésminták](api/README.md)
- [Backend: architektúra, adatbázisterv, üzleti szabályok és tesztelés](docs/backend.md)

## Git és közös fejlesztés

A forráskódot a `main` ág tartalmazza. A commitüzenetek magyar nyelvűek. Módosítások feltöltése előtt ellenőrizd a teszteket és a `git diff --check` parancs eredményét.

A helyi `.env`, a feltöltött képek, az ideiglenes ZIP-ek és más, generált állományok nem tartoznak a verziókövetett forráskódhoz.
