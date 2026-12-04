import React, { useState } from 'react';
import { useApiHealth } from './api';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import BottomBar from './components/BottomBar';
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
  const apiUp = useApiHealth();

  return (
    <div className="app">
      <Sidebar
        activePanel={activePanel}
        onNav={setActivePanel}
        role={role}
        onRoleChange={setRole}
      />
      <div className="main">
        <Topbar activePanel={activePanel} apiUp={apiUp} />
        <div className="content-area">
          {activePanel === 'overview'     && <Overview alertVisible={alertVisible} onDismissAlert={() => setAlertVisible(false)} />}
          {activePanel === 'flows'        && <FinanceFlows />}
          {activePanel === 'projects'     && <Projects />}
          {activePanel === 'brief'        && <Brief />}
          {activePanel === 'verification' && <Verification />}
          {activePanel === 'risk'         && <RiskMonitor />}
          {activePanel === 'impact'       && <ImpactTracker />}
          {activePanel === 'reporting'    && <Reporting role={role} />}
          {activePanel === 'compliance'   && <Compliance />}
          {activePanel === 'access'       && <FundingAccess />}
        </div>
        <BottomBar apiUp={apiUp} />
      </div>
    </div>
  );
}
