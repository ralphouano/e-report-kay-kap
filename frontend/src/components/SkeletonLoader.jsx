import React from 'react';

export const CardSkeleton = () => (
  <div className="boneyard" style={{ padding: '1rem', border: '1px solid #3a3a3c', borderRadius: '12px', marginBottom: '1rem', animation: 'pulse 1.5s infinite', backgroundColor: '#1e1e24' }}>
    <div style={{ height: '20px', backgroundColor: '#3a3a3c', width: '40%', marginBottom: '12px', borderRadius: '4px' }}></div>
    <div style={{ height: '14px', backgroundColor: '#2c2c2e', width: '85%', marginBottom: '8px', borderRadius: '4px' }}></div>
    <div style={{ height: '14px', backgroundColor: '#2c2c2e', width: '60%', borderRadius: '4px' }}></div>
  </div>
);
