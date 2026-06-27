<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\WeeklyBriefing;
use App\Jobs\GenerateWeeklyBriefingJob;
use App\Services\GeminiService;
use Illuminate\Support\Facades\Queue;
use Illuminate\Foundation\Testing\RefreshDatabase;

class GenerateWeeklyBriefingTest extends TestCase
{
    use RefreshDatabase;

    public function test_artisan_command_dispatches_weekly_briefing_job(): void
    {
        Queue::fake();

        $this->artisan('ai:weekly-briefing')
            ->assertExitCode(0);

        Queue::assertPushed(GenerateWeeklyBriefingJob::class);
    }

    public function test_weekly_briefing_job_inserts_payload_with_period(): void
    {
        $start = '2026-06-21';
        $end = '2026-06-27';

        $this->mock(GeminiService::class, function ($mock) {
            $mock->shouldReceive('classify')
                ->once()
                ->andReturn([
                    'period' => '2026-06-21 to 2026-06-27',
                    'total_reports' => 10,
                    'by_category' => ['flood' => 5, 'fire' => 2, 'crime' => 1, 'infrastructure' => 1, 'health' => 1, 'noise' => 0, 'environment' => 0, 'disaster' => 0, 'other' => 0],
                    'by_severity' => ['critical' => 1, 'high' => 2, 'medium' => 4, 'low' => 3, 'unranked' => 0],
                    'unresolved_count' => 3,
                    'top_concern' => 'Flooding at Purok 4 is unresolved.',
                    'recommendation' => 'Deploy response teams.'
                ]);
        });

        $job = new GenerateWeeklyBriefingJob('mock-toon-block', $start, $end);
        $job->handle(app(GeminiService::class));

        $briefing = WeeklyBriefing::first();
        $this->assertNotNull($briefing);
        $this->assertStringStartsWith($start, $briefing->period_start);
        $this->assertStringStartsWith($end, $briefing->period_end);

        $briefing = WeeklyBriefing::first();
        $this->assertEquals(10, $briefing->payload['total_reports']);
        $this->assertEquals('Deploy response teams.', $briefing->payload['recommendation']);
    }
}
