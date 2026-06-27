<?php

namespace App\Http\Controllers;

use App\Services\GeminiService;
use Illuminate\Http\Request;
use Exception;

class MediaAnalysisController extends Controller
{
    public function analyze(Request $request, GeminiService $gemini)
    {
        $request->validate([
            'file' => 'required|file|max:20480', // Support up to 20MB files
        ]);

        $file = $request->file('file');
        
        // 1. Scrape EXIF metadata if it's a compatible image
        $exif = null;
        if (in_array($file->getMimeType(), ['image/jpeg', 'image/tiff'])) {
            if (function_exists('exif_read_data')) {
                try {
                    $exif = @exif_read_data($file->getRealPath());
                } catch (\Throwable $e) {
                    // Fail silently for corrupted headers
                }
            }
        }

        $lat = null;
        $lng = null;
        $capturedAt = null;

        if ($exif) {
            if (isset($exif['GPSLatitude'], $exif['GPSLatitudeRef'])) {
                $lat = $this->getGpsDecimal($exif['GPSLatitude'], $exif['GPSLatitudeRef']);
            }
            if (isset($exif['GPSLongitude'], $exif['GPSLongitudeRef'])) {
                $lng = $this->getGpsDecimal($exif['GPSLongitude'], $exif['GPSLongitudeRef']);
            }
            if (isset($exif['DateTimeOriginal'])) {
                $capturedAt = $exif['DateTimeOriginal'];
            } elseif (isset($exif['DateTime'])) {
                $capturedAt = $exif['DateTime'];
            }
        }

        // 2. Base64 encode file and request Gemini multimodal analysis
        try {
            $base64 = base64_encode(file_get_contents($file->getRealPath()));
            $mimeType = $file->getMimeType();

            $prompt = <<<PROMPT
You are a multimodal incident analyzer for Barangay Camaman-an.
Analyze this uploaded media and describe the incident shown.

Generate a JSON object matching this schema. Return ONLY raw JSON, no markdown formatting:
{
  "title": "A short, descriptive title under 10 words",
  "description": "A clear, objective description under 150 words of what incident is happening in the media",
  "inferred_purok": "Select one: Purok 1, Purok 2, Purok 3, Purok 4, Purok 5, Purok 6, Purok 7, Purok 8, or null if unknown",
  "inferred_category": "Select one: flood, fire, crime, infrastructure, health, noise, environment, disaster, or other"
}
PROMPT;

            $aiData = $gemini->describeMedia($mimeType, $base64, $prompt);

            return response()->json([
                'title' => $aiData['title'] ?? '',
                'description' => $aiData['description'] ?? '',
                'purok' => $aiData['inferred_purok'] ?? null,
                'category' => $aiData['inferred_category'] ?? 'other',
                'metadata' => [
                    'captured_at' => $capturedAt,
                    'gps' => ($lat && $lng) ? ['lat' => $lat, 'lng' => $lng] : null
                ]
            ]);
        } catch (Exception $e) {
            return response()->json(['error' => 'Media analysis failed: ' . $e->getMessage()], 500);
        }
    }

    private function getGpsDecimal(array $coordinates, string $ref): ?float
    {
        if (count($coordinates) < 3) return null;

        $degrees = $this->rationalToFloat($coordinates[0]);
        $minutes = $this->rationalToFloat($coordinates[1]);
        $seconds = $this->rationalToFloat($coordinates[2]);

        $decimal = $degrees + ($minutes / 60.0) + ($seconds / 3600.0);
        
        if ($ref === 'S' || $ref === 'W') {
            $decimal = -$decimal;
        }

        return $decimal;
    }

    private function rationalToFloat(string $rational): float
    {
        $parts = explode('/', $rational);
        if (count($parts) === 2 && $parts[1] != 0) {
            return (float) $parts[0] / (float) $parts[1];
        }
        return (float) $rational;
    }
}
