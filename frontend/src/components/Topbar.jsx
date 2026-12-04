import React, { useEffect, useRef, useState } from 'react';
import { PANEL_TITLES, ROLE_LABELS, RISK_FLAGS } from '../data.js';
import { searchSeed } from '../search.js';

export default function Topbar({
  activePanel,
  apiUp,
  role,
  onRoleChange,
  onNav,
  openBot,
  onExport,
  onSearchHit,
}) {
  const full = PANEL_TITLES[activePanel] || 'Overview / Dashboard';
  const parts = full.split(' / ');
  const title = parts[0];
  const sub = parts[1];

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const wrapRef = useRef(null);

  const hits = query.trim() ? searchSeed(query) : [];
  const showSearch = searchOpen && hits.length > 0;

  useEffect(() => {
    function onDoc(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setSearchOpen(false);
        setBellOpen(false);
        setAvatarOpen(false);
      }
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  function selectHit(hit) {
    onSearchHit(hit);
    setQuery('');
    setSearchOpen(false);
  }

  function onSearchKey(e) {
    if (e.key === 'Escape') {
      setSearchOpen(false);
      return;
    }
    if (e.key === 'Enter' && hits.length === 1) {
      e.preventDefault();
      selectHit(hits[0]);
    }
  }

  return (
    <div className="topbar" ref={wrapRef}>
      <div className="topbar-title">
        {title}{sub && <span> / {sub}</span>}
      </div>
      <div className="search-wrap">
        <div className="search-box">
          <span style={{ color: 'var(--ink4)', fontSize: 13 }}>⌕</span>
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
              setBellOpen(false);
              setAvatarOpen(false);
            }}
            onFocus={() => { if (query.trim()) setSearchOpen(true); }}
            onKeyDown={onSearchKey}
            placeholder="Search projects, donors, countries…"
            aria-label="Search seed portfolio"
          />
        </div>
        {showSearch && (
          <div className="search-drop" role="listbox">
            {hits.map((h) => (
              <button
                type="button"
                key={`${h.kind}-${h.id}`}
                className="search-hit"
                onClick={() => selectHit(h)}
              >
                <span className="search-hit-kind">{h.kind}</span>
                <span className="search-hit-title">{h.title}</span>
                <span className="search-hit-sub">{h.subtitle}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="topbar-actions">
        <div className="status-pill" style={apiUp ? undefined : { background: 'var(--amber-light)', color: '#8A5700' }}>
          <div className="status-dot" style={apiUp ? undefined : { background: 'var(--amber)', animation: 'none' }}></div>
          {apiUp ? 'API connected' : 'Seed data'}
        </div>
        <div className="tb-menu">
          <button
            type="button"
            className="tb-btn tb-notif"
            title="Alerts"
            onClick={() => { setBellOpen((v) => !v); setAvatarOpen(false); setSearchOpen(false); }}
          >
            🔔
          </button>
          {bellOpen && (
            <div className="popover" role="menu">
              <div className="popover-hd">Seed risk flags</div>
              {RISK_FLAGS.map((r) => (
                <button
                  type="button"
                  key={r.proj}
                  className="popover-item"
                  onClick={() => {
                    setBellOpen(false);
                    onNav('risk');
                    openBot(`${r.action} this risk: ${r.issue}`);
                  }}
                >
                  <span className={`badge ${r.sevC}`}>{r.sev}</span>
                  <span className="popover-item-text">{r.proj}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="tb-btn" title="Export" onClick={onExport}>
          ↓
        </button>
        <div className="tb-menu">
          <button
            type="button"
            className="avatar"
            title="Session role"
            onClick={() => { setAvatarOpen((v) => !v); setBellOpen(false); setSearchOpen(false); }}
          >
            SA
          </button>
          {avatarOpen && (
            <div className="popover" role="menu">
              <div className="popover-hd">Seed demo · viewing as {ROLE_LABELS[role]}</div>
              <p className="popover-note">
                Session-only view. Switching role does not log in to a live donor system.
              </p>
              {Object.entries(ROLE_LABELS).map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  className={`popover-item${id === role ? ' on' : ''}`}
                  onClick={() => onRoleChange(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
