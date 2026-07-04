<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->timestamp('captured_at')->nullable();
            $table->decimal('capture_lat', 10, 8)->nullable();
            $table->decimal('capture_lng', 11, 8)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->dropColumn(['captured_at', 'capture_lat', 'capture_lng']);
        });
    }
};
