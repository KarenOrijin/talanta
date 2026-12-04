// Offline extractive path over the dashboard seed. Not a live LLM and not a donor API.
import {
  PROJECTS,
  RISK_FLAGS,
  VERIFS,
  DONORS,
  DISB_EVENTS,
  FUND_OPPS,
  NDC_TARGETS,
  COMPLIANCE_DONORS,
} from './data.js';

const STOP = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'of', 'in', 'on', 'for',
  'to', 'and', 'or', 'what', 'who', 'which', 'how', 'many', 'much', 'does', 'do',
  'did', 'with', 'from', 'that', 'this', 'about', 'into', 'by', 'at', 'as', 'it', 'its',
]);

const REFUSAL =
  'I cannot answer from this portfolio seed. That donor, project, or figure is not in the retrieved documents.';

const NAME_RE = /\b[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)+\b/g;

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter((t) => !STOP.has(t) && t.length > 1) || [];
}

function buildDocs() {
  const docs = [];
  const ids = PROJECTS.map((p) => p.id).join(', ');
  const titles = PROJECTS.map((p) => p.title).join(', ');
  docs.push({
    id: 'portfolio:summary',
    title: 'Seed portfolio summary',
    text:
      `The seed portfolio has ${PROJECTS.length} projects ` +
      `(${PROJECTS.length} active projects in the seed). ` +
      `Project ids: ${ids}. Titles: ${titles}.`,
  });
  for (const p of PROJECTS) {
    docs.push({
      id: `project:${p.id}`,
      title: p.title,
      text:
        `Project ${p.id} ${p.title} in ${p.country}. Donor ${p.donor}. ` +
        `Sector ${p.sector}. Amount ${p.amt}. Progress ${p.prog}%. Status ${p.status}.`,
    });
  }
  for (const flag of RISK_FLAGS) {
    const pid = String(flag.proj || '').split('—')[0].trim();
    docs.push({
      id: `risk:${pid}`,
      title: `Risk flag ${flag.proj}`,
      text: `${flag.sev} risk on ${flag.proj}: ${flag.issue}. Suggested action: ${flag.action}.`,
    });
  }
  VERIFS.forEach((v, i) => {
    docs.push({
      id: `verif:${i}`,
      title: v.title,
      text: `Verification ${v.type} score ${v.score}: ${v.title}. ${v.meta}.`,
    });
  });
  for (const d of DONORS) {
    docs.push({
      id: `donor:${d.abbr}`,
      title: d.n,
      text:
        `Donor ${d.n} (${d.abbr}) seed share ${d.pct}% (v=${d.v} in the same units as the dashboard seed). ` +
        'Illustrative seed mix, not a live commitment feed.',
    });
  }
  for (const event of DISB_EVENTS) {
    docs.push({
      id: `disb:${event.id}`,
      title: `Disbursement ${event.proj}`,
      text: `Disbursement ${event.amt} on ${event.date} for ${event.proj} (${event.id}).`,
    });
  }
  NDC_TARGETS.forEach((ndc, i) => {
    docs.push({
      id: `ndc:${i}`,
      title: `NDC-style target ${ndc.lbl}`,
      text:
        `NDC-style seed target ${ndc.lbl}: current ${ndc.cur}${ndc.unit} ` +
        `of ${ndc.tgt}${ndc.unit} (${ndc.pct}% of target). Not a UNFCCC feed.`,
    });
  });
  FUND_OPPS.forEach((opp, i) => {
    docs.push({
      id: `fund:${i}`,
      title: opp.name,
      text:
        `Funding opportunity ${opp.name}: ${opp.amt}, ` +
        `deadline ${opp.deadline}, illustrative match ${opp.match}. ` +
        `Seed facility list, not a live donor API.`,
    });
  });
  for (const d of COMPLIANCE_DONORS) {
    docs.push({
      id: `compliance:${d.name}`,
      title: d.name,
      text:
        `Reporting completeness for donor ${d.name} in the seed is ${d.pct}%. ` +
        `Not a live IATI Registry pull.`,
    });
  }
  return docs;
}

function scoreDoc(qTokens, doc) {
  const blob = `${doc.id} ${doc.title} ${doc.text}`.toLowerCase();
  const titleBlob = `${doc.id} ${doc.title}`.toLowerCase();
  const docTokens = tokenize(blob);
  let score = 0;
  for (const t of qTokens) {
    if (titleBlob.includes(t)) score += 3;
    else if (blob.includes(t)) score += 2;
    else if (t.length >= 4 && docTokens.some((d) => d.includes(t) || t.includes(d))) score += 1;
  }
  return score;
}

export function retrieve(question, k = 4) {
  const qTokens = tokenize(question);
  const scored = [];
  for (const doc of buildDocs()) {
    const score = qTokens.length ? scoreDoc(qTokens, doc) : 0;
    if (score > 0) scored.push({ ...doc, score });
  }
  scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return scored.slice(0, k);
}

function shouldRefuse(question, chunks) {
  if (!chunks.length) return true;
  const corpus = buildDocs().map((d) => `${d.id} ${d.title} ${d.text}`).join(' ').toLowerCase();
  const names = String(question || '').match(NAME_RE) || [];
  for (const name of names) {
    const first = name.split(' ')[0].toLowerCase();
    if (['what', 'which', 'how', 'who', 'where', 'when'].includes(first)) continue;
    if (!corpus.includes(name.toLowerCase())) return true;
  }
  return false;
}

export function askLocal(question) {
  const chunks = retrieve(question, 4);
  if (shouldRefuse(question, chunks)) {
    return { answer: REFUSAL, citation_ids: [], refused: true, chunks, mode: 'local-seed' };
  }
  let answer = chunks.slice(0, 3).map((c) => c.text.trim()).join(' ');
  if (answer.length > 720) answer = `${answer.slice(0, 717)}...`;
  return {
    answer,
    citation_ids: chunks.map((c) => c.id),
    refused: false,
    chunks,
    mode: 'local-seed',
  };
}
