import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const VALID_WORLD_REGIONS = [
  'east_africa',
  'southern_africa',
  'central_west_africa',
  'north_africa_nile',
  'middle_east',
  'europe',
  'central_north_asia',
  'south_east_asia',
  'south_america_andes',
  'south_america_amazon',
  'north_america',
  'arctic',
] as const;

const VALID_ERAS = [
  'pleistocene_ice_age',
  'early_holocene',
  'neolithic_bronze',
  'ancient_historic',
] as const;

const VALID_SETTING_MODES = [
  'prehistoric_living',
  'burial_reconstruction',
  'settlement_daily',
  'modern_excavation',
] as const;

const VALID_ACCURACY_TIERS = [
  'A_documented_evidence',
  'B_scientific_reconstruction',
  'C_plausible_interpretation',
] as const;

const VALID_ACTION_MODES = [
  'walk_slow',
  'walk_look_around',
  'stop_observe',
  'look_thoughtful',
  'look_tired',
  'wipe_sweat',
  'sit_rock',
  'rest_tree',
  'look_horizon',
  'observe_wildlife',
  'stand_up_resume',
  'track_footprints',
  'run_journey',
  'sleep_wake_shelter',
  'seek_privacy',
  'examine_natural_materials',
  'collect_water',
  'wash_riverbank',
  'groom_hair',
  'care_teeth',
  'community_campsite',
  'sleep_cramp_shelter',
  'cramp_pain',
  'group_walk_struggle',
  'twist_fibres',
  'wash_clothes_stream',
  'dry_clothes_shelter',
  'archaeology_compare',
  'egypt_papyri',
  'closing_reflection',
] as const;

const VALID_EXPRESSIONS = [
  'determined',
  'curious',
  'alert',
  'fear',
  'confident',
  'happy',
  'surprised',
  'sad',
  'thoughtful',
  'confused',
  'embarrassed',
  'disgusted',
  'relieved',
  'concentrating',
  'tired',
  'pain',
  'satisfied',
] as const;

const VALID_FRAMINGS = [
  'wide_establishing',
  'gentle_tracking',
  'slow_zoom',
  'side_view',
  'wide_scale',
  'closer_character',
  'aerial_establishing',
  'extreme_closeup',
  'front_tracking',
  'over_shoulder',
  'pull_back_reveal',
  'camera_orbit',
  'object_focus',
] as const;

const VALID_PROPS = [
  'none',
  'shepherd_staff',
  'scroll',
  'bread_loaf',
  'clay_jar',
  'oil_lamp',
  'olive_branch',
  'fishing_net',
  'water_container',
] as const;

const VALID_ZONES = [
  'campsite',
  'woodland_trail',
  'secluded_thicket',
  'riverbank',
  'clearing',
] as const;

const VALID_TIMES = ['dawn', 'daylight', 'golden_hour', 'dusk', 'firelight'] as const;

