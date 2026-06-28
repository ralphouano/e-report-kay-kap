import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../supabase';
import { API_URL } from '../config';

// Premium SVG Icons (Strictly No Emojis)
const DashboardIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="7" height="9"></rect>
    <rect x="14" y="3" width="7" height="5"></rect>
    <rect x="14" y="12" width="7" height="9"></rect>
    <rect x="3" y="16" width="7" height="5"></rect>
  </svg>
);

const ManagementIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="16" y1="13" x2="8" y2="13"></line>
    <line x1="16" y1="17" x2="8" y2="17"></line>
    <polyline points="10 9 9 9 8 9"></polyline>
  </svg>
);

const AnalyticsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="20" x2="18" y2="10"></line>
    <line x1="12" y1="20" x2="12" y2="4"></line>
    <line x1="6" y1="20" x2="6" y2="14"></line>
  </svg>
);

const BellIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
  </svg>
);

const HotlineIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
  </svg>
);

const SettingsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="3"></circle>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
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

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>
);

const ShieldAlertIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    <line x1="12" y1="8" x2="12" y2="12"></line>
    <line x1="12" y1="16" x2="12.01" y2="16"></line>
  </svg>
);

export default function AdminPortal() {
  const [reports, setReports] = useState([]);
  const [hotlines, setHotlines] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState(null);
  
  // Authentication & Session
  const [isOfficial, setIsOfficial] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mockToken, setMockToken] = useState(localStorage.getItem('esumbong_mock_token') || '');
  const [currentUserInfo, setCurrentUserInfo] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  // Layout panels: dashboard, management, analytics, notifications, hotlines, settings
  const [activePanel, setActivePanel] = useState('dashboard');

  // Search & Filter Settings inside Incident Management panel
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState('all');

  // Hotlines CRUD States
  const [hName, setHName] = useState('');
  const [hNumber, setHNumber] = useState('');
  const [hDesc, setHDesc] = useState('');

  // Notification overlays and volume preferences
  const [notifications, setNotifications] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [theme, setTheme] = useState(localStorage.getItem('esumbong_theme') || 'light');
  const reportsCountRef = useRef(0);

  // Apply visual theme selection
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('esumbong_theme', theme);
  }, [theme]);

  // Synthetic tone chime player using browser native AudioContext
  const playNotificationSound = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.12); // G5
      
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.5);
      
      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
      console.warn('AudioContext bypass:', e);
    }
  };

  const fetchAdminWorkspaceData = async () => {
    try {
      const session = await supabase.auth.getSession();
      const token = mockToken || session.data.session?.access_token;
      
      if (!token) {
        setLoading(false);
        return;
      }

      // Fetch reports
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
        
        // Parse token claims info for Profile dashboard display
        try {
          const parts = token.split('.');
          if (parts.length === 3) {
            const claims = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
            setCurrentUserInfo({
              id: claims.sub || claims.user_id,
              email: claims.email || 'official@camamanan.gov',
              role: claims.role || 'official'
            });
          }
        } catch (jwtErr) {
          console.warn('JWT claim parse skipped', jwtErr);
        }

        const processed = await Promise.all(
          data.map(async (report) => {
            const signedUrls = [];
            for (let media of (report.media_urls || [])) {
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

        const sorted = processed.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        if (reportsCountRef.current > 0 && sorted.length > reportsCountRef.current) {
          const latest = sorted[0];
          setNotifications(prev => [
            {
              id: crypto.randomUUID(),
              title: 'Incident Polled Live',
              message: `${latest.title || 'Incident'} submitted in ${latest.purok || 'Unknown purok'}.`,
              severity: latest.severity,
              time: new Date().toLocaleTimeString()
            },
            ...prev
          ]);
          playNotificationSound();
        }
        reportsCountRef.current = sorted.length;

        setReports(sorted);
        setIsOfficial(true);
        setErrorMsg('');
      }

      // Fetch hotlines
      const hotlinesRes = await fetch(`${API_URL}/api/hotlines`);
      if (hotlinesRes.ok) {
        const hData = await hotlinesRes.json();
        setHotlines(hData);
      }

    } catch (err) {
      console.error(err);
      setErrorMsg('Network error loading admin resources.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateReport = async (id, payload) => {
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

      if (!res.ok) throw new Error('Status modification update failed.');
      fetchAdminWorkspaceData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      fetchAdminWorkspaceData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleSaveMockToken = (val) => {
    setMockToken(val);
    if (val) {
      localStorage.setItem('esumbong_mock_token', val);
    } else {
      localStorage.removeItem('esumbong_mock_token');
    }
  };

  const handleCreateHotline = async (e) => {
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
        body: JSON.stringify({ name: hName, number: hNumber, description: hDesc })
      });

      if (!res.ok) throw new Error('Hotline insert request failed.');
      setHName('');
      setHNumber('');
      setHDesc('');
      fetchAdminWorkspaceData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteHotline = async (id) => {
    if (!window.confirm('Delete this hotline entry?')) return;
    try {
      const session = await supabase.auth.getSession();
      const token = mockToken || session.data.session?.access_token;

      const res = await fetch(`${API_URL}/api/hotlines/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Delete hotline request failed.');
      fetchAdminWorkspaceData();
    } catch (err) {
      alert(err.message);
    }
  };

  // 5-second polling loop
  useEffect(() => {
    fetchAdminWorkspaceData();
    const interval = setInterval(() => {
      if (isOfficial) fetchAdminWorkspaceData();
    }, 5000);
    return () => clearInterval(interval);
  }, [mockToken, isOfficial]);

  const removeNotificationBanner = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Filtering calculations
  const filteredReportsList = reports.filter(report => {
    const query = searchQuery.toLowerCase();
    const matchSearch = 
      report.title?.toLowerCase().includes(query) ||
      report.description?.toLowerCase().includes(query) ||
      report.purok?.toLowerCase().includes(query);

    let matchTab = true;
    if (selectedTab === 'review') {
      matchTab = report.flagged_for_review === 1 || report.flagged_for_review === true;
    } else if (selectedTab !== 'all') {
      matchTab = report.status === selectedTab && !report.flagged_for_review;
    }

    const matchSeverity = selectedSeverity === 'all' || report.severity === selectedSeverity;

    return matchSearch && matchTab && matchSeverity;
  });

  const selectedReportDetails = reports.find(r => r.id === selectedReportId);

  // Analytics helper maps
  const purokCounts = {};
  const categoryCounts = {};
  reports.forEach(r => {
    const p = r.purok || 'Unknown';
    purokCounts[p] = (purokCounts[p] || 0) + 1;
    
    const c = r.category || 'other';
    categoryCounts[c] = (categoryCounts[c] || 0) + 1;
  });

  const maxPurokValue = Math.max(...Object.values(purokCounts), 1);

  if (!isOfficial) {
    return (
      <div className="container" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: '440px', width: '100%', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.4rem', fontWeight: '700', color: 'var(--text-primary)' }}>Official Workspace</h2>
          <p className="subtitle" style={{ fontSize: '0.85rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
            E-Sumbong administrative login. Authorized accounts only.
          </p>

          {errorMsg && (
            <div role="alert" style={{ background: 'var(--danger-light)', border: '1px solid var(--danger)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1.25rem', fontWeight: '600' }}>
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="label" htmlFor="admin-email">Official Email</label>
              <input 
                id="admin-email"
                type="email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                required 
              />
            </div>
            <div>
              <label className="label" htmlFor="admin-password">Password</label>
              <input 
                id="admin-password"
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required 
              />
            </div>
            <button 
              type="submit" 
              className="cursor-pointer"
              style={{ width: '100%', padding: '0.75rem', backgroundColor: 'var(--accent)', color: '#ffffff', borderRadius: '8px', fontWeight: '700', border: 'none' }}
            >
              Sign In to Workspace
            </button>
          </form>

          <div style={{ borderTop: '1px solid var(--border-light)', marginTop: '1.5rem', paddingTop: '1.25rem' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.85rem', color: 'var(--text-primary)' }}>Developer Claims Bypass</h4>
            <label className="label" htmlFor="bypass-token-input">JWT Token String</label>
            <input 
              id="bypass-token-input"
              type="text" 
              placeholder="Paste JWT here" 
              value={mockToken}
              onChange={e => handleSaveMockToken(e.target.value)}
              style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      {/* Dock Sidebar Navigation */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <h2 style={{ fontSize: '1.2rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            <span style={{ color: 'var(--accent)' }}>E</span> Sumbong Audit
          </h2>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '700' }}>Camaman-an Official</span>
        </div>

        <nav style={{ flex: 1, marginTop: '1rem' }}>
          <ul className="admin-sidebar-menu">
            <li>
              <button 
                onClick={() => setActivePanel('dashboard')}
                className={`admin-sidebar-item cursor-pointer ${activePanel === 'dashboard' ? 'active' : ''}`}
                aria-current={activePanel === 'dashboard' ? 'page' : undefined}
              >
                <DashboardIcon /> Dashboard
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActivePanel('management')}
                className={`admin-sidebar-item cursor-pointer ${activePanel === 'management' ? 'active' : ''}`}
                aria-current={activePanel === 'management' ? 'page' : undefined}
              >
                <ManagementIcon /> Incident Management
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActivePanel('analytics')}
                className={`admin-sidebar-item cursor-pointer ${activePanel === 'analytics' ? 'active' : ''}`}
                aria-current={activePanel === 'analytics' ? 'page' : undefined}
              >
                <AnalyticsIcon /> Incident Analytics
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActivePanel('notifications')}
                className={`admin-sidebar-item cursor-pointer ${activePanel === 'notifications' ? 'active' : ''}`}
                aria-current={activePanel === 'notifications' ? 'page' : undefined}
              >
                <BellIcon /> Notifications {notifications.length > 0 && <span style={{ marginLeft: 'auto', background: 'var(--danger)', color: '#ffffff', fontSize: '0.7rem', padding: '1px 6px', borderRadius: '10px' }}>{notifications.length}</span>}
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActivePanel('hotlines')}
                className={`admin-sidebar-item cursor-pointer ${activePanel === 'hotlines' ? 'active' : ''}`}
                aria-current={activePanel === 'hotlines' ? 'page' : undefined}
              >
                <HotlineIcon /> Emergency Directory
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActivePanel('settings')}
                className={`admin-sidebar-item cursor-pointer ${activePanel === 'settings' ? 'active' : ''}`}
                aria-current={activePanel === 'settings' ? 'page' : undefined}
              >
                <SettingsIcon /> Profile & Settings
              </button>
            </li>
          </ul>
        </nav>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
          <button 
            onClick={() => { setIsOfficial(false); handleSaveMockToken(''); }}
            className="cursor-pointer"
            style={{ width: '100%', padding: '0.6rem', background: 'var(--danger-light)', color: 'var(--danger)', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '700', border: 'none' }}
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <main className="admin-main">
        
        {/* Dynamic Alerts Banner Popups */}
        <div 
          style={{ position: 'fixed', top: '1.5rem', right: '1.5rem', zIndex: 1000, display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '340px', width: '100%' }}
          aria-live="polite"
        >
          {notifications.map(n => (
            <div 
              key={n.id} 
              style={{
                background: 'var(--bg-card)', 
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
              <div>
                <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{n.title}</strong>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>{n.message}</p>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', display: 'block', marginTop: '0.4rem' }}>Received: {n.time}</span>
              </div>
              <button 
                onClick={() => removeNotificationBanner(n.id)}
                className="cursor-pointer"
                aria-label="Dismiss Alert"
                style={{ padding: '0.1rem 0.3rem', background: 'transparent', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 'bold' }}
              >
                &times;
              </button>
            </div>
          ))}
        </div>

        {/* PANEL 1: DASHBOARD VIEW */}
        {activePanel === 'dashboard' && (
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <h1 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0 }}>System Activity Dashboard</h1>
              <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>Real-time overview metrics of barangay incident reports database.</p>
            </div>

            {/* KPI Cards Grid */}
            <div className="admin-kpi-grid">
              <div className="admin-kpi-card">
                <span className="label">Total Reports</span>
                <span className="admin-kpi-value">{reports.length}</span>
              </div>
              <div className="admin-kpi-card" style={{ borderLeft: '4px solid var(--warning)' }}>
                <span className="label">Pending Review</span>
                <span className="admin-kpi-value" style={{ color: 'var(--warning)' }}>{reports.filter(r => r.status === 'pending' && !r.flagged_for_review).length}</span>
              </div>
              <div className="admin-kpi-card" style={{ borderLeft: '4px solid var(--accent)' }}>
                <span className="label">Active Response</span>
                <span className="admin-kpi-value" style={{ color: 'var(--accent)' }}>{reports.filter(r => r.status === 'responding').length}</span>
              </div>
              <div className="admin-kpi-card" style={{ borderLeft: '4px solid var(--success)' }}>
                <span className="label">Resolved</span>
                <span className="admin-kpi-value" style={{ color: 'var(--success)' }}>{reports.filter(r => r.status === 'resolved' || r.status === 'addressed').length}</span>
              </div>
              <div className="admin-kpi-card" style={{ borderLeft: '4px solid var(--danger)' }}>
                <span className="label">Flagged Suspicious</span>
                <span className="admin-kpi-value" style={{ color: 'var(--danger)' }}>{reports.filter(r => r.flagged_for_review === 1 || r.flagged_for_review === true).length}</span>
              </div>
            </div>

            {/* Quick Summary list */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>Recent Activity Feed</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '420px', overflowY: 'auto' }}>
                  {reports.slice(0, 6).map(r => (
                    <div 
                      key={r.id}
                      style={{ padding: '0.85rem', border: '1px solid var(--border-light)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)', display: 'block' }}>{r.title || 'Untitled'}</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Zone: {r.purok || 'Unknown'} | {new Date(r.created_at).toLocaleDateString()}</span>
                      </div>
                      <span className={`badge badge-${r.status}`} style={{ fontSize: '0.65rem' }}>{r.status}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>Urgent Action Items</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {reports.filter(r => r.severity === 'critical' || r.flagged_for_review === 1 || r.flagged_for_review === true).slice(0, 4).map(r => (
                    <div 
                      key={r.id}
                      style={{ padding: '0.85rem', border: '1px solid var(--danger)', borderRadius: '8px', background: 'var(--danger-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.85rem', color: 'var(--danger)', display: 'block' }}>{r.title}</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{r.flagged_for_review ? 'Requires AI Verification Review' : 'Critical Incident Priority'}</span>
                      </div>
                      <button 
                        onClick={() => { setSelectedReportId(r.id); setActivePanel('management'); }}
                        className="cursor-pointer"
                        style={{ padding: '0.35rem 0.65rem', background: 'var(--bg-card)', border: '1px solid var(--danger)', color: 'var(--danger)', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '700' }}
                      >
                        Inspect
                      </button>
                    </div>
                  ))}
                  {reports.filter(r => r.severity === 'critical' || r.flagged_for_review === 1 || r.flagged_for_review === true).length === 0 && (
                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No critical flags or review items pending.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PANEL 2: INCIDENT MANAGEMENT */}
        {activePanel === 'management' && (
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <h1 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0 }}>Incident Auditing Board</h1>
              <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>Search, filter, and adjust incident statuses or security flags.</p>
            </div>

            {/* Filtering Control Bar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem', alignItems: 'center' }}>
              <div style={{ flex: '1 1 300px', position: 'relative' }}>
                <input 
                  type="text" 
                  placeholder="Search incident list by title, description, Purok..." 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>
              <div style={{ width: '180px' }}>
                <select 
                  value={selectedSeverity} 
                  onChange={e => setSelectedSeverity(e.target.value)}
                  aria-label="Severity Filter"
                >
                  <option value="all">All Severities</option>
                  <option value="unranked">Unranked</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            {/* Segment Sub-Tabs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '2px' }}>
              {[
                { id: 'all', label: 'All Reports' },
                { id: 'review', label: 'Suspected AI Flags', count: reports.filter(r => r.flagged_for_review === 1 || r.flagged_for_review === true).length },
                { id: 'pending', label: 'Pending Audit' },
                { id: 'responding', label: 'Responding' },
                { id: 'addressed', label: 'Addressed / Resolved' }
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

            {/* Split layout: Grid + Drawer */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '1.5rem' }}>
              
              {/* Reports Grid Table */}
              <div style={{ overflowX: 'auto', border: '1px solid var(--border-light)', borderRadius: '8px', maxHeight: '520px', overflowY: 'auto', background: 'var(--bg-card)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-primary)', borderBottom: '1px solid var(--border-light)' }}>
                      <th style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>Incident title</th>
                      <th style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>Zone</th>
                      <th style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>Severity</th>
                      <th style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>Status</th>
                      <th style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReportsList.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No incident entries found matching search query.</td>
                      </tr>
                    ) : (
                      filteredReportsList.map(report => (
                        <tr 
                          key={report.id} 
                          style={{ 
                            borderBottom: '1px solid var(--border-light)', 
                            backgroundColor: selectedReportId === report.id ? 'var(--danger-light)' : 'transparent'
                          }}
                        >
                          <td style={{ padding: '0.75rem' }}>
                            <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{report.title || 'Untitled'}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{new Date(report.created_at).toLocaleDateString()}</div>
                          </td>
                          <td style={{ padding: '0.75rem', fontWeight: '600' }}>{report.purok || 'Unknown'}</td>
                          <td style={{ padding: '0.75rem', textTransform: 'capitalize', fontWeight: '700' }}>{report.severity}</td>
                          <td style={{ padding: '0.75rem' }}><span className={`badge badge-${report.status}`}>{report.status}</span></td>
                          <td style={{ padding: '0.75rem' }}>
                            <button 
                              onClick={() => setSelectedReportId(report.id)}
                              className="cursor-pointer"
                              style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', background: 'var(--accent)', color: '#ffffff', borderRadius: '6px' }}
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

              {/* Inspector Panel Workspace Drawer */}
              <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '1.25rem', background: 'var(--bg-card)', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '520px', overflowY: 'auto' }}>
                {selectedReportDetails ? (
                  <>
                    <div style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>
                      <h3 style={{ fontSize: '1.1rem', margin: 0, fontWeight: '700' }}>{selectedReportDetails.title}</h3>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Reference ID: {selectedReportDetails.id}</span>
                      
                      {(selectedReportDetails.flagged_for_review === 1 || selectedReportDetails.flagged_for_review === true) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--danger-light)', border: '1px solid var(--danger)', padding: '0.6rem', borderRadius: '6px', color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.5rem', fontWeight: '600' }}>
                          <ShieldAlertIcon /> AI Suspected: {selectedReportDetails.flag_reason || 'AI generation indicator flagged.'}
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="label">Resident Statement</span>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-primary)', background: 'var(--bg-primary)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-light)', whiteSpace: 'pre-line' }}>
                        {selectedReportDetails.description}
                      </p>
                    </div>

                    {selectedReportDetails.ai_summary && (
                      <div style={{ background: 'var(--warning-light)', border: '1px solid var(--border-light)', padding: '0.75rem', borderRadius: '8px' }}>
                        <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--warning)', fontWeight: '700', display: 'block', marginBottom: '0.2rem' }}>AI Classification Summary</span>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', margin: 0 }}>{selectedReportDetails.ai_summary}</p>
                      </div>
                    )}

                    {selectedReportDetails.signedUrls && selectedReportDetails.signedUrls.length > 0 && (
                      <div>
                        <span className="label">Attachments</span>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {selectedReportDetails.signedUrls.map((media, i) => (
                            <div key={i} style={{ border: '1px solid var(--border-light)', borderRadius: '6px', overflow: 'hidden' }}>
                              {media.isVideo ? (
                                <video src={media.url} controls style={{ width: '160px', height: '100px', objectFit: 'cover' }} />
                              ) : (
                                <a href={media.url} target="_blank" rel="noreferrer">
                                  <img src={media.url} alt="Incident snap" style={{ width: '80px', height: '80px', objectFit: 'cover' }} />
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem' }}>
                      <div>
                        <label className="label" htmlFor="status-select">Status</label>
                        <select 
                          id="status-select"
                          value={selectedReportDetails.status} 
                          onChange={e => handleUpdateReport(selectedReportDetails.id, { status: e.target.value })}
                        >
                          <option value="pending">Pending</option>
                          <option value="responding">Responding</option>
                          <option value="addressed">Addressed</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>
                      <div>
                        <label className="label" htmlFor="severity-select">Severity Priority</label>
                        <select 
                          id="severity-select"
                          value={selectedReportDetails.severity} 
                          onChange={e => handleUpdateReport(selectedReportDetails.id, { severity: e.target.value })}
                        >
                          <option value="unranked">Unranked</option>
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>
                    </div>

                    {(selectedReportDetails.flagged_for_review === 1 || selectedReportDetails.flagged_for_review === true) && (
                      <button
                        onClick={() => handleUpdateReport(selectedReportDetails.id, { flagged_for_review: false, flag_reason: null })}
                        className="cursor-pointer"
                        style={{ padding: '0.5rem', background: 'var(--success)', color: '#ffffff', borderRadius: '8px', border: 'none', fontWeight: '700', fontSize: '0.8rem' }}
                      >
                        Clear AI Suspicion & Approve Publication
                      </button>
                    )}
                  </>
                ) : (
                  <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    Select an incident report from the audit table to review attachments and dispatch updates.
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* PANEL 3: INCIDENT ANALYTICS */}
        {activePanel === 'analytics' && (
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <h1 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0 }}>Incident Analytics</h1>
              <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>Aesthetic visual statistics of incidents mapped across barangay Purok zones.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
              
              {/* Purok Distribution Hotspots chart */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>Incidents by Zone Location (Purok)</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {['Purok 1', 'Purok 2', 'Purok 3', 'Purok 4', 'Purok 5', 'Purok 6', 'Purok 7', 'Purok 8'].map(p => {
                    const count = purokCounts[p] || 0;
                    const pct = (count / maxPurokValue) * 100;
                    return (
                      <div key={p}>
                        <div className="flex-between" style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.25rem' }}>
                          <span>{p}</span>
                          <strong>{count} {count === 1 ? 'incident' : 'incidents'}</strong>
                        </div>
                        <div style={{ width: '100%', height: '8px', background: 'var(--border-light)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div 
                            style={{ 
                              width: `${pct}%`, 
                              height: '100%', 
                              background: 'var(--accent)', 
                              borderRadius: '4px',
                              transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)' 
                            }} 
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Incidents by category chart */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>Category Breakdown</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {Object.entries(categoryCounts).map(([cat, count]) => {
                    const pct = ((count / reports.length) * 100).toFixed(1);
                    return (
                      <div key={cat} className="flex-between" style={{ padding: '0.75rem', border: '1px solid var(--border-light)', borderRadius: '8px' }}>
                        <span style={{ textTransform: 'capitalize', fontWeight: '600', fontSize: '0.85rem' }}>{cat}</span>
                        <div style={{ textAlign: 'right' }}>
                          <strong style={{ fontSize: '0.9rem' }}>{count} items</strong>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>{pct}% of reports</span>
                        </div>
                      </div>
                    );
                  })}
                  {Object.keys(categoryCounts).length === 0 && (
                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No data available to categorize.</p>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* PANEL 4: NOTIFICATIONS LIST */}
        {activePanel === 'notifications' && (
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <h1 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0 }}>System Logs & Live Feed</h1>
              <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>Review background polling activities, live submission events, and system chiming states.</p>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>Chime and Broadcast Settings</h3>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <button 
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className="cursor-pointer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', background: soundEnabled ? '#e1f5fe' : '#f5f5f5', color: soundEnabled ? '#0288d1' : 'var(--text-secondary)', border: '1px solid var(--border-light)', borderRadius: '8px' }}
                >
                  {soundEnabled ? <SoundIcon /> : <MuteIcon />} {soundEnabled ? 'Live Audio Alerts Enabled' : 'Alert Sound Muted'}
                </button>
                <button 
                  onClick={playNotificationSound} 
                  className="cursor-pointer"
                  style={{ padding: '0.6rem 1rem', background: 'var(--border-light)', color: 'var(--text-primary)', borderRadius: '8px', border: 'none' }}
                >
                  Test Synth Frequency
                </button>
              </div>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>Active Session Logs</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '400px', overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No new background logs parsed during this session.</p>
                ) : (
                  notifications.map(n => (
                    <div 
                      key={n.id}
                      style={{ padding: '0.85rem', border: '1px solid var(--border-light)', borderRadius: '8px', background: 'var(--bg-primary)' }}
                    >
                      <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)', display: 'block' }}>{n.title}</strong>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{n.message}</span>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', display: 'block', marginTop: '0.2rem' }}>Event Polled: {n.time}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* PANEL 5: EMERGENCY HOTLINES CRUD */}
        {activePanel === 'hotlines' && (
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <h1 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0 }}>Emergency Directory</h1>
              <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>Add or delete telephone numbers displayed in the public Directory page.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '2rem', alignItems: 'start' }}>
              
              {/* Form to insert hotline */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1.25rem' }}>Register Emergency Contact</h3>
                <form onSubmit={handleCreateHotline} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label className="label" htmlFor="h-name">Agency Name</label>
                    <input 
                      id="h-name"
                      type="text" 
                      placeholder="e.g. Camaman-an Fire Station" 
                      value={hName}
                      onChange={e => setHName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="h-num">Contact Number</label>
                    <input 
                      id="h-num"
                      type="text" 
                      placeholder="e.g. (088) 857-3112" 
                      value={hNumber}
                      onChange={e => setHNumber(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="h-desc">Description</label>
                    <input 
                      id="h-desc"
                      type="text" 
                      placeholder="e.g. Fire dispatch desk" 
                      value={hDesc}
                      onChange={e => setHDesc(e.target.value)}
                    />
                  </div>
                  <button 
                    type="submit" 
                    className="cursor-pointer"
                    style={{ padding: '0.75rem', backgroundColor: 'var(--accent)', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: '700' }}
                  >
                    Add Hotline Number
                  </button>
                </form>
              </div>

              {/* Active Hotlines listing */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1.25rem' }}>Directory Listing</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '420px', overflowY: 'auto' }}>
                  {hotlines.length === 0 ? (
                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No contacts defined.</p>
                  ) : (
                    hotlines.map(h => (
                      <div 
                        key={h.id}
                        className="flex-between"
                        style={{ padding: '0.75rem', border: '1px solid var(--border-light)', borderRadius: '8px', background: 'var(--bg-primary)' }}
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
                          style={{ padding: '0.35rem', background: 'var(--danger-light)', color: 'var(--danger)', borderRadius: '6px' }}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* PANEL 6: PROFILE & SETTINGS VIEW */}
        {activePanel === 'settings' && (
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <h1 style={{ fontSize: '1.8rem', fontWeight: '800', margin: 0 }}>Official Profile & Settings</h1>
              <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>Configure UI preferences and audit metadata claim identities.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
              
              {/* Profile Card */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>Official Account Profile</h3>
                {currentUserInfo ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <span className="label">User Reference ID</span>
                      <code style={{ fontSize: '0.8rem', display: 'block', background: 'var(--bg-primary)', padding: '0.5rem', borderRadius: '6px' }}>{currentUserInfo.id}</code>
                    </div>
                    <div>
                      <span className="label">Email Address</span>
                      <strong style={{ fontSize: '0.95rem' }}>{currentUserInfo.email}</strong>
                    </div>
                    <div>
                      <span className="label">Role claims</span>
                      <strong style={{ fontSize: '0.95rem', color: 'var(--success)' }}>{currentUserInfo.role.toUpperCase()} (Authorized Official)</strong>
                    </div>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-secondary)' }}>No account token resolved. Please sign in again.</p>
                )}
              </div>

              {/* Preferences Settings Card */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>Interface Settings</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div>
                    <label className="label" htmlFor="theme-select">Visual Display Theme</label>
                    <select 
                      id="theme-select"
                      value={theme} 
                      onChange={e => setTheme(e.target.value)}
                    >
                      <option value="light">Inclusive Light Contrast (Default)</option>
                      <option value="dark">Sleek Dark Mode Contrast</option>
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="sound-preference">Audio Alerts Preference</label>
                    <select 
                      id="sound-preference"
                      value={soundEnabled ? 'enabled' : 'disabled'}
                      onChange={e => setSoundEnabled(e.target.value === 'enabled')}
                    >
                      <option value="enabled">Chime sound on new notifications</option>
                      <option value="disabled">Mute sound overlays (Accessible silence)</option>
                    </select>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

      </main>
    </div>
  );
}
