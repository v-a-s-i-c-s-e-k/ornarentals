<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function getUsers(): JsonResponse
    {
        $users = User::orderBy('name')
            ->get(['id', 'name', 'email', 'role']);

        return response()->json($users);
    }

    public function createAssociate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = new User($data);
        $user->role = 'associate';
        $user->save();

        return response()->json([
            'message' => 'Munkatársi fiók sikeresen létrehozva.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ], 201);
    }
}
