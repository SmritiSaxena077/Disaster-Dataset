import { describe, it, expect } from 'vitest';
import { INITIAL_DATASET, DATASET_COLUMNS, cloneDataset } from '../data/dataset.js';
import { createChallengeConfig } from '../data/challengeConfig.js';
import { applyColumnCleaning, inspectCell, isStrictIsoDate } from './cleaningService.js';
import { validateDataset } from './validationService.js';
import { calculateParticipantMarks } from './scoringService.js';
import { datasetToCsv } from './exportService.js';
import { buildEvaluationCompletePayload } from './portalIntegration.js';
import { createTokenService } from './tokenService.js';
import {
  ML_MODELS,
  prepareClassificationSchema,
  runModelTraining
} from './mlTrainingService.js';

describe('DATASET DISASTER — Core Engine, 100-Mark Scoring & ML Evaluation', () => {
  it('has 30 records, 10 columns, 2 clean columns, and 8 impure columns', () => {
    const config = createChallengeConfig();
    expect(INITIAL_DATASET).toHaveLength(30);
    expect(DATASET_COLUMNS).toHaveLength(10);

    const impureCols = config.columns.filter((c) => c.hasImpurity);
    const cleanCols = config.columns.filter((c) => !c.hasImpurity);

    expect(impureCols).toHaveLength(8);
    expect(cleanCols).toHaveLength(2);
    expect(cleanCols.map((c) => c.name)).toEqual(['student_id', 'previous_score']);

    for (const row of INITIAL_DATASET) {
      expect(inspectCell('student_id', row.student_id).suspicious).toBe(false);
      expect(inspectCell('previous_score', row.previous_score).suspicious).toBe(false);
    }
  });

  it('fails validation when incorrect cleaning decisions are made', () => {
    const config = createChallengeConfig();
    let rows = cloneDataset();
    let cols = [...DATASET_COLUMNS];

    // Keeping city under default must_drop rule fails validation
    const keepCity = applyColumnCleaning({
      rows,
      activeColumns: cols,
      columnName: 'city',
      operationId: 'keep_column'
    });
    const validation = validateDataset(config, keepCity.rows, keepCity.activeColumns, {
      city: 'keep_column'
    });

    expect(validation.allPassed).toBe(false);
    expect(validation.failedColumns).toContain('city');
  });

  it('cleans all 8 columns, trains Decision Tree / Random Forest / Logistic Regression, and scores out of 100', async () => {
    const config = createChallengeConfig();
    let rows = cloneDataset();
    let cols = [...DATASET_COLUMNS];
    const decisions = {};
    const ops = [];

    for (const [colName, opId] of [
      ['age', 'fill_median'],
      ['gender', 'normalize_gender'],
      ['study_hours', 'replace_negative_median'],
      ['attendance_pct', 'cap_bounds'],
      ['internet_access', 'standardize_all'],
      ['exam_date', 'standardize_iso_date'],
      ['city', 'drop_column'],
      ['remarks', 'drop_column']
    ]) {
      const res = applyColumnCleaning({
        rows,
        activeColumns: cols,
        columnName: colName,
        operationId: opId
      });
      rows = res.rows;
      cols = res.activeColumns;
      decisions[colName] = opId;
      ops.push({ column: colName, operationId: opId });
    }

    const validation = validateDataset(config, rows, cols, decisions);
    expect(validation.allPassed).toBe(true);
    expect(rows).toHaveLength(30);
    expect(cols).toHaveLength(8);

    for (const row of rows) {
      expect(typeof row.age).toBe('number');
      expect(['Male', 'Female']).toContain(row.gender);
      expect(row.study_hours).toBeGreaterThanOrEqual(0);
      expect(row.attendance_pct).toBeGreaterThanOrEqual(0);
      expect(row.attendance_pct).toBeLessThanOrEqual(100);
      expect(['Yes', 'No']).toContain(row.internet_access);
      expect(isStrictIsoDate(row.exam_date)).toBe(true);
    }

    // Classification schema excludes result, previous_score, student_id, exam_date, remarks
    const schema = prepareClassificationSchema(cols);
    expect(schema.target.targetColumn).toBe('result');
    expect(schema.inputFeatures).toEqual([
      'age',
      'gender',
      'study_hours',
      'attendance_pct',
      'internet_access'
    ]);

    // Test all 3 models: Decision Tree, Random Forest, Logistic Regression
    expect(ML_MODELS.map((m) => m.id)).toEqual([
      'decision_tree',
      'random_forest',
      'logistic_regression'
    ]);

    for (const model of ML_MODELS) {
      const evalResult = runModelTraining({
        rows,
        activeColumns: cols,
        modelId: model.id,
        testRatio: 0.3,
        seed: 42
      });
      const cm = evalResult.metrics.confusionMatrix;
      expect(cm.tp + cm.tn + cm.fp + cm.fn).toBe(evalResult.testCount);
      expect(evalResult.correctCount + evalResult.incorrectCount).toBe(evalResult.testCount);

      const marks = calculateParticipantMarks({
        config,
        validationResult: validation,
        initialRowCount: 30,
        currentRowCount: rows.length,
        activeColumns: cols,
        mlMetrics: evalResult.metrics,
        elapsedSeconds: 300,
        hasTrainedModel: true
      });
      expect(marks.preprocessingMarks).toBe(40);
      expect(marks.dataHandlingMarks).toBe(20);
      expect(marks.finalScore).toBeGreaterThan(60);
      expect(marks.finalScore).toBeLessThanOrEqual(100);
    }

    // CSV reflects actual cleaned rows & columns
    const csv = datasetToCsv(rows, cols);
    expect(csv.split('\r\n')).toHaveLength(31);

    // Token service deducts 1 token and retains best score
    const tokenService = createTokenService(
      { ...config.portal, mode: 'standalone', apiBaseUrl: '' },
      { participantId: 'p-1', initialTokens: 2 }
    );
    const t1 = await tokenService.consumeTrainingToken(92.5);
    expect(t1.ok).toBe(true);
    expect(t1.balance).toBe(1);
    const t2 = await tokenService.consumeTrainingToken(75);
    expect(t2.ok).toBe(true);
    expect(t2.balance).toBe(0);
    expect(t2.bestScore).toBe(92.5);
    const t3 = await tokenService.consumeTrainingToken(99);
    expect(t3.ok).toBe(false);

    // Exact onEvaluationComplete contract
    const payload = buildEvaluationCompletePayload({
      participantId: 'p-1',
      modelName: 'Random Forest',
      preprocessingOperations: ops,
      validationResults: validation,
      metrics: { accuracy: 0.9, precision: 0.9, recall: 0.9, f1: 0.9 },
      scoreBreakdown: { preprocessingMarks: 40, modelMarks: 36, dataHandlingMarks: 20 },
      finalScore: 96,
      tokenBalance: 1,
      attemptNumber: 1
    });
    expect(payload.finalScore).toBe(96);
    expect(payload.attemptNumber).toBe(1);
  });

  it('penalizes unnecessary row deletion and out-of-time completion in Data Handling marks', () => {
    const config = createChallengeConfig();
    let rows = cloneDataset();
    let cols = [...DATASET_COLUMNS];
    const decisions = {};

    for (const [colName, opId] of [
      ['age', 'remove_rows'], // removes 4 rows!
      ['gender', 'normalize_gender'],
      ['study_hours', 'replace_negative_median'],
      ['attendance_pct', 'cap_bounds'],
      ['internet_access', 'standardize_all'],
      ['exam_date', 'standardize_iso_date'],
      ['city', 'drop_column'],
      ['remarks', 'drop_column']
    ]) {
      const res = applyColumnCleaning({ rows, activeColumns: cols, columnName: colName, operationId: opId });
      rows = res.rows;
      cols = res.activeColumns;
      decisions[colName] = opId;
    }

    const validation = validateDataset(config, rows, cols, decisions);
    const marks = calculateParticipantMarks({
      config,
      validationResult: validation,
      initialRowCount: 30,
      currentRowCount: rows.length,
      activeColumns: cols,
      mlMetrics: { accuracy: 0.8, precision: 0.8, recall: 0.8, f1: 0.8 },
      elapsedSeconds: 5000, // exceeds 1200s limit
      hasTrainedModel: true
    });

    expect(marks.preprocessingMarks).toBe(40);
    // 0 for row loss + 5 for column preservation + 5 for completion + 0 for time limit = 10
    expect(marks.dataHandlingMarks).toBe(10);
  });
});
