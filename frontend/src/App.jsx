import React, { useEffect, useState } from 'react';
import { initializeAnonymousSession } from './supabase';
import ReportForm from './components/ReportForm';
import Feed from './components/Feed';
import Dashboard from './components/Dashboard';
import HotlineList from './components/HotlineList';

export default function App() {
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState('feed'); // feed, admin, hotlines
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
      {/* Header Panel */}
      <header style={{ textAlign: 'center', marginBottom: '2rem', padding: '1.5rem', background: 'linear-gradient(135deg, #1d1d1f, #2c2c2e)', borderRadius: '16px', boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.3)' }}>
        <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 'bold', background: 'linear-gradient(to right, #ffffff, #0071e3)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          📣 E-Sumbong Brgy. Camaman-an
        </h1>
        <p style={{ margin: '0.4rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Cagayan de Oro City Incident Reporting & AI Routing System
        </p>
      </header>

      {/* Navigation Tabs */}
      <nav style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', backgroundColor: '#1c1c1e', padding: '0.3rem', borderRadius: '10px' }}>
        <button 
          onClick={() => setActiveTab('feed')}
          style={{
            flex: 1, padding: '0.6rem', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem',
            backgroundColor: activeTab === 'feed' ? 'var(--accent)' : 'transparent',
            color: activeTab === 'feed' ? '#fff' : 'var(--text-muted)',
            transition: 'all 0.2s ease-in-out'
          }}
        >
          🚨 File / View Reports
        </button>
        <button 
          onClick={() => setActiveTab('hotlines')}
          style={{
            flex: 1, padding: '0.6rem', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem',
            backgroundColor: activeTab === 'hotlines' ? 'var(--accent)' : 'transparent',
            color: activeTab === 'hotlines' ? '#fff' : 'var(--text-muted)',
            transition: 'all 0.2s ease-in-out'
          }}
        >
          📞 Emergency Directory
        </button>
        <button 
          onClick={() => setActiveTab('admin')}
          style={{
            flex: 1, padding: '0.6rem', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem',
            backgroundColor: activeTab === 'admin' ? 'var(--accent)' : 'transparent',
            color: activeTab === 'admin' ? '#fff' : 'var(--text-muted)',
            transition: 'all 0.2s ease-in-out'
          }}
        >
          🚨 Official Panel
        </button>
      </nav>

      {/* Main Content Area */}
      <main>
        {activeTab === 'feed' && (
          <div style={{ display: 'grid', gap: '1.5rem' }}>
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

      <footer style={{ marginTop: '3rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', paddingBottom: '2rem' }}>
        <p>E-Sumbong © 2026. Prepared for Barangay Camaman-an Council.</p>
      </footer>
    </div>
  );
}
