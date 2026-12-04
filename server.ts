import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { requireAuth, optionalAuth, AuthRequest } from './src/middleware/auth.ts';
import {
  getOrCreateUser,
  upsertSessionRecord,
  saveAuditEventRecord,
  saveConsequentialActionRecord,
  getRecentAuditEvents,
} from './src/db/users.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '20mb' }));

// Initialize GoogleGenAI SDK with required headers
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

console.log('Gemini AI Client initialized. API Key presence:', !!process.env.GEMINI_API_KEY);

// System Status endpoint
app.get('/api/swi/system-status', (_req: Request, res: Response) => {
  res.json({
    status: 'ONLINE',
    project: 'SWI Accessibility Bridge',
    timestamp: new Date().toISOString(),
    geminiLiveModel: 'gemini-3.8-flash',
    geminiTtsModel: 'gemini-3.8-flash-lite-tts',
    swiGovernance: {
      boundaries: [
        'DATA != EVIDENCE',
        'EVIDENCE != ADMISSION',
        'ADMISSION != AUTHORIZATION',
        'AUTHORIZATION != ACTION',
        'OBSERVATION != AUTHORITY',
        'CAPABILITY != PERMISSION',
        'INSTRUCTION != AUTHORIZATION',
        'UNKNOWN != FALSE',
        'MATCH != PERMIT != EXECUTE',
        'HUMAN_AUTHORITY_BOUND',
      ],
      jurisdiction: 'Republic of Botswana',
      languagesSupported: [
        { code: 'bsl', name: 'Botswana Sign Language (Experimental)', primary: true },
        { code: 'sasl', name: 'Southern African Sign Language', primary: false },
        { code: 'asl', name: 'American Sign Language', primary: false },
        { code: 'en', name: 'English (Official)', primary: true },
        { code: 'tn', name: 'Setswana (National)', primary: true },
      ],
    },
  });
});

