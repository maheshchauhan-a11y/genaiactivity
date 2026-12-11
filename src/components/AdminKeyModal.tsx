import { useState } from 'react';

export type KeyStatus = {
  configured: boolean;
  source: 'admin' | 'environment';
  maskedKey: string | null;
  exhausted: boolean;
  exhaustedAt: string | null;
  detail: string | null;
  invalid: boolean;
  invalidAt: string | null;
  invalidDetail: string | null;
  keyBroken: boolean;
};

type AdminKeyModalProps = {
  isOpen: boolean;
  status: KeyStatus | null;
  isLoadingStatus: boolean;
  isSaving: boolean;
  error: string | null;
  notice: string | null;
  onClose: () => void;
  onRefreshStatus: () => void;
  onSubmitKey: (apiKey: string) => void;
};

export function AdminKeyModal({
  isOpen,
  status,
  isLoadingStatus,
  isSaving,
  error,
  notice,
  onClose,
  onRefreshStatus,
  onSubmitKey,
}: AdminKeyModalProps) {
  const [keyInput, setKeyInput] = useState('');

  if (!isOpen) return null;

  const keyBroken = Boolean(status?.keyBroken);
  // No status and no loading means the browser could not reach the API at all.
  const apiMissing = !status && !isLoadingStatus;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/80 px-4 py-10 backdrop-blur-sm no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-key-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#0B1423] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="admin-key-title" className="font-display text-lg font-bold text-white">
              Admin · API Key
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              The key is stored in the server memory only. The browser never sees the full key.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin panel"
            className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-slate-300 transition-colors hover:border-amber-400 hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Current key status */}
        <div className="mt-5 rounded-xl border border-slate-700/70 bg-[#101A2E] p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current key</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                keyBroken || apiMissing
                  ? 'bg-red-500/15 text-red-300'
                  : status?.configured
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-slate-600/30 text-slate-300'
              }`}
            >
              {isLoadingStatus
                ? 'Checking…'
                : apiMissing
                  ? 'API not reachable'
                  : status?.exhausted
                  ? 'Tokens used up'
                  : status?.invalid
                    ? 'Key not valid'
                    : status?.configured
                      ? 'Key works'
                      : 'No key set'}
            </span>
          </div>

          <dl className="mt-3 space-y-1.5 text-xs text-slate-400">
            <div className="flex justify-between gap-3">
              <dt>Key</dt>
              <dd className="font-mono text-slate-200">{status?.maskedKey ?? '—'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Source</dt>
              <dd className="text-slate-200">
                {status?.source === 'admin' ? 'Entered by admin' : 'Server environment'}
              </dd>
            </div>
            {status?.exhaustedAt && (
              <div className="flex justify-between gap-3">
                <dt>Used up at</dt>
                <dd className="text-slate-200">{new Date(status.exhaustedAt).toLocaleString()}</dd>
              </div>
            )}
            {status?.invalidAt && (
              <div className="flex justify-between gap-3">
                <dt>Rejected at</dt>
                <dd className="text-slate-200">{new Date(status.invalidAt).toLocaleString()}</dd>
              </div>
            )}
          </dl>

          {(status?.exhausted || status?.invalid) && (status.detail || status.invalidDetail) && (
            <p className="mt-3 break-words rounded-lg bg-red-500/10 p-2 text-[11px] text-red-200">
              {status.exhausted ? status.detail : status.invalidDetail}
            </p>
          )}

          {apiMissing && (
            <p className="mt-3 rounded-lg bg-red-500/10 p-2 text-[11px] text-red-200">
              The site server did not answer. The API may not be deployed. Ask the site owner to check
              the Vercel deployment.
            </p>
          )}

          <button
            type="button"
            onClick={onRefreshStatus}
            disabled={isLoadingStatus}
            className="mt-3 rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400 hover:text-white disabled:opacity-50 cursor-pointer"
          >
            Check status again
          </button>
        </div>

        {/* Key form */}
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (isSaving) return;
            onSubmitKey(keyInput.trim());
          }}
        >
          <label htmlFor="admin-api-key" className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
            New API key
          </label>
          <input
            id="admin-api-key"
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            disabled={isSaving}
            placeholder="Paste the new Gemini API key"
            className="mt-2 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />

          {status && !keyBroken && !isLoadingStatus && (
            <p className="mt-2 text-[11px] text-slate-400">
              A working key is already set. A new key replaces it after one small test request.
            </p>
          )}

          {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
          {notice && <p className="mt-2 text-xs text-emerald-300">{notice}</p>}

          <button
            type="submit"
            disabled={isSaving || keyInput.trim().length === 0}
            className="mt-4 w-full rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSaving ? 'Testing key…' : 'Save key'}
          </button>
        </form>
      </div>
    </div>
  );
}
