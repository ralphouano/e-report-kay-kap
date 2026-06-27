<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\HotspotAlert;
use App\Jobs\DetectHotspotsJob;
use App\Services\GeminiService;
use Illuminate\Support\Facades\Queue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Carbon\Carbon;

class DetectHotspotsTest extends TestCase
{
    use RefreshDatabase;

    public function test_artisan_command_dispatches_hotspot_job(): void
    {
        Queue::fake();

        $this->artisan('ai:detect-hotspots')
            ->assertExitCode(0);

        Queue::assertDispatched(DetectHotspotsJob::class);
    }

    public function test_hotspot_job_inserts_when_hotspots_exist(): void
    {
        $detectedAt = Carbon::now()->toDateTimeString();

        $this->mock(GeminiService::class, function ($mock) {
            $mock->shouldReceive('classify')
                ->once()
                ->andReturn([
                    'hotspots' => [
                        [
                            'purok' => 'Purok 4',
                            'incident_count' => 3,
                            'dominant_category' => 'flood',
                            'highest_severity' => 'medium',
                            'alert_message' => 'Purok 4 flood warning.'
                        ]
                    ]
                ]);
        });

        $job = new DetectHotspotsJob('mock-toon-block', $detectedAt);
        $job->handle(app(GeminiService::class));

        $this->assertDatabaseHas('hotspot_alerts', [
            'detected_at' => $detectedAt
        ]);

        $alert = HotspotAlert::first();
        $this->assertEquals('Purok 4', $alert->payload['hotspots'][0]['purok']);
    }

    public function test_hotspot_job_does_not_insert_when_hotspots_empty(): void
    {
        $detectedAt = Carbon::now()->toDateTimeString();

        $this->mock(GeminiService::class, function ($mock) {
            $mock->shouldReceive('classify')
                ->once()
                ->andReturn([
                    'hotspots' => []
                ]);
        });

        $job = new DetectHotspotsJob('mock-toon-block', $detectedAt);
        $job->handle(app(GeminiService::class));

        // Assert that no row is created
        $this->assertEquals(0, HotspotAlert::count());
    }
}
