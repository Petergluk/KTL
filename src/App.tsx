import { useState, useEffect } from 'react';
import { AnalystReport, KtlSettings, ScreenId, SessionState, TurnEntry } from './types/ktl';
import { summarizeAct1 } from './utils/ktlLogic';
import { DEMO_PRESETS } from './utils/presets';
import { DEFAULT_KTL_SETTINGS } from './utils/defaultSettings';
import { TopNav } from './components/TopNav';
import { IntakeScreen } from './components/IntakeScreen';
import { ConstellationActScreen } from './components/ConstellationActScreen';
import { FinalReportScreen } from './components/FinalReportScreen';
import { SettingsModal } from './components/SettingsModal';

function getInitialState(): SessionState {
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';

  return {
    screen: autostart ? 'act1' : 'intake',
    clientContext: autostart ? DEMO_PRESETS[0].clientContext : '',
    act1Turns: [],
    act1Summary: '',
    act1Round: 1,
    act1Finished: false,
    act2Turns: [],
    act2Round: 1,
    act2Finished: false,
    report: null,
  };
}

function getInitialTheme(): 'warm-light' | 'indigo-dark' {
  const params = new URLSearchParams(window.location.search);
  if (params.get('theme') === 'dark') return 'indigo-dark';
  try {
    const saved = window.localStorage.getItem('ktl_theme');
    if (saved === 'indigo-dark' || saved === 'warm-light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'warm-light';
}

function getInitialSettings(): KtlSettings {
  try {
    const raw = window.localStorage.getItem('ktl_settings_v2');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<KtlSettings>;
      return {
        models: {
          ...DEFAULT_KTL_SETTINGS.models,
          ...(parsed.models || {}),
        },
        prompts: {
          ...DEFAULT_KTL_SETTINGS.prompts,
          ...(parsed.prompts || {}),
        },
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_KTL_SETTINGS;
}

export default function App() {
  const [state, setState] = useState<SessionState>(getInitialState);
  const [theme, setTheme] = useState<'warm-light' | 'indigo-dark'>(getInitialTheme);
  const [settings, setSettings] = useState<KtlSettings>(getInitialSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'indigo-dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('ktl_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleSaveSettings = (next: KtlSettings) => {
    setSettings(next);
    try {
      window.localStorage.setItem('ktl_settings_v2', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'warm-light' ? 'indigo-dark' : 'warm-light'));
  };

  const handleSelectScreen = (screen: ScreenId) => {
    setState((prev) => ({ ...prev, screen }));
  };

  const handleResetSession = () => {
    setState({
      screen: 'intake',
      clientContext: '',
      act1Turns: [],
      act1Summary: '',
      act1Round: 1,
      act1Finished: false,
      act2Turns: [],
      act2Round: 1,
      act2Finished: false,
      report: null,
    });
  };

  const handleStartAct1 = () => {
    setState((prev) => ({
      ...prev,
      screen: 'act1',
      act1Turns: [],
      act1Summary: '',
      act1Round: 1,
      act1Finished: false,
      act2Turns: [],
      act2Round: 1,
      act2Finished: false,
      report: null,
    }));
  };

  const handleAddAct1Turn = (
    turn: TurnEntry,
    nextRound: number,
    markFinished: boolean
  ) => {
    setState((prev) => {
      const updatedTurns = [...prev.act1Turns, turn];
      const finished = prev.act1Finished || markFinished;
      return {
        ...prev,
        act1Turns: updatedTurns,
        act1Round: nextRound,
        act1Finished: finished,
        act1Summary: finished ? summarizeAct1(updatedTurns) : prev.act1Summary,
      };
    });
  };

  const handleProceedToAct2 = () => {
    setState((prev) => ({
      ...prev,
      act1Finished: true,
      act1Summary: summarizeAct1(prev.act1Turns),
      screen: 'act2',
    }));
  };

  const handleAddAct2Turn = (
    turn: TurnEntry,
    nextRound: number,
    markFinished: boolean
  ) => {
    setState((prev) => ({
      ...prev,
      act2Turns: [...prev.act2Turns, turn],
      act2Round: nextRound,
      act2Finished: prev.act2Finished || markFinished,
    }));
  };

  const handleProceedToReport = () => {
    setState((prev) => ({
      ...prev,
      act2Finished: true,
      screen: 'report',
    }));
  };

  const handleUpdateReport = (report: AnalystReport) => {
    setState((prev) => ({
      ...prev,
      report,
    }));
  };

  const canAccessAct1 = state.clientContext.trim().length >= 15;
  const canAccessAct2 = state.act1Turns.length >= 2 || state.act1Finished;
  const canAccessReport = state.act2Turns.length >= 2 || state.act2Finished;

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-[#FAF6EE] dark:bg-[#131620] text-[#231D19] dark:text-slate-100 transition-colors"
    >
      <TopNav
        currentScreen={state.screen}
        canAccessAct1={canAccessAct1}
        canAccessAct2={canAccessAct2}
        canAccessReport={canAccessReport}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onSelectScreen={handleSelectScreen}
        onResetSession={handleResetSession}
      />

      <div className="flex-1">
        {state.screen === 'intake' && (
          <IntakeScreen
            clientContext={state.clientContext}
            settings={settings}
            onChangeContext={(clientContext) =>
              setState((prev) => ({ ...prev, clientContext }))
            }
            onStartAct1={handleStartAct1}
          />
        )}

        {state.screen === 'act1' && (
          <ConstellationActScreen
            act={1}
            clientContext={state.clientContext}
            turns={state.act1Turns}
            round={state.act1Round}
            isFinished={state.act1Finished}
            settings={settings}
            onAddTurn={handleAddAct1Turn}
            onFinishActManually={() =>
              setState((prev) => ({
                ...prev,
                act1Finished: true,
                act1Summary: summarizeAct1(prev.act1Turns),
              }))
            }
            onProceedNext={handleProceedToAct2}
          />
        )}

        {state.screen === 'act2' && (
          <ConstellationActScreen
            act={2}
            clientContext={state.clientContext}
            turns={state.act2Turns}
            round={state.act2Round}
            isFinished={state.act2Finished}
            act1Summary={state.act1Summary}
            settings={settings}
            onAddTurn={handleAddAct2Turn}
            onFinishActManually={() =>
              setState((prev) => ({ ...prev, act2Finished: true }))
            }
            onProceedNext={handleProceedToReport}
          />
        )}

        {state.screen === 'report' && (
          <FinalReportScreen
            clientContext={state.clientContext}
            act1Turns={state.act1Turns}
            act2Turns={state.act2Turns}
            act1Summary={state.act1Summary}
            report={state.report}
            settings={settings}
            onUpdateReport={handleUpdateReport}
          />
        )}
      </div>

      {isSettingsOpen && (
        <SettingsModal
          isOpen={isSettingsOpen}
          settings={settings}
          onSaveSettings={handleSaveSettings}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
}
