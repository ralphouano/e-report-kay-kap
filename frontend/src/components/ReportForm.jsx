import React, { useState } from 'react';
import imageCompression from 'browser-image-compression';
import { supabase } from '../supabase';
import { API_URL } from '../config';

export default function ReportForm({ onReportSubmitted }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [purok, setPurok] = useState('');
  const [images, setImages] = useState([]);
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [scrapedMetadata, setScrapedMetadata] = useState(null);
  const [hints, setHints] = useState(null);

  const handleImageChange = async (e) => {
    setErrorMsg('');
    setSuccessMsg('');
    const files = Array.from(e.target.files);
    
    if (files.length + images.length > 3) {
      setErrorMsg('Maximum 3 images allowed.');
      return;
    }

    const compressedFiles = [];
    for (let file of files) {
      try {
        const options = {
          maxSizeMB: 0.5,
          maxWidthOrHeight: 1200,
          useWebWorker: true,
          fileType: 'image/jpeg'
        };
        const compressed = await imageCompression(file, options);
        if (compressed.size > 500 * 1024) {
          throw new Error('Compressed size exceeds 500KB limit.');
        }
        compressedFiles.push(compressed);
      } catch (error) {
        console.error('Image compression failed:', error);
        setErrorMsg('This image is too large or invalid. Please select another image (Max 500KB after optimization).');
        return;
      }
    }
    setImages(prev => [...prev, ...compressedFiles]);
  };

  const handleVideoChange = (e) => {
    setErrorMsg('');
    setSuccessMsg('');
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Video file size exceeds the 15MB limit.');
      return;
    }

    const videoEl = document.createElement('video');
    videoEl.preload = 'metadata';
    videoEl.onloadedmetadata = () => {
      window.URL.revokeObjectURL(videoEl.src);
      if (videoEl.duration > 30) {
        setErrorMsg('Video duration exceeds the 30-second limit.');
        setVideo(null);
      } else {
        setVideo(file);
      }
    };
    videoEl.src = URL.createObjectURL(file);
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    if (images.length <= 1 && !video) setScrapedMetadata(null);
  };

  const removeVideo = () => {
    setVideo(null);
    if (images.length === 0) setScrapedMetadata(null);
  };

  const handleAnalyzeMedia = async () => {
    const fileToAnalyze = images[0] || video;
    if (!fileToAnalyze) return;

    setAnalyzing(true);
    setErrorMsg('');
    setSuccessMsg('');
    setHints(null);

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      
      const formData = new FormData();
      formData.append('file', fileToAnalyze);
      formData.append('rough_note', description);

      const response = await fetch(`${API_URL}/api/ai/analyze-media`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Failed to analyze media.');
      }

      if (data.title) setTitle(data.title);
      if (data.description) setDescription(data.description);
      if (data.hints) setHints(data.hints);

      // Auto-extract Purok from location suggestion if matched
      if (data.hints && data.hints.location) {
        const match = data.hints.location.match(/Purok\s*([1-8])/i);
        if (match) {
          setPurok(`Purok ${match[1]}`);
        }
      }

      setSuccessMsg('Incident details generated successfully based on your attachment.');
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
      const uploadedPaths = [];
      
      for (let img of images) {
        const path = `reports/${reportId}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage.from('incident-media').upload(path, img);
        if (error) throw new Error('Photo upload failed: ' + error.message);
        uploadedPaths.push(path);
      }

      if (video) {
        const path = `reports/${reportId}/video.mp4`;
        const { error } = await supabase.storage.from('incident-media').upload(path, video);
        if (error) throw new Error('Video upload failed: ' + error.message);
        uploadedPaths.push(path);
      }

      const response = await fetch(`${API_URL}/api/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          id: reportId,
          user_id: userId,
          title,
          description,
          purok: purok || null,
          media_urls: uploadedPaths
        })
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || 'Server rejected the report submission.');
      }

      setSuccessMsg('Report submitted successfully. AI analysis is in progress.');
      setTitle('');
      setDescription('');
      setPurok('');
      setImages([]);
      setVideo(null);
      setScrapedMetadata(null);
      setHints(null);

      if (onReportSubmitted) {
        onReportSubmitted();
      }
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred during report submission.');
    } finally {
      setLoading(false);
    }
  };

  const hasMedia = images.length > 0 || !!video;

  return (
    <div className="card">
      <form onSubmit={handleSubmit}>
        <h3 style={{ marginBottom: '0.2rem' }}>File an Incident Report</h3>
        <p className="subtitle" style={{ marginBottom: '1.2rem' }}>Report community hazards or emergencies to barangay officials</p>

        {errorMsg && <p style={{ color: 'var(--danger)', fontWeight: '600', marginBottom: '1rem', fontSize: '0.9rem' }}>{errorMsg}</p>}
        {successMsg && <p style={{ color: 'var(--success)', fontWeight: '600', marginBottom: '1rem', fontSize: '0.9rem' }}>{successMsg}</p>}

        {/* Media stage section */}
        <div style={{ marginBottom: '1.25rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
          <div style={{ marginBottom: '0.75rem' }}>
            <label className="label" style={{ marginBottom: '0.25rem' }}>Add Photos (Max 3)</label>
            <input 
              type="file" 
              accept="image/*" 
              multiple 
              onChange={handleImageChange}
              disabled={images.length >= 3}
              style={{ border: 'none', padding: 0 }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              {images.map((img, i) => (
                <div key={i} style={{ position: 'relative', width: '60px', height: '60px' }}>
                  <img 
                    src={URL.createObjectURL(img)} 
                    alt="upload preview" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-light)' }} 
                  />
                  <button 
                    type="button" 
                    onClick={() => removeImage(i)}
                    style={{ position: 'absolute', top: -4, right: -4, background: '#1d1d1f', border: 'none', color: '#fff', borderRadius: '50%', cursor: 'pointer', width: '16px', height: '16px', fontSize: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="label" style={{ marginBottom: '0.25rem' }}>Add Video (Max 30s / 15MB)</label>
            <input 
              type="file" 
              accept="video/*" 
              onChange={handleVideoChange}
              disabled={!!video}
              style={{ border: 'none', padding: 0 }}
            />
            {video && (
              <div style={{ display: 'flex', alignItems: 'center', background: '#fff', border: '1px solid var(--border-light)', padding: '0.4rem 0.6rem', borderRadius: '6px', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>{video.name} ({(video.size / (1024 * 1024)).toFixed(2)} MB)</span>
                <button 
                  type="button" 
                  onClick={removeVideo}
                  style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold', padding: 0 }}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {hasMedia && (
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
              <button
                type="button"
                onClick={handleAnalyzeMedia}
                disabled={analyzing}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  backgroundColor: '#edf4fc',
                  color: 'var(--accent)',
                  border: '1px solid #c8e1ff',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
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
                  📍 Location: <strong>{hints.location}</strong> —{' '}
                  <button 
                    type="button" 
                    onClick={() => {
                      setDescription(prev => {
                        if (prev.includes(hints.location)) return prev;
                        return prev + (prev ? '\n' : '') + `Location: ${hints.location}`;
                      });
                    }} 
                    style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: 0, textDecoration: 'underline', fontWeight: 'bold' }}
                  >
                    Add to description
                  </button>
                </p>
              )}
              {hints.time && (
                <p style={{ margin: '0.25rem 0', color: 'var(--text-primary)' }}>
                  🕐 Time: <strong>{hints.time}</strong> —{' '}
                  <button 
                    type="button" 
                    onClick={() => {
                      setDescription(prev => {
                        if (prev.includes(hints.time)) return prev;
                        return prev + (prev ? '\n' : '') + `Estimated Time: ${hints.time}`;
                      });
                    }} 
                    style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: 0, textDecoration: 'underline', fontWeight: 'bold' }}
                  >
                    Add to description
                  </button>
                </p>
              )}
              {hints.conditions && (
                <p style={{ margin: '0.25rem 0', color: 'var(--text-primary)' }}>
                  ☁️ Conditions: <strong>{hints.conditions}</strong> —{' '}
                  <button 
                    type="button" 
                    onClick={() => {
                      setDescription(prev => {
                        if (prev.includes(hints.conditions)) return prev;
                        return prev + (prev ? '\n' : '') + `Conditions: ${hints.conditions}`;
                      });
                    }} 
                    style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: 0, textDecoration: 'underline', fontWeight: 'bold' }}
                  >
                    Add to description
                  </button>
                </p>
              )}
            </div>
          )}
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="label">Title</label>
          <input 
            type="text" 
            placeholder="Brief description of the issue" 
            value={title} 
            onChange={e => setTitle(e.target.value)} 
            required 
          />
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
          <textarea 
            placeholder="Provide specific details about the location, scale, and context of the incident..." 
            value={description} 
            onChange={e => setDescription(e.target.value)} 
            maxLength={2000}
            required 
            rows={4}
          />
        </div>

        {scrapedMetadata && (
          <div style={{ marginBottom: '1.25rem', padding: '0.75rem', backgroundColor: '#f1f8ff', border: '1px solid #c8e1ff', borderRadius: '8px', fontSize: '0.8rem', color: '#0366d6' }}>
            {scrapedMetadata.info ? (
              <span>{scrapedMetadata.info}</span>
            ) : (
              <>
                <strong>Scraped File Metadata:</strong>
                <ul style={{ margin: '0.25rem 0 0 1.25rem', padding: 0 }}>
                  {scrapedMetadata.captured_at && <li>Capture Time: {scrapedMetadata.captured_at}</li>}
                  {scrapedMetadata.gps && <li>GPS Coordinates: {scrapedMetadata.gps.lat.toFixed(6)}, {scrapedMetadata.gps.lng.toFixed(6)}</li>}
                </ul>
              </>
            )}
          </div>
        )}

        <button 
          type="submit" 
          disabled={loading}
          style={{ width: '100%', padding: '0.8rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '0.95rem' }}
        >
          {loading ? 'Submitting...' : 'Submit Report'}
        </button>
      </form>
    </div>
  );
}
