function round1(val) {
  return Math.round(val * 10) / 10;
}

/**
 * Automatic 100-mark participant grading engine:
 * A. Data Preprocessing (40 marks): 8 checks × 5 marks (only awarded if validation passes)
 * B. Model Performance (40 marks): (Acc × 15) + (Prec × 5) + (Rec × 5) + (F1 × 15)
 * C. Data Handling & Completion (20 marks):
 *    - Avoiding unnecessary row deletion: 5
 *    - Avoiding unnecessary column deletion: 5
 *    - Completing challenge successfully: 5
 *    - Completing within configured time limit: 5 (only when completed)
 */
export function calculateParticipantMarks({
  config,
  validationResult,
  initialRowCount,
  currentRowCount,
  activeColumns,
  mlMetrics = null,
  elapsedSeconds = 0,
  hasTrainedModel = false
}) {
  const rules = config.scoring;
  const perCol = rules.preprocessingPerColumn ?? 5;

  // A. Data Preprocessing (40 marks)
  const preprocessingItems = validationResult.checks.map((chk) => ({
    column: chk.column,
    label: chk.checkName,
    awarded: chk.passed ? perCol : 0,
    max: perCol,
    passed: chk.passed
  }));
  const preprocessingMarks = preprocessingItems.reduce((sum, i) => sum + i.awarded, 0);

  // B. Model Performance (40 marks)
  const mw = rules.modelWeights;
  const rawModelMarks = mlMetrics
    ? mlMetrics.accuracy * mw.accuracy +
      mlMetrics.precision * mw.precision +
      mlMetrics.recall * mw.recall +
      mlMetrics.f1 * mw.f1
    : 0;
  const modelMarks = round1(rawModelMarks);

  // C. Data Handling & Completion (20 marks)
  const hr = rules.handling;
  const noRowLoss = currentRowCount >= initialRowCount;
  const essentialCols = config.columns.filter((c) => !c.allowDrop).map((c) => c.name);
  const noEssentialColLoss = essentialCols.every((c) => activeColumns.includes(c));
  const completedChallenge = Boolean(validationResult.allPassed && hasTrainedModel && mlMetrics);
  const withinTime = completedChallenge && elapsedSeconds <= hr.timeLimitSeconds;

  const rowLossMarks = noRowLoss ? hr.noUnnecessaryRowLoss : 0;
  const colLossMarks = noEssentialColLoss ? hr.noUnnecessaryColumnLoss : 0;
  const completionMarks = completedChallenge ? hr.challengeCompleted : 0;
  const timeMarks = withinTime ? hr.withinTimeLimit : 0;

  const dataHandlingMarks = rowLossMarks + colLossMarks + completionMarks + timeMarks;
  const finalScore = round1(preprocessingMarks + modelMarks + dataHandlingMarks);

  return {
    preprocessingMarks,
    maxPreprocessingMarks: validationResult.totalChecks * perCol,
    preprocessingItems,
    modelMarks,
    maxModelMarks: mw.accuracy + mw.precision + mw.recall + mw.f1,
    dataHandlingMarks,
    maxDataHandlingMarks:
      hr.noUnnecessaryRowLoss +
      hr.noUnnecessaryColumnLoss +
      hr.challengeCompleted +
      hr.withinTimeLimit,
    handlingBreakdown: [
      {
        label: 'Avoiding unnecessary row deletion',
        awarded: rowLossMarks,
        max: hr.noUnnecessaryRowLoss
      },
      {
        label: 'Avoiding unnecessary column deletion',
        awarded: colLossMarks,
        max: hr.noUnnecessaryColumnLoss
      },
      {
        label: 'Completing the challenge successfully',
        awarded: completionMarks,
        max: hr.challengeCompleted
      },
      {
        label: `Completing within ${Math.round(hr.timeLimitSeconds / 60)} min time limit`,
        awarded: timeMarks,
        max: hr.withinTimeLimit
      }
    ],
    finalScore,
    maxFinalScore: 100
  };
}
