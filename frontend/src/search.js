import {
  PROJECTS,
  DONORS,
  COUNTRIES,
  RISK_FLAGS,
  FUND_OPPS,
  VERIFS,
} from './data.js';

function hay(...parts) {
  return parts.filter(Boolean).join(' ').toLowerCase();
}

function matches(text, q) {
  const h = hay(text);
  if (h.includes(q)) return true;
  const parts = q.split(/\s+/).filter(Boolean);
  return parts.length > 0 && parts.every((p) => h.includes(p));
}

function score(text, q) {
  const h = hay(text);
  if (h === q) return 100;
  if (h.startsWith(q)) return 80;
  if (h.includes(q)) return 50 + Math.max(0, 20 - h.indexOf(q));
  const parts = q.split(/\s+/).filter(Boolean);
  return parts.reduce((s, p) => s + (h.includes(p) ? 10 : 0), 0);
}

/**
 * Search seed records. Case-insensitive. Max 8 hits.
 * @returns {Array<{kind:string,id:string,title:string,subtitle:string,panel:string,question:string,filter?:string,country?:string}>}
 */
export function searchSeed(q) {
  const query = (q || '').trim().toLowerCase();
  if (!query) return [];

  const hits = [];

  for (const p of PROJECTS) {
    const text = hay(p.id, p.title, p.country, p.donor, p.sector);
    if (!matches(text, query)) continue;
    hits.push({
      kind: 'project',
      id: p.id,
      title: p.title,
      subtitle: `${p.country} · ${p.donor} · ${p.sector}`,
      panel: 'projects',
      question: `Tell me about project ${p.id} ${p.title}`,
      filter: p.sector,
      country: p.country,
      _score: score(text, query) + 8,
    });
  }

  for (const d of DONORS) {
    const text = hay(d.n, d.abbr);
    if (!matches(text, query)) continue;
    hits.push({
      kind: 'donor',
      id: d.abbr,
      title: d.n,
      subtitle: `${d.abbr} · ${d.pct}% of seed mix · $${d.v}M`,
      panel: 'flows',
      question: `What is ${d.n} (${d.abbr}) in this seed portfolio?`,
      _score: score(text, query) + 4,
    });
  }

  for (const c of COUNTRIES) {
    const text = hay(c.name);
    if (!matches(text, query)) continue;
    hits.push({
      kind: 'country',
      id: c.name,
      title: c.name,
      subtitle: `Seed recipient · ${c.amt}`,
      panel: 'projects',
      question: `What seed projects are in ${c.name}?`,
      country: c.name,
      _score: score(text, query) + 6,
    });
  }

  for (const r of RISK_FLAGS) {
    const text = hay(r.proj, r.issue, r.sev, r.action);
    if (!matches(text, query)) continue;
    hits.push({
      kind: 'risk',
      id: r.proj,
      title: r.proj,
      subtitle: `${r.sev} · ${r.issue}`,
      panel: 'risk',
      question: `${r.action} this risk: ${r.issue}`,
      _score: score(text, query) + 5,
    });
  }

  for (const f of FUND_OPPS) {
    const text = hay(f.name, f.amt);
    if (!matches(text, query)) continue;
    hits.push({
      kind: 'funding',
      id: f.name,
      title: f.name,
      subtitle: `${f.amt} · deadline ${f.deadline} · ${f.match}% match`,
      panel: 'access',
      question: `Draft a seed application note for ${f.name}`,
      _score: score(text, query) + 3,
    });
  }

  for (const v of VERIFS) {
    const text = hay(v.title, v.type, v.meta);
    if (!matches(text, query)) continue;
    hits.push({
      kind: 'verification',
      id: v.title,
      title: v.title,
      subtitle: `${v.type} · ${v.score}`,
      panel: 'verification',
      question: v.title,
      _score: score(text, query) + 2,
    });
  }

  hits.sort((a, b) => b._score - a._score);
  return hits.slice(0, 8).map(({ _score, ...rest }) => rest);
}
