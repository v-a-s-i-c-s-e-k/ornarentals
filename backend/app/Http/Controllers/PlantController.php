<?php

namespace App\Http\Controllers;

use App\Models\Plant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
            'stock_quantity' => ['required', 'integer', 'min:0'],
            'image_path' => ['nullable', 'string', 'max:255'],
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
            'stock_quantity' => ['sometimes', 'required', 'integer', 'min:0'],
            'image_path' => ['sometimes', 'nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $plant->update($data);

        return response()->json($plant->load('category'));
    }
}
