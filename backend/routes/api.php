<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PlantCategoryController;
use App\Http\Controllers\PlantController;
use App\Http\Controllers\RentalController;
use Illuminate\Support\Facades\Route;

Route::get('/v1/health', function () {
    return response()->json([
        'status' => 'ok',
        'application' => 'Orna Rentals',
    ]);
});

Route::get('/v1/plant-categories', [
    PlantCategoryController::class,
    'getPlantCategories',
]);

Route::post('/v1/plant-categories', [
    PlantCategoryController::class,
    'createPlantCategory',
])->middleware(['auth:sanctum', 'role:admin']);

Route::get('/v1/plants', [
    PlantController::class,
    'getPlants',
]);

Route::get('/v1/plants/{plant}', [
    PlantController::class,
    'getPlant',
]);

Route::post('/v1/plants', [
    PlantController::class,
    'createPlant',
])->middleware(['auth:sanctum', 'role:admin']);

Route::patch('/v1/plants/{plant}', [
    PlantController::class,
    'updatePlant',
])->middleware(['auth:sanctum', 'role:admin']);

Route::get('/v1/rentals', [
    RentalController::class,
    'getRentals',
])->middleware('auth:sanctum');

Route::post('/v1/rentals', [
    RentalController::class,
    'createRental',
])->middleware(['auth:sanctum', 'role:customer']);

Route::get('/v1/staff/rentals', [
    RentalController::class,
    'getStaffRentals',
])->middleware(['auth:sanctum', 'role:admin,associate']);

Route::patch('/v1/staff/rentals/{rental}/approve', [
    RentalController::class,
    'approveRental',
])->middleware(['auth:sanctum', 'role:admin,associate']);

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
