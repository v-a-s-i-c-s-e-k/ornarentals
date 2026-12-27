<?php

namespace App\Http\Controllers;

use App\Models\PlantCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PlantCategoryController extends Controller
{
    public function getPlantCategories(): JsonResponse
    {
        $categories = PlantCategory::orderBy('name')
            ->get(['id', 'name', 'description']);

        return response()->json($categories);
    }

    public function createPlantCategory(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:plant_categories,name'],
            'description' => ['nullable', 'string'],
        ]);

        $category = PlantCategory::create($data);

        return response()->json($category, 201);
    }

    public function updatePlantCategory(
        Request $request,
        PlantCategory $category
    ): JsonResponse {
        $data = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('plant_categories', 'name')->ignore($category->id),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
        ]);

        $category->update($data);

        return response()->json($category);
    }
}
