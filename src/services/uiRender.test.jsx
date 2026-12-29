import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DatasetDisasterApp } from '../App.jsx';
import StepProgressBar from '../components/StepProgressBar.jsx';
import DatasetTable from '../components/DatasetTable.jsx';
import CleaningCard from '../components/CleaningCard.jsx';
import ModelTrainingSection from '../components/ModelTrainingSection.jsx';
import EvaluationAndScoreSection from '../components/EvaluationAndScoreSection.jsx';
import { INITIAL_DATASET, DATASET_COLUMNS, cloneDataset } from '../data/dataset.js';
import { createChallengeConfig } from '../data/challengeConfig.js';
import { applyColumnCleaning } from './cleaningService.js';
import { validateDataset, getCleaningCardStatus } from './validationService.js';
import { calculateParticipantMarks } from './scoringService.js';
import { runModelTraining } from './mlTrainingService.js';

describe('DATASET DISASTER — Simple 5-Step UI Render Verification', () => {
  it('renders Start Challenge screen and 5-step progress bar', () => {
    const html = renderToStaticMarkup(<DatasetDisasterApp />);
    expect(html).toContain('DATASET DISASTER');
    expect(html).toContain('START CHALLENGE');
    expect(html).toContain('Student Performance');
    expect(html).toContain('Start Challenge');
    expect(html).toContain('Inspect Dataset');
    expect(html).toContain('Clean Dataset');
    expect(html).toContain('Train Model');
    expect(html).toContain('Evaluate &amp; Score');
  });

  it('renders 30x10 DatasetTable and exactly 8 CleaningCards (0 for clean columns)', () => {
    const config = createChallengeConfig();
    const rows = cloneDataset(INITIAL_DATASET);
    const cols = [...DATASET_COLUMNS];
    const validation = validateDataset(config, rows, cols, {});
    const impureCols = config.columns.filter((c) => c.hasImpurity);

    expect(impureCols).toHaveLength(8);

    const html = renderToStaticMarkup(
      <div>
        <StepProgressBar currentStep={3} />
        <DatasetTable
          config={config}
          rows={rows}
          activeColumns={cols}
          initialRowCount={30}
          initialColumnCount={10}
          validationChecks={validation.checks}
        />
        {impureCols.map((colConfig) => {
          const check = validation.checks.find((c) => c.column === colConfig.name);
          return (
            <CleaningCard
              key={colConfig.name}
              colConfig={colConfig}
              check={check}
              opsForCol={[]}
              status={getCleaningCardStatus(colConfig, check, [])}
              rows={rows}
              activeColumns={cols}
              onApplyCleaning={() => {}}
            />
          );
        })}
      </div>
    );

    expect(html).toContain('STU-1001');
    expect(html).toContain('STU-1030');
    for (const col of impureCols) {
      expect(html).toContain(`data-testid="cleaning-card-${col.name}"`);
    }
    expect(html).not.toContain('data-testid="cleaning-card-student_id"');
    expect(html).not.toContain('data-testid="cleaning-card-previous_score"');
  });

  it('renders ModelTrainingSection and EvaluationAndScoreSection with 100-mark breakdown', () => {
    const config = createChallengeConfig();
    let rows = cloneDataset();
    let cols = [...DATASET_COLUMNS];
    const decisions = {};
    for (const [col, opId] of [
      ['age', 'fill_median'],
      ['gender', 'normalize_gender'],
      ['study_hours', 'replace_negative_median'],
      ['attendance_pct', 'cap_bounds'],
      ['internet_access', 'standardize_all'],
      ['exam_date', 'standardize_iso_date'],
      ['city', 'drop_column'],
      ['remarks', 'drop_column']
    ]) {
      const res = applyColumnCleaning({ rows, activeColumns: cols, columnName: col, operationId: opId });
      rows = res.rows;
      cols = res.activeColumns;
      decisions[col] = opId;
    }

    const validation = validateDataset(config, rows, cols, decisions);
    const evalResult = runModelTraining({
      rows,
      activeColumns: cols,
      modelId: 'random_forest',
      testRatio: 0.3,
      seed: 42
    });
    const scoreBreakdown = calculateParticipantMarks({
      config,
      validationResult: validation,
      initialRowCount: 30,
      currentRowCount: 30,
      activeColumns: cols,
      mlMetrics: evalResult.metrics,
      elapsedSeconds: 200,
      hasTrainedModel: true
    });

    const attempt = {
      attemptNumber: 1,
      attemptId: 'att-1',
      modelId: 'random_forest',
      modelName: 'Random Forest',
      tokensUsed: 1,
      score: scoreBreakdown.finalScore,
      evalResult,
      scoreBreakdown
    };

    const html = renderToStaticMarkup(
      <div>
        <ModelTrainingSection
          config={config}
          activeColumns={cols}
          rows={rows}
          validationConfirmed={true}
          liveValidation={validation}
          tokenSummary={{ balance: 4, isMock: false }}
          isTraining={false}
          onTrainModel={() => {}}
        />
        <EvaluationAndScoreSection
          latestAttempt={attempt}
          attemptHistory={[attempt]}
          bestScore={attempt.score}
          tokenSummary={{ balance: 4, tokensUsed: 1 }}
          onDownloadCsv={() => {}}
          onDownloadJson={() => {}}
          onTrainAnother={() => {}}
          onReturnToPortal={() => {}}
        />
      </div>
    );

    expect(html).toContain('TRAIN YOUR AI MODEL');
    expect(html).toContain('Decision Tree');
    expect(html).toContain('Random Forest');
    expect(html).toContain('Logistic Regression');
    expect(html).toContain('MISSION COMPLETED');
    expect(html).toContain('True Positive');
    expect(html).toContain('A. Data Preprocessing');
    expect(html).toContain('B. Model Performance');
    expect(html).toContain('C. Data Handling');
  });
});
