import {
  PROJECTS,
  DISB_EVENTS,
  RISK_FLAGS,
  VERIFS,
  COMPLIANCE_DONORS,
  FUND_OPPS,
  NDC_TARGETS,
  GOV_ACTIONS,
  DONORS,
} from './data.js';

function esc(value) {
  const s = value == null ? '' : String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** Trigger a browser <a download> of CSV rows (objects). Session-only; not a live IATI file. */
export function downloadCsv(filename, rows) {
  if (!rows || !rows.length) return;
  const keys = Object.keys(rows[0]);
  const lines = [
    keys.join(','),
    ...rows.map((row) => keys.map((k) => esc(row[k])).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'talanta-seed.csv';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Map an active panel id to seed rows for export. */
export function exportForPanel(panel) {
  switch (panel) {
    case 'flows':
      return { filename: 'talanta-disbursements.csv', rows: DISB_EVENTS };
    case 'projects':
      return { filename: 'talanta-projects.csv', rows: PROJECTS };
    case 'risk':
      return { filename: 'talanta-risks.csv', rows: RISK_FLAGS };
    case 'verification':
      return { filename: 'talanta-verifs.csv', rows: VERIFS };
    case 'compliance':
      return { filename: 'talanta-donors.csv', rows: COMPLIANCE_DONORS };
    case 'access':
      return { filename: 'talanta-opps.csv', rows: FUND_OPPS };
    case 'impact':
      return { filename: 'talanta-ndc.csv', rows: NDC_TARGETS };
    case 'reporting':
      return { filename: 'talanta-actions.csv', rows: GOV_ACTIONS };
    case 'overview':
      return { filename: 'talanta-projects.csv', rows: PROJECTS };
    case 'brief':
      return { filename: 'talanta-donors-mix.csv', rows: DONORS };
    default:
      return { filename: 'talanta-projects.csv', rows: PROJECTS };
  }
}
