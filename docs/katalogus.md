# Orna Rentals – Nagyméretű trópusi bemutatókatalógus

## Koncepció

Az Orna Rentals látványos **nagy trópusi növényeket és beltéri fákat** kínál bérlésre, reprezentatív irodák, recepciók, rendezvények és más, nagy belmagasságú belső terek számára.

A bemutatókatalógus minden növénye **nagyméretű dekoratív kaspóval együtt** bérelhető. A kaspó a napi növénybérleti díj részét képezi. A szállítás, helyszíni beállítás és visszaszállítás **külön egyeztetendő**, ezek díja nincs benne a napi árban.

**Fontos korlát:** az alkalmazás jelenlegi adatmodellje még nem tárol külön kiszállítási címet, szállítási díjat vagy kiszállítási idősávot. Az online felület bérlési igényt rögzít; a szállítási feltételeket egyelőre külön kell egyeztetni. Ezt a leírásban is jelezzük.

## Kategóriák és növények

Az alábbi összegek és darabszámok **bemutatóadatok**, nem ellenőrzött piaci árak vagy valós raktárkészlet. A méretek a tervezett kiszállításkori példányokra vonatkozó, tájékoztató jellegű tartományok, nem az adott faj természetes maximális méretei.

| Kategória | Növény | Magasság kaspóval | Kaspó átmérője | Napi bérleti ár | Készlet |
|---|---|---:|---:|---:|---:|
| Beltéri fák és törzses növények | Lantlevelű fikusz (*Ficus lyrata*) | 200–300 cm | 60–80 cm | 6 900 Ft | 3 |
| Óriás levelű trópusi növények | Óriás papagájvirág (*Strelitzia nicolai*) | 200–350 cm | 60–90 cm | 7 900 Ft | 3 |
| Nagyméretű beltéri pálmák | Kentiapálma (*Howea forsteriana*) | 180–280 cm | 60–80 cm | 6 900 Ft | 4 |
| Nagyméretű beltéri pálmák | Arekapálma (*Dypsis lutescens*) | 180–250 cm | 60–80 cm | 5 900 Ft | 5 |
| Óriás levelű trópusi növények | Könnyezőpálma (*Monstera deliciosa*) | 150–250 cm | 60–80 cm | 5 900 Ft | 4 |
| Beltéri fák és törzses növények | Szobafikusz (*Ficus elastica*) | 180–280 cm | 60–80 cm | 5 500 Ft | 4 |
| Beltéri fák és törzses növények | Csüngő fikusz (*Ficus benjamina*) | 200–300 cm | 60–90 cm | 6 900 Ft | 3 |
| Beltéri fák és törzses növények | Szerencsefa (*Pachira aquatica*) | 180–280 cm | 60–80 cm | 6 100 Ft | 3 |
| Óriás levelű trópusi növények | Utazók pálmája (*Ravenala madagascariensis*) | 250–400 cm | 70–100 cm | 10 900 Ft | 2 |
| Nagyméretű beltéri pálmák | Halfarokpálma (*Caryota mitis*) | 200–300 cm | 60–80 cm | 7 900 Ft | 2 |
| Óriás levelű trópusi növények | Banánfa (*Musa acuminata*) | 200–350 cm | 70–100 cm | 8 500 Ft | 2 |
| Beltéri fák és törzses növények | Sárkányfa (*Dracaena marginata*) | 200–300 cm | 60–80 cm | 5 700 Ft | 4 |

Az utazók pálmája, a banánfa és a halfarokpálma különösen érzékeny fajok: világos, fűtött és kellően tágas elhelyezést igényelnek. Bérlésük előtt a helyszín alkalmasságát célszerű egyeztetni. Az óriási példányok be- és kiszállítása megfelelő ajtó- és liftméretet, valamint szakértői mozgatást igényelhet.

## Képek

A `backend/database/seeders/images` mappában **12 külön JPG-fájl** található. A képek saját készítésű, **MI-vel generált, fotóhatású illusztrációk**; a fajok léteznek, de a képek nem az adott raktári növényegyedeket ábrázolják. Minden kép a teljes nagyméretű növényt és a dekoratív kaspót mutatja, hozzávetőleges méretjelöléssel.

A feltöltő a képeket a `backend/storage/app/public/plants/catalog/tropical-2026` mappába másolja. A böngészős eléréshez szükséges: `php artisan storage:link`.

## Biztonságos adatbázis-rendezés

A törlés **csak** akkor történhet meg, ha a Laravel környezet `local`, a kapcsolat MariaDB/MySQL és az adatbázis neve `orna_rentals_dev`.

1. A fájloknak a projekt gyökerébe történő kicsomagolása után lépj a `backend` mappába.
2. Futtasd az előnézetet, amely semmit nem módosít:

   ```powershell
   php artisan orna:demo-catalog
   ```

3. **Ellenőrizd a törlendő rekordok számát**. A parancs az összes bérlést, bérlési tételt, növényt és kategóriát törli; az összes `customer` fiókot és a `munkatars@orna.test` kivételével az `@orna.test` című munkatársi tesztfiókokat is törli. Az adminisztrátori fiókok és a kiemelt munkatársi fiók megmaradnak.
4. A törlés előtt a parancs egy privát JSON-adatmentést készít a `backend/storage/app/private/backups` mappába. **Ez nem teljes SQL-mentés**; ha fontos a teljes visszaállíthatóság, készíts külön MariaDB SQL-dumpot is.
5. A végleges, megerősítést kérő feltöltés:

   ```powershell
   php artisan orna:demo-catalog --apply
   php artisan storage:link
   ```

6. Ellenőrzés:

   ```powershell
   php artisan test
   php artisan tinker --execute="dump(['categories' => \App\Models\PlantCategory::count(), 'plants' => \App\Models\Plant::count(), 'with_images' => \App\Models\Plant::whereNotNull('image_path')->count(), 'rentals' => \App\Models\Rental::count()]);"
   ```

Elvárt eredmény a tisztítás után: **3 kategória, 12 növény, 12 képpel, 0 bérlés**.

**Ne futtasd újra a `--apply` parancsot, ha időközben már új, megtartandó bérlések jöttek létre!** A `php artisan db:seed` csak a katalógus rekordjait frissíti, de nem törli a régi üzleti adatokat.

A privát biztonsági mentés tartalmazhat jelszóhasheket és felhasználói adatokat: ne tedd nyilvánossá és ne töltsd fel a GitHubra.

## Kertészeti tájékozódási források

- Royal Horticultural Society: <https://www.rhs.org.uk/plants/7207/ficus-lyrata/details>
- RHS: <https://www.rhs.org.uk/plants/82161/strelitzia-nicolai/details>
- RHS: <https://www.rhs.org.uk/plants/8845/howea-forsteriana/details>
- RHS: <https://www.rhs.org.uk/plants/14404/ravenala-madagascariensis/details>
- RHS: <https://www.rhs.org.uk/plants/75193/caryota-mitis/details>
- RHS: <https://www.rhs.org.uk/plants/banana>

A források botanikai ismeretekhez és tartási igényekhez szolgálnak támpontként. A bemutatókatalógus méret-, ár- és készletadatait a projekt szemléltetési céljára állítottuk össze.
