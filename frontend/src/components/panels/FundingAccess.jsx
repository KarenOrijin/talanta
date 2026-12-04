import React from 'react';
import { FUND_OPPS } from '../../data.js';
import { useApi } from '../../api';

const TOOLS = [
  {
    icon: '🧮',
    label: 'Capital stack calculator',
    bg: 'var(--green-light)',
    col: 'var(--green-dark)',
    question: 'How is the seed capital stack split across grants, concessional loans, market loans, and guarantees?',
  },
  {
    icon: '📝',
    label: 'Application templates',
    bg: 'var(--blue-light)',
    col: '#1D4ED8',
    question: 'What seed reporting formats and application templates does this portfolio map to?',
  },
  {
    icon: '🛡',
    label: 'De-risking tools',
    bg: 'var(--amber-light)',
    col: '#8A5700',
    question: 'What de-risking issues appear in the seed risk flags?',
  },
  {
    icon: '🤝',
    label: 'Advisor network',
    bg: 'var(--surface2)',
    col: 'var(--ink3)',
    question: 'Which seed donors and facilities could advise a blended-finance application?',
  },
];

export default function FundingAccess({ openBot, showToast, queueAction, queuedActions = {} }) {
  const { data: opps } = useApi('/api/access/opportunities', FUND_OPPS);

  function onApply(f) {
    queueAction(f.name, 'apply');
    showToast('Application queued in this session — not submitted to GCF/AfDB.');
    openBot(`Draft a seed application note for ${f.name}`);
  }

  return (
    <div>
      <div className="page-header">
        <h1>Funding Access</h1>
        <p>Seed facilities — match scores are illustrative, not a live eligibility engine</p>
      </div>

      <div className="kpi-row">
        <div className="kpi">
          <div className="kpi-label">Funds in seed</div>
          <div className="kpi-val">{opps.length}</div>
          <div className="kpi-sub">matched facilities</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Total accessible</div>
          <div className="kpi-val">$8.4B</div>
          <div className="kpi-sub">illustrative envelope</div>
        </div>
        <div className="kpi warn">
          <div className="kpi-label">Applications open</div>
          <div className="kpi-val">7</div>
          <div className="kpi-sub warn">modelled window</div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <h3>Matched funding opportunities</h3>
            <button
              type="button"
              className="card-action"
              onClick={() => openBot('Summarise matched funding opportunities in the seed')}
            >
              View all {opps.length}
            </button>
          </div>
          {opps.map((f, i) => {
            const queued = queuedActions[f.name] === 'queued';
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '11px 0', borderBottom: i < opps.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                    <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)' }}>{f.name}</span>
                    <span className={`badge ${f.badge}`}>{f.match}% match</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink3)' }}>{f.amt} · Deadline {f.deadline}</div>
                </div>
                <button
                  type="button"
                  className={`action-cta${queued ? ' queued' : ''}`}
                  disabled={queued}
                  onClick={() => onApply(f)}
                >
                  {queued ? 'Queued ✓' : 'Apply →'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="card">
          <div className="card-hd"><h3>Blended finance builder</h3></div>
          <div style={{ background: 'var(--surface)', borderRadius: 10, padding: 14, marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)', marginBottom: 8 }}>Structure a deal</div>
            <div style={{ fontSize: 11, color: 'var(--ink3)', lineHeight: 1.6 }}>
              Sketch of a blended-finance stack (grants, concessional debt, guarantees). This screen is a UI mock — it does not price a real deal.
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {TOOLS.map(t => (
              <button
                type="button"
                key={t.label}
                className="tool-tile"
                style={{ background: t.bg, color: t.col }}
                onClick={() => openBot(t.question)}
              >
                <div style={{ fontSize: 18, marginBottom: 4 }}>{t.icon}</div>
                <div style={{ fontSize: 11, fontWeight: 500, color: t.col }}>{t.label}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
