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
        
        return $this->cleanAndDecodeJson($resultText);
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
        
        return $this->cleanAndDecodeJson($resultText);
    }

    /**
     * Upload video to Gemini File API using the 2-step resumable upload format.
     * Note: Gemini deletes uploaded files automatically after 48 hours.
     */
    public function uploadToGeminiFiles(string $videoPath, string $mimeType): string
    {
        $apiKey = config('services.gemini.key');
        if (empty($apiKey)) {
            throw new GeminiClassificationException("Gemini API key is not configured.");
        }

        $videoData = file_get_contents($videoPath);
        $numBytes = strlen($videoData);

        // Step 1: Initiate upload and get upload URL
        try {
            $initResponse = Http::timeout(30)
                ->withHeaders([
                    'X-Goog-Upload-Protocol' => 'resumable',
                    'X-Goog-Upload-Command' => 'start',
                    'X-Goog-Upload-Header-Content-Length' => $numBytes,
                    'X-Goog-Upload-Header-Content-Type' => $mimeType,
                    'Content-Type' => 'application/json',
                ])
                ->post("https://generativelanguage.googleapis.com/upload/v1beta/files?key={$apiKey}", [
                    'file' => ['display_name' => 'incident-video']
                ]);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini File API initialization error: " . $e->getMessage(), 0, $e);
        }

        if ($initResponse->failed()) {
            throw new GeminiClassificationException('Gemini File API init failed: ' . $initResponse->body());
        }

        $uploadUrl = $initResponse->header('X-Goog-Upload-URL');

        // Step 2: Upload the actual bytes (120 seconds timeout for slower mobile connections)
        try {
            $uploadResponse = Http::timeout(120)
                ->withHeaders([
                    'Content-Length' => $numBytes,
                    'X-Goog-Upload-Offset' => 0,
                    'X-Goog-Upload-Command' => 'upload, finalize',
                ])
                ->withBody($videoData, $mimeType)
                ->post($uploadUrl);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini File upload connection error: " . $e->getMessage(), 0, $e);
        }

        if ($uploadResponse->failed()) {
            throw new GeminiClassificationException('Gemini File upload failed: ' . $uploadResponse->body());
        }

        $uri = $uploadResponse->json('file.uri');
        if (empty($uri)) {
            throw new GeminiClassificationException('Gemini File URI missing from response.');
        }

        return $uri;
    }

    /**
     * Poll the Gemini File API until the file is fully processed (ACTIVE).
     */
    public function waitForFileActive(string $fileUri): void
    {
        $apiKey = config('services.gemini.key');
        $fileName = str_replace('https://generativelanguage.googleapis.com/v1beta/', '', $fileUri);

        $attempts = 0;
        while ($attempts < 10) {
            try {
                $response = Http::timeout(10)
                    ->get("https://generativelanguage.googleapis.com/v1beta/{$fileName}?key={$apiKey}");
            } catch (Exception $e) {
                // Fail silently on timeout and continue retry
            }

            if (isset($response)) {
                $state = $response->json('state');
                if ($state === 'ACTIVE') return;
                if ($state === 'FAILED') {
                    throw new GeminiClassificationException('Gemini file processing failed.');
                }
            }

            sleep(2);
            $attempts++;
        }

        throw new GeminiClassificationException('Gemini file processing timed out.');
    }

    public function describeVideo(string $fileUri, string $prompt): array
    {
        $apiKey = config('services.gemini.key');
        if (empty($apiKey)) {
            throw new GeminiClassificationException("Gemini API key is not configured.");
        }

        $url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" . $apiKey;

        try {
            $response = Http::timeout(30)->post($url, [
                'contents' => [
                    [
                        'parts' => [
                            [
                                'fileData' => [
                                    'mimeType' => 'video/mp4',
                                    'fileUri' => $fileUri
                                ]
                            ],
                            ['text' => $prompt]
                        ]
                    ]
                ],
                'generationConfig' => [
                    'responseMimeType' => 'application/json'
                ]
            ]);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini Video API connection error: " . $e->getMessage(), 0, $e);
        }

        if ($response->failed()) {
            throw new GeminiClassificationException("Gemini Video request failed: " . $response->status() . " " . $response->body());
        }

        $data = $response->json();
        $resultText = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        
        return $this->cleanAndDecodeJson($resultText);
    }

    private function cleanAndDecodeJson(string $resultText): array
    {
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
}
