import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { INITIAL_DATASET, DATASET_COLUMNS, cloneDataset } from '../data/dataset.js';
import { createChallengeConfig } from '../data/challengeConfig.js';
import { applyColumnCleaning } from '../services/cleaningService.js';
import { validateDataset, validateColumn, getCleaningCardStatus } from '../services/validationService.js';
import { calculateParticipantMarks } from '../services/scoringService.js';
import { createTokenService } from '../services/tokenService.js';
import {
  buildEvaluationCompletePayload,
  createPortalIntegration
} from '../services/portalIntegration.js';
import { runModelTraining } from '../services/mlTrainingService.js';

const STORAGE_KEY = 'dataset_disaster_state_v2';

function loadSaved(missionId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(`${STORAGE_KEY}:${missionId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function useMissionState({
  configOverrides,
  participant,
  onEvaluationComplete,
  onReturnToPortal
}) {
  const config = useMemo(() => createChallengeConfig(configOverrides), [configOverrides]);
  const participantId = participant?.participantId || 'PLT-0101';
  const saved = useMemo(() => loadSaved(config.mission.id), [config.mission.id]);

  const [started, setStarted] = useState(() => Boolean(saved?.started));
  const [rows, setRows] = useState(() => saved?.rows || cloneDataset(INITIAL_DATASET));
  const [activeColumns, setActiveColumns] = useState(
    () => saved?.activeColumns || [...DATASET_COLUMNS]
  );
  const [columnDecisions, setColumnDecisions] = useState(() => saved?.columnDecisions || {});
  const [operationHistory, setOperationHistory] = useState(() => saved?.operationHistory || []);
  const [undoStack, setUndoStack] = useState(() => saved?.undoStack || []);
  const [validationConfirmed, setValidationConfirmed] = useState(
    () => Boolean(saved?.validationConfirmed)
  );
  const [hasValidatedOnce, setHasValidatedOnce] = useState(
    () => Boolean(saved?.hasValidatedOnce)
  );
  const [attemptHistory, setAttemptHistory] = useState(() => saved?.attemptHistory || []);
  const [leaderboardEntries, setLeaderboardEntries] = useState([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(() => saved?.elapsedSeconds || 0);
  const [isTraining, setIsTraining] = useState(false);
  const [notice, setNotice] = useState(null);

  // Ref mutex prevents double token deduction on rapid repeated clicks
  const trainingLockRef = useRef(false);

  const tokenService = useMemo(
    () => createTokenService(config.portal, { ...participant, participantId }),
    [config.portal, participant, participantId]
  );
  const portalClient = useMemo(
    () => createPortalIntegration(config.portal),
    [config.portal]
  );

  const [tokenSummary, setTokenSummary] = useState({
    balance: participant?.initialTokens ?? config.portal.initialMockTokens,
    tokensUsed: 0,
    bestScore: null,
    attempts: 0,
    isMock: tokenService.isMock
  });

  useEffect(() => {
    let active = true;
    tokenService
      .getTokenSummary()
      .then((summary) => {
        if (active) setTokenSummary(summary);
      })
      .catch(() => {});

    if (config.portal.mode === 'portal' && config.portal.apiBaseUrl) {
      if (!saved?.rows) {
        fetch(`${config.portal.apiBaseUrl}/dataset`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (active && data?.rows?.length && data?.columns?.length) {
              setRows(cloneDataset(data.rows));
              setActiveColumns([...data.columns]);
            }
          })
          .catch(() => {});
      }

      fetch(`${config.portal.apiBaseUrl}/leaderboard`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (active && Array.isArray(data?.entries)) {
            setLeaderboardEntries(data.entries);
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [tokenService, config.portal.mode, config.portal.apiBaseUrl, saved?.rows]);

  useEffect(() => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(
        `${STORAGE_KEY}:${config.mission.id}`,
        JSON.stringify({
          started,
          rows,
          activeColumns,
          columnDecisions,
          operationHistory,
          undoStack: undoStack.slice(-12),
          validationConfirmed,
          hasValidatedOnce,
          attemptHistory,
          elapsedSeconds
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [
    config.mission.id,
    started,
    rows,
    activeColumns,
    columnDecisions,
    operationHistory,
    undoStack,
    validationConfirmed,
    hasValidatedOnce,
    attemptHistory,
    elapsedSeconds
  ]);

  // Timer ticks while challenge is active
  useEffect(() => {
    if (!started || attemptHistory.length > 0) return undefined;
    const t = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [started, attemptHistory.length]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  const liveValidation = useMemo(
    () => validateDataset(config, rows, activeColumns, columnDecisions),
    [config, rows, activeColumns, columnDecisions]
  );

  const impureColumns = useMemo(
    () => config.columns.filter((c) => c.hasImpurity),
    [config.columns]
  );

  const cleaningCards = useMemo(
    () =>
      impureColumns.map((colConfig) => {
        const check = liveValidation.checks.find((c) => c.column === colConfig.name);
        const opsForCol = operationHistory.filter((op) => op.column === colConfig.name);
        const status = getCleaningCardStatus(colConfig, check, opsForCol);
        return { colConfig, check, opsForCol, status };
      }),
    [impureColumns, liveValidation.checks, operationHistory]
  );

  const latestAttempt = attemptHistory[attemptHistory.length - 1] || null;

  const liveScoreBreakdown = useMemo(
    () =>
      calculateParticipantMarks({
        config,
        validationResult: liveValidation,
        initialRowCount: INITIAL_DATASET.length,
        currentRowCount: rows.length,
        activeColumns,
        mlMetrics: latestAttempt?.evalResult?.metrics || null,
        elapsedSeconds,
        hasTrainedModel: Boolean(latestAttempt)
      }),
    [config, liveValidation, rows.length, activeColumns, latestAttempt, elapsedSeconds]
  );

  // Best valid score retained across all attempts
  const bestScore = useMemo(() => {
    const historyMax = attemptHistory.length
      ? Math.max(...attemptHistory.map((a) => a.score))
      : null;
    if (tokenSummary.bestScore !== null && historyMax !== null) {
      return Math.max(tokenSummary.bestScore, historyMax);
    }
    return historyMax ?? tokenSummary.bestScore;
  }, [attemptHistory, tokenSummary.bestScore]);

  // 5-Step Progress Bar state:
  // 1 Start Challenge | 2 Inspect Dataset | 3 Clean Dataset | 4 Train Model | 5 Evaluate & Score
  const currentStep = useMemo(() => {
    if (!started) return 1;
    if (latestAttempt) return 5;
    if (validationConfirmed && liveValidation.allPassed) return 4;
    if (operationHistory.length > 0) return 3;
    return 2;
  }, [started, latestAttempt, validationConfirmed, liveValidation.allPassed, operationHistory.length]);

  const startChallenge = useCallback(() => {
    setStarted(true);
  }, []);

  const applyCleaning = useCallback(
    (columnName, operationId) => {
      const colConfig = config.columns.find((c) => c.name === columnName);
      if (!colConfig || !colConfig.hasImpurity) return;
      const opDef = colConfig.operations?.find((o) => o.id === operationId);
      if (!opDef) return;

      const snapshot = {
        rows: cloneDataset(rows),
        activeColumns: [...activeColumns],
        columnDecisions: { ...columnDecisions },
        operationHistory: [...operationHistory]
      };

      const res = applyColumnCleaning({
        rows,
        activeColumns,
        columnName,
        operationId
      });

      const nextDecisions = { ...columnDecisions, [columnName]: operationId };
      const colCheck = validateColumn(colConfig, res.rows, res.activeColumns, nextDecisions);

      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        column: columnName,
        operationId,
        operationLabel: opDef.label,
        affectedCells: res.affectedCells,
        removedRows: res.removedRows,
        removedColumns: res.removedColumns,
        passedColumnValidation: colCheck.passed,
        summary: res.summary,
        timestamp: new Date().toISOString()
      };

      setUndoStack((prev) => [...prev.slice(-14), snapshot]);
      setRows(res.rows);
      setActiveColumns(res.activeColumns);
      setColumnDecisions(nextDecisions);
      setOperationHistory((prev) => [...prev, entry]);
      setValidationConfirmed(false);

      setNotice({
        type: colCheck.passed ? 'success' : 'warning',
        message: colCheck.passed
          ? `${columnName}: ${res.summary}`
          : `${columnName}: ${res.summary} (${colCheck.explanation})`
      });
    },
    [config.columns, rows, activeColumns, columnDecisions, operationHistory]
  );

  const undoLast = useCallback(() => {
    if (!undoStack.length) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRows(prev.rows);
    setActiveColumns(prev.activeColumns);
    setColumnDecisions(prev.columnDecisions);
    setOperationHistory(prev.operationHistory);
    setValidationConfirmed(false);
    setNotice({ type: 'info', message: 'Reverted last preprocessing operation.' });
  }, [undoStack]);

  const validateNow = useCallback(() => {
    setHasValidatedOnce(true);
    if (liveValidation.allPassed) {
      setValidationConfirmed(true);
      setNotice({
        type: 'success',
        message: 'Validation passed! Model Training is now unlocked.'
      });
    } else {
      setValidationConfirmed(false);
      setNotice({
        type: 'error',
        message: `Validation failed on: ${liveValidation.failedColumns.join(', ')}`
      });
    }
    return liveValidation;
  }, [liveValidation]);

  const trainAndEvaluateModel = useCallback(
    async (modelId) => {
      if (trainingLockRef.current) return { ok: false, reason: 'in_flight' };
      if (!validationConfirmed || !liveValidation.allPassed) {
        setNotice({ type: 'error', message: 'Clean and validate the dataset first.' });
        return { ok: false, reason: 'not_validated' };
      }
      if (tokenSummary.balance < (config.portal.trainingAttemptTokenCost ?? 1)) {
        setNotice({
          type: 'error',
          message: 'Not enough tokens. Please contact the event organiser.'
        });
        return { ok: false, reason: 'no_tokens' };
      }

      trainingLockRef.current = true;
      setIsTraining(true);

      const attemptId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      try {
        // Brief visible training state for smooth UX
        await new Promise((r) => setTimeout(r, 320));

        let attemptRecord;
        let nextTokenSummary;

        if (config.portal.mode === 'portal' && config.portal.apiBaseUrl) {
          const res = await fetch(`${config.portal.apiBaseUrl}/missions/train`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              participantId,
              attemptId,
              rows,
              activeColumns,
              columnDecisions,
              modelId,
              elapsedSeconds
            })
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            setNotice({
              type: 'error',
              message: data.error || 'Training failed on server.'
            });
            return { ok: false, error: data.error };
          }
          attemptRecord = data.attemptRecord;
          nextTokenSummary = data.tokenSummary;

          fetch(`${config.portal.apiBaseUrl}/leaderboard`)
            .then((r) => (r.ok ? r.json() : null))
            .then((lb) => {
              if (Array.isArray(lb?.entries)) setLeaderboardEntries(lb.entries);
            })
            .catch(() => {});
        } else {
          // Standalone Demo Mode
          const evalResult = runModelTraining({
            rows,
            activeColumns,
            modelId,
            testRatio: config.ml.testRatio,
            seed: config.ml.randomSeed
          });

          const scoreBreakdown = calculateParticipantMarks({
            config,
            validationResult: liveValidation,
            initialRowCount: INITIAL_DATASET.length,
            currentRowCount: rows.length,
            activeColumns,
            mlMetrics: evalResult.metrics,
            elapsedSeconds,
            hasTrainedModel: true
          });

          const tokenAttempt = await tokenService.consumeTrainingToken(
            scoreBreakdown.finalScore
          );
          if (!tokenAttempt.ok) {
            setNotice({
              type: 'error',
              message: 'Not enough tokens. Please contact the event organiser.'
            });
            return { ok: false, error: tokenAttempt.error };
          }

          nextTokenSummary = {
            balance: tokenAttempt.balance,
            tokensUsed: (tokenSummary.tokensUsed || 0) + 1,
            bestScore: tokenAttempt.bestScore,
            attempts: tokenAttempt.attempts,
            isMock: true
          };

          attemptRecord = {
            attemptNumber: tokenAttempt.attempts,
            attemptId,
            modelId: evalResult.modelId,
            modelName: evalResult.modelName,
            tokensUsed: config.portal.trainingAttemptTokenCost ?? 1,
            score: scoreBreakdown.finalScore,
            evalResult,
            scoreBreakdown,
            timestamp: new Date().toISOString()
          };
        }

        setTokenSummary(nextTokenSummary);
        setAttemptHistory((prev) => [...prev, attemptRecord]);

        const callbackPayload = buildEvaluationCompletePayload({
          participantId,
          modelName: attemptRecord.modelName,
          preprocessingOperations: operationHistory,
          validationResults: liveValidation,
          metrics: attemptRecord.evalResult.metrics,
          scoreBreakdown: attemptRecord.scoreBreakdown,
          finalScore: attemptRecord.score,
          tokenBalance: nextTokenSummary.balance,
          attemptNumber: attemptRecord.attemptNumber
        });

        await portalClient.saveFinalScoreAndAttempt(callbackPayload);
        if (typeof onEvaluationComplete === 'function') {
          await onEvaluationComplete(callbackPayload);
        }

        setNotice({
          type: 'success',
          message: `${attemptRecord.modelName} evaluated! Final Score: ${attemptRecord.score}/100`
        });
        return { ok: true, attemptRecord };
      } finally {
        trainingLockRef.current = false;
        setIsTraining(false);
      }
    },
    [
      validationConfirmed,
      liveValidation,
      tokenSummary.balance,
      tokenSummary.tokensUsed,
      config,
      participantId,
      rows,
      activeColumns,
      columnDecisions,
      elapsedSeconds,
      tokenService,
      operationHistory,
      portalClient,
      onEvaluationComplete
    ]
  );

  const resetChallenge = useCallback(() => {
    setRows(cloneDataset(INITIAL_DATASET));
    setActiveColumns([...DATASET_COLUMNS]);
    setColumnDecisions({});
    setOperationHistory([]);
    setUndoStack([]);
    setValidationConfirmed(false);
    setHasValidatedOnce(false);
    setElapsedSeconds(0);
    setNotice({
      type: 'info',
      message: 'Dataset reset to original 30 corrupted records.'
    });
  }, []);

  const returnToPortal = useCallback(() => {
    if (typeof onReturnToPortal === 'function') {
      onReturnToPortal({
        participantId,
        bestScore,
        attemptCount: attemptHistory.length,
        route: config.portal.returnRoute
      });
    } else {
      setStarted(false);
    }
  }, [onReturnToPortal, participantId, bestScore, attemptHistory.length, config.portal.returnRoute]);

  return {
    config,
    participantId,
    started,
    startChallenge,
    currentStep,
    rows,
    activeColumns,
    initialRowCount: INITIAL_DATASET.length,
    initialColumnCount: DATASET_COLUMNS.length,
    cleaningCards,
    liveValidation,
    validationConfirmed,
    hasValidatedOnce,
    operationHistory,
    canUndo: undoStack.length > 0,
    isTraining,
    attemptHistory,
    latestAttempt,
    leaderboardEntries,
    liveScoreBreakdown,
    bestScore,
    tokenSummary,
    elapsedSeconds,
    notice,
    setNotice,
    applyCleaning,
    undoLast,
    validateNow,
    trainAndEvaluateModel,
    resetChallenge,
    returnToPortal
  };
}
