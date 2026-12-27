<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Rental extends Model
{
    protected $fillable = [
        'start_date',
        'end_date',
        'notes',
    ];

    protected $appends = [
        'total_price',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
        ];
    }

    protected function totalPrice(): Attribute
    {
        return Attribute::make(
            get: function (): string {
                $days = $this->start_date->diffInDays($this->end_date);

                $dailyTotal = $this->rentalItems->sum(function (RentalItem $item) {
                    return $item->quantity * (float) $item->daily_price_at_booking;
                });

                return number_format($days * $dailyTotal, 2, '.', '');
            }
        );
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function rentalItems(): HasMany
    {
        return $this->hasMany(RentalItem::class);
    }
}
