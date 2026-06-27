import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../supabase';
import { API_URL } from '../config';

// Premium SVG Icons (No Emojis)
const BellIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
  </svg>
);

const MuteIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="1" y1="1" x2="23" y2="23"></line>
    <path d="M9 9v6a3 3 0 0 0 3 3h1.586l4.707 4.707A1 1 0 0 0 20 22V4a1 1 0 0 0-1.707-.707L13.586 8H12a3 3 0 0 0-3 1z"></path>
  </svg>
);

const SoundIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
  </svg>
);

const InfoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10"></circle>
    <line x1="12" y1="16" x2="12" y2="12"></line>
    <line x1="12" y1="8" x2="12.01" y2="8"></line>
  </svg>
);

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>
);

const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);

const ShieldAlertIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    <line x1="12" y1="8" x2="12" y2="12"></line>
    <line x1="12" y1="16" x2="12.01" y2="16"></line>
  </svg>
);

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8"></circle>
    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
  </svg>
);

export default function AdminPortal() {
  const [reports, setReports] = useState([]);
  const [hotlines, setHotlines] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [isOfficial, setIsOfficial] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mockToken, setMockToken] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  // Filter and Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState('all'); // all, review, pending, responding, addressed, resolved
  const [selectedSeverity, setSelectedSeverity] = useState('all');

  // Hotline CRUD inputs
  const [hotlineName, setHotlineName] = useState('');
  const [hotlineNumber, setHotlineNumber] = useState('');
  const [hotlineDesc, setHotlineDesc] = useState('');

  // Notification overlays
  const [notifications, setNotifications] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const reportsCountRef = useRef(0);

  // Play synthetic chime using Web Audio API (no external file dependencies)
  const triggerNotificationSound = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = 'sine';
      // Pleasant high double chime
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime); // E5
      osc.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.12); // A5
      
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.6);
      
      osc.start();
      osc.stop(audioCtx.currentTime + 0.6);
    } catch (e) {
      console.warn('AudioContext failed:', e);
    }
  };

  const fetchAdminData = async () => {
    try {
      const session = await supabase.auth.getSession();
      const token = mockToken || session.data.session?.access_token;
      
      if (!token) {
        setLoading(false);
        return;
      }

      // 1. Fetch all reports
      const res = await fetch(`${API_URL}/api/reports/all`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.status === 403) {
        setIsOfficial(false);
        setErrorMsg('Access denied. Official credentials required.');
        setLoading(false);
        return;
      }

      if (res.ok) {
        const data = await res.json();
        
        // Resolve private signed storage URLs for media previewing
        const processed = await Promise.all(
          data.map(async (report) => {
            const signedUrls = [];
            for (let media of (report.media_urls || [])) {
              // Extract the path if media is an object or string
              const mediaPath = typeof media === 'object' ? media.path : media;
              const isVideo = mediaPath.endsWith('.mp4');
              const { data: signed, error } = await supabase.storage
                .from('incident-media')
                .createSignedUrl(mediaPath, 600);
              if (!error && signed) {
                signedUrls.push({ url: signed.signedUrl, isVideo });
              }
            }
            return { ...report, signedUrls };
          })
        );

        // Sorting reports: newest first
        const sorted = processed.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        // Check if a new report was inserted (polling trigger)
        if (reportsCountRef.current > 0 && sorted.length > reportsCountRef.current) {
          const newReport = sorted[0];
          setNotifications(prev => [
            {
              id: crypto.randomUUID(),
              title: 'New Incident Reported',
              message: `${newReport.title || 'Untitled'} in ${newReport.purok || 'Unknown zone'}.`,
              severity: newReport.severity
            },
            ...prev
          ]);
          triggerNotificationSound();
        }
        reportsCountRef.current = sorted.length;

        setReports(sorted);
        setIsOfficial(true);
        setErrorMsg('');
      }

      // 2. Fetch hotlines
      const hotlinesRes = await fetch(`${API_URL}/api/hotlines`);
      if (hotlinesRes.ok) {
        const hData = await hotlinesRes.json();
        setHotlines(hData);
      }

    } catch (err) {
      console.error(err);
      setErrorMsg('Could not load administrative console data.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id, payload) => {
    try {
      const session = await supabase.auth.getSession();
      const token = mockToken || session.data.session?.access_token;

      const res = await fetch(`${API_URL}/api/admin/reports/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error('Failed to update report database settings.');
      }
      fetchAdminData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      fetchAdminData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleAddHotline = async (e) => {
    e.preventDefault();
    try {
      const session = await supabase.auth.getSession();
      const token = mockToken || session.data.session?.access_token;

      const res = await fetch(`${API_URL}/api/hotlines`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: hotlineName,
          number: hotlineNumber,
          description: hotlineDesc
        })
      });

      if (!res.ok) throw new Error('Failed to save hotline directory entry.');
      setHotlineName('');
      setHotlineNumber('');
      setHotlineDesc('');
      fetchAdminData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteHotline = async (id) => {
    if (!window.confirm('Are you sure you want to delete this hotline?')) return;
    try {
      const session = await supabase.auth.getSession();
      const token = mockToken || session.data.session?.access_token;

      const res = await fetch(`${API_URL}/api/hotlines/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to remove hotline entry.');
      fetchAdminData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Background database changes polling loop
  useEffect(() => {
    fetchAdminData();

    const interval = setInterval(() => {
      if (isOfficial) {
        fetchAdminData();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [mockToken, isOfficial]);

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Filtering Logic
  const filteredReports = reports.filter(report => {
    // Search Query
    const matchSearch = 
      report.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.purok?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.id?.includes(searchQuery);

    // Tab Status check
    let matchTab = true;
    if (selectedTab === 'review') {
      matchTab = report.flagged_for_review === 1 || report.flagged_for_review === true;
    } else if (selectedTab !== 'all') {
      matchTab = report.status === selectedTab && !report.flagged_for_review;
    }

    // Severity Filter
    const matchSeverity = selectedSeverity === 'all' || report.severity === selectedSeverity;

    return matchSearch && matchTab && matchSeverity;
  });

  const selectedReport = reports.find(r => r.id === selectedReportId);

  if (!isOfficial) {
    return (
      <div className="container" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: '440px', width: '100%', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.4rem', fontWeight: '700', color: 'var(--text-primary)' }}>Official Sign In</h2>
          <p className="subtitle" style={{ fontSize: '0.85rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
            E-Sumbong administrative console. Authorized access only.
          </p>

          {errorMsg && (
            <div role="alert" style={{ background: 'var(--danger-light)', border: '1px solid var(--danger)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1.25rem', fontWeight: '600' }}>
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleEmailLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="label" htmlFor="email-input">Official Email</label>
              <input 
                id="email-input"
                type="email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                required 
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label className="label" htmlFor="password-input">Password</label>
              <input 
                id="password-input"
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required 
                style={{ width: '100%' }}
              />
            </div>
            <button 
              type="submit" 
              className="cursor-pointer"
              style={{ width: '100%', padding: '0.75rem', backgroundColor: 'var(--accent)', color: '#ffffff', borderRadius: '8px', fontWeight: '700', transition: 'background-color 0.2s ease', border: 'none' }}
            >
              Access Workspace
            </button>
          </form>

          <div style={{ borderTop: '1px solid var(--border-light)', marginTop: '1.5rem', paddingTop: '1.25rem' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.85rem', color: 'var(--text-primary)' }}>Developer Bypass</h4>
            <label className="label" htmlFor="jwt-bypass">JSON Web Token</label>
            <input 
              id="jwt-bypass"
              type="text" 
              placeholder="Paste official metadata JWT" 
              value={mockToken}
              onChange={e => setMockToken(e.target.value)}
              style={{ fontFamily: 'monospace', fontSize: '0.75rem', width: '100%' }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '1440px', margin: '0 auto', padding: '1.5rem 1.5rem 4rem 1.5rem' }}>
      
      {/* Real-time Notification Popups */}
      <div 
        style={{ position: 'fixed', top: '1.5rem', right: '1.5rem', zIndex: 1000, display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '360px', width: '100%' }}
        aria-live="polite"
      >
        {notifications.map(n => (
          <div 
            key={n.id} 
            style={{
              background: '#ffffff', 
              border: '1px solid var(--border)', 
              borderLeft: `5px solid ${n.severity === 'critical' ? 'var(--danger)' : n.severity === 'high' ? 'var(--warning)' : 'var(--accent)'}`,
              boxShadow: '0 4px 16px rgba(0,0,0,0.1)', 
              borderRadius: '8px', 
              padding: '1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'start',
              animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <div style={{ paddingRight: '0.5rem' }}>
              <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>{n.title}</strong>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>{n.message}</p>
            </div>
            <button 
              onClick={() => removeNotification(n.id)}
              className="cursor-pointer"
              aria-label="Dismiss Notification"
              style={{ padding: '0.1rem 0.3rem', background: 'transparent', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 'bold' }}
            >
              &times;
            </button>
          </div>
        ))}
      </div>

      {/* Header and Sound Settings */}
      <header className="flex-between" style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: 'var(--accent)' }}><BellIcon /></span> Barangay Official Workspace
          </h1>
          <p className="subtitle" style={{ margin: '0.2rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            E-Sumbong administrative incident queue & emergency hotlines directory management
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button 
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="cursor-pointer"
            aria-label={soundEnabled ? 'Mute Alert Sound' : 'Enable Alert Sound'}
            style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '0.4rem', 
              padding: '0.5rem 0.8rem', 
              background: soundEnabled ? '#e1f5fe' : '#f5f5f5', 
              color: soundEnabled ? '#0288d1' : 'var(--text-secondary)', 
              borderRadius: '8px',
              border: '1px solid var(--border-light)',
              fontSize: '0.8rem'
            }}
          >
            {soundEnabled ? <SoundIcon /> : <MuteIcon />} {soundEnabled ? 'Chime Active' : 'Chime Muted'}
          </button>
          <button 
            onClick={() => { setIsOfficial(false); setMockToken(''); }}
            className="cursor-pointer"
            style={{ padding: '0.5rem 1rem', background: 'var(--danger-light)', color: 'var(--danger)', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '700' }}
          >
            Logout Workspace
          </button>
        </div>
      </header>

      {/* Two Tab Panes: 1. Incidents Dashboard, 2. Emergency Directory */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
        
        {/* SECTION 1: Incidents Dashboard */}
        <section className="card" style={{ padding: '1.5rem', borderRadius: '12px' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', fontWeight: '700', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>
            Incident Reports Audit Queue
          </h2>

          {/* Filtering Controls Row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem', alignItems: 'center' }}>
            {/* Search Input */}
            <div style={{ flex: '1 1 300px', position: 'relative' }}>
              <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }}><SearchIcon /></span>
              <input 
                type="text" 
                placeholder="Search reports by title, Purok, ID..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                aria-label="Search reports"
                style={{ paddingLeft: '2.2rem', width: '100%' }}
              />
            </div>

            {/* Severity Filter Dropdown */}
            <div style={{ width: '180px' }}>
              <select 
                value={selectedSeverity} 
                onChange={e => setSelectedSeverity(e.target.value)}
                aria-label="Filter by Severity"
              >
                <option value="all">All Severities</option>
                <option value="unranked">Unranked</option>
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          {/* Sub-Tabs filters */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '2px' }}>
            {[
              { id: 'all', label: 'All Submissions' },
              { id: 'review', label: 'Suspected AI (Flagged)', count: reports.filter(r => r.flagged_for_review === 1 || r.flagged_for_review === true).length },
              { id: 'pending', label: 'Pending Review' },
              { id: 'responding', label: 'Active Response' },
              { id: 'addressed', label: 'Addressed' },
              { id: 'resolved', label: 'Resolved' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setSelectedTab(tab.id)}
                className="cursor-pointer"
                style={{
                  background: 'transparent',
                  border: 'none',
                  borderBottom: selectedTab === tab.id ? '2px solid var(--accent)' : '2px solid transparent',
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.85rem',
                  color: selectedTab === tab.id ? 'var(--accent)' : 'var(--text-secondary)',
                  fontWeight: '600'
                }}
              >
                {tab.label} {tab.count > 0 && <span style={{ marginLeft: '4px', padding: '1px 6px', borderRadius: '10px', fontSize: '0.7rem', background: tab.id === 'review' ? 'var(--danger-light)' : 'var(--border-light)', color: tab.id === 'review' ? 'var(--danger)' : 'var(--text-primary)' }}>{tab.count}</span>}
              </button>
            ))}
          </div>

          {/* Split Panel Grid: Left Table, Right Inspection Panel */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '1.5rem', minHeight: '520px' }}>
            
            {/* Left side: Accessible Reports Table */}
            <div style={{ overflowX: 'auto', border: '1px solid var(--border-light)', borderRadius: '8px', maxHeight: '600px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: '#f8f9fa', borderBottom: '1px solid var(--border-light)' }}>
                    <th style={{ padding: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Incident Report</th>
                    <th style={{ padding: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Zone</th>
                    <th style={{ padding: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Severity</th>
                    <th style={{ padding: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Status</th>
                    <th style={{ padding: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No incident reports match the current criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map(report => (
                      <tr 
                        key={report.id} 
                        style={{ 
                          borderBottom: '1px solid var(--border-light)', 
                          backgroundColor: selectedReportId === report.id ? '#edf4fc' : 'transparent',
                          transition: 'background-color 0.15s ease'
                        }}
                      >
                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                            {report.title || 'Untitled Report'}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            ID: {report.id.substring(0, 8)}... | {new Date(report.created_at).toLocaleDateString()}
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem', color: 'var(--text-primary)', fontWeight: '600' }}>
                          {report.purok || 'Unknown'}
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <span style={{ 
                            fontSize: '0.75rem', 
                            fontWeight: '700', 
                            color: report.severity === 'critical' ? 'var(--danger)' : report.severity === 'high' ? 'var(--warning)' : report.severity === 'medium' ? 'var(--text-primary)' : 'var(--success)' 
                          }}>
                            {report.severity}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <span className={`badge badge-${report.status}`}>
                            {report.status}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <button
                            onClick={() => setSelectedReportId(report.id)}
                            className="cursor-pointer"
                            aria-label={`Audit report ${report.title}`}
                            style={{ 
                              padding: '0.35rem 0.6rem', 
                              backgroundColor: selectedReportId === report.id ? 'var(--accent)' : '#e5e5ea', 
                              color: selectedReportId === report.id ? '#ffffff' : 'var(--text-primary)',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: '600'
                            }}
                          >
                            Audit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Right side: Inspection Workspace Dashboard */}
            <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', background: '#ffffff', overflowY: 'auto', maxHeight: '600px' }}>
              {selectedReport ? (
                <>
                  {/* Title Bar */}
                  <div style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '0.75rem' }}>
                    <div className="flex-between" style={{ alignItems: 'start' }}>
                      <div>
                        <h3 style={{ fontSize: '1.2rem', margin: 0, fontWeight: '700' }}>{selectedReport.title || 'Untitled'}</h3>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0 0' }}>Reference: {selectedReport.id}</p>
                      </div>
                      <span className={`badge badge-${selectedReport.status}`}>{selectedReport.status}</span>
                    </div>

                    {/* Flagged Banner */}
                    {(selectedReport.flagged_for_review === 1 || selectedReport.flagged_for_review === true) && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--danger-light)', border: '1px solid var(--danger)', padding: '0.6rem 0.8rem', borderRadius: '6px', color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.75rem', fontWeight: '600' }}>
                        <ShieldAlertIcon /> <strong>Flagged:</strong> {selectedReport.flag_reason || 'Artificially generated media suspected.'}
                      </div>
                    )}
                  </div>

                  {/* Description Box */}
                  <div>
                    <label className="label">Resident Statement</label>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', background: '#f8f9fa', padding: '0.85rem', borderRadius: '8px', border: '1px solid var(--border-light)', whiteSpace: 'pre-wrap', lineHeight: '1.45', margin: 0 }}>
                      {selectedReport.description}
                    </p>
                  </div>

                  {/* AI Assistance Classifications Box */}
                  {selectedReport.ai_summary && (
                    <div style={{ background: '#edf4fc', border: '1px solid #c8e1ff', padding: '0.85rem', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--accent)', fontWeight: '700', letterSpacing: '0.04em' }}>AI Classifier Findings</span>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: 0, lineHeight: '1.4' }}>{selectedReport.ai_summary}</p>
                      <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        <span>Category: <strong style={{ color: 'var(--text-primary)' }}>{selectedReport.category || 'Other'}</strong></span>
                        <span>Severity Estimate: <strong style={{ color: 'var(--text-primary)' }}>{selectedReport.severity}</strong></span>
                      </div>
                    </div>
                  )}

                  {/* Attachment Previews */}
                  {selectedReport.signedUrls && selectedReport.signedUrls.length > 0 && (
                    <div>
                      <label className="label">Resident Snap / Media (Signed URLs)</label>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {selectedReport.signedUrls.map((media, i) => (
                          <div key={i} style={{ border: '1px solid var(--border-light)', borderRadius: '6px', overflow: 'hidden', background: '#f8f9fa' }}>
                            {media.isVideo ? (
                              <video 
                                src={media.url} 
                                controls 
                                style={{ width: '180px', maxHeight: '120px', objectFit: 'cover' }}
                                aria-label="Incident video recording"
                              />
                            ) : (
                              <a href={media.url} target="_blank" rel="noreferrer" aria-label="Open full resolution image attachment">
                                <img 
                                  src={media.url} 
                                  alt="Incident snapshot thumbnail" 
                                  style={{ width: '100px', height: '100px', objectFit: 'cover' }} 
                                />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Control Modifiers form */}
                  <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label className="label" htmlFor="status-modifier">Update Status</label>
                        <select 
                          id="status-modifier"
                          value={selectedReport.status} 
                          onChange={e => handleUpdate(selectedReport.id, { status: e.target.value })}
                        >
                          <option value="pending">Pending</option>
                          <option value="responding">Responding</option>
                          <option value="addressed">Addressed</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>

                      <div>
                        <label className="label" htmlFor="severity-modifier">Severity Level</label>
                        <select 
                          id="severity-modifier"
                          value={selectedReport.severity} 
                          onChange={e => handleUpdate(selectedReport.id, { severity: e.target.value })}
                        >
                          <option value="unranked">Unranked</option>
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label className="label" htmlFor="category-modifier">Category</label>
                        <select 
                          id="category-modifier"
                          value={selectedReport.category || 'other'} 
                          onChange={e => handleUpdate(selectedReport.id, { category: e.target.value })}
                        >
                          <option value="flooding">Flooding</option>
                          <option value="fire">Fire Incident</option>
                          <option value="road">Road Obstruction</option>
                          <option value="garbage">Garbage / Dumping</option>
                          <option value="infra">Broken Infrastructure</option>
                          <option value="other">Other / General</option>
                        </select>
                      </div>

                      <div>
                        <label className="label" htmlFor="purok-modifier">Zone (Purok)</label>
                        <select 
                          id="purok-modifier"
                          value={selectedReport.purok || ''} 
                          onChange={e => handleUpdate(selectedReport.id, { purok: e.target.value })}
                        >
                          <option value="">Unknown</option>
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
                    </div>

                    {(selectedReport.flagged_for_review === 1 || selectedReport.flagged_for_review === true) && (
                      <button 
                        onClick={() => handleUpdate(selectedReport.id, { flagged_for_review: false, flag_reason: null })}
                        className="cursor-pointer"
                        style={{ padding: '0.65rem', backgroundColor: 'var(--success)', color: '#ffffff', borderRadius: '8px', width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', border: 'none' }}
                      >
                        Clear AI Suspicion & Approve Report
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <InfoIcon />
                  <p>Select an incident report from the audit table to review attachments and dispatch updates.</p>
                </div>
              )}
            </div>

          </div>
        </section>

        {/* SECTION 2: Emergency hotlines directory manager */}
        <section className="card" style={{ padding: '1.5rem', borderRadius: '12px' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', fontWeight: '700', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>
            Emergency Directory Settings
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '2rem' }}>
            
            {/* Create Hotline form */}
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1rem' }}>Register New Hotline</h3>
              <form onSubmit={handleAddHotline} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="label" htmlFor="hotline-name">Agency Name</label>
                  <input 
                    id="hotline-name"
                    type="text" 
                    placeholder="e.g. Brgy. Patrol Desk" 
                    value={hotlineName}
                    onChange={e => setHotlineName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="label" htmlFor="hotline-number">Phone Number</label>
                  <input 
                    id="hotline-number"
                    type="text" 
                    placeholder="e.g. 0917-123-4567" 
                    value={hotlineNumber}
                    onChange={e => setHotlineNumber(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="label" htmlFor="hotline-desc">Short Description</label>
                  <input 
                    id="hotline-desc"
                    type="text" 
                    placeholder="e.g. Call for minor security issues" 
                    value={hotlineDesc}
                    onChange={e => setHotlineDesc(e.target.value)}
                  />
                </div>
                <button 
                  type="submit" 
                  className="cursor-pointer"
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.65rem', backgroundColor: 'var(--accent)', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: '700' }}
                >
                  <PlusIcon /> Add Directory Entry
                </button>
              </form>
            </div>

            {/* List and Delete Hotlines */}
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1rem' }}>Active Hotlines</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '340px', overflowY: 'auto', border: '1px solid var(--border-light)', borderRadius: '8px', padding: '0.5rem' }}>
                {hotlines.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No emergency hotlines defined.</p>
                ) : (
                  hotlines.map(h => (
                    <div 
                      key={h.id} 
                      className="flex-between"
                      style={{ 
                        padding: '0.75rem', 
                        border: '1px solid var(--border-light)', 
                        borderRadius: '6px',
                        backgroundColor: '#f8f9fa' 
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{h.name}</strong>
                        <div style={{ fontSize: '0.85rem', color: 'var(--accent)', fontWeight: '700', marginTop: '0.15rem' }}>{h.number}</div>
                        {h.description && <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>{h.description}</div>}
                      </div>
                      <button 
                        onClick={() => handleDeleteHotline(h.id)}
                        className="cursor-pointer"
                        aria-label={`Delete hotline ${h.name}`}
                        style={{ padding: '0.35rem', background: '#ffebea', color: 'var(--danger)', borderRadius: '6px' }}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </section>

      </div>
    </div>
  );
}
