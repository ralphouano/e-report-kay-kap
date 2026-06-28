import React, { useState, useRef } from 'react';
import { supabase } from '../supabase';
import { API_URL } from '../config';

// Premium SVG Icons (No Emojis)
const CameraIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
    <circle cx="12" cy="13" r="4"></circle>
  </svg>
);

const VideoIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="23 7 16 12 23 17 23 7"></polygon>
    <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
  </svg>
);

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>
);

const ShieldAlertIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    <line x1="12" y1="8" x2="12" y2="12"></line>
    <line x1="12" y1="16" x2="12.01" y2="16"></line>
  </svg>
);

const SparklesIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707-.707M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"></path>
  </svg>
);

export default function ReportForm({ onReportSubmitted }) {
  // Stepper Wizard State: 1 = Capture Media, 2 = AI Details, 3 = Purok & Submit
  const [currentStep, setCurrentStep] = useState(1);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [purok, setPurok] = useState('');
  const [captures, setCaptures] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [hints, setHints] = useState(null);
  const [aiPreValidatedAt, setAiPreValidatedAt] = useState(null);
  
  const [videoError, setVideoError] = useState(null);
  const [gpsNote, setGpsNote] = useState(null);
  const [flaggedForReview, setFlaggedForReview] = useState(false);
  const [flagReason, setFlagReason] = useState('');

  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

  // reverse geocode Purok from first capture coordinates
  const fetchPurokFromCoordinates = async (lat, lng) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
        headers: { 'User-Agent': 'E-Sumbong-App/1.0' }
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

    let lat = null, lng = null;
    try {
      const position = await new Promise((res, rej) => {
        navigator.geolocation.getCurrentPosition(res, rej, {
          enableHighAccuracy: true,
          timeout: 5000
        });
      });
      lat = position.coords.latitude;
      lng = position.coords.longitude;
      setGpsNote(null);
      
      if (captures.length === 0) {
        fetchPurokFromCoordinates(lat, lng);
      }
    } catch (err) {
      setGpsNote('📍 GPS coordinates unavailable or permission denied.');
    }

    const newCaptures = await Promise.all(toProcess.map(file => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve({
          blob: ev.target.result,
          captured_at: new Date().toISOString(),
          lat,
          lng,
          name: file.name
        });
        reader.readAsDataURL(file);
      });
    }));

    setCaptures(prev => [...prev, ...newCaptures].slice(0, 5));
    setAiPreValidatedAt(null); // Reset prevalidation timestamp
    e.target.value = '';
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
        setVideoError('Video is too short. Minimum duration is 5s.');
        e.target.value = '';
        return;
      }
      if (duration > 20) {
        setVideoError('Video is too long. Maximum duration is 20s.');
        e.target.value = '';
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        setVideoError('Video size exceeds 15MB upload limit.');
        e.target.value = '';
        return;
      }

      setVideoFile(file);
      setAiPreValidatedAt(null);
    };

    tempVideo.onerror = () => {
      setVideoError('Could not process video file.');
      e.target.value = '';
    };

    tempVideo.src = url;
  };

  const handleAnalyzeMedia = async () => {
    const hasVideo = !!videoFile;
    const hasPhotos = captures.length > 0;
    if (!hasVideo && !hasPhotos) return;

    setAnalyzing(true);
    setErrorMsg('');
    setSuccessMsg('');
    setHints(null);

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;

      let fileToAnalyze = null;
      let capturedAt = new Date().toISOString();
      let locationString = 'unknown';

      if (hasVideo) {
        fileToAnalyze = videoFile;
      } else {
        const base64 = captures[0].blob.split(',')[1];
        const binary = atob(base64);
        const array = [];
        for (let i = 0; i < binary.length; i++) {
          array.push(binary.charCodeAt(i));
        }
        const fileBlob = new Blob([new Uint8Array(array)], { type: 'image/jpeg' });
        fileToAnalyze = new File([fileBlob], 'capture.jpg', { type: 'image/jpeg' });
        capturedAt = captures[0].captured_at;
        locationString = captures[0].lat ? `${captures[0].lat.toFixed(6)}° N, ${captures[0].lng.toFixed(6)}° E` : 'unknown';
      }

      const formData = new FormData();
      formData.append('file', fileToAnalyze);
      formData.append('rough_note', description);
      formData.append('captured_at', capturedAt);
      formData.append('captured_location', locationString);
      formData.append('purok', purok || 'unknown');

      const response = await fetch(`${API_URL}/api/ai/analyze-media`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await response.json();
      if (response.status === 503) {
        setErrorMsg('AI analysis is temporarily busy. Please wait a moment and try again.');
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Failed to analyze media.');
      }

      if (data.title) setTitle(data.title);
      if (data.description) setDescription(data.description);
      if (data.hints) setHints(data.hints);
      
      if (data.flagged) {
        setFlaggedForReview(true);
        setFlagReason(data.flag_reason || 'This media may be AI-generated.');
        setSuccessMsg(data.flag_reason || 'This media may be AI-generated. An official will review it before publishing.');
      } else {
        setFlaggedForReview(false);
        setFlagReason('');
        setSuccessMsg('Incident details generated successfully based on your capture.');
      }
      setAiPreValidatedAt(new Date().toISOString());
    } catch (err) {
      setErrorMsg(err.message || 'Media analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmitReport = async (e) => {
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
      formData.append('flagged_for_review', flaggedForReview ? '1' : '0');
      formData.append('flag_reason', flagReason || '');

      captures.forEach((cap, i) => {
        formData.append(`photos[${i}][data]`, cap.blob);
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
      setFlaggedForReview(false);
      setFlagReason('');
      setCurrentStep(1);

      if (onReportSubmitted) {
        onReportSubmitted();
      }
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred during report submission.');
    } finally {
      setLoading(false);
    }
  };

  const removePhotoCapture = (idx) => {
    setCaptures(prev => prev.filter((_, i) => i !== idx));
    setAiPreValidatedAt(null);
  };

  const removeVideoFile = () => {
    setVideoFile(null);
    setVideoError(null);
    setAiPreValidatedAt(null);
  };

  return (
    <div className="card glass" style={{ padding: '2rem', borderRadius: '16px', position: 'relative' }}>
      
      {/* Step Indicator Header */}
      <div className="stepper" aria-label="Incident Report Wizard Steps">
        <div className={`step-item ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>1</div>
        <div className={`step-item ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>2</div>
        <div className={`step-item ${currentStep >= 3 ? 'active' : ''}`}>3</div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '1.75rem', marginTop: '-0.75rem', padding: '0 0.5rem' }}>
        <span>Media Capture</span>
        <span>AI Assessment</span>
        <span>Submit Report</span>
      </div>

      {errorMsg && (
        <div role="alert" style={{ padding: '0.75rem 1rem', background: 'var(--danger-light)', border: '1px solid var(--danger)', borderRadius: '8px', color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1.25rem', fontWeight: '600' }}>
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div role="status" style={{ padding: '0.75rem 1rem', background: 'var(--success-light)', border: '1px solid var(--success)', borderRadius: '8px', color: 'var(--success)', fontSize: '0.85rem', marginBottom: '1.25rem', fontWeight: '600' }}>
          {successMsg}
        </div>
      )}

      {/* STEP 1: CAPTURE MEDIA */}
      {currentStep === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: '700', margin: '0 0 0.25rem 0' }}>Capture Incident Media</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>Attach up to 5 photos or a 5-20s video. GPS is highly recommended.</p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {/* Capture Buttons */}
            {videoFile === null && captures.length < 5 && (
              <button 
                type="button"
                onClick={() => photoInputRef.current.click()}
                className="cursor-pointer"
                aria-label="Capture Photo"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'var(--accent)', color: '#ffffff', padding: '0.65rem 1rem', borderRadius: '8px', border: 'none' }}
              >
                <CameraIcon /> Snap Photo
              </button>
            )}

            {captures.length === 0 && videoFile === null && (
              <button 
                type="button"
                onClick={() => videoInputRef.current.click()}
                className="cursor-pointer"
                aria-label="Upload Video"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#f0f0f2', color: 'var(--text-primary)', padding: '0.65rem 1rem', borderRadius: '8px', border: '1px solid var(--border)' }}
              >
                <VideoIcon /> Upload Video
              </button>
            )}
          </div>

          {/* Hidden HTML Inputs */}
          <input 
            type="file" 
            ref={photoInputRef}
            onChange={handlePhotoCapture}
            accept="image/*"
            multiple
            capture={isMobile ? "environment" : undefined}
            style={{ display: 'none' }}
          />

          <input 
            type="file" 
            ref={videoInputRef}
            onChange={handleVideoCapture}
            accept="video/*"
            style={{ display: 'none' }}
          />

          {/* Location status check */}
          {gpsNote && <div style={{ fontSize: '0.75rem', color: 'var(--warning)', fontWeight: '600' }}>{gpsNote}</div>}
          {videoError && <div style={{ fontSize: '0.75rem', color: 'var(--danger)', fontWeight: '600' }}>{videoError}</div>}

          {/* Previews */}
          {captures.length > 0 && (
            <div>
              <span className="label">Photo Queue ({captures.length}/5)</span>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                {captures.map((c, idx) => (
                  <div key={idx} style={{ position: 'relative', width: '80px', height: '80px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                    <img src={c.blob} alt="Thumbnail preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button 
                      type="button" 
                      onClick={() => removePhotoCapture(idx)}
                      className="cursor-pointer"
                      aria-label="Remove Photo"
                      style={{ position: 'absolute', top: '2px', right: '2px', padding: '0.2rem', background: 'rgba(0,0,0,0.6)', color: '#ffffff', borderRadius: '4px' }}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {videoFile && (
            <div style={{ padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)', display: 'block' }}>{videoFile.name}</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Size: {(videoFile.size / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
              <button 
                type="button" 
                onClick={removeVideoFile}
                className="cursor-pointer"
                aria-label="Remove Video"
                style={{ padding: '0.35rem', background: 'var(--danger-light)', color: 'var(--danger)', borderRadius: '6px' }}
              >
                <TrashIcon />
              </button>
            </div>
          )}

          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="cursor-pointer"
              disabled={captures.length === 0 && !videoFile}
              onClick={() => setCurrentStep(2)}
              style={{ padding: '0.65rem 1.25rem', backgroundColor: 'var(--accent)', color: '#ffffff', borderRadius: '8px', fontWeight: '700', opacity: (captures.length === 0 && !videoFile) ? 0.5 : 1 }}
            >
              Continue to Details
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: AI DETAILS ASSESSMENT */}
      {currentStep === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: '700', margin: '0 0 0.25rem 0' }}>Incident Description & Verification</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>Provide optional details and let E-Sumbong AI auto-generate details from your media.</p>
          </div>

          <div>
            <label className="label" htmlFor="optional-notes">Resident Statement / Rough Note (Optional)</label>
            <textarea 
              id="optional-notes"
              placeholder="e.g. Flooded street making it hard for motorbikes to pass." 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              rows={4}
            />
          </div>

          <button
            type="button"
            className="cursor-pointer"
            onClick={handleAnalyzeMedia}
            disabled={analyzing}
            style={{ width: '100%', padding: '0.75rem', backgroundColor: 'var(--accent)', color: '#ffffff', borderRadius: '8px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', border: 'none' }}
          >
            {analyzing ? (
              <span>Auditing Media Context...</span>
            ) : (
              <>
                <SparklesIcon /> Auto-Generate Incident Details
              </>
            )}
          </button>

          {/* AI generated fields */}
          {aiPreValidatedAt && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--bg-primary)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
              <div>
                <label className="label" htmlFor="title-verified">Incident Title (AI Scraped)</label>
                <input 
                  id="title-verified"
                  type="text" 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  required
                />
              </div>

              <div>
                <label className="label" htmlFor="desc-verified">Incident Description (AI Refined)</label>
                <textarea 
                  id="desc-verified"
                  value={description} 
                  onChange={e => setDescription(e.target.value)} 
                  required
                  rows={4}
                />
              </div>

              {hints && (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  <strong>Conditions:</strong> {hints.conditions || 'none'} | <strong>Zone suggestion:</strong> {hints.location || 'none'}
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>
            <button
              type="button"
              className="cursor-pointer"
              onClick={() => setCurrentStep(1)}
              style={{ padding: '0.65rem 1.25rem', backgroundColor: '#f0f0f2', color: 'var(--text-primary)', borderRadius: '8px', fontWeight: '700', border: '1px solid var(--border)' }}
            >
              Back
            </button>
            <button
              type="button"
              className="cursor-pointer"
              disabled={title.trim().length === 0 || description.trim().length === 0}
              onClick={() => setCurrentStep(3)}
              style={{ padding: '0.65rem 1.25rem', backgroundColor: 'var(--accent)', color: '#ffffff', borderRadius: '8px', fontWeight: '700', opacity: (title.trim().length === 0 || description.trim().length === 0) ? 0.5 : 1 }}
            >
              Confirm Zone
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: SUBMIT AND MAP ZONE */}
      {currentStep === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: '700', margin: '0 0 0.25rem 0' }}>Confirm Location Zone (Purok)</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>Map the incident to one of Barangay Camaman-an's zones (Purok 1–8).</p>
          </div>

          <div>
            <label className="label" htmlFor="purok-selector">Incident Location Zone</label>
            <select 
              id="purok-selector"
              value={purok} 
              onChange={e => setPurok(e.target.value)} 
              required
            >
              <option value="">Select Purok Zone</option>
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

          {flaggedForReview && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--danger-light)', border: '1px solid var(--danger)', padding: '0.75rem', borderRadius: '8px', color: 'var(--danger)', fontSize: '0.8rem', fontWeight: '600' }}>
              <ShieldAlertIcon /> <strong>Review Queue Flagged:</strong> {flagReason || 'Artificially generated media suspected. Submission routes to review.'}
            </div>
          )}

          <div style={{ border: '1px solid var(--border-light)', borderRadius: '12px', padding: '1rem', background: 'var(--bg-primary)' }}>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: '700', display: 'block', marginBottom: '0.5rem' }}>Final Submission Review</span>
            <strong style={{ fontSize: '0.95rem', display: 'block', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>{title}</strong>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{description}</p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>
            <button
              type="button"
              className="cursor-pointer"
              onClick={() => setCurrentStep(2)}
              style={{ padding: '0.65rem 1.25rem', backgroundColor: '#f0f0f2', color: 'var(--text-primary)', borderRadius: '8px', fontWeight: '700', border: '1px solid var(--border)' }}
            >
              Back
            </button>
            <button
              type="button"
              className="cursor-pointer"
              disabled={loading || purok === ''}
              onClick={handleSubmitReport}
              style={{ padding: '0.65rem 1.5rem', backgroundColor: 'var(--success)', color: '#ffffff', borderRadius: '8px', fontWeight: '700', opacity: (loading || purok === '') ? 0.5 : 1, border: 'none' }}
            >
              {loading ? 'Submitting Report...' : 'Publish Incident Report'}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
