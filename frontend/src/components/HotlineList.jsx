import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export default function HotlineList({ refreshTrigger, onHotlinesUpdated }) {
  const [hotlines, setHotlines] = useState([]);
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [description, setDescription] = useState('');
  const [isOfficial, setIsOfficial] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchHotlines = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/hotlines');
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
      const res = await fetch('http://localhost:8000/api/reports/all', {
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

      const res = await fetch('http://localhost:8000/api/hotlines', {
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

      const res = await fetch(`http://localhost:8000/api/hotlines/${id}`, {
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
    <div className="card">
      <h3 style={{ marginBottom: '0.2rem' }}>Barangay Hotline Directory</h3>
      <p className="subtitle" style={{ marginBottom: '1.2rem' }}>Active emergency and responder lines for Barangay Camaman-an</p>

      {/* Responsive Grid System: 2 columns on desktop, 1 on mobile */}
      <div className="hotline-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem', margin: '1.5rem 0' }}>
        {hotlines.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', gridColumn: '1 / -1' }}>No directory contacts listed yet.</p>
        ) : (
          hotlines.map(h => (
            <div 
              key={h.id} 
              className="flex-between"
              style={{ 
                background: '#f8f9fa', 
                padding: '0.8rem 1rem', 
                borderRadius: '8px',
                border: '1px solid var(--border-light)'
              }}
            >
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-primary)' }}>{h.name}</strong>
                {h.description && <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{h.description}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <a href={`tel:${h.number}`} style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: '700', fontSize: '0.95rem' }}>
                  {h.number}
                </a>
                {isOfficial && (
                  <button 
                    onClick={() => handleDelete(h.id)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: '700', fontSize: '0.75rem', padding: 0 }}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {isOfficial && (
        <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
          <h4 style={{ marginBottom: '0.8rem' }}>Add Hotline Number</h4>
          {errorMsg && <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>{errorMsg}</p>}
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
            <button type="submit" style={{ backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', gridColumn: '1 / -1', padding: '0.6rem' }}>
              Add Contact Line
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
