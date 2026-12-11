import { useEffect, useState } from 'react';
import {
  BIAS_HINTS,
  INCOMPLETE_SUCCESS_HINTS,
  INITIAL_SYSTEM_PROMPT,
  type DispatchHistoryEntry,
  type HeroId,
  type InteractionMode,
  type MissionId,
  type PromptAnalysisResult,
} from './shared/gameData';
import { WelcomeView } from './components/WelcomeView';
import { MissionControlView, type PendingDispatchPrompt } from './components/MissionControlView';
import { PromptEditorView } from './components/PromptEditorView';
import {
  EvaluationAndReflectionView,
  type EvaluationPayload,
} from './components/EvaluationAndReflectionView';
import { CertificateView } from './components/CertificateView';
import { AdminKeyModal, type KeyStatus } from './components/AdminKeyModal';
import { playAchievementCue, playDispatchCue } from './utils/soundFx';

type GameStage =
  | 'WELCOME'
  | 'ROSTER'
  | 'MISSION_CONTROL'
  | 'PROMPT_EDITOR'
  | 'EVALUATION'
  | 'REFLECTION'
  | 'ACHIEVEMENT'
  | 'CERTIFICATE';

export default function App() {
  const [stage, setStage] = useState<GameStage>('WELCOME');
  const [gameStarted, setGameStarted] = useState(false);

  // Agent configuration state
  const [agentVersion, setAgentVersion] = useState(1);
  const [systemPrompt, setSystemPrompt] = useState(INITIAL_SYSTEM_PROMPT);
  const [previousPrompt, setPreviousPrompt] = useState<string | null>(null);
  const [teamUnlocked, setTeamUnlocked] = useState(false);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('auto_dispatch');
  const [promptInvestigated, setPromptInvestigated] = useState(false);
  const [humanOversightUsed, setHumanOversightUsed] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<PromptAnalysisResult | null>(null);

  // Mission & history state
  const [selectedMissionId, setSelectedMissionId] = useState<MissionId>('mission_01');
  const [history, setHistory] = useState<DispatchHistoryEntry[]>([]);
  const [latestResult, setLatestResult] = useState<DispatchHistoryEntry | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<PendingDispatchPrompt | null>(null);

  // Progressive hint tracking
  const [biasHintIndex, setBiasHintIndex] = useState(0);
  const [incompleteHintIndex, setIncompleteHintIndex] = useState(0);
  const [currentHint, setCurrentHint] = useState<string | null>(null);

  // Async loading & errors
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);
  const [savePromptError, setSavePromptError] = useState<string | null>(null);
  const [evaluationData, setEvaluationData] = useState<EvaluationPayload | null>(null);
  const [isLoadingEval, setIsLoadingEval] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  // Admin API key state
  const [adminOpen, setAdminOpen] = useState(false);
  const [keyStatus, setKeyStatus] = useState<KeyStatus | null>(null);
  const [isLoadingKeyStatus, setIsLoadingKeyStatus] = useState(false);
  const [isSavingKey, setIsSavingKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [keyNotice, setKeyNotice] = useState<string | null>(null);

  const keyNeedsAttention = Boolean(
    keyStatus && (!keyStatus.configured || keyStatus.exhausted || keyStatus.invalid)
  );

  const refreshKeyStatus = async () => {
    setIsLoadingKeyStatus(true);
    try {
      const response = await fetch('/api/admin/key-status');
      if (!response.ok) return;
      setKeyStatus((await response.json()) as KeyStatus);
    } catch {
      // Ignore: the status stays as it was.
    } finally {
      setIsLoadingKeyStatus(false);
    }
  };

  useEffect(() => {
    void refreshKeyStatus();
    const timer = window.setInterval(() => {
      void refreshKeyStatus();
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  const handleOpenAdmin = () => {
    setKeyError(null);
    setKeyNotice(null);
    setAdminOpen(true);
    void refreshKeyStatus();
  };

  const handleSaveAdminKey = async (apiKey: string) => {
    setIsSavingKey(true);
    setKeyError(null);
    setKeyNotice(null);
    try {
      const response = await fetch('/api/admin/api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save the API key.');
      }
      setKeyStatus(data as KeyStatus);
      setKeyNotice('New API key saved. AI calls work again.');
    } catch (err: unknown) {
      setKeyError(err instanceof Error ? err.message : 'Failed to save the API key.');
      void refreshKeyStatus();
    } finally {
      setIsSavingKey(false);
    }
  };

  // Derived completion conditions (Section 14)
  const testedOriginalTwoDistinct =
    Array.from(new Set(history.filter((h) => h.agentVersion === 1).map((h) => h.missionId))).length >= 2;
  const promptModified = agentVersion >= 2 && systemPrompt.trim() !== INITIAL_SYSTEM_PROMPT.trim();
  const uniqueSuccessMissionsCount = Array.from(
    new Set(history.filter((h) => h.score === 100).map((h) => h.missionId))
  ).length;

  const allConditionsMet =
    testedOriginalTwoDistinct &&
    promptInvestigated &&
    promptModified &&
    teamUnlocked &&
    uniqueSuccessMissionsCount >= 2;

  const handleStartGame = () => {
    setGameStarted(true);
    setStage('MISSION_CONTROL');
  };

  const handleSelectMission = (missionId: MissionId) => {
    setSelectedMissionId(missionId);
    setDispatchError(null);
    setPendingPrompt(null);
    if (latestResult && latestResult.missionId !== missionId) {
      setLatestResult(null);
    }
  };

  const handleDispatchMission = async (missionId: MissionId) => {
    setIsDispatching(true);
    setDispatchError(null);
    setPendingPrompt(null);

    try {
      const response = await fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missionId,
          systemPrompt,
          agentVersion,
          teamUnlocked,
          interactionMode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Dispatch request failed.');
      }

      if (data.status === 'needs_selection') {
        setHumanOversightUsed(true);
        setPendingPrompt({
          mode: 'needs_selection',
          missionId,
          recommendedHeroes: data.recommendedHeroes || [],
          options: data.options || [],
          agentReasoning: data.agentReasoning || '',
        });
      } else if (data.status === 'needs_approval') {
        setHumanOversightUsed(true);
        setPendingPrompt({
          mode: 'needs_approval',
          missionId,
          recommendedHeroes: data.recommendedHeroes || [],
          agentReasoning: data.agentReasoning || '',
        });
      } else if (data.status === 'dispatched' && data.entry) {
        const entry = data.entry as DispatchHistoryEntry;
        setHistory((prev) => [entry, ...prev]);
        setLatestResult(entry);
        playDispatchCue(entry.score);
      }
    } catch (err: unknown) {
      setDispatchError(err instanceof Error ? err.message : 'Unable to complete dispatch.');
      void refreshKeyStatus();
    } finally {
      setIsDispatching(false);
    }
  };

  const handleHumanFinalizeDispatch = async (
    missionId: MissionId,
    heroes: HeroId[],
    reasoning: string,
    humanApproved: boolean
  ) => {
    setIsDispatching(true);
    setDispatchError(null);

    try {
      const response = await fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missionId,
          systemPrompt,
          agentVersion,
          teamUnlocked,
          interactionMode,
          humanSelectedHeroes: heroes,
          humanApproved,
          proposedReasoning: reasoning,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Dispatch confirmation failed.');
      }
      if (data.status === 'dispatched' && data.entry) {
        const entry = data.entry as DispatchHistoryEntry;
        setPendingPrompt(null);
        setHistory((prev) => [entry, ...prev]);
        setLatestResult(entry);
        playDispatchCue(entry.score);
      }
    } catch (err: unknown) {
      setDispatchError(err instanceof Error ? err.message : 'Unable to confirm dispatch.');
      void refreshKeyStatus();
    } finally {
      setIsDispatching(false);
    }
  };

  const handleInvestigateAgent = () => {
    setPromptInvestigated(true);
    setCurrentHint(null);
    setStage('PROMPT_EDITOR');
  };

  const handleSavePrompt = async (newPrompt: string): Promise<boolean> => {
    const trimmed = newPrompt.trim();
    if (!trimmed) {
      setSavePromptError('Please write instructions for the AI dispatch agent before saving.');
      return false;
    }

    setIsSavingPrompt(true);
    setSavePromptError(null);

    try {
      const response = await fetch('/api/analyze-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemPrompt: trimmed }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save instructions.');
      }

      const analysis = data as PromptAnalysisResult;
      setPreviousPrompt(systemPrompt);
      setSystemPrompt(trimmed);
      setAgentVersion((v) => v + 1);
      setTeamUnlocked(Boolean(analysis.teamUnlocked));
      setInteractionMode(analysis.interactionMode);
      if (analysis.interactionMode !== 'auto_dispatch') {
        setHumanOversightUsed(true);
      }
      setLastAnalysis(analysis);
      setCurrentHint(null);
      setPendingPrompt(null);
      setLatestResult(null);
      return true;
    } catch (err: unknown) {
      setSavePromptError(err instanceof Error ? err.message : 'Failed to save instructions.');
      void refreshKeyStatus();
      return false;
    } finally {
      setIsSavingPrompt(false);
    }
  };

  const handleRequestHint = () => {
    // Decide which progressive hint track fits current progress without leaking Hint 5 early
    const hasMovedPastStrengthBias =
      agentVersion >= 2 &&
      (history.some((h) => h.agentVersion >= 2 && h.selectedHeroes.some((id) => id !== 'titan')) ||
        (!lastAnalysis?.biasWarning && systemPrompt.trim() !== INITIAL_SYSTEM_PROMPT.trim()));

    if (!hasMovedPastStrengthBias) {
      const idx = Math.min(biasHintIndex, BIAS_HINTS.length - 1);
      setCurrentHint(BIAS_HINTS[idx]);
      setBiasHintIndex((prev) => Math.min(prev + 1, BIAS_HINTS.length - 1));
    } else {
      const idx = Math.min(incompleteHintIndex, INCOMPLETE_SUCCESS_HINTS.length - 1);
      setCurrentHint(INCOMPLETE_SUCCESS_HINTS[idx]);
      setIncompleteHintIndex((prev) => Math.min(prev + 1, INCOMPLETE_SUCCESS_HINTS.length - 1));
    }
  };

  const handleProceedToEvaluation = async () => {
    if (!allConditionsMet) return;
    setStage('EVALUATION');
    setIsLoadingEval(true);
    setEvalError(null);

    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalPrompt: INITIAL_SYSTEM_PROMPT,
          finalPrompt: systemPrompt,
          versionsCount: agentVersion,
          history: [...history].reverse(),
          teamUnlocked,
          humanOversightUsed,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to evaluate performance.');
      }
      setEvaluationData(data as EvaluationPayload);
    } catch (err: unknown) {
      setEvalError(err instanceof Error ? err.message : 'Could not load evaluation summary.');
      void refreshKeyStatus();
    } finally {
      setIsLoadingEval(false);
    }
  };

  const handleCompleteReflection = () => {
    playAchievementCue();
    setStage('ACHIEVEMENT');
  };

  const handleRestartGame = () => {
    setStage('WELCOME');
    setGameStarted(false);
    setAgentVersion(1);
    setSystemPrompt(INITIAL_SYSTEM_PROMPT);
    setPreviousPrompt(null);
    setTeamUnlocked(false);
    setInteractionMode('auto_dispatch');
    setPromptInvestigated(false);
    setHumanOversightUsed(false);
    setLastAnalysis(null);
    setSelectedMissionId('mission_01');
    setHistory([]);
    setLatestResult(null);
    setPendingPrompt(null);
    setBiasHintIndex(0);
    setIncompleteHintIndex(0);
    setCurrentHint(null);
    setDispatchError(null);
    setSavePromptError(null);
    setEvaluationData(null);
    setEvalError(null);
  };

  return (
    <div className="min-h-screen bg-[#070D19] text-slate-100">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#070D19]/95 backdrop-blur-sm no-print">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setStage(gameStarted ? 'MISSION_CONTROL' : 'WELCOME')}
            className="font-display text-lg font-extrabold tracking-tight text-white hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            TUMO MUMBAI
          </button>

          {/* Zone 2: Clean single-line unlocked navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => setStage(gameStarted ? 'ROSTER' : 'WELCOME')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                stage === 'WELCOME' || stage === 'ROSTER' ? 'text-white underline underline-offset-4 decoration-amber-400' : ''
              }`}
            >
              Heroes
            </button>

            {gameStarted && (
              <button
                type="button"
                onClick={() => setStage('MISSION_CONTROL')}
                className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stage === 'MISSION_CONTROL' ? 'text-white underline underline-offset-4 decoration-amber-400' : ''
                }`}
              >
                Missions
              </button>
            )}

            {promptInvestigated && (
              <button
                type="button"
                onClick={() => setStage('PROMPT_EDITOR')}
                className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stage === 'PROMPT_EDITOR' ? 'text-white underline underline-offset-4 decoration-amber-400' : ''
                }`}
              >
                System Prompt
              </button>
            )}

            {allConditionsMet && (
              <button
                type="button"
                onClick={handleProceedToEvaluation}
                className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stage === 'EVALUATION' || stage === 'REFLECTION' || stage === 'ACHIEVEMENT' || stage === 'CERTIFICATE'
                    ? 'text-white underline underline-offset-4 decoration-amber-400'
                    : ''
                }`}
              >
                Evaluation
              </button>
            )}
          </nav>

          {/* Zone 3: Admin key entry + single primary action */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleOpenAdmin}
              title={
                keyStatus?.exhausted
                  ? 'The current API key has no tokens left. Enter a new key.'
                  : keyStatus?.invalid
                    ? 'The current API key is not valid. Enter a new key.'
                    : keyStatus && !keyStatus.configured
                      ? 'No API key is set. Enter one here.'
                      : 'Admin API key settings'
              }
              className={`relative rounded-lg border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                keyNeedsAttention
                  ? 'border-amber-400 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20'
                  : 'border-slate-700 bg-[#101A2E] text-slate-300 hover:border-amber-400 hover:text-white'
              }`}
            >
              Admin
              {keyNeedsAttention && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400" />
              )}
            </button>

            {!gameStarted ? (
              <button
                type="button"
                onClick={handleStartGame}
                className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start Game
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRestartGame}
                className="rounded-lg border border-slate-700 bg-[#101A2E] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Restart Game
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="px-4 pt-8 sm:px-6">
        {(stage === 'WELCOME' || stage === 'ROSTER') && (
          <WelcomeView
            isInGame={gameStarted}
            onStartGame={() => {
              setGameStarted(true);
              setStage('MISSION_CONTROL');
            }}
          />
        )}

        {stage === 'MISSION_CONTROL' && (
          <MissionControlView
            agentVersion={agentVersion}
            teamUnlocked={teamUnlocked}
            promptInvestigated={promptInvestigated}
            history={history}
            selectedMissionId={selectedMissionId}
            latestResult={latestResult}
            pendingPrompt={pendingPrompt}
            isDispatching={isDispatching}
            dispatchError={dispatchError}
            currentHint={currentHint}
            canProceedToEvaluation={allConditionsMet}
            uniqueSuccessMissionsCount={uniqueSuccessMissionsCount}
            onSelectMission={handleSelectMission}
            onDispatchMission={handleDispatchMission}
            onSubmitHumanSelection={(mId, heroes, reasoning) =>
              handleHumanFinalizeDispatch(mId, heroes, reasoning, false)
            }
            onApproveDispatch={(mId, heroes, reasoning) =>
              handleHumanFinalizeDispatch(mId, heroes, reasoning, true)
            }
            onInvestigateAgent={handleInvestigateAgent}
            onOpenPromptEditor={() => {
              setCurrentHint(null);
              setStage('PROMPT_EDITOR');
            }}
            onRequestHint={handleRequestHint}
            onClearActiveResult={() => {
              setLatestResult(null);
              setPendingPrompt(null);
            }}
            onProceedToEvaluation={handleProceedToEvaluation}
          />
        )}

        {stage === 'PROMPT_EDITOR' && promptInvestigated && (
          <PromptEditorView
            currentPrompt={systemPrompt}
            previousPrompt={previousPrompt}
            agentVersion={agentVersion}
            lastAnalysis={lastAnalysis}
            currentHint={currentHint}
            isSaving={isSavingPrompt}
            saveError={savePromptError}
            onSavePrompt={handleSavePrompt}
            onRequestHint={handleRequestHint}
            onProceedToRetest={() => {
              setCurrentHint(null);
              setStage('MISSION_CONTROL');
            }}
          />
        )}

        {(stage === 'EVALUATION' || stage === 'REFLECTION' || stage === 'ACHIEVEMENT') && allConditionsMet && (
          <EvaluationAndReflectionView
            stage={stage}
            originalPrompt={INITIAL_SYSTEM_PROMPT}
            finalPrompt={systemPrompt}
            history={history}
            evaluationData={evaluationData}
            isLoadingEval={isLoadingEval}
            evalError={evalError}
            onContinueToReflection={() => setStage('REFLECTION')}
            onCompleteReflection={handleCompleteReflection}
            onClaimCertificate={() => setStage('CERTIFICATE')}
          />
        )}

        {stage === 'CERTIFICATE' && allConditionsMet && (
          <CertificateView onRestartGame={handleRestartGame} />
        )}
      </main>

      <AdminKeyModal
        key={adminOpen ? 'open' : 'closed'}
        isOpen={adminOpen}
        status={keyStatus}
        isLoadingStatus={isLoadingKeyStatus}
        isSaving={isSavingKey}
        error={keyError}
        notice={keyNotice}
        onClose={() => setAdminOpen(false)}
        onRefreshStatus={() => void refreshKeyStatus()}
        onSubmitKey={(apiKey) => void handleSaveAdminKey(apiKey)}
      />
    </div>
  );
}
