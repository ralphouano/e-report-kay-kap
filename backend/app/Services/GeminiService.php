<?php

namespace App\Services;

use App\Exceptions\GeminiClassificationException;
use Illuminate\Support\Facades\Http;
use Exception;

class GeminiService
{
    public function classify(string $prompt): array
    {
        $apiKey = config('services.gemini.key');
        if (empty($apiKey)) {
            throw new GeminiClassificationException("Gemini API key is not configured.");
        }

        $url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" . $apiKey;

        try {
            $response = Http::timeout(10)->post($url, [
                'contents' => [
                    ['parts' => [['text' => $prompt]]]
                ],
                'safetySettings' => [
                    ['category' => 'HARM_CATEGORY_HARASSMENT', 'threshold' => 'BLOCK_MEDIUM_AND_ABOVE'],
                    ['category' => 'HARM_CATEGORY_HATE_SPEECH', 'threshold' => 'BLOCK_MEDIUM_AND_ABOVE']
                ]
            ]);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini API connection error/timeout: " . $e->getMessage(), 0, $e);
        }

        if ($response->failed()) {
            throw new GeminiClassificationException("Gemini API request failed: " . $response->status() . " " . $response->body());
        }

        $data = $response->json();
        $resultText = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        
        // Clean out potential markdown markers if returned
        $cleanedJson = trim($resultText);
        if (str_starts_with($cleanedJson, '```json')) {
            $cleanedJson = substr($cleanedJson, 7);
        } elseif (str_starts_with($cleanedJson, '```')) {
            $cleanedJson = substr($cleanedJson, 3);
        }
        if (str_ends_with($cleanedJson, '```')) {
            $cleanedJson = substr($cleanedJson, 0, -3);
        }
        $cleanedJson = trim($cleanedJson);

        $parsed = json_decode($cleanedJson, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new GeminiClassificationException("Failed to decode Gemini response as JSON: " . $resultText);
        }

        return $parsed;
    }

    public function describeMedia(string $mimeType, string $base64Data, string $prompt): array
    {
        $apiKey = config('services.gemini.key');
        if (empty($apiKey)) {
            throw new GeminiClassificationException("Gemini API key is not configured.");
        }

        $url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" . $apiKey;

        try {
            $response = Http::timeout(15)->post($url, [
                'contents' => [
                    [
                        'parts' => [
                            ['text' => $prompt],
                            [
                                'inlineData' => [
                                    'mimeType' => $mimeType,
                                    'data' => $base64Data
                                ]
                            ]
                        ]
                    ]
                ]
            ]);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini multimodal API connection error: " . $e->getMessage(), 0, $e);
        }

        if ($response->failed()) {
            throw new GeminiClassificationException("Gemini multimodal request failed: " . $response->status() . " " . $response->body());
        }

        $data = $response->json();
        $resultText = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        
        $cleanedJson = trim($resultText);
        if (str_starts_with($cleanedJson, '```json')) {
            $cleanedJson = substr($cleanedJson, 7);
        } elseif (str_starts_with($cleanedJson, '```')) {
            $cleanedJson = substr($cleanedJson, 3);
        }
        if (str_ends_with($cleanedJson, '```')) {
            $cleanedJson = substr($cleanedJson, 0, -3);
        }
        $cleanedJson = trim($cleanedJson);

        $parsed = json_decode($cleanedJson, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new GeminiClassificationException("Failed to decode Gemini multimodal response as JSON: " . $resultText);
        }

        return $parsed;
    }
}
