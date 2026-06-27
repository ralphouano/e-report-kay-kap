import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { CardSkeleton } from './SkeletonLoader';

export default function Feed({ refreshTrigger }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFeed = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/reports/feed');
      if (!res.ok) {
        throw new Error('Could not fetch resolved incidents feed.');
      }
      const data = await res.json();

      // Resolve short-lived signed URLs for all private media paths
      const resolvedReports = await Promise.all(
        data.map(async (report) => {
          const mediaUrls = report.media_urls || [];
          const signedUrls = [];
          for (let path of mediaUrls) {
            const { data: signed, error } = await supabase.storage
              .from('incident-media')
              .createSignedUrl(path, 600); // 10 minutes expiry
            if (!error && signed) {
              signedUrls.push(signed.signedUrl);
            }
          }
          return { ...report, signedUrls };
        })
      );

      setReports(resolvedReports);
    } catch (err) {
      console.error(err);
      setError('We are having trouble loading the resolved feed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();

    // Subscribe to RLS-secured public.reports table changes in real-time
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
        <h3 className="label">📣 Resolved Incident Newsfeed</h3>
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  return (
    <div>
      <h3 className="label">📣 Resolved Incident Newsfeed</h3>
      <p className="subtitle" style={{ marginBottom: '1.5rem' }}>Incidents addressed by Camaman-an officials</p>
      
      {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
      
      {reports.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <p>No incidents resolved by officials yet.</p>
        </div>
      ) : (
        reports.map(report => (
          <div key={report.id} className="card" style={{ borderLeft: '4px solid #30d158' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
              <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{report.title}</h4>
              <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: '#2c2c2e', color: 'var(--text-muted)' }}>
                📍 {report.purok || 'Camaman-an'}
              </span>
            </div>
            
            <p style={{ fontSize: '0.95rem', margin: '0.5rem 0', color: '#e5e5ea', lineHeight: '1.4' }}>
              {report.ai_summary || report.description}
            </p>

            {report.signedUrls.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '0.75rem 0' }}>
                {report.signedUrls.map((url, i) => (
                  <img 
                    key={i} 
                    src={url} 
                    alt="resolved incident" 
                    style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '6px', cursor: 'zoom-in' }} 
                  />
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.8rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>Category: <strong>{report.category}</strong></span>
              <span>Resolved: {new Date(report.updated_at).toLocaleDateString()}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
