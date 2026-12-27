# Orna Rentals – REST API

## Alapadatok

- Keretrendszer: Laravel 13, PHP 8.5; adatbázis: MariaDB.
- API-alapútvonal: `/api/v1`.
- Helyi backend: `http://127.0.0.1:8000`.
- A JSON-kérésekhez ajánlott fejléc: `Accept: application/json`.
- Hitelesítés: Laravel Sanctum, böngészős munkamenet (session cookie).
- A védett műveleteknél a bejelentkezés és a szerepkör szerinti hozzáférés is kötelező.

## Szerepkörök

| Szerepkör | Feladat |
| --- | --- |
| Vendég | Aktív növények, kategóriák és szabad készlet megtekintése; regisztráció és bejelentkezés. |
| `customer` | Saját bérlések létrehozása, listázása és megengedett lemondása. |
| `associate` | Bérlések listázása, jóváhagyása és állapotkezelése. |
| `admin` | Munkatársi műveletek, növények és kategóriák kezelése, új munkatárs létrehozása. |

Az ügyfélregisztráció mindig `customer` szerepkört hoz létre. Munkatársi fiókot csak adminisztrátor hozhat létre. A szerepkörök nyilvános módosítására nincs API.

## Végpontok

### Nyilvános végpontok

| Metódus | Útvonal | Funkció |
| --- | --- | --- |
| `GET` | `/health` | Szerver állapotának ellenőrzése. |
| `POST` | `/register` | Új ügyfél regisztrációja. |
| `POST` | `/login` | Bejelentkezés. |
| `GET` | `/plant-categories` | Növénykategóriák listája. |
| `GET` | `/plants` | Aktív növények listája. |
| `GET` | `/plants/{plant}` | Egy aktív növény adatai. |
| `GET` | `/plants/{plant}/availability` | Szabad készlet egy időszakban. |

### Bejelentkezett felhasználó

| Metódus | Útvonal | Funkció |
| --- | --- | --- |
| `GET` | `/me` | Saját profil és szerepkör. |
| `POST` | `/logout` | Kijelentkezés. |

### Ügyfél (`customer`)

| Metódus | Útvonal | Funkció |
| --- | --- | --- |
| `GET` | `/rentals` | Saját bérlések. |
| `POST` | `/rentals` | Új bérlési igény. |
| `PATCH` | `/rentals/{rental}/cancel` | Saját bérlés lemondása. |

### Munkatárs és adminisztrátor (`associate`, `admin`)

| Metódus | Útvonal | Funkció |
| --- | --- | --- |
| `GET` | `/staff/rentals` | Összes bérlés megtekintése. |
| `PATCH` | `/staff/rentals/{rental}/approve` | Beérkezett igény jóváhagyása. |
| `PATCH` | `/staff/rentals/{rental}/status` | Aktiválás, befejezés vagy lemondás. |

### Csak adminisztrátor (`admin`)

| Metódus | Útvonal | Funkció |
| --- | --- | --- |
| `POST` | `/plant-categories` | Kategória létrehozása. |
| `PATCH` | `/plant-categories/{category}` | Kategória módosítása. |
| `GET` | `/admin/plants` | Minden növény, az inaktívak is. |
| `POST` | `/plants` | Növény létrehozása. |
| `PATCH` | `/plants/{plant}` | Növény módosítása és aktiválása/inaktiválása. |
| `POST` | `/admin/plants/{plant}/image` | Kép feltöltése/cseréje. |
| `DELETE` | `/admin/plants/{plant}/image` | Kép eltávolítása. |
| `GET` | `/admin/users` | Felhasználók listája. |
| `POST` | `/admin/associates` | Új munkatárs létrehozása. |

Az útvonalak elé a `/api/v1` előtag kerül. A tényleges listát a `php artisan route:list --path=api/v1` parancs mutatja.

## Kérésminták

### Regisztráció – `POST /api/v1/register`

```json
{
  "name": "Minta Ügyfél",
  "email": "ugyfel@example.test",
  "password": "ErosJelszo123!",
  "password_confirmation": "ErosJelszo123!"
}
```

Siker esetén HTTP `201`; a válasz a létrehozott fiók azonosítóját, nevét, e-mail-címét és `customer` szerepkörét tartalmazza. A regisztráció önmagában nem jelent be.

A bejelentkezés (`POST /api/v1/login`) törzse: `email`, `password`. A válasz a felhasználói adatokat és a sikeres bejelentkezés üzenetét tartalmazza.

### Új munkatárs – `POST /api/v1/admin/associates`

A törzs azonos a regisztrációéval (`name`, `email`, `password`, `password_confirmation`). Az új fiók szerepköre mindig `associate`. Adminisztrátori jogosultság szükséges.

### Növény létrehozása – `POST /api/v1/plants`

```json
{
  "plant_category_id": 1,
  "name": "Monstera deliciosa",
  "description": "Beltéri dísznövény",
  "daily_price": 1800,
  "stock_quantity": 3,
  "is_active": true
}
```

A `PATCH /api/v1/plants/{plant}` csak a módosítandó mezőket várja. Egy már lekötött készlet nem csökkenthető az egyidejű, jóváhagyott/aktív bérlésekhez szükséges minimum alá.

### Növénykép feltöltése

