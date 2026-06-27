<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Services\GeminiService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Foundation\Testing\RefreshDatabase;

class MediaAnalysisTest extends TestCase
{
    use RefreshDatabase;

    public function test_analyze_media_returns_scraped_details_and_metadata(): void
    {
        $this->mock(GeminiService::class, function ($mock) {
            $mock->shouldReceive('describeMedia')
                ->once()
                ->andReturn([
                    'is_valid' => true,
                    'rejection_reason' => null,
                    'visual_conditions' => 'Purok 4 near covered court',
                    'infrastructure_affected' => 'road',
                    'title' => 'Flooding in Camaman-an',
                    'description' => 'Severe flood waters rising on the streets.'
                ]);
        });

        Storage::fake('public');
        $file = UploadedFile::fake()->image('flood.jpg');

        // Bypass the Supabase token check for feature testing convenience
        $response = $this->withoutMiddleware(\App\Http\Middleware\VerifySupabaseToken::class)
            ->postJson('/api/ai/analyze-media', [
                'file' => $file,
                'captured_at' => '2026-06-28 14:32:00'
            ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'valid',
                'title',
                'description',
                'hints' => [
                    'location',
                    'time',
                    'conditions'
                ]
            ]);

        $this->assertTrue($response->json('valid'));
        $this->assertEquals('Flooding in Camaman-an', $response->json('title'));
        $this->assertEquals('Purok 4 near covered court', $response->json('hints.location'));
        $this->assertEquals('2026-06-28 14:32:00', $response->json('hints.time'));
    }

    public function test_store_report_rejects_non_genuine_media_submissions(): void
    {
        $this->mock(GeminiService::class, function ($mock) {
            $mock->shouldReceive('describeMedia')
                ->once()
                ->andReturn([
                    'is_valid' => false,
                    'rejection_reason' => 'This is a meme and not a real incident.'
                ]);
        });

        $response = $this->withoutMiddleware(\App\Http\Middleware\VerifySupabaseToken::class)
            ->postJson('/api/reports', [
                'id' => \Illuminate\Support\Str::uuid()->toString(),
                'title' => 'Test title',
                'description' => 'Test description',
                'photos' => [
                    [
                        'data' => 'data:image/jpeg;base64,' . base64_encode('fake-image-data'),
                        'captured_at' => '2026-06-28 14:32:00',
                        'lat' => 8.4542,
                        'lng' => 124.6319
                    ]
                ],
                'ai_pre_validated_at' => null
            ]);

        $response->assertStatus(422)
            ->assertJson([
                'error' => 'This is a meme and not a real incident.'
            ]);
    }
}

