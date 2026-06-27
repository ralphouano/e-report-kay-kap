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

    // Try reading all reports endpoint to verify role status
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
        throw new Error('Failed to save contact. Make sure you are logged in as an official.');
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
    if (!window.confirm('Are you sure you want to delete this hotline number?')) return;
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
      <h3>📞 Barangay Hotline Directory</h3>
      <p className="subtitle">Emergency responder contacts for Camaman-an</p>

      <div style={{ display: 'grid', gap: '0.75rem', margin: '1rem 0' }}>
        {hotlines.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No hotlines listed yet.</p>
        ) : (
          hotlines.map(h => (
            <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#2c2c2e', padding: '0.6rem 0.8rem', borderRadius: '8px' }}>
              <div>
                <strong style={{ display: 'block', fontSize: '0.95rem' }}>{h.name}</strong>
                {h.description && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{h.description}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <a href={`tel:${h.number}`} style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 'bold', fontSize: '1rem' }}>
                  {h.number}
                </a>
                {isOfficial && (
                  <button 
                    onClick={() => handleDelete(h.id)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}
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
        <div style={{ borderTop: '1px dashed #444', paddingTop: '1rem', marginTop: '1rem' }}>
          <h4>➕ Add Official Hotline Number</h4>
          {errorMsg && <p style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{errorMsg}</p>}
          <form onSubmit={handleAddHotline} style={{ display: 'grid', gap: '0.6rem' }}>
            <input 
              type="text" 
              placeholder="Agency / Office Name" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              required
              style={{ padding: '0.5rem', background: '#121214', border: '1px solid #444', borderRadius: '4px', color: '#fff' }}
            />
            <input 
              type="text" 
              placeholder="Telephone / Mobile Number" 
              value={number} 
              onChange={e => setNumber(e.target.value)} 
              required
              style={{ padding: '0.5rem', background: '#121214', border: '1px solid #444', borderRadius: '4px', color: '#fff' }}
            />
            <input 
              type="text" 
              placeholder="Description (Optional)" 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              style={{ padding: '0.5rem', background: '#121214', border: '1px solid #444', borderRadius: '4px', color: '#fff' }}
            />
            <button type="submit" style={{ padding: '0.5rem', backgroundColor: 'var(--accent)', border: 'none', borderRadius: '4px', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>
              Add Contact
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
