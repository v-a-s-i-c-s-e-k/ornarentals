<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Plant extends Model
{
    protected $fillable = [
        'plant_category_id',
        'name',
        'description',
        'daily_price',
        'stock_quantity',
        'image_path',
        'is_active',
    ];

    protected $appends = ['image_url'];

    protected function casts(): array
    {
        return [
            'daily_price' => 'decimal:2',
            'stock_quantity' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    protected function imageUrl(): Attribute
    {
        return Attribute::make(
            get: fn (): ?string => $this->image_path
                ? asset('storage/'.$this->image_path)
                : null
        );
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(
            PlantCategory::class,
            'plant_category_id'
        );
    }

    public function rentalItems(): HasMany
    {
        return $this->hasMany(RentalItem::class);
    }

    public function getAvailableQuantity(string $startDate, string $endDate): int
    {
        $reserved = $this->getMaximumReservedQuantity($startDate, $endDate);

        return max(0, $this->stock_quantity - $reserved);
    }

    public function getMinimumRequiredStockQuantity(): int
    {
        return $this->getMaximumReservedQuantity();
    }

    private function getMaximumReservedQuantity(
        ?string $startDate = null,
        ?string $endDate = null
    ): int {
        $items = $this->rentalItems()
            ->whereHas('rental', function (Builder $query) use ($startDate, $endDate) {
                $query->whereIn('status', ['approved', 'active']);

                if ($startDate !== null && $endDate !== null) {
                    $query->whereDate('start_date', '<', $endDate)
                        ->whereDate('end_date', '>', $startDate);
                }
            })
            ->with('rental')
            ->get();

        $events = [];

        foreach ($items as $item) {
            $start = $item->rental->start_date->toDateString();
            $end = $item->rental->end_date->toDateString();

            if ($startDate !== null && $start < $startDate) {
                $start = $startDate;
            }

            if ($endDate !== null && $end > $endDate) {
                $end = $endDate;
            }

            if ($start >= $end) {
                continue;
            }

            $events[$start] = ($events[$start] ?? 0) + $item->quantity;
            $events[$end] = ($events[$end] ?? 0) - $item->quantity;
        }

        ksort($events);

        $current = 0;
        $maximum = 0;

        foreach ($events as $change) {
            $current += $change;
            $maximum = max($maximum, $current);
        }

        return $maximum;
    }
}
