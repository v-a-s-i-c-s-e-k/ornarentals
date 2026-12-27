<?php

namespace Tests\Feature;

use App\Http\Middleware\CheckRole;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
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

    public function test_guest_cannot_access_staff_rentals(): void
    {
        $this->getJson('/api/v1/staff/rentals')->assertUnauthorized();
    }

    public function test_guest_cannot_create_associate(): void
    {
        $this->postJson('/api/v1/admin/associates', [])->assertUnauthorized();
    }

    public function test_register_requires_basic_fields(): void
    {
        $this->postJson('/api/v1/register', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_login_requires_credentials(): void
    {
        $this->postJson('/api/v1/login', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_role_cannot_be_mass_assigned_on_user(): void
    {
        $user = new User();

        $this->assertFalse($user->isFillable('role'));
        $this->assertTrue($user->isFillable('name'));
        $this->assertTrue($user->isFillable('email'));
        $this->assertTrue($user->isFillable('password'));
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

    public function test_associate_role_is_rejected_for_admin(): void
    {
        $request = Request::create('/test', 'GET');
        $request->setUserResolver(fn () => (object) ['role' => 'associate']);

        $this->expectException(HttpException::class);

        (new CheckRole())->handle(
            $request,
            fn (Request $request) => new Response('OK'),
            'admin'
        );
    }

    public function test_rental_routes_have_correct_permissions(): void
    {
        $this->assertRouteMiddleware('POST', '/api/v1/rentals', [
            'auth:sanctum', 'role:customer',
        ]);

        $this->assertRouteMiddleware('PATCH', '/api/v1/rentals/1/cancel', [
            'auth:sanctum', 'role:customer',
        ]);

        $this->assertRouteMiddleware('PATCH', '/api/v1/staff/rentals/1/approve', [
            'auth:sanctum', 'role:admin,associate',
        ]);

        $this->assertRouteMiddleware('PATCH', '/api/v1/staff/rentals/1/status', [
            'auth:sanctum', 'role:admin,associate',
        ]);
    }

    public function test_image_management_requires_admin(): void
    {
        $this->assertRouteMiddleware('POST', '/api/v1/admin/plants/1/image', [
            'auth:sanctum', 'role:admin',
        ]);

        $this->assertRouteMiddleware('DELETE', '/api/v1/admin/plants/1/image', [
            'auth:sanctum', 'role:admin',
        ]);
    }

    public function test_associate_creation_requires_admin(): void
    {
        $this->assertRouteMiddleware('POST', '/api/v1/admin/associates', [
            'auth:sanctum', 'role:admin',
        ]);
    }

    public function test_plant_availability_is_public(): void
    {
        $route = Route::getRoutes()->match(
            Request::create('/api/v1/plants/1/availability', 'GET')
        );

        $this->assertNotContains('auth:sanctum', $route->gatherMiddleware());
        $this->assertNotContains('role:admin', $route->gatherMiddleware());
    }

    private function assertRouteMiddleware(
        string $method,
        string $path,
        array $expectedMiddleware
    ): void {
        $route = Route::getRoutes()->match(Request::create($path, $method));

        foreach ($expectedMiddleware as $middleware) {
            $this->assertContains($middleware, $route->gatherMiddleware());
        }
    }
}
