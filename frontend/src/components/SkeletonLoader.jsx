import React from 'react';
import { Skeleton } from 'boneyard-js/react';

export const CardSkeleton = ({ loading, children }) => (
  <Skeleton 
    name="resolved-incident-card" 
    loading={loading} 
    fallback={
      <div 
        className="card glass" 
        style={{ 
          height: '130px', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '12px', 
          justifyContent: 'center',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
        }}
      >
        <div className="shimmer-line" style={{ height: '18px', width: '35%' }}></div>
        <div className="shimmer-line" style={{ height: '12px', width: '80%' }}></div>
        <div className="shimmer-line" style={{ height: '12px', width: '55%' }}></div>
      </div>
    }
  >
    {children}
  </Skeleton>
);
