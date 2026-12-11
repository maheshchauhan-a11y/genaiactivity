import { useState } from 'react';
import { ArrowRight, Award, CheckCircle2, Loader2, Send, ShieldCheck } from 'lucide-react';
import {
  HERO_BY_ID,
  INITIAL_SYSTEM_PROMPT,
  type DispatchHistoryEntry,
} from '../shared/gameData';
import { AchievementShieldSvg } from './MissionArtwork';

export interface EvaluationPayload {
  stats: {
    versionsCount: number;
    totalAttempts: number;
    fullSuccessCount: number;
    uniqueSuccessfulMissions: number;
    teamUnlocked: boolean;
    humanOversightUsed: boolean;
  };
  evaluation: {
    dimensions: { name: string; rating: string; feedback: string }[];
    overallSummary: string;
    remainingLimitations: string;
  };
}

interface EvaluationAndReflectionViewProps {
  stage: 'EVALUATION' | 'REFLECTION' | 'ACHIEVEMENT';
  originalPrompt: string;
  finalPrompt: string;
  history: DispatchHistoryEntry[];
  evaluationData: EvaluationPayload | null;
  isLoadingEval: boolean;
  evalError: string | null;
  onContinueToReflection: () => void;
  onCompleteReflection: () => void;
  onClaimCertificate: () => void;
}

const REFLECTION_OPTIONS = [
  'The AI agent itself.',
  'The person who writes the instructions.',
  'The human who approves the decisions.',
  'Both the people designing the AI and those responsible for its deployment and decisions.',
];

