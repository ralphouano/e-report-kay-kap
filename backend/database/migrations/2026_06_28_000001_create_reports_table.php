<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('user_id');
            $table->string('title', 255);
            $table->text('description');
            $table->string('category', 50)->default('other');
            $table->string('duplicate_status', 20)->default('unique');
            $table->jsonb('related_report_ids')->default('[]');
            $table->string('purok', 100)->nullable();
            $table->jsonb('media_urls')->default('[]');
            $table->string('status', 50)->default('pending'); // pending, responding, addressed
            $table->string('severity', 50)->default('unranked'); // unranked, low, medium, high, critical
            $table->string('ai_status', 50)->default('pending'); // pending, processing, completed, failed
            $table->text('ai_summary')->nullable();
            $table->timestamps();
        });

        // Add database check constraint for description length (MySQL specific, skip in SQLite testing)
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement('ALTER TABLE reports ADD CONSTRAINT check_description_length CHECK (char_length(description) <= 2000);');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
