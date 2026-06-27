import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { CardSkeleton } from './SkeletonLoader';
import { API_URL } from '../config';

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
      <p className="subtitle" style={{ marginBottom: '1rem' }}>Latest resolved issues for Barangay Camaman-an</p>
      
      {error && <p style={{ color: 'var(--danger)', fontSize: '0.9rem', marginBottom: '1rem' }}>{error}</p>}
      
      {reports.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem 1rem' }}>
          <p>No incidents resolved by officials yet.</p>
        </div>
      ) : (
        reports.map(report => (
          <div key={report.id} className="card" style={{ borderLeft: '4px solid var(--success)' }}>
            <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '600' }}>{report.title}</h4>
              <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: '#e5e5ea', color: 'var(--text-primary)', fontWeight: '600' }}>
                {report.purok || 'Brgy. Camaman-an'}
              </span>
            </div>
            
            <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: '1.45', marginBottom: '0.75rem' }}>
              {report.ai_summary || report.description}
            </p>

            {report.signedUrls.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '0.5rem 0' }}>
                {report.signedUrls.map((url, i) => (
                  <img 
                    key={i} 
                    src={url} 
                    alt="attachment preview" 
                    style={{ width: '70px', height: '70px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-light)' }} 
                  />
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.8rem', fontSize: '0.75rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-light)', paddingTop: '0.6rem' }}>
              <span>Category: <strong style={{ color: 'var(--text-primary)' }}>{report.category}</strong></span>
              <span>Resolved: {new Date(report.updated_at).toLocaleDateString()}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
