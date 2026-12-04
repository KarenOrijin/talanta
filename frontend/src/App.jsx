import React, { useEffect, useState } from 'react';
import { useApiHealth } from './api';
import { downloadCsv, exportForPanel } from './csv.js';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import BottomBar from './components/BottomBar';
import BotDock from './components/BotDock';
import Overview from './components/panels/Overview';
import FinanceFlows from './components/panels/FinanceFlows';
import Projects from './components/panels/Projects';
import Verification from './components/panels/Verification';
import RiskMonitor from './components/panels/RiskMonitor';
import ImpactTracker from './components/panels/ImpactTracker';
import Reporting from './components/panels/Reporting';
import Compliance from './components/panels/Compliance';
import FundingAccess from './components/panels/FundingAccess';
import Brief from './components/panels/Brief';

export default function App() {
  const [activePanel, setActivePanel] = useState('overview');
  const [role, setRole] = useState('gov');
  const [alertVisible, setAlertVisible] = useState(true);
  const [projectFilter, setProjectFilter] = useState('all');
  const [projectCountry, setProjectCountry] = useState('');
  const [botOpen, setBotOpen] = useState(false);
  const [botAutoQuestion, setBotAutoQuestion] = useState('');
  const [botNonce, setBotNonce] = useState(0);
  const [toast, setToast] = useState(null);
  const [queuedActions, setQueuedActions] = useState({});
  const apiUp = useApiHealth();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  function onNav(id) {
    setActivePanel(id);
  }

  function openBot(question) {
    setBotOpen(true);
    setBotAutoQuestion(question || '');
    setBotNonce((n) => n + 1);
  }

  function showToast(text) {
    setToast({ text, at: Date.now() });
  }

  function queueAction(key, label) {
    setQueuedActions((prev) => ({ ...prev, [key]: 'queued' }));
    return label;
  }

  function exportCurrent() {
    const { filename, rows } = exportForPanel(activePanel);
    downloadCsv(filename, rows);
    showToast('Downloaded seed CSV — not a live IATI file.');
  }

  function applySearchHit(hit) {
    onNav(hit.panel);
    if (hit.filter) setProjectFilter(hit.filter);
    if (hit.country) setProjectCountry(hit.country);
    if (hit.question) openBot(hit.question);
  }

  const panelProps = { openBot, onNav, showToast, queueAction, queuedActions };

  return (
    <div className="app">
      <Sidebar
        activePanel={activePanel}
        onNav={onNav}
        role={role}
        onRoleChange={setRole}
      />
      <div className="main">
        <Topbar
          activePanel={activePanel}
          apiUp={apiUp}
          role={role}
          onRoleChange={setRole}
          onNav={onNav}
          openBot={openBot}
          onExport={exportCurrent}
          onSearchHit={applySearchHit}
        />
        <div className="content-area">
          {activePanel === 'overview' && (
            <Overview
              alertVisible={alertVisible}
              onDismissAlert={() => setAlertVisible(false)}
              onNav={onNav}
              openBot={openBot}
              setProjectCountry={setProjectCountry}
              setProjectFilter={setProjectFilter}
            />
          )}
          {activePanel === 'flows' && <FinanceFlows {...panelProps} />}
          {activePanel === 'projects' && (
            <Projects
              filter={projectFilter}
              country={projectCountry}
              onFilter={setProjectFilter}
              onCountry={setProjectCountry}
              openBot={openBot}
              onNav={onNav}
            />
          )}
          {activePanel === 'brief' && <Brief />}
          {activePanel === 'verification' && <Verification {...panelProps} />}
          {activePanel === 'risk' && <RiskMonitor {...panelProps} />}
          {activePanel === 'impact' && <ImpactTracker openBot={openBot} />}
          {activePanel === 'reporting' && <Reporting role={role} {...panelProps} />}
          {activePanel === 'compliance' && <Compliance {...panelProps} />}
          {activePanel === 'access' && <FundingAccess {...panelProps} />}
        </div>
        <BottomBar apiUp={apiUp} />
      </div>

      <BotDock
        open={botOpen}
        onClose={() => setBotOpen(false)}
        onOpen={() => setBotOpen(true)}
        autoQuestion={botAutoQuestion}
        autoNonce={botNonce}
        currentPanel={activePanel}
      />

      {toast && (
        <div className="toast" role="status">{toast.text}</div>
      )}
    </div>
  );
}
