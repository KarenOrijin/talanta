import React from 'react';
import { COMPLIANCE_DONORS } from '../../data.js';
import { useApi } from '../../api';
import { downloadCsv } from '../../csv.js';

function compColor(pct) { return pct >= 90 ? '#1D9E75' : pct >= 75 ? '#EF9F27' : '#E24B4A'; }
function compBadge(pct) { return pct >= 90 ? 'badge-green' : pct >= 75 ? 'badge-amber' : 'badge-red'; }
function compLabel(pct) { return pct >= 90 ? 'Compliant' : pct >= 75 ? 'Partial' : 'Non-compliant'; }

export default function Compliance({ openBot, showToast }) {
  const { data: donors } = useApi('/api/compliance/donors', COMPLIANCE_DONORS);

  function exportScores() {
    downloadCsv('talanta-donors.csv', donors);
    showToast('Downloaded seed CSV — not a live IATI file.');
  }

  return (
    <div>
      <div className="page-header">
        <h1>Compliance</h1>
        <p>Seed reporting-completeness scores by donor — not synced to the IATI Registry</p>
      </div>

      <div className="kpi-row">
        <div className="kpi">
          <div className="kpi-label">Overall completeness</div>
          <div className="kpi-val">87%</div>
          <div className="kpi-sub">illustrative</div>
        </div>
        <div className="kpi warn">
          <div className="kpi-label">Donors in seed</div>
          <div className="kpi-val">{donors.length}</div>
          <div className="kpi-sub warn">not a live org list</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Avg. report latency</div>
          <div className="kpi-val">12d</div>
          <div className="kpi-sub">modelled</div>
        </div>
      </div>

      <div className="card g-full">
        <div className="card-hd">
          <h3>Reporting completeness by donor</h3>
          <button type="button" className="card-action" onClick={exportScores}>Seed scores</button>
        </div>
        {donors.map(d => (
          <button
            type="button"
            key={d.name}
            className="comp-row click-row"
            onClick={() => openBot(`Reporting completeness for ${d.name} in the seed`)}
          >
            <div className="comp-name">{d.name}</div>
            <div className="comp-track">
              <div className="comp-fill" style={{ width: `${d.pct}%`, background: compColor(d.pct) }}></div>
            </div>
            <div className="comp-val">{d.pct}%</div>
            <span className={`badge ${compBadge(d.pct)}`}>{compLabel(d.pct)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
