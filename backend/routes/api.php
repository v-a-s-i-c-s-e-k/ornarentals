<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PlantCategoryController;
use App\Http\Controllers\PlantController;
use App\Http\Controllers\RentalController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/v1/health', function () {
    return response()->json([
        'status' => 'ok',
        'application' => 'Orna Rentals',
    ]);
});

// Hitelesítés
Route::post('/v1/register', [
    AuthController::class,
    'register',
])->middleware('throttle:5,1');

Route::post('/v1/login', [
    AuthController::class,
    'login',
])->middleware('throttle:5,1');

Route::post('/v1/logout', [
    AuthController::class,
    'logout',
])->middleware('auth:web');

Route::get('/v1/me', [
    AuthController::class,
    'me',
])->middleware('auth:sanctum');

// Növénykategóriák
Route::get('/v1/plant-categories', [
    PlantCategoryController::class,
    'getPlantCategories',
]);

Route::post('/v1/plant-categories', [
    PlantCategoryController::class,
    'createPlantCategory',
])->middleware(['auth:sanctum', 'role:admin']);

Route::patch('/v1/plant-categories/{category}', [
    PlantCategoryController::class,
    'updatePlantCategory',
])->middleware(['auth:sanctum', 'role:admin']);

// Növények
Route::get('/v1/plants', [
    PlantController::class,
    'getPlants',
]);

Route::get('/v1/plants/{plant}', [
    PlantController::class,
    'getPlant',
]);

Route::get('/v1/plants/{plant}/availability', [
    PlantController::class,
    'getPlantAvailability',
]);

Route::get('/v1/admin/plants', [
    PlantController::class,
    'getAdminPlants',
])->middleware(['auth:sanctum', 'role:admin']);

Route::post('/v1/plants', [
    PlantController::class,
    'createPlant',
])->middleware(['auth:sanctum', 'role:admin']);

Route::patch('/v1/plants/{plant}', [
    PlantController::class,
    'updatePlant',
])->middleware(['auth:sanctum', 'role:admin']);

Route::post('/v1/admin/plants/{plant}/image', [
    PlantController::class,
    'uploadPlantImage',
])->middleware(['auth:sanctum', 'role:admin']);

Route::delete('/v1/admin/plants/{plant}/image', [
    PlantController::class,
    'deletePlantImage',
])->middleware(['auth:sanctum', 'role:admin']);

// Ügyfél bérlései
Route::get('/v1/rentals', [
    RentalController::class,
    'getRentals',
])->middleware(['auth:sanctum', 'role:customer']);

Route::post('/v1/rentals', [
    RentalController::class,
    'createRental',
])->middleware(['auth:sanctum', 'role:customer']);

Route::patch('/v1/rentals/{rental}/cancel', [
    RentalController::class,
    'cancelRental',
])->middleware(['auth:sanctum', 'role:customer']);

// Munkatársi bérléskezelés
Route::get('/v1/staff/rentals', [
    RentalController::class,
    'getStaffRentals',
])->middleware(['auth:sanctum', 'role:admin,associate']);

Route::patch('/v1/staff/rentals/{rental}/approve', [
    RentalController::class,
    'approveRental',
])->middleware(['auth:sanctum', 'role:admin,associate']);

Route::patch('/v1/staff/rentals/{rental}/status', [
    RentalController::class,
    'updateRentalStatus',
])->middleware(['auth:sanctum', 'role:admin,associate']);

// Adminisztrátori felhasználókezelés
Route::get('/v1/admin/users', [
    UserController::class,
    'getUsers',
])->middleware(['auth:sanctum', 'role:admin']);

Route::post('/v1/admin/associates', [
    UserController::class,
    'createAssociate',
])->middleware(['auth:sanctum', 'role:admin']);
