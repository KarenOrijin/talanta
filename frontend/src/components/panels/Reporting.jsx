import React from 'react';
import { GOV_ACTIONS, ROLE_LABELS } from '../../data.js';

const STANDARDS = [
  { icon: '📋', title: 'IATI Standard',           desc: 'Intended XML export shape for IATI',         badge: 'badge-amber', label: 'Designed', bg: 'var(--blue-light)' },
  { icon: '🌱', title: 'GCF Performance Framework', desc: 'Mapped result-area fields — not a live GCF API', badge: 'badge-amber', label: 'Designed', bg: 'var(--green-light)' },
  { icon: '📊', title: 'OECD-DAC CRS',             desc: 'Rio markers + climate tagging sketch',       badge: 'badge-amber', label: 'Designed', bg: 'var(--amber-light)' },
  { icon: '📰', title: 'CSRD / ISSB',              desc: 'ESG disclosure surface for EU buyers',       badge: 'badge-amber', label: 'Designed', bg: 'var(--blue-light)' },
];

export default function Reporting({ role, openBot, showToast, queueAction, queuedActions = {} }) {
  function onAct(a) {
    queueAction(a.title, 'act');
    showToast('Queued in this browser session — not sent to a live registry.');
    openBot(a.title);
  }

  return (
    <div>
      <div className="page-header">
        <h1>Reports & IATI Publishing</h1>
        <p>Intended export shape for IATI, GCF, and OECD-DAC — not live integrations</p>
      </div>

      <div className="kpi-row">
        <div className="kpi">
          <div className="kpi-label">Export surfaces</div>
          <div className="kpi-val">4</div>
          <div className="kpi-sub">designed, not connected</div>
        </div>
        <div className="kpi warn">
          <div className="kpi-label">Third-party APIs</div>
          <div className="kpi-val">0</div>
          <div className="kpi-sub warn">no IATI Registry push</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Seed actions</div>
          <div className="kpi-val">{GOV_ACTIONS.length}</div>
          <div className="kpi-sub">demo queue</div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <h3>Pending actions</h3>
            <span className="card-hd-sub">— {ROLE_LABELS[role] || 'Government'} view</span>
          </div>
          {GOV_ACTIONS.map((a, i) => {
            const queued = queuedActions[a.title] === 'queued';
            return (
              <div key={i} className="action-row">
                <div className="action-icon" style={{ background: a.bg, color: a.col }}>{a.icon}</div>
                <div className="action-text">
                  <div className="action-title">{a.title}</div>
                  <div className="action-hint">{a.hint}</div>
                </div>
                <button
                  type="button"
                  className={`action-cta${queued ? ' queued' : ''}`}
                  disabled={queued}
                  onClick={() => onAct(a)}
                >
                  {queued ? 'Queued ✓' : 'Act →'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="card">
          <div className="card-hd"><h3>Report standards supported</h3></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {STANDARDS.map(s => (
              <button
                type="button"
                key={s.title}
                className="click-row"
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, background: 'var(--surface)', borderRadius: 8, width: '100%' }}
                onClick={() => openBot(s.title)}
              >
                <div style={{ width: 28, height: 28, background: s.bg, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>{s.icon}</div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: 12, fontWeight: 500 }}>{s.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink4)' }}>{s.desc}</div>
                </div>
                <span className={`badge ${s.badge}`} style={{ marginLeft: 'auto' }}>{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
