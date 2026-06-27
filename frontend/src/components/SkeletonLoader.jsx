import React from 'react';
import { Skeleton } from 'boneyard-js/react';

export const CardSkeleton = ({ loading, children }) => (
  <Skeleton 
    name="resolved-incident-card" 
    loading={loading} 
    fallback={
      <div className="card boneyard" style={{ height: '120px', display: 'flex', flexDirection: 'column', gap: '10px', justifyContent: 'center' }}>
        <div className="boneyard-line" style={{ height: '18px', backgroundColor: '#e5e5ea', width: '35%', borderRadius: '4px' }}></div>
        <div className="boneyard-line" style={{ height: '12px', backgroundColor: '#eaeaea', width: '80%', borderRadius: '4px' }}></div>
        <div className="boneyard-line" style={{ height: '12px', backgroundColor: '#eaeaea', width: '55%', borderRadius: '4px' }}></div>
      </div>
    }
  >
    {children}
  </Skeleton>
);
