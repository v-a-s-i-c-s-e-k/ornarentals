<?php

namespace App\Http\Controllers;

use App\Models\Plant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class PlantController extends Controller
{
    public function getPlants(): JsonResponse
    {
        $plants = Plant::with('category')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return response()->json($plants);
    }

    public function getPlant(Plant $plant): JsonResponse
    {
        abort_unless($plant->is_active, 404);

        return response()->json($plant->load('category'));
    }

    public function getPlantAvailability(Request $request, Plant $plant): JsonResponse
    {
        abort_unless($plant->is_active, 404);

        $data = $request->validate([
            'start_date' => ['required', 'date', 'after_or_equal:today'],
            'end_date' => ['required', 'date', 'after:start_date'],
        ]);

        return response()->json([
            'plant_id' => $plant->id,
            'start_date' => $data['start_date'],
            'end_date' => $data['end_date'],
            'stock_quantity' => $plant->stock_quantity,
            'available_quantity' => $plant->getAvailableQuantity(
                $data['start_date'],
                $data['end_date']
            ),
        ]);
    }

    public function getAdminPlants(): JsonResponse
    {
        $plants = Plant::with('category')
            ->orderBy('name')
            ->get();

        return response()->json($plants);
    }

    public function createPlant(Request $request): JsonResponse
    {
        $data = $request->validate([
            'plant_category_id' => ['required', 'integer', 'exists:plant_categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'daily_price' => ['required', 'numeric', 'min:0', 'max:99999999.99', 'decimal:0,2'],
            'stock_quantity' => ['required', 'integer', 'min:0', 'max:4294967295'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $plant = Plant::create($data);

        return response()->json($plant->load('category'), 201);
    }

    public function updatePlant(Request $request, Plant $plant): JsonResponse
    {
        $data = $request->validate([
            'plant_category_id' => ['sometimes', 'required', 'integer', 'exists:plant_categories,id'],
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'description' => ['sometimes', 'nullable', 'string'],
            'daily_price' => ['sometimes', 'required', 'numeric', 'min:0', 'max:99999999.99', 'decimal:0,2'],
            'stock_quantity' => ['sometimes', 'required', 'integer', 'min:0', 'max:4294967295'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $plant = DB::transaction(function () use ($plant, $data) {
            $lockedPlant = Plant::whereKey($plant->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (
                array_key_exists('stock_quantity', $data)
                && $data['stock_quantity'] < $lockedPlant->getMinimumRequiredStockQuantity()
            ) {
                throw ValidationException::withMessages([
                    'stock_quantity' => 'A készlet nem csökkenthető a már jóváhagyott bérlésekhez szükséges mennyiség alá.',
                ]);
            }

            $lockedPlant->update($data);

            return $lockedPlant;
        });

        return response()->json($plant->load('category'));
    }

    public function uploadPlantImage(Request $request, Plant $plant): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $path = $request->file('image')->store('plants', 'public');

        if ($path === false) {
            abort(500, 'A kép mentése sikertelen.');
        }

        $oldPath = $plant->image_path;

        try {
            $plant->image_path = $path;
            $plant->save();
        } catch (\Throwable $exception) {
            Storage::disk('public')->delete($path);
            throw $exception;
        }

        $this->deleteUnusedImage($oldPath);

        return response()->json($plant->load('category'));
    }

    public function deletePlantImage(Plant $plant): JsonResponse
    {
        $oldPath = $plant->image_path;

        $plant->image_path = null;
        $plant->save();

        $this->deleteUnusedImage($oldPath);

        return response()->json($plant->load('category'));
    }

    private function deleteUnusedImage(?string $path): void
    {
        if (!$path || !str_starts_with($path, 'plants/')) {
            return;
        }

        if (Plant::where('image_path', $path)->exists()) {
            return;
        }

        Storage::disk('public')->delete($path);
    }
}
