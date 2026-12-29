function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function datasetToCsv(rows, activeColumns) {
  const header = activeColumns.map(escapeCsvCell).join(',');
  const lines = rows.map((row) =>
    activeColumns.map((col) => escapeCsvCell(row[col])).join(',')
  );
  return [header, ...lines].join('\r\n');
}

export function buildMissionReportData({
  participantId,
  config,
  initialRowCount,
  initialColumnCount,
  rows,
  activeColumns,
  operationHistory,
  validationResult,
  scoreBreakdown,
  latestAttempt,
  attemptHistory,
  bestScore,
  tokenSummary,
  elapsedSeconds
}) {
  return {
    missionId: config.mission.id,
    participantId: participantId || 'participant-01',
    status: latestAttempt ? 'MISSION COMPLETED' : 'IN PROGRESS',
    datasetSize: {
      before: { rows: initialRowCount, columns: initialColumnCount },
      after: { rows: rows.length, columns: activeColumns.length }
    },
    preprocessingOperations: operationHistory,
    validationResults: validationResult,
    latestModel: latestAttempt
      ? {
          modelName: latestAttempt.modelName,
          metrics: latestAttempt.evalResult.metrics,
          correctPredictions: latestAttempt.evalResult.correctCount,
          incorrectPredictions: latestAttempt.evalResult.incorrectCount
        }
      : null,
    scoreBreakdown,
    bestLeaderboardScore: bestScore,
    attemptHistory: attemptHistory.map((a) => ({
      attempt: a.attemptNumber,
      model: a.modelName,
      tokensUsed: a.tokensUsed,
      score: a.score
    })),
    tokensRemaining: tokenSummary.balance,
    timeTakenSeconds: elapsedSeconds,
    exportedAt: new Date().toISOString()
  };
}

export function downloadTextFile(content, filename, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
