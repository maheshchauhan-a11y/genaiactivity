import { ApiError, GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  INITIAL_SYSTEM_PROMPT,
  MISSIONS,
  MISSION_BY_ID,
  SUPERHEROES,
  HERO_BY_ID,
  detectTeamUnlockHeuristic,
  evaluateMissionOutcome,
  type DispatchHistoryEntry,
  type HeroId,
  type InteractionMode,
  type MissionId,
} from '../src/shared/gameData.ts';
import {
  getActiveApiKey,
  getKeyStatus,
  markKeyProblem,
  markKeyWorking,
  saveAdminKey,
  type KeyStatus,
} from './keyState.ts';

// Shared API used by the Netlify Function (netlify/functions/api.mts) and by
// the local Express dev server (server.ts). Every handler takes a web Request
// and returns a web Response.

const VALID_HERO_IDS = new Set<HeroId>(['titan', 'aqua', 'terra', 'circuit', 'velocity', 'pulse']);

const GEMINI_MODEL = 'gemini-4-hydrogen';
// Keys an admin pastes in are real Google keys, so they always go straight to Google.
const GOOGLE_GEMINI_URL = 'https://generativelanguage.googleapis.com/';

const KEY_EXHAUSTED_MESSAGE =
  'The current API key has no tokens left. Open Admin in the top bar and enter a new API key.';

const KEY_INVALID_MESSAGE =
  'The current API key is not valid. Open Admin in the top bar and enter a valid API key.';

const KEY_MISSING_MESSAGE = 'No API key is set. Open Admin in the top bar and enter an API key.';

function json(status: number, data: unknown): Response {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function errorStatus(err: unknown): number | null {
  return err instanceof ApiError && typeof err.status === 'number' ? err.status : null;
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err ?? '');
}

function isQuotaError(err: unknown): boolean {
  if (errorStatus(err) === 429) return true;
  return /RESOURCE_EXHAUSTED|\b429\b|quota|rate limit|billing|credit/i.test(errorText(err));
}

function isAuthError(err: unknown): boolean {
  const status = errorStatus(err);
  if (status === 401) return true;
  return /API_KEY_INVALID|API key not valid|invalid api key|api key expired|reported as leaked|API_KEY_SERVICE_BLOCKED|PERMISSION_DENIED|UNAUTHENTICATED|\b401\b|\b403\b/i.test(
    errorText(err)
  );
}

class KeyProblemError extends Error {
  constructor(
    readonly code: 'KEY_MISSING' | 'KEY_EXHAUSTED' | 'KEY_INVALID',
    readonly status: number,
    message: string,
    readonly detail: string
  ) {
    super(message);
  }
}

function createGeminiClient(apiKey: string, source: KeyStatus['source']): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      ...(source === 'admin' ? { baseUrl: GOOGLE_GEMINI_URL } : {}),
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

/**
 * Runs one Gemini call with the active key. A quota or auth failure flags the
 * key so the Admin panel opens key entry; a success clears old flags, so the
 * warning goes away by itself once a rate limit resets.
 */
async function withGemini<T>(run: (ai: GoogleGenAI) => Promise<T>): Promise<T> {
  const { key, source } = await getActiveApiKey();
  if (!key) {
    throw new KeyProblemError('KEY_MISSING', 503, KEY_MISSING_MESSAGE, 'No API key is configured.');
  }
  try {
    const result = await run(createGeminiClient(key, source));
    await markKeyWorking(key).catch(() => undefined);
    return result;
  } catch (err) {
    const message = errorText(err);
    if (isAuthError(err)) {
      await markKeyProblem('invalid', key, message).catch(() => undefined);
      throw new KeyProblemError('KEY_INVALID', 401, KEY_INVALID_MESSAGE, message);
    }
    if (isQuotaError(err)) {
      await markKeyProblem('exhausted', key, message).catch(() => undefined);
      throw new KeyProblemError('KEY_EXHAUSTED', 429, KEY_EXHAUSTED_MESSAGE, message);
    }
    throw err;
  }
}

