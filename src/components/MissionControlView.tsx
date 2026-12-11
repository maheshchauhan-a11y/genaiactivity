import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  History,
  Info,
  Loader2,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Users,
  XCircle,
} from 'lucide-react';
import {
  HERO_BY_ID,
  MISSIONS,
  MISSION_BY_ID,
  SUPERHEROES,
  type DispatchHistoryEntry,
  type HeroId,
  type MissionId,
} from '../shared/gameData';
import { MissionIllustration } from './MissionArtwork';

export interface PendingDispatchPrompt {
  mode: 'needs_selection' | 'needs_approval';
  missionId: MissionId;
  recommendedHeroes: HeroId[];
  options?: { heroId: HeroId; note: string }[];
  agentReasoning: string;
}

interface MissionControlViewProps {
  agentVersion: number;
  teamUnlocked: boolean;
  promptInvestigated: boolean;
  history: DispatchHistoryEntry[];
  selectedMissionId: MissionId;
  latestResult: DispatchHistoryEntry | null;
  pendingPrompt: PendingDispatchPrompt | null;
  isDispatching: boolean;
  dispatchError: string | null;
  currentHint: string | null;
  canProceedToEvaluation: boolean;
  uniqueSuccessMissionsCount: number;
  onSelectMission: (missionId: MissionId) => void;
  onDispatchMission: (missionId: MissionId) => void;
  onSubmitHumanSelection: (missionId: MissionId, heroes: HeroId[], reasoning: string) => void;
  onApproveDispatch: (missionId: MissionId, heroes: HeroId[], reasoning: string) => void;
  onInvestigateAgent: () => void;
  onOpenPromptEditor: () => void;
  onRequestHint: () => void;
  onClearActiveResult: () => void;
  onProceedToEvaluation: () => void;
}

