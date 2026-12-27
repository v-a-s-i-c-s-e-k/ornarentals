<?php

namespace Tests\Feature;

use App\Http\Middleware\CheckRole;
use App\Models\Rental;
use App\Models\RentalItem;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class BackendRulesTest extends TestCase
{
    public function test_total_price_uses_booking_prices_and_rental_days(): void
    {
        $rental = new Rental([
            'start_date' => '2027-01-10',
            'end_date' => '2027-01-12',
        ]);

        $first = new RentalItem(['plant_id' => 1, 'quantity' => 2]);
        $first->daily_price_at_booking = '1800.00';

        $second = new RentalItem(['plant_id' => 2, 'quantity' => 1]);
        $second->daily_price_at_booking = '900.00';

        $rental->setRelation('rentalItems', new Collection([$first, $second]));

        $this->assertSame('9000.00', $rental->total_price);
    }

    public function test_empty_rental_has_zero_total_price(): void
    {
        $rental = new Rental([
            'start_date' => '2027-01-10',
            'end_date' => '2027-01-12',
        ]);

        $rental->setRelation('rentalItems', new Collection());

        $this->assertSame('0.00', $rental->total_price);
    }

    public function test_guest_cannot_access_admin_users(): void
    {
        $this->getJson('/api/v1/admin/users')->assertUnauthorized();
    }

    public function test_guest_cannot_create_rental(): void
    {
        $this->postJson('/api/v1/rentals', [])->assertUnauthorized();
    }

    public function test_associate_role_is_allowed_for_staff(): void
    {
        $request = Request::create('/test', 'GET');
        $request->setUserResolver(fn () => (object) ['role' => 'associate']);

        $response = (new CheckRole())->handle(
            $request,
            fn (Request $request) => new Response('OK'),
            'admin',
            'associate'
        );

        $this->assertSame(200, $response->getStatusCode());
    }

    public function test_customer_role_is_rejected_for_admin(): void
    {
        $request = Request::create('/test', 'GET');
        $request->setUserResolver(fn () => (object) ['role' => 'customer']);

        $this->expectException(HttpException::class);
        $this->expectExceptionMessage('Nincs jogosultság.');

        (new CheckRole())->handle(
            $request,
            fn (Request $request) => new Response('OK'),
            'admin'
        );
    }
}
