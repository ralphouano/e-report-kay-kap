<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\Report;
use App\Jobs\CheckDuplicateReport;
use App\Services\GeminiService;
use Illuminate\Foundation\Testing\RefreshDatabase;

class CheckDuplicateReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_check_duplicate_report_updates_report_status(): void
    {
        // Create an existing report
        $report1 = Report::create([
            'id' => '00000000-0000-0000-0000-000000000001',
            'user_id' => '00000000-0000-0000-0000-000000000002',
            'title' => 'Flooding at Purok 4',
            'description' => 'Heavy rainfall flooded the streets.',
            'category' => 'flood',
            'severity' => 'medium',
            'ai_status' => 'completed',
            'ai_summary' => 'Street flood'
        ]);

        // Create a new incoming duplicate report
        $report2 = Report::create([
            'id' => '00000000-0000-0000-0000-000000000003',
            'user_id' => '00000000-0000-0000-0000-000000000002',
            'title' => 'Flood CDO Camaman-an',
            'description' => 'Purok 4 is flooded again.',
            'category' => 'flood',
            'severity' => 'unranked',
            'ai_status' => 'pending'
        ]);

        // Mock GeminiService to return a duplicate detection result
        $this->mock(GeminiService::class, function ($mock) {
            $mock->shouldReceive('classify')
                ->once()
                ->andReturn([
                    'status' => 'duplicate',
                    'related_ids' => ['00000000-0000-0000-0000-000000000001']
                ]);
        });

        // Run job manually injecting the mocked service
        $job = new CheckDuplicateReport($report2);
        $job->handle(app(GeminiService::class));

        // Assert database values updated
        $report2->refresh();
        $this->assertEquals('duplicate', $report2->duplicate_status);
        $this->assertEquals(['00000000-0000-0000-0000-000000000001'], $report2->related_report_ids);
    }
}
