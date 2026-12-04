import React from 'react';
import { VERIFS } from '../../data.js';
import { useApi } from '../../api';
import { downloadCsv } from '../../csv.js';

const ICON_MAP = { 'badge-green': '✓', 'badge-blue': '🤖', 'badge-amber': '⏳', 'badge-red': '⚠' };
const BG_MAP   = { 'badge-green': 'var(--green-light)', 'badge-blue': 'var(--blue-light)', 'badge-amber': 'var(--amber-light)', 'badge-red': 'var(--red-light)' };

export default function Verification({ openBot, showToast }) {
  const { data: verifs } = useApi('/api/verification/list', VERIFS);
  const flagged = verifs.filter(v => v.badge === 'badge-red' || v.type === 'Flagged').length;
  const scores = verifs.map(v => parseFloat(v.score)).filter(n => !Number.isNaN(n));
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

  function exportVerifs() {
    downloadCsv('talanta-verifs.csv', verifs);
    showToast('Downloaded seed CSV — not a live IATI file.');
  }

  return (
    <div>
      <div className="page-header">
        <h1>Verification & MRV</h1>
        <p>Seed claim-review records. Grounded Q&A lives in the Brief panel. No satellite feed and no on-chain audit trail.</p>
      </div>

      <div className="kpi-row">
        <div className="kpi">
          <div className="kpi-label">Seed records</div>
          <div className="kpi-val">{verifs.length}</div>
          <div className="kpi-sub">from seed_data.py</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Avg. score in seed</div>
          <div className="kpi-val">{avg}%</div>
          <div className="kpi-sub">illustrative</div>
        </div>
        <div className="kpi warn">
          <div className="kpi-label">Flagged in seed</div>
          <div className="kpi-val">{flagged}</div>
          <div className="kpi-sub warn">⚠ review needed</div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <h3>Recent verifications</h3>
            <button type="button" className="card-action" onClick={exportVerifs}>Seed list</button>
          </div>
          {verifs.map((v, i) => (
            <button
              type="button"
              key={i}
              className="verify-row click-row"
              onClick={() => openBot(v.title)}
            >
              <div className="verify-icon" style={{ background: BG_MAP[v.badge] }}>{ICON_MAP[v.badge]}</div>
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div className="verify-title">{v.title}</div>
                <div className="verify-meta">{v.meta}</div>
                <span className={`badge ${v.badge}`} style={{ marginTop: 5, display: 'inline-block' }}>{v.type}</span>
              </div>
              <div className="verify-score" style={{ color: v.scoreC }}>{v.score}</div>
            </button>
          ))}
        </div>

        <div className="card">
          <div className="card-hd"><h3>What is actually wired</h3></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { icon: '🛰', title: 'Satellite monitoring', body: 'Intended direction: imagery checks against project polygons. This repo does not call Sentinel, Landsat, or any imagery API.' },
              { icon: '🤖', title: 'Brief is live', body: 'Grounded Q&A over the 10 seed projects (retrieval + extractive answers always). Optional OpenAI when OPENAI_API_KEY is set; citations must be in retrieved chunks. Refused if the claim is not in the corpus. No LangChain.' },
              { icon: '📁', title: 'Seed records, not a warehouse', body: 'These rows are Python lists in backend/data/seed_data.py (mirrored in frontend/src/data.js). That is not a SQL warehouse. SQLite is only the optional Brief Q&A log.' },
            ].map(m => (
              <div key={m.title} style={{ background: 'var(--surface)', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)', marginBottom: 4 }}>{m.icon} {m.title}</div>
                <div style={{ fontSize: 11, color: 'var(--ink3)' }}>{m.body}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
