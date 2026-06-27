<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Exception;

class GeminiService
{
    public function analyzeIncident(string $title, string $description): array
    {
        $apiKey = env('GEMINI_API_KEY');
        $url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=" . $apiKey;

        $systemPrompt = "You are an AI assistant designed to classify barangay safety incidents. Analyze the following incident Title and Description. Return JSON containing 'severity' (string matching exactly low, medium, high, or critical) and 'summary' (string under 120 characters summary of the problem). Do NOT output markdown ticks or other text, return ONLY raw JSON matching this format: {\"severity\": \"medium\", \"summary\": \"description here\"}.";

        // HTTP request with strict 10-second timeout
        $response = Http::timeout(10)->post($url, [
            'contents' => [
                ['parts' => [['text' => $systemPrompt . "\n\nIncident Title: {$title}\nDescription: {$description}"]] ]
            ],
            'safetySettings' => [
                ['category' => 'HARM_CATEGORY_HARASSMENT', 'threshold' => 'BLOCK_MEDIUM_AND_ABOVE'],
                ['category' => 'HARM_CATEGORY_HATE_SPEECH', 'threshold' => 'BLOCK_MEDIUM_AND_ABOVE']
            ]
        ]);

        if ($response->failed()) {
            throw new Exception("Gemini API request failed: " . $response->body());
        }

        $data = $response->json();
        $resultText = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        $cleanedJson = trim(str_replace(['```json', '```'], '', $resultText));

        $parsed = json_decode($cleanedJson, true);
        if (!$parsed || !isset($parsed['severity']) || !isset($parsed['summary'])) {
            throw new Exception("Invalid response structure received from Gemini API: " . $resultText);
        }

        return $parsed;
    }
}
