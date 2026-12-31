# Orna Rentals – Növénykatalógus

## 1. Katalóguskoncepció

Az Orna Rentals nagyméretű trópusi növények, beltéri fák és pálmák időszakos bérlését szemléltető bemutatókatalógust tartalmaz. A kínálat reprezentatív irodákhoz, recepciókhoz, rendezvényhelyszínekhez és nagy belmagasságú átriumokhoz igazodik. Az alapnövények mellett három, megközelítőleg 7–8 méteres óriáspálma szerepel benne.

A napi bérleti díj a növényt és a dekoratív kaspót tartalmazza. A szállítás, helyszíni beállítás és visszaszállítás külön egyeztetendő, és nem része a napi árnak. Az alkalmazás az online bérlési igényt rögzíti; nem tartalmaz külön szállítási vagy elhelyezési adatmodellt és űrlapot.

A növények valóban létező fajokhoz kapcsolódnak, azonban a katalógusban szereplő méretek, árak és darabszámok **bemutatóadatok**, nem igazolt piaci árak, valós készletek vagy garantáltan beszerezhető példányok. Az alábbi táblázatok a forráskódban rögzített alapértékeket mutatják. A tényleges helyi adatbázisban az adminisztrátor által módosított adatok eltérhetnek.

## 2. Kategóriák és növények

A teljes bemutatókatalógus 3 kategóriából és 15 növényből áll. Az eredeti 12 növény és az új három óriáspálma ugyanazon katalógus részei; az óriáspálmák a **Nagyméretű beltéri pálmák** kategóriába tartoznak.

### Beltéri fák és törzses növények – 5 növény

| Növény | Magasság kaspóval | Kaspóátmérő | Napi díj | Készlet |
| --- | ---: | ---: | ---: | ---: |
| Lantlevelű fikusz (*Ficus lyrata*) | 200–300 cm | 60–80 cm | 6 900 Ft | 3 |
| Szobafikusz (*Ficus elastica*) | 180–280 cm | 60–80 cm | 5 500 Ft | 4 |
| Csüngő fikusz (*Ficus benjamina*) | 200–300 cm | 60–90 cm | 6 900 Ft | 3 |
| Szerencsefa (*Pachira aquatica*) | 180–280 cm | 60–80 cm | 6 100 Ft | 3 |
| Sárkányfa (*Dracaena marginata*) | 200–300 cm | 60–80 cm | 5 700 Ft | 4 |

### Óriás levelű trópusi növények – 4 növény

| Növény | Magasság kaspóval | Kaspóátmérő | Napi díj | Készlet |
| --- | ---: | ---: | ---: | ---: |
| Óriás papagájvirág (*Strelitzia nicolai*) | 200–350 cm | 60–90 cm | 7 900 Ft | 3 |
| Könnyezőpálma (*Monstera deliciosa*) | 150–250 cm | 60–80 cm | 5 900 Ft | 4 |
| Utazók pálmája (*Ravenala madagascariensis*) | 250–400 cm | 70–100 cm | 10 900 Ft | 2 |
| Banánfa (*Musa acuminata*) | 200–350 cm | 70–100 cm | 8 500 Ft | 2 |

### Nagyméretű beltéri pálmák – 6 növény

| Növény | Magasság kaspóval | Kaspóátmérő | Napi díj | Készlet |
| --- | ---: | ---: | ---: | ---: |
| Kentiapálma (*Howea forsteriana*) | 180–280 cm | 60–80 cm | 6 900 Ft | 4 |
| Arekapálma (*Dypsis lutescens*) | 180–250 cm | 60–80 cm | 5 900 Ft | 5 |
| Halfarokpálma (*Caryota mitis*) | 200–300 cm | 60–80 cm | 7 900 Ft | 2 |
| Óriás kentiapálma (*Howea forsteriana*) | 700–800 cm | 110–140 cm | 44 900 Ft | 1 |
| Alexandra-királypálma (*Archontophoenix alexandrae*) | 720–820 cm | 120–160 cm | 55 900 Ft | 1 |
| Óriás kínai legyezőpálma (*Livistona chinensis*) | 680–800 cm | 110–150 cm | 48 900 Ft | 1 |

A két kentiapálma különböző bemutatókatalógus-tételként szerepel azonos fajjal, eltérő méret-, ár- és készletadatokkal. A méretek a kaspóval együtt értendő, becsült kiszállításkori mérettartományok. A három óriáspálma kivételes méretű, különleges elhelyezést igénylő példányokat szemléltet; a tényleges alkalmasságot és szállíthatóságot egyedileg kell egyeztetni. Ezek nem az adott fajokra vonatkozó, általánosan garantált beltéri méretek.

