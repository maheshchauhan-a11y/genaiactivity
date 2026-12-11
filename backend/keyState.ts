import { createHash } from 'node:crypto';
import { getStore, type Store } from '@netlify/blobs';

// ---------------------------------------------------------------------------
// API key state (admin key rotation)
//
// Netlify Functions keep nothing in memory between requests, so the key an
// admin enters and the "used up" / "not valid" flags live in Netlify Blobs.
// When Blobs is not available (plain `npm run dev` without the Netlify CLI),
// the state falls back to process memory.
//
// The browser never receives the key itself, only a masked preview.
// ---------------------------------------------------------------------------

type KeyProblem = { at: string; detail: string };

type StoredKeyState = {
  adminApiKey: string | null;
  // Fingerprint of the key the problem flags below belong to. If the active key
  // changes (for example the environment variable was updated), old flags no
  // longer apply and are ignored.
  flaggedKey: string | null;
  exhausted: KeyProblem | null;
  invalid: KeyProblem | null;
};

export type KeyStatus = {
  configured: boolean;
  source: 'admin' | 'environment' | null;
  maskedKey: string | null;
  exhausted: boolean;
  exhaustedAt: string | null;
  detail: string | null;
  invalid: boolean;
  invalidAt: string | null;
  invalidDetail: string | null;
  canChangeKey: boolean;
};

const STORE_NAME = 'admin-api-key';
const STATE_KEY = 'state';

const EMPTY_STATE: StoredKeyState = {
  adminApiKey: null,
  flaggedKey: null,
  exhausted: null,
  invalid: null,
};

let memoryState: StoredKeyState = { ...EMPTY_STATE };
let blobsUnavailable = false;

function openStore(): Store | null {
  if (blobsUnavailable) return null;
  try {
    return getStore({ name: STORE_NAME, consistency: 'strong' });
  } catch {
    blobsUnavailable = true;
    console.warn('Netlify Blobs is not available here. API key state is kept in memory only.');
    return null;
  }
}

async function readState(): Promise<StoredKeyState> {
  const store = openStore();
  if (!store) return memoryState;
  try {
    const saved = (await store.get(STATE_KEY, { type: 'json' })) as Partial<StoredKeyState> | null;
    return { ...EMPTY_STATE, ...(saved ?? {}) };
  } catch (err) {
    console.error('Could not read the API key state:', err instanceof Error ? err.message : err);
    return memoryState;
  }
}

async function writeState(state: StoredKeyState): Promise<void> {
  memoryState = state;
  const store = openStore();
  if (!store) return;
  await store.setJSON(STATE_KEY, state);
}

function fingerprint(key: string): string {
  return createHash('sha256').update(key).digest('hex').slice(0, 16);
}

function envKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  return key ? key : null;
}

function activeKeyFrom(state: StoredKeyState): string | null {
  return state.adminApiKey ?? envKey();
}

/** Problem flags that apply to the key in use right now. */
function currentProblems(state: StoredKeyState) {
  const key = activeKeyFrom(state);
  if (!key || state.flaggedKey !== fingerprint(key)) {
    return { exhausted: null, invalid: null };
  }
  return { exhausted: state.exhausted, invalid: state.invalid };
}

function maskKey(key: string | null): string | null {
  if (!key) return null;
  if (key.length <= 8) return '••••';
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

function statusFrom(state: StoredKeyState): KeyStatus {
  const activeKey = activeKeyFrom(state);
  const configured = Boolean(activeKey);
  const { exhausted, invalid } = currentProblems(state);
  return {
    configured,
    source: !configured ? null : state.adminApiKey ? 'admin' : 'environment',
    maskedKey: maskKey(activeKey),
    exhausted: Boolean(exhausted),
    exhaustedAt: exhausted?.at ?? null,
    detail: exhausted?.detail ?? null,
    invalid: Boolean(invalid),
    invalidAt: invalid?.at ?? null,
    invalidDetail: invalid?.detail ?? null,
    // A new key is needed when the key is gone, rejected, or out of tokens.
    canChangeKey: !configured || Boolean(exhausted) || Boolean(invalid),
  };
}

export async function getActiveApiKey(): Promise<{ key: string | null; source: KeyStatus['source'] }> {
  const state = await readState();
  const key = activeKeyFrom(state);
  return { key, source: !key ? null : state.adminApiKey ? 'admin' : 'environment' };
}

export async function getKeyStatus(): Promise<KeyStatus> {
  return statusFrom(await readState());
}

// Google sends a long JSON error. Keep a short, readable sentence for the panel.
function shortDetail(raw: string): string {
  const match = raw.match(/"message"\s*:\s*"([^"]{1,300})"/);
  const text = (match ? match[1] : raw).trim();
  return text.length > 200 ? `${text.slice(0, 200)}…` : text;
}

/**
 * Flags a key as used up or not valid. The key that failed is passed in so a
 * slow failing request can't flag a key the admin has just replaced.
 */
export async function markKeyProblem(kind: 'exhausted' | 'invalid', failedKey: string, detail: string) {
  const state = await readState();
  if (activeKeyFrom(state) !== failedKey) return;
  const fp = fingerprint(failedKey);
  const sameKey = state.flaggedKey === fp;
  const problem = { at: new Date().toISOString(), detail: shortDetail(detail) };
  await writeState({
    ...state,
    flaggedKey: fp,
    exhausted: kind === 'exhausted' ? problem : sameKey ? state.exhausted : null,
    invalid: kind === 'invalid' ? problem : sameKey ? state.invalid : null,
  });
}

/** Clears the flags after a request with the key works again (for example once the quota resets). */
export async function markKeyWorking(workingKey: string) {
  const state = await readState();
  if (activeKeyFrom(state) !== workingKey) return;
  const { exhausted, invalid } = currentProblems(state);
  if (!exhausted && !invalid) return;
  await writeState({ ...state, flaggedKey: null, exhausted: null, invalid: null });
}

export async function saveAdminKey(newKey: string): Promise<KeyStatus> {
  const state: StoredKeyState = { adminApiKey: newKey, flaggedKey: null, exhausted: null, invalid: null };
  await writeState(state);
  return statusFrom(state);
}
