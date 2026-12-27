<?php

namespace App\Http\Controllers;

use App\Models\Plant;
use App\Models\Rental;
use App\Models\RentalItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RentalController extends Controller
{
    public function getRentals(Request $request): JsonResponse
    {
        $rentals = $request->user()
            ->rentals()
            ->with('rentalItems.plant')
            ->orderByDesc('id')
            ->get();

        return response()->json($rentals);
    }

    public function getStaffRentals(): JsonResponse
    {
        $rentals = Rental::with([
            'user:id,name',
            'rentalItems.plant',
        ])
            ->orderByDesc('id')
            ->get();

        return response()->json($rentals);
    }

    public function createRental(Request $request): JsonResponse
    {
        $data = $request->validate([
            'plant_id' => ['required', 'integer', 'exists:plants,id'],
            'quantity' => ['required', 'integer', 'min:1'],
            'start_date' => ['required', 'date', 'after_or_equal:today'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $plant = Plant::findOrFail($data['plant_id']);

        if (!$plant->is_active) {
            throw ValidationException::withMessages([
                'plant_id' => 'A kiválasztott növény nem bérelhető.',
            ]);
        }

        if ($data['quantity'] > $plant->stock_quantity) {
            throw ValidationException::withMessages([
                'quantity' => 'Nincs elegendő növény készleten.',
            ]);
        }

        $rental = DB::transaction(function () use ($request, $data, $plant) {
            $rental = $request->user()->rentals()->create([
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'notes' => $data['notes'] ?? null,
            ]);

            $item = new RentalItem([
                'plant_id' => $plant->id,
                'quantity' => $data['quantity'],
            ]);

            $item->daily_price_at_booking = $plant->daily_price;

            $rental->rentalItems()->save($item);

            return $rental;
        });

        return response()->json(
            $rental->fresh()->load('rentalItems.plant'),
            201
        );
    }

    public function approveRental(Rental $rental): JsonResponse
    {
        $rental = DB::transaction(function () use ($rental) {
            $rental = Rental::whereKey($rental->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($rental->status !== 'requested') {
                throw ValidationException::withMessages([
                    'status' => 'Csak beérkezett bérlési igény hagyható jóvá.',
                ]);
            }

            $items = $rental->rentalItems()
                ->orderBy('plant_id')
                ->get();

            if ($items->isEmpty()) {
                throw ValidationException::withMessages([
                    'rental' => 'A bérlés nem tartalmaz növényt.',
                ]);
            }

            foreach ($items as $item) {
                $plant = Plant::whereKey($item->plant_id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if (!$plant->is_active) {
                    throw ValidationException::withMessages([
                        'plant' => 'A növény jelenleg nem bérelhető.',
                    ]);
                }

                $reservedQuantity = RentalItem::where('plant_id', $plant->id)
                    ->whereHas('rental', function ($query) use ($rental) {
                        $query->whereIn('status', ['approved', 'active'])
                            ->whereDate('start_date', '<', $rental->end_date)
                            ->whereDate('end_date', '>', $rental->start_date);
                    })
                    ->sum('quantity');

                if ($reservedQuantity + $item->quantity > $plant->stock_quantity) {
                    throw ValidationException::withMessages([
                        'quantity' => 'Nincs elegendő szabad készlet a megadott időszakban.',
                    ]);
                }
            }

            $rental->status = 'approved';
            $rental->save();

            return $rental;
        });

        return response()->json(
            $rental->load('user:id,name', 'rentalItems.plant')
        );
    }

    public function updateRentalStatus(Request $request, Rental $rental): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:active,completed,cancelled'],
        ]);

        $allowedTransitions = [
            'requested' => ['cancelled'],
            'approved' => ['active', 'cancelled'],
            'active' => ['completed'],
        ];

        $rental = DB::transaction(function () use ($rental, $data, $allowedTransitions) {
            $rental = Rental::whereKey($rental->id)
                ->lockForUpdate()
                ->firstOrFail();

            $allowed = $allowedTransitions[$rental->status] ?? [];

            if (!in_array($data['status'], $allowed, true)) {
                throw ValidationException::withMessages([
                    'status' => 'Ez az állapotváltás nem engedélyezett.',
                ]);
            }

            $rental->status = $data['status'];
            $rental->save();

            return $rental;
        });

        return response()->json(
            $rental->load('user:id,name', 'rentalItems.plant')
        );
    }

    public function cancelRental(Request $request, Rental $rental): JsonResponse
    {
        $rental = DB::transaction(function () use ($request, $rental) {
            $rental = $request->user()
                ->rentals()
                ->whereKey($rental->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (!in_array($rental->status, ['requested', 'approved'], true)) {
                throw ValidationException::withMessages([
                    'status' => 'Ez a bérlés már nem mondható le.',
                ]);
            }

            if (
                $rental->status === 'approved'
                && $rental->start_date->lessThanOrEqualTo(today())
            ) {
                throw ValidationException::withMessages([
                    'status' => 'A megkezdődött időszakhoz tartozó bérlést csak munkatárs kezelheti.',
                ]);
            }

            $rental->status = 'cancelled';
            $rental->save();

            return $rental;
        });

        return response()->json(
            $rental->load('rentalItems.plant')
        );
    }
}
