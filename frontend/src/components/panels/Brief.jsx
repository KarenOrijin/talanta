import React from 'react';
import BriefChat, { BRIEF_PANEL_CHIPS, useBriefThread } from '../BriefChat.jsx';

export default function Brief() {
  const {
    messages, input, setInput, loading, ask,
    useLlm, setUseLlm, useTools, setUseTools,
  } = useBriefThread();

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
        <BriefChat
          messages={messages}
          input={input}
          onInputChange={setInput}
          onSubmit={() => ask(input)}
          onChip={ask}
          loading={loading}
          chips={BRIEF_PANEL_CHIPS}
          askLabel="Extract / Ask"
          emptyCopy="Answers come only from the 10 seed projects, risk flags, verification rows, donors, and disbursements. Retrieval + extractive answers always work. OpenAI is optional when a key is configured on the API. There are no live donor, IATI, GCF, or satellite APIs. Invented donors (try Moon Bank) are refused."
          extraComposer={(
            <>
              <label className="brief-check">
                <input type="checkbox" checked={useLlm} onChange={(e) => setUseLlm(e.target.checked)} />
                OpenAI if configured
              </label>
              <label className="brief-check">
                <input type="checkbox" checked={useTools} onChange={(e) => setUseTools(e.target.checked)} />
                Tools
              </label>
            </>
          )}
        />
      </div>
    </div>
  );
}
