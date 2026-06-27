<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Report extends Model
{
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id',
        'user_id',
        'title',
        'description',
        'category',
        'duplicate_status',
        'related_report_ids',
        'purok',
        'media_urls',
        'status',
        'severity',
        'ai_status',
        'ai_summary'
    ];

    protected $casts = [
        'media_urls' => 'array',
        'related_report_ids' => 'array'
    ];
}
