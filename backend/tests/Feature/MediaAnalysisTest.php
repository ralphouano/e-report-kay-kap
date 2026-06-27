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
                    'extracted_location' => 'Purok 4',
                    'extracted_time' => 'Around 3PM',
                    'extracted_conditions' => 'flooded street',
                    'title' => 'Flooding in Camaman-an',
                    'description' => 'Severe flood waters rising on the streets.'
                ]);
        });

        Storage::fake('public');
        $file = UploadedFile::fake()->image('flood.jpg');

        // Bypass the Supabase token check for feature testing convenience
        $response = $this->withoutMiddleware(\App\Http\Middleware\VerifySupabaseToken::class)
            ->postJson('/api/ai/analyze-media', [
                'file' => $file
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
        $this->assertEquals('Purok 4', $response->json('hints.location'));
    }
}