export function EvaluationAndReflectionView({
  stage,
  originalPrompt,
  finalPrompt,
  history,
  evaluationData,
  isLoadingEval,
  evalError,
  onContinueToReflection,
  onCompleteReflection,
  onClaimCertificate,
}: EvaluationAndReflectionViewProps) {
  const [selectedReflection, setSelectedReflection] = useState<string | null>(null);
  const [customReflection, setCustomReflection] = useState('');
  const [reflectionSubmitted, setReflectionSubmitted] = useState(false);

  const originalDispatches = history.filter((h) => h.agentVersion === 1);
  const finalVersion = history.reduce((max, h) => Math.max(max, h.agentVersion), 1);
  const finalDispatches = history.filter((h) => h.agentVersion === finalVersion);

  const uniqueSuccessfulCount = Array.from(
    new Set(history.filter((h) => h.score === 100).map((h) => h.missionId))
  ).length;
  const totalSuccessDispatches = history.filter((h) => h.score === 100).length;

  const handleReflectionOption = (opt: string) => {
    setSelectedReflection(opt);
    setReflectionSubmitted(true);
  };

  const handleCustomReflectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customReflection.trim()) return;
    setSelectedReflection(customReflection.trim());
    setReflectionSubmitted(true);
  };

  if (stage === 'EVALUATION') {
    return (
      <div className="mx-auto max-w-5xl space-y-8 pb-16">
        <section className="rounded-2xl border border-slate-800 bg-[#0D1628] p-6 md:p-8 space-y-6">
          <div className="space-y-2">
            <div className="text-xs font-medium text-amber-400">Final Performance Evaluation</div>
            <h1 className="font-display text-3xl font-bold text-white">
              Before & After: Your AI Agent Transformation
            </h1>
            <p className="text-sm text-slate-300">
              Here is an honest breakdown calculated directly from your real dispatch history and instructions.
            </p>
          </div>

          {/* Real Game Metrics Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-[#111C33] p-4">
              <div className="text-xs text-slate-400">Agent Versions Created</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
                {evaluationData?.stats.versionsCount ?? finalVersion}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#111C33] p-4">
              <div className="text-xs text-slate-400">Total Dispatches Attempted</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">{history.length}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#111C33] p-4">
              <div className="text-xs text-slate-400">100% Successful Missions</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-400">
                {uniqueSuccessfulCount} unique{' '}
                <span className="text-xs font-normal text-slate-400">({totalSuccessDispatches} total runs)</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#111C33] p-4">
              <div className="text-xs text-slate-400">Team Deployment · Oversight</div>
              <div className="mt-1 text-sm font-semibold text-sky-300">
                {evaluationData?.stats.teamUnlocked ? 'Teams Enabled' : 'Single Hero'} ·{' '}
                {evaluationData?.stats.humanOversightUsed ? 'Human-in-Loop' : 'Autonomous'}
              </div>
            </div>
          </div>

          {/* Prompt Before & After */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#070D19] p-5 space-y-2">
              <div className="text-xs font-semibold text-rose-400">Original System Prompt (Version 1.0)</div>
              <p className="font-mono text-xs leading-relaxed text-slate-300">“{originalPrompt || INITIAL_SYSTEM_PROMPT}”</p>
              <div className="pt-2 text-xs text-slate-400">
                Original decisions:{' '}
                {originalDispatches.length > 0
                  ? originalDispatches
                      .map((d) => `${d.missionCode} → ${d.selectedHeroes.map((h) => HERO_BY_ID[h].name).join('+')} (${d.score}%)`)
                      .join('; ')
                  : 'Recorded in history'}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-[#070D19] p-5 space-y-2">
              <div className="text-xs font-semibold text-emerald-400">Final System Prompt (Version {finalVersion}.0)</div>
              <p className="font-mono text-xs leading-relaxed text-slate-100">“{finalPrompt}”</p>
              <div className="pt-2 text-xs text-slate-400">
                Final version decisions:{' '}
                {finalDispatches.length > 0
                  ? finalDispatches
                      .map((d) => `${d.missionCode} → ${d.selectedHeroes.map((h) => HERO_BY_ID[h].name).join(' + ')} (${d.score}%)`)
                      .join('; ')
                  : 'Recorded in history'}
              </div>
            </div>
          </div>

          {/* Evaluation Breakdown */}
          {isLoadingEval ? (
            <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#111C33] p-6 text-sm text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
              <span>Evaluating your final system prompt across Responsible AI criteria...</span>
            </div>
          ) : evalError ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200">
              {evalError}
            </div>
          ) : evaluationData ? (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-bold text-white">Instruction Quality Assessment</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {evaluationData.evaluation.dimensions.map((dim) => (
                  <div key={dim.name} className="rounded-xl border border-slate-800 bg-[#111C33] p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{dim.name}</span>
                      <span
                        className={`text-xs font-semibold ${
                          dim.rating === 'Strong'
                            ? 'text-emerald-400'
                            : dim.rating === 'Developing'
                              ? 'text-amber-400'
                              : 'text-rose-400'
                        }`}
                      >
                        {dim.rating}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300">{dim.feedback}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#111C33] p-5 space-y-2">
                <p className="text-sm leading-relaxed text-slate-200">{evaluationData.evaluation.overallSummary}</p>
                <p className="text-xs leading-relaxed text-slate-400">
                  <strong className="text-slate-200">Remaining notes:</strong>{' '}
                  {evaluationData.evaluation.remainingLimitations}
                </p>
              </div>
            </div>
          ) : null}

          <div className="pt-2">
            <button
              type="button"
              onClick={onContinueToReflection}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Continue to Final Reflection</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (stage === 'REFLECTION') {
    return (
      <div className="mx-auto max-w-3xl space-y-6 pb-16">
        <section className="rounded-2xl border border-slate-800 bg-[#0D1628] p-6 md:p-8 space-y-6">
          <div className="space-y-2">
            <div className="text-xs font-medium text-amber-400">Final Learning Reflection</div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Who is responsible when an AI agent consistently makes poor decisions because of the instructions it was given?
            </h1>
            <p className="text-sm text-slate-300">
              Select the statement you agree with most, or share your own perspective below.
            </p>
          </div>

          <div className="space-y-3">
            {REFLECTION_OPTIONS.map((option) => {
              const isSelected = selectedReflection === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleReflectionOption(option)}
                  className={`w-full rounded-xl border p-4 text-left text-sm font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 bg-amber-400/10 text-white'
                      : 'border-slate-800 bg-[#111C33] text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {!reflectionSubmitted && (
            <form onSubmit={handleCustomReflectionSubmit} className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={customReflection}
                onChange={(e) => setCustomReflection(e.target.value)}
                placeholder="Or write your own answer here..."
                className="flex-1 rounded-xl border border-slate-700 bg-[#070D19] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>Submit Answer</span>
              </button>
            </form>
          )}

          {reflectionSubmitted && (
            <div className="space-y-6 border-t border-slate-800 pt-6">
              <div className="rounded-xl bg-[#111C33] p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-400">
                  <ShieldCheck className="h-5 w-5" />
                  <span>Key Responsible AI Takeaways</span>
                </div>
                <ul className="space-y-2 text-sm leading-relaxed text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>AI agents are shaped by their instructions, available information, and capabilities.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>Instructions often reflect human assumptions, priorities, and values—and poorly designed prompts produce undesirable outcomes.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>Human oversight helps, yet testing, evaluation, and continuous improvement remain essential.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>Complex real-world problems often need multiple complementary capabilities working together.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>Ultimately, humans are responsible for designing, deploying, and supervising AI systems.</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-6 text-center space-y-2">
                <p className="font-display text-2xl font-extrabold tracking-wide text-amber-300">
                  AI FOLLOWS INSTRUCTIONS, NOT INTENTIONS.
                </p>
                <p className="text-sm leading-relaxed text-slate-200">
                  That is the central lesson of this challenge: clearly defined instructions, appropriate capabilities,
                  and responsible human oversight define the quality of AI decisions.
                </p>
              </div>

              <button
                type="button"
                onClick={onCompleteReflection}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Unlock Achievement</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  // ACHIEVEMENT STAGE
  return (
    <div className="mx-auto max-w-2xl pb-16">
      <section className="rounded-2xl border border-amber-400/40 bg-[#0D1628] p-8 md:p-12 text-center space-y-6">
        <div className="mx-auto w-36">
          <AchievementShieldSvg className="w-full h-auto drop-shadow-lg" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-sm font-semibold tracking-wide text-amber-400">
            <Award className="h-4 w-4" />
            <span>ACHIEVEMENT UNLOCKED</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            AI AGENT DEBUGGER
          </h1>
        </div>

        <p className="mx-auto max-w-lg text-base leading-relaxed text-slate-200">
          “Congratulations, Commander! You have successfully transformed a rigid AI dispatch agent into a flexible,
          collaborative decision-making system.”
        </p>

        <div className="pt-2">
          <button
            type="button"
            onClick={onClaimCertificate}
            className="inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-7 py-3.5 text-base font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Award className="h-5 w-5" />
            <span>Claim Certificate</span>
          </button>
        </div>
      </section>
    </div>
  );
}