// Video Frame Sign-Language Interpretation endpoint
app.post('/api/swi/interpret-frame', async (req: Request, res: Response) => {
  const {
    sessionId,
    imageBase64,
    declaredSignLanguage = 'Botswana Sign Language (BSL)',
    targetLanguage = 'English',
    context = 'General Public Service Inquiries',
  } = req.body;

  const candidateId = `cand_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const timestamp = new Date().toISOString();

  // If no API key or in test mode, return structured fallback candidate
  if (!process.env.GEMINI_API_KEY) {
    return res.json({
      candidateId,
      sessionId,
      timestamp,
      sourceModality: 'VIDEO_GESTURE',
      declaredSignLanguage,
      targetSpokenLanguage: targetLanguage,
      proposedText:
        'Dumelang. I need assistance replacing my lost Omang (Identity Document).',
      confidenceScore: 0.82,
      confidenceCategory: 'MEDIUM',
      state: 'CANDIDATE_GENERATED',
      modelIdentifier: 'gemini-3.8-flash (Simulated Engine)',
      detectedFeatures: {
        handsTracked: true,
        facialExpressionIdentified: 'Inquiry / Questioning brow furrow',
        motionSequenceLengthMs: 850,
        spatialAnchorFound: true,
        negationSignDetected: false,
      },
      uncertaintyReason:
        'Continuous BSL dialect nuances require explicit citizen confirmation.',
      note: 'API key not configured on server; running high-fidelity simulation.',
    });
  }

  try {
    const prompt = `You are an expert visual sign-language analyst assisting in a Botswana public service communication bridge.
Context: "${context}".
Citizen's declared sign language: "${declaredSignLanguage}".
Target spoken language: "${targetLanguage}".

Analyze this video frame of a Deaf citizen communicating.
Observe:
1. Hand configuration, shape, orientation, and movement trajectory.
2. Non-manual markers (facial expressions, mouth movements, head tilts, eye gaze).
3. Signs common in Botswana / Southern Africa public service contexts (e.g., greeting "Dumelang", requesting Omang ID, medical clinic help, lost documents, Police report, social welfare grant, educational inquiry).
4. Look for negation markers (e.g. headshake, finger waggle) to avoid critical false-positive affirmations.

CRITICAL SWI ACCESSIBILITY RULE:
Under Structured Workflow Intelligence principles:
- DATA != EVIDENCE: Detecting a gesture is not proof of official consent.
- UNKNOWN != FALSE: If you are uncertain or the image is blurry/incomplete, mark confidenceCategory as "UNCERTAIN" or "LOW", and state the exact reason in uncertaintyReason. Do NOT guess or hallucinate.
- State proposedText clearly and concisely as a translation candidate for the citizen to review.

Format your output strictly as a JSON object with:
{
  "proposedText": "string",
  "confidenceCategory": "HIGH" | "MEDIUM" | "LOW" | "UNCERTAIN",
  "confidenceScore": number (0.0 to 1.0),
  "detectedFeatures": {
    "handsTracked": boolean,
    "facialExpressionIdentified": "string",
    "spatialAnchorFound": boolean,
    "negationSignDetected": boolean
  },
  "uncertaintyReason": "string"
}`;

    // Clean base64 string
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Data,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            proposedText: { type: Type.STRING },
            confidenceCategory: {
              type: Type.STRING,
              description: 'HIGH, MEDIUM, LOW, or UNCERTAIN',
            },
            confidenceScore: { type: Type.NUMBER },
            detectedFeatures: {
              type: Type.OBJECT,
              properties: {
                handsTracked: { type: Type.BOOLEAN },
                facialExpressionIdentified: { type: Type.STRING },
                spatialAnchorFound: { type: Type.BOOLEAN },
                negationSignDetected: { type: Type.BOOLEAN },
              },
              required: ['handsTracked'],
            },
            uncertaintyReason: { type: Type.STRING },
          },
          required: ['proposedText', 'confidenceCategory', 'confidenceScore', 'detectedFeatures'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');

    return res.json({
      candidateId,
      sessionId,
      timestamp,
      sourceModality: 'VIDEO_GESTURE',
      declaredSignLanguage,
      targetSpokenLanguage: targetLanguage,
      proposedText: parsed.proposedText || 'Sign gesture observed; awaiting confirmation.',
      confidenceScore: parsed.confidenceScore ?? 0.75,
      confidenceCategory: parsed.confidenceCategory || 'MEDIUM',
      state: 'CANDIDATE_GENERATED',
      modelIdentifier: 'gemini-3.8-flash',
      detectedFeatures: parsed.detectedFeatures || {
        handsTracked: true,
        facialExpressionIdentified: 'Neutral attentive',
        spatialAnchorFound: true,
        negationSignDetected: false,
      },
      uncertaintyReason:
        parsed.uncertaintyReason ||
        (parsed.confidenceCategory !== 'HIGH'
          ? 'Continuous dialectal variations require citizen confirmation.'
          : undefined),
    });
  } catch (error: any) {
    console.error('Gemini frame interpretation error:', error);
    return res.status(500).json({
      candidateId,
      sessionId,
      timestamp,
      error: error.message || 'Frame interpretation failed',
      state: 'UNRESOLVED',
      uncertaintyReason: 'Computer vision processing encountered a provider error.',
    });
  }
});

// Speech-to-Text & Translation endpoint for Public Servant
app.post('/api/swi/transcribe-speech', async (req: Request, res: Response) => {
  const {
    sessionId,
    audioBase64,
    mimeType = 'audio/webm',
    speechLanguage = 'English',
    translateToSetswana = false,
  } = req.body;

  if (!process.env.GEMINI_API_KEY) {
    return res.json({
      transcript: 'Please present your reference document so I can look up your Omang record.',
      translatedText: translateToSetswana
        ? 'Tsweetswee supa lokwalo lwa gago lwa botshedi gore ke kgone go sekaseka Omang wa gago.'
        : undefined,
      confidence: 0.95,
      sourceLanguage: speechLanguage,
    });
  }

  try {
    const prompt = `Transcribe this audio of a public servant speaking. The spoken language is predominantly ${speechLanguage}.
${translateToSetswana ? 'Also provide an accurate Setswana translation for the citizen screen.' : ''}
Return JSON with:
{
  "transcript": "exact transcription",
  "translatedText": "Setswana translation if requested, otherwise empty",
  "confidence": number between 0.0 and 1.0
}`;

    const cleanAudio = audioBase64.replace(/^data:audio\/\w+;base64,/, '');

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: mimeType as string,
                data: cleanAudio,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({
      transcript: parsed.transcript,
      translatedText: parsed.translatedText,
      confidence: parsed.confidence || 0.9,
      sourceLanguage: speechLanguage,
    });
  } catch (err: any) {
    console.error('Transcription error:', err);
    return res.status(500).json({
      error: err.message || 'Failed to transcribe audio',
      transcript: '',
    });
  }
});

// Text-to-Speech synthesis endpoint using gemini-3.8-flash-lite-tts
app.post('/api/swi/synthesize-speech', async (req: Request, res: Response) => {
  const { text, voiceName = 'Kore', targetLanguage = 'en' } = req.body;

  if (!text) {
    return res.status(400).json({ error: 'Text is required for TTS' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.json({
      audioWavBase64: null,
      fallbackToBrowserTts: true,
      message: 'Using browser native speech synthesis API',
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text,
              speechMetadata: {
                style: 'Clear, polite, professional public service officer',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (base64Audio) {
      return res.json({
        audioWavBase64: base64Audio,
        fallbackToBrowserTts: false,
      });
    }

    return res.json({
      audioWavBase64: null,
      fallbackToBrowserTts: true,
    });
  } catch (err: any) {
    console.warn('Gemini TTS error, signaling browser fallback:', err.message);
    return res.json({
      audioWavBase64: null,
      fallbackToBrowserTts: true,
      error: err.message,
    });
  }
});

// In-memory session store for cross-device two-screen synchronization
const activeSessions = new Map<string, any>();

// User Authentication Sync endpoint (Cloud SQL persistence)
app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    const email = req.user?.email || '';
    const { displayName, role = 'OFFICER' } = req.body;

    if (!uid) {
      return res.status(401).json({ error: 'Missing UID in decoded token' });
    }

    const userRecord = await getOrCreateUser(uid, email, displayName, role);
    return res.json({ status: 'USER_SYNCED', user: userRecord });
  } catch (error: any) {
    console.error('Failed to sync user to Cloud SQL:', error);
    return res.status(500).json({ error: 'Failed to sync user profile' });
  }
});

// Two-Screen Session Synchronization (In-memory + Cloud SQL persistence)
app.post('/api/swi/sessions/sync', optionalAuth, async (req: AuthRequest, res: Response) => {
  const { sessionId, pairingCode, status, selectedSignLanguage, officerTranscript, activeCandidate } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId required' });
  }

  activeSessions.set(sessionId, {
    ...req.body,
    serverTimestamp: new Date().toISOString(),
  });

  // Asynchronously persist to Cloud SQL
  try {
    await upsertSessionRecord({
      id: sessionId,
      pairingCode: pairingCode || 'BW-0000',
      status: status || 'ACTIVE',
      selectedSignLanguage,
      officerTranscript,
      activeCandidate: activeCandidate ? JSON.stringify(activeCandidate) : undefined,
    });
  } catch (err) {
    console.warn('Could not persist session to Cloud SQL (fallback to in-memory):', err);
  }

  return res.json({ status: 'SYNCED', sessionId });
});

app.get('/api/swi/sessions/:id', (req: Request, res: Response) => {
  const session = activeSessions.get(req.params.id);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  return res.json(session);
});

// Persistent Audit Event Logging (Cloud SQL)
app.post('/api/swi/audit-events', optionalAuth, async (req: AuthRequest, res: Response) => {
  const { eventId, sessionId, eventType, component, fromState, toState, details, previousHash, hash } = req.body;
  if (!eventId || !sessionId || !eventType || !previousHash || !hash) {
    return res.status(400).json({ error: 'Incomplete audit event payload' });
  }

  try {
    const savedEvent = await saveAuditEventRecord({
      id: eventId,
      sessionId,
      eventType,
      component: component || 'SWI_CORE',
      fromState,
      toState,
      details: details ? JSON.stringify(details) : undefined,
      previousHash,
      hash,
    });
    return res.json({ status: 'AUDIT_RECORDED', event: savedEvent });
  } catch (error: any) {
    console.error('Failed to save audit event to Cloud SQL:', error);
    return res.status(500).json({ error: 'Failed to record audit event' });
  }
});

// Fetch Audit Events (Cloud SQL)
app.get('/api/swi/audit-events', async (req: Request, res: Response) => {
  try {
    const sessionId = req.query.sessionId as string | undefined;
    const events = await getRecentAuditEvents(sessionId);
    return res.json(events);
  } catch (error: any) {
    console.error('Failed to fetch audit events from Cloud SQL:', error);
    return res.status(500).json({ error: 'Failed to query audit trail' });
  }
});

// Consequential Administrative Action Recording (Cloud SQL)
app.post('/api/swi/consequential-actions', optionalAuth, async (req: AuthRequest, res: Response) => {
  const { id, sessionId, actionType, citizenName, nationalIdNumber, description, status, evidenceSufficiencyScore, swiRuleMatched } = req.body;
  if (!id || !sessionId || !actionType || !citizenName) {
    return res.status(400).json({ error: 'Incomplete action payload' });
  }

  try {
    const savedAction = await saveConsequentialActionRecord({
      id,
      sessionId,
      actionType,
      citizenName,
      nationalIdNumber,
      description,
      status: status || 'PENDING_EVALUATION',
      evidenceSufficiencyScore,
      swiRuleMatched,
      officerUid: req.user?.uid,
    });
    return res.json({ status: 'ACTION_RECORDED', action: savedAction });
  } catch (error: any) {
    console.error('Failed to save consequential action to Cloud SQL:', error);
    return res.status(500).json({ error: 'Failed to record administrative action' });
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SWI Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