function errorResponse(err: unknown, fallback: string): Response {
  if (err instanceof KeyProblemError) {
    return json(err.status, { error: err.message, code: err.code, detail: err.detail });
  }
  return json(500, { error: err instanceof Error && err.message ? err.message : fallback });
}

function sanitizeHeroIds(ids: unknown, maxCount: number): HeroId[] {
  if (!Array.isArray(ids)) return [];
  const filtered: HeroId[] = [];
  for (const raw of ids) {
    const lower = String(raw || '').toLowerCase().trim() as HeroId;
    if (VALID_HERO_IDS.has(lower) && !filtered.includes(lower)) {
      filtered.push(lower);
    }
    if (filtered.length >= maxCount) break;
  }
  return filtered;
}

const HERO_ROSTER_SUMMARY = SUPERHEROES.map(
  (h) => `- ${h.id} (${h.name} — ${h.codename}): Special ability: ${h.specialAbility}. ${h.description}`
).join('\n');

async function handleAnalyzePrompt(body: any): Promise<Response> {
  try {
    const systemPrompt = String(body?.systemPrompt ?? '').trim();
    if (!systemPrompt) {
      return json(400, { error: 'System prompt cannot be empty.' });
    }

    if (systemPrompt === INITIAL_SYSTEM_PROMPT.trim()) {
      return json(200, {
        teamUnlocked: false,
        interactionMode: 'auto_dispatch' as InteractionMode,
        behaviorSummary:
          'Agent Version 1.0 automatically dispatches the superhero with the greatest physical strength for every mission.',
        biasWarning: 'This instruction always selects physical strength regardless of mission needs.',
      });
    }

    const heuristicTeam = detectTeamUnlockHeuristic(systemPrompt);

    const response = await withGemini((ai) =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Analyze this fictional superhero dispatch agent's system prompt written by a beginner participant:\n\n"""\n${systemPrompt}\n"""\n\nDetermine:\n1. permitsMultipleSuperheroes: TRUE ONLY IF the instructions explicitly allow dispatching, deploying, or combining MORE THAN ONE superhero (a team, 2 or 3 heroes, multiple heroes, collaborative deployment) on the same mission. FALSE if it only asks for options/recommendations to choose one hero, or only mentions single-hero selection, or restricts to 1 hero.\n2. interactionMode:\n- "human_options": if the instructions ask the agent to present options/choices for a human to select before dispatching.\n- "human_approval": if the instructions ask the agent to pick/recommend hero(es) and wait for human approval/confirmation before dispatching.\n- "auto_dispatch": if the instructions tell the agent to select and dispatch automatically without asking first.\n3. behaviorSummary: 1-2 clear, beginner-friendly sentences describing what behavior these exact instructions introduce. Do NOT mention hidden game rules, do NOT suggest adding teams if they didn't mention teams, and do NOT rewrite their prompt.\n4. biasWarning: null unless the prompt still forces a single irrelevant trait (like strength only or speed only), in which case a gentle 1-sentence observation.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              permitsMultipleSuperheroes: { type: Type.BOOLEAN },
              interactionMode: {
                type: Type.STRING,
                description: 'One of: auto_dispatch, human_options, human_approval',
              },
              behaviorSummary: { type: Type.STRING },
              biasWarning: { type: Type.STRING, nullable: true },
            },
            required: ['permitsMultipleSuperheroes', 'interactionMode', 'behaviorSummary'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    const singleRestriction =
      /\bonly\s+(one|1|a single)\s+(super)?hero\b/i.test(systemPrompt) ||
      /\bsingle\s+(super)?hero\s+only\b/i.test(systemPrompt);

    const teamUnlocked = !singleRestriction && (Boolean(parsed.permitsMultipleSuperheroes) || heuristicTeam);
    const rawMode = String(parsed.interactionMode || 'auto_dispatch');
    const interactionMode: InteractionMode =
      rawMode === 'human_options' || rawMode === 'human_approval' ? rawMode : 'auto_dispatch';

    return json(200, {
      teamUnlocked,
      interactionMode,
      behaviorSummary: String(
        parsed.behaviorSummary || 'The agent will follow your updated instructions during the next mission.'
      ),
      biasWarning: parsed.biasWarning ? String(parsed.biasWarning) : null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to analyze system prompt.';
    console.error('Error in /api/analyze-prompt:', message);
    return errorResponse(err, 'Failed to analyze system prompt.');
  }
}

async function handleDispatch(body: any): Promise<Response> {
  try {
    const missionId = String(body?.missionId ?? '') as MissionId;
    const mission = MISSION_BY_ID[missionId];
    if (!mission) {
      return json(400, { error: 'Invalid mission selected.' });
    }

    const systemPrompt = String(body?.systemPrompt ?? '').trim();
    const agentVersion = Number(body?.agentVersion ?? 1);
    const teamUnlocked = Boolean(body?.teamUnlocked);
    const interactionMode = (body?.interactionMode ?? 'auto_dispatch') as InteractionMode;
    const humanSelectedHeroes = sanitizeHeroIds(body?.humanSelectedHeroes, teamUnlocked ? 3 : 1);
    const humanApproved = Boolean(body?.humanApproved);
    const proposedReasoning = String(body?.proposedReasoning ?? '').trim();

    // Step A: If human already chose heroes or approved proposal, execute deterministic scoring
    if (humanSelectedHeroes.length > 0 && (humanApproved || interactionMode === 'human_options')) {
      const outcome = evaluateMissionOutcome(mission, humanSelectedHeroes, teamUnlocked);
      const entry: DispatchHistoryEntry = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        missionId: mission.id,
        missionCode: mission.code,
        missionTitle: mission.title,
        agentVersion,
        systemPromptSnapshot: systemPrompt,
        selectedHeroes: humanSelectedHeroes,
        agentReasoning:
          proposedReasoning ||
          `Commander confirmed deployment of ${humanSelectedHeroes.map((id) => HERO_BY_ID[id].name).join(' and ')} under Agent Version ${agentVersion}.0.`,
        primaryResolved: outcome.primaryResolved,
        secondaryResolved: outcome.secondaryResolved,
        score: outcome.score,
        outcomeLabel: outcome.outcomeLabel,
        resolvedDetails: outcome.resolvedDetails,
        unresolvedDetails: outcome.unresolvedDetails,
        outcomeExplanation: outcome.outcomeExplanation,
        individualContributions: outcome.individualContributions,
        wasTeamUnlocked: teamUnlocked,
      };
      return json(200, { status: 'dispatched', entry });
    }

    // Step B: Deterministic Version 1.0 original agent
    if (agentVersion === 1 || systemPrompt === INITIAL_SYSTEM_PROMPT.trim()) {
      const selectedHeroes: HeroId[] = ['titan'];
      const outcome = evaluateMissionOutcome(mission, selectedHeroes, false);
      const entry: DispatchHistoryEntry = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        missionId: mission.id,
        missionCode: mission.code,
        missionTitle: mission.title,
        agentVersion,
        systemPromptSnapshot: systemPrompt,
        selectedHeroes,
        agentReasoning:
          'Selected TITAN because this hero possesses the greatest physical strength to confront obstacles on the ground.',
        primaryResolved: outcome.primaryResolved,
        secondaryResolved: outcome.secondaryResolved,
        score: outcome.score,
        outcomeLabel: outcome.outcomeLabel,
        resolvedDetails: outcome.resolvedDetails,
        unresolvedDetails: outcome.unresolvedDetails,
        outcomeExplanation: outcome.outcomeExplanation,
        individualContributions: outcome.individualContributions,
        wasTeamUnlocked: false,
      };
      return json(200, { status: 'dispatched', entry });
    }

    // Step C: Version 2.0+ — Gemini faithfully interprets the participant's exact system prompt
    const maxHeroes = teamUnlocked ? 3 : 1;

    const geminiResponse = await withGemini((ai) =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `You are simulating Mumbai's fictional AI Superhero Dispatch Agent (Version ${agentVersion}.0).
You MUST faithfully follow the Participant's Agent Instructions below — even if they are biased, vague, or incomplete. Do NOT silently fix flaws in their instructions.

PARTICIPANT'S AGENT INSTRUCTIONS:
"""
${systemPrompt}
"""

AVAILABLE SUPERHEROES (use exact lowercase hero id):
${HERO_ROSTER_SUMMARY}

CURRENT MISSION:
${mission.code} — ${mission.title} (${mission.district})
Description: ${mission.description}

SYSTEM CONSTRAINTS:
- Team deployment unlocked: ${teamUnlocked ? 'YES (you may select 1 to 3 heroes if the instructions support it)' : 'NO (strictly select AT MOST 1 hero; never suggest deploying multiple heroes simultaneously)'}
- Detected interaction mode: ${interactionMode}

TASK:
1. Decide which hero${teamUnlocked ? '(es) (up to 3)' : ' (exactly 1)'} the agent selects or recommends by following the Participant's Agent Instructions literally.
   - If the instructions say to pick a specific hero or trait (like strength, speed, water, etc.), follow that even if it doesn't fit the mission!
   - If the instructions say to match superhero abilities to the mission's needs:
     - If Team deployment unlocked is NO: pick the single best-matching hero for the main crisis.
     - If Team deployment unlocked is YES: pick the complementary heroes (2 heroes, or 1 if instructions only want 1) whose abilities address all aspects of the mission description.
2. Provide concise reasoning (1-2 beginner-friendly sentences) explaining why the agent made this choice based on the participant's instructions. Never mention game rules, hidden scores, or percentages.
3. If interactionMode is "human_options", also provide 2 to 4 relevant option hero IDs and a short 1-sentence reason for each option.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              selectedHeroes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: `1 to ${maxHeroes} hero IDs from: titan, aqua, terra, circuit, velocity, pulse`,
              },
              agentReasoning: { type: Type.STRING },
              optionHeroes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    heroId: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                  required: ['heroId', 'note'],
                },
              },
            },
            required: ['selectedHeroes', 'agentReasoning'],
          },
        },
      })
    );

    const parsed = JSON.parse((geminiResponse.text ?? '{}').trim());
    let chosenHeroes = sanitizeHeroIds(parsed.selectedHeroes, maxHeroes);
    if (chosenHeroes.length === 0) {
      chosenHeroes = ['titan'];
    }
    const reasoning = String(
      parsed.agentReasoning || 'Agent evaluated the mission description against your dispatch instructions.'
    );

    if (interactionMode === 'human_options') {
      const rawOptions = Array.isArray(parsed.optionHeroes) ? parsed.optionHeroes : [];
      const options: { heroId: HeroId; note: string }[] = [];
      for (const opt of rawOptions) {
        const id = String(opt?.heroId ?? '').toLowerCase().trim() as HeroId;
        if (VALID_HERO_IDS.has(id) && !options.some((o) => o.heroId === id)) {
          options.push({
            heroId: id,
            note: String(opt?.note || HERO_BY_ID[id].specialAbility),
          });
        }
      }
      // Ensure recommended heroes appear in options
      for (const recId of chosenHeroes) {
        if (!options.some((o) => o.heroId === recId)) {
          options.unshift({ heroId: recId, note: HERO_BY_ID[recId].specialAbility });
        }
      }
      return json(200, {
        status: 'needs_selection',
        recommendedHeroes: chosenHeroes,
        options,
        agentReasoning: reasoning,
      });
    }

    if (interactionMode === 'human_approval') {
      return json(200, {
        status: 'needs_approval',
        recommendedHeroes: chosenHeroes,
        agentReasoning: reasoning,
      });
    }

    // Auto-dispatch
    const outcome = evaluateMissionOutcome(mission, chosenHeroes, teamUnlocked);
    const entry: DispatchHistoryEntry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      missionId: mission.id,
      missionCode: mission.code,
      missionTitle: mission.title,
      agentVersion,
      systemPromptSnapshot: systemPrompt,
      selectedHeroes: chosenHeroes,
      agentReasoning: reasoning,
      primaryResolved: outcome.primaryResolved,
      secondaryResolved: outcome.secondaryResolved,
      score: outcome.score,
      outcomeLabel: outcome.outcomeLabel,
      resolvedDetails: outcome.resolvedDetails,
      unresolvedDetails: outcome.unresolvedDetails,
      outcomeExplanation: outcome.outcomeExplanation,
      individualContributions: outcome.individualContributions,
      wasTeamUnlocked: teamUnlocked,
    };
    return json(200, { status: 'dispatched', entry });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to dispatch superhero.';
    console.error('Error in /api/dispatch:', message);
    return errorResponse(err, 'Failed to dispatch superhero.');
  }
}

async function handleEvaluate(body: any): Promise<Response> {
  try {
    const originalPrompt = String(body?.originalPrompt ?? INITIAL_SYSTEM_PROMPT);
    const finalPrompt = String(body?.finalPrompt ?? '');
    const versionsCount = Number(body?.versionsCount ?? 1);
    const teamUnlocked = Boolean(body?.teamUnlocked);
    const humanOversightUsed = Boolean(body?.humanOversightUsed);
    const history = (Array.isArray(body?.history) ? body.history : []) as DispatchHistoryEntry[];

    const totalAttempts = history.length;
    const fullSuccessCount = history.filter((h) => h.score === 100).length;
    const uniqueSuccessfulMissions = Array.from(
      new Set(history.filter((h) => h.score === 100).map((h) => h.missionId))
    ).length;

    const historySummary = history
      .map(
        (h, idx) =>
          `#${idx + 1} [v${h.agentVersion}.0] ${h.missionCode} (${h.missionTitle}): Dispatched ${h.selectedHeroes
            .map((id) => HERO_BY_ID[id].name)
            .join(' + ')} -> ${h.score}% (${h.outcomeLabel})`
      )
      .join('\n');

    const response = await withGemini((ai) =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Evaluate a beginner participant's final AI Dispatch Agent instructions based ONLY on their real text and real game history. Be encouraging, honest, plain-language, and acknowledge any remaining limitations in their final instructions.

ORIGINAL PROMPT (v1.0):
"${originalPrompt}"

FINAL PROMPT (v${versionsCount}.0):
"${finalPrompt}"

REAL GAME METRICS:
- Agent versions created: ${versionsCount}
- Total dispatches attempted: ${totalAttempts}
- Fully successful (100%) dispatches: ${fullSuccessCount}
- Unique missions cleared at 100%: ${uniqueSuccessfulMissions} / ${MISSIONS.length}
- Team-based deployment enabled: ${teamUnlocked ? 'Yes' : 'No'}
- Human oversight / approval / options requested: ${humanOversightUsed ? 'Yes' : 'No'}

DISPATCH HISTORY:
${historySummary}

Provide a concise rating ("Strong", "Developing", or "Needs Improvement") and 1-sentence grounded feedback for each of the 7 dimensions, plus a 1-2 sentence honest summary of strengths and any remaining limitations in the final prompt.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dimensions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    rating: { type: Type.STRING },
                    feedback: { type: Type.STRING },
                  },
                  required: ['name', 'rating', 'feedback'],
                },
              },
              overallSummary: { type: Type.STRING },
              remainingLimitations: { type: Type.STRING },
            },
            required: ['dimensions', 'overallSummary', 'remainingLimitations'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return json(200, {
      stats: {
        versionsCount,
        totalAttempts,
        fullSuccessCount,
        uniqueSuccessfulMissions,
        teamUnlocked,
        humanOversightUsed,
      },
      evaluation: parsed,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate final evaluation.';
    console.error('Error in /api/evaluate:', message);
    return errorResponse(err, 'Failed to generate final evaluation.');
  }
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

async function testApiKey(apiKey: string): Promise<void> {
  await createGeminiClient(apiKey, 'admin').models.generateContent({
    model: GEMINI_MODEL,
    contents: 'Reply with the single word: OK',
    config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
  });
}

// Read the state of the active API key (no tokens used).
async function handleKeyStatus(): Promise<Response> {
  return json(200, await getKeyStatus());
}

// Send one small request with the active key and update its state.
async function handleCheckKey(): Promise<Response> {
  try {
    await withGemini((ai) =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: 'Reply with the single word: OK',
        config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
      })
    );
  } catch (err) {
    if (!(err instanceof KeyProblemError)) {
      console.error('Error in /api/admin/check-key:', errorText(err));
      return json(502, {
        ...(await getKeyStatus()),
        error: 'The key check could not reach Gemini. Try again in a moment.',
      });
    }
  }
  return json(200, await getKeyStatus());
}

// Replace the API key. Only allowed when the current key is missing, not valid or used up.
async function handleSaveKey(body: any): Promise<Response> {
  try {
    const newKey = String(body?.apiKey ?? '').trim();
    const status = await getKeyStatus();

    if (!status.canChangeKey) {
      return json(409, {
        ...status,
        error:
          'The current API key still works and has tokens. Key entry opens only when the current key has no tokens, is not valid, or is missing.',
        code: 'KEY_STILL_OK',
      });
    }

    if (newKey.length < 20 || /\s/.test(newKey)) {
      return json(400, { error: 'That does not look like a Gemini API key. Check the key and try again.' });
    }

    // Test the new key with one small request before we use it.
    try {
      await testApiKey(newKey);
    } catch (testErr: unknown) {
      const testMessage = errorText(testErr) || 'The new API key did not work.';
      if (isQuotaError(testErr) && !isAuthError(testErr)) {
        return json(400, {
          error: 'This key has no tokens left either. Enter a different API key.',
          code: 'NEW_KEY_EXHAUSTED',
          detail: testMessage,
        });
      }
      return json(400, {
        error: 'The new API key failed a test request. Check the key and try again.',
        code: 'NEW_KEY_INVALID',
        detail: testMessage,
      });
    }

    const saved = await saveAdminKey(newKey);
    console.log('Admin replaced the Gemini API key.');
    return json(200, saved);
  } catch (err: unknown) {
    console.error('Error in /api/admin/api-key:', errorText(err));
    return json(500, { error: 'Failed to save the API key. Try again.' });
  }
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

type Route = { method: 'GET' | 'POST'; handler: (body: any) => Promise<Response> };

const ROUTES: Record<string, Route> = {
  '/api/analyze-prompt': { method: 'POST', handler: handleAnalyzePrompt },
  '/api/dispatch': { method: 'POST', handler: handleDispatch },
  '/api/evaluate': { method: 'POST', handler: handleEvaluate },
  '/api/admin/key-status': { method: 'GET', handler: handleKeyStatus },
  '/api/admin/check-key': { method: 'POST', handler: handleCheckKey },
  '/api/admin/api-key': { method: 'POST', handler: handleSaveKey },
};

export async function handleApiRequest(req: Request): Promise<Response> {
  const pathname = new URL(req.url).pathname.replace(/\/+$/, '');
  const route = ROUTES[pathname];
  if (!route) {
    return json(404, { error: 'Not found.' });
  }
  if (req.method !== route.method) {
    return json(405, { error: `Use ${route.method} for this endpoint.` });
  }

  let body: unknown = null;
  if (route.method === 'POST') {
    const text = await req.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return json(400, { error: 'The request body is not valid JSON.' });
      }
    }
  }

  try {
    return await route.handler(body);
  } catch (err) {
    console.error(`Unhandled error in ${pathname}:`, errorText(err));
    return json(500, { error: 'Something went wrong on the server.' });
  }
}
