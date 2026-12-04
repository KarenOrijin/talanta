import React, { useEffect, useRef, useState } from 'react';
import { askBrief } from '../api.js';

export const BRIEF_CHIPS = [
  'Kenya geothermal risk',
  'Nigeria solar delay',
  'How many active projects',
  'GCF share',
];

export const BRIEF_PANEL_CHIPS = [
  ...BRIEF_CHIPS,
  'What is the Moon Bank donor commitment?',
];

export const MODE_BADGE = {
  extractive: 'badge-green',
  'openai+grounded': 'badge-blue',
  'tools+grounded': 'badge-blue',
  'local-seed': 'badge-gray',
};

export function useBriefThread() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [useLlm, setUseLlm] = useState(true);
  const [useTools, setUseTools] = useState(false);
  const llmRef = useRef(useLlm);
  const toolsRef = useRef(useTools);
  llmRef.current = useLlm;
  toolsRef.current = useTools;

  async function ask(question) {
    const q = (question ?? input).trim();
    if (q.length < 3) return;
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);
    try {
      const result = await askBrief(q, {
        use_llm: llmRef.current,
        use_tools: toolsRef.current,
      });
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: result.answer || 'No extractive match in this seed.',
          mode: result.mode || 'extractive',
          citation_ids: result.citation_ids || [],
          refused: !!result.refused,
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: 'Brief could not answer that from the seed corpus.',
          mode: 'local-seed',
          citation_ids: [],
          refused: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return {
    messages, input, setInput, loading, ask,
    useLlm, setUseLlm, useTools, setUseTools,
  };
}

export default function BriefChat({
  messages,
  input,
  onInputChange,
  onSubmit,
  onChip,
  loading,
  chips = BRIEF_CHIPS,
  compact = false,
  extraComposer = null,
  emptyCopy,
  askLabel = 'Ask',
}) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit();
    }
  }

  const empty = messages.length === 0 && !loading;

  return (
    <div className={`brief-chat${compact ? ' compact' : ''}`}>
      {empty && (
        <div className="brief-empty">
          {emptyCopy ||
            'Ask about this seed portfolio. Answers are extractive from seed rows — not a live GCF, IATI, or Sentinel feed.'}
        </div>
      )}

      <div className="brief-thread">
        {messages.map((m, i) => (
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
        {loading && (
          <div className="brief-bubble bot">
            <span className="spinner" /> Retrieving from seed…
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="filter-bar" style={{ marginTop: 12, marginBottom: 12 }}>
        {chips.map((chip) => (
          <button
            key={chip}
            type="button"
            className="filter-chip"
            onClick={() => onChip(chip)}
            disabled={loading}
          >
            {chip}
          </button>
        ))}
      </div>

      <textarea
        className="brief-input"
        value={input}
        onChange={(e) => onInputChange(e.target.value)}
        onKeyDown={handleKey}
        placeholder="Ask about a seed project, risk flag, or donor share…"
        rows={compact ? 2 : 3}
      />
      <div className="brief-composer">
        {extraComposer}
        <button
          type="button"
          className="action-cta"
          onClick={onSubmit}
          disabled={loading || input.trim().length < 3}
        >
          {askLabel}
        </button>
      </div>
    </div>
  );
}
