import React, { useState } from 'react';
import imageCompression from 'browser-image-compression';
import { supabase } from '../supabase';

export default function ReportForm({ onReportSubmitted }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [purok, setPurok] = useState('');
  const [images, setImages] = useState([]);
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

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
        setErrorMsg('This image is too large or invalid. Please try another photo or upload a smaller file (Max 500KB after optimization).');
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

    // Validate size (15MB max)
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Video file size exceeds the 15MB limit.');
      return;
    }

    // Attempt duration validation via HTML5 video element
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
  };

  const removeVideo = () => {
    setVideo(null);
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

      // 1. Upload files to private Supabase storage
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

      // 2. Submit incident report metadata to Laravel backend API
      const response = await fetch('http://localhost:8000/api/reports', {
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

      setSuccessMsg('Report submitted successfully! The AI is analyzing the incident.');
      setTitle('');
      setDescription('');
      setPurok('');
      setImages([]);
      setVideo(null);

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
        <h3>📣 File an Incident Report</h3>
        <p className="subtitle">Locals can report emergencies or community hazards below</p>

        {errorMsg && <p style={{ color: 'var(--danger)', fontWeight: 'bold' }}>⚠️ {errorMsg}</p>}
        {successMsg && <p style={{ color: '#30d158', fontWeight: 'bold' }}>✓ {successMsg}</p>}

        <div style={{ marginBottom: '1rem' }}>
          <label className="label">Title / Main Issue</label>
          <input 
            type="text" 
            placeholder="e.g. Flooded street, Downed power lines" 
            value={title} 
            onChange={e => setTitle(e.target.value)} 
            required 
            style={{ width: '100%', padding: '0.6rem', background: '#2c2c2e', border: 'none', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="label">Purok (Location Zone)</label>
          <select 
            value={purok} 
            onChange={e => setPurok(e.target.value)}
            style={{ width: '100%', padding: '0.6rem', background: '#2c2c2e', border: 'none', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}
          >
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
          <label className="label">Detailed Description ({description.length}/2000 chars)</label>
          <textarea 
            placeholder="Please provide details about the location, scale, and time of the incident..." 
            value={description} 
            onChange={e => setDescription(e.target.value)} 
            maxLength={2000}
            required 
            rows={4}
            style={{ width: '100%', padding: '0.6rem', background: '#2c2c2e', border: 'none', borderRadius: '6px', color: '#fff', boxSizing: 'border-box', resize: 'vertical' }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="label">Photos (Up to 3 JPEGs, auto-compressed to under 500KB)</label>
          <input 
            type="file" 
            accept="image/*" 
            multiple 
            onChange={handleImageChange}
            disabled={images.length >= 3}
            style={{ display: 'block', margin: '0.5rem 0' }}
          />
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
            {images.map((img, i) => (
              <div key={i} style={{ position: 'relative', width: '80px', height: '80px' }}>
                <img 
                  src={URL.createObjectURL(img)} 
                  alt="preview" 
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px' }} 
                />
                <button 
                  type="button" 
                  onClick={() => removeImage(i)}
                  style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.6)', border: 'none', color: '#fff', borderRadius: '50%', cursor: 'pointer', width: '20px', height: '20px', fontSize: '10px' }}
                >
                  X
                </button>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label className="label">Video attachment (Max 30 seconds / 15MB)</label>
          <input 
            type="file" 
            accept="video/*" 
            onChange={handleVideoChange}
            disabled={!!video}
            style={{ display: 'block', margin: '0.5rem 0' }}
          />
          {video && (
            <div style={{ display: 'flex', alignItems: 'center', background: '#2c2c2e', padding: '0.5rem', borderRadius: '6px', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.85rem' }}>📹 {video.name} ({(video.size / (1024 * 1024)).toFixed(2)} MB)</span>
              <button 
                type="button" 
                onClick={removeVideo}
                style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Remove
              </button>
            </div>
          )}
        </div>

        <button 
          type="submit" 
          disabled={loading}
          style={{ width: '100%', padding: '0.8rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '1rem' }}
        >
          {loading ? 'Processing & Submitting...' : 'Submit Report'}
        </button>
      </form>
    </div>
  );
}