`POST /api/v1/admin/plants/{plant}/image`: `multipart/form-data`, az állomány mezőneve `image`. Megengedett típusok: JPEG, PNG, WebP; maximum 2048 KB. A növény JSON-válaszában az `image_url` mező jelöli a nyilvánosan megnyitható képet. Eltávolítás: `DELETE /api/v1/admin/plants/{plant}/image`.

A képek kiszolgálásához egyszer futtatni kell: `php artisan storage:link`. A `backend/.env` helyes `APP_URL` értéke is szükséges.

### Szabad készlet – `GET /api/v1/plants/{plant}/availability`

Query paraméterek: `start_date` és `end_date` (`YYYY-MM-DD`).

Példa:

```text
GET /api/v1/plants/1/availability?start_date=2027-02-10&end_date=2027-02-12
```

Válaszszerkezet (az adatok szemléltető jellegűek):

```json
{
  "plant_id": 1,
  "start_date": "2027-02-10",
  "end_date": "2027-02-12",
  "stock_quantity": 3,
  "available_quantity": 2
}
```

### Új bérlés – `POST /api/v1/rentals`

```json
{
  "plant_id": 1,
  "quantity": 1,
  "start_date": "2027-02-10",
  "end_date": "2027-02-12",
  "notes": "Dísznövény rendezvényre"
}
```

Siker esetén HTTP `201`, `requested` állapotú bérlés jön létre. A válaszban szerepel a bérlés azonosítója, a dátumok, az állapot, a `rental_items` lista és a `total_price` érték.

Jelenleg egy kérés egy növényfajtát vesz fel a bérlésbe. A rendszer a napi árat `daily_price_at_booking` néven menti, ezért a későbbi árváltozás nem módosítja a korábbi bérleti díjat.

### Bérlési állapotok

| Kiindulás | Célállapot | Művelet |
| --- | --- | --- |
| `requested` | `approved` | `PATCH /staff/rentals/{rental}/approve`, üres törzzsel. |
| `requested` | `cancelled` | Munkatársi állapotváltás vagy saját ügyfél-lemondás. |
| `approved` | `active` | `PATCH /staff/rentals/{rental}/status`. |
| `approved` | `cancelled` | Munkatársi állapotváltás; ügyfélnél csak a kezdőnap előtt. |
| `active` | `completed` | `PATCH /staff/rentals/{rental}/status`. |

A munkatársi állapotváltás törzse például:

```json
{
  "status": "completed"
}
```

A `completed` és `cancelled` állapotok véglegesek. Egy jóváhagyott bérlés készletet foglal; a lemondás vagy befejezés ezt felszabadítja.

## Üzleti szabályok és válaszkódok

- **Dátumok:** `start_date` nem lehet korábbi a mai napnál; `end_date` kötelezően későbbi, mint `start_date`.
- **Visszaadás napja:** `end_date` nem számít bérelt napnak. A közvetlenül egymást követő bérlések nem fedik egymást.
- **Díj:** `(end_date - start_date)` nap × mennyiség × foglaláskori napi ár. A `total_price` két tizedesjegyű szövegként érkezik.
- **Készlet:** csak az `approved` és `active` állapotok foglalnak készletet. A legnagyobb egyidejű foglalási mennyiség számít, nem az időszak összes foglalásának egyszerű összege.
- **Hozzáférés:** az ügyfél csak saját bérléseit láthatja és mondhatja le. Az adminisztrátori műveletek nem érhetők el ügyfélként vagy munkatársként.

| HTTP-kód | Jelentés |
| --- | --- |
| `200` | Sikeres lekérdezés vagy módosítás. |
| `201` | Sikeresen létrehozott erőforrás. |
| `401` | Nincs bejelentkezve. |
| `403` | Nincs megfelelő jogosultság. |
| `404` | Nincs ilyen erőforrás, nem aktív a nyilvános katalógusban, vagy nem a saját bérlése. |
| `422` | Hibás adatok, tiltott állapotváltás, elégtelen készlet. |
| `429` | Túl sok bejelentkezési vagy regisztrációs próbálkozás. |

A Laravel validációs hibáinak tipikus szerkezete:

```json
{
  "message": "The given data was invalid.",
  "errors": {
    "quantity": ["Nincs elegendő szabad készlet a megadott időszakban."]
  }
}
```

A `message` szövege a Laravel nyelvi beállításaitól és az adott hibától függhet; a kliens elsősorban az `errors` mezőt használja.

## Böngészős hitelesítés

Az Angular SPA munkamenet-alapú Sanctum-hitelesítést használ, nem kell hozzá API-tokeneket tárolni.

1. Kérd le a `GET /sanctum/csrf-cookie` végpontot, hogy a böngésző megkapja az `XSRF-TOKEN` sütit.
2. `POST /api/v1/login` (e-mail és jelszó), `X-XSRF-TOKEN` fejléc mellett.
3. Az ezt követő kérések a munkamenetsütivel hitelesítenek; a módosító kérések CSRF-védettek.
4. A felhasználó adatai a `GET /api/v1/me` végpontról olvashatók; kijelentkezés `POST /api/v1/logout`.

Fejlesztéskor következetesen `127.0.0.1` címet használj a frontend és a backend számára. Lásd a gyökér `README.md` fájlt és a `docs/backend.md` dokumentumot.
