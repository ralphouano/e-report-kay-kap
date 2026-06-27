import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../supabase';
import { API_URL } from '../config';

export default function ReportForm({ onReportSubmitted }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [purok, setPurok] = useState('');
  const [captures, setCaptures] = useState([]); // Max 5 captures
  const [videoBlob, setVideoBlob] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [cameraActive, setCameraActive] = useState(false);

  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [hints, setHints] = useState(null);
  const [aiPreValidatedAt, setAiPreValidatedAt] = useState(null);

  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const timerRef = useRef(null);
  const streamRef = useRef(null);

  // Initialize device camera stream
  const startCamera = async () => {
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: 1280, height: 720 },
        audio: true
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (err) {
      console.error(err);
      setErrorMsg('Could not access device camera or audio. Please grant permissions.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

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

  const capturePhoto = async () => {
    if (captures.length >= 5) return;

    try {
      // Fetch GPS location at exact shutter click
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 8000
        });
      });

      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const base64Data = canvas.toDataURL('image/jpeg', 0.85);

      const newCapture = {
        data: base64Data,
        captured_at: new Date().toISOString(),
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      setCaptures(prev => [...prev, newCapture]);
      setAiPreValidatedAt(null); // Reset validation timestamp as media changed

      // Reverse geocode Purok from first capture coordinates
      if (captures.length === 0) {
        fetchPurokFromGps(position.coords.latitude, position.coords.longitude);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to capture photo with GPS coords. Ensure GPS is enabled.');
    }
  };

  const startRecording = () => {
    if (!streamRef.current) return;
    const chunks = [];
    mediaRecorderRef.current = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' });

    mediaRecorderRef.current.ondataavailable = e => {
      if (e.data && e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    mediaRecorderRef.current.onstop = () => {
      if (recordingSeconds < 5) {
        alert('Video recording must be at least 5 seconds.');
        setRecordingSeconds(0);
        return;
      }
      setVideoBlob(new Blob(chunks, { type: 'video/mp4' }));
      setAiPreValidatedAt(null);
    };

    mediaRecorderRef.current.start();
    setRecording(true);

    timerRef.current = setInterval(() => {
      setRecordingSeconds(prev => {
        if (prev + 1 >= 20) {
          stopRecording();
        }
        return prev + 1;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const removePhoto = (idx) => {
    setCaptures(prev => prev.filter((_, i) => i !== idx));
    setAiPreValidatedAt(null);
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
      formData.append('captured_location', `${captures[0].lat.toFixed(6)}° N, ${captures[0].lng.toFixed(6)}° E`);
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
      
      setAiPreValidatedAt(new Date().toISOString()); // Flag pre-validated with current timestamp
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
        formData.append(`photos[${i}][lat]`, cap.lat.toString());
        formData.append(`photos[${i}][lng]`, cap.lng.toString());
      });

      if (videoBlob) {
        formData.append('video', videoBlob, 'video.mp4');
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
      setVideoBlob(null);
      setHints(null);
      setAiPreValidatedAt(null);
      stopCamera();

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
        <p className="subtitle" style={{ marginBottom: '1.2rem' }}>Capture incident directly using device camera</p>

        {errorMsg && <p style={{ color: 'var(--danger)', fontWeight: '600', marginBottom: '1rem', fontSize: '0.9rem' }}>{errorMsg}</p>}
        {successMsg && <p style={{ color: 'var(--success)', fontWeight: '600', marginBottom: '1rem', fontSize: '0.9rem' }}>{successMsg}</p>}

        {/* Custom Camera section */}
        <div style={{ marginBottom: '1.25rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid var(--border-light)', textAlign: 'center' }}>
          {!cameraActive ? (
            <button type="button" onClick={startCamera} style={{ padding: '0.6rem 1.2rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
              📸 Enable Camera
            </button>
          ) : (
            <div>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', maxHeight: '240px', objectFit: 'cover', borderRadius: '6px', backgroundColor: '#000', marginBottom: '0.75rem' }} />
              
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '0.75rem' }}>
                <button type="button" onClick={capturePhoto} disabled={captures.length >= 5} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                  📷 Capture Photo ({captures.length}/5)
                </button>

                {!recording ? (
                  <button type="button" onClick={startRecording} disabled={!!videoBlob} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                    🎥 Record Video
                  </button>
                ) : (
                  <button type="button" onClick={stopRecording} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', backgroundColor: 'var(--danger)', color: '#fff', border: 'none', cursor: 'pointer' }}>
                    ⏹ Stop ({recordingSeconds}s)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Captured Media Previews */}
          {captures.length > 0 && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem', justifyContent: 'center' }}>
              {captures.map((cap, i) => (
                <div key={i} style={{ position: 'relative', width: '60px', height: '60px' }}>
                  <img src={cap.data} alt="captured preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-light)' }} />
                  <button type="button" onClick={() => removePhoto(i)} style={{ position: 'absolute', top: -4, right: -4, background: '#1d1d1f', border: 'none', color: '#fff', borderRadius: '50%', cursor: 'pointer', width: '16px', height: '16px', fontSize: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>×</button>
                </div>
              ))}
            </div>
          )}

          {videoBlob && (
            <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
              🎥 Video recorded ({(videoBlob.size / (1024 * 1024)).toFixed(2)} MB)
              <button type="button" onClick={() => setVideoBlob(null)} style={{ marginLeft: '10px', color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer' }}>Remove</button>
            </div>
          )}

          {captures.length > 0 && (
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
              <button type="button" onClick={handleAnalyzeMedia} disabled={analyzing} style={{ width: '100%', padding: '0.5rem', backgroundColor: '#edf4fc', color: 'var(--accent)', border: '1px solid #c8e1ff', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer' }}>
                {analyzing ? 'Analyzing media content...' : 'Auto-Generate Details from Media'}
              </button>
            </div>
          )}

          {hints && (
            <div style={{ marginTop: '1rem', padding: '0.75rem', backgroundColor: '#fdf6e2', border: '1px solid #fbeed5', borderRadius: '8px', fontSize: '0.85rem', textAlign: 'left' }}>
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
