import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export default function Dashboard() {
  const [reports, setReports] = useState([]);
  const [isOfficial, setIsOfficial] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mockToken, setMockToken] = useState(''); // Developer override JWT
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAdminReports = async () => {
    try {
      const session = await supabase.auth.getSession();
      // Use the developer override token if provided, otherwise the Supabase session JWT
      const token = mockToken || session.data.session?.access_token;
      
      if (!token) {
        setLoading(false);
        return;
      }

      const res = await fetch('http://localhost:8000/api/reports/all', {
        headers: { 
          'Authorization': `Bearer ${token}` 
        }
      });

      if (res.status === 403) {
        setIsOfficial(false);
        setErrorMsg('Access denied. You do not have the official role.');
        setLoading(false);
        return;
      }

      if (res.ok) {
        const data = await res.json();
        
        // Resolve private storage media signed links
        const processed = await Promise.all(
          data.map(async (report) => {
            const signedUrls = [];
            for (let path of (report.media_urls || [])) {
              const { data: signed, error } = await supabase.storage
                .from('incident-media')
                .createSignedUrl(path, 600);
              if (!error && signed) {
                signedUrls.push(signed.signedUrl);
              }
            }
            return { ...report, signedUrls };
          })
        );

        setReports(processed);
        setIsOfficial(true);
        setErrorMsg('');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Could not fetch admin reports.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id, status, severity) => {
    try {
      const session = await supabase.auth.getSession();
      const token = mockToken || session.data.session?.access_token;

      const res = await fetch(`http://localhost:8000/api/admin/reports/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, severity })
      });

      if (!res.ok) {
        throw new Error('Failed to update report status.');
      }
      fetchAdminReports();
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
      fetchAdminReports();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  useEffect(() => {
    fetchAdminReports();

    const channel = supabase.channel('admin-reports-dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
        fetchAdminReports();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [mockToken]);

  // Render Official Login UI if not validated
  if (!isOfficial) {
    return (
      <div className="card">
        <h3>🔐 Officials Login Portal</h3>
        {errorMsg && <p style={{ color: 'var(--danger)', fontWeight: 'bold' }}>⚠️ {errorMsg}</p>}
        
        <form onSubmit={handleEmailLogin} style={{ marginBottom: '1.5rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <label className="label">Official Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              required 
              style={{ width: '100%', padding: '0.6rem', background: '#2c2c2e', border: 'none', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label className="label">Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              required 
              style={{ width: '100%', padding: '0.6rem', background: '#2c2c2e', border: 'none', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}
            />
          </div>
          <button type="submit" style={{ width: '100%', padding: '0.7rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
            Login
          </button>
        </form>

        <div style={{ borderTop: '1px dashed #444', paddingTop: '1rem' }}>
          <h4 style={{ margin: '0 0 0.5rem 0' }}>🧪 Developer Testing Bypass</h4>
          <p className="subtitle" style={{ fontSize: '0.8rem', marginBottom: '0.5rem' }}>Paste a mock JWT with <code>"role": "official"</code> in its app_metadata payload to bypass auth checks locally:</p>
          <input 
            type="text" 
            placeholder="Paste JWT token here" 
            value={mockToken}
            onChange={e => setMockToken(e.target.value)}
            style={{ width: '100%', padding: '0.6rem', background: '#2c2c2e', border: 'none', borderRadius: '6px', color: '#fff', boxSizing: 'border-box', fontFamily: 'monospace', fontSize: '0.8rem' }}
          />
        </div>
      </div>
    );
  }

  // Sort severity helpers
  const severityColors = {
    critical: '#ff453a',
    high: '#ff9f0a',
    medium: '#ffd60a',
    low: '#30d158',
    unranked: '#8e8e93'
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h3 className="label" style={{ margin: 0 }}>🚨 Official Dashboard</h3>
        <button 
          onClick={() => { setIsOfficial(false); setMockToken(''); }}
          style={{ padding: '0.4rem 0.8rem', background: '#2c2c2e', color: '#ff453a', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}
        >
          Logout
        </button>
      </div>

      {reports.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <p>No active reports to manage.</p>
        </div>
      ) : (
        reports.map(report => (
          <div 
            key={report.id} 
            className="card" 
            style={{ borderLeft: `4px solid ${severityColors[report.severity] || '#8e8e93'}` }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <h4 style={{ margin: 0 }}>{report.title}</h4>
              <span 
                style={{ 
                  fontSize: '0.75rem', 
                  fontWeight: 'bold', 
                  color: '#000', 
                  backgroundColor: severityColors[report.severity] || '#8e8e93', 
                  padding: '0.1rem 0.4rem', 
                  borderRadius: '4px',
                  textTransform: 'uppercase'
                }}
              >
                {report.severity}
              </span>
            </div>
            
            <p className="subtitle" style={{ fontSize: '0.8rem', marginTop: '0.2rem' }}>
              Zone: {report.purok || 'Unknown'} | Submitter ID: {report.user_id.slice(0,8)}...
            </p>

            <p style={{ fontSize: '0.95rem', margin: '0.75rem 0', color: '#e5e5ea' }}>
              {report.description}
            </p>

            {report.ai_summary && (
              <div style={{ background: '#2c2c2e', padding: '0.5rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '0.75rem', color: '#a6adc8' }}>
                <strong>AI Summary:</strong> {report.ai_summary} (Category: {report.category})
              </div>
            )}

            {report.signedUrls.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '0.75rem 0' }}>
                {report.signedUrls.map((url, i) => (
                  <img 
                    key={i} 
                    src={url} 
                    alt="attachment" 
                    style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '6px' }} 
                  />
                ))}
              </div>
            )}

            <div style={{ borderTop: '1px solid #3a3a3c', paddingTop: '0.8rem', marginTop: '0.8rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                <label style={{ fontSize: '0.75rem', display: 'block', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Update Status</label>
                <select 
                  value={report.status} 
                  onChange={e => handleUpdate(report.id, e.target.value, report.severity)}
                  style={{ padding: '0.4rem', background: '#2c2c2e', color: '#fff', border: 'none', borderRadius: '4px' }}
                >
                  <option value="pending">Pending</option>
                  <option value="responding">Responding</option>
                  <option value="addressed">Addressed</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', display: 'block', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Override Severity</label>
                <select 
                  value={report.severity} 
                  onChange={e => handleUpdate(report.id, report.status, e.target.value)}
                  style={{ padding: '0.4rem', background: '#2c2c2e', color: '#fff', border: 'none', borderRadius: '4px' }}
                >
                  <option value="unranked">Unranked</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
