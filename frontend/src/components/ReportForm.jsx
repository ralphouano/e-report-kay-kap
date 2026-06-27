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

      setSuccessMsg('Report submitted successfully. AI analysis is in progress.');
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
        <h3 style={{ marginBottom: '0.2rem' }}>File an Incident Report</h3>
        <p className="subtitle" style={{ marginBottom: '1.2rem' }}>Report community hazards or emergencies to barangay officials</p>

        {errorMsg && <p style={{ color: 'var(--danger)', fontWeight: '600', marginBottom: '1rem', fontSize: '0.9rem' }}>{errorMsg}</p>}
        {successMsg && <p style={{ color: 'var(--success)', fontWeight: '600', marginBottom: '1rem', fontSize: '0.9rem' }}>{successMsg}</p>}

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

        <div style={{ marginBottom: '1rem' }}>
          <label className="label">Photos (Max 3, auto-compressed)</label>
          <input 
            type="file" 
            accept="image/*" 
            multiple 
            onChange={handleImageChange}
            disabled={images.length >= 3}
            style={{ border: 'none', padding: 0 }}
          />
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
            {images.map((img, i) => (
              <div key={i} style={{ position: 'relative', width: '70px', height: '70px' }}>
                <img 
                  src={URL.createObjectURL(img)} 
                  alt="upload preview" 
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-light)' }} 
                />
                <button 
                  type="button" 
                  onClick={() => removeImage(i)}
                  style={{ position: 'absolute', top: -4, right: -4, background: '#1d1d1f', border: 'none', color: '#fff', borderRadius: '50%', cursor: 'pointer', width: '18px', height: '18px', fontSize: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label className="label">Video attachment (Max 30s / 15MB)</label>
          <input 
            type="file" 
            accept="video/*" 
            onChange={handleVideoChange}
            disabled={!!video}
            style={{ border: 'none', padding: 0 }}
          />
          {video && (
            <div style={{ display: 'flex', alignItems: 'center', background: '#f5f5f7', border: '1px solid var(--border-light)', padding: '0.5rem 0.75rem', borderRadius: '6px', justifyContent: 'space-between', marginTop: '0.5rem' }}>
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