## 3. A katalógus adatmodellje és megjelenése

A kategóriák a `plant_categories`, a növényadatok a `plants` táblába kerülnek. A növények alapadatai: kategória, név, leírás, napi ár, készlet, képhivatkozás és aktív állapot. A magyar és latin név közös `name` mezőben, a magasság és a kaspóátmérő a `description` szövegében található.

A bemutatóadatoknál követett szövegminta:

```text
Név: Óriás kentiapálma (Howea forsteriana)
Becsült kiszállításkori magasság kaspóval együtt: 700–800 cm.
Nagyméretű dekoratív kaspó: kb. 110–140 cm átmérő.
```

Az Angular katalóguskomponens e szövegmintákból jeleníti meg külön a növény magyar és latin nevét, a métertartományt és a kaspóátmérőt. A kártyán a rövid ismertető és a napi díj látható; a teljes leírás a növényadatlapra kerül. Az adminisztrátori szerkesztőben nincs külön méretmező, ezért a bemutatóadatok egységes megjelenítéséhez célszerű megőrizni a leírás ismert formátumát.

A katalógus nyilvános listájába csak aktív növények kerülnek. A szabad készlet egy adott időszakra számított érték, amelyet az API a jóváhagyott és aktív bérlések figyelembevételével határoz meg.

## 4. Képfájlok

A forrásképek a `backend/database/seeders/images/` mappában találhatók. Összesen 15 JPG-fájl van: 12 alapnövénykép a mappa gyökerében és 3 óriáspálmakép a `giant-palms/` almappában.

| Növény | Forrásfájl az `images/` mappában |
| --- | --- |
| Lantlevelű fikusz | `ficus-lyrata.jpg` |
| Óriás papagájvirág | `strelitzia-nicolai.jpg` |
| Kentiapálma | `howea-forsteriana.jpg` |
| Arekapálma | `dypsis-lutescens.jpg` |
| Könnyezőpálma | `monstera-deliciosa.jpg` |
| Szobafikusz | `ficus-elastica.jpg` |
| Csüngő fikusz | `ficus-benjamina.jpg` |
| Szerencsefa | `pachira-aquatica.jpg` |
| Utazók pálmája | `ravenala-madagascariensis.jpg` |
| Halfarokpálma | `caryota-mitis.jpg` |
| Banánfa | `musa-acuminata.jpg` |
| Sárkányfa | `dracaena-marginata.jpg` |
| Óriás kentiapálma | `giant-palms/orias-howea-forsteriana.jpg` |
| Alexandra-királypálma | `giant-palms/archontophoenix-alexandrae.jpg` |
| Óriás kínai legyezőpálma | `giant-palms/orias-livistona-chinensis.jpg` |

A képek MI-vel generált, fotóhatású illusztrációk, nem valódi raktári növényegyedekről készült fényképek. A képeken nincs ráégetett szöveges felirat. A megjelenítés célja a teljes növény és kaspó láthatósága. Az Angular katalógus egységes kártyaméreteket és levágás nélküli `object-fit: contain` képméretezést alkalmaz.

A forrásképek a Gitben találhatók; az alkalmazás futás közben használt képei a Laravel `public` storage diskre kerülnek. A katalógusfeltöltés módjától függően a `backend/storage/app/public/` alatti következő mappák használatosak:

| Relatív mappa | Rendeltetés |
| --- | --- |
| `plants/catalog/tropical-2026/` | A 12 alapnövény képei az `OrnaCatalogSeeder` futtatása után. |
| `plants/catalog/tropical-clean-v3/` | Az alapnövények frissített képhivatkozásai a képfrissítő parancs használata után. |
| `plants/catalog/giant-palms-v1/` | A három óriáspálma képei. |

A képek nyilvános eléréséhez a `php artisan storage:link` parancs által létrehozott hivatkozás és a helyes `APP_URL` szükséges. A helyi tároló mappáit nem kell feltölteni a GitHubra.

## 5. Katalógus feltöltése és karbantartása

### 5.1. Új, üres fejlesztői katalógus

A következő parancsok a már telepített, helyi `orna_rentals_dev` adatbázissal, a `backend` mappából futtathatók. Nem szükséges alkalmazni őket azon a gépen, ahol a teljes katalógus már működik.

```powershell
php artisan migrate
php artisan storage:link
php artisan db:seed
php artisan orna:add-giant-palms
php artisan orna:add-giant-palms --apply
```

A `DatabaseSeeder` az `OrnaCatalogSeeder` osztályt hívja, amely három kategóriát és 12 növényt tölt be, és a megfelelő képeket a nyilvános tárolóba másolja. Felhasználókat nem hoz létre. Az `orna:add-giant-palms` parancs a már meglévő pálmakategóriához rendeli a három további növényt, amennyiben még hiányoznak. Az `--apply` művelet megerősítést kér.

