import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INITIAL_DATASET, DATASET_COLUMNS } from '../src/data/dataset.js';
import { createChallengeConfig } from '../src/data/challengeConfig.js';
import { validateDataset } from '../src/services/validationService.js';
import { calculateParticipantMarks } from '../src/services/scoringService.js';
import { runModelTraining } from '../src/services/mlTrainingService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DEFAULT_STORE_PATH = path.join(__dirname, 'data', 'store.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function readStore(storePath) {
  try {
    if (!fs.existsSync(storePath)) {
      return { participants: {}, leaderboard: [], submissions: [], processedAttempts: {} };
    }
    const parsed = JSON.parse(fs.readFileSync(storePath, 'utf-8'));
    return {
      participants: parsed.participants || {},
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
      processedAttempts: parsed.processedAttempts || {}
    };
  } catch {
    return { participants: {}, leaderboard: [], submissions: [], processedAttempts: {} };
  }
}

function writeStore(storePath, data) {
  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  fs.writeFileSync(storePath, JSON.stringify(data, null, 2), 'utf-8');
}

function getOrCreateParticipant(store, participantId, initialTokens = 5) {
  if (!store.participants[participantId]) {
    store.participants[participantId] = {
      participantId,
      balance: initialTokens,
      tokensUsed: 0,
      bestScore: null,
      attempts: 0,
      updatedAt: new Date().toISOString()
    };
  }
  return store.participants[participantId];
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  res.end(fs.readFileSync(filePath));
}