interface IncomingSegment {
  sceneNumber?: number;
  sceneId?: string;
  timeRangeLabel?: string;
  narration: string;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze-script', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request body.' });
        return;
      }

      const rawScript = body.rawScript;
      if (typeof rawScript !== 'string' || rawScript.trim().length === 0) {
        res.status(400).json({
          error: 'Please enter a narration script before running AI environment refinement.',
        });
        return;
      }

      if (rawScript.length > 60000) {
        res.status(400).json({
          error: 'Narration script exceeds the 60,000-character limit.',
        });
        return;
      }

      const rawSegmentsInput = Array.isArray(body.segments) ? body.segments : [];
      if (rawSegmentsInput.length > 60) {
        res.status(400).json({ error: 'Too many segments provided (maximum 60).' });
        return;
      }

      const segments: IncomingSegment[] = rawSegmentsInput.map((item, idx) => {
        const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          sceneNumber: typeof rec.sceneNumber === 'number' ? rec.sceneNumber : idx + 1,
          sceneId: typeof rec.sceneId === 'string' ? rec.sceneId.slice(0, 80) : `seg_${idx + 1}`,
          timeRangeLabel:
            typeof rec.timeRangeLabel === 'string' ? rec.timeRangeLabel.slice(0, 40) : '',
          narration: typeof rec.narration === 'string' ? rec.narration : '',
        };
      });

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini AI refinement requires GEMINI_API_KEY in Settings > Secrets. The built-in historical script engine remains active.',
        });
        return;
      }

      const segmentGuide =
        segments.length > 0
          ? segments
              .map(
                (s, i) =>
                  `Scene ${i + 1} (${s.timeRangeLabel || 'segment'}): ${s.narration || '[ambient continuity from overall script]'}`
              )
              .join('\n')
          : rawScript;

      const systemInstruction = `You are the REVELORA Intelligent Biblical Story & Environment Selection Engine: a biblical scholar, first-century Judea & Galilee historical consultant, and animated film director.

Analyze the COMPLETE narration script carefully from start to finish (spanning any passage from Genesis to Revelation, especially the life, ministry, miracles, Passion, and Resurrection of Jesus Christ) and produce a historically authentic, reverent, and visually coherent Environment Planning Document.

CRITICAL RULES:
1. First-Century World Authenticity (NO Modern Israel): Set Gospel narratives strictly in ancient first-century Judea and Galilee (Nazareth, Bethlehem, Capernaum, Sea of Galilee, Bethany, Cana, Jericho, Second Temple Jerusalem, Gethsemane, Golgotha, Garden Tomb). Use limestone buildings, mud-brick houses, olive & fig groves, stone synagogues, and wooden fishing boats—never modern cities, concrete, flags, or Stone Age/prehistoric tropes.
2. Strict Protagonist Character Model Lock: Jesus Christ is a permanent, locked SIMPLE THIN CARTOON STICK FIGURE (small simple peach head with peeking ears, long brown wavy hair, simple dark brown beard/moustache, narrow cream robe with simple half-sleeves, red diagonal sash, thin black-line stick arms and legs, simple peach mitten hands, and simple single-strap sandals). Never redesign Jesus for individual scenes—only change his pose, facial expression, and movement.
3. Regional Ecology & Fauna: Match authentic Near Eastern & Mediterranean flora/fauna (olive trees, fig trees, doves, gazelles, fish, eagles, desert scrubs) or true scriptural regions (Egypt/Nile, Babylon/Euphrates, Judean wilderness). Never invent woolly mammoths, savannah giraffes, or Stone Age tropes.
4. Vary lighting faithfully based on scripture mood (Galilean sunrise, warm midday village light, evening Upper Room lampglow, Gethsemane night firelight, dawn resurrection light).
5. Preserve scene count to match the ${Math.max(1, segments.length)} provided scene segments in exact order. Use concise, scholarly documentary language distinguishing explicit scripture from historical context and creative dramatization.`;

      const prompt = `COMPLETE SCRIPT:\n"""\n${rawScript.slice(0, 28000)}\n"""\n\nSEGMENT BREAKDOWN (${Math.max(1, segments.length)} scenes):\n${segmentGuide.slice(0, 28000)}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.OBJECT,
                properties: {
                  detectedPeriod: { type: Type.STRING },
                  primaryRegion: { type: Type.STRING },
                  archaeologicalSite: { type: Type.STRING },
                  climateSummary: { type: Type.STRING },
                  keyTransitions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  evidenceOverview: { type: Type.STRING },
                },
                required: [
                  'detectedPeriod',
                  'primaryRegion',
                  'archaeologicalSite',
                  'climateSummary',
                  'keyTransitions',
                  'evidenceOverview',
                ],
              },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sceneNumber: { type: Type.INTEGER },
                    historicalPeriod: { type: Type.STRING },
                    geographicLocation: { type: Type.STRING },
                    selectedEnvironment: { type: Type.STRING },
                    terrainAndVegetation: { type: Type.STRING },
                    selectedAnimalSpecies: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    animalBehaviors: { type: Type.STRING },
                    weatherAndLighting: { type: Type.STRING },
                    mainCharacterActivity: { type: Type.STRING },
                    cameraComposition: { type: Type.STRING },
                    environmentalTransition: { type: Type.STRING },
                    historicalAccuracyNotes: {
                      type: Type.OBJECT,
                      properties: {
                        tier: {
                          type: Type.STRING,
                          enum: [...VALID_ACCURACY_TIERS],
                        },
                        documentedEvidence: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        reconstructionNotes: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        artisticInterpretation: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                      },
                      required: [
                        'tier',
                        'documentedEvidence',
                        'reconstructionNotes',
                        'artisticInterpretation',
                      ],
                    },
                    reasonForSelection: { type: Type.STRING },
                    visualPrompt: { type: Type.STRING },
                    animationPrompt: { type: Type.STRING },
                    settingContext: {
                      type: Type.STRING,
                      enum: [...VALID_SETTING_MODES],
                    },
                    worldRegion: {
                      type: Type.STRING,
                      enum: [...VALID_WORLD_REGIONS],
                    },
                    historicalEra: {
                      type: Type.STRING,
                      enum: [...VALID_ERAS],
                    },
                  },
                  required: [
                    'sceneNumber',
                    'historicalPeriod',
                    'geographicLocation',
                    'selectedEnvironment',
                    'terrainAndVegetation',
                    'selectedAnimalSpecies',
                    'animalBehaviors',
                    'weatherAndLighting',
                    'mainCharacterActivity',
                    'cameraComposition',
                    'environmentalTransition',
                    'historicalAccuracyNotes',
                    'reasonForSelection',
                    'visualPrompt',
                    'animationPrompt',
                    'settingContext',
                    'worldRegion',
                    'historicalEra',
                  ],
                },
              },
            },
            required: ['summary', 'scenes'],
          },
        },
      });

      const textOut = response.text?.trim();
      if (!textOut) {
        res.status(502).json({
          error: 'Gemini returned an empty planning response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(textOut) as {
        summary: {
          detectedPeriod: string;
          primaryRegion: string;
          archaeologicalSite: string;
          climateSummary: string;
          keyTransitions: string[];
          evidenceOverview: string;
        };
        scenes: Array<Record<string, unknown>>;
      };

      if (!parsed.summary || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
        res.status(502).json({
          error: 'Gemini planning output was incomplete. Please try again.',
        });
        return;
      }

      const targetCount = Math.max(1, segments.length || parsed.scenes.length);
      const normalizedScenes = Array.from({ length: targetCount }, (_, i) => {
        const src = (parsed.scenes[i] ??
          parsed.scenes[parsed.scenes.length - 1] ??
          {}) as Record<string, unknown>;
        const seg = segments[i];
        const accRaw = (src.historicalAccuracyNotes ?? {}) as Record<string, unknown>;

        const worldRegion = VALID_WORLD_REGIONS.includes(
          src.worldRegion as (typeof VALID_WORLD_REGIONS)[number]
        )
          ? (src.worldRegion as string)
          : 'middle_east';

        const historicalEra = VALID_ERAS.includes(
          src.historicalEra as (typeof VALID_ERAS)[number]
        )
          ? (src.historicalEra as string)
          : 'ancient_historic';

        const settingContext = VALID_SETTING_MODES.includes(
          src.settingContext as (typeof VALID_SETTING_MODES)[number]
        )
          ? (src.settingContext as string)
          : 'settlement_daily';

        const tier = VALID_ACCURACY_TIERS.includes(
          accRaw.tier as (typeof VALID_ACCURACY_TIERS)[number]
        )
          ? (accRaw.tier as string)
          : 'A_documented_evidence';

        return {
          sceneNumber: i + 1,
          sceneId: seg?.sceneId || `ai_seg_${i + 1}`,
          narration: seg?.narration ?? rawScript,
          timeRangeLabel: seg?.timeRangeLabel || `Scene ${i + 1}`,
          historicalPeriod: String(src.historicalPeriod || parsed.summary.detectedPeriod || ''),
          geographicLocation: String(
            src.geographicLocation || parsed.summary.archaeologicalSite || ''
          ),
          selectedEnvironment: String(src.selectedEnvironment || ''),
          terrainAndVegetation: String(src.terrainAndVegetation || ''),
          selectedAnimalSpecies: Array.isArray(src.selectedAnimalSpecies)
            ? src.selectedAnimalSpecies.map((v) => String(v)).slice(0, 8)
            : [],
          animalBehaviors: String(src.animalBehaviors || ''),
          weatherAndLighting: String(src.weatherAndLighting || ''),
          mainCharacterActivity: String(src.mainCharacterActivity || ''),
          cameraComposition: String(src.cameraComposition || ''),
          environmentalTransition: String(src.environmentalTransition || ''),
          historicalAccuracyNotes: {
            tier,
            documentedEvidence: Array.isArray(accRaw.documentedEvidence)
              ? accRaw.documentedEvidence.map((v) => String(v))
              : [],
            reconstructionNotes: Array.isArray(accRaw.reconstructionNotes)
              ? accRaw.reconstructionNotes.map((v) => String(v))
              : [],
            artisticInterpretation: Array.isArray(accRaw.artisticInterpretation)
              ? accRaw.artisticInterpretation.map((v) => String(v))
              : [],
          },
          reasonForSelection: String(src.reasonForSelection || ''),
          visualPrompt: String(src.visualPrompt || ''),
          animationPrompt: String(src.animationPrompt || ''),
          settingContext,
          worldRegion,
          historicalEra,
        };
      });

      res.json({
        planningDocument: {
          summary: {
            detectedPeriod: String(parsed.summary.detectedPeriod || ''),
            primaryRegion: String(parsed.summary.primaryRegion || ''),
            archaeologicalSite: String(parsed.summary.archaeologicalSite || ''),
            climateSummary: String(parsed.summary.climateSummary || ''),
            keyTransitions: Array.isArray(parsed.summary.keyTransitions)
              ? parsed.summary.keyTransitions.map((v) => String(v))
              : [],
            evidenceOverview: String(parsed.summary.evidenceOverview || ''),
            analysisSource: 'gemini_ai',
          },
          scenes: normalizedScenes,
          generatedAtIso: new Date().toISOString(),
        },
      });
    } catch (err) {
      console.error('Error in /api/analyze-script:', err);
      const rawMsg = err instanceof Error ? err.message : '';
      let message = 'Failed to analyze script with Gemini AI. Please try again.';
      if (/API_KEY_INVALID|PERMISSION_DENIED|API key not valid|403/i.test(rawMsg)) {
        message = 'Gemini API key rejected. Please check GEMINI_API_KEY in Settings > Secrets.';
      } else if (/RESOURCE_EXHAUSTED|429/i.test(rawMsg)) {
        message = 'Gemini API rate limit reached. Please wait briefly or check your quota in Settings > Secrets.';
      }
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/regenerate-scene', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request body.' });
        return;
      }

      const title = typeof body.title === 'string' ? body.title.slice(0, 160) : 'Untitled Scene';
      const narration = typeof body.narration === 'string' ? body.narration.slice(0, 2000) : '';
      const guidance = typeof body.guidance === 'string' ? body.guidance.slice(0, 400) : '';
      const currentActionMode = VALID_ACTION_MODES.includes(
        body.actionMode as (typeof VALID_ACTION_MODES)[number]
      )
        ? (body.actionMode as string)
        : 'walk_look_around';
      const currentZone = VALID_ZONES.includes(body.zone as (typeof VALID_ZONES)[number])
        ? (body.zone as string)
        : 'woodland_trail';
      const currentTime = VALID_TIMES.includes(body.timeOfDay as (typeof VALID_TIMES)[number])
        ? (body.timeOfDay as string)
        : 'daylight';

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY not configured; falling back to local historical shot regeneration.',
        });
        return;
      }

      const systemInstruction = `You are a cinematic biblical animation director refining a single shot for REVELORA ("Discover the Stories Behind Scripture.").
