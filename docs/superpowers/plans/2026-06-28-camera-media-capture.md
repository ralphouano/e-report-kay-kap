# Refined Cross-Platform Camera Capture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ditch HTML5 `getUserMedia` and direct canvas captures (which are prone to black screens and are unsupported on Safari iOS). Replace with native file inputs that utilize the browser `capture="environment"` attribute on mobile to launch the native camera app, with soft GPS degradation and video duration checks (5-20s).

**Architecture:**
1. **Frontend Refactoring:** 
   * Modify `ReportForm.jsx` to render native file inputs for photos and videos.
   * On mobile, inject the `capture="environment"` attribute to trigger the native camera app directly. On desktops/laptops, fall back to the standard file picker.
   * Run background `navigator.geolocation` prompts during file capture. If geolocation is denied or unavailable, silently proceed without it (tagging `lat: null` and `lng: null`).
   * Read video metadata duration at load time. Reject files under 5 seconds, over 20 seconds, or larger than 15MB with a helpful error message.
2. **Backend Verification:**
   * Ensure `ReportController@store` continues to handle nullable coordinates.

**Tech Stack:** React (Vite), Laravel 11

---

### Task 1: Update Frontend Component with Cross-Platform Camera & Metadata Checks

**Files:**
- Modify: `frontend/src/components/ReportForm.jsx`

- [ ] **Step 1: Write the updated native camera picker, geocoding logic, and interactive suggestions UI**

Overwrite [ReportForm.jsx](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/frontend/src/components/ReportForm.jsx) with the following cross-platform implementation:

