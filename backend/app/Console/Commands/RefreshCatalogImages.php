<?php

namespace App\Console\Commands;

use App\Models\Plant;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class RefreshCatalogImages extends Command
{
    protected $signature = 'orna:refresh-catalog-images {--apply : Új képek mentése és hozzárendelése}';

    protected $description = 'A 12 trópusi növény képének cseréje adatok törlése nélkül';

    private const TARGET_DIRECTORY = 'plants/catalog/tropical-clean-v3';

    private const IMAGES = [
        'Lantlevelű fikusz (Ficus lyrata)' => 'ficus-lyrata.jpg',
        'Óriás papagájvirág (Strelitzia nicolai)' => 'strelitzia-nicolai.jpg',
        'Kentiapálma (Howea forsteriana)' => 'howea-forsteriana.jpg',
        'Arekapálma (Dypsis lutescens)' => 'dypsis-lutescens.jpg',
        'Könnyezőpálma (Monstera deliciosa)' => 'monstera-deliciosa.jpg',
        'Szobafikusz (Ficus elastica)' => 'ficus-elastica.jpg',
        'Csüngő fikusz (Ficus benjamina)' => 'ficus-benjamina.jpg',
        'Szerencsefa (Pachira aquatica)' => 'pachira-aquatica.jpg',
        'Utazók pálmája (Ravenala madagascariensis)' => 'ravenala-madagascariensis.jpg',
        'Halfarokpálma (Caryota mitis)' => 'caryota-mitis.jpg',
        'Banánfa (Musa acuminata)' => 'musa-acuminata.jpg',
        'Sárkányfa (Dracaena marginata)' => 'dracaena-marginata.jpg',
    ];

    public function handle(): int
    {
        $database = config('database.connections.'.config('database.default').'.database');

        if ($database !== 'orna_rentals_dev') {
            $this->error('Csak az orna_rentals_dev fejlesztői adatbázison engedélyezett.');
            return self::FAILURE;
        }

        $plants = Plant::query()
            ->whereIn('name', array_keys(self::IMAGES))
            ->get()
            ->keyBy('name');

        if ($plants->count() !== count(self::IMAGES)) {
            $this->error('Nem található meg mind a 12 katalógusnövény a várt néven. Semmi nem módosult.');
            return self::FAILURE;
        }

        foreach (self::IMAGES as $name => $filename) {
            if (!is_readable(database_path('seeders/images/'.$filename))) {
                $this->error('Hiányzik a képfájl: '.$filename.'. Semmi nem módosult.');
                return self::FAILURE;
            }
        }

        $this->info('Adatbázis: '.$database);
        $this->line('Frissítendő növényképek: '.count(self::IMAGES));
        $this->line('A foglalások, felhasználók, kategóriák, árak és készletadatok változatlanok maradnak.');

        if (!$this->option('apply')) {
            $this->comment('Csak előnézet. A frissítéshez: php artisan orna:refresh-catalog-images --apply');
            return self::SUCCESS;
        }

        if (!$this->confirm('Lecseréljük a 12 növény képét?', false)) {
            $this->comment('Megszakítva.');
            return self::SUCCESS;
        }

        try {
            foreach (self::IMAGES as $filename) {
                $bytes = file_get_contents(database_path('seeders/images/'.$filename));
                $target = self::TARGET_DIRECTORY.'/'.$filename;

                if ($bytes === false || !Storage::disk('public')->put($target, $bytes)) {
                    throw new RuntimeException('Nem sikerült elmenteni a képet: '.$filename);
                }
            }

            DB::transaction(function () use ($plants): void {
                foreach (self::IMAGES as $name => $filename) {
                    $plant = $plants->get($name);
                    $plant->image_path = self::TARGET_DIRECTORY.'/'.$filename;
                    $plant->save();
                }
            });
        } catch (Throwable $exception) {
            $this->error('A képfrissítés megszakadt: '.$exception->getMessage());
            return self::FAILURE;
        }

        $this->info('KÉSZ: mind a 12 növény új, felirat nélküli képet kapott.');
        $this->line('Nem töröltünk bérlést és nem módosítottunk más növényadatot.');

        return self::SUCCESS;
    }
}