export function createAppServer({
  storePath = DEFAULT_STORE_PATH,
  distDir = DIST_DIR,
  initialTokens = 5
} = {}) {
  const config = createChallengeConfig();

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    try {
      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          ok: true,
          service: 'dataset-disaster-backend',
          records: INITIAL_DATASET.length,
          columns: DATASET_COLUMNS.length
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/dataset') {
        sendJson(res, 200, {
          datasetId: config.mission.id,
          datasetName: config.mission.datasetName,
          columns: DATASET_COLUMNS,
          rows: INITIAL_DATASET
        });
        return;
      }

      const tokenGetMatch = /^\/api\/participants\/([^/]+)\/tokens$/.exec(pathname);
      if (req.method === 'GET' && tokenGetMatch) {
        const participantId = decodeURIComponent(tokenGetMatch[1]);
        const store = readStore(storePath);
        const participant = getOrCreateParticipant(store, participantId, initialTokens);
        writeStore(storePath, store);
        sendJson(res, 200, participant);
        return;
      }

      const tokenConsumeMatch = /^\/api\/participants\/([^/]+)\/tokens\/consume$/.exec(pathname);
      if (req.method === 'POST' && tokenConsumeMatch) {
        const participantId = decodeURIComponent(tokenConsumeMatch[1]);
        const body = await readRequestBody(req);
        const cost = typeof body.cost === 'number' ? body.cost : 1;
        const score = typeof body.score === 'number' ? body.score : null;

        const store = readStore(storePath);
        const participant = getOrCreateParticipant(store, participantId, initialTokens);
        if (participant.balance < cost) {
          sendJson(res, 400, {
            ok: false,
            error: 'Not enough tokens. Please contact the event organiser.',
            ...participant
          });
          return;
        }

        participant.balance -= cost;
        participant.tokensUsed = (participant.tokensUsed || 0) + cost;
        participant.attempts += 1;
        if (score !== null) {
          participant.bestScore =
            participant.bestScore === null ? score : Math.max(participant.bestScore, score);
        }
        participant.updatedAt = new Date().toISOString();
        writeStore(storePath, store);
        sendJson(res, 200, { ok: true, ...participant });
        return;
      }

      const tokenRefillMatch = /^\/api\/participants\/([^/]+)\/tokens\/refill$/.exec(pathname);
      if (req.method === 'POST' && tokenRefillMatch) {
        const participantId = decodeURIComponent(tokenRefillMatch[1]);
        const store = readStore(storePath);
        const prev = store.participants[participantId];
        store.participants[participantId] = {
          participantId,
          balance: initialTokens,
          tokensUsed: prev?.tokensUsed || 0,
          bestScore: prev?.bestScore ?? null,
          attempts: prev?.attempts || 0,
          updatedAt: new Date().toISOString()
        };
        writeStore(storePath, store);
        sendJson(res, 200, { ok: true, ...store.participants[participantId] });
        return;
      }

      // Atomic Training & 100-Mark Evaluation Endpoint (with idempotent attemptId check)
      if (req.method === 'POST' && pathname === '/api/missions/train') {
        const body = await readRequestBody(req);
        const participantId = body.participantId || 'participant-01';
        const attemptId = body.attemptId || null;
        const rows = Array.isArray(body.rows) ? body.rows : [];
        const activeColumns = Array.isArray(body.activeColumns) ? body.activeColumns : [];
        const columnDecisions = body.columnDecisions || {};
        const modelId = body.modelId || 'decision_tree';
        const elapsedSeconds = Number(body.elapsedSeconds || 0);
        const reqConfig = body.columnRules
          ? createChallengeConfig({ columnRules: body.columnRules })
          : config;

        const store = readStore(storePath);

        // Prevent duplicate token deduction on repeated clicks with the same attemptId
        if (attemptId && store.processedAttempts[attemptId]) {
          sendJson(res, 200, store.processedAttempts[attemptId]);
          return;
        }

        const validation = validateDataset(reqConfig, rows, activeColumns, columnDecisions);
        if (!validation.allPassed) {
          sendJson(res, 400, {
            ok: false,
            error: 'Dataset validation failed. Resolve all required issues before training.',
            validation
          });
          return;
        }

        const participant = getOrCreateParticipant(store, participantId, initialTokens);
        const cost = reqConfig.portal.trainingAttemptTokenCost ?? 1;
        if (participant.balance < cost) {
          sendJson(res, 400, {
            ok: false,
            error: 'Not enough tokens. Please contact the event organiser.',
            ...participant
          });
          return;
        }

        const evalResult = runModelTraining({
          rows,
          activeColumns,
          modelId,
          testRatio: reqConfig.ml.testRatio,
          seed: reqConfig.ml.randomSeed
        });

        const scoreBreakdown = calculateParticipantMarks({
          config: reqConfig,
          validationResult: validation,
          initialRowCount: INITIAL_DATASET.length,
          currentRowCount: rows.length,
          activeColumns,
          mlMetrics: evalResult.metrics,
          elapsedSeconds,
          hasTrainedModel: true
        });

        // Deduct exactly 1 token after attempt is accepted & scored
        participant.balance -= cost;
        participant.tokensUsed = (participant.tokensUsed || 0) + cost;
        participant.attempts += 1;
        participant.bestScore =
          participant.bestScore === null
            ? scoreBreakdown.finalScore
            : Math.max(participant.bestScore, scoreBreakdown.finalScore);
        participant.updatedAt = new Date().toISOString();

        const attemptRecord = {
          attemptNumber: participant.attempts,
          attemptId: attemptId || `att-${Date.now()}`,
          modelId: evalResult.modelId,
          modelName: evalResult.modelName,
          tokensUsed: cost,
          score: scoreBreakdown.finalScore,
          evalResult,
          scoreBreakdown,
          timestamp: new Date().toISOString()
        };

        const existingIdx = store.leaderboard.findIndex(
          (e) => e.participantId === participantId
        );
        const lbEntry = {
          participantId,
          bestScore: participant.bestScore,
          modelName: evalResult.modelName,
          accuracy: evalResult.metrics.accuracy,
          f1: evalResult.metrics.f1,
          attempts: participant.attempts,
          updatedAt: participant.updatedAt
        };
        if (existingIdx >= 0) {
          if (scoreBreakdown.finalScore >= store.leaderboard[existingIdx].bestScore) {
            store.leaderboard[existingIdx] = lbEntry;
          } else {
            store.leaderboard[existingIdx].attempts = participant.attempts;
            store.leaderboard[existingIdx].updatedAt = participant.updatedAt;
          }
        } else {
          store.leaderboard.push(lbEntry);
        }

        const responsePayload = {
          ok: true,
          tokenSummary: {
            balance: participant.balance,
            tokensUsed: participant.tokensUsed,
            bestScore: participant.bestScore,
            attempts: participant.attempts,
            isMock: false
          },
          attemptRecord
        };

        if (attemptId) {
          store.processedAttempts[attemptId] = responsePayload;
        }
        writeStore(storePath, store);
        sendJson(res, 200, responsePayload);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/missions/handoff') {
        const body = await readRequestBody(req);
        const store = readStore(storePath);
        const submission = {
          submissionId: `SUB-${Date.now()}`,
          receivedAt: new Date().toISOString(),
          participantId: body.participantId || 'participant-01',
          modelName: body.modelName,
          finalScore: body.finalScore,
          attemptNumber: body.attemptNumber
        };
        store.submissions.push(submission);
        writeStore(storePath, store);
        sendJson(res, 200, { ok: true, submission });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/leaderboard') {
        const store = readStore(storePath);
        const entries = [...store.leaderboard].sort((a, b) => b.bestScore - a.bestScore);
        sendJson(res, 200, { entries });
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { ok: false, error: `Unknown API route: ${pathname}` });
        return;
      }

      if (!fs.existsSync(distDir)) {
        res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Frontend build not found in dist/. Run "npm run build" first.');
        return;
      }

      const safeRelPath = path.normalize(pathname === '/' ? 'index.html' : pathname.slice(1));
      const candidate = path.join(distDir, safeRelPath);
      if (
        candidate.startsWith(distDir) &&
        fs.existsSync(candidate) &&
        fs.statSync(candidate).isFile()
      ) {
        serveStaticFile(res, candidate);
        return;
      }

      serveStaticFile(res, path.join(distDir, 'index.html'));
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message || 'Internal server error' });
    }
  });
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const port = Number(process.env.PORT || 3000);
  const server = createAppServer();
  server.listen(port, '0.0.0.0', () => {
    console.log(`DATASET DISASTER server running at http://localhost:${port}`);
  });
}