CRITICAL HISTORICAL & VISUAL RULES:
- Preserve exact Jesus character appearance and wardrobe (cream robe, crimson red sash, brown hair & beard, bold-ink cartoon style).
- Keep environments strictly set in first-century Judea, Galilee, or authentic scriptural locations (NO modern buildings or Stone Age tropes).
- Use historically accurate biblical props when fitting: shepherd_staff, scroll, bread_loaf, clay_jar, oil_lamp, olive_branch, fishing_net, or none.
- Choose valid enums strictly from the provided schema.`;

      const prompt = `Refine this shot cleanly:
Title: ${title}
Current Action: ${currentActionMode}
Zone: ${currentZone}
Time of Day: ${currentTime}
Narration: ${narration || '(no spoken narration)'}
Director Guidance: ${guidance || 'Improve framing, emotional expression, and historical shot note while preserving world continuity.'}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              actionMode: { type: Type.STRING, enum: [...VALID_ACTION_MODES] },
              expression: { type: Type.STRING, enum: [...VALID_EXPRESSIONS] },
              cameraFraming: { type: Type.STRING, enum: [...VALID_FRAMINGS] },
              prop: { type: Type.STRING, enum: [...VALID_PROPS] },
              zone: { type: Type.STRING, enum: [...VALID_ZONES] },
              timeOfDay: { type: Type.STRING, enum: [...VALID_TIMES] },
              shotNote: { type: Type.STRING },
              cameraAngleNote: { type: Type.STRING },
            },
            required: [
              'title',
              'actionMode',
              'expression',
              'cameraFraming',
              'prop',
              'zone',
              'timeOfDay',
              'shotNote',
              'cameraAngleNote',
            ],
          },
        },
      });

      const outText = response.text?.trim();
      if (!outText) {
        res.status(502).json({ error: 'Empty regeneration response from Gemini.' });
        return;
      }
      const parsed = JSON.parse(outText) as Record<string, unknown>;

      res.json({
        regeneratedScene: {
          title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.slice(0, 140) : title,
          actionMode: VALID_ACTION_MODES.includes(parsed.actionMode as (typeof VALID_ACTION_MODES)[number])
            ? parsed.actionMode
            : currentActionMode,
          expression: VALID_EXPRESSIONS.includes(parsed.expression as (typeof VALID_EXPRESSIONS)[number])
            ? parsed.expression
            : 'curious',
          cameraFraming: VALID_FRAMINGS.includes(parsed.cameraFraming as (typeof VALID_FRAMINGS)[number])
            ? parsed.cameraFraming
            : 'gentle_tracking',
          prop: VALID_PROPS.includes(parsed.prop as (typeof VALID_PROPS)[number]) ? parsed.prop : 'none',
          zone: VALID_ZONES.includes(parsed.zone as (typeof VALID_ZONES)[number]) ? parsed.zone : currentZone,
          timeOfDay: VALID_TIMES.includes(parsed.timeOfDay as (typeof VALID_TIMES)[number])
            ? parsed.timeOfDay
            : currentTime,
          shotNote: typeof parsed.shotNote === 'string' ? parsed.shotNote.slice(0, 260) : '',
          cameraAngleNote:
            typeof parsed.cameraAngleNote === 'string' ? parsed.cameraAngleNote.slice(0, 120) : '',
        },
      });
    } catch (err) {
      console.error('Error in /api/regenerate-scene:', err);
      res.status(502).json({ error: 'Scene regeneration failed.' });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`REVELORA Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
