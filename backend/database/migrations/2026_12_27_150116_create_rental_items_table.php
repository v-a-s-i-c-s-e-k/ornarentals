<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rental_items', function (Blueprint $table) {
            $table->id();

            $table->foreignId('rental_id')
                ->constrained('rentals')
                ->restrictOnDelete();

            $table->foreignId('plant_id')
                ->constrained('plants')
                ->restrictOnDelete();

            $table->unsignedInteger('quantity');

            $table->decimal('daily_price_at_booking', 10, 2);

            $table->unique(['rental_id', 'plant_id']);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rental_items');
    }
};
