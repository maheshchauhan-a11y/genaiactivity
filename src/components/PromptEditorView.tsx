import { useState } from 'react';
import { ArrowRight, HelpCircle, Info, Loader2, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import { INITIAL_SYSTEM_PROMPT, type PromptAnalysisResult } from '../shared/gameData';

interface PromptEditorViewProps {
  currentPrompt: string;
  previousPrompt: string | null;
  agentVersion: number;
  lastAnalysis: PromptAnalysisResult | null;
  currentHint: string | null;
  isSaving: boolean;
  saveError: string | null;
  onSavePrompt: (newPrompt: string) => Promise<boolean>;
  onRequestHint: () => void;
  onProceedToRetest: () => void;
}

export function PromptEditorView({
  currentPrompt,
  previousPrompt,
  agentVersion,
  lastAnalysis,
  currentHint,
  isSaving,
  saveError,
  onSavePrompt,
  onRequestHint,
  onProceedToRetest,
}: PromptEditorViewProps) {
  const [draftPrompt, setDraftPrompt] = useState(currentPrompt);
  const [justDeployed, setJustDeployed] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSavePrompt(draftPrompt);
    if (ok) {
      setJustDeployed(true);
    }
  };

  const handleReset = () => {
    setDraftPrompt(INITIAL_SYSTEM_PROMPT);
    setJustDeployed(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-16">
      <section className="rounded-2xl border border-slate-800 bg-[#0D1628] p-6 md:p-8 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
            <SlidersHorizontal className="h-4 w-4" />
            <span>System Prompt Debugging · Agent Version {agentVersion}.0</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Inspect & Improve the AI Agent’s Instructions
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            A <strong className="font-semibold text-white">system prompt</strong> is a set of instructions that
            influences how an AI agent behaves and makes decisions. Below are the exact instructions the simulated
            Mumbai dispatch agent is currently following.
          </p>
        </div>

        {/* Current Active Instructions Reveal */}
        <div className="rounded-xl border border-slate-800 bg-[#070D19] p-4 space-y-1.5">
          <div className="text-xs font-medium text-slate-400">
            Current Active Instructions (Version {agentVersion}.0)
          </div>
          <p className="font-mono text-sm leading-relaxed text-amber-200">“{currentPrompt}”</p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="system-prompt-textarea" className="block text-sm font-semibold text-white">
              What would you change in these instructions to improve the AI agent’s decisions?
            </label>
            <textarea
              id="system-prompt-textarea"
              rows={5}
              value={draftPrompt}
              onChange={(e) => {
                setDraftPrompt(e.target.value);
                setJustDeployed(false);
              }}
              placeholder="Write clear instructions for how the dispatch agent should choose superheroes for Mumbai missions..."
              className="w-full rounded-xl border border-slate-700 bg-[#070D19] p-4 font-mono text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <p className="text-xs text-slate-400">
              Your exact wording will be saved and followed faithfully by the simulated dispatch agent.
            </p>
          </div>

          {saveError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-sm text-rose-200">
              {saveError}
            </div>
          )}

          {currentHint && (
            <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/40 bg-sky-950/30 p-4 text-sm text-sky-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <span>{currentHint}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isSaving || !draftPrompt.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>Save and Deploy Instructions</span>
            </button>

            <button
              type="button"
              onClick={onRequestHint}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C33] px-4 py-3 text-sm font-medium text-sky-300 transition-colors hover:border-sky-400/60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HelpCircle className="h-4 w-4" />
              <span>Get a Hint</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C33] px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Instructions</span>
            </button>
          </div>
        </form>
      </section>

      {/* Deployed Version Comparison Card */}
      {justDeployed && lastAnalysis && (
        <section className="rounded-2xl border border-emerald-500/40 bg-[#0D1628] p-6 md:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">
              Agent Version {agentVersion}.0 Deployed
            </h2>
            <span className="font-mono text-xs text-emerald-400">Active Configuration Updated</span>
          </div>

          {previousPrompt && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-[#070D19] p-4 space-y-1.5">
                <div className="text-xs font-medium text-slate-400">Previous Instructions</div>
                <p className="font-mono text-xs leading-relaxed text-slate-400">“{previousPrompt}”</p>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-[#070D19] p-4 space-y-1.5">
                <div className="text-xs font-medium text-emerald-400">Updated Instructions (v{agentVersion}.0)</div>
                <p className="font-mono text-xs leading-relaxed text-slate-100">“{currentPrompt}”</p>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-[#111C33] p-4 space-y-2">
            <div className="text-xs font-semibold text-white">What Your Changes Introduce</div>
            <p className="text-sm leading-relaxed text-slate-200">{lastAnalysis.behaviorSummary}</p>
            {lastAnalysis.biasWarning && (
              <p className="text-xs text-amber-300">Note: {lastAnalysis.biasWarning}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onProceedToRetest}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Retest Mission</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}
    </div>
  );
}
