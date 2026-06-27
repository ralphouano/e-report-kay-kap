<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HotspotAlert extends Model
{
    protected $fillable = [
        'detected_at',
        'payload'
    ];

    protected $casts = [
        'payload' => 'array',
        'detected_at' => 'datetime'
    ];
}
