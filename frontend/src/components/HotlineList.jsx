import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { API_URL } from '../config';

// Premium SVG Icons (No Emojis)
const PhoneIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
  </svg>
);

const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>
);

export default function HotlineList({ refreshTrigger, onHotlinesUpdated }) {
  const [hotlines, setHotlines] = useState([]);
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [description, setDescription] = useState('');
  const [isOfficial, setIsOfficial] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchHotlines = async () => {
    try {
      const res = await fetch(`${API_URL}/api/hotlines`);
      if (!res.ok) throw new Error('Could not fetch hotlines.');
      const data = await res.json();
      setHotlines(data);
    } catch (err) {
      console.error(err);
    }
  };

  const checkOfficialStatus = async () => {
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;
    if (!token) {
      setIsOfficial(false);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/reports/all`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setIsOfficial(true);
      } else {
        setIsOfficial(false);
      }
    } catch {
      setIsOfficial(false);
    }
  };

  const handleAddHotline = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;

      const res = await fetch(`${API_URL}/api/hotlines`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, number, description })
      });

      if (!res.ok) {
        throw new Error('Failed to save contact. Ensure you have official clearance.');
      }

      setName('');
      setNumber('');
      setDescription('');
      fetchHotlines();
      if (onHotlinesUpdated) onHotlinesUpdated();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this hotline registry number?')) return;
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;

      const res = await fetch(`${API_URL}/api/hotlines/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to delete hotline.');
      fetchHotlines();
      if (onHotlinesUpdated) onHotlinesUpdated();
    } catch (err) {
      alert(err.message);
    }
  };

  useEffect(() => {
    fetchHotlines();
    checkOfficialStatus();
  }, [refreshTrigger]);

  return (
    <div className="card glass" style={{ padding: '2rem', borderRadius: '16px' }}>
      <h3 style={{ fontSize: '1.25rem', fontWeight: '700', margin: '0 0 0.25rem 0' }}>Barangay Hotline Directory</h3>
      <p className="subtitle" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Active emergency and responder lines for Barangay Camaman-an</p>

      {/* Responsive Grid: 2 columns on desktop, 1 on mobile */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem', margin: '1.5rem 0' }}>
        {hotlines.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', gridColumn: '1 / -1' }}>No directory contacts listed yet.</p>
        ) : (
          hotlines.map(h => (
            <div 
              key={h.id} 
              className="flex-between"
              style={{ 
                background: 'var(--bg-primary)', 
                padding: '0.85rem 1rem', 
                borderRadius: '10px',
                border: '1px solid var(--border-light)'
              }}
            >
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-primary)' }}>{h.name}</strong>
                {h.description && <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{h.description}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <a 
                  href={`tel:${h.number}`} 
                  className="cursor-pointer"
                  style={{ 
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    color: 'var(--accent)', 
                    textDecoration: 'none', 
                    fontWeight: '700', 
                    fontSize: '0.95rem' 
                  }}
                >
                  <PhoneIcon /> {h.number}
                </a>
                {isOfficial && (
                  <button 
                    onClick={() => handleDelete(h.id)}
                    className="cursor-pointer"
                    aria-label={`Delete contact ${h.name}`}
                    style={{ background: 'transparent', border: 'none', color: 'var(--danger)', display: 'inline-flex', alignItems: 'center', padding: '0.25rem' }}
                  >
                    <TrashIcon />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {isOfficial && (
        <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
          <h4 style={{ marginBottom: '0.8rem', fontSize: '0.95rem' }}>Add Hotline Number</h4>
          {errorMsg && (
            <div role="alert" style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              {errorMsg}
            </div>
          )}
          <form onSubmit={handleAddHotline} style={{ display: 'grid', gap: '0.75rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <input 
              type="text" 
              placeholder="Agency / Office" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              required
            />
            <input 
              type="text" 
              placeholder="Contact Number" 
              value={number} 
              onChange={e => setNumber(e.target.value)} 
              required
            />
            <input 
              type="text" 
              placeholder="Description (Optional)" 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
            />
            <button 
              type="submit" 
              className="cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '8px', gridColumn: '1 / -1', padding: '0.65rem', fontWeight: '700' }}
            >
              Add Contact Line
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