Üres katalóguson a két betöltési lépés együtt 3 kategóriát, 15 növényt és 15 képet eredményez. Az alapadatok betöltése önmagában csak 12 növényt hoz létre; az óriáspálmákhoz a külön hozzáadó parancs is szükséges.

Az `OrnaCatalogSeeder` az alapnövényeket név szerint `updateOrCreate` művelettel kezeli. Már használatban lévő katalógusnál újrafuttatása az alapértelmezett árakat, készletadatokat, leírásokat, képhivatkozásokat és aktív állapotokat visszaállíthatja. Ezért a `db:seed` nem tekintendő automatikus, rendszeres karbantartási parancsnak.

### 5.2. Óriáspálmák hozzáadása meglévő katalógushoz

```powershell
php artisan orna:add-giant-palms
```

Az előnézet megmutatja, melyik növény hiányzik. Ha szükséges a felvétel:

```powershell
php artisan orna:add-giant-palms --apply
```

A parancs csak helyi környezetben, az `orna_rentals_dev` MariaDB/MySQL-adatbázison használható, és megköveteli a meglévő **Nagyméretű beltéri pálmák** kategóriát. Nem törli vagy írja felül a meglévő növényeket, felhasználókat, bérléseket és árakat. A már létező óriáspálmákat név alapján felismeri; ha mindhárom megtalálható, nincs teendő.

### 5.3. Az alapnövények képeinek cseréje

A képfrissítő parancs az eredeti 12 alapnövényhez tartozó képfájlokat és képhivatkozásokat kezeli. Ellenőrzi a megadott adatbázis nevét, a 12 ismert növénynevet és a forrásképek meglétét.

```powershell
php artisan orna:refresh-catalog-images
```

Ha valóban képfrissítés szükséges:

```powershell
php artisan orna:refresh-catalog-images --apply
```

A művelet megerősítést kér, nem töröl bérléseket és nem módosítja az árakat vagy készleteket. Nem érinti a három óriáspálma képeit. Egy új katalógus betöltésekor a seeder már az aktuális forrásképeket használja, ezért a képfrissítő parancs külön futtatása nem feltétlenül szükséges.

### 5.4. Korábbi tesztadatok rendezése – törlő művelet

A `PrepareDemoCatalog` parancs (`orna:demo-catalog`) a korábbi fejlesztési adatállomány egyszeri lecserélésére készült. Nem része a normál telepítési vagy karbantartási folyamatnak.

A kapcsoló nélküli futtatás csak előnézet. A `--apply` kapcsolóval indított és megerősített művelet törli az összes bérlést, bérlési tételt, növényt és növénykategóriát, az ügyfélfiókokat, valamint a `munkatars@orna.test` kivételével az `@orna.test` című munkatársi tesztfiókokat. Az adminisztrátorokat, a megnevezett munkatársat és a más végződésű munkatársi fiókokat megőrzi. Futtatásához helyi `orna_rentals_dev` MariaDB/MySQL-adatbázis és meglévő adminisztrátor szükséges.

A művelet privát JSON-adatmentést készít a `backend/storage/app/private/backups/` mappába, majd csak a 12 alapnövényt tölti vissza. Ez nem teljes SQL-mentés, és nem állítja vissza automatikusan a három óriáspálmát. A mentés személyes adatokat és jelszóhasheket is tartalmazhat; nem kerülhet a GitHubra.

**Már működő, megtartandó adatokat tartalmazó katalóguson ne futtasd újra az `orna:demo-catalog --apply` parancsot.** Az aktuális katalógus és a létrejött bérlések megőrzése elsődleges.

## 6. Tájékozódási források

A korábbi katalógusdokumentációban szereplő botanikai tájékozódási források:

- Royal Horticultural Society: <https://www.rhs.org.uk/plants/7207/ficus-lyrata/details>
- RHS: <https://www.rhs.org.uk/plants/82161/strelitzia-nicolai/details>
- RHS: <https://www.rhs.org.uk/plants/8845/howea-forsteriana/details>
- RHS: <https://www.rhs.org.uk/plants/14404/ravenala-madagascariensis/details>
- RHS: <https://www.rhs.org.uk/plants/75193/caryota-mitis/details>
- RHS: <https://www.rhs.org.uk/plants/banana>

A hivatkozások a fajokkal kapcsolatos tájékozódást szolgálják; a dokumentáció aktualizálásakor nem történt új kertészeti forrásellenőrzés. A táblázatok méret-, ár- és készletadatainak forrása a projekt `OrnaCatalogSeeder.php` és `AddGiantPalms.php` fájlja.
