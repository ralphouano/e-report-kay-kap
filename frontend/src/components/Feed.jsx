import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { CardSkeleton } from './SkeletonLoader';
import { API_URL } from '../config';

// Premium SVG Icons (No Emojis)
const MapPinIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
    <circle cx="12" cy="10" r="3"></circle>
  </svg>
);

const CalendarIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
    <line x1="16" y1="2" x2="16" y2="6"></line>
    <line x1="8" y1="2" x2="8" y2="6"></line>
    <line x1="3" y1="10" x2="21" y2="10"></line>
  </svg>
);

const CheckCircleIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
    <polyline points="22 4 12 14.01 9 11.01"></polyline>
  </svg>
);

export default function Feed({ refreshTrigger }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFeed = async () => {
    try {
      const res = await fetch(`${API_URL}/api/reports/feed`);
      if (!res.ok) {
        throw new Error('Could not fetch resolved incidents feed.');
      }
      const data = await res.json();

      const resolvedReports = await Promise.all(
        data.map(async (report) => {
          const mediaUrls = report.media_urls || [];
          const signedUrls = [];
          for (let path of mediaUrls) {
            const mediaPath = typeof path === 'object' ? path.path : path;
            const { data: signed, error } = await supabase.storage
              .from('incident-media')
              .createSignedUrl(mediaPath, 600);
            if (!error && signed) {
              signedUrls.push(signed.signedUrl);
            }
          }
          return { ...report, signedUrls };
        })
      );

      // Sort resolved reports by update date (newest resolved first)
      const sorted = resolvedReports.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
      setReports(sorted);
    } catch (err) {
      console.error(err);
      setError('We are having trouble loading the resolved feed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();

    const channel = supabase.channel('resolved-feed-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
        fetchFeed();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshTrigger]);

  if (loading) {
    return (
      <div>
        <h3 className="label">Resolved Incidents</h3>
        <CardSkeleton loading={true} />
        <CardSkeleton loading={true} />
      </div>
    );
  }

  return (
    <div>
      <h3 className="label">Resolved Incidents</h3>
      <p className="subtitle" style={{ marginBottom: '1.25rem' }}>Public updates from the Barangay Camaman-an Council</p>
      
      {error && (
        <div role="alert" style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1rem', background: 'var(--danger-light)', border: '1px solid var(--danger)', padding: '0.5rem', borderRadius: '6px' }}>
          {error}
        </div>
      )}
      
      {reports.length === 0 ? (
        <div className="card glass" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem 1rem', borderRadius: '12px' }}>
          <p>No incidents resolved by officials yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {reports.map(report => (
            <article 
              key={report.id} 
              className="card glass" 
              style={{ 
                borderLeft: '4px solid var(--success)', 
                borderRadius: '12px',
                padding: '1.25rem',
                margin: 0,
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
              }}
            >
              <header className="flex-between" style={{ marginBottom: '0.5rem' }}>
                <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-primary)' }}>{report.title}</h4>
                <span 
                  style={{ 
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.7rem', 
                    padding: '0.25rem 0.5rem', 
                    borderRadius: '6px', 
                    backgroundColor: 'var(--success-light)', 
                    color: 'var(--success)', 
                    fontWeight: '700',
                    textTransform: 'uppercase'
                  }}
                >
                  <CheckCircleIcon /> Resolved
                </span>
              </header>

              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <MapPinIcon /> {report.purok || 'Brgy. Camaman-an'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <CalendarIcon /> {new Date(report.updated_at).toLocaleDateString()}
                </span>
              </div>
              
              <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: '1.45', marginBottom: '0.75rem' }}>
                {report.ai_summary || report.description}
              </p>

              {report.signedUrls.length > 0 && (
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', margin: '0.5rem 0' }}>
                  {report.signedUrls.map((url, i) => (
                    <img 
                      key={i} 
                      src={url} 
                      alt="Resolved snapshot" 
                      style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-light)' }} 
                    />
                  ))}
                </div>
              )}

              <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-light)', paddingTop: '0.5rem' }}>
                <span>Category: <strong style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{report.category || 'other'}</strong></span>
                <span>Ref: #{report.id.substring(0, 8)}</span>
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
