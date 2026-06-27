import React, { useEffect, useState } from 'react';
import { initializeAnonymousSession } from './supabase';
import ReportForm from './components/ReportForm';
import Feed from './components/Feed';
import Dashboard from './components/Dashboard';
import HotlineList from './components/HotlineList';

export default function App() {
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState('feed');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const initSession = async () => {
    const activeSession = await initializeAnonymousSession();
    setSession(activeSession);
  };

  useEffect(() => {
    initSession();
  }, []);

  const triggerFeedRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="container">
      {/* Sleek Minimal Header */}
      <header style={{ marginBottom: '2.5rem', paddingBottom: '1.25rem', borderBottom: '1px solid var(--border-light)' }}>
        <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: '700', color: 'var(--text-primary)' }}>
          E-Sumbong Brgy. Camaman-an
        </h1>
        <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Barangay incident reporting, routing, and geo-hotspot mapping database
        </p>
      </header>

      {/* Flat Minimalist Tabs */}
      <nav style={{ display: 'flex', gap: '0.25rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '2px' }}>
        <button 
          onClick={() => setActiveTab('feed')}
          style={{
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'feed' ? '2px solid var(--accent)' : '2px solid transparent',
            borderRadius: '0px',
            padding: '0.6rem 1rem',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '0.9rem',
            color: activeTab === 'feed' ? 'var(--accent)' : 'var(--text-secondary)',
            transition: 'all 0.15s ease'
          }}
        >
          Reports & Submission
        </button>
        <button 
          onClick={() => setActiveTab('hotlines')}
          style={{
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'hotlines' ? '2px solid var(--accent)' : '2px solid transparent',
            borderRadius: '0px',
            padding: '0.6rem 1rem',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '0.9rem',
            color: activeTab === 'hotlines' ? 'var(--accent)' : 'var(--text-secondary)',
            transition: 'all 0.15s ease'
          }}
        >
          Emergency Directory
        </button>
        <button 
          onClick={() => setActiveTab('admin')}
          style={{
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'admin' ? '2px solid var(--accent)' : '2px solid transparent',
            borderRadius: '0px',
            padding: '0.6rem 1rem',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '0.9rem',
            color: activeTab === 'admin' ? 'var(--accent)' : 'var(--text-secondary)',
            transition: 'all 0.15s ease'
          }}
        >
          Official Workspace
        </button>
      </nav>

      {/* Main Panel Routing */}
      <main>
        {activeTab === 'feed' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', alignItems: 'start' }}>
            <ReportForm onReportSubmitted={triggerFeedRefresh} />
            <Feed refreshTrigger={refreshTrigger} />
          </div>
        )}

        {activeTab === 'hotlines' && (
          <HotlineList refreshTrigger={refreshTrigger} />
        )}

        {activeTab === 'admin' && (
          <Dashboard />
        )}
      </main>

      <footer style={{ marginTop: '4rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-light)', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)', paddingBottom: '2rem' }}>
        <p>E-Sumbong Portal. Barangay Camaman-an Council.</p>
      </footer>
    </div>
  );
}
