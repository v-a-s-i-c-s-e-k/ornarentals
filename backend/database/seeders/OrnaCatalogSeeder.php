<?php

namespace Database\Seeders;

use App\Models\Plant;
use App\Models\PlantCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class OrnaCatalogSeeder extends Seeder
{
    private const IMAGE_FOLDER = 'plants/catalog/tropical-2026';

    private const CATEGORIES = [
        [
            'name' => 'Beltéri fák és törzses növények',
            'description' => 'Nagyméretű, fásodó vagy törzses trópusi növények előterekbe, irodákba és rendezvényhelyszínekre, nagyméretű dekorkaspóval.',
        ],
        [
            'name' => 'Óriás levelű trópusi növények',
            'description' => 'Látványos, nagylevelű trópusi szoliter növények tágas, megfelelően világos és fűtött belső terekbe.',
        ],
        [
            'name' => 'Nagyméretű beltéri pálmák',
            'description' => 'Magas, dús levélzetű pálmafélék, amelyek reprezentatív belső tereket és rendezvényeket díszíthetnek.',
        ],
    ];

    private const PLANTS = [
        [
            'name' => 'Lantlevelű fikusz (Ficus lyrata)',
            'category' => 'Beltéri fák és törzses növények',
            'intro' => 'Nagy, lant alakú levelekkel díszítő, fává nevelt trópusi szoliter. Kiemelt látványelem elegáns előtérbe és irodába.',
            'height_cm' => '200–300',
            'pot_cm' => '60–80',
            'care' => 'Világos, szórt fényt és huzatmentes, egyenletesen meleg környezetet igényel.',
            'daily_price' => '6900.00',
            'stock_quantity' => 3,
            'image' => 'ficus-lyrata.jpg',
        ],
        [
            'name' => 'Óriás papagájvirág (Strelitzia nicolai)',
            'category' => 'Óriás levelű trópusi növények',
            'intro' => 'Óriási, banánlevélre emlékeztető levelekkel díszítő trópusi növény. Magas belterű rendezvényhelyszíneken különösen látványos.',
            'height_cm' => '200–350',
            'pot_cm' => '60–90',
            'care' => 'Sok fényt, meleg, szélvédett helyet és nagy szabad térfogatot igényel.',
            'daily_price' => '7900.00',
            'stock_quantity' => 3,
            'image' => 'strelitzia-nicolai.jpg',
        ],
        [
            'name' => 'Kentiapálma (Howea forsteriana)',
            'category' => 'Nagyméretű beltéri pálmák',
            'intro' => 'Ívesen lehajló, sötétzöld levélzetű, elegáns pálma recepciókba és szállodai terekbe.',
            'height_cm' => '180–280',
            'pot_cm' => '60–80',
            'care' => 'Szűrt fényben és fűtött beltérben fejlődik; a huzatot és a túlöntözést kerülni kell.',
            'daily_price' => '6900.00',
            'stock_quantity' => 4,
            'image' => 'howea-forsteriana.jpg',
        ],
        [
            'name' => 'Arekapálma (Dypsis lutescens)',
            'category' => 'Nagyméretű beltéri pálmák',
            'intro' => 'Dús, tollszerű leveleivel trópusi hangulatot teremt; széles bokra természetes térelválasztóként is jól mutat.',
            'height_cm' => '180–250',
            'pot_cm' => '60–80',
            'care' => 'Világos, közvetlen tűző naptól védett helyet és rendszeres, mérsékelt öntözést kíván.',
            'daily_price' => '5900.00',
            'stock_quantity' => 5,
            'image' => 'dypsis-lutescens.jpg',
        ],
        [
            'name' => 'Könnyezőpálma (Monstera deliciosa)',
            'category' => 'Óriás levelű trópusi növények',
            'intro' => 'Hatalmas, szeldelt levelekkel díszítő, támasztékra futtatott trópusi növény. Növényfalak és lounge-terek hangsúlyos eleme.',
            'height_cm' => '150–250',
            'pot_cm' => '60–80',
            'care' => 'Világos, szórt fényt, meleg helyet és elegendő oldalsó teret igényel.',
            'daily_price' => '5900.00',
            'stock_quantity' => 4,
            'image' => 'monstera-deliciosa.jpg',
        ],
        [
            'name' => 'Szobafikusz (Ficus elastica)',
            'category' => 'Beltéri fák és törzses növények',
            'intro' => 'Nagy, fényes, sötétzöld levelekkel és határozott törzsszerkezettel rendelkező mutatós beltéri fa.',
            'height_cm' => '180–280',
            'pot_cm' => '60–80',
            'care' => 'Világos vagy félárnyékos, huzatmentes elhelyezést kedvel.',
            'daily_price' => '5500.00',
            'stock_quantity' => 4,
            'image' => 'ficus-elastica.jpg',
        ],
        [
            'name' => 'Csüngő fikusz (Ficus benjamina)',
            'category' => 'Beltéri fák és törzses növények',
            'intro' => 'Sűrű koronájú, sok apró levéllel díszítő, fává alakított trópusi fikusz nagy beltéri terekbe.',
            'height_cm' => '200–300',
            'pot_cm' => '60–90',
            'care' => 'Egyenletes fényt és huzatmentes helyet igényel; gyakori áthelyezéskor levélhullás előfordulhat.',
            'daily_price' => '6900.00',
            'stock_quantity' => 3,
            'image' => 'ficus-benjamina.jpg',
        ],
        [
            'name' => 'Szerencsefa (Pachira aquatica)',
            'category' => 'Beltéri fák és törzses növények',
            'intro' => 'Fonott törzsű, sugarasan összetett levelű, különleges megjelenésű trópusi díszfa.',
            'height_cm' => '180–280',
            'pot_cm' => '60–80',
            'care' => 'Világos, szórt fényt és kiegyensúlyozott, meleg beltéri környezetet kedvel.',
            'daily_price' => '6100.00',
            'stock_quantity' => 3,
            'image' => 'pachira-aquatica.jpg',
        ],
        [
            'name' => 'Utazók pálmája (Ravenala madagascariensis)',
            'category' => 'Óriás levelű trópusi növények',
            'intro' => 'Legyezőszerű elrendeződésű, hatalmas levelei erős trópusi hatást keltenek. Elsősorban magas, napfényes rendezvényterekbe ajánlott.',
            'height_cm' => '250–400',
            'pot_cm' => '70–100',
            'care' => 'Csak magas belmagasságú, világos és egész évben meleg helyen tartható; kiszállítása külön helyszíni egyeztetést igényel.',
            'daily_price' => '10900.00',
            'stock_quantity' => 2,
            'image' => 'ravenala-madagascariensis.jpg',
        ],
        [
            'name' => 'Halfarokpálma (Caryota mitis)',
            'category' => 'Nagyméretű beltéri pálmák',
            'intro' => 'Karakteres, halfarok alakú levélkéiről ismert, nagyobb belső terekbe alkalmas különleges trópusi pálma.',
            'height_cm' => '200–300',
            'pot_cm' => '60–80',
            'care' => 'Szűrt fényt, meleg, párás környezetet igényel; hűvös vagy huzatos helyre nem ajánlott.',
            'daily_price' => '7900.00',
            'stock_quantity' => 2,
            'image' => 'caryota-mitis.jpg',
        ],
        [
            'name' => 'Banánfa (Musa acuminata)',
            'category' => 'Óriás levelű trópusi növények',
            'intro' => 'Széles, látványos leveleivel azonnal egzotikus hangulatot teremt; különösen időszakos, trópusi tematikájú rendezvényekre ajánlott.',
            'height_cm' => '200–350',
            'pot_cm' => '70–100',
            'care' => 'Nagyon világos, meleg, szélvédett tér szükséges; a nagy levelek szállításkor sérülékenyek.',
            'daily_price' => '8500.00',
            'stock_quantity' => 2,
            'image' => 'musa-acuminata.jpg',
        ],
        [
            'name' => 'Sárkányfa (Dracaena marginata)',
            'category' => 'Beltéri fák és törzses növények',
            'intro' => 'Karcsú törzsekből és keskeny, íves levelekből álló szobafa, amely modern irodákban és fogadóterekben mutat jól.',
            'height_cm' => '200–300',
            'pot_cm' => '60–80',
            'care' => 'Világos vagy félárnyékos beltérbe ajánlott; a túlöntözést kerülni kell.',
            'daily_price' => '5700.00',
            'stock_quantity' => 4,
            'image' => 'dracaena-marginata.jpg',
        ],
    ];

    public static function imageNames(): array
    {
        return array_column(self::PLANTS, 'image');
    }

    public function run(): void
    {
        $sourceFolder = database_path('seeders/images');

        foreach (self::PLANTS as $item) {
            if (!is_readable($sourceFolder.'/'.$item['image'])) {
                throw new RuntimeException('Hiányzó katalóguskép: '.$item['image']);
            }
        }

        foreach (self::PLANTS as $item) {
            $bytes = file_get_contents($sourceFolder.'/'.$item['image']);
            $target = self::IMAGE_FOLDER.'/'.$item['image'];

            if ($bytes === false || !Storage::disk('public')->put($target, $bytes)) {
                throw new RuntimeException('A katalóguskép nem menthető: '.$target);
            }
        }

        $categories = [];

        foreach (self::CATEGORIES as $item) {
            $category = PlantCategory::updateOrCreate(
                ['name' => $item['name']],
                ['description' => $item['description']]
            );

            $categories[$item['name']] = $category->id;
        }

        foreach (self::PLANTS as $item) {
            $description = $item['intro'].' '
                .'Becsült kiszállításkori magasság kaspóval együtt: '.$item['height_cm'].' cm. '
                .'Nagyméretű dekoratív kaspó: kb. '.$item['pot_cm'].' cm átmérő. '
                .'A napi bérleti díj a növényt és a kaspót tartalmazza; '
                .'a kiszállítás és visszaszállítás külön egyeztetendő, nem része a napi árnak. '
                .$item['care'];

            Plant::updateOrCreate(
                ['name' => $item['name']],
                [
                    'plant_category_id' => $categories[$item['category']],
                    'description' => $description,
                    'daily_price' => $item['daily_price'],
                    'stock_quantity' => $item['stock_quantity'],
                    'image_path' => self::IMAGE_FOLDER.'/'.$item['image'],
                    'is_active' => true,
                ]
            );
        }
    }
}
