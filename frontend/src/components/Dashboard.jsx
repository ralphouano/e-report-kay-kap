import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { API_URL } from '../config';

export default function Dashboard() {
  const [reports, setReports] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [isOfficial, setIsOfficial] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mockToken, setMockToken] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAdminReports = async () => {
    try {
      const session = await supabase.auth.getSession();
      const token = mockToken || session.data.session?.access_token;
      
      if (!token) {
        setLoading(false);
        return;
      }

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
        
        // Default select first report if none selected
        if (processed.length > 0 && !selectedReportId) {
          setSelectedReportId(processed[0].id);
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Could not load administration console.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id, status, severity) => {
    try {
      const session = await supabase.auth.getSession();
      const token = mockToken || session.data.session?.access_token;

      const res = await fetch(`${API_URL}/api/admin/reports/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, severity })
      });

      if (!res.ok) {
        throw new Error('Failed to update incident details.');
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

  if (!isOfficial) {
    return (
      <div className="card" style={{ maxWidth: '480px', margin: '2rem auto' }}>
        <h3 style={{ marginBottom: '0.2rem' }}>Official Login Portal</h3>
        <p className="subtitle" style={{ marginBottom: '1.2rem' }}>Sign in to audit community reports</p>
        
        {errorMsg && <p style={{ color: 'var(--danger)', fontWeight: 'bold', marginBottom: '1rem', fontSize: '0.9rem' }}>{errorMsg}</p>}
        
        <form onSubmit={handleEmailLogin} style={{ marginBottom: '1.5rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <label className="label">Email Address</label>
            <input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              required 
            />
          </div>
          <div style={{ marginBottom: '1.2rem' }}>
            <label className="label">Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              required 
            />
          </div>
          <button type="submit" style={{ width: '100%', padding: '0.7rem', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
            Sign In
          </button>
        </form>

        <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
          <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>Developer Bypass</h4>
          <p className="subtitle" style={{ fontSize: '0.8rem', marginBottom: '0.5rem' }}>Paste a mock JWT with official metadata claims:</p>
          <input 
            type="text" 
            placeholder="Paste JWT here" 
            value={mockToken}
            onChange={e => setMockToken(e.target.value)}
            style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
          />
        </div>
      </div>
    );
  }

  const severityColors = {
    critical: 'var(--danger)',
    high: 'var(--warning)',
    medium: '#e0a800',
    low: 'var(--success)',
    unranked: 'var(--text-secondary)'
  };

  const selectedReport = reports.find(r => r.id === selectedReportId);

  return (
    <div>
      <div className="flex-between" style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem' }}>
        <div>
          <h3 style={{ margin: 0 }}>Official Workspace</h3>
          <p className="subtitle" style={{ margin: 0 }}>Audit active submissions and geolocational analysis</p>
        </div>
        <button 
          onClick={() => { setIsOfficial(false); setMockToken(''); }}
          style={{ padding: '0.4rem 0.8rem', background: '#e5e5ea', color: 'var(--danger)', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '600' }}
        >
          Logout
        </button>
      </div>

      {reports.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem' }}>
          <p>No active reports to manage.</p>
        </div>
      ) : (
        /* Desktop Two-Pane Split Layout (min-width: 768px responsive grid) */
        <div className="dashboard-grid" style={{ display: 'flex', gap: '1.5rem', minHeight: '600px' }}>
          
          {/* Left Pane: Report Sidebar Navigation */}
          <div className="dashboard-sidebar" style={{ flex: '0 0 380px', display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '700px', overflowY: 'auto', paddingRight: '0.25rem' }}>
            {reports.map(report => (
              <div 
                key={report.id} 
                onClick={() => setSelectedReportId(report.id)}
                style={{
                  cursor: 'pointer',
                  padding: '1rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-light)',
                  borderLeft: `4px solid ${severityColors[report.severity] || 'var(--text-secondary)'}`,
                  backgroundColor: selectedReportId === report.id ? '#edf4fc' : 'var(--bg-card)',
                  boxShadow: selectedReportId === report.id ? 'inset 0 0 0 1px rgba(0, 102, 204, 0.1)' : '0 2px 4px rgba(0,0,0,0.01)',
                  transition: 'background-color 0.2s ease, transform 0.1s ease'
                }}
              >
                <div className="flex-between" style={{ marginBottom: '0.25rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '600', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '200px' }}>{report.title}</h4>
                  <span className={`badge badge-${report.status}`} style={{ fontSize: '0.65rem' }}>{report.status}</span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                  Zone: {report.purok || 'Unknown'} | {new Date(report.created_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>

          {/* Right Pane: Report Workspace Inspector */}
          <div className="dashboard-inspector" style={{ flex: 1, backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {selectedReport ? (
              <>
                <div className="flex-between" style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: '0.75rem' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '600' }}>{selectedReport.title}</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
                      Report Reference ID: {selectedReport.id}
                    </p>
                  </div>
                  <span 
                    style={{ 
                      fontSize: '0.7rem', 
                      fontWeight: '700', 
                      color: '#fff', 
                      backgroundColor: severityColors[selectedReport.severity] || 'var(--text-secondary)', 
                      padding: '0.25rem 0.6rem', 
                      borderRadius: '4px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                  >
                    {selectedReport.severity}
                  </span>
                </div>

                <div>
                  <label className="label">Incident Description</label>
                  <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: '1.5', background: '#f8f9fa', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-light)', whiteSpace: 'pre-line' }}>
                    {selectedReport.description}
                  </p>
                </div>

                {selectedReport.ai_summary && (
                  <div style={{ background: '#f1f8ff', border: '1px solid #c8e1ff', padding: '1rem', borderRadius: '8px' }}>
                    <label className="label" style={{ color: 'var(--accent)', marginBottom: '0.25rem' }}>AI Classification Result</label>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', margin: 0, lineHeight: '1.45' }}>
                      {selectedReport.ai_summary}
                    </p>
                    <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Assigned Category: <strong style={{ color: 'var(--text-primary)' }}>{selectedReport.category}</strong>
                    </div>
                  </div>
                )}

                {selectedReport.signedUrls.length > 0 && (
                  <div>
                    <label className="label">Attachments</label>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                      {selectedReport.signedUrls.map((url, i) => (
                        <img 
                          key={i} 
                          src={url} 
                          alt="incident attachment" 
                          style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-light)' }} 
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: '1.25rem', display: 'flex', gap: '1.5rem' }}>
                  <div style={{ flex: 1 }}>
                    <label className="label">Status</label>
                    <select 
                      value={selectedReport.status} 
                      onChange={e => handleUpdate(selectedReport.id, e.target.value, selectedReport.severity)}
                    >
                      <option value="pending">Pending Review</option>
                      <option value="responding">Active Response</option>
                      <option value="addressed">Addressed / Resolved</option>
                    </select>
                  </div>

                  <div style={{ flex: 1 }}>
                    <label className="label">Manual Severity Override</label>
                    <select 
                      value={selectedReport.severity} 
                      onChange={e => handleUpdate(selectedReport.id, selectedReport.status, e.target.value)}
                    >
                      <option value="unranked">Unranked</option>
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)' }}>
                Select an incident report from the left sidebar to inspect details
              </div>
            )}
          </div>
          
        </div>
      )}
    </div>
  );
}
