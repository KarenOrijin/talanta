import React, { useState } from 'react';
import { askBrief } from '../../api';

const CHIPS = [
  'Kenya geothermal risk',
  'Nigeria solar delay',
  'How many active projects',
  'GCF share',
  'What is the Moon Bank donor commitment?',
];

const MODE_BADGE = {
  extractive: 'badge-green',
  'openai+grounded': 'badge-blue',
  'tools+grounded': 'badge-blue',
  'local-seed': 'badge-gray',
};

export default function Brief() {
  const [question, setQuestion] = useState('');
  const [useLlm, setUseLlm] = useState(true);
  const [useTools, setUseTools] = useState(false);
  const [pending, setPending] = useState(false);
  const [thread, setThread] = useState([]);

  async function submit(q) {
    const text = (q ?? question).trim();
    if (text.length < 3 || pending) return;
    setQuestion('');
    setThread((t) => [...t, { role: 'user', text }]);
    setPending(true);
    try {
      const result = await askBrief(text, { use_llm: useLlm, use_tools: useTools });
      setThread((t) => [
        ...t,
        {
          role: 'bot',
          text: result.answer,
          mode: result.mode || 'extractive',
          citation_ids: result.citation_ids || [],
          refused: !!result.refused,
        },
      ]);
    } catch {
      setThread((t) => [
        ...t,
        {
          role: 'bot',
          text: 'Brief could not answer that from the seed corpus.',
          mode: 'local-seed',
          citation_ids: [],
          refused: true,
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Brief</h1>
        <p>Grounded questions about this seed portfolio — not a live donor or satellite feed</p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-hd">
          <h3>Ask this portfolio</h3>
          <span className="card-hd-sub">10 seed projects</span>
        </div>

        {thread.length === 0 && (
          <div className="brief-empty">
            Answers come only from the 10 seed projects, risk flags, verification rows, donors, and disbursements.
            Retrieval + extractive answers always work. OpenAI is optional when a key is configured on the API.
            There are no live donor, IATI, GCF, or satellite APIs. Invented donors (try Moon Bank) are refused.
          </div>
        )}

        <div className="brief-thread">
          {thread.map((m, i) => (
            <div
              key={i}
              className={`brief-bubble ${m.role}${m.refused ? ' refused' : ''}`}
            >
              <div>{m.text}</div>
              {m.role === 'bot' && (
                <div className="brief-meta">
                  <span className={`badge ${MODE_BADGE[m.mode] || 'badge-gray'}`}>{m.mode}</span>
                  {(m.citation_ids || []).map((id) => (
                    <span key={id} className="brief-cite">{id}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
          {pending && (
            <div className="brief-bubble bot">
              <span className="spinner" /> Retrieving from seed…
            </div>
          )}
        </div>

        <div className="filter-bar" style={{ marginTop: 12, marginBottom: 12 }}>
          {CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              className="filter-chip"
              onClick={() => submit(chip)}
              disabled={pending}
            >
              {chip}
            </button>
          ))}
        </div>

        <textarea
          className="brief-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask about a seed project, risk flag, or donor share…"
          rows={3}
        />
        <div className="brief-composer">
          <label className="brief-check">
            <input type="checkbox" checked={useLlm} onChange={(e) => setUseLlm(e.target.checked)} />
            OpenAI if configured
          </label>
          <label className="brief-check">
            <input type="checkbox" checked={useTools} onChange={(e) => setUseTools(e.target.checked)} />
            Tools
          </label>
          <button
            type="button"
            className="action-cta"
            onClick={() => submit()}
            disabled={pending || question.trim().length < 3}
          >
            Extract / Ask
          </button>
        </div>
      </div>
    </div>
  );
}
