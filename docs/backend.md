# Orna Rentals – Backend műszaki dokumentáció

## Cél és felépítés

A Laravel REST API dísznövények időszakos bérlését támogatja. A rendszer az ügyfelek, munkatársak és adminisztrátorok feladatait elkülöníti.

| Réteg | Megvalósítás |
| --- | --- |
| Adatbázis | MariaDB, Laravel migrációk és Eloquent modellek |
| HTTP API | `backend/routes/api.php`, verzió: `/api/v1` |
| Üzleti logika | `app/Http/Controllers/` és a modellek metódusai |
| Jogosultság | Sanctum munkamenet, `auth:sanctum` és `CheckRole` middleware |
| Képtárolás | Laravel `public` storage disk, `storage:link` |
| Tesztelés | PHPUnit és külön fejlesztői PowerShell-integrációs teszt |

A projekt egyszerű MVC-szerkezetet használ, külön szolgáltatásréteg és szükségtelen keretrendszer-kiegészítések nélkül.

## Adatbázisterv

| Tábla | Fontos mezők | Kapcsolat |
| --- | --- | --- |
| `users` | `id`, `name`, `email`, `password`, `role` | Egy felhasználónak több bérlése lehet. |
| `plant_categories` | `id`, `name`, `description` | Egy kategóriába több növény tartozhat. |
| `plants` | `id`, `plant_category_id`, `name`, `daily_price`, `stock_quantity`, `is_active`, `image_path` | Egy növényfajta több bérlési tételben szerepelhet. |
| `rentals` | `id`, `user_id`, `start_date`, `end_date`, `status`, `notes` | Egy bérlés egy ügyfélhez tartozik, több tétele lehet. |
| `rental_items` | `id`, `rental_id`, `plant_id`, `quantity`, `daily_price_at_booking` | A bérlés növénytételei és a foglaláskori ár. |

Kapcsolatok: `users` → `rentals` → `rental_items` ← `plants` ← `plant_categories`.

A törzsadatok és a bérlési előzmények megőrzése érdekében a külső kulcsok korlátozzák a hivatkozott rekordok törlését. Növények elérhetőségét az `is_active` mező szabályozza, nem törlés.

## Bérlésfolyamat

1. Az ügyfél megtekinti az aktív növényeket és megadja az időszakot.
2. A szerver kiszámítja a szabad készletet a már jóváhagyott és aktív bérlésekből.
3. Az ügyfél létrehozza az igényt (`requested`). A foglaláskori napi ár rögzül.
4. A munkatárs ellenőrzi a készletet és jóváhagyja (`approved`).
5. A bérlés aktiválható (`active`), majd befejezhető (`completed`).
6. A még lemondható bérlések `cancelled` állapotba kerülhetnek.

Az időszak kezdete beleszámít, a vége nem. A díjszámítás a két dátum különbségén alapul. A készletszámítás napokra bontás helyett az egyidejű foglalások maximumát keresi.

**Jelenlegi üzleti döntések:** egy API-kéréssel egyetlen növényfajta bérelhető; munkatárs a jóváhagyott bérlést a kezdőnap előtt is aktiválhatja. Ezek a jelenlegi implementáció szabályai, nem általános bérbeadási követelmények.

## Hozzáférés- és adatvédelem

- A vendég csak a nyilvános katalógust és a szabad készletet éri el.
- A regisztráció mindig ügyfélfiókot hoz létre; az új munkatársakat adminisztrátor veszi fel.
- A `User` modellben a `role` mező nem szerepel a tömegesen kitölthető mezők között.
- Az ügyfélbérléseket az aktuálisan bejelentkezett felhasználóhoz kötött kapcsolat szűri.
- A munkatársi és adminisztrátori végpontokat szerepkör-middleware védi.
- A bejelentkezési és regisztrációs végpont sebességkorlátozott.
- A képfeltöltés képtípust és méretet ellenőriz, és csak adminisztrátornak engedélyezett.
- A bérlések és készletváltoztatások tranzakciót és sorzárolást használnak az ütközések mérséklésére.
- Az adatbázis-hitelesítő adatok a Gitből kizárt `.env` fájlban maradnak.

## Tesztstratégia

**Automatizált, adatbázist nem módosító tesztek:**

```powershell
cd backend
php artisan test
```

A `BackendRulesTest.php` a díjszámítást, a jogosultsági middleware-t, a végpontok jogosultsági hozzárendelését és az alapvető hibás kéréseket ellenőrzi. Nem futtat `RefreshDatabase` traitet, migrációt vagy adatbázis-visszaállítást.

**Kézi/integrációs teszt:**

Ha a korábban elkészített `backend_vegso_ellenorzes.ps1` fájlt elhelyezted a `backend/tests/Manual/` mappában, akkor a backend gyökeréből futtatható:

```powershell
.\tests\Manual\backend_vegso_ellenorzes.ps1
```

Ehhez működő helyi Laravel szerver, a fejlesztői MariaDB és az `admin@orna.test` tesztfiók szükséges. A script új tesztfelhasználókat és bérléseket hoz létre, a tesztnövényt inaktiválja, de a létrejött adatbázisrekordokat nem törli. **Ne futtasd éles vagy valós adatokkal használt adatbázison.**

## Üzembe helyezési és biztonsági ellenőrzőlista

- [ ] A `backend/.env` tartalmazza a megfelelő `APP_URL`, MariaDB- és Sanctum-beállításokat.
- [ ] Az `.env` nincs verziókövetés alatt; az `APP_KEY` nem nyilvános.
- [ ] A szükséges adatbázismigrációk telepítve vannak (`php artisan migrate:status`).
- [ ] A képekhez létrejött a `public/storage` szimbolikus hivatkozás (`php artisan storage:link`).
- [ ] A PHP-tesztek és a kézi integrációs ellenőrzés sikeres.
- [ ] Éles környezetben `APP_DEBUG=false`, biztonságos jelszavak, HTTPS és megfelelő naplózás van beállítva.
- [ ] A fejlesztői tesztfiókok és -adatok nincsenek éles környezetben.

## Ismert korlátok és későbbi fejlesztési lehetőségek

- Egy új bérlés API-kérésében jelenleg csak egy növényfajta adható meg.
- Az automatikus PHPUnit-csomag nem futtat valódi MariaDB-adatbázison végponttól végpontig tartó teszteket; erre a manuális integrációs script szolgál.
- A munkatársi státuszváltások dátumkorlátja üzleti döntést igényelhet (például mikor kezdődhet ténylegesen az aktív bérlés).
- E-mail-verifikáció, jelszó-visszaállítás, online fizetés és számlázás nincs a jelenlegi alapverzióban.

A részletes végpontlista és kéréspéldák: [`api/README.md`](../api/README.md).
