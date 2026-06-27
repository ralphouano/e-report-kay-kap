<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Services\GeminiService;
use App\Exceptions\GeminiClassificationException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Config;

class GeminiServiceTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Config::set('services.gemini.key', 'mock-api-key');
    }

    public function test_classify_returns_decoded_json_on_success(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => '{"severity": "high", "category": "fire", "summary": "Fire incident"}']
                            ]
                        ]
                    ]
                ]
            ], 200)
        ]);

        $service = new GeminiService();
        $result = $service->classify('Test Prompt');

        $this->assertEquals('high', $result['severity']);
        $this->assertEquals('fire', $result['category']);
        $this->assertEquals('Fire incident', $result['summary']);
    }

    public function test_classify_throws_exception_on_timeout(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => function () {
                throw new \Illuminate\Http\Client\ConnectionException("Connection timed out");
            }
        ]);

        $this->expectException(GeminiClassificationException::class);
        $this->expectExceptionMessage('timeout');

        $service = new GeminiService();
        $service->classify('Test Prompt');
    }

    public function test_classify_throws_exception_on_invalid_json(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'invalid-non-json-string']
                            ]
                        ]
                    ]
                ]
            ], 200)
        ]);

        $this->expectException(GeminiClassificationException::class);
        $this->expectExceptionMessage('decode');

        $service = new GeminiService();
        $service->classify('Test Prompt');
    }
}