```javascript
import React, { useState, useRef } from 'react';
import { supabase } from '../supabase';
import { API_URL } from '../config';

export default function ReportForm({ onReportSubmitted }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [purok, setPurok] = useState('');
  const [captures, setCaptures] = useState([]); // Max 5 captures
  const [videoFile, setVideoFile] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [hints, setHints] = useState(null);
  const [aiPreValidatedAt, setAiPreValidatedAt] = useState(null);
  
  const [videoError, setVideoError] = useState(null);
  const [gpsNote, setGpsNote] = useState(null);

  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

  // Fetch Purok name from reverse geocoding coordinates
  const fetchPurokFromGps = async (lat, lng) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
        headers: {
          'User-Agent': 'E-Sumbong-App/1.0'
        }
      });
      if (!res.ok) return;
      const data = await res.json();
      const displayName = data.display_name || '';
      const match = displayName.match(/Purok\s*([1-8])/i);
      if (match) {
        setPurok(`Purok ${match[1]}`);
      }
    } catch (err) {
      console.error('Reverse geocoding failed:', err);
    }
  };

  const handlePhotoCapture = async (e) => {
    setErrorMsg('');
    setSuccessMsg('');
    const files = Array.from(e.target.files);
    if (!files.length) return;

    const remaining = 5 - captures.length;
    const toProcess = files.slice(0, remaining);

    // GPS optional — silent fail
    let lat = null, lng = null;
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 5000
        });
      });
      lat = position.coords.latitude;
      lng = position.coords.longitude;
      setGpsNote(null);
      
      // Auto-geocode Purok using first photo location
      if (captures.length === 0) {
        fetchPurokFromGps(lat, lng);
      }
    } catch (err) {
      setGpsNote('📍 Location not attached — GPS unavailable or permission denied.');
    }

    const newCaptures = await Promise.all(toProcess.map(file => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve({
          data: ev.target.result,
          captured_at: new Date().toISOString(),
          lat,
          lng,
          name: file.name
        });
        reader.readAsDataURL(file);
      });
    }));

    setCaptures(prev => [...prev, ...newCaptures].slice(0, 5));
    setAiPreValidatedAt(null); // Reset prevalidation on new photos
    e.target.value = ''; // Reset input to allow duplicate selection
  };

  const handleVideoCapture = (e) => {
    setVideoError(null);
    setErrorMsg('');
    setSuccessMsg('');
    const file = e.target.files[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';

    tempVideo.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      const duration = tempVideo.duration;

      if (duration < 5) {
        setVideoError('Video is too short. Minimum is 5 seconds.');
        e.target.value = '';
        return;
      }
      if (duration > 20) {
        setVideoError('Video exceeds 20 seconds. Please record or trim to under 20 seconds.');
        e.target.value = '';
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        setVideoError('Video exceeds 15MB. Please use a shorter or lower quality clip.');
        e.target.value = '';
        return;
      }

      setVideoFile(file);
      setAiPreValidatedAt(null);
    };

    tempVideo.onerror = () => {
      setVideoError('Could not read video file. Please try a different format.');
      e.target.value = '';
    };

    tempVideo.src = url;
  };

  const handleAnalyzeMedia = async () => {
    if (captures.length === 0) return;
    setAnalyzing(true);
    setErrorMsg('');
    setSuccessMsg('');
    setHints(null);

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;

      // Convert capture to File to send to API
      const base64 = captures[0].data.split(',')[1];
      const binary = atob(base64);
      const array = [];
      for (let i = 0; i < binary.length; i++) {
        array.push(binary.charCodeAt(i));
      }
      const fileBlob = new Blob([new Uint8Array(array)], { type: 'image/jpeg' });
      const imageFile = new File([fileBlob], 'capture.jpg', { type: 'image/jpeg' });

      const formData = new FormData();
      formData.append('file', imageFile);
      formData.append('rough_note', description);
      formData.append('captured_at', captures[0].captured_at);
      formData.append('captured_location', captures[0].lat ? `${captures[0].lat.toFixed(6)}° N, ${captures[0].lng.toFixed(6)}° E` : 'unknown');
      formData.append('purok', purok || 'unknown');

      const response = await fetch(`${API_URL}/api/ai/analyze-media`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Failed to analyze media.');
      }

      if (data.title) setTitle(data.title);
      if (data.description) setDescription(data.description);
      if (data.hints) setHints(data.hints);
      
      setAiPreValidatedAt(new Date().toISOString());
      setSuccessMsg('Incident details generated successfully based on your capture.');
    } catch (err) {
      setErrorMsg(err.message || 'Media analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (description.length > 2000) {
      setErrorMsg('Description must not exceed 2000 characters.');
      setLoading(false);
      return;
    }

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      const userId = session.data.session?.user?.id;

      if (!userId) {
        throw new Error('Authentication session not established. Please reload the page.');
      }

      const reportId = crypto.randomUUID();
      const formData = new FormData();
      formData.append('id', reportId);
      formData.append('title', title);
      formData.append('description', description);
      formData.append('purok', purok || '');
      formData.append('ai_pre_validated_at', aiPreValidatedAt || '');

      captures.forEach((cap, i) => {
        formData.append(`photos[${i}][data]`, cap.data);
        formData.append(`photos[${i}][captured_at]`, cap.captured_at);
        formData.append(`photos[${i}][lat]`, cap.lat ? cap.lat.toString() : '');
        formData.append(`photos[${i}][lng]`, cap.lng ? cap.lng.toString() : '');
      });

      if (videoFile) {
        formData.append('video', videoFile, 'video.mp4');
      }

      const response = await fetch(`${API_URL}/api/reports`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || 'Server rejected the report submission.');
      }

      setSuccessMsg('Report submitted successfully.');
      setTitle('');
      setDescription('');
      setPurok('');
      setCaptures([]);
      setVideoFile(null);
      setHints(null);
      setGpsNote(null);
      setVideoError(null);
      setAiPreValidatedAt(null);

      if (onReportSubmitted) {
        onReportSubmitted();
      }
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred during report submission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <form onSubmit={handleSubmit}>
        <h3 style={{ marginBottom: '0.2rem' }}>File an Incident Report</h3>
        <p className="subtitle" style={{ marginBottom: '1.2rem' }}>Capture incident details using your device camera</p>

        {errorMsg && <p style={{ color: 'var(--danger)', fontWeight: '600', marginBottom: '1rem', fontSize: '0.9rem' }}>{errorMsg}</p>}
        {successMsg && <p style={{ color: 'var(--success)', fontWeight: '600', marginBottom: '1rem', fontSize: '0.9rem' }}>{successMsg}</p>}

        {/* Capture Controls wrapper */}
        <div style={{ marginBottom: '1.25rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '0.5rem' }}>
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={captures.length >= 5}
              style={{ padding: '0.5rem 1rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}
            >
              📷 {isMobile ? 'Take Photo' : 'Upload Photo'} ({captures.length}/5)
            </button>

            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              disabled={!!videoFile}
              style={{ padding: '0.5rem 1rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}
            >
              🎥 {videoFile ? 'Video Added ✓' : isMobile ? 'Record Video' : 'Upload Video'}
            </button>
          </div>

          {/* Hidden inputs */}
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            {...(isMobile ? { capture: 'environment' } : {})}
            multiple
            onChange={handlePhotoCapture}
            style={{ display: 'none' }}
          />

          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            {...(isMobile ? { capture: 'environment' } : {})}
            onChange={handleVideoCapture}
            style={{ display: 'none' }}
          />

          <p style={{ margin: '0.25rem 0', fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
            {isMobile
              ? 'Photos: up to 5 captures · Video: 5–20 seconds, max 15MB'
              : 'Photos: up to 5 files · Video: 5–20 seconds, max 15MB'}
          </p>

          {gpsNote && (
            <p style={{ color: 'var(--warning)', fontSize: '0.8rem', fontWeight: '500', margin: '0.5rem 0 0 0', textAlign: 'center' }}>{gpsNote}</p>
          )}

          {videoError && (
            <p style={{ color: 'var(--danger)', fontSize: '0.8rem', fontWeight: '500', margin: '0.5rem 0 0 0', textAlign: 'center' }}>{videoError}</p>
          )}

          {/* Previews */}
          {videoFile && (
            <div style={{ marginTop: '0.75rem', position: 'relative' }}>
              <video src={URL.createObjectURL(videoFile)} controls style={{ width: '100%', borderRadius: '6px', maxHeight: '180px', backgroundColor: '#000' }} />
              <button
                type="button"
                onClick={() => setVideoFile(null)}
                style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'var(--danger)', border: 'none', color: '#fff', borderRadius: '4px', padding: '0.2rem 0.5rem', cursor: 'pointer', fontSize: '0.75rem' }}
              >
                ✕ Remove Video
              </button>
            </div>
          )}

          {captures.length > 0 && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem', justifyContent: 'center' }}>
              {captures.map((cap, i) => (
                <div key={i} style={{ position: 'relative', width: '60px', height: '60px' }}>
                  <img src={cap.data} alt="captured preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-light)' }} />
                  {cap.lat ? (
                    <span style={{ position: 'absolute', bottom: 2, left: 2, background: 'var(--success)', color: '#fff', fontSize: '8px', padding: '1px 3px', borderRadius: '3px', fontWeight: 'bold' }}>📍 GPS</span>
                  ) : (
                    <span style={{ position: 'absolute', bottom: 2, left: 2, background: '#aaa', color: '#fff', fontSize: '8px', padding: '1px 3px', borderRadius: '3px', fontWeight: 'bold' }}>No GPS</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setCaptures(prev => prev.filter((_, idx) => idx !== i))}
                    style={{ position: 'absolute', top: -4, right: -4, background: '#1d1d1f', border: 'none', color: '#fff', borderRadius: '50%', cursor: 'pointer', width: '16px', height: '16px', fontSize: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {captures.length > 0 && (
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
              <button
                type="button"
                onClick={handleAnalyzeMedia}
                disabled={analyzing}
                style={{ width: '100%', padding: '0.5rem', backgroundColor: '#edf4fc', color: 'var(--accent)', border: '1px solid #c8e1ff', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer' }}
              >
                {analyzing ? 'Analyzing media content...' : 'Auto-Generate Details from Media'}
              </button>
            </div>
          )}

          {hints && (
            <div style={{ marginTop: '1rem', padding: '0.75rem', backgroundColor: '#fdf6e2', border: '1px solid #fbeed5', borderRadius: '8px', fontSize: '0.85rem' }}>
              <strong style={{ color: '#b98d1a', display: 'block', marginBottom: '0.5rem' }}>🤖 AI Suggestions:</strong>
              {hints.location && (
                <p style={{ margin: '0.25rem 0', color: 'var(--text-primary)' }}>
                  📍 Conditions: <strong>{hints.location}</strong> —{' '}
                  <button type="button" onClick={() => setDescription(prev => prev + (prev ? '\n' : '') + `Conditions: ${hints.location}`)} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: 0, textDecoration: 'underline', fontWeight: 'bold' }}>Add to description</button>
                </p>
              )}
              {hints.time && (
                <p style={{ margin: '0.25rem 0', color: 'var(--text-primary)' }}>
                  🕐 Time: <strong>{hints.time}</strong> —{' '}
                  <button type="button" onClick={() => setDescription(prev => prev + (prev ? '\n' : '') + `Time: ${hints.time}`)} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: 0, textDecoration: 'underline', fontWeight: 'bold' }}>Add to description</button>
                </p>
              )}
              {hints.conditions && (
                <p style={{ margin: '0.25rem 0', color: 'var(--text-primary)' }}>
                  ☁️ Infrastructure Affected: <strong>{hints.conditions}</strong> —{' '}
                  <button type="button" onClick={() => setDescription(prev => prev + (prev ? '\n' : '') + `Infrastructure: ${hints.conditions}`)} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: 0, textDecoration: 'underline', fontWeight: 'bold' }}>Add to description</button>
                </p>
              )}
            </div>
          )}
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="label">Title</label>
          <input type="text" placeholder="Brief description of the issue" value={title} onChange={e => setTitle(e.target.value)} required />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="label">Purok</label>
          <select value={purok} onChange={e => setPurok(e.target.value)}>
            <option value="">Select Purok (Optional)</option>
            <option value="Purok 1">Purok 1</option>
            <option value="Purok 2">Purok 2</option>
            <option value="Purok 3">Purok 3</option>
            <option value="Purok 4">Purok 4</option>
            <option value="Purok 5">Purok 5</option>
            <option value="Purok 6">Purok 6</option>
            <option value="Purok 7">Purok 7</option>
            <option value="Purok 8">Purok 8</option>
          </select>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
            <label className="label" style={{ margin: 0 }}>Description</label>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{description.length}/2000 characters</span>
          </div>
          <textarea placeholder="Provide specific details about the location, scale, and context of the incident..." value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} required rows={4} />
        </div>

        <button type="submit" disabled={loading} style={{ width: '100%', padding: '0.8rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '0.95rem' }}>
          {loading ? 'Submitting...' : 'Submit Report'}
        </button>
      </form>
    </div>
  );
}
```
