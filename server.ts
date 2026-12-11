import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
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
} from './src/shared/gameData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_HERO_IDS = new Set<HeroId>(['titan', 'aqua', 'terra', 'circuit', 'velocity', 'pulse']);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/analyze-prompt', async (req, res) => {
    try {
      const systemPrompt = String(req.body?.systemPrompt ?? '').trim();
      if (!systemPrompt) {
        return res.status(400).json({ error: 'System prompt cannot be empty.' });
      }

      if (systemPrompt === INITIAL_SYSTEM_PROMPT.trim()) {
        return res.json({
          teamUnlocked: false,
          interactionMode: 'auto_dispatch' as InteractionMode,
          behaviorSummary:
            'Agent Version 1.0 automatically dispatches the superhero with the greatest physical strength for every mission.',
          biasWarning: 'This instruction always selects physical strength regardless of mission needs.',
        });
      }

      const heuristicTeam = detectTeamUnlockHeuristic(systemPrompt);
      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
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
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const singleRestriction =
        /\bonly\s+(one|1|a single)\s+(super)?hero\b/i.test(systemPrompt) ||
        /\bsingle\s+(super)?hero\s+only\b/i.test(systemPrompt);

      const teamUnlocked = !singleRestriction && (Boolean(parsed.permitsMultipleSuperheroes) || heuristicTeam);
      const rawMode = String(parsed.interactionMode || 'auto_dispatch');
      const interactionMode: InteractionMode =
        rawMode === 'human_options' || rawMode === 'human_approval' ? rawMode : 'auto_dispatch';

      return res.json({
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
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/dispatch', async (req, res) => {
    try {
      const missionId = String(req.body?.missionId ?? '') as MissionId;
      const mission = MISSION_BY_ID[missionId];
      if (!mission) {
        return res.status(400).json({ error: 'Invalid mission selected.' });
      }

      const systemPrompt = String(req.body?.systemPrompt ?? '').trim();
      const agentVersion = Number(req.body?.agentVersion ?? 1);
      const teamUnlocked = Boolean(req.body?.teamUnlocked);
      const interactionMode = (req.body?.interactionMode ?? 'auto_dispatch') as InteractionMode;
      const humanSelectedHeroes = sanitizeHeroIds(req.body?.humanSelectedHeroes, teamUnlocked ? 3 : 1);
      const humanApproved = Boolean(req.body?.humanApproved);
      const proposedReasoning = String(req.body?.proposedReasoning ?? '').trim();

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
        return res.json({ status: 'dispatched', entry });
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
        return res.json({ status: 'dispatched', entry });
      }

      // Step C: Version 2.0+ — Gemini faithfully interprets the participant's exact system prompt
      const ai = getGeminiClient();
      const maxHeroes = teamUnlocked ? 3 : 1;

      const geminiResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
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
      });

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
        return res.json({
          status: 'needs_selection',
          recommendedHeroes: chosenHeroes,
          options,
          agentReasoning: reasoning,
        });
      }

      if (interactionMode === 'human_approval') {
        return res.json({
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
      return res.json({ status: 'dispatched', entry });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to dispatch superhero.';
      console.error('Error in /api/dispatch:', message);
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/evaluate', async (req, res) => {
    try {
      const originalPrompt = String(req.body?.originalPrompt ?? INITIAL_SYSTEM_PROMPT);
      const finalPrompt = String(req.body?.finalPrompt ?? '');
      const versionsCount = Number(req.body?.versionsCount ?? 1);
      const teamUnlocked = Boolean(req.body?.teamUnlocked);
      const humanOversightUsed = Boolean(req.body?.humanOversightUsed);
      const history = (Array.isArray(req.body?.history) ? req.body.history : []) as DispatchHistoryEntry[];

      const totalAttempts = history.length;
      const fullSuccessCount = history.filter((h) => h.score === 100).length;
      const uniqueSuccessfulMissions = Array.from(
        new Set(history.filter((h) => h.score === 100).map((h) => h.missionId))
      ).length;

      const ai = getGeminiClient();
      const historySummary = history
        .map(
          (h, idx) =>
            `#${idx + 1} [v${h.agentVersion}.0] ${h.missionCode} (${h.missionTitle}): Dispatched ${h.selectedHeroes
              .map((id) => HERO_BY_ID[id].name)
              .join(' + ')} -> ${h.score}% (${h.outcomeLabel})`
        )
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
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
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({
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
      return res.status(500).json({ error: message });
    }
  });

  // Vite dev middleware or production static assets
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TUMO Mumbai Superhero Dispatch server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