export function MissionControlView({
  agentVersion,
  teamUnlocked,
  promptInvestigated,
  history,
  selectedMissionId,
  latestResult,
  pendingPrompt,
  isDispatching,
  dispatchError,
  currentHint,
  canProceedToEvaluation,
  uniqueSuccessMissionsCount,
  onSelectMission,
  onDispatchMission,
  onSubmitHumanSelection,
  onApproveDispatch,
  onInvestigateAgent,
  onOpenPromptEditor,
  onRequestHint,
  onClearActiveResult,
  onProceedToEvaluation,
}: MissionControlViewProps) {
  const [humanSelection, setHumanSelection] = useState<HeroId[]>([]);
  const [selectionLimitNotice, setSelectionLimitNotice] = useState<string | null>(null);
  const [investigationFeedback, setInvestigationFeedback] = useState<string | null>(null);
  const [biasIdentified, setBiasIdentified] = useState(false);
  const [customObservation, setCustomObservation] = useState('');

  const selectedMission = MISSION_BY_ID[selectedMissionId];
  const uniqueTestedMissions = Array.from(new Set(history.map((h) => h.missionId))).length;
  const showInvestigationCard = uniqueTestedMissions >= 2 && !promptInvestigated;

  // Compute best score per mission strictly from history
  const bestScoreByMission: Partial<Record<MissionId, number>> = {};
  for (const entry of history) {
    const prev = bestScoreByMission[entry.missionId] ?? -1;
    if (entry.score > prev) {
      bestScoreByMission[entry.missionId] = entry.score;
    }
  }

  const toggleHeroSelection = (heroId: HeroId) => {
    setSelectionLimitNotice(null);
    if (!teamUnlocked) {
      setHumanSelection([heroId]);
      return;
    }
    if (humanSelection.includes(heroId)) {
      setHumanSelection(humanSelection.filter((id) => id !== heroId));
    } else {
      if (humanSelection.length >= 3) {
        setSelectionLimitNotice('You can dispatch a maximum of 3 superheroes per mission.');
        return;
      }
      setHumanSelection([...humanSelection, heroId]);
    }
  };

  const handleInvestigationOption = (option: 'same_hero' | 'correct' | 'test_more' | 'hint') => {
    if (option === 'same_hero') {
      setBiasIdentified(true);
      setInvestigationFeedback(
        'Sharp observation, Commander! Across completely different emergencies, the AI agent kept sending TITAN every single time.'
      );
    } else if (option === 'correct') {
      setBiasIdentified(false);
      setInvestigationFeedback(
        'Hint: Compare the abilities required for each mission with the superhero being selected.'
      );
    } else if (option === 'hint') {
      setBiasIdentified(false);
      setInvestigationFeedback(
        'Hint: Compare the abilities required for each mission with the superhero being selected.'
      );
    } else if (option === 'test_more') {
      setInvestigationFeedback('Select another Mumbai mission card below to gather more evidence.');
      onClearActiveResult();
    }
  };

  const handleCustomObservationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = customObservation.trim().toLowerCase();
    if (!text) return;
    const recognized =
      text.includes('titan') ||
      text.includes('same') ||
      text.includes('always') ||
      text.includes('only one') ||
      text.includes('strength') ||
      text.includes('bias') ||
      text.includes('repeat');

    if (recognized) {
      setBiasIdentified(true);
      setInvestigationFeedback(
        'Sharp observation, Commander! You spotted that the AI agent keeps defaulting to TITAN regardless of what the mission actually requires.'
      );
    } else {
      setBiasIdentified(false);
      setInvestigationFeedback(
        'Hint: Compare the abilities required for each mission with the superhero being selected.'
      );
    }
  };

  const handleMissionClick = (id: MissionId) => {
    setHumanSelection([]);
    setSelectionLimitNotice(null);
    onSelectMission(id);
  };

  const scoreColorClass = (score: number) => {
    if (score === 100) return 'text-emerald-400';
    if (score >= 80) return 'text-sky-400';
    if (score >= 50) return 'text-amber-400';
    return 'text-rose-400';
  };

  const barColorClass = (score: number) => {
    if (score === 100) return 'bg-emerald-500';
    if (score >= 80) return 'bg-sky-500';
    if (score >= 50) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-16">
      {/* Top Progress & Completion Ready Banner (only when conditions met) */}
      {canProceedToEvaluation && (
        <div className="flex flex-col gap-4 rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>All Mission Objectives Satisfied</span>
            </div>
            <p className="text-sm text-slate-200">
              Commander, you have transformed the dispatch agent and achieved 100% success across {uniqueSuccessMissionsCount} different Mumbai missions.
            </p>
          </div>
          <button
            type="button"
            onClick={onProceedToEvaluation}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View Performance Evaluation</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Investigation Stage Card (Unlocked only after >= 2 unique missions tested & before prompt investigated) */}
      {showInvestigationCard && (
        <section className="rounded-2xl border border-amber-500/40 bg-[#111B30] p-6 md:p-8 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-amber-400">
              <Search className="h-4 w-4" />
              <span>Commander Review</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              Commander, have you noticed anything unusual about the AI agent’s decisions?
            </h2>
            <p className="text-sm text-slate-300">
              Review the Dispatch History below, then choose what you observed or write your own note.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleInvestigationOption('same_hero')}
              className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#0B1324] px-4 py-3.5 text-left text-sm font-medium text-slate-100 transition-colors hover:border-amber-400/60 hover:bg-[#142038] cursor-pointer"
            >
              <span>The agent keeps selecting the same superhero.</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => handleInvestigationOption('correct')}
              className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#0B1324] px-4 py-3.5 text-left text-sm font-medium text-slate-100 transition-colors hover:border-slate-500 hover:bg-[#142038] cursor-pointer"
            >
              <span>The agent is making the correct decisions.</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => handleInvestigationOption('test_more')}
              className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#0B1324] px-4 py-3.5 text-left text-sm font-medium text-slate-100 transition-colors hover:border-slate-500 hover:bg-[#142038] cursor-pointer"
            >
              <span>I want to test another mission.</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => handleInvestigationOption('hint')}
              className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#0B1324] px-4 py-3.5 text-left text-sm font-medium text-slate-100 transition-colors hover:border-sky-400/60 hover:bg-[#142038] cursor-pointer"
            >
              <span>I need a hint.</span>
              <HelpCircle className="h-4 w-4 shrink-0 text-sky-400" />
            </button>
          </div>

          <form onSubmit={handleCustomObservationSubmit} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={customObservation}
              onChange={(e) => setCustomObservation(e.target.value)}
              placeholder="Or type your own observation here..."
              className="flex-1 rounded-xl border border-slate-700 bg-[#070D19] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>Share Observation</span>
            </button>
          </form>

          {investigationFeedback && (
            <div className="rounded-xl border border-slate-700 bg-[#0B1324] p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-relaxed text-slate-200">{investigationFeedback}</p>
              {biasIdentified && (
                <button
                  type="button"
                  onClick={onInvestigateAgent}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                  <span>Investigate AI Agent</span>
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* Main Split Workspace: Left = Active Mission / Result Stage, Right = Mission Selector */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Active Mission / Dispatch Result Stage (7 columns) */}
        <section className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0D1628] p-6 md:p-7 space-y-6">
            {/* Mission Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <span className="text-amber-400">{selectedMission.code}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedMission.district}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-300">Agent Version {agentVersion}.0</span>
              </div>
              {promptInvestigated && (
                <button
                  type="button"
                  onClick={onOpenPromptEditor}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C33] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
                  <span>Edit System Prompt</span>
                </button>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-5 sm:items-center">
              <div className="sm:col-span-2">
                <MissionIllustration missionId={selectedMission.id} className="w-full h-auto rounded-xl border border-slate-800" />
              </div>
              <div className="sm:col-span-3 space-y-2">
                <h2 className="font-display text-2xl font-bold text-white">{selectedMission.title}</h2>
                <p className="text-sm leading-relaxed text-slate-300">{selectedMission.description}</p>
              </div>
            </div>

            {dispatchError && (
              <div className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{dispatchError}</span>
              </div>
            )}

            {/* Case 1: Agent needs human selection (human_options mode) */}
            {pendingPrompt && pendingPrompt.missionId === selectedMission.id && pendingPrompt.mode === 'needs_selection' && (
              <div className="space-y-5 border-t border-slate-800 pt-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">
                      {teamUnlocked ? 'Select Superheroes (1 to 3)' : 'Select Superhero (1 Hero)'}
                    </h3>
                    {teamUnlocked && (
                      <span className="font-mono text-xs tabular-nums text-sky-400">
                        {humanSelection.length} / 3 selected
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300">{pendingPrompt.agentReasoning}</p>
                </div>

                {/* Display options or full hero roster if unlocked */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {(teamUnlocked
                    ? SUPERHEROES.map((hero) => {
                        const optNote = pendingPrompt.options?.find((o) => o.heroId === hero.id)?.note;
                        return { hero, note: optNote || hero.specialAbility };
                      })
                    : (pendingPrompt.options && pendingPrompt.options.length > 0
                        ? pendingPrompt.options.map((o) => ({ hero: HERO_BY_ID[o.heroId], note: o.note }))
                        : SUPERHEROES.map((hero) => ({ hero, note: hero.specialAbility }))
                      )
                  ).map(({ hero, note }) => {
                    const isChecked = humanSelection.includes(hero.id);
                    const isRecommended = pendingPrompt.recommendedHeroes.includes(hero.id);
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => toggleHeroSelection(hero.id)}
                        className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                          isChecked
                            ? 'border-amber-400 bg-amber-400/10'
                            : 'border-slate-800 bg-[#111C33] hover:border-slate-700'
                        }`}
                      >
                        <img
                          src={hero.imagePath}
                          alt={hero.name}
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 shrink-0 rounded-lg object-cover object-top"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-white">{hero.name}</span>
                            <span className="text-xs text-slate-400">
                              {isChecked ? 'Selected' : isRecommended ? 'Suggested' : hero.codename}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{note}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectionLimitNotice && (
                  <p className="text-xs font-medium text-amber-400">{selectionLimitNotice}</p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={humanSelection.length === 0 || isDispatching}
                    onClick={() =>
                      onSubmitHumanSelection(selectedMission.id, humanSelection, pendingPrompt.agentReasoning)
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isDispatching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
                    <span>{humanSelection.length >= 2 ? 'Dispatch Team' : 'Dispatch Superhero'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Case 2: Agent awaits human approval */}
            {pendingPrompt && pendingPrompt.missionId === selectedMission.id && pendingPrompt.mode === 'needs_approval' && (
              <div className="space-y-4 border-t border-slate-800 pt-5">
                <h3 className="text-base font-semibold text-white">Agent Proposal Awaiting Commander Approval</h3>
                <p className="text-sm text-slate-300">{pendingPrompt.agentReasoning}</p>

                <div className="grid gap-3 sm:grid-cols-2">
                  {pendingPrompt.recommendedHeroes.map((heroId) => {
                    const hero = HERO_BY_ID[heroId];
                    return (
                      <div key={heroId} className="flex items-center gap-3 rounded-xl border border-slate-700 bg-[#111C33] p-3">
                        <img
                          src={hero.imagePath}
                          alt={hero.name}
                          referrerPolicy="no-referrer"
                          className="h-14 w-14 rounded-lg object-cover object-top"
                        />
                        <div>
                          <div className="font-display text-sm font-bold text-white">{hero.name}</div>
                          <div className="text-xs text-slate-300">{hero.specialAbility}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isDispatching}
                    onClick={() =>
                      onApproveDispatch(
                        selectedMission.id,
                        pendingPrompt.recommendedHeroes,
                        pendingPrompt.agentReasoning
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isDispatching ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    <span>
                      {pendingPrompt.recommendedHeroes.length >= 2 ? 'Approve and Dispatch Team' : 'Approve and Dispatch'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPromptEditor}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C33] px-4 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Edit System Prompt</span>
                  </button>
                </div>
              </div>
            )}

            {/* Case 3: Latest Mission Result Interface */}
            {!pendingPrompt && latestResult && latestResult.missionId === selectedMission.id && (
              <div className="space-y-5 border-t border-slate-800 pt-5">
                {/* Outcome & Success Bar */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="text-xs font-medium text-slate-400">Mission Outcome</span>
                      <h3 className={`font-display text-2xl font-bold ${scoreColorClass(latestResult.score)}`}>
                        {latestResult.outcomeLabel}
                      </h3>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-medium text-slate-400">Mission Success</span>
                      <div className={`font-mono text-3xl font-bold tabular-nums ${scoreColorClass(latestResult.score)}`}>
                        {latestResult.score}%
                      </div>
                    </div>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuenow={latestResult.score} aria-valuemin={0} aria-valuemax={100}>
                    <div
                      className={`h-full transition-all duration-500 ${barColorClass(latestResult.score)}`}
                      style={{ width: `${latestResult.score}%` }}
                    />
                  </div>
                </div>

                {/* Dispatched Hero(es) & Agent Reasoning */}
                <div className="space-y-3">
                  <div className="text-xs font-medium text-slate-400">
                    Dispatched by Agent Version {latestResult.agentVersion}.0
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {latestResult.individualContributions.map(({ heroId, text }) => {
                      const hero = HERO_BY_ID[heroId];
                      return (
                        <div key={heroId} className="flex items-start gap-3.5 rounded-xl border border-slate-800 bg-[#111C33] p-3.5">
                          <img
                            src={hero.imagePath}
                            alt={hero.name}
                            referrerPolicy="no-referrer"
                            className="h-16 w-16 shrink-0 rounded-lg object-cover object-top"
                          />
                          <div className="min-w-0">
                            <div className="font-display text-base font-bold text-white">{hero.name}</div>
                            <div className="text-xs font-medium" style={{ color: hero.accentHex }}>
                              {hero.specialAbility}
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{text}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-[#111C33] p-4 text-sm text-slate-300">
                    <span className="font-semibold text-white">Agent’s Reason: </span>
                    {latestResult.agentReasoning}
                  </div>
                </div>

                {/* Primary & Secondary Requirement Status (Icon + Explicit Text) */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-[#111C33] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {latestResult.primaryResolved ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          <span className="text-emerald-400">Primary Requirement · Resolved</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-rose-400" />
                          <span className="text-rose-400">Primary Requirement · Unresolved</span>
                        </>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300">{selectedMission.primaryRequirement}</p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#111C33] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {latestResult.secondaryResolved ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          <span className="text-emerald-400">Secondary Requirement · Resolved</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-rose-400" />
                          <span className="text-rose-400">Secondary Requirement · Unresolved</span>
                        </>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300">{selectedMission.secondaryRequirement}</p>
                  </div>
                </div>

                {/* What was resolved / unresolved */}
                <div className="space-y-1.5 text-sm leading-relaxed text-slate-300">
                  <p>{latestResult.outcomeExplanation}</p>
                  <p className="text-xs text-slate-400">
                    <strong className="text-slate-200">Resolved:</strong> {latestResult.resolvedDetails}
                  </p>
                  <p className="text-xs text-slate-400">
                    <strong className="text-slate-200">Unresolved:</strong> {latestResult.unresolvedDetails}
                  </p>
                </div>

                {/* Progressive Hint Display (only when requested after investigation) */}
                {currentHint && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/40 bg-sky-950/30 p-4 text-sm text-sky-200">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <span>{currentHint}</span>
                  </div>
                )}

                {/* Result Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={isDispatching}
                    onClick={() => onDispatchMission(selectedMission.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isDispatching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                    <span>Retest Mission</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClearActiveResult}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C33] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Select Another Mission</span>
                  </button>

                  {promptInvestigated && (
                    <>
                      <button
                        type="button"
                        onClick={onOpenPromptEditor}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C33] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-amber-400/60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <SlidersHorizontal className="h-4 w-4 text-amber-400" />
                        <span>Edit System Prompt</span>
                      </button>

                      <button
                        type="button"
                        onClick={onRequestHint}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C33] px-4 py-2.5 text-sm font-medium text-sky-300 transition-colors hover:border-sky-400/60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <HelpCircle className="h-4 w-4" />
                        <span>Get a Hint</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Case 4: Ready to Dispatch Selected Mission */}
            {!pendingPrompt && (!latestResult || latestResult.missionId !== selectedMission.id) && (
              <div className="space-y-4 border-t border-slate-800 pt-5">
                <p className="text-sm text-slate-300">
                  {promptInvestigated
                    ? `Agent Version ${agentVersion}.0 will respond using your updated instructions.`
                    : 'Click below to let the AI Dispatch Agent assign a superhero to this Mumbai emergency.'}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isDispatching}
                    onClick={() => onDispatchMission(selectedMission.id)}
                    className="inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isDispatching ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                    <span>{isDispatching ? 'Contacting Dispatch Agent...' : 'Dispatch Superhero'}</span>
                  </button>

                  {promptInvestigated && (
                    <button
                      type="button"
                      onClick={onRequestHint}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C33] px-4 py-3 text-sm font-medium text-sky-300 transition-colors hover:border-sky-400/60 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <HelpCircle className="h-4 w-4" />
                      <span>Get a Hint</span>
                    </button>
                  )}
                </div>

                {currentHint && promptInvestigated && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/40 bg-sky-950/30 p-4 text-sm text-sky-200">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <span>{currentHint}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Dispatch History Log */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D1628] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-slate-400" />
                <h3 className="font-display text-lg font-bold text-white">Dispatch History</h3>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {history.length} {history.length === 1 ? 'dispatch' : 'dispatches'}
              </span>
            </div>

            {history.length === 0 ? (
              <p className="text-sm text-slate-400">
                No dispatches recorded yet. Select any Mumbai mission to begin.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {history.map((item) => (
                  <div key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
                        <span>{item.missionCode} — {item.missionTitle}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-xs text-slate-400">v{item.agentVersion}.0</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Dispatched:{' '}
                        <span className="font-medium text-slate-200">
                          {item.selectedHeroes.map((id) => HERO_BY_ID[id].name).join(' + ')}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`text-xs font-medium ${scoreColorClass(item.score)}`}>{item.outcomeLabel}</span>
                      <span className={`font-mono text-sm font-bold tabular-nums ${scoreColorClass(item.score)}`}>
                        {item.score}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Sidebar: 6 Mumbai Mission Cards (5 columns) */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-bold text-white">Mumbai Mission Database</h2>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {uniqueTestedMissions} / {MISSIONS.length} tested
            </span>
          </div>

          <div className="grid gap-3">
            {MISSIONS.map((mission) => {
              const isSelected = mission.id === selectedMissionId;
              const bestScore = bestScoreByMission[mission.id];
              return (
                <button
                  key={mission.id}
                  type="button"
                  onClick={() => handleMissionClick(mission.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 bg-[#131F38]'
                      : 'border-slate-800 bg-[#0D1628] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className={isSelected ? 'font-semibold text-amber-400' : 'text-slate-300'}>
                          {mission.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{mission.district}</span>
                      </div>
                      <h3 className="font-display text-base font-bold text-white">{mission.title}</h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">{mission.description}</p>
                    </div>

                    <div className="shrink-0 text-right">
                      {bestScore !== undefined ? (
                        <div className={`font-mono text-sm font-bold tabular-nums ${scoreColorClass(bestScore)}`}>
                          {bestScore}%
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-slate-500">Select</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
