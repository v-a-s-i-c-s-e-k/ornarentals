<?php

namespace App\Console\Commands;

use App\Models\Plant;
use App\Models\PlantCategory;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class AddGiantPalms extends Command
{
    protected $signature = 'orna:add-giant-palms {--apply : A három új óriáspálma felvétele}';

    protected $description = 'Három 7–8 méteres bemutató-pálma hozzáadása a meglévő katalógushoz';

    private const CATEGORY_NAME = 'Nagyméretű beltéri pálmák';

    private const IMAGE_FOLDER = 'plants/catalog/giant-palms-v1';

    private const PALMS = [
        [
            'name' => 'Óriás kentiapálma (Howea forsteriana)',
            'intro' => 'Rendkívüli méretű, íves, tollszerű levelekkel díszítő trópusi pálma. Többszintes, üvegezett átriumok és reprezentatív szállodai előterek látványeleme.',
            'height_cm' => '700–800',
            'pot_cm' => '110–140',
            'care' => 'Csak kivételesen nagy, fűtött belső térben, helyszíni felmérés után helyezhető el. A 8 méter körüli nevelt példány rendkívül ritka; a méret és a szállíthatóság külön egyeztetendő.',
            'daily_price' => '44900.00',
            'stock_quantity' => 1,
            'image' => 'orias-howea-forsteriana.jpg',
        ],
        [
            'name' => 'Alexandra-királypálma (Archontophoenix alexandrae)',
            'intro' => 'Karcsú, magas törzsű trópusi királypálma, hatalmas, elegánsan ívelő lombkoronával. Tágas, világos, klimatizált átriumok különleges szoliter növénye.',
            'height_cm' => '720–820',
            'pot_cm' => '120–160',
            'care' => 'Nagyon világos, meleg, megfelelő páratartalmú helyet igényel. Beemelési útvonal, födémterhelés és legalább 9 méter szabad belmagasság helyszíni ellenőrzése szükséges.',
            'daily_price' => '55900.00',
            'stock_quantity' => 1,
            'image' => 'archontophoenix-alexandrae.jpg',
        ],
        [
            'name' => 'Óriás kínai legyezőpálma (Livistona chinensis)',
            'intro' => 'Monumentális, legyezőszerű levelekkel rendelkező pálma, amely szoborszerű megjelenésével üvegházakat és magas átriumokat díszíthet.',
            'height_cm' => '680–800',
            'pot_cm' => '110–150',
            'care' => 'Ekkora példány elsősorban nagy, világos, megfelelően fűtött télikertbe vagy átriumba való. A ténylegesen szállítható példányméret, a hozzáférés és a beemelés külön felmérést igényel.',
            'daily_price' => '48900.00',
            'stock_quantity' => 1,
            'image' => 'orias-livistona-chinensis.jpg',
        ],
    ];

    public function handle(): int
    {
        $connection = DB::connection();

        if (
            !app()->environment('local')
            || !in_array($connection->getDriverName(), ['mysql', 'mariadb'], true)
            || $connection->getDatabaseName() !== 'orna_rentals_dev'
        ) {
            $this->error('A parancs csak a helyi orna_rentals_dev MariaDB-adatbázison engedélyezett.');
            return self::FAILURE;
        }

        $category = PlantCategory::where('name', self::CATEGORY_NAME)->first();

        if ($category === null) {
            $this->error('Hiányzik a kategória: '.self::CATEGORY_NAME.'. Nem módosult semmi.');
            return self::FAILURE;
        }

        $existingNames = Plant::whereIn('name', array_column(self::PALMS, 'name'))
            ->pluck('name')
            ->all();

        $newPalms = array_values(array_filter(
            self::PALMS,
            fn (array $palm): bool => !in_array($palm['name'], $existingNames, true)
        ));

        $this->info('Adatbázis: '.$connection->getDatabaseName());
        $this->table(
            ['Növény', 'Magasság', 'Napi bemutatóár', 'Állapot'],
            array_map(fn (array $palm): array => [
                $palm['name'],
                $palm['height_cm'].' cm',
                number_format((float) $palm['daily_price'], 0, ',', ' ').' Ft',
                in_array($palm['name'], $existingNames, true) ? 'Már szerepel' : 'Új',
            ], self::PALMS)
        );

        $this->line('A meglévő növények, kategóriák, felhasználók, bérlések, árak és képek változatlanok maradnak.');
        $this->warn('A 7–8 méteres példányok és árak demonstrációs adatok, nem igazolt raktárkészlet.');

        if ($newPalms === []) {
            $this->info('Mindhárom pálma már megtalálható. Nincs teendő.');
            return self::SUCCESS;
        }

        foreach ($newPalms as $palm) {
            $file = database_path('seeders/images/giant-palms/'.$palm['image']);
            if (!is_readable($file) || getimagesize($file) === false) {
                $this->error('Hiányzó vagy hibás növénykép: '.$file);
                return self::FAILURE;
            }
        }

        if (!$this->option('apply')) {
            $this->comment('Csak előnézet. A felvételhez: php artisan orna:add-giant-palms --apply');
            return self::SUCCESS;
        }

        if (!$this->confirm('Hozzáadjuk a három óriáspálmából még hiányzó növényeket?', false)) {
            $this->comment('Megszakítva. Semmi nem módosult.');
            return self::SUCCESS;
        }

        try {
            foreach ($newPalms as $palm) {
                $source = database_path('seeders/images/giant-palms/'.$palm['image']);
                $target = self::IMAGE_FOLDER.'/'.$palm['image'];
                $bytes = file_get_contents($source);

                if ($bytes === false || !Storage::disk('public')->put($target, $bytes)) {
                    throw new RuntimeException('Nem sikerült elmenteni a növényképet: '.$palm['image']);
                }
            }

            DB::transaction(function () use ($category, $newPalms): void {
                foreach ($newPalms as $palm) {
                    $description = $palm['intro'].' '
                        .'Becsült kiszállításkori magasság kaspóval együtt: '.$palm['height_cm'].' cm. '
                        .'Nagyméretű dekoratív kaspó: kb. '.$palm['pot_cm'].' cm átmérő. '
                        .'A napi bérleti díj a növényt és a kaspót tartalmazza; '
                        .'a szállítás és a beemelés külön egyeztetendő, és nem része a napi árnak. '
                        .$palm['care'];

                    Plant::firstOrCreate(
                        ['name' => $palm['name']],
                        [
                            'plant_category_id' => $category->id,
                            'description' => $description,
                            'daily_price' => $palm['daily_price'],
                            'stock_quantity' => $palm['stock_quantity'],
                            'image_path' => self::IMAGE_FOLDER.'/'.$palm['image'],
                            'is_active' => true,
                        ]
                    );
                }
            }, 3);
        } catch (Throwable $exception) {
            $this->error('A hozzáadás nem sikerült: '.$exception->getMessage());
            $this->warn('Az esetleg már bemásolt képfájlok ártalmatlanok; az adatbázistranzakció vissza lett vonva.');
            return self::FAILURE;
        }

        $this->info('KÉSZ: '.count($newPalms).' új óriáspálma hozzáadva.');
        $this->line('Összes növény: '.Plant::count().'.');
        $this->line('A meglévő foglalások és a korábbi 12 növény változatlanok maradtak.');

        return self::SUCCESS;
    }
}
