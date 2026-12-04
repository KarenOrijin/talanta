import React from 'react';
import { NDC_TARGETS, IMPACT_SECTORS } from '../../data.js';
import { useApi } from '../../api';

const IMPACT_CARDS = [
  { icon: '🌱', val: '18.4Mt', lbl: 'CO₂ avoided' },
  { icon: '⚡', val: '2.8GW',  lbl: 'Clean capacity installed' },
  { icon: '👥', val: '6.2M',  lbl: 'Beneficiaries reached' },
  { icon: '💧', val: '1.4M',  lbl: 'Water access improved' },
  { icon: '🌳', val: '180K ha', lbl: 'Forest protected' },
  { icon: '♀',  val: '58%',   lbl: 'Female beneficiaries' },
];

export default function ImpactTracker({ openBot }) {
  const { data: targets } = useApi('/api/impact/ndc', NDC_TARGETS);
  const { data: sectors } = useApi('/api/impact/sectors', IMPACT_SECTORS);

  return (
    <div>
      <div className="page-header">
        <h1>Impact Tracker</h1>
        <p>Illustrative outcomes vs NDC-style targets — not a UNFCCC submission</p>
      </div>

      <div className="impact-grid">
        {IMPACT_CARDS.map(c => (
          <button
            type="button"
            key={c.lbl}
            className="impact-card click-row"
            onClick={() => openBot(`${c.lbl} in this seed is ${c.val}`)}
          >
            <div className="impact-icon">{c.icon}</div>
            <div className="impact-val">{c.val}</div>
            <div className="impact-lbl">{c.lbl}</div>
          </button>
        ))}
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <h3>NDC-style target progress</h3>
            <button
              type="button"
              className="card-action"
              onClick={() => openBot('Summarise NDC progress in this seed')}
            >
              Ask Brief
            </button>
          </div>
          {targets.map(t => (
            <button
              type="button"
              key={t.lbl}
              className="ndc-click click-row"
              onClick={() => openBot(`${t.lbl}: ${t.cur}${t.unit} of ${t.tgt}${t.unit} (${t.pct}% of seed NDC-style target)`)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--ink2)' }}>{t.lbl}</span>
                <span style={{ fontSize: 11, color: 'var(--ink4)' }}>{t.cur}{t.unit} / {t.tgt}{t.unit}</span>
              </div>
              <div style={{ height: 6, background: 'var(--surface2)', borderRadius: 3 }}>
                <div style={{
                  width: `${t.pct}%`, height: 6, borderRadius: 3,
                  background: t.pct >= 70 ? '#1D9E75' : t.pct >= 45 ? '#EF9F27' : '#E24B4A'
                }}></div>
              </div>
              <div style={{ fontSize: 10, color: 'var(--ink4)', marginTop: 3 }}>{t.pct}% of target</div>
            </button>
          ))}
        </div>

        <div className="card">
          <div className="card-hd"><h3>Impact by sector</h3></div>
          {sectors.map((s, i) => (
            <button
              type="button"
              key={s.n}
              className="click-row sector-click"
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: i < sectors.length - 1 ? '1px solid var(--border)' : 'none', width: '100%' }}
              onClick={() => openBot(`Impact from ${s.n} in the seed is ${s.co2} CO₂`)}
            >
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.col, flexShrink: 0 }}></div>
              <div style={{ flex: 1, fontSize: 12, color: 'var(--ink2)', textAlign: 'left' }}>{s.n}</div>
              <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--green)' }}>{s.co2} CO₂</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
