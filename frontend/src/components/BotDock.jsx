import React, { useEffect, useRef } from 'react';
import BriefChat, { BRIEF_CHIPS, useBriefThread } from './BriefChat.jsx';

const handledNonces = new Set();

export default function BotDock({
  open,
  onClose,
  onOpen,
  autoQuestion,
  autoNonce,
}) {
  const { messages, input, setInput, loading, ask } = useBriefThread();
  const askRef = useRef(ask);
  askRef.current = ask;

  useEffect(() => {
    if (!autoNonce || !autoQuestion) return;
    if (handledNonces.has(autoNonce)) return;
    handledNonces.add(autoNonce);
    askRef.current(autoQuestion);
  }, [autoNonce, autoQuestion]);

  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      {open && (
        <div
          className="bot-overlay"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {open && (
        <aside className="bot-dock" role="dialog" aria-label="Talanta Brief">
          <div className="bot-dock-hd">
            <div>
              <div className="bot-dock-title">Talanta Brief</div>
              <div className="bot-dock-sub">Answers from this seed portfolio</div>
            </div>
            <button type="button" className="bot-dock-close" onClick={onClose} aria-label="Close Brief">
              ×
            </button>
          </div>
          <div className="bot-dock-body">
            <BriefChat
              compact
              messages={messages}
              input={input}
              onInputChange={setInput}
              onSubmit={() => ask(input)}
              onChip={ask}
              loading={loading}
              chips={BRIEF_CHIPS}
              askLabel="Ask"
              emptyCopy="Answers from this seed portfolio. Not a live GCF, IATI, or Sentinel feed."
            />
          </div>
        </aside>
      )}

      {!open && (
        <button type="button" className="bot-fab" onClick={onOpen} aria-label="Open Brief">
          Brief
        </button>
      )}
    </>
  );
}
