<?php

namespace App\Console\Commands;

use App\Models\Plant;
use App\Models\User;
use Database\Seeders\OrnaCatalogSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class PrepareDemoCatalog extends Command
{
    protected $signature = 'orna:demo-catalog {--apply : A régi tesztadatok törlése és a trópusi katalógus betöltése}';

    protected $description = 'Orna Rentals: trópusi bemutatókatalógus és régi tesztadatok rendezése';

    public function handle(): int
    {
        $database = DB::connection()->getDatabaseName();
        $driver = DB::connection()->getDriverName();

        if (
            !app()->environment('local')
            || !in_array($driver, ['mariadb', 'mysql'], true)
            || $database !== 'orna_rentals_dev'
        ) {
            $this->error('A parancs csak helyi orna_rentals_dev MariaDB-adatbázison engedélyezett.');
            return self::FAILURE;
        }

        if (!DB::table('users')->where('role', 'admin')->exists()) {
            $this->error('Nem található adminisztrátori fiók; a törlést nem indítjuk el.');
            return self::FAILURE;
        }

        $userIds = $this->getRemovableUserIds();

        $this->info('Adatbázis: '.$database);
        $this->table(
            ['Adat', 'Jelenleg'],
            [
                ['Növénykategóriák (mind cserélve)', DB::table('plant_categories')->count()],
                ['Növények (mind cserélve)', DB::table('plants')->count()],
                ['Bérlési tételek (mind törölve)', DB::table('rental_items')->count()],
                ['Bérlések (mind törölve)', DB::table('rentals')->count()],
                ['Törlendő ügyfelek és tesztmunkatársak', count($userIds)],
                ['Megőrzendő adminisztrátorok', DB::table('users')->where('role', 'admin')->count()],
            ]
        );

        $this->warn('A művelet az összes bérlést, bérlési tételt, növényt és kategóriát törli.');
        $this->warn('A customer fiókok és az @orna.test tesztmunkatársak is törlődnek.');
        $this->info('Az összes adminisztrátor, a munkatars@orna.test és a más című munkatársak megmaradnak.');
        $this->info('A helyükre 3 kategória és 12 nagy termetű, trópusi növény kerül, egyedi képekkel.');

        if (!$this->option('apply')) {
            $this->comment('ELŐNÉZET: az adatbázis nem változott.');
            $this->comment('Ha a fenti törlés megfelelő, futtasd: php artisan orna:demo-catalog --apply');
            return self::SUCCESS;
        }

        foreach (OrnaCatalogSeeder::imageNames() as $image) {
            if (!is_readable(database_path('seeders/images/'.$image))) {
                $this->error('Hiányzik az új katalógus képe: '.$image.'. Az adatbázis nem változott.');
                return self::FAILURE;
            }
        }

        if (!$this->confirm('Megerősíted a felsorolt régi adatok törlését és a trópusi katalógus betöltését?', false)) {
            $this->comment('Megszakítva; az adatbázis nem változott.');
            return self::SUCCESS;
        }

        try {
            $backupPath = $this->savePrivateBackup($database);
        } catch (Throwable $exception) {
            $this->error('A privát biztonsági mentés nem készült el: '.$exception->getMessage());
            return self::FAILURE;
        }

        $this->info('Privát JSON-adatmentés: '.$backupPath);

        $oldImagePaths = DB::table('plants')
            ->whereNotNull('image_path')
            ->pluck('image_path')
            ->unique()
            ->all();

        try {
            DB::transaction(function () use ($userIds): void {
                // A külső kulcsok miatt a gyermekrekordokat töröljük először.
                DB::table('rental_items')->delete();
                DB::table('rentals')->delete();

                if ($userIds !== []) {
                    DB::table('personal_access_tokens')
                        ->where('tokenable_type', User::class)
                        ->whereIn('tokenable_id', $userIds)
                        ->delete();

                    DB::table('sessions')->whereIn('user_id', $userIds)->delete();
                    DB::table('users')->whereIn('id', $userIds)->delete();
                }

                DB::table('plants')->delete();
                DB::table('plant_categories')->delete();

                app(OrnaCatalogSeeder::class)->run();
            }, 3);
        } catch (Throwable $exception) {
            $this->error('A katalógus betöltése nem sikerült, a tranzakció vissza lett vonva.');
            $this->error($exception->getMessage());
            return self::FAILURE;
        }

        // A más által használt képeket megőrizzük.
        foreach ($oldImagePaths as $path) {
            if (
                is_string($path)
                && str_starts_with($path, 'plants/')
                && !Plant::where('image_path', $path)->exists()
            ) {
                Storage::disk('public')->delete($path);
            }
        }

        $this->newLine();
        $this->info('KÉSZ: '.DB::table('plant_categories')->count().' kategória, '.DB::table('plants')->count().' növény.');
        $this->info('Megmaradt bérlések: '.DB::table('rentals')->count().'.');
        $this->comment('Ha szükséges, futtasd: php artisan storage:link');
        $this->warn('A --apply újbóli futtatása a később létrehozott bérléseket is törölné.');

        return self::SUCCESS;
    }

    private function getRemovableUserIds(): array
    {
        return DB::table('users')
            ->where('role', 'customer')
            ->orWhere(function ($query): void {
                $query->where('role', 'associate')
                    ->where('email', 'like', '%@orna.test')
                    ->where('email', '!=', 'munkatars@orna.test');
            })
            ->pluck('id')
            ->all();
    }

    private function savePrivateBackup(string $database): string
    {
        $tables = [
            'users',
            'sessions',
            'personal_access_tokens',
            'plant_categories',
            'plants',
            'rentals',
            'rental_items',
        ];

        $backup = [
            'database' => $database,
            'created_at' => now()->toIso8601String(),
            'tables' => [],
        ];

        foreach ($tables as $table) {
            $backup['tables'][$table] = DB::table($table)->get()->toArray();
        }

        $path = 'backups/orna-before-catalog-'.now()->format('Ymd-His').'-'.Str::random(6).'.json';
        $json = json_encode($backup, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);

        if (!Storage::disk('local')->put($path, $json)) {
            throw new \RuntimeException('A privát JSON-adatmentés sikertelen.');
        }

        return Storage::disk('local')->path($path);
    }
}
