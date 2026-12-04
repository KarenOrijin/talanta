import React from 'react';

export default function BottomBar({ apiUp }) {
  return (
    <div className="bottom-bar">
      <div className="bb-item">
        <div className="bb-dot" style={{ background: apiUp ? 'var(--green)' : 'var(--amber)' }}></div>
        {apiUp ? 'FastAPI connected' : 'Local seed data'}
      </div>
      <div className="bb-item">
        <div className="bb-dot" style={{ background: 'var(--ink4)' }}></div>
        Demo dataset — not a live IATI feed
      </div>
      <div style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--ink4)' }}>
        Talanta MVP · © 2025 Orijin
      </div>
    </div>
  );
}
